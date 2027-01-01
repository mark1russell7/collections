import * as fc from "fast-check";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  countMonoid,
  foldMap,
  type GroupTotal,
  groupRows,
  groupTotals,
  type JoinKind,
  joinRows,
  listMonoid,
  type Monoid,
  projectRows,
  type RowKey,
  selectRows,
  sortRows,
} from "./index.js";

const OPTIONS = { seed: 0x7ab1e, numRuns: 300 };

/** A row of a test. `id` is different for each row, so a law sees the place of each one. */
interface Row {
  readonly id: number;
  readonly key: RowKey;
  readonly size: number | null;
}

/** The cells that are easy to confuse: a number and its text, the texts of a list, and each kind of a missing value. */
const cells = fc.constantFrom<string | number | bigint | boolean | null | undefined>("", "1", 1, 1n, "true", true, null, "null", undefined, NaN, "NaN", 0, -0, "[", '["1"]', '["1","1"]', '[["number","1"]]');
const keys: fc.Arbitrary<RowKey> = fc.oneof({ weight: 4, arbitrary: cells }, { weight: 1, arbitrary: fc.array(cells, { maxLength: 2 }) });
const tables = (of: fc.Arbitrary<RowKey> = keys): fc.Arbitrary<readonly Row[]> =>
  fc.array(fc.record({ key: of, size: fc.option(fc.integer({ min: -3, max: 3 })) }), { maxLength: 12 }).map((rows) => rows.map((row, id) => ({ id, ...row })));

/** The model of the equality of two keys: a list of one value is the value, and each value compares as in a native `Map`. */
const cellsOf = (key: RowKey): readonly unknown[] => (Array.isArray(key) ? key : [key]);
const sameKey = (a: RowKey, b: RowKey): boolean => {
  const [left, right] = [cellsOf(a), cellsOf(b)];
  return left.length === right.length && left.every((cell, at) => [cell].includes(right[at]));
};
const missing = (key: RowKey): boolean => cellsOf(key).some((cell) => cell === null || cell === undefined);

const keyOf = (row: Row): RowKey => row.key;
const ids = (rows: readonly Row[]): readonly number[] => rows.map(({ id }) => id);

describe("selectRows", () => {
  const odd = (row: Row): boolean => row.id % 2 === 1;
  const sized = (row: Row): boolean => row.size !== null;

  it("keeps the rows that pass, and two selects are one select with the two tests", async () => {
    await fc.assert(
      fc.property(tables(), (rows) => {
        expect(selectRows(rows, odd)).toEqual(rows.filter(odd));
        expect(selectRows(selectRows(rows, odd), sized)).toEqual(selectRows(rows, (row) => odd(row) && sized(row)));
      }),
      OPTIONS,
    );
  });

  it("gives the test the row only, reads any iterable, and keeps the type of a type guard", () => {
    const counts: number[] = [];
    selectRows(new Set([1, 2]), (...args: unknown[]) => counts.push(args.length) > 0);
    expect(counts).toEqual([1, 1]);
    const texts = selectRows([1, "a"] as const, (row) => typeof row === "string");
    expect(texts).toEqual(["a"]);
    expectTypeOf(texts).toEqualTypeOf<readonly "a"[]>();
  });
});

describe("projectRows", () => {
  it("keeps the named fields, and a project to fewer fields needs only the last project", async () => {
    await fc.assert(
      fc.property(tables(), (rows) => {
        expect(projectRows(rows, ["id", "size"])).toEqual(rows.map(({ id, size }) => ({ id, size })));
        expect(projectRows(projectRows(rows, ["id", "size"]), ["size"])).toEqual(projectRows(rows, ["size"]));
        const big = (row: Pick<Row, "size">): boolean => (row.size ?? 0) > 0;
        expect(projectRows(selectRows(rows, big), ["size"])).toEqual(selectRows(projectRows(rows, ["size"]), big));
      }),
      OPTIONS,
    );
  });

  it("keeps equal rows, leaves out a field that a row does not have, and makes an own key of `__proto__`", () => {
    const rows: readonly { readonly a?: number; readonly b: number }[] = [{ a: 1, b: 1 }, { a: 1, b: 2 }, { b: 3 }];
    expect(projectRows(rows, ["a"])).toStrictEqual([{ a: 1 }, { a: 1 }, {}]);
    const [row] = projectRows([JSON.parse('{"__proto__":"x","b":1}') as Record<string, unknown>], ["__proto__", "toString"]);
    expect(Object.entries(row!)).toEqual([["__proto__", "x"]]);
    expect(Object.getPrototypeOf(row)).toBe(Object.prototype);
  });
});

/** The model of a join: each pair of rows, in two loops. */
const model = (left: readonly Row[], right: readonly Row[], kind: JoinKind): readonly (readonly [number | undefined, number | undefined])[] => {
  const matches = (l: Row, r: Row): boolean => !missing(l.key) && !missing(r.key) && sameKey(l.key, r.key);
  const keeps = (...kinds: readonly JoinKind[]): boolean => kinds.includes(kind);
  return [
    ...left.flatMap((l): (readonly [number, number | undefined])[] => {
      const found = right.filter((r) => matches(l, r));
      return found.length === 0 && keeps("left", "full") ? [[l.id, undefined]] : found.map((r) => [l.id, r.id]);
    }),
    ...(keeps("right", "full") ? right.filter((r) => !left.some((l) => matches(l, r))).map((r) => [undefined, r.id] as const) : []),
  ];
};

describe("joinRows", () => {
  const on = { left: keyOf, right: keyOf };

  it.each<JoinKind>(["inner", "left", "right", "full"])("gives the pairs of two loops, in the same order: %s", async (kind) => {
    await fc.assert(
      fc.property(tables(), tables(), (left, right) => {
        expect(joinRows(left, right, { ...on, kind }, (l, r) => [l?.id, r?.id])).toEqual(model(left, right, kind));
      }),
      OPTIONS,
    );
  });

  it("is an inner join with no kind, and it reads any iterable one time", () => {
    const row = (id: number, key: RowKey): Row => ({ id, key, size: null });
    function* once(...rows: readonly Row[]): Generator<Row> {
      yield* rows;
    }
    expect(joinRows(once(row(1, "a"), row(2, "b")), once(row(3, "a"), row(4, "c")), on, (l, r) => [l.id, r.id])).toEqual([[1, 3]]);
  });

  it("gives the same pairs when the two sides change places", async () => {
    const sorted = (pairs: readonly (readonly [number, number])[]) => pairs.toSorted(([a, b], [c, d]) => a - c || b - d);
    await fc.assert(
      fc.property(tables(), tables(), (left, right) => {
        const turned = joinRows(right, left, on, (r, l) => [l.id, r.id] as const);
        expect(sorted(turned)).toEqual(joinRows(left, right, on, (l, r) => [l.id, r.id] as const));
      }),
      OPTIONS,
    );
  });

  it("is associative, in the order too", async () => {
    await fc.assert(
      fc.property(tables(), tables(), tables(), (a, b, c) => {
        const size = (row: Row): RowKey => row.size;
        const first = joinRows(joinRows(a, b, on, (x, y) => ({ x, y })), c, { left: ({ y }) => size(y), right: size }, ({ x, y }, z) => [x.id, y.id, z.id]);
        const second = joinRows(a, joinRows(b, c, { left: size, right: size }, (y, z) => ({ y, z })), { left: keyOf, right: ({ y }) => keyOf(y) }, (x, { y, z }) => [x.id, y.id, z.id]);
        expect(first).toEqual(second);
      }),
      OPTIONS,
    );
  });

  it("a select on one side goes before the join or after it", async () => {
    const odd = ({ id }: { readonly id: number }): boolean => id % 2 === 1;
    await fc.assert(
      fc.property(tables(), tables(), (left, right) => {
        const all = joinRows(left, right, on, (l, r) => [l, r] as const);
        expect(joinRows(selectRows(left, odd), right, on, (l, r) => [l, r] as const)).toEqual(selectRows(all, ([l]) => odd(l)));
        expect(joinRows(left, selectRows(right, odd), on, (l, r) => [l, r] as const)).toEqual(selectRows(all, ([, r]) => odd(r)));
      }),
      OPTIONS,
    );
  });

  it("gives each pair of rows for the key with no value", () => {
    const none = { left: () => [], right: () => [] };
    expect(joinRows([1, 2], ["a", "b"], none, (n, text) => `${n}${text}`)).toEqual(["1a", "1b", "2a", "2b"]);
  });

  it("has `undefined` in the type of a row that can be absent, and only there", () => {
    const sides = { left: (n: number) => n, right: (text: string) => text.length };
    joinRows([1], ["a"], sides, (l, r) => (expectTypeOf(l).toEqualTypeOf<number>(), expectTypeOf(r).toEqualTypeOf<string>()));
    joinRows([1], ["a"], { ...sides, kind: "left" }, (l, r) => (expectTypeOf(l).toEqualTypeOf<number>(), expectTypeOf(r).toEqualTypeOf<string | undefined>()));
    joinRows([1], ["a"], { ...sides, kind: "right" }, (l, r) => (expectTypeOf(l).toEqualTypeOf<number | undefined>(), expectTypeOf(r).toEqualTypeOf<string>()));
    joinRows([1], ["a"], { ...sides, kind: "full" }, (l, r) => (expectTypeOf(l).toEqualTypeOf<number | undefined>(), expectTypeOf(r).toEqualTypeOf<string | undefined>()));
    expect.assertions(0);
  });
});

describe("groupRows", () => {
  it("puts the rows with equal keys together, in the order of the first rows, and loses no row", async () => {
    await fc.assert(
      fc.property(tables(), (rows) => {
        const firsts = rows.filter((row, at) => !rows.slice(0, at).some((other) => sameKey(other.key, row.key)));
        expect(groupRows(rows, keyOf)).toEqual(firsts.map(({ key }) => ({ key, rows: rows.filter((row) => sameKey(row.key, key)) })));
      }),
      OPTIONS,
    );
  });

  it("keeps the type of a list of fields as a key", () => {
    const groups = groupRows([{ city: "Rome", year: 2026 }], ({ city, year }) => [city, year]);
    expect(groups).toEqual([{ key: ["Rome", 2026], rows: [{ city: "Rome", year: 2026 }] }]);
    expectTypeOf(groups[0]!.key).toEqualTypeOf<readonly [string, number]>();
  });
});

/** The law of the sum: the join of the totals of the groups is the total of all the rows. */
const totalIsJoin = <S>(group: typeof groupTotals, monoid: Monoid<S>, f: (row: Row) => S) =>
  fc.property(tables(), (rows) => {
    expect(foldMap(monoid, group(rows, keyOf, monoid, f), ({ total }) => total)).toEqual(foldMap(monoid, rows, f));
  });

describe("groupTotals", () => {
  const max: Monoid<number> = { empty: -Infinity, combine: (a, b) => Math.max(a, b) };
  const size = (row: Row): number => row.size ?? 0;
  const one = (row: Row): readonly number[] => [row.id];

  it("gives the fold of the rows of each group, in the order of the rows", async () => {
    await fc.assert(
      fc.property(tables(), (rows) => {
        const folds = groupRows(rows, keyOf).map(({ key, rows: own }): GroupTotal<RowKey, readonly number[]> => ({ key, total: foldMap(listMonoid<number>(), own, one) }));
        expect(groupTotals(rows, keyOf, listMonoid<number>(), one)).toEqual(folds);
      }),
      OPTIONS,
    );
  });

  it("the join of the totals is the total of all the rows", async () => {
    await fc.assert(totalIsJoin(groupTotals, countMonoid, (row) => row.id), OPTIONS);
    await fc.assert(totalIsJoin(groupTotals, max, size), OPTIONS);
  });

  it("the law fails for a group that loses its first row, and for a join that does not commute", async () => {
    const loses: typeof groupTotals = (rows, key, monoid, f) => groupTotals([...rows].slice(1), key, monoid, f);
    await expect(fc.assert(totalIsJoin(loses, countMonoid, (row) => row.id + 1), OPTIONS)).rejects.toThrow("Property failed");
    await expect(fc.assert(totalIsJoin(groupTotals, listMonoid<number>(), one), OPTIONS)).rejects.toThrow("Property failed");
  });
});

describe("sortRows", () => {
  const bySize = { key: (row: Row) => row.size };
  const byOdd = { key: (row: Row) => row.id % 2 };

  it("keeps each row, puts each pair in order with a missing value last, and keeps the order of equal rows", async () => {
    await fc.assert(
      fc.property(tables(), fc.boolean(), (rows, descending) => {
        const sorted = sortRows(rows, { ...bySize, descending });
        expect(ids(sorted).toSorted((a, b) => a - b)).toEqual(ids(rows));
        for (const [at, next] of sorted.slice(1).entries()) {
          const row = sorted[at]!;
          if (row.size === next.size) expect(row.id).toBeLessThan(next.id);
          else if (row.size === null || next.size === null) expect(next.size).toBeNull();
          else expect(row.size < next.size).toBe(!descending);
        }
      }),
      OPTIONS,
    );
  });

  it("a second sort with the same keys changes nothing, and a select goes before the sort or after it", async () => {
    await fc.assert(
      fc.property(tables(), (rows) => {
        const sorted = sortRows(rows, bySize, byOdd);
        expect(sortRows(sorted, bySize, byOdd)).toEqual(sorted);
        const small = (row: Row): boolean => row.id < 5;
        expect(sortRows(selectRows(rows, small), bySize, byOdd)).toEqual(selectRows(sorted, small));
      }),
      OPTIONS,
    );
  });

  it("sorts by two keys as a sort by the second key and then a sort by the first key", async () => {
    await fc.assert(
      fc.property(tables(), (rows) => {
        expect(sortRows(rows, bySize, { ...byOdd, descending: true })).toEqual(sortRows(sortRows(rows, { ...byOdd, descending: true }), bySize));
        expect(sortRows(rows)).toEqual(rows);
      }),
      OPTIONS,
    );
  });

  it("uses `compare` for values that are not missing only, and changes no input", () => {
    const rows = ["b", undefined, "aaa", null, "cc"];
    const before = [...rows];
    const byLength = { key: (row: string | null | undefined) => row, compare: (a: string, b: string) => a.length - b.length };
    expect(sortRows(rows, byLength)).toEqual(["b", "cc", "aaa", undefined, null]);
    expect(sortRows(new Set(rows), { ...byLength, descending: true })).toEqual(["aaa", "cc", "b", undefined, null]);
    expect(rows).toEqual(before);
  });
});

describe("a table of 100,000 rows", () => {
  const SIZE = 100_000;
  const rows = Array.from({ length: SIZE }, (_, id) => ({ id, group: id % 1_000 }));
  const groups = Array.from({ length: 1_000 }, (_, id) => ({ id }));
  const sum: Monoid<number> = { empty: 0, combine: (a, b) => a + b };
  type Read = <T>(value: T) => T;

  /** Each operation, and the largest count of the calls of its functions. `read` counts one call. */
  const OPERATIONS: Readonly<Record<string, readonly [limit: number, run: (read: Read) => unknown]>> = {
    select: [SIZE, (read) => selectRows(rows, ({ group }) => read(group) > 3)],
    "join, where each row has one match": [2 * SIZE + groups.length, (read) => joinRows(rows, groups, { left: ({ group }) => read(group), right: ({ id }) => read(id), kind: "full" }, (l, r) => read([l, r]))],
    group: [SIZE, (read) => groupRows(rows, ({ group }) => read(group))],
    "total, with the key, the value and the join of each row": [3 * SIZE, (read) => groupTotals(rows, ({ group }) => read(group), { ...sum, combine: (a, b) => read(a + b) }, ({ id }) => read(id))],
    "sort, by the keys of each row": [SIZE, (read) => sortRows(rows, { key: ({ group }) => read(group), descending: true })],
    "sort, by the comparisons": [SIZE * Math.ceil(Math.log2(SIZE)), (read) => sortRows(rows, { key: ({ group }) => group, compare: (a: number, b: number) => read(b - a) })],
  };

  it.each(Object.entries(OPERATIONS))("%s calls its functions a fixed count of times for each row", (_name, [limit, run]) => {
    let calls = 0;
    run((value) => (calls++, value));
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThanOrEqual(limit);
  });

  it("project reads each named field one time and no other field", () => {
    let reads = 0;
    const row = Object.defineProperties({} as { a: number; b: number }, {
      a: { enumerable: true, get: () => ++reads },
      b: { enumerable: true, get: () => expect.unreachable() },
    });
    projectRows(Array.from({ length: SIZE }, () => row), ["a"]);
    expect(reads).toBe(SIZE);
  });
});
