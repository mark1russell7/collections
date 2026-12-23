# Range sets

A range set is a set of integers as a list of ranges. Examples are the byte ranges of a file in a store, the down spans of a check and the free slots of a calendar.

- A range is half-open: `start` is the first integer of the range, and `end` is the integer after the last.
- A range set is in its normal form when its ranges are sorted and not empty, with a gap between each two.
- Each function accepts ranges in any order, with overlaps and empty ranges. Each function gives the normal form.

| Function | Use |
| --- | --- |
| `normalizeRanges(ranges)` | the normal form of a list of ranges |
| `unionRanges(a, b)` | each integer in one of the two sets |
| `intersectRanges(a, b)` | each integer in the two sets |
| `subtractRanges(a, b)` | each integer of `a` that is not in `b` |
| `addRange(set, range)` and `removeRange(set, range)` | the union or the difference with one range |
| `rangeLength(set)` | the count of the integers in a set |
| `missingRanges(span, set)` | the ranges of a span that are not in the set |
| `planChunks(span, chunkSize, received)` | the chunks that fill the missing ranges, each in one cell of a grid |
| `isIntegerRange(value)` | the check of a range that a client sends |

## The set operations

```ts
import assert from "node:assert/strict";
import { intersectRanges, normalizeRanges, rangeLength, subtractRanges, unionRanges } from "@mark1russell7/collections";

// Ranges that touch or overlap become one range. An empty range goes away.
assert.deepEqual(normalizeRanges([{ start: 5, end: 8 }, { start: 0, end: 5 }, { start: 9, end: 9 }]), [{ start: 0, end: 8 }]);

const a = [{ start: 0, end: 10 }];
const b = [{ start: 3, end: 5 }, { start: 8, end: 12 }];
assert.deepEqual(unionRanges(a, b), [{ start: 0, end: 12 }]);
assert.deepEqual(intersectRanges(a, b), [{ start: 3, end: 5 }, { start: 8, end: 10 }]);
assert.deepEqual(subtractRanges(a, b), [{ start: 0, end: 3 }, { start: 5, end: 8 }]);
assert.equal(rangeLength(b), 6);
```

## A window with spans that do not count

A measure of a window can cut out the spans of a deploy. Then it counts the down time only in the rest of the window.

```ts
import assert from "node:assert/strict";
import { addRange, intersectRanges, rangeLength, removeRange } from "@mark1russell7/collections";

const window = { start: 0, end: 100 };
const counted = removeRange([window], { start: 40, end: 50 });
const down = addRange([{ start: 10, end: 20 }], { start: 45, end: 60 });
assert.deepEqual(intersectRanges(down, counted), [{ start: 10, end: 20 }, { start: 50, end: 60 }]);
assert.equal(rangeLength(intersectRanges(down, counted)) / rangeLength(counted), 20 / 90);
```

## Missing ranges and a chunk plan

`missingRanges` gives the gaps of a span. `planChunks` cuts each gap at the cells of a grid of `chunkSize` that starts at 0. Thus a chunk after a cut has the same bounds as before the cut, and a store can resume an upload.

```ts
import assert from "node:assert/strict";
import { isIntegerRange, missingRanges, planChunks } from "@mark1russell7/collections";

const file = { start: 0, end: 10 };
const received = [{ start: 2, end: 5 }];
assert.deepEqual(missingRanges(file, received), [{ start: 0, end: 2 }, { start: 5, end: 10 }]);
assert.deepEqual(planChunks(file, 4, received), [
  { start: 0, end: 2 },
  { start: 5, end: 8 },
  { start: 8, end: 10 },
]);

// A range from a client needs two safe integers with start <= end.
assert.equal(isIntegerRange({ start: 1, end: 0 }), false);
assert.equal(isIntegerRange({ start: -3, end: 0 }), true);
```
