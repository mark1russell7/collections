/**
 * The default equality of each structure is SameValueZero, the equality of a native `Map` and `Set` and of
 * `Array.prototype.includes`. Each law compares a structure with its native model over the values where the
 * equalities differ: NaN, 0 and -0, a value and its text, and two objects with the same fields.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { boundedMap } from "../behaviors/bounded.js";
import { LRUCache, lruMap } from "../behaviors/lru.js";
import { compose } from "../core/middleware.js";
import { arrayDeque } from "../impl/array-deque.js";
import { arrayList } from "../impl/array-list.js";
import { hashMap } from "../impl/hash-map.js";
import { hashSet } from "../impl/hash-set.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import { linkedList } from "../impl/linked-list.js";
import { priorityQueue } from "../impl/priority-queue.js";
import { treeMap } from "../impl/tree-map.js";
import { treeSet } from "../impl/tree-set.js";
import type { Collection } from "../interfaces/collection.js";
import type { MapLike } from "../interfaces/map.js";
import { defaultEq, defaultHash, deepEq, eqBy, shallowEq } from "../utils/defaults.js";

const one = { x: 1 };
const two = { x: 1 };

/** The values where the common equalities differ. */
const EDGES: readonly unknown[] = [Number.NaN, 0, -0, 1, "1", 1n, "", null, undefined, true, one, two, Infinity];
const edge = fc.constantFrom(...EDGES);
const edges = fc.array(edge, { maxLength: 12 });

/** The number edges, for the structures that sort their values. */
const numbers = fc.array(fc.constantFrom(Number.NaN, 0, -0, 1, -1, Infinity, -Infinity), { maxLength: 12 });

const RUNS = { numRuns: 300 };

describe("defaultEq is the equality of a native Map and Set", () => {
  it("agrees with Set.has on each pair of the edge values", () => {
    for (const a of EDGES) for (const b of EDGES) expect(defaultEq(a, b), `${String(a)} and ${String(b)}`).toBe(new Set([a]).has(b));
  });

  it("agrees with deepEq on primitives, and two equal values have one hash", async () => {
    await fc.assert(
      fc.property(edge, edge, (a, b) => {
        if (typeof a !== "object" || typeof b !== "object") expect(defaultEq(a, b)).toBe(deepEq(a, b));
        if (defaultEq(a, b)) expect(defaultHash(a)).toBe(defaultHash(b));
      }),
      RUNS,
    );
  });

  it("is the equality of the parts in shallowEq and eqBy", () => {
    for (const a of EDGES) {
      for (const b of EDGES) {
        expect(shallowEq({ part: a }, { part: b })).toBe(defaultEq(a, b));
        expect(eqBy<{ part: unknown }>("part")({ part: a }, { part: b })).toBe(defaultEq(a, b));
      }
    }
  });
});

for (const [name, make] of [
  ["arrayList", () => arrayList<unknown>()],
  ["linkedList", () => linkedList<unknown>()],
  ["arrayDeque", () => arrayDeque<unknown>()],
  ["hashSet", () => hashSet<unknown>()],
] as const) {
  describe(`${name} finds a value as its native model finds it`, () => {
    it("contains agrees with includes, and remove takes each value that contains finds", async () => {
      await fc.assert(
        fc.property(edges, edge, (values, wanted) => {
          const collection: Collection<unknown> = make();
          for (const value of values) collection.add(value);
          const present = values.includes(wanted);
          expect(collection.contains(wanted)).toBe(present);
          const size = collection.size;
          expect(collection.remove(wanted)).toBe(present);
          expect(collection.size).toBe(size - (present ? 1 : 0));
        }),
        RUNS,
      );
    });
  });
}

for (const [name, make] of [
  ["arrayList", arrayList],
  ["linkedList", linkedList],
] as const) {
  it(`${name}: indexOf and lastIndexOf use the equality of includes`, async () => {
    await fc.assert(
      fc.property(edges, edge, (values, wanted) => {
        const list = make<unknown>();
        list.addAll(values);
        const equal = (value: unknown): boolean => [value].includes(wanted);
        expect(list.indexOf(wanted)).toBe(values.findIndex(equal));
        expect(list.lastIndexOf(wanted)).toBe(values.findLastIndex(equal));
      }),
      RUNS,
    );
  });
}

describe("hashSet and treeSet hold the elements of a native Set", () => {
  for (const [name, make] of [
    ["hashSet", () => hashSet<number>()],
    ["treeSet", () => treeSet<number>()],
  ] as const) {
    it(`${name}: the size and the members agree`, async () => {
      await fc.assert(
        fc.property(numbers, numbers, (values, probes) => {
          const set = make();
          const model = new Set<number>();
          for (const value of values) {
            expect(set.add(value)).toBe(!model.has(value));
            model.add(value);
          }
          expect(set.size).toBe(model.size);
          for (const probe of probes) expect(set.contains(probe)).toBe(model.has(probe));
        }),
        RUNS,
      );
    });
  }
});

/** Each map, also below layers: a layer must not change the equality of its base. */
const maps: readonly (readonly [string, () => MapLike<number, unknown>])[] = [
  ["hashMap", () => hashMap<number, unknown>()],
  ["linkedHashMap", () => linkedHashMap<number, unknown>()],
  ["treeMap", () => treeMap<number, unknown>()],
  ["lruMap over hashMap", () => lruMap<number, unknown>({ capacity: 100 })(hashMap<number, unknown>())],
  ["boundedMap and lruMap over hashMap", () => compose(boundedMap<number, unknown>({ capacity: 100 }), lruMap<number, unknown>({ capacity: 100 }))(hashMap<number, unknown>())],
];

describe.each(maps)("%s holds the entries of a native Map", (_name, make) => {
  it("finds each key and compares each value as the native model", async () => {
    await fc.assert(
      fc.property(fc.array(fc.tuple(fc.constantFrom(Number.NaN, 0, -0, 1), edge), { maxLength: 12 }), edge, (entries, wanted) => {
        const map = make();
        const model = new Map<number, unknown>();
        for (const [key, value] of entries) {
          map.set(key, value);
          model.set(key, value);
        }
        expect(map.size).toBe(model.size);
        for (const key of [Number.NaN, 0, -0, 1]) {
          expect(map.has(key)).toBe(model.has(key));
          const match = model.has(key) && [model.get(key)].includes(wanted);
          expect(map.deleteEntry(key, wanted)).toBe(match);
          if (match) model.delete(key);
        }
        expect(map.size).toBe(model.size);
      }),
      RUNS,
    );
  });

  it("replaceEntry finds NaN, and 0 for -0", () => {
    const map = make();
    map.set(1, Number.NaN);
    expect(map.replaceEntry(1, Number.NaN, 0)).toBe(true);
    expect(map.replaceEntry(1, -0, "done")).toBe(true);
    expect(map.get(1)).toBe("done");
  });
});

it("priorityQueue removes NaN by value", () => {
  const queue = priorityQueue<number>([3, Number.NaN, 1]);
  expect(queue.contains(Number.NaN)).toBe(true);
  expect(queue.remove(Number.NaN)).toBe(true);
  expect(queue.contains(Number.NaN)).toBe(false);
  expect([queue.poll(), queue.poll()]).toEqual([1, 3]);
});

it("an LRU cache has one entry for the key NaN", () => {
  const cache = new LRUCache<number, string>(2);
  cache.set(Number.NaN, "a");
  cache.set(Number.NaN, "b");
  expect(cache.size).toBe(1);
  expect(cache.get(Number.NaN)).toBe("b");
});
