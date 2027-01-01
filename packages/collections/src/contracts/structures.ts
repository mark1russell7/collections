/**
 * The register of the laws. Each structure and each layer of this package has one line here, with the contract
 * that it follows. A contract has the operations of an interface as random steps, a plain model of the language (an
 * array, a Set or a Map) and a check of each read. `structures.test.ts` runs each line. It fails when an exported
 * structure or layer has no line.
 */

import { fakeClock } from "@mark1russell7/algebra/clock";
import * as fc from "fast-check";
import { expect } from "vitest";
import { asyncQueue, type AsyncQueue } from "../async/async-queue.js";
import { bounded, boundedDeque, boundedList, boundedMap, boundedQueue } from "../behaviors/bounded.js";
import { evented, eventedDeque, eventedList, eventedMap, eventedQueue } from "../behaviors/evented.js";
import { lruCache, lruMap, type LRUCache } from "../behaviors/lru.js";
import { readonly, readonlyCollection, readonlyList, readonlyMap, readonlyQueue } from "../behaviors/readonly.js";
import { safeDeque, safeList, safeMap, safeQueue } from "../behaviors/safe.js";
import {
  readWriteLock,
  synchronized,
  synchronizedCollection,
  synchronizedList,
  synchronizedMap,
  synchronizedSet,
} from "../behaviors/synchronized.js";
import { ttlCache, ttlCollection, ttlMap, type TTLCache } from "../behaviors/ttl.js";
import type { Middleware } from "../core/middleware.js";
import { arrayDeque } from "../impl/array-deque.js";
import { arrayList } from "../impl/array-list.js";
import { hashMap } from "../impl/hash-map.js";
import { hashSet } from "../impl/hash-set.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import { linkedList } from "../impl/linked-list.js";
import { priorityQueue } from "../impl/priority-queue.js";
import { summaryTree, summaryTreeFaults, type SummaryTree } from "../impl/summary-tree.js";
import { treeMap } from "../impl/tree-map.js";
import { treeSet } from "../impl/tree-set.js";
import type { List } from "../interfaces/list.js";
import type { MapLike } from "../interfaces/map.js";
import type { Deque, PriorityQueue } from "../interfaces/queue.js";
import type { Set as SetLike } from "../interfaces/set.js";
import { checkList, listSteps } from "./list-steps.js";
import { checkEntries, mapSteps } from "./map-steps.js";
import { asyncStep, readAll, smallInt, step, type AsyncStep, type Step } from "./model.js";
import {
  arrayDequeOwn,
  arrayListOwn,
  hashMapOwn,
  hashSetOwn,
  linkedHashMapOwn,
  linkedListOwn,
  priorityQueueOwn,
  treeMapOwn,
  treeSetOwn,
  type Own,
} from "./own-steps.js";
import { checkDeque, checkPriorityQueue, dequeSteps, priorityQueueSteps } from "./queue-steps.js";
import { checkSet, setSteps } from "./set-steps.js";

/** The kind of a structure. A layer names the kinds that it goes on. */
export type Kind = "list" | "set" | "deque" | "heap" | "map" | "cache" | "timed cache" | "tree" | "async queue";

/** The contract of an interface: its operations as steps, its plain model and the check of each read. */
export interface Contract<S, M> {
  readonly kind: Kind;
  readonly model: () => M;
  readonly steps: fc.Arbitrary<Step<S, M> | AsyncStep<S, M>>;
  readonly check: (sut: S, model: M) => void;
}

/** One line of the register: a structure and the contract that it follows. */
export interface Structure {
  readonly name: string;
  readonly create: () => object;
  readonly contract: Contract<any, any>;
  /** The laws of the methods that the class has and its interface does not. */
  readonly own: Own<any, any>;
}

/** One line of the register: a layer and the kinds of its base. */
export interface Layer {
  readonly name: string;
  readonly make: () => Middleware<any, any>;
  readonly kinds: readonly Kind[];
}

/** A limit that no test reaches. */
const LIMIT = 1_000_000;

/** The kinds that are a `Collection`. */
const COLLECTIONS = ["list", "set", "deque", "heap"] as const satisfies readonly Kind[];

const lists: Contract<List<number>, number[]> = { kind: "list", model: () => [], steps: listSteps, check: checkList };

const sets = (sorted: boolean): Contract<SetLike<number>, Set<number>> => ({
  kind: "set",
  model: () => new Set(),
  steps: setSteps,
  check: (s, m) => checkSet(s, m, sorted),
});

const deques: Contract<Deque<number>, number[]> = { kind: "deque", model: () => [], steps: dequeSteps, check: checkDeque };

const heaps: Contract<PriorityQueue<number>, number[]> = {
  kind: "heap",
  model: () => [],
  steps: priorityQueueSteps,
  check: checkPriorityQueue,
};

const maps = (order: "insertion" | "sorted" | "any"): Contract<MapLike<number, string>, Map<number, string>> => ({
  kind: "map",
  model: () => new Map(),
  steps: mapSteps,
  check: (s, m) => checkEntries(s, m, order),
});

/** The operations that the caches share. A cache below its limits is a map. */
interface Cache {
  readonly size: number;
  get(key: number): number | undefined;
  set(key: number, value: number): void;
  has(key: number): boolean;
  delete(key: number): boolean;
  clear(): void;
  keys(): Iterable<number>;
  entries(): Iterable<[number, number]>;
}

const byKey = ([a]: [number, number], [b]: [number, number]): number => a - b;

const caches: Contract<Cache, Map<number, number>> = {
  kind: "cache",
  model: () => new Map(),
  steps: fc.oneof(
    { weight: 3, arbitrary: fc.tuple(smallInt, smallInt).map(([k, v]) => step<Cache, Map<number, number>>(`set(${k}, ${v})`, (s, m) => (s.set(k, v), m.set(k, v)))) },
    { weight: 2, arbitrary: smallInt.map((k) => step<Cache, Map<number, number>>(`delete(${k})`, (s, m) => expect(s.delete(k)).toBe(m.delete(k)))) },
    { weight: 1, arbitrary: smallInt.map((k) => step<Cache, Map<number, number>>(`get(${k})`, (s, m) => expect(s.get(k)).toBe(m.get(k)))) },
    { weight: 1, arbitrary: fc.constant(step<Cache, Map<number, number>>("clear()", (s, m) => (s.clear(), m.clear()))) },
  ),
  check: (s, m) => {
    expect(s.size).toBe(m.size);
    // The order of a cache is the order of the uses. The tests of each cache have its law.
    expect(readAll(s.entries(), m.size).sort(byKey)).toEqual([...m].sort(byKey));
    expect(readAll(s.keys(), m.size).sort((a, b) => a - b)).toEqual([...m.keys()].sort((a, b) => a - b));
    for (const k of [-3, 0, 5]) expect(s.has(k)).toBe(m.has(k));
  },
};

/** The bounds of an LRU cache. With no size bound, the size of each value is 0. */
interface Bounds {
  readonly capacity?: number;
  readonly max?: number;
  readonly sizeOf?: (value: number) => number;
}

/** The model of an LRU cache: a native map with the least recent entry first. A set evicts from the start until the entry fits. */
class RecentMap extends Map<number, number> {
  private readonly bounds: Bounds;

  constructor(bounds: Bounds) {
    super();
    this.bounds = bounds;
  }

  get total(): number {
    const { sizeOf = () => 0 } = this.bounds;
    return [...this.values()].reduce((sum, value) => sum + sizeOf(value), 0);
  }

  get isFull(): boolean {
    const { capacity = Infinity, max = Infinity } = this.bounds;
    return this.size >= capacity || this.total >= max;
  }

  override get(key: number): number | undefined {
    const value = super.get(key);
    if (this.delete(key)) super.set(key, value!);
    return value;
  }

  override set(key: number, value: number): this {
    const { capacity = Infinity, max = Infinity, sizeOf = () => 0 } = this.bounds;
    this.delete(key);
    if (sizeOf(value) > max) return this;
    for (const oldest of [...this.keys()]) if (this.size >= capacity || this.total + sizeOf(value) > max) this.delete(oldest);
    return super.set(key, value);
  }
}

const recentCaches = (bounds: Bounds): Contract<Cache, RecentMap> => ({ ...caches, model: () => new RecentMap(bounds) }) as Contract<Cache, RecentMap>;

/** The steps and the reads that only the LRU cache has. */
const lruCacheOwn: Own<LRUCache<number, number>, RecentMap> = {
  steps: smallInt.map((k) =>
    step<LRUCache<number, number>, RecentMap>(`deleteWhere(the key is above ${k})`, (s, m) => {
      const gone = [...m.keys()].filter((key) => key > k);
      expect(s.deleteWhere((_value, key) => key > k)).toBe(gone.length);
      for (const key of gone) m.delete(key);
    }),
  ),
  check: (s, m) => {
    expect([s.totalSize, s.isFull]).toEqual([m.total, m.isFull]);
    expect([...s.keys()], "the most recent key first").toEqual([...m.keys()].reverse());
  },
};

/** A TTL cache and its clock. The time moves only in a step. */
interface TimedCache {
  readonly cache: TTLCache<number, string>;
  readonly clock: ReturnType<typeof fakeClock>;
}

/** The entries of a TTL cache with the times of their ends. */
type TimedEntries = Map<number, { value: string; end: number }>;

/** The time to live of an entry with no time of its own. */
const TTL = 10;

/** This function removes the entries of the model whose time is over. */
const live = ({ clock }: TimedCache, m: TimedEntries): TimedEntries => {
  for (const [k, entry] of [...m]) if (clock.now() >= entry.end) m.delete(k);
  return m;
};

const timedStep = (label: string, run: (s: TimedCache, m: TimedEntries) => void): Step<TimedCache, TimedEntries> => step(label, run);
const timedKey = fc.integer({ min: -4, max: 4 });
/** The time to live of one entry, or `undefined` for the time of the cache. */
const ownTtl = fc.option(fc.integer({ min: 1, max: 20 }), { nil: undefined });

/** A cache whose entries end: each read agrees with the entries and the times of the model. */
const timedCaches: Contract<TimedCache, TimedEntries> = {
  kind: "timed cache",
  model: () => new Map(),
  steps: fc.oneof(
    { weight: 4, arbitrary: fc.integer({ min: 0, max: TTL }).map((ms) => timedStep(`the time moves by ${ms}`, (s) => s.clock.tick(ms))) },
    {
      weight: 4,
      arbitrary: fc.tuple(timedKey, fc.constantFrom("a", "b", "c"), ownTtl).map(([k, value, ttl]) =>
        timedStep(`set(${k}, ${value}, ${ttl})`, (s, m) => {
          s.cache.set(k, value, ttl);
          m.set(k, { value, end: s.clock.now() + (ttl ?? TTL) });
        }),
      ),
    },
    {
      weight: 4,
      arbitrary: fc.tuple(timedKey, ownTtl).map(([k, ttl]) =>
        timedStep(`touch(${k}, ${ttl})`, (s, m) => {
          const entry = live(s, m).get(k);
          expect(s.cache.touch(k, ttl)).toBe(entry !== undefined);
          if (entry) entry.end = s.clock.now() + (ttl ?? TTL);
        }),
      ),
    },
    {
      weight: 4,
      arbitrary: timedKey.map((k) =>
        timedStep(`read(${k})`, (s, m) => {
          const entry = live(s, m).get(k);
          expect(s.cache.getTTL(k)).toBe(entry && entry.end - s.clock.now());
          expect(s.cache.has(k)).toBe(entry !== undefined);
          expect(s.cache.get(k)).toBe(entry?.value);
        }),
      ),
    },
    {
      weight: 4,
      // A delete can find an entry whose time is over, so the cleanup comes first
      arbitrary: timedKey.map((k) =>
        timedStep(`delete(${k})`, (s, m) => {
          s.cache.cleanup();
          expect(s.cache.delete(k)).toBe(live(s, m).delete(k));
        }),
      ),
    },
    { weight: 2, arbitrary: fc.constant(timedStep("clear()", (s, m) => (s.cache.clear(), m.clear()))) },
    {
      weight: 1,
      // The check in the background ends, and each read still knows the time
      arbitrary: fc.constant(
        timedStep("dispose()", (s) => {
          s.cache.dispose();
          expect(s.clock.pending).toBe(0);
        }),
      ),
    },
  ),
  check: (s, m) => {
    const entries = [...live(s, m)].map(([k, { value }]): [number, string] => [k, value]);
    expect([...s.cache.entries()]).toEqual(entries);
    expect([...s.cache.keys()]).toEqual(entries.map(([k]) => k));
    expect([...s.cache.values()]).toEqual(entries.map(([, value]) => value));
    expect(s.cache.size).toBe(entries.length);
  },
};

/** The leaves are letters, and the summary is their text. An error in the order of the leaves changes the summary. */
type Text = SummaryTree<string, string>;
const textTree = (): { tree: Text } => ({
  tree: summaryTree<string, string>({ monoid: { empty: "", combine: (a, b) => a + b }, measure: (leaf) => leaf }),
});
const letters = fc.array(fc.constantFrom("a", "b", "c", "d"), { maxLength: 40 });

/** A summary tree does not change. A step puts the new tree in the place of the old tree, and tests that the old one is the same. */
const treeStep = (label: string, next: (tree: Text, model: string[]) => Text, change: (model: string[]) => void): Step<{ tree: Text }, string[]> =>
  step(label, (s, m) => {
    const before = s.tree;
    const leaves = [...m];
    s.tree = next(before, m);
    expect(before.toArray()).toEqual(leaves);
    change(m);
  });

const trees: Contract<{ tree: Text }, string[]> = {
  kind: "tree",
  model: () => [],
  steps: fc.oneof(
    letters.map((xs) => treeStep(`append x${xs.length}`, (t) => t.append(...xs), (m) => void m.push(...xs))),
    letters.map((xs) => treeStep(`prepend x${xs.length}`, (t) => t.prepend(...xs), (m) => void m.unshift(...xs))),
    letters.map((xs) => treeStep(`concat x${xs.length}`, (t) => t.concat(xs), (m) => void m.push(...xs))),
    fc.tuple(fc.nat(60), fc.nat(30), letters).map(([at, count, xs]) =>
      treeStep(`splice(${at}, ${count}, x${xs.length})`, (t) => t.splice(at, count, xs), (m) => void m.splice(at, count, ...xs)),
    ),
    fc.tuple(fc.nat(60), letters).map(([at, xs]) =>
      treeStep(`insert(${at}, x${xs.length})`, (t) => t.insert(at, xs), (m) => void m.splice(at, 0, ...xs)),
    ),
    fc.tuple(fc.nat(60), fc.nat(10)).map(([at, count]) =>
      treeStep(`remove(${at}, ${at + count})`, (t) => t.remove(at, at + count), (m) => void m.splice(at, count)),
    ),
    fc.tuple(fc.nat(60), fc.constantFrom("a", "b", "c", "d")).map(([at, leaf]) =>
      treeStep(`set(${at}, ${leaf})`, (t, m) => (at < m.length ? t.set(at, leaf) : t), (m) => void (at < m.length && (m[at] = leaf))),
    ),
    // A leaf is one letter, so the length of a prefix is the count of its leaves
    fc.nat(60).map((at) =>
      step<{ tree: Text }, string[]>(`the parts and the searches at ${at}`, ({ tree }, m) => {
        const leavesOf = (parts: readonly Text[]): string[][] => parts.map((part) => part.toArray());
        const halves = [m.slice(0, at), m.slice(at)];
        expect(leavesOf(tree.splitAt(at))).toEqual(halves);
        expect(leavesOf(tree.split((prefix) => prefix.length > at))).toEqual(halves);
        const found = at < m.length ? { index: at, leaf: m[at] } : undefined;
        const [before, through] = [m.slice(0, at).join(""), m.slice(0, at + 1).join("")];
        expect(tree.search((prefix) => prefix.length > at)).toEqual(found && { ...found, before, through });
        expect(tree.locate((text) => text.length, at)).toEqual(found && { ...found, offset: 0 });
      }),
    ),
    fc.nat(60).map((at) => treeStep(`split and join at ${at}`, (t) => t.slice(0, at).concat(t.slice(at)), () => undefined)),
  ),
  check: ({ tree }, m) => {
    expect(tree.size).toBe(m.length);
    expect(tree.isEmpty).toBe(m.length === 0);
    expect(tree.toArray()).toEqual(m);
    expect(readAll(tree, m.length)).toEqual(m);
    expect(tree.summary).toBe(m.join(""));
    expect(tree.spec.measure("a")).toBe("a");
    // An AVL tree: the height is at least that of a full tree, and at most 1.45 log2(size + 2)
    expect(tree.height).toBeGreaterThanOrEqual(Math.ceil(Math.log2(m.length + 1)));
    expect(tree.height).toBeLessThanOrEqual(1.45 * Math.log2(m.length + 2));
    const middle = m.length >> 1;
    expect(tree.at(middle)).toBe(m[middle]);
    expect(tree.summaryOf(1, middle)).toBe(m.slice(1, middle).join(""));
    expect(summaryTreeFaults(tree.record, (a, b) => a === b)).toEqual([]);
  },
};

const CAPACITY = 3;

const queueStep = (label: string, run: (s: AsyncQueue<number>, m: number[]) => void | Promise<void>): AsyncStep<AsyncQueue<number>, number[]> => asyncStep(label, run);

const asyncQueues: Contract<AsyncQueue<number>, number[]> = {
  kind: "async queue",
  model: () => [],
  steps: fc.oneof(
    smallInt.map((x) =>
      asyncStep<AsyncQueue<number>, number[]>(`tryPut(${x})`, (s, m) => {
        const fits = m.length < CAPACITY;
        expect(s.tryPut(x)).toBe(fits);
        if (fits) m.push(x);
      }),
    ),
    fc.constant(asyncStep<AsyncQueue<number>, number[]>("tryTake()", (s, m) => expect(s.tryTake()).toBe(m.shift()))),
    // A put into a full queue waits for a take. Its element comes after the elements of the queue.
    smallInt.map((x) =>
      asyncStep<AsyncQueue<number>, number[]>(`put(${x})`, async (s, m) => {
        const isFull = m.length === CAPACITY;
        let isIn = false;
        const put = s.put(x).then(() => void (isIn = true));
        m.push(x);
        if (isFull) {
          await Promise.resolve();
          expect([isIn, s.getStats().waitingPutters]).toEqual([false, 1]);
          expect(await s.take()).toBe(m.shift());
        }
        await put;
      }),
    ),
    // A take from an empty queue waits for a put
    smallInt.map((x) =>
      asyncStep<AsyncQueue<number>, number[]>(`take(), and put(${x}) when the queue is empty`, async (s, m) => {
        const taken = s.take();
        if (m.length === 0) {
          m.push(x);
          await s.put(x);
        }
        expect(await taken).toBe(m.shift());
      }),
    ),
    // A peek of an empty queue waits for a put, and the element stays
    smallInt.map((x) =>
      queueStep(`peek(), and tryPut(${x}) when the queue is empty`, async (s, m) => {
        const seen = s.peek();
        if (m.length === 0) {
          m.push(x);
          s.tryPut(x);
        }
        expect(await seen).toBe(m[0]);
      }),
    ),
    fc.boolean().map((stays) =>
      queueStep(`waitTake() that ${stays ? "stays" : "leaves"}`, (s, m) => {
        const got: number[] = [];
        const hasElement = m.length > 0;
        const leave = s.waitTake((x) => void got.push(x), (error) => expect.unreachable(error.message));
        if (hasElement) expect([got, leave()]).toEqual([[m.shift()], false]);
        else if (!stays) expect([leave(), leave(), s.getStats().waitingTakers]).toEqual([true, false, 0]);
        else expect([s.tryPut(7), got, leave()]).toEqual([true, [7], false]);
      }),
    ),
    fc.constant(
      queueStep("the first element of the async iterator", async (s, m) => {
        if (m.length > 0) expect(await s[Symbol.asyncIterator]().next()).toEqual({ value: m.shift(), done: false });
      }),
    ),
    fc.constant(asyncStep<AsyncQueue<number>, number[]>("drain()", (s, m) => expect(s.drain()).toEqual(m.splice(0)))),
  ),
  check: (s, m) => {
    expect([s.size, s.isEmpty, s.isFull, s.remainingCapacity]).toEqual([m.length, m.length === 0, m.length === CAPACITY, CAPACITY - m.length]);
    expect(s.tryPeek()).toBe(m[0]);
    checkQueueTexts(s, m, false);
  },
};

/** The state in `getStats` and in the text agrees with each read. */
function checkQueueTexts(s: AsyncQueue<number>, m: readonly number[], isClosed: boolean): void {
  const { size, isEmpty, isFull, remainingCapacity } = s;
  expect(s.isClosed).toBe(isClosed);
  expect(s.getStats()).toEqual({ size, isEmpty, isFull, isClosed, remainingCapacity, capacity: CAPACITY, waitingPutters: 0, waitingTakers: 0 });
  expect(s.toString()).toBe(`AsyncQueue[size=${m.length}, capacity=${CAPACITY}, closed=${isClosed}]`);
}

/** The elements of a queue at its close. */
const AT_CLOSE = [1, 2];

const closedQueue = (): AsyncQueue<number> => {
  const queue = asyncQueue<number>({ capacity: CAPACITY });
  for (const x of AT_CLOSE) queue.tryPut(x);
  queue.close();
  return queue;
};

/** A closed queue takes no element, and it gives the elements that it has. */
const closedQueues: Contract<AsyncQueue<number>, number[]> = {
  kind: "async queue",
  model: () => [...AT_CLOSE],
  steps: fc.oneof(
    smallInt.map((x) =>
      queueStep(`tryPut(${x}) and put(${x})`, async (s) => {
        expect(s.tryPut(x)).toBe(false);
        await expect(s.put(x)).rejects.toThrow("closed");
      }),
    ),
    fc.constantFrom("take" as const, "peek" as const).map((read) =>
      queueStep(`${read}()`, async (s, m) => {
        if (m.length === 0) return expect(s[read]()).rejects.toThrow("closed");
        expect(await s[read]()).toBe(read === "take" ? m.shift() : m[0]);
      }),
    ),
    fc.constant(
      queueStep("waitTake()", (s, m) => {
        const seen: unknown[] = [];
        const leave = s.waitTake((x) => void seen.push(x), () => void seen.push("closed"));
        expect(seen).toEqual([m.shift() ?? "closed"]);
        expect(leave()).toBe(false);
      }),
    ),
    fc.constant(
      queueStep("the async iterator gives the rest", async (s, m) => {
        const rest: number[] = [];
        for await (const x of s) rest.push(x);
        expect(rest).toEqual(m.splice(0));
      }),
    ),
    fc.constant(queueStep("tryTake()", (s, m) => expect(s.tryTake()).toBe(m.shift()))),
  ),
  check: (s, m) => {
    expect([s.size, s.isEmpty, s.tryPeek()]).toEqual([m.length, m.length === 0, m[0]]);
    checkQueueTexts(s, m, true);
  },
};

/** A counterexample of `fast-check` shows the name of a line, not its functions. */
const named = (name: string): { readonly name: string } => ({ name, [fc.toStringMethod]: () => name }) as { readonly name: string };

const structure = <S extends object, M>(name: string, create: () => S, contract: Contract<NoInfer<S>, M>, own: Own<NoInfer<S>, M> = {}): Structure => ({
  ...named(name),
  create,
  contract,
  own,
});

// Each key in one of four buckets: chains and collisions on each insert (C10)
const colliding = { hash: (k: number): number => Math.abs(k) % 4, eq: (a: number, b: number): boolean => a === b, initialCapacity: 2 };

const timedCache = (checkInterval: number): TimedCache => {
  const clock = fakeClock();
  return { cache: ttlCache<number, string>(TTL, { checkInterval, clock }), clock };
};

/** Each structure of the package. A new structure gets its model test from one new line. */
export const structures: readonly Structure[] = [
  structure("ArrayList", () => arrayList<number>(), lists, arrayListOwn),
  structure("LinkedList", () => linkedList<number>(), lists, linkedListOwn),
  structure("ArrayDeque", () => arrayDeque<number>(), deques, arrayDequeOwn),
  structure("ArrayDeque (capacity 2)", () => arrayDeque<number>({ initialCapacity: 2 }), deques, arrayDequeOwn),
  structure("LinkedList (deque)", () => linkedList<number>(), deques),
  structure("PriorityQueue", () => priorityQueue<number>(), heaps, priorityQueueOwn),
  structure("HashSet", () => hashSet<number>({ initialCapacity: 2 }), sets(false), hashSetOwn),
  structure("TreeSet", () => treeSet<number>(), sets(true), treeSetOwn),
  structure("HashMap", () => hashMap<number, string>(), maps("any"), hashMapOwn),
  structure("HashMap (colliding hash)", () => hashMap<number, string>(colliding), maps("any"), hashMapOwn),
  structure("LinkedHashMap", () => linkedHashMap<number, string>(), maps("insertion"), linkedHashMapOwn()),
  structure("LinkedHashMap (colliding hash)", () => linkedHashMap<number, string>(colliding), maps("insertion"), linkedHashMapOwn(colliding.hash)),
  structure("TreeMap", () => treeMap<number, string>(), maps("sorted"), treeMapOwn),
  structure("LRUCache", () => lruCache<number, number>(LIMIT), recentCaches({ capacity: LIMIT }), lruCacheOwn),
  structure("LRUCache (3 entries)", () => lruCache<number, number>(3), recentCaches({ capacity: 3 }), lruCacheOwn),
  structure(
    "LRUCache (a size bound)",
    () => lruCache<number, number>({ size: { max: 8, of: Math.abs } }),
    recentCaches({ max: 8, sizeOf: Math.abs }),
    lruCacheOwn,
  ),
  structure("TTLCache", () => ttlCache<number, number>(LIMIT, { clock: fakeClock() }), caches),
  structure("TTLCache (the time moves, a check each 1 ms)", () => timedCache(1), timedCaches),
  structure("TTLCache (the time moves, a check each 1000 ms)", () => timedCache(1000), timedCaches),
  structure("SummaryTree", textTree, trees),
  structure("AsyncQueue", () => asyncQueue<number>({ capacity: CAPACITY }), asyncQueues),
  structure("AsyncQueue (closed)", closedQueue, closedQueues),
];

const layer = (name: string, make: () => Middleware<any, any>, ...kinds: Kind[]): Layer => ({ ...named(name), make, kinds });

/** Each layer that keeps the operations of its base. A layer with a limit does not reach it here. */
export const layers: readonly Layer[] = [
  layer("bounded", () => bounded({ capacity: LIMIT }), ...COLLECTIONS),
  layer("boundedList", () => boundedList({ capacity: LIMIT }), "list"),
  layer("boundedQueue", () => boundedQueue({ capacity: LIMIT }), "deque", "heap"),
  layer("boundedDeque", () => boundedDeque({ capacity: LIMIT }), "deque"),
  layer("boundedMap", () => boundedMap({ capacity: LIMIT }), "map"),
  layer("boundedMap (drop-oldest)", () => boundedMap({ capacity: LIMIT, policy: "drop-oldest" }), "map"),
  layer("evented", () => evented(), ...COLLECTIONS),
  layer("eventedList", () => eventedList(), "list"),
  layer("eventedQueue", () => eventedQueue(), "deque", "heap"),
  layer("eventedDeque", () => eventedDeque(), "deque"),
  layer("eventedMap", () => eventedMap(), "map"),
  layer("lruMap", () => lruMap({ capacity: LIMIT }), "map"),
  layer("safeList", () => safeList(), "list"),
  layer("safeQueue", () => safeQueue(), "deque", "heap"),
  layer("safeDeque", () => safeDeque(), "deque"),
  layer("safeMap", () => safeMap(), "map"),
  layer("synchronized", () => synchronized(), ...COLLECTIONS, "map"),
  layer("synchronizedCollection", () => synchronizedCollection(), ...COLLECTIONS),
  layer("synchronizedList", () => synchronizedList(), "list"),
  layer("synchronizedMap", () => synchronizedMap(), "map"),
  layer("synchronizedSet", () => synchronizedSet(), "set"),
  layer("ttlCollection", () => ttlCollection({ ttl: LIMIT, clock: fakeClock() }), ...COLLECTIONS),
  layer("ttlMap", () => ttlMap({ ttl: LIMIT, clock: fakeClock() }), "map"),
];

/** Each layer that gives a view: it reads as its base, and a write through it changes nothing. */
export const views: readonly Layer[] = [
  layer("readonly", () => readonly(), ...COLLECTIONS, "map"),
  layer("readonlyCollection", () => readonlyCollection(), ...COLLECTIONS),
  layer("readonlyList", () => readonlyList(), "list"),
  layer("readonlyQueue", () => readonlyQueue(), "deque", "heap"),
  layer("readonlyMap", () => readonlyMap(), "map"),
];

/** Each layer whose methods give promises. */
export const locks: readonly Layer[] = [layer("readWriteLock", () => readWriteLock(), ...COLLECTIONS, "map")];
