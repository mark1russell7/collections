/**
 * A bulk operation reads its argument one time, before its first change (C10). So the argument can be the structure
 * itself, a view of the structure, or a generator that reads the structure. Before, some of these calls had no end,
 * and some left elements in the structure.
 */

import { describe, expect, it } from "vitest";
import { readonly } from "../behaviors/readonly.js";
import { compose } from "../core/middleware.js";
import { map, take } from "../fx/iter.js";
import { arrayDeque } from "../impl/array-deque.js";
import { arrayList } from "../impl/array-list.js";
import { hashSet } from "../impl/hash-set.js";
import { linkedList } from "../impl/linked-list.js";
import { priorityQueue } from "../impl/priority-queue.js";
import { treeSet } from "../impl/tree-set.js";
import type { Collection } from "../interfaces/collection.js";

const elements = Array.from({ length: 20 }, (_, i) => i);
const byValue = (a: number, b: number): number => a - b;

/** The bound stops a loop with no end: the result then has too many elements. */
const bounded = (xs: Iterable<number>): Iterable<number> => take(xs, 1000);

const structures: [string, () => Collection<number>, boolean][] = [
  ["ArrayList", () => arrayList(elements), false],
  ["LinkedList", () => linkedList(elements), false],
  ["ArrayDeque", () => arrayDeque(elements), false],
  ["PriorityQueue", () => priorityQueue(elements), false],
  ["HashSet", () => hashSet(elements), true],
  ["TreeSet", () => treeSet(elements), true],
];

const readers: [string, (base: Collection<number>) => Iterable<number>][] = [
  ["itself", (base) => base],
  ["a readonly view of it", (base) => compose(readonly<Collection<number>>())(base)],
  ["a generator over it", (base) => map(base, (x) => x)],
];

describe.each(structures)("the bulk operations of %s", (_, create, isSet) => {
  it.each(readers)("addAll of %s adds each element one time", (_name, read) => {
    const base = create();
    expect(base.addAll(bounded(read(base)))).toBe(!isSet);
    expect(base.toArray().sort(byValue)).toEqual(isSet ? elements : elements.flatMap((x) => [x, x]));
  });

  it.each(readers)("removeAll of %s removes each element", (_name, read) => {
    const base = create();
    expect(base.removeAll(read(base))).toBe(true);
    expect(base.toArray()).toEqual([]);
  });

  it.each(readers)("retainAll and containsAll of %s change nothing", (_name, read) => {
    const base = create();
    expect(base.containsAll(read(base))).toBe(true);
    expect(base.retainAll(read(base))).toBe(false);
    expect(base.toArray().sort(byValue)).toEqual(elements);
  });
});

it("insertAll of a list into itself inserts its elements one time", () => {
  for (const list of [arrayList([1, 2, 3]), linkedList([1, 2, 3])]) {
    list.insertAll(1, list);
    expect(list.toArray()).toEqual([1, 1, 2, 3, 2, 3]);
  }
});
