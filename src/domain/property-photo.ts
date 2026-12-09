import { PENDING_UPLOAD_PREFIX } from "./documents";

/**
 * A property's optional photo. The browser shrinks it before uploading (longest side
 * `PHOTO_MAX_SIDE`, JPEG), so lists stay light; the server checks the stored bytes again.
 */

export const PHOTO_MAX_SIDE = 1600;
export const PHOTO_QUALITY = 0.82;
/** After shrinking a photo is ~150–400 KB; this only stops abuse. */
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PHOTO_CONTENT_TYPE = "image/jpeg";

export function photoStorageKey(propertyId: string, photoId: string) {
  return `properties/${propertyId}/photo/${photoId}`;
}

export function pendingPhotoKey(propertyId: string, photoId: string) {
  return PENDING_UPLOAD_PREFIX + photoStorageKey(propertyId, photoId);
}

/** Size of the shrunk image: the longest side capped at `max`, never enlarged. */
export function fitWithin(
  width: number,
  height: number,
  max: number = PHOTO_MAX_SIDE,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
