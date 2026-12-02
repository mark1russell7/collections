---
"@mark1russell7/collections": patch
---

The root entry has the new range set functions. A range set is a list of half-open integer ranges in a normal form. Its ranges are sorted and not empty, with a gap between each two. The set operations are `normalizeRanges`, `unionRanges`, `intersectRanges` and `subtractRanges`. The other functions are `addRange`, `removeRange`, `rangeLength`, `missingRanges` and `isIntegerRange`. `planChunks` gives the chunks that fill the gaps of a span, each in one cell of a grid. Thus a chunk after a cut has the same bounds as before the cut.
