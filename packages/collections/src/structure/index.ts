/**
 * The entry `@mark1russell7/collections/structure`: the join, the empty value, the map and the fold of the collections.
 *
 * It has two layers. The plain functions work on items of any type. The data in capital letters describes the same
 * operations over texts, with the laws that each one claims. `TYPES` lists that data in the form of a type library, and
 * `checkPackage` of `@mark1russell7/structures/catalog` reads it. This entry imports no package.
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
export { TYPES } from "./types.js";
