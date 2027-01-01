/**
 * The tree: a value and a list of children at each node. Its places, its fold, its map and its rows, as functions and as
 * data. No function of a tree is recursive, so a tree with very many levels causes no stack error.
 */

import { isRecord } from "@mark1russell7/optional/read";
import { map } from "../fx/iter.js";
import type { Decoded, Draw } from "./form.js";
import { drawMany, TEXT_FUNCTIONS, TEXTS } from "./text.js";

/** A tree: a value and a list of smaller trees. A node does not change, so two trees can share it. A tree has no cycle. */
export interface Tree<T> {
  readonly value: T;
  /** The children, in order. A node with no child is a leaf. */
  readonly children: readonly Tree<T>[];
}

/** The shape that a function reads when it keeps the type of the nodes, for example the type of a `SummedTree`. */
export interface TreeNode<N> {
  readonly value: unknown;
  readonly children: readonly N[];
}

/** The path to a node: the index of a child at each level, from the root. The path of the root has no index. */
export type TreePath = readonly number[];

/** A node and its place in a tree. Each place holds the place of its parent, so the places of a tree take linear memory. */
export interface TreePlace<N> {
  readonly node: N;
  /** The place of the parent, or `undefined` for the root. */
  readonly parent: TreePlace<N> | undefined;
  /** The index of the node in the children of its parent. It is 0 for the root. */
  readonly index: number;
}

/** One row of the flat form of a tree: the value of a node and the count of its children. */
export type TreeRow<T> = readonly [value: T, children: number];

/**
 * This function makes a tree from a value and its children. With no children, the tree is a leaf.
 *
 * @example
 * treeOf("docs", [treeOf("guide.md"), treeOf("api.md")]);
 */
export function treeOf<T>(value: T, children: readonly Tree<T>[] = []): Tree<T> {
  return { value, children };
}

/**
 * This function gives the place of each node. A node comes before its children, and the children keep their order.
 * `pathOf` gives the path of a place.
 *
 * @example
 * [...treePlaces(treeOf("a", [treeOf("b")]))].map(pathOf); // [[], [0]]
 */
export function* treePlaces<N extends TreeNode<N>>(tree: N): Generator<TreePlace<N>> {
  const open: TreePlace<N>[] = [{ node: tree, parent: undefined, index: 0 }];
  for (let place = open.pop(); place !== undefined; place = open.pop()) {
    yield place;
    const { children } = place.node;
    for (let index = children.length - 1; index >= 0; index--) open.push({ node: children[index]!, parent: place, index });
  }
}

/** This function gives the path of a place. Its time grows with the level of the node. */
export function pathOf(place: TreePlace<unknown>): TreePath {
  const path: number[] = [];
  for (let at = place; at.parent !== undefined; at = at.parent) path.push(at.index);
  return path.reverse();
}

/**
 * This function gives the node at a path, or `undefined` when the tree has no such node.
 *
 * @example
 * treeAt(treeOf("a", [treeOf("b")]), [0])?.value; // "b"
 */
export function treeAt<N extends TreeNode<N>>(tree: N, path: TreePath): N | undefined {
  let node: N | undefined = tree;
  for (const index of path) node = node?.children[index];
  return node;
}

/**
 * This function folds rows from the last one to the first one. When it reads a row, the results of the children of the
 * row are on the top of the stack. The result of the first child is the top one.
 * When the counts do not make one tree, the function gives `undefined`.
 */
const foldRows = <T, R>(rows: readonly TreeRow<T>[], f: (value: T, children: readonly R[]) => R): R | undefined => {
  const results: R[] = [];
  for (let at = rows.length - 1; at >= 0; at--) {
    const [value, count] = rows[at]!;
    if (!Number.isInteger(count) || count < 0 || count > results.length) return undefined;
    const children = Array.from({ length: count }, () => results.pop()!);
    results.push(f(value, children));
  }
  return results.length === 1 ? results[0] : undefined;
};

/**
 * This function gives the flat form of a tree: one row for each node, in the order of `treePlaces`. `treeOfRows` is the
 * way back. The rows have one level at each size of the tree, so a writer that is recursive can write them.
 *
 * @example
 * treeRows(treeOf("a", [treeOf("b"), treeOf("c")])); // [["a", 2], ["b", 0], ["c", 0]]
 */
export function treeRows<T>(tree: Tree<T>): readonly TreeRow<T>[] {
  return [...map(treePlaces(tree), ({ node }): TreeRow<T> => [node.value, node.children.length])];
}

/** This function gives the tree of its rows, or `undefined` when the counts do not make one tree. */
export function treeOfRows<T>(rows: readonly TreeRow<T>[]): Tree<T> | undefined {
  return foldRows<T, Tree<T>>(rows, treeOf);
}

/**
 * This function gives one result for a tree. It starts `f` one time for each node, with the value of the node and the
 * results of its children in order. The call for a node comes after the calls for its children. The order of the calls
 * for two children can change in a later version, so `f` must not depend on it.
 *
 * @example
 * const tree = treeOf("a", [treeOf("b", [treeOf("c")]), treeOf("d")]);
 * foldTree<string, number>(tree, (_value, sizes) => sizes.reduce((a, b) => a + b, 1)); // 4, the count of the nodes
 * foldTree<string, number>(tree, (_value, heights) => 1 + heights.reduce((a, b) => Math.max(a, b), 0)); // 3, the height
 */
export function foldTree<T, R>(tree: Tree<T>, f: (value: T, children: readonly R[]) => R): R {
  // The counts in the rows of a tree always make one tree
  return foldRows(treeRows(tree), f) as R;
}

/**
 * This function changes each value of a tree, and keeps the shape. The function `f` gets the value only.
 *
 * @example
 * mapTree(treeOf(1, [treeOf(2)]), (n) => n * 10); // the tree 10 with the child 20
 */
export function mapTree<A, B>(tree: Tree<A>, f: (value: A) => B): Tree<B> {
  return foldTree<A, Tree<B>>(tree, (value, children) => treeOf(f(value), children));
}

/** This function tells if a value is a tree of texts. It examines each node before it reads the children of the node. */
export const isTextTree = (value: unknown): value is Tree<string> => {
  for (const { node } of treePlaces(value as Tree<unknown>)) {
    if (!isRecord(node) || typeof node.value !== "string" || !Array.isArray(node.children)) return false;
  }
  return true;
};

const sameRows = (a: readonly TreeRow<string>[], b: readonly TreeRow<string>[]): boolean =>
  a.length === b.length && a.every(([value, count], at) => value === b[at]![0] && count === b[at]![1]);

const isRow = (value: unknown): value is TreeRow<string> => Array.isArray(value) && value.length === 2 && typeof value[0] === "string" && typeof value[1] === "number";

/** This function gives the tree of the rows in a value of JSON, or `undefined`. */
export const decodeTree = (json: unknown): Tree<string> | undefined => (Array.isArray(json) && json.every(isRow) ? treeOfRows(json) : undefined);

/** This function draws a tree with up to `levels` levels below the root, and with up to two children at each node. */
export const sampleTree = (random: Draw, levels: number): Tree<string> =>
  treeOf(TEXTS.sample(random), levels === 0 ? [] : drawMany(random, 2, () => sampleTree(random, levels - 1)));

/** The domain of the trees of texts. A sample has up to four levels. */
export const TREES = {
  name: "Tree",
  description: "the trees with a text at each node, with the order of the children",
  exact: true,
  equals: (a: Tree<string>, b: Tree<string>): boolean => sameRows(treeRows(a), treeRows(b)),
  contains: (a: Tree<string>): boolean => isTextTree(a),
  sample: (random: Draw): Tree<string> => sampleTree(random, 3),
  show: (a: Tree<string>): string => JSON.stringify(treeRows(a)),
} as const;

/** The trees as their rows in JSON. Each tree has one array of rows, and the decoder refuses each other array. */
export const TREE_JSON = {
  level: "codec",
  name: "Tree as JSON",
  carrier: TREES as typeof TREES,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: Tree<string>): readonly TreeRow<string>[] => treeRows(a) },
  decode: {
    name: "decode",
    symbol: "decode",
    arity: 1,
    apply: (json: unknown): Decoded<Tree<string>> => {
      const tree = decodeTree(json);
      return tree === undefined
        ? { tag: "err", error: "a tree is an array of rows, each with a text and the count of its children, and the counts make one tree" }
        : { tag: "ok", value: tree };
    },
  },
  foreign: [null, "a", 1, {}, [], ["ab"], [["a"]], [[1, 0]], [["a", "0"]], [["a", 0, 0]], [["a", 1]], [["a", -1]], [["a", 0.5], ["b", 0]], [["a", 0], ["b", 0]]],
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The functor of the trees over their values. The shape stays. */
export const TREE_VALUES = {
  level: "functor",
  name: "Tree values",
  carrier: TREES as typeof TREES,
  map: { name: "mapTree", symbol: "map", arity: 2, apply: (a: Tree<string>, f: (value: string) => string): Tree<string> => mapTree(a, f) },
  functions: TEXT_FUNCTIONS as typeof TEXT_FUNCTIONS,
  claims: { mapIdentity: true, mapComposition: true },
} as const;
