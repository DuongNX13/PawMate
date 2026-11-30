import { type AppError } from '../errors/app-error';
import {
  RescueMediaSanitizationError,
  sanitizeRescueMedia,
} from './rescue-media-sanitizer';

// Pet and review photos share the Rescue sanitizer so every public image is
// checked by magic bytes and stored without EXIF/GPS.
export const sanitizeImageUpload = (
  content: Buffer,
  contentType: string,
  toRejection: () => AppError,
): Buffer => {
  try {
    return sanitizeRescueMedia({ bytes: content, declaredMimeType: contentType })
      .bytes;
  } catch (error) {
    if (error instanceof RescueMediaSanitizationError) {
      throw toRejection();
    }
    throw error;
  }
};
