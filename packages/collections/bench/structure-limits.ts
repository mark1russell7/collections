/**
 * The speed gate of the structures bench. Each case has a limit for its ratio: the time of this package over the time of the
 * native type or of the library. The two arms of a ratio run on one computer, so a slower runner does not change it.
 *
 * - The limit of a case comes from `runLimit` of rigor-bench: the worst ratio of 5 jobs or more, plus their spread.
 * - The values are the ratios of the jobs in the newest record of the suite in the folder `records`. So the first record
 *   starts the gate, and a test can compute each limit again.
 * - A record with a case beyond its limit gives no limits, because the slower time then hides itself. A person can accept
 *   the slower time: the field `accepted` of the record holds the reason.
 * - `pooledLimitVerdict` of rigor-bench reads the ratio of a later run, and the A/A pair of the rival gives the noise.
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
  /** The cases that were beyond their limits in this run. */
  readonly beyond?: readonly string[];
  /** The reason to accept the slower times of `beyond`. A person writes it. */
  readonly accepted?: string;
}

const isSound = ({ beyond = [], accepted = "" }: RatioRecord): boolean => beyond.length === 0 || accepted.trim() !== "";

/** This function gives the limit of each case from the newest sound record with enough jobs. With no such record, no case has a limit. */
export function structureLimits(records: readonly RatioRecord[]): ReadonlyMap<string, number> {
  const [newest] = records
    .filter((record) => record.suite === "structures" && isSound(record) && record.cases.some(({ jobRatios = [] }) => jobRatios.length >= MINIMUM_JOBS))
    .sort((a, b) => b.date.localeCompare(a.date) || Number(b.run) - Number(a.run));
  return new Map(
    (newest?.cases ?? []).flatMap(({ case: id, jobRatios = [] }) =>
      jobRatios.length < MINIMUM_JOBS ? [] : [[id, runLimit(jobRatios, { minimum: MINIMUM_JOBS, digits: 3 }).limit] as const],
    ),
  );
}

/** This function compares each case that has a limit with it. A case with no record in the run has no decision. */
export function structureReads(jobs: readonly JobRecords[], limits: ReadonlyMap<string, number>): GateRecordCase[] {
  return [...limits].map(([id, limit]) => {
    const own = jobs
      .map(({ job, candidate, aa }) => ({ job, candidate: candidate.filter((record) => record.case === id), aa: aa.filter((record) => record.case === id) }))
      .filter(({ candidate }) => candidate.length > 0);
    if (own.length === 0) return { case: id, outcome: "cannot decide" };
    const verdict = pooledLimitVerdict(own, { limit, aaFrom: "rounds" });
    // The pool can hide one job with the opposite outcome, so the outcome is the one of all the jobs
    return { ...limitRecordCases(verdict.pooled)[0]!, outcome: verdict.outcome };
  });
}
