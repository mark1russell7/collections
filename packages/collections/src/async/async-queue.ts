/**
 * AsyncQueue - An async iterable queue with backpressure support.
 *
 * The queue is for producer-consumer patterns where producers can wait when
 * the queue is full and consumers can wait when the queue is empty.
 * This module implements AsyncIterable for use with for-await-of loops.
 *
 * @example
 * const queue = asyncQueue<number>({ capacity: 10 })
 *
 * // Producer
 * await queue.put(42) // Waits if queue is full
 *
 * // Consumer
 * const value = await queue.take() // Waits if queue is empty
 *
 * // Async iteration
 * for await (const value of queue) {
 *   console.log(value)
 * }
 */

import { ArrayDeque } from "../impl/array-deque.js";
import type { AsyncQueue as IAsyncQueue } from "../interfaces/queue.js";

/** The text of the error of a put, a new one or a waiting one, on a closed queue. */
const CLOSED = "Queue is closed";

/** The text of the error of a take, a peek or a wait on a queue that is closed and empty. */
const CLOSED_AND_EMPTY = "Queue is closed and empty";

/** The largest storage that an empty line keeps, in slots. A line in a normal use then makes no new storage. */
const KEPT_SLOTS = 1024;

/** This function gives the line to use next. An empty line with a large storage gives its memory back: a new line replaces it. */
const released = <E>(line: ArrayDeque<E>): ArrayDeque<E> => (line.isEmpty && line.capacity > KEPT_SLOTS ? new ArrayDeque<E>() : line);

/**
 * Options for making an AsyncQueue.
 */
export interface AsyncQueueOptions {
  /**
   * The maximum number of elements: a whole number of 0 or more, or `Infinity` for no bound.
   * Any other value gives a `RangeError`.
   * @default Infinity
   */
  capacity?: number;

  /**
   * Timeout for put/take operations in milliseconds.
   * @default undefined (no timeout)
   */
  timeout?: number;
}

/**
 * Resolver for waiting operations.
 */
interface Resolver<T> {
  resolve: (value: T) => void;
  reject: (reason: any) => void;
  timeoutId?: ReturnType<typeof setTimeout>;
}

/** A waiting put: it keeps its element until the queue takes it. */
interface Putter<T> extends Resolver<void> {
  element: T;
}

/**
 * AsyncQueue<T> - Thread-safe async queue with backpressure.
 *
 * Features:
 * - Blocking put() when full (backpressure)
 * - Blocking take() when empty
 * - AsyncIterable support
 * - Graceful closing
 * - Timeouts
 *
 * Perfect for:
 * - Producer-consumer patterns
 * - Rate limiting
 * - Task queues
 * - Stream processing
 */
export class AsyncQueue<T> implements IAsyncQueue<T> {
  // Each line is a ring buffer, so the removal of its first entry moves no other entry
  private buffer = new ArrayDeque<T>();
  private putters = new ArrayDeque<Putter<T>>();
  private takers = new ArrayDeque<Resolver<T>>();
  /** The calls of `peek` that wait: they see the next element, but they do not take it. */
  private peekers: Resolver<T>[] = [];
  private _isClosed = false;
  private readonly capacity: number;
  private readonly defaultTimeout?: number;

  constructor(options: AsyncQueueOptions = {}) {
    const capacity = options.capacity ?? Infinity;
    // A capacity of -1, 1.5 or NaN gave a wrong remainingCapacity, or each put waited with no end.
    if (capacity !== Infinity && !(Number.isInteger(capacity) && capacity >= 0)) {
      throw new RangeError(`The capacity must be a whole number of 0 or more, or Infinity: ${String(capacity)}`);
    }
    this.capacity = capacity;
    if (options.timeout !== undefined) {
      this.defaultTimeout = options.timeout;
    }
  }

  // ========================================================================
  // Size and state
  // ========================================================================

  get size(): number {
    return this.buffer.size;
  }

  get isEmpty(): boolean {
    return this.buffer.isEmpty;
  }

  get isFull(): boolean {
    return this.buffer.size >= this.capacity;
  }

  get isClosed(): boolean {
    return this._isClosed;
  }

  get remainingCapacity(): number {
    return this.capacity === Infinity ? Infinity : this.capacity - this.buffer.size;
  }

  // ========================================================================
  // Blocking operations
  // ========================================================================

  /**
   * This method adds an element to the queue.
   * If the queue is full, waits until space is available. With a capacity of 0, it waits until
   * a taker takes the element (a rendezvous).
   *
   * @throws Error if queue is closed
   * @throws Error if timeout expires
   */
  async put(element: T, timeout?: number): Promise<void> {
    if (this._isClosed) {
      throw new Error(CLOSED);
    }
    if (this.tryPutNow(element)) {
      return;
    }

    // A waiting peek sees the element of a waiting put (a capacity of 0)
    this.wakePeekers(element);

    // Queue is full: wait with the element. (Before, a waiting putter kept only its resolve
    // function, so its element was dropped when space came: BUGS-2026-07 C11.)
    return new Promise<void>((resolve, reject) => {
      const putter: Putter<T> = { element, resolve, reject };
      const timeoutMs = timeout ?? this.defaultTimeout;
      if (timeoutMs !== undefined) {
        putter.timeoutId = setTimeout(() => {
          this.withdrawPutter(putter);
          reject(new Error(`Put timeout after ${timeoutMs}ms`));
        }, timeoutMs);
      }
      this.putters.addLast(putter);
    });
  }

  /**
   * This method removes an element from the queue and gives it.
   * If the queue is empty, waits until an element is available.
   *
   * @throws Error if queue is closed and empty
   * @throws Error if timeout expires
   */
  async take(timeout?: number): Promise<T> {
    const next = this.takeNow();
    if (next.found) {
      return next.element;
    }

    // If closed and empty, throw
    if (this._isClosed) {
      throw new Error(CLOSED_AND_EMPTY);
    }

    // Wait for an element
    return new Promise<T>((resolve, reject) => {
      const taker: Resolver<T> = { resolve, reject };
      const timeoutMs = timeout ?? this.defaultTimeout;
      if (timeoutMs !== undefined) {
        taker.timeoutId = setTimeout(() => {
          this.withdrawTaker(taker);
          reject(new Error(`Take timeout after ${timeoutMs}ms`));
        }, timeoutMs);
      }
      this.takers.addLast(taker);
    });
  }

  /**
   * This method waits for the next element, as `take` does, but it gives the element to
   * `onElement` and the closure of the queue to `onClosed`. These calls are synchronous: they
   * occur in the call that adds the element or closes the queue. The method has no timeout.
   *
   * The function that it gives withdraws the wait. A withdrawn wait gets no element, so no
   * element goes to a taker that left. `select` races its cases with this method.
   *
   * @returns A function that withdraws the wait. It gives true when the wait had no element yet.
   */
  waitTake(onElement: (element: T) => void, onClosed: (error: Error) => void): () => boolean {
    const next = this.takeNow();
    if (next.found) {
      onElement(next.element);
      return () => false;
    }
    if (this._isClosed) {
      onClosed(new Error(CLOSED_AND_EMPTY));
      return () => false;
    }
    const taker: Resolver<T> = { resolve: onElement, reject: onClosed };
    this.takers.addLast(taker);
    return () => this.withdrawTaker(taker);
  }

  // ========================================================================
  // Non-blocking operations
  // ========================================================================

  /**
   * This method tries to add an element without waiting.
   * This method gives false if queue is full (with a capacity of 0: if no taker waits).
   */
  tryPut(element: T): boolean {
    if (this._isClosed) {
      return false;
    }
    return this.tryPutNow(element);
  }

  /**
   * This method tries to remove an element without waiting.
   * This method gives undefined if queue is empty.
   */
  tryTake(): T | undefined {
    const next = this.takeNow();
    return next.found ? next.element : undefined;
  }

  /** This method gives the element to a waiting taker, or puts it in the buffer when there is space. */
  private tryPutNow(element: T): boolean {
    // A waiting taker gets the element directly (the buffer is empty when a taker waits)
    const taker = this.takers.pollFirst();
    if (taker) {
      this.takers = released(this.takers);
      this.wakePeekers(element);
      this.clearTimeout(taker);
      taker.resolve(element);
      return true;
    }
    if (this.buffer.size < this.capacity) {
      this.buffer.addLast(element);
      this.wakePeekers(element);
      return true;
    }
    return false;
  }

  /** Each waiting peek gets the element, which stays where it is. */
  private wakePeekers(element: T): void {
    const peekers = this.peekers;
    this.peekers = [];
    for (const peeker of peekers) {
      this.clearTimeout(peeker);
      peeker.resolve(element);
    }
  }

  /**
   * This method takes the next element: from the buffer (then a waiting putter moves its element into the
   * buffer), or directly from a waiting putter (a capacity of 0). (Before, the direct path
   * released the putter but did not give its element to the taker, so the taker waited forever:
   * BUGS-2026-07 C11.)
   */
  private takeNow(): { found: true; element: T } | { found: false } {
    if (!this.buffer.isEmpty) {
      const element = this.buffer.removeFirst();
      this.admitPutter();
      this.buffer = released(this.buffer);
      return { found: true, element };
    }
    const putter = this.putters.pollFirst();
    if (putter) {
      this.putters = released(this.putters);
      this.clearTimeout(putter);
      putter.resolve();
      return { found: true, element: putter.element };
    }
    return { found: false };
  }

  // ========================================================================
  // Peeking
  // ========================================================================

  /**
   * This method gives the next element without removing it.
   * Waits if queue is empty.
   */
  async peek(): Promise<T> {
    if (!this.buffer.isEmpty) {
      return this.buffer.peekFirst();
    }
    if (!this.putters.isEmpty) {
      return this.putters.peekFirst().element;
    }

    if (this._isClosed) {
      throw new Error(CLOSED_AND_EMPTY);
    }

    // Wait for the next element without a take. (Before, peek took the element and put it back
    // at the front: a take that waited after it kept waiting, and the order changed: audit pass 2.)
    return new Promise<T>((resolve, reject) => {
      const peeker: Resolver<T> = { resolve, reject };
      const timeoutMs = this.defaultTimeout;
      if (timeoutMs !== undefined) {
        peeker.timeoutId = setTimeout(() => {
          const index = this.peekers.indexOf(peeker);
          if (index !== -1) {
            this.peekers.splice(index, 1);
          }
          reject(new Error(`Peek timeout after ${timeoutMs}ms`));
        }, timeoutMs);
      }
      this.peekers.push(peeker);
    });
  }

  /**
   * This method gives the next element without waiting.
   * This method gives undefined if queue is empty.
   */
  tryPeek(): T | undefined {
    return this.buffer.isEmpty ? this.putters.peekFirstOrUndefined()?.element : this.buffer.peekFirst();
  }

  // ========================================================================
  // Closing and draining
  // ========================================================================

  /**
   * This method closes the queue. No more elements can be added.
   * Existing elements can still be consumed.
   */
  close(): void {
    this._isClosed = true;

    // Reject all waiting putters
    for (const putter of this.putters) {
      this.clearTimeout(putter);
      putter.reject(new Error(CLOSED));
    }
    this.putters = new ArrayDeque();

    // Wake up takers if queue is empty
    if (this.buffer.isEmpty) {
      // A taker leaves the line before its call, because the call can withdraw the wait of another taker
      for (let taker = this.takers.pollFirst(); taker; taker = this.takers.pollFirst()) {
        this.clearTimeout(taker);
        taker.reject(new Error(CLOSED_AND_EMPTY));
      }
      this.takers = released(this.takers);
      for (const peeker of this.peekers) {
        this.clearTimeout(peeker);
        peeker.reject(new Error(CLOSED_AND_EMPTY));
      }
      this.peekers = [];
    }
  }

  /**
   * This method drains all elements into an array.
   * This method gives immediately with current elements.
   */
  drain(): T[] {
    // The buffer, then the elements of the waiting putters, in order. (Before, the waiting
    // putters were released but their elements were dropped.)
    const elements = this.buffer.toArray();
    this.buffer = new ArrayDeque();
    for (const putter of this.putters) {
      this.clearTimeout(putter);
      putter.resolve();
      elements.push(putter.element);
    }
    this.putters = new ArrayDeque();
    return elements;
  }

  // ========================================================================
  // Async iteration
  // ========================================================================

  /**
   * Async iterator that yields elements as they become available.
   * Stops when queue is closed and empty.
   */
  async *[Symbol.asyncIterator](): AsyncIterator<T> {
    while (true) {
      const next = this.takeNow();
      if (next.found) {
        yield next.element;
      } else if (this._isClosed) {
        break;
      } else {
        let element: T;
        try {
          element = await this.take();
        } catch (error) {
          // The queue was closed while the iterator waited
          if (this._isClosed) break;
          throw error;
        }
        yield element;
      }
    }
  }

  // ========================================================================
  // Private helpers
  // ========================================================================

  /** This method removes a putter that no longer waits. */
  private withdrawPutter(putter: Putter<T>): void {
    this.putters.remove(putter);
    this.putters = released(this.putters);
  }

  /** This method removes a taker that no longer waits. It gives false when the taker left the line before. */
  private withdrawTaker(taker: Resolver<T>): boolean {
    const waited = this.takers.remove(taker);
    this.takers = released(this.takers);
    return waited;
  }

  /** When the buffer has space, the first waiting putter moves its element into it. */
  private admitPutter(): void {
    if (!this.putters.isEmpty && this.buffer.size < this.capacity) {
      const putter = this.putters.removeFirst();
      this.putters = released(this.putters);
      this.clearTimeout(putter);
      this.buffer.addLast(putter.element);
      putter.resolve();
    }
  }

  private clearTimeout(resolver: Resolver<any>): void {
    if (resolver.timeoutId) {
      clearTimeout(resolver.timeoutId);
    }
  }

  // ========================================================================
  // Utility methods
  // ========================================================================

  /**
   * This method gives statistics about the queue.
   */
  getStats() : {
    size: number;
    capacity: number;
    isEmpty: boolean;
    isFull: boolean;
    isClosed: boolean;
    waitingPutters: number;
    waitingTakers: number;
    remainingCapacity: number;
  } {
    return {
      size: this.size,
      capacity: this.capacity,
      isEmpty: this.isEmpty,
      isFull: this.isFull,
      isClosed: this._isClosed,
      waitingPutters: this.putters.size,
      waitingTakers: this.takers.size,
      remainingCapacity: this.remainingCapacity,
    };
  }

  toString(): string {
    return `AsyncQueue[size=${this.size}, capacity=${this.capacity}, closed=${this._isClosed}]`;
  }
}

/**
 * Factory function to make an AsyncQueue.
 *
 * @throws RangeError if the capacity is not a whole number of 0 or more, or `Infinity`
 *
 * @example
 * const queue = asyncQueue<number>({ capacity: 100 })
 * await queue.put(42)
 * const value = await queue.take()
 */
export function asyncQueue<T>(options?: AsyncQueueOptions): AsyncQueue<T> {
  return new AsyncQueue<T>(options);
}
