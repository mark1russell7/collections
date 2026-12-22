---
"@mark1russell7/collections": minor
---

Corrections that laws on each structure found.

- `LinkedHashMap`, `TreeMap` and `TreeSet` throw when they change during an iteration, as `HashMap` and `ArrayList` do. Before, a loop that added a key could have no end.
- `LinkedHashMap.putAll` and `TreeMap.putAll` accept an array of entries. Before, an array gave one entry with the key `undefined`.
- A key with the value `undefined` is present for `setIfAbsent`, `computeIfAbsent`, `computeIfPresent`, `compute` and `merge` of `HashMap`.
- `addAll`, `insertAll` and `removeAll` accept the collection itself as the argument. Before, an `addAll` of a linked list to itself had no end.
- A list throws `RangeError` for an index that is not an integer. Before, `NaN` and `1.5` passed the check.
- `zip` stops at the first iterable that ends, closes the other iterators, and gives nothing for no iterable. Before, a `zip` of no iterable had no end.

**Migration:** copy the keys before a loop that changes the map, for example `for (const key of [...map.keys()])`.

This is a MINOR before 1.0.0: the new throws change behavior that a caller can see.
