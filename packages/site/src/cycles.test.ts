import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { cycleText, cyclesOf, planOf, startNeeds, type Needs } from "./model.ts";

/** This function gives the tasks that `task` needs, also through other tasks. */
function reach(needs: Needs, task: string): Set<string> {
  const seen = new Set<string>();
  const next = [...(needs.get(task) ?? [])];
  for (let item = next.pop(); item !== undefined; item = next.pop()) {
    if (seen.has(item)) continue;
    seen.add(item);
    next.push(...(needs.get(item) ?? []));
  }
  return seen;
}

/** This arbitrary gives a graph of up to 7 tasks, with a few needs for each task. */
const graphs = fc
  .integer({ min: 1, max: 7 })
  .chain((count) => {
    const tasks = Array.from({ length: count }, (_, index) => `t${String(index)}`);
    return fc.tuple(fc.constant(tasks), fc.array(fc.subarray(tasks, { maxLength: Math.min(3, count) }), { minLength: count, maxLength: count }));
  })
  .map(([tasks, lists]): Needs => new Map(tasks.map((task, index) => [task, new Set(lists[index])])));

describe("the cycles of the tasks", () => {
  it("finds no cycle in the start graph", () => {
    expect(cyclesOf(startNeeds())).toEqual({ loops: [], waiting: [] });
  });

  it("names only the tasks of the cycle, and the tasks that wait for it", () => {
    const needs = startNeeds();
    needs.get("lint")?.add("deploy");
    const { loops, waiting } = cyclesOf(needs);
    expect(loops).toEqual([["lint", "build", "deploy"]]);
    expect(waiting).toEqual(["docs"]);
    // The message of the package also names docs, which is not on the cycle.
    const plan = planOf(needs);
    expect("error" in plan && plan.error).toContain("docs");
    expect(cycleText({ loops, waiting })).toBe("lint, build and deploy need each other, so none of them can start. docs waits for them.");
  });

  it("finds a task that needs itself", () => {
    const needs = startNeeds();
    needs.get("types")?.add("types");
    expect(cyclesOf(needs)).toEqual({ loops: [["types"]], waiting: ["test", "build", "docs", "deploy"] });
    expect(cycleText(cyclesOf(needs))).toBe("types needs itself, so it cannot start. test, build, docs and deploy wait for it.");
  });

  it("gives one sentence for each cycle", () => {
    const needs: Needs = new Map([
      ["a", new Set(["b"])],
      ["b", new Set(["a"])],
      ["c", new Set(["d"])],
      ["d", new Set(["c"])],
    ]);
    expect(cycleText(cyclesOf(needs))).toBe("a and b need each other, so none of them can start. c and d need each other, so none of them can start.");
  });

  it("agrees with the package: a graph has a plan exactly when it has no cycle", async () => {
    await fc.assert(
      fc.property(graphs, (needs) => {
        const hasLoop = cyclesOf(needs).loops.length > 0;
        return hasLoop === "error" in planOf(needs);
      }),
      { seed: 20261221, numRuns: 300 },
    );
  });

  it("puts each task on a cycle in one loop, and each task that reaches a cycle in waiting", async () => {
    await fc.assert(
      fc.property(graphs, (needs) => {
        const { loops, waiting } = cyclesOf(needs);
        const onLoop = loops.flat();
        if (new Set(onLoop).size !== onLoop.length) return false;
        for (const task of needs.keys()) {
          const own = reach(needs, task);
          const isOnLoop = own.has(task);
          const waits = !isOnLoop && [...own].some((other) => reach(needs, other).has(other));
          if (onLoop.includes(task) !== isOnLoop) return false;
          if (waiting.includes(task) !== waits) return false;
        }
        // The tasks that are on no cycle and wait for none have a plan of their own.
        const rest = new Map([...needs].filter(([task]) => !onLoop.includes(task) && !waiting.includes(task)));
        return "dag" in planOf(rest);
      }),
      { seed: 20261221, numRuns: 300 },
    );
  });
});
