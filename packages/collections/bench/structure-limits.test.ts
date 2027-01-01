// The speed gate of the structures bench on seeded times, with no clock. It fails on a slower structure that passes, on a
// run of the same code that the gate blocks, and on a slow record that gives the next limit.

import { readdirSync, readFileSync } from "node:fs";
import { firstArm, type JobRecords } from "@mark1russell7/rigor-bench";
import { mulberry32, seedOf } from "@mark1russell7/rigor-generators";
import { describe, expect, it } from "vitest";
import { failsGate, MINIMUM_JOBS, structureLimits, structureReads, type RatioRecord } from "./structure-limits.js";
import { STRUCTURE_CASES } from "./structures-cases.js";

const ROUNDS = 11;
/** All the cases, because more cases give more chances of a false failure. */
const IDS = STRUCTURE_CASES;

/** The jobs of one run. Each job has its own shift of each ratio, up to 8 percent, because its runner has another CPU. A round has a noise of 2 percent. */
function jobsOf(seed: string, factorOf: (id: string) => number = () => 1, count = MINIMUM_JOBS): JobRecords[] {
  const draw = mulberry32(seedOf(`structure limits ${seed}`));
  const near = (width: number): number => 1 + (draw() - 0.5) * 2 * width;
  return Array.from({ length: count }, (_, job) => {
    const rounds = (id: string, ratio: number) =>
      Array.from({ length: ROUNDS }, (_, index) => {
        const round = job * ROUNDS + index;
        return { case: id, round, first: firstArm(round), a: 10 * near(0.02), b: 10 * ratio * near(0.02) };
      });
    return { job: String(job + 1), candidate: IDS.flatMap((id) => rounds(id, 2 * factorOf(id) * near(0.08))), aa: IDS.flatMap((id) => rounds(id, 1)) };
  });
}

const benchRecord = (ratios: readonly number[], more: Partial<RatioRecord> = {}): RatioRecord => ({
  suite: "structures",
  date: "2027-01-02",
  run: "1",
  cases: [{ case: IDS[0]!, jobRatios: ratios }],
  ...more,
});

/** The limits that a run of the code of today gives: the ratio of a job is near 2. */
const LIMITS = new Map(IDS.map((id) => [id, 2.4]));

describe("the limits of the structures bench", () => {
  it("are the worst job plus the spread of the jobs", () => {
    expect([...structureLimits([benchRecord([2, 2.1, 1.9, 2, 2.2])])]).toEqual([[IDS[0], 2.5]]);
  });

  it("need five jobs, and a record of this suite", () => {
    expect(structureLimits([benchRecord([2, 2, 2, 2])]).size).toBe(0);
    expect(structureLimits([benchRecord([2, 2, 2, 2, 2], { suite: "layers" })]).size).toBe(0);
    expect(structureLimits([]).size).toBe(0);
  });

  it("come from the first record, by the date and then by the run, so a row of small slowdowns does not raise them", () => {
    const five = (value: number): number[] => Array<number>(5).fill(value);
    const records = [benchRecord(five(2.4), { date: "2027-02-01" }), benchRecord(five(2.2), { run: "10" }), benchRecord(five(2), { run: "9" })];
    expect([...structureLimits(records).values()]).toEqual([2]);
  });

  it("come from a later record after a person accepts it, and a new case starts with its first record", () => {
    const both = (value: number, ids = [IDS[0]!, IDS[1]!]): RatioRecord["cases"] => ids.map((id) => ({ case: id, jobRatios: Array<number>(5).fill(value) }));
    const limitsWith = (accepted: string): (number | undefined)[] => {
      const limits = structureLimits([benchRecord([], { cases: both(2, [IDS[0]!]) }), benchRecord([], { cases: both(9), date: "2027-02-01", accepted }), benchRecord([], { cases: both(10), date: "2027-03-01" })]);
      return [IDS[0]!, IDS[1]!].map((id) => limits.get(id));
    };
    expect(["", " ", "the map now keeps its order"].map(limitsWith)).toEqual([[2, 9], [2, 9], [9, 9]]);
  });

  it("each record of the suite gives limits, also a record from before a new case", () => {
    const folder = new URL("./records/", import.meta.url);
    const records = readdirSync(folder).map((name) => JSON.parse(readFileSync(new URL(name, folder), "utf8")) as RatioRecord);
    for (const record of records.filter(({ suite }) => suite === "structures")) expect(structureLimits([record]).size, record.date).toBeGreaterThan(0);
  });
});

describe("the read against the limits", () => {
  it("does not fail on the same code on other runners, with the limits of its own rule", () => {
    const runs = Array.from({ length: 8 }, (_, run) => {
      const ratios = jobsOf(`limits ${run}`).map(({ candidate }) => new Map(IDS.map((id) => [id, candidate.filter((record) => record.case === id).reduce((sum, { a, b }) => sum + b / a, 0) / ROUNDS])));
      const limits = structureLimits([{ ...benchRecord([]), cases: IDS.map((id) => ({ case: id, jobRatios: ratios.map((own) => own.get(id)!) })) }]);
      expect(limits.size).toBe(IDS.length);
      return structureReads(jobsOf(`later ${run}`), limits);
    });
    expect(runs.map(failsGate)).toEqual(runs.map(() => false));
    const outcomes = runs.flat().map(({ outcome }) => outcome);
    expect(outcomes.filter((outcome) => outcome === "within").length / outcomes.length).toBeGreaterThan(0.9);
  });

  it("gives a slower structure as beyond, and only that one", () => {
    const reads = structureReads(jobsOf("slower", (id) => (id === IDS[3] ? 1.5 : 1)), LIMITS);
    expect(reads.filter(({ outcome }) => outcome !== "within")).toEqual([expect.objectContaining({ case: IDS[3], outcome: "beyond", limit: 2.4 })]);
    expect(failsGate(reads)).toBe(true);
  });

  it("has no decision for a case with no record, and no read for a case with no limit", () => {
    const jobs = jobsOf("absent").map((job) => ({ ...job, candidate: job.candidate.filter((record) => record.case !== IDS[1]) }));
    const reads = structureReads(jobs, new Map([...LIMITS].slice(0, 2)));
    expect(reads.map((read) => [read.case, read.outcome])).toEqual([[IDS[0], "within"], [IDS[1], "cannot decide"]]);
    expect([failsGate(reads), failsGate(reads.slice(0, 1))]).toEqual([true, false]);
  });

  it("does not fail when only one job of seven is slower, and fails when four of five are", () => {
    const jobs = jobsOf("one slow job", undefined, 7).map((job, index) => (index < 6 ? job : { ...job, candidate: job.candidate.map((record) => ({ ...record, b: record.b * 1.6 })) }));
    expect(failsGate(structureReads(jobs, LIMITS))).toBe(false);
    const four = jobsOf("four slow jobs").map((job, index) => (index === 0 ? job : { ...job, candidate: job.candidate.map((record) => ({ ...record, b: record.b * 1.6 })) }));
    expect(new Set(structureReads(four, LIMITS).map(({ outcome }) => outcome))).toEqual(new Set(["beyond"]));
  });
});
