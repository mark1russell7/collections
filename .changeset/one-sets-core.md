---
"@mark1russell7/collections": patch
---

`pathSetReliability` calls `setsReliability` of `@mark1russell7/rigor-statistics` in place of its own factoring. The results, the importances and the steps are the same. The entry `./graph` now imports that one package. PATCH: the public API and the results do not change.
