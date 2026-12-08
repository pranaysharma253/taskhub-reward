import test from "node:test";
import assert from "node:assert/strict";
import { MAX_SCREENSHOT_BYTES, detectScreenshotType, validateScreenshotBytes } from "../src/lib/validation/screenshot.ts";

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const webp = Uint8Array.from([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP")]);

test("detects PNG, JPEG and WebP from file bytes", () => {
  assert.equal(detectScreenshotType(png), "image/png");
  assert.equal(detectScreenshotType(jpeg), "image/jpeg");
  assert.equal(detectScreenshotType(webp), "image/webp");
});

test("rejects non-images even if they claim to be images", () => {
  assert.equal(detectScreenshotType(Buffer.from("<svg onload=alert(1)></svg>")), null);
  assert.equal(detectScreenshotType(Buffer.from("<html><script>alert(1)</script></html>")), null);
  assert.equal(detectScreenshotType(Buffer.from("GIF89a....")), null);
  assert.equal(validateScreenshotBytes(Buffer.from("%PDF-1.7 not an image")).ok, false);
});

test("requires a non-empty file within the size limit", () => {
  assert.equal(validateScreenshotBytes(new Uint8Array(0)).ok, false);
  const big = new Uint8Array(MAX_SCREENSHOT_BYTES + 1);
  big.set(png);
  const tooBig = validateScreenshotBytes(big);
  assert.equal(tooBig.ok, false);
  assert.match(tooBig.error, /2 MB/);
  const exact = new Uint8Array(MAX_SCREENSHOT_BYTES);
  exact.set(png);
  assert.deepEqual(validateScreenshotBytes(exact), { ok: true, type: "image/png", size: MAX_SCREENSHOT_BYTES });
});
