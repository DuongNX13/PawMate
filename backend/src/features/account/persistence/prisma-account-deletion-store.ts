import { randomUUID } from 'node:crypto';

import { type Prisma, type PrismaClient } from '@prisma/client';

import {
  type AccountDeletionStore,
  type AccountPurgeJob,
} from '../../../services/account/account-deletion-service';

export const DELETED_USER_NAME = 'Người dùng đã xóa tài khoản';
const DELETED_COMMENT = 'Bình luận đã bị xóa';
const DELETED_TEXT = 'Đã xóa';

export const PURGE_EVENT = 'account.purge.v1';
const MAX_ERROR_LENGTH = 500;
const ERASE_TIMEOUT_MS = 12_000;
const OPEN_REQUEST_STATUSES = ['submitted', 'reviewing'] as const;

type Tx = Prisma.TransactionClient;
type PurgePayload = Omit<AccountPurgeJob, 'id'>;

const lockUser = async (tx: Tx, userId: string, isDeleted: boolean) => {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM users
    WHERE id = ${userId}::uuid AND (deleted_at IS NOT NULL) = ${isDeleted}
    FOR UPDATE`;
  return rows.length > 0;
};

const toUrls = (value: Prisma.JsonValue): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];

// Photo addresses come from the client, so an address another review also uses
// may belong to someone else and must stay.
const collectReviewPhotos = async (tx: Tx, userId: string) => {
  const reviews = await tx.review.findMany({
    where: { userId },
    select: { photoUrls: true },
  });
  const urls = [
    ...new Set(reviews.flatMap((review) => toUrls(review.photoUrls))),
  ];
  const uses = await Promise.all(
    urls.map((url) =>
      tx.review.count({
        where: {
          userId: { not: userId },
          photoUrls: { array_contains: [url] },
        },
      }),
    ),
  );
  return urls.filter((_, index) => uses[index] === 0);
};

// Includes files other people attached to comments under this user's posts,
// because those comments go away with the post.
const collectMediaKeys = async (tx: Tx, ownerUserId: string) => {
  const media = await tx.mediaAsset.findMany({
    where: {
      OR: [
        { ownerUserId },
        { case: { ownerUserId } },
        { comment: { case: { ownerUserId } } },
      ],
      // Kept listing photo whose file an earlier erase already queued.
      NOT: { status: 'deleted', adoptionHeroFor: { some: {} } },
    },
    select: {
      storageKey: true,
      uploadSession: {
        select: { stagingStorageKey: true, sanitizedStorageKey: true },
      },
    },
  });
  const keys = media.flatMap((item) => [
    item.storageKey,
    item.uploadSession?.stagingStorageKey,
    item.uploadSession?.sanitizedStorageKey,
  ]);
  return [...new Set(keys.filter((key): key is string => Boolean(key)))];
};

const removeReviews = async (tx: Tx, userId: string) => {
  await tx.review.updateMany({
    where: { helpfulVotes: { some: { userId } }, helpfulCount: { gt: 0 } },
    data: { helpfulCount: { decrement: 1 } },
  });
  await tx.reviewHelpfulVote.deleteMany({ where: { userId } });
  // The report itself stays as moderation evidence, without its free text.
  await tx.reviewReport.updateMany({
    where: { reporterId: userId },
    data: { description: null },
  });
  await tx.contentReport.updateMany({
    where: { reporterUserId: userId },
    data: { note: null },
  });
  await tx.review.deleteMany({ where: { userId } });
};

const removePersonalRecords = async (tx: Tx, userId: string) => {
  await tx.notification.deleteMany({ where: { userId } });
  await tx.reminder.deleteMany({ where: { createdByUserId: userId } });
  await tx.healthRecord.deleteMany({ where: { createdByUserId: userId } });
  await tx.pet.deleteMany({ where: { userId } });
  await tx.notificationPreference.deleteMany({ where: { userId } });
  await tx.privacyDefault.deleteMany({ where: { userId } });
  await tx.session.deleteMany({ where: { userId } });
  await tx.userBlock.deleteMany({
    where: { OR: [{ blockerUserId: userId }, { blockedUserId: userId }] },
  });
  await tx.idempotencyRecord.deleteMany({ where: { userId } });
  await tx.adoptionDecisionRecord.deleteMany({
    where: { adopterUserId: userId },
  });
};

const removeRescueData = async (tx: Tx, userId: string) => {
  // Posts first: each one holds a reference to the draft it came from.
  await tx.rescueCase.deleteMany({ where: { ownerUserId: userId } });
  await tx.rescueCaseDraft.deleteMany({ where: { ownerUserId: userId } });
  await tx.rescueComment.updateMany({
    where: { authorUserId: userId },
    data: { body: DELETED_COMMENT },
  });
};

const cancelOwnRequests = async (tx: Tx, adopterUserId: string) => {
  await tx.adoptionRequest.updateMany({
    where: { adopterUserId },
    data: {
      livingCondition: DELETED_TEXT,
      petExperience: DELETED_TEXT,
      carePlan: DELETED_TEXT,
      note: null,
    },
  });
  await tx.adoptionRequest.updateMany({
    where: { adopterUserId, status: { in: [...OPEN_REQUEST_STATUSES] } },
    data: { status: 'cancelled' },
  });
};

const closeShelterListings = async (tx: Tx, shelterId: string, now: Date) => {
  const open = await tx.adoptionRequest.findMany({
    where: { shelterId, status: { in: [...OPEN_REQUEST_STATUSES] } },
    select: { adopterUserId: true, listing: { select: { petName: true } } },
  });
  await tx.notification.createMany({
    data: open.map((request) => ({
      userId: request.adopterUserId,
      type: 'adoption_request_cancelled',
      title: 'Đơn nhận nuôi đã bị hủy',
      body: `Trạm đăng bé ${request.listing.petName} không còn trên PawMate nên đơn của bạn đã được hủy.`,
      createdAt: now,
    })),
  });
  await tx.adoptionRequest.updateMany({
    where: { shelterId, status: { in: [...OPEN_REQUEST_STATUSES] } },
    data: { status: 'cancelled' },
  });
  await tx.adoptionListing.deleteMany({
    where: { shelterId, requests: { none: {} } },
  });
  await tx.adoptionListing.updateMany({
    where: { shelterId, deletedAt: null },
    data: {
      status: 'closed',
      deletedAt: now,
      description: null,
      latitude: null,
      longitude: null,
    },
  });
};

const closeChats = async (tx: Tx, userId: string, now: Date) => {
  await tx.adoptionChatMessage.updateMany({
    where: { senderUserId: userId },
    data: { body: DELETED_USER_NAME },
  });
  await tx.adoptionChatThread.updateMany({
    where: {
      closedAt: null,
      OR: [{ adopterUserId: userId }, { shelterId: userId }],
    },
    data: { closedAt: now },
  });
};

// A listing kept for its requests still needs its photo row; the file goes.
const removeMediaRows = async (tx: Tx, ownerUserId: string, now: Date) => {
  await tx.mediaAsset.deleteMany({
    where: { ownerUserId, adoptionHeroFor: { none: {} } },
  });
  await tx.mediaAsset.updateMany({
    where: { ownerUserId, status: { not: 'deleted' } },
    data: { status: 'deleted', publicUrl: null, deletedAt: now },
  });
};

const collectFiles = async (tx: Tx, userId: string) => {
  const pets = await tx.pet.findMany({
    where: { userId },
    select: { id: true },
  });
  return {
    petIds: pets.map((pet) => pet.id),
    mediaKeys: await collectMediaKeys(tx, userId),
    reviewPhotoUrls: await collectReviewPhotos(tx, userId),
  };
};

const removeUserData = async (tx: Tx, userId: string, now: Date) => {
  await removeReviews(tx, userId);
  await removePersonalRecords(tx, userId);
  await removeRescueData(tx, userId);
  await cancelOwnRequests(tx, userId);
  await closeShelterListings(tx, userId, now);
  await closeChats(tx, userId, now);
  await removeMediaRows(tx, userId, now);
};

const anonymizeUser = (tx: Tx, userId: string, now: Date) =>
  tx.user.update({
    where: { id: userId },
    data: {
      email: `deleted-${userId}@deleted.invalid`,
      displayName: DELETED_USER_NAME,
      passwordHash: null,
      phone: null,
      avatarUrl: null,
      authProvider: 'email',
      googleSub: null,
      appleSub: null,
      emailVerified: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      termsVersion: null,
      termsAcceptedAt: null,
      deletedAt: now,
    },
  });

const createPurgeEvent = async (
  tx: Tx,
  userId: string,
  payload: PurgePayload,
  now: Date,
) => {
  await tx.outboxEvent.updateMany({
    where: { actorUserId: userId },
    data: { actorUserId: null },
  });
  return tx.outboxEvent.create({
    data: {
      topic: 'account',
      eventType: PURGE_EVENT,
      aggregateType: 'user',
      aggregateId: userId,
      payload,
      dedupeKey: `${PURGE_EVENT}:${randomUUID()}`,
      occurredAt: now,
      availableAt: now,
    },
    select: { id: true },
  });
};

export class PrismaAccountDeletionStore implements AccountDeletionStore {
  constructor(private readonly prisma: PrismaClient) {}

  async findActiveUserIdByEmail(email: string) {
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true },
    });
    return user?.id;
  }

  async erase({
    userId,
    providerUserId,
    now,
  }: {
    userId: string;
    providerUserId: string;
    now: Date;
  }): Promise<AccountPurgeJob | undefined> {
    return this.prisma.$transaction(
      async (tx) => {
        if (!(await lockUser(tx, userId, false))) return undefined;
        const payload: PurgePayload = {
          providerUserId,
          ...(await collectFiles(tx, userId)),
        };
        await removeUserData(tx, userId, now);
        await anonymizeUser(tx, userId, now);
        const event = await createPurgeEvent(tx, userId, payload, now);
        return { id: event.id, ...payload };
      },
      { timeout: ERASE_TIMEOUT_MS },
    );
  }

  async eraseLeftovers({
    userId,
    now,
  }: {
    userId: string;
    now: Date;
  }): Promise<AccountPurgeJob | undefined> {
    return this.prisma.$transaction(
      async (tx) => {
        if (!(await lockUser(tx, userId, true))) return undefined;
        const payload = await collectFiles(tx, userId);
        await removeUserData(tx, userId, now);
        if (Object.values(payload).every((items) => items.length === 0)) {
          return undefined;
        }
        const event = await createPurgeEvent(tx, userId, payload, now);
        return { id: event.id, ...payload };
      },
      { timeout: ERASE_TIMEOUT_MS },
    );
  }

  async listRecentlyDeletedUserIds(since: Date, limit: number) {
    const users = await this.prisma.user.findMany({
      where: { deletedAt: { gte: since } },
      orderBy: { deletedAt: 'desc' },
      select: { id: true },
      take: limit,
    });
    return users.map((user) => user.id);
  }

  async listPendingPurges(limit: number): Promise<AccountPurgeJob[]> {
    const events = await this.prisma.outboxEvent.findMany({
      where: { eventType: PURGE_EVENT, processedAt: null },
      orderBy: { occurredAt: 'asc' },
      select: { id: true, payload: true },
      take: limit,
    });
    // Written only by createPurgeEvent above.
    return events.map((event) => ({
      id: event.id,
      ...(event.payload as unknown as PurgePayload),
    }));
  }

  async completePurge(jobId: string, now: Date) {
    await this.prisma.outboxEvent.update({
      where: { id: jobId },
      data: { processedAt: now, payload: {}, lastError: null },
    });
  }

  async failPurge(jobId: string, reason: string) {
    await this.prisma.outboxEvent.update({
      where: { id: jobId },
      data: {
        attempts: { increment: 1 },
        lastError: reason.slice(0, MAX_ERROR_LENGTH),
      },
    });
  }
}
