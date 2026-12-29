/** The object as a table from texts to values: its list of pairs, its merge and its two maps, as functions and as data. */

import { concat, map } from "../fx/iter.js";
import type { Decoded, Draw, Monoid, Semigroup } from "./form.js";
import { drawMany, isTexts, TEXT_FUNCTIONS, TEXTS } from "./text.js";

/**
 * An object that is a table from texts to values. Its keys are the own enumerable text keys. A key of a symbol and an
 * inherited name, for example `constructor`, are not keys of the table.
 */
export interface Table<V> {
  readonly [key: string]: V;
}

/** A key and its value. */
export type Pair<V> = readonly [key: string, value: V];

/**
 * The join that keeps the last value. The merge of two objects with it is the spread `{ ...left, ...right }`.
 *
 * @example
 * objectMonoid<number>(last).combine({ a: 1 }, { a: 2 }); // { a: 2 }
 */
export const last: Semigroup<any> = { combine: (_left, right) => right };

/**
 * This function makes an object from pairs. The values of one key join with `values`, in the order of the pairs. The
 * default keeps the last value.
 *
 * Each key becomes an own key, so the keys `__proto__` and `constructor` are safe: they change no prototype. The object
 * lists its keys in the order of the language. The keys that are array indexes come first, from small to large. The other
 * keys come after them, in the order of their first pair.
 *
 * @example
 * objectOf([["a", 1], ["b", 2], ["a", 3]]); // { a: 3, b: 2 }
 * objectOf([["a", 1], ["b", 2], ["a", 3]], countMonoid); // { a: 4, b: 2 }
 */
export function objectOf<V>(pairs: Iterable<Pair<V>>, values: Semigroup<V> = last): Table<V> {
  const table = new Map<string, V>();
  for (const [key, value] of pairs) table.set(key, table.has(key) ? values.combine(table.get(key)!, value) : value);
  return Object.fromEntries(table);
}

/**
 * This function gives the pairs of an object, sorted by the UTF-16 code units of the keys. The order of the inserts
 * does not change the result, so two equal objects give two equal lists. `objectOf` is the way back.
 *
 * @example
 * pairsOf({ b: 2, a: 1, 10: 0 }); // [["10", 0], ["a", 1], ["b", 2]]
 */
export function pairsOf<V>(object: Table<V>): readonly Pair<V>[] {
  return Object.keys(object)
    .sort()
    .map((key) => [key, object[key]!]);
}

/** This function gives the value of an own key, or `undefined`. An inherited name, for example `toString`, has no value. */
export function valueAt<V>(object: Table<V>, key: string): V | undefined {
  return Object.hasOwn(object, key) ? object[key] : undefined;
}

/**
 * This function gives the monoid of the objects under the merge. A key of one object keeps its value. A key of the two
 * objects gets the join of its two values, left first. The empty value is the object with no key.
 *
 * @param values - The join of the values. With `last`, the merge is the spread of the two objects.
 *
 * @example
 * objectMonoid(countMonoid).combine({ a: 1, b: 1 }, { a: 2 }); // { a: 3, b: 1 }
 */
export function objectMonoid<V>(values: Semigroup<V>): Monoid<Table<V>> {
  return { empty: {}, combine: (left, right) => objectOf(concat(Object.entries(left), Object.entries(right)), values) };
}

/**
 * This function changes each value of an object, and keeps the keys. The function `f` gets the value only.
 *
 * @example
 * mapValues({ a: 1, b: 2 }, (n) => n * 10); // { a: 10, b: 20 }
 */
export function mapValues<A, B>(object: Table<A>, f: (value: A) => B): Table<B> {
  return objectOf(map(Object.entries(object), ([key, value]) => [key, f(value)]));
}

/**
 * This function changes each key of an object. When two keys become equal, their values join with `values`, in the
 * order of the old keys by code units. So the order of the inserts does not change the result.
 *
 * With a join that commutes, two maps are equal to one map of the two functions together, and the map keeps the merge.
 * With `last`, these two laws hold only when no keys become equal.
 *
 * @example
 * mapKeys({ ab: 1, ac: 2, b: 3 }, (key) => key.slice(0, 1), countMonoid); // { a: 3, b: 3 }
 */
export function mapKeys<V>(object: Table<V>, f: (key: string) => string, values: Semigroup<V>): Table<V> {
  return objectOf(map(pairsOf(object), ([key, value]) => [f(key), value]), values);
}

/** This function tells if a value of any type is a plain object. An array and an instance of a class are not. */
const isPlain = (value: unknown): value is Table<unknown> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || Object.getPrototypeOf(prototype) === null;
};

/** This function tells if a value of any type is a plain object with only values that pass a test. */
export const isTableOf = <V>(value: unknown, test: (item: unknown) => item is V): value is Table<V> => isPlain(value) && Object.values(value).every(test);

const isText = (value: unknown): value is string => typeof value === "string";

/** This function tells if two objects have the same keys with the same values. The order of the keys has no effect. */
export const sameTable = <V>(a: Table<V>, b: Table<V>): boolean => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key]);
};

const isPair = (value: unknown): value is Pair<string> => isTexts(value) && value.length === 2;

const samePairs = (a: readonly Pair<string>[], b: readonly Pair<string>[]): boolean =>
  a.length === b.length && a.every(([key, value], at) => key === b[at]![0] && value === b[at]![1]);

const samplePairs = (random: Draw): readonly Pair<string>[] => drawMany(random, 4, () => [TEXTS.sample(random), TEXTS.sample(random)]);

/** The domain of the lists of pairs. A key can occur more than one time. */
export const PAIRS = {
  name: "Pairs",
  description: "the arrays of pairs of a key and a value, with their order",
  exact: true,
  equals: (a: readonly Pair<string>[], b: readonly Pair<string>[]): boolean => samePairs(a, b),
  contains: (a: readonly Pair<string>[]): boolean => Array.isArray(a) && a.every(isPair),
  sample: (random: Draw): readonly Pair<string>[] => samplePairs(random),
  show: (a: readonly Pair<string>[]): string => JSON.stringify(a),
} as const;

/** The monoid of the lists of pairs under the join. */
export const PAIR_JOIN = {
  level: "monoid",
  name: "Pairs (++)",
  carrier: PAIRS as typeof PAIRS,
  op: {
    name: "join",
    symbol: "++",
    arity: 2,
    apply: (a: readonly Pair<string>[], b: readonly Pair<string>[]): readonly Pair<string>[] => [...concat(a, b)],
  },
  identity: { name: "empty", symbol: "[]", arity: 0, value: [] as readonly Pair<string>[] },
  claims: { closed: true, associative: true, leftIdentity: true, rightIdentity: true },
} as const;

/** The domain of the objects with texts as values. The order of the keys does not make two objects different. */
export const OBJECTS = {
  name: "Object",
  description: "the plain objects from texts to texts, with no order of the keys",
  exact: true,
  equals: (a: Table<string>, b: Table<string>): boolean => sameTable(a, b),
  contains: (a: Table<string>): boolean => isTableOf(a, isText),
  sample: (random: Draw): Table<string> => objectOf(samplePairs(random)),
  show: (a: Table<string>): string => JSON.stringify(pairsOf(a)),
} as const;

/** The objects as objects of JSON. */
export const OBJECT_JSON = {
  level: "codec",
  name: "Object as JSON",
  carrier: OBJECTS as typeof OBJECTS,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: Table<string>): Table<string> => a },
  decode: {
    name: "decode",
    symbol: "decode",
    arity: 1,
    apply: (json: unknown): Decoded<Table<string>> =>
      isTableOf(json, isText) ? { tag: "ok", value: json } : { tag: "err", error: "an object of texts is a plain object, and each value is a text" },
  },
  foreign: [null, "a", 1, [], [["a", "b"]], { a: 1 }, { a: "b", c: null }, { a: { b: "c" } }],
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The monoid of the objects under the merge that keeps the last value. */
export const OBJECT_MERGE = {
  level: "monoid",
  name: "Object (merge)",
  carrier: OBJECTS as typeof OBJECTS,
  op: {
    name: "merge",
    symbol: "◁",
    arity: 2,
    apply: (a: Table<string>, b: Table<string>): Table<string> => objectMonoid<string>(last).combine(a, b),
  },
  identity: { name: "empty", symbol: "{}", arity: 0, value: {} as Table<string> },
  claims: { closed: true, associative: true, idempotent: true, leftIdentity: true, rightIdentity: true },
  refuted: [{ law: "commutative", arguments: [{ a: "1" }, { a: "2" }], note: "the last value of a key stays" }],
} as const;

/** The functor of the objects over their values. The keys stay. */
export const OBJECT_VALUES = {
  level: "functor",
  name: "Object values",
  carrier: OBJECTS as typeof OBJECTS,
  map: {
    name: "mapValues",
    symbol: "map",
    arity: 2,
    apply: (a: Table<string>, f: (value: string) => string): Table<string> => mapValues(a, f),
  },
  functions: TEXT_FUNCTIONS as typeof TEXT_FUNCTIONS,
  claims: { mapIdentity: true, mapComposition: true },
} as const;

/** The object of a list of pairs, where the last value of a key stays. The object of a join is the merge of the objects. */
export const PAIRS_TO_OBJECT = {
  level: "homomorphism",
  name: "Pairs → Object",
  carrier: PAIRS as typeof PAIRS,
  source: PAIR_JOIN as typeof PAIR_JOIN,
  target: OBJECT_MERGE as typeof OBJECT_MERGE,
  map: { name: "objectOf", symbol: "objectOf", arity: 1, apply: (a: readonly Pair<string>[]): Table<string> => objectOf(a) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;

/** The sorted pairs of an object, with `objectOf` as the way back. */
export const OBJECT_TO_PAIRS = {
  level: "structure-map",
  name: "Object → Pairs",
  carrier: OBJECTS as typeof OBJECTS,
  source: OBJECT_MERGE as typeof OBJECT_MERGE,
  target: PAIR_JOIN as typeof PAIR_JOIN,
  map: { name: "pairsOf", symbol: "pairsOf", arity: 1, apply: (a: Table<string>): readonly Pair<string>[] => pairsOf(a) },
  back: {
    name: "pairsOf back",
    symbol: "pairsOf⁻¹",
    arity: 1,
    apply: (pairs: readonly Pair<string>[]): Table<string> | undefined => {
      const object = objectOf(pairs);
      return samePairs(pairsOf(object), pairs) ? object : undefined;
    },
  },
  claims: { mapClosed: true, keepsIdentities: true, injective: true },
  refuted: [{ law: "keepsOperations", arguments: [{ b: "1" }, { a: "2" }], note: "the pairs of a merge are sorted, and a join of two lists is not" }],
} as const;
