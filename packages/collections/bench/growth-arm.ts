/**
 * One arm of the growth bench, in its own process: `--arm <size> --case <id>`. The arm is the count of the elements. This
 * child prints the median time of a pass as the JSON line of `freshRun`.
 */

import { parseArgs } from "node:util";
import { timeArm } from "@mark1russell7/rigor-bench";
import { growthCase, growthPass, STEP_SIZES } from "./growth-cases.js";

const WARM_MS = 150;
const SAMPLE_MS = 5;
const SAMPLES = 21;

const { values } = parseArgs({ options: { arm: { type: "string" }, case: { type: "string" } } });
const size = STEP_SIZES.find((entry) => String(entry) === values.arm);
if (size === undefined || values.case === undefined) throw new RangeError(`this child needs --arm ${STEP_SIZES.join("|")} and --case <id>`);

const { ms, warm } = timeArm(growthPass(growthCase(values.case), size), { samples: SAMPLES, targetMs: SAMPLE_MS, warmMs: WARM_MS });
console.log(JSON.stringify({ ms, warm }));
