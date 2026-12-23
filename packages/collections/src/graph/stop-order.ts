/**
 * The order of the stops of a trip, with a window of time at each stop. This is the travelling salesman problem with
 * time windows. The function is exact for a small count of stops, and a local search with a lower bound for more.
 */

/** The window of time of a node. A visit begins at `open` or later, and ends at `close` or earlier. */
export interface StopWindow {
  /** The first time at which a visit can begin. An early arrival waits until this time. */
  readonly open: number;
  /** The last time at which a visit can end. It can be `Infinity`. */
  readonly close: number;
}

/** The input of `stopOrder`. Each time and each cost has the same unit, for example minutes. */
export interface StopOrderInput {
  /**
   * The cost of the travel from node `i` to node `j` is `cost[i][j]`: a finite number from 0, or `null` when there is
   * no way. The matrix is square. The function ignores the diagonal. The matrix can be asymmetric.
   */
  readonly cost: readonly (readonly (number | null)[])[];
  /** The node at which the trip starts. The default is 0. */
  readonly start?: number | undefined;
  /**
   * The end of the trip. `"start"` gives a round trip. A node index gives a fixed end. The default, `undefined`, ends
   * the trip at its last stop.
   */
  readonly end?: number | "start" | undefined;
  /** The nodes to visit. The default is each node except the start and the end. */
  readonly stops?: readonly number[] | undefined;
  /** The time of the visit at each stop, a finite number from 0. A missing value is 0. The function ignores the dwell of the start and of a fixed end. */
  readonly dwell?: readonly (number | undefined)[] | undefined;
  /**
   * The window of each node. A missing value has no limit. The trip arrives at a fixed end by the `close` of its
   * window. The function ignores the window of the start.
   */
  readonly windows?: readonly (StopWindow | null | undefined)[] | undefined;
  /** The time at which the trip leaves the start. The default is 0. */
  readonly startTime?: number | undefined;
}

/** The options of `stopOrder`. */
export interface StopOrderOptions {
  /**
   * The value to make smallest after the count of stops. `"finish"` is the time at the end, with the waits. `"drive"`
   * is the sum of the costs of the travel. The default is `"finish"`.
   */
  readonly objective?: "finish" | "drive" | undefined;
  /** The largest count of stops of the exact search, a whole number from 0 to 16. The default is 9. */
  readonly exactUpTo?: number | undefined;
  /** The largest count of passes of the local search, a whole number from 0. The default is 100. */
  readonly maxRounds?: number | undefined;
}

/** One node of a trip, with its times. */
export interface StopVisit {
  /** The index of the node in the cost matrix. */
  readonly node: number;
  /** The time of the arrival. For the start, it is the start time. */
  readonly arrive: number;
  /** The time at which the visit begins: the arrival, or the `open` of the window after a wait. */
  readonly begin: number;
  /** The time at which the trip leaves the node: `begin` plus the dwell. */
  readonly leave: number;
  /**
   * The largest delay of `begin` that keeps each later window. It can be `Infinity`. For the start, it is the
   * largest delay of the departure.
   */
  readonly slack: number;
}

/**
 * The result of `stopOrder`.
 *
 * - `exact`: no other order visits more stops, or the same count with a smaller objective.
 * - `local`: the result of a local search. `lowerBound` is a lower bound of the objective for the same stops.
 * - `none`: the search finds no order that arrives at the fixed end in time. For the exact search, no such order exists.
 */
export interface StopOrder {
  /** The kind of the result: `exact`, `local` or `none`. */
  readonly kind: "exact" | "local" | "none";
  /** The nodes of the trip in their order, from the start to the end. A round trip ends with the start again. */
  readonly visits: readonly StopVisit[];
  /** The stops that the trip does not visit, because no order fits their windows. They are in ascending order. */
  readonly dropped: readonly number[];
  /** The time at the end of the trip: the arrival at a fixed end, or the departure from the last stop. */
  readonly finish: number;
  /** The sum of the costs of the travel. */
  readonly drive: number;
  /** The sum of the waits for the windows. */
  readonly wait: number;
  /** A lower bound of the objective for the visited stops. For the kind `exact`, it is the objective. */
  readonly lowerBound: number;
  /** The objective minus `lowerBound`. It is 0 for the kind `exact`. */
  readonly gap: number;
  /** The count of labels of the exact search, or the count of evaluations of the local search. */
  readonly steps: number;
}

/** The largest value of the option `exactUpTo`. The exact search keeps a list of labels for each subset of the stops. */
export const STOP_ORDER_EXACT_LIMIT = 16;

// The checked input: the nodes, the costs with Infinity for no way, and the times.
interface Problem {
  readonly cost: readonly (readonly number[])[];
  readonly start: number;
  // The end node, or -1 for an open end.
  readonly end: number;
  readonly stops: readonly number[];
  readonly dwell: readonly number[];
  readonly open: readonly number[];
  readonly close: readonly number[];
  readonly startTime: number;
  readonly objective: "finish" | "drive";
}

// The value of one order of stops. A value with reaches false breaks no window of a stop, but it cannot arrive at the fixed end in time.
interface Value {
  readonly reaches: boolean;
  readonly count: number;
  readonly finish: number;
  readonly drive: number;
}

/**
 * This function gives the order of the stops of a trip that visits the most stops in their windows. For the same
 * count, it makes the objective smallest.
 *
 * - A visit begins at the arrival, or at the `open` of the window after a wait. It ends `dwell` later, by the `close`.
 * - A stop that no order fits goes to `dropped`. The function does not throw for a window.
 * - Up to `exactUpTo` stops, the search is exact. It keeps the labels of time and cost of each subset that are not dominated.
 * - Above `exactUpTo` stops, a local search starts from the insertion of each stop by its `close`. Then it moves
 *   segments and reverses them. Each node enters one time, so the cheapest entry of each node gives `lowerBound`.
 * - The same input gives the same result.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 *
 * @throws RangeError when the matrix is not square, a cost or a time is not valid, or a node index is not valid.
 */
export function stopOrder(input: StopOrderInput, options: StopOrderOptions = {}): StopOrder {
  const exactUpTo = options.exactUpTo ?? 9;
  if (!Number.isInteger(exactUpTo) || exactUpTo < 0 || exactUpTo > STOP_ORDER_EXACT_LIMIT) {
    throw new RangeError(`The count exactUpTo is a whole number from 0 to ${STOP_ORDER_EXACT_LIMIT}, not ${exactUpTo}.`);
  }
  const maxRounds = options.maxRounds ?? 100;
  if (!Number.isInteger(maxRounds) || maxRounds < 0) throw new RangeError(`The count maxRounds is a whole number from 0, not ${maxRounds}.`);
  const problem = checkInput(input, options.objective ?? "finish");
  if (problem.stops.length <= exactUpTo) return exactOrder(problem);
  return localOrder(problem, maxRounds);
}

/** This function checks the input, and gives the problem in arrays. */
function checkInput(input: StopOrderInput, objective: "finish" | "drive"): Problem {
  if (objective !== "finish" && objective !== "drive") throw new RangeError(`The objective is "finish" or "drive", not ${String(objective)}.`);
  const n = input.cost.length;
  if (n === 0) throw new RangeError("The cost matrix has no node.");
  const cost = input.cost.map((row, i) => {
    if (row.length !== n) throw new RangeError(`Row ${i} of the cost matrix has ${row.length} values, not ${n}.`);
    return row.map((value, j) => {
      if (i === j) return 0;
      if (value === null) return Number.POSITIVE_INFINITY;
      if (!Number.isFinite(value) || value < 0) throw new RangeError(`The cost from ${i} to ${j} is a finite number from 0 or null, not ${value}.`);
      return value;
    });
  });
  const node = (value: number, what: string): number => {
    if (!Number.isInteger(value) || value < 0 || value >= n) throw new RangeError(`The ${what} is a node index from 0 to ${n - 1}, not ${value}.`);
    return value;
  };
  const start = node(input.start ?? 0, "start");
  const end = input.end === undefined ? -1 : input.end === "start" ? start : node(input.end, "end");
  const stops = input.stops ?? [...cost.keys()].filter((i) => i !== start && i !== end);
  const seen = new Set<number>();
  for (const stop of stops) {
    node(stop, "stop");
    if (stop === start || stop === end) throw new RangeError(`The stop ${stop} is the start or the end of the trip.`);
    if (seen.has(stop)) throw new RangeError(`The stop ${stop} comes two times.`);
    seen.add(stop);
  }
  const dwell = cost.map((_, i) => {
    const value = input.dwell?.[i] ?? 0;
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`The dwell of node ${i} is a finite number from 0, not ${value}.`);
    return value;
  });
  const open: number[] = [];
  const close: number[] = [];
  for (let i = 0; i < n; i++) {
    const window = i === start ? undefined : input.windows?.[i];
    const from = window?.open ?? Number.NEGATIVE_INFINITY;
    const to = window?.close ?? Number.POSITIVE_INFINITY;
    if (window !== undefined && window !== null && (!Number.isFinite(from) || Number.isNaN(to) || to < from)) {
      throw new RangeError(`The window of node ${i} has a finite open and a close from the open, not ${from} to ${to}.`);
    }
    open.push(from);
    close.push(to);
  }
  const startTime = input.startTime ?? 0;
  if (!Number.isFinite(startTime)) throw new RangeError(`The start time is a finite number, not ${startTime}.`);
  return { cost, start, end, stops, dwell, open, close, startTime, objective };
}

/** This function gives the begin of a visit of `node` after an arrival, or `undefined` when the visit cannot end by the close. */
function beginAt(problem: Problem, node: number, arrive: number): number | undefined {
  if (!Number.isFinite(arrive)) return undefined;
  const begin = Math.max(arrive, problem.open[node]!);
  return begin + problem.dwell[node]! <= problem.close[node]! ? begin : undefined;
}

/** This function gives the arrival at the fixed end from `from` at the time `leave`. It gives `undefined` when it is too late or there is no way. */
function arriveEnd(problem: Problem, from: number, leave: number): number | undefined {
  const arrive = leave + problem.cost[from]![problem.end]!;
  return Number.isFinite(arrive) && arrive <= problem.close[problem.end]! ? arrive : undefined;
}

/** This function tells if the value `a` is better than `b`: an arrival at the end, more stops, then the objective, then the other value. */
function better(problem: Problem, a: Value, b: Value): boolean {
  if (a.reaches !== b.reaches) return a.reaches;
  if (a.count !== b.count) return a.count > b.count;
  const [first, second] = problem.objective === "finish" ? (["finish", "drive"] as const) : (["drive", "finish"] as const);
  if (a[first] !== b[first]) return a[first] < b[first];
  return a[second] < b[second];
}

/** This function gives the value of an order of stops, or `undefined` when the window of a stop breaks. */
function evaluate(problem: Problem, order: readonly number[]): Value | undefined {
  let at = problem.start;
  let time = problem.startTime;
  let drive = 0;
  for (const stop of order) {
    const travel = problem.cost[at]![stop]!;
    const begin = beginAt(problem, stop, time + travel);
    if (begin === undefined) return undefined;
    drive += travel;
    time = begin + problem.dwell[stop]!;
    at = stop;
  }
  if (problem.end === -1) return { reaches: true, count: order.length, finish: time, drive };
  const arrive = arriveEnd(problem, at, time);
  if (arrive === undefined) return { reaches: false, count: order.length, finish: time, drive };
  return { reaches: true, count: order.length, finish: arrive, drive: drive + problem.cost[at]![problem.end]! };
}

// A label of the exact search: a path that ends at a stop, with its departure time and its cost.
interface Label {
  readonly leave: number;
  readonly drive: number;
  // The position of the last stop in the list of stops.
  readonly last: number;
  readonly previous: Label | undefined;
}

/** This function gives the exact order: a search over the subsets of the stops, with labels that are not dominated. */
function exactOrder(problem: Problem): StopOrder {
  const { stops } = problem;
  const k = stops.length;
  // labels[mask * k + last]: the labels of the paths that visit the stops of mask and end at the stop last
  const labels: (Label[] | undefined)[] = new Array<Label[] | undefined>((1 << k) * k);
  let steps = 0;
  const add = (mask: number, label: Label): void => {
    const slot = mask * k + label.last;
    const list = labels[slot] ?? [];
    if (list.some((other) => other.leave <= label.leave && other.drive <= label.drive)) return;
    labels[slot] = [...list.filter((other) => !(label.leave <= other.leave && label.drive <= other.drive)), label];
    steps++;
  };
  const extend = (mask: number, from: number, leave: number, drive: number, previous: Label | undefined): void => {
    for (let next = 0; next < k; next++) {
      if ((mask & (1 << next)) !== 0) continue;
      const travel = problem.cost[from]![stops[next]!]!;
      const begin = beginAt(problem, stops[next]!, leave + travel);
      if (begin === undefined) continue;
      add(mask | (1 << next), { leave: begin + problem.dwell[stops[next]!]!, drive: drive + travel, last: next, previous });
    }
  };
  extend(0, problem.start, problem.startTime, 0, undefined);
  // Each superset has a larger mask, so the loop extends each subset after each of its paths is known
  for (let mask = 1; mask < 1 << k; mask++) {
    for (let last = 0; last < k; last++) {
      for (const label of labels[mask * k + last] ?? []) extend(mask, stops[last]!, label.leave, label.drive, label);
    }
  }
  let best: { value: Value; label: Label | undefined } | undefined;
  const offer = (value: Value | undefined, label: Label | undefined): void => {
    if (value !== undefined && (best === undefined || better(problem, value, best.value))) best = { value, label };
  };
  offer(finishPath(problem, problem.start, problem.startTime, 0, 0), undefined);
  for (let mask = 1; mask < 1 << k; mask++) {
    const count = popCount(mask);
    for (let last = 0; last < k; last++) {
      for (const label of labels[mask * k + last] ?? []) offer(finishPath(problem, stops[last]!, label.leave, label.drive, count), label);
    }
  }
  if (best === undefined) return noneResult(problem, steps);
  const order: number[] = [];
  for (let label = best.label; label !== undefined; label = label.previous) order.push(stops[label.last]!);
  order.reverse();
  const objective = problem.objective === "finish" ? best.value.finish : best.value.drive;
  return result(problem, "exact", order, objective, steps);
}

/** This function gives the value of a path that ends at `at`, after the trip goes to its end. It gives `undefined` when it is too late. */
function finishPath(problem: Problem, at: number, leave: number, drive: number, count: number): Value | undefined {
  if (problem.end === -1) return { reaches: true, count, finish: leave, drive };
  const arrive = arriveEnd(problem, at, leave);
  return arrive === undefined ? undefined : { reaches: true, count, finish: arrive, drive: drive + problem.cost[at]![problem.end]! };
}

/** This function gives the count of the bits of a mask. */
function popCount(mask: number): number {
  let count = 0;
  for (let rest = mask; rest !== 0; rest &= rest - 1) count++;
  return count;
}

/** This function gives the order of a local search: an insertion by the close of each stop, then moves of segments. */
function localOrder(problem: Problem, maxRounds: number): StopOrder {
  let steps = 0;
  const value = (order: readonly number[]): Value | undefined => {
    steps++;
    return evaluate(problem, order);
  };
  // The best insertion of a stop, or undefined when no position fits its window
  const insert = (order: readonly number[], stop: number): { order: number[]; value: Value } | undefined => {
    let found: { order: number[]; value: Value } | undefined;
    for (let at = 0; at <= order.length; at++) {
      const next = [...order.slice(0, at), stop, ...order.slice(at)];
      const v = value(next);
      if (v !== undefined && (found === undefined || better(problem, v, found.value))) found = { order: next, value: v };
    }
    return found;
  };
  const byClose = [...problem.stops].sort((a, b) => problem.close[a]! - problem.close[b]! || a - b);
  let order: number[] = [];
  let current = value(order)!;
  for (const stop of byClose) {
    const found = insert(order, stop);
    if (found !== undefined && better(problem, found.value, current)) ({ order, value: current } = found);
  }
  for (let round = 0; round < maxRounds; round++) {
    let improved = false;
    const accept = (next: number[]): void => {
      const v = value(next);
      if (v !== undefined && better(problem, v, current)) {
        order = next;
        current = v;
        improved = true;
      }
    };
    // A stop out of the order goes in when a position fits it
    for (const stop of byClose) {
      if (order.includes(stop)) continue;
      const found = insert(order, stop);
      if (found !== undefined && better(problem, found.value, current)) {
        ({ order, value: current } = found);
        improved = true;
      }
    }
    // Move a segment of 1 to 3 stops to another position
    for (let length = 1; length <= 3; length++) {
      for (let from = 0; from + length <= order.length; from++) {
        const segment = order.slice(from, from + length);
        const rest = [...order.slice(0, from), ...order.slice(from + length)];
        for (let to = 0; to <= rest.length; to++) {
          if (to === from) continue;
          accept([...rest.slice(0, to), ...segment, ...rest.slice(to)]);
        }
      }
    }
    // Reverse a segment (2-opt)
    for (let i = 0; i + 1 < order.length; i++) {
      for (let j = i + 1; j < order.length; j++) accept([...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)]);
    }
    if (!improved) break;
  }
  if (!current.reaches) return noneResult(problem, steps);
  const objective = problem.objective === "finish" ? current.finish : current.drive;
  return result(problem, "local", order, objective, steps);
}

/** This function gives the result of the kind `none`: each stop is dropped. */
function noneResult(problem: Problem, steps: number): StopOrder {
  return { kind: "none", visits: [], dropped: [...problem.stops].sort((a, b) => a - b), finish: 0, drive: 0, wait: 0, lowerBound: 0, gap: 0, steps };
}

/**
 * This function gives a lower bound of the drive of each trip that visits the stops of `order`. Each stop and a fixed end
 * have one entry, from the start or from a visited stop. Thus the cheapest such entry of each node is a lower bound.
 */
function driveBound(problem: Problem, order: readonly number[]): number {
  const sources = [problem.start, ...order];
  const entry = (node: number): number => {
    const costs = sources.filter((source) => source !== node).map((source) => problem.cost[source]![node]!);
    // A round trip with no stop enters its end from the start itself, at the cost 0
    return costs.length === 0 ? 0 : Math.min(...costs);
  };
  const entered = problem.end === -1 ? order : [...order, problem.end];
  return entered.reduce((sum, node) => sum + entry(node), 0);
}

/** This function gives the result of an order: the times of each node, the slack of each visit and the bound. */
function result(problem: Problem, kind: "exact" | "local", order: readonly number[], objective: number, steps: number): StopOrder {
  const nodes = problem.end === -1 ? [problem.start, ...order] : [problem.start, ...order, problem.end];
  const times: { node: number; arrive: number; begin: number; leave: number }[] = [];
  let time = problem.startTime;
  let drive = 0;
  let wait = 0;
  for (const [index, node] of nodes.entries()) {
    if (index === 0) {
      times.push({ node, arrive: time, begin: time, leave: time });
      continue;
    }
    const travel = problem.cost[nodes[index - 1]!]![node]!;
    drive += travel;
    const arrive = time + travel;
    const isEnd = problem.end !== -1 && index === nodes.length - 1;
    const begin = isEnd ? arrive : Math.max(arrive, problem.open[node]!);
    const leave = isEnd ? arrive : begin + problem.dwell[node]!;
    wait += begin - arrive;
    times.push({ node, arrive, begin, leave });
    time = leave;
  }
  // The latest begin of each node, from the end of the trip back to its start
  const latest: number[] = new Array<number>(nodes.length);
  for (let index = nodes.length - 1; index >= 0; index--) {
    const node = nodes[index]!;
    const isEnd = problem.end !== -1 && index === nodes.length - 1;
    const byNext = index === nodes.length - 1 ? Number.POSITIVE_INFINITY : latest[index + 1]! - problem.cost[node]![nodes[index + 1]!]!;
    if (index === 0) latest[index] = byNext;
    else if (isEnd) latest[index] = problem.close[node]!;
    else latest[index] = Math.min(problem.close[node]!, byNext) - problem.dwell[node]!;
  }
  const visits = times.map((visit, index) => ({ ...visit, slack: latest[index]! - visit.begin }));
  const visited = new Set(order);
  const dropped = problem.stops.filter((stop) => !visited.has(stop)).sort((a, b) => a - b);
  const finish = times[times.length - 1]!.leave;
  const dwell = order.reduce((sum, stop) => sum + problem.dwell[stop]!, 0);
  const bound = driveBound(problem, order);
  const lowerBound = kind === "exact" ? objective : problem.objective === "drive" ? bound : problem.startTime + bound + dwell;
  return { kind, visits, dropped, finish, drive, wait, lowerBound, gap: objective - lowerBound, steps };
}
