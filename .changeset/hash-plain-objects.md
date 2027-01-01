---
"@mark1russell7/collections": patch
---

`defaultHash` reads the keys of a plain object directly, and it makes its memo only after 64 visits. A plain object of ordinary size needs no memo. The hash of each value stays the same.

PATCH: an internal change with no effect on the public API.
