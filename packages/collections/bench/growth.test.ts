// The laws of the cost of each operation. The first part counts calls with no clock, so it gives the same numbers on each
// machine. The second part examines the verdict that reads the times of the workflow Bench. Each part plants the next
// larger law in each case, and the law must find it.

import { mulberry32, seedOf } from "@mark1russell7/rigor-generators";
import { describe, expect, it } from "vitest";
import * as impl from "../src/index.js";
import { callsOf, GROWTH_CASES, growthCase, growthPass, SIZES, type GrowthCase, type Law } from "./growth-cases.js";
import { growthReads } from "./growth-law.js";

/** The largest growth of the count of the calls, from one size to a size that is 10 times larger. */
const MAX_CALL_GROWTH: Readonly<Record<Law, number>> = { constant: 1.25, logarithmic: 1.6, linear: 12 };

/** This function tells if the count of the calls follows a law at each size. */
const follows = (law: Law, calls: readonly number[]): boolean => calls.every((count, i) => count > 0 && (i === 0 || count / calls[i - 1]! <= MAX_CALL_GROWTH[law]));

/** The cost of the next larger law at a size, in the same unit as the law. */
const NEXT: Readonly<Record<Law, (size: number) => number>> = {
  constant: (size) => Math.log2(size),
  logarithmic: (size) => size,
  linear: (size) => size * size,
};
const COST: Readonly<Record<Law, (size: number) => number>> = { constant: () => 1, logarithmic: (size) => Math.log2(size), linear: (size) => size };

const counted = GROWTH_CASES.filter((entry) => entry.counted);
const HASHED = ["hash-map/get", "hash-map/delete-set", "hash-set/contains", "hash-set/remove-add", "linked-hash-map/get", "linked-hash-map/delete-set", "lru-map/get"];

describe("the calls of each operation", () => {
  it.each(counted)("$id is $law", (entry) => {
    const calls = SIZES.map((size) => callsOf(entry, size));
    expect(follows(entry.law, calls), `the calls at each size: ${calls.join(", ")}`).toBe(true);
  }, 30_000);

  it.each(counted)("finds the next larger law in $id", (entry) => {
    const calls = SIZES.map((size) => callsOf(entry, size) * (NEXT[entry.law](size) / COST[entry.law](size)));
    expect(follows(entry.law, calls), `the calls at each size: ${calls.join(", ")}`).toBe(false);
  }, 30_000);

  it.each(HASHED)("finds a hash with 97 values in %s", (id) => {
    const calls = SIZES.slice(0, 2).map((size) => callsOf(growthCase(id), size, (key) => key % 97));
    expect(follows("constant", calls), `the calls at each size: ${calls.join(", ")}`).toBe(false);
  }, 30_000);
});

describe("the cases", () => {
  it("a pass of each case does the same work again, and calls a callback only when the case is counted", () => {
    for (const entry of GROWTH_CASES) {
      const pass = growthPass(entry, 1_000);
      const first = pass();
      if (!/^lru-.*\/get$|offer-poll|push-shift|addLast|addFirst|tryPut/.test(entry.id)) expect(pass(), entry.id).toBe(first);
      expect(callsOf(entry, 1_000) > 0, entry.id).toBe(entry.counted);
    }
  });

  it("has an operation of each structure that the package exports", () => {
    // This class holds listeners, not elements
    const { StorageListeners: _, ...exports } = impl;
    const names = Object.entries(exports)
      .filter(([name, value]) => typeof value === "function" && /^[A-Z]/.test(name) && Object.hasOwn(value.prototype as object, "size"))
      .map(([name]) => name.replace(/(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/g, "-").toLowerCase());
    const structures = new Set(GROWTH_CASES.map(({ id }) => id.split("/")[0]!));
    expect(names).toHaveLength(13);
    expect(names.filter((name) => !structures.has(name))).toEqual([]);
  });

  it("refuses an id that no case has", () => {
    expect(() => growthCase("tree-map/sort")).toThrow(RangeError);
  });
});

/** The records of five jobs, with a noise of 10 percent. `costOf` gives the time of an operation at a size. */
const jobsOf = (costOf: (entry: GrowthCase, size: number) => number): Parameters<typeof growthReads>[0] =>
  Array.from({ length: 5 }, (_, job) => {
    const draw = mulberry32(seedOf(`growth ${job}`));
    const time = (entry: GrowthCase, size: number): number => costOf(entry, size) * (0.95 + draw() * 0.1);
    return {
      job: String(job + 1),
      candidate: GROWTH_CASES.flatMap((entry) =>
        SIZES.slice(1).flatMap((size) => Array.from({ length: 6 }, () => ({ case: `${entry.id}/${size}`, a: time(entry, SIZES[0]), b: time(entry, size) }))),
      ),
    };
  });

describe("the verdict on the times", () => {
  it("passes each operation whose time follows its law", () => {
    const reads = growthReads(jobsOf(({ law }, size) => COST[law](size)));
    expect(reads.filter(({ outcome }) => outcome !== "within")).toEqual([]);
    expect(reads).toHaveLength(GROWTH_CASES.length);
  });

  it("finds an operation that takes a linear time, or a quadratic time where the law is linear", () => {
    const reads = growthReads(jobsOf(({ law }, size) => (law === "linear" ? size * size : size)));
    expect(reads.filter(({ outcome }) => outcome !== "beyond")).toEqual([]);
  });

  it("finds a fault that only the largest size shows", () => {
    const reads = growthReads(jobsOf(({ id, law }, size) => COST[law](size) * (id === "tree-map/get" && size === SIZES[2] ? 10 : 1)));
    expect(reads.filter(({ outcome }) => outcome === "beyond").map((read) => read.case)).toEqual(["tree-map/get is logarithmic"]);
  });

  it("does not decide a case that has no record of a size", () => {
    const jobs = jobsOf(() => 1).map(({ job, candidate }) => ({ job, candidate: candidate.filter((record) => record.case !== "array-list/get/100000") }));
    expect(growthReads(jobs).filter(({ outcome }) => outcome !== "within")).toEqual([{ case: "array-list/get is constant", outcome: "cannot decide" }]);
  });
});
