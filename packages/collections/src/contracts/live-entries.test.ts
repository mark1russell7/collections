// The layers with a time limit and the LRU ones hold only their live entries, also after 1,000,000 sets and deletes. V8 counts
// the live objects. The lane of the mutation tests does not start this file, because its time counts for each mutant.

import { queryObjects } from "node:v8";
import { fakeClock } from "@mark1russell7/algebra/clock";
import { describe, expect, it } from "vitest";
import { lruCache, lruMap } from "../behaviors/lru.js";
import { ttlCache, ttlCollection, ttlMap } from "../behaviors/ttl.js";
import { hashMap } from "../impl/hash-map.js";
import { hashSet } from "../impl/hash-set.js";

/** A time limit that no test reaches. */
const LIMIT = 1_000;
/** This interval starts no check in the background. */
const never = 2 ** 31 - 1;

describe("the memory after 1,000,000 sets and deletes", () => {
  class HeldKey {
    readonly held = true;
  }
  class HeldValue {
    readonly held = true;
  }
  const LIVE = 100;
  /** The largest count of deleted keys that a map keeps: one for each 16 live entries. Their values leave at once. */
  const MARKS = Math.floor(LIVE / 16);

  it.each([
    ["ttlMap", () => ttlMap<HeldKey, HeldValue>({ ttl: LIMIT, checkInterval: never, clock: fakeClock() })(hashMap<HeldKey, HeldValue>({ hash: hashOfHeld }))],
    ["TTLCache", () => ttlCache<HeldKey, HeldValue>(LIMIT, { checkInterval: never, clock: fakeClock() })],
    ["lruMap", () => lruMap<HeldKey, HeldValue>({ capacity: 2 * LIVE, clock: fakeClock() })(hashMap<HeldKey, HeldValue>({ hash: hashOfHeld }))],
    ["LRUCache", () => lruCache<HeldKey, HeldValue>(2 * LIVE)],
    ["ttlCollection", collection],
  ] as const)("%s holds only its live entries, and at most one deleted key for each 16 of them", (name, make) => {
    const count = (): number[] => [queryObjects(HeldKey, { format: "count" }), queryObjects(HeldValue, { format: "count" })];
    const before = count();
    const map: { set(key: HeldKey, value: HeldValue): unknown; delete(key: HeldKey): unknown; readonly size: number; dispose?(): void } = make();
    // The oldest key leaves first, and each tenth new key has its delete and its set again
    const keys: HeldKey[] = [];
    for (let i = 0; i < 1_000_000; i++) {
      const added = new HeldKey();
      map.set(added, new HeldValue());
      if (i % 10 === 0) {
        map.delete(added);
        map.set(added, new HeldValue());
      }
      const oldest = keys[i % LIVE];
      if (oldest !== undefined) map.delete(oldest);
      keys[i % LIVE] = added;
    }
    keys.length = 0;
    expect(map.size).toBe(LIVE);
    const [heldKeys, heldValues] = count().map((objects, i) => objects - before[i]!);
    // A collection has no values
    expect(heldValues).toBe(name === "ttlCollection" ? 0 : LIVE);
    expect(heldKeys).toBeGreaterThanOrEqual(LIVE);
    expect(heldKeys).toBeLessThanOrEqual(LIVE + MARKS);
    map.dispose?.();
  }, 60_000);

  /** A set under `ttlCollection`, with the methods of a map. */
  function collection(): { set(key: HeldKey): unknown; delete(key: HeldKey): unknown; readonly size: number; dispose(): void } {
    const set = ttlCollection<HeldKey>({ ttl: LIMIT, checkInterval: never, clock: fakeClock() })(hashSet<HeldKey>({ hash: hashOfHeld }));
    return {
      set: (key) => set.add(key),
      delete: (key) => set.remove(key),
      get size() {
        return set.size;
      },
      dispose: () => set.dispose(),
    };
  }

  /** The hash map of the package reads the fields of a key for its hash, and all these keys have the same fields. */
  const hashes = new WeakMap<HeldKey, number>();
  let nextHash = 0;
  function hashOfHeld(key: HeldKey): number {
    let hash = hashes.get(key);
    if (hash === undefined) hashes.set(key, (hash = nextHash++));
    return hash;
  }
});
