---
"@mark1russell7/collections": patch
---

A take from `AsyncQueue` costs the same in a queue of any length. Before, `take`, `tryTake` and each hand-over to a waiting put or take moved all the entries that stayed. The queue uses the ring buffer of `ArrayDeque` now, and it gives a large storage back when it is empty. `close` also tells each waiting `waitTake` when the call of one of them withdraws that wait again. Before, it missed the next one.
