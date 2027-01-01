import * as fc from "fast-check";

/** A directed graph of the nodes `0` to `n - 1`, with its edges as pairs. */
export interface PairGraph {
  readonly n: number;
  readonly edges: readonly (readonly [number, number])[];
}

/** The random graphs of the property tests: 0 to 12 nodes, and 0 to 40 edges. */
export const graphs: fc.Arbitrary<PairGraph> = fc.integer({ min: 0, max: 12 }).chain((n) =>
  fc.record({
    n: fc.constant(n),
    edges: n === 0 ? fc.constant([] as [number, number][]) : fc.array(fc.tuple(fc.nat(n - 1), fc.nat(n - 1)), { maxLength: 40 }),
  }),
);

/** This function gives the compact form of a graph: the edges of each node, in the order of the pairs. */
export function compact(n: number, edges: readonly (readonly [number, number])[]): { start: Int32Array; targets: number[] } {
  const start = new Int32Array(n + 1);
  const targets: number[] = [];
  for (let v = 0; v < n; v += 1) {
    start[v] = targets.length;
    for (const [a, b] of edges) if (a === v) targets.push(b);
  }
  start[n] = targets.length;
  return { start, targets };
}

/** This function gives, for each node, the set of the nodes that it reaches, itself included. */
export function reach(n: number, edges: readonly (readonly [number, number])[]): Set<number>[] {
  return Array.from({ length: n }, (_, from) => {
    const seen = new Set([from]);
    const todo = [from];
    while (todo.length > 0) {
      const v = todo.pop()!;
      for (const [a, b] of edges) {
        if (a === v && !seen.has(b)) {
          seen.add(b);
          todo.push(b);
        }
      }
    }
    return seen;
  });
}
