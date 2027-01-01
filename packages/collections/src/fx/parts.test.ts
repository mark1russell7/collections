import { seedOf } from "@mark1russell7/rigor-generators";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chunk, partsOf, toArray, type PartsLimit } from "../index.js";

const seed = seedOf("collections/parts-of");
const self = (value: number): number => value;
const sum = (part: readonly number[]): number => part.reduce((total, value) => total + value, 0);

const sizesArb = fc.array(fc.nat({ max: 12 }), { maxLength: 24 });
const countArb = fc.integer({ min: 1, max: 6 });
const bytesArb = fc.integer({ min: 1, max: 20 });

/** The smallest number of parts of a list in its order, by a search of each last part. A value over the limit is alone. */
function fewestParts(values: readonly number[], fits: (part: readonly number[]) => boolean): number {
  const best = [0];
  for (let end = 1; end <= values.length; end += 1) {
    let least = Number.POSITIVE_INFINITY;
    for (let start = 0; start < end; start += 1) {
      if (end - start === 1 || fits(values.slice(start, end))) least = Math.min(least, best[start]! + 1);
    }
    best.push(least);
  }
  return best[values.length]!;
}

describe("the laws of partsOf", () => {
  it("keeps each value one time and in order, with no empty part, and each part is under the limits", async () => {
    await fc.assert(
      fc.property(sizesArb, countArb, bytesArb, (values, count, bytes) => {
        const parts = partsOf(values, { count, bytes, bytesOf: self });
        expect(parts.flat()).toEqual(values);
        for (const part of parts) {
          expect(part.length).toBeGreaterThan(0);
          expect(part.length).toBeLessThanOrEqual(count);
          // only one value that is over the limit by itself can be over it
          if (part.length > 1) expect(sum(part)).toBeLessThanOrEqual(bytes);
        }
      }),
      { seed },
    );
  });

  it("gives the fewest parts of each split in this order", async () => {
    await fc.assert(
      fc.property(sizesArb, countArb, bytesArb, (values, count, bytes) => {
        const fits = (part: readonly number[]): boolean => part.length <= count && sum(part) <= bytes;
        expect(partsOf(values, { count, bytes, bytesOf: self })).toHaveLength(fewestParts(values, fits));
      }),
      { seed },
    );
  });

  it("is chunk for a limit of values, and a limit of bytes with a size of 1 is the same limit", async () => {
    await fc.assert(
      fc.property(sizesArb, countArb, (values, count) => {
        const chunks = toArray(chunk(values, count));
        expect(partsOf(values, { count })).toEqual(chunks);
        expect(partsOf(values, { bytes: count, bytesOf: () => 1 })).toEqual(chunks);
      }),
      { seed },
    );
  });
});

describe("partsOf", () => {
  it("fills a part to the limit, not above it", () => {
    expect(partsOf([4, 6, 1, 9, 1], { bytes: 10, bytesOf: self })).toEqual([[4, 6], [1, 9], [1]]);
    expect(partsOf(["a", "b", "c"], { count: 2 })).toEqual([["a", "b"], ["c"]]);
    expect(partsOf([1, 1, 1, 9], { count: 2, bytes: 9, bytesOf: self })).toEqual([[1, 1], [1], [9]]);
    expect(partsOf([], { count: 1 })).toEqual([]);
  });

  it("puts a value over the limit alone in its part", () => {
    expect(partsOf([2, 50, 3, 4], { bytes: 10, bytesOf: self })).toEqual([[2], [50], [3, 4]]);
    // a value of 0 bytes after it does not fit too
    expect(partsOf([50, 0], { bytes: 10, bytesOf: self })).toEqual([[50], [0]]);
  });

  it("reads any iterable, and calls bytesOf one time for each value", () => {
    const calls: string[] = [];
    const bytesOf = (text: string): number => {
      calls.push(text);
      return new TextEncoder().encode(text).length;
    };
    expect(partsOf(new Set(["é", "ab", "日本"]), { bytes: 4, bytesOf })).toEqual([["é", "ab"], ["日本"]]);
    expect(calls).toEqual(["é", "ab", "日本"]);
  });

  it("refuses a limit that is not valid, also for an empty list", () => {
    for (const count of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => partsOf([], { count })).toThrow(/^The count /);
    for (const bytes of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => partsOf([], { bytes, bytesOf: self })).toThrow(/^The number of bytes /);
    }
    expect(() => partsOf([], {} as PartsLimit<number>)).toThrow(/needs a count or a number of bytes/);
    // half a byte is a size for a unit that is not whole
    expect(partsOf([0.5, 0.5], { bytes: 0.5, bytesOf: self })).toEqual([[0.5], [0.5]]);
  });

  it("refuses a size that is negative or not finite", () => {
    for (const size of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => partsOf([size], { bytes: 4, bytesOf: self })).toThrow(/^The size .* is not a number of bytes/);
    }
  });
});
