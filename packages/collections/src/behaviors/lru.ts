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
import { isMark, SteadyMap, type Link } from "../core/steady-map.js";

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
 * This function makes an LRU Map middleware.
 *
 * This function keeps the entries in the order of their last access.
 * When capacity is exceeded, the entry with the oldest access is evicted.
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
    // The entries from the least recent one to the most recent one, each with its last access time for `onEvict`
    const order = new SteadyMap<K, V>();

    const touch = (link: Link<K, V>): void => {
      order.toEnd(link);
      link.at = clock.now();
    };

    // A removal below (for example an expiry of ttlMap, in compose(lruMap, ttlMap)) removes the link of its key
    const source = removalSource<MapRemoval<K, V>>(next, ({ key }) => void order.delete(key));

    // A layer below with no removal channel can remove an entry without this layer seeing it. Its link is
    // then stale: the order must not keep it (it holds the value, and it would grow without bound) and evicting
    // it is not an eviction. With the channel, no link is stale and these checks find nothing.
    const dropStaleLinks = (): void => {
      for (const { key } of [...order.fromOldest()]) {
        if (!next.has(key)) {
          order.delete(key);
        }
      }
    };

    const evictLRU = (): void => {
      for (let candidate = order.oldest; candidate; candidate = order.oldest) {
        const { key, value, at: timestamp } = candidate;
        order.remove(candidate);
        if (!next.has(key)) {
          // Already removed below: skip it and evict the next least recently used entry
          continue;
        }
        next.delete(key);

        if (onEvict) {
          onEvict({ key, value, timestamp });
        }
        source.emit({ key, value, reason: "evict" });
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
                const link = order.find(key);
                if (link) {
                  touch(link);
                }
                return result;
              };

            case "has":
              return function (key: K): boolean {
                const result = (value as Function).call(target, key);
                const link = order.find(key);
                if (link && result) {
                  // Update access time
                  touch(link);
                }
                return result;
              };

            case "set":
              return function (key: K, val: V): V | undefined {
                const hadKey = target.has(key);

                if (hadKey) {
                  // Update existing
                  const oldValue = (value as Function).call(target, key, val);
                  const link = order.find(key);
                  if (link) {
                    link.value = val;
                    touch(link);
                  }
                  return oldValue;
                } else {
                  // Add new. A stale link for this key (its entry was removed below) must not
                  // keep its place in the order: the new entry is the most recent one.
                  order.delete(key);
                  // Keep the order bounded. At most `capacity` links are live, so at twice the capacity a scan
                  // removes at least `capacity` stale links: the cost of a set is amortized O(1). A scan at the
                  // capacity read each link at each set into a full map (C10). evictLRU skips the other stale links.
                  if (order.size >= 2 * capacity) {
                    dropStaleLinks();
                  }
                  if (target.size >= capacity) {
                    evictLRU();
                  }
                  const result = (value as Function).call(target, key, val);
                  order.set(key, val, clock.now());
                  return result;
                }
              };

            case "delete":
              return function (key: K): V | undefined {
                const result = (value as Function).call(target, key);
                order.delete(key);
                return result;
              };

            case "clear":
              return function (): void {
                (value as Function).call(target);
                order.clear();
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
  /** The entries from the least recent one to the most recent one, each with its size. */
  private map = new SteadyMap<K, V>();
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
    const entry = this.map.find(key);
    if (!entry) return undefined;

    this.map.toEnd(entry);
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
    const known = this.map.peek(key);
    const entry = known === undefined || isMark(known) ? undefined : known;

    if (this.bound && size > this.bound.max) {
      this.delete(key);
      return;
    }

    if (entry) {
      // Update existing
      this.total += size - entry.at;
      entry.value = value;
      entry.at = size;
      this.map.toEnd(entry);
      // The entry is the most recent one and in the bound by itself, so the loop stops before it
      while (this.bound && this.total > this.bound.max && this.map.oldest !== entry) {
        this.evictLRU();
      }
    } else {
      // Add new
      while (this.map.size > 0 && (this.map.size >= this.capacity || (this.bound && this.total + size > this.bound.max))) {
        this.evictLRU();
      }

      // The function `onEvict` can add the key, so only a cache without it can go on with the first look
      if (known === undefined && !this.onEvict) this.map.insert(key, value, size);
      else this.map.set(key, value, size);
      this.total += size;
    }
  }

  has(key: K): boolean {
    return this.map.find(key) !== undefined;
  }

  delete(key: K): boolean {
    const entry = this.map.find(key);
    if (!entry) return false;

    this.forget(entry);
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
    let deleted = 0;
    // The function `matches` can change the cache. A key that leaves and comes back gets another entry then
    this.map.whileKept(() => {
      for (const entry of [...this.map.fromNewest()]) {
        // Skip each entry that is not in the cache now.
        if (this.map.find(entry.key) !== entry) continue;
        if (!matches(entry.value, entry.key)) continue;
        // The function `matches` can delete this entry itself, so check again.
        if (this.map.find(entry.key) !== entry) continue;
        this.forget(entry);
        deleted++;
      }
    });
    return deleted;
  }

  clear(): void {
    this.map.clear();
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

  /** This method removes an entry from the map and its size from the sum. */
  private forget(entry: Link<K, V>): void {
    this.total -= entry.at;
    this.map.remove(entry);
  }

  private evictLRU(): void {
    const evicted = this.map.oldest;
    if (!evicted) return;

    const { key, value } = evicted;
    this.forget(evicted);

    if (this.onEvict) {
      this.onEvict(key, value);
    }
  }

  /**
   * This method gives keys in LRU order (most recent first).
   */
  *keys(): IterableIterator<K> {
    for (const { key } of this.map.fromNewest()) yield key;
  }

  /**
   * This method gives entries in LRU order (most recent first).
   */
  *entries(): IterableIterator<[K, V]> {
    for (const { key, value } of this.map.fromNewest()) yield [key, value];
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
