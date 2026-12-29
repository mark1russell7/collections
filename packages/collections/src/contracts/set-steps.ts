/** The operations of the Set contract as steps against a JavaScript Set. */

import * as fc from "fast-check";
import { expect } from "vitest";
import type { Set as SetLike } from "../interfaces/set.js";
import { readAll, smallInt, step, type Step } from "./model.js";

type S = SetLike<number>;
type M = Set<number>;

/** The operations of a Set, with their results. */
export const setSteps: fc.Arbitrary<Step<S, M>> = fc.oneof(
  smallInt.map((x) =>
    step<S, M>(`add(${x})`, (s, m) => {
      expect(s.add(x)).toBe(!m.has(x));
      m.add(x);
    }),
  ),
  smallInt.map((x) =>
    step<S, M>(`remove(${x})`, (s, m) => {
      expect(s.remove(x)).toBe(m.has(x));
      m.delete(x);
    }),
  ),
  fc.array(fc.integer({ min: -100, max: 100 }), { maxLength: 30 }).map((xs) =>
    step<S, M>(`addAll x${xs.length}`, (s, m) => {
      const changed = xs.some((x) => !m.has(x));
      expect(s.addAll(xs)).toBe(changed);
      for (const x of xs) m.add(x);
    }),
  ),
  fc.array(smallInt, { maxLength: 8 }).map((xs) =>
    step<S, M>(`removeAll(${xs})`, (s, m) => {
      const changed = xs.some((x) => m.has(x));
      expect(s.removeAll(xs)).toBe(changed);
      for (const x of xs) m.delete(x);
    }),
  ),
  fc.array(smallInt, { maxLength: 12 }).map((xs) =>
    step<S, M>(`retainAll(${xs})`, (s, m) => {
      const kept = [...m].filter((x) => xs.includes(x));
      expect(s.retainAll(xs)).toBe(kept.length !== m.size);
      m.clear();
      for (const x of kept) m.add(x);
    }),
  ),
  fc.constant(step<S, M>("clear()", (s, m) => (s.clear(), m.clear()))),
);

/** This function compares each read of the set with the model. The elements of a sorted set come in their order. */
export function checkSet(s: S, m: M, sorted: boolean): void {
  expect(s.size).toBe(m.size);
  expect(s.isEmpty).toBe(m.size === 0);
  const expected = [...m].sort((a, b) => a - b);
  const actual = s.toArray();
  expect(sorted ? actual : [...actual].sort((a, b) => a - b)).toEqual(expected);
  expect(readAll(s, m.size)).toEqual(actual);
  for (const x of [-5, 0, 3, 50]) expect(s.contains(x)).toBe(m.has(x));
  expect(s.containsAll([...m])).toBe(true);
  expect(s.containsAll([...m, 1000])).toBe(false);
  const visited: [number, number][] = [];
  s.forEach((x, i) => visited.push([x, i]));
  expect(visited).toEqual(actual.map((x, i) => [x, i]));
}
