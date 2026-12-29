/** The types of this entry, as the list that the check of a type library reads. */

import { LIST_JOIN, LIST_JSON, LIST_LENGTH, LIST_MONAD, LISTS } from "./list.js";
import { OBJECT_JSON, OBJECT_MERGE, OBJECT_TO_PAIRS, OBJECT_VALUES, OBJECTS, PAIR_JOIN, PAIRS_TO_OBJECT } from "./object.js";

/** The types of this library. The function `checkPackage` of `@mark1russell7/structures/catalog` reads this list. */
export const TYPES = [
  {
    name: "List",
    domain: LISTS as typeof LISTS,
    codecs: [LIST_JSON as typeof LIST_JSON],
    structures: [LIST_JOIN as typeof LIST_JOIN, LIST_MONAD as typeof LIST_MONAD],
    maps: [LIST_LENGTH as typeof LIST_LENGTH],
  },
  {
    name: "Object",
    domain: OBJECTS as typeof OBJECTS,
    codecs: [OBJECT_JSON as typeof OBJECT_JSON],
    structures: [OBJECT_MERGE as typeof OBJECT_MERGE, OBJECT_VALUES as typeof OBJECT_VALUES, PAIR_JOIN as typeof PAIR_JOIN],
    maps: [PAIRS_TO_OBJECT as typeof PAIRS_TO_OBJECT, OBJECT_TO_PAIRS as typeof OBJECT_TO_PAIRS],
  },
] as const;
