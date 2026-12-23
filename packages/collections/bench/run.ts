/**
 * One job of a bench: `--suite hash|layers|structures --job <n> --rounds <n> --out <file>`. Each arm of each case and round
 * runs in a fresh process. The job writes the records of the pair (old, new) and of its A/A pair.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { benchEnv, freshRun } from "@mark1russell7/rigor-bench/fresh";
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

const run = await freshRun({
  base: arm("old"),
  candidates: [arm("new")],
  cases: suite.cases,
  rounds,
  roundOffset: (job - 1) * rounds,
  job: String(job),
  // One child for each arm in a round: the structures suite has many cases, and the A/A pair shares the base child.
  order: suite.regression ? "pairs" : "arms",
});

mkdirSync(dirname(values.out), { recursive: true });
writeFileSync(values.out, `${JSON.stringify({ suite: suite.name, job: String(job), env: benchEnv(), candidate: run.pairs["new"], aa: run.pairs["old~aa"] })}\n`);
