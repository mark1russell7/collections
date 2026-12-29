/** The bag: an object that holds the number of times that each item occurs. Its functions and its data. */

import { map } from "../fx/iter.js";
import { COUNTS, countMonoid } from "./count.js";
import type { Decoded, Draw, Monoid } from "./form.js";
import { LIST_JOIN, LISTS } from "./list.js";
import { isTableOf, mapKeys, objectMonoid, objectOf, type Pair, pairsOf, sameTable, type Table } from "./object.js";
import { drawMany, TEXT_FUNCTIONS, TEXTS } from "./text.js";

/** A bag of texts: each item with its count, which is an integer of 1 or more. An item that does not occur has no key. */
export type Bag = Table<number>;

/**
 * This function gives the bag of a list: the count of each item. The order of the items does not change the bag.
 *
 * @example
 * bagOf(["tea", "milk", "tea"]); // { tea: 2, milk: 1 }
 */
export function bagOf(items: Iterable<string>): Bag {
  return objectOf(
    map(items, (item): Pair<number> => [item, 1]),
    countMonoid,
  );
}

/** The monoid of the bags. The join is the merge of two objects with the sum of the counts, and it commutes. */
export const bagMonoid: Monoid<Bag> = /* @__PURE__ */ objectMonoid(countMonoid);

/**
 * This function changes each item of a bag. The counts of items that become equal are added, so the bag of a mapped list
 * is the mapped bag of the list.
 *
 * @example
 * mapBag({ ab: 1, ac: 2 }, (item) => item.slice(0, 1)); // { a: 3 }
 */
export function mapBag(bag: Bag, f: (item: string) => string): Bag {
  return mapKeys(bag, f, countMonoid);
}

const isCount = (value: unknown): value is number => typeof value === "number" && value > 0 && COUNTS.contains(value);

/** The domain of the bags of texts. A sample has up to four items, and some counts are near the largest one. */
export const BAGS = {
  name: "Bag",
  description: "the plain objects from texts to counts of 1 or more",
  exact: true,
  equals: (a: Bag, b: Bag): boolean => sameTable(a, b),
  contains: (a: Bag): boolean => isTableOf(a, isCount),
  sample: (random: Draw): Bag => objectOf(drawMany(random, 4, () => [TEXTS.sample(random), Math.max(1, COUNTS.sample(random))])),
  show: (a: Bag): string => JSON.stringify(pairsOf(a)),
} as const;

/** The bags as objects of JSON. The decoder refuses a count of 0, because a bag has no key for an item that does not occur. */
export const BAG_JSON = {
  level: "codec",
  name: "Bag as JSON",
  carrier: BAGS as typeof BAGS,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: Bag): Bag => a },
  decode: {
    name: "decode",
    symbol: "decode",
    arity: 1,
    apply: (json: unknown): Decoded<Bag> =>
      isTableOf(json, isCount) ? { tag: "ok", value: json } : { tag: "err", error: "a bag is a plain object, and each value is a safe integer of 1 or more" },
  },
  foreign: [null, 1, "a", ["a"], [], { a: 0 }, { a: -1 }, { a: 1.5 }, { a: "1" }, { a: 1, b: null }, { a: 9_007_199_254_740_992 }],
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The commutative monoid of the bags under the merge with a sum. */
export const BAG_JOIN = {
  level: "monoid",
  name: "Bag (+)",
  carrier: BAGS as typeof BAGS,
  op: { name: "join", symbol: "+", arity: 2, apply: (a: Bag, b: Bag): Bag => bagMonoid.combine(a, b) },
  identity: { name: "empty", symbol: "{}", arity: 0, value: {} as Bag },
  claims: { closed: true, associative: true, commutative: true, leftIdentity: true, rightIdentity: true },
  refuted: [{ law: "idempotent", arguments: [{ a: 1 }], note: "a join of a bag with itself has each count two times" }],
} as const;

/** The functor of the bags over their items. The counts of items that become equal are added. */
export const BAG_ITEMS = {
  level: "functor",
  name: "Bag items",
  carrier: BAGS as typeof BAGS,
  map: { name: "mapBag", symbol: "map", arity: 2, apply: (a: Bag, f: (item: string) => string): Bag => mapBag(a, f) },
  functions: TEXT_FUNCTIONS as typeof TEXT_FUNCTIONS,
  claims: { mapIdentity: true, mapComposition: true },
} as const;

/** The bag of a list. The map keeps the join and loses the order of the items. */
export const LIST_TO_BAG = {
  level: "homomorphism",
  name: "List → Bag",
  carrier: LISTS as typeof LISTS,
  source: LIST_JOIN as typeof LIST_JOIN,
  target: BAG_JOIN as typeof BAG_JOIN,
  map: { name: "bagOf", symbol: "bagOf", arity: 1, apply: (a: readonly string[]): Bag => bagOf(a) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;
