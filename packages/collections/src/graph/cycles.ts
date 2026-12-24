import { stronglyConnectedComponents } from "./strong-components.js";

/** A cycle of a directed graph: the nodes of its component, and one shortest way around. */
export interface DirectedCycle<Id> {
  /** Each node of the strongly connected component, in the order of the list of nodes. */
  readonly nodes: readonly Id[];
  /** A shortest cycle through the first node of `nodes`. Its first item and its last item are that node. */
  readonly path: readonly Id[];
}

/** This function gives a shortest cycle through `start` over the nodes that `inside` accepts, by a breadth-first search. */
function searchCycle<Id>(start: Id, successors: (node: Id) => Iterable<Id>, inside: (node: Id) => boolean): Id[] | undefined {
  // The node from which the search came to each node. The start gets no entry, because the way back to it ends the search.
  const from = new Map<Id, Id>();
  const same = new Set<Id>([start]);
  const queue: Id[] = [start];
  for (let next = 0; next < queue.length; next += 1) {
    const node = queue[next]!;
    for (const to of successors(node)) {
      if (same.has(to)) {
        const path = [start];
        for (let at = node; !same.has(at); at = from.get(at)!) path.push(at);
        path.push(start);
        return path.reverse();
      }
      if (from.has(to) || !inside(to)) continue;
      from.set(to, node);
      queue.push(to);
    }
  }
  return undefined;
}

/**
 * This function gives a shortest cycle through the node `start` of a directed graph. The result is `undefined` when
 * `start` is on no cycle.
 *
 * - The first item and the last item of the cycle are `start`. An edge from `start` to itself gives `[start, start]`.
 * - The search is breadth-first from `start`, and it stops at the first way back. So it calls `successors` at most one
 *   time for each node that `start` reaches, and for no other node. A check of one node does not read the full graph.
 * - Of two cycles with the same length, the result is the cycle that the order of `successors` gives first.
 * - The function compares the nodes as a `Map` compares its keys.
 *
 * The time is linear in the count of the edges that the search reads.
 *
 * @param start - The node that the cycle goes through.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @returns The nodes of the cycle in the order of its edges, or `undefined`.
 */
export function cycleThrough<Id>(start: Id, successors: (node: Id) => Iterable<Id>): Id[] | undefined {
  return searchCycle(start, successors, () => true);
}

/**
 * This function gives the cycles of a directed graph: one for each strongly connected component that has a cycle. Use
 * it to tell a person which tasks wait on each other, and on which way.
 *
 * - The order of the cycles is the order of `stronglyConnectedComponents`: the deepest component is first.
 * - A component can have more cycles than one. The result has a shortest cycle through its first node only.
 * - A successor that is not in `nodes` is not an edge. An edge from a node to itself is a cycle of one node.
 * - The function calls `successors` one time for each node.
 *
 * The time is linear in the count of the nodes and the edges. A graph with no cycle gives an empty list.
 *
 * @param nodes - The nodes. Their order gives the order of the search, and the order in each component.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @returns One cycle for each component with a cycle.
 */
export function directedCycles<Id>(nodes: Iterable<Id>, successors: (node: Id) => Iterable<Id>): DirectedCycle<Id>[] {
  const edges = new Map<Id, readonly Id[]>();
  for (const node of nodes) if (!edges.has(node)) edges.set(node, [...successors(node)]);
  const known = (node: Id): readonly Id[] => edges.get(node)!;
  const cycles: DirectedCycle<Id>[] = [];
  for (const component of stronglyConnectedComponents(edges.keys(), known)) {
    const inside = new Set(component);
    const path = searchCycle(component[0]!, known, (node) => inside.has(node));
    if (path !== undefined) cycles.push({ nodes: component, path });
  }
  return cycles;
}
