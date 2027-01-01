/**
 * The speed gate of the structures bench. Each case has a limit for its ratio: the time of this package over the time of the
 * native type or of the library. The two arms of a ratio run on one computer, so a slower runner does not change it.
 *
 * - The limit of a case comes from `runLimit` of rigor-bench: the worst ratio of 5 jobs or more, plus their spread.
 * - The values are the ratios of the jobs in the first record of the case in the folder `records`. So the first record starts
 *   the gate, and a test can compute each limit again.
 * - A later record does not change a limit. Otherwise a row of small slowdowns raises the limit a little each time, and no
 *   run fails. A person can accept the times of a record: the field `accepted` holds the reason, and its limits replace the
 *   older ones.
 * - `pooledLimitVerdict` of rigor-bench reads the ratio of a later run, and the A/A pair of the rival gives the noise. The
 *   outcome is the one of the pool of the jobs. One job beyond a limit is frequent with so many cases, and it is no proof.
 * - The gate fails when a case is beyond its limit, or has no time. In a run of the same code, each case has no decision in
 *   2 to 7 of 100 runs of a model of the noise. So a case with a time and no decision is only a warning.
 */

import { limitRecordCases, pooledLimitVerdict, runLimit, type GateRecordCase, type JobRecords } from "@mark1russell7/rigor-bench";

/** The fewest jobs that give a limit. */
export const MINIMUM_JOBS = 5;

/** The fields of a record that the limits read. */
export interface RatioRecord {
  readonly suite: string;
  readonly date: string;
  readonly run: string;
  readonly cases: readonly { readonly case: string; readonly jobRatios?: readonly number[] }[];
  /** The reason to take the limits from this record in place of an older one. A person writes it. */
  readonly accepted?: string;
}

/** This function gives the limit of each case: from its first record, or from its newest accepted one. A case with no record of 5 jobs has no limit. */
export function structureLimits(records: readonly RatioRecord[]): ReadonlyMap<string, number> {
  const limits = new Map<string, number>();
  const oldest = records.filter(({ suite }) => suite === "structures").sort((a, b) => a.date.localeCompare(b.date) || Number(a.run) - Number(b.run));
  for (const { cases, accepted = "" } of oldest) {
    for (const { case: id, jobRatios = [] } of cases) {
      if ((!limits.has(id) || accepted.trim() !== "") && jobRatios.length >= MINIMUM_JOBS) limits.set(id, runLimit(jobRatios, { minimum: MINIMUM_JOBS, digits: 3 }).limit);
    }
  }
  return limits;
}

/** The read of one case against its limit. A case with no time in the run has no value. */
export function structureReads(jobs: readonly JobRecords[], limits: ReadonlyMap<string, number>): GateRecordCase[] {
  return [...limits].map(([id, limit]) => {
    const own = jobs
      .map(({ job, candidate, aa }) => ({ job, candidate: candidate.filter((record) => record.case === id), aa: aa.filter((record) => record.case === id) }))
      .filter(({ candidate }) => candidate.length > 0);
    return own.length === 0 ? { case: id, outcome: "cannot decide" } : limitRecordCases(pooledLimitVerdict(own, { limit, aaFrom: "rounds" }).pooled)[0]!;
  });
}

/** This function tells if the gate fails: a case is beyond its limit, or it has no time. */
export const failsGate = (reads: readonly GateRecordCase[]): boolean => reads.some(({ outcome, value }) => outcome === "beyond" || value === undefined);
