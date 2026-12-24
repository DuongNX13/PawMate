import {
  createAccountDeletionService,
  retryAccountPurges,
  type AccountDeletionStore,
  type AccountPurgeJob,
} from '../src/services/account/account-deletion-service';
import { runPendingAccountPurges } from '../src/jobs/run-data-retention';
import { AppError } from '../src/errors/app-error';

const EMAIL = 'owner@example.test';
const USER_ID = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-23T04:00:00.000Z');

const job: AccountPurgeJob = {
  id: 'job-1',
  providerUserId: 'sb-1',
  mediaKeys: ['media/a.jpg'],
  petIds: ['pet-1'],
  reviewPhotoUrls: ['https://cdn.test/review-photos/v/f/a.jpg'],
};

const setup = (activeUserId: string | undefined = USER_ID) => {
  const calls: string[] = [];
  const store: jest.Mocked<AccountDeletionStore> = {
    findActiveUserIdByEmail: jest.fn().mockResolvedValue(activeUserId),
    erase: jest.fn().mockImplementation(async () => {
      calls.push('erase');
      return job;
    }),
    eraseLeftovers: jest.fn().mockResolvedValue(undefined),
    listRecentlyDeletedUserIds: jest.fn().mockResolvedValue([]),
    listPendingPurges: jest.fn().mockResolvedValue([job]),
    completePurge: jest.fn().mockResolvedValue(undefined),
    failPurge: jest.fn().mockResolvedValue(undefined),
  };
  const gateway = {
    sendCode: jest.fn().mockResolvedValue(undefined),
    verifyCode: jest
      .fn()
      .mockResolvedValue({ email: EMAIL, providerUserId: 'sb-1' }),
  };
  const purger = { purge: jest.fn().mockResolvedValue(undefined) };
  const revokeAllSessions = jest.fn(async () => {
    calls.push('revoke');
  });
  const logger = { warn: jest.fn() };
  const service = createAccountDeletionService({
    store,
    gateway,
    purger,
    revokeAllSessions,
    logger,
    now: () => NOW,
  });
  return { calls, store, gateway, purger, revokeAllSessions, logger, service };
};

describe('Account deletion service', () => {
  it('sends a code to an existing account', async () => {
    const { service, gateway } = setup();
    await service.requestCode({ email: ' Owner@Example.test ' });
    expect(gateway.sendCode).toHaveBeenCalledWith({ email: EMAIL });
  });

  it('answers the same for an unknown email and sends nothing', async () => {
    const known = setup();
    const unknown = setup();
    unknown.store.findActiveUserIdByEmail.mockResolvedValue(undefined);

    expect(await unknown.service.requestCode({ email: EMAIL })).toEqual(
      await known.service.requestCode({ email: EMAIL }),
    );
    expect(unknown.gateway.sendCode).not.toHaveBeenCalled();
  });

  it('answers without waiting for a send that never settles', async () => {
    const { service, gateway } = setup();
    gateway.sendCode.mockReturnValue(new Promise(() => {}));
    await expect(service.requestCode({ email: EMAIL })).resolves.toEqual({
      message: expect.any(String),
    });
  });

  it('hides a failed send and logs it without the email', async () => {
    const { service, gateway, logger } = setup();
    gateway.sendCode.mockRejectedValue(new Error(`down for ${EMAIL}`));
    await expect(service.requestCode({ email: EMAIL })).resolves.toBeDefined();
    await new Promise(setImmediate);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logger.warn.mock.calls)).not.toContain(EMAIL);
  });

  it('erases nothing when the code is wrong', async () => {
    const { service, gateway, store, revokeAllSessions } = setup();
    gateway.verifyCode.mockRejectedValue(new AppError('AUTH_015', 'x', 400));
    await expect(
      service.confirm({ email: EMAIL, token: '000000' }),
    ).rejects.toMatchObject({ code: 'AUTH_015' });
    expect(store.erase).not.toHaveBeenCalled();
    expect(revokeAllSessions).not.toHaveBeenCalled();
  });

  it('erases nothing when the code belongs to another email', async () => {
    const { service, gateway, store } = setup();
    gateway.verifyCode.mockResolvedValue({
      email: 'other@example.test',
      providerUserId: 'sb-2',
    });
    await expect(
      service.confirm({ email: EMAIL, token: '123456' }),
    ).rejects.toMatchObject({ code: 'AUTH_015' });
    expect(store.erase).not.toHaveBeenCalled();
  });

  it('ends sessions before and after erasing', async () => {
    const { service, calls, store } = setup();
    await service.confirm({ email: EMAIL, token: ' 123456 ' });
    expect(calls).toEqual(['revoke', 'erase', 'revoke']);
    expect(store.erase).toHaveBeenCalledWith({
      userId: USER_ID,
      providerUserId: 'sb-1',
      now: NOW,
    });
  });

  it('keeps the erase job for a retry when files cannot be removed', async () => {
    const { service, purger, store } = setup();
    purger.purge.mockRejectedValue(new Error('storage down'));
    await expect(
      service.confirm({ email: EMAIL, token: '123456' }),
    ).resolves.toEqual({ message: expect.any(String) });
    expect(store.failPurge).toHaveBeenCalledWith(job.id, 'storage down');
    expect(store.completePurge).not.toHaveBeenCalled();
  });

  it('erases again what a request already in flight wrote', async () => {
    const { service, store, purger } = setup();
    const late = { ...job, id: 'late', petIds: ['pet-late'] };
    store.eraseLeftovers.mockResolvedValue(late);
    await service.confirm({ email: EMAIL, token: '123456' });
    expect(store.eraseLeftovers).toHaveBeenCalledWith({
      userId: USER_ID,
      now: NOW,
    });
    expect(purger.purge).toHaveBeenCalledWith(late);
  });

  it('sweeps accounts deleted in the last days during the daily job', async () => {
    const { purger, store } = setup();
    store.listRecentlyDeletedUserIds.mockResolvedValue([USER_ID]);
    await runPendingAccountPurges(store, purger, {
      dryRun: false,
      limit: 10,
      now: NOW,
    });
    expect(store.eraseLeftovers).toHaveBeenCalledWith({
      userId: USER_ID,
      now: NOW,
    });
  });

  it('retries pending jobs and reports the counts', async () => {
    const { purger, store } = setup();
    store.listPendingPurges.mockResolvedValue([job, { ...job, id: 'job-2' }]);
    purger.purge
      .mockRejectedValueOnce(new Error('storage down'))
      .mockResolvedValueOnce(undefined);
    await expect(
      retryAccountPurges(store, purger, { limit: 10, now: NOW }),
    ).resolves.toEqual({
      candidates: 2,
      completed: 1,
      failed: 1,
    });
    expect(store.completePurge).toHaveBeenCalledWith('job-2', NOW);
  });

  it('only counts pending jobs in a dry run', async () => {
    const { purger, store } = setup();
    await expect(
      runPendingAccountPurges(store, purger, {
        dryRun: true,
        limit: 10,
        now: NOW,
      }),
    ).resolves.toEqual({ candidates: 1, completed: 0, failed: 0 });
    expect(purger.purge).not.toHaveBeenCalled();
  });

  it('keeps jobs pending when storage is not configured', async () => {
    const { store } = setup();
    await expect(
      runPendingAccountPurges(store, undefined, {
        dryRun: false,
        limit: 10,
        now: NOW,
      }),
    ).resolves.toEqual({ candidates: 1, completed: 0, failed: 1 });
  });
});
