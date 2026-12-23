/**
 * The List contract: ArrayList and LinkedList against a JavaScript array.
 *
 * The rule of the library: push/pop work at the end and shift/unshift at the front, as on a
 * JavaScript array. An operation that needs an element throws on an empty list, and an index
 * outside the list throws a RangeError.
 */

import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { arrayList } from "../impl/array-list.js";
import { linkedList } from "../impl/linked-list.js";
import type { List } from "../interfaces/list.js";
import { runModel, smallInt, step, type Step } from "./model.js";

type S = List<number>;
type M = number[];

const steps: fc.Arbitrary<Step<S, M>> = fc.oneof(
  smallInt.map((x) => step<S, M>(`add(${x})`, (s, m) => expect(s.add(x)).toBe(m.push(x) > 0))),
  smallInt.map((x) => step<S, M>(`push(${x})`, (s, m) => (s.push(x), m.push(x)))),
  smallInt.map((x) => step<S, M>(`unshift(${x})`, (s, m) => (s.unshift(x), m.unshift(x)))),
  fc.tuple(fc.nat(), smallInt).map(([i, x]) =>
    step<S, M>(`insert(${i}, ${x})`, (s, m) => {
      const index = i % (m.length + 1);
      s.insert(index, x);
      m.splice(index, 0, x);
    }),
  ),
  fc.tuple(fc.nat(), smallInt).map(([i, x]) =>
    step<S, M>(`set(${i}, ${x})`, (s, m) => {
      if (m.length === 0) return expect(() => s.set(0, x)).toThrow(RangeError);
      const index = i % m.length;
      expect(s.set(index, x)).toBe(m[index]);
      m[index] = x;
    }),
  ),
  fc.nat().map((i) =>
    step<S, M>(`removeAt(${i})`, (s, m) => {
      if (m.length === 0) return expect(() => s.removeAt(0)).toThrow(RangeError);
      const index = i % m.length;
      expect(s.removeAt(index)).toBe(m.splice(index, 1)[0]);
    }),
  ),
  smallInt.map((x) =>
    step<S, M>(`remove(${x})`, (s, m) => {
      const index = m.indexOf(x);
      expect(s.remove(x)).toBe(index >= 0);
      if (index >= 0) m.splice(index, 1);
    }),
  ),
  fc.constant(
    step<S, M>("pop()", (s, m) => {
      if (m.length === 0) return expect(() => s.pop()).toThrow();
      expect(s.pop()).toBe(m.pop());
    }),
  ),
  fc.constant(
    step<S, M>("shift()", (s, m) => {
      if (m.length === 0) return expect(() => s.shift()).toThrow();
      expect(s.shift()).toBe(m.shift());
    }),
  ),
  fc.tuple(fc.nat(), fc.nat()).map(([a, b]) =>
    step<S, M>(`removeRange(${a}, ${b})`, (s, m) => {
      const from = a % (m.length + 1);
      const to = from + (b % (m.length - from + 1));
      s.removeRange(from, to);
      m.splice(from, to - from);
    }),
  ),
  fc.constant(step<S, M>("sort()", (s, m) => (s.sort((a, b) => a - b), m.sort((a, b) => a - b)))),
  fc.constant(step<S, M>("reverse()", (s, m) => (s.reverse(), m.reverse()))),
  fc.array(smallInt, { maxLength: 5 }).map((xs) =>
    step<S, M>(`addAll(${xs})`, (s, m) => {
      expect(s.addAll(xs)).toBe(xs.length > 0);
      m.push(...xs);
    }),
  ),
  fc.array(smallInt, { maxLength: 5 }).map((xs) =>
    step<S, M>(`removeAll(${xs})`, (s, m) => {
      const kept = m.filter((x) => !xs.includes(x));
      expect(s.removeAll(xs)).toBe(kept.length !== m.length);
      m.splice(0, m.length, ...kept);
    }),
  ),
  fc.array(smallInt, { maxLength: 8 }).map((xs) =>
    step<S, M>(`retainAll(${xs})`, (s, m) => {
      const kept = m.filter((x) => xs.includes(x));
      expect(s.retainAll(xs)).toBe(kept.length !== m.length);
      m.splice(0, m.length, ...kept);
    }),
  ),
  fc.tuple(fc.nat(), fc.array(smallInt, { maxLength: 6 }), fc.boolean()).map(([i, xs, asSet]) =>
    step<S, M>(`insertAll(${i}, ${xs}, ${asSet ? "a set" : "an array"})`, (s, m) => {
      const index = i % (m.length + 1);
      const elements = asSet ? [...new Set(xs)] : xs;
      expect(s.insertAll(index, asSet ? new Set(xs) : xs)).toBe(elements.length > 0);
      m.splice(index, 0, ...elements);
    }),
  ),
  fc.constant(step<S, M>("clear()", (s, m) => (s.clear(), m.splice(0)))),
);

function check(s: S, m: M): void {
  expect(s.size).toBe(m.length);
  expect(s.isEmpty).toBe(m.length === 0);
  expect(s.toArray()).toEqual(m);
  expect([...s]).toEqual(m);
  // One assertion for all the reads keeps the time of the model test below half of its limit.
  expect(m.map((_, i) => s.get(i))).toEqual(m);
  if (m.length > 0) {
    expect(s.first()).toBe(m[0]);
    expect(s.last()).toBe(m[m.length - 1]);
  } else {
    expect(() => s.first()).toThrow();
    expect(() => s.last()).toThrow();
  }
  expect(() => s.get(m.length)).toThrow(RangeError);
  expect(() => s.get(-1)).toThrow(RangeError);
  // One assertion for all the searches too, for the same reason: under coverage each assertion is slow
  const searches = [-1, 0, 1, 7].flatMap((x) => [0, 2, m.length].map((from) => [x, from] as const));
  const found = (list: Pick<S, "indexOf" | "lastIndexOf">) =>
    searches.map(([x, from]) => [x, from, list.indexOf(x), list.lastIndexOf(x), list.indexOf(x, from), list.lastIndexOf(x, from)]);
  expect(found(s)).toEqual(found(m));
  expect([-1, 0, 1, 7].map((x) => s.contains(x))).toEqual([-1, 0, 1, 7].map((x) => m.includes(x)));
  expect(s.containsAll(m)).toBe(true);
  expect(s.containsAll([...m, 1000])).toBe(false);
  const visited: [number, number][] = [];
  s.forEach((x, i) => visited.push([x, i]));
  expect(visited).toEqual(m.map((x, i) => [x, i]));
}

for (const [name, create] of [
  ["ArrayList", () => arrayList<number>()],
  ["LinkedList", () => linkedList<number>()],
] as const) {
  describe(`${name} follows the List contract`, () => {
    it("matches a JavaScript array for random operation sequences", () => {
      runModel<S, M>({ create: () => ({ sut: create(), model: [] }), steps, check });
    });

    it("throws a RangeError for an index that is not a whole number in the list, and does not change", () => {
      const bad = fc.oneof(fc.constantFrom(Number.NaN, Infinity, -Infinity, -1, 0.5, 1.5, 4), fc.double().filter((x) => !Number.isInteger(x)));
      fc.assert(
        fc.property(bad, (index) => {
          const list = create();
          list.addAll([10, 20, 30]);
          for (const call of [
            () => list.get(index),
            () => list.set(index, 1),
            () => list.insert(index, 1),
            () => list.insertAll(index, [1]),
            () => list.removeAt(index),
            () => list.removeRange(index, 3),
            () => list.removeRange(0, index),
            () => list.subList(index, 3),
            () => list.subList(0, index),
          ]) {
            expect(call).toThrow(RangeError);
          }
          expect(list.toArray()).toEqual([10, 20, 30]);
        }),
      );
    });

    it("compares with its own equality", () => {
      const list = (name === "ArrayList" ? arrayList : linkedList)<number>({ eq: (a, b) => a % 10 === b % 10 });
      list.addAll([1, 2, 11, 3]);
      expect(list.lastIndexOf(21)).toBe(2);
      expect(list.subList(0, 2).contains(12)).toBe(true);
      expect(list.retainAll([21, 33])).toBe(true);
      expect(list.toArray()).toEqual([1, 11, 3]);
      expect(list.removeAll([31])).toBe(true);
      expect(list.toArray()).toEqual([3]);
    });

    it("subList gives a copy of a range, not a view (D1)", () => {
      const list = create();
      list.addAll([0, 1, 2, 3, 4, 5]);
      const part = list.subList(1, 4);
      expect(part.toArray()).toEqual([1, 2, 3]);
      part.set(0, 9);
      list.set(2, 8);
      expect(list.toArray()).toEqual([0, 1, 8, 3, 4, 5]);
      expect(part.toArray()).toEqual([9, 2, 3]);
      expect(() => list.subList(4, 1)).toThrow(RangeError);
    });
  });
}

describe("the capacity of ArrayList", () => {
  it("grows before the array is full, and trimToSize gives the memory back", () => {
    const list = arrayList<number>({ initialCapacity: 2 });
    expect(list.capacity).toBe(2);
    list.addAll([1, 2]);
    expect(list.capacity).toBe(2);
    list.add(3);
    expect(list.capacity).toBe(4);
    list.ensureCapacity(100);
    expect(list.capacity).toBe(100);
    list.ensureCapacity(1);
    expect(list.capacity).toBe(100);
    list.trimToSize();
    expect(list.capacity).toBe(3);
    expect(list.toArray()).toEqual([1, 2, 3]);
    list.push(4);
    expect(list.toArray()).toEqual([1, 2, 3, 4]);
  });

  it("keeps no reference to a removed element", () => {
    const slots = (list: unknown): unknown[] => [...(list as { _array: unknown[] })._array].filter((x) => x !== undefined);
    const list = arrayList([1, 2, 3, 4, 5, 6, 7, 8]);
    list.removeAt(0);
    list.pop();
    list.removeRange(0, 2);
    list.removeAll([4]);
    list.retainAll([5, 6]);
    expect(slots(list)).toEqual([5, 6]);
    list.clear();
    expect(slots(list)).toEqual([]);
  });
});
