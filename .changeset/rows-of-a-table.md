---
"@mark1russell7/collections": minor
---

The entry `./structure` has the operations of a table as a list of records: `selectRows`, `projectRows`, `joinRows`, `groupRows`, `groupTotals` and `sortRows`. A join is inner, left, right or full, and its time is linear in the rows and the results. `groupTotals` folds each group with a monoid. The data `ROWS`, `ROWS_JSON`, `ROWS_APPEND`, `ROWS_SELECT`, `ROWS_PROJECT`, `ROWS_JOIN` and `ROWS_TO_BAG` names the laws, and `TYPES` has the type `Rows`. MINOR: the new member of `TYPES` changes its tuple type, and this breaks the API before 1.0.0. Code that reads `TYPES` by its length or by each member type needs a change. Each other name is new.
