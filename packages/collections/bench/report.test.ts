// The report on seeded job records, as a process. It fails on a report with no gate record, a record that calls a slower
// time a pass, or a record that calls a faster rival a fault.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { firstArm, gateCaseMargin, readGateRecord, type GateRecord } from "@mark1russell7/rigor-bench";
import { mulberry32, seedOf } from "@mark1russell7/rigor-generators";
import { describe, expect, it } from "vitest";
import { GROWTH_CASES, GROWTH_RECORD_CASES, readsAll } from "./growth-cases.js";
import { roundsOf, suiteOf } from "./suites.js";

const REPORT = fileURLToPath(new URL("./report.ts", import.meta.url));
const JOBS = 3;
const ROUNDS = 12;

/** The file of one job: each case has the ratio `new / old` with a noise of 0.2 percent. */
function jobFile(suite: string, job: number, ratioOf: (index: number) => number): string {
  const draw = mulberry32(seedOf(`report ${suite} ${job}`));
  const pair = (id: string, by: number) =>
    Array.from({ length: ROUNDS }, (_, index) => {
      const round = (job - 1) * ROUNDS + index;
      return { case: id, round, first: firstArm(round), a: 10, b: 10 * by * (1 + (draw() - 0.5) * 0.004) };
    });
  const cases = suiteOf(suite).cases;
  return JSON.stringify({
    suite,
    job: String(job),
    env: { cpu: "a test processor", cores: 4 },
    candidate: cases.flatMap((id, index) => pair(id, ratioOf(index))),
    aa: cases.flatMap((id) => pair(id, 1)),
  });
}

/** This function starts the report on three jobs. It gives the exit code, the output and the gate records that the report wrote. */
function reportRun(
  suite: string,
  ratioOf: (index: number) => number,
  keep = true,
  earlier: readonly object[] = [],
): { status: number | null; output: string; records: GateRecord[]; report: { cases: { case: string; jobRatios: number[] }[] } } {
  const root = mkdtempSync(join(tmpdir(), "collections-report-"));
  try {
    const [jobs, kept, old] = [join(root, "jobs"), join(root, "gate-records"), join(root, "old")];
    mkdirSync(jobs);
    mkdirSync(old);
    earlier.forEach((record, index) => writeFileSync(join(old, `${index}.json`), JSON.stringify(record)));
    for (let job = 1; job <= JOBS; job += 1) writeFileSync(join(jobs, `job-${job}.json`), jobFile(suite, job, ratioOf));
    // The outcome of a seeded run does not go into the summary or the records of the job that runs this test.
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env["GITHUB_STEP_SUMMARY"];
    delete env["GATE_RECORD_DIR"];
    if (keep) env["GATE_RECORD_DIR"] = kept;
    const { status, stdout, stderr } = spawnSync(process.execPath, ["--import", "tsx", REPORT, "--jobs", jobs, "--out", join(root, "report.json"), "--records", old], { encoding: "utf8", env, timeout: 60_000 });
    const records = existsSync(kept) ? readdirSync(kept).map((name) => readGateRecord(JSON.parse(readFileSync(join(kept, name), "utf8")))) : [];
    const report = JSON.parse(readFileSync(join(root, "report.json"), "utf8")) as ReturnType<typeof reportRun>["report"];
    return { status, output: `${stdout}${stderr}`, records, report };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("the gate record of the report", { timeout: 70_000 }, () => {
  it("has a record for a pass, with the interval of the pooled verdict", () => {
    const { status, output, records } = reportRun("layers", () => 1);
    expect(status, output).toBe(0);
    expect(records.map(({ gate, outcome, enforced }) => [gate, outcome, enforced])).toEqual([["collections-layers", "pass", false]]);
    const [pooled] = records[0]!.cases;
    expect(pooled).toMatchObject({ case: "the pooled verdict", outcome: "same", unit: "ratio" });
    expect(pooled!.low).toBeGreaterThan(0.95);
    expect(pooled!.high).toBeLessThan(1.05);
    expect(gateCaseMargin(pooled!)).toBeGreaterThan(0);
  });

  it("gives a slower time as a block, and the line of the check tells it too", () => {
    const { status, output, records } = reportRun("layers", () => 1.3);
    expect(status).toBe(0);
    expect(output).toContain("collections bench");
    expect(records[0]).toMatchObject({ outcome: "block", enforced: false });
    expect(records[0]!.cases[0]!.low).toBeGreaterThan(1.2);
  });

  it("gives cases that go in two directions as a no read", () => {
    const { status, records } = reportRun("layers", (index) => (index % 2 === 0 ? 1 : 1.12));
    expect([status, records[0]!.outcome]).toEqual([0, "no read"]);
  });

  it("does not call a faster rival a fault", () => {
    const { records } = reportRun("structures", () => 1.3);
    expect(records[0]!.cases[0]).not.toHaveProperty("limit");
    expect(records.map(({ gate, outcome }) => [gate, outcome])).toEqual([["collections-structures", "pass"]]);
  });

  it("holds the speed of each structure after the first record, and the exit code tells it", () => {
    const first = reportRun("structures", () => 1.3);
    expect([first.status, first.records[0]!.enforced]).toEqual([0, false]);
    expect(first.report.cases.every(({ jobRatios }) => jobRatios.length === JOBS)).toBe(true);
    // The record of five jobs has the ratios of a run of today
    const earlier = [{ suite: "structures", date: "2027-01-02", run: "1", cases: [...suiteOf("structures").cases, "a case that left the suite"].map((id) => ({ case: id, jobRatios: [1.25, 1.3, 1.3, 1.3, 1.35] })) }];
    const same = reportRun("structures", () => 1.3, true, earlier);
    expect([same.status, same.records[0]!.outcome, same.records[0]!.enforced], same.output).toEqual([0, "pass", true]);
    const slower = reportRun("structures", (index) => (index === 4 ? 2 : 1.3), true, earlier);
    const id = suiteOf("structures").cases[4]!;
    expect([slower.status, slower.records[0]!.outcome, slower.records[0]!.cases.filter(({ outcome }) => outcome === "beyond").map((item) => item.case)], slower.output).toEqual([1, "block", [id]]);
    expect(slower.output).toContain(`::error`);
    // The log has the report, so a person can accept the slower time also when the workflow keeps no file
    expect(slower.output).toContain(JSON.stringify(slower.report));
  });

  it("gives a time that grows with the size as a block of the growth suite, and not of the other suites", () => {
    // The id of a record ends with its size, and the first size is 1,000. So this ratio is a linear cost
    const linear = GROWTH_RECORD_CASES.map((id) => Number(id.split("/").at(-1)) / 1_000);
    const { status, output, records } = reportRun("growth", (index) => linear[index] ?? 1);
    expect(status, output).toBe(0);
    expect(records[0]).toMatchObject({ gate: "collections-growth", outcome: "block", enforced: false });
    const beyond = records[0]!.cases.filter(({ outcome }) => outcome === "beyond").map((item) => item.case);
    expect(beyond).toEqual(GROWTH_CASES.filter(({ law }) => !readsAll(law)).map(({ id, law }) => `${id} is ${law}`));
    expect(output).toContain(`${beyond.length} of `);
    const passes = reportRun("growth", (index) => (index < GROWTH_RECORD_CASES.length ? 1.2 : 1));
    expect(passes.records.map(({ gate, outcome }) => [gate, outcome])).toEqual([["collections-growth", "pass"]]);
  });

  it("limits the rounds of the growth suite, because a job with the default of 11 passes the time limit of the workflow", () => {
    expect([6, 11].map((rounds) => roundsOf(suiteOf("growth"), rounds))).toEqual([6, 6]);
    expect(roundsOf(suiteOf("hash"), 11)).toBe(11);
  });

  it("limits the rounds of the structures suite, so its children end before the time limit of the workflow", () => {
    const suite = suiteOf("structures");
    expect(roundsOf(suite, 11)).toBe(11);
    // Three children for each case and round, at 0.48 seconds each. The install takes a part of the 30 minutes
    expect((roundsOf(suite, 1_000) * suite.cases.length * 3 * 0.48) / 60).toBeLessThan(25);
  });

  it("gives a slower map below the layers as a block of the growth suite", () => {
    const slower = suiteOf("growth").cases.indexOf("set/1000/marks");
    const { records } = reportRun("growth", (index) => (index === slower ? 1.1 : 1));
    expect(records[0]!.outcome).toBe("block");
    expect(records[0]!.cases.filter(({ outcome }) => outcome === "beyond").map((item) => item.case)).toEqual(["the map below the layers against a native Map: set/1000"]);
  });

  it("writes no record without the folder", () => {
    expect(reportRun("layers", () => 1, false)).toMatchObject({ status: 0, records: [] });
  });
});
