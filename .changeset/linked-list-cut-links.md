---
"@mark1russell7/collections": patch
---

A `LinkedList` that is a long queue keeps the cost of a `push` and a `shift`. A removed node kept its links, so it held each later node in memory until V8 collected the old objects. With 100,000 elements, the heap grew by 50 to 70 MB, and some processes took approximately 4 times as long. Now a removed node has no links, and the heap grows by 17 MB. `pop`, `removeAt` and `remove` have the same repair. A loop that removes elements reads the same elements as before. While a loop over the list runs, the removed nodes keep their links. An iterator that starts and does not end counts as such a loop, so end it with `return()`.

PATCH: a bug fix with no change to the public API.
