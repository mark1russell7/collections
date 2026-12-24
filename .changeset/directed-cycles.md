---
"@mark1russell7/collections": patch
---

The entry `./graph` gets `directedCycles(nodes, successors)` and `cycleThrough(start, successors)`. They give a shortest way around for each component with a cycle, and for one node.
`cycleThrough` reads only the nodes that the start reaches. The level is PATCH: before 1.0.0, a new export raises PATCH.
