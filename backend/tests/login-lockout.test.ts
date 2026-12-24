import { AUTH_ERROR_CODES } from '../src/errors/error-codes';
import { createAuthService } from '../src/services/auth/auth-service';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const EMAIL = 'locked@example.test';
const PASSWORD = 'StrongPass123!';
const REFUSED = {
  code: AUTH_ERROR_CODES.invalidCredentials,
  message: 'Email hoac mat khau khong dung.',
  statusCode: 401,
};

const signInAfterFailures = async (failures: number) => {
  const config = buildTestConfig();
  let time = new Date('2026-12-24T08:00:00.000Z').getTime();
  const service = createAuthService({ config, now: () => new Date(time) });
  const { userId } = await service.register({
    email: EMAIL,
    password: PASSWORD,
  });
  await service.markEmailVerified(userId);
  const login = (password: string) => service.login({ email: EMAIL, password });
  const fail = async (count: number): Promise<void> => {
    if (count === 0) return;
    await expect(login('WrongPass123!')).rejects.toMatchObject(REFUSED);
    await fail(count - 1);
  };
  await fail(failures);
  return {
    login,
    fail,
    wait: (minutes: number) => {
      time += minutes * 60_000;
    },
    limit: config.auth.maxLoginAttempts,
    lockoutMinutes: config.auth.lockoutMinutes,
  };
};

const LIMIT = buildTestConfig().auth.maxLoginAttempts;

describe('Login lockout (BUG-008)', () => {
  it('refuses the right password while locked, with the usual answer', async () => {
    const { login } = await signInAfterFailures(LIMIT);

    await expect(login(PASSWORD)).rejects.toMatchObject(REFUSED);
  });

  it('still accepts the right password before the limit', async () => {
    const { login } = await signInAfterFailures(LIMIT - 1);

    await expect(login(PASSWORD)).resolves.toHaveProperty('accessToken');
  });

  it('opens again after the lockout, even if tried meanwhile', async () => {
    const { login, fail, wait, lockoutMinutes } =
      await signInAfterFailures(LIMIT);
    wait(lockoutMinutes - 1);
    await fail(1);
    wait(1);

    await expect(login(PASSWORD)).resolves.toHaveProperty('accessToken');
  });

  it('gives a full set of attempts after the lockout', async () => {
    const { login, fail, wait, lockoutMinutes } =
      await signInAfterFailures(LIMIT);
    wait(lockoutMinutes);
    await fail(1);

    await expect(login(PASSWORD)).resolves.toHaveProperty('accessToken');
  });
});
