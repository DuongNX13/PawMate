import {
  RETENTION_RULES,
  type RetentionRuleId,
  type RetentionStore,
  retentionCutoffs,
  runDataRetention,
} from '../src/jobs/data-retention-job';
import { parseRetentionArgs } from '../src/jobs/run-data-retention';

// Day 140 DEC-04 (approved 01/12/2026): nothing on the backend ever expired
// private GPS, stale sessions with IPs, dead uploads or soft-deleted media.

const now = new Date('2026-12-01T00:00:00.000Z');
const day = 24 * 60 * 60 * 1000;

type Row = {
  id: string;
  storageKeys: string[];
  petPhotosOf?: string;
  cutoff?: Date;
};

const fakeStore = (rows: Partial<Record<RetentionRuleId, Row[]>>) => {
  const remaining = new Map(
    RETENTION_RULES.map((rule) => [rule, [...(rows[rule] ?? [])]]),
  );
  const seenCutoffs = new Map<RetentionRuleId, Date>();
  const store: RetentionStore = {
    async find(rule, cutoff, limit) {
      seenCutoffs.set(rule, cutoff);
      return (remaining.get(rule) ?? []).slice(0, limit);
    },
    async delete(rule, ids) {
      const before = remaining.get(rule) ?? [];
      const after = before.filter((row) => !ids.includes(row.id));
      remaining.set(rule, after);
      return before.length - after.length;
    },
  };
  return { store, remaining, seenCutoffs };
};

const fakeStorage = (failing: string[] = []) => {
  const deleted: string[] = [];
  const petPhotos: string[] = [];
  return {
    deleted,
    petPhotos,
    storage: {
      async deletePetPhotos(petId: string) {
        if (failing.includes(petId)) throw new Error('storage down');
        petPhotos.push(petId);
      },
      async deleteObject(key: string) {
        if (failing.includes(key)) throw new Error('storage down');
        deleted.push(key);
      },
    },
  };
};

describe('Day 140 data retention job', () => {
  it('uses the approved deadlines for every rule', () => {
    const cutoffs = retentionCutoffs(now);
    expect(cutoffs.rescue_drafts.getTime()).toBe(now.getTime() - 30 * day);
    expect(cutoffs.rescue_private_locations.getTime()).toBe(
      now.getTime() - 30 * day,
    );
    expect(cutoffs.expired_sessions.getTime()).toBe(now.getTime() - 30 * day);
    expect(cutoffs.idempotency_records.getTime()).toBe(now.getTime());
    expect(cutoffs.stale_upload_sessions.getTime()).toBe(now.getTime() - day);
    expect(cutoffs.soft_deleted_media.getTime()).toBe(now.getTime() - 30 * day);
    expect(cutoffs.outbox_events.getTime()).toBe(now.getTime() - 30 * day);
    expect(cutoffs.deleted_pets.getTime()).toBe(now.getTime() - 30 * day);
  });

  it('dry run only counts and deletes nothing', async () => {
    const { store, remaining } = fakeStore({
      rescue_drafts: [{ id: 'd1', storageKeys: ['m1'] }],
      expired_sessions: [
        { id: 's1', storageKeys: [] },
        { id: 's2', storageKeys: [] },
      ],
    });
    const { storage, deleted } = fakeStorage();

    const report = await runDataRetention({
      store,
      storage,
      now,
      dryRun: true,
    });

    expect(report.dryRun).toBe(true);
    expect(report.rules.rescue_drafts.candidates).toBe(1);
    expect(report.rules.expired_sessions.candidates).toBe(2);
    expect(report.rules.expired_sessions.deleted).toBe(0);
    expect(remaining.get('expired_sessions')).toHaveLength(2);
    expect(deleted).toEqual([]);
  });

  it('execute deletes rows and their storage objects, and a rerun deletes nothing more', async () => {
    const { store, remaining, seenCutoffs } = fakeStore({
      rescue_drafts: [{ id: 'd1', storageKeys: ['m1', 'm2'] }],
      soft_deleted_media: [{ id: 'm9', storageKeys: ['m9'] }],
      idempotency_records: [{ id: 'i1', storageKeys: [] }],
    });
    const { storage, deleted } = fakeStorage();

    const first = await runDataRetention({
      store,
      storage,
      now,
      dryRun: false,
    });
    const second = await runDataRetention({
      store,
      storage,
      now,
      dryRun: false,
    });

    expect(first.rules.rescue_drafts.deleted).toBe(1);
    expect(first.rules.soft_deleted_media.deleted).toBe(1);
    expect(first.rules.idempotency_records.deleted).toBe(1);
    expect(deleted.sort()).toEqual(['m1', 'm2', 'm9']);
    expect(remaining.get('rescue_drafts')).toHaveLength(0);
    expect(Object.values(second.rules).every((r) => r.deleted === 0)).toBe(
      true,
    );
    expect(seenCutoffs.get('stale_upload_sessions')?.getTime()).toBe(
      now.getTime() - day,
    );
  });

  it('keeps a row whose file could not be deleted and reports it for retry', async () => {
    const { store, remaining } = fakeStore({
      soft_deleted_media: [
        { id: 'ok', storageKeys: ['ok'] },
        { id: 'bad', storageKeys: ['bad'] },
      ],
    });
    const { storage } = fakeStorage(['bad']);

    const report = await runDataRetention({
      store,
      storage,
      now,
      dryRun: false,
    });

    expect(report.rules.soft_deleted_media.deleted).toBe(1);
    expect(report.rules.soft_deleted_media.storageFailures).toBe(1);
    expect(remaining.get('soft_deleted_media')?.map((r) => r.id)).toEqual([
      'bad',
    ]);
  });

  it('removes a deleted pet only after its photos are gone', async () => {
    const { store, remaining } = fakeStore({
      deleted_pets: [
        { id: 'p1', storageKeys: [], petPhotosOf: 'p1' },
        { id: 'p2', storageKeys: [], petPhotosOf: 'p2' },
      ],
    });
    const { storage, petPhotos, deleted } = fakeStorage(['p2']);

    const report = await runDataRetention({
      store,
      storage,
      now,
      dryRun: false,
    });

    expect(petPhotos).toEqual(['p1']);
    expect(deleted).toEqual([]);
    expect(report.rules.deleted_pets.deleted).toBe(1);
    expect(report.rules.deleted_pets.storageFailures).toBe(1);
    expect(remaining.get('deleted_pets')?.map((row) => row.id)).toEqual(['p2']);
  });

  it('processes at most the batch limit per rule', async () => {
    const many = Array.from({ length: 5 }, (_, i) => ({
      id: `s${i}`,
      storageKeys: [],
    }));
    const { store, remaining } = fakeStore({ expired_sessions: many });
    const { storage } = fakeStorage();

    const report = await runDataRetention({
      store,
      storage,
      now,
      dryRun: false,
      limit: 2,
    });

    expect(report.rules.expired_sessions.deleted).toBe(2);
    expect(remaining.get('expired_sessions')).toHaveLength(3);
  });
});

describe('Day 140 retention CLI arguments', () => {
  it('defaults to a dry run and only deletes with --execute', () => {
    expect(parseRetentionArgs([])).toEqual({ dryRun: true, limit: 200 });
    expect(parseRetentionArgs(['--execute', '--limit=50'])).toEqual({
      dryRun: false,
      limit: 50,
    });
    expect(() => parseRetentionArgs(['--limit=0'])).toThrow();
  });
});
