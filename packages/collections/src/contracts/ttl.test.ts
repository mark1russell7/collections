/**
 * The laws of the TTL layer (C10): ttlMap over each base map, against a model with a clock.
 *
 * The laws:
 * - An entry that is set at the time `t` is live while the time is less than `t + ttl`. A `set` starts its time again.
 * - Each read (`get`, `has`, `getOrUndefined`, `size`, `isEmpty`, the iteration) shows only the live entries.
 * - The layer calls `onExpire` one time for each entry that expires, in the order of expiry. It does not call it for
 *   an entry that `delete`, `clear` or a new `set` removes before its expiry.
 * - These laws do not change with the interval of the background check.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fc from "fast-check";
import { hashMap } from "../impl/hash-map.js";
import { hashSet } from "../impl/hash-set.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import { treeMap } from "../impl/tree-map.js";
import { TTLCache, ttlCache, ttlCollection, ttlMap } from "../behaviors/ttl.js";
import type { MapLike } from "../interfaces/map.js";
import { runModel, step, type Step } from "./model.js";

const TTL = 10;

type Expiry = [key: number, value: string, createdAt: number];
type S = { sut: MapLike<number, string> & { readonly dispose: () => void }; expired: Expiry[] };
interface Live {
  readonly value: string;
  readonly createdAt: number;
}
/** The model: the entries with the time of their `set`, and the expiries in their order. */
interface M {
  readonly map: Map<number, Live>;
  readonly expired: Expiry[];
}

/**
 * This function removes each expired entry of the model and records it.
 * It sorts by the time of expiry. The sort is stable, so entries with one time keep the order of their `set`.
 */
function expire(m: M): void {
  const now = Date.now();
  const gone = [...m.map].filter(([, e]) => now >= e.createdAt + TTL).sort(([, a], [, b]) => a.createdAt - b.createdAt);
  for (const [k, e] of gone) {
    m.map.delete(k);
    m.expired.push([k, e.value, e.createdAt]);
  }
}

/** This function makes a step that first removes the expired entries of the model. */
function op(label: string, run: (s: S, m: M) => void): Step<S, M> {
  return step<S, M>(label, (s, m) => {
    expire(m);
    run(s, m);
  });
}

const letter = fc.constantFrom("a", "b", "c");
const key = fc.integer({ min: -4, max: 4 });

const steps: fc.Arbitrary<Step<S, M>> = fc.oneof(
  { arbitrary: fc.integer({ min: 0, max: TTL + 2 }).map((ms) => step<S, M>(`advance(${ms})`, () => void vi.advanceTimersByTime(ms))), weight: 3 },
  fc.tuple(key, letter).map(([k, v]) =>
    op(`set(${k}, ${v})`, ({ sut }, m) => {
      expect(sut.set(k, v)).toBe(m.map.get(k)?.value);
      // A new set starts the time of the key again, and the key goes to the end of the order of expiry
      m.map.delete(k);
      m.map.set(k, { value: v, createdAt: Date.now() });
    }),
  ),
  fc.tuple(key, letter).map(([k, v]) =>
    op(`setIfAbsent(${k}, ${v})`, ({ sut }, m) => {
      const old = m.map.get(k);
      expect(sut.setIfAbsent(k, v)).toBe(old?.value ?? v);
      if (old === undefined) m.map.set(k, { value: v, createdAt: Date.now() });
    }),
  ),
  key.map((k) =>
    op(`get(${k})`, ({ sut }, m) => {
      const live = m.map.get(k);
      if (live === undefined) return expect(() => sut.get(k)).toThrow();
      expect(sut.get(k)).toBe(live.value);
    }),
  ),
  key.map((k) => op(`has(${k})`, ({ sut }, m) => expect(sut.has(k)).toBe(m.map.has(k)))),
  key.map((k) => op(`getOrUndefined(${k})`, ({ sut }, m) => expect(sut.getOrUndefined(k)).toBe(m.map.get(k)?.value))),
  key.map((k) =>
    op(`delete(${k})`, ({ sut }, m) => {
      expect(sut.delete(k)).toBe(m.map.get(k)?.value);
      m.map.delete(k);
    }),
  ),
  fc.constant(op("size", ({ sut }, m) => expect(sut.size).toBe(m.map.size))),
  fc.constant(op("isEmpty", ({ sut }, m) => expect(sut.isEmpty).toBe(m.map.size === 0))),
  fc.constant(op("clear()", ({ sut }, m) => (sut.clear(), m.map.clear()))),
);

function check({ sut, expired }: S, m: M): void {
  // The iteration is a read: it removes the expired entries of the layer first
  const actual = [...sut].map((e) => [e.key, e.value] as [number, string]).sort(([a], [b]) => a - b);
  expire(m);
  expect(actual).toEqual([...m.map].map(([k, e]) => [k, e.value]).sort(([a], [b]) => (a as number) - (b as number)));
  expect(expired).toEqual(m.expired);
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

for (const [name, base] of [
  ["HashMap", () => hashMap<number, string>()],
  ["LinkedHashMap", () => linkedHashMap<number, string>()],
  ["TreeMap", () => treeMap<number, string>()],
] as const) {
  describe(`ttlMap over ${name}`, () => {
    // An interval of 1 sweeps at each time, 4 between the expiries, and 1000 never in a sequence
    it.each([1, 4, 1000])("follows the laws of expiry with a check interval of %i", async (checkInterval) => {
      await runModel<S, M>({
        create: () => {
          const expired: Expiry[] = [];
          const sut = ttlMap<number, string>({
            ttl: TTL,
            checkInterval,
            onExpire: ({ key: k, value: v, createdAt }) => void expired.push([k, v, createdAt]),
          })(base() as MapLike<number, string>);
          return { sut: { sut, expired }, model: { map: new Map(), expired: [] } };
        },
        steps,
        check,
        dispose: ({ sut }) => sut.dispose(),
        maxSteps: 60,
        numRuns: 60,
      });
    });
  });
}

describe("the iteration of ttlMap", () => {
  // HashMap throws when it changes while an iterator runs. A read in the loop removes the expired entries.
  it.each([
    ["for of", (m: MapLike<number, string>, body: () => void) => { for (const _ of m) body(); }],
    ["keys", (m: MapLike<number, string>, body: () => void) => { for (const _ of m.keys()) body(); }],
    ["forEach", (m: MapLike<number, string>, body: () => void) => m.forEach(() => body())],
  ])("gives the entries that are live at its start, also when an entry expires in the loop (%s)", (_, loop) => {
    const map = ttlMap<number, string>({ ttl: TTL, checkInterval: 1 })(hashMap<number, string>());
    map.set(1, "a");
    vi.advanceTimersByTime(5);
    map.set(2, "b");
    let seen = 0;
    loop(map, () => {
      seen++;
      if (seen === 1) vi.advanceTimersByTime(5); // 1 expires in the first pass: the interval and the read remove it
      map.getOrUndefined(2);
    });
    expect(seen).toBe(2);
    expect([...map.keys()]).toEqual([2]);
    map.dispose();
  });
});

/** This function gives a cache and a set with a TTL, each with its expiries. */
function ttlStructures(checkInterval: number) {
  const expired: [string, string, number][] = [];
  const cache = ttlCache<number, string>(TTL, { checkInterval, onExpire: (k, v) => void expired.push(["cache", `${k}${v}`, Date.now()]) });
  const set = ttlCollection<number>({
    ttl: TTL,
    checkInterval,
    onExpire: ({ element, createdAt, expiredAt }) => void expired.push(["set", `${element}`, expiredAt - createdAt]),
  })(hashSet<number>());
  return { cache, set, expired };
}

describe("TTLCache (C10)", () => {
  it("follows a model of the entries with their times, with a time-to-live for one entry and touch", async () => {
    type Cache = ReturnType<typeof ttlCache<number, string>>;
    type Model = Map<number, { value: string; end: number }>;
    const live = (m: Model): Model => {
      for (const [k, e] of [...m]) if (Date.now() >= e.end) m.delete(k);
      return m;
    };
    const ttl = fc.option(fc.integer({ min: 1, max: 20 }), { nil: undefined });
    const cacheSteps: fc.Arbitrary<Step<Cache, Model>> = fc.oneof(
      fc.integer({ min: 0, max: TTL }).map((ms) => step<Cache, Model>(`advance(${ms})`, () => void vi.advanceTimersByTime(ms))),
      fc.tuple(key, letter, ttl).map(([k, v, own]) =>
        step<Cache, Model>(`set(${k}, ${v}, ${own})`, (s, m) => {
          s.set(k, v, own);
          m.set(k, { value: v, end: Date.now() + (own ?? TTL) });
        }),
      ),
      fc.tuple(key, ttl).map(([k, own]) =>
        step<Cache, Model>(`touch(${k}, ${own})`, (s, m) => {
          const entry = live(m).get(k);
          expect(s.touch(k, own)).toBe(entry !== undefined);
          if (entry) entry.end = Date.now() + (own ?? TTL);
        }),
      ),
      key.map((k) =>
        step<Cache, Model>(`read(${k})`, (s, m) => {
          const entry = live(m).get(k);
          expect(s.getTTL(k)).toBe(entry && entry.end - Date.now());
          expect(s.has(k)).toBe(entry !== undefined);
          expect(s.get(k)).toBe(entry?.value);
        }),
      ),
      key.map((k) => step<Cache, Model>(`delete(${k})`, (s, m) => (s.cleanup(), expect(s.delete(k)).toBe(live(m).delete(k))))),
      fc.constant(step<Cache, Model>("clear()", (s, m) => (s.clear(), m.clear()))),
    );
    for (const checkInterval of [1, 1000]) {
      await runModel<Cache, Model>({
        create: () => ({ sut: ttlCache<number, string>(TTL, { checkInterval }), model: new Map() }),
        steps: cacheSteps,
        check: (s, m) => {
          const entries = [...live(m)].map(([k, e]): [number, string] => [k, e.value]);
          expect([...s.entries()]).toEqual(entries);
          expect([...s.keys()]).toEqual(entries.map(([k]) => k));
          expect([...s.values()]).toEqual(entries.map(([, v]) => v));
          expect(s.size).toBe(entries.length);
        },
        dispose: (s) => s.dispose(),
        maxSteps: 50,
        numRuns: 60,
      });
    }
  });

  it("calls onExpire one time for an entry, at a read and at the check", () => {
    const { cache, expired } = ttlStructures(1000);
    cache.set(1, "a");
    cache.set(2, "b", 5);
    vi.advanceTimersByTime(5);
    expect([cache.get(2), cache.get(2)]).toEqual([undefined, undefined]);
    vi.advanceTimersByTime(1000);
    expect(expired.map(([, entry]) => entry)).toEqual(["2b", "1a"]);
    cache.dispose();
    expect(vi.getTimerCount()).toBe(1); // the timer of the set
  });

  it("has a check each second by default, and dispose stops it", () => {
    const seen: number[] = [];
    const cache = new TTLCache<number, string>(TTL, undefined, (k) => void seen.push(k));
    cache.set(1, "a");
    vi.advanceTimersByTime(999);
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual([1]);
    cache.dispose();
    cache.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("ttlCollection (C10)", () => {
  it("removes each element after its time, and not an element that left before", () => {
    const { cache, set, expired } = ttlStructures(1);
    cache.dispose();
    expect([set.add(1), set.add(2), set.add(3)]).toEqual([true, true, true]);
    vi.advanceTimersByTime(4);
    expect(set.add(1)).toBe(false); // the element is present, so its time does not start again
    expect([set.remove(2), set.remove(2)]).toEqual([true, false]);
    vi.advanceTimersByTime(5);
    expect(set.toArray().sort()).toEqual([1, 3]);
    vi.advanceTimersByTime(1);
    expect(set.size).toBe(0);
    expect(expired).toEqual([["set", "1", TTL], ["set", "3", TTL]]);
    set.add(4);
    set.clear();
    vi.advanceTimersByTime(TTL);
    expect(expired).toHaveLength(2);
    set.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
