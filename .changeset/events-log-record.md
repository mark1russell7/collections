---
"@mark1russell7/collections": patch
---

The error of an event listener goes to a log record of OpenTelemetry, not to `console.error`.

- `Emitter.emit` catches the error of a listener as before, and the next listeners still get the event.
- The record comes from `diagnostics("@mark1russell7/collections")` of `@mark1russell7/otel-ts/log`. Its severity is ERROR, and its attributes have the exception type and message and `collections.event`.
- With no logger provider, the record goes nowhere. Before, each error wrote a line to stderr.

PATCH: a diagnostic changes its sink. The API does not change.
