// Day 140 DEC-04 retention, approved by the product owner on 01/12/2026.
// See docs/qa/security/day140/DEC04_RETENTION_PROPOSAL_20261201.md.

export const RETENTION_RULES = [
  'rescue_drafts',
  'rescue_private_locations',
  'expired_sessions',
  'idempotency_records',
  'stale_upload_sessions',
  'soft_deleted_media',
  'outbox_events',
  'deleted_pets',
] as const;

export type RetentionRuleId = (typeof RETENTION_RULES)[number];

const DAY_MS = 24 * 60 * 60 * 1000;

const RETENTION_PERIOD_MS: Record<RetentionRuleId, number> = {
  rescue_drafts: 30 * DAY_MS,
  rescue_private_locations: 30 * DAY_MS,
  expired_sessions: 30 * DAY_MS,
  idempotency_records: 0,
  stale_upload_sessions: DAY_MS,
  soft_deleted_media: 30 * DAY_MS,
  outbox_events: 30 * DAY_MS,
  deleted_pets: 30 * DAY_MS,
};

export const DEFAULT_RETENTION_LIMIT = 200;

export type RetentionCandidate = {
  id: string;
  storageKeys: string[];
  // Set when every photo of this pet has to go before the row does.
  petPhotosOf?: string;
};

export interface RetentionStore {
  find(
    rule: RetentionRuleId,
    cutoff: Date,
    limit: number,
  ): Promise<RetentionCandidate[]>;
  delete(rule: RetentionRuleId, ids: string[]): Promise<number>;
}

export interface RetentionObjectStorage {
  deleteObject(storageKey: string): Promise<void>;
  deletePetPhotos(petId: string): Promise<void>;
}

export type RetentionRuleReport = {
  cutoff: string;
  candidates: number;
  deleted: number;
  storageFailures: number;
};

export type RetentionReport = {
  ranAt: string;
  dryRun: boolean;
  limit: number;
  rules: Record<RetentionRuleId, RetentionRuleReport>;
};

export const retentionCutoffs = (now: Date) =>
  Object.fromEntries(
    RETENTION_RULES.map((rule) => [
      rule,
      new Date(now.getTime() - RETENTION_PERIOD_MS[rule]),
    ]),
  ) as Record<RetentionRuleId, Date>;

// A row is deleted only after all its files are gone, so a storage outage
// leaves the row in place for the next run instead of orphaning files.
const deleteCandidateFiles = async (
  storage: RetentionObjectStorage,
  candidates: RetentionCandidate[],
) => {
  const outcomes = await Promise.all(
    candidates.map(async (candidate) => {
      const results = await Promise.allSettled([
        ...candidate.storageKeys.map((key) => storage.deleteObject(key)),
        ...(candidate.petPhotosOf
          ? [storage.deletePetPhotos(candidate.petPhotosOf)]
          : []),
      ]);
      return {
        id: candidate.id,
        ok: results.every((result) => result.status === 'fulfilled'),
      };
    }),
  );
  return {
    deletableIds: outcomes.filter((o) => o.ok).map((o) => o.id),
    failures: outcomes.filter((o) => !o.ok).length,
  };
};

type RunDataRetentionInput = {
  store: RetentionStore;
  storage: RetentionObjectStorage;
  now: Date;
  dryRun: boolean;
  limit?: number;
};

const runRule = async (
  {
    store,
    storage,
    dryRun,
    limit,
  }: Required<Omit<RunDataRetentionInput, 'now'>>,
  rule: RetentionRuleId,
  cutoff: Date,
): Promise<RetentionRuleReport> => {
  const candidates = await store.find(rule, cutoff, limit);
  const base = {
    cutoff: cutoff.toISOString(),
    candidates: candidates.length,
    deleted: 0,
    storageFailures: 0,
  };
  if (dryRun || candidates.length === 0) return base;

  const { deletableIds, failures } = await deleteCandidateFiles(
    storage,
    candidates,
  );
  const deleted =
    deletableIds.length > 0 ? await store.delete(rule, deletableIds) : 0;
  return { ...base, deleted, storageFailures: failures };
};

// Rules run one after another so a large batch never holds several delete
// transactions open on the database at once.
export const runDataRetention = async ({
  store,
  storage,
  now,
  dryRun,
  limit = DEFAULT_RETENTION_LIMIT,
}: RunDataRetentionInput): Promise<RetentionReport> => {
  const cutoffs = retentionCutoffs(now);
  const rules = await RETENTION_RULES.reduce(
    async (previous, rule) => ({
      ...(await previous),
      [rule]: await runRule(
        { store, storage, dryRun, limit },
        rule,
        cutoffs[rule],
      ),
    }),
    Promise.resolve({} as Record<RetentionRuleId, RetentionRuleReport>),
  );
  return { ranAt: now.toISOString(), dryRun, limit, rules };
};
