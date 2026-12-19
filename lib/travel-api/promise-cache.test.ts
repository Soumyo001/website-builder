import { describe, expect, it, vi } from "vitest";
import { createPromiseCache } from "./promise-cache";

describe("createPromiseCache", () => {
  it("reuses a value until it expires, then loads it again", async () => {
    const cache = createPromiseCache<string>({ ttlMs: 1000, maxEntries: 10 });
    const load = vi.fn(async () => "value");

    await cache.get("a", load, 0);
    await cache.get("a", load, 999);
    expect(load).toHaveBeenCalledTimes(1);

    await cache.get("a", load, 1000);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shares one load between callers asking at the same moment", async () => {
    const cache = createPromiseCache<string>({ ttlMs: 1000, maxEntries: 10 });
    const load = vi.fn(async () => "value");

    await Promise.all([cache.get("a", load, 0), cache.get("a", load, 0)]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not keep failures", async () => {
    const cache = createPromiseCache<string>({ ttlMs: 1000, maxEntries: 10 });
    await expect(cache.get("a", () => Promise.reject(new Error("boom")), 0)).rejects.toThrow("boom");
    await expect(cache.get("a", async () => "ok", 1)).resolves.toBe("ok");
  });

  it("drops the oldest entry when full, and clear() empties it", async () => {
    const cache = createPromiseCache<string>({ ttlMs: 1000, maxEntries: 2 });
    const load = vi.fn(async () => "value");

    await cache.get("a", load, 0);
    await cache.get("b", load, 0);
    await cache.get("c", load, 0); // "a" goes
    await cache.get("b", load, 0);
    expect(load).toHaveBeenCalledTimes(3);
    await cache.get("a", load, 0);
    expect(load).toHaveBeenCalledTimes(4);

    cache.clear();
    await cache.get("b", load, 0);
    expect(load).toHaveBeenCalledTimes(5);
  });
});