/** These tests give the checks of a contract suite: each check passes or throws `ContractViolation`. */

import { describe, it, expect } from "vitest";
import { ContractViolation, holds, rejects, same, show } from "./check.js";
import { deepEq } from "../utils/defaults.js";

describe("the checks of the contract suite", () => {
  it("same compares with deepEq, the deep equality of the collections", () => {
    const equal: [unknown, unknown][] = [
      [{ a: [1, { b: null }] }, { a: [1, { b: null }] }],
      [new Map([["a", 1], ["b", 2]]), new Map([["b", 2], ["a", 1]])],
      [Number.NaN, Number.NaN],
      [0, -0],
      [new Date(0), new Date(0)],
      [new Set([1, 2]), new Set([2, 1])],
    ];
    const different: [unknown, unknown][] = [
      [{ a: 1 }, { a: 1, b: 2 }],
      [[1, 2], [1, 2, 3]],
      [new Map([["a", 1]]), new Map([["b", 1]])],
      [null, undefined],
      [new Date(0), new Date(1)],
      [{}, Object.create(null)],
    ];
    for (const [actual, expected] of [...equal, ...different]) {
      let passes = true;
      try {
        same(actual, expected, "the pair");
      } catch (error) {
        expect(error).toBeInstanceOf(ContractViolation);
        passes = false;
      }
      expect(passes).toBe(deepEq(actual, expected));
    }
    for (const [actual, expected] of equal) expect(() => same(actual, expected, "the pair")).not.toThrow();
    for (const [actual, expected] of different) expect(() => same(actual, expected, "the pair")).toThrow(ContractViolation);
  });

  it("show gives JSON, a map as its entries, and undefined", () => {
    expect(show(new Map([["a", 1]]))).toBe('{"Map":[["a",1]]}');
    expect(show(undefined)).toBe("undefined");
    expect(show({ a: undefined })).toBe('{"a":"<undefined>"}');
    const loop: Record<string, unknown> = {};
    loop["self"] = loop;
    expect(show(loop)).toBe("[object Object]");
  });

  it("same, holds and rejects throw ContractViolation", async () => {
    expect(() => same(1, 2, "one")).toThrow(new ContractViolation("one: expected 2, got 1"));
    expect(() => holds(false, "never")).toThrow(ContractViolation);
    await expect(rejects(() => { throw new Error("now"); }, "sync")).rejects.toThrow(/sync: the method threw at once/);
    await expect(rejects(() => 1 as unknown as Promise<unknown>, "value")).rejects.toThrow(/value: the method did not give a promise/);
    await expect(rejects(() => Promise.resolve(1), "resolved")).rejects.toThrow(/resolved: the promise did not reject/);
    const error = new Error("rejected");
    expect(await rejects(() => Promise.reject(error), "rejected")).toBe(error);
  });
});
