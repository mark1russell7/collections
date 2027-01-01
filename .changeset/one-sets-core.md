---
"@mark1russell7/collections": patch
---

`pathSetReliability` calls `setsReliability` of `@mark1russell7/rigor-statistics` in place of its own factoring. The results, the importances and the steps are the same. The entry `./graph` now imports that one package. Past `maxSteps`, the function now also computes the ends of the interval when `interval` is not true, and then drops them. This work is bounded by the steps and the paths. PATCH: the public API and the results do not change.
