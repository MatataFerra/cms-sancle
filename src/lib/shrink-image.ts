import { fitWithin, PHOTO_CONTENT_TYPE, PHOTO_QUALITY } from "@/domain/property-photo";

/**
 * Shrinks a photo in the browser to a JPEG no wider or taller than `PHOTO_MAX_SIDE`, honoring
 * the camera's rotation. Throws when the browser can't decode the file (e.g. HEIC on Chrome).
 */
export async function shrinkToJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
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
        PHOTO_QUALITY,
      );
    });
  } finally {
    bitmap.close();
  }
}
