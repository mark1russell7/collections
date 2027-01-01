/**
 * The speed gate of the operations of a table, at 100,000 rows. Each operation has a native form: the loop that a caller
 * writes by hand. The gate compares the two times in one process, so the speed of the computer does not count. It finds
 * work that no callback and no read of a row shows, for example a scan of the groups at each row.
 *
 * The gate finds a cost of a larger law, and not a slow step of a few times. A smaller limit needs the noise of the CI
 * computers, from recorded runs. The growth bench reads the law of each operation from more sizes.
 */

import { timeRounds } from "@mark1russell7/rigor-bench";
import { median } from "@mark1russell7/rigor-statistics";
import { describe, expect, it } from "vitest";
import { countMonoid } from "../src/structure/count.js";
import { groupRows, groupTotals, joinRows, projectRows, selectRows, sortRows } from "../src/structure/rows.js";

const SIZE = 100_000;
const ROUNDS = 4;

/** The time limit of one test in milliseconds. The coverage run makes each form some times slower. */
const TIMEOUT = 60_000;

/**
 * The largest time of an operation, in times of its native form. On 2027-01-01 each operation took at most 3 times, also in a coverage run.
 * The limit leaves room for a busy computer, and a cost that grows with the square of the rows is far above it.
 */
const LIMIT = 10;

interface Row {
  readonly id: number;
  readonly half: number;
  readonly size: number;
}

/** The rows have a mixed order. Each `id` occurs one time, and each `half` two times, so a table has many keys. */
const tableOf = (size: number): readonly Row[] => Array.from({ length: size }, (_, at) => (at * 7_919) % size).map((id) => ({ id, half: id >> 1, size: id % 7 }));

type Pass = (rows: readonly Row[]) => { readonly length: number } | { readonly size: number };

const half = (row: Row): number => row.half;
const bySize = (a: number, b: number): number => a - b;
const pairOf = (row: Row): string => `${row.half},${row.size}`;

const pick = (row: Row, fields: readonly (keyof Row)[]): Partial<Row> => {
  const kept: { -readonly [F in keyof Row]?: number } = {};
  for (const field of fields) kept[field] = row[field];
  return kept;
};

/** Each operation with its native form. */
const OPERATIONS: Readonly<Record<string, readonly [operation: Pass, native: Pass]>> = {
  select: [(rows) => selectRows(rows, ({ size }) => size > 3), (rows) => rows.filter(({ size }) => size > 3)],
  project: [(rows) => projectRows(rows, ["id", "size"]), (rows) => rows.map((row) => pick(row, ["id", "size"]))],
  join: [
    (rows) => joinRows(rows, rows, { left: half, right: half }, (left, right) => [left, right]),
    (rows) => {
      const groups = Map.groupBy(rows, half);
      return rows.flatMap((left) => groups.get(left.half)!.map((right) => [left, right]));
    },
  ],
  group: [(rows) => groupRows(rows, half), (rows) => Map.groupBy(rows, half)],
  total: [
    (rows) => groupTotals(rows, (row) => [row.half, row.size], countMonoid, ({ size }) => size),
    (rows) => {
      const totals = new Map<string, number>();
      for (const row of rows) {
        const key = pairOf(row);
        totals.set(key, (totals.get(key) ?? 0) + row.size);
      }
      return totals;
    },
  ],
  sort: [(rows) => sortRows(rows, { key: ({ id }) => id, compare: bySize }), (rows) => [...rows].sort((a, b) => bySize(a.id, b.id))],
};

const countOf = (made: ReturnType<Pass>): number => ("size" in made ? made.size : made.length);

/**
 * This function gives the median, over the rounds, of the time of an operation divided by the time of its native form.
 * `timeRounds` warms the two forms and turns their order at each round. A batch has one call when `targetMs` is small.
 */
const ratioOf = (name: string, operation: Pass, native: Pass, rows: readonly Row[], rounds: number): number => {
  const arms = { a: () => countOf(native(rows)), b: () => countOf(operation(rows)) };
  const { records } = timeRounds(arms, { case: name, rounds, targetMs: 0.001, warmMs: 100 });
  return median(records.map(({ a, b }) => b / a));
};

describe("the speed gate of a table of 100,000 rows", () => {
  const rows = tableOf(SIZE);
  it.each(Object.entries(OPERATIONS))("%s takes at most 10 times the time of its native form", (name, [operation, native]) => {
    expect(ratioOf(name, operation, native, rows, ROUNDS)).toBeLessThan(LIMIT);
  }, TIMEOUT);
});

describe("the speed gate fails for a cost that grows with the square of the rows", () => {
  /** This function groups with a list of the groups, and each row scans the list. No callback and no read of a row shows the scan. */
  const scanGroups = (rows: readonly Row[]): { readonly key: number; readonly rows: Row[] }[] => {
    const groups: { readonly key: number; readonly rows: Row[] }[] = [];
    for (const row of rows) {
      const own = half(row);
      const group = groups.find(({ key }) => key === own);
      if (group === undefined) groups.push({ key: own, rows: [row] });
      else group.rows.push(row);
    }
    return groups;
  };

  const FAULTS: Readonly<Record<string, Pass>> = {
    select: (rows) => rows.filter((row) => rows.includes(row) && row.size > 3),
    project: (rows) => rows.reduce<readonly object[]>((kept, { id, size }) => [...kept, { id, size }], []),
    join: (rows) => {
      const groups = scanGroups(rows);
      return rows.flatMap((left) => groups.find(({ key }) => key === left.half)!.rows.map((right) => [left, right]));
    },
    group: scanGroups,
    total: (rows) => scanGroups(rows).map(({ key, rows: own }) => [key, own.reduce((sum, { size }) => sum + size, 0)]),
    sort: (rows) => rows.reduce<Row[]>((sorted, row) => (sorted.splice(sorted.findLastIndex(({ id }) => id < row.id) + 1, 0, row), sorted), []),
  };

  // A tenth of the rows is enough to show most faults, and it keeps the test short. The text of each key makes the native
  // total slow, so its fault needs more rows.
  const few = tableOf(SIZE / 10);
  const more = tableOf(SIZE * 0.3);
  it.each(Object.entries(OPERATIONS))("%s", (name, [, native]) => {
    expect(ratioOf(name, FAULTS[name]!, native, name === "total" ? more : few, 2)).toBeGreaterThan(LIMIT);
  }, TIMEOUT);
});
