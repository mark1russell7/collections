/**
 * The report of a bench: `--jobs <folder> --out <file> [--run <id>] [--commit <hash>]`. This script pools the
 * records of the jobs, and writes the ratio new/old of each case with the A/A band of the same run. The fields `release`,
 * `commit` and `date` tell the code and the day of the times. The site reads a report from the folder `records`.
 *
 * The field `bound` is the factor to defend: the high end of the 95 % interval of the ratio, times
 * the high end of the A/A band. `limitVerdict` of rigor-bench uses the same bound.
 *
 * The report also writes a gate line on the check of the run. The line tells a pooled verdict that is `slower` or
 * `cannot decide`, and each case that a job skipped. The bench only reports, so the line is a warning. A suite against
 * other libraries has no such line for its verdict, because a faster rival is not a fault of a change.
 *
 * The suite `growth` compares the sizes of one structure. Its line tells each operation whose time does not follow its law.
 * It also compares the map below the layers with a native `Map`, and the line tells each operation that is slower.
 *
 * The report writes the same reads into a gate record (`gate-run/1`), also when the line has nothing to tell. Each suite has a
 * record of its own. The variable `GATE_RECORD_DIR` names the folder. Without it, the report writes no record.
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  aaBand,
  caseIntervals,
  caseRatios,
  gateLine,
  gateRecord,
  gateRunPlace,
  jobModels,
  poolRecords,
  pooledVerdict,
  writeGateLine,
  writeGateRecord,
  type GateRecordCase,
  type JobEnv,
  type PairedTime,
} from "@mark1russell7/rigor-bench";
import type { FreshRecord } from "@mark1russell7/rigor-bench/fresh";
import { median } from "@mark1russell7/rigor-statistics";
import manifest from "../package.json" with { type: "json" };
import { growthReads } from "./growth-law.js";
import { orderReads } from "./order-law.js";
import { suiteOf } from "./suites.js";

interface JobFile {
  readonly suite: string;
  readonly job: string;
  readonly env: JobEnv;
  readonly candidate: readonly FreshRecord[];
  readonly aa: readonly PairedTime[];
}

const { values } = parseArgs({ options: { jobs: { type: "string" }, out: { type: "string" }, run: { type: "string" }, commit: { type: "string" } } });
if (values.jobs === undefined || values.out === undefined) throw new RangeError("this report needs --jobs and --out");

const folder = values.jobs;
const jobs = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")) as JobFile);

const [first] = jobs;
if (first === undefined || jobs.some(({ suite }) => suite !== first.suite)) throw new RangeError("the jobs of a report are of one suite");
const suite = suiteOf(first.suite);

const records = jobs.map(({ job, candidate, aa }) => ({ job, candidate, aa }));
const pool = poolRecords(records);
/** The margin of the pooled verdict on a log scale: a change of 5 percent. The gate record has it as a limit of the ratio. */
const MARGIN = 0.05;
const verdict = pooledVerdict(records, { margin: MARGIN });
const band = aaBand(pool.aa);

const round = (value: number, digits: number): number => Number(value.toFixed(digits));

const microseconds = (id: string, arm: "a" | "b"): number =>
  round(median(pool.candidate.filter((record) => record.case === id).map((record) => record[arm])) * 1000, 1);

/** This function gives the median of the live bytes of each element in an arm, or `undefined` for a case with no memory read. */
function bytesPerElement(id: string, arm: "a" | "b"): number | undefined {
  const reads = jobs.flatMap(({ candidate }) => candidate.filter((record) => record.case === id).map((record) => record.fields?.[arm].extra?.["bytesPerElement"]));
  const bytes = reads.filter((read) => typeof read === "number");
  return bytes.length === 0 ? undefined : round(median(bytes), 1);
}

const jobRatios = jobs.map((job) => new Map(caseRatios(job.candidate).map((entry) => [entry.case, entry.ratio])));

const cases = caseIntervals(pool.candidate).map((entry) => {
  const byJob = jobRatios.map((ratios) => ratios.get(entry.case) ?? Number.NaN);
  return {
    case: entry.case,
    oldMicroseconds: microseconds(entry.case, "a"),
    newMicroseconds: microseconds(entry.case, "b"),
    ratio: round(entry.ratio, 3),
    low: round(entry.low, 3),
    high: round(entry.high, 3),
    bound: round(entry.high * band.high, 3),
    worstJobRatio: round(Math.max(...byJob), 3),
    bestJobRatio: round(Math.min(...byJob), 3),
    rounds: entry.rounds,
    oldBytesPerElement: bytesPerElement(entry.case, "a"),
    newBytesPerElement: bytesPerElement(entry.case, "b"),
  };
});

const report = {
  schema: "bench/1",
  suite: suite.name,
  old: suite.old,
  new: suite.new,
  release: manifest.version,
  commit: values.commit ?? "",
  date: new Date().toISOString().slice(0, 10),
  run: values.run ?? "",
  aa: { noise: round(band.noise, 4), high: round(band.high, 3), median: round(band.median, 3), cases: band.cases },
  verdict: { outcome: verdict.outcome, reason: verdict.reason },
  cases,
  env: jobs.map(({ job, env }) => ({ job, env })),
};
writeFileSync(values.out, `${JSON.stringify(report, null, 2)}\n`);

const { interval } = verdict.pooled;
const reads: GateRecordCase[] = [
  {
    case: "the pooled verdict",
    outcome: suite.regression ? verdict.outcome : "same",
    ...(interval === undefined ? {} : { value: interval.estimate, low: interval.low, high: interval.high, unit: "ratio" }),
    // A suite against other libraries makes no claim, so it has no limit.
    ...(suite.regression ? { limit: Math.exp(MARGIN) } : {}),
  },
  ...verdict.dropped.map((id): GateRecordCase => ({ case: id, outcome: "cannot decide" })),
  ...(suite.name === "growth" ? [...growthReads(records), ...orderReads(records)] : []),
];
const TITLE = "collections bench";
const skipped =
  verdict.dropped.length === 0 ? "" : ` A job skipped ${verdict.dropped.length} cases, and the verdict uses no record of them.`;
writeGateLine(
  gateLine(reads, {
    title: TITLE,
    reason: `${verdict.reason}${skipped}`,
    models: jobModels(jobs.map(({ env }) => env), { cores: true }),
  }),
);
writeGateRecord(
  gateRecord({ gate: `collections-${suite.name}`, title: `${TITLE}, suite ${suite.name}`, at: new Date(), ...gateRunPlace(process.env), cases: reads }),
);
