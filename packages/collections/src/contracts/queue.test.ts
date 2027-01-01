/**
 * The parts of the Deque and the PriorityQueue contracts that a random sequence does not show. The random sequences
 * are in `structures.test.ts`.
 *
 * Regressions: BUGS-2026-07 C8 (ArrayDeque lost all elements when it grew) and C9 (PriorityQueue
 * was broken from construction).
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { arrayDeque } from "../impl/array-deque.js";
import { linkedList } from "../impl/linked-list.js";
import { priorityQueue } from "../impl/priority-queue.js";
import type { Deque } from "../interfaces/queue.js";

for (const [name, create] of [
  ["ArrayDeque", () => arrayDeque<number>({ initialCapacity: 2 })],
  ["ArrayDeque (default capacity)", () => arrayDeque<number>()],
  ["LinkedList", () => linkedList<number>()],
] as const) {
  describe(`${name} follows the Deque contract`, () => {
    it("keeps its elements when it grows past its capacity (C8)", () => {
      const deque = create() as Deque<number>;
      for (let i = 0; i < 1000; i++) (i % 2 === 0 ? deque.addLast(i) : deque.addFirst(i));
      expect(deque.size).toBe(1000);
      const all = deque.toArray();
      expect(new Set(all).size).toBe(1000);
      expect(all[0]).toBe(999);
      expect(all[all.length - 1]).toBe(998);
    });
  });
}

describe("PriorityQueue follows the PriorityQueue contract (C9)", () => {
  it("takes a comparator (largest first)", () => {
    const queue = priorityQueue<number>((a, b) => b - a);
    for (const x of [3, 9, 1, 7]) queue.offer(x);
    expect([queue.poll(), queue.poll(), queue.poll(), queue.poll()]).toEqual([9, 7, 3, 1]);
  });

  it("starts from an iterable", () => {
    const queue = priorityQueue<number>([5, 2, 8, 1]);
    expect(queue.poll()).toBe(1);
    expect(queue.size).toBe(3);
  });

  // fast-check found it with seed -1520927003. The sift-down compared the children with a copy of
  // the child that it had moved up, not with the element that sinks.
  it("keeps the heap order after a poll that sinks an element two levels", () => {
    const queue = priorityQueue<number>();
    queue.add(0);
    queue.offer(0);
    queue.add(1);
    queue.add(0);
    queue.offer(1);
    queue.offer(1);
    expect([queue.poll(), queue.poll(), queue.poll()]).toEqual([0, 0, 0]);
    expect(queue.validate()).toBe(true);
  });

  it("clone has its own heap, its comparator and its equality", () => {
    const queue = priorityQueue<number>({ compare: (a, b) => b - a, eq: (a, b) => a % 10 === b % 10 });
    queue.addAll([3, 9, 1]);
    const copy = queue.clone();
    expect([copy.poll(), copy.contains(11), copy.comparator === queue.compare]).toEqual([9, true, true]);
    expect([queue.size, copy.size]).toEqual([3, 2]);
    expect(String(priorityQueue([2]))).toBe("PriorityQueue[2]");
  });

  it("validate finds a heap that is out of order, at a left child and at a right child", () => {
    const [left, right] = [priorityQueue([1, 2, 3]), priorityQueue([1, 2, 3])];
    (left as unknown as { _heap: number[] })._heap[1] = 0;
    (right as unknown as { _heap: number[] })._heap[2] = 0;
    expect([left.validate(), right.validate()]).toEqual([false, false]);
  });

  it("polls in sorted order for many random inputs", async () => {
    await fc.assert(
      fc.property(fc.array(fc.integer({ min: -5, max: 5 }), { maxLength: 60 }), (values) => {
        const queue = priorityQueue<number>();
        for (const v of values) queue.offer(v);
        const out: number[] = [];
        while (!queue.isEmpty) out.push(queue.poll());
        expect(out).toEqual([...values].sort((a, b) => a - b));
      }),
      { numRuns: 300 },
    );
  });
});

describe("the array of ArrayDeque", () => {
  it("has a power of two as its capacity, and doubles when it is full", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 0, max: 100 }), (initialCapacity) => {
        const { capacity } = arrayDeque<number>({ initialCapacity });
        expect(Math.log2(capacity) % 1).toBe(0);
        expect(capacity).toBeGreaterThanOrEqual(Math.max(8, initialCapacity));
        expect(capacity).toBeLessThan(Math.max(9, 2 * initialCapacity));
      }),
    );
    const deque = arrayDeque<number>({ initialCapacity: 8 });
    deque.addAll([1, 2, 3, 4, 5, 6, 7]);
    expect(deque.capacity).toBe(8);
    deque.add(8);
    expect(deque.capacity).toBe(16);
    expect(String(arrayDeque([1, 2]))).toBe("ArrayDeque[1, 2]");
  });

  it("keeps no reference to a removed element", () => {
    const slots = (deque: unknown): unknown[] => [...(deque as { _elements: unknown[] })._elements].filter((x) => x !== undefined);
    const deque = arrayDeque([1, 2, 3, 4, 5, 6, 7]);
    deque.pollFirst();
    deque.pollLast();
    deque.remove(3);
    deque.remove(5);
    expect(slots(deque).sort()).toEqual([2, 4, 6]);
    deque.clear();
    expect(slots(deque)).toEqual([]);
  });

  it("compares with its own equality", () => {
    const deque = arrayDeque<number>({ eq: (a, b) => a % 10 === b % 10 });
    deque.addAll([1, 2, 11, 3]);
    expect(deque.retainAll([21, 33])).toBe(true);
    expect(deque.toArray()).toEqual([1, 11, 3]);
    expect(deque.contains(13)).toBe(true);
    expect(deque.removeAll([31])).toBe(true);
    expect(deque.toArray()).toEqual([3]);
  });
});
