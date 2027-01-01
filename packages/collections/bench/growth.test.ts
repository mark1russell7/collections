// The laws of the cost of each operation. The first part counts calls with no clock, so it gives the same numbers on each
// machine. An operation that calls no function of the user has its count in steps.test.ts. The second part examines the
// verdict that reads the times of the workflow Bench. Each part plants a fault in each case, and the law must find it.

import { mulberry32, seedOf } from "@mark1russell7/rigor-generators";
import { describe, expect, it } from "vitest";
import * as impl from "../src/index.js";
import { callsOf, GROWTH_CASES, growthCase, growthPass, readsAll, SIZES, type GrowthCase, type Law } from "./growth-cases.js";
import { growthReads } from "./growth-law.js";
import { RowTable } from "./row-table.js";
import { follows, plantScan, type ScanFault } from "./scans.js";

/** The time of one operation at a size, in the unit of its law. */
const COST: Readonly<Record<Law, (size: number) => number>> = { constant: () => 1, logarithmic: (size) => Math.log2(size), linear: (size) => size, linearithmic: (size) => size * Math.log2(size) };

const counted = GROWTH_CASES.filter((entry) => entry.counted);
const HASHED = ["hash-map/get", "hash-map/delete-set", "hash-set/contains", "hash-set/remove-add", "linked-hash-map/get", "linked-hash-map/delete-set", "lru-map/get", "lru-map/set", "lru-map/delete-set", "lru-map/delete-set-one-key", "ttl-map/delete-set", "ttl-map/delete-set-one-key", "ttl-map/delete-set-oldest", "ttl-collection/remove-add", "ttl-collection/remove-add-one-key"];

/** One fault for each counted operation that no hash can break. The faulty method does its work, and it scans too. */
const SCANS: Readonly<Record<string, ScanFault>> = {
  "array-list/contains": [impl.ArrayList, "contains", (list) => list.indexOf(-1)],
  "priority-queue/offer-poll": [impl.PriorityQueue, "offer", (queue, x) => queue.compare(x, x)],
  "tree-map/get": [impl.TreeMap, "get", (map, x) => map.floorKey(x)],
  "tree-map/delete-set": [impl.TreeMap, "delete", (map, x) => map.floorKey(x)],
  "tree-map/floorKey": [impl.TreeMap, "floorKey", (map, x) => map.get(x)],
  "tree-set/contains": [impl.TreeSet, "contains", (set, x) => set.floor(x)],
  "tree-set/remove-add": [impl.TreeSet, "remove", (set, x) => set.floor(x)],
  "summary-tree/summaryOf": [impl.SummaryTree, "summaryOf", (tree, x) => tree.spec.monoid.combine(x, x)],
  "summary-tree/set": [impl.SummaryTree, "set", (tree, x) => tree.spec.monoid.combine(x, x)],
  "row-table/sort": [RowTable, "sort", (table, x) => table.rows.slice(0, x / 10).sort(table.compare)],
};

describe("the calls of each operation", () => {
  it.each(counted)("$id is $law", (entry) => {
    const calls = SIZES.map((size) => callsOf(entry, size));
    expect(follows(entry.law, calls), `the calls at each size: ${calls.join(", ")}`).toBe(true);
  }, 30_000);

  it.each(Object.entries(SCANS))("finds a scan of the elements in %s", (id, fault) => {
    const entry = growthCase(id);
    const putBack = plantScan(fault);
    try {
      const calls = SIZES.slice(0, 2).map((size) => callsOf(entry, size));
      expect(follows(entry.law, calls), `the calls at each size: ${calls.join(", ")}`).toBe(false);
    } finally {
      putBack();
    }
  }, 30_000);

  it("has a fault for each counted operation", () => {
    expect([...HASHED, ...Object.keys(SCANS)].sort()).toEqual(counted.map(({ id }) => id).sort());
  });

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
    // An id has a hyphen between its words, and a class name has none
    const names = Object.entries(exports)
      .filter(([name, value]) => typeof value === "function" && /^[A-Z]/.test(name) && Object.hasOwn(value.prototype as object, "size"))
      .map(([name]) => name.toLowerCase());
    const structures = new Set(GROWTH_CASES.map(({ id }) => id.split("/")[0]!.replaceAll("-", "")));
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
        entry.sizes.slice(1).flatMap((size) => Array.from({ length: 6 }, () => ({ case: `${entry.id}/${size}`, a: time(entry, SIZES[0]), b: time(entry, size) }))),
      ),
    };
  });

describe("the verdict on the times", () => {
  it("passes each operation whose time follows its law", () => {
    const reads = growthReads(jobsOf(({ law }, size) => COST[law](size)));
    expect(reads.filter(({ outcome }) => outcome !== "within")).toEqual([]);
    expect(reads).toHaveLength(GROWTH_CASES.length);
  });

  it("finds an operation that takes a linear time, or a quadratic time where the law reads each element", () => {
    const reads = growthReads(jobsOf(({ law }, size) => (readsAll(law) ? size * size : size)));
    expect(reads.filter(({ outcome }) => outcome !== "beyond")).toEqual([]);
  });

  it("finds a fault that only the largest size shows", () => {
    const reads = growthReads(jobsOf(({ id, law }, size) => COST[law](size) * (id === "tree-map/get" && size === SIZES[2] ? 10 : 1)));
    expect(reads.filter(({ outcome }) => outcome === "beyond").map((read) => read.case)).toEqual(["tree-map/get is logarithmic"]);
  });

  it("finds a fault that only 1,000,000 entries show, and does not decide without their records", () => {
    const jobs = jobsOf(({ id, law }, size) => COST[law](size) * (id === "ttl-cache/delete-set" && size === 1_000_000 ? 10 : 1));
    const others = (reads: ReturnType<typeof growthReads>): unknown[] => reads.filter(({ outcome }) => outcome !== "within").map((read) => [read.case, read.outcome]);
    expect(others(growthReads(jobs))).toEqual([["ttl-cache/delete-set is constant", "beyond"]]);
    const without = jobs.map(({ job, candidate }) => ({ job, candidate: candidate.filter((record) => record.case !== "ttl-cache/delete-set/1000000") }));
    expect(others(growthReads(without))).toEqual([["ttl-cache/delete-set is constant", "cannot decide"]]);
  });

  it("does not decide a case that has no record of a size", () => {
    const jobs = jobsOf(() => 1).map(({ job, candidate }) => ({ job, candidate: candidate.filter((record) => record.case !== "array-list/get/100000") }));
    expect(growthReads(jobs).filter(({ outcome }) => outcome !== "within")).toEqual([{ case: "array-list/get is constant", outcome: "cannot decide" }]);
  });

  it("does not decide a case when no job has the two sizes of a step, or when a time is not above 0", () => {
    const [small, large] = [`tree-map/get/${SIZES[1]}`, `tree-map/get/${SIZES[2]}`];
    const apart = jobsOf(() => 1).map(({ job, candidate }, i) => ({ job, candidate: candidate.filter((record) => record.case !== (i % 2 ? small : large)) }));
    const zero = jobsOf(() => 1).map(({ job, candidate }) => ({ job, candidate: candidate.map((record) => (record.case === large ? { ...record, b: 0 } : record)) }));
    for (const jobs of [apart, zero]) {
      expect(growthReads(jobs).filter(({ outcome }) => outcome !== "within")).toEqual([{ case: "tree-map/get is logarithmic", outcome: "cannot decide" }]);
    }
  });
});
