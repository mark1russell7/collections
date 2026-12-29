/**
 * The structures bench compares equal work: the two arms of each case give one result. This test starts each arm on a
 * small size with no clock. The times come from the workflow Bench.
 */

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { STRUCTURE_CASES, structureArm } from "../../bench/structures-cases.js";
import { SUITES, suiteOf } from "../../bench/suites.js";

const SIZE = 150;

describe("the structures bench", () => {
  it.each(STRUCTURE_CASES)("%s: the two arms give one result, at each pass", (id) => {
    const [rival, ours] = [structureArm(id, "old", SIZE), structureArm(id, "new", SIZE)];
    const expected = rival.result();
    expect(expected).not.toBe(0);
    for (let pass = 0; pass < 3; pass++) {
      rival.pass();
      ours.pass();
      expect([rival.result(), ours.result()]).toEqual([expected, expected]);
    }
  });

  it("reads the memory of each structure, and has an id for each case", () => {
    expect(new Set(STRUCTURE_CASES).size).toBe(STRUCTURE_CASES.length);
    const structures = new Set(STRUCTURE_CASES.map((id) => id.split("/")[0]));
    const read = STRUCTURE_CASES.filter((id) => structureArm(id, "new", 2).fill !== undefined).map((id) => id.split("/")[0]);
    expect(read).toEqual([...structures]);
  });

  it("has a case for each file of src/impl", () => {
    const files = readdirSync(new URL("../impl", import.meta.url)).map((name) => name.replace(".ts", ""));
    const structures = new Set(STRUCTURE_CASES.map((id) => id.split("/")[0]!));
    expect(files.filter((name) => !structures.has(name))).toEqual([]);
  });

  it("refuses a case and a suite that do not exist", () => {
    for (const id of ["array-list/sort/Array", "array-list/fill/Set", "", "hash-map"]) expect(() => structureArm(id, "new", 2)).toThrow(RangeError);
    expect(() => suiteOf("toString")).toThrow(RangeError);
    expect(() => suiteOf(undefined)).toThrow(RangeError);
  });

  it("each record tells its suite, its release, its commit, its date and its run", () => {
    const folder = new URL("../../bench/records/", import.meta.url);
    const names = readdirSync(folder);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const record = JSON.parse(readFileSync(new URL(name, folder), "utf8")) as Record<string, unknown> & { suite: string; date: string; cases: Record<string, unknown>[] };
      const suite = suiteOf(record.suite);
      expect(name).toBe(`${record.suite}-${record.date}.json`);
      expect(record, name).toMatchObject({
        schema: "bench/1",
        old: suite.old,
        new: suite.new,
        release: expect.stringMatching(/^\d+\.\d+\.\d+$/) as unknown,
        commit: expect.stringMatching(/^[0-9a-f]{40}$/) as unknown,
        date: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) as unknown,
        run: expect.stringMatching(/^\d+$/) as unknown,
      });
      expect(record.cases.map((item) => item["case"]), name).toEqual(suite.cases);
      for (const { low, ratio, high } of record.cases) expect(Number(low) <= Number(ratio) && Number(ratio) <= Number(high), name).toBe(true);
    }
  });

  /** The suites that the workflow does not offer yet: `notes/bench-growth-suite.patch` adds them. */
  const WAITING = ["growth"];

  it("the workflow offers each suite", () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
    const workflow = readFileSync(join(root, ".github/workflows/bench.yml"), "utf8");
    expect(workflow).toContain(`options: [${Object.keys(SUITES).filter((name) => !WAITING.includes(name)).join(", ")}]`);
  });
});
