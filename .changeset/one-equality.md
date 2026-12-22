---
"@mark1russell7/collections": minor
---

One equality. `defaultEq` is SameValueZero, the equality of a native `Map` and `Set`: `===`, but `NaN` equals `NaN`. It is the default of each structure, so a list, a deque, a heap, a hash set and a hash map find `NaN`, and a second `NaN` is not a second key. `shallowEq` and `eqBy` compare the parts with `defaultEq`. `replaceEntry` and `deleteEntry` of a map below a layer also use it, so 0 equals -0 there, as without the layer.

`deepEq` is the one deep equality. The entry `./testing` no longer exports `deepEqual`, and `same` compares with `deepEq`. Thus two dates of one time, two equal sets, and 0 and -0 are now the same. `{}` and `Object.create(null)` are now different.

**Migration:** replace `deepEqual` of `./testing` with `deepEq` of the root entry. For the old default, give `eq: (a, b) => a === b`.

This is a MINOR before 1.0.0: a removed export and a changed default are breaking changes.
