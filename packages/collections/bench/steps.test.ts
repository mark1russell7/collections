// The laws of the operations that call no function of the user. The count of the steps in the storage has no clock, so it is
// the same on each machine. Each operation gets a planted fault that the law must find. The lane of the mutation tests does
// not start this file, because it plants faults and fills 1,000,000 elements.

import { describe, expect, it } from "vitest";
import * as impl from "../src/index.js";
import { GROWTH_CASES, growthCase, SIZES, STEP_SIZES, stepsOf, type Law } from "./growth-cases.js";
import { follows, plantScan, type ScanFault } from "./scans.js";
import { watchSteps } from "./steps.js";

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
  "async-queue/tryPut-tryTake": [impl.AsyncQueue, "tryTake", (queue, x) => queue.buffer._elements[x]],
};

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
