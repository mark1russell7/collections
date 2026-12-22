/** The suites of the bench. `run.ts` starts the arms of a suite, and `report.ts` writes the meaning of its arms. */

import { HASH_CASES } from "./hash-cases.js";
import { LAYER_CASES } from "./layers-cases.js";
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
}

export const SUITES: Readonly<Record<string, Suite>> = {
  hash: { cases: HASH_CASES, old: "the hash of version 0.2.0", new: "defaultHash", flags: [], regression: true },
  layers: { cases: LAYER_CASES, old: "the compose of version 0.3.0", new: "compose", flags: [], regression: true },
  structures: { cases: STRUCTURE_CASES, old: "the native type or the library", new: "this package", flags: ["--expose-gc"], regression: false },
};

/** This function gives the suite of a name. A name that no suite has is an error. */
export function suiteOf(name: string | undefined): Suite & { readonly name: string } {
  if (name === undefined || !Object.hasOwn(SUITES, name)) throw new RangeError(`--suite is one of ${Object.keys(SUITES).join(", ")}, not ${name}`);
  return { name, ...SUITES[name]! };
}
