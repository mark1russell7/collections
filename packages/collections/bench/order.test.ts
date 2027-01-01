// The forms of a map with an order: their behavior, their steps, the bytes of one entry, and the verdict on their times. The
// layers use one of them, `SteadyMap`, and the gates of this file hold it. The other forms show that each gate finds a fault.
// The lane of the mutation tests does not start this file, because each read of the memory is a process.

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { firstArm, type JobRecords } from "@mark1russell7/rigor-bench";
import { mulberry32, seedOf } from "@mark1russell7/rigor-generators";
import { median } from "@mark1russell7/rigor-statistics";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { STEP_SIZES } from "./growth-cases.js";
import { BYTE_SIZES, ORDER_CASES, ORDER_OPERATIONS, orderPass, type EntryBytes } from "./order-cases.js";
import { ORDER_FORMS, type OrderFormName } from "./order-forms.js";
import { maxOrderRatio, orderReads, ORDER_RECORD_CASES, PREDICTED_SLOWER } from "./order-law.js";
import { walkedBy, withTableMaps } from "./table-map.js";

const FORMS = Object.keys(ORDER_FORMS) as OrderFormName[];
const USED: OrderFormName = "marks";

describe("the behavior of each form", () => {
  const key = fc.oneof(fc.integer({ min: 0, max: 60 }), fc.integer({ min: 0, max: 20 }).map((x) => `key-${x}`));
  const change = fc.record({ key, kind: fc.constantFrom("set", "set", "set", "delete", "oldest"), late: fc.boolean() });

  it.each(FORMS)("%s agrees with a plain map and a clock", async (name) => {
    await fc.assert(
      fc.property(fc.array(change, { minLength: 200, maxLength: 200 }), (changes) => {
        const form = ORDER_FORMS[name]();
        const model = new Map<number | string, { value: number; at: number }>();
        changes.forEach(({ key: k, kind, late }, turn) => {
          if (kind === "set") {
            form.set(k, turn, turn + 40);
            model.set(k, { value: turn, at: turn + 40 });
          } else {
            const gone = kind === "delete" ? k : [...model.keys()][0];
            if (gone !== undefined) expect(form.delete(gone)).toBe(model.delete(gone));
          }
          expect(form.oldest()).toBe([...model.keys()][0]);
          const now = late ? turn : 0;
          for (const x of [k, 0, "key-1"]) {
            const entry = model.get(x);
            expect(form.get(x, now)).toBe(entry !== undefined && entry.at > now ? entry.value : undefined);
          }
        });
      }),
      { seed: 1230, numRuns: 50 },
    );
  });

  it("refuses an operation or a size that no case has", () => {
    for (const id of ["sort/1000", "get/0", "get/x", "toString/1000"]) expect(() => orderPass(USED, id), id).toThrow(RangeError);
  });
});

describe("the deleted entries that each form walks over", () => {
  /** The largest count of the steps of one operation. */
  const MAX_STEPS = 64;
  const OPERATIONS = ["delete-set", "delete-set-one-key", "delete-set-late", "delete-new", "oldest-new"] as const;

  /** The steps at each size: the operation, and the deleted entries that it walks over. The first count above the limit ends the read, because such a walk takes minutes at 1,000,000 entries. */
  const stepsOf = (name: OrderFormName, operation: string): number[] => {
    const steps: number[] = [];
    for (const size of STEP_SIZES) {
      steps.push(
        withTableMaps(() => {
          const pass = orderPass(name, `${operation}/${size}`);
          // Before the count, as many operations as entries leave deleted ones
          for (let done = 0; done < size; done += ORDER_OPERATIONS) pass();
          return 1 + walkedBy(pass) / ORDER_OPERATIONS;
        }),
      );
      if (steps.at(-1)! >= MAX_STEPS) break;
    }
    return steps;
  };

  it.each(OPERATIONS)("the used form takes fewer than 64 steps up to 1,000,000 entries for %s", (operation) => {
    const steps = stepsOf(USED, operation);
    expect(steps).toHaveLength(STEP_SIZES.length);
    expect(Math.max(...steps), `the steps at each size: ${steps.join(", ")}`).toBeLessThan(MAX_STEPS);
  }, 120_000);

  it.each<[OrderFormName, readonly string[]]>([
    ["native", ["delete-set", "delete-set-one-key", "oldest-new"]],
    ["ring", ["delete-set", "delete-set-one-key"]],
    ["buckets", ["delete-set", "delete-set-one-key", "oldest-new"]],
  ])("finds the walk of %s", (name, expected) => {
    expect(OPERATIONS.filter((operation) => stepsOf(name, operation).at(-1)! >= MAX_STEPS)).toEqual(expected);
  }, 240_000);
});

describe("the memory of one entry", () => {
  /** The largest ratio of the bytes to the bytes of an entry of a native `Map`, and the largest count of the bytes. */
  const [MAX_RATIO, MAX_BYTES] = [1.1, 200];
  const CHILD = fileURLToPath(new URL("./order-bytes.ts", import.meta.url));

  /** The environment of a child. The coverage of this process does not go to the child, because it keeps memory that is not the memory of the form. */
  const { NODE_V8_COVERAGE: _coverage, NODE_OPTIONS: _options, ...env } = process.env;

  const readOf = (name: OrderFormName, size: number): EntryBytes =>
    JSON.parse(execFileSync(process.execPath, ["--expose-gc", "--import", "tsx", CHILD, "--arm", name, "--size", String(size)], { encoding: "utf8", timeout: 60_000, env })) as EntryBytes;
  /** The median of three fresh processes. */
  const bytesOf = (name: OrderFormName, size: number): EntryBytes => {
    const reads = Array.from({ length: 3 }, () => readOf(name, size));
    return { filled: median(reads.map(({ filled }) => filled)), replaced: median(reads.map(({ replaced }) => replaced)) };
  };
  /** The reads of a form that are above a limit. */
  const above = (name: OrderFormName, size: number): string[] => {
    const [own, native] = [bytesOf(name, size), bytesOf("native", size)];
    return (["filled", "replaced"] as const)
      .filter((read) => own[read] > native[read] * MAX_RATIO || own[read] > MAX_BYTES)
      .map((read) => `${name} ${read} at ${size}: ${own[read].toFixed(1)} bytes, native ${native[read].toFixed(1)}`);
  };

  it.each(BYTE_SIZES)("an entry of the used form takes at most 10 percent more than in a native map, at %i entries", (size) => {
    expect(above(USED, size)).toEqual([]);
  }, 120_000);

  it("finds a form whose entries take more", () => {
    expect(above("parts", 1_000_000)).toContainEqual(expect.stringMatching(/^parts filled at 1000000: /));
  }, 120_000);
});

describe("the verdict on the times", () => {
  /** The records of five jobs, with a noise of 1 percent. `ratioOf` gives the time of a form over the time of the native one. */
  const jobsOf = (ratioOf: (id: string) => number): JobRecords[] =>
    Array.from({ length: 5 }, (_, job) => {
      const draw = mulberry32(seedOf(`order ${job}`));
      const records = (ratio: (id: string) => number): JobRecords["candidate"] =>
        ORDER_RECORD_CASES.flatMap((id) =>
          Array.from({ length: 6 }, (__, index) => {
            const round = job * 6 + index;
            return { case: id, round, first: firstArm(round), a: 1, b: ratio(id) * (0.995 + draw() * 0.01) };
          }),
        );
      return { job: String(job + 1), candidate: records(ratioOf), aa: records(() => 1) };
    });
  const outcomes = (jobs: readonly JobRecords[]): unknown[] => orderReads(jobs).filter(({ outcome }) => outcome !== "within").map((read) => [read.case.split(": ")[1], read.outcome]);

  it("passes when each operation takes the time of the native map, and has one read for each operation", () => {
    const reads = orderReads(jobsOf(() => 1));
    expect(reads.filter(({ outcome }) => outcome !== "within")).toEqual([]);
    expect(reads).toHaveLength(ORDER_CASES.length);
    expect(reads.map(({ limit }) => limit)).toEqual(ORDER_CASES.map(maxOrderRatio));
  });

  it("finds one operation that is 10 percent slower, and does not read the other forms", () => {
    expect(outcomes(jobsOf((id) => (id === "set/1000/marks" ? 1.1 : id.endsWith("/marks") ? 1 : 3)))).toEqual([["set/1000", "beyond"]]);
  });

  it("accepts each loss that the prediction gives, and finds one that is 10 percent larger", () => {
    const predicted = (id: string): number => PREDICTED_SLOWER[id.slice(0, -"/marks".length)] ?? 1;
    expect(outcomes(jobsOf(predicted))).toEqual([]);
    for (const slower of Object.keys(PREDICTED_SLOWER)) {
      expect(outcomes(jobsOf((id) => predicted(id) * (id === `${slower}/marks` ? 1.1 : 1)))).toEqual([[slower, "beyond"]]);
    }
    expect(Object.keys(PREDICTED_SLOWER).filter((id) => !ORDER_CASES.includes(id))).toEqual([]);
  });

  it("does not decide an operation near the limit, or one with no records", () => {
    expect(outcomes(jobsOf((id) => (id === "set/100000/marks" ? maxOrderRatio("set/100000") : 1)))).toEqual([["set/100000", "cannot decide"]]);
    const jobs = jobsOf(() => 1);
    const without = (keep: (id: string) => boolean): JobRecords[] => jobs.map(({ job, candidate, aa }) => ({ job, candidate: candidate.filter((x) => keep(x.case)), aa: aa.filter((x) => keep(x.case)) }));
    expect(outcomes(without((id) => id !== "get/1000/marks"))).toEqual([["get/1000", "cannot decide"]]);
    expect(outcomes(without(() => false))).toHaveLength(ORDER_CASES.length);
  });
});
