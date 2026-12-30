import { random, seedsFrom } from "@mark1russell7/rigor-generators";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arrayDeque, arrayList, linkedList, summaryTree } from "../index.js";
import * as Tree from "../summary-tree/index.js";
import { foldMap, listMonad, listMonoid, type Monoid } from "./index.js";

const OPTIONS = { seed: 0x115, numRuns: 200 };
const lists = fc.array(fc.string({ maxLength: 4 }), { maxLength: 12 });

/** A monoid that does not commute, so a fold in a wrong order fails. */
const text: Monoid<string> = { empty: "", combine: (a, b) => a + b };
const letter = (word: string): string => `<${word}>`;

/** A summary with a value for each item, so the fold of the empty list and of one item are different. */
const words = listMonoid<string>();

/** Each sequence of this package that a caller can fold, from one array. */
const SEQUENCES: Readonly<Record<string, (items: readonly string[]) => Iterable<string>>> = {
  arrayList: (items) => arrayList(items),
  linkedList: (items) => linkedList(items),
  arrayDeque: (items) => arrayDeque(items),
  summaryTree: (items) => summaryTree({ monoid: text, measure: letter }, items),
  generator: function* (items) {
    yield* items;
  },
};

/** The law of the fold: the fold of a join is the join of the folds. */
const keepsJoin = <S>(fold: typeof foldMap, monoid: Monoid<S>, f: (word: string) => S) =>
  fc.property(lists, lists, (a, b) => {
    expect(fold(monoid, words.combine(a, b), f)).toEqual(monoid.combine(fold(monoid, a, f), fold(monoid, b, f)));
  });

describe("foldMap", () => {
  it("the fold of a join is the join of the folds", async () => {
    await fc.assert(keepsJoin(foldMap, text, letter), OPTIONS);
    await fc.assert(keepsJoin(foldMap, words, (word) => [word, word]), OPTIONS);
    await fc.assert(keepsJoin(foldMap, { empty: 0, combine: (a, b) => a + b }, (word) => word.length), OPTIONS);
  });

  it("the law fails for a fold that starts with an item, and for an operation that is not associative", async () => {
    const twice: typeof foldMap = (monoid, items, f) => foldMap(monoid, [...items].slice(0, 1).concat([...items]), f);
    await expect(fc.assert(keepsJoin(twice, text, letter), OPTIONS)).rejects.toThrow("Property failed");
    const minus = { empty: 0, combine: (a: number, b: number) => a - b };
    await expect(fc.assert(keepsJoin(foldMap, minus, (word) => word.length), OPTIONS)).rejects.toThrow("Property failed");
  });

  it("gives the empty value for no item, and the summary of one item", () => {
    expect(foldMap(text, [], letter)).toBe("");
    expect(foldMap(text, ["a"], letter)).toBe("<a>");
  });

  it("agrees with the summary of a tree that has the same monoid, also after an edit", async () => {
    const spec = { monoid: text, measure: letter };
    await fc.assert(
      fc.property(lists, fc.nat(), (items, index) => {
        const tree = Tree.of(spec, items);
        expect(Tree.summary(tree)).toBe(foldMap(text, items, letter));
        if (items.length === 0) return;
        const at = index % items.length;
        expect(Tree.summary(Tree.set(tree, at, "new"))).toBe(foldMap(text, items.with(at, "new"), letter));
      }),
      OPTIONS,
    );
  });
});

describe.each(Object.entries(SEQUENCES))("an array and %s give the same results", (_name, from) => {
  it("in the fold, the join, the map and the flatMap", async () => {
    await fc.assert(
      fc.property(lists, lists, (a, b) => {
        expect(foldMap(text, from(a), letter)).toBe(foldMap(text, a, letter));
        expect(words.combine(from(a), from(b))).toEqual([...a, ...b]);
        expect(listMonad.map(from(a), letter)).toEqual(a.map(letter));
        expect(listMonad.flatMap(from(a), (word) => from([word, "x"]))).toEqual(a.flatMap((word) => [word, "x"]));
      }),
      OPTIONS,
    );
  });
});

describe("listMonad", () => {
  it("gives the function the item only, so a function with an optional argument is safe", () => {
    expect(listMonad.map(["1", "1", "1"], Number.parseInt as (item: string) => number)).toEqual([1, 1, 1]);
    const count = (...values: unknown[]): number[] => [values.length];
    expect(listMonad.flatMap(["a", "b"], count)).toEqual([1, 1]);
    expect(listMonad.of("a")).toEqual(["a"]);
  });
});

type Node = Tree.SummaryNode<number, number>;

/** This function counts the nodes of a tree that an older tree does not have. The two trees share the other nodes. */
const newNodes = (tree: Node | null, old: ReadonlySet<Node>): number =>
  tree === null || old.has(tree) ? 0 : 1 + newNodes(tree.left, old) + newNodes(tree.right, old);

const nodesOf = (tree: Node | null, into: Set<Node> = new Set()): Set<Node> => {
  if (tree !== null) nodesOf(tree.right, nodesOf(tree.left, into.add(tree)));
  return into;
};

/** The largest height of an AVL tree with `size` nodes. An edit copies one path, from the root to the item. */
const mostNodes = (size: number): number => Math.ceil(1.4405 * Math.log2(size + 2));

type Edit = typeof Tree.set<number, number>;

/** This function gives the largest cost of an edit of one item: the new nodes, and the calls of `combine`. */
const costOfEdit = (size: number, edit: Edit, seed: number): { readonly nodes: number; readonly calls: number } => {
  let calls = 0;
  const monoid: Monoid<number> = { empty: 0, combine: (a, b) => (calls++, a + b) };
  const tree = Tree.of({ monoid, measure: (item) => item }, Array.from({ length: size }, (_, item) => item));
  const [old, sum, source] = [nodesOf(tree.root), Tree.summary(tree), random(seed)];
  let cost = { nodes: 0, calls: 0 };
  for (const index of [0, size - 1, size >> 1, ...Array.from({ length: 50 }, () => source.below(size))]) {
    calls = 0;
    const next = edit(tree, index, 0);
    expect(Tree.summary(next)).toBe(sum - index);
    const counted = calls;
    cost = { nodes: Math.max(cost.nodes, newNodes(next.root, old)), calls: Math.max(cost.calls, counted) };
  }
  return cost;
};

describe("an edit of one item changes the summary with a cost of the logarithm of the length", () => {
  const isSmall = (size: number, edit: Edit, seed: number): boolean => {
    const { nodes, calls } = costOfEdit(size, edit, seed);
    return nodes > 0 && nodes <= mostNodes(size) && calls <= 2 * mostNodes(size);
  };

  it.each(seedsFrom(process.env["SEED"], [1, 2]))("copies one path of the tree at 1,000 items, 10,000 items and 100,000 items (seed %i)", (seed) => {
    for (const size of [1_000, 10_000, 100_000]) expect(isSmall(size, Tree.set, seed), `${size} items`).toBe(true);
  });

  it("finds an edit that makes the whole tree again", () => {
    const rebuild: Edit = (tree, index, item) => Tree.of(tree.spec, [...Tree.leaves(tree)].with(index, item));
    expect(costOfEdit(1_000, rebuild, 1).nodes).toBe(1_000);
    expect(isSmall(1_000, rebuild, 1)).toBe(false);
  });
});
