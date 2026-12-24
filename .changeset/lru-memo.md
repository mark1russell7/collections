---
"@mark1russell7/collections": patch
---

`lruMemo(make, bound)` gives a pure function of one argument a memory of its results, in an `LRUCache` with a bound on the count or on the size.
A result of `undefined` is kept, and a call that throws keeps nothing. The level is PATCH: before 1.0.0, a new export raises PATCH.
