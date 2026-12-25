import { randomUUID } from 'node:crypto';

import { AppError } from '../../errors/app-error';
import { HEALTH_ERROR_CODES } from '../../errors/error-codes';
import { type PetRecord } from '../pets/pet-service';
import { vietnamDay } from '../shared/time-limits';
import { isUuid } from '../shared/uuid';

export type HealthRecordType =
  | 'vaccination'
  | 'checkup'
  | 'deworming'
  | 'grooming'
  | 'medication'
  | 'allergy'
  | 'note';

export type HealthRecord = {
  id: string;
  petId: string;
  createdByUserId: string;
  type: HealthRecordType;
  date: string;
  time?: string;
  title?: string;
  note?: string;
  /** Id used by the clinic list, not the database key. */
  vetId?: string;
  vetName?: string;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
};

export type HealthRecordListInput = {
  limit?: number;
  cursor?: string;
  type?: string;
};

export type HealthRecordListResult = {
  items: HealthRecord[];
  nextCursor?: string;
  total: number;
  limit: number;
};

export type CreateHealthRecordInput = {
  type?: string;
  recordType?: string;
  date?: string;
  recordDate?: string;
  time?: string;
  eventTime?: string;
  title?: string;
  note?: string;
  notes?: string;
  vetId?: string;
  attachments?: unknown;
};

export type UpdateHealthRecordInput = Partial<CreateHealthRecordInput>;

export type HealthRecordClinic = { id: string; name: string };

export type HealthRecordStore = {
  listByPet: (
    petId: string,
    input: {
      limit: number;
      cursor?: string;
      type?: HealthRecordType;
    },
  ) => Promise<HealthRecordListResult>;
  findById: (recordId: string) => Promise<HealthRecord | undefined>;
  /** Absent when there is no clinic directory, as in the in-memory store. */
  findClinic?: (vetId: string) => Promise<HealthRecordClinic | undefined>;
  save: (record: HealthRecord) => Promise<void>;
};

export type HealthRecordService = ReturnType<typeof createHealthRecordService>;

type PetReader = {
  get: (userId: string, petId: string) => Promise<PetRecord>;
};

const allowedHealthRecordTypes: HealthRecordType[] = [
  'vaccination',
  'checkup',
  'deworming',
  'grooming',
  'medication',
  'allergy',
  'note',
];

class InMemoryHealthRecordStore implements HealthRecordStore {
  private readonly records = new Map<string, HealthRecord>();

  async listByPet(
    petId: string,
    input: {
      limit: number;
      cursor?: string;
      type?: HealthRecordType;
    },
  ) {
    const sorted = [...this.records.values()]
      .filter(
        (record) =>
          record.petId === petId &&
          !record.deletedAt &&
          (!input.type || record.type === input.type),
      )
      .sort((left, right) => {
        const dateCompare = right.date.localeCompare(left.date);
        return dateCompare || right.createdAt.localeCompare(left.createdAt);
      });

    const startIndex = input.cursor
      ? sorted.findIndex((record) => record.id === input.cursor) + 1
      : 0;
    const safeStartIndex = Math.max(startIndex, 0);
    const page = sorted.slice(safeStartIndex, safeStartIndex + input.limit);

    return {
      items: page,
      nextCursor:
        safeStartIndex + input.limit < sorted.length
          ? page.at(-1)?.id
          : undefined,
      total: sorted.length,
      limit: input.limit,
    };
  }

  async findById(recordId: string) {
    return this.records.get(recordId);
  }

  async save(record: HealthRecord) {
    this.records.set(record.id, record);
  }
}

const validateType = (value?: string): HealthRecordType => {
  const normalized = value?.trim().toLowerCase();
  if (
    !normalized ||
    !allowedHealthRecordTypes.includes(normalized as HealthRecordType)
  ) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Loại sự kiện sức khỏe không hợp lệ.',
      400,
      'type',
    );
  }

  return normalized as HealthRecordType;
};

const validateOptionalType = (value?: string): HealthRecordType | undefined => {
  if (value === undefined) {
    return undefined;
  }

  return validateType(value);
};

const MAX_YEARS_AHEAD = 10;
const MAX_NOTE_LENGTH = 500;

const validateDate = (value?: string, options: { required?: boolean } = {}) => {
  if (!value) {
    if (options.required) {
      throw new AppError(
        HEALTH_ERROR_CODES.invalidInput,
        'Vui lòng chọn ngày của sự kiện sức khỏe.',
        400,
        'date',
      );
    }
    return undefined;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Ngày sự kiện sức khỏe không hợp lệ.',
      400,
      'date',
    );
  }

  const [, yearValue, monthValue, dayValue] = match;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Ngày sự kiện sức khỏe không hợp lệ.',
      400,
      'date',
    );
  }

  // Booked visits are fine; the app's date picker offers ten years.
  if (value > vietnamDay(new Date(), MAX_YEARS_AHEAD)) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      `Ngày sự kiện sức khỏe không được quá ${MAX_YEARS_AHEAD} năm nữa.`,
      400,
      'date',
    );
  }

  return value;
};

const validateTime = (value?: string | null) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  const normalized = value.trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(normalized)) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Giờ sự kiện sức khỏe không hợp lệ.',
      400,
      'time',
    );
  }

  return normalized;
};

const trimLimited = (
  value: string | null | undefined,
  field: string,
  maxLength: number,
) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  if (trimmed.length > maxLength) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      `Trường ${field} vượt quá ${maxLength} ký tự.`,
      400,
      field,
    );
  }

  return trimmed;
};

const validateAttachments = (value: unknown) => {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Danh sách tệp đính kèm không hợp lệ.',
      400,
      'attachments',
    );
  }

  if (value.length > 5) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Mỗi sự kiện sức khỏe chỉ nhận tối đa 5 tệp đính kèm.',
      400,
      'attachments',
    );
  }

  return value.map((item, index) => {
    const url = item?.toString().trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      throw new AppError(
        HEALTH_ERROR_CODES.invalidInput,
        'Tệp đính kèm phải là một đường dẫn hợp lệ.',
        400,
        `attachments.${index}`,
      );
    }
    return url;
  });
};

const validateCursor = (value?: string) => {
  const cursor = value?.trim() || undefined;
  if (cursor && !isUuid(cursor)) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Vị trí trang không hợp lệ.',
      400,
      'cursor',
    );
  }
  return cursor;
};

const validateLimit = (value?: number) => {
  const limit = value ?? 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new AppError(
      HEALTH_ERROR_CODES.invalidInput,
      'Limit phải nằm trong khoảng 1-50.',
      400,
      'limit',
    );
  }

  return limit;
};

export const createHealthRecordService = (dependencies: {
  petReader: PetReader;
  store?: HealthRecordStore;
}) => {
  const store: HealthRecordStore =
    dependencies.store ?? new InMemoryHealthRecordStore();

  const resolveClinic = async (
    value?: string,
  ): Promise<Pick<HealthRecord, 'vetId' | 'vetName'>> => {
    const vetId = value?.trim();
    if (!vetId) {
      return { vetId: undefined, vetName: undefined };
    }
    const clinic = await store.findClinic?.(vetId);
    if (!clinic) {
      throw new AppError(
        HEALTH_ERROR_CODES.invalidInput,
        'Không tìm thấy phòng khám này. Vui lòng chọn từ danh sách phòng khám.',
        400,
        'vetId',
      );
    }
    return { vetId: clinic.id, vetName: clinic.name };
  };

  const updateEvent = (
    record: HealthRecord,
    input: UpdateHealthRecordInput,
  ) => ({
    type:
      input.type === undefined && input.recordType === undefined
        ? record.type
        : validateType(input.type ?? input.recordType),
    date:
      input.date === undefined && input.recordDate === undefined
        ? record.date
        : validateDate(input.date ?? input.recordDate, { required: true })!,
    time:
      input.time === undefined && input.eventTime === undefined
        ? record.time
        : validateTime(input.time ?? input.eventTime),
  });

  const updateDetails = (
    record: HealthRecord,
    input: UpdateHealthRecordInput,
  ) => ({
    title:
      input.title === undefined
        ? record.title
        : trimLimited(input.title, 'title', 120),
    note:
      input.note === undefined && input.notes === undefined
        ? record.note
        : trimLimited(input.note ?? input.notes, 'note', MAX_NOTE_LENGTH),
    attachments:
      input.attachments === undefined
        ? record.attachments
        : validateAttachments(input.attachments),
  });

  const requireOwnedPet = (userId: string, petId: string) =>
    dependencies.petReader.get(userId, petId);

  const requireOwnedRecord = async (
    userId: string,
    petId: string,
    recordId: string,
  ) => {
    await requireOwnedPet(userId, petId);
    const record = isUuid(recordId)
      ? await store.findById(recordId)
      : undefined;
    if (!record || record.deletedAt || record.petId !== petId) {
      throw new AppError(
        HEALTH_ERROR_CODES.notFound,
        'Không tìm thấy sự kiện sức khỏe.',
        404,
      );
    }

    return record;
  };

  return {
    async list(
      userId: string,
      petId: string,
      input: HealthRecordListInput = {},
    ) {
      await requireOwnedPet(userId, petId);
      return store.listByPet(petId, {
        limit: validateLimit(input.limit),
        cursor: validateCursor(input.cursor),
        type: validateOptionalType(input.type),
      });
    },

    async create(
      userId: string,
      petId: string,
      input: CreateHealthRecordInput,
    ) {
      await requireOwnedPet(userId, petId);
      const timestamp = new Date().toISOString();
      const record: HealthRecord = {
        id: randomUUID(),
        petId,
        createdByUserId: userId,
        type: validateType(input.type ?? input.recordType),
        date: validateDate(input.date ?? input.recordDate, { required: true })!,
        time: validateTime(input.time ?? input.eventTime),
        title: trimLimited(input.title, 'title', 120),
        note: trimLimited(input.note ?? input.notes, 'note', MAX_NOTE_LENGTH),
        ...(await resolveClinic(input.vetId)),
        attachments: validateAttachments(input.attachments),
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      await store.save(record);
      return record;
    },

    async update(
      userId: string,
      petId: string,
      recordId: string,
      input: UpdateHealthRecordInput,
    ) {
      const existingRecord = await requireOwnedRecord(userId, petId, recordId);
      const nextRecord: HealthRecord = {
        ...existingRecord,
        ...updateEvent(existingRecord, input),
        ...updateDetails(existingRecord, input),
        ...(input.vetId === undefined ? {} : await resolveClinic(input.vetId)),
        updatedAt: new Date().toISOString(),
      };

      await store.save(nextRecord);
      return nextRecord;
    },

    async remove(userId: string, petId: string, recordId: string) {
      const existingRecord = await requireOwnedRecord(userId, petId, recordId);
      const timestamp = new Date().toISOString();
      await store.save({
        ...existingRecord,
        deletedAt: timestamp,
        updatedAt: timestamp,
      });
    },
  };
};
