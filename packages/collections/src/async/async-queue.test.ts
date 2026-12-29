/**
 * The async queue against a model of plain arrays: the order, the capacity, a wait that leaves, the time-outs and the
 * close, also when a line of the queue goes past the end of its ring. Then the memory that an empty queue keeps.
 */

import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ArrayDeque } from "../impl/array-deque.js";
import { asyncQueue, type AsyncQueue } from "./async-queue.js";

type LineName = "buffer" | "putters" | "takers";
interface Ring {
  readonly _head: number;
  readonly _tail: number;
}

/** A line of the queue: its private deque. */
const lineOf = (queue: AsyncQueue<number>, name: LineName): ArrayDeque<unknown> => (queue as unknown as Record<LineName, ArrayDeque<unknown>>)[name];

/** This function tells if a line goes past the end of its ring: its last element is in a slot before its first one. */
const isWrapped = (line: ArrayDeque<unknown>): boolean => {
  const { _head, _tail } = line as unknown as Ring;
  return _tail !== 0 && _head > _tail;
};

type Step =
  | { readonly kind: "put"; readonly timeout: number | undefined }
  | { readonly kind: "cancel"; readonly percent: number }
  | { readonly kind: "advance"; readonly ms: number }
  | { readonly kind: "tryPut" | "tryTake" | "waitTake" | "drain" | "close" };

/** One step comes many times in sequence, so that the lines become long. */
const stepRuns: fc.Arbitrary<Step[]> = fc
  .tuple(
    fc.oneof(
      { weight: 5, arbitrary: fc.record({ kind: fc.constant("put" as const), timeout: fc.option(fc.integer({ min: 1, max: 40 }), { nil: undefined }) }) },
      { weight: 5, arbitrary: fc.record({ kind: fc.constantFrom("tryPut" as const, "tryTake" as const, "waitTake" as const) }) },
      { weight: 3, arbitrary: fc.record({ kind: fc.constant("cancel" as const), percent: fc.nat({ max: 99 }) }) },
      { weight: 3, arbitrary: fc.record({ kind: fc.constant("advance" as const), ms: fc.integer({ min: 1, max: 20 }) }) },
      { weight: 1, arbitrary: fc.constant({ kind: "drain" as const }) },
    ),
    fc.integer({ min: 1, max: 12 }),
  )
  .map(([step, count]) => Array.from({ length: count }, () => step));

/**
 * A long line of waits, and then waits that leave from its middle: takes that a call withdraws, or puts whose times end at
 * different moments. After the turns at the start, such a line goes past the end of its ring in most runs.
 */
const longLines: fc.Arbitrary<Step[]> = fc.oneof(
  fc.array(fc.nat({ max: 99 }), { minLength: 1, maxLength: 6 }).map((percents): Step[] => [
    { kind: "drain" },
    ...Array.from({ length: 12 }, (): Step => ({ kind: "waitTake" })),
    ...percents.map((percent): Step => ({ kind: "cancel", percent })),
  ]),
  fc.array(fc.integer({ min: 1, max: 40 }), { minLength: 12, maxLength: 12 }).map((timeouts): Step[] => [
    ...timeouts.map((timeout): Step => ({ kind: "put", timeout })),
    { kind: "advance", ms: 15 },
  ]),
);

interface WaitingPut {
  readonly id: number;
  readonly end: number;
}

/** The queue as plain arrays. `ends` has the end of each put and of each wait, by its id. */
class Model {
  buffer: number[] = [];
  putters: WaitingPut[] = [];
  takers: number[] = [];
  isClosed = false;
  now = 0;
  readonly ends = new Map<string, number | string>();
  readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  put(id: number, timeout = Infinity): void {
    if (this.isClosed) this.ends.set(`put ${id}`, "Queue is closed");
    else if (this.tryPut(id)) this.ends.set(`put ${id}`, "in");
    else this.putters.push({ id, end: this.now + timeout });
  }

  tryPut(id: number): boolean {
    if (this.isClosed) return false;
    const taker = this.takers.shift();
    if (taker !== undefined) this.ends.set(`take ${taker}`, id);
    else if (this.buffer.length < this.capacity) this.buffer.push(id);
    else return false;
    return true;
  }

  take(): number | undefined {
    const first = this.buffer.shift();
    // A waiting put goes into the free place, or straight to the taker
    const [putter] = this.putters.splice(0, 1);
    if (putter === undefined) return first;
    this.ends.set(`put ${putter.id}`, "in");
    if (first === undefined) return putter.id;
    this.buffer.push(putter.id);
    return first;
  }

  waitTake(id: number): void {
    const first = this.take();
    if (first !== undefined) this.ends.set(`take ${id}`, first);
    else if (this.isClosed) this.ends.set(`take ${id}`, "Queue is closed and empty");
    else this.takers.push(id);
  }

  advance(ms: number): void {
    this.now += ms;
    for (const { id } of this.putters.filter(({ end }) => end <= this.now)) this.ends.set(`put ${id}`, "timeout");
    this.putters = this.putters.filter(({ end }) => end > this.now);
  }

  drain(): number[] {
    const all = [...this.buffer, ...this.putters.map(({ id }) => id)];
    for (const { id } of this.putters.splice(0)) this.ends.set(`put ${id}`, "in");
    this.buffer = [];
    return all;
  }

  close(): void {
    this.isClosed = true;
    for (const { id } of this.putters.splice(0)) this.ends.set(`put ${id}`, "Queue is closed");
    for (const id of this.takers.splice(0)) this.ends.set(`take ${id}`, "Queue is closed and empty");
  }
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("AsyncQueue against a model", () => {
  it("keeps the order, the capacity, each wait that leaves and the close, also past the end of a ring", async () => {
    /** The steps that ran while a line was past the end of its ring: a take, and a wait that left from the middle. */
    const seen = { takes: 0, cancels: 0, timeouts: 0 };
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(0, 1, 3, 14, 30, Infinity),
        fc.nat({ max: 15 }),
        fc.tuple(longLines, fc.array(stepRuns, { minLength: 1, maxLength: 25 })).map(([line, others]) => [line, ...others]),
        fc.boolean(),
        async (capacity, turns, runs, closes) => {
          const queue = asyncQueue<number>({ capacity });
          const model = new Model(capacity);
          const ends = new Map<string, number | string>();
          const leaves = new Map<number, () => boolean>();
          let id = 0;
          const waitTake = (): void => {
            const own = id++;
            leaves.set(own, queue.waitTake((x) => ends.set(`take ${own}`, x), (error) => ends.set(`take ${own}`, error.message)));
            model.waitTake(own);
          };
          const put = (timeout?: number): void => {
            const own = id++;
            queue.put(own, timeout).then(
              () => ends.set(`put ${own}`, "in"),
              (error: Error) => ends.set(`put ${own}`, error.message.startsWith("Put timeout") ? "timeout" : error.message),
            );
            model.put(own, timeout);
          };

          // The first element of each line gets a place of its own in the ring
          for (let i = 0; i < turns; i++) {
            waitTake();
            put();
            put();
            expect(queue.tryTake()).toBe(model.take());
          }

          const steps: Step[] = runs.flat();
          if (closes) steps.push({ kind: "close" }, ...steps.slice(0, 40));
          for (const step of steps) {
            switch (step.kind) {
              case "put":
                put(step.timeout);
                break;
              case "tryPut":
                expect(queue.tryPut(id)).toBe(model.tryPut(id));
                id++;
                break;
              case "tryTake":
                if (isWrapped(lineOf(queue, "buffer"))) seen.takes++;
                expect(queue.tryTake()).toBe(model.take());
                break;
              case "waitTake":
                waitTake();
                break;
              case "cancel": {
                const at = Math.floor((step.percent * model.takers.length) / 100);
                const taker = model.takers[at];
                if (taker === undefined) break;
                if (at > 0 && at < model.takers.length - 1 && isWrapped(lineOf(queue, "takers"))) seen.cancels++;
                model.takers.splice(at, 1);
                expect([leaves.get(taker)!(), leaves.get(taker)!()]).toEqual([true, false]);
                break;
              }
              case "advance": {
                const middle = model.putters.slice(1, -1);
                const wrapped = isWrapped(lineOf(queue, "putters"));
                model.advance(step.ms);
                if (wrapped && middle.some(({ end }) => end <= model.now)) seen.timeouts++;
                vi.advanceTimersByTime(step.ms);
                break;
              }
              case "drain":
                expect(queue.drain()).toEqual(model.drain());
                break;
              case "close":
                queue.close();
                model.close();
            }
            // The ends of the puts come in microtasks
            for (let i = 0; i < 4; i++) await Promise.resolve();
            expect(ends).toEqual(model.ends);
            expect(queue.getStats()).toMatchObject({
              size: model.buffer.length,
              isClosed: model.isClosed,
              waitingPutters: model.putters.length,
              waitingTakers: model.takers.length,
            });
            expect(queue.tryPeek()).toBe(model.buffer[0] ?? model.putters[0]?.id);
          }
          vi.clearAllTimers();
        },
      ),
      { numRuns: 300 },
    );
    // The property is a proof only when its steps get to these states
    expect(Object.entries(seen).filter(([, count]) => count === 0)).toEqual([]);
  }, 60_000);

  it("close tells each taker, also when the call of one taker withdraws other waits", () => {
    const queue = asyncQueue<number>();
    const told: string[] = [];
    const leaves: (() => boolean)[] = [];
    const wait = (name: string, onClosed: () => void = () => undefined): void => {
      leaves.push(queue.waitTake(() => expect.unreachable(), () => (told.push(name), onClosed())));
    };
    wait("a", () => expect([leaves[0]!(), leaves[2]!()]).toEqual([false, true]));
    for (const name of ["b", "c", "d"]) wait(name);
    queue.close();
    expect(told).toEqual(["a", "b", "d"]);
    expect(queue.getStats().waitingTakers).toBe(0);
  });
});

describe("the memory of an empty queue", () => {
  const COUNT = 5_000;
  /** The slots that an empty line keeps at most. */
  const KEPT = 1024;
  const slots = (queue: AsyncQueue<number>, name: LineName): number => lineOf(queue, name).capacity;
  const quiet = (): void => undefined;
  const takeAll = (queue: AsyncQueue<number>): void => {
    while (queue.tryTake() !== undefined);
  };

  /** This function makes a line long, and checks that its storage is large. */
  const long = (name: LineName, capacity: number, add: (queue: AsyncQueue<number>, x: number) => unknown): AsyncQueue<number> => {
    const queue = asyncQueue<number>({ capacity });
    for (let x = 0; x < COUNT; x++) add(queue, x);
    expect(slots(queue, name)).toBeGreaterThanOrEqual(COUNT - 1);
    return queue;
  };

  it.each<[string, (queue: AsyncQueue<number>) => unknown]>([
    ["a take of each element", takeAll],
    ["a drain", (queue) => queue.drain()],
  ])("%s gives the storage of the elements back", (_, empty) => {
    const queue = long("buffer", Infinity, (own, x) => own.tryPut(x));
    empty(queue);
    expect([queue.size, slots(queue, "buffer") <= KEPT]).toEqual([0, true]);
    expect([queue.tryPut(1), queue.tryTake()]).toEqual([true, 1]);
  });

  it.each<[string, number, (queue: AsyncQueue<number>) => unknown]>([
    ["a direct take of each element", 0, takeAll],
    ["a take of each element through the buffer", 1, takeAll],
    ["a drain", 0, (queue) => queue.drain()],
    ["a close", 0, (queue) => queue.close()],
    ["the time-out of each put", 0, () => vi.advanceTimersByTime(10)],
  ])("%s gives the storage of the waiting puts back", (_, capacity, empty) => {
    const queue = long("putters", capacity, (own, x) => void own.put(x, 10).catch(quiet));
    empty(queue);
    expect([queue.getStats().waitingPutters, slots(queue, "putters") <= KEPT]).toEqual([0, true]);
  });

  it.each<[string, (queue: AsyncQueue<number>, leaves: readonly (() => boolean)[]) => unknown]>([
    ["a put for each taker", (queue) => Array.from({ length: COUNT }, (_, x) => queue.tryPut(x))],
    ["a withdrawal of each wait", (_, leaves) => leaves.map((leave) => leave())],
    ["a close", (queue) => queue.close()],
  ])("%s gives the storage of the waiting takers back", (_, empty) => {
    const leaves: (() => boolean)[] = [];
    const queue = long("takers", Infinity, (own) => leaves.push(own.waitTake(quiet, quiet)));
    empty(queue, leaves);
    expect([queue.getStats().waitingTakers, slots(queue, "takers") <= KEPT]).toEqual([0, true]);
  });

  it("a line of a usual length keeps its storage, so it makes no new one", () => {
    const queue = asyncQueue<number>();
    for (let x = 0; x < 1_000; x++) queue.tryPut(x);
    const line = lineOf(queue, "buffer");
    takeAll(queue);
    expect(lineOf(queue, "buffer")).toBe(line);
    expect(line.capacity).toBe(KEPT);
  });
});
