/**
 * The rows of a table, as a list of records: the operations of relational algebra, as plain functions and as data.
 *
 * Each function reads any iterable, gives a new array, and changes no row. Equal rows stay, as in a list. The functions
 * have the word `Rows` in their names, because `Table` is the object from texts to values here.
 */

import type { Compare } from "../core/traits.js";
import { concat } from "../fx/iter.js";
import { defaultCompare, nullsLast, reversed, thenComparing } from "../utils/defaults.js";
import { BAG_JOIN, type Bag } from "./bag.js";
import { countMonoid } from "./count.js";
import type { Decoded, Draw, Monoid } from "./form.js";
import { isTableOf, objectOf, pairsOf, sameTable, type Table } from "./object.js";
import { drawMany, TEXTS } from "./text.js";

/** One value of a key. Two values are equal as in a native `Map`: `NaN` is equal to `NaN`, and `1` is not equal to `"1"`. */
export type KeyCell = string | number | bigint | boolean | null | undefined;

/** The key of a row: one value, or a list of values for a key over some fields. A list of one value is equal to the value. */
export type RowKey = KeyCell | readonly KeyCell[];

const isList = (key: RowKey): key is readonly KeyCell[] => Array.isArray(key);

/** This function gives one text for a list of values. Lists with different values have different texts. Each text starts with `[`. */
const listText = (cells: readonly KeyCell[]): string => JSON.stringify(cells.map((cell) => (typeof cell === "string" ? cell : [typeof cell, String(cell)])));

/** This function gives the value that a native `Map` compares for a key. */
const indexOfKey = (key: RowKey): KeyCell => {
  if (!isList(key)) return typeof key === "string" && key.startsWith("[") ? listText([key]) : key;
  return key.length === 1 ? indexOfKey(key[0]) : listText(key);
};

/** This function tells if a key has a missing value: `null` or `undefined`. */
const isMissing = (key: RowKey): boolean => (isList(key) ? key.some((cell) => cell == null) : key == null);

/**
 * This function gives the rows that pass a test, in their order. The test gets the row only, and not the index.
 *
 * @example
 * selectRows([{ n: 1 }, { n: 2 }], ({ n }) => n > 1); // [{ n: 2 }]
 */
export function selectRows<R, S extends R>(rows: Iterable<R>, keep: (row: R) => row is S): readonly S[];
export function selectRows<R>(rows: Iterable<R>, keep: (row: R) => boolean): readonly R[];
export function selectRows<R>(rows: Iterable<R>, keep: (row: R) => boolean): readonly R[] {
  const kept: R[] = [];
  for (const row of rows) if (keep(row)) kept.push(row);
  return kept;
}

/**
 * This function keeps some fields of each row. It reads the own fields of a row, and a field that a row does not have stays
 * absent. Rows that become equal stay as two rows. `listMonad.map` makes a new field or a new name.
 *
 * @example
 * projectRows([{ name: "a", size: 1 }, { name: "b", size: 1 }], ["size"]); // [{ size: 1 }, { size: 1 }]
 */
export function projectRows<R extends object, F extends keyof R>(rows: Iterable<R>, fields: readonly F[]): readonly Pick<R, F>[] {
  const projected: Pick<R, F>[] = [];
  for (const row of rows) {
    const kept = {} as Pick<R, F>;
    for (const field of fields) {
      if (!Object.hasOwn(row, field)) continue;
      // An assignment to `__proto__` sets the prototype and makes no key.
      if (field === "__proto__") Object.defineProperty(kept, field, { value: row[field], writable: true, enumerable: true, configurable: true });
      else kept[field] = row[field];
    }
    projected.push(kept);
  }
  return projected;
}

/**
 * The rows with no match that a join keeps. `inner` keeps none, and `full` keeps those of the two tables. `left` keeps
 * those of the left table, and `right` keeps those of the right table.
 */
export type JoinKind = "inner" | "left" | "right" | "full";

/** The condition of a join: the key of each side, and the rows with no match that stay. */
export interface JoinOn<L, R, K extends JoinKind = "inner"> {
  /** This function gives the key of a row of the left table. */
  readonly left: (row: L) => RowKey;
  /** This function gives the key of a row of the right table. */
  readonly right: (row: R) => RowKey;
  /** The rows with no match that stay. The default is `inner`. */
  readonly kind?: K;
}

/** The left row of a pair. It is `undefined` for a row of the right table with no match. */
export type JoinedLeft<L, K extends JoinKind> = K extends "right" | "full" ? L | undefined : L;

/** The right row of a pair. It is `undefined` for a row of the left table with no match. */
export type JoinedRight<R, K extends JoinKind> = K extends "left" | "full" ? R | undefined : R;

/** The rows of the right table with one key. */
interface Bucket<R> {
  readonly rows: R[];
  matched: boolean;
}

/**
 * This function joins two tables on equal keys. Each pair of rows with equal keys gives one result of `pair`. The results
 * have the order of the left rows. The rows that match one left row have the order of the right table. The right rows with
 * no match come last, in their order.
 *
 * A key with a missing value (`null` or `undefined`) matches no row. The key `[]` of each row gives each pair of the two
 * tables. The function reads each row one time, and its time is linear in the rows and the results.
 *
 * @param on - The key of each side, and the `kind` of the join.
 * @param pair - The result of two rows. With `left`, `right` or `full`, a row with no match gets `undefined` for the other row.
 *
 * @example
 * const people = [{ name: "Ada", team: 1 }, { name: "Bo", team: 9 }];
 * const teams = [{ id: 1, title: "Core" }];
 * const on = { left: (p: { team: number }) => p.team, right: (t: { id: number }) => t.id, kind: "left" } as const;
 * joinRows(people, teams, on, (p, t) => [p.name, t?.title]); // [["Ada", "Core"], ["Bo", undefined]]
 */
export function joinRows<L, R, T, K extends JoinKind = "inner">(
  left: Iterable<L>,
  right: Iterable<R>,
  on: JoinOn<L, R, K>,
  pair: (left: JoinedLeft<L, K>, right: JoinedRight<R, K>) => T,
): readonly T[] {
  const kind: JoinKind = on.kind ?? "inner";
  const keepsLeft = kind === "left" || kind === "full";
  const keepsRight = kind === "right" || kind === "full";
  const join = pair as (left: L | undefined, right: R | undefined) => T;

  const buckets = new Map<KeyCell, Bucket<R>>();
  const places: { readonly row: R; readonly bucket: Bucket<R> | undefined }[] = [];
  for (const row of right) {
    const key = on.right(row);
    let bucket: Bucket<R> | undefined;
    if (!isMissing(key)) {
      const index = indexOfKey(key);
      bucket = buckets.get(index);
      if (bucket === undefined) buckets.set(index, (bucket = { rows: [], matched: false }));
      bucket.rows.push(row);
    }
    if (keepsRight) places.push({ row, bucket });
  }

  const joined: T[] = [];
  for (const row of left) {
    const key = on.left(row);
    const bucket = isMissing(key) ? undefined : buckets.get(indexOfKey(key));
    if (bucket !== undefined) {
      bucket.matched = true;
      for (const match of bucket.rows) joined.push(join(row, match));
    } else if (keepsLeft) joined.push(join(row, undefined));
  }
  for (const { row, bucket } of places) if (bucket?.matched !== true) joined.push(join(undefined, row));
  return joined;
}

/** The rows with one key, in their order. */
export interface RowGroup<K, R> {
  /** The key of the first row of the group. */
  readonly key: K;
  /** The rows of the group. A group has one row or more. */
  readonly rows: readonly R[];
}

/** The summary of the rows with one key. */
export interface GroupTotal<K, S> {
  /** The key of the first row of the group. */
  readonly key: K;
  /** The join of the summaries of the rows, the first row first. */
  readonly total: S;
}

/** This function gives the value of each key in the order of the first row of the key. `add` puts a row into the value of its key. */
const byKey = <R, K extends RowKey, V>(rows: Iterable<R>, key: (row: R) => K, start: (key: K) => V, add: (value: V, row: R) => void): V[] => {
  const values = new Map<KeyCell, V>();
  for (const row of rows) {
    const own = key(row);
    const index = indexOfKey(own);
    let value = values.get(index);
    if (value === undefined) values.set(index, (value = start(own)));
    add(value, row);
  }
  return [...values.values()];
};

/**
 * This function puts the rows with equal keys into one group. The groups have the order of their first rows. The rows with
 * a missing key make a group too: `null` and `undefined` are two keys.
 *
 * @example
 * groupRows([{ n: 1 }, { n: 2 }, { n: 3 }], ({ n }) => n % 2);
 * // [{ key: 1, rows: [{ n: 1 }, { n: 3 }] }, { key: 0, rows: [{ n: 2 }] }]
 */
export function groupRows<R, const K extends RowKey>(rows: Iterable<R>, key: (row: R) => K): readonly RowGroup<K, R>[] {
  return byKey(
    rows,
    key,
    (own): { readonly key: K; readonly rows: R[] } => ({ key: own, rows: [] }),
    (group, row) => void group.rows.push(row),
  );
}

/**
 * This function gives the summary of each group: the `foldMap` of its rows, with no list of the rows. The groups have the
 * order of their first rows.
 *
 * With a join that commutes, the join of the totals is the `foldMap` of all the rows. With a different join, this law does
 * not hold, because a group puts its rows together.
 *
 * @example
 * const orders = [{ city: "Rome", cups: 2 }, { city: "Oslo", cups: 1 }, { city: "Rome", cups: 3 }];
 * groupTotals(orders, (order) => order.city, countMonoid, (order) => order.cups);
 * // [{ key: "Rome", total: 5 }, { key: "Oslo", total: 1 }]
 */
export function groupTotals<R, const K extends RowKey, S>(rows: Iterable<R>, key: (row: R) => K, totals: Monoid<S>, f: (row: R) => S): readonly GroupTotal<K, S>[] {
  return byKey(
    rows,
    key,
    (own): { readonly key: K; total: S } => ({ key: own, total: totals.empty }),
    (group, row) => void (group.total = totals.combine(group.total, f(row))),
  );
}

/** One key of a sort. */
export interface RowOrder<R> {
  /** This function gives the value that the sort compares. The sort calls it one time for each row. */
  readonly key: (row: R) => unknown;
  /** The order of two values that are not missing. The default is `defaultCompare`. */
  readonly compare?: Compare<any>;
  /** `true` puts the largest value first. */
  readonly descending?: boolean;
}

/**
 * This function sorts rows by one key or more. The next key decides only between rows that are equal for the keys before
 * it. Rows that are equal for each key keep their order, so a second sort with the same keys changes nothing.
 *
 * A missing value (`null` or `undefined`) comes last in the two directions.
 *
 * @example
 * sortRows([{ n: 1 }, { n: null }, { n: 2 }], { key: ({ n }) => n, descending: true }); // [{ n: 2 }, { n: 1 }, { n: null }]
 */
export function sortRows<R>(rows: Iterable<R>, ...by: readonly RowOrder<R>[]): readonly R[] {
  const list = [...rows];
  const columns = by.map(({ key, compare = defaultCompare, descending = false }): Compare<number> => {
    const values = list.map((row) => key(row));
    const order = nullsLast<any>(descending ? reversed(compare) : compare);
    return (a, b) => order(values[a], values[b]);
  });
  const places = list.map((_, place) => place);
  // With one key, the chain of the keys only costs time.
  const order = columns.length === 1 ? columns[0] : thenComparing(...columns);
  return places.sort(order).map((place) => list[place]!);
}

/** A row of texts. It stands for a row of any type in the law tests. */
type TextRow = Table<string>;

const isText = (value: unknown): value is string => typeof value === "string";

const isTextRows = (value: unknown): value is readonly TextRow[] => Array.isArray(value) && value.every((row) => isTableOf(row, isText));

const sampleRow = (random: Draw): TextRow => objectOf(drawMany(random, 3, () => [random.pick(["city", "item", "__proto__"]), TEXTS.sample(random)]));

/** The domain of the tables with texts as values. The order of the rows counts, and the order of the fields does not. */
export const ROWS = {
  name: "Rows",
  description: "the arrays of plain objects from texts to texts, with the order of the rows",
  exact: true,
  equals: (a: readonly TextRow[], b: readonly TextRow[]): boolean => a.length === b.length && a.every((row, at) => sameTable(row, b[at]!)),
  contains: (a: readonly TextRow[]): boolean => isTextRows(a),
  sample: (random: Draw): readonly TextRow[] => drawMany(random, 4, sampleRow),
  show: (a: readonly TextRow[]): string => JSON.stringify(a.map(pairsOf)),
} as const;

/** The tables as arrays of objects of JSON. */
export const ROWS_JSON = {
  level: "codec",
  name: "Rows as JSON",
  carrier: ROWS as typeof ROWS,
  encode: { name: "encode", symbol: "encode", arity: 1, apply: (a: readonly TextRow[]): readonly TextRow[] => a },
  decode: {
    name: "decode",
    symbol: "decode",
    arity: 1,
    apply: (json: unknown): Decoded<readonly TextRow[]> => (isTextRows(json) ? { tag: "ok", value: json } : { tag: "err", error: "a table is an array of plain objects with texts as values" }),
  },
  foreign: [null, "a", 1, {}, { length: 0 }, ["a"], [null], [["a"]], [{ a: 1 }], [{ a: "b" }, { a: null }]],
  claims: { encodesToJson: true, decodesBack: true, refusesForeign: true },
} as const;

/** The monoid of the tables: the rows of the right table come after the rows of the left table. */
export const ROWS_APPEND = {
  level: "monoid",
  name: "Rows (++)",
  carrier: ROWS as typeof ROWS,
  op: { name: "append", symbol: "++", arity: 2, apply: (a: readonly TextRow[], b: readonly TextRow[]): readonly TextRow[] => [...concat(a, b)] },
  identity: { name: "empty", symbol: "[]", arity: 0, value: [] as readonly TextRow[] },
  claims: { closed: true, associative: true, leftIdentity: true, rightIdentity: true },
  refuted: [
    { law: "commutative", arguments: [[{ a: "1" }], [{ a: "2" }]], note: "the order of the rows stays" },
    { law: "idempotent", arguments: [[{ a: "1" }]], note: "equal rows stay" },
  ],
} as const;

/** The select with one test. The select of two tables together is the two selects together. */
export const ROWS_SELECT = {
  level: "homomorphism",
  name: "Rows → Rows (select)",
  carrier: ROWS as typeof ROWS,
  source: ROWS_APPEND as typeof ROWS_APPEND,
  target: ROWS_APPEND as typeof ROWS_APPEND,
  map: { name: "select", symbol: "σ", arity: 1, apply: (a: readonly TextRow[]): readonly TextRow[] => selectRows(a, (row) => Object.hasOwn(row, "city")) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;

/** The project to one field. The project of two tables together is the two projects together. */
export const ROWS_PROJECT = {
  level: "homomorphism",
  name: "Rows → Rows (project)",
  carrier: ROWS as typeof ROWS,
  source: ROWS_APPEND as typeof ROWS_APPEND,
  target: ROWS_APPEND as typeof ROWS_APPEND,
  map: { name: "project", symbol: "π", arity: 1, apply: (a: readonly TextRow[]): readonly TextRow[] => projectRows(a, ["city"]) },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;

/** The right table of `ROWS_JOIN`. Two of its rows have one key. */
const PLACES: readonly TextRow[] = [
  { city: "a", land: "x" },
  { city: "ab", land: "x" },
  { city: "a", land: "y" },
];

/** The join with one right table. The join of two left tables together is the two joins together. */
export const ROWS_JOIN = {
  level: "homomorphism",
  name: "Rows → Rows (join)",
  carrier: ROWS as typeof ROWS,
  source: ROWS_APPEND as typeof ROWS_APPEND,
  target: ROWS_APPEND as typeof ROWS_APPEND,
  map: {
    name: "join",
    symbol: "⋈",
    arity: 1,
    apply: (a: readonly TextRow[]): readonly TextRow[] =>
      joinRows(a, PLACES, { left: (row) => row["city"], right: (row) => row["city"] }, (row, place) => objectOf(concat(Object.entries(row), Object.entries(place)))),
  },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;

/** The count of the rows of each group. The counts of two tables together are the join of the two bags. */
export const ROWS_TO_BAG = {
  level: "homomorphism",
  name: "Rows → Bag",
  carrier: ROWS as typeof ROWS,
  source: ROWS_APPEND as typeof ROWS_APPEND,
  target: BAG_JOIN as typeof BAG_JOIN,
  map: {
    name: "groupTotals",
    symbol: "γ",
    arity: 1,
    apply: (a: readonly TextRow[]): Bag => {
      const totals = groupTotals(a, (row) => (Object.hasOwn(row, "city") ? row["city"]! : ""), countMonoid, () => 1);
      return objectOf(totals.map(({ key, total }) => [key, total]));
    },
  },
  claims: { mapClosed: true, keepsOperations: true, keepsIdentities: true },
} as const;
