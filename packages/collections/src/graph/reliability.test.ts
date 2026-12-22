import { random, seedsFrom, type Random } from "@mark1russell7/rigor-generators";
import { describe, expect, it } from "vitest";
import {
  NUMBER_RING,
  pathSetReliability,
  twoTerminalReliability,
  type OrderedRing,
  type PathSetReliability,
  type ReliabilityEdge,
  type TwoTerminalReliability,
} from "./index.js";
import { stackPaths } from "../../bench/stack-paths.js";

const SEEDS = seedsFrom(process.env["SEED"], [1, 2, 3, 4, 5, 6, 7, 8]);

type Edge = ReliabilityEdge<number, number>;

/** This function tells if the target is `hopCap` edges or fewer from the source, over the working edges of `mask`. */
function reaches(edges: readonly Edge[], mask: number, source: number, target: number, hopCap: number): boolean {
  if (source === target) return true;
  const distance = new Map<number, number>([[source, 0]]);
  let frontier = [source];
  for (let depth = 1; depth <= Math.min(hopCap, edges.length) && frontier.length > 0; depth += 1) {
    const next: number[] = [];
    for (const node of frontier) {
      for (const [index, edge] of edges.entries()) {
        if ((mask & (1 << index)) === 0 || edge.from !== node || distance.has(edge.to)) continue;
        if (edge.to === target) return true;
        distance.set(edge.to, depth);
        next.push(edge.to);
      }
    }
    frontier = next;
  }
  return false;
}

/** This function gives the reliability by a sum over each state of the edges. With chances in sixteenths, each sum is exact. */
function bruteForce(edges: readonly Edge[], source: number, target: number, hopCap: number): number {
  let total = 0;
  for (let mask = 0; mask < 1 << edges.length; mask += 1) {
    if (!reaches(edges, mask, source, target, hopCap)) continue;
    let chance = 1;
    for (const [index, edge] of edges.entries()) chance *= (mask & (1 << index)) !== 0 ? edge.chance : 1 - edge.chance;
    total += chance;
  }
  return total;
}

function randomGraph(r: Random): { edges: Edge[]; source: number; target: number; hopCap: number } {
  const n = r.int(1, 6);
  const edges = Array.from({ length: r.int(0, 10) }, () => ({ from: r.int(0, n - 1), to: r.int(0, n - 1), chance: r.int(0, 16) / 16 }));
  return { edges, source: 0, target: r.chance(0.1) ? 0 : n - 1, hopCap: r.chance(0.3) ? Number.POSITIVE_INFINITY : r.int(0, 5) };
}

/** This function gives the chance that each edge of one path or more works, by a sum over each state of the edges. */
function bruteForcePaths(paths: readonly (readonly number[])[], chances: readonly number[]): number {
  let total = 0;
  for (let mask = 0; mask < 1 << chances.length; mask += 1) {
    if (!paths.some((list) => list.every((index) => (mask & (1 << index)) !== 0))) continue;
    let chance = 1;
    for (const [index, p] of chances.entries()) chance *= (mask & (1 << index)) !== 0 ? p : 1 - p;
    total += chance;
  }
  return total;
}

function exactSet<N>(result: PathSetReliability<N>): Extract<PathSetReliability<N>, { kind: "exact" }> {
  if (result.kind !== "exact") throw new Error(`The result is ${result.kind}, not exact.`);
  return result;
}

function exact<N>(result: TwoTerminalReliability<N>): Extract<TwoTerminalReliability<N>, { kind: "exact" }> {
  if (result.kind !== "exact") throw new Error(`The result is ${result.kind}, not exact.`);
  return result;
}

// Two services depend on one DNS provider, and the person uses each service.
const SHARED: readonly ReliabilityEdge<string, number>[] = [
  { from: "event", to: "dns", chance: 0.5 },
  { from: "dns", to: "service:a", chance: 0.5 },
  { from: "dns", to: "service:b", chance: 0.5 },
  { from: "service:a", to: "person", chance: 1 },
  { from: "service:b", to: "person", chance: 1 },
];

describe("twoTerminalReliability", () => {
  it("gives the product of a series of edges", () => {
    const series = [
      { from: "s", to: "a", chance: 0.5 },
      { from: "a", to: "t", chance: 0.25 },
    ];
    expect(twoTerminalReliability(series, "s", "t", NUMBER_RING)).toEqual({
      kind: "exact",
      value: 0.125,
      best: 0.125,
      noisyOr: 0.125,
      importance: [0.25, 0.5],
      paths: [{ edges: [0, 1], chance: 0.125 }],
      steps: 4,
    });
  });

  it("gives noisy-OR for parallel edges, with the paths in the order of their edges", () => {
    const parallel = [
      { from: "s", to: "t", chance: 0.5 },
      { from: "s", to: "t", chance: 0.5 },
    ];
    expect(exact(twoTerminalReliability(parallel, "s", "t", NUMBER_RING))).toMatchObject({
      value: 0.75,
      best: 0.5,
      noisyOr: 0.75,
      importance: [0.5, 0.5],
      paths: [
        { edges: [0], chance: 0.5 },
        { edges: [1], chance: 0.5 },
      ],
    });
  });

  it("is below noisy-OR when two paths share an edge", () => {
    const result = exact(twoTerminalReliability(SHARED, "event", "person", NUMBER_RING));
    expect(result.value).toBe(0.375);
    expect(result.best).toBe(0.25);
    expect(result.noisyOr).toBe(0.4375);
    expect(result.importance).toEqual([0.75, 0.25, 0.25, 0.125, 0.125]);
  });

  it("counts no path longer than hopCap", () => {
    const chain = Array.from({ length: 5 }, (_, i) => ({ from: i, to: i + 1, chance: 0.5 }));
    expect(exact(twoTerminalReliability(chain, 0, 5, NUMBER_RING, { hopCap: 4 }))).toMatchObject({ value: 0, best: 0, noisyOr: 0, paths: [] });
    expect(exact(twoTerminalReliability(chain, 0, 5, NUMBER_RING, { hopCap: 5 })).value).toBe(1 / 32);
  });

  it("gives 1 when the source is the target", () => {
    expect(exact(twoTerminalReliability([{ from: "a", to: "b", chance: 0.5 }], "a", "a", NUMBER_RING))).toMatchObject({
      value: 1,
      best: 1,
      noisyOr: 1,
      importance: [0],
      paths: [{ edges: [], chance: 1 }],
    });
  });

  it("gives 0 with no path, and no path goes through a node twice", () => {
    const loop = [
      { from: "s", to: "s", chance: 1 },
      { from: "s", to: "a", chance: 1 },
      { from: "a", to: "s", chance: 1 },
    ];
    expect(exact(twoTerminalReliability(loop, "s", "t", NUMBER_RING))).toMatchObject({ value: 0, best: 0, noisyOr: 0, importance: [0, 0, 0], paths: [] });
  });

  it("gives the bounds when the expansion passes maxSteps", () => {
    const result = twoTerminalReliability(SHARED, "event", "person", NUMBER_RING, { maxSteps: 7 });
    expect(result).toMatchObject({ kind: "bounds", best: 0.25, noisyOr: 0.4375, steps: 7 });
  });

  it("gives the paths that it found when the search passes maxSteps", () => {
    expect(twoTerminalReliability(SHARED, "event", "person", NUMBER_RING, { maxSteps: 3 })).toEqual({
      kind: "partial",
      best: 0.25,
      paths: [{ edges: [0, 1, 3], chance: 0.25 }],
      steps: 3,
    });
    expect(twoTerminalReliability(SHARED, "event", "person", NUMBER_RING, { maxSteps: 0 })).toEqual({ kind: "partial", best: 0, paths: [], steps: 0 });
  });

  it("refuses a bad count or a chance out of range", () => {
    const edge = [{ from: 0, to: 1, chance: 0.5 }];
    for (const hopCap of [-1, 1.5, Number.NaN]) expect(() => twoTerminalReliability(edge, 0, 1, NUMBER_RING, { hopCap }), String(hopCap)).toThrow(RangeError);
    for (const maxSteps of [-1, 0.5]) expect(() => twoTerminalReliability(edge, 0, 1, NUMBER_RING, { maxSteps }), String(maxSteps)).toThrow(RangeError);
    for (const chance of [-0.25, 1.25, Number.NaN]) {
      expect(() => twoTerminalReliability([{ from: 0, to: 1, chance }], 0, 1, NUMBER_RING), String(chance)).toThrow(RangeError);
    }
  });

  it("holds the work of a complete graph of 8 nodes to maxSteps", () => {
    // 1957 simple paths share each edge. Each comparison of two paths in a state is a step, so the budget ends the run.
    // A graph of 10 nodes ends at the same budget, but the instrumented run of the mutation tests needs more than 5 s for it.
    const edges: Edge[] = [];
    for (let from = 0; from < 8; from += 1) for (let to = 0; to < 8; to += 1) if (from !== to) edges.push({ from, to, chance: 0.5 });
    const result = twoTerminalReliability(edges, 0, 7, NUMBER_RING);
    expect(result.kind).not.toBe("exact");
    expect(result.steps).toBe(1_000_000);
    expect(result.best).toBe(0.5);
  });

  it("counts each edge back to a node of the path as a step", () => {
    // 1000 edges from the hub go back to the source. The target has no edge in, so the search reads each edge.
    const edges: Edge[] = [{ from: 0, to: 1, chance: 0.5 }, ...Array.from({ length: 1000 }, () => ({ from: 1, to: 0, chance: 0.5 }))];
    expect(twoTerminalReliability(edges, 0, 2, NUMBER_RING, { maxSteps: 100 })).toEqual({ kind: "partial", best: 0, paths: [], steps: 100 });
    expect(twoTerminalReliability(edges, 0, 2, NUMBER_RING)).toMatchObject({ kind: "exact", value: 0, steps: 1001 });
  });

  it("does not change its arguments, and gives the same result two times", () => {
    const edges = SHARED.map((edge) => ({ ...edge }));
    const before = structuredClone(edges);
    const first = twoTerminalReliability(edges, "event", "person", NUMBER_RING);
    expect(twoTerminalReliability(edges, "event", "person", NUMBER_RING)).toEqual(first);
    expect(edges).toEqual(before);
  });

  it.each(SEEDS)("agrees with a brute force over random graphs (seed %i)", (seed) => {
    const r = random(seed);
    for (let round = 0; round < 60; round += 1) {
      const { edges, source, target, hopCap } = randomGraph(r);
      const label = `seed ${seed} round ${round}: ${JSON.stringify({ edges, source, target, hopCap })}`;
      const result = exact(twoTerminalReliability(edges, source, target, NUMBER_RING, { hopCap }));
      expect(result.value, label).toBe(bruteForce(edges, source, target, hopCap));
      expect(result.best, label).toBeLessThanOrEqual(result.value);
      expect(result.value, label).toBeLessThanOrEqual(result.noisyOr);
      for (const index of edges.keys()) {
        const on = bruteForce(edges.map((e, i) => (i === index ? { ...e, chance: 1 } : e)), source, target, hopCap);
        const off = bruteForce(edges.map((e, i) => (i === index ? { ...e, chance: 0 } : e)), source, target, hopCap);
        expect(result.importance[index], `${label} edge ${index}`).toBe(on - off);
        expect(result.importance[index], `${label} edge ${index}`).toBeGreaterThanOrEqual(0);
      }
      for (const path of result.paths) {
        expect(path.edges.length, label).toBeLessThanOrEqual(hopCap);
        const nodes = [source, ...path.edges.map((index) => edges[index]!.to)];
        expect(new Set(nodes).size, label).toBe(nodes.length);
        expect(nodes.at(-1), label).toBe(target);
        path.edges.forEach((index, at) => expect(edges[index]!.from, label).toBe(nodes[at]));
      }
    }
  });

  it.each(SEEDS)("gives the importance as the derivative in a ring of dual numbers (seed %i)", (seed) => {
    interface Dual {
      readonly a: number;
      readonly b: number;
    }
    const dual: OrderedRing<Dual> = {
      zero: { a: 0, b: 0 },
      one: { a: 1, b: 0 },
      add: (x, y) => ({ a: x.a + y.a, b: x.b + y.b }),
      sub: (x, y) => ({ a: x.a - y.a, b: x.b - y.b }),
      mul: (x, y) => ({ a: x.a * y.a, b: x.a * y.b + x.b * y.a }),
      compare: (x, y) => NUMBER_RING.compare(x.a, y.a),
    };
    const r = random(seed);
    for (let round = 0; round < 20; round += 1) {
      const { edges, source, target, hopCap } = randomGraph(r);
      const plain = exact(twoTerminalReliability(edges, source, target, NUMBER_RING, { hopCap }));
      for (const index of edges.keys()) {
        const lifted = edges.map((edge, i) => ({ ...edge, chance: { a: edge.chance, b: i === index ? 1 : 0 } }));
        const result = exact(twoTerminalReliability(lifted, source, target, dual, { hopCap }));
        expect(result.value.a).toBe(plain.value);
        expect(result.value.b).toBe(plain.importance[index]);
      }
    }
  });
});

describe("pathSetReliability", () => {
  it("counts a shared edge one time", () => {
    // The paths of SHARED: the edge 0 is in both.
    expect(pathSetReliability([[0, 1, 3], [0, 2, 4]], [0.5, 0.5, 0.5, 1, 1], NUMBER_RING)).toEqual({
      kind: "exact",
      value: 0.375,
      importance: [0.75, 0.25, 0.25, 0.125, 0.125],
      // 4 subproblems: the edge 0 is a factor, the rest of each path is a series group, the two groups are in
      // parallel, and the parallel group is a factor. The Shannon expansion took 11 steps.
      steps: 4,
    });
  });

  it("factors a stack of copies, channels and sources in few steps", () => {
    // Each path is 2 base edges, one of 2 copies, one of 3 channels and one of 6 sources. Each copy, channel and
    // source is a chain of 3 edges of its own. The value is a product: the base, and one working chain of each group.
    // The edges of the chains interleave, as the ids of a real stack in the order of their texts: the first edge of
    // each chain, then the second edge of each chain. The base edges get the last indices.
    const groups = [6, 3, 2].map((count) => Array.from({ length: count }, (): number[] => []));
    let next = 0;
    for (let step = 0; step < 3; step += 1) for (const group of groups) for (const chain of group) chain.push(next++);
    const base = [next++, next++];
    const [sources, channels, copies] = groups;
    const paths = copies!.flatMap((copy) => channels!.flatMap((channel) => sources!.map((source) => [...base, ...copy, ...channel, ...source])));
    const p = 0.9;
    const chances = Array.from({ length: next }, () => p);
    const anyOf = (count: number): number => 1 - (1 - p ** 3) ** count;
    const result = exactSet(pathSetReliability(paths, chances, NUMBER_RING));
    expect(result.value).toBeCloseTo(p ** 2 * anyOf(2) * anyOf(3) * anyOf(6), 12);
    // A Shannon expansion in the order of the indices took 1415387 steps for these 36 paths, more than the default
    // budget. The order of the shared edges first took 10915 steps. This gate holds the gain of the factoring.
    expect(result.steps).toBe(10);
  });

  it.each([1, 2, 3])("factors a generated stack of 8000 path sets in the default budget (seed %i)", (seed) => {
    // The shape of the largest rung of the workflow: 2 copies, 8 channels and 500 sources, with the shared pools of
    // providers, DNS, CA and CDN. A Shannon expansion passed 50000000 steps for each seed.
    const { paths, parts } = stackPaths({ copies: 2, channels: 8, sources: 500 }, random(seed));
    const chances = Array.from({ length: parts }, () => 0.99);
    const result = exactSet(pathSetReliability(paths, chances, NUMBER_RING));
    expect(result.steps).toBeLessThan(1_000_000);
    expect(result.value).toBeGreaterThan(0);
    expect(result.value).toBeLessThanOrEqual(1);
    // The importance of a base part, in each path, is the value without that part.
    expect(result.importance[0]).toBeCloseTo(result.value / 0.99, 12);
  });

  it.each(SEEDS)("agrees with a brute force over small generated stacks (seed %i)", (seed) => {
    // Small stacks with shared pools hit each step of the factoring: the series and parallel groups, the parallel
    // parts, the product and the Shannon expansion. Each value and importance is exact in sixteenths.
    const r = random(seed);
    for (let round = 0; round < 40; round += 1) {
      const shape = { copies: r.int(1, 2), channels: r.int(1, 3), sources: r.int(1, 4) };
      let parts = 0;
      const make = (count: number): number[] => Array.from({ length: count }, () => parts++);
      const base = make(1);
      const pool = make(2);
      const dns = make(2);
      const chain = (pools: readonly (readonly number[])[]): number[] => [...make(r.int(0, 1)), ...pools.map((list) => r.pick(list))];
      const copies = Array.from({ length: shape.copies }, () => chain([pool]));
      const channels = Array.from({ length: shape.channels }, () => chain([pool]));
      const sources = Array.from({ length: shape.sources }, () => chain([dns]));
      const paths = copies.flatMap((copy) => channels.flatMap((channel) => sources.map((source) => [...base, ...copy, ...channel, ...source])));
      const chances = Array.from({ length: parts }, () => r.int(0, 16) / 16);
      const label = `seed ${seed} round ${round}: ${JSON.stringify({ paths, chances })}`;
      const result = exactSet(pathSetReliability(paths, chances, NUMBER_RING));
      expect(result.value, label).toBe(bruteForcePaths(paths, chances));
      for (const index of chances.keys()) {
        const on = bruteForcePaths(paths, chances.map((p, i) => (i === index ? 1 : p)));
        const off = bruteForcePaths(paths, chances.map((p, i) => (i === index ? 0 : p)));
        expect(result.importance[index], `${label} edge ${index}`).toBe(on - off);
      }
    }
  });

  it("splits a product of two path sets with no shared edge", () => {
    // The paths are each pair of a path of {0 1, 2} and a path of {3, 4 5}. The value is the product of the two values.
    const paths = [
      [0, 1, 3],
      [0, 1, 4, 5],
      [2, 3],
      [2, 4, 5],
    ];
    const chances = [0.5, 0.75, 0.25, 0.5, 0.75, 0.25];
    const result = exactSet(pathSetReliability(paths, chances, NUMBER_RING));
    const left = 1 - (1 - 0.5 * 0.75) * (1 - 0.25);
    const right = 1 - (1 - 0.5) * (1 - 0.75 * 0.25);
    expect(result.value).toBe(left * right);
    expect(result.value).toBe(bruteForcePaths(paths, chances));
  });

  it("gives 0 with no paths and 1 with an empty path", () => {
    expect(exactSet(pathSetReliability([], [0.5], NUMBER_RING))).toMatchObject({ value: 0, importance: [0] });
    expect(exactSet(pathSetReliability([[0], []], [0.5], NUMBER_RING))).toMatchObject({ value: 1, importance: [0] });
  });

  it("ignores the order of the paths and of their edges, and an edge two times in a path", () => {
    const chances = [0.5, 0.25, 0.75, 0.5];
    const first = pathSetReliability([[0, 1], [2, 3], [1, 3]], chances, NUMBER_RING);
    expect(pathSetReliability([[3, 1], [1, 0, 1], [3, 2]], chances, NUMBER_RING)).toEqual(first);
  });

  it("gives the budget result when the factoring passes maxSteps", () => {
    // 3 subproblems: the root, its two series groups, and their parallel group. Thus 3 steps are enough and 2 are not.
    const paths = [
      [0, 1],
      [2, 3],
    ];
    expect(pathSetReliability(paths, [0.5, 0.5, 0.5, 0.5], NUMBER_RING, { maxSteps: 2 })).toEqual({ kind: "budget", steps: 2 });
    expect(pathSetReliability(paths, [0.5, 0.5, 0.5, 0.5], NUMBER_RING, { maxSteps: 3 })).toMatchObject({ kind: "exact", value: 0.4375, steps: 3 });
  });

  it("counts each comparison of two paths as a step", () => {
    // The path 0 1 2 holds the path 0 1, so the root drops it after 1 comparison. Then the root is 1 subproblem.
    const paths = [
      [0, 1, 2],
      [0, 1],
    ];
    expect(pathSetReliability(paths, [0.5, 0.5, 0.5], NUMBER_RING)).toMatchObject({ kind: "exact", value: 0.25, steps: 2 });
    expect(pathSetReliability(paths, [0.5, 0.5, 0.5], NUMBER_RING, { maxSteps: 1 })).toEqual({ kind: "budget", steps: 1 });
  });

  it("gives an interval in place of the budget result when interval is true", () => {
    const paths = [
      [0, 1],
      [2, 3],
    ];
    const chances = [0.5, 0.5, 0.5, 0.5];
    // Budget 0: the root is open, so the ends are its best path (0.25) and its noisy-or (1 - 0.75 * 0.75).
    expect(pathSetReliability(paths, chances, NUMBER_RING, { maxSteps: 0, interval: true })).toMatchObject({
      kind: "interval",
      low: 0.25,
      high: 0.4375,
      open: 1,
    });
    // The two paths above share no edge, so the high end is the value. These two share the edge 1, so the high end is
    // above the value 0.375.
    const wide = pathSetReliability([[0, 1], [1, 2]], [0.5, 0.5, 0.5], NUMBER_RING, { maxSteps: 0, interval: true });
    expect(wide).toMatchObject({ kind: "interval", low: 0.25, high: 0.4375 });
    expect(exactSet(pathSetReliability([[0, 1], [1, 2]], [0.5, 0.5, 0.5], NUMBER_RING)).value).toBe(0.375);
    // Without the option, the same budget gives the budget result, as before.
    expect(pathSetReliability(paths, chances, NUMBER_RING, { maxSteps: 0 })).toEqual({ kind: "budget", steps: 0 });
    // With enough budget, the option changes nothing.
    expect(pathSetReliability(paths, chances, NUMBER_RING, { interval: true })).toEqual(pathSetReliability(paths, chances, NUMBER_RING));
  });

  it.each(SEEDS)("gives an interval that holds the value and gets no wider with more budget (seed %i)", (seed) => {
    const r = random(seed);
    for (let round = 0; round < 100; round += 1) {
      const chances = Array.from({ length: r.int(1, 9) }, () => r.int(0, 16) / 16);
      const paths = Array.from({ length: r.int(1, 7) }, () => Array.from({ length: r.int(1, 4) }, () => r.int(0, chances.length - 1)));
      const exact = exactSet(pathSetReliability(paths, chances, NUMBER_RING));
      let width = Number.POSITIVE_INFINITY;
      let low = Number.NEGATIVE_INFINITY;
      for (let maxSteps = 0; maxSteps <= exact.steps; maxSteps += 1) {
        const label = `seed ${seed} round ${round} maxSteps ${maxSteps}: ${JSON.stringify({ paths, chances })}`;
        const result = pathSetReliability(paths, chances, NUMBER_RING, { maxSteps, interval: true });
        if (result.kind === "exact") {
          expect(result.value, label).toBeCloseTo(exact.value, 12);
          break;
        }
        expect(result.kind, label).toBe("interval");
        if (result.kind !== "interval") break;
        expect(result.low, label).toBeLessThanOrEqual(exact.value + 1e-12);
        expect(result.high, label).toBeGreaterThanOrEqual(exact.value - 1e-12);
        expect(result.high - result.low, label).toBeLessThanOrEqual(width + 1e-12);
        expect(result.low, label).toBeGreaterThanOrEqual(low - 1e-12);
        width = result.high - result.low;
        low = result.low;
      }
    }
  });

  it("drops a path that holds another path", () => {
    expect(exactSet(pathSetReliability([[0, 1], [0]], [0.5, 0.5], NUMBER_RING))).toMatchObject({ value: 0.5, importance: [1, 0] });
  });

  it("refuses a bad index, a bad count or a chance out of range", () => {
    for (const index of [-1, 2, 0.5, Number.NaN]) {
      expect(() => pathSetReliability([[index]], [0.5, 0.5], NUMBER_RING), String(index)).toThrow(RangeError);
    }
    expect(() => pathSetReliability([[0]], [0.5], NUMBER_RING, { maxSteps: -1 })).toThrow(RangeError);
    expect(() => pathSetReliability([[0]], [1.5], NUMBER_RING)).toThrow(RangeError);
  });

  it.each(SEEDS)("gives the same result and steps for each order of the paths and of their edges (seed %i)", (seed) => {
    const r = random(seed);
    for (let round = 0; round < 200; round += 1) {
      const chances = Array.from({ length: r.int(1, 8) }, () => r.int(0, 16) / 16);
      const paths = Array.from({ length: r.int(0, 6) }, () => Array.from({ length: r.int(0, 4) }, () => r.int(0, chances.length - 1)));
      const shuffled = r.shuffle(paths).map((list) => r.shuffle(list));
      const label = `seed ${seed} round ${round}: ${JSON.stringify({ paths, shuffled })}`;
      const first = pathSetReliability(paths, chances, NUMBER_RING);
      expect(pathSetReliability(shuffled, chances, NUMBER_RING), label).toEqual(first);
      // Near the budget, the kind also stays the same.
      const steps = first.steps;
      for (const maxSteps of [steps - 1, steps].filter((count) => count >= 0)) {
        expect(pathSetReliability(shuffled, chances, NUMBER_RING, { maxSteps }), `${label} maxSteps ${maxSteps}`).toEqual(pathSetReliability(paths, chances, NUMBER_RING, { maxSteps }));
      }
    }
  });

  it("gives the same steps for the example of the review in each order", () => {
    const paths = [[5, 5, 0, 5], [0], [4, 7], [5, 4], [1, 1, 7, 3]];
    const chances = Array.from({ length: 8 }, () => 0.5);
    expect(pathSetReliability([...paths].reverse(), chances, NUMBER_RING)).toEqual(pathSetReliability(paths, chances, NUMBER_RING));
  });

  it.each(SEEDS)("agrees with a brute force over random path sets (seed %i)", (seed) => {
    const r = random(seed);
    for (let round = 0; round < 60; round += 1) {
      const chances = Array.from({ length: r.int(1, 10) }, () => r.int(0, 16) / 16);
      const paths = Array.from({ length: r.int(0, 6) }, () => Array.from({ length: r.int(0, 4) }, () => r.int(0, chances.length - 1)));
      const label = `seed ${seed} round ${round}: ${JSON.stringify({ paths, chances })}`;
      const result = exactSet(pathSetReliability(paths, chances, NUMBER_RING));
      expect(result.value, label).toBe(bruteForcePaths(paths, chances));
      for (const index of chances.keys()) {
        const on = bruteForcePaths(paths, chances.map((p, i) => (i === index ? 1 : p)));
        const off = bruteForcePaths(paths, chances.map((p, i) => (i === index ? 0 : p)));
        expect(result.importance[index], `${label} edge ${index}`).toBe(on - off);
      }
    }
  });

  it.each(SEEDS)("gives the value of twoTerminalReliability for the paths that it found (seed %i)", (seed) => {
    const r = random(seed);
    for (let round = 0; round < 60; round += 1) {
      const { edges, source, target, hopCap } = randomGraph(r);
      const full = exact(twoTerminalReliability(edges, source, target, NUMBER_RING, { hopCap }));
      const set = exactSet(
        pathSetReliability(
          full.paths.map((path) => path.edges),
          edges.map((edge) => edge.chance),
          NUMBER_RING,
        ),
      );
      expect(set.value).toBe(full.value);
      expect(set.importance).toEqual(full.importance);
    }
  });
});
