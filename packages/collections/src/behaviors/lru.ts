/**
 * LRU (Least Recently Used) eviction behavior.
 *
 * This module tracks access times and automatically evicts the least recently used
 * elements when capacity is reached. Perfect for caching.
 *
 * @example
 * const cache = compose(
 *   lruMap<string, Data>({ capacity: 100 })
 * )(hashMap<string, Data>())
 *
 * cache.set('key1', data1) // Accessed
 * cache.get('key1')        // Accessed again (moves to front)
 * // When full, least recently accessed keys are evicted
 */

import { checkCapacity } from "../core/capacity.js";
import type { Middleware } from "../core/middleware.js";
import type { MapLike } from "../interfaces/map.js";
import { compositeMapMethod } from "./composite.js";
import { removals, removalSource, type MapRemoval } from "../core/removals.js";
import { hasMembers } from "./members.js";
import type { Clock } from "@mark1russell7/algebra/clock";
import { systemClock } from "../core/system-clock.js";

/**
 * Options for LRU behavior.
 */
export interface LRUOptions {
  /**
   * The maximum number of entries, a positive whole number. When the map is full, a new key
   * evicts the least recently used entry.
   */
  capacity: number;

  /**
   * Optional callback invoked when an item is evicted.
   */
  onEvict?: (info: { key: any; value: any; timestamp: number }) => void;

  /**
   * The clock of the access times. The `timestamp` of `onEvict` is the last access time of the entry. A test gives
   * `fakeClock()` of `@mark1russell7/algebra/clock`. The default clock reads `Date.now()`.
   */
  clock?: Clock;
}

/**
 * This type is a node of the list of the access order. The most recent entry is at the head.
 */
interface LRUNode<K, V> {
  key: K;
  value: V;
  prev: this | null;
  next: this | null;
}

/**
 * This type is a node of `lruMap`. It keeps the last access time of its entry for `onEvict`.
 */
interface TimedNode<K, V> extends LRUNode<K, V> {
  lastAccessed: number;
}

/**
 * This function makes an LRU Map middleware.
 *
 * This function maintains a doubly-linked list to track access order.
 * Most recently accessed items are at the head.
 * When capacity is exceeded, items at the tail are evicted.
 *
 * @throws RangeError when `options.capacity` is not a positive whole number.
 */
export function lruMap<K, V>(
  options: LRUOptions
): Middleware<MapLike<K, V>, MapLike<K, V> & { readonly isFull: boolean }> {
  const { onEvict } = options;
  const clock = options.clock ?? systemClock;
  const capacity = checkCapacity(options.capacity, "lruMap");

  return (next: MapLike<K, V>): MapLike<K, V> & { readonly isFull: boolean } => {
    // Doubly-linked list for LRU tracking
    let head: TimedNode<K, V> | null = null;
    let tail: TimedNode<K, V> | null = null;
    const nodeMap = new Map<K, TimedNode<K, V>>();

    const moveToHead = (node: TimedNode<K, V>): void => {
      // Remove from current position
      if (node.prev) {
        node.prev.next = node.next;
      } else {
        head = node.next;
      }

      if (node.next) {
        node.next.prev = node.prev;
      } else {
        tail = node.prev;
      }

      // Add to head
      node.prev = null;
      node.next = head;
      if (head) {
        head.prev = node;
      }
      head = node;

      if (!tail) {
        tail = node;
      }

      node.lastAccessed = clock.now();
    };

    const addNode = (key: K, value: V): void => {
      const node: TimedNode<K, V> = {
        key,
        value,
        lastAccessed: clock.now(),
        prev: null,
        next: head,
      };

      if (head) {
        head.prev = node;
      }
      head = node;

      if (!tail) {
        tail = node;
      }

      nodeMap.set(key, node);
    };

    const removeNode = (node: TimedNode<K, V>): void => {
      if (node.prev) {
        node.prev.next = node.next;
      } else {
        head = node.next;
      }

      if (node.next) {
        node.next.prev = node.prev;
      } else {
        tail = node.prev;
      }

      nodeMap.delete(node.key);
    };

    // A removal below (for example an expiry of ttlMap, in compose(lruMap, ttlMap)) removes the node of its key
    const source = removalSource<MapRemoval<K, V>>(next, ({ key }) => {
      const node = nodeMap.get(key);
      if (node) removeNode(node);
    });

    // A layer below with no removal channel can remove an entry without this layer seeing it. Its node is
    // then stale: the list must not keep it (it holds the value, and it would grow without bound) and evicting
    // it is not an eviction. With the channel, no node is stale and these checks find nothing.
    const dropStaleNodes = (): void => {
      for (const node of [...nodeMap.values()]) {
        if (!next.has(node.key)) {
          removeNode(node);
        }
      }
    };

    const evictLRU = (): void => {
      while (tail) {
        const candidate = tail;
        removeNode(candidate);
        if (!next.has(candidate.key)) {
          // Already removed below: skip it and evict the next least recently used entry
          continue;
        }
        next.delete(candidate.key);

        if (onEvict) {
          onEvict({
            key: candidate.key,
            value: candidate.value,
            timestamp: candidate.lastAccessed,
          });
        }
        source.emit({ key: candidate.key, value: candidate.value, reason: "evict" });
        return;
      }
    };

    return new Proxy(next, {
      has: hasMembers(removals, "isFull"),
      get(target, prop, receiver) {
        if (prop === removals) {
          return source.channel;
        }
        // Add isFull property
        if (prop === "isFull") {
          return target.size >= capacity;
        }

        // Composite methods (setIfAbsent, compute, merge, putAll and others) go through this
        // proxy's own primitives, so they keep this behavior's rules (BUGS-2026-07 L13)
        const composite = compositeMapMethod(receiver as MapLike<K, V>, prop);
        if (composite) {
          return composite;
        }

        const value = Reflect.get(target, prop, receiver);

        if (typeof value === "function") {
          switch (prop) {
            case "get":
              return function (key: K): V {
                const result: V = (value as Function).call(target, key);
                // Update access time
                const node = nodeMap.get(key);
                if (node) {
                  moveToHead(node);
                }
                return result;
              };

            case "has":
              return function (key: K): boolean {
                const result = (value as Function).call(target, key);
                const node = nodeMap.get(key);
                if (node && result) {
                  // Update access time
                  moveToHead(node);
                }
                return result;
              };

            case "set":
              return function (key: K, val: V): V | undefined {
                const hadKey = target.has(key);

                if (hadKey) {
                  // Update existing
                  const oldValue = (value as Function).call(target, key, val);
                  const node = nodeMap.get(key);
                  if (node) {
                    node.value = val;
                    moveToHead(node);
                  }
                  return oldValue;
                } else {
                  // Add new. A stale node for this key (its entry was removed below) must not
                  // stay in the list: evicting it later would delete the new node's map entry.
                  const stale = nodeMap.get(key);
                  if (stale) {
                    removeNode(stale);
                  }
                  // Keep the node list bounded. At most `capacity` nodes are live, so at twice the capacity a scan
                  // removes at least `capacity` stale nodes: the cost of a set is amortized O(1). A scan at the
                  // capacity read each node at each set into a full map (C10). evictLRU skips the other stale nodes.
                  if (nodeMap.size >= 2 * capacity) {
                    dropStaleNodes();
                  }
                  if (target.size >= capacity) {
                    evictLRU();
                  }
                  const result = (value as Function).call(target, key, val);
                  addNode(key, val);
                  return result;
                }
              };

            case "delete":
              return function (key: K): V | undefined {
                const result = (value as Function).call(target, key);
                const node = nodeMap.get(key);
                if (node) {
                  removeNode(node);
                }
                return result;
              };

            case "clear":
              return function (): void {
                (value as Function).call(target);
                head = null;
                tail = null;
                nodeMap.clear();
              };
          }
        }

        return value;
      },
    }) as MapLike<K, V> & { readonly isFull: boolean };
  };
}

/**
 * The bound of an `LRUCache` in a unit of the caller, for example bytes.
 */
export interface LRUSizeBound<K, V> {
  /**
   * The maximum sum of the sizes of the entries, a positive whole number in the unit of `of`.
   */
  max: number;

  /**
   * This function gives the size of an entry, a whole number of 0 or more. The cache calls it one time for
   * each `set` and keeps the result, so a later change of the value does not change the sum.
   */
  of: (value: V, key: K) => number;
}

/**
 * Options for an `LRUCache`. It needs `capacity`, `size`, or the two together.
 */
export interface LRUCacheOptions<K, V> {
  /**
   * The maximum number of entries, a positive whole number. With no `capacity`, only `size` bounds the cache.
   */
  capacity?: number | undefined;

  /**
   * The bound on the sum of the sizes of the entries.
   */
  size?: LRUSizeBound<K, V> | undefined;

  /**
   * The function that the cache starts for each entry that it evicts.
   */
  onEvict?: ((key: K, value: V) => void) | undefined;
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
export class LRUCache<K, V> {
  private readonly capacity: number;
  private readonly bound: LRUSizeBound<K, V> | undefined;
  private readonly onEvict: ((key: K, value: V) => void) | undefined;
  private map: Map<K, { value: V; size: number; node: LRUNode<K, V> }> = new Map();
  private head: LRUNode<K, V> | null = null;
  private tail: LRUNode<K, V> | null = null;
  private total: number = 0;

  /**
   * @param capacity - The maximum number of entries, a positive whole number, or the options of the cache.
   * @param onEvict - The function that this cache starts for each entry that it evicts. With options, use their `onEvict`.
   * @throws RangeError when `capacity` or `size.max` is not a positive whole number, or when the options have no bound.
   */
  constructor(capacity: number | LRUCacheOptions<K, V>, onEvict?: ((key: K, value: V) => void) | undefined) {
    const options: LRUCacheOptions<K, V> = typeof capacity === "object" ? capacity : { capacity };
    this.bound = options.size && { max: checkCapacity(options.size.max, "LRUCache size"), of: options.size.of };
    // With no size bound, the capacity is necessary: a cache with no bound grows without a limit.
    this.capacity = options.capacity === undefined && this.bound ? Number.POSITIVE_INFINITY : checkCapacity(options.capacity as number, "LRUCache");
    this.onEvict = options.onEvict ?? onEvict;
  }

  get size(): number {
    return this.map.size;
  }

  /** The sum of the sizes of the entries, in the unit of `size.of`. With no size bound, it is 0. */
  get totalSize(): number {
    return this.total;
  }

  /** True when the number of entries is at the capacity, or the sum of the sizes is at its maximum. */
  get isFull(): boolean {
    return this.map.size >= this.capacity || (this.bound !== undefined && this.total >= this.bound.max);
  }

  get(key: K): V | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;

    this.moveToHead(entry.node);
    return entry.value;
  }

  /**
   * This method puts a value at a key, and the entry becomes the most recent one. It evicts the least recently
   * used entries until the new entry is in the bounds. An entry larger than `size.max` is not kept: the cache
   * then has no entry for the key, and each other entry stays. A replaced value is not an eviction.
   *
   * @throws RangeError when `size.of` does not give a whole number of 0 or more. The cache does not change then.
   */
  set(key: K, value: V): void {
    const size = this.sizeOf(value, key);
    const entry = this.map.get(key);

    if (this.bound && size > this.bound.max) {
      this.delete(key);
      return;
    }

    if (entry) {
      // Update existing
      this.total += size - entry.size;
      entry.value = value;
      entry.size = size;
      entry.node.value = value;
      this.moveToHead(entry.node);
      // The entry is at the head and in the bound by itself, so the loop stops before it
      while (this.bound && this.total > this.bound.max && this.tail !== entry.node) {
        this.evictLRU();
      }
    } else {
      // Add new
      while (this.tail && (this.map.size >= this.capacity || (this.bound && this.total + size > this.bound.max))) {
        this.evictLRU();
      }

      const node: LRUNode<K, V> = {
        key,
        value,
        prev: null,
        next: this.head,
      };

      if (this.head) {
        this.head.prev = node;
      }
      this.head = node;

      if (!this.tail) {
        this.tail = node;
      }

      this.map.set(key, { value, size, node });
      this.total += size;
    }
  }

  has(key: K): boolean {
    return this.map.has(key);
  }

  delete(key: K): boolean {
    const entry = this.map.get(key);
    if (!entry) return false;

    this.removeNode(entry.node);
    this.forget(key);
    return true;
  }

  /**
   * This method deletes each entry for which `matches` gives true, and it gives the number of
   * deleted entries. It is not a use: the order of the other entries does not change, and it
   * does not start `onEvict`. It starts `matches` once for each entry, the most recent first. If
   * `matches` throws, the entries that it matched before stay deleted.
   *
   * @param matches - The test of an entry.
   * @returns The number of deleted entries.
   */
  deleteWhere(matches: (value: V, key: K) => boolean): number {
    const nodes: LRUNode<K, V>[] = [];
    for (let node = this.head; node; node = node.next) nodes.push(node);
    let deleted = 0;
    for (const node of nodes) {
      // The function `matches` can change the cache. Skip each node that is not in it now.
      if (this.map.get(node.key)?.node !== node) continue;
      if (!matches(node.value, node.key)) continue;
      // The function `matches` can delete this node itself, so check again.
      if (this.map.get(node.key)?.node !== node) continue;
      this.removeNode(node);
      this.forget(node.key);
      deleted++;
    }
    return deleted;
  }

  clear(): void {
    this.map.clear();
    this.head = null;
    this.tail = null;
    this.total = 0;
  }

  /** This method gives the checked size of an entry. With no size bound, it is 0. */
  private sizeOf(value: V, key: K): number {
    if (!this.bound) return 0;
    const size = this.bound.of(value, key);
    if (!Number.isSafeInteger(size) || size < 0) {
      throw new RangeError(`LRUCache size: the size of an entry must be a whole number of 0 or more, not ${String(size)}`);
    }
    return size;
  }

  /** This method removes a key from the map and its size from the sum. */
  private forget(key: K): void {
    this.total -= this.map.get(key)?.size ?? 0;
    this.map.delete(key);
  }

  private moveToHead(node: LRUNode<K, V>): void {
    if (node === this.head) return;

    // Remove from current position
    if (node.prev) {
      node.prev.next = node.next;
    }
    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }

    // Add to head
    node.prev = null;
    node.next = this.head;
    if (this.head) {
      this.head.prev = node;
    }
    this.head = node;
  }

  private removeNode(node: LRUNode<K, V>): void {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }

    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }
  }

  private evictLRU(): void {
    if (!this.tail) return;

    const evicted = this.tail;
    this.removeNode(evicted);
    this.forget(evicted.key);

    if (this.onEvict) {
      this.onEvict(evicted.key, evicted.value);
    }
  }

  /**
   * This method gives keys in LRU order (most recent first).
   */
  *keys(): IterableIterator<K> {
    let node = this.head;
    while (node) {
      yield node.key;
      node = node.next;
    }
  }

  /**
   * This method gives entries in LRU order (most recent first).
   */
  *entries(): IterableIterator<[K, V]> {
    let node = this.head;
    while (node) {
      yield [node.key, node.value];
      node = node.next;
    }
  }
}

/**
 * This function makes an LRU cache.
 *
 * @param capacity - The maximum number of entries, or the options: a capacity, a bound on the sum of the sizes, or the two.
 * @param onEvict - The function that the cache starts for each entry that it evicts.
 * @throws RangeError when `capacity` or `size.max` is not a positive whole number, or when the options have no bound.
 */
export function lruCache<K, V>(
  capacity: number | LRUCacheOptions<K, V>,
  onEvict?: (key: K, value: V) => void
): LRUCache<K, V> {
  return new LRUCache(capacity, onEvict);
}
