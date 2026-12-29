/**
 * The log record for the error of an event listener.
 *
 * The log entry of the telemetry package and the OpenTelemetry API are approximately 7 KB after gzip. In most programs no
 * listener gives an error, so this module loads the log entry at the first record. The npm build keeps all the modules of
 * an entry in one file. Thus a static import puts the log entry in each program that uses the main entry.
 */

import type * as log from "@mark1russell7/otel-ts/log";

/** This function loads the log entry. The runtime keeps the module, so a second call loads nothing. */
const loadLog = (): Promise<Pick<typeof log, "diagnostics">> => import("@mark1russell7/otel-ts/log");

/**
 * This function writes a log record of OpenTelemetry for the error of a listener. The record comes after the load of the log
 * entry, so after the return of `emit`. A context manager that follows promises keeps the trace of the caller.
 *
 * When the log entry does not load, the promise rejects with an `AggregateError` that holds the two errors.
 */
export async function logListenerError(event: string, error: unknown, load: typeof loadLog = loadLog): Promise<void> {
  const message = `Error in event listener for '${event}'`;
  const { diagnostics } = await load().catch((cause: unknown) => {
    throw new AggregateError([error, cause], `${message}, and the log entry did not load`);
  });
  diagnostics("@mark1russell7/collections").error(message, error, { "collections.event": event });
}
