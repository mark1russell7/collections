/**
 * The laws of the iterator functions (C10).
 *
 * - Each function gives the same elements as a plain array program.
 * - A lazy function reads its source one element at a time: it reads nothing before the first `next`.
 * - A lazy function closes its source when its reader stops early.
 */

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as iter from "../fx/iter.js";

const numbers = fc.array(fc.integer({ min: -5, max: 5 }), { maxLength: 30 });
const count = fc.integer({ min: 0, max: 35 });
const even = (x: number): boolean => x % 2 === 0;

/** This function checks a function of an iterable against the same function of an array. */
function law<A extends unknown[]>(
  actual: (xs: Iterable<number>, ...args: A) => unknown,
  expected: (xs: number[], ...args: A) => unknown,
  ...args: { [K in keyof A]: fc.Arbitrary<A[K]> }
): void {
  fc.assert(
    fc.property(numbers, fc.tuple(...(args as fc.Arbitrary<unknown>[])), (xs, rest) => {
      const result = actual(new Set(xs).size === xs.length ? new Set(xs) : xs, ...(rest as A));
      const all = typeof result === "object" && result !== null && "next" in result ? [...(result as unknown as Iterable<unknown>)] : result;
      expect(all).toEqual(expected(xs, ...(rest as A)));
    }),
  );
}

describe("the iterator functions against arrays", () => {
  it("map, filter and flatMap give the index of each element", () => {
    law((xs) => iter.map(xs, (x, i) => x * 10 + i), (xs) => xs.map((x, i) => x * 10 + i));
    law((xs) => iter.filter(xs, (x, i) => x > i - 5), (xs) => xs.filter((x, i) => x > i - 5));
    law((xs) => iter.flatMap(xs, (x, i) => [x, i]), (xs) => xs.flatMap((x, i) => [x, i]));
  });

  it("flatten, concat and enumerate", () => {
    law((xs) => iter.flatten([xs, [], xs]), (xs) => [...xs, ...xs]);
    law((xs) => iter.concat(xs, [100], xs), (xs) => [...xs, 100, ...xs]);
    law((xs) => iter.enumerate(xs), (xs) => xs.map((x, i) => [i, x]));
    expect([...iter.concat()]).toEqual([]);
  });

  it("take and skip split at an index, takeWhile and skipWhile at the first element that fails", () => {
    law((xs, n) => iter.take(xs, n), (xs, n) => xs.slice(0, n), count);
    law((xs, n) => iter.skip(xs, n), (xs, n) => xs.slice(n), count);
    const split = (xs: number[]): number => (xs.findIndex((x) => x > 2) + xs.length + 1) % (xs.length + 1);
    law((xs) => iter.takeWhile(xs, (x) => x <= 2), (xs) => xs.slice(0, split(xs)));
    law((xs) => iter.skipWhile(xs, (x) => x <= 2), (xs) => xs.slice(split(xs)));
  });

  it("zip ends with the shortest iterable, and gives nothing for no iterable", () => {
    law((xs, ys) => iter.zip<[number, number]>(xs, ys), (xs, ys) => xs.slice(0, ys.length).map((x, i) => [x, ys[i]]), numbers);
    expect([...iter.take(iter.zip(), 3)]).toEqual([]);
  });

  it("chunk and window", () => {
    const size = fc.integer({ min: 1, max: 6 });
    law(
      (xs, n) => iter.chunk(xs, n),
      (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, (i + 1) * n)),
      size,
    );
    law(
      (xs, n) => iter.window(xs, n),
      (xs, n) => Array.from({ length: Math.max(0, xs.length - n + 1) }, (_, i) => xs.slice(i, i + n)),
      size,
    );
  });

  it("partition, reduce, scan and tap", () => {
    law((xs) => iter.partition(xs, even), (xs) => [xs.filter(even), xs.filter((x) => !even(x))]);
    law((xs) => iter.reduce(xs, (acc, x, i) => `${acc},${x}:${i}`, "s"), (xs) => xs.reduce((acc, x, i) => `${acc},${x}:${i}`, "s"));
    law((xs) => iter.scan(xs, (acc, x) => acc - x, 7), (xs) => [7, ...xs.map((_, i) => xs.slice(0, i + 1).reduce((a, x) => a - x, 7))]);
    const seen: [number, number][] = [];
    expect([...iter.tap([4, 5], (x, i) => seen.push([x, i]))]).toEqual([4, 5]);
    expect(seen).toEqual([[4, 0], [5, 1]]);
  });

  it("sort and reverse do not change the source", () => {
    const source = [3, 1, 2];
    expect([...iter.sort(source, (a, b) => b - a)]).toEqual([3, 2, 1]);
    expect([...iter.sort(source)]).toEqual([1, 2, 3]);
    expect([...iter.reverse(source)]).toEqual([2, 1, 3]);
    expect(source).toEqual([3, 1, 2]);
  });

  it("distinct keeps the first element of each key, distinctConsecutive the first of each run", () => {
    law((xs) => iter.distinct(xs), (xs) => [...new Set(xs)]);
    law((xs) => iter.distinct(xs, Math.abs), (xs) => xs.filter((x, i) => xs.findIndex((y) => Math.abs(y) === Math.abs(x)) === i));
    law((xs) => iter.distinctConsecutive(xs), (xs) => xs.filter((x, i) => i === 0 || x !== xs[i - 1]));
    law((xs) => iter.distinctConsecutive(xs, even), (xs) => xs.filter((x, i) => i === 0 || even(x) !== even(xs[i - 1]!)));
    expect([...iter.distinctConsecutive([undefined, undefined, 1])]).toEqual([undefined, 1]);
  });

  it("some, every, none, find and count", () => {
    law((xs) => iter.some(xs, even), (xs) => xs.some(even));
    law((xs) => iter.every(xs, even), (xs) => xs.every(even));
    law((xs) => iter.none(xs, even), (xs) => !xs.some(even));
    law((xs) => iter.find(xs, (x) => x > 2), (xs) => xs.find((x) => x > 2));
    law((xs) => iter.count(xs), (xs) => xs.length);
    law((xs) => iter.count(xs, even), (xs) => xs.filter(even).length);
  });

  it("min and max give the first of the equal elements, sum and average the totals", () => {
    law((xs) => iter.min(xs), (xs) => (xs.length === 0 ? undefined : Math.min(...xs)));
    law((xs) => iter.max(xs), (xs) => (xs.length === 0 ? undefined : Math.max(...xs)));
    const byLength = (a: string, b: string): number => a.length - b.length;
    expect(iter.min(["bb", "a", "c"], byLength)).toBe("a");
    expect(iter.max(["a", "bb", "cc"], byLength)).toBe("bb");
    law((xs) => iter.sum(xs), (xs) => xs.reduce((a, x) => a + x, 0));
    fc.assert(
      fc.property(numbers, (xs) => {
        const mean = iter.average(xs);
        if (xs.length === 0) expect(mean).toBeUndefined();
        else expect(mean).toBeCloseTo(iter.sum(xs) / xs.length, 9);
      }),
    );
  });

  it("toArray, toSet, toMap and pipe", () => {
    law((xs) => iter.toArray(xs), (xs) => xs);
    law((xs) => iter.toSet(xs), (xs) => new Set(xs));
    law((xs) => iter.toMap(xs, Math.abs, (x) => x * 2), (xs) => new Map(xs.map((x) => [Math.abs(x), x * 2])));
    expect(iter.pipe(3)).toBe(3);
    expect(iter.pipe(3, (x) => x + 1, String)).toBe("4");
  });
});

/** This class counts the reads and the closes of an endless source. */
class Source implements Iterable<number>, Iterator<number> {
  reads = 0;
  closes = 0;
  private readonly end: number;
  constructor(end = Infinity) {
    this.end = end;
  }
  [Symbol.iterator](): Iterator<number> {
    return this;
  }
  next(): IteratorResult<number> {
    return this.reads < this.end ? { done: false, value: this.reads++ } : { done: true, value: undefined };
  }
  return(): IteratorResult<number> {
    this.closes++;
    return { done: true, value: undefined };
  }
}

const lazy: [string, (xs: Iterable<number>) => Generator<unknown>][] = [
  ["map", (xs) => iter.map(xs, (x) => x)],
  ["filter", (xs) => iter.filter(xs, () => true)],
  ["flatMap", (xs) => iter.flatMap(xs, (x) => [x])],
  ["flatten", (xs) => iter.flatten([xs])],
  ["take", (xs) => iter.take(xs, 10)],
  ["skip", (xs) => iter.skip(xs, 0)],
  ["takeWhile", (xs) => iter.takeWhile(xs, () => true)],
  ["skipWhile", (xs) => iter.skipWhile(xs, () => false)],
  ["concat", (xs) => iter.concat(xs, xs)],
  ["zip", (xs) => iter.zip(xs)],
  ["enumerate", (xs) => iter.enumerate(xs)],
  ["chunk", (xs) => iter.chunk(xs, 1)],
  ["window", (xs) => iter.window(xs, 1)],
  ["distinct", (xs) => iter.distinct(xs)],
  ["distinctConsecutive", (xs) => iter.distinctConsecutive(xs)],
  ["tap", (xs) => iter.tap(xs, () => undefined)],
];

describe("the lazy functions on an endless source", () => {
  it.each(lazy)("%s reads one element for each result, and closes its source when its reader stops", (_, make) => {
    const source = new Source();
    const result = make(source);
    expect(source.reads).toBe(0);
    result.next();
    expect(source.reads).toBe(1);
    result.next();
    expect(source.reads).toBe(2);
    expect(source.closes).toBe(0);
    result.return(undefined);
    expect(source.closes).toBe(1);
  });

  it("take and takeWhile close the source at their end", () => {
    for (const make of [(xs: Iterable<number>) => iter.take(xs, 2), (xs: Iterable<number>) => iter.takeWhile(xs, (x) => x < 2)]) {
      const source = new Source();
      expect([...make(source)]).toEqual([0, 1]);
      expect(source.closes).toBe(1);
    }
  });

  it("some, every and find close the source at the first answer", () => {
    for (const read of [
      (xs: Iterable<number>) => iter.some(xs, (x) => x === 3),
      (xs: Iterable<number>) => iter.every(xs, (x) => x < 3),
      (xs: Iterable<number>) => iter.find(xs, (x) => x === 3),
    ]) {
      const source = new Source();
      read(source);
      expect([source.reads, source.closes]).toEqual([4, 1]);
    }
  });

  it("zip closes each iterable that has more elements, and not the one that ended", () => {
    const [first, short, last] = [new Source(), new Source(2), new Source()];
    expect([...iter.zip(first, short, last)]).toEqual([[0, 0, 0], [1, 1, 1]]);
    expect([first.closes, short.closes, last.closes]).toEqual([1, 0, 1]);
  });
});
