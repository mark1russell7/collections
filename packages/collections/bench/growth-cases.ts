/**
 * The cases of the growth bench: the operations of each structure, each with the law of its cost. The id is
 * `<structure>/<operation>`. One pass does a fixed count of operations on a structure of a size, and it leaves the size as
 * it is. So the times of a case at 1,000, 10,000 and 100,000 elements show how the cost of one operation grows. The layers
 * with a time limit, and a delete and a set of the LRU ones, have one more size, 1,000,000 elements.
 *
 * The laws have two readers. The workflow Bench reads them in time. A unit test reads them with no clock: it counts the
 * calls of the functions that a structure gets, for example the comparator of a tree. For an operation that calls no such
 * function, the test counts the steps in the storage.
 */

import { fakeClock } from "@mark1russell7/algebra/clock";
import { asyncQueue } from "../src/async/async-queue.js";
import { lruCache, lruMap, type LRUCache } from "../src/behaviors/lru.js";
import { ttlCache, ttlCollection, ttlMap } from "../src/behaviors/ttl.js";
import { arrayDeque } from "../src/impl/array-deque.js";
import { arrayList } from "../src/impl/array-list.js";
import { hashMap } from "../src/impl/hash-map.js";
import { hashSet } from "../src/impl/hash-set.js";
import { linkedHashMap } from "../src/impl/linked-hash-map.js";
import { linkedList } from "../src/impl/linked-list.js";
import { priorityQueue } from "../src/impl/priority-queue.js";
import { summaryTree } from "../src/impl/summary-tree.js";
import { treeMap } from "../src/impl/tree-map.js";
import { treeSet } from "../src/impl/tree-set.js";
import type { MapLike } from "../src/interfaces/map.js";
import { defaultHash, numberCompare } from "../src/utils/defaults.js";
import { RowTable } from "./row-table.js";
import { watchSteps } from "./steps.js";
import { filledMap, reads, shuffled } from "./structures-cases.js";

/** The law of the cost of one operation, in the count of the elements. A linearithmic cost is the cost of a sort: `n * log2(n)`. */
export type Law = "constant" | "logarithmic" | "linear" | "linearithmic";

/** This function tells if an operation reads each element. */
export const readsAll = (law: Law): boolean => law === "linear" || law === "linearithmic";

/** The sizes of a structure. The first one is the base of each ratio. */
export const SIZES = [1_000, 10_000, 100_000] as const;

/** The sizes of the layers on `SteadyMap`, and of the count of the steps for a constant operation. The count has no noise, so one more size costs little. */
export const STEP_SIZES = [...SIZES, 1_000_000] as const;

/** The count of the operations of one pass. A pass of an operation that reads each element has fewer of them. */
export const operationsOf = (law: Law): number => (readsAll(law) ? 10 : 1_000);

/** The functions that a structure gets from its user. Without a value, the structure uses its default. */
export interface Callbacks {
  readonly compare?: (a: number, b: number) => number;
  readonly hash?: (key: number) => number;
  readonly eq?: (a: number, b: number) => boolean;
  readonly combine?: (a: number, b: number) => number;
  /** This function gets the filled structure, and it gives the structure that the operations use. A test counts the steps with it. */
  readonly watch?: <S extends object>(structure: S) => S;
}

/** The elements of a case, in a random order, and the elements that the operations of a pass use. */
interface Data {
  readonly size: number;
  readonly numbers: readonly number[];
  readonly picks: readonly number[];
}

/** One operation of a structure. */
export interface GrowthCase {
  readonly id: string;
  readonly law: Law;
  /** The value is `true` when the operation calls one of the callbacks, so that a test can count its work. */
  readonly counted: boolean;
  /** The sizes at which the workflow Bench reads the time. */
  readonly sizes: readonly number[];
  /** This function fills the structure, and it gives the pass. */
  readonly make: (data: Data, callbacks: Callbacks) => () => number;
}

const compareOf = ({ compare = numberCompare }: Callbacks): { compare: (a: number, b: number) => number } => ({ compare });
const hashOf = ({ hash, eq }: Callbacks): { hash?: (key: number) => number; eq?: (a: number, b: number) => boolean } => ({
  ...(hash === undefined ? {} : { hash }),
  ...(eq === undefined ? {} : { eq }),
});

const filled = <S>(structure: S, elements: readonly number[], add: (structure: S, element: number) => unknown): S => {
  for (const x of elements) add(structure, x);
  return structure;
};

/** One operation. `turn` is the count of the operations of the structure before this one. */
type Run<S> = (structure: S, x: number, data: Data, turn: number) => number;

/** The operations of one structure: each one with its law, and with `true` when it calls a callback. */
type Operations<S> = Readonly<Record<string, readonly [law: Law, counted: boolean, run: Run<S>]>>;

const growth = <S extends object>(
  structure: string,
  make: (data: Data, callbacks: Callbacks) => S,
  operations: Operations<S>,
  sizes: readonly number[] = SIZES,
): GrowthCase[] =>
  Object.entries(operations).map(([operation, [law, counted, run]]) => ({
    id: `${structure}/${operation}`,
    law,
    counted,
    sizes,
    make: (data, callbacks) => {
      const plain = make(data, callbacks);
      const made = callbacks.watch?.(plain) ?? plain;
      let turn = 0;
      return () => reads(data.picks, (x) => run(made, x, data, turn++));
    },
  }));

/** An element that no structure of this bench has. */
const ABSENT = -1;

/** The removal of a key and its new insertion: the size stays the same after the two. */
const replaceKey = (map: { delete(key: number): number | boolean | undefined; set(key: number, value: number): unknown }, x: number): number => {
  // A map gives the old value, and a cache tells if it had the key
  const old = map.delete(x);
  map.set(x, x);
  return old === undefined || old === false ? ABSENT : x;
};
/** The removal of one and the same key and its new insertion. A native `Map` keeps each deleted entry of the key in one bucket. */
const replaceOneKey = (map: Parameters<typeof replaceKey>[0]): number => replaceKey(map, 0);
/** The removal of the oldest key and its new insertion at the end. The keys came in the order of `numbers`. A native `Map` keeps the deleted entries before its first entry. */
const replaceOldestKey = (map: Parameters<typeof replaceKey>[0], x: number, { numbers, size }: Data, turn: number): number =>
  replaceKey(map, numbers[turn % size]!) === ABSENT ? ABSENT : x;
const replaceElement = (set: { remove(x: number): boolean; add(x: number): boolean }, x: number): number => (set.remove(x) && set.add(x) ? x : ABSENT);

/** The operations of a layer that must not walk over the deleted entries of the table of a native `Map`. */
const replaceOperations = (counted: boolean): Operations<Parameters<typeof replaceKey>[0]> => ({
  "delete-set": ["constant", counted, replaceKey],
  "delete-set-one-key": ["constant", counted, replaceOneKey],
});

/** A new key in a full cache, so that each set evicts an entry. */
const freshKey = (): (() => number) => {
  let key: number = STEP_SIZES[3];
  return () => ++key;
};
const fresh = freshKey();

const filledLruMap = ({ size, numbers }: Data, callbacks: Callbacks): MapLike<number, number> =>
  filledMap(lruMap<number, number>({ capacity: size })(hashMap<number, number>(hashOf(callbacks))), numbers);
const filledLruCache = ({ size, numbers }: Data): LRUCache<number, number> => filled(lruCache<number, number>(size), numbers, (cache, x) => cache.set(x, x));

export const GROWTH_CASES: readonly GrowthCase[] = [
  ...growth("array-list", ({ numbers }, { eq }) => filled(arrayList<number>(eq === undefined ? {} : { eq }), numbers, (list, x) => list.push(x)), {
    get: ["constant", false, (list, x) => list.get(x)],
    "push-pop": ["constant", false, (list, x) => (list.push(x), list.pop()!)],
    contains: ["linear", true, (list) => (list.contains(ABSENT) ? 1 : 0)],
    "insert-removeAt": ["linear", false, (list, x, { size }) => (list.insert(size >> 1, x), list.removeAt(size >> 1)!)],
  }),
  ...growth("linked-list", ({ numbers }) => filled(linkedList<number>(), numbers, (list, x) => list.push(x)), {
    "push-shift": ["constant", false, (list, x) => (list.push(x), list.shift()!)],
    get: ["linear", false, (list, _, { size }) => list.get(size >> 1)],
  }),
  ...growth("array-deque", ({ numbers }) => filled(arrayDeque<number>(), numbers, (deque, x) => deque.addLast(x)), {
    "addLast-pollFirst": ["constant", false, (deque, x) => (deque.addLast(x), deque.pollFirst()!)],
    "addFirst-pollLast": ["constant", false, (deque, x) => (deque.addFirst(x), deque.pollLast()!)],
  }),
  ...growth("priority-queue", ({ numbers }, callbacks) => filled(priorityQueue<number>(compareOf(callbacks)), numbers, (queue, x) => queue.offer(x)), {
    "offer-poll": ["logarithmic", true, (queue, x) => (queue.offer(x), queue.poll())],
  }),
  ...growth("hash-map", ({ numbers }, callbacks) => filledMap(hashMap<number, number>(hashOf(callbacks)), numbers), {
    get: ["constant", true, (map, x) => map.get(x)!],
    "delete-set": ["constant", true, replaceKey],
  }),
  ...growth("hash-set", ({ numbers }, callbacks) => filled(hashSet<number>(hashOf(callbacks)), numbers, (set, x) => set.add(x)), {
    contains: ["constant", true, (set, x) => (set.contains(x) ? x : ABSENT)],
    "remove-add": ["constant", true, replaceElement],
  }),
  ...growth("linked-hash-map", ({ numbers }, callbacks) => filledMap(linkedHashMap<number, number>(hashOf(callbacks)), numbers), {
    get: ["constant", true, (map, x) => map.get(x)!],
    "delete-set": ["constant", true, replaceKey],
  }),
  ...growth("tree-map", ({ numbers }, callbacks) => filledMap(treeMap<number, number>(compareOf(callbacks)), numbers), {
    get: ["logarithmic", true, (map, x) => map.get(x)!],
    "delete-set": ["logarithmic", true, replaceKey],
    floorKey: ["logarithmic", true, (map, x) => map.floorKey(x + 0.5)!],
  }),
  ...growth("tree-set", ({ numbers }, callbacks) => filled(treeSet<number>(compareOf(callbacks)), numbers, (set, x) => set.add(x)), {
    contains: ["logarithmic", true, (set, x) => (set.contains(x) ? x : ABSENT)],
    "remove-add": ["logarithmic", true, replaceElement],
  }),
  ...growth("lru-map", filledLruMap, {
    get: ["constant", true, (cache, x) => cache.get(x) ?? ABSENT],
    set: ["constant", true, (cache, x) => (cache.set(fresh(), x), x)],
  }),
  ...growth("lru-map", filledLruMap, replaceOperations(true), STEP_SIZES),
  ...growth("lru-cache", filledLruCache, {
    get: ["constant", false, (cache, x) => cache.get(x) ?? ABSENT],
    set: ["constant", false, (cache, x) => (cache.set(fresh(), x), x)],
  }),
  ...growth("lru-cache", filledLruCache, replaceOperations(false), STEP_SIZES),
  ...growth("ttl-cache", ({ numbers }) => filled(ttlCache<number, number>(1_000, { clock: fakeClock() }), numbers, (cache, x) => cache.set(x, x)), {
    get: ["constant", false, (cache, x) => cache.get(x) ?? ABSENT],
    ...replaceOperations(false),
  }, STEP_SIZES),
  ...growth("ttl-map", ({ numbers }, callbacks) => filledMap(ttlMap<number, number>({ ttl: 1_000, clock: fakeClock() })(hashMap<number, number>(hashOf(callbacks))), numbers), {
    ...replaceOperations(true),
    // The loop over the expired entries starts at the oldest one
    "delete-set-oldest": ["constant", true, replaceOldestKey],
  }, STEP_SIZES),
  ...growth("ttl-collection", ({ numbers }, callbacks) => filled(ttlCollection<number>({ ttl: 1_000, clock: fakeClock() })(hashSet<number>(hashOf(callbacks))), numbers, (set, x) => set.add(x)), {
    "remove-add": ["constant", true, replaceElement],
    "remove-add-one-key": ["constant", true, (set) => replaceElement(set, 0)],
  }, STEP_SIZES),
  ...growth("async-queue", ({ size, numbers }) => filled(asyncQueue<number>({ capacity: size + 1 }), numbers, (queue, x) => queue.tryPut(x)), {
    "tryPut-tryTake": ["constant", false, (queue, x) => (queue.tryPut(x), queue.tryTake()!)],
  }),
  ...growth(
    "summary-tree",
    ({ numbers }, { combine = (a, b) => a + b }) => summaryTree<number, number>({ monoid: { empty: 0, combine }, measure: (leaf) => leaf }, numbers),
    {
      summaryOf: ["logarithmic", true, (tree, x) => tree.summaryOf(0, x)],
      // An edit of one item and a read of the new summary: the two steps that take the place of a new fold.
      set: ["logarithmic", true, (tree, x) => tree.set(x, 0).summary],
    },
  ),
  ...growth("row-table", ({ numbers }, callbacks) => new RowTable(numbers, compareOf(callbacks).compare), {
    select: ["linear", false, (table) => table.select()],
    project: ["linear", false, (table) => table.project()],
    join: ["linear", false, (table) => table.join()],
    group: ["linear", false, (table) => table.group()],
    "group-all": ["linear", false, (table) => table.groupAll()],
    total: ["linear", false, (table) => table.total()],
    sort: ["linearithmic", true, (table) => table.sort()],
  }),
];

/** The ids of the cases in a record: one for each operation and each size after the first one. */
export const GROWTH_RECORD_CASES: readonly string[] = GROWTH_CASES.flatMap(({ id, sizes }) => sizes.slice(1).map((size) => `${id}/${size}`));

/** This function gives the case of an id. An id that no case has is an error. */
export function growthCase(id: string): GrowthCase {
  const found = GROWTH_CASES.find((entry) => entry.id === id);
  if (found === undefined) throw new RangeError(`no growth case ${id}`);
  return found;
}

/** This function fills the structure of a case at a size, and it gives the pass. The same case and size give the same work. */
export function growthPass({ law, make }: GrowthCase, size: number, callbacks: Callbacks = {}): () => number {
  const data = { size, numbers: shuffled(size, "numbers"), picks: shuffled(size, "order").slice(0, operationsOf(law)) };
  return make(data, callbacks);
}

/** This function counts the calls of the callbacks for one operation of a case at a size. `hash` changes the hash of the keys. */
export function callsOf(entry: GrowthCase, size: number, hash: (key: number) => number = defaultHash): number {
  let calls = 0;
  const pass = growthPass(entry, size, {
    compare: (a, b) => (calls++, numberCompare(a, b)),
    hash: (key) => (calls++, hash(key)),
    eq: (a, b) => (calls++, a === b),
    combine: (a, b) => (calls++, a + b),
  });
  calls = 0;
  pass();
  return calls / operationsOf(entry.law);
}

/** This function counts the steps in the storage for one operation of a case at a size. */
export function stepsOf(entry: GrowthCase, size: number): number {
  let steps = (): number => 0;
  const pass = growthPass(entry, size, {
    watch: (made) => {
      const watched = watchSteps(made);
      steps = watched.steps;
      return watched.structure;
    },
  });
  pass();
  return steps() / operationsOf(entry.law);
}
