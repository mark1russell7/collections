import { checkCompactGraph } from "./compact.js";
import type { StrongComponents } from "./strong-components.js";

/** The options of {@link componentHeights}. */
export interface ComponentHeightsOptions {
  /**
   * This function tells if a node is a joint. A joint stands for a set of edges, not for a real node. A component
   * with only joints adds no height, and it passes the height of its highest target on. The default has no joint.
   */
  readonly isJoint?: (node: number) => boolean;
}

/**
 * This function gives the height of each strongly connected component of a directed graph. The heights are the order
 * of a schedule that evaluates each node after the nodes that its edges reach.
 *
 * - A component with no edge to a different component has the height 0.
 * - Each other component is one higher than the highest component that its edges reach.
 * - A component with only joints has the height of the highest component that it reaches, or -1 when it reaches none.
 * - Without joints, two components of one height have no edge between them. A schedule can evaluate them at one time.
 *
 * The function takes linear time, and it does not change its arguments. A bad `start`, or a target outside the nodes,
 * throws a `RangeError`.
 *
 * @param components - The components from `strongComponentsCompact` of the same graph. The deepest component is first.
 * @param start - The first edge of each node: the edges of `v` go from `start[v]` up to `start[v + 1]`.
 * @param targets - The node that each edge reaches.
 * @param options - The option `isJoint` marks the nodes that add no height.
 * @returns The height of each component, by the index of the component.
 */
export function componentHeights(
  components: StrongComponents,
  start: ArrayLike<number>,
  targets: ArrayLike<number>,
  options: ComponentHeightsOptions = {},
): Int32Array {
  const { of, list } = components;
  checkCompactGraph(of.length, start, targets);
  const { isJoint } = options;
  const heights = new Int32Array(list.length);
  list.forEach((members, component) => {
    let highest = -1;
    let real = false;
    for (const node of members) {
      if (!real && isJoint?.(node) !== true) real = true;
      for (let e = start[node]!; e < start[node + 1]!; e += 1) {
        const other = of[targets[e]!]!;
        if (other !== component && heights[other]! > highest) highest = heights[other]!;
      }
    }
    heights[component] = real ? highest + 1 : highest;
  });
  return heights;
}

/**
 * This function tells which strongly connected components have a cycle. Such a component has two or more nodes, or one
 * node with an edge to itself.
 *
 * The function takes linear time, and it does not change its arguments. A bad `start`, or a target outside the nodes,
 * throws a `RangeError`.
 *
 * @param components - The components from `strongComponentsCompact` of the same graph.
 * @param start - The first edge of each node: the edges of `v` go from `start[v]` up to `start[v + 1]`.
 * @param targets - The node that each edge reaches.
 * @returns One flag for each component, by the index of the component: `true` for a component with a cycle.
 */
export function cyclicComponents(components: StrongComponents, start: ArrayLike<number>, targets: ArrayLike<number>): boolean[] {
  checkCompactGraph(components.of.length, start, targets);
  return components.list.map((members) => {
    if (members.length > 1) return true;
    const node = members[0]!;
    for (let e = start[node]!; e < start[node + 1]!; e += 1) if (targets[e] === node) return true;
    return false;
  });
}
