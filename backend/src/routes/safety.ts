import { type FastifyPluginAsync, type FastifyRequest } from 'fastify';

import { AppError } from '../errors/app-error';
import { AUTH_ERROR_CODES } from '../errors/error-codes';
import { type ActionQuotaGuard } from '../security/distributed-action-quota';
import { type AuthService } from '../services/auth/auth-service';
import { type SafetyService } from '../services/safety/safety-service';

type SafetyRouteOptions = {
  authService: AuthService;
  safetyService: SafetyService;
  actionQuotaGuard: ActionQuotaGuard;
};

const BEARER_PREFIX = 'Bearer ';

const safetyRoute: FastifyPluginAsync<SafetyRouteOptions> = async (
  app,
  { authService, safetyService, actionQuotaGuard },
) => {
  const requireUserId = async ({ headers }: FastifyRequest) => {
    if (!headers.authorization?.startsWith(BEARER_PREFIX)) {
      throw new AppError(
        AUTH_ERROR_CODES.unauthorized,
        'Ban can dang nhap de bao cao hoac chan.',
        401,
      );
    }
    const token = headers.authorization.slice(BEARER_PREFIX.length).trim();
    return (await authService.verifyAccessToken(token)).userId;
  };
  const requireWriter = async (request: FastifyRequest) => {
    const userId = await requireUserId(request);
    await actionQuotaGuard.enforce({
      action: 'safety.write',
      dimensions: { ip: request.ip, account: userId },
    });
    return userId;
  };

  app.post('/reports', async (request, reply) => {
    await safetyService.report(await requireWriter(request), request.body);
    return reply.code(204).send();
  });

  app.get('/me/blocks', async (request, reply) => {
    const data = await safetyService.listBlocks(await requireUserId(request));
    reply.header('Cache-Control', 'no-store');
    return { data };
  });

  app.post('/me/blocks', async (request, reply) => {
    await safetyService.block(await requireWriter(request), request.body);
    return reply.code(204).send();
  });

  app.delete<{ Params: { userId: string } }>(
    '/me/blocks/:userId',
    async (request, reply) => {
      const viewerUserId = await requireWriter(request);
      await safetyService.unblock(viewerUserId, request.params.userId);
      return reply.code(204).send();
    },
  );
};

export default safetyRoute;
