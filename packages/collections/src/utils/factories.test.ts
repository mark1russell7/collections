/**
 * The laws of `range` and `nCopies` (C40): exact steps, and a check of each argument.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  buildList, buildMap, emptyList, emptyMap, emptyQueue, groupBy, immutableListOf, immutableMapOf, listOf, mapOf, nCopies,
  queueOf, range, rangeTo, singletonList, singletonMap, toMap,
} from "./factories.js";

/** This value is a finite number of a small size, for the start and the end of a range. */
const bound = fc.double({ min: -1000, max: 1000, noNaN: true, noDefaultInfinity: true });

/** This value is a step of a range, positive or negative, with at most 20 000 numbers between two bounds. */
const step = fc
  .double({ min: 0.1, max: 100, noNaN: true, noDefaultInfinity: true })
  .chain((size) => fc.constantFrom(size, -size));

/** This function tells if a value comes before `end` in the direction of `step`. */
const before = (value: number, end: number, by: number): boolean => (by > 0 ? value < end : value > end);

describe("range (C40)", () => {
  it("gives start + i * step at each index i, so the error of a fraction does not grow", async () => {
    await fc.assert(
      fc.property(bound, bound, step, (start, end, by) => {
        const values = range(start, end, by).toArray();
        values.forEach((value, i) => expect(value).toBe(start + i * by));
      }),
    );
  });

  it("gives each number before end, and stops at the first number that is not", async () => {
    await fc.assert(
      fc.property(bound, bound, step, (start, end, by) => {
        const values = range(start, end, by).toArray();
        for (const value of values) expect(before(value, end, by)).toBe(true);
        expect(before(start + values.length * by, end, by)).toBe(false);
      }),
    );
  });

  it("gives ten numbers from 0 to 1 by 0.1", () => {
    const values = range(0, 1, 0.1).toArray();
    expect(values).toHaveLength(10);
    expect(values[3]).toBe(3 * 0.1);
    expect(values[9]).toBe(9 * 0.1);
  });

  it("counts down with a negative step", () => {
    expect(range(10, 0, -3).toArray()).toEqual([10, 7, 4, 1]);
    expect(range(0, 10, -1).toArray()).toEqual([]);
  });

  it("throws a RangeError for a start, an end or a step that is not finite, and for a step of 0", async () => {
    const bad = fc.constantFrom(Number.NaN, Infinity, -Infinity);
    await fc.assert(
      fc.property(bad, fc.integer({ min: 0, max: 2 }), (value, place) => {
        const args: [number, number, number] = [0, 5, 1];
        args[place] = value;
        expect(() => range(...args)).toThrow(RangeError);
      }),
    );
    expect(() => range(0, 5, 0)).toThrow(RangeError);
    expect(() => rangeTo(Infinity)).toThrow(RangeError);
  });

  it("throws a RangeError for a list that is longer than an array, before it adds a number", () => {
    expect(() => range(0, 2 ** 32)).toThrow(RangeError);
    expect(() => range(-1e308, 1e308)).toThrow(RangeError);
    expect(() => range(0, 1, Number.MIN_VALUE)).toThrow(RangeError);
  });
});

describe("nCopies (C40)", () => {
  it("gives n copies for each safe integer n of 0 or more", async () => {
    await fc.assert(
      fc.property(fc.nat({ max: 100 }), (n) => {
        expect(nCopies(n, "x").toArray()).toEqual(Array.from({ length: n }, () => "x"));
      }),
    );
  });

  it("throws a RangeError for a count that is not a safe integer of 0 or more", async () => {
    const bad = fc.oneof(
      fc.constantFrom(Number.NaN, Infinity, -Infinity, -1, 2.5, 2 ** 53),
      fc.double({ noNaN: true }).filter((n) => !Number.isSafeInteger(n) || n < 0),
    );
    await fc.assert(
      fc.property(bad, (n) => {
        expect(() => nCopies(n, "x")).toThrow(RangeError);
      }),
    );
  });
});

describe("the empty and the singleton collections (C10)", () => {
  it("emptyList, emptyQueue and emptyMap give one shared value that throws for each write", () => {
    expect(emptyList()).toBe(emptyList());
    expect(emptyQueue()).toBe(emptyQueue());
    expect(emptyMap()).toBe(emptyMap());
    expect([emptyList().size, emptyQueue().size, emptyMap().size]).toEqual([0, 0, 0]);
    expect(() => emptyList<number>().add(1)).toThrow(/readonly/);
    expect(() => emptyQueue<number>().offer(1)).toThrow(/readonly/);
    expect(() => emptyMap<string, number>().set("a", 1)).toThrow(/readonly/);
  });

  it("singletonList and singletonMap have one element and throw for each write", () => {
    const list = singletonList(undefined);
    const map = singletonMap("a", 1);
    expect(list.toArray()).toEqual([undefined]);
    expect([...map]).toEqual([{ key: "a", value: 1 }]);
    expect(() => list.add(undefined)).toThrow(/readonly/);
    expect(() => map.set("b", 2)).toThrow(/readonly/);
  });

  it("immutableListOf and immutableMapOf hold their arguments, for each count of them", async () => {
    await fc.assert(
      fc.property(fc.array(fc.nat(9), { maxLength: 4 }), (xs) => {
        const list = immutableListOf(...xs);
        expect(list.toArray()).toEqual(xs);
        expect(() => list.push(1)).toThrow(/readonly/);
        const map = immutableMapOf(...xs.map((x): [number, string] => [x, `v${x}`]));
        const sorted = [...map.keys()].sort((a, b) => a - b);
        expect(sorted).toEqual([...new Set(xs)].sort((a, b) => a - b));
        for (const x of xs) expect(map.get(x)).toBe(`v${x}`);
        expect(() => map.delete(1)).toThrow(/readonly/);
      }),
    );
  });
});

describe("the collections from arguments, from a builder and from an iterable (C10)", () => {
  it("listOf, queueOf and mapOf give collections that change", () => {
    const [list, queue, map] = [listOf(1, 2), queueOf(1, 2), mapOf(["a", 1])];
    list.add(3);
    map.set("b", 2);
    expect([list.toArray(), queue.poll(), queue.poll(), map.get("a"), map.get("b")]).toEqual([[1, 2, 3], 1, 2, 1, 2]);
    expect([listOf().size, queueOf().size, mapOf().size]).toEqual([0, 0, 0]);
  });

  it("buildList and buildMap give the collection that the builder filled", () => {
    expect(buildList<number>((list) => void list.addAll([1, 2])).toArray()).toEqual([1, 2]);
    expect(buildMap<string, number>((map) => void map.set("a", 1)).get("a")).toBe(1);
  });

  it("toMap keeps the last element of each key, and groupBy keeps all of them in their order", async () => {
    await fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 20 }), { maxLength: 20 }), (xs) => {
        const key = (x: number): number => x % 3;
        const [last, text, groups] = [toMap(xs, key), toMap(xs, key, String), groupBy(xs, key)];
        for (const k of [0, 1, 2]) {
          const group = xs.filter((x) => key(x) === k);
          expect(last.getOrUndefined(k)).toBe(group.at(-1));
          expect(text.getOrUndefined(k)).toBe(group.length > 0 ? String(group.at(-1)) : undefined);
          expect(groups.getOrUndefined(k)?.toArray() ?? []).toEqual(group);
        }
        expect(groups.size).toBe(new Set(xs.map(key)).size);
      }),
    );
  });

  it("rangeTo counts from 0", () => {
    expect(rangeTo(3).toArray()).toEqual([0, 1, 2]);
    expect(rangeTo(0).toArray()).toEqual([]);
  });
});
