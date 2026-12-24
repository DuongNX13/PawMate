import { type FastifyPluginAsync, type FastifyRequest } from 'fastify';

import { AppError } from '../errors/app-error';
import { AUTH_ERROR_CODES } from '../errors/error-codes';
import { type ActionQuotaGuard } from '../security/distributed-action-quota';
import { type AuthService } from '../services/auth/auth-service';

const BEARER_PREFIX = 'Bearer ';

const acceptTermsSchema = {
  body: {
    type: 'object',
    required: ['version'],
    properties: { version: { type: 'string', minLength: 1, maxLength: 20 } },
  },
} as const;

type MeTermsRouteOptions = {
  authService: AuthService;
  actionQuotaGuard: ActionQuotaGuard;
};

const meTermsRoute: FastifyPluginAsync<MeTermsRouteOptions> = async (
  app,
  { authService, actionQuotaGuard },
) => {
  const requireUserId = async (request: FastifyRequest) => {
    const { authorization } = request.headers;
    if (!authorization?.startsWith(BEARER_PREFIX)) {
      throw new AppError(
        AUTH_ERROR_CODES.unauthorized,
        'Ban can dang nhap de dong y dieu khoan.',
        401,
      );
    }
    const { userId } = await authService.verifyAccessToken(
      authorization.slice(BEARER_PREFIX.length).trim(),
    );
    await actionQuotaGuard.enforce({
      action: 'account.accept-terms',
      dimensions: { ip: request.ip, account: userId },
    });
    return userId;
  };

  app.post<{ Body: { version: string } }>(
    '/me/terms',
    { schema: acceptTermsSchema },
    async (request, reply) => {
      await authService.acceptTerms(
        await requireUserId(request),
        request.body.version,
      );
      reply.code(204).send();
    },
  );
};

export default meTermsRoute;
