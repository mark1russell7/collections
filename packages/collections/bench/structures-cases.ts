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
 * - `join` makes one structure from two, `missing` counts the absent elements, and `fold` joins each node with its children.
 *
 * The layers with a time limit read the same wall clock as by default. They get no background check here: each pass of
 * `fill` makes a new layer, and the timer of an old one would keep its elements in memory. `lru-cache` has no such check.
 */

import Denque from "denque";
import createTree from "functional-red-black-tree";
import { LRUCache } from "lru-cache";
import { Yallist } from "yallist";
import { random } from "@mark1russell7/rigor-generators";
import { asyncQueue } from "../src/async/async-queue.js";
import { lruCache, lruMap } from "../src/behaviors/lru.js";
import { ttlCache, ttlCollection, ttlMap } from "../src/behaviors/ttl.js";
import { systemClock } from "../src/core/system-clock.js";
import { buildLeveledDAG } from "../src/dag/traversal.js";
import type { DAGNode } from "../src/dag/types.js";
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
import { type IntegerRange, missingRanges, normalizeRanges, rangeLength, unionRanges } from "../src/ranges/range-set.js";
import { bagMonoid, bagOf } from "../src/structure/bag.js";
import { summedTrees } from "../src/structure/summed-tree.js";
import { foldTree, type Tree, treeOf } from "../src/structure/tree.js";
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

/** A time limit that no run of this bench reaches, in milliseconds. */
const LONG = 3_600_000;

/** The default clock of the layers, with no background check. */
const CLOCK: typeof systemClock = { now: systemClock.now, after: () => () => {} };

const filledLruCache = (options: LRUCache.Options<number, number, unknown>, numbers: readonly number[]): LRUCache<number, number> =>
  filledMap(new LRUCache<number, number>(options), numbers);

/** The rival of each layer with a time limit: the same library, with the same limit for each entry. */
const LIMITED: Side<LRUCache<number, number>> = {
  fill: ({ numbers }) => filledLruCache({ max: numbers.length, ttl: LONG }, numbers),
  works: { read: (cache, { order }) => reads(order, (key) => cache.get(key)) },
};

/** The count of the integers in each range of the range set, and the distance from one range to the next one. */
const SPAN = 8;
const STEP = 2 * SPAN;

/** This function gives one range for each number. Ranges with one `shift` have a gap between each two. */
const rangesOf = (numbers: readonly number[], shift: number): IntegerRange[] => numbers.map((x) => ({ start: x * STEP + shift, end: x * STEP + shift + SPAN }));

/** This function keeps the input of a case, so that no pass and no read of the memory counts it. */
const once = <T>(make: (data: Data) => T): ((data: Data) => T) => {
  const made = new WeakMap<Data, { readonly value: T }>();
  return (data) => {
    const kept = made.get(data) ?? { value: make(data) };
    made.set(data, kept);
    return kept.value;
  };
};

const rangesAtZero = once(({ numbers }) => rangesOf(numbers, 0));

/** This function gives the integers of the same ranges, one by one. */
const integersOf = (numbers: readonly number[], shift: number): Set<number> => {
  const set = new Set<number>();
  for (const x of numbers) for (let at = 0; at < SPAN; at++) set.add(x * STEP + shift + at);
  return set;
};

/** This function gives each text two times, in the random order of the numbers. */
const itemsOf = once(({ numbers, texts }) => numbers.map((x) => texts[x >> 1]!));

/** The count of the children of each node of a tree. Node `n` has the children from `n * CHILDREN + 1`, and node 0 is the root. */
const CHILDREN = 10;

/** This function makes a tree of all the numbers. The root and each parent have `CHILDREN` children or fewer. */
function balancedTree<N>(numbers: readonly number[], node: (value: number, children: N[]) => N): N {
  const nodes: N[] = [];
  for (let at = numbers.length - 1; at >= 0; at--) nodes[at] = node(numbers[at]!, nodes.slice(at * CHILDREN + 1, (at + 1) * CHILDREN + 1));
  return nodes[0]!;
}

/** This function gives the path from the root to a node of a balanced tree. */
function pathTo(node: number): number[] {
  const path: number[] = [];
  for (let at = node; at > 0; at = Math.floor((at - 1) / CHILDREN)) path.unshift((at - 1) % CHILDREN);
  return path;
}

const SUMS = summedTrees(SUM);

/** This function adds the values of a tree with a recursive function. */
const sumOf = ({ value, children }: Tree<number>): number => children.reduce((sum, child) => sum + sumOf(child), value);

/** This function replaces the value of one node. It copies the parents of the node, and the two trees share the other nodes. */
const withValue = (tree: Tree<number>, path: readonly number[], value: number, level = 0): Tree<number> => {
  const at = path[level];
  return at === undefined ? { value, children: tree.children } : { value: tree.value, children: tree.children.with(at, withValue(tree.children[at]!, path, value, level + 1)) };
};

/** This function gives the nodes of a graph, in a random order. Each node after the first ones depends on two smaller ones. */
const graphNodes = once(({ numbers, texts }): Map<string, DAGNode> => {
  const nameOf = new Map(numbers.map((x, at) => [x, texts[at]!]));
  return new Map(numbers.map((x, at) => [texts[at]!, { id: texts[at]!, dependencies: (x === 0 ? [] : x < 4 ? [x >> 1] : [x >> 1, (x * 3) >> 2]).map((y) => nameOf.get(y)!) }]));
});

/** This function gives a hash of the levels of a graph. It does not depend on the order in a level. */
const levelHash = (levels: readonly (readonly DAGNode[])[]): number =>
  ordered(levels.map((level) => unordered(level.map(({ id }) => Number(id.slice("key ".length))))));

/** The levels of a graph from two native maps, with no check of a cycle. */
function nativeLevels(nodes: ReadonlyMap<string, DAGNode>): DAGNode[][] {
  const open = new Map<string, number>();
  const users = new Map<string, DAGNode[]>();
  for (const node of nodes.values()) {
    open.set(node.id, node.dependencies.length);
    for (const id of node.dependencies) {
      const own = users.get(id);
      if (own === undefined) users.set(id, [node]);
      else own.push(node);
    }
  }
  const levels: DAGNode[][] = [];
  let level = [...nodes.values()].filter(({ dependencies }) => dependencies.length === 0);
  while (level.length > 0) {
    levels.push(level);
    const after: DAGNode[] = [];
    for (const { id } of level) {
      for (const user of users.get(id) ?? []) {
        const left = open.get(user.id)! - 1;
        open.set(user.id, left);
        if (left === 0) after.push(user);
      }
    }
    level = after;
  }
  return levels;
}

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
  contest(
    "lru-cache",
    "lru-cache",
    {
      // Two times the capacity, as in the case of the LRU map
      fill: ({ numbers }) => {
        const cache = lruCache<number, number>(numbers.length);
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
    "ttl-map",
    "lru-cache",
    {
      fill: ({ numbers }) => filledMap(ttlMap<number, number>({ ttl: LONG, clock: CLOCK })(hashMap<number, number>()), numbers),
      works: { read: (map, { order }) => reads(order, (key) => map.get(key)) },
    },
    LIMITED,
  ),
  contest(
    "ttl-cache",
    "lru-cache",
    {
      fill: ({ numbers }) => filledMap(ttlCache<number, number>(LONG, { clock: CLOCK }), numbers),
      works: { read: (cache, { order }) => reads(order, (key) => cache.get(key)) },
    },
    LIMITED,
  ),
  contest(
    "ttl-collection",
    "lru-cache",
    {
      fill: ({ numbers }) => {
        const set = ttlCollection<number>({ ttl: LONG, clock: CLOCK })(hashSet<number>());
        for (const x of numbers) set.add(x);
        return set;
      },
      works: { read: (set, { order }) => reads(order, (x) => (set.contains(x) ? x : 0)), loop: unordered },
    },
    {
      fill: ({ numbers }) => filledLruCache({ max: numbers.length, ttl: LONG }, numbers),
      works: { read: (cache, { order }) => reads(order, (x) => (cache.has(x) ? x : 0)), loop: (cache) => unordered(cache.keys()) },
    },
  ),
  contest(
    "async-queue",
    "denque",
    {
      fill: ({ numbers }) => {
        const queue = asyncQueue<number>();
        for (const x of numbers) queue.tryPut(x);
        return queue;
      },
      works: { queue: (queue, { numbers }) => reads(numbers, (x) => (queue.tryPut(x), queue.tryTake())) },
    },
    {
      fill: ({ numbers }) => {
        const queue = new Denque<number>();
        for (const x of numbers) queue.push(x);
        return queue;
      },
      works: { queue: (queue, { numbers }) => reads(numbers, (x) => (queue.push(x), queue.shift())) },
    },
  ),
  contest(
    "range-set",
    "Set",
    {
      fill: (data) => normalizeRanges(rangesAtZero(data)),
      works: {
        join: (set, { numbers }) => rangeLength(unionRanges(set, rangesOf(numbers, SPAN / 2))),
        missing: (set, { numbers }) => rangeLength(missingRanges({ start: 0, end: numbers.length * STEP }, set)),
      },
    },
    {
      fill: ({ numbers }) => integersOf(numbers, 0),
      works: {
        join: (set, { numbers }) => {
          const both = new Set(set);
          for (const at of integersOf(numbers, SPAN / 2)) both.add(at);
          return both.size;
        },
        missing: (set, { numbers }) => {
          let missing = 0;
          for (let at = 0; at < numbers.length * STEP; at++) if (!set.has(at)) missing++;
          return missing;
        },
      },
    },
  ),
  contest(
    "bag",
    "Map",
    {
      fill: (data) => bagOf(itemsOf(data)),
      works: {
        read: (bag, { numbers, texts }) => reads(numbers, (x) => bag[texts[x >> 1]!]),
        join: (bag) => unordered(Object.values(bagMonoid.combine(bag, bag))),
      },
    },
    {
      fill: (data) => {
        const counts = new Map<string, number>();
        for (const item of itemsOf(data)) counts.set(item, (counts.get(item) ?? 0) + 1);
        return counts;
      },
      works: {
        read: (counts, { numbers, texts }) => reads(numbers, (x) => counts.get(texts[x >> 1]!)),
        join: (counts) => {
          const both = new Map(counts);
          for (const [item, count] of counts) both.set(item, (both.get(item) ?? 0) + count);
          return unordered(both.values());
        },
      },
    },
  ),
  contest(
    "tree",
    "recursion",
    {
      fill: ({ numbers }) => balancedTree<Tree<number>>(numbers, treeOf),
      works: { fold: (tree) => foldTree<number, number>(tree, (value, sums) => sums.reduce((a, b) => a + b, value)) },
    },
    { fill: ({ numbers }) => balancedTree<Tree<number>>(numbers, (value, children) => ({ value, children })), works: { fold: sumOf } },
  ),
  contest(
    "summed-tree",
    "recursion",
    {
      fill: ({ numbers }) => balancedTree<ReturnType<typeof SUMS.node>>(numbers, SUMS.node),
      works: {
        edit: (tree, { order }) => {
          let edited = tree;
          return reads(order.slice(0, QUERIES), (at) => {
            edited = SUMS.edit(edited, pathTo(at), ({ children }) => SUMS.node(0, children));
            return edited.summary;
          });
        },
      },
    },
    {
      fill: ({ numbers }) => balancedTree<Tree<number>>(numbers, (value, children) => ({ value, children })),
      works: {
        edit: (tree, { order }) => {
          let edited = tree;
          return reads(order.slice(0, QUERIES), (at) => {
            edited = withValue(edited, pathTo(at), 0);
            return sumOf(edited);
          });
        },
      },
    },
  ),
  contest(
    "dag",
    "Map",
    {
      fill: (data) => buildLeveledDAG(graphNodes(data)),
      check: ({ levels }) => levelHash(levels),
      works: {},
    },
    { fill: (data) => nativeLevels(graphNodes(data)), check: levelHash, works: {} },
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
