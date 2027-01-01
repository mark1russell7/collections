/**
 * The gates of the mutation scores (C10). The lane file `mutation.json` has one package for each part of the source, and
 * each of them has its own gate. The workflow Mutation fails when a score is under its gate. These tests hold the lane:
 * no source file is without a gate, and no gate falls below the full run of 2026-12-21.
 */

import { globSync, readFileSync } from "node:fs";
import { dirname, join, matchesGlob, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The scores of the run of 2026-12-21, in percent, with the mutants that a time-out finds. The gate does not count a
 * time-out of the clock, so it is a little more strict.
 */
const FLOORS: Readonly<Record<string, number>> = {
  "collections-maps": 63.67,
  "collections-sequences": 73.18,
  "collections-behaviors": 73.54,
  "collections-core": 93.29,
  "collections-fx": 61.11,
  "collections-extras": 84.92,
};

interface LanePackage {
  readonly mutate: readonly string[];
  readonly gate?: number;
}

const root = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const lane = JSON.parse(readFileSync(join(root, "mutation.json"), "utf8")) as {
  readonly packages: Readonly<Record<string, LanePackage>>;
};

/** The files with no mutants: the list of the exports, and the laws themselves. */
const isSource = (file: string): boolean => !/\.test\.ts$|^src\/index\.ts$|^src\/contracts\//.test(file);

const selects = ({ mutate }: LanePackage, file: string): boolean =>
  mutate.some((glob) => !glob.startsWith("!") && matchesGlob(file, glob)) &&
  !mutate.some((glob) => glob.startsWith("!") && matchesGlob(file, glob.slice(1)));

describe("the mutation lane", () => {
  it("has a gate for each part, at or above the score of 2026-12-21", () => {
    expect(Object.keys(lane.packages).sort()).toEqual(Object.keys(FLOORS).sort());
    for (const [name, { gate }] of Object.entries(lane.packages)) expect(gate, name).toBeGreaterThanOrEqual(FLOORS[name]!);
  });

  it("mutates each source file in one part", () => {
    const files = globSync("src/**/*.ts", { cwd: fileURLToPath(new URL("../..", import.meta.url)) }).map((file) => file.split(sep).join("/"));
    const parts = Object.values(lane.packages);
    const wrong = files.filter((file) => parts.filter((part) => selects(part, file)).length !== (isSource(file) ? 1 : 0));
    expect(files.length).toBeGreaterThan(50);
    expect(wrong).toEqual([]);
  });
});
