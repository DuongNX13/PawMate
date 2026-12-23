import {
  createAuthService,
  createInMemoryAuthUserStore,
} from '../src/services/auth/auth-service';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const EMAIL = 'owner@example.test';
const PASSWORD = 'OldPass123';

describe('Suspended accounts', () => {
  it('cannot sign in or keep an old session alive', async () => {
    const base = createInMemoryAuthUserStore();
    let suspendedAt: Date | undefined;
    const withSuspension = async (
      found: ReturnType<typeof base.findUserById>,
    ) => {
      const user = await found;
      return user && { ...user, suspendedAt };
    };
    const service = createAuthService({
      config: buildTestConfig(),
      userStore: {
        ...base,
        findUserByEmail: (email) => withSuspension(base.findUserByEmail(email)),
        findUserById: (id) => withSuspension(base.findUserById(id)),
      },
      emailVerificationGateway: {
        sendEmailVerification: async () => ({ status: 'auto-verified' }),
        verifyEmailToken: async () => ({ email: EMAIL }),
        resendEmailVerification: async () => undefined,
      },
    });
    await service.register({ email: EMAIL, password: PASSWORD });
    const session = await service.login({ email: EMAIL, password: PASSWORD });

    suspendedAt = new Date();

    const refusal = { code: 'AUTH_020', statusCode: 401 };
    await expect(
      service.refresh({ refreshToken: session.refreshToken }),
    ).rejects.toMatchObject(refusal);
    await expect(
      service.login({ email: EMAIL, password: PASSWORD }),
    ).rejects.toMatchObject(refusal);
    // A wrong password must not reveal the suspension.
    await expect(
      service.login({ email: EMAIL, password: 'WrongPass123' }),
    ).rejects.toMatchObject({ code: 'AUTH_003' });
    await expect(
      service.verifyAccessToken(session.accessToken),
    ).rejects.toMatchObject({ statusCode: 401 });
  });
});
