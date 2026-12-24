---
"@mark1russell7/collections": patch
---

`partsOf(values, { count, bytes, bytesOf })` splits a list into parts, each under a limit of values, a limit of bytes, or the two. The order stays,
and no split in this order has fewer parts. A value over the limit is alone in its part. The level is PATCH: before 1.0.0, a new export raises PATCH.
