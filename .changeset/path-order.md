---
"@mark1russell7/collections": patch
---

`pathSetReliability` takes the edges in a better order, so a stack with shared parts takes fewer steps. PATCH: the value and the API do not change.

- The Shannon expansion takes the edges of more paths first, then the edges of one path together. The order of the indices does not set it now.
- A stack of 36 paths with interleaved indices took 1415387 steps, more than the default budget. Now it takes 10915 steps.
- `steps` of a result can thus be smaller than before. The value can change in its last digit, because the sums have a different order.
- The workflow Reliability rungs counts the steps for generated stacks of 80, 800 and 8000 paths, and keeps the record as an artifact.
