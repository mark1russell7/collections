import { describe, expect, it } from "vitest";
import { axisOf, bySuite, caseName, largestDifference, MEMORY_WORDS, memoryRows, ratioText, sideText, TIME_WORDS, timeRows, type BenchCase, type BenchRecord, type Row } from "./benches-model.ts";

const benchCase = (name: string, ratio: number, low = ratio, high = ratio): BenchCase => ({ case: name, oldMicroseconds: 10, newMicroseconds: 10 * ratio, ratio, low, high, rounds: 55 });
const record = (suite: string, date: string, run: string, cases: readonly BenchCase[] = []): BenchRecord => ({ suite, old: "a", new: "b", release: "1.0.0", commit: "c", date, run, cases, env: [] });
const row = (ratio: number, low = ratio, high = ratio): Row => ({ name: String(ratio), ratio, low, high });

describe("the records of the benches", () => {
  it("groups the records by suite, the newest first", () => {
    const groups = bySuite([record("hash", "2026-01-01", "9"), record("layers", "2026-03-01", "5"), record("hash", "2026-02-01", "10"), record("hash", "2026-02-01", "11")]);
    expect([...groups].map(([suite, items]) => [suite, items.map(({ run }) => run)])).toEqual([["layers", ["5"]], ["hash", ["11", "10", "9"]]]);
  });

  it("gives a time row for each case, and a memory row only for a case with two reads", () => {
    const cases = [benchCase("hash-set/loop/Set", 2, 1.9, 2.1), { ...benchCase("tree-map/fill/tree", 0.5), oldBytesPerElement: 40, newBytesPerElement: 60 }, { ...benchCase("x", 1), oldBytesPerElement: 0, newBytesPerElement: 8 }];
    expect(timeRows(record("s", "d", "1", cases)).map(({ name, ratio, low, high }) => [name, ratio, low, high])).toEqual([["hash-set, loop, against Set", 2, 1.9, 2.1], ["tree-map, fill, against tree", 0.5, 0.5, 0.5], ["x", 1, 1, 1]]);
    expect(memoryRows(record("s", "d", "1", cases))).toEqual([{ name: "tree-map, fill, against tree", ratio: 1.5, low: 1.5, high: 1.5 }]);
    expect(caseName("build-3")).toBe("build-3");
  });

  it("claims a side only when the interval does not hold 1", () => {
    expect(sideText(row(0.9, 0.8, 0.99), TIME_WORDS)).toBe("faster");
    expect(sideText(row(1.1, 1.01, 1.2), MEMORY_WORDS)).toBe("more memory");
    expect(sideText(row(1.1, 0.99, 1.2), TIME_WORDS)).toBe("no clear difference");
    expect(sideText(row(1, 1, 1.1), TIME_WORDS)).toBe("no clear difference");
  });

  it("finds the largest clear difference on each side of 1", () => {
    expect(largestDifference([row(3), row(0.1), row(9, 0.5, 90)])?.ratio).toBe(0.1);
    expect(largestDifference([row(1.2, 0.9, 1.4)])).toBeUndefined();
  });

  it("writes a ratio with three digits", () => {
    expect([1.138, 0.3512, 36.04, 1, 1234].map(ratioText)).toEqual(["1.14×", "0.351×", "36×", "1×", "1230×"]);
  });
});

describe("the axis of a bench chart", () => {
  const spans: readonly (readonly [string, readonly Row[]])[] = [
    ["a small span", [row(1.138, 1.119, 1.16), row(0.998, 0.992, 1.001)]],
    ["a wide span", [row(36), row(0.35)]],
    ["one side only", [row(0.2), row(0.4)]],
    ["equal rows", [row(1)]],
    ["a very wide span", [row(0.002), row(900)]],
    ["no rows", []],
  ];

  it.each(spans)("%s: holds 1 and each row, with ticks that have space", (_name, rows) => {
    const { ticks, place } = axisOf(rows);
    expect(ticks).toContain(1);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks.length).toBeLessThanOrEqual(6);
    for (const value of [...ticks, ...rows.flatMap(({ low, high }) => [low, high])]) {
      expect(place(value)).toBeGreaterThanOrEqual(0);
      expect(place(value)).toBeLessThanOrEqual(100);
    }
    for (const [index, tick] of ticks.entries()) if (index > 0) expect(place(tick) - place(ticks[index - 1]!)).toBeGreaterThanOrEqual(15);
  });

  it("is a log scale: 2× and 0.5× have an equal distance from 1", () => {
    const { place } = axisOf([row(4), row(0.25)]);
    expect(place(2) - place(1)).toBeCloseTo(place(1) - place(0.5), 9);
  });
});
