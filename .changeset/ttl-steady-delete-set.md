---
"@mark1russell7/collections": patch
---

`ttlMap`, `ttlCollection`, `TTLCache`, `lruMap` and `LRUCache`: the steps of a delete and a set do not grow with the size. Before, the same keys that left and came back made each later `set` slower, up to a walk over three times the live entries. The cause was the table of a native `Map`, which keeps deleted entries for some time. Since this change, the five layers share one map with a linked list in their order. A deleted key can stay in the memory for some time, at most one for each 16 live entries, and its value leaves at once. The interface does not change. One behavior changes: a `clear` of `LRUCache` in a loop over its `keys` or `entries` ends the loop, and the loop gave the cleared entries before. An entry takes at most 10 percent more memory. A delete of one key and a set of another key take more time in `TTLCache` and `LRUCache`.
