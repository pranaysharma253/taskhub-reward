/** Validation for proof screenshots uploaded with task submissions. */
export const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024;

export type ScreenshotType = "image/png" | "image/jpeg" | "image/webp";

export type ScreenshotValidation =
  | { ok: true; type: ScreenshotType; size: number }
  | { ok: false; error: string };

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}

/** Detects the real image type from the file's leading bytes; the client-declared type is never trusted. */
export function detectScreenshotType(bytes: Uint8Array): ScreenshotType | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "image/webp";
  return null;
}

export function validateScreenshotBytes(bytes: Uint8Array): ScreenshotValidation {
  if (bytes.length === 0) return { ok: false, error: "Please upload a screenshot as proof." };
  if (bytes.length > MAX_SCREENSHOT_BYTES) return { ok: false, error: "Screenshot must be 2 MB or smaller." };
  const type = detectScreenshotType(bytes);
  if (!type) return { ok: false, error: "Screenshot must be a PNG, JPEG or WebP image." };
  return { ok: true, type, size: bytes.length };
}
