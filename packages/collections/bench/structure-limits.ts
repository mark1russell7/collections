/**
 * The speed gate of the structures bench. Each case has a limit for its ratio: the time of this package over the time of the
 * native type or of the library. The two arms of a ratio run on one computer, so a slower runner does not change it.
 *
 * - The limit of a case comes from `runLimit` of rigor-bench: the worst ratio of 5 jobs or more, plus their spread.
 * - The values are the ratios of the jobs in the newest record of the suite in the folder `records` that had the case within
 *   its limit. So the first record starts the gate, and a test can compute each limit again.
 * - A case that was not within its limit in a record keeps the limit of an older record. Otherwise the slower time hides
 *   itself. A person can accept the times of a record: the field `accepted` holds the reason.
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
  /** The cases that were not within their limits in this run: beyond them, or with no decision. */
  readonly missed?: readonly string[];
  /** The reason to accept the times of the cases in `missed`. A person writes it. */
  readonly accepted?: string;
}

/** This function gives the limit of each case from the newest record that can give one. A case with no such record has no limit. */
export function structureLimits(records: readonly RatioRecord[]): ReadonlyMap<string, number> {
  const limits = new Map<string, number>();
  const newest = records.filter(({ suite }) => suite === "structures").sort((a, b) => b.date.localeCompare(a.date) || Number(b.run) - Number(a.run));
  for (const { cases, missed = [], accepted = "" } of newest) {
    const refused = new Set(accepted.trim() === "" ? missed : []);
    for (const { case: id, jobRatios = [] } of cases) {
      if (!limits.has(id) && !refused.has(id) && jobRatios.length >= MINIMUM_JOBS) limits.set(id, runLimit(jobRatios, { minimum: MINIMUM_JOBS, digits: 3 }).limit);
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
