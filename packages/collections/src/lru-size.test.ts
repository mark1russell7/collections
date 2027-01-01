/**
 * Tests of the size bound of `LRUCache`: the eviction by size, an entry larger than the bound, and a model of the two bounds.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { LRUCache, lruCache } from "./index.js";

/** This function makes a cache of texts with a bound on the sum of their lengths, and the list of its evictions. */
function texts(max: number, capacity?: number): { cache: LRUCache<string, string>; evicted: [string, string][] } {
  const evicted: [string, string][] = [];
  const cache = lruCache<string, string>({ capacity, size: { max, of: (value) => value.length }, onEvict: (key, value) => evicted.push([key, value]) });
  return { cache, evicted };
}

describe("LRUCache with a size bound", () => {
  it("evicts the least recently used entries until the new entry is in the bound", () => {
    const { cache, evicted } = texts(10);
    cache.set("a", "1234");
    cache.set("b", "123");
    cache.set("c", "123");
    expect([cache.totalSize, cache.isFull]).toEqual([10, true]);
    cache.get("a");
    // The new entry needs 5: b and c go, and a stays because the get was a use.
    cache.set("d", "12345");
    expect(evicted).toEqual([["b", "123"], ["c", "123"]]);
    expect([...cache.keys()]).toEqual(["d", "a"]);
    expect([cache.totalSize, cache.isFull]).toEqual([9, false]);
  });

  it("does not keep an entry larger than the bound, and keeps each other entry", () => {
    const { cache, evicted } = texts(5);
    cache.set("a", "12");
    cache.set("big", "123456");
    expect([...cache.entries()]).toEqual([["a", "12"]]);
    // A larger value for a key of the cache removes the old value, so a get does not give a stale one.
    cache.set("a", "123456");
    expect([cache.get("a"), cache.size, cache.totalSize]).toEqual([undefined, 0, 0]);
    expect(evicted).toEqual([]);
    // An entry of exactly the bound stays.
    cache.set("a", "12345");
    expect(cache.totalSize).toBe(5);
  });

  it("evicts the other entries when a replaced value grows, and never the entry itself", () => {
    const { cache, evicted } = texts(6);
    cache.set("a", "12");
    cache.set("b", "12");
    cache.set("c", "12");
    cache.set("a", "123456");
    expect(evicted).toEqual([["b", "12"], ["c", "12"]]);
    expect([...cache.entries()]).toEqual([["a", "123456"]]);
  });

  it("measures an entry one time for each set, and frees that size", () => {
    const cache = lruCache<string, number[]>({ size: { max: 10, of: (value) => value.length } });
    const value = [1, 2, 3];
    cache.set("a", value);
    value.push(4, 5);
    expect(cache.totalSize).toBe(3);
    cache.set("b", [1]);
    cache.delete("a");
    expect(cache.totalSize).toBe(1);
    cache.deleteWhere(() => true);
    expect(cache.totalSize).toBe(0);
    cache.set("b", [1]);
    cache.clear();
    expect(cache.totalSize).toBe(0);
  });

  it("throws RangeError for a bad bound, for no bound, and for a bad size, and a bad size changes nothing", () => {
    for (const max of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => texts(max), String(max)).toThrow(RangeError);
    expect(() => new LRUCache<string, string>({})).toThrow(RangeError);
    expect(() => texts(5, 0)).toThrow(RangeError);
    const cache = lruCache<string, number>({ size: { max: 10, of: (value) => value } });
    cache.set("a", 4);
    for (const size of [-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => cache.set("a", size), String(size)).toThrow(RangeError);
    expect([[...cache.entries()], cache.totalSize]).toEqual([[["a", 4]], 4]);
  });

  it("has no size with a count of entries only, and onEvict of the second parameter works", () => {
    const evicted: string[] = [];
    const cache = lruCache<string, number>(1, (key) => evicted.push(key));
    cache.set("a", 1);
    cache.set("b", 2);
    expect([evicted, cache.totalSize, cache.isFull]).toEqual([["a"], 0, true]);
  });

  it("equals a model with the two bounds for each sequence of calls (property)", async () => {
    const key = fc.integer({ min: 0, max: 6 });
    const op = fc.oneof(
      { weight: 4, arbitrary: fc.record({ kind: fc.constant("set" as const), key, size: fc.integer({ min: 0, max: 14 }) }) },
      { weight: 2, arbitrary: fc.record({ kind: fc.constant("get" as const), key }) },
      { weight: 1, arbitrary: fc.record({ kind: fc.constant("delete" as const), key }) },
    );
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), fc.option(fc.integer({ min: 1, max: 5 }), { nil: undefined }), fc.array(op, { maxLength: 60 }), (max, capacity, ops) => {
        const evicted: [number, number][] = [];
        const cache = lruCache<number, number>({ capacity, size: { max, of: (value) => value }, onEvict: (k, v) => evicted.push([k, v]) });
        // The model: a Map with the least recent key first.
        const model = new Map<number, number>();
        const gone: [number, number][] = [];
        const sum = (): number => [...model.values()].reduce((a, b) => a + b, 0);
        for (const o of ops) {
          const old = model.get(o.key);
          if (o.kind === "get") {
            expect(cache.get(o.key)).toBe(old);
            if (old !== undefined) (model.delete(o.key), model.set(o.key, old));
          } else if (o.kind === "delete") {
            expect(cache.delete(o.key)).toBe(model.delete(o.key));
          } else {
            cache.set(o.key, o.size);
            model.delete(o.key);
            if (o.size <= max) {
              for (const [k, v] of model) {
                if (model.size < (capacity ?? Number.POSITIVE_INFINITY) && sum() + o.size <= max) break;
                model.delete(k);
                gone.push([k, v]);
              }
              model.set(o.key, o.size);
            }
          }
          expect([...cache.entries()].reverse()).toEqual([...model]);
          expect(cache.totalSize).toBe(sum());
          expect(cache.totalSize).toBeLessThanOrEqual(max);
          expect(evicted).toEqual(gone);
        }
      }),
    );
  });
});
