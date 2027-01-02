---
# The command `api-report update` writes this file from the report of the package. Do not edit it.
title: "Each export of @mark1russell7/collections"
description: "Each entry point of @mark1russell7/collections, with its exports and their declarations."
---

The report of the API of the package makes this page, so the page and the package have the same names. Each section is one entry point. A declaration shows one time, in the first section that has it.

## `@mark1russell7/collections`

```ts
import {
  ArrayDeque, ArrayDequeOptions, ArrayList, ArrayListOptions, Async, AsyncQueue, AsyncQueueOptions,
  Bounded, BoundedCollection, type BoundedOptions, Collection, CollectionEvents, Collector, Compare,
  type Deque, DequeEvents, ElementRemoval, Emitter, Entry, Eq, EventMap, Evented, Hash, HashMap,
  HashMapOptions, HashSet, HashSetOptions, type IAsyncQueue, type IPriorityQueue, IntegerRange,
  type KeyCheckOptions, type KeyedItem, LRUCache, LRUCacheOptions, LRUOptions, LRUSizeBound,
  LinkedHashMap, LinkedHashMapOptions, LinkedList, LinkedListOptions, List, ListEvents, Listener,
  type ListenerErrorHandler, LockMode, LockOptions, LruMemo, MapEvents, MapLike, MapRemoval,
  Middleware, NavigableMap, NavigableSet, OverflowContext, OverflowHandler, OverflowPolicy,
  PartsLimit, type Point, PriorityQueue, PriorityQueueOptions, type Queue, QueueEvents,
  RandomAccess, RangeSet, Readonly, ReadonlyCollection, ReadonlyList, ReadonlyMapLike,
  ReadonlyOptions, type ReadonlyQueue, ReadonlySet, RemovalChannel, RemovalReason, RemovalSource,
  RwLock, SafeDequeOperations, SafeListOperations, SafeMapOperations, SafeQueueOperations,
  Semaphore, Set, Settled, SortedMap, SortedSet, Stack, StorageListeners, type SummaryLocation,
  type SummaryMonoid, type SummaryNode, type SummarySearch, type SummarySpec, SummaryStatistics,
  SummaryTree, type SummaryTreeRecord, TTLCache, TTLOptions, TreeMap, TreeMapOptions, TreeSet,
  TreeSetOptions, UniqueKeysOptions, Unsubscribe, addRange, arrayDeque, arrayList, asSettled,
  asyncQueue, average, averagingNumber, blockMethods, booleanCompare, bounded, boundedDeque,
  boundedList, boundedMap, boundedQueue, buildList, buildMap, bundle, chunk, collect,
  collectToArray, collectToList, collectToMap, collectToSet, combineHashes, compareKeys, comparing,
  comparingKey, compose, concat, count, counting, createEmitter, dateCompare, deepEq,
  defaultCompare, defaultEq, defaultHash, delegate, distinct, distinctConsecutive, dropIndex,
  emptyList, emptyMap, emptyQueue, enhanceMethod, enumerate, eqBy, evented, eventedDeque,
  eventedList, eventedMap, eventedQueue, every, filter, filtering, find, first, flatMap,
  flatMapping, flatten, groupBy, groupingBy, groupingByWith, hasCapability, hashBy, hashMap,
  hashNumber, hashSet, hashString, immutableListOf, immutableMapOf, interceptMethods,
  intersectRanges, isIntegerRange, isValidKey, iterToMap, joining, keyBetween, keysBetween,
  keysForDrop, last, linkedHashMap, linkedList, listOf, lruCache, lruMap, lruMemo, map, mapOf,
  mapping, max, maxBy, min, minBy, missingRanges, nCopies, none, normalizeRanges, nullsFirst,
  nullsLast, numberCompare, partition, partitioningBy, partsOf, pipe, planChunks, priorityQueue,
  queueOf, range, rangeLength, rangeTo, readWriteLock, readonly, readonlyCollection, readonlyList,
  readonlyMap, readonlyQueue, reduce, reducing, reducingWith, removalSource, removals, removalsOf,
  removeRange, reportListenerError, reverse, reversed, rwLock, safeDeque, safeList, safeMap,
  safeQueue, scan, semaphore, shallowEq, singletonList, singletonMap, skip, skipWhile, some, sort,
  stringCompare, stringCompareIgnoreCase, subtractRanges, sum, summarizingNumber, summaryTree,
  summingNumber, synchronized, synchronizedCollection, synchronizedList, synchronizedMap,
  synchronizedSet, take, takeWhile, tap, teeing, thenComparing, toArray, toList, toMap, toSet,
  treeMap, treeSet, ttlCache, ttlCollection, ttlMap, unionRanges, uniqueKeys, window, zip,
} from "@mark1russell7/collections";
```

````ts
/**
 * ArrayDeque<T> - Ring buffer implementation of Deque.
 *
 * This class uses a circular array to give O(1) operations at both ends.
 * The array grows automatically when full.
 *
 * Not thread-safe. Use synchronized() behavior for concurrent access.
 */
class ArrayDeque<T> implements Deque<T> {
  constructor(options?: ArrayDequeOptions<T>);
  get size(): number;
  get isEmpty(): boolean;
  get eq(): Eq<T>;
  addFirst(element: T): void;
  offerFirst(element: T): boolean;
  removeFirst(): T;
  pollFirst(): T | undefined;
  peekFirst(): T;
  peekFirstOrUndefined(): T | undefined;
  addLast(element: T): void;
  offerLast(element: T): boolean;
  removeLast(): T;
  pollLast(): T | undefined;
  peekLast(): T;
  peekLastOrUndefined(): T | undefined;
  push(element: T): void;
  pop(): T;
  offer(element: T): boolean;
  poll(): T;
  peek(): T;
  peekOrUndefined(): T | undefined;
  pollOrUndefined(): T | undefined;
  enqueue(element: T): boolean;
  dequeue(): T;
  add(element: T): boolean;
  addAll(other: Iterable<T>): boolean;
  contains(element: T): boolean;
  containsAll(other: Iterable<T>): boolean;
  remove(element: T): boolean;
  removeAll(other: Iterable<T>): boolean;
  retainAll(other: Iterable<T>): boolean;
  clear(): void;
  [Symbol.iterator](): Iterator<T>;
  forEach(action: (element: T, index: number) => void): void;
  toArray(): T[];
  get capacity(): number;
  toString(): string;
}

/** Options for making an ArrayDeque. */
interface ArrayDequeOptions<T> {
  initialCapacity?: number;
  eq?: Eq<T>;
}

/**
 * ArrayList<T> - Resizable array implementation of the List interface.
 *
 * This class gives fast random access (O(1)) and fast append (amortized O(1)).
 * Insertion and removal in the middle shift elements (O(n)).
 *
 * This is the most commonly used list implementation.
 */
class ArrayList<T> implements List<T>, RandomAccess {
  readonly supportsRandomAccess: true;
  constructor(options?: ArrayListOptions<T>);
  get size(): number;
  get isEmpty(): boolean;
  get capacity(): number;
  get eq(): Eq<T>;
  get(index: number): T;
  set(index: number, element: T): T;
  contains(element: T): boolean;
  indexOf(element: T, fromIndex?: number): number;
  lastIndexOf(element: T, fromIndex?: number): number;
  containsAll(other: Iterable<T>): boolean;
  add(element: T): boolean;
  push(element: T): void;
  unshift(element: T): void;
  insert(index: number, element: T): void;
  insertAll(index: number, other: Iterable<T>): boolean;
  addAll(other: Iterable<T>): boolean;
  remove(element: T): boolean;
  removeAt(index: number): T;
  pop(): T;
  shift(): T;
  removeRange(fromIndex: number, toIndex: number): void;
  removeAll(other: Iterable<T>): boolean;
  retainAll(other: Iterable<T>): boolean;
  clear(): void;
  sort(compare?: Compare<T>): void;
  reverse(): void;
  first(): T;
  last(): T;
  subList(fromIndex: number, toIndex: number): List<T>;
  [Symbol.iterator](): Iterator<T>;
  forEach(action: (element: T, index: number) => void): void;
  toArray(): T[];
  ensureCapacity(minCapacity: number): void;
  trimToSize(): void;
}

/** Options for making an ArrayList. */
interface ArrayListOptions<T> {
  initialCapacity?: number;
  eq?: Eq<T>;
}

/** Marker interface for collections that support async operations. */
interface Async<T> {
  [Symbol.asyncIterator](): AsyncIterator<T>;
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
class AsyncQueue<T> implements IAsyncQueue<T> {
  constructor(options?: AsyncQueueOptions);
  get size(): number;
  get isEmpty(): boolean;
  get isFull(): boolean;
  get isClosed(): boolean;
  get remainingCapacity(): number;
  put(element: T, timeout?: number): Promise<void>;
  take(timeout?: number): Promise<T>;
  waitTake(onElement: (element: T) => void, onClosed: (error: Error) => void): () => boolean;
  tryPut(element: T): boolean;
  tryTake(): T | undefined;
  peek(): Promise<T>;
  tryPeek(): T | undefined;
  close(): void;
  drain(): T[];
  [Symbol.asyncIterator](): AsyncIterator<T>;
  getStats(): {
    size: number;
    capacity: number;
    isEmpty: boolean;
    isFull: boolean;
    isClosed: boolean;
    waitingPutters: number;
    waitingTakers: number;
    remainingCapacity: number;
  };
  toString(): string;
}

/** Options for making an AsyncQueue. */
interface AsyncQueueOptions {
  capacity?: number;
  timeout?: number;
}

/** Bounded collection - has a maximum capacity. */
interface Bounded {
  readonly capacity: number;
  readonly isFull: boolean;
  readonly remainingCapacity: number;
}

/** Marker interface for collections that are bounded. */
interface BoundedCollection {
  readonly capacity: number;
  readonly isFull: boolean;
  readonly remainingCapacity: number;
}

/** Options for bounded behavior. */
interface BoundedOptions<T> {
  capacity: number;
  policy?: OverflowPolicy;
  onOverflow?: OverflowHandler<T>;
  clock?: Clock;
}

/**
 * Collection<T> - The root interface for mutable collections.
 *
 * Mirrors java.util.Collection with mutation operations.
 * All mutable collections must extend this or a more specific interface.
 */
interface Collection<T> extends ReadonlyCollection<T> {
  add(element: T): boolean;
  addAll(other: Iterable<T>): boolean;
  remove(element: T): boolean;
  removeAll(other: Iterable<T>): boolean;
  retainAll(other: Iterable<T>): boolean;
  clear(): void;
}

/** Generic collection events. */
interface CollectionEvents<T> {
  add: {
    value: T;
  };
  remove: {
    value: T;
    reason?: RemovalReason;
  };
  clear: {};
}

/**
 * A Collector represents a mutable reduction operation.
 *
 * @template T - The type of input elements
 * @template A - The mutable accumulation type
 * @template R - The final result type
 */
interface Collector<T, A, R> {
  supplier: () => A;
  accumulator: (acc: A, element: T) => A;
  combiner?: (acc1: A, acc2: A) => A;
  finisher: (acc: A) => R;
}

/**
 * Comparison function for ordering values.
 * This type gives:
 * - negative number if a < b
 * - zero if a === b
 * - positive number if a > b
 *
 * The function must be transitive and consistent with equality.
 *
 * @example
 * const numberCompare: Compare<number> = (a, b) => a - b
 * const reverseCompare = <T>(cmp: Compare<T>): Compare<T> => (a, b) => cmp(b, a)
 */
type Compare<T> = (a: T, b: T) => number;

/**
 * Deque<T> - Double-ended queue.
 *
 * Mirrors java.util.Deque.
 * This type supports insertion and removal at both ends.
 * This type operates as a queue (FIFO) or a stack (LIFO).
 */
interface Deque<T> extends Queue<T> {
  addFirst(element: T): void;
  offerFirst(element: T): boolean;
  removeFirst(): T;
  pollFirst(): T | undefined;
  peekFirst(): T;
  peekFirstOrUndefined(): T | undefined;
  addLast(element: T): void;
  offerLast(element: T): boolean;
  removeLast(): T;
  pollLast(): T | undefined;
  peekLast(): T;
  peekLastOrUndefined(): T | undefined;
  push(element: T): void;
  pop(): T;
}

/** Events emitted by Deque collections. */
interface DequeEvents<T> {
  addFirst: {
    value: T;
  };
  addLast: {
    value: T;
  };
  removeFirst: {
    value: T;
    reason?: RemovalReason;
  };
  removeLast: {
    value: T;
    reason?: RemovalReason;
  };
  remove: {
    value: T;
    index: number;
  };
  clear: {};
}

/**
 * A removal of an element: the element and the end that it left. A removal from a collection with no ends,
 * for example by `ttlCollection`, has no `end`.
 */
interface ElementRemoval<T> {
  readonly value: T;
  readonly end?: "first" | "last";
  readonly reason: RemovalReason;
}

/**
 * Type-safe event emitter.
 *
 * This class supports subscribing to events, emitting events, and managing listeners.
 * All event names and payloads are type-checked at compile time.
 *
 * @example
 * interface ListEvents<T> {
 *   add: { value: T; index: number }
 *   remove: { value: T; index: number }
 *   clear: {}
 * }
 *
 * const emitter = new Emitter<ListEvents<number>>()
 *
 * const unsub = emitter.on('add', ({ value, index }) => {
 *   console.log(`Added ${value} at ${index}`)
 * })
 *
 * emitter.emit('add', { value: 42, index: 0 })
 * unsub() // Unsubscribe
 */
class Emitter<E extends EventMap> {
  on<K extends keyof E>(event: K, listener: Listener<E[K]>): Unsubscribe;
  once<K extends keyof E>(event: K, listener: Listener<E[K]>): Unsubscribe;
  emit<K extends keyof E>(event: K, payload: E[K]): void;
  off<K extends keyof E>(event?: K): void;
  listenerCount<K extends keyof E>(event: K): number;
  eventNames(): (keyof E)[];
  hasListeners<K extends keyof E>(event: K): boolean;
  dispose(): void;
}

/**
 * Entry<K, V> - An immutable key-value pair from a map.
 *
 * Unlike java.util.Map.Entry which has setValue(), our entries are immutable
 * snapshots. To update a value, use map.set(key, newValue) instead.
 *
 * This prevents accidental mutation and makes entries safe to share.
 */
interface Entry<K, V> {
  readonly key: K;
  readonly value: V;
}

/**
 * Equality comparison function.
 * This type gives true if two values are considered equal.
 *
 * @example
 * const primitiveEq: Eq<number> = (a, b) => a === b
 * const objectEq: Eq<Person> = (a, b) => a.id === b.id
 */
type Eq<T> = (a: T, b: T) => boolean;

/**
 * Event map defining event names and their payload types.
 *
 * @example
 * interface MyEvents {
 *   add: { value: number; index: number }
 *   remove: { value: number }
 *   clear: {}
 * }
 */
type EventMap = Record<string, any>;

/**
 * Marker interface for collections that support events.
 * Middleware can use this to detect event capability.
 */
interface Evented<E extends Record<string, any>> {
  on<K extends keyof E>(event: K, handler: (payload: E[K]) => void): () => void;
}

/**
 * Hash function for making hash codes.
 * This type gives a 32-bit integer hash of the value.
 *
 * The function must satisfy: if eq(a, b) === true, then hash(a) === hash(b)
 *
 * @example
 * const stringHash: Hash<string> = (s) => {
 *   let h = 0;
 *   for (let i = 0; i < s.length; i++) {
 *     h = ((h << 5) - h) + s.charCodeAt(i);
 *     h = h & h; // Convert to 32-bit integer
 *   }
 *   return h;
 * }
 */
type Hash<T> = (value: T) => number;

/**
 * HashMap<K, V> - Hash table implementation with custom equality/hashing.
 *
 * This class uses separate chaining for collision resolution.
 * The map resizes when its load factor is more than the threshold.
 *
 * Not thread-safe. Use synchronized() behavior for concurrent access.
 */
class HashMap<K, V> implements MapLike<K, V> {
  constructor(options?: HashMapOptions<K, V>);
  get size(): number;
  get isEmpty(): boolean;
  get keyEq(): Eq<K>;
  get valueEq(): Eq<V>;
  has(key: K): boolean;
  get(key: K): V;
  getOrUndefined(key: K): V | undefined;
  getOrDefault(key: K, defaultValue: V): V;
  containsValue(value: V): boolean;
  set(key: K, value: V): V | undefined;
  setIfAbsent(key: K, value: V): V;
  delete(key: K): V | undefined;
  deleteEntry(key: K, value: V): boolean;
  replace(key: K, value: V): V | undefined;
  replaceEntry(key: K, oldValue: V, newValue: V): boolean;
  computeIfAbsent(key: K, mappingFunction: (key: K) => V): V;
  computeIfPresent(key: K, remappingFunction: (key: K, value: V) => V | undefined): V | undefined;
  compute(key: K, remappingFunction: (key: K, value: V | undefined) => V | undefined): V | undefined;
  merge(key: K, value: V, remappingFunction: (oldValue: V, newValue: V) => V | undefined): V | undefined;
  putAll(other: MapLike<K, V> | Iterable<Entry<K, V>>): void;
  clear(): void;
  keys(): IterableIterator<K>;
  values(): IterableIterator<V>;
  entries(): IterableIterator<Entry<K, V>>;
  [Symbol.iterator](): Iterator<Entry<K, V>>;
  forEach(action: (value: V, key: K, map: this) => void): void;
  get capacity(): number;
  get loadFactor(): number;
  getStats(): {
    size: number;
    capacity: number;
    loadFactor: number;
    avgChainLength: number;
    maxChainLength: number;
    emptyBuckets: number;
  };
}

/** Options for making a HashMap. */
interface HashMapOptions<K, V> {
  initialCapacity?: number;
  loadFactor?: number;
  eq?: Eq<K>;
  hash?: Hash<K>;
  keyEq?: Eq<K>;
  keyHash?: Hash<K>;
  valueEq?: Eq<V>;
}

/**
 * HashSet<T> - Hash table implementation of the Set interface.
 *
 * A HashMap holds the elements. Its values are a dummy constant.
 * This class gives constant-time performance for basic operations.
 *
 * Not thread-safe. Use synchronized() behavior for concurrent access.
 */
class HashSet<T> implements Set<T> {
  constructor(options?: HashSetOptions<T>);
  get size(): number;
  get isEmpty(): boolean;
  get eq(): Eq<T>;
  add(element: T): boolean;
  remove(element: T): boolean;
  contains(element: T): boolean;
  addAll(other: Iterable<T>): boolean;
  removeAll(other: Iterable<T>): boolean;
  retainAll(other: Iterable<T>): boolean;
  containsAll(other: Iterable<T>): boolean;
  clear(): void;
  union(other: Iterable<T>): HashSet<T>;
  intersection(other: Iterable<T>): HashSet<T>;
  difference(other: Iterable<T>): HashSet<T>;
  symmetricDifference(other: Iterable<T>): HashSet<T>;
  isSubsetOf(other: Iterable<T>): boolean;
  isSupersetOf(other: Iterable<T>): boolean;
  isDisjointFrom(other: Iterable<T>): boolean;
  [Symbol.iterator](): Iterator<T>;
  forEach(action: (element: T, index: number) => void): void;
  toArray(): T[];
  clone(): HashSet<T>;
  getStats(): ReturnType<HashMap<T, symbol>["getStats"]>;
  toString(): string;
}

/** Options for making a HashSet. */
interface HashSetOptions<T> {
  initialCapacity?: number;
  loadFactor?: number;
  eq?: Eq<T>;
  hash?: Hash<T>;
}

/**
 * AsyncQueue<T> - Async iterable queue.
 *
 * This type is for async/await patterns and streaming data.
 * This type implements AsyncIterable for use with for-await-of loops.
 */
interface IAsyncQueue<T> extends AsyncIterable<T> {
  readonly size: number;
  readonly isEmpty: boolean;
  put(element: T): Promise<void>;
  take(): Promise<T>;
  tryPut(element: T): boolean;
  tryTake(): T | undefined;
  peek(): Promise<T>;
  close(): void;
  readonly isClosed: boolean;
}

// The export IPriorityQueue:
/**
 * PriorityQueue<T> - Queue that orders elements by priority.
 *
 * Mirrors java.util.PriorityQueue.
 * Elements are removed in priority order (not insertion order).
 * A comparison function is necessary for this type to determine priority.
 */
interface PriorityQueue<T> extends Queue<T> {
  readonly compare: Compare<T>;
  readonly comparator: Compare<T> | undefined;
}

/** A half-open range of integers: from `start` to `end - 1`. A range with `start === end` is empty. */
interface IntegerRange {
  readonly start: number;
  readonly end: number;
}

/** The options of `isValidKey`. */
interface KeyCheckOptions {
  readonly maxLength?: number;
}

/** An item of an ordered list: its id and its key. */
interface KeyedItem {
  readonly id: string;
  readonly key: string;
}

/**
 * This class makes an LRU cache with a simpler API.
 * This is a standalone LRU cache implementation.
 *
 * @example
 * const cache = lruCache<string, Data>(100)
 * cache.set('key', value)
 * cache.get('key') // Moves to front
 *
 * @example
 * // At most 32 MB of bodies, with no limit on their number
 * const bodies = lruCache<string, Uint8Array>({ size: { max: 32 * 1024 * 1024, of: (body) => body.length } })
 */
class LRUCache<K, V> {
  constructor(capacity: number | LRUCacheOptions<K, V>, onEvict?: ((key: K, value: V) => void) | undefined);
  get size(): number;
  get totalSize(): number;
  get isFull(): boolean;
  get(key: K): V | undefined;
  set(key: K, value: V): void;
  has(key: K): boolean;
  delete(key: K): boolean;
  deleteWhere(matches: (value: V, key: K) => boolean): number;
  clear(): void;
  keys(): IterableIterator<K>;
  entries(): IterableIterator<[K, V]>;
}

/** Options for an `LRUCache`. It needs `capacity`, `size`, or the two together. */
interface LRUCacheOptions<K, V> {
  capacity?: number | undefined;
  size?: LRUSizeBound<K, V> | undefined;
  onEvict?: ((key: K, value: V) => void) | undefined;
}

/** Options for LRU behavior. */
interface LRUOptions {
  capacity: number;
  onEvict?: (info: {
    key: any;
    value: any;
    timestamp: number;
  }) => void;
  clock?: Clock;
}

/** The bound of an `LRUCache` in a unit of the caller, for example bytes. */
interface LRUSizeBound<K, V> {
  max: number;
  of: (value: V, key: K) => number;
}

/**
 * LinkedHashMap<K, V> - Hash map with predictable iteration order.
 *
 * This class maintains a doubly-linked list of entries to preserve insertion order
 * (or access order if accessOrder is true).
 */
class LinkedHashMap<K, V> implements MapLike<K, V> {
  constructor(options?: LinkedHashMapOptions<K, V>);
  get size(): number;
  get isEmpty(): boolean;
  get eq(): Eq<K>;
  get keyEq(): Eq<K>;
  get valueEq(): Eq<V>;
  get hash(): Hash<K>;
  has(key: K): boolean;
  containsKey(key: K): boolean;
  containsValue(value: V): boolean;
  get(key: K): V;
  getOrUndefined(key: K): V | undefined;
  getOrDefault(key: K, defaultValue: V): V;
  set(key: K, value: V): V | undefined;
  setIfAbsent(key: K, value: V): V;
  replace(key: K, value: V): V | undefined;
  replaceEntry(key: K, oldValue: V, newValue: V): boolean;
  delete(key: K): V | undefined;
  deleteEntry(key: K, value: V): boolean;
  clear(): void;
  putAll(other: MapLike<K, V> | Iterable<Entry<K, V>>): void;
  computeIfAbsent(key: K, mappingFunction: (key: K) => V): V;
  computeIfPresent(key: K, remappingFunction: (key: K, value: V) => V | undefined): V | undefined;
  compute(key: K, remappingFunction: (key: K, value: V | undefined) => V | undefined): V | undefined;
  merge(key: K, value: V, remappingFunction: (oldValue: V, newValue: V) => V | undefined): V | undefined;
  keys(): IterableIterator<K>;
  values(): IterableIterator<V>;
  entries(): IterableIterator<Entry<K, V>>;
  [Symbol.iterator](): Iterator<Entry<K, V>>;
  forEach(action: (value: V, key: K, map: this) => void): void;
  toArray(): Entry<K, V>[];
  toString(): string;
}

/** Options for making a LinkedHashMap. */
interface LinkedHashMapOptions<K, V> {
  initialCapacity?: number;
  loadFactor?: number;
  eq?: Eq<K>;
  hash?: Hash<K>;
  valueEq?: Eq<V>;
  accessOrder?: boolean;
}

/**
 * LinkedList<T> - Doubly-linked list implementation.
 *
 * Efficient for:
 * - Insertion/removal at ends: O(1)
 * - Insertion/removal at known position: O(1)
 * - Sequential iteration: O(n)
 *
 * Not efficient for:
 * - Random access by index: O(n)
 * - Search: O(n)
 *
 * This class implements both List and Deque interfaces.
 */
class LinkedList<T> implements List<T>, Deque<T> {
  constructor(options?: LinkedListOptions<T>);
  get size(): number;
  get isEmpty(): boolean;
  get eq(): Eq<T>;
  addFirst(element: T): void;
  addLast(element: T): void;
  removeFirst(): T;
  removeLast(): T;
  pollFirst(): T | undefined;
  pollLast(): T | undefined;
  peekFirst(): T;
  peekLast(): T;
  peekFirstOrUndefined(): T | undefined;
  peekLastOrUndefined(): T | undefined;
  offerFirst(element: T): boolean;
  offerLast(element: T): boolean;
  push(element: T): void;
  pop(): T;
  offer(element: T): boolean;
  poll(): T;
  peek(): T;
  peekOrUndefined(): T | undefined;
  pollOrUndefined(): T | undefined;
  enqueue(element: T): boolean;
  dequeue(): T;
  get(index: number): T;
  set(index: number, element: T): T;
  insert(index: number, element: T): void;
  insertAll(index: number, other: Iterable<T>): boolean;
  removeAt(index: number): T;
  removeRange(fromIndex: number, toIndex: number): void;
  indexOf(element: T, fromIndex?: number): number;
  lastIndexOf(element: T, fromIndex?: number): number;
  first(): T;
  last(): T;
  shift(): T;
  unshift(element: T): void;
  add(element: T): boolean;
  addAll(other: Iterable<T>): boolean;
  contains(element: T): boolean;
  containsAll(other: Iterable<T>): boolean;
  remove(element: T): boolean;
  removeAll(other: Iterable<T>): boolean;
  retainAll(other: Iterable<T>): boolean;
  clear(): void;
  sort(compare?: Compare<T>): void;
  reverse(): void;
  subList(fromIndex: number, toIndex: number): List<T>;
  [Symbol.iterator](): Iterator<T>;
  forEach(action: (element: T, index: number) => void): void;
  toArray(): T[];
  toString(): string;
}

/** Options for making a LinkedList. */
interface LinkedListOptions<T> {
  eq?: Eq<T>;
}

/**
 * List<T> - Mutable ordered collection with indexed access.
 *
 * Mirrors java.util.List with full mutation capabilities.
 * This type gives methods to insert, replace, and remove elements by index.
 */
interface List<T> extends ReadonlyList<T>, Collection<T> {
  set(index: number, element: T): T;
  insert(index: number, element: T): void;
  insertAll(index: number, other: Iterable<T>): boolean;
  removeAt(index: number): T;
  removeRange(fromIndex: number, toIndex: number): void;
  sort(compare?: Compare<T>): void;
  reverse(): void;
  subList(fromIndex: number, toIndex: number): List<T>;
  push(element: T): void;
  pop(): T;
  shift(): T;
  unshift(element: T): void;
}

/** Events emitted by List collections. */
interface ListEvents<T> {
  add: {
    value: T;
    index?: number;
  };
  remove: {
    value: T;
    index?: number;
    reason?: RemovalReason;
  };
  set: {
    oldValue: T;
    newValue: T;
    index: number;
  };
  clear: {};
  sort: {};
  reverse: {};
}

/** A listener function that receives an event payload. */
type Listener<P> = (payload: P) => void;

/** The function that gets the error of a listener. */
type ListenerErrorHandler = (error: unknown) => void;

/** The mode of a hold. More than one `shared` hold can be in progress at the same time. An `exclusive` hold is alone. */
type LockMode = "shared" | "exclusive";

/** The options of a request for the lock. */
interface LockOptions {
  readonly signal?: AbortSignal | undefined;
}

/** A function that keeps its results in an LRU cache. */
interface LruMemo<K, V> {
  (key: K): V;
  readonly size: () => number;
  readonly clear: () => void;
}

/** Events emitted by Map collections. */
interface MapEvents<K, V> {
  set: {
    key: K;
    value: V;
    oldValue?: V;
  };
  delete: {
    key: K;
    value: V;
    reason?: RemovalReason;
  };
  clear: {};
}

/**
 * MapLike<K, V> - Mutable key-value mapping.
 *
 * Mirrors java.util.Map.
 */
interface MapLike<K, V> extends ReadonlyMapLike<K, V> {
  set(key: K, value: V): V | undefined;
  setIfAbsent(key: K, value: V): V;
  delete(key: K): V | undefined;
  deleteEntry(key: K, value: V): boolean;
  replace(key: K, value: V): V | undefined;
  replaceEntry(key: K, oldValue: V, newValue: V): boolean;
  computeIfAbsent(key: K, mappingFunction: (key: K) => V): V;
  computeIfPresent(key: K, remappingFunction: (key: K, value: V) => V | undefined): V | undefined;
  compute(key: K, remappingFunction: (key: K, value: V | undefined) => V | undefined): V | undefined;
  merge(key: K, value: V, remappingFunction: (oldValue: V, newValue: V) => V | undefined): V | undefined;
  putAll(other: ReadonlyMapLike<K, V> | Iterable<Entry<K, V>>): void;
  clear(): void;
}

/** A removal from a map: the key and the value that the layer removed. */
interface MapRemoval<K, V> {
  readonly key: K;
  readonly value: V;
  readonly reason: RemovalReason;
}

/**
 * A middleware is a function that takes a collection and gives
 * an enhanced version of that collection.
 *
 * This maps to the unified middleware pattern where:
 * - The "context" is the collection itself (passed directly, not in a context object)
 * - Execution is synchronous (no Promises)
 * - Type transformation is tracked through In -> Out
 *
 * Middleware can:
 * - Intercept method calls
 * - Add new capabilities
 * - Transform inputs/outputs
 * - Delegate to the next layer
 *
 * @template In The input collection type
 * @template Out The output collection type (defaults to In if not specified)
 */
type Middleware<In = any, Out extends In = In> = (next: In) => Out;

/**
 * NavigableMap<K, V> - Extended sorted map with navigation methods.
 *
 * Mirrors java.util.NavigableMap.
 */
interface NavigableMap<K, V> extends SortedMap<K, V> {
  floorKey(key: K): K | undefined;
  ceilingKey(key: K): K | undefined;
  lowerKey(key: K): K | undefined;
  higherKey(key: K): K | undefined;
  floorEntry(key: K): Entry<K, V> | undefined;
  ceilingEntry(key: K): Entry<K, V> | undefined;
  lowerEntry(key: K): Entry<K, V> | undefined;
  higherEntry(key: K): Entry<K, V> | undefined;
  firstEntry(): Entry<K, V> | undefined;
  lastEntry(): Entry<K, V> | undefined;
  pollFirstEntry(): Entry<K, V> | undefined;
  pollLastEntry(): Entry<K, V> | undefined;
  descendingMap(): NavigableMap<K, V>;
  descendingKeys(): Iterable<K>;
}

/**
 * NavigableSet<T> - Extended sorted set with navigation methods.
 *
 * Mirrors java.util.NavigableSet.
 */
interface NavigableSet<T> extends SortedSet<T> {
  floor(element: T): T | undefined;
  ceiling(element: T): T | undefined;
  lower(element: T): T | undefined;
  higher(element: T): T | undefined;
  pollFirst(): T | undefined;
  pollLast(): T | undefined;
  descendingSet(): NavigableSet<T>;
  descendingIterator(): Iterator<T>;
}

/** Context information given when overflow occurs. */
interface OverflowContext<T> {
  readonly newElement: T;
  readonly currentSize: number;
  readonly capacity: number;
  readonly timestamp: number;
}

/**
 * Callback invoked when overflow occurs.
 * This function can log, record metrics or do custom handling.
 */
type OverflowHandler<T> = (context: OverflowContext<T>) => void;

/**
 * Policy for handling overflow when adding to a full bounded collection.
 *
 * - 'throw': Throw an error when trying to add to a full collection
 * - 'drop-oldest': Remove one element at the end opposite to the insert, and add the new one.
 *   A front insert (`unshift`, `addFirst`, `offerFirst`, an insert at index 0) removes the last element.
 *   Each other insert removes the first element.
 * - 'drop-newest': Ignore the new element (don't add it)
 * - 'reject': Return false/None but don't throw (graceful failure)
 * - 'grow': Automatically increase capacity (becomes unbounded)
 * - 'block': For async collections, wait until space is available
 */
type OverflowPolicy = "throw" | "drop-oldest" | "drop-newest" | "reject" | "grow" | "block";

/**
 * The limit of one part of a list: a count of values, a sum of bytes, or the two.
 *
 * - `count` is the largest number of values in a part. It is a whole number of 1 or more.
 * - `bytes` is the largest sum of `bytesOf` in a part. It is a finite number above 0.
 * - `bytesOf` gives the bytes of one value. Add the bytes of a separator here, for example 1 for a comma of JSON.
 */
type PartsLimit<T> = {
  readonly count: number;
  readonly bytes?: undefined;
  readonly bytesOf?: undefined;
} | {
  readonly count?: number | undefined;
  readonly bytes: number;
  readonly bytesOf: (value: T) => number;
};

/**
 * A point, for example the center of an item on the screen.
 *
 * @deprecated Use `Point` of `@mark1russell7/layout-contract` (0.6.2 or later). Version 0.11.0 removes it.
 */
interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * PriorityQueue<T> - Binary heap implementation of priority queue.
 *
 * Elements are always retrieved in priority order (according to comparator).
 * Not a FIFO queue - order depends on priority, not insertion order.
 *
 * The heap is a min heap by default (smallest element has highest priority).
 * For max heap, use reversed comparator: (a, b) => compare(b, a)
 *
 * Not thread-safe. Use synchronized() behavior for concurrent access.
 */
class PriorityQueue<T> implements PriorityQueue<T> {
  constructor(options?: PriorityQueueOptions<T>);
  get size(): number;
  get isEmpty(): boolean;
  get eq(): Eq<T>;
  get compare(): Compare<T>;
  get comparator(): Compare<T>;
  offer(element: T): boolean;
  poll(): T;
  pollOrUndefined(): T | undefined;
  peek(): T;
  peekOrUndefined(): T | undefined;
  enqueue(element: T): boolean;
  dequeue(): T;
  add(element: T): boolean;
  addAll(other: Iterable<T>): boolean;
  contains(element: T): boolean;
  containsAll(other: Iterable<T>): boolean;
  remove(element: T): boolean;
  removeAll(other: Iterable<T>): boolean;
  retainAll(other: Iterable<T>): boolean;
  clear(): void;
  [Symbol.iterator](): Iterator<T>;
  forEach(action: (element: T, index: number) => void): void;
  toArray(): T[];
  toSortedArray(): T[];
  clone(): PriorityQueue<T>;
  validate(): boolean;
  toString(): string;
}

/** Options for making a PriorityQueue. */
interface PriorityQueueOptions<T> {
  initialCapacity?: number;
  compare?: Compare<T>;
  eq?: Eq<T>;
}

/**
 * Queue<T> - FIFO (First-In-First-Out) queue.
 *
 * Mirrors java.util.Queue.
 * Elements are processed in the order they were added.
 */
interface Queue<T> extends ReadonlyQueue<T>, Collection<T> {
  offer(element: T): boolean;
  poll(): T;
  pollOrUndefined(): T | undefined;
  enqueue(element: T): boolean;
  dequeue(): T;
}

/** Events emitted by Queue collections. */
interface QueueEvents<T> {
  enqueue: {
    value: T;
  };
  dequeue: {
    value: T;
    reason?: RemovalReason;
  };
  remove: {
    value: T;
  };
  clear: {};
}

/**
 * RandomAccess - Marker interface for lists with O(1) indexed access.
 *
 * This type shows that the list gives fast (constant-time) random access.
 * Examples: ArrayList (yes), LinkedList (no).
 */
interface RandomAccess {
  readonly supportsRandomAccess: true;
}

/** A set of integer ranges in its normal form: sorted, with no empty range and with a gap between each two ranges. */
type RangeSet = readonly IntegerRange[];

/** This type makes a collection readonly: it removes the methods that change the collection. */
type Readonly<C extends Collection<any>> = C extends Collection<infer T> ? ReadonlyCollection<T> : never;

/**
 * ReadonlyCollection<T> - The root interface for readonly collections.
 *
 * Mirrors java.util.Collection but without mutation operations.
 * All collections must extend this or a more specific readonly interface.
 */
interface ReadonlyCollection<T> extends Iterable<T> {
  readonly size: number;
  readonly isEmpty: boolean;
  contains(element: T): boolean;
  containsAll(other: Iterable<T>): boolean;
  toArray(): T[];
  forEach(action: (element: T, index: number) => void): void;
  readonly eq: Eq<T>;
}

/**
 * ReadonlyList<T> - Readonly ordered collection with indexed access.
 *
 * Mirrors java.util.List but without mutation operations.
 * Elements maintain their insertion order and can be accessed by index.
 */
interface ReadonlyList<T> extends ReadonlyCollection<T> {
  get(index: number): T;
  indexOf(element: T, fromIndex?: number): number;
  lastIndexOf(element: T, fromIndex?: number): number;
  subList(fromIndex: number, toIndex: number): ReadonlyList<T>;
  first(): T;
  last(): T;
}

/**
 * ReadonlyMapLike<K, V> - Readonly key-value mapping.
 *
 * This type gives read-only access to map operations.
 * Note: We use "MapLike" to avoid conflicts with TypeScript's built-in Map type.
 */
interface ReadonlyMapLike<K, V> extends Iterable<Entry<K, V>> {
  readonly size: number;
  readonly isEmpty: boolean;
  has(key: K): boolean;
  get(key: K): V;
  getOrUndefined(key: K): V | undefined;
  getOrDefault(key: K, defaultValue: V): V;
  containsValue(value: V): boolean;
  keys(): Iterable<K>;
  values(): Iterable<V>;
  entries(): Iterable<Entry<K, V>>;
  forEach(action: (value: V, key: K, map: this) => void): void;
  readonly keyEq: Eq<K>;
  readonly valueEq: Eq<V>;
}

/** Options for readonly behavior. */
interface ReadonlyOptions {
  errorMessage?: string;
}

/**
 * ReadonlyQueue<T> - Readonly FIFO (First-In-First-Out) queue.
 *
 * This type gives read-only access to queue operations.
 */
interface ReadonlyQueue<T> extends ReadonlyCollection<T> {
  peek(): T;
  peekOrUndefined(): T | undefined;
}

/** ReadonlySet<T> - Readonly set with no duplicates. */
interface ReadonlySet<T> extends ReadonlyCollection<T> {
  contains(element: T): boolean;
  containsAll(other: Iterable<T>): boolean;
}

/** A channel of removals. The listener gets each removal after the collection changed. */
interface RemovalChannel<R> {
  on(listener: Listener<R>): Unsubscribe;
}

/** The cause of a removal: a bounded layer drops, `lruMap` evicts and `ttlMap` removes an expired entry. */
type RemovalReason = "drop" | "evict" | "expire";

/** The channel of a removing layer, and the function that sends its own removals. */
interface RemovalSource<R> {
  readonly channel: RemovalChannel<R>;
  emit(removal: R): void;
}

/** A readers-writer lock: a count of the shared holds, a flag for the exclusive hold, and one queue of requests. */
interface RwLock {
  readonly shared: number;
  readonly exclusive: boolean;
  readonly waiting: number;
  acquire(mode: LockMode, options?: LockOptions): Promise<() => void>;
  run<R>(mode: LockMode, task: () => R | PromiseLike<R>, options?: LockOptions): Promise<R>;
}

/** Safe operations for Deque. */
interface SafeDequeOperations<T> extends SafeQueueOperations<T> {
  peekFirst(): Optional<T>;
  peekLast(): Optional<T>;
  pollFirst(): Optional<T>;
  pollLast(): Optional<T>;
  pop(): Optional<T>;
}

/** Safe operations for List. */
interface SafeListOperations<T> {
  get(index: number): Optional<T>;
  set(index: number, element: T): Result<T, string>;
  removeAt(index: number): Result<T, string>;
  first(): Optional<T>;
  last(): Optional<T>;
  pop(): Optional<T>;
  shift(): Optional<T>;
}

/** Safe operations for Map. */
interface SafeMapOperations<K, V> {
  get(key: K): Optional<V>;
  set(key: K, value: V): Result<V | undefined, string>;
  delete(key: K): Result<V | undefined, string>;
}

/** Safe operations for Queue. */
interface SafeQueueOperations<T> {
  peek(): Optional<T>;
  poll(): Optional<T>;
  dequeue(): Optional<T>;
}

/** A semaphore: a count of permits, and a queue of the callers that wait for one. */
interface Semaphore {
  readonly permits: number;
  readonly available: number;
  readonly waiting: number;
  acquire(): Promise<() => void>;
  run<R>(task: () => R | PromiseLike<R>): Promise<R>;
}

/**
 * Set<T> - Mutable set with no duplicates.
 *
 * Mirrors java.util.Set.
 * Elements are unique based on the set's equality function.
 */
interface Set<T> extends ReadonlySet<T>, Collection<T> {
  add(element: T): boolean;
  remove(element: T): boolean;
  addAll(other: Iterable<T>): boolean;
  removeAll(other: Iterable<T>): boolean;
  retainAll(other: Iterable<T>): boolean;
}

/** One result of `asSettled`: the index of its promise in the input, and how the promise settled. */
type Settled<T> = {
  readonly index: number;
} & PromiseSettledResult<T>;

/**
 * SortedMap<K, V> - Map that maintains keys in sorted order.
 *
 * Mirrors java.util.SortedMap.
 */
interface SortedMap<K, V> extends MapLike<K, V> {
  readonly comparator: Compare<K>;
  firstKey(): K;
  lastKey(): K;
  headMap(toKey: K): SortedMap<K, V>;
  tailMap(fromKey: K): SortedMap<K, V>;
  subMap(fromKey: K, toKey: K): SortedMap<K, V>;
}

/**
 * SortedSet<T> - Set that maintains elements in sorted order.
 *
 * Mirrors java.util.SortedSet.
 */
interface SortedSet<T> extends Set<T> {
  readonly comparator: Compare<T>;
  first(): T;
  last(): T;
  headSet(toElement: T): SortedSet<T>;
  tailSet(fromElement: T): SortedSet<T>;
  subSet(fromElement: T, toElement: T): SortedSet<T>;
}

/**
 * Stack<T> - LIFO (Last-In-First-Out) collection.
 *
 * A stack of elements with push/pop operations.
 * A specialized list or a standalone class can implement this type.
 */
interface Stack<T> extends Iterable<T> {
  readonly size: number;
  readonly isEmpty: boolean;
  push(element: T): void;
  pop(): T;
  peek(): T;
  clear(): void;
  search(element: T): number;
}

/**
 * The listeners of one kind of event.
 *
 * - `emit()` gives the event to each listener, in the order of `add()`.
 * - A listener that `add()` gets during an `emit()` gets the next event, not this one.
 * - The error of a listener goes to the error handler. The other listeners get the event.
 * - The same function can be added two times. Each `add()` gives its own function that removes it.
 */
class StorageListeners<E> {
  constructor(onError?: ListenerErrorHandler);
  get size(): number;
  add(listener: (event: E) => void): () => void;
  emit(event: E): void;
  clear(): void;
}

/** The result of `locate`: the leaf that holds a position of an additive key, and the position in that leaf. */
interface SummaryLocation<Leaf> {
  readonly index: number;
  readonly leaf: Leaf;
  readonly offset: number;
}

/**
 * A monoid as data. The field `empty` is the summary of a sequence with no leaf. The function `combine` joins the
 * summaries of two parts, left first. It is the `Monoid` of the entry `/structure`, so one record serves a tree and `foldMap`.
 */
type SummaryMonoid<Summary> = Monoid<Summary>;

/** One node of a tree. The functions do not change a node after they make it. */
interface SummaryNode<Leaf, Summary> {
  readonly left: SummaryNode<Leaf, Summary> | null;
  readonly leaf: Leaf;
  readonly own: Summary;
  readonly inner: Summary;
  readonly right: SummaryNode<Leaf, Summary> | null;
  readonly height: number;
  readonly size: number;
  readonly summary: Summary;
}

/** The result of a summary search: the first leaf whose prefix summary satisfies the predicate. */
interface SummarySearch<Leaf, Summary> {
  readonly index: number;
  readonly leaf: Leaf;
  readonly before: Summary;
  readonly through: Summary;
}

/** The data that a tree needs: the monoid of the summaries and the summary of one leaf. */
interface SummarySpec<Leaf, Summary> {
  readonly monoid: SummaryMonoid<Summary>;
  readonly measure: (leaf: Leaf) => Summary;
  readonly merge?: (left: Leaf, right: Leaf) => Leaf | undefined;
}

/**
 * This type is the result of `summarizingNumber`: the count, the sum, the extremes and the mean.
 *
 * @deprecated The home of the summary of a stream is `@mark1russell7/rigor-statistics`. Use its `RunningSummary`
 * and `runningMean`. A later MINOR version removes this type.
 */
interface SummaryStatistics {
  count: number;
  sum: number;
  min: number;
  max: number;
  average: number;
}

/**
 * A persistent sequence of leaves with a summary of each part. Make one with `summaryTree`. Each method that changes
 * the sequence gives a new tree.
 */
class SummaryTree<Leaf, Summary> implements Iterable<Leaf> {
  readonly record: SummaryTreeRecord<Leaf, Summary>;
  private constructor();
  static of<Leaf, Summary>(spec: SummarySpec<Leaf, Summary>, leaves?: Iterable<Leaf>): SummaryTree<Leaf, Summary>;
  static fromRecord<Leaf, Summary>(record: SummaryTreeRecord<Leaf, Summary>): SummaryTree<Leaf, Summary>;
  get spec(): SummarySpec<Leaf, Summary>;
  get size(): number;
  get isEmpty(): boolean;
  get summary(): Summary;
  get height(): number;
  at(index: number): Leaf | undefined;
  summaryOf(start?: number, end?: number): Summary;
  concat(other: SummaryTree<Leaf, Summary> | Iterable<Leaf>): SummaryTree<Leaf, Summary>;
  splitAt(index: number): [SummaryTree<Leaf, Summary>, SummaryTree<Leaf, Summary>];
  split(predicate: (prefix: Summary) => boolean): [SummaryTree<Leaf, Summary>, SummaryTree<Leaf, Summary>];
  search(predicate: (prefix: Summary) => boolean): SummarySearch<Leaf, Summary> | undefined;
  locate(key: (summary: Summary) => number, target: number): SummaryLocation<Leaf> | undefined;
  slice(start?: number, end?: number): SummaryTree<Leaf, Summary>;
  splice(start: number, deleteCount?: number, inserted?: SummaryTree<Leaf, Summary> | Iterable<Leaf>): SummaryTree<Leaf, Summary>;
  insert(index: number, inserted: SummaryTree<Leaf, Summary> | Iterable<Leaf>): SummaryTree<Leaf, Summary>;
  remove(start: number, end?: number): SummaryTree<Leaf, Summary>;
  set(index: number, leaf: Leaf): SummaryTree<Leaf, Summary>;
  append(...leaves: Leaf[]): SummaryTree<Leaf, Summary>;
  prepend(...leaves: Leaf[]): SummaryTree<Leaf, Summary>;
  [Symbol.iterator](): Iterator<Leaf>;
  toArray(): Leaf[];
}

/**
 * A tree as a plain record: its spec and its root. `of` makes one. A function that changes nothing gives the same
 * record. Two trees join only when they have the same `spec` object.
 */
interface SummaryTreeRecord<Leaf, Summary> {
  readonly spec: SummarySpec<Leaf, Summary>;
  readonly root: SummaryNode<Leaf, Summary> | null;
}

/**
 * Standalone TTL cache with Map-like API.
 *
 * @example
 * const cache = new TTLCache<string, number>(60000) // 60 second TTL
 * cache.set('key', 42)
 * setTimeout(() => {
 *   cache.get('key') // undefined (expired)
 * }, 61000)
 */
class TTLCache<K, V> {
  constructor(ttl: number, checkInterval?: number, onExpire?: ((key: K, value: V) => void) | undefined, clock?: Clock);
  get size(): number;
  get(key: K): V | undefined;
  set(key: K, value: V, customTTL?: number): void;
  has(key: K): boolean;
  delete(key: K): boolean;
  clear(): void;
  cleanup(): void;
  getTTL(key: K): number | undefined;
  touch(key: K, customTTL?: number): boolean;
  dispose(): void;
  keys(): IterableIterator<K>;
  values(): IterableIterator<V>;
  entries(): IterableIterator<[K, V]>;
}

/** Options for TTL behavior. */
interface TTLOptions {
  ttl: number;
  checkInterval?: number;
  onExpire?: (info: {
    key: any;
    value: any;
    createdAt: number;
    expiredAt: number;
  }) => void;
  clock?: Clock;
}

/**
 * TreeMap<K, V> - Red-black tree based sorted map.
 *
 * Maintains keys in sorted order using a self-balancing binary search tree.
 * This class gives O(log n) operations and navigation methods.
 */
class TreeMap<K, V> implements NavigableMap<K, V> {
  constructor(options?: TreeMapOptions<K, V>);
  get size(): number;
  get isEmpty(): boolean;
  get comparator(): Compare<K>;
  get keyEq(): Eq<K>;
  get valueEq(): Eq<V>;
  has(key: K): boolean;
  containsKey(key: K): boolean;
  containsValue(value: V): boolean;
  get(key: K): V;
  getOrUndefined(key: K): V | undefined;
  getOrDefault(key: K, defaultValue: V): V;
  set(key: K, value: V): V | undefined;
  setIfAbsent(key: K, value: V): V;
  replace(key: K, value: V): V | undefined;
  replaceEntry(key: K, oldValue: V, newValue: V): boolean;
  delete(key: K): V | undefined;
  deleteEntry(key: K, value: V): boolean;
  clear(): void;
  putAll(other: NavigableMap<K, V> | Iterable<Entry<K, V>>): void;
  computeIfAbsent(key: K, mappingFunction: (key: K) => V): V;
  computeIfPresent(key: K, remappingFunction: (key: K, value: V) => V | undefined): V | undefined;
  compute(key: K, remappingFunction: (key: K, value: V | undefined) => V | undefined): V | undefined;
  merge(key: K, value: V, remappingFunction: (oldValue: V, newValue: V) => V | undefined): V | undefined;
  firstKey(): K;
  lastKey(): K;
  headMap(toKey: K): SortedMap<K, V>;
  tailMap(fromKey: K): SortedMap<K, V>;
  subMap(fromKey: K, toKey: K): SortedMap<K, V>;
  floorKey(key: K): K | undefined;
  ceilingKey(key: K): K | undefined;
  lowerKey(key: K): K | undefined;
  higherKey(key: K): K | undefined;
  floorEntry(key: K): Entry<K, V> | undefined;
  ceilingEntry(key: K): Entry<K, V> | undefined;
  lowerEntry(key: K): Entry<K, V> | undefined;
  higherEntry(key: K): Entry<K, V> | undefined;
  firstEntry(): Entry<K, V> | undefined;
  lastEntry(): Entry<K, V> | undefined;
  pollFirstEntry(): Entry<K, V> | undefined;
  pollLastEntry(): Entry<K, V> | undefined;
  descendingMap(): NavigableMap<K, V>;
  descendingKeys(): IterableIterator<K>;
  keys(): IterableIterator<K>;
  values(): IterableIterator<V>;
  entries(): IterableIterator<Entry<K, V>>;
  [Symbol.iterator](): Iterator<Entry<K, V>>;
  forEach(action: (value: V, key: K, map: this) => void): void;
  toArray(): Entry<K, V>[];
  toString(): string;
}

/** Options for making a TreeMap. */
interface TreeMapOptions<K, V> {
  compare?: Compare<K>;
  eq?: Eq<K>;
  valueEq?: Eq<V>;
}

/**
 * TreeSet<T> - Red-black tree based sorted set.
 *
 * Maintains elements in sorted order using a TreeMap as backing structure.
 * This class gives O(log n) operations and navigation methods.
 */
class TreeSet<T> implements NavigableSet<T> {
  constructor(options?: TreeSetOptions<T>);
  get size(): number;
  get isEmpty(): boolean;
  get comparator(): Compare<T>;
  get eq(): Eq<T>;
  has(element: T): boolean;
  contains(element: T): boolean;
  containsAll(other: Iterable<T>): boolean;
  add(element: T): boolean;
  remove(element: T): boolean;
  clear(): void;
  addAll(elements: Iterable<T>): boolean;
  removeAll(elements: Iterable<T>): boolean;
  retainAll(elements: Iterable<T>): boolean;
  union(other: Iterable<T>): TreeSet<T>;
  intersection(other: Iterable<T>): TreeSet<T>;
  difference(other: Iterable<T>): TreeSet<T>;
  symmetricDifference(other: Iterable<T>): TreeSet<T>;
  isSubsetOf(other: Iterable<T>): boolean;
  isSupersetOf(other: Iterable<T>): boolean;
  isDisjointFrom(other: Iterable<T>): boolean;
  first(): T;
  last(): T;
  headSet(toElement: T): SortedSet<T>;
  tailSet(fromElement: T): SortedSet<T>;
  subSet(fromElement: T, toElement: T): SortedSet<T>;
  floor(element: T): T | undefined;
  ceiling(element: T): T | undefined;
  lower(element: T): T | undefined;
  higher(element: T): T | undefined;
  pollFirst(): T | undefined;
  pollLast(): T | undefined;
  descendingSet(): NavigableSet<T>;
  descendingIterator(): IterableIterator<T>;
  [Symbol.iterator](): Iterator<T>;
  forEach(action: (element: T, index: number) => void): void;
  toArray(): T[];
  toString(): string;
}

/** Options for making a TreeSet. */
interface TreeSetOptions<T> {
  compare?: Compare<T>;
  eq?: Eq<T>;
}

/**
 * The options of `uniqueKeys`.
 *
 * - `separator` stands between a key and its suffix. The default is `#`.
 * - `first` gives the first suffix that a repeated key tries: a whole number of 0 or more. The default is `copy`.
 *   `index` is the place of the item in the list. `copy` is the count of its key up to that place, 2 for the second item.
 */
interface UniqueKeysOptions {
  readonly separator?: string;
  readonly first?: (index: number, copy: number) => number;
}

/** A function to unsubscribe from an event. */
type Unsubscribe = () => void;

/** This function adds one range to a set, and gives the normal form. */
function addRange(set: readonly IntegerRange[], range: IntegerRange): IntegerRange[];

/**
 * Factory function to make an ArrayDeque.
 *
 * @example
 * const deque = arrayDeque<number>()
 * const dequeFromArray = arrayDeque([1, 2, 3])
 * const dequeWithOptions = arrayDeque<string>({ initialCapacity: 32 })
 */
function arrayDeque<T>(optionsOrElements?: ArrayDequeOptions<T> | Iterable<T>): ArrayDeque<T>;

/**
 * Factory function to make an ArrayList.
 *
 * @example
 * const list = arrayList<number>()
 * const listWithEq = arrayList<User>({ eq: (a, b) => a.id === b.id })
 * const listFromArray = arrayList([1, 2, 3])
 */
function arrayList<T>(optionsOrElements?: ArrayListOptions<T> | Iterable<T>): ArrayList<T>;

/**
 * This function gives the result of each promise when it settles, in settle order, not in input
 * order. The promises run already: this function starts nothing. Each result has the index of its
 * promise in the input. A rejected promise gives `status: "rejected"` and its reason: the
 * generator does not throw it. When the consumer stops early, the other promises continue, and
 * their rejections are not reported as unhandled.
 */
function asSettled<T>(promises: Iterable<Promise<T>>): AsyncGenerator<Settled<T>, void, undefined>;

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
function asyncQueue<T>(options?: AsyncQueueOptions): AsyncQueue<T>;

/**
 * This function gives the mean of the numbers, or `undefined` for no number. It folds with `runningOf` of
 * `@mark1russell7/rigor-statistics`, so a NaN throws a `RangeError`.
 */
function average(iterable: Iterable<number>): number | undefined;

/**
 * This function gives a collector of the mean of the numbers of the elements. No element gives 0. The collector
 * folds with `addToRunning` of `@mark1russell7/rigor-statistics`, so a NaN throws a `RangeError`.
 */
function averagingNumber<T>(mapper: (element: T) => number): Collector<T, RunningSummary, number>;

/**
 * Helper to make a readonly view of a collection by blocking mutating methods.
 *
 * @param mutatingMethods Set of method names that the middleware blocks
 * @param errorMessage Custom error message to throw
 */
const blockMethods: <C extends object>(target: C, mutatingMethods: Set<string | symbol>, errorMessage?: string) => C;

/** Boolean comparison (false < true). */
const booleanCompare: Compare<boolean>;

/**
 * Generic bounded collection middleware.
 * Works with any collection type.
 */
function bounded<C extends Collection<any>>(options: BoundedOptions<any>): Middleware<C, C & BoundedCollection$1>;

/**
 * This function makes a bounded Deque middleware.
 *
 * The layer bounds each add method of the base, also `insert` and `insertAll` of a linked list (C42).
 */
function boundedDeque<T>(options: BoundedOptions<T>): Middleware<Deque<T>, Deque<T> & BoundedCollection$1>;

/**
 * This function makes a bounded List middleware.
 *
 * The layer bounds each add method of the base, also the deque and queue methods of a linked list (C42).
 * This function supports multiple overflow policies.
 */
function boundedList<T>(options: BoundedOptions<T>): Middleware<List<T>, List<T> & BoundedCollection$1>;

/** This function makes a bounded Map middleware. */
function boundedMap<K, V>(options: Omit<BoundedOptions<V>, "onOverflow"> & {
  onOverflow?: (context: Omit<OverflowContext<V>, "newElement"> & {
    key: K;
    value: V;
  }) => void;
}): Middleware<MapLike<K, V>, MapLike<K, V> & BoundedCollection$1>;

/**
 * This function makes a bounded Queue middleware.
 *
 * The layer bounds each add method of the base, also `push`, `addFirst` and `addLast` of a deque (C42).
 */
function boundedQueue<T>(options: BoundedOptions<T>): Middleware<Queue<T>, Queue<T> & BoundedCollection$1>;

/**
 * Builder for constructing lists with a fluent API.
 *
 * @example
 * const list = buildList<number>((builder) => {
 *   builder.add(1)
 *   builder.add(2)
 *   if (someCondition) {
 *     builder.add(3)
 *   }
 * })
 */
function buildList<T>(builder: (list: ArrayList<T>) => void): ArrayList<T>;

/** Builder for constructing maps with a fluent API. */
function buildMap<K, V>(builder: (map: HashMap<K, V>) => void): HashMap<K, V>;

/**
 * This function combines multiple middleware into a single middleware.
 * Useful for making reusable middleware bundles.
 *
 * Bundle has the same composition semantics as compose - the first middleware
 * is the outermost layer, and types are tracked through the chain.
 *
 * @example
 * const standardBehaviors = bundle(
 *   boundedList<number>({ capacity: 1000 }),
 *   eventedList<number>(),
 *   safeList<number>()
 * )
 *
 * const list = compose(standardBehaviors)(arrayList<number>())
 */
const bundle: typeof compose;

/** Chunks elements into arrays of specified size. */
function chunk<T>(iterable: Iterable<T>, size: number): Generator<T[]>;

/**
 * This function collects elements using a collector.
 *
 * @example
 * const list = collect([1, 2, 3], toList())
 * const set = collect([1, 2, 2, 3], toSet())
 */
function collect<T, A, R>(iterable: Iterable<T>, collector: Collector<T, A, R>): R;

// The export collectToArray:
/** This function collects elements into a native Array. */
function toArray<T>(): Collector<T, T[], T[]>;

// The export collectToList:
/** This function collects elements into an ArrayList. */
function toList<T>(): Collector<T, ArrayList<T>, ArrayList<T>>;

// The export collectToMap:
/** This function collects elements into a HashMap using key and value extractors. */
function toMap<T, K, V>(keyExtractor: (element: T) => K, valueExtractor: (element: T) => V): Collector<T, HashMap<K, V>, HashMap<K, V>>;

// The export collectToSet:
/** This function collects elements into a HashSet. */
function toSet<T>(): Collector<T, HashSet<T>, HashSet<T>>;

/**
 * This function combines hash values into one hash.
 * Useful for hashing objects with multiple fields.
 *
 * @example
 * const pointHash: Hash<Point> = (p) =>
 *   combineHashes(hashNumber(p.x), hashNumber(p.y))
 */
const combineHashes: (...hashes: number[]) => number;

/** The order of two keys: the code units of the strings, as the keys need (not `localeCompare`). */
function compareKeys(a: string, b: string): number;

/**
 * This function makes a comparator that compares by a specific property or function.
 *
 * @example
 * const byAge = comparing<Person>((p) => p.age)
 * const byName = comparing<Person, 'name'>('name')
 */
const comparing: <T, K extends keyof T = keyof T>(keyOrFn: K | ((value: T) => any), compare?: Compare<any>) => Compare<T>;

/**
 * This function makes a comparator from a key extraction function.
 * Elements are compared by their extracted keys.
 *
 * @example
 * const byLength = comparingKey<string>((s) => s.length)
 */
const comparingKey: <T, K>(keyExtractor: (value: T) => K, keyCompare?: Compare<K>) => Compare<T>;

/**
 * Composes multiple middleware layers into a single enhancer function.
 *
 * This function uses reduceRight to make an "onion" pattern where the first middleware
 * is the outermost layer (runs first when calling into the collection).
 *
 * The type system properly tracks capability additions through composition.
 *
 * @example
 * // Layer order (outer to inner):
 * // 1. safe - converts throws to Option/Result
 * // 2. evented - emits events on mutations
 * // 3. bounded - enforces capacity limits
 * // 4. base - the underlying ArrayList
 * const enhancer = compose(
 *   safeList<number>(),
 *   eventedList<number>(),
 *   boundedList<number>({ capacity: 100 })
 * )
 * const list = enhancer(arrayList<number>())
 * // Type: List<number> & SafeCollection & EventedCollection & BoundedCollection
 *
 * @param layers The middleware layers to compose
 * @returns A function that applies all layers to a base collection
 */
function compose<const L extends readonly Layer[]>(...layers: L & Chain<L>): Stacked<L>;

/** Concatenates multiple iterables. */
function concat<T>(...iterables: Iterable<T>[]): Generator<T>;

/** This function counts elements (optionally matching a predicate). */
function count<T>(iterable: Iterable<T>, predicate?: (value: T) => boolean): number;

/** This function counts the number of elements. */
function counting<T>(): Collector<T, number, number>;

/**
 * This function makes an event emitter for an event map.
 *
 * This is a convenience factory function.
 *
 * @example
 * const events = createEmitter<ListEvents<number>>()
 */
const createEmitter: <E extends EventMap>() => Emitter<E>;

/**
 * This comparator gives the order of dates by time, with `numberCompare`. An invalid date has the time `NaN`, so it comes
 * first, and two invalid dates give 0.
 */
const dateCompare: Compare<Date>;

/**
 * Deep structural equality. This relation is an equivalence: it is reflexive, symmetric and
 * transitive, for each value.
 *
 * - Primitives compare by SameValueZero: NaN equals NaN, and 0 equals -0.
 * - Two objects must have the same prototype. So `{}` differs from `Object.create(null)`, from an
 *   instance of a class with the same keys, and from an object of another realm.
 * - Arrays compare by length and by index. A hole equals `undefined`.
 * - Typed arrays compare by element. `ArrayBuffer`, `SharedArrayBuffer` and `DataView` compare by byte.
 * - `Date` compares by time, `RegExp` by source and flags, and `Error` by name, message and cause.
 * - A boxed primitive compares by its value. `Map` and `Set` compare by entries, in any order. An object key
 *   matches a deep-equal key.
 * - Each other object compares by its own enumerable keys, strings and symbols, in any order. The objects above do too,
 *   except arrays and binary data.
 * - Functions, `Promise`, `WeakMap`, `WeakSet` and `WeakRef` compare by identity.
 * - Cycles are safe: two cyclic values are equal when they unfold to the same infinite tree.
 *
 * The recursion follows the depth of the data, so a very deep value can exhaust the stack.
 * `defaultHash` agrees with this relation: two equal values have one hash.
 */
const deepEq: Eq<any>;

/**
 * This comparator gives a total order of all values: first by type, then by value.
 * - The types come in this order: `null`, `undefined`, booleans, numbers, bigints, strings, dates, symbols, and then the other values.
 * - Numbers and dates compare as `numberCompare` and `dateCompare` compare them.
 * - Strings compare by `localeCompare`, and `false` comes before `true`.
 * - Two different symbols, objects or functions compare by their text, with `String`. Two of them with the same text keep the order of their first comparison.
 */
const defaultCompare: Compare<any>;

/**
 * The default equality of each collection: SameValueZero, the equality of a native `Map` and `Set`.
 *
 * It is `===`, but NaN equals NaN. Two objects are equal only when they are the same object.
 */
const defaultEq: Eq<any>;

/**
 * This function is the default hash of a key. It agrees with `deepEq`: when `deepEq(a, b)` is true,
 * `defaultHash(a)` equals `defaultHash(b)`. So a hash map with `deepEq` finds an equal key.
 *
 * - The hash of an object reads the same fields as `deepEq`. The order of the keys of an object,
 *   and of the entries of a `Map` or a `Set`, has no effect.
 * - The hash reads 16 levels, so a cyclic or very deep value ends. Two values that differ only
 *   below that depth have one hash, and `deepEq` then tells them apart.
 * - After 64 visits, a shared part costs one visit per level, so a dense graph ends.
 * - The hash of an object can change in a new version. Do not store it.
 */
const defaultHash: Hash<any>;

/**
 * Helper to delegate method calls to a target while maintaining correct context.
 * Useful when wrapping collections.
 */
const delegate: <C extends object, T extends C>(target: T, wrapper: Partial<C>) => C;

/** This function removes duplicate elements (by reference or key function). */
function distinct<T, K = T>(iterable: Iterable<T>, keyFn?: (value: T) => K): Generator<T>;

/** This function removes consecutive duplicates. */
function distinctConsecutive<T, K = T>(iterable: Iterable<T>, keyFn?: (value: T) => K): Generator<T>;

/**
 * This function gives the index at which a point goes among the items of a list on the screen.
 * The reading order is the rows from top to bottom, and each row from left to right.
 * The index is that of the first item whose center comes after the point, from 0 to the number of items. A center within
 * `rowTolerance` of the point on the vertical axis is in the row of the point.
 *
 * Give the centers in reading order, the same order as the keys, and without the item that moves.
 *
 * @example
 * ```ts
 * const index = dropIndex(pointer, others.map(centerOf));
 * const key = keyBetween(keys[index - 1], keys[index]);
 * ```
 *
 * @deprecated Use `dropIndex` of `@mark1russell7/layout-contract` (0.6.2 or later). It gives the same index. Version
 * 0.11.0 removes it.
 */
function dropIndex(point: Point, centers: readonly Point[], rowTolerance?: number): number;

/**
 * This function gives an empty, immutable list.
 * Each call gives the same instance.
 *
 * @example
 * const list = emptyList<number>()
 * list.size // 0
 * list.add(1) // Error: Cannot modify readonly collection
 */
function emptyList<T>(): List<T>;

/** This function gives an empty, immutable map. Each call gives the same instance. */
function emptyMap<K, V>(): MapLike<K, V>;

/** This function gives an empty, immutable queue. Each call gives the same instance. */
function emptyQueue<T>(): Queue<T>;

/**
 * Utility to make a middleware that only enhances specific methods.
 *
 * @example
 * const logAdd = enhanceMethod('add', (original, args) => {
 *   console.log('Adding:', args[0])
 *   return original(...args)
 * })
 */
const enhanceMethod: <C extends object, K extends keyof C & string>(methodName: K, enhancer: (original: C[K] extends ((...args: infer Args) => infer R) ? (...args: Args) => R : never, args: C[K] extends ((...args: infer Args) => any) ? Args : never) => C[K] extends ((...args: any[]) => infer R) ? R : never) => Middleware<C>;

/** Zips with index. */
function enumerate<T>(iterable: Iterable<T>): Generator<[number, T]>;

/**
 * Equality by one property or one function of the values. The results compare with `defaultEq`.
 *
 * @example
 * const userEq = eqBy<User, 'id'>('id')
 * // or with accessor function:
 * const userEq = eqBy<User>((u) => u.id)
 */
const eqBy: <T, K extends keyof T = keyof T>(keyOrFn: K | ((value: T) => any)) => Eq<T>;

/** Generic evented collection middleware. */
function evented<T>(): Middleware<Collection<T>, Collection<T> & {
  on<E extends keyof CollectionEvents<T>>(event: E, listener: (payload: CollectionEvents<T>[E]) => void): Unsubscribe;
}>;

/** This function makes an evented Deque middleware. */
function eventedDeque<T>(): Middleware<Deque<T>, Deque<T> & {
  on<E extends keyof DequeEvents<T>>(event: E, listener: (payload: DequeEvents<T>[E]) => void): Unsubscribe;
}>;

/**
 * This function makes an evented List middleware.
 *
 * This function emits events for add, remove, set, clear, sort, and reverse operations.
 */
function eventedList<T>(): Middleware<List<T>, List<T> & {
  on<E extends keyof ListEvents<T>>(event: E, listener: (payload: ListEvents<T>[E]) => void): Unsubscribe;
}>;

/** This function makes an evented Map middleware. */
function eventedMap<K, V>(): Middleware<MapLike<K, V>, MapLike<K, V> & {
  on<E extends keyof MapEvents<K, V>>(event: E, listener: (payload: MapEvents<K, V>[E]) => void): Unsubscribe;
}>;

/** This function makes an evented Queue middleware. */
function eventedQueue<T>(): Middleware<Queue<T>, Queue<T> & {
  on<E extends keyof QueueEvents<T>>(event: E, listener: (payload: QueueEvents<T>[E]) => void): Unsubscribe;
}>;

/** This function gives true if all elements match the predicate. */
function every<T>(iterable: Iterable<T>, predicate: (value: T) => boolean): boolean;

/** This function filters elements based on a predicate. */
function filter<T>(iterable: Iterable<T>, predicate: (value: T, index: number) => boolean): Generator<T>;

/** This function filters elements before collecting. */
function filtering<T, A, R>(predicate: (element: T) => boolean, downstream: Collector<T, A, R>): Collector<T, A, R>;

/** This function finds the first element matching the predicate. */
function find<T>(iterable: Iterable<T>, predicate: (value: T) => boolean): T | undefined;

/** This function collects the first element. */
function first<T>(): Collector<T, T | undefined, T | undefined>;

/** This function flatMaps each element to an iterable and flattens. */
function flatMap<T, U>(iterable: Iterable<T>, fn: (value: T, index: number) => Iterable<U>): Generator<U>;

/** FlatMaps elements before collecting. */
function flatMapping<T, U, A, R>(mapper: (element: T) => Iterable<U>, downstream: Collector<U, A, R>): Collector<T, A, R>;

/** This function flattens a nested iterable. */
function flatten<T>(iterable: Iterable<Iterable<T>>): Generator<T>;

/**
 * This function groups elements by a key extractor function.
 *
 * @example
 * const users = [
 *   { age: 25, name: 'Alice' },
 *   { age: 30, name: 'Bob' },
 *   { age: 25, name: 'Charlie' }
 * ]
 * const byAge = groupBy(users, u => u.age)
 * // Map { 25 => [Alice, Charlie], 30 => [Bob] }
 */
function groupBy<T, K>(iterable: Iterable<T>, keyExtractor: (value: T) => K): HashMap<K, ArrayList<T>>;

/**
 * This function groups elements by a classifier function.
 *
 * @example
 * const byAge = collect(users, groupingBy(u => u.age))
 * // Map<number, ArrayList<User>>
 */
function groupingBy<T, K>(classifier: (element: T) => K): Collector<T, HashMap<K, ArrayList<T>>, HashMap<K, ArrayList<T>>>;

/**
 * This function groups the elements and transforms each group with a downstream collector.
 *
 * @example
 * const countByAge = collect(
 *   users,
 *   groupingBy(u => u.age, counting())
 * )
 * // Map<number, number>
 */
function groupingByWith<T, K, A, D>(classifier: (element: T) => K, downstream: Collector<T, A, D>): Collector<T, HashMap<K, A>, HashMap<K, D>>;

/**
 * This function tells if a collection has a member. A layer proxy can add the member in its `get` trap
 * only, so the function also reads the member through the layer (C41).
 *
 * @example
 * if (hasCapability(collection, 'on')) {
 *   // Collection supports events
 *   collection.on('add', handler)
 * }
 */
const hasCapability: <C extends Collection<any>, K extends keyof any>(collection: C, capability: K) => collection is C & Record<K, unknown>;

/**
 * This function makes a hash function that hashes by a property.
 *
 * @example
 * const userHash = hashBy<User>((u) => u.id)
 */
const hashBy: <T>(accessor: (value: T) => any) => Hash<T>;

/**
 * Factory function to make a HashMap.
 *
 * @example
 * const map = hashMap<string, number>()
 * const mapWithOptions = hashMap<User, Data>({
 *   eq: (a, b) => a.id === b.id,
 *   hash: (u) => hashString(u.id)
 * })
 * const mapFromEntries = hashMap([['a', 1], ['b', 2]])
 */
function hashMap<K, V>(optionsOrEntries?: HashMapOptions<K, V> | Iterable<readonly [K, V]>): HashMap<K, V>;

/** Hash function for numbers. */
const hashNumber: (num: number) => number;

/**
 * Factory function to make a HashSet.
 *
 * @example
 * const set = hashSet<number>()
 * const setFromArray = hashSet([1, 2, 3, 2, 1]) // {1, 2, 3}
 * const setWithOptions = hashSet<string>({ initialCapacity: 32 })
 */
function hashSet<T>(optionsOrElements?: HashSetOptions<T> | Iterable<T>): HashSet<T>;

/** Hash function for strings using djb2 algorithm. */
const hashString: (str: string) => number;

/**
 * This function makes an immutable List from the given elements.
 *
 * @example
 * const list = immutableListOf(1, 2, 3)
 * list.get(0) // 1
 * list.add(4) // Error: Cannot modify readonly collection
 */
function immutableListOf<T>(...elements: T[]): List<T>;

/** This function makes an immutable Map from the given entries. */
function immutableMapOf<K, V>(...entries: [K, V][]): MapLike<K, V>;

/**
 * Helper to make a proxy that intercepts method calls.
 * Useful for implementing middleware that needs to wrap method invocations.
 *
 * @example
 * const logged = interceptMethods(collection, (target, method, args) => {
 *   console.log(`Calling ${String(method)} with`, args)
 *   const result = Reflect.apply(target[method], target, args)
 *   console.log(`Result:`, result)
 *   return result
 * })
 */
const interceptMethods: <C extends object>(target: C, interceptor: (target: C, method: keyof C, args: unknown[]) => unknown) => C;

/** This function gives each integer that is in the two sets, in the normal form. */
function intersectRanges(a: readonly IntegerRange[], b: readonly IntegerRange[]): IntegerRange[];

/** This function tells if a value is a range with two safe integers and `start <= end`. */
function isIntegerRange(value: unknown): value is IntegerRange;

/**
 * This function tells if a value is a valid key, for example a key that a client writes. A key that
 * is longer than `maxLength` is not valid.
 */
function isValidKey(key: unknown, options?: KeyCheckOptions): key is string;

/** This function collects elements into a Map. */
function iterToMap<T, K, V>(iterable: Iterable<T>, keyFn: (value: T) => K, valueFn: (value: T) => V): Map<K, V>;

/**
 * Joins elements into a string.
 *
 * @example
 * const csv = collect(['a', 'b', 'c'], joining(', '))
 * // "a, b, c"
 *
 * const bracketed = collect(
 *   ['a', 'b', 'c'],
 *   joining(', ', '[', ']')
 * )
 * // "[a, b, c]"
 */
function joining<T>(delimiter?: string, prefix?: string, suffix?: string): Collector<T, string[], string>;

/**
 * This function gives a key strictly between two keys. Without `prev`, the key comes before `next`.
 * Without `next`, it comes after `prev`. Without both, it gives the first key of a list ("a0").
 *
 * @throws RangeError when a key is not valid, or when `prev` is not before `next`
 *
 * @example
 * ```ts
 * keyBetween(undefined, undefined); // "a0"
 * keyBetween("a0", undefined); // "a1", after a0
 * keyBetween("a0", "a1"); // "a0V"
 * ```
 */
function keyBetween(prev: string | null | undefined, next: string | null | undefined): string;

/**
 * This function gives `count` keys in ascending order, strictly between two keys.
 * Use it to put several items at one place, or to give keys to a new list.
 *
 * @throws RangeError as `keyBetween`, or when `count` is not an integer of 0 or more
 */
function keysBetween(prev: string | null | undefined, next: string | null | undefined, count: number): string[];

/**
 * This function gives the writes of a move: the new key of the item that moves, and new keys for the
 * neighbors that need them. Give the other items of the list in order (by key, then by id), without
 * the item that moves. Also give the index of the drop, from 0 to their number (`dropIndex`).
 *
 * Two writers can give two items one key. A drop between two such items has no key between them.
 * So the helper first gives new keys to the items after the drop that have the key of the item before
 * it. Each write is `{ id, key }`. The writes of the neighbors come first, and the write of the item
 * that moves comes last.
 *
 * @throws RangeError when the index is outside the list, when the list holds the item that moves, or
 * when a key is not valid
 *
 * @example
 * ```ts
 * const index = dropIndex(pointer, others.map(centerOf));
 * for (const { id, key } of keysForDrop(others, index, dragged.id)) await save(id, { rank: key });
 * ```
 */
function keysForDrop(items: readonly KeyedItem[], index: number, movingId: string): Array<{
  id: string;
  key: string;
}>;

/** This function collects the last element. */
function last<T>(): Collector<T, T | undefined, T | undefined>;

/**
 * Factory function to make a LinkedHashMap.
 *
 * @example
 * const map = linkedHashMap<string, number>()
 * map.set('a', 1)
 * map.set('b', 2)
 *
 * @example
 * // With initial entries
 * const map = linkedHashMap<string, number>([
 *   ['a', 1],
 *   ['b', 2]
 * ])
 *
 * @example
 * // LRU cache with access order
 * const lru = linkedHashMap<string, number>({ accessOrder: true })
 */
function linkedHashMap<K, V>(optionsOrEntries?: LinkedHashMapOptions<K, V> | Iterable<[K, V]>): LinkedHashMap<K, V>;

/**
 * Factory function to make a LinkedList.
 *
 * @example
 * const list = linkedList<number>()
 * const listFromArray = linkedList([1, 2, 3])
 */
function linkedList<T>(optionsOrElements?: LinkedListOptions<T> | Iterable<T>): LinkedList<T>;

/**
 * This function makes a new ArrayList from the given elements.
 *
 * @example
 * const list = listOf(1, 2, 3, 4, 5)
 */
function listOf<T>(...elements: T[]): ArrayList<T>;

/**
 * This function makes an LRU cache.
 *
 * @param capacity - The maximum number of entries, or the options: a capacity, a bound on the sum of the sizes, or the two.
 * @param onEvict - The function that the cache starts for each entry that it evicts.
 * @throws RangeError when `capacity` or `size.max` is not a positive whole number, or when the options have no bound.
 */
function lruCache<K, V>(capacity: number | LRUCacheOptions<K, V>, onEvict?: (key: K, value: V) => void): LRUCache<K, V>;

/**
 * This function makes an LRU Map middleware.
 *
 * This function keeps the entries in the order of their last access.
 * When capacity is exceeded, the entry with the oldest access is evicted.
 *
 * @throws RangeError when `options.capacity` is not a positive whole number.
 */
function lruMap<K, V>(options: LRUOptions): Middleware<MapLike<K, V>, MapLike<K, V> & {
  readonly isFull: boolean;
}>;

/**
 * This function gives a pure function of one argument a memory of its results. An LRU cache keeps the results, so the
 * memory has a bound.
 *
 * - The key is the argument, compared as a `Map` compares its keys. Two objects with the same fields are two keys.
 * - Each read of a kept result is a use. A new result in a full cache removes the result with the oldest use.
 * - A result of `undefined` is a result, and the cache keeps it too.
 * - A call that throws keeps nothing, so the next call starts the function again.
 * - The callers share one result. Give a result that no caller changes, for example a string or a readonly record.
 * - With the bound `size`, the cache does not keep a result that is larger than the bound. The call gives it.
 *
 * @param make - The function. It gives the same result for the same key.
 * @param bound - The largest count of the results, or the options of `lruCache`.
 * @returns The function with the memory.
 * @throws RangeError when the bound is not a positive whole number, or when the options have no bound.
 */
function lruMemo<K, V>(make: (key: K) => V, bound: number | LRUCacheOptions<K, V>): LruMemo<K, V>;

/**
 * This function maps each element through a function.
 *
 * @example
 * const doubled = map([1, 2, 3], x => x * 2) // [2, 4, 6]
 */
function map<T, U>(iterable: Iterable<T>, fn: (value: T, index: number) => U): Generator<U>;

/**
 * This function makes a new HashMap from the given key-value pairs.
 *
 * @example
 * const map = mapOf(['a', 1], ['b', 2], ['c', 3])
 */
function mapOf<K, V>(...entries: [K, V][]): HashMap<K, V>;

/**
 * This function applies a mapping function before collecting.
 *
 * @example
 * const names = collect(
 *   users,
 *   mapping(u => u.name, toList())
 * )
 */
function mapping<T, U, A, R>(mapper: (element: T) => U, downstream: Collector<U, A, R>): Collector<T, A, R>;

/** This function gives the maximum element. */
function max<T>(iterable: Iterable<T>, compare?: (a: T, b: T) => number): T | undefined;

/** This function finds the maximum element. */
function maxBy<T>(comparator: (a: T, b: T) => number): Collector<T, T | undefined, T | undefined>;

/** This function gives the minimum element. */
function min<T>(iterable: Iterable<T>, compare?: (a: T, b: T) => number): T | undefined;

/** This function finds the minimum element. */
function minBy<T>(comparator: (a: T, b: T) => number): Collector<T, T | undefined, T | undefined>;

/** This function gives the ranges of `span` that are not in the set. A range outside `span` changes nothing. */
function missingRanges(span: IntegerRange, set: readonly IntegerRange[]): IntegerRange[];

/**
 * This function gives an immutable list consisting of n copies of the specified element.
 * It throws a `RangeError` when `n` is not a safe integer of 0 or more.
 *
 * @example
 * const list = nCopies(5, 'hello')
 * list.size // 5
 * list.get(2) // 'hello'
 */
function nCopies<T>(n: number, element: T): List<T>;

/** This function gives true if no elements match the predicate. */
function none<T>(iterable: Iterable<T>, predicate: (value: T) => boolean): boolean;

/** This function gives the normal form of a list of ranges. The ranges that touch or overlap become one range. */
function normalizeRanges(ranges: readonly IntegerRange[]): IntegerRange[];

/**
 * This function makes a comparator that treats null/undefined as less than all other values.
 *
 * @example
 * const compare = nullsFirst(numberCompare)
 */
const nullsFirst: <T>(compare: Compare<T>) => Compare<T | null | undefined>;

/**
 * This function makes a comparator that treats null/undefined as greater than all other values.
 *
 * @example
 * const compare = nullsLast(numberCompare)
 */
const nullsLast: <T>(compare: Compare<T>) => Compare<T | null | undefined>;

/**
 * This comparator gives the order of numbers by value. It gives -1, 0 or 1.
 * - `NaN` comes first, and two `NaN` values give 0.
 * - Two equal infinities give 0, and 0 equals -0.
 */
const numberCompare: Compare<number>;

/** Partitions elements into two arrays based on predicate. */
function partition<T>(iterable: Iterable<T>, predicate: (value: T) => boolean): [T[], T[]];

/**
 * Partitions elements into two groups based on a predicate.
 *
 * @example
 * const partitioned = collect(
 *   numbers,
 *   partitioningBy(n => n % 2 === 0)
 * )
 * // Map<boolean, ArrayList<number>>
 */
function partitioningBy<T>(predicate: (element: T) => boolean): Collector<T, HashMap<boolean, ArrayList<T>>, HashMap<boolean, ArrayList<T>>>;

/**
 * This function splits a list into parts, each under a limit of values or bytes. A sender with a limit for each
 * request sends one part in each request.
 *
 * - The parts hold each value one time, in the order of the list. No part is empty, and an empty list has no parts.
 * - A part ends only when the next value does not fit. No split in this order has fewer parts.
 * - A value over the limit of bytes is alone in its part. This is the only part that can be over the limit.
 * - A limit that is not valid, or a size that is negative or not finite, gives a `RangeError`.
 *
 * The function uses `bytesOf` one time for each value. For a limit of values on a lazy iterable, use `chunk`.
 */
function partsOf<T>(values: Iterable<T>, limit: PartsLimit<T>): T[][];

/**
 * This function pipes a value through a series of transformations.
 *
 * @example
 * const result = pipe(
 *   [1, 2, 3, 4, 5],
 *   (it) => map(it, x => x * 2),
 *   (it) => filter(it, x => x > 5),
 *   (it) => take(it, 2),
 *   toArray
 * ) // [6, 8]
 */
function pipe<T>(value: T, ...fns: Array<(value: any) => any>): any;

/**
 * This function gives the chunks that fill the missing ranges of `span`. Each chunk is in one cell of a grid of
 * `chunkSize` that starts at 0. Thus a chunk after a cut has the same bounds as before the cut, and each chunk has
 * `chunkSize` integers or fewer.
 */
function planChunks(span: IntegerRange, chunkSize: number, received?: readonly IntegerRange[]): IntegerRange[];

/**
 * Factory function to make a PriorityQueue.
 *
 * @example
 * // Min heap (default)
 * const minHeap = priorityQueue<number>()
 *
 * // Max heap
 * const maxHeap = priorityQueue<number>((a, b) => b - a)
 *
 * // From array
 * const pq = priorityQueue([5, 2, 8, 1, 9])
 *
 * // With custom comparator
 * const pq = priorityQueue<Task>((a, b) => a.priority - b.priority)
 */
function priorityQueue<T>(optionsOrElementsOrComparator?: PriorityQueueOptions<T> | Iterable<T> | Compare<T>): PriorityQueue<T>;

/** This function makes a new ArrayDeque from the given elements. */
function queueOf<T>(...elements: T[]): ArrayDeque<T>;

/**
 * This function makes a list of the numbers `start + i * step` from `start` (inclusive) up to `end` (exclusive).
 * Each number comes from `start` and its index, so the error of a fraction does not grow along the list.
 * A negative `step` counts down to `end`.
 * It throws a `RangeError` when `start`, `end` or `step` is not finite, when `step` is 0, or when the list is longer than an array.
 *
 * @example
 * const list = range(0, 5) // [0, 1, 2, 3, 4]
 * const list2 = range(10, 15) // [10, 11, 12, 13, 14]
 */
function range(start: number, end: number, step?: number): ArrayList<number>;

/** This function gives the count of the integers in a set. An overlap counts once. */
function rangeLength(set: readonly IntegerRange[]): number;

/**
 * This function makes a list containing integers from 0 to n (exclusive).
 *
 * @example
 * const list = rangeTo(5) // [0, 1, 2, 3, 4]
 */
function rangeTo(n: number): ArrayList<number>;

/**
 * Read-write lock implementation for collections.
 *
 * With this function, multiple concurrent readers can read, but a writer is exclusive.
 * More efficient than full synchronization for read-heavy workloads.
 *
 * @example
 * const list = compose(
 *   readWriteLock()
 * )(arrayList<number>())
 *
 * // Multiple reads can happen concurrently
 * await Promise.all([
 *   list.get(0),
 *   list.get(1),
 *   list.get(2)
 * ])
 */
function readWriteLock<C extends object>(): Middleware<C>;

/**
 * Generic readonly middleware.
 * Alias for readonlyCollection.
 */
function readonly<C extends object>(options?: ReadonlyOptions): Middleware<C>;

/**
 * This function makes a readonly Collection middleware.
 *
 * Generic version that works with any collection type.
 */
function readonlyCollection<T>(options?: ReadonlyOptions): Middleware<ReadonlyCollection<T>>;

/**
 * This function makes a readonly List middleware.
 *
 * All mutation methods will throw an error.
 * Read operations work normally.
 *
 * @example
 * const readonlyNumbers = compose(
 *   readonlyList()
 * )(arrayList([1, 2, 3]))
 */
function readonlyList<T>(options?: ReadonlyOptions): Middleware<ReadonlyList<T>>;

/** This function makes a readonly Map middleware. */
function readonlyMap<K, V>(options?: ReadonlyOptions): Middleware<ReadonlyMapLike<K, V>>;

/** This function makes a readonly Queue middleware. */
function readonlyQueue<T>(options?: ReadonlyOptions): Middleware<ReadonlyQueue<T>>;

/** This function reduces iterable to a single value. */
function reduce<T, U>(iterable: Iterable<T>, fn: (acc: U, value: T, index: number) => U, initial: U): U;

/** General reduction collector. */
function reducing<T>(identity: T, reducer: (acc: T, element: T) => T): Collector<T, T, T>;

/** Reducing with mapper. */
function reducingWith<T, U>(identity: U, mapper: (element: T) => U, reducer: (acc: U, mapped: U) => U): Collector<T, U, U>;

/**
 * This function makes the channel of a removing layer over `next`.
 * The channel forwards each removal below. It calls `below` first, so the layer corrects its own state first.
 */
function removalSource<R>(next: object, below?: (removal: R) => void): RemovalSource<R>;

/** The key of the removal channel on a layer. */
const removals: unique symbol;

/** This function gives the removal channel of a collection, or `undefined` when no layer of it removes. */
function removalsOf<R>(collection: object): RemovalChannel<R> | undefined;

/** This function removes one range from a set, and gives the normal form. */
function removeRange(set: readonly IntegerRange[], range: IntegerRange): IntegerRange[];

/**
 * The default handler of the error of a listener. It throws the error again in a microtask, as an
 * `EventTarget` reports the error of a listener. Thus the error is not lost, and the write that
 * sent the event does not fail.
 */
const reportListenerError: ListenerErrorHandler;

/** Reverses elements (materializes the iterable). */
function reverse<T>(iterable: Iterable<T>): Generator<T>;

/**
 * This function reverses a comparator.
 *
 * @example
 * const descending = reversed(numberCompare)
 */
const reversed: <T>(compare: Compare<T>) => Compare<T>;

/**
 * This function makes a readers-writer lock. More than one shared hold can be in progress at the same time. An
 * exclusive hold is alone. The requests get the lock in the order that they came, so shared requests cannot block an
 * exclusive request forever. A mode that is not `shared` or `exclusive` rejects with a `TypeError`.
 */
function rwLock(): RwLock;

/** This function makes a safe Deque middleware. */
function safeDeque<T>(): Middleware<Deque<T>, Deque<T> & {
  safe: SafeDequeOperations<T>;
}>;

/**
 * This function makes a safe List middleware.
 *
 * This function exposes a `safe` property with Optional/Result-based operations.
 */
function safeList<T>(): Middleware<List<T>, List<T> & {
  safe: SafeListOperations<T>;
}>;

/** This function makes a safe Map middleware. */
function safeMap<K, V>(): Middleware<MapLike<K, V>, MapLike<K, V> & {
  safe: SafeMapOperations<K, V>;
}>;

/** This function makes a safe Queue middleware. */
function safeQueue<T>(): Middleware<Queue<T>, Queue<T> & {
  safe: SafeQueueOperations<T>;
}>;

/** Scans (like reduce but emits intermediate results). */
function scan<T, U>(iterable: Iterable<T>, fn: (acc: U, value: T) => U, initial: U): Generator<U>;

/**
 * This function makes a semaphore with `permits` permits. The value is a whole number of 1 or more, or `Infinity`
 * for no bound. Another value throws a `RangeError`.
 */
function semaphore(permits: number): Semaphore;

/**
 * Structural equality for objects (shallow comparison of properties).
 * This function compares own enumerable properties with `defaultEq`.
 */
const shallowEq: Eq<any>;

/**
 * This function gives an immutable list containing only the specified element.
 *
 * @example
 * const list = singletonList(42)
 * list.size // 1
 * list.get(0) // 42
 * list.add(2) // Error: Cannot modify readonly collection
 */
function singletonList<T>(element: T): List<T>;

/** This function gives an immutable map containing only the specified key-value mapping. */
function singletonMap<K, V>(key: K, value: V): MapLike<K, V>;

/** This function skips the first n elements. */
function skip<T>(iterable: Iterable<T>, n: number): Generator<T>;

/** This function skips elements while predicate is true. */
function skipWhile<T>(iterable: Iterable<T>, predicate: (value: T) => boolean): Generator<T>;

/** This function gives true if any element matches the predicate. */
function some<T>(iterable: Iterable<T>, predicate: (value: T) => boolean): boolean;

/** This function sorts elements (materializes the iterable). */
function sort<T>(iterable: Iterable<T>, compare?: (a: T, b: T) => number): Generator<T>;

/** String comparison using locale-aware sorting. */
const stringCompare: Compare<string>;

/** Case-insensitive string comparison. */
const stringCompareIgnoreCase: Compare<string>;

/** This function gives each integer of `a` that is not in `b`, in the normal form. */
function subtractRanges(a: readonly IntegerRange[], b: readonly IntegerRange[]): IntegerRange[];

/** This function gives the sum of elements. */
function sum(iterable: Iterable<number>): number;

/**
 * This function gives a collector of the count, the sum, the extremes and the mean of the numbers of the elements.
 * No element gives the count 0, the extremes `Infinity` and `-Infinity`, and the mean 0. The collector folds with
 * `addToRunning` of `@mark1russell7/rigor-statistics`, so a NaN throws a `RangeError`.
 */
function summarizingNumber<T>(mapper: (element: T) => number): Collector<T, RunningSummary, SummaryStatistics>;

/**
 * This function makes a persistent tree of leaves with a summary of each part. Use the same `spec` object for each
 * tree that `concat` or `splice` joins.
 */
function summaryTree<Leaf, Summary>(spec: SummarySpec<Leaf, Summary>, leaves?: Iterable<Leaf>): SummaryTree<Leaf, Summary>;

/** Sums numeric elements. */
function summingNumber<T>(mapper: (element: T) => number): Collector<T, number, number>;

/**
 * This function makes a synchronized middleware that locks all method calls.
 *
 * Every method call on the collection is wrapped with a mutex,
 * making sure that atomic execution even in concurrent async scenarios.
 *
 * @example
 * const syncList = compose(
 *   synchronized()
 * )(arrayList<number>())
 *
 * // These additions are guaranteed to execute in order
 * await Promise.all([
 *   syncList.add(1),
 *   syncList.add(2),
 *   syncList.add(3)
 * ])
 */
function synchronized<C extends object>(): Middleware<C>;

/** Alias for Java compatibility: synchronizedCollection */
const synchronizedCollection: typeof synchronized;

/** Alias for Java compatibility: synchronizedList */
const synchronizedList: typeof synchronized;

/** Alias for Java compatibility: synchronizedMap */
const synchronizedMap: typeof synchronized;

/** Alias for Java compatibility: synchronizedSet */
const synchronizedSet: typeof synchronized;

/** This function takes the first n elements. It reads no element after the n-th one, and it reads nothing when n is 0. */
function take<T>(iterable: Iterable<T>, n: number): Generator<T>;

/** This function takes elements while predicate is true. */
function takeWhile<T>(iterable: Iterable<T>, predicate: (value: T) => boolean): Generator<T>;

/** This function does a side effect for each element. The stream does not change. */
function tap<T>(iterable: Iterable<T>, fn: (value: T, index: number) => void): Generator<T>;

/**
 * This function collects with two collectors and combines results.
 *
 * @example
 * const stats = collect(
 *   numbers,
 *   teeing(
 *     summingNumber(n => n),
 *     counting(),
 *     (sum, count) => ({ sum, count, avg: sum / count })
 *   )
 * )
 */
function teeing<T, A1, A2, R1, R2, R>(collector1: Collector<T, A1, R1>, collector2: Collector<T, A2, R2>, combiner: (r1: R1, r2: R2) => R): Collector<T, [A1, A2], R>;

/**
 * Chains comparators. If the first comparator gives 0 (equal),
 * tries the next comparator, and so on.
 *
 * @example
 * const userCompare = thenComparing(
 *   comparing<User>('lastName'),
 *   comparing<User>('firstName'),
 *   comparing<User>('age')
 * )
 */
const thenComparing: <T>(...comparators: Compare<T>[]) => Compare<T>;

/** This function collects elements into an array. */
function toArray<T>(iterable: Iterable<T>): T[];

/**
 * This function converts an iterable to a HashMap using a key extractor function.
 *
 * @example
 * const users = [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }]
 * const userMap = toMap(users, u => u.id)
 */
function toMap<T, K>(iterable: Iterable<T>, keyExtractor: (value: T) => K): HashMap<K, T>;
function toMap<T, K, V>(iterable: Iterable<T>, keyExtractor: (value: T) => K, valueExtractor: (value: T) => V): HashMap<K, V>;

/** This function collects elements into a Set. */
function toSet<T>(iterable: Iterable<T>): Set<T>;

/**
 * Factory function to make a TreeMap.
 *
 * @example
 * const map = treeMap<string, number>()
 * map.set('c', 3)
 * map.set('a', 1)
 * map.set('b', 2)
 * // Iteration order: a, b, c
 *
 * @example
 * // With initial entries
 * const map = treeMap<string, number>([
 *   ['c', 3],
 *   ['a', 1],
 *   ['b', 2]
 * ])
 *
 * @example
 * // Custom comparator for descending order
 * const map = treeMap<number, string>({ compare: (a, b) => b - a })
 */
function treeMap<K, V>(optionsOrEntries?: TreeMapOptions<K, V> | Iterable<[K, V]>): TreeMap<K, V>;

/**
 * Factory function to make a TreeSet.
 *
 * @example
 * const set = treeSet<string>()
 * set.add('c')
 * set.add('a')
 * set.add('b')
 * // Iteration order: a, b, c
 *
 * @example
 * // With initial elements
 * const set = treeSet(['c', 'a', 'b'])
 * // Iteration order: a, b, c
 *
 * @example
 * // Custom comparator for descending order
 * const set = treeSet<number>({ compare: (a, b) => b - a })
 */
function treeSet<T>(optionsOrElements?: TreeSetOptions<T> | Iterable<T>): TreeSet<T>;

/** Factory function to make a TTL cache. */
function ttlCache<K, V>(ttl: number, options?: {
  checkInterval?: number;
  onExpire?: (key: K, value: V) => void;
  clock?: Clock;
}): TTLCache<K, V>;

/**
 * This function makes a TTL Collection middleware.
 *
 * Note: This is less precise than TTL map because collections don't have keys.
 * Elements are tracked by reference, which can fail for primitive types.
 */
function ttlCollection<T>(options: Omit<TTLOptions, "onExpire"> & {
  onExpire?: (info: {
    element: T;
    createdAt: number;
    expiredAt: number;
  }) => void;
}): Middleware<Collection<T>, Collection<T> & {
  readonly dispose: () => void;
}>;

/**
 * This function makes a TTL Map middleware.
 *
 * An entry is live while the time is less than the time of its last `set` plus `ttl`.
 * Each access to the map first removes the expired entries, so each read shows only live entries.
 * The layer gives each expired entry to `onExpire` one time, in the order of expiry.
 * A background interval also removes expired entries, so `onExpire` occurs with no access.
 *
 * The layer keeps the times in the order of expiry, so the removal before an access is amortized O(1).
 * This order needs a clock that does not go back. If the clock goes back, an entry can stay until the entries before it expire.
 */
function ttlMap<K, V>(options: TTLOptions): Middleware<MapLike<K, V>, MapLike<K, V> & {
  readonly dispose: () => void;
}>;

/** This function gives each integer that is in one of the two sets, in the normal form. */
function unionRanges(a: readonly IntegerRange[], b: readonly IntegerRange[]): IntegerRange[];

/**
 * This function makes the keys of a list unique. A renderer that keys the children of a list needs one key for each child.
 *
 * - The result has one key for each key of the list, in the same order, and no key two times.
 * - The first item of a key keeps the key. Each next item gets the key with a suffix, for example `a#2`.
 * - A suffixed key is not the own key of a different item. For `a`, `a` and `a#2`, the second item gets `a#3`.
 * - The same list gives the same keys.
 * - A `first` that is not a whole number of 0 or more gives a `RangeError`.
 */
function uniqueKeys(keys: Iterable<string>, options?: UniqueKeysOptions): string[];

/** This function makes a sliding window of specified size. */
function window<T>(iterable: Iterable<T>, size: number): Generator<T[]>;

/**
 * Zips multiple iterables together.
 *
 * The result ends with the shortest iterable, and it is empty when there is no iterable. At its end, and when its reader
 * stops early, it closes each iterable that has more elements.
 */
function zip<T extends any[]>(...iterables: { [K in keyof T]: Iterable<T[K]>; }): Generator<T>;
````

## `@mark1russell7/collections/dag`

```ts
import {
  type DAGExecutionOptions, type DAGNode, type DAGResult, type DependencyDAG, type NodeProcessor,
  type NodeResult, buildLeveledDAG, buildNodeMap, createNode, createProcessor, executeDAG,
  executeDAGSequential, filterDAGFromRoot, getAncestors, getDescendants, getTopologicalOrder,
  visualizeDAG,
} from "@mark1russell7/collections/dag";
```

```ts
/** Options for DAG execution */
interface DAGExecutionOptions<TNode extends DAGNode = DAGNode> {
  concurrency?: number;
  failFast?: boolean;
  skipDependents?: boolean;
  onNodeStart?: (node: TNode) => void;
  onNodeComplete?: (result: NodeResult<TNode>) => void;
}

/** A node in a dependency DAG */
interface DAGNode<TData = unknown> {
  id: string;
  dependencies: string[];
  level?: number;
  data?: TData | undefined;
}

/** The result of a run of an entire DAG */
interface DAGResult<TNode extends DAGNode = DAGNode> {
  success: boolean;
  results: Map<string, NodeResult<TNode>>;
  failedNodes: string[];
  skippedNodes: string[];
  totalDuration: number;
}

/** A dependency DAG with level information for parallel execution */
interface DependencyDAG<TNode extends DAGNode = DAGNode> {
  nodes: Map<string, TNode>;
  levels: TNode[][];
  roots: string[];
  leaves: string[];
}

/** Processor function type */
type NodeProcessor<TNode extends DAGNode = DAGNode> = (node: TNode) => Promise<NodeResult<TNode>>;

/** Result of processing a single node */
interface NodeResult<TNode extends DAGNode = DAGNode> {
  node: TNode;
  success: boolean;
  error?: Error | undefined;
  duration: number;
  logs: string[];
  output?: unknown | undefined;
  skipped?: boolean | undefined;
}

/**
 * This function builds a leveled DAG from nodes, with Kahn's algorithm.
 *
 * This assigns levels to each node where:
 * - Level 0: Nodes with no dependencies (leaves)
 * - Level N: Nodes whose dependencies are all at level < N
 *
 * Nodes at the same level can be processed in parallel.
 *
 * @throws Error if a cycle is detected
 */
function buildLeveledDAG<TNode extends DAGNode>(nodes: Map<string, TNode>): DependencyDAG<TNode>;

/** This function builds a Map of nodes from an array. */
function buildNodeMap<TNode extends DAGNode>(nodes: TNode[]): Map<string, TNode>;

/** This function makes a DAG node from a minimal input. */
function createNode<TData = unknown>(id: string, dependencies?: string[], data?: TData | undefined): DAGNode<TData>;

/** This function makes a simple processor that wraps an async function. */
function createProcessor<TNode extends DAGNode>(fn: (node: TNode) => Promise<void>): (node: TNode) => Promise<NodeResult<TNode>>;

/**
 * This function starts a DAG level by level, with the nodes of each level in parallel.
 *
 * - Levels are processed sequentially (level 0 first, then level 1, and so on)
 * - Within each level, nodes are processed in parallel up to concurrency limit
 * - Supports fail-fast or continue-on-error modes
 *
 * A processor that throws does NOT reject the whole run. The run records the throw
 * as a failed NodeResult, so partial results are always given.
 *
 * With `skipDependents` (the default), a node whose dependency failed or was skipped does not start. Its result has
 * `skipped: true` and an error that names those dependencies. A dependency outside the DAG does not count.
 *
 * `failFast` operates on levels. When a node of a level fails, each node of that level continues to its end.
 * This includes the nodes that did not start before the failure, when `concurrency` is less than the
 * size of the level. No later level starts. The run does not cancel a node.
 *
 * A node that did not start (`skipped: true`) calls neither `onNodeStart` nor `onNodeComplete`.
 */
function executeDAG<TNode extends DAGNode>(dag: DependencyDAG<TNode>, processor: (node: TNode) => Promise<NodeResult<TNode>>, options?: DAGExecutionOptions<TNode>): Promise<DAGResult<TNode>>;

/** This function starts a DAG one node at a time, with no nodes in parallel. */
function executeDAGSequential<TNode extends DAGNode>(dag: DependencyDAG<TNode>, processor: (node: TNode) => Promise<NodeResult<TNode>>, options?: Omit<DAGExecutionOptions<TNode>, "concurrency">): Promise<DAGResult<TNode>>;

/** This function filters a DAG to the nodes that a root can reach. */
function filterDAGFromRoot<TNode extends DAGNode>(nodes: Map<string, TNode>, rootId: string): Map<string, TNode>;

/** This function gives all ancestors of a node: the nodes that this node depends on, transitively. */
function getAncestors<TNode extends DAGNode>(nodes: Map<string, TNode>, id: string): Set<string>;

/** This function gives all descendants of a node: the nodes that depend on this node, transitively. */
function getDescendants<TNode extends DAGNode>(nodes: Map<string, TNode>, id: string): Set<string>;

/** This function gives the topological order: a flat list, leaves first. */
function getTopologicalOrder<TNode extends DAGNode>(dag: DependencyDAG<TNode>): TNode[];

/** Visualize the DAG structure (for debugging) */
function visualizeDAG<TNode extends DAGNode>(dag: DependencyDAG<TNode>): string;
```

## `@mark1russell7/collections/graph`

```ts
import {
  type AlternativePath, type AlternativePaths, type AlternativePathsOptions, type Antichain,
  type ComponentHeightsOptions, type CriticalPath, type DirectedCycle, type HittingSet,
  type HittingSetChoice, type HittingSetOptions, type ListSchedule, type ListScheduleOptions,
  NUMBER_RING, type OrderedRing, type PathEdge, type PathSetReliability,
  type PathSetReliabilityOptions, type PeriodSchedule, type PeriodScheduleOptions, type PeriodTask,
  type ReliabilityEdge, type ReliabilityOptions, type ReliabilityPath, STOP_ORDER_EXACT_LIMIT,
  type ScheduleProblem, type ScheduleTask, type ScheduledTask, type ShortestPath,
  type ShortestPathOptions, type StopOrder, type StopOrderInput, type StopOrderOptions,
  type StopVisit, type StopWindow, type StrongComponents, type TaskTimes,
  type TwoTerminalReliability, type WeightedEdge, type WeightedPath, alternativePaths,
  componentHeights, criticalPath, cycleThrough, cyclicComponents, directedCycles,
  hubBreadthFirstOrder, listSchedule, maxWeightAntichain, minimumHittingSet, pathSetReliability,
  periodSchedule, postorder, reachableCompact, shortestPath, stopOrder, strongComponentsCompact,
  stronglyConnectedComponents, twoTerminalReliability,
} from "@mark1russell7/collections/graph";
```

```ts
/** A path of `alternativePaths`, with its overlap with the first path. */
interface AlternativePath<Node> extends WeightedPath<Node> {
  readonly overlap: number;
}

/**
 * The result of `alternativePaths`. `paths` is empty when no path goes from the source to the target. Else the first
 * path is the result of `shortestPath`, and the next paths come in the order that the searches found them.
 * `rounds` counts the searches.
 */
interface AlternativePaths<Node> {
  readonly paths: readonly AlternativePath<Node>[];
  readonly rounds: number;
}

/** The options of `alternativePaths`. */
interface AlternativePathsOptions<Node> extends ShortestPathOptions<Node> {
  readonly count?: number | undefined;
  readonly mode?: "penalty" | "disjoint" | undefined;
  readonly penalty?: number | undefined;
  readonly maxOverlap?: number | undefined;
  readonly maxRounds?: number | undefined;
}

/** An antichain of a directed acyclic graph, with the sum of the weights of its nodes. */
interface Antichain<Id> {
  readonly nodes: readonly Id[];
  readonly weight: number;
}

/** The options of {@link componentHeights}. */
interface ComponentHeightsOptions {
  readonly isJoint?: (node: number) => boolean;
}

/** The result of `criticalPath`. */
type CriticalPath<K> = {
  readonly kind: "ok";
  readonly length: number;
  readonly order: readonly K[];
  readonly times: ReadonlyMap<K, TaskTimes>;
  readonly path: readonly K[];
} | ScheduleProblem<K>;

/** A cycle of a directed graph: the nodes of its component, and one shortest way around. */
interface DirectedCycle<Id> {
  readonly nodes: readonly Id[];
  readonly path: readonly Id[];
}

/**
 * The result of `minimumHittingSet`.
 *
 * - `exact`: the search ended, and no hitting set has a smaller weight.
 * - `budget`: the search passed `maxSteps` before its end. `best` hits each set, but a smaller one can exist.
 * - `none`: the set at the index `empty` has no element, so no set hits it.
 */
type HittingSet<T> = (HittingSetChoice<T> & {
  readonly kind: "exact";
  readonly steps: number;
}) | {
  readonly kind: "budget";
  readonly best: HittingSetChoice<T>;
  readonly steps: number;
} | {
  readonly kind: "none";
  readonly empty: number;
};

/** A set of elements that hits each set of a family, with the sum of the weights of its elements. */
interface HittingSetChoice<T> {
  readonly elements: readonly T[];
  readonly weight: number;
}

/** The options of `minimumHittingSet`. */
interface HittingSetOptions<T> {
  readonly weight?: ((element: T) => number) | undefined;
  readonly maxSteps?: number | undefined;
}

/** The result of `listSchedule`. */
type ListSchedule<K, R> = {
  readonly kind: "ok";
  readonly makespan: number;
  readonly tasks: readonly ScheduledTask<K, R>[];
  readonly byId: ReadonlyMap<K, ScheduledTask<K, R>>;
} | ScheduleProblem<K>;

/** The options of `listSchedule`. */
interface ListScheduleOptions<K, R> {
  readonly resource?: ((task: K) => R) | undefined;
  readonly capacity?: ((resource: R) => number) | undefined;
  readonly priority?: ((task: K) => number) | undefined;
  readonly release?: ((task: K) => number) | undefined;
}

/** The ring of the JavaScript numbers. Each operation rounds to the nearest float. `NaN` has no order. */
const NUMBER_RING: OrderedRing<number>;

/**
 * The arithmetic of `twoTerminalReliability`: a commutative ring with one, and an order. The rationals and the floats
 * are examples. The function uses only these operations, so a ring of exact fractions gives an exact result.
 */
interface OrderedRing<N> {
  readonly zero: N;
  readonly one: N;
  readonly add: (a: N, b: N) => N;
  readonly sub: (a: N, b: N) => N;
  readonly mul: (a: N, b: N) => N;
  readonly compare: (a: N, b: N) => number;
}

/**
 * A directed edge of `shortestPath` and `alternativePaths`, from the node `from` to the node `to`. Its `weight` is a
 * finite number from 0. An undirected edge is two directed edges, one in each direction.
 */
interface PathEdge<Node> {
  readonly from: Node;
  readonly to: Node;
  readonly weight: number;
}

/**
 * The result of `pathSetReliability`.
 *
 * - `exact`: `value` is the chance that each edge of one path or more works. `importance` gives the Birnbaum
 *   importance of each edge, by index. `steps` counts the subproblems of the factoring and the comparisons of two paths.
 * - `budget`: the factoring passed `maxSteps`, and the result has no value. It comes only when `interval` is not true.
 * - `interval`: the factoring passed `maxSteps` with `interval` true. The value is from `low` to `high`, both included.
 *   The factoring stops at the budget, and each subproblem that it did not factor is open. `open` counts them.
 * - An open subproblem counts the chance of its best path for the low end, and the noisy-or of its paths for the high
 *   end (Esary and Proschan, 1963). Each step of the factoring keeps the order of the two ends, so the two ends hold.
 *   More budget gives an interval that is not wider.
 */
type PathSetReliability<N> = {
  readonly kind: "exact";
  readonly value: N;
  readonly importance: readonly N[];
  readonly steps: number;
} | {
  readonly kind: "budget";
  readonly steps: number;
} | {
  readonly kind: "interval";
  readonly low: N;
  readonly high: N;
  readonly open: number;
  readonly steps: number;
};

/** The options of `pathSetReliability`. */
interface PathSetReliabilityOptions {
  readonly maxSteps?: number | undefined;
  readonly interval?: boolean | undefined;
}

/** The result of `periodSchedule`. */
type PeriodSchedule<K, R> = {
  readonly kind: "ok";
  readonly periods: number;
  readonly tasks: readonly PeriodTask<K, R>[];
  readonly byId: ReadonlyMap<K, PeriodTask<K, R>>;
  readonly unfinished: readonly K[];
} | ScheduleProblem<K>;

/** The options of `periodSchedule`. */
interface PeriodScheduleOptions<K, R> {
  readonly resource?: ((task: K) => R) | undefined;
  readonly capacity?: ((resource: R, period: number) => number) | undefined;
  readonly priority?: ((task: K) => number) | undefined;
  readonly release?: ((task: K) => number) | undefined;
  readonly gap?: number | undefined;
  readonly horizon?: number | undefined;
}

/** A task in a schedule by periods. */
interface PeriodTask<K, R> {
  readonly id: K;
  readonly resource: R;
  readonly start: number;
  readonly end: number;
  readonly wait: number;
}

/** A directed edge of `twoTerminalReliability`. It works with the chance `chance`, and it fails else. */
interface ReliabilityEdge<Node, N> {
  readonly from: Node;
  readonly to: Node;
  readonly chance: N;
}

/** The options of `twoTerminalReliability`. */
interface ReliabilityOptions {
  readonly hopCap?: number | undefined;
  readonly maxSteps?: number | undefined;
}

/** A path from the source to the target. It goes through no node two times. */
interface ReliabilityPath<N> {
  readonly edges: readonly number[];
  readonly chance: N;
}

/** The largest value of the option `exactUpTo`. The exact search keeps a list of labels for each subset of the stops. */
const STOP_ORDER_EXACT_LIMIT = 16;

/** A problem in the tasks that stops each schedule. */
type ScheduleProblem<K> =
{
  readonly kind: "duplicate";
  readonly task: K;
} |   {
  readonly kind: "missing";
  readonly task: K;
  readonly dependency: K;
} |   {
  readonly kind: "cycle";
  readonly cycle: readonly K[];
};

/** A task of a schedule. */
interface ScheduleTask<K> {
  readonly id: K;
  readonly duration: number;
  readonly after?: Iterable<K> | undefined;
}

/** A task in a list schedule. */
interface ScheduledTask<K, R> {
  readonly id: K;
  readonly resource: R;
  readonly unit: number;
  readonly start: number;
  readonly end: number;
  readonly wait: number;
}

/**
 * The result of `shortestPath`. `steps` counts the nodes that the search took from its heap and expanded.
 *
 * - `path`: the path with the smallest cost.
 * - `none`: no path goes from the source to the target.
 */
type ShortestPath<Node> = (WeightedPath<Node> & {
  readonly kind: "path";
  readonly steps: number;
}) | {
  readonly kind: "none";
  readonly steps: number;
};

/** The options of `shortestPath`. */
interface ShortestPathOptions<Node> {
  readonly heuristic?: ((node: Node) => number) | undefined;
}

/**
 * The result of `stopOrder`.
 *
 * - `exact`: no other order visits more stops, or the same count with a smaller objective.
 * - `local`: the result of a local search. `lowerBound` is a lower bound of the objective for the same stops.
 * - `none`: the search finds no order that arrives at the fixed end in time. For the exact search, no such order exists.
 */
interface StopOrder {
  readonly kind: "exact" | "local" | "none";
  readonly visits: readonly StopVisit[];
  readonly dropped: readonly number[];
  readonly finish: number;
  readonly drive: number;
  readonly wait: number;
  readonly lowerBound: number;
  readonly gap: number;
  readonly steps: number;
}

/** The input of `stopOrder`. Each time and each cost has the same unit, for example minutes. */
interface StopOrderInput {
  readonly cost: readonly (readonly (number | null)[])[];
  readonly start?: number | undefined;
  readonly end?: number | "start" | undefined;
  readonly stops?: readonly number[] | undefined;
  readonly dwell?: readonly (number | undefined)[] | undefined;
  readonly windows?: readonly (StopWindow | null | undefined)[] | undefined;
  readonly startTime?: number | undefined;
}

/** The options of `stopOrder`. */
interface StopOrderOptions {
  readonly objective?: "finish" | "drive" | undefined;
  readonly exactUpTo?: number | undefined;
  readonly maxRounds?: number | undefined;
}

/** One node of a trip, with its times. */
interface StopVisit {
  readonly node: number;
  readonly arrive: number;
  readonly begin: number;
  readonly leave: number;
  readonly slack: number;
}

/** The window of time of a node. A visit begins at `open` or later, and ends at `close` or earlier. */
interface StopWindow {
  readonly open: number;
  readonly close: number;
}

/** The strongly connected components of a directed graph, by the algorithm of Tarjan with its own stack. */
interface StrongComponents {
  readonly of: Int32Array;
  readonly list: readonly (readonly number[])[];
}

/** The times of a task in the critical path method. */
interface TaskTimes {
  readonly earliestStart: number;
  readonly earliestEnd: number;
  readonly latestStart: number;
  readonly latestEnd: number;
  readonly slack: number;
  readonly tail: number;
}

/**
 * The result of `twoTerminalReliability`. The paths are each path of `hopCap` edges or fewer that goes through no
 * node two times. They come from the largest chance to the smallest. Two paths with the same chance are in the order of their edge indices.
 *
 * - `exact`: `value` is the chance that one path or more works. `importance` gives the Birnbaum importance of each
 *   edge, by index: the value when the edge works, minus the value when it fails.
 * - `bounds`: the expansion passed `maxSteps`. `best` and `noisyOr` hold the value.
 * - `partial`: the path search passed `maxSteps`. `best` is the largest chance of the paths that it found. It is a
 *   lower bound of the value, and 1 is the only upper bound.
 *
 * `best` is the chance of the first path, a lower bound of the value. `noisyOr` is one minus the product of the
 * chances that each path fails. It is an upper bound of the value (Esary and Proschan, 1963). With no path, each is 0.
 */
type TwoTerminalReliability<N> = {
  readonly kind: "exact";
  readonly value: N;
  readonly best: N;
  readonly noisyOr: N;
  readonly importance: readonly N[];
  readonly paths: readonly ReliabilityPath<N>[];
  readonly steps: number;
} | {
  readonly kind: "bounds";
  readonly best: N;
  readonly noisyOr: N;
  readonly paths: readonly ReliabilityPath<N>[];
  readonly steps: number;
} | {
  readonly kind: "partial";
  readonly best: N;
  readonly paths: readonly ReliabilityPath<N>[];
  readonly steps: number;
};

/** An undirected edge between the nodes `a` and `b`. The default weight is 1. */
interface WeightedEdge {
  readonly a: number;
  readonly b: number;
  readonly weight?: number | undefined;
}

/** A path from the source to the target. */
interface WeightedPath<Node> {
  readonly nodes: readonly Node[];
  readonly edges: readonly number[];
  readonly cost: number;
}

/**
 * This function gives a shortest path from `from` to `to`, and different paths after it. Each search after the first
 * changes the weights by the option `mode`, and then searches again.
 *
 * - The mode `penalty` multiplies the weight of each edge of the last path by `penalty`. The next path avoids the
 *   edges of the earlier paths, but it can use some of them. An edge with the weight 0 keeps the weight 0.
 * - The mode `disjoint` removes the edges of each path. Thus the paths share no edge. The order is greedy: a graph
 *   can have more disjoint paths than the result.
 * - Each path has its true cost, with the weights of the edge list, and its overlap with the first path.
 * - A path with the same edges as an earlier path is not in the result again. It counts as a search.
 * - The searches stop at `count` paths, at `maxRounds` searches, or when no path is left.
 * - The rules of the edges, of `heuristic` and of the ties are the rules of `shortestPath`. A bad `count`,
 *   `penalty`, `maxOverlap` or `maxRounds` throws a `RangeError`.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 */
function alternativePaths<Node>(edges: readonly PathEdge<Node>[], from: Node, to: Node, options?: AlternativePathsOptions<Node>): AlternativePaths<Node>;

/**
 * This function gives the height of each strongly connected component of a directed graph. The heights are the order
 * of a schedule that evaluates each node after the nodes that its edges reach.
 *
 * - A component with no edge to a different component has the height 0.
 * - Each other component is one higher than the highest component that its edges reach.
 * - A component with only joints has the height of the highest component that it reaches, or -1 when it reaches none.
 * - Without joints, two components of one height have no edge between them. A schedule can evaluate them at one time.
 *
 * The function takes linear time, and it does not change its arguments. A bad `start`, or a target outside the nodes,
 * throws a `RangeError`.
 *
 * @param components - The components from `strongComponentsCompact` of the same graph. The deepest component is first.
 * @param start - The first edge of each node: the edges of `v` go from `start[v]` up to `start[v + 1]`.
 * @param targets - The node that each edge reaches.
 * @param options - The option `isJoint` marks the nodes that add no height.
 * @returns The height of each component, by the index of the component.
 */
function componentHeights(components: StrongComponents, start: ArrayLike<number>, targets: ArrayLike<number>, options?: ComponentHeightsOptions): Int32Array;

/**
 * This function gives the critical path of the tasks. It gives the earliest and the latest times of each task and its
 * slack. It also gives one chain of tasks whose durations give the length of the schedule. The schedule has no limit of
 * resources.
 *
 * - The order is topological, with the input order among the ready tasks.
 * - The path starts at the first task in the order whose tail is the length. Then it goes to the successor with the
 *   longest tail, the first in the input order on a tie. So the sum of its durations is the length, with no rounding.
 * - Two tasks with one id, a dependency that is not a task, or a cycle, give a problem in place of a result.
 * - A duration that is not a finite number from 0 throws a `RangeError`.
 *
 * The function is pure. The work is linear in the count of the tasks and dependencies, plus a heap for the order.
 */
function criticalPath<K>(tasks: Iterable<ScheduleTask<K>>): CriticalPath<K>;

/**
 * This function gives a shortest cycle through the node `start` of a directed graph. The result is `undefined` when
 * `start` is on no cycle.
 *
 * - The first item and the last item of the cycle are `start`. An edge from `start` to itself gives `[start, start]`.
 * - The search is breadth-first from `start`, and it stops at the first way back. So it calls `successors` at most one
 *   time for each node that `start` reaches, and for no other node. A check of one node does not read the full graph.
 * - Of two cycles with the same length, the result is the cycle that the order of `successors` gives first.
 * - The function compares the nodes as a `Map` compares its keys.
 *
 * The time is linear in the count of the edges that the search reads.
 *
 * @param start - The node that the cycle goes through.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @returns The nodes of the cycle in the order of its edges, or `undefined`.
 */
function cycleThrough<Id>(start: Id, successors: (node: Id) => Iterable<Id>): Id[] | undefined;

/**
 * This function tells which strongly connected components have a cycle. Such a component has two or more nodes, or one
 * node with an edge to itself.
 *
 * The function takes linear time, and it does not change its arguments. A bad `start`, or a target outside the nodes,
 * throws a `RangeError`.
 *
 * @param components - The components from `strongComponentsCompact` of the same graph.
 * @param start - The first edge of each node: the edges of `v` go from `start[v]` up to `start[v + 1]`.
 * @param targets - The node that each edge reaches.
 * @returns One flag for each component, by the index of the component: `true` for a component with a cycle.
 */
function cyclicComponents(components: StrongComponents, start: ArrayLike<number>, targets: ArrayLike<number>): boolean[];

/**
 * This function gives the cycles of a directed graph: one for each strongly connected component that has a cycle. Use
 * it to tell a person which tasks wait on each other, and on which way.
 *
 * - The order of the cycles is the order of `stronglyConnectedComponents`: the deepest component is first.
 * - A component can have more cycles than one. The result has a shortest cycle through its first node only.
 * - A successor that is not in `nodes` is not an edge. An edge from a node to itself is a cycle of one node.
 * - The function calls `successors` one time for each node.
 *
 * The time is linear in the count of the nodes and the edges. A graph with no cycle gives an empty list.
 *
 * @param nodes - The nodes. Their order gives the order of the search, and the order in each component.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @returns One cycle for each component with a cycle.
 */
function directedCycles<Id>(nodes: Iterable<Id>, successors: (node: Id) => Iterable<Id>): DirectedCycle<Id>[];

/**
 * This function gives a breadth-first order of the nodes `0` to `n - 1` of an undirected weighted graph.
 *
 * - The hub of a component is the node with the largest sum of edge weights. `compare`, then the lower index, breaks a tie.
 * - The order starts at the hub of each component, and goes breadth-first. `compare`, then the lower index, orders the neighbours of a node.
 * - Without edges, each node is a component, so the order is the order of `compare`.
 * - An edge from a node to itself adds no weight.
 * - A bad `n`, an index outside the nodes, or a weight that is not a finite number above 0, throws a `RangeError`.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 */
function hubBreadthFirstOrder(n: number, edges?: readonly WeightedEdge[], compare?: (i: number, j: number) => number): number[];

/**
 * This function gives a list schedule of the tasks on resources with a count of units. At each time, each free unit
 * starts the ready task of its resource with the highest priority. A task is ready when its dependencies end and its
 * release time comes. A task keeps its unit from its start to its end.
 *
 * - The default priority is the tail of the task, so the longest chain goes first (the rule of the critical path).
 * - Ties in the priority go to the first task in the input order. A task takes the free unit with the smallest number.
 * - With an infinite capacity, each task starts when it is ready, so the schedule is the earliest start of
 *   `criticalPath`.
 * - Two tasks with one id, a dependency that is not a task, or a cycle, give a problem in place of a result.
 * - A bad duration, capacity, priority or release throws a `RangeError`.
 *
 * The function is pure if its options are pure. It calls `capacity` one time for each resource.
 */
function listSchedule<K, R = undefined>(tasks: Iterable<ScheduleTask<K>>, options?: ListScheduleOptions<K, R>): ListSchedule<K, R>;

/**
 * This function gives an antichain of a directed acyclic graph with the largest sum of weights. A node `u` comes before
 * a node `v` when a path goes from `u` to `v`. An antichain is a set of nodes with no path between two of them. Thus
 * the nodes of an antichain can occur at the same time. For example, let the nodes be the jobs of a workflow. Let each
 * edge go from a job to a job that needs it. Let the weight be the runners of each job. Then the result is the peak
 * count of runners.
 *
 * - The result is exact. The weighted theorem of Dilworth tells that the largest weight of an antichain is a smallest
 *   flow. That flow sends the weight of each node, or more, through that node.
 * - The function splits each node `v` into an edge `v_in -> v_out` with the lower bound `weight(v)`. Each edge
 *   `u_out -> v_in`, each edge from the source to `v_in` and each edge from `v_out` to the sink has no upper bound.
 * - The first flow sends the weight of each node on its own path. A maximum flow back from the sink to the source, by
 *   Dinic, makes it the smallest flow.
 * - The minimum cut of that flow gives the antichain. It has each node `v` with `v_in` on the side of the source and
 *   `v_out` on the side of the sink.
 * - The time is the time of Dinic on `2n + 2` nodes and `3n + m` edges, for `n` nodes and `m` edges.
 * - The default weight is 1. Then the result is the width of the graph: the largest count of nodes in an antichain.
 * - A node with the weight 0 can be in the result or not.
 * - A successor that is not in `nodes` is not an edge. A node that comes two times in `nodes` counts one time. An edge
 *   that comes two times counts one time. The function compares the nodes as a `Map` compares its keys.
 * - The same graph in the same order gives the same result. No node gives the empty antichain with the weight 0.
 * - A weight that is not a whole number from 0 throws a `RangeError`. A sum of weights above
 *   `Number.MAX_SAFE_INTEGER` also throws one.
 * - A cycle throws a `RangeError` that names the nodes of the cycle. An edge from a node to itself is a cycle.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 *
 * @param nodes - The nodes. Their order gives the order of the result.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @param weight - The weight of a node: a whole number from 0. The default is 1.
 * @returns An antichain with the largest weight, and that weight.
 */
function maxWeightAntichain<Id>(nodes: Iterable<Id>, successors: (node: Id) => Iterable<Id>, weight?: (node: Id) => number): Antichain<Id>;

/**
 * This function gives a hitting set of a family of sets with the smallest sum of weights. A hitting set has one
 * or more elements of each set of the family. It is the vertex cover of a hypergraph.
 *
 * - The search is exact. It is a branch and bound on the elements of the smallest set that is not hit. A
 *   packing of disjoint sets gives a lower bound of the weight of each branch.
 * - A greedy pass gives the first bound, so the result `budget` always has a hitting set.
 * - Two equal elements are one element, by the rule of `Map`. Each set can repeat an element.
 * - The same family in the same order gives the same result. An empty family gives the empty set.
 * - A bad `maxSteps` throws a `RangeError`. Then a family with an empty set gives `none` before the function reads
 *   a weight. Else a weight that is not a finite number above 0 throws a `RangeError`.
 * - A sum of weights that are not whole numbers has rounding errors. The search is then exact to that rounding.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 */
function minimumHittingSet<T>(sets: Iterable<Iterable<T>>, options?: HittingSetOptions<T>): HittingSet<T>;

/**
 * This function gives the chance that each edge of one path or more of `paths` works. Each edge works or fails alone,
 * with its chance in `chances`. A path is a list of the indices of its edges, in any order.
 *
 * - The value is exact in the arithmetic of `ring`. The function calls `setsReliability` of
 *   `@mark1russell7/rigor-statistics`, which factors the paths on their shared parts before it expands an edge. Each
 *   step below keeps the value. The first step that changes the paths applies.
 *   1. An edge in each path is a factor of the value.
 *   2. Edges in the same paths are one edge in series: their chance is the product.
 *   3. Paths that are equal but for one edge of their own are one path, with one edge in parallel for those edges.
 *   4. Groups of paths with no shared edge are in parallel.
 *   5. The paths can be the pairs of two sets of paths with no shared edge. Then the value is the product of their values.
 *   6. Else, a Shannon expansion on the edge of the most paths gives two smaller subproblems.
 * - Two equal subproblems are one subproblem. Thus a stack whose paths repeat the same chains takes few steps.
 * - The same paths and chances give the same result, bit for bit. The order of the paths and of their edges has no effect.
 * - An edge two times in one path counts one time. A path that holds another path adds nothing, so the function drops it.
 * - A path with no edges always works, so the value is 1. With no paths, the value is 0.
 * - An index that is not a whole number from 0 to the last index of `chances` throws a `RangeError`. A bad
 *   `maxSteps` or a chance out of the range from zero to one also throws a `RangeError`.
 *
 * Use it for the chance of a set of paths alone, for example the paths that an alert shows. The function is pure.
 */
function pathSetReliability<N>(paths: readonly (readonly number[])[], chances: readonly N[], ring: OrderedRing<N>, options?: PathSetReliabilityOptions): PathSetReliability<N>;

/**
 * This function gives a schedule of the tasks by periods, for example by days. Each resource has a capacity in each
 * period, for example the count of items that a team ends on a day, drawn by a seed. In each period, the capacity of a
 * resource goes first to its started tasks, in the order of their start. Then it goes to its ready tasks by priority. A task ends in the period in which it gets the last part of its work.
 *
 * - A task is ready in the period `gap` after the end period of its last dependency, and not before its release.
 * - A task with no work ends in its ready period, with no capacity.
 * - A task can get capacity in more than one period, and more than one task can share the capacity of a period.
 * - The schedule stops after `horizon` periods. The tasks that did not end are in `unfinished`.
 * - Two tasks with one id, a dependency that is not a task, or a cycle, give a problem in place of a result.
 * - A bad duration, capacity, priority, release, gap or horizon throws a `RangeError`.
 *
 * The function is pure if its options are pure. The order of its calls of `capacity` is in `PeriodScheduleOptions`.
 */
function periodSchedule<K, R = undefined>(tasks: Iterable<ScheduleTask<K>>, options?: PeriodScheduleOptions<K, R>): PeriodSchedule<K, R>;

/**
 * This function gives a node and the nodes that it reaches, each after the nodes that its edges reach. This order is
 * the postorder of a depth-first search. Only an edge that closes a cycle goes to a node that is later in the order.
 *
 * - The search calls `successors` one time for each node, and only for the nodes that it reaches. Thus the graph can
 *   be large or not complete.
 * - The search reads the successors of a node one at a time, in their order.
 * - When `successors` gives `undefined`, the search does not enter the node, and the node is not in the order.
 * - The search keeps its own stack, so a chain of 100000 nodes does not overflow the stack of the host.
 * - The function compares the nodes as a `Set` compares its items.
 *
 * @param from - The node where the search starts. It is the last node of the order.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @returns The nodes, deepest first.
 */
function postorder<Id>(from: Id, successors: (node: Id) => Iterable<Id> | undefined): Id[];

/**
 * This function gives the nodes that a set of nodes reaches in a directed graph, in its compact form. The set itself
 * is in the answer. The edges of the node `v` go to the items of `targets` from `start[v]` up to `start[v + 1]`.
 *
 * The search keeps its own stack, so a chain of 100000 nodes does not overflow the stack of the host. It takes linear
 * time, and it does not change its arguments. A bad graph, or a node of `from` outside the graph, throws a
 * `RangeError`.
 *
 * @param n - The count of the nodes.
 * @param start - The first edge of each node, and the end of the last edges.
 * @param targets - The node that each edge reaches.
 * @param from - The nodes where the search starts. A repeated node counts one time.
 * @returns One item for each node: 1 for a node that the search reaches, and 0 for each other node.
 */
function reachableCompact(n: number, start: ArrayLike<number>, targets: ArrayLike<number>, from: Iterable<number>): Uint8Array;

/**
 * This function gives the path with the smallest cost from `from` to `to`, by the algorithm of Dijkstra on a binary
 * heap. With the option `heuristic`, the search is A*.
 *
 * - Each edge is directed. An undirected edge is two edges. Two equal nodes are one node, by the rule of `Map`.
 * - A weight that is not a finite number from 0 throws a `RangeError`, with the index of the edge. A heuristic value
 *   that is not a finite number from 0 also throws a `RangeError`.
 * - Ties: the search takes the edges of a node in the order of the edge list. A path of the same cost does not replace
 *   a path that the search found first. Two heap items with the same key come out in the order that they went in. So
 *   the same edges in the same order always give the same path.
 * - When `from` is `to`, the path has one node, no edges and the cost 0.
 * - A* reopens a node when it finds a cheaper path to it, so a heuristic that is a lower bound always gives the
 *   smallest cost.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 */
function shortestPath<Node>(edges: readonly PathEdge<Node>[], from: Node, to: Node, options?: ShortestPathOptions<Node>): ShortestPath<Node>;

/**
 * This function gives the order of the stops of a trip that visits the most stops in their windows. For the same
 * count, it makes the objective smallest.
 *
 * - A visit begins at the arrival, or at the `open` of the window after a wait. It ends `dwell` later, by the `close`.
 * - A stop that no order fits goes to `dropped`. The function does not throw for a window.
 * - Up to `exactUpTo` stops, the search is exact. It keeps the labels of time and cost of each subset that are not dominated.
 * - Above `exactUpTo` stops, a local search starts from the insertion of each stop by its `close`. Then it moves
 *   segments and reverses them. Each node enters one time, so the cheapest entry of each node gives `lowerBound`.
 * - The same input gives the same result.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 *
 * @throws RangeError when the matrix is not square, a cost or a time is not valid, or a node index is not valid.
 */
function stopOrder(input: StopOrderInput, options?: StopOrderOptions): StopOrder;

/**
 * This function gives the strongly connected components of the directed graph of the nodes `0` to `n - 1`, in its
 * compact form. The edges of the node `v` go to the items of `targets` from `start[v]` up to `start[v + 1]`.
 *
 * - Each component comes after each component that its nodes reach: the deepest component is first, as Tarjan gives them.
 * - The nodes of a component are in increasing order. A node on no cycle is a component of one node.
 * - The search keeps its own stack in arrays, so a chain of 100000 nodes does not overflow the stack of the host.
 * - A bad `n`, a bad `start`, or a target outside the nodes, throws a `RangeError`.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 */
function strongComponentsCompact(n: number, start: ArrayLike<number>, targets: ArrayLike<number>): StrongComponents;

/**
 * This function gives the strongly connected components of a directed graph, with the nodes and a function that gives
 * the successors of a node. It uses `strongComponentsCompact`, so it keeps its own stack too.
 *
 * - Each component comes after each component that its nodes reach: the deepest component is first.
 * - The nodes of a component are in the order of `nodes`. A node on no cycle is a component of one node.
 * - A successor that is not in `nodes` is not an edge. A node that comes two times in `nodes` counts one time.
 * - The function compares the nodes as a `Map` compares its keys.
 *
 * @param nodes - The nodes. Their order gives the order of the search, and the order in each component.
 * @param successors - The function that gives the nodes that an edge from a node reaches.
 * @returns The components, deepest first.
 */
function stronglyConnectedComponents<Id>(nodes: Iterable<Id>, successors: (node: Id) => Iterable<Id>): Id[][];

/**
 * This function gives the chance that the target gets a signal from the source. Each edge works or fails alone, with
 * its chance. The signal goes along a path of `hopCap` edges or fewer, with each edge of the path working. A path
 * goes through no node two times.
 *
 * - The value is exact in the arithmetic of `ring`. A Shannon expansion takes the edges in the order of their indices.
 *   It merges two states with the same paths left, so a graph with few shared edges gives a small expansion.
 * - The same edges in the same order give the same result, bit for bit, with any ring.
 * - Two equal nodes are one node, by the rule of `Map`. An edge from a node to the same node is in no path.
 * - When the source is the target, the one path has no edges, and the value is 1.
 * - A bad `hopCap` or `maxSteps` throws a `RangeError`. A chance out of the range from zero to one also throws a
 *   `RangeError`.
 * - The expansion is exponential in the worst case. `maxSteps` holds the work, and the result tells which part ended.
 *
 * The function is pure. It keeps no state, and it does not change its arguments.
 */
function twoTerminalReliability<Node, N>(edges: readonly ReliabilityEdge<Node, N>[], source: Node, target: Node, ring: OrderedRing<N>, options?: ReliabilityOptions): TwoTerminalReliability<N>;
```

## `@mark1russell7/collections/layers`

```ts
import {
  Chain, Composed, InnerOf, Layer, OuterOf, Outers, Stacked, compose,
} from "@mark1russell7/collections/layers";
```

```ts
/**
 * This type checks each neighbor pair of a list of layers. The result of the inner neighbor must
 * fit the input of the outer neighbor. A bad pair makes the compiler refuse the call. The compiler
 * marks the first argument, not the bad pair. Its message shows the type that the first bad pair
 * needs. At the place of the inner neighbor, it needs a layer that gives the input of the outer one.
 *
 * The type is tail recursive, so the compiler accepts a chain of 100 layers.
 */
type Chain<L extends readonly unknown[], Done extends readonly unknown[] = readonly []> = L extends readonly [infer A, infer B, ...infer R] ? [OuterOf<B>] extends [InnerOf<A>] ? Chain<readonly [B, ...R], readonly [...Done, A]> : readonly [...Done, A, Layer<any, InnerOf<A>>, ...R] : readonly [...Done, ...L];

/**
 * This type gives the function that {@link compose} returns. Its input is the input of the last
 * layer, and its result is the result of the first layer. No layers give the identity function.
 * A list that the compiler cannot see as a tuple gives the types of one element.
 */
type Composed<L extends readonly unknown[]> = L extends readonly [] ? <B>(base: B) => B : L extends readonly [infer First, ...unknown[]] ? L extends readonly [...unknown[], infer Last] ? (base: InnerOf<Last>) => OuterOf<First> : never : L extends readonly (infer E)[] ? (base: InnerOf<E>) => OuterOf<E> : never;

/** This type gives the type that a layer wraps. */
type InnerOf<L> = L extends ((next: infer I) => any) ? I : never;

/**
 * A layer takes the next thing and gives a wrapped thing.
 *
 * @template Inner The type that the layer wraps
 * @template Outer The type that the layer gives
 */
type Layer<Inner = any, Outer = Inner> = (next: Inner) => Outer;

/** This type gives the type that a layer gives. */
type OuterOf<L> = L extends ((next: any) => infer O) ? O : never;

/** This type gives the intersection of the results of a list of layers. */
type Outers<L extends readonly unknown[], Sum = unknown> = L extends readonly [infer First, ...infer Rest] ? Outers<Rest, Sum & OuterOf<First>> : Sum;

/**
 * This type gives the function for layers that keep each capability of the layers under them.
 * Its result has the result of each layer and the base. Use it only when that law holds.
 */
type Stacked<L extends readonly unknown[]> = L extends readonly [...unknown[], infer Last] ? (base: InnerOf<Last>) => Outers<L> & InnerOf<Last> : Composed<L>;

/**
 * This function folds layers into one function that wraps a base. The first layer is the outermost.
 *
 * The fold holds four laws:
 * - Identity: `compose()(b)` is `b`.
 * - One layer: `compose(f)(b)` is `f(b)`.
 * - Associativity: `compose(f, compose(g, h))` equals `compose(compose(f, g), h)`.
 * - Order: `compose(f, g)(b)` is `f(g(b))`.
 *
 * @param layers The layers, from the outermost to the innermost
 * @returns A function that wraps a base in the layers
 */
function compose<const L extends readonly Layer[]>(...layers: L & Chain<L>): Composed<L>;
```

## `@mark1russell7/collections/structure`

```ts
import {
  BAGS, BAG_ITEMS, BAG_JOIN, BAG_JSON, BAG_TO_HASH_SET, BAG_TO_TREE_SET, type Bag, COUNTS,
  COUNT_ADD, type Decoded, type Draw, FORESTS, FOREST_JOIN, FOREST_JSON, FOREST_TO_LIST,
  type GroupTotal, HASH_SETS, HASH_SET_INTERSECTION, HASH_SET_ITEMS, HASH_SET_JSON,
  HASH_SET_LATTICE, HASH_SET_UNION, type JoinKind, type JoinOn, type JoinedLeft, type JoinedRight,
  type KeyCell, LISTS, LIST_JOIN, LIST_JSON, LIST_LENGTH, LIST_MONAD, LIST_TO_BAG, LIST_TO_HASH_SET,
  LIST_TO_TREE_SET, type Lattice, type ListMonad, type ListMonoid, type Monoid, OBJECTS,
  OBJECT_JSON, OBJECT_MERGE, OBJECT_TO_PAIRS, OBJECT_VALUES, PAIRS, PAIRS_TO_OBJECT, PAIR_JOIN,
  type Pair, RANGE_SETS, RANGE_SET_INTERSECTION, RANGE_SET_JSON, RANGE_SET_LATTICE, RANGE_SET_UNION,
  ROWS, ROWS_APPEND, ROWS_JOIN, ROWS_JSON, ROWS_PROJECT, ROWS_SELECT, ROWS_TO_BAG, type RowGroup,
  type RowKey, type RowOrder, type Semigroup, type SummedTree, type SummedTrees, TEXTS, TREES,
  TREE_JSON, TREE_SETS, TREE_SET_INTERSECTION, TREE_SET_ITEMS, TREE_SET_JSON, TREE_SET_LATTICE,
  TREE_SET_UNION, TREE_VALUES, TYPES, type Table, type Tree, type TreeChange, type TreeNode,
  type TreePath, type TreePlace, type TreeRow, bagMonoid, bagOf, countMonoid, diffTree, foldMap,
  foldTree, groupRows, groupTotals, joinRows, last, listMonad, listMonoid, mapBag, mapKeys, mapSet,
  mapTree, mapValues, objectMonoid, objectOf, pairsOf, pathOf, projectRows, rangeLattice,
  selectRows, setLattice, setOf, setOfBag, sortRows, summedTrees, treeAt, treeOf, treeOfRows,
  treePlaces, treeRows, unionMonoid, valueAt,
} from "@mark1russell7/collections/structure";
```

```ts
/** The domain of the bags of texts. A sample has up to four items, and some counts are near the largest one. */
const BAGS: {
  readonly name: "Bag";
  readonly description: "the plain objects from texts to counts of 1 or more";
  readonly exact: true;
  readonly equals: (a: Bag, b: Bag) => boolean;
  readonly contains: (a: Bag) => boolean;
  readonly sample: (random: Draw) => Bag;
  readonly show: (a: Bag) => string;
};

/** The functor of the bags over their items. The counts of items that become equal are added. */
const BAG_ITEMS: {
  readonly level: "functor";
  readonly name: "Bag items";
  readonly carrier: typeof BAGS;
  readonly map: {
    readonly name: "mapBag";
    readonly symbol: "map";
    readonly arity: 2;
    readonly apply: (a: Bag, f: (item: string) => string) => Bag;
  };
  readonly functions: typeof TEXT_FUNCTIONS;
  readonly claims: {
    readonly mapIdentity: true;
    readonly mapComposition: true;
  };
};

/** The commutative monoid of the bags under the merge with a sum. */
const BAG_JOIN: {
  readonly level: "monoid";
  readonly name: "Bag (+)";
  readonly carrier: typeof BAGS;
  readonly op: {
    readonly name: "join";
    readonly symbol: "+";
    readonly arity: 2;
    readonly apply: (a: Bag, b: Bag) => Bag;
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "{}";
    readonly arity: 0;
    readonly value: Bag;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
  readonly refuted: readonly [{
    readonly law: "idempotent";
    readonly arguments: readonly [{
      readonly a: 1;
    }];
    readonly note: "a join of a bag with itself has each count two times";
  }];
};

/** The bags as objects of JSON. The decoder refuses a count of 0, because a bag has no key for an item that does not occur. */
const BAG_JSON: {
  readonly level: "codec";
  readonly name: "Bag as JSON";
  readonly carrier: typeof BAGS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: Bag) => Bag;
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<Bag>;
  };
  readonly foreign: readonly [null, 1, "a", readonly ["a"], readonly [], {
    readonly a: 0;
  }, {
    readonly a: -1;
  }, {
    readonly a: 1.5;
  }, {
    readonly a: "1";
  }, {
    readonly a: 1;
    readonly b: null;
  }, {
    readonly a: 9007199254740992;
  }];
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The HashSet of a bag. The map changes a join of bags to a union, and loses the counts. */
const BAG_TO_HASH_SET: {
  readonly level: "homomorphism";
  readonly name: "Bag → HashSet";
  readonly carrier: typeof BAGS;
  readonly source: typeof BAG_JOIN;
  readonly target: typeof HASH_SET_UNION;
  readonly map: {
    readonly name: "setOfBag";
    readonly symbol: "setOfBag";
    readonly arity: 1;
    readonly apply: (a: Bag) => HashSet<string>;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The TreeSet of a bag. The map changes a join of bags to a union, and loses the counts. */
const BAG_TO_TREE_SET: {
  readonly level: "homomorphism";
  readonly name: "Bag → TreeSet";
  readonly carrier: typeof BAGS;
  readonly source: typeof BAG_JOIN;
  readonly target: typeof TREE_SET_UNION;
  readonly map: {
    readonly name: "setOfBag";
    readonly symbol: "setOfBag";
    readonly arity: 1;
    readonly apply: (a: Bag) => TreeSet<string>;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** A bag of texts: each item with its count, which is an integer of 1 or more. An item that does not occur has no key. */
type Bag = Table<number>;

/** The domain of the counts: the integers from 0 to `Number.MAX_SAFE_INTEGER`. */
const COUNTS: {
  readonly name: "Count";
  readonly description: "the integers from 0 to the largest safe integer";
  readonly exact: true;
  readonly equals: (a: number, b: number) => boolean;
  readonly contains: (a: number) => boolean;
  readonly sample: (random: Draw) => number;
  readonly show: (a: number) => string;
};

/** The commutative monoid of the counts under the sum of `countMonoid`. */
const COUNT_ADD: {
  readonly level: "monoid";
  readonly name: "Count (+)";
  readonly carrier: typeof COUNTS;
  readonly op: {
    readonly name: "add";
    readonly symbol: "+";
    readonly arity: 2;
    readonly apply: (a: number, b: number) => number;
  };
  readonly identity: {
    readonly name: "zero";
    readonly symbol: "0";
    readonly arity: 0;
    readonly value: 0;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
};

/** The result of a decoder: a value, or the reason of a refusal. It is the `Result` of `@mark1russell7/optional`. */
type Decoded<T> = Result<T, string>;

/** The seeded draws that a sampler reads. A `Random` of `@mark1russell7/rigor-generators` has these methods. */
interface Draw {
  chance(p: number): boolean;
  pick<T>(values: readonly T[]): T;
  int(min: number, max: number): number;
}

/** The domain of the lists of trees. The children of a node are such a list. */
const FORESTS: {
  readonly name: "Forest";
  readonly description: "the arrays of trees of texts, with their order";
  readonly exact: true;
  readonly equals: (a: Forest, b: Forest) => boolean;
  readonly contains: (a: Forest) => boolean;
  readonly sample: (random: Draw) => Forest;
  readonly show: (a: Forest) => string;
};

/** The monoid of the lists of trees under the join. */
const FOREST_JOIN: {
  readonly level: "monoid";
  readonly name: "Forest (++)";
  readonly carrier: typeof FORESTS;
  readonly op: {
    readonly name: "join";
    readonly symbol: "++";
    readonly arity: 2;
    readonly apply: (a: Forest, b: Forest) => Forest;
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "[]";
    readonly arity: 0;
    readonly value: Forest;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
  readonly refuted: readonly [{
    readonly law: "commutative";
    readonly arguments: readonly [readonly [{
      readonly value: "a";
      readonly children: readonly [];
    }], readonly [{
      readonly value: "b";
      readonly children: readonly [];
    }]];
    readonly note: "the order of the trees stays";
  }];
};

/** The lists of trees as arrays of JSON, with the rows of each tree. */
const FOREST_JSON: {
  readonly level: "codec";
  readonly name: "Forest as JSON";
  readonly carrier: typeof FORESTS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: Forest) => readonly (readonly TreeRow<string>[])[];
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<Forest>;
  };
  readonly foreign: readonly [null, "a", 1, {}, readonly ["a"], readonly [readonly []], readonly [readonly ["a", 0]], readonly [readonly [readonly ["a", 1]]], readonly [readonly [readonly ["a", 0]], null]];
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The values of a list of trees, in the order of `treePlaces`. The summary of a tree with the monoid of the lists is the same list. */
const FOREST_TO_LIST: {
  readonly level: "homomorphism";
  readonly name: "Forest → List";
  readonly carrier: typeof FORESTS;
  readonly source: typeof FOREST_JOIN;
  readonly target: typeof LIST_JOIN;
  readonly map: {
    readonly name: "values";
    readonly symbol: "values";
    readonly arity: 1;
    readonly apply: (a: Forest) => readonly string[];
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The summary of the rows with one key. */
interface GroupTotal<K, S> {
  readonly key: K;
  readonly total: S;
}

/** The domain of the HashSets of texts. */
const HASH_SETS: {
  readonly name: "HashSet";
  readonly description: "the finite sets of texts in a HashSet";
  readonly exact: true;
  readonly equals: (a: HashSet<string>, b: HashSet<string>) => boolean;
  readonly contains: (a: HashSet<string>) => boolean;
  readonly sample: (random: Draw) => HashSet<string>;
  readonly show: (a: HashSet<string>) => string;
};

/** The HashSets under the intersection. It has no identity, because no finite set has each text. */
const HASH_SET_INTERSECTION: {
  readonly level: "semigroup";
  readonly name: "HashSet (∩)";
  readonly carrier: typeof HASH_SETS;
  readonly op: {
    readonly name: "intersection";
    readonly symbol: "∩";
    readonly arity: 2;
    readonly apply: (a: HashSet<string>, b: HashSet<string>) => HashSet<string>;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly idempotent: true;
  };
};

/** The functor of the HashSets over their items. Items that become equal are one item. */
const HASH_SET_ITEMS: {
  readonly level: "functor";
  readonly name: "HashSet items";
  readonly carrier: typeof HASH_SETS;
  readonly map: {
    readonly name: "mapSet";
    readonly symbol: "map";
    readonly arity: 2;
    readonly apply: (a: HashSet<string>, f: (item: string) => string) => HashSet<string>;
  };
  readonly functions: typeof TEXT_FUNCTIONS;
  readonly claims: {
    readonly mapIdentity: true;
    readonly mapComposition: true;
  };
};

/** The HashSets as sorted arrays of JSON. Each set has one array, and the decoder refuses each other array. */
const HASH_SET_JSON: {
  readonly level: "codec";
  readonly name: "HashSet as JSON";
  readonly carrier: typeof HASH_SETS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: HashSet<string>) => readonly string[];
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<HashSet<string>>;
  };
  readonly foreign: typeof FOREIGN;
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The lattice of the HashSets under the intersection and the union, with the order of the subsets. */
const HASH_SET_LATTICE: {
  readonly level: "lattice";
  readonly name: "HashSet (∩, ∪)";
  readonly carrier: typeof HASH_SETS;
  readonly leq: {
    readonly name: "isSubset";
    readonly symbol: "⊆";
    readonly arity: 2;
    readonly apply: (a: HashSet<string>, b: HashSet<string>) => boolean;
  };
  readonly meet: typeof HASH_SET_INTERSECTION;
  readonly join: typeof HASH_SET_UNION;
  readonly claims: {
    readonly reflexive: true;
    readonly antisymmetric: true;
    readonly transitive: true;
    readonly meetAgrees: true;
    readonly joinAgrees: true;
    readonly meetAbsorbs: true;
    readonly joinAbsorbs: true;
    readonly distributive: true;
  };
};

/** The commutative monoid of the HashSets under the union. Each read of the empty set gives a new one. */
const HASH_SET_UNION: {
  readonly level: "monoid";
  readonly name: "HashSet (∪)";
  readonly carrier: typeof HASH_SETS;
  readonly op: {
    readonly name: "union";
    readonly symbol: "∪";
    readonly arity: 2;
    readonly apply: (a: HashSet<string>, b: HashSet<string>) => HashSet<string>;
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "∅";
    readonly arity: 0;
    readonly value: HashSet<string>;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly idempotent: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
};

/**
 * The rows with no match that a join keeps. `inner` keeps none, and `full` keeps those of the two tables. `left` keeps
 * those of the left table, and `right` keeps those of the right table.
 */
type JoinKind = "inner" | "left" | "right" | "full";

/** The condition of a join: the key of each side, and the rows with no match that stay. */
interface JoinOn<L, R, K extends JoinKind = "inner"> {
  readonly left: (row: L) => RowKey;
  readonly right: (row: R) => RowKey;
  readonly kind?: K;
}

/** The left row of a pair. It is `undefined` for a row of the right table with no match. */
type JoinedLeft<L, K extends JoinKind> = K extends "right" | "full" ? L | undefined : L;

/** The right row of a pair. It is `undefined` for a row of the left table with no match. */
type JoinedRight<R, K extends JoinKind> = K extends "left" | "full" ? R | undefined : R;

/** One value of a key. Two values are equal as in a native `Map`: `NaN` is equal to `NaN`, and `1` is not equal to `"1"`. */
type KeyCell = string | number | bigint | boolean | null | undefined;

/** The domain of the lists of texts. A sample has up to five items. */
const LISTS: {
  readonly name: "List";
  readonly description: "the arrays of texts, with their order";
  readonly exact: true;
  readonly equals: (a: readonly string[], b: readonly string[]) => boolean;
  readonly contains: (a: readonly string[]) => boolean;
  readonly sample: (random: Draw) => readonly string[];
  readonly show: (a: readonly string[]) => string;
};

/** The monoid of the lists under the join. The order of the items stays, so the join does not commute. */
const LIST_JOIN: {
  readonly level: "monoid";
  readonly name: "List (++)";
  readonly carrier: typeof LISTS;
  readonly op: {
    readonly name: "join";
    readonly symbol: "++";
    readonly arity: 2;
    readonly apply: (a: readonly string[], b: readonly string[]) => readonly string[];
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "[]";
    readonly arity: 0;
    readonly value: readonly string[];
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
  readonly refuted: readonly [{
    readonly law: "commutative";
    readonly arguments: readonly [readonly ["a"], readonly ["b"]];
    readonly note: "the order of the items stays";
  }, {
    readonly law: "idempotent";
    readonly arguments: readonly [readonly ["a"]];
    readonly note: "a join keeps each copy of an item";
  }];
};

/** The lists as arrays of JSON. */
const LIST_JSON: {
  readonly level: "codec";
  readonly name: "List as JSON";
  readonly carrier: typeof LISTS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: readonly string[]) => readonly string[];
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<readonly string[]>;
  };
  readonly foreign: readonly [null, "a", 1, {}, {
    readonly length: 0;
  }, readonly [1], readonly ["a", null], readonly [readonly ["a"]]];
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The length of a list. The length of a join is the sum of the lengths. */
const LIST_LENGTH: {
  readonly level: "homomorphism";
  readonly name: "List → Count";
  readonly carrier: typeof LISTS;
  readonly source: typeof LIST_JOIN;
  readonly target: typeof COUNT_ADD;
  readonly map: {
    readonly name: "length";
    readonly symbol: "length";
    readonly arity: 1;
    readonly apply: (a: readonly string[]) => number;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The monad of the lists. A map keeps the length, and a `flatMap` joins the list of each item. */
const LIST_MONAD: {
  readonly level: "monad";
  readonly name: "List";
  readonly carrier: typeof LISTS;
  readonly element: typeof TEXTS;
  readonly map: {
    readonly name: "map";
    readonly symbol: "map";
    readonly arity: 2;
    readonly apply: (a: readonly string[], f: (item: string) => string) => readonly string[];
  };
  readonly functions: typeof TEXT_FUNCTIONS;
  readonly of: {
    readonly name: "of";
    readonly symbol: "of";
    readonly arity: 1;
    readonly apply: (item: string) => readonly string[];
  };
  readonly flatMap: {
    readonly name: "flatMap";
    readonly symbol: "flatMap";
    readonly arity: 2;
    readonly apply: (a: readonly string[], f: (item: string) => readonly string[]) => readonly string[];
  };
  readonly arrows: readonly [{
    readonly name: "letters";
    readonly symbol: "letters";
    readonly arity: 1;
    readonly apply: (a: string) => readonly string[];
  }, {
    readonly name: "marked";
    readonly symbol: "marked";
    readonly arity: 1;
    readonly apply: (a: string) => readonly string[];
  }, {
    readonly name: "none";
    readonly symbol: "none";
    readonly arity: 1;
    readonly apply: () => readonly string[];
  }];
  readonly claims: {
    readonly mapIdentity: true;
    readonly mapComposition: true;
    readonly unitLeft: true;
    readonly unitRight: true;
    readonly flatMapAssociative: true;
    readonly mapAgrees: true;
  };
};

/** The bag of a list. The map keeps the join and loses the order of the items. */
const LIST_TO_BAG: {
  readonly level: "homomorphism";
  readonly name: "List → Bag";
  readonly carrier: typeof LISTS;
  readonly source: typeof LIST_JOIN;
  readonly target: typeof BAG_JOIN;
  readonly map: {
    readonly name: "bagOf";
    readonly symbol: "bagOf";
    readonly arity: 1;
    readonly apply: (a: readonly string[]) => Bag;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The HashSet of a list. The map changes a join of lists to a union, and loses the order and the copies of the items. */
const LIST_TO_HASH_SET: {
  readonly level: "homomorphism";
  readonly name: "List → HashSet";
  readonly carrier: typeof LISTS;
  readonly source: typeof LIST_JOIN;
  readonly target: typeof HASH_SET_UNION;
  readonly map: {
    readonly name: "setOf";
    readonly symbol: "setOf";
    readonly arity: 1;
    readonly apply: (a: readonly string[]) => HashSet<string>;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The TreeSet of a list. The map changes a join of lists to a union, and loses the order and the copies of the items. */
const LIST_TO_TREE_SET: {
  readonly level: "homomorphism";
  readonly name: "List → TreeSet";
  readonly carrier: typeof LISTS;
  readonly source: typeof LIST_JOIN;
  readonly target: typeof TREE_SET_UNION;
  readonly map: {
    readonly name: "setOf";
    readonly symbol: "setOf";
    readonly arity: 1;
    readonly apply: (a: readonly string[]) => TreeSet<string>;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** Two operations that go together: the largest value below two values, and the smallest value above them. */
interface Lattice<T> {
  readonly meet: (left: T, right: T) => T;
  readonly join: (left: T, right: T) => T;
}

/** The container of a list: one value in a list, a function on each item, and a function that gives a list for each item. */
interface ListMonad {
  readonly of: <A>(item: A) => readonly A[];
  readonly map: <A, B>(items: Iterable<A>, f: (item: A) => B) => readonly B[];
  readonly flatMap: <A, B>(items: Iterable<A>, f: (item: A) => Iterable<B>) => readonly B[];
}

/** The monoid of the lists. Its join reads any two iterables and gives an array. */
interface ListMonoid<T> extends Monoid<readonly T[]> {
  readonly combine: (left: Iterable<T>, right: Iterable<T>) => readonly T[];
}

/** A semigroup with an empty value. `combine(empty, a)` and `combine(a, empty)` are equal to `a`. */
interface Monoid<T> extends Semigroup<T> {
  readonly empty: T;
}

/** The domain of the objects with texts as values. The order of the keys does not make two objects different. */
const OBJECTS: {
  readonly name: "Object";
  readonly description: "the plain objects from texts to texts, with no order of the keys";
  readonly exact: true;
  readonly equals: (a: Table<string>, b: Table<string>) => boolean;
  readonly contains: (a: Table<string>) => boolean;
  readonly sample: (random: Draw) => Table<string>;
  readonly show: (a: Table<string>) => string;
};

/** The objects as objects of JSON. */
const OBJECT_JSON: {
  readonly level: "codec";
  readonly name: "Object as JSON";
  readonly carrier: typeof OBJECTS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: Table<string>) => Table<string>;
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<Table<string>>;
  };
  readonly foreign: readonly [null, "a", 1, readonly [], readonly [readonly ["a", "b"]], {
    readonly a: 1;
  }, {
    readonly a: "b";
    readonly c: null;
  }, {
    readonly a: {
      readonly b: "c";
    };
  }];
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The monoid of the objects under the merge that keeps the last value. */
const OBJECT_MERGE: {
  readonly level: "monoid";
  readonly name: "Object (merge)";
  readonly carrier: typeof OBJECTS;
  readonly op: {
    readonly name: "merge";
    readonly symbol: "◁";
    readonly arity: 2;
    readonly apply: (a: Table<string>, b: Table<string>) => Table<string>;
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "{}";
    readonly arity: 0;
    readonly value: Table<string>;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly idempotent: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
  readonly refuted: readonly [{
    readonly law: "commutative";
    readonly arguments: readonly [{
      readonly a: "1";
    }, {
      readonly a: "2";
    }];
    readonly note: "the last value of a key stays";
  }];
};

/** The sorted pairs of an object, with `objectOf` as the way back. */
const OBJECT_TO_PAIRS: {
  readonly level: "structure-map";
  readonly name: "Object → Pairs";
  readonly carrier: typeof OBJECTS;
  readonly source: typeof OBJECT_MERGE;
  readonly target: typeof PAIR_JOIN;
  readonly map: {
    readonly name: "pairsOf";
    readonly symbol: "pairsOf";
    readonly arity: 1;
    readonly apply: (a: Table<string>) => readonly Pair<string>[];
  };
  readonly back: {
    readonly name: "pairsOf back";
    readonly symbol: "pairsOf⁻¹";
    readonly arity: 1;
    readonly apply: (pairs: readonly Pair<string>[]) => Table<string> | undefined;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsIdentities: true;
    readonly injective: true;
  };
  readonly refuted: readonly [{
    readonly law: "keepsOperations";
    readonly arguments: readonly [{
      readonly b: "1";
    }, {
      readonly a: "2";
    }];
    readonly note: "the pairs of a merge are sorted, and a join of two lists is not";
  }];
};

/** The functor of the objects over their values. The keys stay. */
const OBJECT_VALUES: {
  readonly level: "functor";
  readonly name: "Object values";
  readonly carrier: typeof OBJECTS;
  readonly map: {
    readonly name: "mapValues";
    readonly symbol: "map";
    readonly arity: 2;
    readonly apply: (a: Table<string>, f: (value: string) => string) => Table<string>;
  };
  readonly functions: typeof TEXT_FUNCTIONS;
  readonly claims: {
    readonly mapIdentity: true;
    readonly mapComposition: true;
  };
};

/** The domain of the lists of pairs. A key can occur more than one time. */
const PAIRS: {
  readonly name: "Pairs";
  readonly description: "the arrays of pairs of a key and a value, with their order";
  readonly exact: true;
  readonly equals: (a: readonly Pair<string>[], b: readonly Pair<string>[]) => boolean;
  readonly contains: (a: readonly Pair<string>[]) => boolean;
  readonly sample: (random: Draw) => readonly Pair<string>[];
  readonly show: (a: readonly Pair<string>[]) => string;
};

/** The object of a list of pairs, where the last value of a key stays. The object of a join is the merge of the objects. */
const PAIRS_TO_OBJECT: {
  readonly level: "homomorphism";
  readonly name: "Pairs → Object";
  readonly carrier: typeof PAIRS;
  readonly source: typeof PAIR_JOIN;
  readonly target: typeof OBJECT_MERGE;
  readonly map: {
    readonly name: "objectOf";
    readonly symbol: "objectOf";
    readonly arity: 1;
    readonly apply: (a: readonly Pair<string>[]) => Table<string>;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The monoid of the lists of pairs under the join. */
const PAIR_JOIN: {
  readonly level: "monoid";
  readonly name: "Pairs (++)";
  readonly carrier: typeof PAIRS;
  readonly op: {
    readonly name: "join";
    readonly symbol: "++";
    readonly arity: 2;
    readonly apply: (a: readonly Pair<string>[], b: readonly Pair<string>[]) => readonly Pair<string>[];
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "[]";
    readonly arity: 0;
    readonly value: readonly Pair<string>[];
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
};

/** A key and its value. */
type Pair<V> = readonly [key: string, value: V];

/** The domain of the range sets in their normal form. A sample has integers from -8 to 12, so two samples frequently overlap. */
const RANGE_SETS: {
  readonly name: "RangeSet";
  readonly description: "the finite sets of safe integers, as sorted ranges with a gap between each two";
  readonly exact: true;
  readonly equals: (a: RangeSet, b: RangeSet) => boolean;
  readonly contains: (a: RangeSet) => boolean;
  readonly sample: (random: Draw) => RangeSet;
  readonly show: (a: RangeSet) => string;
};

/** The range sets under the intersection. */
const RANGE_SET_INTERSECTION: {
  readonly level: "semigroup";
  readonly name: "RangeSet (∩)";
  readonly carrier: typeof RANGE_SETS;
  readonly op: {
    readonly name: "intersection";
    readonly symbol: "∩";
    readonly arity: 2;
    readonly apply: (a: RangeSet, b: RangeSet) => RangeSet;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly idempotent: true;
  };
};

/** The range sets as arrays of JSON. The decoder refuses ranges that are not in the normal form. */
const RANGE_SET_JSON: {
  readonly level: "codec";
  readonly name: "RangeSet as JSON";
  readonly carrier: typeof RANGE_SETS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: RangeSet) => readonly {
      readonly [field: string]: number;
    }[];
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<RangeSet>;
  };
  readonly foreign: readonly [null, {}, readonly [null], readonly [{
    readonly start: 1;
  }], readonly [{
    readonly start: 1;
    readonly end: 1;
  }], readonly [{
    readonly start: 2;
    readonly end: 1;
  }], readonly [{
    readonly start: 0.5;
    readonly end: 1;
  }], readonly [{
    readonly start: 0;
    readonly end: 1;
    readonly step: 1;
  }], readonly [{
    readonly start: 0;
    readonly end: 1;
  }, {
    readonly start: 1;
    readonly end: 2;
  }], readonly [{
    readonly start: 4;
    readonly end: 5;
  }, {
    readonly start: 0;
    readonly end: 1;
  }]];
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The lattice of the range sets under the intersection and the union, with the order of the subsets. */
const RANGE_SET_LATTICE: {
  readonly level: "lattice";
  readonly name: "RangeSet (∩, ∪)";
  readonly carrier: typeof RANGE_SETS;
  readonly leq: {
    readonly name: "isSubset";
    readonly symbol: "⊆";
    readonly arity: 2;
    readonly apply: (a: RangeSet, b: RangeSet) => boolean;
  };
  readonly meet: typeof RANGE_SET_INTERSECTION;
  readonly join: typeof RANGE_SET_UNION;
  readonly claims: {
    readonly reflexive: true;
    readonly antisymmetric: true;
    readonly transitive: true;
    readonly meetAgrees: true;
    readonly joinAgrees: true;
    readonly meetAbsorbs: true;
    readonly joinAbsorbs: true;
    readonly distributive: true;
  };
};

/** The commutative monoid of the range sets under the union. */
const RANGE_SET_UNION: {
  readonly level: "monoid";
  readonly name: "RangeSet (∪)";
  readonly carrier: typeof RANGE_SETS;
  readonly op: {
    readonly name: "union";
    readonly symbol: "∪";
    readonly arity: 2;
    readonly apply: (a: RangeSet, b: RangeSet) => RangeSet;
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "∅";
    readonly arity: 0;
    readonly value: RangeSet;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly idempotent: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
};

/** The domain of the tables with texts as values. The order of the rows counts, and the order of the fields does not. */
const ROWS: {
  readonly name: "Rows";
  readonly description: "the arrays of plain objects from texts to texts, with the order of the rows";
  readonly exact: true;
  readonly equals: (a: readonly TextRow[], b: readonly TextRow[]) => boolean;
  readonly contains: (a: readonly TextRow[]) => boolean;
  readonly sample: (random: Draw) => readonly TextRow[];
  readonly show: (a: readonly TextRow[]) => string;
};

/** The monoid of the tables: the rows of the right table come after the rows of the left table. */
const ROWS_APPEND: {
  readonly level: "monoid";
  readonly name: "Rows (++)";
  readonly carrier: typeof ROWS;
  readonly op: {
    readonly name: "append";
    readonly symbol: "++";
    readonly arity: 2;
    readonly apply: (a: readonly TextRow[], b: readonly TextRow[]) => readonly TextRow[];
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "[]";
    readonly arity: 0;
    readonly value: readonly TextRow[];
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
  readonly refuted: readonly [{
    readonly law: "commutative";
    readonly arguments: readonly [readonly [{
      readonly a: "1";
    }], readonly [{
      readonly a: "2";
    }]];
    readonly note: "the order of the rows stays";
  }, {
    readonly law: "idempotent";
    readonly arguments: readonly [readonly [{
      readonly a: "1";
    }]];
    readonly note: "equal rows stay";
  }];
};

/** The join with one right table. The join of two left tables together is the two joins together. */
const ROWS_JOIN: {
  readonly level: "homomorphism";
  readonly name: "Rows → Rows (join)";
  readonly carrier: typeof ROWS;
  readonly source: typeof ROWS_APPEND;
  readonly target: typeof ROWS_APPEND;
  readonly map: {
    readonly name: "join";
    readonly symbol: "⋈";
    readonly arity: 1;
    readonly apply: (a: readonly TextRow[]) => readonly TextRow[];
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The tables as arrays of objects of JSON. */
const ROWS_JSON: {
  readonly level: "codec";
  readonly name: "Rows as JSON";
  readonly carrier: typeof ROWS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: readonly TextRow[]) => readonly TextRow[];
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<readonly TextRow[]>;
  };
  readonly foreign: readonly [null, "a", 1, {}, {
    readonly length: 0;
  }, readonly ["a"], readonly [null], readonly [readonly ["a"]], readonly [{
    readonly a: 1;
  }], readonly [{
    readonly a: "b";
  }, {
    readonly a: null;
  }]];
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The project to one field. The project of two tables together is the two projects together. */
const ROWS_PROJECT: {
  readonly level: "homomorphism";
  readonly name: "Rows → Rows (project)";
  readonly carrier: typeof ROWS;
  readonly source: typeof ROWS_APPEND;
  readonly target: typeof ROWS_APPEND;
  readonly map: {
    readonly name: "project";
    readonly symbol: "π";
    readonly arity: 1;
    readonly apply: (a: readonly TextRow[]) => readonly TextRow[];
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The select with one test. The select of two tables together is the two selects together. */
const ROWS_SELECT: {
  readonly level: "homomorphism";
  readonly name: "Rows → Rows (select)";
  readonly carrier: typeof ROWS;
  readonly source: typeof ROWS_APPEND;
  readonly target: typeof ROWS_APPEND;
  readonly map: {
    readonly name: "select";
    readonly symbol: "σ";
    readonly arity: 1;
    readonly apply: (a: readonly TextRow[]) => readonly TextRow[];
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The count of the rows of each group. The counts of two tables together are the join of the two bags. */
const ROWS_TO_BAG: {
  readonly level: "homomorphism";
  readonly name: "Rows → Bag";
  readonly carrier: typeof ROWS;
  readonly source: typeof ROWS_APPEND;
  readonly target: typeof BAG_JOIN;
  readonly map: {
    readonly name: "groupTotals";
    readonly symbol: "γ";
    readonly arity: 1;
    readonly apply: (a: readonly TextRow[]) => Bag;
  };
  readonly claims: {
    readonly mapClosed: true;
    readonly keepsOperations: true;
    readonly keepsIdentities: true;
  };
};

/** The rows with one key, in their order. */
interface RowGroup<K, R> {
  readonly key: K;
  readonly rows: readonly R[];
}

/** The key of a row: one value, or a list of values for a key over some fields. A list of one value is equal to the value. */
type RowKey = KeyCell | readonly KeyCell[];

/** One key of a sort. */
interface RowOrder<R> {
  readonly key: (row: R) => unknown;
  readonly compare?: Compare<any>;
  readonly descending?: boolean;
}

/** An operation that joins two values. `combine` must be associative. */
interface Semigroup<T> {
  readonly combine: (left: T, right: T) => T;
}

/** A tree whose nodes keep their summaries. It is a `Tree` too, so each function of a tree reads it. */
interface SummedTree<T, S> extends Tree<T> {
  readonly children: readonly SummedTree<T, S>[];
  readonly own: S;
  readonly summary: S;
}

/** The functions that make and edit the trees of one monoid. Use only trees that the same record made. */
interface SummedTrees<T, S> {
  readonly node: (value: T, children?: readonly SummedTree<T, S>[]) => SummedTree<T, S>;
  readonly of: (tree: Tree<T>) => SummedTree<T, S>;
  readonly edit: (tree: SummedTree<T, S>, path: TreePath, f: (node: SummedTree<T, S>) => SummedTree<T, S>) => SummedTree<T, S>;
}

/** The domain of the texts. A sample is an edge value or up to three letters, so two samples are frequently equal. */
const TEXTS: {
  readonly name: "Text";
  readonly description: "the strings, unit by unit";
  readonly exact: true;
  readonly equals: (a: string, b: string) => boolean;
  readonly contains: (a: string) => boolean;
  readonly sample: (random: Draw) => string;
  readonly show: (a: string) => string;
};

/** The domain of the trees of texts. A sample has up to four levels. */
const TREES: {
  readonly name: "Tree";
  readonly description: "the trees with a text at each node, with the order of the children";
  readonly exact: true;
  readonly equals: (a: Tree<string>, b: Tree<string>) => boolean;
  readonly contains: (a: Tree<string>) => boolean;
  readonly sample: (random: Draw) => Tree<string>;
  readonly show: (a: Tree<string>) => string;
};

/** The trees as their rows in JSON. Each tree has one array of rows, and the decoder refuses each other array. */
const TREE_JSON: {
  readonly level: "codec";
  readonly name: "Tree as JSON";
  readonly carrier: typeof TREES;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: Tree<string>) => readonly TreeRow<string>[];
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<Tree<string>>;
  };
  readonly foreign: readonly [null, "a", 1, {}, readonly [], readonly ["ab"], readonly [readonly ["a"]], readonly [readonly [1, 0]], readonly [readonly ["a", "0"]], readonly [readonly ["a", 0, 0]], readonly [readonly ["a", 1]], readonly [readonly ["a", -1]], readonly [readonly ["a", 0.5], readonly ["b", 0]], readonly [readonly ["a", 0], readonly ["b", 0]]];
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The domain of the TreeSets of texts. Its order is by the code units of the texts. */
const TREE_SETS: {
  readonly name: "TreeSet";
  readonly description: "the finite sets of texts in a TreeSet";
  readonly exact: true;
  readonly equals: (a: TreeSet<string>, b: TreeSet<string>) => boolean;
  readonly contains: (a: TreeSet<string>) => boolean;
  readonly sample: (random: Draw) => TreeSet<string>;
  readonly show: (a: TreeSet<string>) => string;
};

/** The TreeSets under the intersection. It has no identity, because no finite set has each text. */
const TREE_SET_INTERSECTION: {
  readonly level: "semigroup";
  readonly name: "TreeSet (∩)";
  readonly carrier: typeof TREE_SETS;
  readonly op: {
    readonly name: "intersection";
    readonly symbol: "∩";
    readonly arity: 2;
    readonly apply: (a: TreeSet<string>, b: TreeSet<string>) => TreeSet<string>;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly idempotent: true;
  };
};

/** The functor of the TreeSets over their items. Items that become equal are one item. */
const TREE_SET_ITEMS: {
  readonly level: "functor";
  readonly name: "TreeSet items";
  readonly carrier: typeof TREE_SETS;
  readonly map: {
    readonly name: "mapSet";
    readonly symbol: "map";
    readonly arity: 2;
    readonly apply: (a: TreeSet<string>, f: (item: string) => string) => TreeSet<string>;
  };
  readonly functions: typeof TEXT_FUNCTIONS;
  readonly claims: {
    readonly mapIdentity: true;
    readonly mapComposition: true;
  };
};

/** The TreeSets as sorted arrays of JSON. Each set has one array, and the decoder refuses each other array. */
const TREE_SET_JSON: {
  readonly level: "codec";
  readonly name: "TreeSet as JSON";
  readonly carrier: typeof TREE_SETS;
  readonly encode: {
    readonly name: "encode";
    readonly symbol: "encode";
    readonly arity: 1;
    readonly apply: (a: TreeSet<string>) => readonly string[];
  };
  readonly decode: {
    readonly name: "decode";
    readonly symbol: "decode";
    readonly arity: 1;
    readonly apply: (json: unknown) => Decoded<TreeSet<string>>;
  };
  readonly foreign: typeof FOREIGN;
  readonly claims: {
    readonly encodesToJson: true;
    readonly decodesBack: true;
    readonly refusesForeign: true;
  };
};

/** The lattice of the TreeSets under the intersection and the union, with the order of the subsets. */
const TREE_SET_LATTICE: {
  readonly level: "lattice";
  readonly name: "TreeSet (∩, ∪)";
  readonly carrier: typeof TREE_SETS;
  readonly leq: {
    readonly name: "isSubset";
    readonly symbol: "⊆";
    readonly arity: 2;
    readonly apply: (a: TreeSet<string>, b: TreeSet<string>) => boolean;
  };
  readonly meet: typeof TREE_SET_INTERSECTION;
  readonly join: typeof TREE_SET_UNION;
  readonly claims: {
    readonly reflexive: true;
    readonly antisymmetric: true;
    readonly transitive: true;
    readonly meetAgrees: true;
    readonly joinAgrees: true;
    readonly meetAbsorbs: true;
    readonly joinAbsorbs: true;
    readonly distributive: true;
  };
};

/** The commutative monoid of the TreeSets under the union. Each read of the empty set gives a new one. */
const TREE_SET_UNION: {
  readonly level: "monoid";
  readonly name: "TreeSet (∪)";
  readonly carrier: typeof TREE_SETS;
  readonly op: {
    readonly name: "union";
    readonly symbol: "∪";
    readonly arity: 2;
    readonly apply: (a: TreeSet<string>, b: TreeSet<string>) => TreeSet<string>;
  };
  readonly identity: {
    readonly name: "empty";
    readonly symbol: "∅";
    readonly arity: 0;
    readonly value: TreeSet<string>;
  };
  readonly claims: {
    readonly closed: true;
    readonly associative: true;
    readonly commutative: true;
    readonly idempotent: true;
    readonly leftIdentity: true;
    readonly rightIdentity: true;
  };
};

/** The functor of the trees over their values. The shape stays. */
const TREE_VALUES: {
  readonly level: "functor";
  readonly name: "Tree values";
  readonly carrier: typeof TREES;
  readonly map: {
    readonly name: "mapTree";
    readonly symbol: "map";
    readonly arity: 2;
    readonly apply: (a: Tree<string>, f: (value: string) => string) => Tree<string>;
  };
  readonly functions: typeof TEXT_FUNCTIONS;
  readonly claims: {
    readonly mapIdentity: true;
    readonly mapComposition: true;
  };
};

/** The types of this library, in the form that `checkPackage` of `@mark1russell7/structures/catalog` reads. The tests here check each law. */
const TYPES: readonly [{
  readonly name: "List";
  readonly domain: typeof LISTS;
  readonly codecs: readonly [typeof LIST_JSON];
  readonly structures: readonly [typeof LIST_JOIN, typeof LIST_MONAD];
  readonly maps: readonly [typeof LIST_LENGTH, typeof LIST_TO_BAG, typeof LIST_TO_HASH_SET, typeof LIST_TO_TREE_SET];
}, {
  readonly name: "Object";
  readonly domain: typeof OBJECTS;
  readonly codecs: readonly [typeof OBJECT_JSON];
  readonly structures: readonly [typeof OBJECT_MERGE, typeof OBJECT_VALUES, typeof PAIR_JOIN];
  readonly maps: readonly [typeof PAIRS_TO_OBJECT, typeof OBJECT_TO_PAIRS];
}, {
  readonly name: "Bag";
  readonly domain: typeof BAGS;
  readonly codecs: readonly [typeof BAG_JSON];
  readonly structures: readonly [typeof BAG_JOIN, typeof BAG_ITEMS];
  readonly maps: readonly [typeof BAG_TO_HASH_SET, typeof BAG_TO_TREE_SET];
}, {
  readonly name: "HashSet";
  readonly domain: typeof HASH_SETS;
  readonly codecs: readonly [typeof HASH_SET_JSON];
  readonly structures: readonly [typeof HASH_SET_LATTICE, typeof HASH_SET_ITEMS];
  readonly maps: readonly [];
}, {
  readonly name: "TreeSet";
  readonly domain: typeof TREE_SETS;
  readonly codecs: readonly [typeof TREE_SET_JSON];
  readonly structures: readonly [typeof TREE_SET_LATTICE, typeof TREE_SET_ITEMS];
  readonly maps: readonly [];
}, {
  readonly name: "RangeSet";
  readonly domain: typeof RANGE_SETS;
  readonly codecs: readonly [typeof RANGE_SET_JSON];
  readonly structures: readonly [typeof RANGE_SET_LATTICE];
  readonly maps: readonly [];
}, {
  readonly name: "Tree";
  readonly domain: typeof TREES;
  readonly codecs: readonly [typeof TREE_JSON];
  readonly structures: readonly [typeof TREE_VALUES];
  readonly maps: readonly [];
}, {
  readonly name: "Forest";
  readonly domain: typeof FORESTS;
  readonly codecs: readonly [typeof FOREST_JSON];
  readonly structures: readonly [typeof FOREST_JOIN];
  readonly maps: readonly [typeof FOREST_TO_LIST];
}, {
  readonly name: "Rows";
  readonly domain: typeof ROWS;
  readonly codecs: readonly [typeof ROWS_JSON];
  readonly structures: readonly [typeof ROWS_APPEND];
  readonly maps: readonly [typeof ROWS_SELECT, typeof ROWS_PROJECT, typeof ROWS_JOIN, typeof ROWS_TO_BAG];
}];

/**
 * An object that is a table from texts to values. Its keys are the own enumerable text keys. A key of a symbol and an
 * inherited name, for example `constructor`, are not keys of the table.
 */
interface Table<V> {
  readonly [key: string]: V;
}

/** A tree: a value and a list of smaller trees. A node does not change, so two trees can share it. A tree has no cycle. */
interface Tree<T> {
  readonly value: T;
  readonly children: readonly Tree<T>[];
}

/** One change between two trees. `pathOf(change.place)` gives its path. */
type TreeChange<N> =
{
  readonly kind: "value";
  readonly place: TreePlace<N>;
  readonly before: N;
} |   {
  readonly kind: "added";
  readonly place: TreePlace<N>;
} |   {
  readonly kind: "removed";
  readonly place: TreePlace<N>;
};

/** The shape that a function reads when it keeps the type of the nodes, for example the type of a `SummedTree`. */
interface TreeNode<N> {
  readonly value: unknown;
  readonly children: readonly N[];
}

/** The path to a node: the index of a child at each level, from the root. The path of the root has no index. */
type TreePath = readonly number[];

/** A node and its place in a tree. Each place holds the place of its parent, so the places of a tree take linear memory. */
interface TreePlace<N> {
  readonly node: N;
  readonly parent: TreePlace<N> | undefined;
  readonly index: number;
}

/** One row of the flat form of a tree: the value of a node and the count of its children. */
type TreeRow<T> = readonly [value: T, children: number];

/** The monoid of the bags. The join is the merge of two objects with the sum of the counts, and it commutes. */
const bagMonoid: Monoid<Bag>;

/**
 * This function gives the bag of a list: the count of each item. The order of the items does not change the bag.
 *
 * @example
 * bagOf(["tea", "milk", "tea"]); // { tea: 2, milk: 1 }
 */
function bagOf(items: Iterable<string>): Bag;

/**
 * The sum of two counts. A sum stops at `Number.MAX_SAFE_INTEGER`, so each result is an exact integer and the order of
 * the additions does not change it.
 */
const countMonoid: Monoid<number>;

/**
 * This function gives the changes from one tree to a different one, in the order of `treePlaces`. Two equal trees give an
 * empty list. A node that the two trees share has no change, so the diff does not read its children. Thus the diff after
 * an edit of a `SummedTree` reads only the nodes on the path of the edit and their children.
 *
 * The function compares the children by their index. An added or a removed tree is one change, at its root. A new child
 * before other children thus gives changes for the children after it too, and not one insert.
 *
 * @param before - The old tree.
 * @param after - The new tree.
 * @param equals - The equality of two values. The default is the default equality of the collections.
 *
 * @example
 * const changes = diffTree(treeOf("a", [treeOf("b")]), treeOf("a", [treeOf("c"), treeOf("d")]));
 * changes.map(({ kind, place }) => [kind, pathOf(place)]); // [["value", [0]], ["added", [1]]]
 */
function diffTree<N extends TreeNode<N>>(before: N, after: N, equals?: (a: N["value"], b: N["value"]) => boolean): readonly TreeChange<N>[];

/**
 * This function changes each item to a summary and joins the summaries, the first item first. It reads any iterable: an
 * array, a list of this package, a summary tree or a set.
 *
 * The fold of a join is the join of the folds. A fold reads each item again after an edit. A summary tree with the same
 * monoid, and with `f` as its `measure`, keeps the result current for each edit in logarithmic time.
 *
 * @param monoid - The empty summary and the join of two summaries.
 * @param items - The items, in order.
 * @param f - The summary of one item.
 * @returns The summary of all the items, or `monoid.empty` for no item.
 *
 * @example
 * const sum = { empty: 0, combine: (a: number, b: number) => a + b };
 * foldMap(sum, ["one", "three"], (word) => word.length); // 8
 */
function foldMap<A, S>(monoid: Monoid<S>, items: Iterable<A>, f: (item: A) => S): S;

/**
 * This function gives one result for a tree. It starts `f` one time for each node, with the value of the node and the
 * results of its children in order. The call for a node comes after the calls for its children. The order of the calls
 * for two children can change in a later version, so `f` must not depend on it.
 *
 * @example
 * const tree = treeOf("a", [treeOf("b", [treeOf("c")]), treeOf("d")]);
 * foldTree<string, number>(tree, (_value, sizes) => sizes.reduce((a, b) => a + b, 1)); // 4, the count of the nodes
 * foldTree<string, number>(tree, (_value, heights) => 1 + heights.reduce((a, b) => Math.max(a, b), 0)); // 3, the height
 */
function foldTree<T, R>(tree: Tree<T>, f: (value: T, children: readonly R[]) => R): R;

/**
 * This function puts the rows with equal keys into one group. The groups have the order of their first rows. The rows with
 * a missing key make a group too: `null` and `undefined` are two keys.
 *
 * @example
 * groupRows([{ n: 1 }, { n: 2 }, { n: 3 }], ({ n }) => n % 2);
 * // [{ key: 1, rows: [{ n: 1 }, { n: 3 }] }, { key: 0, rows: [{ n: 2 }] }]
 */
function groupRows<R, const K extends RowKey>(rows: Iterable<R>, key: (row: R) => K): readonly RowGroup<K, R>[];

/**
 * This function gives the summary of each group: the `foldMap` of its rows, with no list of the rows. The groups have the
 * order of their first rows.
 *
 * With a join that commutes, the join of the totals is the `foldMap` of all the rows. With a different join, this law does
 * not hold, because a group puts its rows together.
 *
 * @example
 * const orders = [{ city: "Rome", cups: 2 }, { city: "Oslo", cups: 1 }, { city: "Rome", cups: 3 }];
 * groupTotals(orders, (order) => order.city, countMonoid, (order) => order.cups);
 * // [{ key: "Rome", total: 5 }, { key: "Oslo", total: 1 }]
 */
function groupTotals<R, const K extends RowKey, S>(rows: Iterable<R>, key: (row: R) => K, totals: Monoid<S>, f: (row: R) => S): readonly GroupTotal<K, S>[];

/**
 * This function joins two tables on equal keys. Each pair of rows with equal keys gives one result of `pair`. The results
 * have the order of the left rows. The rows that match one left row have the order of the right table. The right rows with
 * no match come last, in their order.
 *
 * A key with a missing value (`null` or `undefined`) matches no row. The key `[]` of each row gives each pair of the two
 * tables. The function reads each row one time, and its time is linear in the rows and the results.
 *
 * @param on - The key of each side, and the `kind` of the join.
 * @param pair - The result of two rows. With `left`, `right` or `full`, a row with no match gets `undefined` for the other row.
 *
 * @example
 * const people = [{ name: "Ada", team: 1 }, { name: "Bo", team: 9 }];
 * const teams = [{ id: 1, title: "Core" }];
 * const on = { left: (p: { team: number }) => p.team, right: (t: { id: number }) => t.id, kind: "left" } as const;
 * joinRows(people, teams, on, (p, t) => [p.name, t?.title]); // [["Ada", "Core"], ["Bo", undefined]]
 */
function joinRows<L, R, T, K extends JoinKind = "inner">(left: Iterable<L>, right: Iterable<R>, on: JoinOn<L, R, K>, pair: (left: JoinedLeft<L, K>, right: JoinedRight<R, K>) => T): readonly T[];

/**
 * The join that keeps the last value. The merge of two objects with it is the spread `{ ...left, ...right }`.
 *
 * @example
 * objectMonoid<number>(last).combine({ a: 1 }, { a: 2 }); // { a: 2 }
 */
const last: Semigroup<any>;

/**
 * The functor and the monad of the list. Each function reads any iterable and gives an array.
 *
 * @example
 * listMonad.map([1, 2], (n) => n * 10); // [10, 20]
 * listMonad.flatMap(["ab", "c"], (word) => word); // ["a", "b", "c"]
 */
const listMonad: ListMonad;

/**
 * This function gives the monoid of the lists: the join puts the items of the right list after the items of the left
 * list. The join reads any iterable and gives an array. It copies the two lists, so a fold of many lists with it takes
 * quadratic time. `listMonad.flatMap` joins many lists in linear time.
 *
 * @example
 * listMonoid<number>().combine([1, 2], [3]); // [1, 2, 3]
 */
function listMonoid<T>(): ListMonoid<T>;

/**
 * This function changes each item of a bag. The counts of items that become equal are added, so the bag of a mapped list
 * is the mapped bag of the list.
 *
 * @example
 * mapBag({ ab: 1, ac: 2 }, (item) => item.slice(0, 1)); // { a: 3 }
 */
function mapBag(bag: Bag, f: (item: string) => string): Bag;

/**
 * This function changes each key of an object. When two keys become equal, their values join with `values`, in the
 * order of the old keys by code units. So the order of the inserts does not change the result.
 *
 * With a join that commutes, two maps are equal to one map of the two functions together, and the map keeps the merge.
 * With `last`, these two laws hold only when no keys become equal.
 *
 * @example
 * mapKeys({ ab: 1, ac: 2, b: 3 }, (key) => key.slice(0, 1), countMonoid); // { a: 3, b: 3 }
 */
function mapKeys<V>(object: Table<V>, f: (key: string) => string, values: Semigroup<V>): Table<V>;

/**
 * This function makes the set of the results of `f`. The function `f` gets the item only. Items that become equal are
 * one item in the result.
 */
function mapSet<A, B, S extends Set<B>>(make: () => S & Set<B>, items: ReadonlySet<A>, f: (item: A) => NoInfer<B>): S;

/**
 * This function changes each value of a tree, and keeps the shape. The function `f` gets the value only.
 *
 * @example
 * mapTree(treeOf(1, [treeOf(2)]), (n) => n * 10); // the tree 10 with the child 20
 */
function mapTree<A, B>(tree: Tree<A>, f: (value: A) => B): Tree<B>;

/**
 * This function changes each value of an object, and keeps the keys. The function `f` gets the value only.
 *
 * @example
 * mapValues({ a: 1, b: 2 }, (n) => n * 10); // { a: 10, b: 20 }
 */
function mapValues<A, B>(object: Table<A>, f: (value: A) => B): Table<B>;

/**
 * This function gives the monoid of the objects under the merge. A key of one object keeps its value. A key of the two
 * objects gets the join of its two values, left first. The empty value is the object with no key.
 *
 * @param values - The join of the values. With `last`, the merge is the spread of the two objects.
 *
 * @example
 * objectMonoid(countMonoid).combine({ a: 1, b: 1 }, { a: 2 }); // { a: 3, b: 1 }
 */
function objectMonoid<V>(values: Semigroup<V>): Monoid<Table<V>>;

/**
 * This function makes an object from pairs. The values of one key join with `values`, in the order of the pairs. The
 * default keeps the last value.
 *
 * Each key becomes an own key, so the keys `__proto__` and `constructor` are safe: they change no prototype. The object
 * lists its keys in the order of the language. The keys that are array indexes come first, from small to large. The other
 * keys come after them, in the order of their first pair.
 *
 * @example
 * objectOf([["a", 1], ["b", 2], ["a", 3]]); // { a: 3, b: 2 }
 * objectOf([["a", 1], ["b", 2], ["a", 3]], countMonoid); // { a: 4, b: 2 }
 */
function objectOf<V>(pairs: Iterable<Pair<V>>, values?: Semigroup<V>): Table<V>;

/**
 * This function gives the pairs of an object, sorted by the UTF-16 code units of the keys. The order of the inserts
 * does not change the result, so two equal objects give two equal lists. `objectOf` is the way back.
 *
 * @example
 * pairsOf({ b: 2, a: 1, 10: 0 }); // [["10", 0], ["a", 1], ["b", 2]]
 */
function pairsOf<V>(object: Table<V>): readonly Pair<V>[];

/** This function gives the path of a place. Its time grows with the level of the node. */
function pathOf(place: TreePlace<unknown>): TreePath;

/**
 * This function keeps some fields of each row. It reads the own fields of a row, and a field that a row does not have stays
 * absent. Rows that become equal stay as two rows. `listMonad.map` makes a new field or a new name.
 *
 * @example
 * projectRows([{ name: "a", size: 1 }, { name: "b", size: 1 }], ["size"]); // [{ size: 1 }, { size: 1 }]
 */
function projectRows<R extends object, F extends keyof R>(rows: Iterable<R>, fields: readonly F[]): readonly Pick<R, F>[];

/** The lattice of the range sets: `join` is `unionRanges`, and `meet` is `intersectRanges`. */
const rangeLattice: Lattice<RangeSet>;

/**
 * This function gives the rows that pass a test, in their order. The test gets the row only, and not the index.
 *
 * @example
 * selectRows([{ n: 1 }, { n: 2 }], ({ n }) => n > 1); // [{ n: 2 }]
 */
function selectRows<R, S extends R>(rows: Iterable<R>, keep: (row: R) => row is S): readonly S[];
function selectRows<R>(rows: Iterable<R>, keep: (row: R) => boolean): readonly R[];

/**
 * This function gives the lattice of a set type: `join` is the union, and `meet` is the intersection. Each operation
 * makes a new set and changes no input. The two inputs must have the equality or the order of the sets of `make`.
 *
 * @example
 * const { meet, join } = setLattice(() => hashSet<number>());
 * join(hashSet([1, 2]), hashSet([2, 3])); // the set 1, 2, 3
 * meet(hashSet([1, 2]), hashSet([2, 3])); // the set 2
 */
function setLattice<S extends Set<any>>(make: () => S): Lattice<S>;

/**
 * This function makes a set from items. The parameter `make` gives an empty set, so the caller selects the type of the
 * set and its equality or its order.
 *
 * @example
 * setOf(() => treeSet<number>(), [3, 1, 3]); // the set 1, 3
 */
function setOf<T, S extends Set<T>>(make: () => S & Set<T>, items: Iterable<NoInfer<T>>): S;

/** This function makes the set of the items of a bag. It loses the counts. */
function setOfBag<S extends Set<string>>(make: () => S, bag: Bag): S;

/**
 * This function sorts rows by one key or more. The next key decides only between rows that are equal for the keys before
 * it. Rows that are equal for each key keep their order, so a second sort with the same keys changes nothing.
 *
 * A missing value (`null` or `undefined`) comes last in the two directions.
 *
 * @example
 * sortRows([{ n: 1 }, { n: null }, { n: 2 }], { key: ({ n }) => n, descending: true }); // [{ n: 2 }, { n: 1 }, { n: null }]
 */
function sortRows<R>(rows: Iterable<R>, ...by: readonly RowOrder<R>[]): readonly R[];

/**
 * This function gives the trees that keep a summary at each node. The summary joins the value of a node and its children,
 * in the order of `treePlaces`, so the monoid can be non-commutative. A summary tree takes the same record, and it keeps
 * the summary of a list.
 *
 * @param spec - The monoid of the summaries, and the summary of one value.
 *
 * @example
 * const sizes = summedTrees({ monoid: countMonoid, measure: (size: number) => size });
 * const folder = sizes.of(treeOf(0, [treeOf(3), treeOf(4)]));
 * folder.summary; // 7
 * sizes.edit(folder, [1], ({ children }) => sizes.node(10, children)).summary; // 13
 */
function summedTrees<T, S>({ monoid, measure }: Pick<SummarySpec<T, S>, "monoid" | "measure">): SummedTrees<T, S>;

/**
 * This function gives the node at a path, or `undefined` when the tree has no such node.
 *
 * @example
 * treeAt(treeOf("a", [treeOf("b")]), [0])?.value; // "b"
 */
function treeAt<N extends TreeNode<N>>(tree: N, path: TreePath): N | undefined;

/**
 * This function makes a tree from a value and its children. With no children, the tree is a leaf.
 *
 * @example
 * treeOf("docs", [treeOf("guide.md"), treeOf("api.md")]);
 */
function treeOf<T>(value: T, children?: readonly Tree<T>[]): Tree<T>;

/** This function gives the tree of its rows, or `undefined` when the counts do not make one tree. */
function treeOfRows<T>(rows: readonly TreeRow<T>[]): Tree<T> | undefined;

/**
 * This function gives the place of each node. A node comes before its children, and the children keep their order.
 * `pathOf` gives the path of a place.
 *
 * @example
 * [...treePlaces(treeOf("a", [treeOf("b")]))].map(pathOf); // [[], [0]]
 */
function treePlaces<N extends TreeNode<N>>(tree: N): Generator<TreePlace<N>>;

/**
 * This function gives the flat form of a tree: one row for each node, in the order of `treePlaces`. `treeOfRows` is the
 * way back. The rows have one level at each size of the tree, so a writer that is recursive can write them.
 *
 * @example
 * treeRows(treeOf("a", [treeOf("b"), treeOf("c")])); // [["a", 2], ["b", 0], ["c", 0]]
 */
function treeRows<T>(tree: Tree<T>): readonly TreeRow<T>[];

/** This function gives the monoid of a set type under the union. Each read of `empty` gives a new set, because a set can change. */
function unionMonoid<S extends Set<any>>(make: () => S): Monoid<S>;

/** This function gives the value of an own key, or `undefined`. An inherited name, for example `toString`, has no value. */
function valueAt<V>(object: Table<V>, key: string): V | undefined;
```

## `@mark1russell7/collections/summary-tree`

```ts
import {
  SummaryLocation, SummaryMonoid, SummaryNode, SummarySearch, SummarySpec, SummaryTreeRecord,
  append, at, concat, height, insert, isEmpty, leaves, locate, of, prepend, remove, search, set,
  size, slice, splice, split, splitAt, summary, summaryOf, toArray,
} from "@mark1russell7/collections/summary-tree";
```

```ts
/** This function adds leaves after the last leaf. */
function append<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, ...leaves: Leaf[]): SummaryTreeRecord<Leaf, Summary>;

/**
 * This function gives the leaf at an index, or `undefined` when the index is not in the tree. A negative index counts
 * from the end, as `Array.prototype.at` does.
 */
function at<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, index: number): Leaf | undefined;

/** This function gives the tree of the leaves of `tree`, then the leaves of `other`. Two records must have the same spec. */
function concat<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, other: SummaryTreeRecord<Leaf, Summary> | Iterable<Leaf>): SummaryTreeRecord<Leaf, Summary>;

/** This function gives the height of the tree: 0 for an empty tree. The height is at most 1.45 log2(size + 2). */
function height<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>): number;

/** This function puts the leaves of `inserted` before the leaf at `index`. */
function insert<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, index: number, inserted: SummaryTreeRecord<Leaf, Summary> | Iterable<Leaf>): SummaryTreeRecord<Leaf, Summary>;

/** This function tells if the tree has no leaf. */
function isEmpty<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>): boolean;

/** This function gives the leaves in their order. */
function leaves<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>): Generator<Leaf, void, undefined>;

/**
 * This function finds the leaf that holds a position of an additive key, and it calls no `combine`. The key must be
 * additive and not negative: `key(combine(a, b))` is `key(a) + key(b)`. The function descends by the key of each left
 * subtree and of each leaf, and subtracts it from the target. It gives the first leaf whose prefix key is more than
 * the target, or `undefined` when the target is not in `[0, key(summary))`.
 *
 * @example
 * // The leaf and the offset in it of the code unit at position 1000 of a rope
 * const at = Tree.locate(rope, (s) => s.length, 1000);
 */
function locate<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, key: (summary: Summary) => number, target: number): SummaryLocation<Leaf> | undefined;

/**
 * This function makes a persistent tree of leaves with a summary of each part. Use the same `spec` object for each
 * tree that `concat` or `splice` joins.
 */
function of<Leaf, Summary>(spec: SummarySpec<Leaf, Summary>, leaves?: Iterable<Leaf>): SummaryTreeRecord<Leaf, Summary>;

/** This function adds leaves before the first leaf. */
function prepend<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, ...leaves: Leaf[]): SummaryTreeRecord<Leaf, Summary>;

/** This function removes the leaves from `start` to `end`, with `end` not included. */
function remove<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, start: number, end?: number): SummaryTreeRecord<Leaf, Summary>;

/**
 * This function finds the first leaf whose prefix summary satisfies a monotone predicate, as `split` does. It changes
 * nothing. It gives `undefined` when no prefix satisfies the predicate.
 */
function search<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, predicate: (prefix: Summary) => boolean): SummarySearch<Leaf, Summary> | undefined;

/**
 * This function replaces the leaf at an index. A negative index counts from the end, as `Array.prototype.with` does.
 * An index that is not in the tree changes nothing. It copies only the path to the leaf, and it does not call
 * `spec.merge`.
 */
function set<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, index: number, leaf: Leaf): SummaryTreeRecord<Leaf, Summary>;

/** This function gives the number of leaves. */
function size<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>): number;

/** This function gives the tree of the leaves from `start` to `end`, with `end` not included. A negative index counts from the end. */
function slice<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, start?: number, end?: number): SummaryTreeRecord<Leaf, Summary>;

/**
 * This function removes `deleteCount` leaves at `start` and puts the leaves of `inserted` there, as
 * `Array.prototype.splice` does. It gives the new tree, not the removed leaves.
 */
function splice<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, start: number, deleteCount?: number, inserted?: SummaryTreeRecord<Leaf, Summary> | Iterable<Leaf>): SummaryTreeRecord<Leaf, Summary>;

/**
 * This function splits the tree before the first leaf whose prefix summary satisfies the predicate. The prefix of a
 * leaf includes the leaf. The predicate must be monotone: after it is true for a prefix, it is true for each longer
 * prefix. When no prefix satisfies it, the right tree is empty.
 */
function split<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, predicate: (prefix: Summary) => boolean): [SummaryTreeRecord<Leaf, Summary>, SummaryTreeRecord<Leaf, Summary>];

/** This function splits the tree into its first `index` leaves and the other leaves. */
function splitAt<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, index: number): [SummaryTreeRecord<Leaf, Summary>, SummaryTreeRecord<Leaf, Summary>];

/** This function gives the summary of all the leaves, in their order. An empty tree has the summary `monoid.empty`. */
function summary<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>): Summary;

/** This function gives the summary of the leaves from `start` to `end`, with `end` not included. */
function summaryOf<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>, start?: number, end?: number): Summary;

/** This function gives the leaves in an array. */
function toArray<Leaf, Summary>(tree: SummaryTreeRecord<Leaf, Summary>): Leaf[];
```

## `@mark1russell7/collections/testing`

```ts
import {
  ContractViolation, holds, rejects, same, show,
} from "@mark1russell7/collections/testing";
```

```ts
/** The error of a failed check of the contract suite. */
class ContractViolation extends Error {
  override readonly name = "ContractViolation";
}

/** This function throws `ContractViolation` when the condition is false. */
function holds(condition: boolean, what: string): void;

/**
 * This function starts an operation that must fail with a rejected promise, and gives the error.
 * A synchronous throw breaks the contract too: each method of a storage gives a promise.
 */
function rejects(start: () => Promise<unknown>, what: string): Promise<unknown>;

/** This function throws `ContractViolation` when the two values are not equal by `deepEq`, the deep equality of the root entry. */
function same(actual: unknown, expected: unknown, what: string): void;

/** This function gives the text of a value for a message: JSON, with a `Map` as its entries. */
function show(value: unknown): string;
```
