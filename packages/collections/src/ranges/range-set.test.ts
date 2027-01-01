import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  addRange,
  intersectRanges,
  isIntegerRange,
  missingRanges,
  normalizeRanges,
  planChunks,
  rangeLength,
  removeRange,
  subtractRanges,
  unionRanges,
  type IntegerRange,
} from "../index.js";

// The model: a set of plain integers in a small domain. Each function of a range set must agree with it.
const LOW = -20;
const HIGH = 40;
const rangeArb = fc.tuple(fc.integer({ min: LOW, max: HIGH }), fc.integer({ min: LOW, max: HIGH })).map(([a, b]): IntegerRange => ({ start: Math.min(a, b), end: Math.max(a, b) }));
const listArb = fc.array(rangeArb, { maxLength: 8 });

function members(ranges: readonly IntegerRange[]): Set<number> {
  const out = new Set<number>();
  for (const range of ranges) for (let value = range.start; value < range.end; value += 1) out.add(value);
  return out;
}

function sorted(set: Set<number>): number[] {
  return [...set].sort((a, b) => a - b);
}

/** True when the ranges are sorted, not empty, and have a gap between each two. */
function normal(ranges: readonly IntegerRange[]): boolean {
  return ranges.every((range, i) => range.start < range.end && (i === 0 || ranges[i - 1]!.end < range.start));
}

describe("the range set functions agree with a model of plain integer sets", () => {
  it("normalizeRanges keeps the members, in the normal form", async () => {
    await fc.assert(
      fc.property(listArb, (list) => {
        const out = normalizeRanges(list);
        expect(normal(out)).toBe(true);
        expect(sorted(members(out))).toEqual(sorted(members(list)));
      }),
    );
  });

  it("union, intersection and difference give the members of the set operations", async () => {
    await fc.assert(
      fc.property(listArb, listArb, (a, b) => {
        const left = members(a);
        const right = members(b);
        const union = unionRanges(a, b);
        const both = intersectRanges(a, b);
        const only = subtractRanges(a, b);
        for (const out of [union, both, only]) expect(normal(out)).toBe(true);
        expect(sorted(members(union))).toEqual(sorted(new Set([...left, ...right])));
        expect(sorted(members(both))).toEqual(sorted(new Set([...left].filter((value) => right.has(value)))));
        expect(sorted(members(only))).toEqual(sorted(new Set([...left].filter((value) => !right.has(value)))));
        expect(rangeLength(a)).toBe(left.size);
      }),
    );
  });

  it("addRange, removeRange and missingRanges are the union, the difference and the gaps of a span", async () => {
    await fc.assert(
      fc.property(listArb, rangeArb, (set, range) => {
        expect(addRange(set, range)).toEqual(unionRanges(set, [range]));
        expect(removeRange(set, range)).toEqual(subtractRanges(set, [range]));
        const gaps = members(missingRanges(range, set));
        const has = members(set);
        expect(sorted(gaps)).toEqual(sorted(members([range])).filter((value) => !has.has(value)));
      }),
    );
  });

  it("planChunks fills the gaps of the span with chunks in the cells of the grid", async () => {
    await fc.assert(
      fc.property(rangeArb, fc.integer({ min: 1, max: 9 }), listArb, (span, size, received) => {
        const chunks = planChunks(span, size, received);
        expect(sorted(members(chunks))).toEqual(sorted(members(missingRanges(span, received))));
        for (const chunk of chunks) {
          expect(chunk.end - chunk.start).toBeGreaterThan(0);
          expect(Math.floor(chunk.start / size)).toBe(Math.floor((chunk.end - 1) / size));
        }
      }),
    );
  });
});

describe("the edges of the range set functions", () => {
  it("merges ranges that touch, and drops empty ranges", () => {
    expect(normalizeRanges([{ start: 5, end: 8 }, { start: 0, end: 5 }, { start: 9, end: 9 }])).toEqual([{ start: 0, end: 8 }]);
  });

  it("gives the known chunks of a file with a hole", () => {
    expect(planChunks({ start: 0, end: 10 }, 4, [{ start: 2, end: 5 }])).toEqual([
      { start: 0, end: 2 },
      { start: 5, end: 8 },
      { start: 8, end: 10 },
    ]);
  });

  it("refuses a value that is not a range, and a bad chunk size", () => {
    expect(isIntegerRange({ start: 1, end: 0 })).toBe(false);
    expect(isIntegerRange({ start: 0.5, end: 1 })).toBe(false);
    expect(isIntegerRange({ start: -3, end: 0 })).toBe(true);
    expect(() => normalizeRanges([{ start: 2, end: 1 }])).toThrow(RangeError);
    expect(() => missingRanges({ start: 0, end: Number.POSITIVE_INFINITY }, [])).toThrow(RangeError);
    expect(() => planChunks({ start: 0, end: 4 }, 0)).toThrow(RangeError);
  });
});
