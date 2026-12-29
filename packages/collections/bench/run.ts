/**
 * One job of a bench: `--suite hash|layers|structures|growth --job <n> --rounds <n> --out <file>`. Each arm of each case and round
 * runs in a fresh process. The job writes the records of the pair (old, new) and of its A/A pair. The suite `growth` has
 * one arm for each size, so it writes a record of each larger size against the first size.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { benchEnv, freshRun, type FreshRecord } from "@mark1russell7/rigor-bench/fresh";
import { suiteOf } from "./suites.js";

const { values } = parseArgs({ options: { suite: { type: "string" }, job: { type: "string" }, rounds: { type: "string" }, out: { type: "string" } } });
const job = Number(values.job);
const rounds = Number(values.rounds);
const suite = suiteOf(values.suite);
if (!Number.isInteger(job) || !Number.isInteger(rounds) || values.out === undefined) throw new RangeError("this job needs --suite, --job, --rounds and --out");

const arm = (id: string): { id: string; command: string[] } => ({
  id,
  command: [process.execPath, ...suite.flags, "--import", "tsx", `bench/${suite.name}-arm.ts`, "--arm", id],
});

const [base, ...others] = suite.sizes === undefined ? ["old", "new"] : suite.sizes.arms.map(String);

const run = await freshRun({
  base: arm(base!),
  candidates: others.map(arm),
  cases: suite.sizes?.cases ?? suite.cases,
  rounds,
  roundOffset: (job - 1) * rounds,
  job: String(job),
  // One child for each arm in a round: the structures suite has many cases, and the A/A pair shares the base child.
  order: suite.regression ? "pairs" : "arms",
});

/** This function gives the records of a pair for each other arm. With sizes, the id of a record ends with the size of its arm. */
const recordsOf = (pairOf: (id: string) => string): FreshRecord[] =>
  others.flatMap((id) => run.pairs[pairOf(id)]!.map((record) => (suite.sizes === undefined ? record : { ...record, case: `${record.case}/${id}` })));

mkdirSync(dirname(values.out), { recursive: true });
writeFileSync(values.out, `${JSON.stringify({ suite: suite.name, job: String(job), env: benchEnv(), candidate: recordsOf((id) => id), aa: recordsOf(() => `${base}~aa`) })}\n`);
