import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { lruMemo } from "../index.js";

describe("lruMemo", () => {
  it("gives the result of the function for each key, and keeps the last used keys only", async () => {
    await fc.assert(
      fc.property(fc.array(fc.nat(8)), fc.integer({ min: 1, max: 6 }), (keys, bound) => {
        const made: number[] = [];
        const memo = lruMemo((key: number) => (made.push(key), key * 2), bound);
        // The model: the kept keys, with the last use at the end
        let model: number[] = [];
        const misses: number[] = [];
        for (const key of keys) {
          expect(memo(key)).toBe(key * 2);
          if (!model.includes(key)) misses.push(key);
          model = [...model.filter((one) => one !== key), key].slice(-bound);
          expect(memo.size()).toBe(model.length);
        }
        expect(made).toEqual(misses);
      }),
    );
  });

  it("keeps a result of undefined, null, NaN and an empty string", () => {
    for (const value of [undefined, null, Number.NaN, ""]) {
      let calls = 0;
      const memo = lruMemo(() => ((calls += 1), value), 2);
      expect([memo("a"), memo("a")]).toEqual([value, value]);
      expect(calls).toBe(1);
    }
  });

  it("keeps nothing for a call that throws", () => {
    let calls = 0;
    const memo = lruMemo((key: string) => {
      calls += 1;
      if (calls === 1) throw new Error("not now");
      return key;
    }, 2);
    expect(() => memo("a")).toThrow("not now");
    expect(memo.size()).toBe(0);
    expect(memo("a")).toBe("a");
    expect(calls).toBe(2);
  });

  it("gives the same result object to each caller, and a new one after clear", () => {
    const memo = lruMemo((key: string) => ({ key }), 2);
    const first = memo("a");
    expect(memo("a")).toBe(first);
    memo.clear();
    expect(memo.size()).toBe(0);
    expect(memo("a")).not.toBe(first);
  });

  it("takes the bound on the size of the results, and gives a result that is larger than the bound", () => {
    let calls = 0;
    const memo = lruMemo((count: number) => ((calls += 1), "x".repeat(count)), { size: { max: 4, of: (text) => text.length } });
    expect([memo(3), memo(3), memo(9), memo(9)].map((text) => text.length)).toEqual([3, 3, 9, 9]);
    expect(calls).toBe(3);
    expect(memo.size()).toBe(1);
  });

  it("refuses a bad bound", () => {
    for (const bound of [0, -1, 1.5, Number.NaN]) expect(() => lruMemo(String, bound)).toThrow(RangeError);
    expect(() => lruMemo(String, {})).toThrow(RangeError);
  });
});
