/**
 * One job of a bench: `--suite hash|layers|structures|growth --job <n> --rounds <n> --out <file>`. Each arm of each case and round
 * runs in a fresh process. The job writes the records of the pair (old, new) and of its A/A pair. The suite `growth` has
 * one arm for each size, so it writes a record of each larger size against the first size. It also has one arm for each form
 * of a map with an order, and it writes a record of each form against the native one. A suite can have a limit of its rounds.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { benchEnv, freshRun, type FreshRecord } from "@mark1russell7/rigor-bench/fresh";
import { roundsOf, suiteOf } from "./suites.js";

const { values } = parseArgs({ options: { suite: { type: "string" }, job: { type: "string" }, rounds: { type: "string" }, out: { type: "string" } } });
const job = Number(values.job);
const suite = suiteOf(values.suite);
const rounds = roundsOf(suite, Number(values.rounds));
if (!Number.isInteger(job) || !Number.isInteger(rounds) || values.out === undefined) throw new RangeError("this job needs --suite, --job, --rounds and --out");

const arm = (id: string): { id: string; command: string[] } => ({
  id,
  command: [process.execPath, ...suite.flags, "--import", "tsx", `bench/${suite.name}-arm.ts`, "--arm", id],
});

/** The records of the pairs with the base arm, and of the A/A pair of the base arm. */
interface Records {
  readonly candidate: readonly FreshRecord[];
  readonly aa: readonly FreshRecord[];
}

/** This function starts the arms of some cases. With `named`, the id of a record ends with the name of its arm. */
async function recordsOf(arms: readonly string[], cases: readonly string[], named: boolean): Promise<Records> {
  const [base, ...others] = arms;
  const run = await freshRun({
    base: arm(base!),
    candidates: others.map(arm),
    cases,
    rounds,
    roundOffset: (job - 1) * rounds,
    job: String(job),
    // One child for each arm in a round: the structures suite has many cases, and the A/A pair shares the base child.
    order: suite.regression ? "pairs" : "arms",
  });
  const pairs = (pairOf: (id: string) => string): FreshRecord[] =>
    others.flatMap((id) => run.pairs[pairOf(id)]!.map((record) => (named ? { ...record, case: `${record.case}/${id}` } : record)));
  return { candidate: pairs((id) => id), aa: pairs(() => `${base}~aa`) };
}

const runs: Records[] = [];
if (suite.runs === undefined) runs.push(await recordsOf(["old", "new"], suite.cases, false));
for (const { arms, cases } of suite.runs ?? []) runs.push(await recordsOf(arms.map(String), cases, true));

mkdirSync(dirname(values.out), { recursive: true });
writeFileSync(values.out, `${JSON.stringify({ suite: suite.name, job: String(job), env: benchEnv(), candidate: runs.flatMap(({ candidate }) => candidate), aa: runs.flatMap(({ aa }) => aa) })}\n`);
