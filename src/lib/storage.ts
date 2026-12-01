/** Browser-only demo persistence. Not a security or multi-user database boundary. */
export function readStored<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const value: unknown = JSON.parse(raw);
    // Reject wrong top-level shapes as well as invalid JSON.
    if (value === null || Array.isArray(value) !== Array.isArray(fallback) || typeof value !== typeof fallback) return fallback;
    return value as T;
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown): void {
  if (typeof window === 'undefined') throw new Error('Browser storage is unavailable');
  // Do not swallow quota/security failures: callers must not show a false success.
  window.localStorage.setItem(key, JSON.stringify(value));
}
