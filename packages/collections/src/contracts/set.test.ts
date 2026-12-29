/**
 * The set algebra of HashSet and TreeSet, the navigation of TreeSet, and the access order of LinkedHashMap. The random
 * sequences of the Set contract are in `structures.test.ts`.
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { hashSet } from "../impl/hash-set.js";
import { treeSet } from "../impl/tree-set.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import type { Set as SetLike, NavigableSet } from "../interfaces/set.js";

type AlgebraSet = SetLike<number> & Record<"isSubsetOf" | "isSupersetOf" | "isDisjointFrom", (other: Iterable<number>) => boolean>;

for (const [name, create] of [
  ["HashSet", (xs: number[]) => hashSet(xs)],
  ["TreeSet", (xs: number[]) => treeSet(xs)],
] as const) {
  it(`${name}: isSubsetOf, isSupersetOf and isDisjointFrom compare the elements`, async () => {
    const few = fc.array(fc.integer({ min: 0, max: 4 }), { maxLength: 5 });
    await fc.assert(
      fc.property(few, few, (xs, ys) => {
        const set = create(xs) as AlgebraSet;
        expect(set.isSubsetOf(ys)).toBe(xs.every((x) => ys.includes(x)));
        expect(set.isSupersetOf(ys)).toBe(ys.every((y) => xs.includes(y)));
        expect(set.isDisjointFrom(ys)).toBe(!xs.some((x) => ys.includes(x)));
      }),
    );
  });
}

describe("the text and the table of a set", () => {
  it("names the class and each element", () => {
    expect(String(hashSet(["a"]))).toBe("HashSet{a}");
    expect(String(treeSet([2, 1]))).toBe("TreeSet{1, 2}");
    expect(hashSet([1, 2]).getStats()).toMatchObject({ size: 2, capacity: 16 });
  });
});

describe("TreeSet against a sorted array", () => {
  it("finds the neighbours, the ends and the ranges of each element, in the order of the comparator", async () => {
    const numbers = fc.integer({ min: -20, max: 20 });
    await fc.assert(
      fc.property(fc.uniqueArray(numbers, { maxLength: 30 }), numbers, numbers, fc.constantFrom(1, -1), (xs, at, to, sign) => {
        const compare = (a: number, b: number): number => sign * (a - b);
        const set = treeSet<number>({ compare });
        expect(set.addAll(xs)).toBe(xs.length > 0);
        const sorted = [...xs].sort(compare);
        const below = sorted.filter((x) => compare(x, at) < 0);
        const from = sorted.filter((x) => compare(x, at) >= 0);
        const above = from.filter((x) => x !== at);
        const equal = xs.includes(at) ? at : undefined;
        expect([set.lower(at), set.floor(at), set.ceiling(at), set.higher(at)]).toEqual([
          below.at(-1), equal ?? below.at(-1), from[0], above[0],
        ]);
        expect(set.headSet(at).toArray()).toEqual(below);
        expect(set.tailSet(at).toArray()).toEqual(from);
        expect(set.subSet(at, to).toArray()).toEqual(from.filter((x) => compare(x, to) < 0));
        expect(set.descendingSet().toArray()).toEqual([...sorted].reverse());
        expect([...set.descendingIterator()]).toEqual([...sorted].reverse());
        if (sorted.length > 0) expect([set.first(), set.last()]).toEqual([sorted[0], sorted.at(-1)]);
        expect([set.pollFirst(), set.pollLast()]).toEqual([sorted.shift(), sorted.pop()]);
        expect(set.toArray()).toEqual(sorted);
      }),
    );
  });
});

describe("TreeSet navigation", () => {
  it("finds floor, ceiling, lower, higher and polls both ends", () => {
    const set = treeSet<number>() as NavigableSet<number>;
    set.addAll([10, 20, 30, 40]);
    expect([set.floor(25), set.ceiling(25), set.lower(20), set.higher(20)]).toEqual([20, 30, 10, 30]);
    expect([set.first(), set.last()]).toEqual([10, 40]);
    expect([set.pollFirst(), set.pollLast()]).toEqual([10, 40]);
    expect(set.toArray()).toEqual([20, 30]);
    expect([...set.descendingSet()]).toEqual([30, 20]);
    expect(set.headSet(30).toArray()).toEqual([20]);
    expect(set.tailSet(30).toArray()).toEqual([30]);
  });

  it("throws first() and last() on an empty set", () => {
    const set = treeSet<number>();
    expect(() => set.first()).toThrow();
    expect(() => set.last()).toThrow();
  });
});

describe("LinkedHashMap with access order", () => {
  it("moves an entry to the end when it is read or written", () => {
    const map = linkedHashMap<string, number>({ accessOrder: true });
    map.set("a", 1);
    map.set("b", 2);
    map.set("c", 3);
    map.get("a");
    map.set("b", 20);
    expect([...map.keys()]).toEqual(["c", "a", "b"]);
    map.delete("a");
    expect([...map.keys()]).toEqual(["c", "b"]);
  });
});
