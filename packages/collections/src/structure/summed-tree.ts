/** The tree with a summary at each node, and the list of trees as data. The summary changes a join of lists to a join of summaries. */

import type { SummarySpec } from "../summary-tree/functions.js";
import { type Decoded, type Draw, foldMap } from "./form.js";
import { LIST_JOIN, listMonoid } from "./list.js";
import { drawMany } from "./text.js";
import { decodeTree, foldTree, isTextTree, sampleTree, type Tree, type TreePath, type TreeRow, TREES, treeRows } from "./tree.js";

/** A tree whose nodes keep their summaries. It is a `Tree` too, so each function of a tree reads it. */
export interface SummedTree<T, S> extends Tree<T> {
  readonly children: readonly SummedTree<T, S>[];
  /** The summary of the value of this node only. */
  readonly own: S;
  /** The summary of this node, and then of each child in order. */
  readonly summary: S;
}

/** The functions that make and edit the trees of one monoid. Use only trees that the same record made. */
export interface SummedTrees<T, S> {
  /** This function makes a node from a value and from children that have their summaries. */
  readonly node: (value: T, children?: readonly SummedTree<T, S>[]) => SummedTree<T, S>;
  /** This function makes the summary of each node of a tree. */
  readonly of: (tree: Tree<T>) => SummedTree<T, S>;
  /**
   * This function replaces the node at a path with the result of `f`. It makes a new node for each parent on the path, and
   * the new tree shares each other node. At each parent it joins the summaries of all the children again. When `f` gives
   * the same node, the result is the same tree. A path to no node throws a `RangeError`.
   */
  readonly edit: (tree: SummedTree<T, S>, path: TreePath, f: (node: SummedTree<T, S>) => SummedTree<T, S>) => SummedTree<T, S>;
}

/**
 * This function gives the trees that keep a summary at each node. The summary joins the value of a node and its children,
 * in the order of `treePlaces`, so the monoid can be non-commutative. A summary tree takes the same record, and it keeps
 * the summary of a list.
 *
 * @param spec - The monoid of the summaries, and the summary of one value.
 *
 * @example
 * const sizes = summedTrees({ monoid: countMonoid, measure: (size: number) => size });
 * const folder = sizes.of(treeOf(0, [treeOf(3), treeOf(4)]));
 * folder.summary; // 7
 * sizes.edit(folder, [1], ({ children }) => sizes.node(10, children)).summary; // 13
 */
export function summedTrees<T, S>({ monoid, measure }: Pick<SummarySpec<T, S>, "monoid" | "measure">): SummedTrees<T, S> {
  const join = (value: T, own: S, children: readonly SummedTree<T, S>[]): SummedTree<T, S> => ({
    value,
    children,
    own,
    summary: children.reduce((summary, child) => monoid.combine(summary, child.summary), own),
  });
  const node = (value: T, children: readonly SummedTree<T, S>[] = []): SummedTree<T, S> => join(value, measure(value), children);
  return {
    node,
    of: (tree) => foldTree(tree, node),
    edit: (tree, path, f) => {
      const parents: SummedTree<T, S>[] = [];
      let old = tree;
      for (const index of path) {
        const child = old.children[index];
        if (child === undefined) throw new RangeError(`the node at level ${parents.length} of the path has no child ${index}`);
        parents.push(old);
        old = child;
      }
      let next = f(old);
      if (next === old) return tree;
      for (let level = path.length - 1; level >= 0; level--) {
        const { value, own, children } = parents[level]!;
        next = join(value, own, children.with(path[level]!, next));
      }
      return next;
    },
  };
}

type Forest = readonly Tree<string>[];

/** The domain of the lists of trees. The children of a node are such a list. */
export const FORESTS = {
  name: "Forest",
  description: "the arrays of trees of texts, with their order",
  exact: true,
  equals: (a: Forest, b: Forest): boolean => a.length === b.length && a.every((tree, at) => TREES.equals(tree, b[at]!)),
  contains: (a: Forest): boolean => Array.isArray(a) && a.every(isTextTree),
  sample: (random: Draw): Forest => drawMany(random, 3, () => sampleTree(random, 2)),
  show: (a: Forest): string => JSON.stringify(a.map(treeRows)),
} as const;

/** The lists of trees as arrays of JSON, with the rows of each tree. */
export const FOREST_JSON = {
  level: "codec",
  name: "Forest as JSON",
  carrier: FORESTS as typeof FORESTS,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: Forest): readonly (readonly TreeRow<string>[])[] => a.map(treeRows) },
  decode: {
    name: "decode",
    symbol: "decode",
    arity: 1,
    apply: (json: unknown): Decoded<Forest> => {
      const trees = Array.isArray(json) ? json.map(decodeTree) : [undefined];
      return trees.every((tree) => tree !== undefined) ? { tag: "ok", value: trees } : { tag: "err", error: "a list of trees is an array with the rows of each tree" };
    },
  },
  foreign: [null, "a", 1, {}, ["a"], [[]], [["a", 0]], [[["a", 1]]], [[["a", 0]], null]],
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The monoid of the lists of trees under the join. */
export const FOREST_JOIN = {
  level: "monoid",
  name: "Forest (++)",
  carrier: FORESTS as typeof FORESTS,
  op: { name: "join", symbol: "++", arity: 2, apply: (a: Forest, b: Forest): Forest => listMonoid<Tree<string>>().combine(a, b) },
  identity: { name: "empty", symbol: "[]", arity: 0, value: [] as Forest },
  claims: { closed: true, associative: true, leftIdentity: true, rightIdentity: true },
  refuted: [{ law: "commutative", arguments: [[{ value: "a", children: [] }], [{ value: "b", children: [] }]], note: "the order of the trees stays" }],
} as const;

/** The values of a list of trees, in the order of `treePlaces`. They are the joined summaries of the trees, with the monoid of the lists. */
export const FOREST_TO_LIST = {
  level: "homomorphism",
  name: "Forest → List",
  carrier: FORESTS as typeof FORESTS,
  source: FOREST_JOIN as typeof FOREST_JOIN,
  target: LIST_JOIN as typeof LIST_JOIN,
  map: {
    name: "values",
    symbol: "values",
    arity: 1,
    apply: (a: Forest): readonly string[] => {
      const monoid = listMonoid<string>();
      const lists = summedTrees<string, readonly string[]>({ monoid, measure: (value) => [value] });
      return foldMap(monoid, a, (tree) => lists.of(tree).summary);
    },
  },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;
