/**
 * The log record for the error of an event listener.
 *
 * The log entry of the telemetry package and the OpenTelemetry API are approximately 7 KB after gzip. In most programs no
 * listener gives an error, so this module loads the log entry at the first record. The npm build keeps all the modules of
 * an entry in one file. Thus a static import puts the log entry in each program that uses the main entry.
 */

import type { diagnostics, Diagnostics } from "@mark1russell7/otel-ts/log";

/** The logger of this package. It is present after the first load of the log entry. */
let logger: Diagnostics | undefined;

/** This function loads the log entry. */
const loadLog = (): Promise<{ readonly diagnostics: typeof diagnostics }> => import("@mark1russell7/otel-ts/log");

/**
 * This function writes a log record of OpenTelemetry for the error of a listener. The first call loads the log entry, so its
 * record comes after the function returns. A context manager that follows promises keeps the trace of the caller in it, and
 * a manager with a plain stack does not. After the load, each call writes its record at once.
 *
 * When the log entry does not load, the promise rejects with an `AggregateError` that holds the two errors. Thus the error of
 * the listener is not lost. `reportListenerError` has the same rule.
 */
export function logListenerError(event: string, error: unknown, load: typeof loadLog = loadLog): Promise<void> | void {
  const message = `Error in event listener for '${event}'`;
  const write = (log: Diagnostics): void => void log.error(message, error, { "collections.event": event });
  if (logger !== undefined) return write(logger);
  return load().then(
    (entry) => write((logger ??= entry.diagnostics("@mark1russell7/collections"))),
    (cause: unknown) => {
      throw new AggregateError([error, cause], `${message}, and the log entry did not load`);
    },
  );
}
