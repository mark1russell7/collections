/** The operations of the Deque and the PriorityQueue contracts as steps against a JavaScript array. */

import * as fc from "fast-check";
import { expect } from "vitest";
import type { priorityQueue } from "../impl/priority-queue.js";
import type { Deque, PriorityQueue } from "../interfaces/queue.js";
import { readAll, smallInt, step, type Step } from "./model.js";

type D = Deque<number>;
type M = number[];

/** The operations of a Deque, with their results. */
export const dequeSteps: fc.Arbitrary<Step<D, M>> = fc.oneof(
  smallInt.map((x) => step<D, M>(`addFirst(${x})`, (s, m) => (s.addFirst(x), m.unshift(x)))),
  smallInt.map((x) => step<D, M>(`addLast(${x})`, (s, m) => (s.addLast(x), m.push(x)))),
  smallInt.map((x) => step<D, M>(`offerFirst(${x})`, (s, m) => (expect(s.offerFirst(x)).toBe(true), m.unshift(x)))),
  smallInt.map((x) => step<D, M>(`offer(${x})`, (s, m) => (expect(s.offer(x)).toBe(true), m.push(x)))),
  smallInt.map((x) => step<D, M>(`offerLast(${x})`, (s, m) => (expect(s.offerLast(x)).toBe(true), m.push(x)))),
  smallInt.map((x) => step<D, M>(`add(${x})`, (s, m) => (expect(s.add(x)).toBe(true), m.push(x)))),
  smallInt.map((x) => step<D, M>(`enqueue(${x})`, (s, m) => (expect(s.enqueue(x)).toBe(true), m.push(x)))),
  fc.constant(step<D, M>("pollOrUndefined()", (s, m) => expect(s.pollOrUndefined()).toBe(m.shift()))),
  fc.constant(
    step<D, M>("dequeue()", (s, m) => {
      if (m.length === 0) return expect(() => s.dequeue()).toThrow();
      expect(s.dequeue()).toBe(m.shift());
    }),
  ),
  smallInt.map((x) => step<D, M>(`push(${x})`, (s, m) => (s.push(x), m.push(x)))),
  fc.constant(
    step<D, M>("removeFirst()", (s, m) => {
      if (m.length === 0) return expect(() => s.removeFirst()).toThrow();
      expect(s.removeFirst()).toBe(m.shift());
    }),
  ),
  fc.constant(
    step<D, M>("removeLast()", (s, m) => {
      if (m.length === 0) return expect(() => s.removeLast()).toThrow();
      expect(s.removeLast()).toBe(m.pop());
    }),
  ),
  fc.constant(step<D, M>("pollFirst()", (s, m) => expect(s.pollFirst()).toBe(m.shift()))),
  fc.constant(step<D, M>("pollLast()", (s, m) => expect(s.pollLast()).toBe(m.pop()))),
  fc.constant(
    step<D, M>("poll()", (s, m) => {
      if (m.length === 0) return expect(() => s.poll()).toThrow();
      expect(s.poll()).toBe(m.shift());
    }),
  ),
  fc.constant(
    step<D, M>("pop()", (s, m) => {
      if (m.length === 0) return expect(() => s.pop()).toThrow();
      expect(s.pop()).toBe(m.pop());
    }),
  ),
  smallInt.map((x) =>
    step<D, M>(`remove(${x})`, (s, m) => {
      const index = m.indexOf(x);
      expect(s.remove(x)).toBe(index >= 0);
      if (index >= 0) m.splice(index, 1);
    }),
  ),
  fc.array(smallInt, { maxLength: 8 }).map((xs) =>
    step<D, M>(`addAll(${xs})`, (s, m) => {
      expect(s.addAll(xs)).toBe(xs.length > 0);
      m.push(...xs);
    }),
  ),
  fc.array(smallInt, { maxLength: 8 }).map((xs) =>
    step<D, M>(`removeAll(${xs})`, (s, m) => {
      const kept = m.filter((x) => !xs.includes(x));
      expect(s.removeAll(xs)).toBe(kept.length !== m.length);
      m.splice(0, m.length, ...kept);
    }),
  ),
  fc.array(smallInt, { maxLength: 20 }).map((xs) =>
    step<D, M>(`retainAll(${xs})`, (s, m) => {
      const kept = m.filter((x) => xs.includes(x));
      expect(s.retainAll(xs)).toBe(kept.length !== m.length);
      m.splice(0, m.length, ...kept);
    }),
  ),
  fc.constant(step<D, M>("clear()", (s, m) => (s.clear(), m.splice(0)))),
  // Many elements at once, so the array grows (and wraps) often
  fc.tuple(fc.array(smallInt, { minLength: 5, maxLength: 20 }), fc.boolean()).map(([xs, first]) =>
    step<D, M>(`add${first ? "First" : "Last"} x${xs.length}`, (s, m) => {
      for (const x of xs) {
        if (first) (s.addFirst(x), m.unshift(x));
        else (s.addLast(x), m.push(x));
      }
    }),
  ),
);

/** This function compares each read of the deque with the model. */
export function checkDeque(s: D, m: M): void {
  expect(s.size).toBe(m.length);
  expect(s.isEmpty).toBe(m.length === 0);
  expect(s.toArray()).toEqual(m);
  expect(readAll(s, m.length)).toEqual(m);
  expect(s.peekFirstOrUndefined()).toBe(m[0]);
  expect(s.peekLastOrUndefined()).toBe(m[m.length - 1]);
  expect(s.peekOrUndefined()).toBe(m[0]);
  if (m.length === 0) {
    expect(() => s.peekFirst()).toThrow();
    expect(() => s.peekLast()).toThrow();
    expect(() => s.peek()).toThrow();
  } else {
    expect(s.peekFirst()).toBe(m[0]);
    expect(s.peek()).toBe(m[0]);
    expect(s.peekLast()).toBe(m[m.length - 1]);
  }
  for (const x of [-1, 0, 3]) expect(s.contains(x)).toBe(m.includes(x));
  expect(s.containsAll(m)).toBe(true);
  expect(s.containsAll([...m, 1000])).toBe(false);
  const visited: [number, number][] = [];
  s.forEach((x, i) => visited.push([x, i]));
  expect(visited).toEqual(m.map((x, i) => [x, i]));
}

type Q = PriorityQueue<number>;
/** The reads of the class that the interface does not have. */
type Heap = ReturnType<typeof priorityQueue<number>>;

/** The operations of a PriorityQueue, with their results. */
export const priorityQueueSteps: fc.Arbitrary<Step<Q, M>> = fc.oneof(
  smallInt.map((x) => step<Q, M>(`offer(${x})`, (s, m) => (expect(s.offer(x)).toBe(true), m.push(x)))),
  smallInt.map((x) => step<Q, M>(`add(${x})`, (s, m) => (expect(s.add(x)).toBe(true), m.push(x)))),
  smallInt.map((x) => step<Q, M>(`enqueue(${x})`, (s, m) => (expect(s.enqueue(x)).toBe(true), m.push(x)))),
  fc.constant(
    step<Q, M>("dequeue()", (s, m) => {
      if (m.length === 0) return expect(() => s.dequeue()).toThrow();
      m.sort((a, b) => a - b);
      expect(s.dequeue()).toBe(m.shift());
    }),
  ),
  fc.constant(
    step<Q, M>("poll()", (s, m) => {
      if (m.length === 0) return expect(() => s.poll()).toThrow();
      m.sort((a, b) => a - b);
      expect(s.poll()).toBe(m.shift());
    }),
  ),
  fc.constant(
    step<Q, M>("pollOrUndefined()", (s, m) => {
      m.sort((a, b) => a - b);
      expect(s.pollOrUndefined()).toBe(m.shift());
    }),
  ),
  smallInt.map((x) =>
    step<Q, M>(`remove(${x})`, (s, m) => {
      const index = m.indexOf(x);
      expect(s.remove(x)).toBe(index >= 0);
      if (index >= 0) m.splice(index, 1);
    }),
  ),
  fc.array(smallInt, { maxLength: 8 }).map((xs) =>
    step<Q, M>(`addAll(${xs})`, (s, m) => {
      expect(s.addAll(xs)).toBe(xs.length > 0);
      m.push(...xs);
    }),
  ),
  fc.array(smallInt, { maxLength: 8 }).map((xs) =>
    step<Q, M>(`removeAll(${xs})`, (s, m) => {
      const kept = m.filter((x) => !xs.includes(x));
      expect(s.removeAll(xs)).toBe(kept.length !== m.length);
      m.splice(0, m.length, ...kept);
    }),
  ),
  fc.array(smallInt, { maxLength: 20 }).map((xs) =>
    step<Q, M>(`retainAll(${xs})`, (s, m) => {
      const kept = m.filter((x) => xs.includes(x));
      expect(s.retainAll(xs)).toBe(kept.length !== m.length);
      m.splice(0, m.length, ...kept);
    }),
  ),
  fc.constant(step<Q, M>("clear()", (s, m) => (s.clear(), m.splice(0)))),
);

/** This function compares each read of the priority queue with the model, whatever the order of the model is. */
export function checkPriorityQueue(s: Q, m: M): void {
  const sorted = [...m].sort((a, b) => a - b);
  expect(s.size).toBe(m.length);
  expect(s.isEmpty).toBe(m.length === 0);
  expect(s.peekOrUndefined()).toBe(sorted[0]);
  if (m.length === 0) expect(() => s.peek()).toThrow();
  else expect(s.peek()).toBe(sorted[0]);
  expect([...s.toArray()].sort((a, b) => a - b)).toEqual(sorted);
  for (const x of [-1, 0, 3]) expect(s.contains(x)).toBe(m.includes(x));
  expect(s.containsAll(m)).toBe(true);
  expect(s.containsAll([...m, 1000])).toBe(false);
  // The heap order holds after each step, and a sorted read does not change the queue
  const queue = s as Heap;
  expect(queue.validate()).toBe(true);
  expect(queue.toSortedArray()).toEqual(sorted);
  expect(readAll(queue, m.length)).toEqual(queue.toArray());
  const visited: [number, number][] = [];
  queue.forEach((x, i) => visited.push([x, i]));
  expect(visited).toEqual(queue.toArray().map((x, i) => [x, i]));
}
