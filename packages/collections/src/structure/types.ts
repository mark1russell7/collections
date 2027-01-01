/** The types of this entry, as the list that the check of a type library reads. */

import { BAG_ITEMS, BAG_JOIN, BAG_JSON, BAGS, LIST_TO_BAG } from "./bag.js";
import { LIST_JOIN, LIST_JSON, LIST_LENGTH, LIST_MONAD, LISTS } from "./list.js";
import { OBJECT_JSON, OBJECT_MERGE, OBJECT_TO_PAIRS, OBJECT_VALUES, OBJECTS, PAIR_JOIN, PAIRS_TO_OBJECT } from "./object.js";
import { RANGE_SET_JSON, RANGE_SET_LATTICE, RANGE_SETS } from "./range.js";
import { ROWS, ROWS_APPEND, ROWS_JOIN, ROWS_JSON, ROWS_PROJECT, ROWS_SELECT, ROWS_TO_BAG } from "./rows.js";
import {
  BAG_TO_HASH_SET,
  BAG_TO_TREE_SET,
  HASH_SET_ITEMS,
  HASH_SET_JSON,
  HASH_SET_LATTICE,
  HASH_SETS,
  LIST_TO_HASH_SET,
  LIST_TO_TREE_SET,
  TREE_SET_ITEMS,
  TREE_SET_JSON,
  TREE_SET_LATTICE,
  TREE_SETS,
} from "./set.js";
import { FOREST_JOIN, FOREST_JSON, FOREST_TO_LIST, FORESTS } from "./summed-tree.js";
import { TREE_JSON, TREE_VALUES, TREES } from "./tree.js";

/** The types of this library, in the form that `checkPackage` of `@mark1russell7/structures/catalog` reads. The tests here check each law. */
export const TYPES = [
  {
    name: "List",
    domain: LISTS as typeof LISTS,
    codecs: [LIST_JSON as typeof LIST_JSON],
    structures: [LIST_JOIN as typeof LIST_JOIN, LIST_MONAD as typeof LIST_MONAD],
    maps: [LIST_LENGTH as typeof LIST_LENGTH, LIST_TO_BAG as typeof LIST_TO_BAG, LIST_TO_HASH_SET as typeof LIST_TO_HASH_SET, LIST_TO_TREE_SET as typeof LIST_TO_TREE_SET],
  },
  {
    name: "Object",
    domain: OBJECTS as typeof OBJECTS,
    codecs: [OBJECT_JSON as typeof OBJECT_JSON],
    structures: [OBJECT_MERGE as typeof OBJECT_MERGE, OBJECT_VALUES as typeof OBJECT_VALUES, PAIR_JOIN as typeof PAIR_JOIN],
    maps: [PAIRS_TO_OBJECT as typeof PAIRS_TO_OBJECT, OBJECT_TO_PAIRS as typeof OBJECT_TO_PAIRS],
  },
  {
    name: "Bag",
    domain: BAGS as typeof BAGS,
    codecs: [BAG_JSON as typeof BAG_JSON],
    structures: [BAG_JOIN as typeof BAG_JOIN, BAG_ITEMS as typeof BAG_ITEMS],
    maps: [BAG_TO_HASH_SET as typeof BAG_TO_HASH_SET, BAG_TO_TREE_SET as typeof BAG_TO_TREE_SET],
  },
  {
    name: "HashSet",
    domain: HASH_SETS as typeof HASH_SETS,
    codecs: [HASH_SET_JSON as typeof HASH_SET_JSON],
    structures: [HASH_SET_LATTICE as typeof HASH_SET_LATTICE, HASH_SET_ITEMS as typeof HASH_SET_ITEMS],
    maps: [],
  },
  {
    name: "TreeSet",
    domain: TREE_SETS as typeof TREE_SETS,
    codecs: [TREE_SET_JSON as typeof TREE_SET_JSON],
    structures: [TREE_SET_LATTICE as typeof TREE_SET_LATTICE, TREE_SET_ITEMS as typeof TREE_SET_ITEMS],
    maps: [],
  },
  {
    name: "RangeSet",
    domain: RANGE_SETS as typeof RANGE_SETS,
    codecs: [RANGE_SET_JSON as typeof RANGE_SET_JSON],
    structures: [RANGE_SET_LATTICE as typeof RANGE_SET_LATTICE],
    maps: [],
  },
  {
    name: "Tree",
    domain: TREES as typeof TREES,
    codecs: [TREE_JSON as typeof TREE_JSON],
    structures: [TREE_VALUES as typeof TREE_VALUES],
    maps: [],
  },
  {
    name: "Forest",
    domain: FORESTS as typeof FORESTS,
    codecs: [FOREST_JSON as typeof FOREST_JSON],
    structures: [FOREST_JOIN as typeof FOREST_JOIN],
    maps: [FOREST_TO_LIST as typeof FOREST_TO_LIST],
  },
  {
    name: "Rows",
    domain: ROWS as typeof ROWS,
    codecs: [ROWS_JSON as typeof ROWS_JSON],
    structures: [ROWS_APPEND as typeof ROWS_APPEND],
    maps: [ROWS_SELECT as typeof ROWS_SELECT, ROWS_PROJECT as typeof ROWS_PROJECT, ROWS_JOIN as typeof ROWS_JOIN, ROWS_TO_BAG as typeof ROWS_TO_BAG],
  },
] as const;
