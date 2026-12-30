/**
 * One arm of the growth bench, in its own process: `--arm <size>|<form> --case <id>`. The arm is the count of the elements,
 * or the name of a form of `order-forms.ts`. This child prints the median time of a pass as the JSON line of `freshRun`.
 */

import { parseArgs } from "node:util";
import { timeArm } from "@mark1russell7/rigor-bench";
import { growthCase, growthPass, STEP_SIZES } from "./growth-cases.js";
import { orderPass } from "./order-cases.js";
import { ORDER_FORMS, type OrderFormName } from "./order-forms.js";

const WARM_MS = 150;
const SAMPLE_MS = 5;
const SAMPLES = 21;

const { values } = parseArgs({ options: { arm: { type: "string" }, case: { type: "string" } } });
const size = STEP_SIZES.find((entry) => String(entry) === values.arm);
const form = (Object.keys(ORDER_FORMS) as OrderFormName[]).find((name) => name === values.arm);
if ((size === undefined && form === undefined) || values.case === undefined) {
  throw new RangeError(`this child needs --arm ${[...STEP_SIZES, ...Object.keys(ORDER_FORMS)].join("|")} and --case <id>`);
}

const pass = form === undefined ? growthPass(growthCase(values.case), size!) : orderPass(form, values.case);
const { ms, warm } = timeArm(pass, { samples: SAMPLES, targetMs: SAMPLE_MS, warmMs: WARM_MS });
console.log(JSON.stringify({ ms, warm }));
