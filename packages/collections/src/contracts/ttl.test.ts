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

import { queryObjects } from "node:v8";
import { fakeClock } from "@mark1russell7/algebra/clock";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fc from "fast-check";
import { hashMap } from "../impl/hash-map.js";
import { hashSet } from "../impl/hash-set.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import { treeMap } from "../impl/tree-map.js";
import { lruCache, lruMap } from "../behaviors/lru.js";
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

/** The entries of the plain map: each one with the times of its set and of its end. */
type Plain = Map<number, { value: number; createdAt: number; end: number }>;
type Gone = [key: number, value: number, createdAt?: number];

/** One of the two maps with a time limit, with the reads that the model compares. A cache and a layer do not have the same methods. */
interface Timed {
  readonly set: (key: number, value: number, own: number | undefined) => void;
  readonly get: (key: number) => number | undefined;
  readonly remove: (key: number) => unknown;
  readonly entries: () => [number, number][];
  readonly size: () => number;
  readonly clear: () => void;
  readonly dispose: () => void;
}
interface World {
  readonly clock: ReturnType<typeof fakeClock>;
  readonly timed: Timed;
  readonly model: Plain;
  readonly gone: Gone[];
  readonly expected: Gone[];
}

const LIMIT = 100;
const never = 2 ** 30;

/** The maps, each with the rules of its model: does a set move the key to the end, and does each access remove all old entries? */
const TIMED = {
  ttlMap: {
    layer: true,
    make: (clock: World["clock"], gone: Gone[]): Timed => {
      const map = ttlMap<number, number>({ ttl: LIMIT, checkInterval: never, clock, onExpire: ({ key: k, value, createdAt }) => void gone.push([k, value, createdAt]) })(
        linkedHashMap<number, number>(),
      );
      return {
        set: (k, value) => void map.set(k, value),
        get: (k) => map.getOrUndefined(k),
        remove: (k) => map.delete(k) !== undefined,
        entries: () => [...map].map((e): [number, number] => [e.key, e.value]),
        size: () => map.size,
        clear: () => map.clear(),
        dispose: () => map.dispose(),
      };
    },
  },
  TTLCache: {
    layer: false,
    make: (clock: World["clock"], gone: Gone[]): Timed => {
      const cache = ttlCache<number, number>(LIMIT, { checkInterval: never, clock, onExpire: (k, value) => void gone.push([k, value]) });
      return {
        set: (k, value, own) => cache.set(k, value, own),
        get: (k) => cache.get(k),
        remove: (k) => cache.delete(k),
        entries: () => [...cache.entries()],
        size: () => cache.size,
        clear: () => cache.clear(),
        dispose: () => cache.dispose(),
      };
    },
  },
} as const;

describe.each(Object.keys(TIMED) as (keyof typeof TIMED)[])("%s against a plain map with a clock", (name) => {
  const { layer, make } = TIMED[name];
  const end = ({ model, expected }: World, k: number): void => {
    const { value, createdAt } = model.get(k)!;
    model.delete(k);
    expected.push(layer ? [k, value, createdAt] : [k, value]);
  };
  /** The plain map reads each entry. It gives the ended entries in the order of the map. */
  const endAll = (world: World): void => {
    for (const [k, entry] of [...world.model]) if (world.clock.now() >= entry.end) end(world, k);
  };
  const set = (world: World, k: number, value: number, own?: number): void => {
    const { clock, model, timed } = world;
    if (layer) {
      endAll(world);
      model.delete(k);
    }
    const now = clock.now();
    model.set(k, { value, createdAt: now, end: now + ((layer ? undefined : own) ?? LIMIT) });
    timed.set(k, value, own);
  };

  const anyKey = fc.integer({ min: 0, max: 299 });
  type Action = (world: World, turn: number) => void;
  const moves: fc.Arbitrary<Action> = fc.oneof(
    { weight: 6, arbitrary: fc.integer({ min: 0, max: 3 }).map((ms): Action => ({ clock }) => clock.tick(ms)) },
    // The time goes to the end of an entry, and a set of the same key comes at that moment
    {
      weight: 1,
      arbitrary: fc.tuple(anyKey, fc.boolean()).map(([k, exact]): Action => (world, turn) => {
        const entry = [...world.model].find(([x, e]) => x >= k && e.end > world.clock.now());
        if (entry === undefined) return;
        world.clock.tick(entry[1].end - world.clock.now() - (exact ? 0 : 1));
        set(world, entry[0], turn);
      }),
    },
  );
  const actions: fc.Arbitrary<Action> = fc.oneof(
    { weight: 6, arbitrary: fc.tuple(anyKey, fc.option(fc.integer({ min: 1, max: 2 * LIMIT }), { nil: undefined })).map(([k, own]): Action => (world, turn) => set(world, k, turn, own)) },
    // These entries end in the same tick
    { weight: 2, arbitrary: anyKey.map((k): Action => (world, turn) => { for (let i = 0; i < 12; i++) set(world, (k + 7 * i) % 300, turn); }) },
    {
      weight: 6,
      arbitrary: anyKey.map((k): Action => (world) => {
        if (layer) endAll(world);
        expect(world.timed.remove(k)).toBe(world.model.delete(k));
      }),
    },
    {
      weight: 3,
      arbitrary: anyKey.map((k): Action => (world, turn) => {
        if (layer) endAll(world);
        const had = world.model.delete(k);
        expect(world.timed.remove(k)).toBe(had);
        set(world, k, turn);
      }),
    },
    {
      weight: 4,
      arbitrary: anyKey.map((k): Action => (world) => {
        const entry = world.model.get(k);
        if (layer) endAll(world);
        else if (entry !== undefined && world.clock.now() >= entry.end) end(world, k);
        expect(world.timed.get(k)).toBe(world.model.get(k)?.value);
      }),
    },
  );
  const rare: fc.Arbitrary<Action> = fc.constant((world) => {
    // Each access to the layer removes the ended entries first
    if (layer) endAll(world);
    world.timed.clear();
    world.model.clear();
  });

  it.each([
    ["moves", 1202, fc.oneof({ weight: 300, arbitrary: actions }, { weight: 100, arbitrary: moves }, { weight: 1, arbitrary: rare })],
    ["does not move", 1203, fc.oneof({ weight: 300, arbitrary: actions }, { weight: 1, arbitrary: rare })],
  ])("agrees in 1,000 steps when the clock %s", async (_, seed, step1) => {
    let largest = 0;
    let ended = 0;
    await fc.assert(
      fc.property(fc.array(step1, { minLength: 1_000, maxLength: 1_000 }), (sequence) => {
        const clock = fakeClock();
        const gone: Gone[] = [];
        const world: World = { clock, timed: make(clock, gone), model: new Map(), gone, expected: [] };
        sequence.forEach((action, turn) => {
          action(world, turn);
          expect(gone).toHaveLength(world.expected.length);
          if (turn % 10 !== 0 && turn !== sequence.length - 1) return;
          endAll(world);
          expect(world.timed.size()).toBe(world.model.size);
          const entries = world.timed.entries();
          const inOrder = [...world.model].map(([k, { value }]): [number, number] => [k, value]);
          // The base map of the layer keeps the place of a key at a new set, so the order of the model is not its order
          const sorted = (list: [number, number][]): [number, number][] => (layer ? list.sort(([a], [b]) => a - b) : list);
          expect(sorted(entries)).toEqual(sorted(inOrder));
          largest = Math.max(largest, entries.length);
        });
        expect(gone).toEqual(world.expected);
        ended += gone.length;
        world.timed.dispose();
        expect(clock.pending).toBe(0);
      }),
      { seed, numRuns: 20 },
    );
    // A small map keeps no mark of a deleted key, so the test needs many entries at one time
    expect(largest).toBeGreaterThan(64);
    expect(ended > 1_000).toBe(seed === 1202);
  }, 60_000);
});

describe("the memory after 1,000,000 sets and deletes", () => {
  class HeldKey {
    readonly held = true;
  }
  class HeldValue {
    readonly held = true;
  }
  const LIVE = 100;
  /** The largest count of deleted keys that a map keeps: one for each 16 live entries. Their values leave at once. */
  const MARKS = Math.floor(LIVE / 16);

  it.each([
    ["ttlMap", () => ttlMap<HeldKey, HeldValue>({ ttl: LIMIT, checkInterval: never, clock: fakeClock() })(hashMap<HeldKey, HeldValue>({ hash: hashOfHeld }))],
    ["TTLCache", () => ttlCache<HeldKey, HeldValue>(LIMIT, { checkInterval: never, clock: fakeClock() })],
    ["lruMap", () => lruMap<HeldKey, HeldValue>({ capacity: 2 * LIVE, clock: fakeClock() })(hashMap<HeldKey, HeldValue>({ hash: hashOfHeld }))],
    ["LRUCache", () => lruCache<HeldKey, HeldValue>(2 * LIVE)],
  ] as const)("%s holds only its live entries, and at most one deleted key for each 16 of them", (_, make) => {
    const count = (): number[] => [queryObjects(HeldKey, { format: "count" }), queryObjects(HeldValue, { format: "count" })];
    const before = count();
    const map: { set(key: HeldKey, value: HeldValue): unknown; delete(key: HeldKey): unknown; readonly size: number; dispose?(): void } = make();
    // The oldest key leaves first, and each tenth new key has its delete and its set again
    const keys: HeldKey[] = [];
    for (let i = 0; i < 1_000_000; i++) {
      const added = new HeldKey();
      map.set(added, new HeldValue());
      if (i % 10 === 0) {
        map.delete(added);
        map.set(added, new HeldValue());
      }
      const oldest = keys[i % LIVE];
      if (oldest !== undefined) map.delete(oldest);
      keys[i % LIVE] = added;
    }
    keys.length = 0;
    expect(map.size).toBe(LIVE);
    const [heldKeys, heldValues] = count().map((objects, i) => objects - before[i]!);
    expect(heldValues).toBe(LIVE);
    expect(heldKeys).toBeGreaterThanOrEqual(LIVE);
    expect(heldKeys).toBeLessThanOrEqual(LIVE + MARKS);
    map.dispose?.();
  }, 60_000);

  /** The hash map of the package reads the fields of a key for its hash, and all these keys have the same fields. */
  const hashes = new WeakMap<HeldKey, number>();
  let nextHash = 0;
  function hashOfHeld(key: HeldKey): number {
    let hash = hashes.get(key);
    if (hash === undefined) hashes.set(key, (hash = nextHash++));
    return hash;
  }
});
