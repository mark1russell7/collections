/** The sets: the lattice of the union and the intersection for each set type of this package, as functions and as data. */

import { filter, map } from "../fx/iter.js";
import { HashSet, hashSet } from "../impl/hash-set.js";
import { TreeSet, treeSet } from "../impl/tree-set.js";
import type { ReadonlySet, Set } from "../interfaces/set.js";
import { compareKeys } from "../order/rank.js";
import { type Bag, BAG_JOIN, BAGS } from "./bag.js";
import type { Decoded, Draw, Lattice, Monoid } from "./form.js";
import { LIST_JOIN, LISTS } from "./list.js";
import { drawMany, isTexts, TEXT_FUNCTIONS, TEXTS } from "./text.js";

/**
 * This function makes a set from items. The parameter `make` gives an empty set, so the caller selects the type of the
 * set and its equality or its order.
 *
 * @example
 * setOf(() => treeSet<number>(), [3, 1, 3]); // the set 1, 3
 */
export function setOf<T, S extends Set<T>>(make: () => S & Set<T>, items: Iterable<NoInfer<T>>): S {
  const set = make();
  set.addAll(items);
  return set;
}

/** This function makes the set of the items of a bag. It loses the counts. */
export function setOfBag<S extends Set<string>>(make: () => S, bag: Bag): S {
  return setOf(make, Object.keys(bag));
}

/**
 * This function makes the set of the results of `f`. The function `f` gets the item only. Items that become equal are
 * one item in the result.
 */
export function mapSet<A, B, S extends Set<B>>(make: () => S & Set<B>, items: ReadonlySet<A>, f: (item: A) => NoInfer<B>): S {
  return setOf(
    make,
    map(items, (item) => f(item)),
  );
}

/**
 * This function gives the lattice of a set type: `join` is the union, and `meet` is the intersection. Each operation
 * makes a new set and changes no input. The two inputs must have the equality or the order of the sets of `make`.
 *
 * @example
 * const { meet, join } = setLattice(() => hashSet<number>());
 * join(hashSet([1, 2]), hashSet([2, 3])); // the set 1, 2, 3
 * meet(hashSet([1, 2]), hashSet([2, 3])); // the set 2
 */
export function setLattice<S extends Set<any>>(make: () => S): Lattice<S> {
  return {
    meet: (left, right) =>
      setOf(
        make,
        filter(left, (item) => right.contains(item)),
      ),
    join: (left, right) => {
      const set = setOf(make, left);
      set.addAll(right);
      return set;
    },
  };
}

/** This function gives the monoid of a set type under the union. Each read of `empty` gives a new set, because a set can change. */
export function unionMonoid<S extends Set<any>>(make: () => S): Monoid<S> {
  return {
    get empty() {
      return make();
    },
    combine: setLattice(make).join,
  };
}

/** This function gives the texts of a set, sorted by their code units. */
const textsOf = (set: ReadonlySet<string>): readonly string[] => [...set].sort();

const isBelow = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean => b.containsAll(a);

const isSame = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean => a.size === b.size && isBelow(a, b);

/** This function decodes the one array of a set: its texts, sorted, with no text two times. */
const decodeSet = <S extends Set<string>>(make: () => S, json: unknown): Decoded<S> =>
  isTexts(json) && json.every((item, at) => at === 0 || json[at - 1]! < item)
    ? { tag: "ok", value: setOf(make, json) }
    : { tag: "err", error: "a set is an array of texts, sorted by their code units, with no text two times" };

/** The values that are not the array of a set. The last two are not sorted, or have a text two times. */
const FOREIGN: readonly unknown[] = [null, "a", 1, {}, [1], ["a", null], ["b", "a"], ["a", "a"]];

const sampleSet = <S extends Set<string>>(make: () => S, random: Draw): S => setOf(make, drawMany(random, 5, TEXTS.sample));

const hashTexts = (): HashSet<string> => hashSet<string>();

/** The order is by code units. The default order of a tree set reads a locale, and gives some different texts as equal. */
const treeTexts = (): TreeSet<string> => treeSet<string>({ compare: compareKeys });

/** The domain of the HashSets of texts. */
export const HASH_SETS = {
  name: "HashSet",
  description: "the finite sets of texts in a HashSet",
  exact: true,
  equals: (a: HashSet<string>, b: HashSet<string>): boolean => isSame(a, b),
  contains: (a: HashSet<string>): boolean => a instanceof HashSet && isTexts([...a]),
  sample: (random: Draw): HashSet<string> => sampleSet(hashTexts, random),
  show: (a: HashSet<string>): string => JSON.stringify(textsOf(a)),
} as const;

/** The HashSets as sorted arrays of JSON. Each set has one array, and the decoder refuses each other array. */
export const HASH_SET_JSON = {
  level: "codec",
  name: "HashSet as JSON",
  carrier: HASH_SETS as typeof HASH_SETS,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: HashSet<string>): readonly string[] => textsOf(a) },
  decode: { name: "decode", symbol: "decode", arity: 1, apply: (json: unknown): Decoded<HashSet<string>> => decodeSet(hashTexts, json) },
  foreign: FOREIGN as typeof FOREIGN,
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The commutative monoid of the HashSets under the union. Each read of the empty set gives a new one. */
export const HASH_SET_UNION = {
  level: "monoid",
  name: "HashSet (∪)",
  carrier: HASH_SETS as typeof HASH_SETS,
  op: { name: "union", symbol: "∪", arity: 2, apply: (a: HashSet<string>, b: HashSet<string>): HashSet<string> => setLattice(hashTexts).join(a, b) },
  identity: {
    name: "empty",
    symbol: "∅",
    arity: 0,
    get value(): HashSet<string> {
      return hashTexts();
    },
  },
  claims: { closed: true, associative: true, commutative: true, idempotent: true, leftIdentity: true, rightIdentity: true },
} as const;

/** The HashSets under the intersection. It has no identity, because no finite set has each text. */
export const HASH_SET_INTERSECTION = {
  level: "semigroup",
  name: "HashSet (∩)",
  carrier: HASH_SETS as typeof HASH_SETS,
  op: { name: "intersection", symbol: "∩", arity: 2, apply: (a: HashSet<string>, b: HashSet<string>): HashSet<string> => setLattice(hashTexts).meet(a, b) },
  claims: { closed: true, associative: true, commutative: true, idempotent: true },
} as const;

/** The lattice of the HashSets under the intersection and the union, with the order of the subsets. */
export const HASH_SET_LATTICE = {
  level: "lattice",
  name: "HashSet (∩, ∪)",
  carrier: HASH_SETS as typeof HASH_SETS,
  leq: { name: "isSubset", symbol: "⊆", arity: 2, apply: (a: HashSet<string>, b: HashSet<string>): boolean => isBelow(a, b) },
  meet: HASH_SET_INTERSECTION as typeof HASH_SET_INTERSECTION,
  join: HASH_SET_UNION as typeof HASH_SET_UNION,
  claims: {
    reflexive: true,
    antisymmetric: true,
    transitive: true,
    meetAgrees: true,
    joinAgrees: true,
    meetAbsorbs: true,
    joinAbsorbs: true,
    distributive: true,
  },
} as const;

/** The functor of the HashSets over their items. Items that become equal are one item. */
export const HASH_SET_ITEMS = {
  level: "functor",
  name: "HashSet items",
  carrier: HASH_SETS as typeof HASH_SETS,
  map: { name: "mapSet", symbol: "map", arity: 2, apply: (a: HashSet<string>, f: (item: string) => string): HashSet<string> => mapSet(hashTexts, a, f) },
  functions: TEXT_FUNCTIONS as typeof TEXT_FUNCTIONS,
  claims: { mapIdentity: true, mapComposition: true },
} as const;

/** The HashSet of a list. The map changes a join of lists to a union, and loses the order and the copies of the items. */
export const LIST_TO_HASH_SET = {
  level: "homomorphism",
  name: "List → HashSet",
  carrier: LISTS as typeof LISTS,
  source: LIST_JOIN as typeof LIST_JOIN,
  target: HASH_SET_UNION as typeof HASH_SET_UNION,
  map: { name: "setOf", symbol: "setOf", arity: 1, apply: (a: readonly string[]): HashSet<string> => setOf(hashTexts, a) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;

/** The HashSet of a bag. The map changes a join of bags to a union, and loses the counts. */
export const BAG_TO_HASH_SET = {
  level: "homomorphism",
  name: "Bag → HashSet",
  carrier: BAGS as typeof BAGS,
  source: BAG_JOIN as typeof BAG_JOIN,
  target: HASH_SET_UNION as typeof HASH_SET_UNION,
  map: { name: "setOfBag", symbol: "setOfBag", arity: 1, apply: (a: Bag): HashSet<string> => setOfBag(hashTexts, a) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;

/** The domain of the TreeSets of texts. Its order is by the code units of the texts. */
export const TREE_SETS = {
  name: "TreeSet",
  description: "the finite sets of texts in a TreeSet",
  exact: true,
  equals: (a: TreeSet<string>, b: TreeSet<string>): boolean => isSame(a, b),
  contains: (a: TreeSet<string>): boolean => a instanceof TreeSet && isTexts([...a]),
  sample: (random: Draw): TreeSet<string> => sampleSet(treeTexts, random),
  show: (a: TreeSet<string>): string => JSON.stringify(textsOf(a)),
} as const;

/** The TreeSets as sorted arrays of JSON. Each set has one array, and the decoder refuses each other array. */
export const TREE_SET_JSON = {
  level: "codec",
  name: "TreeSet as JSON",
  carrier: TREE_SETS as typeof TREE_SETS,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: TreeSet<string>): readonly string[] => textsOf(a) },
  decode: { name: "decode", symbol: "decode", arity: 1, apply: (json: unknown): Decoded<TreeSet<string>> => decodeSet(treeTexts, json) },
  foreign: FOREIGN as typeof FOREIGN,
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The commutative monoid of the TreeSets under the union. Each read of the empty set gives a new one. */
export const TREE_SET_UNION = {
  level: "monoid",
  name: "TreeSet (∪)",
  carrier: TREE_SETS as typeof TREE_SETS,
  op: { name: "union", symbol: "∪", arity: 2, apply: (a: TreeSet<string>, b: TreeSet<string>): TreeSet<string> => setLattice(treeTexts).join(a, b) },
  identity: {
    name: "empty",
    symbol: "∅",
    arity: 0,
    get value(): TreeSet<string> {
      return treeTexts();
    },
  },
  claims: { closed: true, associative: true, commutative: true, idempotent: true, leftIdentity: true, rightIdentity: true },
} as const;

/** The TreeSets under the intersection. It has no identity, because no finite set has each text. */
export const TREE_SET_INTERSECTION = {
  level: "semigroup",
  name: "TreeSet (∩)",
  carrier: TREE_SETS as typeof TREE_SETS,
  op: { name: "intersection", symbol: "∩", arity: 2, apply: (a: TreeSet<string>, b: TreeSet<string>): TreeSet<string> => setLattice(treeTexts).meet(a, b) },
  claims: { closed: true, associative: true, commutative: true, idempotent: true },
} as const;

/** The lattice of the TreeSets under the intersection and the union, with the order of the subsets. */
export const TREE_SET_LATTICE = {
  level: "lattice",
  name: "TreeSet (∩, ∪)",
  carrier: TREE_SETS as typeof TREE_SETS,
  leq: { name: "isSubset", symbol: "⊆", arity: 2, apply: (a: TreeSet<string>, b: TreeSet<string>): boolean => isBelow(a, b) },
  meet: TREE_SET_INTERSECTION as typeof TREE_SET_INTERSECTION,
  join: TREE_SET_UNION as typeof TREE_SET_UNION,
  claims: {
    reflexive: true,
    antisymmetric: true,
    transitive: true,
    meetAgrees: true,
    joinAgrees: true,
    meetAbsorbs: true,
    joinAbsorbs: true,
    distributive: true,
  },
} as const;

/** The functor of the TreeSets over their items. Items that become equal are one item. */
export const TREE_SET_ITEMS = {
  level: "functor",
  name: "TreeSet items",
  carrier: TREE_SETS as typeof TREE_SETS,
  map: { name: "mapSet", symbol: "map", arity: 2, apply: (a: TreeSet<string>, f: (item: string) => string): TreeSet<string> => mapSet(treeTexts, a, f) },
  functions: TEXT_FUNCTIONS as typeof TEXT_FUNCTIONS,
  claims: { mapIdentity: true, mapComposition: true },
} as const;

/** The TreeSet of a list. The map changes a join of lists to a union, and loses the order and the copies of the items. */
export const LIST_TO_TREE_SET = {
  level: "homomorphism",
  name: "List → TreeSet",
  carrier: LISTS as typeof LISTS,
  source: LIST_JOIN as typeof LIST_JOIN,
  target: TREE_SET_UNION as typeof TREE_SET_UNION,
  map: { name: "setOf", symbol: "setOf", arity: 1, apply: (a: readonly string[]): TreeSet<string> => setOf(treeTexts, a) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;

/** The TreeSet of a bag. The map changes a join of bags to a union, and loses the counts. */
export const BAG_TO_TREE_SET = {
  level: "homomorphism",
  name: "Bag → TreeSet",
  carrier: BAGS as typeof BAGS,
  source: BAG_JOIN as typeof BAG_JOIN,
  target: TREE_SET_UNION as typeof TREE_SET_UNION,
  map: { name: "setOfBag", symbol: "setOfBag", arity: 1, apply: (a: Bag): TreeSet<string> => setOfBag(treeTexts, a) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;
