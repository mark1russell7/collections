// A removed node of a linked list has no links, because its links keep later nodes alive. A loop that stands on a removed
// node goes on to the next one, so the node keeps its links while a loop runs.

import { describe, expect, it } from "vitest";
import { readonly } from "../behaviors/readonly.js";
import { compose } from "../core/middleware.js";
import { deepEq, defaultHash } from "../utils/defaults.js";
import { linkedList, type LinkedList } from "./linked-list.js";

interface Links {
  readonly value: number;
  readonly prev: Links | null;
  readonly next: Links | null;
}

/** This function gives the nodes of a list, in their order. */
const nodesOf = (list: LinkedList<number>): Links[] => {
  const nodes: Links[] = [];
  for (let node = (list as unknown as { _head: Links | null })._head; node !== null; node = node.next) nodes.push(node);
  return nodes;
};

const removals: readonly (readonly [string, number, (list: LinkedList<number>) => unknown])[] = [
  ["shift", 0, (list) => list.shift()],
  ["pop", 3, (list) => list.pop()],
  ["removeAt", 1, (list) => list.removeAt(1)],
  ["remove", 2, (list) => list.remove(2)],
];

describe("a removed node of a LinkedList", () => {
  it.each(removals)("%s cuts its links", (_, index, remove) => {
    const list = linkedList([0, 1, 2, 3]);
    const node = nodesOf(list)[index]!;
    remove(list);
    expect(list.toArray()).toEqual([0, 1, 2, 3].filter((x) => x !== index));
    expect([node.prev, node.next]).toEqual([null, null]);
  });

  it("keeps its links while a loop runs, and a loop that removes each element reads them all", () => {
    for (const loop of [
      (list: LinkedList<number>, seen: (x: number) => void) => {
        for (const x of list) seen(x);
      },
      (list: LinkedList<number>, seen: (x: number) => void) => list.forEach(seen),
    ]) {
      const list = linkedList([0, 1, 2, 3]);
      const read: number[] = [];
      loop(list, (x) => {
        read.push(x);
        list.shift();
      });
      expect(read).toEqual([0, 1, 2, 3]);
      expect(list.size).toBe(0);
    }
  });

  it("a loop reads a frozen list and a readonly view", () => {
    const deep = linkedList([1, 2]);
    for (const key of Reflect.ownKeys(deep)) Object.freeze(Reflect.get(deep, key));
    for (const list of [Object.freeze(linkedList([1, 2])), Object.freeze(deep), compose(readonly<LinkedList<number>>())(linkedList([1, 2]))]) {
      expect([...list]).toEqual([1, 2]);
      const read: number[] = [];
      list.forEach((x) => read.push(x));
      expect(read).toEqual([1, 2]);
    }
  });

  it("a loop does not change the equality or the hash of the list", () => {
    const list = linkedList([1, 2]);
    const hash = defaultHash(list);
    let turns = 0;
    for (const _ of list) {
      turns++;
      expect(deepEq(list, linkedList([1, 2]))).toBe(true);
      expect(defaultHash(list)).toBe(hash);
    }
    expect(turns).toBe(2);
  });

  it("keeps its links for an iterator that stopped in the middle, and that iterator can go on", () => {
    const list = linkedList([0, 1, 2, 3]);
    const iterator = list[Symbol.iterator]();
    expect(iterator.next().value).toBe(0);
    const node = nodesOf(list)[0]!;
    list.shift();
    list.shift();
    expect(node.next).not.toBeNull();
    expect([iterator.next().value, iterator.next().value, iterator.next().value]).toEqual([1, 2, 3]);
    expect(iterator.next().done).toBe(true);
    const last = nodesOf(list)[0]!;
    list.shift();
    expect(last.next).toBeNull();
  });

  it("cuts its links again after a loop ends early or throws", () => {
    const list = linkedList([0, 1, 2, 3]);
    for (const _ of list) break;
    expect(() =>
      list.forEach(() => {
        throw new Error("stop");
      }),
    ).toThrow("stop");
    const node = nodesOf(list)[0]!;
    list.shift();
    expect(node.next).toBeNull();
  });
});
