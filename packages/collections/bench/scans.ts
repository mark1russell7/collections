/** The parts that the tests of the growth laws share: the law of a count, and a planted fault that scans the elements. */

import type { Law } from "./growth-cases.js";

/** The largest growth of the count of the calls or of the steps, from one size to a size that is 10 times larger. */
const MAX_CALL_GROWTH: Readonly<Record<Law, number>> = { constant: 1.25, logarithmic: 1.6, linear: 12, linearithmic: 16 };

/** This function tells if the count of the calls or of the steps follows a law at each size. */
export const follows = (law: Law, calls: readonly number[]): boolean => calls.every((count, i) => count > 0 && (i === 0 || count / calls[i - 1]! <= MAX_CALL_GROWTH[law]));

/** An operation that also reads one of each ten elements: the class, the method, and the read. */
export type ScanFault = readonly [owner: { readonly prototype: object }, method: string, read: (structure: any, element: number) => unknown];

/** This function puts a scan into a method, and it gives the function that puts the method back. */
export function plantScan([{ prototype }, method, read]: ScanFault): () => void {
  const real = Object.getOwnPropertyDescriptor(prototype, method)!;
  Object.defineProperty(prototype, method, {
    ...real,
    value(this: { readonly size: number }, ...args: unknown[]): unknown {
      // The size of a TTL cache costs a walk, so the loop reads it one time
      const { size } = this;
      for (let x = 0; x < size; x += 10) read(this, x);
      return (real.value as (...args: unknown[]) => unknown).apply(this, args);
    },
  });
  return () => void Object.defineProperty(prototype, method, real);
}
