import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { compact, graphs, reach } from "../contracts/graphs.js";
import { postorder, reachableCompact } from "./index.js";

describe("reachableCompact", () => {
  it("gives the union of the nodes that each start reaches", async () => {
    await fc.assert(
      fc.property(graphs, fc.array(fc.nat(11), { maxLength: 4 }), ({ n, edges }, picks) => {
        const { start, targets } = compact(n, edges);
        const from = n === 0 ? [] : picks.map((pick) => pick % n);
        const reaches = reach(n, edges);
        const seen = reachableCompact(n, start, targets, from);
        expect([...seen]).toEqual(Array.from({ length: n }, (_, node) => (from.some((first) => reaches[first]!.has(node)) ? 1 : 0)));
      }),
    );
  });

  it("does not overflow the stack on a chain of 100000 nodes", () => {
    const n = 100_000;
    const start = Int32Array.from({ length: n + 1 }, (_, v) => Math.min(v, n - 1));
    const chain = Int32Array.from({ length: n - 1 }, (_, v) => v + 1);
    expect(reachableCompact(n, start, chain, [1]).reduce((sum, mark) => sum + mark, 0)).toBe(n - 1);
  });

  it("throws a RangeError for a bad graph or a bad start of the search", () => {
    expect(() => reachableCompact(2, [0, 1, 1], [2], [0])).toThrow(RangeError);
    for (const node of [-1, 2, 0.5, Number.NaN]) expect(() => reachableCompact(2, [0, 0, 0], [], [node])).toThrow(RangeError);
  });
});

describe("postorder", () => {
  it("has each node that the start reaches one time, and only an edge that closes a cycle goes forward", async () => {
    await fc.assert(
      fc.property(graphs, ({ n, edges }) => {
        fc.pre(n > 0);
        const order = postorder(0, (node) => edges.filter(([a]) => a === node).map(([, b]) => b));
        const reaches = reach(n, edges);
        expect([...order].sort((a, b) => a - b)).toEqual([...reaches[0]!].sort((a, b) => a - b));
        expect(order.at(-1)).toBe(0);
        const position = new Map(order.map((node, index) => [node, index] as const));
        for (const [a, b] of edges) {
          if (!position.has(a) || position.get(b)! < position.get(a)!) continue;
          expect(reaches[b]!.has(a)).toBe(true);
        }
      }),
    );
  });

  it("follows the edges of a node in their order, and calls successors one time for each node", () => {
    const next: Record<string, string[]> = { a: ["b", "c", "b"], b: ["d"], c: ["d", "a"], d: [] };
    const calls: string[] = [];
    const order = postorder("a", (node) => {
      calls.push(node);
      return next[node];
    });
    expect(order).toEqual(["d", "b", "c", "a"]);
    expect(calls).toEqual(["a", "b", "d", "c"]);
  });

  it("does not enter a node without successors", () => {
    expect(postorder("a", (node) => (node === "a" ? ["b", "c"] : node === "b" ? [] : undefined))).toEqual(["b", "a"]);
    expect(postorder("a", () => undefined)).toEqual([]);
  });

  it("does not overflow the stack on a chain of 100000 nodes", () => {
    const n = 100_000;
    const order = postorder(0, (node) => (node + 1 < n ? [node + 1] : []));
    expect(order.length).toBe(n);
    expect(order[0]).toBe(n - 1);
  });
});
