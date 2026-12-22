/**
 * This function throws a `RangeError` for a compact graph that is not good. The nodes go from `0` to `n - 1`, and the
 * edges of the node `v` go to the items of `targets` from `start[v]` up to `start[v + 1]`.
 */
export function checkCompactGraph(n: number, start: ArrayLike<number>, targets: ArrayLike<number>): void {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`The count of the nodes is a whole number from 0, not ${n}.`);
  if (start.length < n + 1) throw new RangeError(`The array start has ${n + 1} items or more, not ${start.length}.`);
  for (let v = 0; v < n; v += 1) {
    const from = start[v]!;
    const to = start[v + 1]!;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < from || to > targets.length) {
      throw new RangeError(`The edges of the node ${v} go from ${from} up to ${to}, outside the ${targets.length} targets.`);
    }
    for (let e = from; e < to; e += 1) {
      const t = targets[e]!;
      if (!Number.isInteger(t) || t < 0 || t >= n) {
        throw new RangeError(`An edge of the node ${v} goes to ${t}, but the nodes go from 0 to ${n - 1}.`);
      }
    }
  }
}
