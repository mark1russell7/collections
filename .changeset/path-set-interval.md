---
"@mark1russell7/collections": patch
---

`pathSetReliability` takes the new option `interval`. When the Shannon expansion passes `maxSteps`, the result is the new kind `interval` with a low end and a high end that hold the value, in place of the kind `budget`. Each state that the expansion did not expand counts the chance of its best path (low) and the noisy-or of its paths (high). More budget gives an interval that is not wider. Without the option, the result is as before.
