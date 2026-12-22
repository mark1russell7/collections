import { checkCompactGraph } from "./compact.js";

/**
 * This function gives the nodes that a set of nodes reaches in a directed graph, in its compact form. The set itself
 * is in the answer. The edges of the node `v` go to the items of `targets` from `start[v]` up to `start[v + 1]`.
 *
 * The search keeps its own stack, so a chain of 100000 nodes does not overflow the stack of the host. It takes linear
 * time, and it does not change its arguments. A bad graph, or a node of `from` outside the graph, throws a
 * `RangeError`.
 *
 * @param n - The count of the nodes.
 * @param start - The first edge of each node, and the end of the last edges.
 * @param targets - The node that each edge reaches.
 * @param from - The nodes where the search starts. A repeated node counts one time.
 * @returns One item for each node: 1 for a node that the search reaches, and 0 for each other node.
 */
export function reachableCompact(n: number, start: ArrayLike<number>, targets: ArrayLike<number>, from: Iterable<number>): Uint8Array {
  checkCompactGraph(n, start, targets);
  const seen = new Uint8Array(n);
  const todo: number[] = [];
  const enter = (node: number): void => {
    if (seen[node] === 1) return;
    seen[node] = 1;
    todo.push(node);
  };
  for (const node of from) {
    if (!Number.isInteger(node) || node < 0 || node >= n) {
      throw new RangeError(`The search starts at ${node}, but the nodes go from 0 to ${n - 1}.`);
    }
    enter(node);
  }
  while (todo.length > 0) {
    const node = todo.pop()!;
    for (let e = start[node]!; e < start[node + 1]!; e += 1) enter(targets[e]!);
  }
  return seen;
}

/**
 * This function gives a node and the nodes that it reaches, each after the nodes that its edges reach. This order is
 * the postorder of a depth-first search. Only an edge that closes a cycle goes to a node that is later in the order.
 *
 * - The search calls `successors` one time for each node, and only for the nodes that it reaches. Thus the graph can
 *   be large or not complete.
 * - The search reads the successors of a node one at a time, in their order.
 * - When `successors` gives `undefined`, the search does not enter the node, and the node is not in the order.
 * - The search keeps its own stack, so a chain of 100000 nodes does not overflow the stack of the host.
 * - The function compares the nodes as a `Set` compares its items.
 *
 * @param from - The node where the search starts. It is the last node of the order.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @returns The nodes, deepest first.
 */
export function postorder<Id>(from: Id, successors: (node: Id) => Iterable<Id> | undefined): Id[] {
  const order: Id[] = [];
  const seen = new Set<Id>();
  const nodes: Id[] = [];
  const edges: Iterator<Id>[] = [];
  const enter = (node: Id): void => {
    if (seen.has(node)) return;
    seen.add(node);
    const next = successors(node);
    if (next === undefined) return;
    nodes.push(node);
    edges.push(next[Symbol.iterator]());
  };
  enter(from);
  while (nodes.length > 0) {
    const step = edges[edges.length - 1]!.next();
    if (step.done !== true) {
      enter(step.value);
      continue;
    }
    edges.pop();
    order.push(nodes.pop()!);
  }
  return order;
}
