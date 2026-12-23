---
"@mark1russell7/collections": patch
---

`defaultHash` takes less time on plain objects. It reads their keys directly, and it uses its memo only after 65536 visits. The hash of each value stays the same.

PATCH: an internal change with no effect on the public API.
