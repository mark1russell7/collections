/**
 * The MapLike contract (HashMap, LinkedHashMap, TreeMap) against a JavaScript Map, the order of
 * each kind, and the red-black invariants of TreeMap.
 *
 * Regressions: BUGS-2026-07 C10 (LinkedHashMap corrupted on the first collision or resize) and
 * L10 (TreeMap's delete did not rebalance).
 */

import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { hashMap } from "../impl/hash-map.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import { treeMap } from "../impl/tree-map.js";
import type { MapLike } from "../interfaces/map.js";
import { checkEntries, mapSteps } from "./map-steps.js";
import { runModel } from "./model.js";

type S = MapLike<number, string>;
type M = Map<number, string>;

// Every key in one of four buckets: chains and collisions on every insert (C10)
const colliding = { hash: (k: number) => Math.abs(k) % 4, eq: (a: number, b: number) => a === b };

for (const [name, create, order] of [
  ["HashMap", () => hashMap<number, string>(), "any"],
  ["HashMap (colliding hash)", () => hashMap<number, string>({ hash: colliding.hash, eq: colliding.eq, initialCapacity: 2 }), "any"],
  ["LinkedHashMap", () => linkedHashMap<number, string>(), "insertion"],
  ["LinkedHashMap (colliding hash)", () => linkedHashMap<number, string>({ hash: colliding.hash, eq: colliding.eq, initialCapacity: 2 }), "insertion"],
  ["TreeMap", () => treeMap<number, string>(), "sorted"],
] as const) {
  describe(`${name} follows the MapLike contract`, () => {
    it("matches a JavaScript Map for random operation sequences", () => {
      runModel<S, M>({
        create: () => ({ sut: create() as S, model: new Map() }),
        steps: mapSteps,
        check: (s, m) => checkEntries(s, m, order),
        maxSteps: 150,
      });
      // The sequences have the size "medium" since 0.8.0: on a loaded machine the first base took 5.2 s of 5 s
    }, 15_000);

    // C8: before the fix, HashMap.get threw "Key not found" for this key, and getOrDefault gave the default
    it("keeps a key whose value is undefined: get and getOrDefault give the value, not an error or the default", () => {
      const map = create() as unknown as MapLike<number, string | undefined>;
      map.set(1, undefined);
      expect(map.has(1)).toBe(true);
      expect(map.size).toBe(1);
      expect(map.get(1)).toBeUndefined();
      expect(map.getOrDefault(1, "default")).toBeUndefined();
      expect(map.getOrDefault(2, "default")).toBe("default");
      expect(() => map.get(2)).toThrow();
    });
  });
}

// An entry is present when its key is in the map, whatever its value is
for (const [name, create] of [
  ["HashMap", () => hashMap<string, number | undefined>()],
  ["LinkedHashMap", () => linkedHashMap<string, number | undefined>()],
  ["TreeMap", () => treeMap<string, number | undefined>()],
] as const) {
  describe(`${name}: a key whose value is undefined is present`, () => {
    const withUndefined = (): MapLike<string, number | undefined> => {
      const map = create() as MapLike<string, number | undefined>;
      map.set("u", undefined);
      return map;
    };

    it("setIfAbsent and computeIfAbsent keep the value", () => {
      const map = withUndefined();
      expect(map.setIfAbsent("u", 1)).toBeUndefined();
      expect(map.computeIfAbsent("u", () => 2)).toBeUndefined();
      expect([...map]).toEqual([{ key: "u", value: undefined }]);
    });

    it("computeIfPresent, compute and merge call the function with undefined", () => {
      expect(withUndefined().computeIfPresent("u", () => 1)).toBe(1);
      expect(withUndefined().merge("u", 5, (old, value) => (old === undefined ? value! * 2 : 0))).toBe(10);
      const map = withUndefined();
      expect(map.compute("u", () => undefined)).toBeUndefined();
      expect(map.has("u")).toBe(false);
    });

    it("replaceEntry, deleteEntry and containsValue find the value", () => {
      const map = withUndefined();
      expect(map.containsValue(undefined)).toBe(true);
      expect(map.replaceEntry("absent", undefined, 1)).toBe(false);
      expect(map.deleteEntry("absent", undefined)).toBe(false);
      expect(map.replaceEntry("u", undefined, 1)).toBe(true);
      map.set("u", undefined);
      expect(map.deleteEntry("u", undefined)).toBe(true);
      expect(map.size).toBe(0);
    });
  });
}

// =============================================================================
// TreeMap: navigation and balance
// =============================================================================

interface Node {
  key: number;
  color: "RED" | "BLACK";
  left: Node | null;
  right: Node | null;
  parent: Node | null;
}

/** The black height of a valid red-black subtree. It throws when an invariant fails. */
function blackHeight(node: Node | null, parent: Node | null): number {
  if (node === null) return 1;
  if (node.parent !== parent) throw new Error(`parent link of ${node.key} is wrong`);
  if (node.color === "RED" && (node.left?.color === "RED" || node.right?.color === "RED")) {
    throw new Error(`red node ${node.key} has a red child`);
  }
  if (node.left && node.left.key >= node.key) throw new Error(`order at ${node.key}`);
  if (node.right && node.right.key <= node.key) throw new Error(`order at ${node.key}`);
  const left = blackHeight(node.left, node);
  const right = blackHeight(node.right, node);
  if (left !== right) throw new Error(`black heights differ at ${node.key}: ${left} and ${right}`);
  return left + (node.color === "BLACK" ? 1 : 0);
}

function rootOf(map: unknown): Node | null {
  return (map as { _root: Node | null })._root;
}

describe("TreeMap keeps the red-black invariants (L10)", () => {
  it("after random inserts and deletes", () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.boolean(), fc.integer({ min: 0, max: 60 })), { maxLength: 300 }), (ops) => {
        const map = treeMap<number, string>();
        for (const [insert, key] of ops) {
          if (insert) map.set(key, "v");
          else map.delete(key);
          const root = rootOf(map);
          if (root) expect(root.color).toBe("BLACK");
          blackHeight(root, null);
        }
      }),
      { numRuns: 300 },
    );
  });

  it("stays shallow after deleting most of a large tree", () => {
    const map = treeMap<number, string>();
    for (let i = 0; i < 4096; i++) map.set(i, "v");
    for (let i = 0; i < 4096; i++) if (i % 8 !== 0) map.delete(i);
    const depth = (node: Node | null): number => (node ? 1 + Math.max(depth(node.left), depth(node.right)) : 0);
    // A red-black tree of n nodes has a depth of at most 2 log2(n + 1)
    expect(depth(rootOf(map))).toBeLessThanOrEqual(2 * Math.log2(map.size + 1));
  });

  it("navigates: floor, ceiling, lower, higher, first, last, poll", () => {
    const map = treeMap<number, string>();
    for (const k of [10, 20, 30, 40]) map.set(k, String(k));
    expect([map.floorKey(25), map.ceilingKey(25), map.lowerKey(20), map.higherKey(20)]).toEqual([20, 30, 10, 30]);
    expect([map.floorKey(5), map.ceilingKey(45)]).toEqual([undefined, undefined]);
    expect([map.firstKey(), map.lastKey()]).toEqual([10, 40]);
    expect(map.pollFirstEntry()?.key).toBe(10);
    expect(map.pollLastEntry()?.key).toBe(40);
    expect([...map.keys()]).toEqual([20, 30]);
    expect([...map.descendingKeys()]).toEqual([30, 20]);
  });
});

describe("TreeMap navigation against a sorted array", () => {
  type Pair = readonly [number, string];
  const numbers = fc.integer({ min: -30, max: 30 });
  const contents = fc.uniqueArray(fc.tuple(numbers, fc.constantFrom("a", "b")), { selector: ([k]) => k, maxLength: 40 });
  const entry = (pair: Pair | undefined) => pair && { key: pair[0], value: pair[1] };
  const pairs = (map: Iterable<{ key: number; value: string }>): Pair[] => [...map].map((e) => [e.key, e.value]);

  it.each([1, -1])("finds the neighbours, the ends and the ranges of each key, in the order of the comparator (%i)", (sign) => {
    fc.assert(
      fc.property(contents, numbers, numbers, (input, at, to) => {
        const compare = (a: number, b: number): number => sign * (a - b);
        const map = treeMap<number, string>({ compare });
        for (const [k, v] of input) map.set(k, v);
        const sorted = [...input].sort(([a], [b]) => compare(a, b));
        const below = sorted.filter(([k]) => compare(k, at) < 0);
        const above = sorted.filter(([k]) => compare(k, at) > 0);
        const equal = sorted.find(([k]) => k === at);

        expect(map.lowerEntry(at)).toEqual(entry(below.at(-1)));
        expect(map.floorEntry(at)).toEqual(entry(equal ?? below.at(-1)));
        expect(map.ceilingEntry(at)).toEqual(entry(equal ?? above[0]));
        expect(map.higherEntry(at)).toEqual(entry(above[0]));
        expect([map.lowerKey(at), map.floorKey(at), map.ceilingKey(at), map.higherKey(at)]).toEqual([
          below.at(-1)?.[0], (equal ?? below.at(-1))?.[0], (equal ?? above[0])?.[0], above[0]?.[0],
        ]);
        expect([map.firstEntry(), map.lastEntry()]).toEqual([entry(sorted[0]), entry(sorted.at(-1))]);

        expect(pairs(map.headMap(at))).toEqual(below);
        expect(pairs(map.tailMap(at))).toEqual(equal ? [equal, ...above] : above);
        expect(pairs(map.subMap(at, to))).toEqual(sorted.filter(([k]) => compare(k, at) >= 0 && compare(k, to) < 0));
        const reversed = [...sorted].reverse();
        expect(pairs(map.descendingMap())).toEqual(reversed);
        expect([...map.descendingKeys()]).toEqual(reversed.map(([k]) => k));
        expect(map.toArray()).toEqual(sorted.map(entry));

        const polled: (Pair | undefined)[] = [];
        for (let first = true; !map.isEmpty; first = !first) {
          const next = first ? map.pollFirstEntry() : map.pollLastEntry();
          polled.push(next && [next.key, next.value]);
          if (sign === 1) blackHeight(rootOf(map), null); // it reads the order of the numbers
        }
        const rest = [...sorted];
        expect(polled).toEqual(sorted.map((_, i) => (i % 2 === 0 ? rest.shift() : rest.pop())));
      }),
      { numRuns: 300 },
    );
  });

  it("gives undefined for each entry of an empty map, and throws for its first and last key", () => {
    const map = treeMap<number, string>();
    for (const read of [map.firstEntry(), map.lastEntry(), map.pollFirstEntry(), map.pollLastEntry(), map.floorEntry(1), map.higherKey(1)]) {
      expect(read).toBeUndefined();
    }
    expect(() => map.firstKey()).toThrow("Map is empty");
    expect(() => map.lastKey()).toThrow("Map is empty");
  });
});

describe("LinkedHashMap with access order against a JavaScript Map", () => {
  it("keeps the order of the last use for each read and each write", () => {
    const op = fc.tuple(
      fc.constantFrom("set", "get", "getOrUndefined", "getOrDefault", "setIfAbsent", "replace", "replaceEntry", "computeIfAbsent",
        "computeIfPresent", "compute", "merge", "has", "containsValue", "delete"),
      fc.integer({ min: 0, max: 5 }),
    );
    fc.assert(
      fc.property(fc.array(op, { maxLength: 80, size: "medium" }), (ops) => {
        const map = linkedHashMap<number, string>({ accessOrder: true, initialCapacity: 2 });
        const model = new Map<number, string>();
        for (const [name, key] of ops) {
          const had = model.has(key);
          const old = model.get(key) ?? "v";
          let used = true;
          let next: string | undefined = old;
          switch (name) {
            case "set": map.set(key, (next = "s")); break;
            case "get": if (had) map.get(key); else expect(() => map.get(key)).toThrow(); used = had; break;
            case "getOrUndefined": map.getOrUndefined(key); used = had; break;
            case "getOrDefault": map.getOrDefault(key, "d"); used = had; break;
            case "setIfAbsent": map.setIfAbsent(key, "v"); break;
            case "computeIfAbsent": map.computeIfAbsent(key, () => "v"); break;
            case "replace": map.replace(key, (next = "r")); used = had; break;
            case "replaceEntry": used = map.replaceEntry(key, "v", "e"); if (used) next = "e"; break;
            case "computeIfPresent": map.computeIfPresent(key, () => (next = "p")); used = had; break;
            case "compute": map.compute(key, () => (next = "c")); break;
            case "merge": map.merge(key, "v", () => (next = "m")); break;
            case "delete": map.delete(key); next = undefined; break;
            default: name === "has" ? map.has(key) : map.containsValue(old); used = false;
          }
          if (used) {
            model.delete(key);
            if (next !== undefined) model.set(key, next);
          }
          expect(map.toArray()).toEqual([...model].map(([k, v]) => ({ key: k, value: v })));
        }
      }),
    );
  });
});

describe("the table of HashMap", () => {
  it("getStats describes the chains, and the capacity stays a power of two", () => {
    const chains = hashMap<number, string>({ hash: (k) => k % 2, initialCapacity: 8 });
    for (const k of [0, 2, 4, 1]) chains.set(k, "v");
    expect(chains.getStats()).toEqual({ size: 4, capacity: 8, loadFactor: 0.5, avgChainLength: 2, maxChainLength: 3, emptyBuckets: 6 });
    expect(hashMap().getStats()).toEqual({ size: 0, capacity: 16, loadFactor: 0, avgChainLength: 0, maxChainLength: 0, emptyBuckets: 16 });
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 200 }), fc.integer({ min: 0, max: 200 }), (initialCapacity, n) => {
        const map = hashMap<number, number>({ initialCapacity });
        expect(map.capacity).toBeGreaterThanOrEqual(Math.max(4, initialCapacity));
        for (let k = 0; k < n; k++) {
          map.set(k, k);
          expect(Math.log2(map.capacity) % 1).toBe(0);
          expect(map.loadFactor).toBeLessThanOrEqual(0.75);
        }
      }),
    );
  });
});

describe("the text of a map", () => {
  it("names the class and each entry", () => {
    expect(String(linkedHashMap([["a", 1], ["b", 2]]))).toBe("LinkedHashMap{a=1, b=2}");
    expect(String(treeMap([["b", 2], ["a", 1]]))).toBe("TreeMap{a=1, b=2}");
  });
});

// =============================================================================
// Iteration fails fast (L15)
// =============================================================================

for (const [name, create] of [
  ["HashMap", () => hashMap<number, string>()],
  ["LinkedHashMap", () => linkedHashMap<number, string>()],
  ["TreeMap", () => treeMap<number, string>()],
] as const) {
  describe(`${name} iteration fails fast when the map changes`, () => {
    const filled = (): MapLike<number, string> => {
      const map = create() as MapLike<number, string>;
      for (let k = 0; k < 10; k++) map.set(k, "v");
      return map;
    };
    const loops: [string, (map: MapLike<number, string>, body: (key: number) => void) => void][] = [
      ["keys", (map, body) => { for (const key of map.keys()) body(key); }],
      ["values", (map, body) => { let key = 0; for (const _ of map.values()) body(key++); }],
      ["entries", (map, body) => { for (const entry of map.entries()) body(entry.key); }],
      ["for of", (map, body) => { for (const entry of map) body(entry.key); }],
      ["forEach", (map, body) => map.forEach((_value, key) => body(key))],
    ];

    it.each(loops)("throws after an add, a delete and a clear in the loop (%s)", (_, loop) => {
      const text = `${name} changed during iteration`;
      for (const change of [
        (map: MapLike<number, string>, key: number) => void map.set(key + 100, "w"),
        (map: MapLike<number, string>, key: number) => void map.delete(key),
        (map: MapLike<number, string>) => map.clear(),
      ]) {
        const map = filled();
        const seen: number[] = [];
        expect(() => loop(map, (key) => (seen.push(key), change(map, key)))).toThrow(text);
        expect(seen).toHaveLength(1);
      }
    });

    it("allows a new value for a key, and a change in the last pass of a loop that breaks", () => {
      const map = filled();
      for (const entry of map) map.set(entry.key, "w");
      expect([...map.values()]).toEqual(Array.from({ length: 10 }, () => "w"));
      for (const key of map.keys()) {
        map.delete(key);
        break;
      }
      expect(map.size).toBe(9);
    });
  });
}

describe("the other iterations of the sorted and the linked map", () => {
  it("descendingKeys throws after a delete in the loop", () => {
    const map = treeMap<number, string>([[1, "a"], [2, "b"], [3, "c"]]);
    expect(() => { for (const key of map.descendingKeys()) map.delete(key); }).toThrow("TreeMap changed during iteration");
  });

  it("a LinkedHashMap with access order throws when a read moves an entry, and not when it moves nothing", () => {
    const map = linkedHashMap<number, string>({ accessOrder: true });
    for (const key of [1, 2, 3]) map.set(key, "v");
    expect(() => { for (const key of map.keys()) map.get(key); }).toThrow("LinkedHashMap changed during iteration");
    const last = [...map.keys()].at(-1)!;
    let passes = 0;
    for (const _ of map.keys()) {
      map.get(last);
      passes++;
    }
    expect(passes).toBe(3);
  });
});

describe("HashMap iteration fails fast when the map changes (L15)", () => {
  it("throws when a key is added during iteration, also when the add resizes the table", () => {
    const map = hashMap<number, string>({ initialCapacity: 4 });
    for (let k = 0; k < 3; k++) map.set(k, "v");
    expect(() => {
      for (const entry of map.entries()) map.set(entry.key + 100, "w");
    }).toThrow("changed during iteration");
  });

  it("yields each entry once when nothing changes", () => {
    const map = hashMap<number, string>({ initialCapacity: 4 });
    for (let k = 0; k < 100; k++) map.set(k, "v");
    expect([...map.keys()].sort((a, b) => a - b)).toEqual([...Array(100).keys()]);
  });
});

describe("the option names of hashMap (D2)", () => {
  /** The keys of these tests are cells: two cells with the same fields are one key. */
  interface Cell {
    readonly row: number;
    readonly column: number;
  }
  const sameCell = (a: Cell, b: Cell): boolean => a.row === b.row && a.column === b.column;
  const cellHash = (cell: Cell): number => cell.row * 31 + cell.column;

  it("finds a key by its fields with eq and hash, the names of linkedHashMap and hashSet", () => {
    const map = hashMap<Cell, string>({ eq: sameCell, hash: cellHash });
    map.set({ row: 1, column: 2 }, "a");
    expect(map.get({ row: 1, column: 2 })).toBe("a");
    expect(map.keyEq).toBe(sameCell);
    const linked = linkedHashMap<Cell, string>({ eq: sameCell, hash: cellHash });
    linked.set({ row: 1, column: 2 }, "a");
    expect(linked.get({ row: 1, column: 2 })).toBe("a");
  });

  it("keeps the old names keyEq and keyHash for one MINOR version", () => {
    const map = hashMap<Cell, string>({ keyEq: sameCell, keyHash: cellHash });
    map.set({ row: 1, column: 2 }, "a");
    expect(map.get({ row: 1, column: 2 })).toBe("a");
    expect(map.keyEq).toBe(sameCell);
  });

  it("uses eq and hash when the old names are also given", () => {
    const never = (): boolean => false;
    const map = hashMap<Cell, string>({ eq: sameCell, hash: cellHash, keyEq: never, keyHash: () => 0 });
    map.set({ row: 1, column: 2 }, "a");
    expect(map.get({ row: 1, column: 2 })).toBe("a");
    expect(map.keyEq).toBe(sameCell);
  });

  it("uses the default equality of keys when no name is given", () => {
    const map = hashMap<Cell, string>();
    map.set({ row: 1, column: 2 }, "a");
    expect(map.has({ row: 1, column: 2 })).toBe(false);
  });
});
