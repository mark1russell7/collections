---
"@mark1russell7/collections": patch
---

`LRUCache` and `lruCache` take options, with a bound on the sum of the sizes of the entries: `lruCache({ size: { max, of } })`. The function `of` measures an entry in the unit of `max`, for example bytes. The cache evicts the least recently used entries until a new entry is in the bound, and it does not keep an entry larger than the bound. `totalSize` gives the sum. `lruCache(capacity, onEvict)` works as before. This is a PATCH before 1.0.0: only new options and exports.
