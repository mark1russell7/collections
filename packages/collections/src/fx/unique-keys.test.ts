import { seedOf } from "@mark1russell7/rigor-generators";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { uniqueKeys } from "../index.js";

const seed = seedOf("collections/unique-keys");
// Few keys, and some of them look like a key with a suffix, so the repeats and the traps come often.
const keysArb = fc.array(fc.constantFrom("a", "b", "", "a#1", "a#2", "a#3", "a#2#2", "#2"), { maxLength: 14 });

describe("the laws of uniqueKeys", () => {
  it("gives one unique key for each item, and the first item of a key keeps it", async () => {
    await fc.assert(
      fc.property(keysArb, fc.boolean(), (keys, byIndex) => {
        const unique = uniqueKeys(keys, byIndex ? { first: (index) => index } : {});
        expect(unique).toHaveLength(keys.length);
        expect(new Set(unique).size).toBe(keys.length);
        keys.forEach((key, index) => {
          if (keys.indexOf(key) === index) expect(unique[index]).toBe(key);
          else expect(unique[index]!.startsWith(`${key}#`)).toBe(true);
        });
      }),
      { seed },
    );
  });

  it("does not change a list of unique keys, so a second call changes nothing", async () => {
    await fc.assert(
      fc.property(keysArb, (keys) => {
        const unique = uniqueKeys(keys);
        expect(uniqueKeys(unique)).toEqual(unique);
      }),
      { seed },
    );
  });

  it("does not change the keys before an item when the list grows by a new key at the end", async () => {
    await fc.assert(
      fc.property(keysArb, (keys) => {
        expect(uniqueKeys([...keys, "new"]).slice(0, keys.length)).toEqual(uniqueKeys(keys));
      }),
      { seed },
    );
  });
});

describe("uniqueKeys", () => {
  it("counts the items of a key, and it does not take the own key of a different item", () => {
    expect(uniqueKeys([])).toEqual([]);
    expect(uniqueKeys(["a", "a", "b", "a"])).toEqual(["a", "a#2", "b", "a#3"]);
    expect(uniqueKeys(["a", "a", "a#2"])).toEqual(["a", "a#3", "a#2"]);
    expect(uniqueKeys(["a#2", "a", "a", "a"])).toEqual(["a#2", "a", "a#3", "a#4"]);
  });

  it("uses the separator and the first suffix of the options", () => {
    expect(uniqueKeys(["a", "a"], { separator: "~" })).toEqual(["a", "a~2"]);
    expect(uniqueKeys(["b", "a", "a", "b", "a"], { first: (index) => index })).toEqual(["b", "a", "a#2", "b#3", "a#4"]);
    const calls: [number, number][] = [];
    uniqueKeys(["a", "b", "a", "a"], { first: (index, copy) => (calls.push([index, copy]), 0) });
    expect(calls, "one call for each repeated key").toEqual([[2, 2], [3, 3]]);
    expect(uniqueKeys(["a", "a", "a"], { first: () => 0 })).toEqual(["a", "a#0", "a#1"]);
  });

  it("refuses a first suffix that is not a whole number of 0 or more", () => {
    for (const bad of [Number.NaN, -1, 1.5, Number.POSITIVE_INFINITY]) {
      expect(() => uniqueKeys(["a", "a"], { first: () => bad })).toThrow(RangeError);
    }
  });

  it("reads each key of a generator one time", () => {
    function* keys(): Generator<string> {
      yield "x";
      yield "x";
    }
    expect(uniqueKeys(keys())).toEqual(["x", "x#2"]);
  });

  it("tries each suffix of a key one time, so a long list of one key stays linear", () => {
    const traps = Array.from({ length: 20_000 }, (_, index) => `a#${index + 2}`);
    const unique = uniqueKeys([...traps, ...Array.from({ length: 20_000 }, () => "a")]);
    expect(unique[20_001]).toBe("a#20002");
    expect(unique.at(-1)).toBe("a#40000");
  });
});
