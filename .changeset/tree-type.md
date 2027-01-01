---
"@mark1russell7/collections": minor
---

The entry `./structure` has a tree with a value and a list of children at each node. `foldTree`, `mapTree`, `treePlaces`, `pathOf`, `treeAt`, `treeRows` and `treeOfRows` read it. `summedTrees` keeps a summary at each node, and an edit makes new nodes only from the edit to the root. `diffTree` gives the changed places of two trees. A tree with 100,000 levels causes no stack error.

`TYPES` has two more members. It is an exact tuple, so its type changes: code that gives `TYPES` to a tuple of the old length does not compile. This break makes the version MINOR.
