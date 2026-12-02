/** Shared runtime guards for untrusted JSON request payloads. */
export function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type EvidenceUrlResult =
  | { ok: true; value: string | null }
  | { ok: false; error: string };

/** Validate and normalize an optional user-supplied evidence link. */
export function normalizeHttpsEvidenceUrl(value: unknown): EvidenceUrlResult {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, error: "Evidence URL must be a string." };

  const normalized = value.trim();
  if (!normalized) return { ok: true, value: null };
  if (normalized.length > 2048) {
    return { ok: false, error: "Evidence URL must be 2048 characters or fewer." };
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) {
      return { ok: false, error: "Evidence must be a valid HTTPS URL." };
    }
  } catch {
    return { ok: false, error: "Evidence must be a valid HTTPS URL." };
  }

  return { ok: true, value: normalized };
}
