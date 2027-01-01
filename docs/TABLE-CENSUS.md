# The census of the table code

This census tells where programs work on a list of records, and which part of that code is the same. It is from 2027-01-01. The shared part is in the entry [`./structure`](guides/structure.md#the-rows-of-a-table).

## The users

| User | Its table code | Where the work runs |
| --- | --- | --- |
| A site with dashboards | a table component sorts its rows, with the missing values last. The transforms of a chart select, join, group and sort its frames. Sums of a board group records by a field. | in the browser and in the server, over lists in memory |
| The data stores: [`packages/datastore`](https://github.com/mark1russell7/client/tree/main/packages/datastore) | a query has the steps `joins`, `where`, `group`, `distinct`, `order`, `limit` and `select`. A SQL store runs them itself. For a memory store or a document store, the evaluator of [coeval](https://github.com/mark1russell7/coeval/blob/main/packages/core/src/query-evaluate.ts) runs the joins and the groups. | in the database, or over lists in memory |
| A graph application | its server groups and joins with the pipelines of a document database. Its client sorts the cards of a list by a rank key. | in the database. The client has no join and no group |

## The operations

| Operation | The site | The data stores | The graph application |
| --- | --- | --- | --- |
| select | a test for each row | a predicate of the query | a step of the pipeline |
| project | a list of fields, with new names and a new order | the fields of `select` | a step of the pipeline |
| join | inner and full, one row for each key | inner, left, right and full, each pair | a left join of the pipeline |
| group | a key over some fields | a key over some fields | a step of the pipeline |
| total of a group | sum, mean, count, smallest, largest, first, last and median | sum, mean, count, smallest and largest | sum and count |
| sort | stable, missing last | stable, with a field for the missing values | one key |

## The shared part

- **The equality of keys.** Each user makes a key over some fields and compares it as a native `Map` does. Each one has its own text for such a key.
- **The join on equal keys.** One pass makes a table of the right rows by key, and one pass reads the left rows. A missing key matches nothing.
- **The group.** The groups have the order of their first rows.
- **The total of a group.** It is a fold with a monoid. A mean is a pair of a sum and a count, and the division comes last. A median needs all the values, so it reads the rows of the group.
- **The stable sort.** It has more than one key, and the missing values come last in the two directions.

These parts are `joinRows`, `groupRows`, `groupTotals` and `sortRows`. `selectRows` and `projectRows` complete the algebra.

## The part that each user keeps

- The site keeps its formats of a cell, its pages of rows and its frames, which hold columns and not rows.
- The data stores keep the query document, its predicates and its translation to SQL and to pipelines. They also keep the window functions.
- The graph application keeps its pipelines, because its records do not fit into memory.

## The order of the moves

1. The transforms of the dashboards come first. They have the group, the join and the sort, and their group copies the list of a key for each row. They already depend on this package.
2. The evaluator of coeval comes second. Its join has the same rules and the same order as `joinRows`.
3. The graph application has nothing to move.
