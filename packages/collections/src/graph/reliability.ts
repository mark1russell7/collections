/**
 * The arithmetic of `twoTerminalReliability`: a commutative ring with one, and an order. The rationals and the floats
 * are examples. The function uses only these operations, so a ring of exact fractions gives an exact result.
 */
export interface OrderedRing<N> {
  readonly zero: N;
  readonly one: N;
  readonly add: (a: N, b: N) => N;
  readonly sub: (a: N, b: N) => N;
  readonly mul: (a: N, b: N) => N;
  /**
   * This function gives the order of `a` and `b`. The number is below 0 when `a` is less, and above 0 when `a` is more.
   * It is 0 when they are equal, and `NaN` when they have no order.
   */
  readonly compare: (a: N, b: N) => number;
}

/** The ring of the JavaScript numbers. Each operation rounds to the nearest float. `NaN` has no order. */
export const NUMBER_RING: OrderedRing<number> = {
  zero: 0,
  one: 1,
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  mul: (a, b) => a * b,
  compare: (a, b) => (a < b ? -1 : a > b ? 1 : a === b ? 0 : Number.NaN),
};

/** A directed edge of `twoTerminalReliability`. It works with the chance `chance`, and it fails else. */
export interface ReliabilityEdge<Node, N> {
  readonly from: Node;
  readonly to: Node;
  /** The chance that the edge works, from zero to one of the ring. */
  readonly chance: N;
}

/** The options of `twoTerminalReliability`. */
export interface ReliabilityOptions {
  /** The most edges of a path. A longer path does not count. A whole number from 0, or `Infinity`, the default. */
  readonly hopCap?: number | undefined;
  /**
   * The largest count of steps. A step is one edge of the path search, one state of the expansion, or one comparison of
   * two paths in a state. Each step is a bounded amount of work. The default is 1000000.
   */
  readonly maxSteps?: number | undefined;
}

/** A path from the source to the target. It goes through no node two times. */
export interface ReliabilityPath<N> {
  /** The indices of the edges of the path, in the order from the source to the target. */
  readonly edges: readonly number[];
  /** The product of the chances of the edges of the path. */
  readonly chance: N;
}

/**
 * The result of `twoTerminalReliability`. The paths are each path of `hopCap` edges or fewer that goes through no
 * node two times. They come from the largest chance to the smallest. Two paths with the same chance are in the order of their edge indices.
 *
 * - `exact`: `value` is the chance that one path or more works. `importance` gives the Birnbaum importance of each
 *   edge, by index: the value when the edge works, minus the value when it fails.
 * - `bounds`: the expansion passed `maxSteps`. `best` and `noisyOr` hold the value.
 * - `partial`: the path search passed `maxSteps`. `best` is the largest chance of the paths that it found. It is a
 *   lower bound of the value, and 1 is the only upper bound.
 *
 * `best` is the chance of the first path, a lower bound of the value. `noisyOr` is one minus the product of the
 * chances that each path fails. It is an upper bound of the value (Esary and Proschan, 1963). With no path, each is 0.
 */
export type TwoTerminalReliability<N> =
  | {
      readonly kind: "exact";
      readonly value: N;
      readonly best: N;
      readonly noisyOr: N;
      readonly importance: readonly N[];
      readonly paths: readonly ReliabilityPath<N>[];
      readonly steps: number;
    }
  | {
      readonly kind: "bounds";
      readonly best: N;
      readonly noisyOr: N;
      readonly paths: readonly ReliabilityPath<N>[];
      readonly steps: number;
    }
  | { readonly kind: "partial"; readonly best: N; readonly paths: readonly ReliabilityPath<N>[]; readonly steps: number };

/**
 * The result of `pathSetReliability`.
 *
 * - `exact`: `value` is the chance that each edge of one path or more works. `importance` gives the Birnbaum
 *   importance of each edge, by index. `steps` counts the subproblems of the factoring and the comparisons of two paths.
 * - `budget`: the factoring passed `maxSteps`, and the result has no value. It comes only when `interval` is not true.
 * - `interval`: the factoring passed `maxSteps` with `interval` true. The value is from `low` to `high`, both included.
 *   The factoring stops at the budget, and each subproblem that it did not factor is open. `open` counts them.
 * - An open subproblem counts the chance of its best path for the low end, and the noisy-or of its paths for the high
 *   end (Esary and Proschan, 1963). Each step of the factoring keeps the order of the two ends, so the two ends hold.
 *   More budget gives an interval that is not wider.
 */
export type PathSetReliability<N> =
  | { readonly kind: "exact"; readonly value: N; readonly importance: readonly N[]; readonly steps: number }
  | { readonly kind: "budget"; readonly steps: number }
  | { readonly kind: "interval"; readonly low: N; readonly high: N; readonly open: number; readonly steps: number };

/** The options of `pathSetReliability`. */
export interface PathSetReliabilityOptions {
  /**
   * The largest count of steps. A step is one subproblem of the factoring, or one comparison of two paths. The default
   * is 1000000.
   */
  readonly maxSteps?: number | undefined;
  /**
   * When true, a factoring that passes `maxSteps` gives the `interval` result, not the `budget` result. The default is
   * false. The work stays near `maxSteps`: after the budget, each new subproblem is open, and no path is compared.
   */
  readonly interval?: boolean | undefined;
}

/**
 * This function gives the chance that each edge of one path or more of `paths` works. Each edge works or fails alone,
 * with its chance in `chances`. A path is a list of the indices of its edges, in any order.
 *
 * - The value is exact in the arithmetic of `ring`. The function factors the paths on their shared parts before it
 *   expands an edge. Each step below keeps the value. The function applies the first step that changes the paths.
 *   1. An edge in each path is a factor of the value.
 *   2. Edges in the same paths are one edge in series: their chance is the product.
 *   3. Paths that are equal but for one edge of their own are one path, with one edge in parallel for those edges.
 *   4. Groups of paths with no shared edge are in parallel.
 *   5. The paths can be the pairs of two sets of paths with no shared edge. Then the value is the product of their values.
 *   6. Else, a Shannon expansion on the edge of the most paths gives two smaller subproblems.
 * - Two equal subproblems are one subproblem. Thus a stack whose paths repeat the same chains takes few steps.
 * - The same paths and chances give the same result, bit for bit. The order of the paths and of their edges has no effect.
 * - An edge two times in one path counts one time. A path that holds another path adds nothing, so the function drops it.
 * - A path with no edges always works, so the value is 1. With no paths, the value is 0.
 * - An index that is not a whole number from 0 to the last index of `chances` throws a `RangeError`. A bad
 *   `maxSteps` or a chance out of the range from zero to one also throws a `RangeError`.
 *
 * Use it for the chance of a set of paths alone, for example the paths that an alert shows. The function is pure.
 */
export function pathSetReliability<N>(
  paths: readonly (readonly number[])[],
  chances: readonly N[],
  ring: OrderedRing<N>,
  options: PathSetReliabilityOptions = {},
): PathSetReliability<N> {
  const maxSteps = options.maxSteps ?? 1_000_000;
  const interval = options.interval === true;
  checkCount("maxSteps", maxSteps);
  checkChances(chances, ring);
  const lists = paths.map((list, at) => {
    for (const index of list) {
      if (!Number.isInteger(index) || index < 0 || index >= chances.length) {
        throw new RangeError(`The path ${at} has the edge ${index}, out of the indices of the chances.`);
      }
    }
    return [...new Set(list)].sort((a, b) => a - b);
  });
  const factored = factor(lists, chances.length, maxSteps, interval);
  if (factored === undefined) return { kind: "budget", steps: maxSteps };
  const { low, high } = factoredValues(factored, chances, ring);
  if (factored.over) {
    return { kind: "interval", low: valueOf(ring, low, factored.root), high: valueOf(ring, high, factored.root), open: factored.open, steps: factored.steps };
  }
  return { kind: "exact", value: valueOf(ring, low, factored.root), importance: factoredImportance(factored, low, chances, ring), steps: factored.steps };
}

/**
 * This function gives the chance that the target gets a signal from the source. Each edge works or fails alone, with
 * its chance. The signal goes along a path of `hopCap` edges or fewer, with each edge of the path working. A path
 * goes through no node two times.
 *
 * - The value is exact in the arithmetic of `ring`. A Shannon expansion takes the edges in the order of their indices.
 *   It merges two states with the same paths left, so a graph with few shared edges gives a small expansion.
 * - The same edges in the same order give the same result, bit for bit, with any ring.
 * - Two equal nodes are one node, by the rule of `Map`. An edge from a node to the same node is in no path.
 * - When the source is the target, the one path has no edges, and the value is 1.
 * - A bad `hopCap` or `maxSteps` throws a `RangeError`. A chance out of the range from zero to one also throws a
 *   `RangeError`.
 * - The expansion is exponential in the worst case. `maxSteps` holds the work, and the result tells which part ended.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 */
export function twoTerminalReliability<Node, N>(
  edges: readonly ReliabilityEdge<Node, N>[],
  source: Node,
  target: Node,
  ring: OrderedRing<N>,
  options: ReliabilityOptions = {},
): TwoTerminalReliability<N> {
  const hopCap = options.hopCap ?? Number.POSITIVE_INFINITY;
  const maxSteps = options.maxSteps ?? 1_000_000;
  checkCount("hopCap", hopCap);
  checkCount("maxSteps", maxSteps);
  const chances = edges.map((edge) => edge.chance);
  checkChances(chances, ring);

  const search = findPaths(edges, source, target, hopCap, maxSteps);
  const paths = search.found.map((list) => ({ edges: list, chance: chanceOf(ring, chances, list) })).sort((a, b) => {
    const order = ring.compare(b.chance, a.chance);
    return order !== 0 ? order : compareLists(a.edges, b.edges);
  });
  const best = paths[0]?.chance ?? ring.zero;
  if (!search.complete) return { kind: "partial", best, paths, steps: search.steps };

  let fail = ring.one;
  for (const path of paths) fail = ring.mul(fail, ring.sub(ring.one, path.chance));
  const noisyOr = ring.sub(ring.one, fail);

  // Two different simple paths from the source to the target never hold the edges of each other, so the root keeps each path.
  const diagram = expand(
    paths.map((path) => path.edges),
    maxSteps - search.steps,
    true,
  );
  if (diagram === undefined) return { kind: "bounds", best, noisyOr, paths, steps: maxSteps };
  const { value, importance } = evaluate(diagram, chances, ring);
  return { kind: "exact", value, best, noisyOr, importance, paths, steps: search.steps + diagram.steps };
}

function checkCount(name: string, count: number): void {
  if (!(Number.isInteger(count) || count === Number.POSITIVE_INFINITY) || count < 0) {
    throw new RangeError(`The count ${name} is a whole number from 0, or Infinity, not ${count}.`);
  }
}

function checkChances<N>(chances: readonly N[], ring: OrderedRing<N>): void {
  for (const [index, chance] of chances.entries()) {
    if (!(ring.compare(ring.zero, chance) <= 0 && ring.compare(chance, ring.one) <= 0)) {
      throw new RangeError(`The chance of the edge ${index} is from zero to one of the ring.`);
    }
  }
}

/** The rule of `Map`: `NaN` equals `NaN`, and 0 equals -0. */
function same<T>(a: T, b: T): boolean {
  return a === b || (a !== a && b !== b);
}

function chanceOf<N>(ring: OrderedRing<N>, chances: readonly N[], list: readonly number[]): N {
  let chance = ring.one;
  for (const index of list) chance = ring.mul(chance, chances[index]!);
  return chance;
}

function compareLists(a: readonly number[], b: readonly number[]): number {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i += 1) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return a.length - b.length;
}

interface Search {
  readonly found: number[][];
  readonly steps: number;
  readonly complete: boolean;
}

// A depth-first search of the paths that go through no node two times, with an explicit stack, so a long path does not fill the call stack.
function findPaths<Node, N>(edges: readonly ReliabilityEdge<Node, N>[], source: Node, target: Node, hopCap: number, maxSteps: number): Search {
  if (same(source, target)) return { found: [[]], steps: 0, complete: true };
  const out = new Map<Node, number[]>();
  for (const [index, edge] of edges.entries()) {
    if (same(edge.from, edge.to)) continue;
    const list = out.get(edge.from);
    if (list === undefined) out.set(edge.from, [index]);
    else list.push(index);
  }
  const found: number[][] = [];
  const onPath = new Set<Node>([source]);
  const trail: number[] = [];
  const stack: { readonly node: Node; next: number }[] = [{ node: source, next: 0 }];
  let steps = 0;
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]!;
    const list = out.get(frame.node) ?? [];
    if (frame.next >= list.length || trail.length >= hopCap) {
      stack.pop();
      onPath.delete(frame.node);
      if (stack.length > 0) trail.pop();
      continue;
    }
    const index = list[frame.next]!;
    frame.next += 1;
    // Each edge that the search reads is a step, also an edge back to a node of the path.
    if (steps >= maxSteps) return { found, steps, complete: false };
    steps += 1;
    const to = edges[index]!.to;
    if (onPath.has(to)) continue;
    if (same(to, target)) {
      found.push([...trail, index]);
      continue;
    }
    if (trail.length + 1 >= hopCap) continue;
    onPath.add(to);
    trail.push(index);
    stack.push({ node: to, next: 0 });
  }
  return { found, steps, complete: true };
}

// The two ends of the expansion. A state with a working path is ONE, and a state with no path left is ZERO.
const ZERO = -1;
const ONE = -2;

/** One state of the expansion: the first edge of its paths, and the states when that edge works and when it fails. */
interface Branch {
  readonly edge: number;
  readonly up: number;
  readonly down: number;
}

interface Diagram {
  readonly root: number;
  readonly nodes: readonly Branch[];
  /** The count of the states and of the comparisons of two paths. */
  readonly steps: number;
}

/** A path of a state: the index of the path, and the position of its first edge that has no state yet. */
interface Member {
  readonly path: number;
  readonly at: number;
}

// The Shannon expansion. Each state holds the paths that can still work, with the edges that have no state yet.
// The edges of each path are in the order of their indices, so the next edge of the expansion is the first edge of a path.
// Each new state and each comparison of two paths is one step. When `minimal` is true, no path of the root holds another.
function expand(paths: readonly (readonly number[])[], budget: number, minimal: boolean): Diagram | undefined {
  // A fixed order of the paths makes the order of the comparisons, and thus the steps, the same for each order of the input.
  const sorted = paths.map((edges) => [...edges].sort((a, b) => a - b)).sort(compareLists);
  // Equal rests of two paths get one id. The ids make the key of a state short.
  const ids = new Map<string, number>();
  const rest = sorted.map((edges) => {
    const list = new Array<number>(edges.length + 1);
    list[edges.length] = 0;
    for (let at = edges.length - 1; at >= 0; at -= 1) {
      const key = `${edges[at]!}/${list[at + 1]!}`;
      let id = ids.get(key);
      if (id === undefined) {
        id = ids.size + 1;
        ids.set(key, id);
      }
      list[at] = id;
    }
    return list;
  });
  const first = (member: Member): number => sorted[member.path]![member.at]!;
  const restId = (member: Member): number => rest[member.path]![member.at]!;

  // The edges of the rest of `small` are each in the rest of `large`.
  const within = (small: Member, large: Member): boolean => {
    const a = sorted[small.path]!;
    const b = sorted[large.path]!;
    let j = large.at;
    for (let i = small.at; i < a.length; i += 1) {
      while (j < b.length && b[j]! < a[i]!) j += 1;
      if (j >= b.length || b[j] !== a[i]) return false;
      j += 1;
    }
    return true;
  };

  const states: Member[][] = [];
  const memo = new Map<string, number>();
  let steps = 0;
  let over = false;
  const step = (): boolean => {
    steps += 1;
    if (steps > budget) over = true;
    return over;
  };
  const intern = (members: readonly Member[], absorb: boolean): number => {
    if (members.length === 0) return ZERO;
    if (members.some((member) => member.at === sorted[member.path]!.length)) return ONE;
    const unique = new Map<number, Member>();
    for (const member of members) if (!unique.has(restId(member))) unique.set(restId(member), member);
    // A path whose rest holds the rest of another path adds nothing, so the state drops it.
    const list = [...unique.values()];
    const kept: Member[] = [];
    for (const member of list) {
      let held = false;
      for (const other of absorb ? list : []) {
        if (other === member) continue;
        if (step()) return ZERO;
        if (within(other, member)) {
          held = true;
          break;
        }
      }
      if (!held) kept.push(member);
    }
    kept.sort((a, b) => restId(a) - restId(b));
    const key = kept.map(restId).join(",");
    const known = memo.get(key);
    if (known !== undefined) return known;
    if (step()) return ZERO;
    memo.set(key, states.length);
    states.push(kept);
    return states.length - 1;
  };

  const root = intern(
    sorted.map((_, path) => ({ path, at: 0 })),
    !minimal,
  );
  const nodes: Branch[] = [];
  for (let index = 0; index < states.length && !over; index += 1) {
    const members = states[index]!;
    let edge = Number.POSITIVE_INFINITY;
    for (const member of members) edge = Math.min(edge, first(member));
    const up = intern(
      members.map((member) => (first(member) === edge ? { path: member.path, at: member.at + 1 } : member)),
      true,
    );
    const down = intern(
      members.filter((member) => first(member) !== edge),
      true,
    );
    nodes.push({ edge, up, down });
  }
  if (over) return undefined;
  return { root, nodes, steps };
}

// The value of each state, from the last edge to the first, then the chance to reach each state, from the first edge
// to the last. The importance of an edge is the sum over its states of the chance to reach the state, times the
// value when the edge works minus the value when it fails.
function evaluate<N>(diagram: Diagram, chances: readonly N[], ring: OrderedRing<N>): { value: N; importance: N[] } {
  const { root, nodes } = diagram;
  const order = nodes.map((_, index) => index).sort((a, b) => nodes[a]!.edge - nodes[b]!.edge || a - b);
  const values = new Array<N>(nodes.length);
  const valueOf = (ref: number): N => (ref === ZERO ? ring.zero : ref === ONE ? ring.one : values[ref]!);
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const index = order[i]!;
    const { edge, up, down } = nodes[index]!;
    const chance = chances[edge]!;
    values[index] = ring.add(ring.mul(chance, valueOf(up)), ring.mul(ring.sub(ring.one, chance), valueOf(down)));
  }
  const importance = chances.map(() => ring.zero);
  const reach = nodes.map(() => ring.zero);
  if (root >= 0) reach[root] = ring.one;
  for (const index of order) {
    const { edge, up, down } = nodes[index]!;
    const chance = chances[edge]!;
    const here = reach[index]!;
    if (up >= 0) reach[up] = ring.add(reach[up]!, ring.mul(here, chance));
    if (down >= 0) reach[down] = ring.add(reach[down]!, ring.mul(here, ring.sub(ring.one, chance)));
    importance[edge] = ring.add(importance[edge]!, ring.mul(here, ring.sub(valueOf(up), valueOf(down))));
  }
  return { value: valueOf(root), importance };
}

// The kinds of the nodes of a factoring. A node refers only to nodes before it, so one pass in the order of the ids
// gives each value.
const LEAF = 0; // The chance of the edge `index`.
const SERIES = 1; // The product of the values of the children.
const PARALLEL = 2; // One minus the product of one minus the values of the children.
const SPLIT = 3; // A Shannon expansion on the node `index` of a variable: the children are the values when it works and when it fails.
const OPEN = 4; // A subproblem after the budget, with its paths.

interface FactorNode {
  readonly kind: number;
  readonly index: number;
  readonly children: readonly number[];
  readonly paths?: readonly (readonly number[])[];
}

interface Factored {
  readonly root: number;
  readonly nodes: readonly FactorNode[];
  /** The node of each variable: an edge, or a series or parallel group of variables. The edges come first. */
  readonly variables: readonly number[];
  readonly edges: number;
  readonly steps: number;
  readonly open: number;
  /** True when the factoring passed its budget. */
  readonly over: boolean;
}

type PathList = readonly (readonly number[])[];

/** One step of the factoring of a subproblem: how its value comes from the values of smaller subproblems. */
interface Plan {
  /**
   * `series`: the product of the variables and the children. `parallel`: the children in parallel. `same`: the one
   * child. `split`: a Shannon expansion on the variable, with the children when it works and when it fails.
   */
  readonly kind: "series" | "parallel" | "same" | "split";
  readonly variables: readonly number[];
  readonly children: readonly PathList[];
}

interface Frame {
  readonly paths: PathList;
  readonly key: string;
  plan: Plan | undefined;
  readonly results: number[];
}

const BUDGET = Symbol("budget");

// The paths of a subproblem in their normal form: each path sorted (the caller sorts it), the paths sorted, and no
// path two times.
function normal(paths: (readonly number[])[]): (readonly number[])[] {
  paths.sort(compareLists);
  return paths.filter((path, at) => at === 0 || compareLists(paths[at - 1]!, path) !== 0);
}

// The sorted path `small` is in the sorted path `large`.
function inside(small: readonly number[], large: readonly number[]): boolean {
  let j = 0;
  for (const value of small) {
    while (j < large.length && large[j]! < value) j += 1;
    if (j >= large.length || large[j] !== value) return false;
    j += 1;
  }
  return true;
}

const keyOf = (paths: PathList): string => paths.map((path) => path.join(",")).join(";");

// For each variable of the paths, the positions of the paths that have it, in the order of the paths.
function occurrences(paths: PathList): Map<number, number[]> {
  const where = new Map<number, number[]>();
  paths.forEach((path, at) => {
    for (const variable of path) {
      const list = where.get(variable);
      if (list === undefined) where.set(variable, [at]);
      else list.push(at);
    }
  });
  return where;
}

// The variable of `path` in the fewest paths. A tie goes to the smallest variable.
function rarest(path: readonly number[], where: Map<number, number[]>): number {
  let best = path[0]!;
  for (const variable of path) if (where.get(variable)!.length < where.get(best)!.length) best = variable;
  return best;
}

// The factoring of a set of paths into a graph of nodes. Each subproblem is a set of paths in normal form. Its first
// step that changes the paths is its plan, and two equal subproblems are one node. An explicit stack holds the
// subproblems, so a deep factoring does not fill the call stack. Each subproblem and each comparison of two paths is
// one step. Past the budget, the result is undefined, or with `interval`, each new subproblem is open.
function factor(lists: number[][], edges: number, budget: number, interval: boolean): Factored | undefined {
  const nodes: FactorNode[] = [];
  const variables: number[] = [];
  const groups = new Map<string, number>();
  const memo = new Map<string, number>();
  let steps = 0;
  let open = 0;
  let over = false;
  // A step takes one unit of the budget. Past the budget, it ends the factoring, or with `interval`, it gives false.
  const take = (): boolean => {
    if (over) return false;
    if (steps >= budget) {
      over = true;
      if (!interval) throw BUDGET;
      return false;
    }
    steps += 1;
    return true;
  };
  const add = (node: FactorNode): number => nodes.push(node) - 1;
  const nodeOf = (variable: number): number => {
    let node = variables[variable];
    if (node === undefined) {
      node = add({ kind: LEAF, index: variable, children: [] });
      variables[variable] = node;
    }
    return node;
  };
  // One variable for a series or parallel group of variables. The same group gives the same variable in each subproblem.
  const group = (kind: number, members: number[]): number => {
    members.sort((a, b) => a - b);
    const key = `${kind}:${members.join(",")}`;
    let variable = groups.get(key);
    if (variable === undefined) {
      variable = edges + groups.size;
      groups.set(key, variable);
      variables[variable] = add({ kind, index: -1, children: members.map(nodeOf) });
    }
    return variable;
  };
  const series = (children: number[]): number => {
    if (children.includes(ZERO)) return ZERO;
    const kept = children.filter((child) => child !== ONE);
    return kept.length === 0 ? ONE : kept.length === 1 ? kept[0]! : add({ kind: SERIES, index: -1, children: kept });
  };
  const parallel = (children: number[]): number => {
    if (children.includes(ONE)) return ONE;
    const kept = children.filter((child) => child !== ZERO);
    return kept.length === 0 ? ZERO : kept.length === 1 ? kept[0]! : add({ kind: PARALLEL, index: -1, children: kept });
  };

  // The paths of `large` that hold no other path of `small`. Each path of `small` is under its rarest variable, so a
  // path of `large` meets only the paths of `small` that can be in it. Each comparison is a step.
  const unheld = (small: PathList, large: PathList, where: Map<number, number[]>): (readonly number[])[] => {
    const under = new Map<number, (readonly number[])[]>();
    for (const path of small) {
      const key = rarest(path, where);
      const list = under.get(key);
      if (list === undefined) under.set(key, [path]);
      else list.push(path);
    }
    return large.filter((path) => {
      for (const variable of path) {
        for (const other of under.get(variable) ?? []) {
          // A path of the same length is the same path or not in it. The normal form drops a second copy.
          if (other.length >= path.length) continue;
          if (!take()) return true;
          if (inside(other, path)) return false;
        }
      }
      return true;
    });
  };

  // The search of the graph of the pairs of variables in no path together keeps a list of the variables not yet
  // found, so its work is the count of the pairs in a path together.
  const mark: number[] = [];
  let stamp = 0;
  const productSplit = (paths: PathList, keys: readonly number[], where: Map<number, number[]>): PathList[] | undefined => {
    const components: number[][] = [];
    let left = [...keys];
    while (left.length > 0) {
      const component = [left[0]!];
      const queue = [left[0]!];
      left = left.slice(1);
      while (queue.length > 0 && left.length > 0) {
        const variable = queue.pop()!;
        stamp += 1;
        for (const at of where.get(variable)!) for (const other of paths[at]!) mark[other] = stamp;
        const kept: number[] = [];
        for (const other of left) {
          if (mark[other] === stamp) kept.push(other);
          else {
            component.push(other);
            queue.push(other);
          }
        }
        left = kept;
      }
      components.push(component);
    }
    if (components.length < 2) return undefined;
    for (const component of components) {
      const part = new Set(component);
      const a = new Set<string>();
      const b = new Set<string>();
      for (const path of paths) {
        a.add(path.filter((variable) => part.has(variable)).join(","));
        b.add(path.filter((variable) => !part.has(variable)).join(","));
      }
      if (a.size * b.size !== paths.length) continue;
      return [
        normal(paths.map((path) => path.filter((variable) => part.has(variable)))),
        normal(paths.map((path) => path.filter((variable) => !part.has(variable)))),
      ];
    }
    return undefined;
  };

  const plan = (paths: PathList): Plan => {
    const where = occurrences(paths);
    const keys = [...where.keys()].sort((a, b) => a - b);
    // 1. A variable in each path is a factor.
    const common = keys.filter((variable) => where.get(variable)!.length === paths.length);
    if (common.length > 0) {
      const drop = new Set(common);
      const rest = paths.map((path) => path.filter((variable) => !drop.has(variable)));
      return { kind: "series", variables: common, children: rest.some((path) => path.length === 0) ? [] : [normal(rest)] };
    }
    // 2. Variables in the same paths are one variable in series.
    const bySet = new Map<string, number[]>();
    for (const variable of keys) {
      const key = where.get(variable)!.join(",");
      const list = bySet.get(key);
      if (list === undefined) bySet.set(key, [variable]);
      else list.push(variable);
    }
    const rename = new Map<number, number>();
    for (const members of bySet.values()) {
      if (members.length < 2) continue;
      const variable = group(SERIES, [...members]);
      for (const member of members) rename.set(member, variable);
    }
    if (rename.size > 0) {
      const next = paths.map((path) => [...new Set(path.map((variable) => rename.get(variable) ?? variable))].sort((a, b) => a - b));
      return { kind: "same", variables: [], children: [normal(next)] };
    }
    // 3. Paths that are equal but for one variable of their own are one path, with those variables in parallel.
    const byRest = new Map<string, { readonly rest: number[]; readonly own: number[]; readonly at: number[] }>();
    paths.forEach((path, at) => {
      const own = path.filter((variable) => where.get(variable)!.length === 1);
      if (own.length !== 1) return;
      const rest = path.filter((variable) => variable !== own[0]);
      const key = rest.join(",");
      const entry = byRest.get(key);
      if (entry === undefined) byRest.set(key, { rest, own: [own[0]!], at: [at] });
      else {
        entry.own.push(own[0]!);
        entry.at.push(at);
      }
    });
    const merged = [...byRest.values()].filter((entry) => entry.at.length > 1);
    if (merged.length > 0) {
      const gone = new Set(merged.flatMap((entry) => entry.at));
      const next = paths.filter((_, at) => !gone.has(at));
      for (const entry of merged) next.push([...entry.rest, group(PARALLEL, entry.own)].sort((a, b) => a - b));
      return { kind: "same", variables: [], children: [normal(next)] };
    }
    // 4. Groups of paths with no shared variable are in parallel.
    const parent = paths.map((_, at) => at);
    const find = (at: number): number => {
      let here = at;
      while (parent[here] !== here) {
        parent[here] = parent[parent[here]!]!;
        here = parent[here]!;
      }
      return here;
    };
    for (const list of where.values()) for (const at of list) parent[find(at)] = find(list[0]!);
    const parts = new Map<number, (readonly number[])[]>();
    paths.forEach((path, at) => {
      const key = find(at);
      const list = parts.get(key);
      if (list === undefined) parts.set(key, [path]);
      else list.push(path);
    });
    if (parts.size > 1) return { kind: "parallel", variables: [], children: [...parts.values()] };
    // 5. A product: the paths are each pair of a path of the variables of one part and a path of the other variables.
    // Two variables of different parts are in a path together, so a part is a union of the components of the graph of
    // the pairs of variables in no path together.
    const product = productSplit(paths, keys, where);
    if (product !== undefined) return { kind: "series", variables: [], children: product };
    // 6. A Shannon expansion on the variable of the most paths. A tie goes to the smallest variable.
    let pick = keys[0]!;
    for (const variable of keys) if (where.get(variable)!.length > where.get(pick)!.length) pick = variable;
    const shortened: (readonly number[])[] = [];
    const without: (readonly number[])[] = [];
    for (const path of paths) {
      if (path.includes(pick)) shortened.push(path.filter((variable) => variable !== pick));
      else without.push(path);
    }
    // When the variable works, a path that holds a shortened path adds nothing. No other path holds another.
    const up = shortened.some((path) => path.length === 0) ? [[]] : normal([...shortened, ...unheld(shortened, without, where)]);
    return { kind: "split", variables: [pick], children: [up, without] };
  };

  const combine = (step: Plan, results: number[]): number => {
    switch (step.kind) {
      case "series":
        return series([...step.variables.map(nodeOf), ...results]);
      case "parallel":
        return parallel(results);
      case "same":
        return results[0]!;
      case "split": {
        const [up, down] = results as [number, number];
        return up === down ? up : add({ kind: SPLIT, index: nodeOf(step.variables[0]!), children: [up, down] });
      }
    }
  };

  try {
    let start: PathList = normal(lists);
    // A path that holds another path adds nothing. Each plan keeps this, so only the root compares all its paths.
    if (start.length > 0 && start[0]!.length > 0) start = unheld(start, start, occurrences(start));
    const frame = (paths: PathList): Frame => ({ paths, key: keyOf(paths), plan: undefined, results: [] });
    const stack: Frame[] = [frame(start)];
    let root = ZERO;
    while (stack.length > 0) {
      const top = stack[stack.length - 1]!;
      let result: number | undefined;
      if (top.plan === undefined) {
        const { paths, key } = top;
        result = paths.length === 0 ? ZERO : paths[0]!.length === 0 ? ONE : memo.get(key);
        if (result === undefined) {
          if (take()) top.plan = plan(paths);
          else {
            result = add({ kind: OPEN, index: -1, children: [], paths });
            open += 1;
            memo.set(key, result);
          }
        }
      }
      if (result === undefined) {
        const step = top.plan!;
        if (top.results.length < step.children.length) {
          stack.push(frame(step.children[top.results.length]!));
          continue;
        }
        result = combine(step, top.results);
        memo.set(top.key, result);
      }
      stack.pop();
      if (stack.length === 0) root = result;
      else stack[stack.length - 1]!.results.push(result);
    }
    return { root, nodes, variables, edges, steps, open, over };
  } catch (error) {
    if (error === BUDGET) return undefined;
    throw error;
  }
}

const valueOf = <N>(ring: OrderedRing<N>, values: readonly N[], ref: number): N => (ref === ZERO ? ring.zero : ref === ONE ? ring.one : values[ref]!);

// The two ends of the value of each node, in the order of the ids. An open node gives the chance of its best path
// (low) and the noisy-or of its paths (high). The other nodes are sums and products with coefficients from zero to
// one, so they keep the order of the two ends. With no open node, the two ends are the same array: the value.
function factoredValues<N>(factored: Factored, chances: readonly N[], ring: OrderedRing<N>): { low: N[]; high: N[] } {
  const { nodes, variables, edges } = factored;
  const low = new Array<N>(nodes.length);
  const high = factored.open > 0 ? new Array<N>(nodes.length) : low;
  // A variable has the same value at both ends. An edge with no node yet has its chance.
  const chanceOfVariable = (variable: number): N => (variable < edges && variables[variable] === undefined ? chances[variable]! : low[variables[variable]!]!);
  const pass = (values: N[], end: "low" | "high"): void => {
    nodes.forEach((node, id) => {
      switch (node.kind) {
        case LEAF:
          values[id] = chances[node.index]!;
          break;
        case SERIES: {
          let product = ring.one;
          for (const child of node.children) product = ring.mul(product, values[child]!);
          values[id] = product;
          break;
        }
        case PARALLEL: {
          let fail = ring.one;
          for (const child of node.children) fail = ring.mul(fail, ring.sub(ring.one, values[child]!));
          values[id] = ring.sub(ring.one, fail);
          break;
        }
        case SPLIT: {
          const chance = values[node.index]!;
          const [up, down] = node.children as [number, number];
          values[id] = ring.add(ring.mul(chance, valueOf(ring, values, up)), ring.mul(ring.sub(ring.one, chance), valueOf(ring, values, down)));
          break;
        }
        default: {
          let best = ring.zero;
          let fail = ring.one;
          for (const path of node.paths!) {
            let chance = ring.one;
            for (const variable of path) chance = ring.mul(chance, chanceOfVariable(variable));
            if (ring.compare(chance, best) > 0) best = chance;
            fail = ring.mul(fail, ring.sub(ring.one, chance));
          }
          values[id] = end === "low" ? best : ring.sub(ring.one, fail);
        }
      }
    });
  };
  pass(low, "low");
  if (high !== low) pass(high, "high");
  return { low, high };
}

// The Birnbaum importance of each edge: the derivative of the value by the chance of the edge, because the value is
// linear in each chance. The pass goes from the root to the leaves, in the reverse order of the ids. A product gives
// to each child the product of the other children, from the products before and after the child, because the ring
// has no division.
function factoredImportance<N>(factored: Factored, values: readonly N[], chances: readonly N[], ring: OrderedRing<N>): N[] {
  const { root, nodes } = factored;
  const importance = chances.map(() => ring.zero);
  const weight = nodes.map(() => ring.zero);
  if (root >= 0) weight[root] = ring.one;
  const give = (child: number, amount: N): void => {
    if (child >= 0) weight[child] = ring.add(weight[child]!, amount);
  };
  const others = (id: number, factors: readonly N[]): void => {
    const after = new Array<N>(factors.length + 1);
    after[factors.length] = ring.one;
    for (let i = factors.length - 1; i >= 0; i -= 1) after[i] = ring.mul(factors[i]!, after[i + 1]!);
    let before = ring.one;
    nodes[id]!.children.forEach((child, i) => {
      give(child, ring.mul(weight[id]!, ring.mul(before, after[i + 1]!)));
      before = ring.mul(before, factors[i]!);
    });
  };
  for (let id = nodes.length - 1; id >= 0; id -= 1) {
    const here = weight[id]!;
    if (ring.compare(here, ring.zero) === 0) continue;
    const node = nodes[id]!;
    switch (node.kind) {
      case LEAF:
        importance[node.index] = ring.add(importance[node.index]!, here);
        break;
      case SERIES:
        others(id, node.children.map((child) => values[child]!));
        break;
      case PARALLEL:
        // The value is one minus the product of the failures, so the derivative by a child is the product of the other failures.
        others(
          id,
          node.children.map((child) => ring.sub(ring.one, values[child]!)),
        );
        break;
      default: {
        const chance = values[node.index]!;
        const [up, down] = node.children as [number, number];
        give(node.index, ring.mul(here, ring.sub(valueOf(ring, values, up), valueOf(ring, values, down))));
        give(up, ring.mul(here, chance));
        give(down, ring.mul(here, ring.sub(ring.one, chance)));
      }
    }
  }
  return importance;
}
