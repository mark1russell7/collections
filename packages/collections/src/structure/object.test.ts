import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { countMonoid, last, mapKeys, mapValues, objectMonoid, objectOf, type Pair, pairsOf, PAIRS_TO_OBJECT, OBJECT_TO_PAIRS, type Semigroup, type Table, valueAt } from "./index.js";

const OPTIONS = { seed: 0x0b1, numRuns: 300 };

/** The keys that break a table on a plain object, two array indexes, and some usual keys. */
const keys = fc.constantFrom("__proto__", "constructor", "toString", "10", "2", "", "a", "ab", "b", "é");
const pairs = fc.array(fc.tuple(keys, fc.integer({ min: 0, max: 99 })), { maxLength: 8 });
const tables = pairs.map((list) => objectOf(list));

const spread = objectMonoid<number>(last);
const sum = objectMonoid(countMonoid);
const head = (key: string): string => key.slice(0, 1);
const mark = (key: string): string => `${key}!`;

/** The keys and the values in the order that the object gives them. `toEqual` does not read the order. */
const inOrder = (object: Table<number>): string => JSON.stringify(Object.entries(object));

type Merge = (left: Table<number>, right: Table<number>) => Table<number>;

const isSpread = (merge: Merge) =>
  fc.property(tables, tables, (a, b) => {
    expect(inOrder(merge(a, b))).toBe(inOrder({ ...a, ...b }));
  });

const adds = (merge: Merge) =>
  fc.property(tables, tables, keys, (a, b, key) => {
    expect(valueAt(merge(a, b), key) ?? 0).toBe((valueAt(a, key) ?? 0) + (valueAt(b, key) ?? 0));
  });

describe("the merge", () => {
  it("with `last` gives the spread of the two objects, with the same order of the keys", async () => {
    await fc.assert(isSpread(spread.combine), OPTIONS);
    await expect(fc.assert(isSpread(sum.combine), OPTIONS)).rejects.toThrow("Property failed");
    await expect(fc.assert(isSpread((a, b) => spread.combine(b, a)), OPTIONS)).rejects.toThrow("Property failed");
  });

  it("with a sum adds the values", async () => {
    await fc.assert(adds(sum.combine), OPTIONS);
    await expect(fc.assert(adds(spread.combine), OPTIONS)).rejects.toThrow("Property failed");
  });

  it("joins the values left first, and changes no input", () => {
    const text = objectMonoid<string>({ combine: (a, b) => a + b });
    const [left, right] = [Object.freeze({ a: "1", b: "2" }), Object.freeze({ a: "3" })];
    expect(text.combine(left, right)).toEqual({ a: "13", b: "2" });
    expect(text.combine(text.empty, left)).toEqual(left);
  });

  it("joins a value `undefined` too, as the spread does", () => {
    const merge = objectMonoid<number | undefined>(last).combine;
    expect(Object.entries(merge({ a: 1 }, { a: undefined }))).toEqual([["a", undefined]]);
    expect(objectOf<number | undefined>([["a", undefined], ["a", 2]], { combine: (a, b) => (a ?? 40) + (b ?? 0) })).toEqual({ a: 42 });
  });
});

describe("the pairs", () => {
  it("come in the order of the code units of the keys, for each order of the inserts", async () => {
    expect(pairsOf({ b: 2, a: 1, é: 4, B: 0, 10: 5, 9: 6 }).map(([key]) => key)).toEqual(["10", "9", "B", "a", "b", "é"]);
    await fc.assert(
      fc.property(pairs, (list) => {
        const table = objectOf(list);
        const turned = objectOf(Object.entries(table).toReversed());
        expect(pairsOf(turned)).toEqual(pairsOf(table));
        expect(objectOf(pairsOf(table))).toEqual(table);
      }),
      OPTIONS,
    );
  });

  it("the way back gives nothing for a list that is not the pairs of an object", () => {
    const { back } = OBJECT_TO_PAIRS;
    expect(back.apply([["a", "1"], ["b", "2"]])).toEqual({ a: "1", b: "2" });
    expect(back.apply([["b", "2"], ["a", "1"]])).toBeUndefined();
    expect(back.apply([["a", "1"], ["a", "2"]])).toBeUndefined();
    expect(back.apply([["a", "1"], ["a", "1"]])).toBeUndefined();
  });
});

describe("the keys `__proto__` and `constructor`", () => {
  const list: readonly Pair<number>[] = [["__proto__", 1], ["constructor", 2], ["toString", 3]];
  const isSafe = (make: (pairs: readonly Pair<number>[]) => Table<number>): boolean => {
    const table = make(list);
    return Object.getPrototypeOf(table) === Object.prototype && list.every(([key, value]) => valueAt(table, key) === value) && Object.keys(table).length === 3;
  };

  it("are own keys in each function, and change no prototype", () => {
    const table = objectOf(list);
    expect(isSafe(objectOf)).toBe(true);
    expect(isSafe((all) => all.reduce<Table<number>>((whole, pair) => sum.combine(whole, objectOf([pair])), sum.empty))).toBe(true);
    expect(isSafe(() => mapValues(table, (n) => n))).toBe(true);
    expect(isSafe(() => mapKeys(table, (key) => key, countMonoid))).toBe(true);
    expect(isSafe(() => mapKeys({ p: 1, c: 2, t: 3 }, (key) => ({ p: "__proto__", c: "constructor", t: "toString" })[key]!, countMonoid))).toBe(true);
    expect(isSafe(() => PAIRS_TO_OBJECT.map.apply(list as unknown as readonly Pair<string>[]) as unknown as Table<number>)).toBe(true);
    expect(sum.combine(table, table)).toEqual(objectOf([["__proto__", 2], ["constructor", 4], ["toString", 6]]));
  });

  it("the test finds a table that an assignment fills", () => {
    const assigned = (all: readonly Pair<number>[]): Table<number> => {
      const table: Record<string, number> = {};
      for (const [key, value] of all) table[key] = value;
      return table;
    };
    expect(isSafe(assigned)).toBe(false);
  });

  it("an object without the keys has no value for them", () => {
    for (const [key] of list) expect(valueAt({}, key)).toBeUndefined();
  });
});

type MapKeys = typeof mapKeys<number>;

/** The laws of a map over the keys, for a join of the values: the identity, the composition and the merge. */
const keyLaws = (change: MapKeys, values: Semigroup<number>, functions: fc.Arbitrary<(key: string) => string>) =>
  fc.property(tables, tables, functions, functions, (a, b, f, g) => {
    const merge = objectMonoid(values).combine;
    expect(change(a, (key) => key, values)).toEqual(a);
    expect(change(change(a, f, values), g, values)).toEqual(change(a, (key) => g(f(key)), values));
    expect(change(merge(a, b), f, values)).toEqual(merge(change(a, f, values), change(b, f, values)));
  });

describe("the maps", () => {
  it("a map over the values keeps the keys, and gives the function the value only", () => {
    const count = (...values: unknown[]): number => values.length;
    expect(mapValues({ b: 5, a: 6 }, count)).toEqual({ a: 1, b: 1 });
    expect(Object.keys(mapValues({ b: 5, a: 6 }, String))).toEqual(["b", "a"]);
  });

  it("a map over the keys has its laws for a join that commutes, also when keys become equal", async () => {
    const functions = fc.constantFrom(head, mark, () => "a");
    await fc.assert(keyLaws(mapKeys, countMonoid, functions), OPTIONS);
    const loses: MapKeys = (object, f) => mapKeys(object, f, last);
    await expect(fc.assert(keyLaws(loses, countMonoid, functions), OPTIONS)).rejects.toThrow("Property failed");
  });

  it("with `last` it has its laws when no keys become equal, and not when two keys do", async () => {
    const one = fc.constantFrom(mark, (key: string) => `_${key}`);
    await fc.assert(keyLaws(mapKeys, last, one), OPTIONS);
    await expect(fc.assert(keyLaws(mapKeys, last, fc.constantFrom(head, mark)), OPTIONS)).rejects.toThrow("Property failed");
  });

  it("joins the values of keys that become equal in the order of the old keys", () => {
    const text: Semigroup<string> = { combine: (a, b) => a + b };
    expect(mapKeys({ ac: "2", b: "3", ab: "1" }, head, text)).toEqual({ a: "12", b: "3" });
    expect(mapKeys({ ac: 2, ab: 1 }, head, last)).toEqual({ a: 2 });
  });
});
