/**
 * The entry `@mark1russell7/collections/structure`: the join, the empty value, the map and the fold of the collections.
 *
 * It has two layers. The plain functions work on items of any type. The data in capital letters describes the same
 * operations over texts, with the laws that each one claims. `TYPES` lists that data in the form of a type library of
 * `@mark1russell7/structures`, and this entry does not import that package. The tests of this package check each claimed law.
 */

export type { Decoded, Draw, Lattice, Monoid, Semigroup } from "./form.js";
export { foldMap } from "./form.js";
export { TEXTS } from "./text.js";
export { COUNT_ADD, countMonoid, COUNTS } from "./count.js";
export type { ListMonad, ListMonoid } from "./list.js";
export { LIST_JOIN, LIST_JSON, LIST_LENGTH, LIST_MONAD, listMonad, listMonoid, LISTS } from "./list.js";
export type { Pair, Table } from "./object.js";
export {
  last,
  mapKeys,
  mapValues,
  OBJECT_JSON,
  OBJECT_MERGE,
  OBJECT_TO_PAIRS,
  OBJECT_VALUES,
  objectMonoid,
  objectOf,
  OBJECTS,
  PAIR_JOIN,
  PAIRS,
  PAIRS_TO_OBJECT,
  pairsOf,
  valueAt,
} from "./object.js";
export type { Bag } from "./bag.js";
export { BAG_ITEMS, BAG_JOIN, BAG_JSON, bagMonoid, bagOf, BAGS, LIST_TO_BAG, mapBag } from "./bag.js";
export {
  BAG_TO_HASH_SET,
  BAG_TO_TREE_SET,
  HASH_SET_INTERSECTION,
  HASH_SET_ITEMS,
  HASH_SET_JSON,
  HASH_SET_LATTICE,
  HASH_SET_UNION,
  HASH_SETS,
  LIST_TO_HASH_SET,
  LIST_TO_TREE_SET,
  mapSet,
  setLattice,
  setOf,
  setOfBag,
  TREE_SET_INTERSECTION,
  TREE_SET_ITEMS,
  TREE_SET_JSON,
  TREE_SET_LATTICE,
  TREE_SET_UNION,
  TREE_SETS,
  unionMonoid,
} from "./set.js";
export { RANGE_SET_INTERSECTION, RANGE_SET_JSON, RANGE_SET_LATTICE, RANGE_SET_UNION, RANGE_SETS, rangeLattice } from "./range.js";
export type { GroupTotal, JoinedLeft, JoinedRight, JoinKind, JoinOn, KeyCell, RowGroup, RowKey, RowOrder } from "./rows.js";
export {
  groupRows,
  groupTotals,
  joinRows,
  projectRows,
  ROWS,
  ROWS_APPEND,
  ROWS_JOIN,
  ROWS_JSON,
  ROWS_PROJECT,
  ROWS_SELECT,
  ROWS_TO_BAG,
  selectRows,
  sortRows,
} from "./rows.js";
export type { Tree, TreeNode, TreePath, TreePlace, TreeRow } from "./tree.js";
export { foldTree, mapTree, pathOf, TREE_JSON, TREE_VALUES, treeAt, treeOf, treeOfRows, treePlaces, treeRows, TREES } from "./tree.js";
export type { SummedTree, SummedTrees } from "./summed-tree.js";
export { FOREST_JOIN, FOREST_JSON, FOREST_TO_LIST, FORESTS, summedTrees } from "./summed-tree.js";
export type { TreeChange } from "./tree-diff.js";
export { diffTree } from "./tree-diff.js";
export { TYPES } from "./types.js";
