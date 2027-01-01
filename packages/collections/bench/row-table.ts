/** A table of rows for the growth bench: one method for each operation of `src/structure/rows.ts`. */

import { countMonoid } from "../src/structure/count.js";
import { groupRows, groupTotals, joinRows, projectRows, selectRows, sortRows } from "../src/structure/rows.js";

/** A row of the table. Ten rows have one `group`, and the rows of `groups` have an `id` for each group. */
interface Row {
  readonly id: number;
  readonly group: number;
  readonly size: number;
}

/** A table and the table of its groups. Each method reads the full table and gives the count of its results. */
export class RowTable {
  readonly rows: readonly Row[];
  readonly groups: readonly { readonly id: number; readonly title: string }[];
  private readonly compare: (a: number, b: number) => number;

  constructor(numbers: readonly number[], compare: (a: number, b: number) => number) {
    this.rows = numbers.map((id) => ({ id, group: Math.floor(id / 10), size: id % 7 }));
    this.groups = Array.from({ length: Math.ceil(numbers.length / 10) }, (_, id) => ({ id, title: `group ${id}` }));
    this.compare = compare;
  }

  get size(): number {
    return this.rows.length;
  }

  select(): number {
    return selectRows(this.rows, (row) => row.size > 3).length;
  }

  project(): number {
    return projectRows(this.rows, ["id", "size"]).length;
  }

  join(): number {
    return joinRows(this.rows, this.groups, { left: (row) => row.group, right: (group) => group.id, kind: "full" }, (row, group) => [row, group]).length;
  }

  group(): number {
    return groupRows(this.rows, (row) => row.group).length;
  }

  /** One group has all the rows, so a group that copies its rows at each new row takes quadratic time. */
  groupAll(): number {
    return groupRows(this.rows, () => 0).length;
  }

  /** The key has two fields, so each row makes the text of its key. */
  total(): number {
    return groupTotals(this.rows, (row) => [row.group, row.size], countMonoid, (row) => row.size).length;
  }

  sort(): number {
    return sortRows(this.rows, { key: (row) => row.id, compare: this.compare, descending: true }).length;
  }
}
