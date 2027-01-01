import { configDefaults, defineConfig, mergeConfig } from "vitest/config";
import base from "./vitest.config.ts";

/**
 * The Vitest config of the mutation lane (`mutation.json` at the root). Stryker starts the tests in a copy of this
 * folder, and it changes the text of each source file that it mutates. The lane does not start these tests:
 *
 * - the tests that read the source as text or that read files outside this folder
 * - the tests that plant faults of their own
 * - the tests that start a process for each read
 * - the tests that compare times
 *
 * The field `notRead` of each part of the lane gives the reason of each one.
 */
const notRead: readonly string[] = [
  "src/api-review.test.ts",
  "src/contracts/bench-structures.test.ts",
  "bench/queue-heap.test.ts",
  "src/contracts/docs.test.ts",
  "src/contracts/bundle-weight.test.ts",
  "src/core/layers-entry.test.ts",
  "src/contracts/mutation-lane.test.ts",
  "src/contracts/planted-faults.test.ts",
  "src/contracts/property-awaits.test.ts",
  "bench/steps.test.ts",
  "bench/order.test.ts",
  "bench/row-table.test.ts",
  "src/contracts/live-entries.test.ts",
];

export default mergeConfig(
  base,
  defineConfig({
    test: { exclude: [...configDefaults.exclude, ...notRead] },
  }),
);
