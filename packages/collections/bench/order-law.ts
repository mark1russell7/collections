/**
 * The verdict on the time of `SteadyMap`, the map below the layers with a time limit and the LRU ones. Each operation of
 * `order-cases.ts` has a time in one native `Map` and a time in this map, from the same round. `pooledLimitVerdict` of
 * rigor-bench reads the ratio, and the A/A pair of the native form gives the noise of the case.
 *
 * The limit is 5 percent, the margin of the other suites. No run changed it. An operation is `beyond` when it is slower than
 * the limit and the noise together. The other forms have records too, but no verdict: no layer uses them.
 */

import { limitRecordCases, pooledLimitVerdict, type GateRecordCase, type JobRecords } from "@mark1russell7/rigor-bench";
import { ORDER_CASES } from "./order-cases.js";
import { ORDER_FORMS, type OrderFormName } from "./order-forms.js";

/** The largest ratio of the time of `SteadyMap` to the time of a native `Map`. */
export const MAX_ORDER_RATIO = 1.05;

/** The form that the layers use. */
const USED = "marks" satisfies OrderFormName;

/** The ids of the cases in a record: one for each operation and each form after the native one. */
export const ORDER_RECORD_CASES: readonly string[] = ORDER_CASES.flatMap((id) => Object.keys(ORDER_FORMS).slice(1).map((form) => `${id}/${form}`));

/** This function compares the used form with the native one in each operation. An operation with no record has no decision. */
export function orderReads(jobs: readonly JobRecords[]): GateRecordCase[] {
  const own = new Set(ORDER_CASES.map((id) => `${id}/${USED}`));
  const kept = jobs.map(({ job, candidate, aa }) => ({
    job,
    candidate: candidate.filter((record) => own.has(record.case)),
    aa: aa.filter((record) => own.has(record.case)),
  }));
  const reads = kept.every(({ candidate }) => candidate.length === 0)
    ? []
    : limitRecordCases(pooledLimitVerdict(kept, { limit: MAX_ORDER_RATIO, aaFrom: "rounds" }).pooled);
  return [...own].map((id) => {
    const name = `the map below the layers against a native Map: ${id.slice(0, -USED.length - 1)}`;
    const read = reads.find((entry) => entry.case === id);
    return read === undefined ? { case: name, outcome: "cannot decide" } : { ...read, case: name };
  });
}
