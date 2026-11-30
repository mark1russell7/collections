// The rungs of pathSetReliability: the steps of the Shannon expansion for generated stacks of 80, 800 and 8000 path
// sets, with 3 seeds each, against the default budget. The steps are a count, not a time, so a run gives the same
// record each time. The workflow Reliability rungs starts this script in CI and keeps the record as an artifact.
//
// Usage: node --import tsx bench/reliability-rungs.ts --out <file> [--max-steps <count>]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { random } from "@mark1russell7/rigor-generators";
import { NUMBER_RING, pathSetReliability } from "../src/graph/reliability.ts";
import { stackPaths, type StackShape } from "./stack-paths.ts";

const DEFAULT_BUDGET = 1_000_000;
const RUNGS: readonly StackShape[] = [
  { copies: 2, channels: 2, sources: 20 },
  { copies: 2, channels: 4, sources: 100 },
  { copies: 2, channels: 8, sources: 500 },
];
const SEEDS = [1, 2, 3];

const { values } = parseArgs({ options: { out: { type: "string" }, "max-steps": { type: "string", default: "50000000" } } });
const maxSteps = Number(values["max-steps"]);
if (values.out === undefined || !Number.isInteger(maxSteps) || maxSteps < DEFAULT_BUDGET) {
  throw new Error(`Give --out <file>, and --max-steps as a whole number of ${DEFAULT_BUDGET} or more.`);
}

const records = RUNGS.flatMap((shape) =>
  SEEDS.map((seed) => {
    const { paths, parts } = stackPaths(shape, random(seed));
    const result = pathSetReliability(paths, Array.from({ length: parts }, () => 0.99), NUMBER_RING, { maxSteps });
    return {
      ...shape,
      seed,
      paths: paths.length,
      parts,
      kind: result.kind,
      steps: result.steps,
      fitsDefault: result.kind === "exact" && result.steps <= DEFAULT_BUDGET,
      value: result.kind === "exact" ? result.value : null,
    };
  }),
);
const report = { schema: "reliability-rungs/1", defaultBudget: DEFAULT_BUDGET, maxSteps, records };
writeFileSync(values.out, `${JSON.stringify(report, null, 2)}\n`);
for (const record of records) {
  console.log(`${record.paths} path sets, seed ${record.seed}: ${record.kind}, ${record.steps} steps${record.fitsDefault ? "" : ", not in the default budget"}`);
}
