---
"@mark1russell7/collections": patch
---

`pathSetReliability` factors the paths on their shared parts before it expands an edge. PATCH: the value and the API do not change.

- An edge in each path is a factor. Edges in the same paths are one edge in series.
- Paths that are equal but for one edge of their own are one path, with those edges in parallel.
- Groups of paths with no shared edge are in parallel. A product of two sets of paths gives the product of their values.
- Else, a Shannon expansion on the edge of the most paths gives two smaller subproblems. Two equal subproblems are one subproblem.
- A step is now one subproblem, or one comparison of two paths. Thus `steps` of a result is much smaller.
- A stack of 36 paths took 10915 steps. Now it takes 10 steps.
- A generated stack of 8000 path sets passed 50000000 steps. Now it fits the default budget of 1000000 steps.
- The value can change in its last digit, because the sums have a different order.
