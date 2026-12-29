---
"@mark1russell7/collections": patch
---

`ttlMap` and `TTLCache`: a delete and a set no longer walk over the deleted entries of the map. Before, the same keys that left and came back made each later `set` slower, up to a walk over three times the live entries. The cause was the table of a native `Map`, which keeps deleted entries for some time. Since this change, the two maps have a linked list in the order of expiry and an index of small maps. The interface and the behavior do not change. An entry of `TTLCache` takes about 70 bytes more memory, and a `get` with a text key takes about two times as long, or more with a long text.
