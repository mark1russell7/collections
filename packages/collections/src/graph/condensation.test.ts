import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { compact, graphs, reach } from "../contracts/graphs.js";
import { componentHeights, cyclicComponents, strongComponentsCompact } from "./index.js";

describe("componentHeights", () => {
  it("gives the longest path of components from each component", async () => {
    await fc.assert(
      fc.property(graphs, ({ n, edges }) => {
        const { start, targets } = compact(n, edges);
        const found = strongComponentsCompact(n, start, targets);
        const longest = (component: number): number =>
          edges.reduce((most, [a, b]) => (found.of[a] === component && found.of[b] !== component ? Math.max(most, longest(found.of[b]!) + 1) : most), 0);
        expect([...componentHeights(found, start, targets)]).toEqual(found.list.map((_, component) => longest(component)));
      }),
    );
  });

  it("gives with a joint the same heights as the graph with one edge for each path through the joint", async () => {
    await fc.assert(
      fc.property(graphs, fc.nat(11), ({ n, edges }, pick) => {
        fc.pre(n > 0);
        const joint = pick % n;
        const incoming = edges.filter(([a, b]) => b === joint && a !== joint).map(([a]) => a);
        const outgoing = edges.filter(([a, b]) => a === joint && b !== joint).map(([, b]) => b);
        const direct = [...edges.filter(([a, b]) => a !== joint && b !== joint), ...incoming.flatMap((a) => outgoing.map((b) => [a, b] as const))];
        const heightOf = (list: readonly (readonly [number, number])[], isJoint: (node: number) => boolean): number[] => {
          const { start, targets } = compact(n, list);
          const found = strongComponentsCompact(n, start, targets);
          const heights = componentHeights(found, start, targets, { isJoint });
          return Array.from({ length: n }, (_, node) => heights[found.of[node]!]!);
        };
        const withJoint = heightOf(edges, (node) => node === joint);
        const without = heightOf(direct, () => false);
        for (let node = 0; node < n; node += 1) if (node !== joint) expect(withJoint[node]).toBe(without[node]);
      }),
    );
  });

  it("gives -1 for a component with only joints that reaches no component", () => {
    const start = [0, 0, 1];
    const found = strongComponentsCompact(2, start, [0]);
    expect([...componentHeights(found, start, [0], { isJoint: () => true })]).toEqual([-1, -1]);
    expect([...componentHeights(found, start, [0], { isJoint: (node) => node === 0 })]).toEqual([-1, 0]);
  });
});

describe("cyclicComponents", () => {
  it("marks exactly the components with a node that an edge of its own component reaches", async () => {
    await fc.assert(
      fc.property(graphs, ({ n, edges }) => {
        const { start, targets } = compact(n, edges);
        const found = strongComponentsCompact(n, start, targets);
        const reaches = reach(n, edges);
        const onCycle = (node: number): boolean => edges.some(([a, b]) => a === node && reaches[b]!.has(node));
        expect(cyclicComponents(found, start, targets)).toEqual(found.list.map((members) => members.some(onCycle)));
      }),
    );
  });
});

describe("the bad input of the functions of components", () => {
  it("throws a RangeError for the edges of a different graph", () => {
    const found = strongComponentsCompact(2, [0, 1, 1], [1]);
    expect(() => componentHeights(found, [0, 1], [1])).toThrow(RangeError);
    expect(() => componentHeights(found, [0, 1, 1], [2])).toThrow(RangeError);
    expect(() => cyclicComponents(found, [0, 2, 1], [1])).toThrow(RangeError);
  });
});
