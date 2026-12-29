/**
 * The cases of the structures bench. Each case is one work of one structure of this package against a rival: a native
 * type, or a common library. The id is `<structure>/<work>/<rival>`.
 *
 * The two arms of a case do the same work and give the same result, and a unit test checks this. The works are:
 * - `fill` makes the structure from its elements in a random order. The child of this work also reads the bytes of each element.
 * - `read` finds each element, in another random order.
 * - `loop` reads all elements with one iteration.
 * - `queue` adds an element at one end and removes one at the other end, one time for each element.
 * - `drain` adds each element, and then removes the elements in their sorted order.
 * - `sum` gives the sums of a prefix, and `edit` replaces an element and keeps the old structure.
 */

import Denque from "denque";
import createTree from "functional-red-black-tree";
import { LRUCache } from "lru-cache";
import { Yallist } from "yallist";
import { random } from "@mark1russell7/rigor-generators";
import { lruMap } from "../src/behaviors/lru.js";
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
import { numberCompare } from "../src/utils/defaults.js";

/** The count of the elements of each structure in a bench run. */
export const ELEMENTS = 10_000;

/** The count of the sums and the edits of one pass of the summary tree. */
const QUERIES = 100;

/** The elements of a case: the numbers from 0, two times in a random order, and a text for each number. */
interface Data {
  readonly numbers: readonly number[];
  readonly order: readonly number[];
  readonly texts: readonly string[];
}

/** One side of a case: `fill` makes the structure, and each other work gives a number of its result. */
interface Side<S> {
  readonly fill: (data: Data) => S;
  readonly works: Readonly<Record<string, (structure: S, data: Data) => number>>;
  /** The check of the content after `fill`. The default is the first of the works. */
  readonly check?: (structure: S) => number;
}

interface Contest {
  readonly structure: string;
  readonly rival: string;
  readonly ours: Side<unknown>;
  readonly theirs: Side<unknown>;
}

function contest<A, B>(structure: string, rival: string, ours: Side<A>, theirs: Side<B>): Contest {
  return { structure, rival, ours: ours as Side<unknown>, theirs: theirs as Side<unknown> };
}

/** This function adds an element to a hash that depends on the order. */
const next = (hash: number, element: number): number => (Math.imul(hash, 31) + element) | 0;

function ordered(elements: Iterable<number>): number {
  let hash = 1;
  for (const element of elements) hash = next(hash, element);
  return hash;
}

function unordered(elements: Iterable<number>): number {
  let sum = 0;
  for (const element of elements) sum = (sum + element) | 0;
  return sum;
}

/** This function gives the hash of the reads of each key, in the order of the keys. */
export function reads<K>(keys: readonly K[], read: (key: K) => number | undefined): number {
  let hash = 1;
  for (const key of keys) hash = next(hash, read(key) as number);
  return hash;
}

/** This function gives the first index of a sorted array whose element is not below the value. */
function lowerBound(sorted: readonly number[], value: number): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (sorted[middle]! < value) low = middle + 1;
    else high = middle;
  }
  return low;
}

function insertSorted(sorted: number[], value: number): void {
  const at = lowerBound(sorted, value);
  if (sorted[at] !== value) sorted.splice(at, 0, value);
}

interface NumberMap<K> {
  set(key: K, value: number): unknown;
  get(key: K): number | undefined;
}

export const filledMap = <K, M extends NumberMap<K>>(map: M, keys: readonly K[]): M => {
  for (let i = 0; i < keys.length; i++) map.set(keys[i]!, i);
  return map;
};

const SUM = { monoid: { empty: 0, combine: (a: number, b: number) => a + b }, measure: (leaf: number) => leaf };

const CONTESTS: readonly Contest[] = [
  contest(
    "array-list",
    "Array",
    {
      fill: ({ numbers }) => {
        const list = arrayList<number>();
        for (const x of numbers) list.push(x);
        return list;
      },
      works: { read: (list, { order }) => reads(order, (at) => list.get(at)), loop: ordered },
    },
    {
      fill: ({ numbers }) => {
        const list: number[] = [];
        for (const x of numbers) list.push(x);
        return list;
      },
      works: { read: (list, { order }) => reads(order, (at) => list[at]), loop: ordered },
    },
  ),
  contest(
    "linked-list",
    "yallist",
    {
      fill: ({ numbers }) => {
        const list = linkedList<number>();
        for (const x of numbers) list.push(x);
        return list;
      },
      works: { loop: ordered, queue: (list, { numbers }) => reads(numbers, (x) => (list.push(x), list.shift())) },
    },
    {
      fill: ({ numbers }) => {
        const list = new Yallist<number>();
        for (const x of numbers) list.push(x);
        return list;
      },
      works: { loop: ordered, queue: (list, { numbers }) => reads(numbers, (x) => (list.push(x), list.shift())) },
    },
  ),
  contest(
    "array-deque",
    "denque",
    {
      fill: ({ numbers }) => {
        const deque = arrayDeque<number>();
        for (const x of numbers) deque.addLast(x);
        return deque;
      },
      works: { loop: ordered, queue: (deque, { numbers }) => reads(numbers, (x) => (deque.addLast(x), deque.pollFirst())) },
    },
    {
      fill: ({ numbers }) => {
        const deque = new Denque<number>();
        for (const x of numbers) deque.push(x);
        return deque;
      },
      works: {
        loop: (deque) => {
          let hash = 1;
          for (let i = 0; i < deque.length; i++) hash = next(hash, deque.peekAt(i)!);
          return hash;
        },
        queue: (deque, { numbers }) => reads(numbers, (x) => (deque.push(x), deque.shift())),
      },
    },
  ),
  contest(
    "priority-queue",
    "sorted-Array",
    {
      fill: ({ numbers }) => {
        const queue = priorityQueue<number>({ compare: numberCompare });
        for (const x of numbers) queue.offer(x);
        return queue;
      },
      check: (queue) => ordered(queue.toSortedArray()),
      works: {
        drain: (_, { numbers }) => {
          const queue = priorityQueue<number>({ compare: numberCompare });
          for (const x of numbers) queue.offer(x);
          return reads(numbers, () => queue.poll());
        },
      },
    },
    {
      fill: ({ numbers }) => {
        const queue: number[] = [];
        for (const x of numbers) insertSorted(queue, x);
        return queue;
      },
      check: ordered,
      works: {
        // The array holds the negative numbers, so that `pop` removes the least element with no move of the others.
        drain: (_, { numbers }) => {
          const queue: number[] = [];
          for (const x of numbers) insertSorted(queue, -x);
          return reads(numbers, () => -queue.pop()!);
        },
      },
    },
  ),
  contest(
    "hash-map",
    "Map",
    {
      fill: ({ numbers }) => filledMap(hashMap<number, number>(), numbers),
      works: { read: (map, { order }) => reads(order, (key) => map.get(key)), loop: (map) => unordered(map.values()) },
    },
    {
      fill: ({ numbers }) => filledMap(new Map<number, number>(), numbers),
      works: { read: (map, { order }) => reads(order, (key) => map.get(key)), loop: (map) => unordered(map.values()) },
    },
  ),
  contest(
    "hash-map-of-text",
    "Map",
    { fill: ({ texts }) => filledMap(hashMap<string, number>(), texts), works: { read: (map, { texts }) => reads(texts, (key) => map.get(key)) } },
    { fill: ({ texts }) => filledMap(new Map<string, number>(), texts), works: { read: (map, { texts }) => reads(texts, (key) => map.get(key)) } },
  ),
  contest(
    "linked-hash-map",
    "Map",
    {
      fill: ({ numbers }) => filledMap(linkedHashMap<number, number>(), numbers),
      works: { read: (map, { order }) => reads(order, (key) => map.get(key)), loop: (map) => ordered(map.keys()) },
    },
    {
      fill: ({ numbers }) => filledMap(new Map<number, number>(), numbers),
      works: { read: (map, { order }) => reads(order, (key) => map.get(key)), loop: (map) => ordered(map.keys()) },
    },
  ),
  contest(
    "tree-map",
    "functional-red-black-tree",
    {
      fill: ({ numbers }) => filledMap(treeMap<number, number>({ compare: numberCompare }), numbers),
      works: { read: (map, { order }) => reads(order, (key) => map.get(key)), loop: (map) => ordered(map.values()) },
    },
    {
      fill: ({ numbers }) => {
        let tree = createTree<number, number>(numberCompare);
        for (let i = 0; i < numbers.length; i++) tree = tree.insert(numbers[i]!, i);
        return tree;
      },
      works: {
        read: (tree, { order }) => reads(order, (key) => tree.get(key)),
        loop: (tree) => {
          let hash = 1;
          tree.forEach((_, value) => {
            hash = next(hash, value);
          });
          return hash;
        },
      },
    },
  ),
  contest(
    "hash-set",
    "Set",
    {
      fill: ({ numbers }) => {
        const set = hashSet<number>();
        for (const x of numbers) set.add(x);
        return set;
      },
      works: { read: (set, { order }) => reads(order, (x) => (set.contains(x) ? x : 0)), loop: unordered },
    },
    {
      fill: ({ numbers }) => {
        const set = new Set<number>();
        for (const x of numbers) set.add(x);
        return set;
      },
      works: { read: (set, { order }) => reads(order, (x) => (set.has(x) ? x : 0)), loop: unordered },
    },
  ),
  contest(
    "tree-set",
    "sorted-Array",
    {
      fill: ({ numbers }) => {
        const set = treeSet<number>({ compare: numberCompare });
        for (const x of numbers) set.add(x);
        return set;
      },
      works: { read: (set, { order }) => reads(order, (x) => (set.contains(x) ? x : 0)), loop: ordered },
    },
    {
      fill: ({ numbers }) => {
        const set: number[] = [];
        for (const x of numbers) insertSorted(set, x);
        return set;
      },
      works: { read: (set, { order }) => reads(order, (x) => (set[lowerBound(set, x)] === x ? x : 0)), loop: ordered },
    },
  ),
  contest(
    "lru-map",
    "lru-cache",
    {
      // Two times the capacity, so that the second half of the sets evicts the first half.
      fill: ({ numbers }) => {
        const cache = lruMap<number, number>({ capacity: numbers.length })(hashMap<number, number>());
        for (const x of numbers) cache.set(-1 - x, x);
        return filledMap(cache, numbers);
      },
      works: { read: (cache, { order }) => reads(order, (key) => cache.get(key)) },
    },
    {
      fill: ({ numbers }) => {
        const cache = new LRUCache<number, number>({ max: numbers.length });
        for (const x of numbers) cache.set(-1 - x, x);
        return filledMap(cache, numbers);
      },
      works: { read: (cache, { order }) => reads(order, (key) => cache.get(key)) },
    },
  ),
  contest(
    "summary-tree",
    "Array",
    {
      fill: ({ numbers }) => summaryTree(SUM, numbers),
      works: {
        sum: (tree, { order }) => reads(order.slice(0, QUERIES), (end) => tree.summaryOf(0, end)),
        edit: (tree, { order }) => {
          let edited = tree;
          for (const at of order.slice(0, QUERIES)) edited = edited.set(at, 0);
          return edited.summaryOf() + tree.summaryOf();
        },
      },
    },
    {
      fill: ({ numbers }) => Array.from(numbers),
      works: {
        sum: (list, { order }) =>
          reads(order.slice(0, QUERIES), (end) => {
            let sum = 0;
            for (let i = 0; i < end; i++) sum += list[i]!;
            return sum;
          }),
        edit: (list, { order }) => {
          let edited = list;
          for (const at of order.slice(0, QUERIES)) edited = edited.with(at, 0);
          return edited.reduce((a, b) => a + b, 0) + list.reduce((a, b) => a + b, 0);
        },
      },
    },
  ),
];

/** The ids of the cases. */
export const STRUCTURE_CASES: readonly string[] = CONTESTS.flatMap(({ structure, rival, ours }) =>
  ["fill", ...Object.keys(ours.works)].map((work) => `${structure}/${work}/${rival}`),
);

/** This function gives the numbers from 0 to the size in a random order. */
export function shuffled(size: number, seed: string): number[] {
  const draw = random(`collections structures bench ${seed}`);
  const numbers = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = draw.below(i + 1);
    [numbers[i], numbers[j]] = [numbers[j]!, numbers[i]!];
  }
  return numbers;
}

/** One arm of a case. `pass` does the work one time. `fill` makes the structure, only for the work `fill`. */
export interface StructureArm {
  readonly pass: () => unknown;
  /** This function gives the result of the work on a new structure, so that it does not depend on the count of the passes. */
  readonly result: () => number;
  readonly fill: (() => unknown) | undefined;
}

/** This function gives one arm of a case: `new` is this package, and `old` is the rival. The same case gives the same elements. */
export function structureArm(id: string, arm: "old" | "new", size: number = ELEMENTS): StructureArm {
  const [structure, work, rival] = id.split("/");
  const found = CONTESTS.find((entry) => entry.structure === structure && entry.rival === rival);
  if (found === undefined || work === undefined) throw new RangeError(`no structure case ${id}`);
  const side = arm === "new" ? found.ours : found.theirs;
  const numbers = shuffled(size, "numbers");
  const data: Data = { numbers, order: shuffled(size, "order"), texts: numbers.map((x) => `key ${x}`) };
  const fill = (): unknown => side.fill(data);
  if (work === "fill") {
    const check = side.check ?? Object.values(side.works)[0]!;
    return { pass: fill, fill, result: () => check(fill(), data) };
  }
  const run = side.works[work];
  if (run === undefined) throw new RangeError(`no structure case ${id}`);
  const filled = fill();
  return { pass: () => run(filled, data), fill: undefined, result: () => run(fill(), data) };
}
