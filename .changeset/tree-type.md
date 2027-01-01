---
"@mark1russell7/collections": patch
---

The entry `./structure` has a tree with a value and a list of children at each node. `foldTree`, `mapTree`, `treePlaces`, `pathOf`, `treeAt`, `treeRows` and `treeOfRows` read it. `summedTrees` keeps a summary at each node, and an edit makes new nodes only from the edit to the root. `diffTree` gives the changed places of two trees. A tree with 100,000 levels causes no stack error.
