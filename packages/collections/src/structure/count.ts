/** The counts: the number of items of a list, and the number of times that an item occurs in a bag. */

import type { Draw, Monoid } from "./form.js";

const MOST = Number.MAX_SAFE_INTEGER;

const EDGES: readonly number[] = [0, 1, 2, MOST - 1, MOST];

const add = (a: number, b: number): number => Math.min(a + b, MOST);

/**
 * The sum of two counts. A sum stops at `Number.MAX_SAFE_INTEGER`, so each result is an exact integer and the order of
 * the additions does not change it.
 */
export const countMonoid: Monoid<number> = { empty: 0, combine: add };

/** The domain of the counts: the integers from 0 to `Number.MAX_SAFE_INTEGER`. */
export const COUNTS = {
  name: "Count",
  description: "the integers from 0 to the largest safe integer",
  exact: true,
  equals: (a: number, b: number): boolean => a === b,
  contains: (a: number): boolean => Number.isSafeInteger(a) && a >= 0 && !Object.is(a, -0),
  sample: (random: Draw): number => (random.chance(0.3) ? random.pick(EDGES) : random.int(0, 9)),
  show: (a: number): string => `${a}`,
} as const;

/** The commutative monoid of the counts under the sum of `countMonoid`. */
export const COUNT_ADD = {
  level: "monoid",
  name: "Count (+)",
  carrier: COUNTS as typeof COUNTS,
  op: { name: "add", symbol: "+", arity: 2, apply: (a: number, b: number): number => add(a, b) },
  identity: { name: "zero", symbol: "0", arity: 0, value: 0 },
  claims: { closed: true, associative: true, commutative: true, leftIdentity: true, rightIdentity: true },
} as const;
