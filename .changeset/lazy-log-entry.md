---
"@mark1russell7/collections": patch
---

The main entry loads the log entry of `@mark1russell7/otel-ts` only when an event listener gives an error. Before, each program that imported one name of the main entry, for example `priorityQueue`, also got the log entry and the OpenTelemetry API: approximately 7 KB after gzip.

The first log record of such an error now comes after `emit` returns, when the log entry is loaded. The next records come at once, as before. The content of a record does not change. A context manager that follows promises, as the one of Node.js does, keeps the trace of the caller in the first record.

When the log entry does not load, the error of the listener is an unhandled rejection, so it is not lost.
