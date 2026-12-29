/**
 * The plain form of the structures, and the fold that reads it. A structure is a record of functions and values, so a
 * caller gives its own record with no class. The records of `@mark1russell7/structures` have the same fields.
 */

import type { Result } from "@mark1russell7/optional";

/** An operation that joins two values. `combine` must be associative. */
export interface Semigroup<T> {
  /** This function joins two values, left first. */
  readonly combine: (left: T, right: T) => T;
}

/** A semigroup with an empty value. `combine(empty, a)` and `combine(a, empty)` are equal to `a`. */
export interface Monoid<T> extends Semigroup<T> {
  /** The value of nothing: the fold of a list with no item. */
  readonly empty: T;
}

/** Two operations that go together: the largest value below two values, and the smallest value above them. */
export interface Lattice<T> {
  /** This function gives the largest value that is below the two values. */
  readonly meet: (left: T, right: T) => T;
  /** This function gives the smallest value that is above the two values. */
  readonly join: (left: T, right: T) => T;
}

/** The seeded draws that a sampler reads. A `Random` of `@mark1russell7/rigor-generators` has these methods. */
export interface Draw {
  /** This function gives `true` with the probability `p`. */
  chance(p: number): boolean;
  /** This function gives one value of a list. */
  pick<T>(values: readonly T[]): T;
  /** This function gives an integer from `min` to `max`. */
  int(min: number, max: number): number;
}

/** The result of a decoder: a value, or the reason of a refusal. It is the `Result` of `@mark1russell7/optional`. */
export type Decoded<T> = Result<T, string>;

/**
 * This function changes each item to a summary and joins the summaries, the first item first. It reads any iterable: an
 * array, a list of this package, a summary tree or a set.
 *
 * The fold of a join is the join of the folds. A fold reads each item again after an edit. A summary tree with the same
 * monoid, and with `f` as its `measure`, keeps the result current for each edit in logarithmic time.
 *
 * @param monoid - The empty summary and the join of two summaries.
 * @param items - The items, in order.
 * @param f - The summary of one item.
 * @returns The summary of all the items, or `monoid.empty` for no item.
 *
 * @example
 * const sum = { empty: 0, combine: (a: number, b: number) => a + b };
 * foldMap(sum, ["one", "three"], (word) => word.length); // 8
 */
export function foldMap<A, S>(monoid: Monoid<S>, items: Iterable<A>, f: (item: A) => S): S {
  let summary = monoid.empty;
  for (const item of items) summary = monoid.combine(summary, f(item));
  return summary;
}
