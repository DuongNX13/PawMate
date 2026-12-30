import { type PrismaClient } from '@prisma/client';

import { PURGE_EVENT } from '../features/account/persistence/prisma-account-deletion-store';
import { type RescueMediaStorage } from '../infrastructure/rescue-media-storage';
import {
  type RetentionCandidate,
  type RetentionObjectStorage,
  type RetentionRuleId,
  type RetentionStore,
} from './data-retention-job';

const UNFINISHED_MEDIA_STATUSES = [
  'requested',
  'uploaded',
  'rejected',
] as const;

// An unfinished account deletion lists the files and sign-in identity still to
// remove, so its event stays until the purge is done, however old it is.
const NOT_AN_OPEN_PURGE = {
  NOT: { eventType: PURGE_EVENT, processedAt: null },
};

const noFiles = (rows: { id: string }[]): RetentionCandidate[] =>
  rows.map((row) => ({ id: row.id, storageKeys: [] }));

type Finder = (
  prisma: PrismaClient,
  cutoff: Date,
  take: number,
) => Promise<RetentionCandidate[]>;

const finders: Record<RetentionRuleId, Finder> = {
  async rescue_drafts(prisma, cutoff, take) {
    const drafts = await prisma.rescueCaseDraft.findMany({
      where: { publishedAt: null, updatedAt: { lt: cutoff } },
      select: { id: true, media: { select: { storageKey: true } } },
      orderBy: { updatedAt: 'asc' },
      take,
    });
    return drafts.map((draft) => ({
      id: draft.id,
      storageKeys: draft.media.map((media) => media.storageKey),
    }));
  },
  async rescue_private_locations(prisma, cutoff, take) {
    const rows = await prisma.rescueCasePrivateLocation.findMany({
      where: {
        case: {
          OR: [
            { status: 'found', updatedAt: { lt: cutoff } },
            { deletedAt: { lt: cutoff } },
          ],
        },
      },
      select: { caseId: true },
      take,
    });
    return noFiles(rows.map((row) => ({ id: row.caseId })));
  },
  async expired_sessions(prisma, cutoff, take) {
    return noFiles(
      await prisma.session.findMany({
        where: { expiresAt: { lt: cutoff } },
        select: { id: true },
        take,
      }),
    );
  },
  async idempotency_records(prisma, cutoff, take) {
    return noFiles(
      await prisma.idempotencyRecord.findMany({
        where: { expiresAt: { lt: cutoff } },
        select: { id: true },
        take,
      }),
    );
  },
  async stale_upload_sessions(prisma, cutoff, take) {
    const rows = await prisma.mediaUploadSession.findMany({
      where: { completedAt: null, uploadExpiresAt: { lt: cutoff } },
      select: { mediaId: true, stagingStorageKey: true },
      take,
    });
    return rows.map((row) => ({
      id: row.mediaId,
      storageKeys: [row.stagingStorageKey],
    }));
  },
  async soft_deleted_media(prisma, cutoff, take) {
    const rows = await prisma.mediaAsset.findMany({
      // An adoption listing kept for its requests still points at its photo
      // row; account deletion already removed the file.
      where: { deletedAt: { lt: cutoff }, adoptionHeroFor: { none: {} } },
      select: { id: true, storageKey: true },
      take,
    });
    return rows.map((row) => ({ id: row.id, storageKeys: [row.storageKey] }));
  },
  async outbox_events(prisma, cutoff, take) {
    return noFiles(
      await prisma.outboxEvent.findMany({
        where: { occurredAt: { lt: cutoff }, ...NOT_AN_OPEN_PURGE },
        select: { id: true },
        orderBy: { occurredAt: 'asc' },
        take,
      }),
    );
  },
  async deleted_pets(prisma, cutoff, take) {
    const pets = await prisma.pet.findMany({
      where: { deletedAt: { lt: cutoff } },
      select: { id: true },
      orderBy: { deletedAt: 'asc' },
      take,
    });
    return pets.map(({ id }) => ({ id, storageKeys: [], petPhotosOf: id }));
  },
};

type Deleter = (prisma: PrismaClient, ids: string[]) => Promise<number>;

const deleters: Record<RetentionRuleId, Deleter> = {
  async rescue_drafts(prisma, ids) {
    const result = await prisma.rescueCaseDraft.deleteMany({
      where: { id: { in: ids }, publishedAt: null },
    });
    return result.count;
  },
  // The published case's source draft also holds the exact coordinates, so
  // both copies go in one transaction.
  async rescue_private_locations(prisma, caseIds) {
    const [, removed] = await prisma.$transaction([
      prisma.rescueCaseDraft.updateMany({
        where: { publishedCase: { id: { in: caseIds } } },
        data: {
          exactLatitude: null,
          exactLongitude: null,
          formattedAddress: null,
        },
      }),
      prisma.rescueCasePrivateLocation.deleteMany({
        where: { caseId: { in: caseIds } },
      }),
    ]);
    return removed.count;
  },
  async expired_sessions(prisma, ids) {
    return (await prisma.session.deleteMany({ where: { id: { in: ids } } }))
      .count;
  },
  async idempotency_records(prisma, ids) {
    return (
      await prisma.idempotencyRecord.deleteMany({ where: { id: { in: ids } } })
    ).count;
  },
  // Only the upload session goes; the media row is removed too when it never
  // finished, but an attached asset keeps its row.
  async stale_upload_sessions(prisma, mediaIds) {
    const [sessions] = await prisma.$transaction([
      prisma.mediaUploadSession.deleteMany({
        where: { mediaId: { in: mediaIds }, completedAt: null },
      }),
      prisma.mediaAsset.deleteMany({
        where: {
          id: { in: mediaIds },
          status: { in: [...UNFINISHED_MEDIA_STATUSES] },
        },
      }),
    ]);
    return sessions.count;
  },
  async soft_deleted_media(prisma, ids) {
    return (
      await prisma.mediaAsset.deleteMany({
        where: { id: { in: ids }, deletedAt: { not: null } },
      })
    ).count;
  },
  async outbox_events(prisma, ids) {
    return (
      await prisma.outboxEvent.deleteMany({
        where: { id: { in: ids }, ...NOT_AN_OPEN_PURGE },
      })
    ).count;
  },
  // Health records and reminders go with the pet through their foreign keys.
  async deleted_pets(prisma, ids) {
    return (
      await prisma.pet.deleteMany({
        where: { id: { in: ids }, deletedAt: { not: null } },
      })
    ).count;
  },
};

export const createPrismaRetentionStore = (
  prisma: PrismaClient,
): RetentionStore => ({
  find: (rule, cutoff, limit) => finders[rule](prisma, cutoff, limit),
  delete: (rule, ids) => deleters[rule](prisma, ids),
});

// A media key can live in the staging, public or private bucket; removing a
// key that is absent from a bucket is a no-op in Supabase Storage.
export const createRetentionObjectStorage = (
  storage: RescueMediaStorage,
): Pick<RetentionObjectStorage, 'deleteObject'> => ({
  async deleteObject(storageKey) {
    await storage.deleteStagingObject(storageKey);
    await storage.deletePublicObject(storageKey);
    await storage.deletePrivateObject(storageKey);
  },
});
