/**
 * The laws of the map below the layers with a time limit. A native `Map` is the model: the two maps have the same keys, the
 * same order and the same live iteration, also when the index gets a part or loses one.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SteadyMap } from "./steady-map.js";

/** The parts of the index. No other code reads them. */
const partsOf = (map: SteadyMap<never, unknown>): Map<unknown, unknown>[] => (map as unknown as { parts: Map<unknown, unknown>[] }).parts;

/** Keys of each type, with pairs that a wrong equality or a wrong hash mixes up. The two texts differ in a character that the hash does not read. */
const SPECIAL: readonly unknown[] = [
  0, -0, NaN, -NaN, 1, 1.5, 2 ** 32, 2 ** 32 + 1, Infinity, -Infinity, "", "1", "NaN", `${"a".repeat(470)}b${"a".repeat(129)}`, `${"a".repeat(470)}c${"a".repeat(129)}`,
  true, false, null, undefined, 1n, 2n ** 64n, 2n ** 64n + 1n, Symbol("a"), Symbol("a"), Symbol.for("a"), Symbol.for("b"), {}, {}, [], () => 1,
];
const key: fc.Arbitrary<unknown> = fc.oneof(
  { weight: 6, arbitrary: fc.integer({ min: 0, max: 400 }) },
  { weight: 3, arbitrary: fc.integer({ min: 0, max: 200 }).map((x) => `key-${x}`) },
  { weight: 1, arbitrary: fc.constantFrom(...SPECIAL) },
);

interface Pair {
  readonly map: SteadyMap<unknown, number>;
  readonly model: Map<unknown, number>;
}
interface Operation {
  readonly label: string;
  readonly run: (pair: Pair, turn: number) => void;
}
const operation = (label: string, run: Operation["run"]): Operation => ({ label, run });
const show = (x: unknown): string => (typeof x === "symbol" ? String(x) : `${typeof x} ${String(x)}`);

const setKey = key.map((k) =>
  operation(`set(${show(k)})`, ({ map, model }, turn) => {
    expect(map.set(k, turn)).toBe(map);
    model.set(k, turn);
  }),
);
const deleteKey = key.map((k) => operation(`delete(${show(k)})`, ({ map, model }) => expect(map.delete(k)).toBe(model.delete(k))));
const getKey = key.map((k) => operation(`get(${show(k)})`, ({ map, model }) => expect(map.get(k)).toBe(model.get(k))));

/** This function reads the two maps to the end, and one operation changes them after each entry. */
const changingLoop = fc.array(fc.oneof(setKey, deleteKey), { minLength: 1, maxLength: 8 }).map((changes) =>
  operation(`a loop with ${changes.map(({ label }) => label).join(", ")}`, (pair, turn) => {
    const [ours, native] = [pair.map[Symbol.iterator](), pair.model[Symbol.iterator]()];
    for (let i = 0; ; i++) {
      const next = native.next();
      expect(ours.next()).toEqual(next);
      if (next.done) return;
      if (i < changes.length) changes[i]!.run(pair, turn);
    }
  }),
);

const clear = fc.constant(operation("clear()", ({ map, model }) => (map.clear(), model.clear())));
/** The oldest entries leave until 5 are left, so the index loses its parts. */
const shrink = fc.constant(
  operation("the oldest entries leave", ({ map, model }) => {
    for (const k of model.keys()) {
      if (model.size <= 5) return;
      expect([map.delete(k), model.delete(k)]).toEqual([true, true]);
    }
  }),
);

describe("SteadyMap", () => {
  it("agrees with a native Map after each of 1,000 operations", async () => {
    let largest = 0;
    await fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            { weight: 60, arbitrary: setKey },
            { weight: 25, arbitrary: deleteKey },
            { weight: 10, arbitrary: getKey },
            { weight: 4, arbitrary: changingLoop },
            { weight: 1, arbitrary: fc.oneof({ weight: 1, arbitrary: clear }, { weight: 2, arbitrary: shrink }) },
          ),
          { minLength: 1_000, maxLength: 1_000 },
        ),
        (operations) => {
          const pair: Pair = { map: new SteadyMap(), model: new Map() };
          operations.forEach(({ run }, turn) => {
            run(pair, turn);
            const { map, model } = pair;
            expect(map.size).toBe(model.size);
            const [first] = model;
            expect(map.first && [map.first.key, map.first.value]).toEqual(first);
            largest = Math.max(largest, partsOf(map as SteadyMap<never, number>).length);
            if (turn % 20 === 0 || turn === operations.length - 1) {
              expect([...map]).toEqual([...model]);
              for (const [k, value] of model) expect(map.get(k)).toBe(value);
            }
          });
        },
      ),
      { seed: 1229, numRuns: 40 },
    );
    // Without some parts, the test does not reach the index
    expect(largest).toBeGreaterThan(8);
  }, 60_000);

  it.each([
    ["numbers", (x: number) => x],
    ["numbers with the same low bits", (x: number) => x * 65_536],
    ["fractions", (x: number) => x + 0.5],
    ["texts", (x: number) => `session/${String(x).padStart(60, "0")}/settings`],
    ["texts of 600 characters with a number at the end", (x: number) => String(x).padStart(600, "/path")],
    ["numbers above 2^32", (x: number) => x * 2 ** 32],
    ["big integers", (x: number) => BigInt(x)],
    ["big integers above 2^32", (x: number) => BigInt(x) << 32n],
    ["objects", (x: number) => ({ x })],
    ["symbols", (x: number) => Symbol(`${x % 2}`)],
    ["registered symbols", (x: number) => Symbol.for(`steady ${x}`)],
  ] as const)("puts %s into parts of about the same size", (_, make) => {
    const map = new SteadyMap<unknown, number>();
    for (let x = 0; x < 2_000; x++) map.set(make(x), x);
    const parts = partsOf(map as SteadyMap<never, number>).map(({ size }) => size);
    expect(parts).toHaveLength(125);
    expect(parts.reduce((a, b) => a + b)).toBe(2_000);
    expect(Math.max(...parts)).toBeLessThan(80);
  });

  it("finds a text key of each length", () => {
    const map = new SteadyMap<string, number>();
    // The hash reads a long text in another way than a short one, so each length near the limit is here
    const lengths = Array.from({ length: 300 }, (_, length) => length);
    for (const length of lengths) map.set("k".repeat(length), length);
    expect(lengths.map((length) => map.get("k".repeat(length)))).toEqual(lengths);
  });

  it("gives its parts back when the entries leave, and each entry stays in its place", () => {
    const map = new SteadyMap<number, number>();
    for (let x = 0; x < 5_000; x++) map.set(x, x);
    for (let x = 0; x < 4_990; x++) {
      expect(map.delete(x)).toBe(true);
      expect(map.get(4_999)).toBe(4_999);
    }
    expect([...map].map(([k]) => k)).toEqual([4_990, 4_991, 4_992, 4_993, 4_994, 4_995, 4_996, 4_997, 4_998, 4_999]);
    expect(partsOf(map as SteadyMap<never, number>).length).toBeLessThanOrEqual(3);
  });

  it("does not move entries when the size goes up and down at a limit", () => {
    const map = new SteadyMap<number, number>();
    for (let x = 0; x < 161; x++) map.set(x, x);
    const parts = [...partsOf(map as SteadyMap<never, number>)];
    expect(parts).toHaveLength(11);
    for (let turn = 0; turn < 10; turn++) {
      for (const x of [158, 159, 160]) map.delete(x);
      for (const x of [158, 159, 160]) map.set(x, turn);
    }
    expect(partsOf(map as SteadyMap<never, number>)).toEqual(parts);
    expect(partsOf(map as SteadyMap<never, number>).every((part, i) => part === parts[i])).toBe(true);
  });

  it("an iteration goes on when its entry leaves and then the entries next to it, as in a native Map", () => {
    const run = (map: SteadyMap<number, number> | Map<number, number>): unknown[] => {
      for (const x of [1, 2, 3, 4, 5]) map.set(x, x);
      const entries = map[Symbol.iterator]();
      const read: unknown[] = [entries.next(), entries.next()];
      for (const x of [2, 3, 1]) map.delete(x);
      return [...read, entries.next(), entries.next(), entries.next()];
    };
    expect(run(new SteadyMap())).toEqual(run(new Map()));
  });

  it("an iteration goes on after a clear with the new entries, as in a native Map", () => {
    const run = (map: SteadyMap<number, number> | Map<number, number>): unknown[] => {
      for (const x of [1, 2, 3]) map.set(x, x);
      const entries = map[Symbol.iterator]();
      const read: unknown[] = [entries.next()];
      map.clear();
      map.set(4, 4);
      read.push(entries.next(), entries.next());
      map.set(5, 5);
      return [...read, entries.next(), map.size];
    };
    expect(run(new SteadyMap())).toEqual(run(new Map()));
  });
});
