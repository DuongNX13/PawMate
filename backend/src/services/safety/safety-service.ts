import { AppError } from '../../errors/app-error';
import { SAFETY_ERROR_CODES } from '../../errors/error-codes';
import {
  REPORT_REASONS,
  SAFETY_TARGET_TYPES,
  type BlockedUser,
  type SafetyRepository,
  type SafetyTarget,
} from '../../features/safety/persistence/safety-repository';

const NOTE_MAX_LENGTH = 500;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Fields = Record<string, unknown>;

const invalidInput = (field: string): never => {
  throw new AppError(
    SAFETY_ERROR_CODES.invalidInput,
    `${field} không hợp lệ.`,
    400,
    field,
  );
};

const readFields = (payload: unknown): Fields =>
  payload && typeof payload === 'object' && !Array.isArray(payload)
    ? (payload as Fields)
    : invalidInput('body');

const readChoice = <T extends string>(
  value: unknown,
  choices: readonly T[],
  field: string,
): T => choices.find((choice) => choice === value) ?? invalidInput(field);

const readUuid = (value: unknown, field: string): string =>
  typeof value === 'string' && UUID_PATTERN.test(value)
    ? value.toLowerCase()
    : invalidInput(field);

const readTarget = (fields: Fields): SafetyTarget => ({
  type: readChoice(fields.targetType, SAFETY_TARGET_TYPES, 'targetType'),
  id: readUuid(fields.targetId, 'targetId'),
});

const readNote = (value: unknown): string | undefined => {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') return invalidInput('note');
  const note = value.trim();
  if (note.length > NOTE_MAX_LENGTH) return invalidInput('note');
  return note || undefined;
};

export type SafetyService = {
  report: (viewerUserId: string, payload: unknown) => Promise<void>;
  block: (viewerUserId: string, payload: unknown) => Promise<void>;
  unblock: (viewerUserId: string, blockedUserId: unknown) => Promise<void>;
  listBlocks: (viewerUserId: string) => Promise<BlockedUser[]>;
};

export const createSafetyService = (options: {
  repository?: SafetyRepository;
}): SafetyService => {
  const repository = () => {
    if (!options.repository) {
      throw new Error('Safety persistence is unavailable.');
    }
    return options.repository;
  };
  const requireOtherOwner = async (viewer: string, target: SafetyTarget) => {
    const owner = await repository().findTargetOwner(viewer, target);
    if (!owner) {
      throw new AppError(
        SAFETY_ERROR_CODES.notFound,
        'Không tìm thấy nội dung này.',
        404,
      );
    }
    if (owner === viewer) {
      throw new AppError(
        SAFETY_ERROR_CODES.ownContent,
        'Đây là nội dung của chính bạn.',
        409,
      );
    }
    return owner;
  };

  return {
    async report(viewerUserId, payload) {
      const fields = readFields(payload);
      const target = readTarget(fields);
      const reason = readChoice(fields.reason, REPORT_REASONS, 'reason');
      const note = readNote(fields.note);
      const reportedUserId = await requireOtherOwner(viewerUserId, target);
      await repository().addReport({
        reporterUserId: viewerUserId,
        reportedUserId,
        target,
        reason,
        note,
      });
    },

    async block(viewerUserId, payload) {
      const target = readTarget(readFields(payload));
      const owner = await requireOtherOwner(viewerUserId, target);
      await repository().addBlock(viewerUserId, owner);
    },

    async unblock(viewerUserId, blockedUserId) {
      await repository().removeBlock(
        viewerUserId,
        readUuid(blockedUserId, 'userId'),
      );
    },

    listBlocks: (viewerUserId) => repository().listBlocks(viewerUserId),
  };
};
