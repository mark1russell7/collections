/**
 * Helpers for the contract tests: random operation sequences that run against an implementation
 * and a plain JavaScript model, with a check after each operation (ARCHITECTURE-PROPOSALS P8).
 */

import * as fc from "fast-check";

export { asyncStep, runModel, runModelAsync, step, type AsyncStep, type Step } from "@mark1russell7/rigor-testkit/model";

/** Small integers: many duplicates and collisions, so the edge cases come up often. */
export const smallInt: fc.Arbitrary<number> = fc.integer({ min: -20, max: 20 });

/**
 * This function reads an iterable of a known size. It stops one element after that size, so an iterator with no end
 * gives one element too many, and the comparison with the model fails. It does not fill the memory.
 */
export function readAll<T>(elements: Iterable<T>, size: number): T[] {
  const read: T[] = [];
  for (const element of elements) {
    read.push(element);
    if (read.length > size) break;
  }
  return read;
}
