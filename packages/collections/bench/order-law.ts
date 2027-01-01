/**
 * The verdict on the time of `SteadyMap`, the map below the layers with a time limit and the LRU ones. Each operation of
 * `order-cases.ts` has a time in one native `Map` and a time in this map, from the same round. `pooledLimitVerdict` of
 * rigor-bench reads the ratio, and the A/A pair of the native form gives the noise of the case.
 *
 * The limit is 5 percent above the time of the native `Map`, the margin of the other suites. An operation that the prediction
 * `growth-3` gives as slower has its limit 5 percent above the prediction. So a predicted loss does not hide a law that fails
 * in the same record. The limits come before the first run. An operation is `beyond` when it is slower than the limit and the
 * noise together. The other forms have records too, but no verdict: no layer uses them.
 */

import { limitRecordCases, pooledLimitVerdict, type GateRecordCase, type JobRecords } from "@mark1russell7/rigor-bench";
import { ORDER_CASES } from "./order-cases.js";
import { ORDER_FORMS, type OrderFormName } from "./order-forms.js";

/** The margin above the time that an operation must have. */
const MARGIN = 1.05;

/** The operations that the prediction gives as slower than in a native `Map`. `ORDER-FORMS.md` has the prediction of each operation. */
export const PREDICTED_SLOWER: Readonly<Record<string, number>> = {
  "get/1000": 1.1,
  "get/100000": 1.1,
  "get-text/1000": 1.1,
  "delete-set-late/1000": 2.1,
  "delete-set-late/100000": 1.3,
  "delete-new/1000": 1.5,
  "delete-new/100000": 1.5,
};

/** This function gives the largest ratio of the time of `SteadyMap` to the time of a native `Map` in an operation. */
export const maxOrderRatio = (id: string): number => MARGIN * (PREDICTED_SLOWER[id] ?? 1);

/** The form that the layers use. */
const USED = "marks" satisfies OrderFormName;

/** The ids of the cases in a record: one for each operation and each form after the native one. */
export const ORDER_RECORD_CASES: readonly string[] = ORDER_CASES.flatMap((id) => Object.keys(ORDER_FORMS).slice(1).map((form) => `${id}/${form}`));

/** This function compares the used form with the native one in each operation. An operation with no record has no decision. */
export function orderReads(jobs: readonly JobRecords[]): GateRecordCase[] {
  return ORDER_CASES.map((id) => {
    const own = `${id}/${USED}`;
    const kept = jobs
      .map(({ job, candidate, aa }) => ({ job, candidate: candidate.filter((record) => record.case === own), aa: aa.filter((record) => record.case === own) }))
      .filter(({ candidate }) => candidate.length > 0);
    const [read] = kept.length === 0 ? [] : limitRecordCases(pooledLimitVerdict(kept, { limit: maxOrderRatio(id), aaFrom: "rounds" }).pooled);
    const name = `the map below the layers against a native Map: ${id}`;
    return read === undefined ? { case: name, outcome: "cannot decide" } : { ...read, case: name };
  });
}
