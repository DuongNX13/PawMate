import { randomUUID } from 'node:crypto';

import { PrismaClient } from '@prisma/client';

import { PrismaAccountDeletionStore } from '../src/features/account/persistence/prisma-account-deletion-store';
import { PrismaChatRepository } from '../src/features/chat/persistence/prisma-chat-repository';
import { PrismaRescueRepository } from '../src/features/rescue/persistence/prisma-rescue-repository';
import { PrismaSafetyRepository } from '../src/features/safety/persistence/prisma-safety-repository';
import { countPendingReports } from '../src/jobs/check-pending-reports';
import { PrismaAuthUserStore } from '../src/repositories/prisma-auth-user-store';

const enabled = process.env.PAWMATE_ACCOUNT_DB_INTEGRATION === '1';
const describeDatabase = enabled ? describe : describe.skip;
// The table owner: the moderation function is not granted to the runtime role.
const databaseUrl =
  process.env.PAWMATE_ACCOUNT_TEST_DATABASE_URL ??
  'postgresql://pawmate:pawmate@localhost:5432/pawmate';

if (
  enabled &&
  !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
) {
  throw new Error('Safety tests change data: local database only.');
}

const NOW = new Date();

describeDatabase('Reports and blocks on PostgreSQL', () => {
  jest.setTimeout(30_000);
  const run = randomUUID();
  let prisma: PrismaClient;
  let safety: PrismaSafetyRepository;
  let rescue: PrismaRescueRepository;
  let chat: PrismaChatRepository;
  let owner: string;
  let stranger: string;
  let caseId: string;

  const addUser = async (name: string) =>
    (
      await prisma.user.create({
        data: {
          email: `${name}-${randomUUID()}-${run}@pawmate.test`,
          displayName: name,
          emailVerified: true,
        },
      })
    ).id;
  const addCase = async (ownerUserId: string) => {
    const shared = {
      ownerUserId,
      petName: 'Bong',
      species: 'dog' as const,
      breedOrColor: 'Vang',
      lostAt: new Date(NOW.getTime() - 3_600_000),
      areaLabel: 'Quan 1',
      identifyingFeatures: 'Vong co xanh',
    };
    const draft = await prisma.rescueCaseDraft.create({
      data: {
        ...shared,
        exactLatitude: 10.77,
        exactLongitude: 106.7,
        publishedAt: NOW,
      },
    });
    const rescueCase = await prisma.rescueCase.create({
      data: {
        ...shared,
        sourceDraftId: draft.id,
        approximateLatitude: 10.77,
        approximateLongitude: 106.7,
        privateLocation: { create: { latitude: 10.77, longitude: 106.7 } },
      },
    });
    return rescueCase.id;
  };
  const comment = async (authorUserId: string, replyToCommentId?: string) =>
    (
      await rescue.createComment({
        authorUserId,
        caseId,
        body: 'xin chao',
        replyToCommentId,
      })
    ).commentId;
  const visibleTo = async (viewerUserId: string) =>
    (await rescue.listComments({ viewerUserId, caseId, limit: 50 })).items.map(
      (item) => item.commentId,
    );
  const addThread = async (adopterUserId: string, shelterId: string) => {
    const hero = await prisma.mediaAsset.create({
      data: {
        ownerUserId: shelterId,
        purpose: 'rescue_case',
        mimeType: 'image/jpeg',
        sizeBytes: 10n,
        sha256: 'a'.repeat(64),
        status: 'verified',
        storageKey: `media/${randomUUID()}.jpg`,
        position: 0,
        verifiedAt: NOW,
      },
    });
    const listing = await prisma.adoptionListing.create({
      data: {
        shelterId,
        heroMediaId: hero.id,
        petName: 'Miu',
        species: 'cat',
        ageLabel: '1 tuoi',
      },
    });
    const request = await prisma.adoptionRequest.create({
      data: {
        listingId: listing.id,
        adopterUserId,
        shelterId,
        livingCondition: 'x',
        petExperience: 'x',
        carePlan: 'x',
        commitmentAccepted: true,
      },
    });
    const thread = await prisma.adoptionChatThread.create({
      data: { requestId: request.id, adopterUserId, shelterId },
    });
    await prisma.adoptionChatParticipant.createMany({
      data: [
        { threadId: thread.id, userId: adopterUserId, role: 'adopter' },
        { threadId: thread.id, userId: shelterId, role: 'shelter' },
      ],
    });
    return {
      threadId: thread.id,
      listingId: listing.id,
      requestId: request.id,
    };
  };
  const sendMessage = (threadId: string, senderUserId: string) =>
    chat.sendMessage({
      threadId,
      senderUserId,
      body: 'chao ban',
      mediaIds: [],
      now: new Date(),
      idempotency: {
        userId: senderUserId,
        method: 'POST',
        normalizedPath: `/adoption/chat/${threadId}/messages`,
        keyHash: randomUUID().replaceAll('-', '').repeat(2),
        requestHash: 'a'.repeat(64),
      },
    });
  const reportAs = async (
    reporterUserId: string,
    type:
      | 'rescue_case'
      | 'rescue_comment'
      | 'adoption_listing'
      | 'adoption_chat',
    id: string,
  ) => {
    const target = { type, id };
    const reportedUserId = await safety.findTargetOwner(reporterUserId, target);
    await safety.addReport({
      reporterUserId,
      reportedUserId: reportedUserId ?? '',
      target,
      reason: 'spam',
      note: 'ghi chu rieng',
    });
    return prisma.contentReport.findFirstOrThrow({
      where: { reporterUserId, targetId: id },
    });
  };
  const moderate = (reportId: string, action: string) =>
    prisma.$queryRaw`SELECT public.moderate_report(${reportId}::uuid, ${action})`;

  beforeAll(() => {
    prisma = new PrismaClient({ datasourceUrl: databaseUrl });
    safety = new PrismaSafetyRepository(prisma);
    rescue = new PrismaRescueRepository(prisma);
    chat = new PrismaChatRepository(prisma);
  });

  beforeEach(async () => {
    owner = await addUser('owner');
    stranger = await addUser('stranger');
    caseId = await addCase(owner);
  });

  afterAll(async () => {
    const users = { email: { endsWith: `${run}@pawmate.test` } };
    await prisma.contentReport.deleteMany({ where: { reporter: users } });
    await prisma.adoptionRequest.deleteMany({ where: { shelter: users } });
    await prisma.adoptionListing.deleteMany({ where: { shelter: users } });
    await prisma.$disconnect();
  });

  const unread = (userId: string) =>
    prisma.notification.findMany({ where: { userId, readAt: null } });

  it('tells the other person about new messages, once until read (BUG-013)', async () => {
    const { threadId } = await addThread(stranger, owner);
    await sendMessage(threadId, stranger);
    await sendMessage(threadId, stranger);

    expect(await unread(stranger)).toEqual([]);
    const [notification, ...others] = await unread(owner);
    expect(others).toEqual([]);
    expect(notification).toMatchObject({
      type: `adoption_chat:${threadId}`,
      title: 'Tin nhắn mới',
    });
    expect(notification!.body).not.toContain('chao ban');

    await prisma.notification.updateMany({
      where: { userId: owner },
      data: { readAt: NOW },
    });
    await sendMessage(threadId, stranger);
    expect(await unread(owner)).toHaveLength(1);
  });

  it('stays quiet when chat messages are switched off (BUG-013)', async () => {
    await prisma.notificationPreference.create({
      data: { userId: owner, chatMessages: false },
    });
    const { threadId } = await addThread(stranger, owner);
    await sendMessage(threadId, stranger);

    expect(await unread(owner)).toEqual([]);
  });

  it('tells the case owner about comments from others (BUG-013)', async () => {
    await comment(owner);
    expect(await unread(owner)).toEqual([]);

    await comment(stranger);
    expect(await unread(owner)).toEqual([
      expect.objectContaining({
        type: `rescue_comment:${caseId}`,
        title: 'Bình luận mới',
      }),
    ]);
  });

  it('does not announce comments across a block (BUG-013)', async () => {
    await safety.addBlock(owner, stranger);
    await comment(stranger);

    expect(await unread(owner)).toEqual([]);
  });

  it('finds the owner of each kind of content', async () => {
    const commentId = await comment(stranger);
    const { threadId, listingId } = await addThread(stranger, owner);
    const find = (
      viewer: string,
      type: Parameters<typeof reportAs>[1],
      id: string,
    ) => safety.findTargetOwner(viewer, { type, id });

    expect(await find(stranger, 'rescue_case', caseId)).toBe(owner);
    expect(await find(owner, 'rescue_comment', commentId)).toBe(stranger);
    expect(await find(stranger, 'adoption_listing', listingId)).toBe(owner);
    expect(await find(stranger, 'adoption_chat', threadId)).toBe(owner);
    expect(await find(owner, 'adoption_chat', threadId)).toBe(stranger);
    const outsider = await addUser('outsider');
    expect(await find(outsider, 'adoption_chat', threadId)).toBeUndefined();
    expect(await find(owner, 'rescue_case', randomUUID())).toBeUndefined();
  });

  it('keeps one report per person and content', async () => {
    await reportAs(stranger, 'rescue_case', caseId);
    await reportAs(stranger, 'rescue_case', caseId);

    expect(
      await prisma.contentReport.count({ where: { targetId: caseId } }),
    ).toBe(1);
  });

  it('hides comments both ways until unblocked', async () => {
    const mine = await comment(owner);
    const theirs = await comment(stranger);
    await safety.addBlock(owner, stranger);
    await safety.addBlock(owner, stranger);

    expect(await visibleTo(owner)).toEqual([mine]);
    expect(await visibleTo(stranger)).toEqual([theirs]);
    await expect(comment(stranger, mine)).rejects.toMatchObject({
      failure: 'not_found',
    });
    expect(await safety.listBlocks(owner)).toEqual([
      {
        userId: stranger,
        displayName: 'stranger',
        blockedAt: expect.any(String),
      },
    ]);
    expect(await safety.listBlocks(stranger)).toEqual([]);

    // The blocked person cannot lift the block.
    await safety.removeBlock(stranger, owner);
    expect(await visibleTo(stranger)).toEqual([theirs]);
    await safety.removeBlock(owner, stranger);
    expect(await visibleTo(stranger)).toEqual([mine, theirs]);
  });

  it('closes the chat for both sides without saying who blocked', async () => {
    const { threadId } = await addThread(stranger, owner);
    await sendMessage(threadId, stranger);
    await safety.addBlock(owner, stranger);
    const read = (participantUserId: string) =>
      chat.readThread({ threadId, participantUserId, limit: 20 });

    await expect(sendMessage(threadId, stranger)).rejects.toMatchObject({
      reason: 'chat_closed',
    });
    await expect(sendMessage(threadId, owner)).rejects.toMatchObject({
      reason: 'chat_closed',
    });
    expect((await read(stranger)).thread).toMatchObject({
      closedAt: expect.any(String),
    });
    expect((await read(stranger)).thread).not.toHaveProperty('blockedByMe');
    expect((await read(owner)).thread.blockedByMe).toBe(true);
    expect(
      await chat.isCurrentParticipant({
        threadId,
        participantUserId: stranger,
      }),
    ).toBe(false);

    await safety.removeBlock(owner, stranger);
    await sendMessage(threadId, stranger);
    expect((await read(stranger)).thread.closedAt).toBeUndefined();
  });

  it('lets the moderator hide each kind of content', async () => {
    const commentId = await comment(stranger);
    const { threadId, listingId, requestId } = await addThread(stranger, owner);

    const commentReport = await reportAs(owner, 'rescue_comment', commentId);
    await moderate(commentReport.id, 'hide');
    await moderate(commentReport.id, 'hide');
    expect(await visibleTo(owner)).toEqual([]);
    expect(
      await prisma.rescueCase.findUniqueOrThrow({ where: { id: caseId } }),
    ).toMatchObject({ commentCount: 0 });

    await moderate(
      (await reportAs(stranger, 'adoption_chat', threadId)).id,
      'hide',
    );
    await expect(sendMessage(threadId, owner)).rejects.toMatchObject({
      reason: 'chat_closed',
    });

    await moderate(
      (await reportAs(stranger, 'adoption_listing', listingId)).id,
      'hide',
    );
    expect(
      await prisma.adoptionListing.findUniqueOrThrow({
        where: { id: listingId },
      }),
    ).toMatchObject({ status: 'closed', deletedAt: expect.any(Date) });
    expect(
      await prisma.adoptionRequest.findUniqueOrThrow({
        where: { id: requestId },
      }),
    ).toMatchObject({ status: 'cancelled' });

    const caseReport = await reportAs(stranger, 'rescue_case', caseId);
    await moderate(caseReport.id, 'hide');
    expect(await rescue.findOwnedCase(owner, caseId)).toBeUndefined();
    expect(
      await prisma.contentReport.findUniqueOrThrow({
        where: { id: caseReport.id },
      }),
    ).toMatchObject({ status: 'actioned', resolvedAt: expect.any(Date) });
  });

  it('suspends and restores an account, and dismisses a report', async () => {
    const users = new PrismaAuthUserStore(prisma);
    const { id } = await reportAs(stranger, 'rescue_case', caseId);
    const before = await countPendingReports(prisma);

    await moderate(id, 'suspend');
    const suspended = await users.findUserById(owner);
    expect(suspended?.suspendedAt).toEqual(expect.any(Date));
    // A sign-in attempt saves the record it read earlier.
    await users.saveUser({ ...suspended!, suspendedAt: undefined });
    await users.replacePassword(owner, 'hash');
    expect((await users.findUserById(owner))?.suspendedAt).toBeDefined();
    expect(await countPendingReports(prisma)).toBe(before - 1);

    await moderate(id, 'unsuspend');
    expect((await users.findUserById(owner))?.suspendedAt).toBeUndefined();
    await moderate(id, 'dismiss');
    expect(
      await prisma.contentReport.findUniqueOrThrow({ where: { id } }),
    ).toMatchObject({ status: 'dismissed' });
    await expect(moderate(id, 'burn')).rejects.toThrow(/hide/);
    await expect(moderate(randomUUID(), 'hide')).rejects.toThrow(/not found/);
  });

  it('clears notes and blocks when an account is deleted', async () => {
    const report = await reportAs(stranger, 'rescue_case', caseId);
    await safety.addBlock(stranger, owner);
    await safety.addBlock(owner, stranger);

    await new PrismaAccountDeletionStore(prisma).erase({
      userId: stranger,
      providerUserId: stranger,
      now: new Date(),
    });

    expect(
      await prisma.contentReport.findUniqueOrThrow({
        where: { id: report.id },
      }),
    ).toMatchObject({ note: null, reason: 'spam' });
    expect(
      await prisma.userBlock.count({
        where: { OR: [{ blockerUserId: owner }, { blockedUserId: owner }] },
      }),
    ).toBe(0);
  });
});
