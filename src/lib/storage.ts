/**
 * Versioned, failure tolerant localStorage helpers.
 * Every key is namespaced so future schema changes can bump the version
 * without colliding with old data.
 */

const PREFIX = "nakula:v1:";

export function storageKey(key: string): string {
  return PREFIX + key;
}

export function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey(key));
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(key), JSON.stringify(value));
  } catch {
    // Storage can be full or blocked (private mode). The game keeps working.
  }
}

export function removeKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(key));
  } catch {
    // ignore
  }
}

/**
 * Light obfuscation for secret game data saved for refresh recovery.
 * This is not security: everything runs on one shared device. It only keeps
 * secrets from being readable at a glance in developer tools.
 */
export function veil(plain: string, salt: string): string {
  const bytes = new TextEncoder().encode(plain);
  const saltBytes = new TextEncoder().encode(salt || "nakula");
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    out[i] = bytes[i] ^ saltBytes[i % saltBytes.length] ^ ((i * 31 + 7) & 0xff);
  }
  let binary = "";
  out.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

export function unveil(encoded: string, salt: string): string {
  const binary = atob(encoded);
  const saltBytes = new TextEncoder().encode(salt || "nakula");
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i) ^ saltBytes[i % saltBytes.length] ^ ((i * 31 + 7) & 0xff);
  }
  return new TextDecoder().decode(out);
}

/** Persist a state object, replacing listed secret fields with a veiled blob. */
export function saveSecretState<T extends { id: string }>(
  key: string,
  state: T,
  secretFields: (keyof T)[],
): void {
  const publicPart: Record<string, unknown> = { ...state };
  const secret: Record<string, unknown> = {};
  for (const field of secretFields) {
    secret[field as string] = state[field];
    delete publicPart[field as string];
  }
  writeJSON(key, { ...publicPart, __s: veil(JSON.stringify(secret), state.id) });
}

export function loadSecretState<T extends { id: string }>(key: string): T | null {
  const stored = readJSON<(Record<string, unknown> & { id?: string; __s?: string }) | null>(key, null);
  if (!stored || typeof stored.id !== "string" || typeof stored.__s !== "string") return null;
  try {
    const secret = JSON.parse(unveil(stored.__s, stored.id)) as Record<string, unknown>;
    const { __s, ...rest } = stored;
    void __s;
    return { ...rest, ...secret } as unknown as T;
  } catch {
    return null;
  }
}
