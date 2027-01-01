/** The suites of the bench. `run.ts` starts the arms of a suite, and `report.ts` writes the meaning of its arms. */

import { GROWTH_CASES, GROWTH_RECORD_CASES, SIZES, STEP_SIZES } from "./growth-cases.js";
import { HASH_CASES } from "./hash-cases.js";
import { LAYER_CASES } from "./layers-cases.js";
import { ORDER_CASES } from "./order-cases.js";
import { ORDER_FORMS } from "./order-forms.js";
import { ORDER_RECORD_CASES } from "./order-law.js";
import { STRUCTURE_CASES } from "./structures-cases.js";

/** One suite: its cases and the meaning of its two arms. */
export interface Suite {
  readonly cases: readonly string[];
  /** The text of the base arm. The ratio of a case is the time of `new` over the time of `old`. */
  readonly old: string;
  readonly new: string;
  /** The Node flags of each arm. */
  readonly flags: readonly string[];
  /** The value is `true` when `old` is an earlier form of this package. Only then a slower time is a fault, and the report warns of it. */
  readonly regression: boolean;
  /**
   * The most rounds of a job. A job writes its file at its end, so a job that the workflow stops at its time limit gives no record.
   * The suite `structures` starts three children for each case and round, and a child took 0.48 seconds. So 16 rounds take
   * approximately 21 minutes, and the limit is 30.
   */
  readonly maxRounds?: number;
  /**
   * The runs of a suite with one arm for each size of a structure or for each form of a map, and the cases that each child of
   * a run knows. The first arm is the base. A record has the id of the case and the name of its other arm. A suite with no
   * such runs has one run with the arms `old` and `new`.
   */
  readonly runs?: readonly { readonly arms: readonly (number | string)[]; readonly cases: readonly string[] }[];
}

export const SUITES: Readonly<Record<string, Suite>> = {
  hash: { cases: HASH_CASES, old: "the hash of version 0.2.0", new: "defaultHash", flags: [], regression: true },
  layers: { cases: LAYER_CASES, old: "the compose of version 0.3.0", new: "compose", flags: [], regression: true },
  structures: { cases: STRUCTURE_CASES, old: "the native type or the library", new: "this package", flags: ["--expose-gc"], regression: false, maxRounds: 16 },
  growth: {
    cases: [...GROWTH_RECORD_CASES, ...ORDER_RECORD_CASES],
    old: `a structure of ${SIZES[0].toLocaleString("en-US")} elements, or the native form of a map with an order`,
    new: "the same structure with 10, 100 or 1,000 times the elements, or another form of the map",
    flags: [],
    regression: false,
    maxRounds: 6,
    runs: [
      { arms: SIZES, cases: GROWTH_CASES.map(({ id }) => id) },
      // A structure of the largest size takes seconds to fill, so only the cases that have this size start it
      { arms: [SIZES[0], STEP_SIZES[3]], cases: GROWTH_CASES.filter(({ sizes }) => sizes === STEP_SIZES).map(({ id }) => id) },
      { arms: Object.keys(ORDER_FORMS), cases: ORDER_CASES },
    ],
  },
};

/** This function gives the suite of a name. A name that no suite has is an error. */
export function suiteOf(name: string | undefined): Suite & { readonly name: string } {
  if (name === undefined || !Object.hasOwn(SUITES, name)) throw new RangeError(`--suite is one of ${Object.keys(SUITES).join(", ")}, not ${name}`);
  return { name, ...SUITES[name]! };
}

/** This function gives the rounds of a job: the input of the workflow, or the limit of the suite when the input is larger. */
export const roundsOf = ({ maxRounds = Infinity }: Suite, rounds: number): number => Math.min(rounds, maxRounds);
