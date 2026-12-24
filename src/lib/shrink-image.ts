import {
  fitWithin,
  PHOTO_CONTENT_TYPE,
  PHOTO_MAX_SIDE,
  PHOTO_QUALITY,
} from "@/domain/property-photo";

/**
 * Shrinks a photo in the browser to a JPEG no wider or taller than `maxSide`, honoring
 * the camera's rotation. Throws when the browser can't decode the file (e.g. HEIC on Chrome).
 */
export async function shrinkToJpeg(
  file: File,
  { maxSide = PHOTO_MAX_SIDE, quality = PHOTO_QUALITY } = {},
): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, maxSide);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not available");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not encode the photo"));
        },
        PHOTO_CONTENT_TYPE,
        quality,
      );
    });
  } finally {
    bitmap.close();
  }
}
