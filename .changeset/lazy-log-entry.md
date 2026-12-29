---
"@mark1russell7/collections": patch
---

The main entry loads the log entry of `@mark1russell7/otel-ts` only when an event listener gives an error. Before, each program that imported one name of the main entry, for example `priorityQueue`, also got the log entry and the OpenTelemetry API: approximately 7 KB after gzip.

The log record of such an error now comes after `emit` returns, when the log entry is loaded. Its content does not change. A context manager that follows promises, as the one of Node.js does, keeps the trace of the caller in the record.
