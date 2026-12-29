import {
  type FastifyPluginAsync,
  type FastifyReply,
  type FastifyRequest,
} from 'fastify';

import { AppError } from '../errors/app-error';
import { type AppConfig } from '../config/env';
import { REVIEW_ERROR_CODES, VET_ERROR_CODES } from '../errors/error-codes';
import {
  readLocalReviewPhoto,
  resolveReviewPhotoContentType,
  type UploadReviewPhotoInput,
  uploadReviewPhoto,
} from '../infrastructure/review-photo-storage';
import { type AuthService } from '../services/auth/auth-service';
import { type ActionQuotaGuard } from '../security/distributed-action-quota';
import {
  type CreateReviewInput,
  type ReviewListInput,
  type ReviewService,
  type ReviewSort,
} from '../services/reviews/review-service';
import {
  type VetNearbyInput,
  type VetSearchInput,
  type VetService,
} from '../services/vets/vet-service';
import { readBody } from './request-shape';
import { INLINE_PHOTO_BODY_LIMIT_BYTES } from './inline-photo-limit';

type VetRouteOptions = {
  config: AppConfig;
  authService: AuthService;
  vetService: VetService;
  reviewService: ReviewService;
  actionQuotaGuard: ActionQuotaGuard;
};

const readReview = <T>(body: unknown) =>
  readBody<T>(body, {
    code: REVIEW_ERROR_CODES.invalidInput,
    text: [
      'title',
      'body',
      'reason',
      'description',
      'fileName',
      'contentType',
      'base64Data',
    ],
  });

const estimateBase64Bytes = (value?: string) => {
  const normalized = value?.replace(/^data:[^;]+;base64,/, '').trim();
  return normalized ? Buffer.byteLength(normalized, 'base64') : Number.NaN;
};

type VetSearchQuerystring = {
  q?: string;
  city?: string;
  district?: string;
  limit?: string;
  cursor?: string;
  is24h?: string;
  isOpenNow?: string;
  minRating?: string;
  sort?: string;
};

type VetNearbyQuerystring = {
  lat?: string;
  lng?: string;
  radius?: string;
  limit?: string;
  cursor?: string;
  is24h?: string;
  isOpenNow?: string;
  minRating?: string;
};

type ReviewListQuerystring = {
  limit?: string;
  cursor?: string;
  sort?: string;
};

type ReportReviewBody = {
  reason: string;
  description?: string;
};

type SearchSort = NonNullable<VetSearchInput['sort']>;

// parseInt and parseFloat stop at the first letter, so "5abc" would pass.
const readInteger = (value: string) =>
  /^-?\d+$/.test(value.trim()) ? Number(value) : Number.NaN;

const readDecimal = (value: string) =>
  /^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : Number.NaN;

const parseInteger = (value: string | undefined, field: string) => {
  if (value === undefined) {
    return undefined;
  }

  const parsed = readInteger(value);
  if (!Number.isInteger(parsed)) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      `Trường ${field} phải là số nguyên hợp lệ.`,
      400,
      field,
    );
  }

  return parsed;
};

const parseBoolean = (value: string | undefined, field: string) => {
  if (value === undefined) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') {
    return true;
  }
  if (normalized === 'false' || normalized === '0') {
    return false;
  }

  throw new AppError(
    VET_ERROR_CODES.invalidQuery,
    `Trường ${field} chỉ nhận true/false.`,
    400,
    field,
  );
};

const parseMinRating = (value: string | undefined) => {
  if (value === undefined) {
    return undefined;
  }

  const parsed = readDecimal(value);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 5) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      'Trường minRating phải nằm trong khoảng 1-5.',
      400,
      'minRating',
    );
  }

  return parsed;
};

const parseSort = (value: string | undefined): SearchSort | undefined => {
  if (value === undefined || value.trim().length === 0) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  const allowed: SearchSort[] = ['curated', 'rating-desc', 'name-asc'];
  if (!allowed.includes(normalized as SearchSort)) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      'Trường sort chỉ hỗ trợ curated, rating-desc hoặc name-asc.',
      400,
      'sort',
    );
  }

  return normalized as SearchSort;
};

const parseReviewSort = (value: string | undefined): ReviewSort | undefined => {
  if (value === undefined || value.trim().length === 0) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  const allowed: ReviewSort[] = [
    'newest',
    'helpful',
    'rating-desc',
    'rating-asc',
  ];
  if (!allowed.includes(normalized as ReviewSort)) {
    throw new AppError(
      REVIEW_ERROR_CODES.invalidInput,
      'Trường sort chỉ nhận newest, helpful, rating-desc hoặc rating-asc.',
      400,
      'sort',
    );
  }

  return normalized as ReviewSort;
};

const parseLatitude = (value: string | undefined) => {
  if (value === undefined) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      'Trường lat là bắt buộc.',
      400,
      'lat',
    );
  }

  const parsed = readDecimal(value);
  if (Number.isNaN(parsed) || parsed < 8 || parsed > 24) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      'Trường lat phải nằm trong khoảng 8-24.',
      400,
      'lat',
    );
  }

  return parsed;
};

const parseLongitude = (value: string | undefined) => {
  if (value === undefined) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      'Trường lng là bắt buộc.',
      400,
      'lng',
    );
  }

  const parsed = readDecimal(value);
  if (Number.isNaN(parsed) || parsed < 102 || parsed > 110) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      'Trường lng phải nằm trong khoảng 102-110.',
      400,
      'lng',
    );
  }

  return parsed;
};

const parseRadius = (value: string | undefined) => {
  if (value === undefined) {
    return undefined;
  }

  const parsed = readInteger(value);
  if (!Number.isInteger(parsed) || parsed < 1000 || parsed > 10000) {
    throw new AppError(
      VET_ERROR_CODES.invalidQuery,
      'Trường radius phải nằm trong khoảng 1000-10000.',
      400,
      'radius',
    );
  }

  return parsed;
};

const parseSearchInput = (query: VetSearchQuerystring): VetSearchInput => ({
  q: query.q,
  city: query.city,
  district: query.district,
  limit: parseInteger(query.limit, 'limit'),
  cursor: query.cursor?.trim() || undefined,
  is24h: parseBoolean(query.is24h, 'is24h'),
  isOpenNow: parseBoolean(query.isOpenNow, 'isOpenNow'),
  minRating: parseMinRating(query.minRating),
  sort: parseSort(query.sort),
});

const parseNearbyInput = (query: VetNearbyQuerystring): VetNearbyInput => ({
  latitude: parseLatitude(query.lat),
  longitude: parseLongitude(query.lng),
  radius: parseRadius(query.radius),
  limit: parseInteger(query.limit, 'limit'),
  cursor: query.cursor?.trim() || undefined,
  is24h: parseBoolean(query.is24h, 'is24h'),
  isOpenNow: parseBoolean(query.isOpenNow, 'isOpenNow'),
  minRating: parseMinRating(query.minRating),
});

const parseReviewListInput = (
  query: ReviewListQuerystring,
): ReviewListInput => ({
  limit: parseInteger(query.limit, 'limit'),
  cursor: query.cursor?.trim() || undefined,
  sort: parseReviewSort(query.sort),
});

const getUserIdFromRequest = async (
  authService: AuthService,
  authorization?: string,
) => {
  if (!authorization?.startsWith('Bearer ')) {
    throw new AppError(
      REVIEW_ERROR_CODES.unauthorized,
      'Bạn cần đăng nhập để tiếp tục.',
      401,
    );
  }

  const accessToken = authorization.replace('Bearer ', '').trim();
  return (await authService.verifyAccessToken(accessToken)).userId;
};

type VetSearchRequest = FastifyRequest<{
  Querystring: VetSearchQuerystring;
}> & {
  vetSearchInput?: VetSearchInput;
};

const buildPageInfo = (result: { nextCursor?: string; limit: number }) => ({
  nextCursor: result.nextCursor ?? null,
  hasMore: result.nextCursor !== undefined,
  limit: result.limit,
});

type VetNearbyRequest = FastifyRequest<{
  Querystring: VetNearbyQuerystring;
}> & {
  vetNearbyInput?: VetNearbyInput;
};

const validateSearchQuery = (
  request: VetSearchRequest,
  _reply: FastifyReply,
  done: (error?: Error) => void,
) => {
  try {
    request.vetSearchInput = parseSearchInput(request.query);
    done();
  } catch (error) {
    done(error as Error);
  }
};

const validateNearbyQuery = (
  request: VetNearbyRequest,
  _reply: FastifyReply,
  done: (error?: Error) => void,
) => {
  try {
    request.vetNearbyInput = parseNearbyInput(request.query);
    done();
  } catch (error) {
    done(error as Error);
  }
};

const vetRoute: FastifyPluginAsync<VetRouteOptions> = async (app, options) => {
  app.get<{
    Params: { vetId: string; userId: string; fileName: string };
  }>(
    '/assets/review-photos/:vetId/:userId/:fileName',
    async (request, reply) => {
      try {
        const fileContent = await readLocalReviewPhoto(
          request.params.vetId,
          request.params.userId,
          request.params.fileName,
        );
        reply.type(resolveReviewPhotoContentType(request.params.fileName));
        return await reply.send(fileContent);
      } catch {
        throw new AppError(
          REVIEW_ERROR_CODES.notFound,
          'Không tìm thấy ảnh đánh giá.',
          404,
        );
      }
    },
  );

  app.get<{ Querystring: VetSearchQuerystring }>(
    '/vets/search',
    {
      preHandler: validateSearchQuery,
    },
    async (request) => {
      await options.actionQuotaGuard.enforce({
        action: 'discovery.read',
        dimensions: { ip: request.ip },
      });
      const parsedRequest = request as VetSearchRequest;
      const result = await options.vetService.search(
        parsedRequest.vetSearchInput ?? parseSearchInput(request.query),
      );

      return {
        data: result.items,
        pagination: {
          total: result.total,
          limit: result.limit,
          nextCursor: result.nextCursor,
        },
        pageInfo: buildPageInfo(result),
      };
    },
  );

  app.get<{ Querystring: VetNearbyQuerystring }>(
    '/vets/nearby',
    {
      preHandler: validateNearbyQuery,
    },
    async (request) => {
      await options.actionQuotaGuard.enforce({
        action: 'discovery.read',
        dimensions: { ip: request.ip },
      });
      const parsedRequest = request as VetNearbyRequest;
      const result = await options.vetService.nearby(
        parsedRequest.vetNearbyInput ?? parseNearbyInput(request.query),
      );

      return {
        data: result.items,
        pagination: {
          total: result.total,
          limit: result.limit,
          nextCursor: result.nextCursor,
        },
        pageInfo: buildPageInfo(result),
      };
    },
  );

  app.get<{
    Params: { vetId: string };
    Querystring: ReviewListQuerystring;
  }>('/vets/:vetId/reviews', async (request) => {
    await options.actionQuotaGuard.enforce({
      action: 'discovery.read',
      dimensions: { ip: request.ip },
    });
    const result = await options.reviewService.list(
      request.params.vetId,
      parseReviewListInput(request.query),
    );

    return {
      data: result.items,
      summary: result.summary,
      pagination: result.pagination,
      pageInfo: buildPageInfo(result.pagination),
    };
  });

  app.post<{ Params: { vetId: string }; Body: CreateReviewInput }>(
    '/vets/:vetId/reviews',
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );
      await options.actionQuotaGuard.enforce({
        action: 'review.create',
        dimensions: {
          ip: request.ip,
          account: userId,
          resource: request.params.vetId,
        },
      });

      const review = await options.reviewService.create(
        request.params.vetId,
        userId,
        readReview<CreateReviewInput>(request.body),
      );
      reply.code(201).send({ data: review });
    },
  );

  app.post<{
    Params: { vetId: string };
    Body: UploadReviewPhotoInput;
  }>(
    '/vets/:vetId/reviews/photos',
    { bodyLimit: INLINE_PHOTO_BODY_LIMIT_BYTES },
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );
      const body = readReview<UploadReviewPhotoInput>(request.body);
      const quotaDecision = await options.actionQuotaGuard.enforce({
        action: 'upload.inline-photo',
        dimensions: { ip: request.ip, account: userId },
        units: { bytes: estimateBase64Bytes(body.base64Data) },
        idempotencyKey:
          typeof request.headers['idempotency-key'] === 'string'
            ? request.headers['idempotency-key']
            : request.id,
      });
      try {
        await options.vetService.get(request.params.vetId);
        const result = await uploadReviewPhoto(
          options.config,
          request.params.vetId,
          userId,
          body,
        );
        reply.code(201).send({ data: result });
      } finally {
        if (quotaDecision.lease) {
          try {
            await options.actionQuotaGuard.cancelLease(quotaDecision.lease);
          } catch {
            request.log.warn({
              event: 'quota_lease_cleanup_deferred',
              action: 'upload.inline-photo',
              requestId: request.id,
            });
          }
        }
      }
    },
  );

  app.get<{ Params: { vetId: string } }>('/vets/:vetId', async (request) => {
    await options.actionQuotaGuard.enforce({
      action: 'discovery.read',
      dimensions: { ip: request.ip },
    });
    return { data: await options.vetService.get(request.params.vetId) };
  });

  app.put<{ Params: { reviewId: string } }>(
    '/reviews/:reviewId/helpful',
    async (request) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );
      await options.actionQuotaGuard.enforce({
        action: 'review.helpful',
        dimensions: {
          ip: request.ip,
          account: userId,
          resource: request.params.reviewId,
        },
      });

      return {
        data: await options.reviewService.toggleHelpful(
          request.params.reviewId,
          userId,
        ),
      };
    },
  );

  app.post<{ Params: { reviewId: string }; Body: ReportReviewBody }>(
    '/reviews/:reviewId/report',
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );
      await options.actionQuotaGuard.enforce({
        action: 'review.report',
        dimensions: {
          ip: request.ip,
          account: userId,
          resource: request.params.reviewId,
        },
      });

      const result = await options.reviewService.report(
        request.params.reviewId,
        userId,
        readReview<ReportReviewBody>(request.body),
      );
      reply.code(201).send({ data: result });
    },
  );
};

export default vetRoute;
