/**
 * The register of the laws (C10). Each structure and each layer of this package has one line here, with the contract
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
import { lruCache, lruMap } from "../behaviors/lru.js";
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
import { ttlCache, ttlCollection, ttlMap } from "../behaviors/ttl.js";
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
import { checkDeque, checkPriorityQueue, dequeSteps, priorityQueueSteps } from "./queue-steps.js";
import { checkSet, setSteps } from "./set-steps.js";

/** The kind of a structure. A layer names the kinds that it goes on. */
export type Kind = "list" | "set" | "deque" | "heap" | "map" | "cache" | "tree" | "async queue";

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
    fc.nat(60).map((at) => treeStep(`split and join at ${at}`, (t) => t.slice(0, at).concat(t.slice(at)), () => undefined)),
  ),
  check: ({ tree }, m) => {
    expect(tree.size).toBe(m.length);
    expect(tree.isEmpty).toBe(m.length === 0);
    expect(tree.toArray()).toEqual(m);
    expect(readAll(tree, m.length)).toEqual(m);
    expect(tree.summary).toBe(m.join(""));
    const middle = m.length >> 1;
    expect(tree.at(middle)).toBe(m[middle]);
    expect(tree.summaryOf(1, middle)).toBe(m.slice(1, middle).join(""));
    expect(summaryTreeFaults(tree.record, (a, b) => a === b)).toEqual([]);
  },
};

const CAPACITY = 3;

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
        const put = s.put(x);
        m.push(x);
        if (isFull) expect(await s.take()).toBe(m.shift());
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
    fc.constant(asyncStep<AsyncQueue<number>, number[]>("drain()", (s, m) => expect(s.drain()).toEqual(m.splice(0)))),
  ),
  check: (s, m) => {
    expect([s.size, s.isEmpty, s.isFull, s.remainingCapacity]).toEqual([m.length, m.length === 0, m.length === CAPACITY, CAPACITY - m.length]);
    expect(s.tryPeek()).toBe(m[0]);
  },
};

/** A counterexample of `fast-check` shows the name of a line, not its functions. */
const named = (name: string): { readonly name: string } => ({ name, [fc.toStringMethod]: () => name }) as { readonly name: string };

const structure = <S extends object, M>(name: string, create: () => S, contract: Contract<S, M>): Structure => ({ ...named(name), create, contract });

// Each key in one of four buckets: chains and collisions on each insert (C10)
const colliding = { hash: (k: number): number => Math.abs(k) % 4, eq: (a: number, b: number): boolean => a === b, initialCapacity: 2 };

/** Each structure of the package. A new structure gets its model test from one new line. */
export const structures: readonly Structure[] = [
  structure("ArrayList", () => arrayList<number>(), lists),
  structure("LinkedList", () => linkedList<number>(), lists),
  structure("ArrayDeque", () => arrayDeque<number>(), deques),
  structure("ArrayDeque (capacity 2)", () => arrayDeque<number>({ initialCapacity: 2 }), deques),
  structure("LinkedList (deque)", () => linkedList<number>(), deques),
  structure("PriorityQueue", () => priorityQueue<number>(), heaps),
  structure("HashSet", () => hashSet<number>({ initialCapacity: 2 }), sets(false)),
  structure("TreeSet", () => treeSet<number>(), sets(true)),
  structure("HashMap", () => hashMap<number, string>(), maps("any")),
  structure("HashMap (colliding hash)", () => hashMap<number, string>(colliding), maps("any")),
  structure("LinkedHashMap", () => linkedHashMap<number, string>(), maps("insertion")),
  structure("LinkedHashMap (colliding hash)", () => linkedHashMap<number, string>(colliding), maps("insertion")),
  structure("TreeMap", () => treeMap<number, string>(), maps("sorted")),
  structure("LRUCache", () => lruCache<number, number>(LIMIT), caches),
  structure("TTLCache", () => ttlCache<number, number>(LIMIT, { clock: fakeClock() }), caches),
  structure("SummaryTree", textTree, trees),
  structure("AsyncQueue", () => asyncQueue<number>({ capacity: CAPACITY }), asyncQueues),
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
