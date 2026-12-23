import { type PrismaClient } from '@prisma/client';

import {
  type ContentReportInput,
  type SafetyRepository,
  type SafetyTarget,
} from './safety-repository';

export class PrismaSafetyRepository implements SafetyRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findTargetOwner(
    viewerUserId: string,
    { type, id }: SafetyTarget,
  ): Promise<string | undefined> {
    switch (type) {
      case 'rescue_case': {
        const found = await this.prisma.rescueCase.findFirst({
          where: { id, deletedAt: null },
          select: { ownerUserId: true },
        });
        return found?.ownerUserId;
      }
      case 'rescue_comment': {
        const found = await this.prisma.rescueComment.findFirst({
          where: { id, deletedAt: null, moderationState: 'visible' },
          select: { authorUserId: true },
        });
        return found?.authorUserId;
      }
      case 'adoption_listing': {
        const found = await this.prisma.adoptionListing.findFirst({
          where: { id, deletedAt: null },
          select: { shelterId: true },
        });
        return found?.shelterId;
      }
      default: {
        const others = await this.prisma.adoptionChatParticipant.findFirst({
          where: {
            threadId: id,
            userId: { not: viewerUserId },
            thread: { participants: { some: { userId: viewerUserId } } },
          },
          select: { userId: true },
        });
        return others?.userId;
      }
    }
  }

  async addReport({ target, ...report }: ContentReportInput) {
    await this.prisma.contentReport.createMany({
      data: [{ ...report, targetType: target.type, targetId: target.id }],
      skipDuplicates: true,
    });
  }

  async addBlock(blockerUserId: string, blockedUserId: string) {
    await this.prisma.userBlock.createMany({
      data: [{ blockerUserId, blockedUserId }],
      skipDuplicates: true,
    });
  }

  async removeBlock(blockerUserId: string, blockedUserId: string) {
    await this.prisma.userBlock.deleteMany({
      where: { blockerUserId, blockedUserId },
    });
  }

  async listBlocks(blockerUserId: string) {
    const blocks = await this.prisma.userBlock.findMany({
      where: { blockerUserId },
      include: { blocked: { select: { displayName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return blocks.map((block) => ({
      userId: block.blockedUserId,
      displayName: block.blocked.displayName ?? undefined,
      blockedAt: block.createdAt.toISOString(),
    }));
  }
}
