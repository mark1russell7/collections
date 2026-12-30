/** The range set: the lattice of the sets of integers that a list of ranges holds, as functions and as data. */

import { type IntegerRange, intersectRanges, isIntegerRange, normalizeRanges, type RangeSet, subtractRanges, unionRanges } from "../ranges/range-set.js";
import type { Decoded, Draw, Lattice } from "./form.js";
import { drawMany } from "./text.js";

/** The lattice of the range sets: `join` is `unionRanges`, and `meet` is `intersectRanges`. */
export const rangeLattice: Lattice<RangeSet> = { meet: intersectRanges, join: unionRanges };

/** This function tells if a value is a range set in its normal form. Each range has the fields `start` and `end` only. */
const isNormal = (value: unknown): value is RangeSet =>
  Array.isArray(value) &&
  value.every((range: unknown, at) => isIntegerRange(range) && Object.keys(range).length === 2 && range.start < range.end && (at === 0 || (value[at - 1] as IntegerRange).end < range.start));

/** The domain of the range sets in their normal form. A sample has integers from -8 to 12, so two samples frequently overlap. */
export const RANGE_SETS = {
  name: "RangeSet",
  description: "the finite sets of safe integers, as sorted ranges with a gap between each two",
  exact: true,
  equals: (a: RangeSet, b: RangeSet): boolean => a.length === b.length && a.every(({ start, end }, at) => start === b[at]!.start && end === b[at]!.end),
  contains: (a: RangeSet): boolean => isNormal(a),
  sample: (random: Draw): RangeSet =>
    normalizeRanges(
      drawMany(random, 3, () => {
        const start = random.int(-8, 8);
        return { start, end: start + random.int(0, 4) };
      }),
    ),
  show: (a: RangeSet): string => JSON.stringify(a.map(({ start, end }) => [start, end])),
} as const;

/** The range sets as arrays of JSON. The decoder refuses ranges that are not in the normal form. */
export const RANGE_SET_JSON = {
  level: "codec",
  name: "RangeSet as JSON",
  carrier: RANGE_SETS as typeof RANGE_SETS,
  encode: {
    name: "encode",
    symbol: "encode",
    arity: 1,
    apply: (a: RangeSet): readonly { readonly [field: string]: number }[] => a.map(({ start, end }) => ({ start, end })),
  },
  decode: {
    name: "decode",
    symbol: "decode",
    arity: 1,
    apply: (json: unknown): Decoded<RangeSet> =>
      isNormal(json) ? { tag: "ok", value: json } : { tag: "err", error: "a range set is an array of ranges, sorted, not empty, with a gap between each two" },
  },
  foreign: [
    null,
    {},
    [null],
    [{ start: 1 }],
    [{ start: 1, end: 1 }],
    [{ start: 2, end: 1 }],
    [{ start: 0.5, end: 1 }],
    [{ start: 0, end: 1, step: 1 }],
    [
      { start: 0, end: 1 },
      { start: 1, end: 2 },
    ],
    [
      { start: 4, end: 5 },
      { start: 0, end: 1 },
    ],
  ],
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The commutative monoid of the range sets under the union. */
export const RANGE_SET_UNION = {
  level: "monoid",
  name: "RangeSet (∪)",
  carrier: RANGE_SETS as typeof RANGE_SETS,
  op: { name: "union", symbol: "∪", arity: 2, apply: (a: RangeSet, b: RangeSet): RangeSet => rangeLattice.join(a, b) },
  identity: { name: "empty", symbol: "∅", arity: 0, value: [] as RangeSet },
  claims: { closed: true, associative: true, commutative: true, idempotent: true, leftIdentity: true, rightIdentity: true },
} as const;

/** The range sets under the intersection. */
export const RANGE_SET_INTERSECTION = {
  level: "semigroup",
  name: "RangeSet (∩)",
  carrier: RANGE_SETS as typeof RANGE_SETS,
  op: { name: "intersection", symbol: "∩", arity: 2, apply: (a: RangeSet, b: RangeSet): RangeSet => rangeLattice.meet(a, b) },
  claims: { closed: true, associative: true, commutative: true, idempotent: true },
} as const;

/** The lattice of the range sets under the intersection and the union, with the order of the subsets. */
export const RANGE_SET_LATTICE = {
  level: "lattice",
  name: "RangeSet (∩, ∪)",
  carrier: RANGE_SETS as typeof RANGE_SETS,
  leq: { name: "isSubset", symbol: "⊆", arity: 2, apply: (a: RangeSet, b: RangeSet): boolean => subtractRanges(a, b).length === 0 },
  meet: RANGE_SET_INTERSECTION as typeof RANGE_SET_INTERSECTION,
  join: RANGE_SET_UNION as typeof RANGE_SET_UNION,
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
