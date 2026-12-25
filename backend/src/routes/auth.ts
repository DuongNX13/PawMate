import { type FastifyPluginAsync } from 'fastify';

import {
  type AuthService,
  type ForgotPasswordInput,
  type LoginInput,
  type OAuthInput,
  type RefreshInput,
  type ResendVerificationInput,
  type RegisterInput,
  type ResetPasswordInput,
  type VerifyEmailInput,
} from '../services/auth/auth-service';
import { AUTH_ERROR_CODES } from '../errors/error-codes';
import { type ActionQuotaGuard } from '../security/distributed-action-quota';
import { readBody } from './request-shape';

// Length caps match the service rules (email 254, password 64) with slack for
// surrounding whitespace; the service still applies the exact checks.
const emailField = { type: 'string', minLength: 1, maxLength: 320 } as const;

const forgotPasswordSchema = {
  body: {
    type: 'object',
    required: ['email'],
    properties: { email: emailField },
  },
} as const;

const resetPasswordSchema = {
  body: {
    type: 'object',
    required: ['email', 'token', 'password'],
    properties: {
      email: emailField,
      token: { type: 'string', minLength: 1, maxLength: 32 },
      password: { type: 'string', minLength: 1, maxLength: 128 },
    },
  },
} as const;

const readRegister = (body: unknown) =>
  readBody<RegisterInput>(body, {
    code: AUTH_ERROR_CODES.invalidEmail,
    required: ['email', 'password'],
    text: ['phone', 'displayName'],
  });

const readVerification = (body: unknown) =>
  readBody<VerifyEmailInput>(body, {
    code: AUTH_ERROR_CODES.invalidVerificationToken,
    required:
      typeof body === 'object' && body !== null && 'tokenHash' in body
        ? ['tokenHash']
        : ['email', 'token'],
    text: [],
  });

const readEmail = (body: unknown) =>
  readBody<ResendVerificationInput>(body, {
    code: AUTH_ERROR_CODES.invalidEmail,
    required: ['email'],
    text: [],
  });

const readLogin = (body: unknown) =>
  readBody<LoginInput>(body, {
    code: AUTH_ERROR_CODES.invalidEmail,
    required: ['email', 'password'],
    text: ['deviceId'],
  });

const readRefresh = (body: unknown) =>
  readBody<RefreshInput>(body, {
    code: AUTH_ERROR_CODES.invalidRefreshToken,
    required: ['refreshToken'],
    text: ['deviceId'],
  });

const readOAuth = (body: unknown) =>
  readBody<OAuthInput>(body, {
    code: AUTH_ERROR_CODES.oauthVerificationFailed,
    required: ['provider', 'credential'],
    text: ['accessToken', 'nonce', 'redirectUri', 'displayName', 'deviceId'],
  });

/** Checked before any handler runs, so a handler can trust its body. */
const BODY_READERS: Readonly<Record<string, (body: unknown) => unknown>> = {
  '/auth/register': readRegister,
  '/auth/verify-email': readVerification,
  '/auth/resend-verification': readEmail,
  '/auth/login': readLogin,
  '/auth/refresh': readRefresh,
  '/auth/oauth': readOAuth,
  '/auth/logout': readRefresh,
};

type AuthRouteOptions = {
  authService: AuthService;
  actionQuotaGuard: ActionQuotaGuard;
};

const authRoute: FastifyPluginAsync<AuthRouteOptions> = async (
  app,
  options,
) => {
  app.addHook('preHandler', async (request) => {
    BODY_READERS[request.routeOptions.url ?? '']?.(request.body);
  });

  app.post<{ Body: RegisterInput }>(
    '/auth/register',
    async (request, reply) => {
      await options.actionQuotaGuard.enforce({
        action: 'auth.register',
        dimensions: { ip: request.ip, account: request.body.email },
      });
      const result = await options.authService.register(request.body);
      reply.code(201).send(result);
    },
  );

  app.post<{ Body: VerifyEmailInput }>(
    '/auth/verify-email',
    async (request) => {
      await options.actionQuotaGuard.enforce({
        action: 'auth.verify',
        dimensions: {
          ip: request.ip,
          session:
            'tokenHash' in request.body
              ? request.body.tokenHash
              : request.body.token,
        },
      });
      return options.authService.verifyEmail(request.body);
    },
  );

  app.post<{ Body: ResendVerificationInput }>(
    '/auth/resend-verification',
    async (request) => {
      await options.actionQuotaGuard.enforce({
        action: 'auth.resend',
        dimensions: { ip: request.ip, account: request.body.email },
      });
      return options.authService.resendVerification(request.body);
    },
  );

  app.post<{ Body: ForgotPasswordInput }>(
    '/auth/forgot-password',
    { schema: forgotPasswordSchema },
    async (request) => {
      await options.actionQuotaGuard.enforce({
        action: 'auth.forgot',
        dimensions: { ip: request.ip, account: request.body.email },
      });
      return options.authService.requestPasswordReset(request.body);
    },
  );

  app.post<{ Body: ResetPasswordInput }>(
    '/auth/reset-password',
    { schema: resetPasswordSchema },
    async (request) => {
      await options.actionQuotaGuard.enforce({
        action: 'auth.reset',
        dimensions: { ip: request.ip, account: request.body.email },
      });
      return options.authService.resetPassword(request.body);
    },
  );

  app.post<{ Body: LoginInput }>('/auth/login', async (request) => {
    await options.actionQuotaGuard.enforce({
      action: 'auth.login',
      dimensions: { ip: request.ip, account: request.body.email },
    });
    return options.authService.login({
      ...request.body,
      userAgent: request.headers['user-agent'],
      ipAddress: request.ip,
    });
  });

  app.post<{ Body: RefreshInput }>('/auth/refresh', async (request) => {
    await options.actionQuotaGuard.enforce({
      action: 'auth.refresh',
      dimensions: { ip: request.ip, session: request.body.refreshToken },
    });
    return options.authService.refresh({
      ...request.body,
      userAgent: request.headers['user-agent'],
      ipAddress: request.ip,
    });
  });

  app.post<{ Body: OAuthInput }>('/auth/oauth', async (request) => {
    await options.actionQuotaGuard.enforce({
      action: 'auth.oauth',
      dimensions: { ip: request.ip, session: request.body.credential },
    });
    return options.authService.oauth({
      ...request.body,
      userAgent: request.headers['user-agent'],
      ipAddress: request.ip,
    });
  });

  app.post<{ Body: { refreshToken: string } }>(
    '/auth/logout',
    async (request, reply) => {
      await options.actionQuotaGuard.enforce({
        action: 'auth.logout',
        dimensions: { ip: request.ip, session: request.body.refreshToken },
      });
      await options.authService.logout({
        refreshToken: request.body.refreshToken,
      });
      reply.code(204).send();
    },
  );
};

export default authRoute;
