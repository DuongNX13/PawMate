import { createHmac, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { type SupabaseClient } from '@supabase/supabase-js';

import { type AppConfig } from '../config/env';
import { AppError } from '../errors/app-error';
import { REVIEW_ERROR_CODES } from '../errors/error-codes';
import { sanitizeImageUpload } from './image-upload-sanitizer';
import { createSupabaseAdminClient } from './supabase-admin-client';

export type UploadReviewPhotoInput = {
  fileName: string;
  contentType?: string;
  base64Data?: string;
};

export type UploadReviewPhotoResult = {
  url: string;
  path: string;
  contentType: string;
  sizeBytes: number;
  storage: 'supabase' | 'local';
};

export const reviewPhotoStorageRoot = path.resolve(
  process.cwd(),
  'storage',
  'review-photos',
);

const safeSegmentPattern = /[^a-zA-Z0-9._-]/g;

export const allowedReviewPhotoContentTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const extensionByContentType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const contentTypeByExtension: Record<string, string> = {
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const normalizeStorageSegment = (value: string) => {
  const safeValue = value.trim().replace(safeSegmentPattern, '-');
  return safeValue || 'unknown';
};

const normalizeReviewPhotoFileName = (
  fileName: string,
  contentType?: string,
) => {
  const trimmed = fileName.trim();
  const extension = path.extname(trimmed).toLowerCase();
  const baseName = path
    .basename(trimmed, extension)
    .replace(safeSegmentPattern, '-');
  const safeBaseName = baseName || 'review-photo';
  const resolvedExtension =
    extension || (contentType ? extensionByContentType[contentType] : '');

  return `${safeBaseName}${resolvedExtension}`;
};

const resolvePublicBaseUrl = (config: AppConfig) => {
  const host =
    config.host === '0.0.0.0' || config.host === '127.0.0.1'
      ? 'localhost'
      : config.host;

  return `http://${host}:${config.port}`;
};

const decodeBase64Image = (base64Data?: string) => {
  const normalized = base64Data?.replace(/^data:[^;]+;base64,/, '').trim();
  if (!normalized) {
    throw new AppError(
      REVIEW_ERROR_CODES.invalidInput,
      'Noi dung anh review khong hop le.',
      400,
      'base64Data',
    );
  }

  return Buffer.from(normalized, 'base64');
};

const validateReviewPhotoInput = (input: UploadReviewPhotoInput) => {
  const fileName = input.fileName?.trim();
  const contentType = input.contentType?.trim().toLowerCase();

  if (!fileName) {
    throw new AppError(
      REVIEW_ERROR_CODES.invalidInput,
      'Ten anh review khong hop le.',
      400,
      'fileName',
    );
  }

  if (!contentType || !allowedReviewPhotoContentTypes.has(contentType)) {
    throw new AppError(
      REVIEW_ERROR_CODES.invalidInput,
      'Anh review chi ho tro JPEG, PNG, hoac WEBP.',
      400,
      'contentType',
    );
  }

  const content = decodeBase64Image(input.base64Data);
  if (content.byteLength > 5 * 1024 * 1024) {
    throw new AppError(
      REVIEW_ERROR_CODES.invalidInput,
      'Kich thuoc anh review vuot qua 5MB.',
      400,
      'base64Data',
    );
  }

  const sanitized = sanitizeImageUpload(
    content,
    contentType,
    () =>
      new AppError(
        REVIEW_ERROR_CODES.invalidInput,
        'Noi dung anh review khong dung dinh dang JPEG, PNG, hoac WEBP.',
        400,
        'base64Data',
      ),
  );

  return {
    content: sanitized,
    contentType,
  };
};

const UUID_HEX_GROUPS = /^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/;

// Review photo addresses are public, even for anonymous reviews, so nothing in
// them may point to the author: no user ID, upload time or original file name.
// The keyed file name still lets the server check who uploaded the photo.
const buildFileStem = (
  config: AppConfig,
  vetId: string,
  userId: string,
  folder: string,
) =>
  createHmac('sha256', config.auth.accessTokenSecret)
    .update(
      `review-photo|${normalizeStorageSegment(vetId)}|${userId}|${folder}`,
    )
    .digest('hex')
    .replace(UUID_HEX_GROUPS, '$1-$2-$3-$4-$5');

const buildObjectPath = (
  config: AppConfig,
  vetId: string,
  userId: string,
  contentType: string,
) => {
  const folder = randomUUID();
  const stem = buildFileStem(config, vetId, userId, folder);
  return [
    normalizeStorageSegment(vetId),
    folder,
    `${stem}${extensionByContentType[contentType] ?? ''}`,
  ].join('/');
};

const buildLocalReviewPhotoPath = (
  vetId: string,
  folder: string,
  fileName: string,
) => {
  const targetPath = path.resolve(
    reviewPhotoStorageRoot,
    normalizeStorageSegment(vetId),
    normalizeStorageSegment(folder),
    normalizeReviewPhotoFileName(fileName),
  );
  // The asset route is public and takes every segment from the URL, and ".."
  // survives the character filter, so reject anything outside the root.
  const hasParentSegment = [vetId, folder, fileName].some((segment) =>
    /^\.{1,2}$/.test(segment.trim()),
  );
  if (
    hasParentSegment ||
    !targetPath.startsWith(`${reviewPhotoStorageRoot}${path.sep}`)
  ) {
    throw new Error('Review photo path is outside the storage root.');
  }
  return targetPath;
};

const buildLocalReviewPhotoUrl = (
  config: AppConfig,
  vetId: string,
  folder: string,
  fileName: string,
) =>
  `${resolvePublicBaseUrl(config)}/assets/review-photos/${encodeURIComponent(
    normalizeStorageSegment(vetId),
  )}/${encodeURIComponent(normalizeStorageSegment(folder))}/${encodeURIComponent(
    normalizeReviewPhotoFileName(fileName),
  )}`;

const uploadToSupabase = async (
  client: SupabaseClient | undefined,
  bucketName: string,
  objectPath: string,
  content: Buffer,
  contentType: string,
) => {
  if (!client) {
    return undefined;
  }

  const { error } = await client.storage
    .from(bucketName)
    .upload(objectPath, content, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new AppError(
      REVIEW_ERROR_CODES.photoUploadFailed,
      `Khong upload duoc anh review: ${error.message}`,
      502,
      'photo',
    );
  }

  return client.storage.from(bucketName).getPublicUrl(objectPath).data
    .publicUrl;
};

const resolveBucketName = (config: AppConfig) =>
  config.supabaseBuckets.reviewPhotos ?? 'review-photos';

// Rebuilds the address the upload returned, so any other text is refused.
export const createReviewPhotoOwnershipCheck = (config: AppConfig) => {
  const bucket = createSupabaseAdminClient(config)?.storage.from(
    resolveBucketName(config),
  );
  return (url: string, vetId: string, userId: string) => {
    const [folder = '', fileName = ''] = url.split('/').slice(-2);
    const extension = path.extname(fileName);
    const stem = buildFileStem(config, vetId, userId, folder);
    if (
      !Object.values(extensionByContentType).includes(extension) ||
      fileName !== `${stem}${extension}`
    ) {
      return false;
    }
    const expectedUrl = bucket
      ? bucket.getPublicUrl(
          `${normalizeStorageSegment(vetId)}/${folder}/${fileName}`,
        ).data.publicUrl
      : buildLocalReviewPhotoUrl(config, vetId, folder, fileName);
    return url === expectedUrl;
  };
};

export const uploadReviewPhoto = async (
  config: AppConfig,
  vetId: string,
  userId: string,
  input: UploadReviewPhotoInput,
): Promise<UploadReviewPhotoResult> => {
  const photo = validateReviewPhotoInput(input);
  const bucketName = resolveBucketName(config);
  const objectPath = buildObjectPath(config, vetId, userId, photo.contentType);
  const supabaseClient = createSupabaseAdminClient(config);
  const supabaseUrl = await uploadToSupabase(
    supabaseClient,
    bucketName,
    objectPath,
    photo.content,
    photo.contentType,
  );

  if (supabaseUrl) {
    return {
      url: supabaseUrl,
      path: objectPath,
      contentType: photo.contentType,
      sizeBytes: photo.content.byteLength,
      storage: 'supabase',
    };
  }

  const [, folder, localFileName] = objectPath.split('/') as [
    string,
    string,
    string,
  ];
  const targetPath = buildLocalReviewPhotoPath(vetId, folder, localFileName);
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, photo.content);

  return {
    url: buildLocalReviewPhotoUrl(config, vetId, folder, localFileName),
    path: objectPath,
    contentType: photo.contentType,
    sizeBytes: photo.content.byteLength,
    storage: 'local',
  };
};

export const readLocalReviewPhoto = async (
  vetId: string,
  folder: string,
  fileName: string,
) => readFile(buildLocalReviewPhotoPath(vetId, folder, fileName));

export const resolveReviewPhotoContentType = (fileName: string) =>
  contentTypeByExtension[path.extname(fileName).toLowerCase()] ??
  'application/octet-stream';
