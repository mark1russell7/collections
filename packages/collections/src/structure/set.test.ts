import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { hashSet, treeSet } from "../index.js";
import type { Set } from "../interfaces/set.js";
import { bagMonoid, bagOf, foldMap, listMonoid, mapBag, mapSet, pairsOf, rangeLattice, setLattice, setOf, setOfBag, unionMonoid, valueAt } from "./index.js";

const OPTIONS = { seed: 0x5e7, numRuns: 300 };
const items = fc.array(fc.constantFrom("a", "b", "ab", "ac", "__proto__", "constructor", "10", "2"), { maxLength: 8 });
const words = listMonoid<string>();
const head = (item: string): string => item.slice(0, 1);

const byUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Each set type with a constructor of an empty set. The last one has the reversed order. */
const MAKERS: Readonly<Record<string, () => Set<string>>> = {
  HashSet: () => hashSet<string>(),
  TreeSet: () => treeSet<string>({ compare: byUnits }),
  "TreeSet from large to small": () => treeSet<string>({ compare: (a, b) => byUnits(b, a) }),
};

const texts = (set: Iterable<string>): readonly string[] => [...set].sort();

describe.each(Object.entries(MAKERS))("the lattice of %s", (_name, make) => {
  const { meet, join } = setLattice(make);
  const union = unionMonoid(make);

  it("agrees with the filters of two arrays, and changes no input", async () => {
    await fc.assert(
      fc.property(items, items, (a, b) => {
        const [left, right] = [setOf(make, a), setOf(make, b)];
        const [both, one] = [new globalThis.Set([...a, ...b]), new globalThis.Set(a.filter((item) => b.includes(item)))];
        expect(texts(join(left, right))).toEqual(texts(both));
        expect(texts(meet(left, right))).toEqual(texts(one));
        expect(texts(union.combine(left, right))).toEqual(texts(both));
        expect([texts(left), texts(right)]).toEqual([texts(new globalThis.Set(a)), texts(new globalThis.Set(b))]);
      }),
      OPTIONS,
    );
  });

  it("gives the type and the order of the sets of `make`", () => {
    const [set, expected] = [setOf(make, ["b", "a", "c"]), make()];
    expected.addAll(["b", "a", "c"]);
    expect(set.constructor).toBe(make().constructor);
    expect(join(set, make()).constructor).toBe(make().constructor);
    expect([...set]).toEqual([...expected]);
  });

  it("gives a new empty set for each read, so a change of one stays in it", () => {
    union.empty.add("a");
    expect(union.empty.size).toBe(0);
  });

  it("the set of a list and the set of its bag are equal, and a map of the items keeps this", async () => {
    await fc.assert(
      fc.property(items, items, (a, b) => {
        expect(texts(setOfBag(make, bagOf(a)))).toEqual(texts(setOf(make, a)));
        expect(texts(setOf(make, words.combine(a, b)))).toEqual(texts(join(setOf(make, a), setOf(make, b))));
        expect(texts(mapSet(make, setOf(make, a), head))).toEqual(texts(setOf(make, a.map(head))));
      }),
      OPTIONS,
    );
  });

  it("a fold with the union joins the sets of the items", () => {
    expect(texts(foldMap(union, ["ab", "bc"], (word) => setOf(make, word)))).toEqual(["a", "b", "c"]);
  });
});

it("mapSet gives the function the item only", () => {
  const count = (...values: unknown[]): number => values.length;
  expect([...mapSet(() => hashSet<number>(), hashSet(["a", "b"]), count)]).toEqual([1]);
});

describe("the bag", () => {
  type BagOf = typeof bagOf;

  /** The bag of a join is the join of the bags, and a bag has the count of each item. */
  const counts = (make: BagOf) =>
    fc.property(items, items, (a, b) => {
      expect(make(words.combine(a, b))).toEqual(bagMonoid.combine(make(a), make(b)));
      for (const item of ["a", "constructor", "__proto__"]) expect(valueAt(make(a), item) ?? 0).toBe(a.filter((other) => other === item).length);
      expect(foldMap({ empty: 0, combine: (x: number, y: number) => x + y }, pairsOf(make(a)), ([, count]) => count)).toBe(a.length);
      expect(mapBag(make(a), head)).toEqual(make(a.map(head)));
    });

  it("counts each item, and the map from a list keeps the join and the map", async () => {
    await fc.assert(counts(bagOf), OPTIONS);
    const once: BagOf = (list) => bagOf(new globalThis.Set(list));
    await expect(fc.assert(counts(once), OPTIONS)).rejects.toThrow("Property failed");
  });

  it("stops a count at the largest safe integer", () => {
    const most = { a: Number.MAX_SAFE_INTEGER };
    expect(bagMonoid.combine(most, { a: 2, b: 1 })).toEqual({ ...most, b: 1 });
  });
});

it("the lattice of the range sets gives the normal form", () => {
  const [a, b] = [[{ start: 0, end: 4 }], [{ start: 2, end: 6 }]];
  expect(rangeLattice.join(a, b)).toEqual([{ start: 0, end: 6 }]);
  expect(rangeLattice.meet(a, b)).toEqual([{ start: 2, end: 4 }]);
});
