import { AsyncLocalStorage } from "node:async_hooks";
import { context, createContextKey, logs, ROOT_CONTEXT, SeverityNumber, type Context, type ContextManager, type LogRecord } from "@opentelemetry/api";
import * as fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createEmitter, Emitter, type Unsubscribe } from "./events.js";

// C10: the first full mutation run found no test for the emitters of this file (167 mutants with no coverage in core).

interface Events {
  a: number;
  b: number;
}
const EVENTS = ["a", "b"] as const;
type Name = (typeof EVENTS)[number];

/** A step of the model test of an emitter. An unsubscribe names a subscription by its order of creation, modulo the count. */
type Step =
  | { readonly kind: "on"; readonly event: Name }
  | { readonly kind: "once"; readonly event: Name }
  | { readonly kind: "unsubscribe"; readonly sub: number }
  | { readonly kind: "off"; readonly event: Name | undefined }
  | { readonly kind: "emit"; readonly event: Name; readonly payload: number };

const step: fc.Arbitrary<Step> = fc.oneof(
  fc.record({ kind: fc.constantFrom("on" as const, "once" as const), event: fc.constantFrom(...EVENTS) }),
  fc.record({ kind: fc.constant("unsubscribe" as const), sub: fc.nat({ max: 9 }) }),
  fc.record({ kind: fc.constant("off" as const), event: fc.option(fc.constantFrom(...EVENTS), { nil: undefined }) }),
  fc.record({ kind: fc.constant("emit" as const), event: fc.constantFrom(...EVENTS), payload: fc.integer() }),
);

/** A subscription of the model: its event, if it is once, and if it is still active. */
interface Sub {
  readonly event: Name;
  readonly once: boolean;
  active: boolean;
}

describe("Emitter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The model: each subscription is active until its unsubscribe, an off of its event, an off of all, or its first event (once).
  it("agrees with a model of subscriptions for each sequence of steps", async () => {
    await fc.assert(
      fc.property(fc.array(step, { maxLength: 40 }), (steps) => {
        const emitter = new Emitter<Events>();
        const subs: Sub[] = [];
        const unsubscribes: Unsubscribe[] = [];
        const got: [number, number][] = [];
        const want: [number, number][] = [];
        for (const s of steps) {
          if (s.kind === "on" || s.kind === "once") {
            const id = subs.length;
            subs.push({ event: s.event, once: s.kind === "once", active: true });
            unsubscribes.push(emitter[s.kind](s.event, (payload) => got.push([id, payload])));
          } else if (s.kind === "unsubscribe") {
            if (subs.length === 0) continue;
            const id = s.sub % subs.length;
            unsubscribes[id]?.();
            subs[id]!.active = false;
          } else if (s.kind === "off") {
            emitter.off(s.event);
            for (const sub of subs) if (s.event === undefined || sub.event === s.event) sub.active = false;
          } else {
            emitter.emit(s.event, s.payload);
            subs.forEach((sub, id) => {
              if (!sub.active || sub.event !== s.event) return;
              want.push([id, s.payload]);
              if (sub.once) sub.active = false;
            });
          }
          expect(got).toEqual(want);
          for (const event of EVENTS) {
            const count = subs.filter((sub) => sub.active && sub.event === event).length;
            expect(emitter.listenerCount(event)).toBe(count);
            expect(emitter.hasListeners(event)).toBe(count > 0);
          }
          expect([...emitter.eventNames()].sort()).toEqual(EVENTS.filter((e) => subs.some((sub) => sub.active && sub.event === e)));
        }
      }),
      { numRuns: 300 },
    );
  });

  // The fault that the model test finds: the unsubscribe of an old set removed the new set of its event.
  it("keeps a new listener when an unsubscribe from before an off runs", () => {
    const emitter = new Emitter<Events>();
    const old = emitter.on("a", () => {});
    emitter.off("a");
    const got: number[] = [];
    emitter.on("a", (n) => got.push(n));
    old();
    emitter.emit("a", 1);
    expect(got).toEqual([1]);
    expect(emitter.listenerCount("a")).toBe(1);
  });

  it("calls each listener of the emit, also one that an earlier listener removes", () => {
    const emitter = new Emitter<Events>();
    const got: string[] = [];
    let second: Unsubscribe = () => {};
    emitter.on("a", () => {
      got.push("first");
      second();
      emitter.on("a", () => got.push("added"));
    });
    second = emitter.on("a", () => got.push("second"));
    emitter.emit("a", 1);
    expect(got).toEqual(["first", "second"]);
    got.length = 0;
    emitter.emit("a", 2);
    expect(got).toEqual(["first", "added"]);
  });

  it("emits a log record for the error of a listener and calls the next listeners", async () => {
    const records: LogRecord[] = [];
    const names: string[] = [];
    logs.setGlobalLoggerProvider({
      getLogger: (name) => {
        names.push(name);
        return { emit: (record) => void records.push(record), enabled: () => true };
      },
    });
    try {
      const emitter = new Emitter<Events>();
      const got: number[] = [];
      emitter.on("a", () => {
        throw new Error("boom");
      });
      emitter.on("a", (n) => got.push(n));
      emitter.emit("a", 7);
      expect(got).toEqual([7]);
      await vi.waitFor(() => expect(records).toHaveLength(1));
      expect(records[0]?.severityNumber).toBe(SeverityNumber.ERROR);
      expect(records[0]?.body).toBe("Error in event listener for 'a'");
      expect(records[0]?.attributes?.["exception.message"]).toBe("boom");
      expect(records[0]?.attributes?.["collections.event"]).toBe("a");
      expect(names).toContain("@mark1russell7/collections");
    } finally {
      logs.disable();
    }
  });

  /** The emitter of a program that did not load the log entry. `mock` replaces the log entry. */
  const freshEmitter = async (mock?: () => never): Promise<Emitter<Events>> => {
    vi.resetModules();
    if (mock !== undefined) vi.doMock("@mark1russell7/otel-ts/log", mock);
    return new (await import("./events.js")).Emitter<Events>();
  };

  it("writes the first record after the load and the next ones at once, each with the context of its emit", async () => {
    const records: LogRecord[] = [];
    const store = new AsyncLocalStorage<Context>();
    const manager: ContextManager = {
      active: () => store.getStore() ?? ROOT_CONTEXT,
      with: (ctx, fn, self, ...args) => store.run(ctx, () => fn.call(self, ...args)),
      bind: (_ctx, target) => target,
      enable: () => manager,
      disable: () => manager,
    };
    const key = createContextKey("request");
    context.setGlobalContextManager(manager);
    logs.setGlobalLoggerProvider({ getLogger: () => ({ emit: (record) => void records.push(record), enabled: () => true }) });
    try {
      const emitter = await freshEmitter();
      emitter.on("a", () => {
        throw new Error("boom");
      });
      const emitIn = (request: string): void => context.with(ROOT_CONTEXT.setValue(key, request), () => emitter.emit("a", 1));
      emitIn("one");
      emitIn("two");
      expect(records).toHaveLength(0);
      await vi.waitFor(() => expect(records).toHaveLength(2));
      emitIn("three");
      expect(records.map((record) => record.context?.getValue(key))).toEqual(["one", "two", "three"]);
    } finally {
      logs.disable();
      context.disable();
    }
  });

  it("keeps the error of a listener in an unhandled rejection when the log entry does not load, and emit does not throw", async () => {
    // vitest fails a run with an unhandled rejection, so this test takes the place of its handlers for a short time.
    const handlers = process.listeners("unhandledRejection");
    process.removeAllListeners("unhandledRejection");
    const rejected = new Promise<unknown>((resolve) => void process.once("unhandledRejection", resolve));
    try {
      const emitter = await freshEmitter(() => {
        throw new Error("offline");
      });
      const boom = new Error("boom");
      const got: number[] = [];
      emitter.on("a", () => {
        throw boom;
      });
      emitter.on("a", (n) => got.push(n));
      emitter.emit("a", 7);
      expect(got).toEqual([7]);
      const failed = (await rejected) as AggregateError;
      expect(failed.errors[0]).toBe(boom);
      expect(failed.errors).toHaveLength(2);
      expect(failed.message).toBe("Error in event listener for 'a', and the log entry did not load");
    } finally {
      for (const handler of handlers) process.on("unhandledRejection", handler);
      vi.doUnmock("@mark1russell7/otel-ts/log");
      vi.resetModules();
    }
  });

  it("adds a listener one time, so a second on of the same function changes nothing", () => {
    const emitter = createEmitter<Events>();
    const got: number[] = [];
    const listener = (n: number): void => {
      got.push(n);
    };
    emitter.on("a", listener);
    const unsubscribe = emitter.on("a", listener);
    emitter.emit("a", 1);
    expect(got).toEqual([1]);
    expect(emitter.listenerCount("a")).toBe(1);
    unsubscribe();
    expect(emitter.hasListeners("a")).toBe(false);
  });

  it("removes each listener with dispose", () => {
    const emitter = new Emitter<Events>();
    emitter.on("a", () => {});
    emitter.on("b", () => {});
    emitter.dispose();
    expect(emitter.eventNames()).toEqual([]);
  });
});
