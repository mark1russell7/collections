/**
 * The parts of the List contract that a random sequence does not show: bad indexes, an equality of the list, the copy
 * that `subList` gives, and the capacity of ArrayList. The random sequences are in `structures.test.ts`.
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { arrayList } from "../impl/array-list.js";
import { linkedList } from "../impl/linked-list.js";

for (const [name, create] of [
  ["ArrayList", () => arrayList<number>()],
  ["LinkedList", () => linkedList<number>()],
] as const) {
  describe(`${name} follows the List contract`, () => {
    it("throws a RangeError for an index that is not a whole number in the list, and does not change", async () => {
      const bad = fc.oneof(fc.constantFrom(Number.NaN, Infinity, -Infinity, -1, 0.5, 1.5, 4), fc.double().filter((x) => !Number.isInteger(x)));
      await fc.assert(
        fc.property(bad, (index) => {
          const list = create();
          list.addAll([10, 20, 30]);
          for (const call of [
            () => list.get(index),
            () => list.set(index, 1),
            () => list.insert(index, 1),
            () => list.insertAll(index, [1]),
            () => list.removeAt(index),
            () => list.removeRange(index, 3),
            () => list.removeRange(0, index),
            () => list.subList(index, 3),
            () => list.subList(0, index),
          ]) {
            expect(call).toThrow(RangeError);
          }
          expect(list.toArray()).toEqual([10, 20, 30]);
        }),
      );
    });

    it("compares with its own equality", () => {
      const list = (name === "ArrayList" ? arrayList : linkedList)<number>({ eq: (a, b) => a % 10 === b % 10 });
      list.addAll([1, 2, 11, 3]);
      expect(list.lastIndexOf(21)).toBe(2);
      expect(list.subList(0, 2).contains(12)).toBe(true);
      expect(list.retainAll([21, 33])).toBe(true);
      expect(list.toArray()).toEqual([1, 11, 3]);
      expect(list.removeAll([31])).toBe(true);
      expect(list.toArray()).toEqual([3]);
    });

    it("subList gives a copy of a range, not a view (D1)", () => {
      const list = create();
      list.addAll([0, 1, 2, 3, 4, 5]);
      const part = list.subList(1, 4);
      expect(part.toArray()).toEqual([1, 2, 3]);
      part.set(0, 9);
      list.set(2, 8);
      expect(list.toArray()).toEqual([0, 1, 8, 3, 4, 5]);
      expect(part.toArray()).toEqual([9, 2, 3]);
      expect(() => list.subList(4, 1)).toThrow(RangeError);
    });
  });
}

describe("the capacity of ArrayList", () => {
  it("grows before the array is full, and trimToSize gives the memory back", () => {
    const list = arrayList<number>({ initialCapacity: 2 });
    expect(list.capacity).toBe(2);
    list.addAll([1, 2]);
    expect(list.capacity).toBe(2);
    list.add(3);
    expect(list.capacity).toBe(4);
    list.ensureCapacity(100);
    expect(list.capacity).toBe(100);
    list.ensureCapacity(1);
    expect(list.capacity).toBe(100);
    list.trimToSize();
    expect(list.capacity).toBe(3);
    expect(list.toArray()).toEqual([1, 2, 3]);
    list.push(4);
    expect(list.toArray()).toEqual([1, 2, 3, 4]);
  });

  it("keeps no reference to a removed element", () => {
    const slots = (list: unknown): unknown[] => [...(list as { _array: unknown[] })._array].filter((x) => x !== undefined);
    const list = arrayList([1, 2, 3, 4, 5, 6, 7, 8]);
    list.removeAt(0);
    list.pop();
    list.removeRange(0, 2);
    list.removeAll([4]);
    list.retainAll([5, 6]);
    expect(slots(list)).toEqual([5, 6]);
    list.clear();
    expect(slots(list)).toEqual([]);
  });
});
