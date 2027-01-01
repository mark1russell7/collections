/**
 * The operations of the List contract as steps against a JavaScript array.
 *
 * The rule of the library: push/pop work at the end and shift/unshift at the front, as on a
 * JavaScript array. An operation that needs an element throws on an empty list, and an index
 * outside the list throws a RangeError.
 */

import * as fc from "fast-check";
import { expect } from "vitest";
import type { List } from "../interfaces/list.js";
import { readAll, smallInt, step, type Step } from "./model.js";

type S = List<number>;
type M = number[];

/** The operations of a List, with their results. */
export const listSteps: fc.Arbitrary<Step<S, M>> = fc.oneof(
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
  fc.tuple(fc.nat(), fc.nat()).map(([a, b]) =>
    step<S, M>(`subList(${a}, ${b})`, (s, m) => {
      const from = a % (m.length + 1);
      const to = from + (b % (m.length - from + 1));
      expect([...s.subList(from, to)]).toEqual(m.slice(from, to));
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

/** This function compares each read of the list with the model. */
export function checkList(s: S, m: M): void {
  expect(s.size).toBe(m.length);
  expect(s.isEmpty).toBe(m.length === 0);
  expect(s.toArray()).toEqual(m);
  expect(readAll(s, m.length)).toEqual(m);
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
