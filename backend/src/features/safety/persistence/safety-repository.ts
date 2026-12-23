export const SAFETY_TARGET_TYPES = [
  'rescue_case',
  'rescue_comment',
  'adoption_listing',
  'adoption_chat',
] as const;

export const REPORT_REASONS = [
  'spam',
  'scam',
  'harassment',
  'sexual_or_violent',
  'animal_abuse',
  'private_information',
  'other',
] as const;

export type SafetyTargetType = (typeof SAFETY_TARGET_TYPES)[number];
export type ReportReason = (typeof REPORT_REASONS)[number];
export type SafetyTarget = { type: SafetyTargetType; id: string };

export type ContentReportInput = {
  reporterUserId: string;
  reportedUserId: string;
  target: SafetyTarget;
  reason: ReportReason;
  note?: string;
};

export type BlockedUser = {
  userId: string;
  displayName?: string;
  blockedAt: string;
};

export interface SafetyRepository {
  // The author, or the other person in a chat; undefined when the viewer
  // cannot see the content.
  findTargetOwner(
    viewerUserId: string,
    target: SafetyTarget,
  ): Promise<string | undefined>;
  // A repeated report of the same content changes nothing.
  addReport(report: ContentReportInput): Promise<void>;
  addBlock(blockerUserId: string, blockedUserId: string): Promise<void>;
  removeBlock(blockerUserId: string, blockedUserId: string): Promise<void>;
  listBlocks(blockerUserId: string): Promise<BlockedUser[]>;
}
