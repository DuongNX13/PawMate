import Fastify, { type FastifyServerOptions } from 'fastify';
import {
  loadEnv,
  resolveAppFeatureAvailability,
  validateAppConfig,
  type AppConfig,
} from './config/env';
import { AppError } from './errors/app-error';
import { REQUEST_ERROR_CODES } from './errors/error-codes';
import {
  DATABASE_RETRY_SECONDS,
  isDatabaseOutage,
} from './infrastructure/database-outage';
import { getPrismaClient } from './infrastructure/prisma';
import { getRedisClient } from './infrastructure/redis';
import {
  createSupabaseRescueMediaStorage,
  type RescueMediaStorage,
} from './infrastructure/rescue-media-storage';
import { PrismaAccountDeletionStore } from './features/account/persistence/prisma-account-deletion-store';
import { PrismaAdoptionRepository } from './features/adoption/persistence/prisma-adoption-repository';
import { PrismaChatRepository } from './features/chat/persistence/prisma-chat-repository';
import { PrismaSafetyRepository } from './features/safety/persistence/prisma-safety-repository';
import { PrismaRescueRepository } from './features/rescue/persistence/prisma-rescue-repository';
import { createSupabaseAccountPurger } from './infrastructure/supabase-account-purger';
import { createAccountDeletionGateway } from './integrations/supabase-account-deletion-gateway';
import { createSupabaseEmailVerificationGateway } from './integrations/supabase-auth-gateway';
import { createSupabasePasswordRecoveryGateway } from './integrations/supabase-password-recovery-gateway';
import { createOAuthVerifier } from './integrations/oauth-verifier';
import { PrismaAuthUserStore } from './repositories/prisma-auth-user-store';
import { PrismaHealthRecordStore } from './repositories/prisma-health-record-store';
import { PrismaNotificationStore } from './repositories/prisma-notification-store';
import { PrismaPetStore } from './repositories/prisma-pet-store';
import { PrismaReminderStore } from './repositories/prisma-reminder-store';
import { createReminderPreferenceReader } from './repositories/reminder-preference';
import { PrismaReviewStore } from './repositories/prisma-review-store';
import { PrismaVetNearbyStore } from './repositories/prisma-vet-nearby-store';
import { RedisAuthSessionStore } from './repositories/redis-auth-session-store';
import {
  createActionQuotaGuard,
  createNoopActionQuotaGuard,
  type ActionQuotaGuard,
} from './security/distributed-action-quota';
import { createBoundedOAuthVerifier } from './security/bounded-provider-operation';
import { createQuotaProtectedAccountDeletionGateway } from './security/quota-account-deletion-gateway';
import { createQuotaProtectedEmailVerificationGateway } from './security/quota-email-verification-gateway';
import { createQuotaProtectedPasswordRecoveryGateway } from './security/quota-password-recovery-gateway';
import { RedisActionQuotaStore } from './security/redis-action-quota-store';
import accountRoute from './routes/account';
import { createReviewPhotoOwnershipCheck } from './infrastructure/review-photo-storage';
import adoptionChatRoute from './routes/adoption-chat';
import adoptionRoute from './routes/adoption';
import authRoute from './routes/auth';
import healthRoute, { type ReadinessCheck } from './routes/health';
import notificationRoute from './routes/notifications';
import petRoute from './routes/pets';
import { refuseUnreadableRequests } from './routes/request-shape';
import meTermsRoute from './routes/me-terms';
import preferenceRoute from './routes/preferences';
import rescueRoute from './routes/rescue';
import vetRoute from './routes/vets';
import safetyRoute from './routes/safety';
import webRoute from './routes/web';
import {
  createAccountDeletionService,
  type AccountDeletionGateway,
  type AccountDeletionService,
} from './services/account/account-deletion-service';
import {
  createAdoptionChatService,
  type AdoptionChatService,
} from './services/adoption/adoption-chat-service';
import {
  createAdoptionService,
  type AdoptionService,
} from './services/adoption/adoption-service';
import {
  createAuthService,
  type AuthService,
  type EmailVerificationDispatchResult,
  type OAuthIdentity,
  type PasswordRecoveryGateway,
} from './services/auth/auth-service';
import { createPetService, type PetService } from './services/pets/pet-service';
import {
  createPreferenceService,
  type PreferenceService,
} from './services/preferences/preference-service';
import { PrismaPreferenceRepository } from './features/preferences/persistence/prisma-preference-repository';
import {
  createHealthRecordService,
  type HealthRecordService,
} from './services/health/health-record-service';
import {
  createNotificationService,
  type NotificationService,
} from './services/notifications/notification-service';
import {
  createReminderService,
  type ReminderService,
} from './services/reminders/reminder-service';
import {
  createReviewService,
  type ReviewService,
} from './services/reviews/review-service';
import {
  createRescueMediaService,
  type RescueMediaService,
} from './services/rescue/rescue-media-service';
import {
  createRescueReadService,
  type RescueReadService,
} from './services/rescue/rescue-read-service';
import {
  createRescueWriteService,
  type RescueWriteService,
} from './services/rescue/rescue-write-service';
import {
  createSafetyService,
  type SafetyService,
} from './services/safety/safety-service';
import { createVetService, type VetService } from './services/vets/vet-service';
import { registerSecurityHeaders } from './infrastructure/security-headers';

export type AppDependencies = {
  config?: AppConfig;
  authService?: AuthService;
  accountDeletionService?: AccountDeletionService;
  accountDeletionGateway?: AccountDeletionGateway;
  adoptionChatService?: AdoptionChatService;
  adoptionService?: AdoptionService;
  healthRecordService?: HealthRecordService;
  reminderService?: ReminderService;
  notificationService?: NotificationService;
  petService?: PetService;
  preferenceService?: PreferenceService;
  rescueMediaStorage?: RescueMediaStorage;
  rescueMediaService?: RescueMediaService;
  rescueReadService?: RescueReadService;
  rescueWriteService?: RescueWriteService;
  safetyService?: SafetyService;
  vetService?: VetService;
  reviewService?: ReviewService;
  readinessChecks?: ReadinessCheck[];
  oauthVerifier?: {
    verify: (
      provider: 'google' | 'apple',
      credential: string,
      context?: {
        accessToken?: string;
        nonce?: string;
        redirectUri?: string;
      },
    ) => Promise<OAuthIdentity>;
  };
  emailVerificationGateway?: {
    sendEmailVerification: (user: {
      id: string;
      email: string;
      displayName?: string;
      password: string;
    }) => Promise<EmailVerificationDispatchResult>;
    verifyEmailToken: (
      input: { tokenHash: string } | { email: string; token: string },
    ) => Promise<{ email: string }>;
    resendEmailVerification: (input: { email: string }) => Promise<void>;
  };
  passwordRecoveryGateway?: PasswordRecoveryGateway;
  actionQuotaGuard?: ActionQuotaGuard;
};

const needsPrimaryPersistence = (dependencies: AppDependencies) =>
  !dependencies.authService ||
  !dependencies.petService ||
  !dependencies.healthRecordService ||
  !dependencies.reminderService ||
  !dependencies.notificationService ||
  !dependencies.vetService ||
  !dependencies.reviewService;

const needsFeaturePersistence = (dependencies: AppDependencies) =>
  !dependencies.rescueReadService ||
  !dependencies.rescueWriteService ||
  !dependencies.rescueMediaService ||
  !dependencies.adoptionService ||
  !dependencies.adoptionChatService ||
  !dependencies.preferenceService ||
  !dependencies.safetyService;

const resolvePrisma = (config: AppConfig, dependencies: AppDependencies) =>
  config.databaseUrl &&
  (config.nodeEnv === 'production' ||
    needsPrimaryPersistence(dependencies) ||
    needsFeaturePersistence(dependencies))
    ? getPrismaClient(config.databaseUrl)
    : undefined;

const createServer = (config: AppConfig, options: FastifyServerOptions) =>
  Fastify({
    ...options,
    logger: options.logger ?? true,
    bodyLimit: options.bodyLimit ?? 1024 * 1024,
    requestTimeout: options.requestTimeout ?? 15_000,
    trustProxy:
      config.trustedProxyCidrs && config.trustedProxyCidrs.length > 0
        ? config.trustedProxyCidrs
        : false,
  });

/** The framework explains itself in English; people read these in the app. */
const clientErrorMessage = (statusCode: number) =>
  statusCode === 413 ? 'Dữ liệu gửi lên quá lớn.' : 'Yêu cầu không hợp lệ.';

const appErrorResponse = (error: AppError, requestId: string) => ({
  success: false,
  error: {
    code: error.code,
    message: error.message,
    ...(error.field ? { field: error.field } : {}),
  },
  requestId,
});

export const buildApp = (
  options: FastifyServerOptions = {},
  dependencies: AppDependencies = {},
) => {
  const config = validateAppConfig(dependencies.config ?? loadEnv());
  const featureAvailability = resolveAppFeatureAvailability(config);
  const app = createServer(config, options);
  registerSecurityHeaders(app);
  refuseUnreadableRequests(app);
  const prisma = resolvePrisma(config, dependencies);
  const redis =
    config.redisUrl &&
    (config.nodeEnv === 'production' || !dependencies.authService)
      ? getRedisClient(config.redisUrl)
      : undefined;
  const resolveActionQuotaGuard = () => {
    const actionQuotaGuard =
      dependencies.actionQuotaGuard ??
      (redis
        ? createActionQuotaGuard({
            store: new RedisActionQuotaStore(redis),
            secret: config.auth.accessTokenSecret,
            onBudgetWarning: ({ action, thresholdPercent }) => {
              app.log.warn({
                event: 'quota_budget_threshold_crossed',
                action,
                thresholdPercent,
              });
            },
          })
        : createNoopActionQuotaGuard());
    return actionQuotaGuard;
  };
  const actionQuotaGuard = resolveActionQuotaGuard();
  const resolveAuthService = () => {
    const rawEmailVerificationGateway =
      dependencies.emailVerificationGateway ??
      createSupabaseEmailVerificationGateway(config);
    const emailVerificationGateway = rawEmailVerificationGateway
      ? createQuotaProtectedEmailVerificationGateway(
          rawEmailVerificationGateway,
          actionQuotaGuard,
        )
      : undefined;
    const rawPasswordRecoveryGateway =
      dependencies.passwordRecoveryGateway ??
      createSupabasePasswordRecoveryGateway(config);
    const passwordRecoveryGateway = rawPasswordRecoveryGateway
      ? createQuotaProtectedPasswordRecoveryGateway(
          rawPasswordRecoveryGateway,
          actionQuotaGuard,
          (error) =>
            app.log.warn(
              {
                reason: 'password-reset-send-failed',
                code: error instanceof AppError ? error.code : undefined,
              },
              'Password reset code was not sent',
            ),
        )
      : undefined;
    const rawOAuthVerifier =
      dependencies.oauthVerifier ?? createOAuthVerifier(config);
    const oauthVerifier = rawOAuthVerifier
      ? createBoundedOAuthVerifier(rawOAuthVerifier)
      : undefined;

    const authService =
      dependencies.authService ??
      createAuthService({
        config,
        userStore: prisma ? new PrismaAuthUserStore(prisma) : undefined,
        sessionStore: redis ? new RedisAuthSessionStore(redis) : undefined,
        oauthVerifier,
        emailVerificationGateway,
        passwordRecoveryGateway,
        logger: app.log,
      });
    return authService;
  };
  const authService = resolveAuthService();
  const resolvePetAndHealth = () => {
    const petService =
      dependencies.petService ??
      createPetService(config, {
        store: prisma ? new PrismaPetStore(prisma) : undefined,
      });
    const healthRecordService =
      dependencies.healthRecordService ??
      createHealthRecordService({
        petReader: petService,
        store: prisma ? new PrismaHealthRecordStore(prisma) : undefined,
      });
    return { petService, healthRecordService };
  };
  const { petService, healthRecordService } = resolvePetAndHealth();
  const resolveCareServices = () => {
    const notificationService =
      dependencies.notificationService ??
      createNotificationService({
        store: prisma ? new PrismaNotificationStore(prisma) : undefined,
      });
    const reminderService =
      dependencies.reminderService ??
      createReminderService({
        petReader: petService,
        notificationService,
        store: prisma ? new PrismaReminderStore(prisma) : undefined,
        wantsNotification: prisma
          ? createReminderPreferenceReader(prisma)
          : undefined,
      });
    const vetService =
      dependencies.vetService ??
      createVetService({
        nearbyStore: prisma ? new PrismaVetNearbyStore(prisma) : undefined,
        onRatingsError: (error) =>
          app.log.warn({ err: error }, 'Vet ratings are unavailable'),
      });
    const reviewService =
      dependencies.reviewService ??
      createReviewService({
        vetReader: vetService,
        isOwnPhoto: createReviewPhotoOwnershipCheck(config),
        store: prisma ? new PrismaReviewStore(prisma) : undefined,
      });
    return { notificationService, reminderService, vetService, reviewService };
  };
  const { notificationService, reminderService, vetService, reviewService } =
    resolveCareServices();
  const resolveRescueServices = () => {
    const rescueRepository = prisma
      ? new PrismaRescueRepository(prisma)
      : undefined;
    const rescueReadService =
      dependencies.rescueReadService ??
      createRescueReadService({
        repository: rescueRepository,
      });
    const rescueWriteService =
      dependencies.rescueWriteService ??
      createRescueWriteService({ repository: rescueRepository });
    const mediaStorage =
      dependencies.rescueMediaStorage ??
      createSupabaseRescueMediaStorage(config);
    const chatRepository = prisma
      ? new PrismaChatRepository(prisma)
      : undefined;
    const rescueMediaService =
      dependencies.rescueMediaService ??
      createRescueMediaService({
        repository: rescueRepository,
        chatRepository,
        storage: mediaStorage,
        featureAvailability,
      });
    return {
      rescueReadService,
      rescueWriteService,
      rescueMediaService,
      mediaStorage,
      chatRepository,
    };
  };
  const {
    rescueReadService,
    rescueWriteService,
    rescueMediaService,
    mediaStorage,
    chatRepository,
  } = resolveRescueServices();
  const resolveAccountDeletionService = () => {
    const store = prisma ? new PrismaAccountDeletionStore(prisma) : undefined;
    const gateway =
      dependencies.accountDeletionGateway ??
      createAccountDeletionGateway(config);
    return createAccountDeletionService({
      store,
      gateway: gateway
        ? createQuotaProtectedAccountDeletionGateway(gateway, actionQuotaGuard)
        : undefined,
      purger: store
        ? createSupabaseAccountPurger(config, store, mediaStorage)
        : undefined,
      revokeAllSessions: (userId) => authService.revokeAllSessions(userId),
      logger: app.log,
    });
  };
  const accountDeletionService =
    dependencies.accountDeletionService ?? resolveAccountDeletionService();
  const resolveAdoptionAndPreferences = () => {
    const adoptionService =
      dependencies.adoptionService ??
      createAdoptionService({
        repository: prisma ? new PrismaAdoptionRepository(prisma) : undefined,
      });
    const adoptionChatService =
      dependencies.adoptionChatService ??
      createAdoptionChatService({
        repository: chatRepository,
        storage: mediaStorage,
      });
    const preferenceService =
      dependencies.preferenceService ??
      createPreferenceService({
        repository: prisma ? new PrismaPreferenceRepository(prisma) : undefined,
      });
    return { adoptionService, adoptionChatService, preferenceService };
  };
  const { adoptionService, adoptionChatService, preferenceService } =
    resolveAdoptionAndPreferences();
  const resolveReadinessChecks = () => {
    const readinessChecks: ReadinessCheck[] = dependencies.readinessChecks ?? [
      ...(prisma
        ? [
            {
              name: 'database',
              check: async () => {
                await prisma.$queryRawUnsafe('SELECT 1');
                return true;
              },
            },
          ]
        : []),
      ...(redis
        ? [
            {
              name: 'redis',
              check: async () => {
                if (redis.status === 'wait') await redis.connect();
                return (await redis.ping()) === 'PONG';
              },
            },
          ]
        : []),
    ];
    return readinessChecks;
  };
  const readinessChecks = resolveReadinessChecks();

  if (prisma) {
    app.addHook('onClose', async () => {
      await prisma.$disconnect();
    });
  }

  if (redis) {
    app.addHook('onClose', async () => {
      redis.disconnect();
    });
  }

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      if (error.retryAfterSeconds !== undefined) {
        reply.header('Retry-After', String(error.retryAfterSeconds));
      }
      reply.status(error.statusCode).send(appErrorResponse(error, request.id));
      return;
    }

    const fastifyError = error as {
      code?: string;
      message?: string;
      statusCode?: number;
    };
    const statusCode =
      typeof fastifyError.statusCode === 'number'
        ? fastifyError.statusCode
        : 500;

    if (statusCode >= 400 && statusCode < 500) {
      reply.status(statusCode).send({
        success: false,
        error: {
          code: fastifyError.code ?? 'REQ_001',
          message: clientErrorMessage(statusCode),
        },
        requestId: request.id,
      });
      return;
    }

    const databaseIsAway = isDatabaseOutage(error);
    const code = databaseIsAway
      ? REQUEST_ERROR_CODES.databaseUnavailable
      : 'SYS_001';
    if (config.nodeEnv === 'production') {
      request.log.error(
        {
          code,
          errorName: error instanceof Error ? error.name : 'UnknownError',
        },
        'Unhandled request error',
      );
    } else {
      request.log.error(error);
    }
    if (databaseIsAway) {
      reply.header('Retry-After', String(DATABASE_RETRY_SECONDS));
    }
    reply.status(databaseIsAway ? 503 : 500).send({
      success: false,
      error: {
        code,
        message: 'Hệ thống đang gặp lỗi. Vui lòng thử lại.',
      },
      requestId: request.id,
    });
  });

  app.register(healthRoute, { readinessChecks });
  app.register(authRoute, { authService, actionQuotaGuard });
  app.register(accountRoute, { accountDeletionService, actionQuotaGuard });
  app.register(petRoute, {
    authService,
    petService,
    healthRecordService,
    reminderService,
  });
  app.register(meTermsRoute, { authService, actionQuotaGuard });
  app.register(safetyRoute, {
    authService,
    actionQuotaGuard,
    safetyService:
      dependencies.safetyService ??
      createSafetyService({
        repository: prisma ? new PrismaSafetyRepository(prisma) : undefined,
      }),
  });
  app.register(preferenceRoute, {
    authService,
    preferenceService,
  });
  app.register(notificationRoute, {
    authService,
    notificationService,
    reminderService,
  });
  app.register(rescueRoute, {
    authService,
    actionQuotaGuard,
    rescueMediaService,
    rescueReadService,
    rescueWriteService,
    featureAvailability,
  });
  app.register(adoptionRoute, {
    authService,
    adoptionService,
    actionQuotaGuard,
  });
  app.register(adoptionChatRoute, {
    authService,
    adoptionChatService,
    actionQuotaGuard,
  });
  app.register(vetRoute, {
    config,
    authService,
    vetService,
    reviewService,
    actionQuotaGuard,
  });
  app.register(webRoute);

  return app;
};
