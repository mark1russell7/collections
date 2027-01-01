/**
 * Tests of the capacity check and of `LRUCache.deleteWhere`.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  arrayDeque,
  arrayList,
  boundedDeque,
  boundedList,
  boundedMap,
  boundedQueue,
  hashMap,
  LRUCache,
  lruCache,
  lruMap,
} from "./index.js";

const BAD = [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1];

describe("the capacity check", () => {
  const makers: ReadonlyArray<readonly [string, (capacity: number) => unknown]> = [
    ["LRUCache", (capacity) => new LRUCache<string, number>(capacity)],
    ["lruCache", (capacity) => lruCache<string, number>(capacity)],
    ["lruMap", (capacity) => lruMap<string, number>({ capacity })],
    ["boundedList", (capacity) => boundedList<number>({ capacity })],
    ["boundedQueue", (capacity) => boundedQueue<number>({ capacity })],
    ["boundedDeque", (capacity) => boundedDeque<number>({ capacity })],
    ["boundedMap", (capacity) => boundedMap<string, number>({ capacity })],
  ];

  for (const [name, make] of makers) {
    it(`${name} throws RangeError for a capacity that is not a positive whole number`, () => {
      for (const capacity of BAD) {
        expect(() => make(capacity), String(capacity)).toThrow(RangeError);
      }
    });

    it(`${name} accepts each positive whole number`, () => {
      for (const capacity of [1, 2, 1000]) {
        expect(() => make(capacity)).not.toThrow();
      }
    });
  }

  it("a layer with a correct capacity still works", () => {
    const list = boundedList<number>({ capacity: 1 })(arrayList<number>());
    list.add(1);
    expect(list.isFull).toBe(true);
    const queue = boundedQueue<number>({ capacity: 1 })(arrayDeque<number>());
    queue.enqueue(1);
    expect(queue.isFull).toBe(true);
    const deque = boundedDeque<number>({ capacity: 1 })(arrayDeque<number>());
    deque.addLast(1);
    expect(deque.isFull).toBe(true);
    const map = lruMap<string, number>({ capacity: 1 })(hashMap<string, number>());
    map.set("a", 1);
    map.set("b", 2);
    expect([...map.keys()]).toEqual(["b"]);
  });

  it("an LRUCache of capacity 1 keeps the last key", () => {
    const cache = lruCache<string, number>(1);
    cache.set("a", 1);
    cache.set("b", 2);
    expect([...cache.keys()]).toEqual(["b"]);
  });
});

describe("the iteration of LRUCache", () => {
  it.each([3, 40])("ends when a clear comes in the loop, with %i entries", (size) => {
    for (const read of ["keys", "entries"] as const) {
      const cache = lruCache<number, string>(size);
      for (let key = 0; key < size; key++) cache.set(key, "value");
      let steps = 0;
      for (const _ of cache[read]()) {
        steps++;
        cache.clear();
      }
      expect([steps, cache.size]).toEqual([1, 0]);
    }
  });
});

describe("LRUCache.deleteWhere", () => {
  it("deletes the matched entries and gives their number", () => {
    const cache = lruCache<string, number>(10);
    for (const [key, value] of [["a", 1], ["b", 2], ["c", 3], ["d", 4]] as const) cache.set(key, value);
    expect(cache.deleteWhere((value) => value % 2 === 0)).toBe(2);
    expect([...cache.entries()]).toEqual([["c", 3], ["a", 1]]);
    expect(cache.size).toBe(2);
    expect(cache.has("b")).toBe(false);
  });

  it("is not a use, and it does not call onEvict", () => {
    const evicted: string[] = [];
    const cache = lruCache<string, number>(3, (key) => evicted.push(key));
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    cache.deleteWhere((_, key) => key === "b");
    expect(evicted).toEqual([]);
    cache.set("d", 4);
    cache.set("e", 5);
    // The least recently used entry was "a", and it is still "a" after deleteWhere
    expect(evicted).toEqual(["a"]);
    expect([...cache.keys()]).toEqual(["e", "d", "c"]);
  });

  it("gives the key and the value, the most recent entry first", () => {
    const cache = lruCache<string, number>(5);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.get("a");
    const seen: Array<[string, number]> = [];
    expect(cache.deleteWhere((value, key) => (seen.push([key, value]), false))).toBe(0);
    expect(seen).toEqual([["a", 1], ["b", 2]]);
  });

  it("stays correct when matches changes the cache", () => {
    const cache = lruCache<string, number>(5);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    // The visit order is c, b, a. At c, the function deletes b and sets b again with a new node.
    const count = cache.deleteWhere((_, key) => {
      if (key === "c") {
        cache.delete("b");
        cache.set("b", 20);
      }
      return key !== "a";
    });
    // The old node of b is gone, so the visit skips it. The new b came after the snapshot.
    expect(count).toBe(1);
    expect([...cache.entries()]).toEqual([["b", 20], ["a", 1]]);
  });

  // A cache of 40 entries keeps some deleted keys in its table, and a small one keeps none
  it.each([3, 40])("does not delete a key that matches deletes and sets again, with %i entries", (size) => {
    const cache = lruCache<number, string>(size);
    for (let key = 0; key < size; key++) cache.set(key, "old");
    const count = cache.deleteWhere((_, key) => {
      if (key !== size - 1) return key === 1;
      // The visit starts here. The two keys come back with new entries, which are not in the snapshot.
      for (const again of [0, key]) {
        cache.delete(again);
        cache.set(again, "new");
      }
      return true;
    });
    expect([count, cache.size, cache.has(1)]).toEqual([1, size - 1, false]);
    expect([...cache.entries()].slice(0, 2)).toEqual([[size - 1, "new"], [0, "new"]]);
  });

  it("counts an entry once when matches deletes that entry itself", () => {
    const cache = lruCache<string, number>(5);
    cache.set("a", 1);
    const count = cache.deleteWhere((_, key) => cache.delete(key));
    expect(count).toBe(0);
    expect(cache.size).toBe(0);
  });

  it("keeps the earlier deletes when matches throws", () => {
    const cache = lruCache<string, number>(5);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    expect(() =>
      cache.deleteWhere((_, key) => {
        if (key === "a") throw new Error("stop");
        return true;
      })
    ).toThrow("stop");
    expect([...cache.keys()]).toEqual(["a"]);
  });

  it("equals a filter of the entries, and keeps their order (property)", async () => {
    const op = fc.oneof(
      fc.record({ kind: fc.constant("set" as const), key: fc.integer({ min: 0, max: 9 }), value: fc.integer() }),
      fc.record({ kind: fc.constant("get" as const), key: fc.integer({ min: 0, max: 9 }) })
    );
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 6 }), fc.array(op, { maxLength: 40 }), fc.integer({ min: 2, max: 4 }), (capacity, ops, mod) => {
        const cache = lruCache<number, number>(capacity);
        for (const o of ops) {
          if (o.kind === "set") cache.set(o.key, o.value);
          else cache.get(o.key);
        }
        const before = [...cache.entries()];
        const matches = (value: number, key: number): boolean => (key + Math.abs(value)) % mod === 0;
        const kept = before.filter(([key, value]) => !matches(value, key));
        expect(cache.deleteWhere(matches)).toBe(before.length - kept.length);
        expect([...cache.entries()]).toEqual(kept);
        expect(cache.size).toBe(kept.length);
      })
    );
  });
});
