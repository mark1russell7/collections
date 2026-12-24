import { lruCache, type LRUCacheOptions } from "../behaviors/lru.js";

/** A function that keeps its results in an LRU cache. */
export interface LruMemo<K, V> {
  /** This call gives the kept result of the key. With no kept result, it starts the function and keeps the result. */
  (key: K): V;

  /** The count of the kept results. */
  readonly size: () => number;

  /** This function removes each kept result. Use it when the input behind the function changed. */
  readonly clear: () => void;
}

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
export function lruMemo<K, V>(make: (key: K) => V, bound: number | LRUCacheOptions<K, V>): LruMemo<K, V> {
  const kept = lruCache<K, V>(bound);
  const read = (key: K): V => {
    const old = kept.get(key);
    if (old !== undefined || kept.has(key)) return old as V;
    const value = make(key);
    kept.set(key, value);
    return value;
  };
  return Object.assign(read, { size: () => kept.size, clear: () => kept.clear() });
}
