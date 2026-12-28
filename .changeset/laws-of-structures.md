---
"@mark1russell7/collections": patch
---

`addAll` of the `bounded` layer over a set adds each new element. Before, it stopped at the first element that the set had.

`readWriteLock` over a layer that calls its own methods holds its lock for the full call. Before, `addAll` over an evented or a bounded list gave its result before the elements were in the list. `setIfAbsent` over an evented map waited for its own lock and did not end.

The tests have one register of the laws: each structure and each layer has one line, and a test fails when an export has no line. The mutation lane has a gate for each part.
