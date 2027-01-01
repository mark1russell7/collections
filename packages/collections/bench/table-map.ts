/**
 * A native `Map` that counts the deleted entries that its operations walk over. JavaScript cannot see them, and a clock
 * tells the load of the machine too. This class follows the table of V8, so the count is the same on each machine:
 *
 * - A table has a capacity, a power of 2. A deleted entry keeps its place until V8 builds the table again.
 * - A new entry needs a free place. With none, V8 builds the table again. The capacity stays when half of the places or more
 *   have deleted entries, and it doubles in other cases. A table with entries in less than a quarter of its places gets half
 *   of the capacity.
 * - A `set` of a new key reads each entry in the bucket of the key. This class knows only the deleted entries of the same key,
 *   which are all in that bucket. So its count is a lower limit.
 * - An iteration starts at the first place, and it walks over the deleted entries before the first entry.
 */

/** The class of the global object. A test can put the counting class in its place. */
const NativeMap = Map;

/** The count of the deleted entries that all maps of `TableMap` walked over. */
let walked = 0;

export class TableMap<K, V> extends NativeMap<K, V> {
  #capacity = 4;
  /** The place of each entry in the table. */
  #places = new NativeMap<K, number>();
  /** The count of the deleted entries of each key. */
  #deleted = new NativeMap<K, number>();
  /** The value is `true` for each place that has an entry, and `false` for a deleted entry. */
  #table: boolean[] = [];
  /** The first place with an entry. It moves only to the right until V8 builds the table again. */
  #front = 0;

  override set(key: K, value: V): this {
    if (!super.has(key)) {
      walked += this.#deleted.get(key) ?? 0;
      if (this.#table.length === this.#capacity) this.#build(this.#capacity - this.size >= this.#capacity / 2 ? this.#capacity : this.#capacity * 2);
      this.#places.set(key, this.#table.length);
      this.#table.push(true);
    }
    return super.set(key, value);
  }

  override delete(key: K): boolean {
    if (!super.delete(key)) return false;
    this.#table[this.#places.get(key)!] = false;
    this.#places.delete(key);
    this.#deleted.set(key, (this.#deleted.get(key) ?? 0) + 1);
    if (this.size < this.#capacity / 4 && this.#capacity > 4) this.#build(this.#capacity / 2);
    return true;
  }

  override [Symbol.iterator](): MapIterator<[K, V]> {
    while (this.#table[this.#front] === false) this.#front++;
    walked += this.#front;
    return super[Symbol.iterator]();
  }

  #build(capacity: number): void {
    this.#capacity = capacity;
    this.#table = Array.from({ length: this.size }, () => true);
    this.#places = new NativeMap(Array.from(super.keys(), (key, place) => [key, place]));
    this.#deleted = new NativeMap();
    this.#front = 0;
  }
}

/** This function gives the count of the deleted entries that the maps walk over while a function runs. */
export function walkedBy(run: () => void): number {
  const before = walked;
  run();
  return walked - before;
}

/** This function puts `TableMap` in the place of the global `Map` while a function runs, so each new map counts. */
export function withTableMaps<T>(run: () => T): T {
  globalThis.Map = TableMap;
  try {
    return run();
  } finally {
    globalThis.Map = NativeMap;
  }
}
