/**
 * The meaning of `deepEq`: an equivalence over each value, with the rules of its doc comment.
 */

import * as fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import { combineHashes, deepEq, defaultHash, eqBy, hashBy, hashNumber, hashString, shallowEq } from "./defaults.js";

/** Values of each kind that `deepEq` compares by value. Small domains, so that equal pairs occur. */
const valueOf = (leaf: fc.Arbitrary<unknown>): fc.Arbitrary<unknown> =>
  fc.letrec<{ value: unknown }>((tie) => ({
    value: fc.oneof(
      { maxDepth: 3, depthIdentifier: "value" },
      leaf,
      fc.integer({ min: 0, max: 3 }).map((time) => new Date(time)),
      fc.constantFrom(/a/, /a/g, /b/).map((pattern) => new RegExp(pattern)),
      fc.array(fc.integer({ min: 0, max: 2 }), { maxLength: 3 }).map((bytes) => Uint8Array.from(bytes)),
      fc.array(fc.constantFrom(0, 1, Number.NaN), { maxLength: 3 }).map((numbers) => Float64Array.from(numbers)),
      fc.array(tie("value"), { maxLength: 3 }),
      fc.dictionary(fc.constantFrom("a", "b", "c"), tie("value"), { maxKeys: 3, noNullPrototype: true }),
      fc.array(tie("value"), { maxLength: 3 }).map((items) => new Set(items)),
      fc.array(fc.tuple(tie("value"), tie("value")), { maxLength: 3 }).map((entries) => new Map(entries)),
    ),
  })).value;

const smallLeaf = fc.constantFrom<unknown>(0, -0, 1, Number.NaN, "a", null, undefined, true, 1n);
const anyLeaf = fc.oneof(smallLeaf, fc.double(), fc.string(), fc.bigInt());

describe("deepEq is an equivalence", () => {
  it("is reflexive, for the value and for a copy of it", async () => {
    await fc.assert(
      fc.property(valueOf(anyLeaf), (value) => {
        expect(deepEq(value, value)).toBe(true);
        expect(deepEq(value, structuredClone(value))).toBe(true);
      }),
    );
  });

  it("is symmetric", async () => {
    await fc.assert(
      fc.property(valueOf(smallLeaf), valueOf(smallLeaf), (a, b) => {
        expect(deepEq(a, b)).toBe(deepEq(b, a));
      }),
    );
  });

  it("is transitive", async () => {
    await fc.assert(
      fc.property(valueOf(smallLeaf), valueOf(smallLeaf), valueOf(smallLeaf), (a, b, c) => {
        if (deepEq(a, b) && deepEq(b, c)) expect(deepEq(a, c)).toBe(true);
      }),
      { numRuns: 500 },
    );
  });

  it("does not depend on the order of the entries of a map, a set or an object", async () => {
    const entries = fc.uniqueArray(fc.tuple(fc.string(), valueOf(smallLeaf)), { selector: ([key]) => key, maxLength: 5 });
    await fc.assert(
      fc.property(entries, (list) => {
        const backward = [...list].reverse();
        expect(deepEq(new Map(list), new Map(backward))).toBe(true);
        expect(deepEq(new Set(list), new Set(backward))).toBe(true);
        expect(deepEq(Object.fromEntries(list), Object.fromEntries(backward))).toBe(true);
      }),
    );
  });
});

describe("deepEq leaves", () => {
  it("uses SameValueZero", () => {
    expect(deepEq(Number.NaN, Number.NaN)).toBe(true);
    expect(deepEq(0, -0)).toBe(true);
    expect(deepEq([Number.NaN], [Number.NaN])).toBe(true);
    expect(deepEq(1, "1")).toBe(false);
    expect(deepEq(null, undefined)).toBe(false);
    expect(deepEq(null, {})).toBe(false);
    expect(deepEq({}, null)).toBe(false);
    expect(deepEq(1n, 1)).toBe(false);
  });

  it("compares functions by identity", () => {
    const f = (): number => 1;
    expect(deepEq(f, f)).toBe(true);
    expect(deepEq(f, (): number => 1)).toBe(false);
  });
});

describe("deepEq objects with internal state", () => {
  it("compares dates by time, and two invalid dates are equal", () => {
    expect(deepEq(new Date(1), new Date(1))).toBe(true);
    expect(deepEq(new Date(1), new Date(2))).toBe(false);
    expect(deepEq(new Date(Number.NaN), new Date(Number.NaN))).toBe(true);
  });

  it("compares regular expressions by source and flags, not by lastIndex", () => {
    expect(deepEq(/a/g, /a/g)).toBe(true);
    expect(deepEq(/a/g, /a/i)).toBe(false);
    expect(deepEq(/a/, /b/)).toBe(false);
    const moved = /a/g;
    moved.lastIndex = 3;
    expect(deepEq(moved, /a/g)).toBe(true);
  });

  it("compares maps and sets by content", () => {
    expect(deepEq(new Map([["a", 1]]), new Map([["a", 1]]))).toBe(true);
    expect(deepEq(new Map([["a", 1]]), new Map([["a", 2]]))).toBe(false);
    expect(deepEq(new Map([["a", 1]]), new Map([["b", 1]]))).toBe(false);
    expect(deepEq(new Map([["a", 1]]), new Map())).toBe(false);
    expect(deepEq(new Map([[{ k: 1 }, "x"]]), new Map([[{ k: 1 }, "x"]]))).toBe(true);
    expect(deepEq(new Map([[{ k: 1 }, "x"]]), new Map([[{ k: 1 }, "y"]]))).toBe(false);
    expect(deepEq(new Set([1, 2]), new Set([2, 1]))).toBe(true);
    expect(deepEq(new Set([1, 2]), new Set([1, 3]))).toBe(false);
    expect(deepEq(new Set([Number.NaN]), new Set([Number.NaN]))).toBe(true);
    expect(deepEq(new Set([{ k: 1 }, { k: 2 }]), new Set([{ k: 2 }, { k: 1 }]))).toBe(true);
    expect(deepEq(new Set([{ k: 1 }, { k: 2 }]), new Set([{ k: 2 }, { k: 3 }]))).toBe(false);
    expect(deepEq(new Set([{ k: 1 }, { k: 1 }]), new Set([{ k: 1 }, { k: 2 }]))).toBe(false);
  });

  it("compares binary data by element or byte", () => {
    expect(deepEq(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(deepEq(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(deepEq(new Uint8Array([1]), new Uint8Array([1, 0]))).toBe(false);
    expect(deepEq(new Uint8Array([1]), new Int8Array([1]))).toBe(false);
    expect(deepEq(new Float64Array([Number.NaN, 0]), new Float64Array([Number.NaN, -0]))).toBe(true);
    expect(deepEq(new BigInt64Array([1n]), new BigInt64Array([1n]))).toBe(true);
    expect(deepEq(new BigInt64Array([1n]), new BigInt64Array([2n]))).toBe(false);
    expect(deepEq(new Uint8Array([1]).buffer, new Uint8Array([1]).buffer)).toBe(true);
    expect(deepEq(new Uint8Array([1]).buffer, new Uint8Array([2]).buffer)).toBe(false);
    expect(deepEq(new SharedArrayBuffer(1), new SharedArrayBuffer(1))).toBe(true);
    expect(deepEq(new SharedArrayBuffer(1), new SharedArrayBuffer(2))).toBe(false);
    const view = (byte: number): DataView => new DataView(new Uint8Array([0, byte, 0]).buffer, 1, 1);
    expect(deepEq(view(1), view(1))).toBe(true);
    expect(deepEq(view(1), view(2))).toBe(false);
  });

  it("compares errors by name, message and cause, and boxed values by value", () => {
    expect(deepEq(new Error("a"), new Error("a"))).toBe(true);
    expect(deepEq(new Error("a"), new Error("b"))).toBe(false);
    expect(deepEq(new Error("a", { cause: 1 }), new Error("a", { cause: 2 }))).toBe(false);
    expect(deepEq(new Error("a"), new TypeError("a"))).toBe(false);
    expect(deepEq(Object(1), Object(1))).toBe(true);
    expect(deepEq(Object(1), Object(2))).toBe(false);
    expect(deepEq(Object("a"), Object("b"))).toBe(false);
    expect(deepEq(Object(true), Object(false))).toBe(false);
    expect(deepEq(Object(1n), Object(2n))).toBe(false);
    expect(deepEq(Object(Symbol.iterator), Object(Symbol.iterator))).toBe(true);
    expect(deepEq(Object(Symbol.iterator), Object(Symbol.asyncIterator))).toBe(false);
  });

  it("compares the extra keys of an object with internal state", () => {
    const tagged = (tag: string): Date => Object.assign(new Date(1), { tag });
    expect(deepEq(tagged("a"), tagged("a"))).toBe(true);
    expect(deepEq(tagged("a"), tagged("b"))).toBe(false);
  });

  it("compares objects whose state it cannot read by identity", () => {
    const made = [(): object => Promise.resolve(1), (): object => new WeakMap(), (): object => new WeakSet(), (): object => new WeakRef({})];
    for (const make of made) {
      const value = make();
      expect(deepEq(value, value)).toBe(true);
      expect(deepEq(value, make())).toBe(false);
    }
  });
});

describe("deepEq plain objects and arrays", () => {
  class Point {
    readonly x: number;

    constructor(x: number) {
      this.x = x;
    }
  }

  it("needs the same prototype on both sides", () => {
    expect(deepEq(new Point(1), new Point(1))).toBe(true);
    expect(deepEq(new Point(1), { x: 1 })).toBe(false);
    expect(deepEq({}, Object.create(null))).toBe(false);
    expect(deepEq([], {})).toBe(false);
    expect(deepEq([], Object.create(Array.prototype))).toBe(false);
    expect(deepEq(Object.create(Array.prototype), [])).toBe(false);
  });

  it("compares own enumerable keys, strings and symbols", () => {
    const key = Symbol("k");
    expect(deepEq({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(deepEq({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(deepEq({ a: 1 }, { b: 1 })).toBe(false);
    expect(deepEq({ [key]: 1 }, { [key]: 1 })).toBe(true);
    expect(deepEq({ [key]: 1 }, { [key]: 2 })).toBe(false);
    expect(deepEq({ a: undefined }, { b: undefined })).toBe(false);
  });

  it("is symmetric with a key that is not enumerable", () => {
    const hidden = Object.defineProperty({ y: 1 }, "x", { value: 1, enumerable: false });
    expect(deepEq({ x: 1 }, hidden)).toBe(false);
    expect(deepEq(hidden, { x: 1 })).toBe(false);
  });

  it("compares arrays by length and index, and a hole equals undefined", () => {
    expect(deepEq([1, [2]], [1, [2]])).toBe(true);
    expect(deepEq([1, 2], [1])).toBe(false);
    expect(deepEq([1, 2], [1, 3])).toBe(false);
    // eslint-disable-next-line no-sparse-arrays -- the hole is the case under test
    expect(deepEq([1, , 3], [1, undefined, 3])).toBe(true);
  });
});

describe("deepEq cycles", () => {
  const ring = (...labels: string[]): { label: string; next?: unknown } => {
    const nodes = labels.map((label) => ({ label, next: undefined as unknown }));
    nodes.forEach((node, index) => {
      node.next = nodes[(index + 1) % nodes.length];
    });
    return nodes[0]!;
  };

  it("ends, and compares cyclic values by what they unfold to", () => {
    expect(deepEq(ring("a"), ring("a"))).toBe(true);
    expect(deepEq(ring("a"), ring("b"))).toBe(false);
    expect(deepEq(ring("a", "b"), ring("a", "b"))).toBe(true);
    expect(deepEq(ring("a", "b"), ring("a", "c"))).toBe(false);
    expect(deepEq(ring("a"), ring("a", "a"))).toBe(true);
    expect(deepEq(ring("a", "a"), ring("a"))).toBe(true);
  });

  it("handles cycles through arrays, maps and sets", () => {
    const list = (): unknown[] => {
      const value: unknown[] = [1];
      value.push(value);
      return value;
    };
    expect(deepEq(list(), list())).toBe(true);
    const map = (value: number): Map<string, unknown> => {
      const made = new Map<string, unknown>([["value", value]]);
      made.set("self", made);
      return made;
    };
    expect(deepEq(map(1), map(1))).toBe(true);
    expect(deepEq(map(1), map(2))).toBe(false);
    const set = (value: number): Set<unknown> => {
      const made = new Set<unknown>();
      made.add({ value, owner: made });
      return made;
    };
    expect(deepEq(set(1), set(1))).toBe(true);
    expect(deepEq(set(1), set(2))).toBe(false);
  });

  it("releases the pairs of a failed attempt", () => {
    // The first candidate holds the pair of the shared part and then fails on its other key
    const shared = (): { n: number } => ({ n: 1 });
    const left = new Set([{ part: shared(), tag: "x" }, { part: shared(), tag: "y" }]);
    const right = new Set([{ part: shared(), tag: "y" }, { part: shared(), tag: "x" }]);
    expect(deepEq(left, right)).toBe(true);
    const wrong = new Set([{ part: { n: 2 }, tag: "y" }, { part: shared(), tag: "x" }]);
    expect(deepEq(left, wrong)).toBe(false);
  });

  it("visits a shared part one time, so a dense graph ends", () => {
    const graph = (size: number): object[] => {
      const nodes: { links: object[] }[] = Array.from({ length: size }, () => ({ links: [] }));
      for (const node of nodes) node.links.push(...nodes);
      return nodes;
    };
    expect(deepEq(graph(64), graph(64))).toBe(true);
    const doubled = (leaf: number): unknown => {
      let value: unknown = leaf;
      for (let depth = 0; depth < 64; depth++) value = [value, value];
      return value;
    };
    expect(deepEq(doubled(0), doubled(0))).toBe(true);
    expect(deepEq(doubled(0), doubled(1))).toBe(false);
  });
});

/** A copy with the entries of each object, map and set in reverse order. Cycles are not followed. */
const reversed = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(reversed);
  if (value instanceof Set) return new Set([...value].reverse().map(reversed));
  if (value instanceof Map) return new Map([...value].reverse().map(([key, entry]) => [reversed(key), reversed(entry)]));
  if (value instanceof Date || value instanceof RegExp || ArrayBuffer.isView(value)) return structuredClone(value);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value).reverse().map(([key, entry]) => [key, reversed(entry)]));
};

describe("defaultHash follows deepEq", () => {
  it("gives a value, its copy and its reversed copy one hash", async () => {
    await fc.assert(
      fc.property(valueOf(anyLeaf), (value) => {
        expect(defaultHash(structuredClone(value))).toBe(defaultHash(value));
        expect(defaultHash(reversed(value))).toBe(defaultHash(value));
      }),
    );
  });

  it("gives each pair that deepEq accepts one hash", async () => {
    await fc.assert(
      fc.property(valueOf(smallLeaf), valueOf(smallLeaf), (a, b) => {
        if (deepEq(a, b)) expect(defaultHash(a)).toBe(defaultHash(b));
      }),
      { numRuns: 2000 },
    );
  });

  it("gives equal hashes in each rule of deepEq", () => {
    const pairs: readonly (readonly [unknown, unknown])[] = [
      [{ a: 1, b: 2 }, { b: 2, a: 1 }],
      [{ a: Number.NaN }, { a: Number.NaN }],
      [[0], [-0]],
      [[undefined], new Array(1)],
      [new Date(5), new Date(5)],
      [new Date(Number.NaN), new Date(Number.NaN)],
      [/a/g, /a/g],
      [new Map([["a", 1], ["b", 2]]), new Map([["b", 2], ["a", 1]])],
      [new Map([[{ k: 1 }, 1], [{ k: 2 }, 2]]), new Map([[{ k: 2 }, 2], [{ k: 1 }, 1]])],
      [new Set([1, 2, Number.NaN]), new Set([Number.NaN, 2, 1])],
      [new Set([{ k: 1 }, { k: 1 }]), new Set([{ k: 1 }, { k: 1 }])],
      [new Error("a", { cause: 1 }), new Error("a", { cause: 1 })],
      [Object(1), Object(1)],
      [Object("ab"), Object("ab")],
      [Float64Array.of(Number.NaN, -0), Float64Array.of(Number.NaN, 0)],
      [Uint8Array.of(1).buffer, Uint8Array.of(1).buffer],
      [new DataView(Uint8Array.of(9, 1, 2).buffer, 1), new DataView(Uint8Array.of(1, 2).buffer)],
      [Object.assign(new Date(1), { a: 1 }), Object.assign(new Date(1), { a: 1 })],
      [Object.assign([1], { extra: 1 }), [1]],
      [Object.assign(Uint8Array.of(1), { extra: 1 }), Uint8Array.of(1)],
      // Binary data with the prototype of a plain object is still binary data
      [Object.setPrototypeOf(Object.assign(Uint8Array.of(1), { extra: 1 }), null), Object.setPrototypeOf(Uint8Array.of(1), null)],
      [Object.setPrototypeOf(Object.assign(Uint8Array.of(1), { extra: 1 }), Object.prototype), Object.setPrototypeOf(Uint8Array.of(1), Object.prototype)],
    ];
    for (const [a, b] of pairs) {
      expect(deepEq(a, b)).toBe(true);
      expect(defaultHash(a)).toBe(defaultHash(b));
    }
  });

  it("ends on a cycle, and gives two equal cyclic values one hash", () => {
    const ring = (size: number): object => {
      const first: { next?: object } = {};
      let last = first;
      for (let i = 1; i < size; i++) last = { next: last };
      first.next = last;
      return first;
    };
    expect(deepEq(ring(1), ring(2))).toBe(true);
    expect(defaultHash(ring(1))).toBe(defaultHash(ring(2)));
    const list: unknown[] = [];
    list.push(list);
    const set = new Set<unknown>();
    set.add(set);
    const map = new Map<unknown, unknown>();
    map.set(map, map);
    for (const value of [list, set, map]) expect(defaultHash(value)).toBe(defaultHash(value));
  });

  it("ends on a dense graph", () => {
    const nodes: object[][] = Array.from({ length: 12 }, () => []);
    for (const node of nodes) node.push(...nodes);
    expect(defaultHash(nodes)).toBe(defaultHash(nodes));
  });

  it("gives one hash to two equal graphs that share their parts in different ways", () => {
    const layers = (copies: number): unknown => {
      let layer: unknown[] = Array.from({ length: copies }, () => [1]);
      for (let level = 0; level < 20; level++) {
        const below = layer;
        layer = Array.from({ length: copies }, () => [below[0], below[copies - 1], below[0]]);
      }
      return layer[0];
    };
    expect(deepEq(layers(1), layers(2))).toBe(true);
    expect(defaultHash(layers(1))).toBe(defaultHash(layers(2)));
  });

  // The counts of the next two tests do not depend on the clock, so they hold the gain in each run
  it("makes no memo and examines no kind for a plain object of ordinary size", () => {
    const workOf = (value: unknown): { memos: number; kinds: number; keyChecks: number } => {
      const work = { memos: 0, kinds: 0, keyChecks: 0 };
      const RealMap = Map;
      class CountedMap extends RealMap {
        constructor() {
          super();
          work.memos++;
        }
        static override [Symbol.hasInstance](candidate: unknown): boolean {
          work.kinds++;
          return Function.prototype[Symbol.hasInstance].call(RealMap, candidate);
        }
      }
      const isEnumerable = Object.prototype.propertyIsEnumerable;
      const spy = vi.spyOn(Object.prototype, "propertyIsEnumerable").mockImplementation(function (this: object, key) {
        work.keyChecks++;
        return isEnumerable.call(this, key);
      });
      vi.stubGlobal("Map", CountedMap);
      try {
        defaultHash(value);
      } finally {
        vi.unstubAllGlobals();
        spy.mockRestore();
      }
      return work;
    };
    const record = (id: number): object => ({ id, at: { x: id, y: [id] } });
    const none = { memos: 0, kinds: 0, keyChecks: 0 };
    expect(workOf(record(1))).toEqual(none);
    expect(workOf(Object.assign(Object.create(null), record(1)))).toEqual(none);
    expect(workOf(Array.from({ length: 10 }, (_, id) => record(id)))).toEqual(none);
    expect(workOf({ [Symbol.for("tag")]: 1 })).toEqual({ ...none, keyChecks: 1 });
    expect(workOf(new (class Point { x = 1; })()).kinds).toBeGreaterThan(0);
    expect(workOf(Array.from({ length: 100 }, (_, id) => record(id))).memos).toBe(1);
  });

  it("visits the nodes of a small ring a small number of times", () => {
    let visits = 0;
    const nodes = Array.from({ length: 3 }, (_, id) => ({ get id() { visits++; return id; }, prev: {}, next: {} }));
    nodes.forEach((node, i) => {
      node.prev = nodes[(i + 2) % 3]!;
      node.next = nodes[(i + 1) % 3]!;
    });
    defaultHash(nodes[0]);
    // 3 nodes at 16 depths with the memo, and the 64 visits before it
    expect(visits).toBeLessThanOrEqual(3 * 16 + 64);
  });

  it("does not exhaust the stack on a very deep value", () => {
    let list: unknown = null;
    for (let i = 0; i < 200_000; i++) list = { next: list };
    expect(Number.isInteger(defaultHash(list))).toBe(true);
  });

  it("keeps apart the values that it can tell apart", () => {
    const pairs: readonly (readonly [unknown, unknown])[] = [
      [{ a: 1, b: 2 }, { a: 2, b: 1 }],
      [[1, 2], [2, 1]],
      [[0], [0, 0]],
      [[], {}],
      [new Date(1), new Date(2)],
      [/a/, /a/g],
      [new Map([["a", 1]]), new Map([["a", 2]])],
      [new Set([1]), new Set([2])],
      [new Error("a"), new Error("b")],
      [Uint8Array.of(1), Uint8Array.of(2)],
    ];
    for (const [a, b] of pairs) expect(defaultHash(a)).not.toBe(defaultHash(b));
  });

  it("keeps the hash of each primitive", () => {
    expect(defaultHash(null)).toBe(0);
    expect(defaultHash(undefined)).toBe(1);
    expect(defaultHash(true)).toBe(1);
    expect(defaultHash(false)).toBe(0);
    expect(defaultHash(7)).toBe(7);
    expect(defaultHash(-0)).toBe(0);
    expect(defaultHash(Number.NaN)).toBe(0);
    expect(defaultHash(() => 1)).toBe(2);
  });
});

describe("shallowEq", () => {
  it("compares the own keys one level deep, with SameValueZero", () => {
    const part = [1];
    for (const [a, b, equal] of [
      [1, 1, true],
      [1, 2, false],
      [1, {}, false],
      [{}, 1, false],
      [null, {}, false],
      [{}, null, false],
      [{ a: 1 }, { a: 1 }, true],
      [{ a: 1 }, { a: 2 }, false],
      [{ a: 1 }, { a: 1, b: 2 }, false],
      [{ a: undefined }, { b: undefined }, false],
      [{ a: undefined }, Object.create({ a: undefined }, { b: { value: 1, enumerable: true } }), false],
      [{ a: Number.NaN }, { a: Number.NaN }, true],
      [{ a: part }, { a: part }, true],
      [{ a: [1] }, { a: [1] }, false],
    ] as [unknown, unknown, boolean][]) {
      expect([a, b, shallowEq(a, b)]).toEqual([a, b, equal]);
    }
  });

  it("is symmetric", async () => {
    const record = fc.dictionary(fc.constantFrom("a", "b"), fc.constantFrom(0, 1, undefined, Number.NaN));
    await fc.assert(fc.property(record, record, (a, b) => void expect(shallowEq(a, b)).toBe(shallowEq(b, a))));
  });
});

describe("eqBy and hashBy", () => {
  it("compare and hash by one part of the value", () => {
    const byKey = eqBy<{ id: number; name: string }>("id");
    const byCall = eqBy<{ id: number; name: string }>((value) => value.id % 2);
    const [a, b, c] = [{ id: 1, name: "a" }, { id: 1, name: "b" }, { id: 3, name: "a" }];
    expect([byKey(a, b), byKey(a, c), byCall(a, c), byCall(a, { ...a, id: 2 })]).toEqual([true, false, true, false]);
    const hash = hashBy<{ id: number; name: string }>((value) => value.id);
    expect([hash(a), hash(c)]).toEqual([defaultHash(1), defaultHash(3)]);
  });
});

describe("the hashes", () => {
  it("are 32-bit integers, and hashString and combineHashes give no negative number", async () => {
    const uint32 = (n: number): boolean => n === n >>> 0;
    await fc.assert(
      fc.property(fc.string(), fc.double(), fc.array(fc.integer()), (text, number, parts) => {
        expect(uint32(hashString(text))).toBe(true);
        expect(uint32(combineHashes(...parts))).toBe(true);
        const hash = hashNumber(number);
        expect(hash === (hash | 0) || uint32(hash)).toBe(true);
      }),
    );
  });

  it("follow their formulas, so a stored hash stays correct", () => {
    expect([hashString(""), hashString("a"), hashString("ab")]).toEqual([5381, 5381 * 33 + 97, (5381 * 33 + 97) * 33 + 98]);
    expect([hashNumber(7), hashNumber(-0), hashNumber(Number.NaN), hashNumber(Infinity), hashNumber(-Infinity)]).toEqual([7, 0, 0, 1, -1]);
    expect([hashNumber(1.5), hashNumber(2 ** 32 + 5)]).toEqual([hashString("1.5"), 5]);
    expect([combineHashes(), combineHashes(1), combineHashes(1, 2), combineHashes(2, 1)]).toEqual([0, 1, 33, 63]);
    expect([null, undefined, true, false, 9n, Symbol("s")].map(defaultHash)).toEqual([0, 1, 1, 0, hashString("9"), hashString("Symbol(s)")]);
  });

  it("tell apart the parts of a date, a pattern, an error, a boxed value and binary data", () => {
    const groups: unknown[][] = [
      [new Date(1), new Date(2)],
      [/a/, /b/, /a/g],
      [new Error("a"), new Error("b"), new TypeError("a"), new Error("a", { cause: 5 })],
      [Object(1), Object(2), Object("x")],
      [Uint8Array.of(1), Uint8Array.of(2), Uint8Array.of(1).buffer],
      [new Map([[1, 2]]), new Map([[2, 1]]), new Set([1])],
    ];
    for (const group of groups) expect(new Set(group.map(defaultHash)).size).toBe(group.length);
  });
});
