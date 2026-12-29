// The laws of the cost of each operation. The first part counts calls and steps with no clock, so it gives the same numbers
// on each machine. The second part examines the verdict that reads the times of the workflow Bench. Each part plants a
// fault in each case, and the law must find it.

import { mulberry32, seedOf } from "@mark1russell7/rigor-generators";
import { describe, expect, it } from "vitest";
import * as impl from "../src/index.js";
import { callsOf, GROWTH_CASES, growthCase, growthPass, SIZES, STEP_SIZES, stepsOf, type GrowthCase, type Law } from "./growth-cases.js";
import { growthReads } from "./growth-law.js";
import { watchSteps } from "./steps.js";

/** The largest growth of the count of the calls or of the steps, from one size to a size that is 10 times larger. */
const MAX_CALL_GROWTH: Readonly<Record<Law, number>> = { constant: 1.25, logarithmic: 1.6, linear: 12 };

/** This function tells if the count of the calls or of the steps follows a law at each size. */
const follows = (law: Law, calls: readonly number[]): boolean => calls.every((count, i) => count > 0 && (i === 0 || count / calls[i - 1]! <= MAX_CALL_GROWTH[law]));

/** The time of one operation at a size, in the unit of its law. */
const COST: Readonly<Record<Law, (size: number) => number>> = { constant: () => 1, logarithmic: (size) => Math.log2(size), linear: (size) => size };

const counted = GROWTH_CASES.filter((entry) => entry.counted);
const HASHED = ["hash-map/get", "hash-map/delete-set", "hash-set/contains", "hash-set/remove-add", "linked-hash-map/get", "linked-hash-map/delete-set", "lru-map/get", "lru-map/set"];

/** An operation that also reads one of each ten elements: the class, the method, and the read. */
type ScanFault = readonly [owner: { readonly prototype: object }, method: string, read: (structure: any, element: number) => unknown];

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
};

/** One fault for each operation with a count of its steps. A linear operation gets a quadratic fault: each read of the scan is a walk. */
const STEP_SCANS: Readonly<Record<string, ScanFault>> = {
  "array-list/get": [impl.ArrayList, "get", (list, x) => list._array[x]],
  "array-list/push-pop": [impl.ArrayList, "push", (list, x) => list._array[x]],
  "array-list/insert-removeAt": [impl.ArrayList, "insert", (list, x) => list._array.slice(0, x / 10)],
  "linked-list/get": [impl.LinkedList, "get", (list, x) => list.getNode(Math.floor(x / 10))],
  "linked-list/push-shift": [impl.LinkedList, "shift", (list) => list._head.next],
  "array-deque/addLast-pollFirst": [impl.ArrayDeque, "pollFirst", (deque, x) => deque._elements[x]],
  "array-deque/addFirst-pollLast": [impl.ArrayDeque, "pollLast", (deque, x) => deque._elements[x]],
  "lru-cache/get": [impl.LRUCache, "get", (cache, x) => cache.map.has(x)],
  "lru-cache/set": [impl.LRUCache, "set", (cache, x) => cache.map.has(x)],
  "ttl-cache/get": [impl.TTLCache, "get", (cache, x) => cache.map.has(x)],
  "ttl-cache/delete-set": [impl.TTLCache, "delete", (cache, x) => cache.map.has(x)],
  // The first form of tryTake: shift of an array moves each element that stays
  "async-queue/tryPut-tryTake": [impl.AsyncQueue, "tryTake", (queue, x) => queue.buffer._elements[x]],
};

/** This function puts a scan into a method, and it gives the function that puts the method back. */
function plantScan([{ prototype }, method, read]: ScanFault): () => void {
  const real = Object.getOwnPropertyDescriptor(prototype, method)!;
  Object.defineProperty(prototype, method, {
    ...real,
    value(this: { readonly size: number }, ...args: unknown[]): unknown {
      // The size of a TTL cache costs a walk, so the loop reads it one time
      const { size } = this;
      for (let x = 0; x < size; x += 10) read(this, x);
      return (real.value as (...args: unknown[]) => unknown).apply(this, args);
    },
  });
  return () => void Object.defineProperty(prototype, method, real);
}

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

describe("the steps of each operation in the storage", () => {
  const stepped = GROWTH_CASES.filter((entry) => !entry.counted);
  const sizesOf = (law: Law): readonly number[] => (law === "constant" ? STEP_SIZES : SIZES);

  it.each(stepped)("$id is $law", (entry) => {
    // The first break of the law ends the count, because a walk at the largest size takes minutes
    const steps: number[] = [];
    for (const size of sizesOf(entry.law)) {
      steps.push(stepsOf(entry, size));
      expect(follows(entry.law, steps), `the steps at each size: ${steps.join(", ")}`).toBe(true);
    }
  }, 30_000);

  it.each(Object.entries(STEP_SCANS))("finds a scan of the elements in %s", (id, fault) => {
    const entry = growthCase(id);
    const putBack = plantScan(fault);
    try {
      const steps = SIZES.slice(0, 2).map((size) => stepsOf(entry, size));
      expect(follows(entry.law, steps), `the steps at each size: ${steps.join(", ")}`).toBe(false);
    } finally {
      putBack();
    }
  }, 30_000);

  it("has a fault for each operation", () => {
    expect(Object.keys(STEP_SCANS).sort()).toEqual(stepped.map(({ id }) => id).sort());
  });

  it("the counter reads the moves of shift, and it keeps the behavior of an array and of a map", () => {
    const list = watchSteps([1, 2, 3, 4]);
    expect([list.structure.shift(), [...list.structure]]).toEqual([1, [2, 3, 4]]);
    const moves = [10, 1_000].map((size) => {
      const { structure, steps } = watchSteps(Array.from({ length: size }, (_, x) => x));
      structure.shift();
      return steps();
    });
    expect(moves[0]).toBeGreaterThanOrEqual(10);
    expect(moves[1]).toBeGreaterThanOrEqual(1_000);

    const value = { x: 1 };
    const map = watchSteps(new Map([["a", value]]));
    const { structure } = map;
    expect([structure.size, structure.get("a") === structure.get("a"), [...structure.keys()]]).toEqual([1, true, ["a"]]);
    const before = map.steps();
    const values = [...structure.set("b", structure.get("a")!).values()];
    expect(map.steps() - before).toBe(5); // three calls and two entries
    expect(values).toEqual([value, value]);
  });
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

  it("does not decide a case when no job has the two sizes of a step, or when a time is not above 0", () => {
    const [small, large] = [`tree-map/get/${SIZES[1]}`, `tree-map/get/${SIZES[2]}`];
    const apart = jobsOf(() => 1).map(({ job, candidate }, i) => ({ job, candidate: candidate.filter((record) => record.case !== (i % 2 ? small : large)) }));
    const zero = jobsOf(() => 1).map(({ job, candidate }) => ({ job, candidate: candidate.map((record) => (record.case === large ? { ...record, b: 0 } : record)) }));
    for (const jobs of [apart, zero]) {
      expect(growthReads(jobs).filter(({ outcome }) => outcome !== "within")).toEqual([{ case: "tree-map/get is logarithmic", outcome: "cannot decide" }]);
    }
  });
});
