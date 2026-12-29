/**
 * The steps and the checks of the methods that one class has and its interface does not. Examples are the algebra of the
 * sets, the reads by place of the trees, and the capacity of `ArrayList`. The laws of the layers do not use them,
 * because a layer promises only its interface.
 */

import * as fc from "fast-check";
import { expect } from "vitest";
import type { ArrayDeque } from "../impl/array-deque.js";
import type { ArrayList } from "../impl/array-list.js";
import type { HashMap } from "../impl/hash-map.js";
import type { HashSet } from "../impl/hash-set.js";
import type { LinkedHashMap } from "../impl/linked-hash-map.js";
import type { LinkedList } from "../impl/linked-list.js";
import type { priorityQueue } from "../impl/priority-queue.js";
import type { TreeMap } from "../impl/tree-map.js";
import type { TreeSet } from "../impl/tree-set.js";
import type { Entry } from "../interfaces/map.js";
import { defaultEq, defaultHash } from "../utils/defaults.js";
import { smallInt, step, type Step } from "./model.js";

/** The laws of the methods of one class: more steps, and more reads after each step. */
export interface Own<S, M> {
  readonly steps?: fc.Arbitrary<Step<S, M>>;
  readonly check?: (sut: S, model: M) => void;
}

const ascending = (elements: Iterable<number>): number[] => [...elements].sort((a, b) => a - b);

/** This function reads a method that throws on an empty structure. It gives `undefined` when the method throws. */
function orUndefined<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}

/** The list class on an array: its capacity is a part of its public API. */
export const arrayListOwn: Own<ArrayList<number>, number[]> = {
  steps: fc.oneof(
    fc.nat(100).map((capacity) =>
      step<ArrayList<number>, number[]>(`ensureCapacity(${capacity})`, (s) => {
        s.ensureCapacity(capacity);
        expect(s.capacity).toBeGreaterThanOrEqual(capacity);
      }),
    ),
    fc.constant(
      step<ArrayList<number>, number[]>("trimToSize()", (s, m) => {
        s.trimToSize();
        expect(s.capacity).toBe(m.length);
      }),
    ),
  ),
  check: (s, m) => {
    expect(s.eq).toBe(defaultEq);
    expect(s.capacity).toBeGreaterThanOrEqual(m.length);
  },
};

export const linkedListOwn: Own<LinkedList<number>, number[]> = {
  check: (s, m) => {
    expect(s.eq).toBe(defaultEq);
    expect(s.toString()).toBe(`LinkedList[${m.join(", ")}]`);
  },
};

export const arrayDequeOwn: Own<ArrayDeque<number>, number[]> = {
  check: (s, m) => {
    expect(s.eq).toBe(defaultEq);
    // One place of the ring stays empty
    expect(s.capacity).toBeGreaterThan(m.length);
    expect(s.toString()).toBe(`ArrayDeque[${m.join(", ")}]`);
  },
};

type Heap = ReturnType<typeof priorityQueue<number>>;

export const priorityQueueOwn: Own<Heap, number[]> = {
  steps: fc.constant(
    step<Heap, number[]>("clone()", (s, m) => {
      const copy = s.clone();
      expect(copy.toSortedArray()).toEqual(ascending(m));
      copy.add(1000);
      expect(s.contains(1000)).toBe(false);
    }),
  ),
  check: (s, m) => {
    expect([s.comparator(1, 2), s.compare, s.eq]).toEqual([-1, s.comparator, defaultEq]);
    // The text has the elements in the order of the heap, so only their count and their set are in the law
    expect(ascending((s.toString().match(/-?\d+/g) ?? []).map(Number))).toEqual(ascending(m));
  },
};

/** The methods that both set classes have. */
interface Algebra extends Iterable<number> {
  union(other: Iterable<number>): Iterable<number>;
  intersection(other: Iterable<number>): Iterable<number>;
  difference(other: Iterable<number>): Iterable<number>;
  symmetricDifference(other: Iterable<number>): Iterable<number>;
  isSubsetOf(other: Iterable<number>): boolean;
  isSupersetOf(other: Iterable<number>): boolean;
  isDisjointFrom(other: Iterable<number>): boolean;
}

/** An operation of two sets changes neither of them. The other set is some elements of this set and some other elements. */
const algebraSteps: fc.Arbitrary<Step<Algebra, Set<number>>> = fc
  .tuple(fc.constantFrom("none", "some", "all"), fc.array(smallInt, { maxLength: 8 }))
  .map(([share, others]) =>
    step("the algebra with another set", (s, m) => {
      const shared = share === "none" ? [] : [...m].filter((x) => share === "all" || x % 2 === 0);
      const other = [...shared, ...others];
      const has = new Set(other);
      const before = [...s];
      // A generator gives its elements one time only
      const once = function* (): Generator<number> {
        yield* other;
      };
      expect(ascending(s.union(once()))).toEqual(ascending(new Set([...m, ...other])));
      expect(ascending(s.intersection(once()))).toEqual(ascending([...m].filter((x) => has.has(x))));
      expect(ascending(s.difference(once()))).toEqual(ascending([...m].filter((x) => !has.has(x))));
      expect(ascending(s.symmetricDifference(once()))).toEqual(ascending([...[...m].filter((x) => !has.has(x)), ...[...has].filter((x) => !m.has(x))]));
      expect(s.isSubsetOf(once())).toBe([...m].every((x) => has.has(x)));
      expect(s.isSupersetOf(once())).toBe(other.every((x) => m.has(x)));
      expect(s.isDisjointFrom(once())).toBe(!other.some((x) => m.has(x)));
      expect([...s]).toEqual(before);
    }),
  );

export const hashSetOwn: Own<HashSet<number>, Set<number>> = {
  steps: fc.oneof(
    algebraSteps,
    fc.constant(
      step<HashSet<number>, Set<number>>("clone()", (s, m) => {
        const copy = s.clone();
        expect(ascending(copy)).toEqual(ascending(m));
        copy.add(1000);
        expect(s.contains(1000)).toBe(false);
      }),
    ),
  ),
  check: (s, m) => {
    expect(s.eq).toBe(defaultEq);
    expect(s.getStats().size).toBe(m.size);
    expect(s.toString()).toBe(`HashSet{${[...s].join(", ")}}`);
  },
};

/** The keys of a sorted structure around a place, from its sorted keys. */
const around = (keys: readonly number[], at: number) => ({
  floor: keys.findLast((x) => x <= at),
  ceiling: keys.find((x) => x >= at),
  lower: keys.findLast((x) => x < at),
  higher: keys.find((x) => x > at),
});

/** Two places, the first one not after the second one. */
const range = fc.tuple(smallInt, smallInt).map(([a, b]): [number, number] => [Math.min(a, b), Math.max(a, b)]);

export const treeSetOwn: Own<TreeSet<number>, Set<number>> = {
  steps: fc.oneof(
    algebraSteps,
    range.map(([from, to]) =>
      step<TreeSet<number>, Set<number>>(`the parts at ${from} and ${to}`, (s, m) => {
        const keys = ascending(m);
        expect([...s.headSet(to)]).toEqual(keys.filter((x) => x < to));
        expect([...s.tailSet(from)]).toEqual(keys.filter((x) => x >= from));
        expect([...s.subSet(from, to)]).toEqual(keys.filter((x) => x >= from && x < to));
        expect([...s.descendingSet()]).toEqual(keys.toReversed());
      }),
    ),
    fc.boolean().map((first) =>
      step<TreeSet<number>, Set<number>>(first ? "pollFirst()" : "pollLast()", (s, m) => {
        const expected = ascending(m).at(first ? 0 : -1);
        expect(first ? s.pollFirst() : s.pollLast()).toBe(expected);
        if (expected !== undefined) m.delete(expected);
      }),
    ),
  ),
  check: (s, m) => {
    const keys = ascending(m);
    expect([s.comparator(1, 2), s.eq]).toEqual([-1, defaultEq]);
    expect([orUndefined(() => s.first()), orUndefined(() => s.last())]).toEqual([keys[0], keys.at(-1)]);
    expect([...s.descendingIterator()]).toEqual(keys.toReversed());
    for (const at of [-7, 0, 6]) {
      expect({ floor: s.floor(at), ceiling: s.ceiling(at), lower: s.lower(at), higher: s.higher(at) }).toEqual(around(keys, at));
    }
    expect(s.toString()).toBe(`TreeSet{${keys.join(", ")}}`);
  },
};

export const hashMapOwn: Own<HashMap<number, string>, Map<number, string>> = {
  check: (s, m) => {
    expect([s.keyEq(1, 1), s.keyEq(1, 2), s.valueEq]).toEqual([true, false, defaultEq]);
    expect(s.loadFactor).toBe(m.size / s.capacity);
    const { size, capacity, loadFactor, emptyBuckets, maxChainLength } = s.getStats();
    expect({ size, capacity, loadFactor }).toEqual({ size: m.size, capacity: s.capacity, loadFactor: s.loadFactor });
    // The full buckets hold each entry, and no chain is longer than the longest one
    expect((capacity - emptyBuckets) * maxChainLength).toBeGreaterThanOrEqual(m.size);
  },
};

const entriesOf = (m: Map<number, string>): Entry<number, string>[] => Array.from(m, ([key, value]) => ({ key, value }));

export const linkedHashMapOwn = (hash: (key: number) => number = defaultHash): Own<LinkedHashMap<number, string>, Map<number, string>> => ({
  check: (s, m) => {
    expect([s.eq(1, 1), s.eq(1, 2), s.keyEq, s.valueEq, s.hash]).toEqual([true, false, s.eq, defaultEq, hash]);
    expect([-3, 0, 5].map((k) => s.containsKey(k))).toEqual([-3, 0, 5].map((k) => m.has(k)));
    expect(s.toArray()).toEqual(entriesOf(m));
    expect(s.toString()).toBe(`LinkedHashMap{${Array.from(m, ([k, v]) => `${k}=${v}`).join(", ")}}`);
  },
});

export const treeMapOwn: Own<TreeMap<number, string>, Map<number, string>> = {
  steps: fc.oneof(
    range.map(([from, to]) =>
      step<TreeMap<number, string>, Map<number, string>>(`the parts at ${from} and ${to}`, (s, m) => {
        const entries = entriesOf(m).sort((a, b) => a.key - b.key);
        expect([...s.headMap(to)]).toEqual(entries.filter(({ key }) => key < to));
        expect([...s.tailMap(from)]).toEqual(entries.filter(({ key }) => key >= from));
        expect([...s.subMap(from, to)]).toEqual(entries.filter(({ key }) => key >= from && key < to));
        expect([...s.descendingMap()]).toEqual(entries.toReversed());
      }),
    ),
    fc.boolean().map((first) =>
      step<TreeMap<number, string>, Map<number, string>>(first ? "pollFirstEntry()" : "pollLastEntry()", (s, m) => {
        const key = ascending(m.keys()).at(first ? 0 : -1);
        expect(first ? s.pollFirstEntry() : s.pollLastEntry()).toEqual(key === undefined ? undefined : { key, value: m.get(key) });
        if (key !== undefined) m.delete(key);
      }),
    ),
  ),
  check: (s, m) => {
    const entries = entriesOf(m).sort((a, b) => a.key - b.key);
    const keys = entries.map(({ key }) => key);
    const entryAt = (key: number | undefined): Entry<number, string> | undefined => entries.find((entry) => entry.key === key);
    expect([s.comparator(1, 2), s.keyEq(1, 1), s.keyEq(1, 2), s.valueEq]).toEqual([-1, true, false, defaultEq]);
    expect([orUndefined(() => s.firstKey()), orUndefined(() => s.lastKey())]).toEqual([keys[0], keys.at(-1)]);
    expect([s.firstEntry(), s.lastEntry()]).toEqual([entries[0], entries.at(-1)]);
    expect([...s.descendingKeys()]).toEqual(keys.toReversed());
    for (const at of [-7, 0, 6]) {
      const near = around(keys, at);
      expect({ floor: s.floorKey(at), ceiling: s.ceilingKey(at), lower: s.lowerKey(at), higher: s.higherKey(at) }).toEqual(near);
      expect([s.floorEntry(at), s.ceilingEntry(at), s.lowerEntry(at), s.higherEntry(at)]).toEqual([near.floor, near.ceiling, near.lower, near.higher].map(entryAt));
      expect(s.containsKey(at)).toBe(m.has(at));
    }
    expect(s.toArray()).toEqual(entries);
    expect(s.toString()).toBe(`TreeMap{${entries.map(({ key, value }) => `${key}=${value}`).join(", ")}}`);
  },
};
