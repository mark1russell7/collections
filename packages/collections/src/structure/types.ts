/** The types of this entry, as the list that the check of a type library reads. */

import { LIST_JOIN, LIST_JSON, LIST_LENGTH, LIST_MONAD, LISTS } from "./list.js";

/** The types of this library. The function `checkPackage` of `@mark1russell7/structures/catalog` reads this list. */
export const TYPES = [
  {
    name: "List",
    domain: LISTS as typeof LISTS,
    codecs: [LIST_JSON as typeof LIST_JSON],
    structures: [LIST_JOIN as typeof LIST_JOIN, LIST_MONAD as typeof LIST_MONAD],
    maps: [LIST_LENGTH as typeof LIST_LENGTH],
  },
] as const;
