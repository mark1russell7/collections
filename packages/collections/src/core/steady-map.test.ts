/**
 * The laws of the map below the layers with a time limit and the LRU ones. A native `Map` is the model: the two maps have the
 * same keys, the same order and the same live iteration, also when a deleted key is still a mark in the table.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isMark, SteadyMap, type Link } from "./steady-map.js";

/** The marks of a map, from the oldest one to the newest one. No other code reads them. */
function marksOf<K, V>(map: SteadyMap<K, V>): Link<K, V>[] {
  const { marks } = map as unknown as { marks: Link<K, V> };
  const list: Link<K, V>[] = [];
  for (let at = marks.after!; at !== marks; at = at.after!) list.push(at);
  return list;
}
/** The native map of a map: the live keys and the marks. */
const indexOf = (map: SteadyMap<never, unknown>): Map<unknown, Link<unknown, unknown>> => (map as unknown as { index: Map<unknown, Link<unknown, unknown>> }).index;
const pairsOf = <K, V>(links: Iterable<Link<K, V>>): [K, V][] => Array.from(links, ({ key, value }) => [key, value]);

/** This function reads the whole structure of a map, and fails when two of its parts do not agree. */
function check<K, V>(map: SteadyMap<K, V>): void {
  const marks = marksOf(map);
  const live = [...map.fromOldest()];
  const index = indexOf(map as unknown as SteadyMap<never, unknown>);
  expect(marks.length).toBeLessThanOrEqual(map.size / 16);
  expect(index.size).toBe(live.length + marks.length);
  expect([map.oldest, map.newest]).toEqual([live[0], live.at(-1)]);
  expect([...map.fromNewest()]).toEqual(live.toReversed());
  for (const mark of marks) {
    expect([isMark(mark), index.get(mark.key) === mark, map.find(mark.key), map.peek(mark.key) === mark]).toEqual([true, true, undefined, true]);
  }
  for (const link of live) expect([isMark(link), index.get(link.key) === link]).toEqual([false, true]);
}

/** Keys of each type, with pairs that a wrong equality mixes up. */
const SPECIAL: readonly unknown[] = [
  0, -0, NaN, -NaN, 1, 1.5, Infinity, -Infinity, "", "0", "1", "NaN", true, false, null, undefined, 1n, 2n ** 64n, Symbol("a"), Symbol("a"), Symbol.for("a"), {}, {}, [], () => 1,
];
const key: fc.Arbitrary<unknown> = fc.oneof(
  { weight: 6, arbitrary: fc.integer({ min: 0, max: 150 }) },
  { weight: 3, arbitrary: fc.integer({ min: 0, max: 50 }).map((x) => `key-${x}`) },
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
    const link = map.set(k, turn, -turn);
    expect([link.value, link.at, link === map.find(k)]).toEqual([turn, -turn, true]);
    model.set(k, turn);
  }),
);
const deleteKey = key.map((k) => operation(`delete(${show(k)})`, ({ map, model }) => expect(map.delete(k)).toBe(model.delete(k))));
const findKey = key.map((k) => operation(`find(${show(k)})`, ({ map, model }) => expect(map.find(k)?.value).toBe(model.get(k))));
/** This operation moves a key to the end of the order, as a layer does at an access. */
const moveKey = key.map((k) =>
  operation(`toEnd(${show(k)})`, ({ map, model }) => {
    const link = map.find(k);
    if (link === undefined) return;
    map.toEnd(link);
    const value = model.get(k)!;
    model.delete(k);
    model.set(k, value);
  }),
);

/** This function reads the two maps to the end or to a stop, and one operation changes them after each entry. */
const changingLoop = fc.tuple(fc.array(fc.oneof(setKey, deleteKey), { minLength: 1, maxLength: 8 }), fc.constantFrom(3, Infinity)).map(([changes, stop]) =>
  operation(`a loop with ${changes.map(({ label }) => label).join(", ")} and the stop ${stop}`, (pair, turn) => {
    let i = 0;
    const native = pair.model[Symbol.iterator]();
    for (const { key: k, value } of pair.map.fromOldest()) {
      expect([k, value]).toEqual(native.next().value);
      if (i === stop) return;
      if (i < changes.length) changes[i]!.run(pair, turn);
      i++;
    }
    expect(native.next().done).toBe(true);
  }),
);

const clear = fc.constant(operation("clear()", ({ map, model }) => (map.clear(), model.clear())));
/** The oldest entries leave until 5 are left, so the map gives up its marks. */
const shrink = fc.constant(
  operation("the oldest entries leave", ({ map, model }) => {
    while (map.size > 5) {
      const { key: k } = map.oldest!;
      expect([map.delete(k), model.delete(k)]).toEqual([true, true]);
    }
  }),
);

describe("SteadyMap", () => {
  it("agrees with a native Map after each of 1,000 operations", async () => {
    let returned = 0;
    let most = 0;
    await fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            { weight: 60, arbitrary: setKey },
            { weight: 25, arbitrary: deleteKey },
            { weight: 10, arbitrary: findKey },
            { weight: 5, arbitrary: moveKey },
            { weight: 4, arbitrary: changingLoop },
            { weight: 1, arbitrary: fc.oneof({ weight: 1, arbitrary: clear }, { weight: 2, arbitrary: shrink }) },
          ),
          { minLength: 1_000, maxLength: 1_000 },
        ),
        (operations) => {
          const pair: Pair = { map: new SteadyMap(), model: new Map() };
          const { map, model } = pair;
          operations.forEach(({ run }, turn) => {
            const before = marksOf(map);
            run(pair, turn);
            returned += before.filter((mark) => !isMark(mark)).length;
            most = Math.max(most, marksOf(map).length);
            expect(map.size).toBe(model.size);
            const [first] = model;
            expect(map.oldest && [map.oldest.key, map.oldest.value]).toEqual(first);
            if (turn % 20 !== 0 && turn !== operations.length - 1) return;
            check(map);
            expect(pairsOf(map.fromOldest())).toEqual([...model]);
          });
        },
      ),
      { seed: 1229, numRuns: 40 },
    );
    // Without keys that come back from a mark, the test does not reach the second list
    expect([returned > 100, most > 5]).toEqual([true, true]);
  }, 60_000);

  const filled = (size: number): SteadyMap<number, number> => {
    const map = new SteadyMap<number, number>();
    for (let x = 0; x < size; x++) map.set(x, x, 0);
    return map;
  };

  it("keeps one mark for each 16 live entries, and the oldest mark leaves first", () => {
    const map = filled(100);
    for (let x = 0; x < 20; x++) map.delete(x);
    expect(marksOf(map).map((mark) => mark.key)).toEqual([15, 16, 17, 18, 19]);
    for (let x = 20; x < 85; x++) map.delete(x);
    expect([map.size, marksOf(map).length, indexOf(map as SteadyMap<never, unknown>).size]).toEqual([15, 0, 15]);
  });

  it("uses the entry of a mark again when its key comes back, at the end of the order", () => {
    const map = filled(40);
    const link = map.find(7)!;
    expect(map.delete(7)).toBe(true);
    expect([map.delete(7), map.find(7), isMark(link)]).toEqual([false, undefined, true]);
    expect(map.set(7, 70, 1)).toBe(link);
    expect([map.newest === link, link.value, link.at, marksOf(map).length]).toEqual([true, 70, 1, 0]);
    check(map);
  });

  it("a deleted entry does not keep its value", () => {
    const map = new SteadyMap<number, object>();
    for (let x = 0; x < 40; x++) map.set(x, {}, 0);
    map.delete(1);
    expect(map.whileKept(() => map.delete(2))).toBe(true);
    expect(marksOf(map).map(({ key: k, value }) => [k, typeof value])).toEqual([[1, "symbol"], [2, "symbol"]]);
  });

  it("a mark that left does not hold the later marks", () => {
    const map = filled(100);
    // Each of these entries becomes a mark, and only the last 5 stay. An object that V8 moved to the old space must not hold the next ones
    const left = Array.from({ length: 20 }, (_, x) => map.find(x)!);
    for (let x = 0; x < 20; x++) map.delete(x);
    const marks = marksOf(map);
    expect(left.map((link) => marks.includes(link))).toEqual(left.map((_, x) => x >= 15));
    expect(left.slice(0, 15).map((link) => link.after)).toEqual(Array(15).fill(undefined));
  });

  it("keeps -0 as 0, and finds NaN", () => {
    const map = new SteadyMap<number, string>();
    map.set(-0, "zero", 0);
    map.set(NaN, "not a number", 0);
    expect(Object.is(map.oldest!.key, 0)).toBe(true);
    expect([map.find(0)?.value, map.find(NaN)?.value, map.size]).toEqual(["zero", "not a number", 2]);
  });

  it("an iteration goes on when its entry leaves, comes back, and leaves again", () => {
    // Each map has marks: 40 entries are more than 32
    const ours = filled(40);
    const native = new Map(Array.from({ length: 40 }, (_, x) => [x, x]));
    const [reads, model]: [number[], number[]] = [[], []];
    const change = (map: { delete(k: number): unknown; set(k: number, value: number, at: number): unknown }, k: number): void => {
      if (k === 5) {
        for (const x of [5, 6, 4]) map.delete(x);
        map.set(5, 50, 0);
        map.set(4, 40, 0);
        map.delete(5);
        map.set(5, 51, 0);
      }
    };
    for (const link of ours.fromOldest()) {
      reads.push(link.key, link.value);
      if (link.value === link.key) change(ours, link.key);
    }
    for (const [k, value] of native) {
      model.push(k, value);
      if (value === k) change({ delete: (x) => native.delete(x), set: (x, v) => native.set(x, v) }, k);
    }
    expect(reads).toEqual(model);
    check(ours);
  });

  it("an iteration that nobody ends does not break the map", () => {
    const map = filled(40);
    const open = map.fromOldest();
    expect(open.next().value?.key).toBe(0);
    for (let turn = 0; turn < 1_000; turn++) {
      map.delete(turn % 40);
      map.set(turn % 40, turn, 0);
    }
    check(map);
    expect([map.size, open.next().done]).toEqual([40, false]);
  });

  it("an iteration goes on after a clear with the new entries, as in a native Map", () => {
    const map = filled(3);
    const entries = map.fromOldest();
    const read = [entries.next().value?.key];
    map.clear();
    map.set(4, 4, 0);
    read.push(entries.next().value?.key);
    expect([...read, entries.next().done, map.size]).toEqual([0, 4, true, 1]);
  });

  it("the iteration from the newest entry skips an entry that leaves, and a clear ends it", () => {
    const map = filled(40);
    const read: number[] = [];
    for (const { key: k } of map.fromNewest()) {
      read.push(k);
      if (k === 38) for (const x of [38, 37, 39]) map.delete(x);
      if (k === 30) map.clear();
    }
    expect(read).toEqual([39, 38, 36, 35, 34, 33, 32, 31, 30]);
  });

  it("entries that a function keeps stay apart from the entries of the same keys that come back", () => {
    const map = filled(40);
    map.whileKept(() => {
      const kept = [...map.fromOldest()];
      map.delete(3);
      const again = map.set(3, 33, 0);
      expect([again === kept[3], kept[3]!.after]).toEqual([false, undefined]);
    });
    expect(() => map.whileKept(() => { throw new Error("a fault of the caller"); })).toThrow("a fault of the caller");
    const link = map.find(3)!;
    map.delete(3);
    expect(map.set(3, 0, 0)).toBe(link);
    check(map);
  });
});
