/**
 * A map with the keys, the order and the live iteration of a native `Map`, for a map whose keys leave and come back.
 *
 * V8 keeps a deleted entry of a native `Map` in its table until it builds the table again. The table of `n` entries has
 * place for up to `3n` deleted entries. Two operations walk over them:
 * - A `set` of a new key reads each entry in the bucket of the key. All deleted entries of one key are in one bucket. So
 *   the cost of `delete` and `set` of the same key grows to `3n` steps.
 * - An iteration starts at the first place of the table. When the oldest entries leave first, the first step of each
 *   iteration walks over all of them.
 *
 * This map has two parts, and none of them keeps a deleted entry for long:
 * - The entries are in a linked list, in the order of their insertion. A deleted entry leaves the list at once.
 * - The index is a list of small native maps, with `PART_SIZE` entries each on average. So a bucket has at most a few
 *   deleted entries. The hash only selects the small map. When many keys have the same hash, their operations cost the
 *   same as in one native `Map`.
 *
 * The index grows and shrinks by one small map at a time (linear hashing), so no operation moves all entries.
 *
 * `LinkedHashMap` cannot do this work. Its iteration throws when an entry changes, and its table does not shrink. It compares
 * the keys with the same hash one by one, so many equal hashes make each operation slow.
 */

import { hashNumber, hashString } from "../utils/defaults.js";
import { identityNumbers } from "../utils/identity.js";

/** The average count of the entries in a small map, at which the index gets one more. */
const PART_SIZE = 16;

/** The count of the last characters of a string that its hash reads. A longer string gives up to the same count from its other part, at equal steps. */
const HASHED_CHARACTERS = 64;

/** The numbers of the objects, functions and symbols that are keys. */
const identityOf = identityNumbers();

/** An entry in the linked list. The list is a ring, and its root stands before the first entry and after the last one. */
interface Link<K, V> {
  readonly key: K;
  value: V;
  before: Link<K, V>;
  /** The next entry. A deleted entry has none. */
  after: Link<K, V> | undefined;
}

/** This function gives a hash of a key in constant time. Two keys that are equal in a native `Map` have the same hash. */
function hashOf(key: unknown): number {
  switch (typeof key) {
    case "number":
      // The hash of an integer has its low 32 bits only
      return Number.isInteger(key) ? key ^ (key / 2 ** 32) : hashNumber(key);
    case "string": {
      const end = key.length - HASHED_CHARACTERS;
      const step = Math.ceil(end / HASHED_CHARACTERS);
      let hash = key.length;
      for (let i = key.length - 1; i >= 0; i -= i >= end ? 1 : step) hash = (Math.imul(hash, 31) + key.charCodeAt(i)) | 0;
      return hash;
    }
    case "bigint":
      return Number(BigInt.asIntN(32, key ^ (key >> 32n)));
    case "symbol": {
      // A registered symbol cannot be a key of a WeakMap, and its text is different from all other registered symbols
      const name = Symbol.keyFor(key);
      return name === undefined ? identityOf(key) : hashString(name);
    }
    case "object":
    case "function":
      return key === null ? 0 : identityOf(key);
    default:
      return key === true ? 1 : 0;
  }
}

/** This function mixes the bits of a hash, because the index reads only the low bits. */
function mixed(hash: number): number {
  const half = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  return half ^ (half >>> 13);
}

/** This function makes the root of an empty list. */
function emptyRing<K, V>(): Link<K, V> {
  const root = { key: undefined, value: undefined } as unknown as Link<K, V>;
  root.before = root;
  root.after = root;
  return root;
}

/** The map that this file describes. It has the methods of a native `Map` that the time-limit layers use. */
export class SteadyMap<K, V> implements Iterable<[K, V]> {
  private root: Link<K, V> = emptyRing();
  private parts: Map<K, Link<K, V>>[] = [new Map()];
  /** The bits of a hash that select a part: the smallest `2^x - 1` that is not less than the last index of `parts`. */
  private mask = 0;
  private count = 0;

  get size(): number {
    return this.count;
  }

  /** The entry that came first of all entries, or `undefined` in an empty map. */
  get first(): { readonly key: K; readonly value: V } | undefined {
    const { after } = this.root;
    return after === this.root ? undefined : after;
  }

  get(key: K): V | undefined {
    return this.partOf(key).get(key)?.value;
  }

  /** This method sets the value of a key. A key that is present keeps its place in the order. */
  set(key: K, value: V): this {
    const part = this.partOf(key);
    const known = part.get(key);
    if (known !== undefined) {
      known.value = value;
      return this;
    }
    const last = this.root.before;
    // A native Map also keeps the key -0 as 0
    const link: Link<K, V> = { key: key === 0 ? (0 as K) : key, value, before: last, after: this.root };
    last.after = link;
    this.root.before = link;
    part.set(key, link);
    this.count++;
    if (this.count > this.parts.length * PART_SIZE) this.split();
    return this;
  }

  delete(key: K): boolean {
    const part = this.partOf(key);
    const link = part.get(key);
    if (link === undefined) return false;
    part.delete(key);
    link.before.after = link.after;
    link.after!.before = link.before;
    // An iteration that stands here goes back through `before` to an entry of the list
    link.after = undefined;
    this.count--;
    // The limit is a quarter of the other one, so a size that goes up and down does not move entries each time
    if (this.count < (this.parts.length - 1) * (PART_SIZE / 4)) this.merge();
    return true;
  }

  clear(): void {
    this.root = emptyRing();
    this.parts = [new Map()];
    this.mask = 0;
    this.count = 0;
  }

  /** This iteration is live, as in a native `Map`: it skips an entry that leaves, and it gives an entry that comes. */
  *[Symbol.iterator](): IterableIterator<[K, V]> {
    let { root } = this;
    let at = root;
    for (;;) {
      // A clear makes a new list
      if (root !== this.root) at = root = this.root;
      while (at.after === undefined) at = at.before;
      at = at.after;
      if (at === root) return;
      yield [at.key, at.value];
    }
  }

  private partOf(key: K): Map<K, Link<K, V>> {
    // A small map has one part, and it needs no hash
    return this.mask === 0 ? this.parts[0]! : this.parts[this.indexOf(key)]!;
  }

  /** This method gives the index of the part of a key. A part that does not exist yet has its entries in the part that it splits. */
  private indexOf(key: K): number {
    const index = mixed(hashOf(key)) & this.mask;
    return index < this.parts.length ? index : index & (this.mask >> 1);
  }

  /** This method adds one part, and moves the entries of the new part out of the part that had them. */
  private split(): void {
    const added = this.parts.length;
    if (added > this.mask) this.mask = this.mask * 2 + 1;
    const from = added & (this.mask >> 1);
    const links = this.parts[from]!;
    this.parts[from] = new Map();
    this.parts.push(new Map());
    for (const [key, link] of links) this.parts[this.indexOf(key)]!.set(key, link);
  }

  /** This method removes the last part, and moves its entries to the part that `split` took them from. */
  private merge(): void {
    const links = this.parts.pop()!;
    const removed = this.parts.length;
    const to = this.parts[removed & (this.mask >> 1)]!;
    for (const [key, link] of links) to.set(key, link);
    if (removed <= (this.mask >> 1) + 1) this.mask >>= 1;
  }
}
