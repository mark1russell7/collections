// The laws of the operations that call no function of the user. The count of the steps in the storage has no clock, so it is
// the same on each machine. Each operation gets a planted fault that the law must find. The lane of the mutation tests does
// not start this file, because it plants faults and fills 1,000,000 elements.

import { describe, expect, it } from "vitest";
import * as impl from "../src/index.js";
import { GROWTH_CASES, growthCase, growthPass, SIZES, STEP_SIZES, stepsOf, type Law } from "./growth-cases.js";
import { RowTable } from "./row-table.js";
import { follows, plantScan, type ScanFault } from "./scans.js";
import { watchSteps } from "./steps.js";
import { TableMap, walkedBy, withTableMaps } from "./table-map.js";

/** One fault for each operation with a count of its steps. A linear operation gets a quadratic fault: each read of the scan is a walk. */
const STEP_SCANS: Readonly<Record<string, ScanFault>> = {
  "array-list/get": [impl.ArrayList, "get", (list, x) => list._array[x]],
  "array-list/push-pop": [impl.ArrayList, "push", (list, x) => list._array[x]],
  "array-list/insert-removeAt": [impl.ArrayList, "insert", (list, x) => list._array.slice(0, x / 10)],
  "linked-list/get": [impl.LinkedList, "get", (list, x) => list.getNode(Math.floor(x / 10))],
  "linked-list/push-shift": [impl.LinkedList, "shift", (list) => list._head.next],
  "array-deque/addLast-pollFirst": [impl.ArrayDeque, "pollFirst", (deque, x) => deque._elements[x]],
  "array-deque/addFirst-pollLast": [impl.ArrayDeque, "pollLast", (deque, x) => deque._elements[x]],
  "lru-cache/get": [impl.LRUCache, "get", (cache) => cache.map.count],
  "lru-cache/set": [impl.LRUCache, "set", (cache) => cache.map.count],
  "lru-cache/delete-set": [impl.LRUCache, "delete", (cache) => cache.map.count],
  "lru-cache/delete-set-one-key": [impl.LRUCache, "delete", (cache) => cache.map.count],
  "ttl-cache/get": [impl.TTLCache, "get", (cache) => cache.map.count],
  "ttl-cache/delete-set": [impl.TTLCache, "delete", (cache) => cache.map.count],
  "ttl-cache/delete-set-one-key": [impl.TTLCache, "delete", (cache) => cache.map.count],
  "async-queue/tryPut-tryTake": [impl.AsyncQueue, "tryTake", (queue, x) => queue.buffer._elements[x]],
  ...Object.fromEntries(
    Object.entries({ select: "select", project: "project", join: "join", group: "group", "group-all": "groupAll", total: "total" }).map(([operation, method]): [string, ScanFault] => [
      `row-table/${operation}`,
      [RowTable, method, (table, x) => table.rows.slice(0, x / 10)],
    ]),
  ),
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

describe("the deleted entries that a delete and a set walk over", () => {
  const replaced = GROWTH_CASES.filter(({ id }) => /^(ttl|lru)-.*\/(delete-set|remove-add)/.test(id));

  /** The steps of one operation: itself, and the deleted entries. Before the count, as many operations as entries leave deleted ones. */
  const costAfter = (size: number, pass: () => void): number => {
    for (let done = 0; done < size; done += 1_000) pass();
    return 1 + walkedBy(pass) / 1_000;
  };

  it("has each case of the layers with a time limit and of the LRU ones", () => {
    const maps = ["lru-map", "lru-cache", "ttl-cache", "ttl-map"].flatMap((map) => ["delete-set", "delete-set-one-key"].map((operation) => `${map}/${operation}`));
    expect(replaced.map(({ id }) => id)).toEqual([...maps, "ttl-map/delete-set-oldest", "ttl-collection/remove-add", "ttl-collection/remove-add-one-key"]);
  });

  it.each(replaced)("$id walks over a count that does not grow", (entry) => {
    const costs: number[] = [];
    for (const size of STEP_SIZES) {
      costs.push(withTableMaps(() => costAfter(size, growthPass(entry, size))));
      // A table of `n` live entries has place for `3n` deleted ones, and a key gets one after `n / 16` other keys left. So a bucket has at most 48 of one key
      expect(Math.max(...costs), `the steps at each size: ${costs.join(", ")}`).toBeLessThan(64);
    }
  }, 60_000);

  it.each([
    ["one key", (map: TableMap<number, number>) => map.set(0, map.delete(0) ? 1 : 0)],
    ["the oldest key", (map: TableMap<number, number>) => {
      const [key] = map[Symbol.iterator]().next().value!;
      map.delete(key);
      map.set(key, 1);
    }],
  ])("finds the walk in one native map for %s", (_, replace) => {
    // The real table below the counting map has the same walk, so a larger size takes seconds
    const costs = SIZES.slice(0, 2).map((size) => {
      const map = new TableMap<number, number>();
      for (let key = 0; key < size; key++) map.set(key, 1);
      return costAfter(size, () => { for (let i = 0; i < 1_000; i++) replace(map); });
    });
    expect(follows("constant", costs), `the steps at each size: ${costs.join(", ")}`).toBe(false);
    expect(costs[0]).toBeGreaterThan(64);
  }, 30_000);

  it("the counting map keeps the behavior of a native map", () => {
    const [counting, native] = [new TableMap<number, number>(), new Map<number, number>()];
    for (let i = 0; i < 2_000; i++) {
      const key = (i * 7) % 50;
      expect(i % 3 === 0 ? counting.delete(key) : counting.set(key, i).size).toBe(i % 3 === 0 ? native.delete(key) : native.set(key, i).size);
    }
    expect([...counting]).toEqual([...native]);
  });
});
