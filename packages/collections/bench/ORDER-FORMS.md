# Seven forms of a map with an order

`ttlMap`, `ttlCollection`, `TTLCache`, `lruMap` and `LRUCache` need a map that also knows its oldest entry.
A native `Map` keeps the place of a deleted entry until V8 builds its table again.
So a delete and a set in one native `Map` can walk over up to three times the live entries.
`order-forms.ts` has seven forms of such a map. This page compares them, and it gives the prediction of the run in CI.

- `native` is one native `Map` with an object for each entry. The layers had this form up to version 0.13.11.
- `parts` is a linked list with an index of small native maps.
- `ring` is one native `Map` with the order in typed arrays.
- `ring-marks` is `ring`, and a deleted key stays in the native `Map` for some time.
- `half` is one native `Map` and a linked list. A new map starts when more than half of its keys are deleted ones.
- `buckets` has native maps by time, and the oldest one goes away as a whole.
- `marks` is `SteadyMap`, the form that the layers use. At most one deleted key stays for each 16 live entries.

## The steps

A model of the table of V8 counts the steps of one delete and one set. The count has no clock.
Each cell has the count at 1,000, 10,000 and 100,000 entries. The limit is 64 steps, and `order.test.ts` holds `marks` to it up to 1,000,000 entries.

| Form | 1,000 keys leave and come back | One key leaves and comes back | A key comes back late | A new key comes for the oldest one |
| --- | --- | --- | --- | --- |
| `native` | 2 / 6 / 71 | 505 / 4,117 / 69,429 | 5 / 3 / 5 | 504 / 4,116 / 69,428 |
| `parts` | 2 / 7 / 13 | 10 / 6 / 12 | 5 / 5 / 5 | 1 / 1 / 1 |
| `ring` | 2 / 6 / 71 | 505 / 4,117 / 69,429 | 5 / 3 / 5 | 1 / 1 / 1 |
| `ring-marks` | 1 / 1 / 1 | 1 / 1 / 1 | 5 / 4 / 6 | 1 / 1 / 1 |
| `half` | 1 / 1 / 1 | 1 / 1 / 1 | 1 / 1 / 1 | 1 / 1 / 1 |
| `buckets` | 1 / 5 / 71 | 812 / 3,765 / 69,077 | 1 / 1 / 1 | 37 / 304 / 485 |
| `marks` | 1 / 1 / 1 | 1 / 1 / 1 | 5 / 4 / 6 | 1 / 1 / 1 |

## The bytes of one entry

Each read is in a fresh process, after a garbage collection. The numbers of the entries are times in milliseconds since 1970.
The first number of a cell is after the fill. The second one is after each entry left and a new key came in its place.

| Form | 10,000 entries | 100,000 entries | 1,000,000 entries |
| --- | --- | --- | --- |
| `native` | 122 / 168 | 117 / 153 | 109 / 139 |
| `parts` | 128 / 168 | 122 / 156 | 124 / 150 |
| `ring` | 79 / 127 | 75 / 112 | 73 / 102 |
| `ring-marks` | 80 / 143 | 75 / 112 | 73 / 102 |
| `half` | 125 / 126 | 117 / 117 | 109 / 109 |
| `buckets` | 102 / 102 | 93 / 93 | 85 / 85 |
| `marks` | 125 / 178 | 117 / 159 | 109 / 144 |

- `marks` takes at most 6 percent more than `native`. `order.test.ts` holds the limit of 10 percent.
- With small whole numbers in place of times, V8 needs no object for a number. An entry of `marks` then takes 17 to 21 percent more than one of `native`.
- `half` can keep one deleted key for each live entry just before its new map starts. The table does not show this case.

## The prediction of the times

The id of the prediction is `growth-3`. Each value is the time of a form over the time of `native`, at 1,000 and at 100,000 entries.
A commit adds this table before the first run in CI, and the verdict on `marks` reads it.

| Operation | `parts` | `ring` | `ring-marks` | `half` | `buckets` | `marks` |
| --- | --- | --- | --- | --- | --- | --- |
| `get` | 1.4 / 1.4 | 1.4 / 1.4 | 1.4 / 1.4 | 1 / 1 | 2 / 1.2 | 1.1 / 1.1 |
| `get-text` | 7 / 6 | 1.3 / 1.3 | 1.3 / 1.3 | 1 / 1 | 2.2 / 1.1 | 1.1 / 1 |
| `set` | 0.7 / 0.7 | 0.7 / 0.7 | 0.7 / 0.7 | 0.6 / 0.6 | 2.6 / 2.6 | 0.6 / 0.6 |
| `delete-set` | 1.9 / 0.6 | 1.9 / 2.1 | 0.8 / 0.1 | 1.3 / 0.2 | 3 / 3 | 0.6 / 0.1 |
| `delete-set-text` | 4.5 / 0.9 | 1.8 / 1.7 | 1 / 0.1 | 1.5 / 0.2 | 2.5 / 2.7 | 0.8 / 0.2 |
| `delete-set-one-key` | 0.1 / 0.01 | 2 / 2 | 0.02 / 0.01 | 0.03 / 0.01 | 3 / 2 | 0.02 / 0.01 |
| `delete-set-late` | 2.3 / 2 | 2 / 1.4 | 2 / 1.3 | 1.1 / 1 | 4 / 1.6 | 2.1 / 1.3 |
| `delete-new` | 1.6 / 1.7 | 1.4 / 1.2 | 1.4 / 1.2 | 1.7 / 1.5 | 3.6 / 2.5 | 1.5 / 1.5 |
| `oldest-new` | 0.4 / 0.02 | 0.3 / 0.02 | 0.3 / 0.02 | 0.4 / 0.02 | 0.9 / 1.3 | 0.3 / 0.02 |

- The limit of an operation is 1.05 times its predicted value, or 1.05 when the prediction is 1 or less. The limits come before the run. New limits come later, from five runs in CI.
- Start the workflow Bench with the suite `growth` and 5 jobs. Two rounds took 6 minutes on a shared computer, and a job stops after 30 minutes. So a job of this suite has at most 6 rounds, also when the input is larger.
- No form is as fast as `native` in each operation. A separate order needs one more look for the key at a delete and at a set.
- So `delete-new` and `delete-set-late` are slower in `marks`, and `get` can be slower. The verdict names one of them only when its loss is larger than the prediction.
- `marks` is the only form that holds the limits of the steps and of the bytes with no predicted loss above 20 percent in `get`, `set` and `delete-set`.
