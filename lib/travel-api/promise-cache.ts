interface CacheEntry<T> {
  expiresAt: number;
  value: Promise<T>;
}

export interface PromiseCache<T> {
  /** The cached value for `key` while it is fresh; otherwise calls `load` and caches its promise. */
  get(key: string, load: () => Promise<T>, now?: number): Promise<T>;
  clear(): void;
}

/**
 * A small in-memory cache for TravelAPI results on the server.
 * It stores the promise itself, so callers asking for the same key at the same moment share one
 * request. Failures are not cached, and the oldest entry goes once there are more than `maxEntries`.
 */
export function createPromiseCache<T>({ ttlMs, maxEntries }: { ttlMs: number; maxEntries: number }): PromiseCache<T> {
  const entries = new Map<string, CacheEntry<T>>();

  return {
    get(key, load, now = Date.now()) {
      const cached = entries.get(key);
      if (cached && cached.expiresAt > now) return cached.value;

      const value = load();
      entries.delete(key); // re-insert so the Map's order stays oldest-first
      entries.set(key, { expiresAt: now + ttlMs, value });
      value.catch(() => {
        if (entries.get(key)?.value === value) entries.delete(key);
      });

      if (entries.size > maxEntries) {
        const oldest = entries.keys().next().value;
        if (oldest !== undefined) entries.delete(oldest);
      }
      return value;
    },
    clear() {
      entries.clear();
    },
  };
}