import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { graphs, reach } from "../contracts/graphs.js";
import { cycleThrough, directedCycles, stronglyConnectedComponents } from "./index.js";

/** This function gives the successors of a node of an edge list. */
const successorsOf = (edges: readonly (readonly [number, number])[]) => (node: number): number[] => edges.filter(([a]) => a === node).map(([, b]) => b);

/** This function gives the count of edges of the shortest cycle through a node, by the powers of the edge relation. */
function shortestLength(n: number, edges: readonly (readonly [number, number])[], start: number): number | undefined {
  let ends = new Set([start]);
  for (let length = 1; length <= n; length += 1) {
    ends = new Set(edges.filter(([a]) => ends.has(a)).map(([, b]) => b));
    if (ends.has(start)) return length;
  }
  return undefined;
}

describe("cycleThrough", () => {
  it("gives a shortest cycle through each node that is on a cycle, and nothing for each other node", async () => {
    await fc.assert(
      fc.property(graphs, ({ n, edges }) => {
        for (let node = 0; node < n; node += 1) {
          const path = cycleThrough(node, successorsOf(edges));
          expect(path === undefined ? undefined : path.length - 1).toBe(shortestLength(n, edges, node));
          if (path === undefined) continue;
          expect([path[0], path.at(-1)]).toEqual([node, node]);
          for (let i = 1; i < path.length; i += 1) expect(edges.some(([a, b]) => a === path[i - 1] && b === path[i])).toBe(true);
          expect(new Set(path).size).toBe(path.length - 1);
        }
      }),
    );
  });

  it("reads each node that the start reaches at most one time, and no other node", async () => {
    await fc.assert(
      fc.property(graphs, ({ n, edges }) => {
        const reaches = reach(n, edges);
        for (let node = 0; node < n; node += 1) {
          const read: number[] = [];
          cycleThrough(node, (at) => (read.push(at), successorsOf(edges)(at)));
          expect(new Set(read).size).toBe(read.length);
          for (const at of read) expect(at === node || reaches[node]!.has(at)).toBe(true);
        }
      }),
    );
  });

  it("stops at the first way back", () => {
    const read: string[] = [];
    const next: Record<string, string[]> = { a: ["b", "c"], b: ["a"], c: ["d"], d: [] };
    expect(cycleThrough("a", (node) => (read.push(node), next[node]!))).toEqual(["a", "b", "a"]);
    expect(read).toEqual(["a", "b"]);
  });

  it("takes the first of two cycles with the same length, by the order of the successors", () => {
    const next: Record<string, string[]> = { a: ["c", "b"], b: ["a"], c: ["a"] };
    expect(cycleThrough("a", (node) => next[node]!)).toEqual(["a", "c", "a"]);
  });

  it("compares the nodes as a Map does, so NaN and undefined are nodes too", () => {
    expect(cycleThrough(Number.NaN, () => [Number.NaN])).toEqual([Number.NaN, Number.NaN]);
    expect(cycleThrough<number | undefined>(undefined, (node) => [node === undefined ? 1 : undefined])).toEqual([undefined, 1, undefined]);
    expect(cycleThrough<number | undefined>(1, (node) => [node === undefined ? 1 : undefined])).toEqual([1, undefined, 1]);
  });

  it("does not overflow the stack on a cycle of 100000 nodes", () => {
    const n = 100_000;
    const path = cycleThrough(0, (node) => [(node + 1) % n])!;
    expect(path.length).toBe(n + 1);
    expect(path[n - 1]).toBe(n - 1);
  });
});

describe("directedCycles", () => {
  it("gives one cycle for each component with a cycle, in the order of the components", async () => {
    await fc.assert(
      fc.property(graphs, ({ n, edges }) => {
        const nodes = Array.from({ length: n }, (_, node) => node);
        const successors = successorsOf(edges);
        const found = directedCycles(nodes, successors);
        const reaches = reach(n, edges);
        const onCycle = (node: number): boolean => edges.some(([a, b]) => a === node && reaches[b]!.has(node));
        expect(found.map((cycle) => cycle.nodes)).toEqual(stronglyConnectedComponents(nodes, successors).filter((members) => members.some(onCycle)));
        for (const { nodes: members, path } of found) {
          expect(path[0]).toBe(members[0]);
          expect(path).toEqual(cycleThrough(members[0]!, successors));
        }
      }),
    );
  });

  it("leaves out an edge to a node that is not in the list", () => {
    const next: Record<string, string[]> = { a: ["gone"], gone: ["a"], b: ["c"], c: ["b"] };
    expect(directedCycles(["a", "b", "c"], (node) => next[node]!)).toEqual([{ nodes: ["b", "c"], path: ["b", "c", "b"] }]);
  });

  it("calls the successors one time for each node, also for a node that comes two times", () => {
    const read: string[] = [];
    const found = directedCycles(["a", "b", "a"], (node) => (read.push(node), node === "a" ? ["b"] : ["a"]));
    expect(read).toEqual(["a", "b"]);
    expect(found).toEqual([{ nodes: ["a", "b"], path: ["a", "b", "a"] }]);
  });

  it("gives an empty list for a graph with no cycle", () => {
    expect(directedCycles([], () => [])).toEqual([]);
    expect(directedCycles([1, 2, 3], (node) => (node < 3 ? [node + 1] : []))).toEqual([]);
  });
});
