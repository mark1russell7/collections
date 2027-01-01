import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { STOP_ORDER_EXACT_LIMIT, stopOrder, type StopOrder, type StopOrderInput } from "./stop-order.js";

// A line of four places: the travel time is the distance between two places
const line = (points: readonly number[]): number[][] => points.map((a) => points.map((b) => Math.abs(a - b)));

/** The times of an order, from a direct reading of the rules, or undefined when a window breaks. */
function walk(input: StopOrderInput, order: readonly number[]): { finish: number; drive: number } | undefined {
  const start = input.start ?? 0;
  const end = input.end === "start" ? start : input.end;
  let at = start;
  let time = input.startTime ?? 0;
  let drive = 0;
  for (const stop of order) {
    const travel = input.cost[at]![stop];
    if (travel === null || travel === undefined) return undefined;
    const window = input.windows?.[stop];
    const begin = Math.max(time + travel, window?.open ?? -Infinity);
    const leave = begin + (input.dwell?.[stop] ?? 0);
    if (leave > (window?.close ?? Infinity)) return undefined;
    drive += travel;
    time = leave;
    at = stop;
  }
  if (end === undefined) return { finish: time, drive };
  const travel = at === end ? 0 : input.cost[at]![end];
  if (travel === null || travel === undefined) return undefined;
  const window = end === start ? undefined : input.windows?.[end];
  if (time + travel > (window?.close ?? Infinity)) return undefined;
  return { finish: time + travel, drive: drive + travel };
}

/** The best count and objective over each order of each subset of the stops. */
function bruteForce(input: StopOrderInput, stops: readonly number[], objective: "finish" | "drive"): { count: number; value: number } {
  let best = { count: -1, value: Infinity };
  const visit = (order: number[], rest: number[]): void => {
    // A path that breaks no window can continue, also when it cannot go to the end from its last stop
    if (walk({ ...input, end: undefined }, order) === undefined) return;
    const times = walk(input, order);
    if (times !== undefined && (order.length > best.count || (order.length === best.count && times[objective] < best.value))) {
      best = { count: order.length, value: times[objective] };
    }
    for (const [index, stop] of rest.entries()) visit([...order, stop], [...rest.slice(0, index), ...rest.slice(index + 1)]);
  };
  visit([], [...stops]);
  return best;
}

const order = (result: StopOrder): number[] => result.visits.map((visit) => visit.node);

/** A random problem: a matrix with some costs of null, dwell times and windows. */
const problem = (maxNodes: number) =>
  fc.integer({ min: 2, max: maxNodes }).chain((n) =>
    fc.record({
      cost: fc.array(fc.array(fc.option(fc.integer({ min: 0, max: 30 }), { freq: 8, nil: null }), { minLength: n, maxLength: n }), { minLength: n, maxLength: n }),
      dwell: fc.array(fc.integer({ min: 0, max: 10 }), { minLength: n, maxLength: n }),
      windows: fc.array(
        fc.option(
          fc.tuple(fc.integer({ min: 0, max: 80 }), fc.integer({ min: 0, max: 60 })).map(([open, length]) => ({ open, close: open + length })),
          { freq: 2, nil: null }
        ),
        { minLength: n, maxLength: n }
      ),
      end: fc.constantFrom<StopOrderInput["end"]>(undefined, "start", n - 1),
    })
  );

describe("stopOrder", () => {
  it("visits each stop in the order of the windows, with the waits and the slack", () => {
    // The stop 3 closes at 35, so the trip goes past 1 and 2 to it, then comes back. The stop 1 opens last
    const input: StopOrderInput = {
      cost: line([0, 10, 20, 30]),
      dwell: [0, 5, 5, 5],
      windows: [null, { open: 60, close: 120 }, null, { open: 0, close: 35 }],
    };
    const result = stopOrder(input);
    expect(result.kind).toBe("exact");
    expect(order(result)).toEqual([0, 3, 2, 1]);
    expect(result.visits.map(({ arrive, begin, leave }) => [arrive, begin, leave])).toEqual([
      [0, 0, 0],
      [30, 30, 35],
      [45, 45, 50],
      [60, 60, 65],
    ]);
    expect(result).toMatchObject({ dropped: [], finish: 65, drive: 50, wait: 0, gap: 0 });
    // The visit of the stop 3 ends at its close, so the start and the stop 3 have no slack
    expect(result.visits.map((visit) => visit.slack)).toEqual([0, 0, 55, 55]);
  });

  it("lists a stop that no order fits, and keeps the rest", () => {
    const result = stopOrder({ cost: line([0, 10, 50]), windows: [null, { open: 0, close: 20 }, { open: 0, close: 30 }] });
    expect(order(result)).toEqual([0, 1]);
    expect(result.dropped).toEqual([2]);
  });

  it("makes a round trip, or ends at a fixed node by its close", () => {
    const round = stopOrder({ cost: [[0, 10, 25], [10, 0, 10], [15, 10, 0]], end: "start" });
    expect(order(round)).toEqual([0, 1, 2, 0]);
    expect(round).toMatchObject({ finish: 35, drive: 35 });
    const cost = line([0, 10, 20]);
    const fixed = stopOrder({ cost, end: 1, windows: [null, { open: 0, close: 30 }] });
    expect(order(fixed)).toEqual([0, 2, 1]);
    const late = stopOrder({ cost, end: 2, windows: [null, null, { open: 0, close: 15 }] });
    expect(late).toMatchObject({ kind: "none", visits: [], dropped: [1] });
  });

  it("does not use a cost of null, and drops a stop that has no way in", () => {
    const result = stopOrder({ cost: [[0, null, 5], [null, 0, null], [5, null, 0]] });
    expect(order(result)).toEqual([0, 2]);
    expect(result.dropped).toEqual([1]);
  });

  it("waits for a window that opens later, and the objective drive accepts a later finish for a shorter drive", () => {
    const input: StopOrderInput = { cost: line([0, 10, 12]), windows: [null, { open: 100, close: 200 }, null] };
    const finish = stopOrder(input);
    expect(order(finish)).toEqual([0, 2, 1]);
    expect(finish).toMatchObject({ finish: 100, wait: 86, drive: 14 });
    expect(stopOrder(input, { objective: "drive" }).drive).toBe(12);
  });

  it("gives the best count, then the best objective, of each order (a check against each order)", async () => {
    await fc.assert(
      fc.property(problem(6), fc.constantFrom<"finish" | "drive">("finish", "drive"), ({ end, ...rest }, objective) => {
        const input: StopOrderInput = { ...rest, end };
        const result = stopOrder(input, { objective });
        const n = input.cost.length;
        const fixedEnd = end === "start" ? undefined : end;
        const stops = [...Array(n).keys()].filter((i) => i !== 0 && i !== fixedEnd);
        const best = bruteForce(input, stops, objective);
        if (best.count < 0) {
          expect(result.kind).toBe("none");
          return;
        }
        expect(result.kind).toBe("exact");
        const visited = result.visits.slice(1, end === undefined ? undefined : -1).map((visit) => visit.node);
        expect(visited.length).toBe(best.count);
        expect(result[objective]).toBe(best.value);
        expect(walk(input, visited)?.[objective]).toBe(best.value);
        expect([...visited, ...result.dropped].sort((a, b) => a - b)).toEqual(stops);
      }),
      { seed: 1201, numRuns: 300 }
    );
  });

  it("gives a local order that keeps each window, with a lower bound at or below its objective", async () => {
    await fc.assert(
      fc.property(problem(8), fc.constantFrom<"finish" | "drive">("finish", "drive"), ({ end, ...rest }, objective) => {
        const input: StopOrderInput = { ...rest, end };
        const exact = stopOrder(input, { objective });
        const local = stopOrder(input, { objective, exactUpTo: 0 });
        if (exact.kind === "none") {
          expect(local.kind).toBe("none");
          return;
        }
        // With no stop, the exact search has nothing to search, also for exactUpTo 0
        const stopCount = input.cost.length - (end === undefined || end === "start" ? 1 : 2);
        expect(local.kind).toBe(stopCount === 0 ? "exact" : "local");
        const visited = local.visits.slice(1, end === undefined ? undefined : -1).map((visit) => visit.node);
        expect(walk(input, visited)?.[objective]).toBe(local[objective]);
        expect(local.lowerBound).toBeLessThanOrEqual(local[objective] + 1e-9);
        expect(local.gap).toBeCloseTo(local[objective] - local.lowerBound);
        expect(visited.length).toBeLessThanOrEqual(exact.visits.length - (end === undefined ? 1 : 2));
        if (visited.length === exact.visits.length - (end === undefined ? 1 : 2)) expect(local[objective]).toBeGreaterThanOrEqual(exact[objective]);
      }),
      { seed: 1202, numRuns: 200 }
    );
  });

  it("gives a slack that keeps each window when the begin moves by it", async () => {
    await fc.assert(
      fc.property(problem(6), ({ end, ...rest }) => {
        const input: StopOrderInput = { ...rest, end };
        const result = stopOrder(input);
        if (result.kind === "none") return;
        const last = end === undefined ? result.visits.length : result.visits.length - 1;
        for (let index = 1; index < last; index++) {
          const visit = result.visits[index]!;
          expect(visit.slack).toBeGreaterThanOrEqual(0);
          if (!Number.isFinite(visit.slack)) continue;
          // A stop with a window that opens at the delayed begin keeps the same times
          const windows = [...(input.windows ?? [])];
          const own = windows[visit.node];
          windows[visit.node] = { open: visit.begin + visit.slack, close: own?.close ?? Infinity };
          const nodes = result.visits.slice(1, last).map((v) => v.node);
          expect(walk({ ...input, windows }, nodes)).toBeDefined();
          windows[visit.node] = { open: visit.begin + visit.slack + 1, close: own?.close ?? Infinity };
          expect(walk({ ...input, windows }, nodes)).toBeUndefined();
        }
      }),
      { seed: 1203, numRuns: 200 }
    );
  });

  it("finds the best order of 12 stops on a line with the local search, and gives the same result for the same input", () => {
    const points = [0, 5, 9, 14, 20, 23, 31, 36, 40, 47, 52, 58, 61];
    const input: StopOrderInput = { cost: line(points), dwell: points.map(() => 2) };
    const result = stopOrder(input);
    expect(result.kind).toBe("local");
    expect(order(result)).toEqual([...points.keys()]);
    expect(result).toMatchObject({ drive: 61, finish: 61 + 24, lowerBound: 72, gap: 13 });
    expect(stopOrder(input)).toEqual(result);
  });

  it("uses the stops, the start and the start time of the input", () => {
    const result = stopOrder({ cost: line([0, 10, 20, 25]), start: 2, stops: [3, 1], startTime: 100 });
    expect(order(result)).toEqual([2, 3, 1]);
    expect(result.finish).toBe(120);
    expect(result.visits[0]).toMatchObject({ node: 2, arrive: 100, begin: 100, leave: 100 });
  });

  it("throws a RangeError for a bad input", () => {
    const cost = line([0, 1, 2]);
    expect(() => stopOrder({ cost: [] })).toThrow(RangeError);
    expect(() => stopOrder({ cost: [[0, 1], [1]] })).toThrow(/Row 1/);
    expect(() => stopOrder({ cost: [[0, -1], [1, 0]] })).toThrow(/cost from 0 to 1/);
    expect(() => stopOrder({ cost, start: 3 })).toThrow(/start/);
    expect(() => stopOrder({ cost, end: 1.5 })).toThrow(/end/);
    expect(() => stopOrder({ cost, stops: [1, 1] })).toThrow(/two times/);
    expect(() => stopOrder({ cost, stops: [0] })).toThrow(/start or the end/);
    expect(() => stopOrder({ cost, dwell: [0, Number.NaN] })).toThrow(/dwell/);
    expect(() => stopOrder({ cost, windows: [null, { open: 5, close: 4 }] })).toThrow(/window of node 1/);
    expect(() => stopOrder({ cost, startTime: Infinity })).toThrow(/start time/);
    expect(() => stopOrder({ cost }, { exactUpTo: STOP_ORDER_EXACT_LIMIT + 1 })).toThrow(/exactUpTo/);
    expect(() => stopOrder({ cost }, { maxRounds: -1 })).toThrow(/maxRounds/);
    expect(() => stopOrder({ cost }, { objective: "cost" as "drive" })).toThrow(/objective/);
  });
});
