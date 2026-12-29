---
"@mark1russell7/collections": patch
---

A new entry `./structure` gives one home for the join, the empty value, the map and the fold of a list, an object, a set and a bag. `foldMap` folds any iterable with a monoid. `objectMonoid` merges two objects with a join of their values, and the keys `__proto__` and `constructor` are safe. `setLattice` gives the union and the intersection of each set type, and `bagOf` counts the items of a list. `SummaryMonoid` is a second name of the `Monoid` of that entry, with the same fields. `TYPES` lists the structures as data, with the laws that each one claims.

The range of `@mark1russell7/optional` starts at 1.4.0, because the new entry reads `isPlainObject` from it.
