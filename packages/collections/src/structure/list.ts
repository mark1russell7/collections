/** The list: its join, its functor and its monad, as plain functions and as data. */

import { concat, flatMap, map } from "../fx/iter.js";
import { COUNT_ADD } from "./count.js";
import type { Decoded, Draw, Monoid } from "./form.js";
import { drawMany, isTexts, TEXT_FUNCTIONS, TEXTS } from "./text.js";

/** The container of a list: one value in a list, a function on each item, and a function that gives a list for each item. */
export interface ListMonad {
  /** This function gives the list of one item. */
  readonly of: <A>(item: A) => readonly A[];
  /** This function gives the list of the results of `f`. The function `f` gets the item only, and not the index. */
  readonly map: <A, B>(items: Iterable<A>, f: (item: A) => B) => readonly B[];
  /** This function joins the lists that `f` gives, in the order of the items. */
  readonly flatMap: <A, B>(items: Iterable<A>, f: (item: A) => Iterable<B>) => readonly B[];
}

/** The monoid of the lists. Its join reads any two iterables and gives an array. */
export interface ListMonoid<T> extends Monoid<readonly T[]> {
  /** This function gives the items of the left list, and then the items of the right list. */
  readonly combine: (left: Iterable<T>, right: Iterable<T>) => readonly T[];
}

/**
 * This function gives the monoid of the lists: the join puts the items of the right list after the items of the left
 * list. The join reads any iterable and gives an array. It copies the two lists, so a fold of many lists with it takes
 * quadratic time. `listMonad.flatMap` joins many lists in linear time.
 *
 * @example
 * listMonoid<number>().combine([1, 2], [3]); // [1, 2, 3]
 */
export function listMonoid<T>(): ListMonoid<T> {
  return { empty: [], combine: (left, right) => [...concat(left, right)] };
}

/**
 * The functor and the monad of the list. Each function reads any iterable and gives an array.
 *
 * @example
 * listMonad.map([1, 2], (n) => n * 10); // [10, 20]
 * listMonad.flatMap(["ab", "c"], (word) => word); // ["a", "b", "c"]
 */
export const listMonad: ListMonad = {
  of: (item) => [item],
  map: (items, f) => [...map(items, (item) => f(item))],
  flatMap: (items, f) => [...flatMap(items, (item) => f(item))],
};

/** The domain of the lists of texts. A sample has up to five items. */
export const LISTS = {
  name: "List",
  description: "the arrays of texts, with their order",
  exact: true,
  equals: (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((item, at) => item === b[at]),
  contains: (a: readonly string[]): boolean => isTexts(a),
  sample: (random: Draw): readonly string[] => drawMany(random, 5, TEXTS.sample),
  show: (a: readonly string[]): string => JSON.stringify(a),
} as const;

/** The lists as arrays of JSON. */
export const LIST_JSON = {
  level: "codec",
  name: "List as JSON",
  carrier: LISTS as typeof LISTS,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: readonly string[]): readonly string[] => a },
  decode: {
    name: "decode",
    symbol: "decode",
    arity: 1,
    apply: (json: unknown): Decoded<readonly string[]> => (isTexts(json) ? { tag: "ok", value: json } : { tag: "err", error: "a list is an array of texts" }),
  },
  foreign: [null, "a", 1, {}, { length: 0 }, [1], ["a", null], [["a"]]],
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The monoid of the lists under the join. The order of the items stays, so the join does not commute. */
export const LIST_JOIN = {
  level: "monoid",
  name: "List (++)",
  carrier: LISTS as typeof LISTS,
  op: { name: "join", symbol: "++", arity: 2, apply: (a: readonly string[], b: readonly string[]): readonly string[] => [...concat(a, b)] },
  identity: { name: "empty", symbol: "[]", arity: 0, value: [] as readonly string[] },
  claims: { closed: true, associative: true, leftIdentity: true, rightIdentity: true },
  refuted: [
    { law: "commutative", arguments: [["a"], ["b"]], note: "the order of the items stays" },
    { law: "idempotent", arguments: [["a"]], note: "a join keeps each copy of an item" },
  ],
} as const;

/** The monad of the lists. A map keeps the length, and a `flatMap` joins the list of each item. */
export const LIST_MONAD = {
  level: "monad",
  name: "List",
  carrier: LISTS as typeof LISTS,
  element: TEXTS as typeof TEXTS,
  map: { name: "map", symbol: "map", arity: 2, apply: (a: readonly string[], f: (item: string) => string): readonly string[] => listMonad.map(a, f) },
  functions: TEXT_FUNCTIONS as typeof TEXT_FUNCTIONS,
  of: { name: "of", symbol: "of", arity: 1, apply: (item: string): readonly string[] => listMonad.of(item) },
  flatMap: {
    name: "flatMap",
    symbol: "flatMap",
    arity: 2,
    apply: (a: readonly string[], f: (item: string) => readonly string[]): readonly string[] => listMonad.flatMap(a, f),
  },
  arrows: [
    { name: "letters", symbol: "letters", arity: 1, apply: (a: string): readonly string[] => [...a] },
    { name: "marked", symbol: "marked", arity: 1, apply: (a: string): readonly string[] => [a, `${a}!`] },
    { name: "none", symbol: "none", arity: 1, apply: (): readonly string[] => [] },
  ],
  claims: {
    mapIdentity: true,
    mapComposition: true,
    unitLeft: true,
    unitRight: true,
    flatMapAssociative: true,
    mapAgrees: true,
  },
} as const;

/** The length of a list. The length of a join is the sum of the lengths. */
export const LIST_LENGTH = {
  level: "homomorphism",
  name: "List → Count",
  carrier: LISTS as typeof LISTS,
  source: LIST_JOIN as typeof LIST_JOIN,
  target: COUNT_ADD as typeof COUNT_ADD,
  map: { name: "length", symbol: "length", arity: 1, apply: (a: readonly string[]): number => a.length },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;
