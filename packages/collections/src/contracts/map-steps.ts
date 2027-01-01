/**
 * The steps of the MapLike contract: each operation runs on a map of the package and on a JavaScript Map.
 * The structures and the stacks of layers over them follow the same steps (C10, `structures.test.ts`).
 */

import * as fc from "fast-check";
import { expect } from "vitest";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import type { MapLike } from "../interfaces/map.js";
import { readAll, smallInt, step, type Step } from "./model.js";

type S = MapLike<number, string>;
type M = Map<number, string>;

const value = fc.constantFrom("a", "b", "c", "d");

/** The operations of a MapLike, with their results. */
export const mapSteps: fc.Arbitrary<Step<S, M>> = fc.oneof(
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`set(${k}, ${v})`, (s, m) => {
      expect(s.set(k, v)).toBe(m.get(k));
      m.set(k, v);
    }),
  ),
  // Many keys at once: the table resizes often
  fc.array(fc.tuple(fc.integer({ min: -200, max: 200 }), value), { minLength: 5, maxLength: 30 }).map((entries) =>
    step<S, M>(`set x${entries.length}`, (s, m) => {
      for (const [k, v] of entries) {
        expect(s.set(k, v)).toBe(m.get(k));
        m.set(k, v);
      }
    }),
  ),
  smallInt.map((k) =>
    step<S, M>(`delete(${k})`, (s, m) => {
      expect(s.delete(k)).toBe(m.get(k));
      m.delete(k);
    }),
  ),
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`setIfAbsent(${k}, ${v})`, (s, m) => {
      const expected = m.has(k) ? m.get(k) : v;
      if (!m.has(k)) m.set(k, v);
      expect(s.setIfAbsent(k, v)).toBe(expected);
    }),
  ),
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`replace(${k}, ${v})`, (s, m) => {
      const old = m.get(k);
      expect(s.replace(k, v)).toBe(old);
      if (m.has(k)) m.set(k, v);
    }),
  ),
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`deleteEntry(${k}, ${v})`, (s, m) => {
      const match = m.get(k) === v;
      expect(s.deleteEntry(k, v)).toBe(match);
      if (match) m.delete(k);
    }),
  ),
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`merge(${k}, ${v})`, (s, m) => {
      const old = m.get(k);
      const next = old === undefined ? v : old + v;
      expect(s.merge(k, v, (a, b) => a + b)).toBe(next);
      m.set(k, next);
    }),
  ),
  smallInt.map((k) =>
    step<S, M>(`computeIfPresent(${k})`, (s, m) => {
      const old = m.get(k);
      // A remapping to undefined deletes the entry
      const next = old === undefined || old.length > 2 ? undefined : old + "!";
      expect(s.computeIfPresent(k, (_key, v) => (v.length > 2 ? undefined : v + "!"))).toBe(next);
      if (next === undefined) m.delete(k);
      else m.set(k, next);
    }),
  ),
  fc.tuple(smallInt, value, value).map(([k, v, w]) =>
    step<S, M>(`replaceEntry(${k}, ${v}, ${w})`, (s, m) => {
      const match = m.get(k) === v;
      expect(s.replaceEntry(k, v, w)).toBe(match);
      if (match) m.set(k, w);
    }),
  ),
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`computeIfAbsent(${k}, ${v})`, (s, m) => {
      const calls: number[] = [];
      const present = m.has(k);
      if (!present) m.set(k, v);
      expect(s.computeIfAbsent(k, (key) => (calls.push(key), v))).toBe(m.get(k));
      // The function runs one time for an absent key, and not for a present key
      expect(calls).toEqual(present ? [] : [k]);
    }),
  ),
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`compute(${k}, ${v})`, (s, m) => {
      const old = m.get(k);
      const next = old === v ? undefined : (old ?? "") + v;
      const seen: [number, string | undefined][] = [];
      expect(s.compute(k, (key, current) => (seen.push([key, current]), next))).toBe(next);
      expect(seen).toEqual([[k, old]]);
      if (next === undefined) m.delete(k);
      else m.set(k, next);
    }),
  ),
  fc.tuple(smallInt, value).map(([k, v]) =>
    step<S, M>(`merge(${k}, ${v}) to undefined`, (s, m) => {
      const next = m.has(k) ? undefined : v;
      expect(s.merge(k, v, () => undefined)).toBe(next);
      if (next === undefined) m.delete(k);
      else m.set(k, next);
    }),
  ),
  // The entries come as an array and as another map
  fc.tuple(fc.array(fc.tuple(smallInt, value), { maxLength: 6 }), fc.boolean()).map(([entries, asMap]) =>
    step<S, M>(`putAll(${entries.length}, ${asMap ? "a map" : "an array"})`, (s, m) => {
      if (asMap) {
        const other = linkedHashMap<number, string>(entries);
        s.putAll(other);
        for (const { key, value: v } of other) m.set(key, v);
      } else {
        s.putAll(entries.map(([key, v]) => ({ key, value: v })));
        for (const [key, v] of entries) m.set(key, v);
      }
    }),
  ),
  fc.constant(step<S, M>("clear()", (s, m) => (s.clear(), m.clear()))),
);

/** This function compares each read of the map with the model. */
export function checkEntries(s: S, m: M, order: "insertion" | "sorted" | "any"): void {
  expect(s.size).toBe(m.size);
  expect(s.isEmpty).toBe(m.size === 0);
  let expected = [...m.entries()];
  if (order === "sorted") expected = expected.sort(([a], [b]) => a - b);
  const actual = readAll(s.entries(), m.size).map((entry) => [entry.key, entry.value] as [number, string]);
  if (order === "any") {
    expect(actual.sort(([a], [b]) => a - b)).toEqual(expected.sort(([a], [b]) => a - b));
  } else {
    expect(actual).toEqual(expected);
  }
  // Each way to iterate gives the same entries in the same order
  const read = readAll(s.entries(), m.size);
  expect(readAll(s, m.size)).toEqual(read);
  expect(readAll(s.keys(), m.size)).toEqual(read.map((entry) => entry.key));
  expect(readAll(s.values(), m.size)).toEqual(read.map((entry) => entry.value));
  const visited: unknown[] = [];
  s.forEach((v, k) => visited.push({ key: k, value: v }));
  expect(visited).toEqual(read);
  for (const v of ["a", "b!", "none"]) expect(s.containsValue(v)).toBe([...m.values()].includes(v));
  for (const k of [-3, 0, 5, 19, 150]) {
    expect(s.has(k)).toBe(m.has(k));
    expect(s.getOrUndefined(k)).toBe(m.get(k));
    expect(s.getOrDefault(k, "default")).toBe(m.get(k) ?? "default");
    if (m.has(k)) expect(s.get(k)).toBe(m.get(k));
    else expect(() => s.get(k)).toThrow();
  }
}
