/**
 * The verdict of the growth bench. Each operation has the law of its cost, and `growthVerdict` of rigor-bench reads the
 * growth of its time in each job, from one size to the next one.
 *
 * The limit of a law is the geometric middle between the law and the next larger law, for 10 times the elements:
 * - A constant cost grows 1 time and a linear cost 10 times, so the limit is the square root of 10.
 * - A logarithmic cost grows 1.3 times, and it has the same limit. Time alone cannot tell it from a constant cost, because
 *   a larger structure also misses the caches of the processor. The count of the calls in the unit test can.
 * - A linear cost grows 10 times and a quadratic cost 100 times, so the limit is the square root of 1,000.
 * - A linearithmic cost grows at most 13.4 times, and time alone cannot tell it from a linear cost. So it has the limit of a
 *   linear cost, which is below the middle to a quadratic cost.
 *
 * The limits come from the laws, and no run changed them. A limit for the time of an operation comes later, from 5 runs in CI.
 */

import { growthVerdict, type GateRecordCase, type GrowthRound } from "@mark1russell7/rigor-bench";
import { GROWTH_CASES, type Law } from "./growth-cases.js";

/** The largest growth of the time for 10 times the elements. */
export const MAX_GROWTH: Readonly<Record<Law, number>> = { constant: Math.sqrt(10), logarithmic: Math.sqrt(10), linear: Math.sqrt(1_000), linearithmic: Math.sqrt(1_000) };

/** A record of one round: the time `a` at the first size and the time `b` at the size at the end of the id. */
interface GrowthRecord {
  readonly case: string;
  readonly a: number;
  readonly b: number;
}

/** This function tells if some job has the two sizes of each step. `growthVerdict` throws when a step has no such job. */
const hasEachStep = (rounds: readonly GrowthRound[], steps: readonly number[]): boolean => {
  const sizes = [...Map.groupBy(rounds, ({ job }) => job).values()].map((own) => new Set(own.map(({ size }) => size)));
  return steps.slice(1).every((size, i) => sizes.some((own) => own.has(steps[i]!) && own.has(size)));
};

/**
 * This function reads the law of each operation from the records of the jobs. A time that is not a finite number above 0
 * does not count. A case with no complete step has no decision, and the other cases keep their decisions.
 */
export function growthReads(jobs: readonly { readonly job: string; readonly candidate: readonly GrowthRecord[] }[]): GateRecordCase[] {
  return GROWTH_CASES.map(({ id, law, sizes }) => {
    const rounds = jobs.flatMap(({ job, candidate }) =>
      sizes.slice(1).flatMap((size) =>
        candidate
          .filter((record) => record.case === `${id}/${size}`)
          .flatMap(({ a, b }): GrowthRound[] => [
            { job, size: sizes[0]!, value: a },
            { job, size, value: b },
          ])
          .filter(({ value }) => Number.isFinite(value) && value > 0),
      ),
    );
    const name = `${id} is ${law}`;
    if (!hasEachStep(rounds, sizes)) return { case: name, outcome: "cannot decide" };
    const limit = MAX_GROWTH[law];
    const { outcome, steps } = growthVerdict(rounds, { maxGrowth: limit });
    const worst = steps.reduce((a, b) => (b.median > a.median ? b : a));
    return { case: name, outcome, value: worst.median, low: worst.low, high: worst.high, limit, unit: "times for 10 times the elements" };
  });
}
