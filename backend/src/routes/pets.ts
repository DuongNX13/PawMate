import { type FastifyPluginAsync } from 'fastify';

import { AppError } from '../errors/app-error';
import {
  HEALTH_ERROR_CODES,
  PET_ERROR_CODES,
  REMINDER_ERROR_CODES,
} from '../errors/error-codes';
import {
  resolvePetPhotoContentType,
} from '../infrastructure/pet-photo-storage';
import { type AuthService } from '../services/auth/auth-service';
import {
  type CreateHealthRecordInput,
  type HealthRecordService,
  type UpdateHealthRecordInput,
} from '../services/health/health-record-service';
import {
  type CreatePetInput,
  type PetService,
  type UpdatePetInput,
  type UploadPetPhotoInput,
} from '../services/pets/pet-service';
import {
  type CreateReminderInput,
  type ReminderService,
  type SnoozeReminderInput,
  type UpdateReminderInput,
} from '../services/reminders/reminder-service';
import { readBody } from './request-shape';
import { INLINE_PHOTO_BODY_LIMIT_BYTES } from './inline-photo-limit';

const readPet = <T>(body: unknown) =>
  readBody<T>(body, {
    code: PET_ERROR_CODES.invalidInput,
    text: [
      'name',
      'species',
      'breed',
      'gender',
      'dob',
      'color',
      'microchip',
      'healthStatus',
    ],
  });

const readPetPhoto = (body: unknown) =>
  readBody<UploadPetPhotoInput>(body, {
    code: PET_ERROR_CODES.invalidPhotoReference,
    required: ['fileName'],
    text: ['contentType', 'base64Data'],
  });

const readHealthRecord = <T>(body: unknown) =>
  readBody<T>(body, {
    code: HEALTH_ERROR_CODES.invalidInput,
    text: [
      'type',
      'recordType',
      'date',
      'recordDate',
      'time',
      'eventTime',
      'title',
      'note',
      'notes',
      'vetId',
    ],
  });

const readReminder = <T>(body: unknown) =>
  readBody<T>(body, {
    code: REMINDER_ERROR_CODES.invalidInput,
    text: [
      'title',
      'note',
      'reminderAt',
      'repeatRule',
      'timezone',
      'snoozedUntil',
    ],
  });

type PetRouteOptions = {
  authService: AuthService;
  petService: PetService;
  healthRecordService: HealthRecordService;
  reminderService: ReminderService;
};

type HealthRecordListQuerystring = {
  limit?: string;
  cursor?: string;
  type?: string;
};

type ReminderListQuerystring = {
  limit?: string;
  cursor?: string;
  from?: string;
  to?: string;
  includeDone?: string;
};

const getUserIdFromRequest = async (
  authService: AuthService,
  authorization?: string,
) => {
  if (!authorization?.startsWith('Bearer ')) {
    throw new AppError(
      PET_ERROR_CODES.unauthorized,
      'Bạn cần đăng nhập để xem hồ sơ thú cưng.',
      401,
    );
  }

  const accessToken = authorization.replace('Bearer ', '').trim();
  return (await authService.verifyAccessToken(accessToken)).userId;
};

const parseLimit = (value: string | undefined) => {
  if (value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Trường limit phải là số nguyên hợp lệ.',
      400,
      'limit',
    );
  }

  return Number(trimmed);
};

const parseHealthRecordListQuery = (query: HealthRecordListQuerystring) => ({
  limit: parseLimit(query.limit),
  cursor: query.cursor?.trim() || undefined,
  type: query.type?.trim() || undefined,
});

const parseReminderLimit = (value: string | undefined) => {
  if (value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new AppError(
      REMINDER_ERROR_CODES.invalidInput,
      'Trường limit phải là số nguyên hợp lệ.',
      400,
      'limit',
    );
  }

  return Number(trimmed);
};

const parseReminderBoolean = (value: string | undefined) => {
  if (value === undefined) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (['1', 'true', 'yes'].includes(normalized)) {
    return true;
  }
  if (['0', 'false', 'no'].includes(normalized)) {
    return false;
  }

  throw new AppError(
    REMINDER_ERROR_CODES.invalidInput,
    'Trường includeDone không hợp lệ.',
    400,
    'includeDone',
  );
};

const parseReminderListQuery = (query: ReminderListQuerystring) => ({
  limit: parseReminderLimit(query.limit),
  cursor: query.cursor?.trim() || undefined,
  from: query.from?.trim() || undefined,
  to: query.to?.trim() || undefined,
  includeDone: parseReminderBoolean(query.includeDone),
});

const petRoute: FastifyPluginAsync<PetRouteOptions> = async (app, options) => {
  app.get<{ Params: { petId: string; fileName: string } }>(
    '/assets/pet-photos/:petId/:fileName',
    async (request, reply) => {
      try {
        const fileContent = await options.petService.readPhoto(
          request.params.petId,
          request.params.fileName,
        );
        reply.type(resolvePetPhotoContentType(request.params.fileName));
        reply.header('X-Content-Type-Options', 'nosniff');
        return await reply.send(fileContent);
      } catch {
        throw new AppError(
          PET_ERROR_CODES.notFound,
          'Không tìm thấy ảnh thú cưng.',
          404,
        );
      }
    },
  );

  app.get('/pets', async (request) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    return {
      data: await options.petService.list(userId),
    };
  });

  app.post<{ Body: CreatePetInput }>('/pets', async (request, reply) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    const pet = await options.petService.create(userId, readPet<CreatePetInput>(request.body));
    reply.code(201).send({ data: pet });
  });

  app.get<{ Params: { petId: string } }>('/pets/:petId', async (request) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    return {
      data: await options.petService.get(userId, request.params.petId),
    };
  });

  app.put<{ Params: { petId: string }; Body: UpdatePetInput }>(
    '/pets/:petId',
    async (request) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      return {
        data: await options.petService.update(
          userId,
          request.params.petId,
          readPet<UpdatePetInput>(request.body),
        ),
      };
    },
  );

  app.delete<{ Params: { petId: string } }>(
    '/pets/:petId',
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      await options.petService.remove(userId, request.params.petId);
      reply.code(204).send();
    },
  );

  app.post<{ Params: { petId: string }; Body: UploadPetPhotoInput }>(
    '/pets/:petId/photo',
    { bodyLimit: INLINE_PHOTO_BODY_LIMIT_BYTES },
    async (request) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      return {
        data: await options.petService.attachPhoto(
          userId,
          request.params.petId,
          readPetPhoto(request.body),
        ),
      };
    },
  );

  app.get<{
    Params: { petId: string };
    Querystring: HealthRecordListQuerystring;
  }>('/pets/:petId/health-records', async (request) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    return {
      data: await options.healthRecordService.list(
        userId,
        request.params.petId,
        parseHealthRecordListQuery(request.query),
      ),
    };
  });

  app.post<{ Params: { petId: string }; Body: CreateHealthRecordInput }>(
    '/pets/:petId/health-records',
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      const record = await options.healthRecordService.create(
        userId,
        request.params.petId,
        readHealthRecord<CreateHealthRecordInput>(request.body),
      );
      reply.code(201).send({ data: record });
    },
  );

  app.put<{
    Params: { petId: string; recordId: string };
    Body: UpdateHealthRecordInput;
  }>('/pets/:petId/health-records/:recordId', async (request) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    return {
      data: await options.healthRecordService.update(
        userId,
        request.params.petId,
        request.params.recordId,
        readHealthRecord<UpdateHealthRecordInput>(request.body),
      ),
    };
  });

  app.delete<{ Params: { petId: string; recordId: string } }>(
    '/pets/:petId/health-records/:recordId',
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      await options.healthRecordService.remove(
        userId,
        request.params.petId,
        request.params.recordId,
      );
      reply.code(204).send();
    },
  );

  app.get<{
    Params: { petId: string };
    Querystring: ReminderListQuerystring;
  }>('/pets/:petId/reminders', async (request) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    return {
      data: await options.reminderService.list(
        userId,
        request.params.petId,
        parseReminderListQuery(request.query),
      ),
    };
  });

  app.post<{ Params: { petId: string }; Body: CreateReminderInput }>(
    '/pets/:petId/reminders',
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      const reminder = await options.reminderService.create(
        userId,
        request.params.petId,
        readReminder<CreateReminderInput>(request.body),
      );
      reply.code(201).send({ data: reminder });
    },
  );

  app.patch<{
    Params: { petId: string; reminderId: string };
    Body: UpdateReminderInput;
  }>('/pets/:petId/reminders/:reminderId', async (request) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    return {
      data: await options.reminderService.update(
        userId,
        request.params.petId,
        request.params.reminderId,
        readReminder<UpdateReminderInput>(request.body),
      ),
    };
  });

  app.delete<{ Params: { petId: string; reminderId: string } }>(
    '/pets/:petId/reminders/:reminderId',
    async (request, reply) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      await options.reminderService.remove(
        userId,
        request.params.petId,
        request.params.reminderId,
      );
      reply.code(204).send();
    },
  );

  app.post<{
    Params: { petId: string; reminderId: string };
    Body: SnoozeReminderInput;
  }>('/pets/:petId/reminders/:reminderId/snooze', async (request) => {
    const userId = await getUserIdFromRequest(
      options.authService,
      request.headers.authorization,
    );

    return {
      data: await options.reminderService.snooze(
        userId,
        request.params.petId,
        request.params.reminderId,
        readReminder<SnoozeReminderInput>(request.body),
      ),
    };
  });

  app.post<{ Params: { petId: string; reminderId: string } }>(
    '/pets/:petId/reminders/:reminderId/mark-done',
    async (request) => {
      const userId = await getUserIdFromRequest(
        options.authService,
        request.headers.authorization,
      );

      return {
        data: await options.reminderService.markDone(
          userId,
          request.params.petId,
          request.params.reminderId,
        ),
      };
    },
  );
};

export default petRoute;
