/** Browser-only: shrinks large phone screenshots before upload so they fit the 2 MB limit. */
const ALLOWED = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIDE = 1600;

export async function prepareScreenshot(file: File): Promise<File> {
  if (!ALLOWED.includes(file.type)) throw new Error("Please choose a PNG, JPEG or WebP screenshot.");
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (blob && blob.size < file.size) return new File([blob], "screenshot.jpg", { type: "image/jpeg" });
  } catch {
    // Fall back to the original file; the server still enforces type and size.
  }
  return file;
}
