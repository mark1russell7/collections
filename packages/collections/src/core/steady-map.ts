/**
 * A map with an order, the core of each layer that removes its oldest entry: the layers with a time limit and the LRU ones.
 *
 * Each of these layers deletes a key and sets it again, or deletes its oldest key first. V8 keeps a deleted entry of a native
 * `Map` in its table until it builds the table again. A table of `n` entries has place for up to `3n` deleted ones, and two
 * operations walk over them:
 * - A `set` of a new key reads each entry in the bucket of the key. All deleted entries of one key are in one bucket.
 * - An iteration starts at the first place of the table, so it reads the deleted entries before the oldest live one.
 *
 * This map stops the two walks, and a read is one read of a native `Map`:
 * - The order is a linked list, and the oldest and the newest entry are its two ends.
 * - A deleted entry drops its value at once and moves to a second list, the marks. Its key stays in the native `Map`. When
 *   the key comes back, its mark is the entry again, so the table gets no deleted entry.
 * - At most one mark stays for each 16 live entries, and the oldest mark leaves the native `Map` first. So a key gets a
 *   deleted entry in the table only after `n / 16` other keys left, and one bucket has at most 48 of them.
 */

/** The count of the live entries for each mark, as a power of 2. */
const LIVE_FOR_EACH_MARK_BITS = 4;

/** The value of a mark. No live entry has it, because it does not leave this file. */
const MARK = Symbol("mark");

/** An entry in one of the two lists. A layer gives only a live entry back to the map. */
export interface Link<K, V> {
  readonly key: K;
  value: V;
  /** This number is for the layer, for example a time or a size. */
  at: number;
  /** The next older entry. An entry that left during an iteration keeps the one of its last moment, so that the iteration can go on. */
  before: Link<K, V>;
  /** The next newer entry. An entry that left during an iteration has none. */
  after: Link<K, V> | undefined;
}

/** This function tells if an entry of `peek` is the mark of a deleted key. */
export function isMark(link: Link<unknown, unknown>): boolean {
  return link.value === MARK;
}

/** This function makes the root of an empty list. It stands before the oldest entry and after the newest one. */
function emptyRing<K, V>(): Link<K, V> {
  const root = { key: undefined, value: undefined, at: 0, before: undefined, after: undefined } as unknown as Link<K, V>;
  root.before = root;
  root.after = root;
  return root;
}

/** This function puts an entry that is in no list at the end of the list of a root. */
function append<K, V>(root: Link<K, V>, link: Link<K, V>): void {
  const last = root.before;
  link.before = last;
  link.after = root;
  last.after = link;
  root.before = link;
}

/** This function takes an entry out of its list. The entry itself does not change. */
function unlink<K, V>({ before, after }: Link<K, V>): void {
  before.after = after;
  after!.before = before;
}

/** The map that this file describes. The two iterations are live, as in a native `Map`. */
export class SteadyMap<K, V> {
  private index = new Map<K, Link<K, V>>();
  private root: Link<K, V> = emptyRing();
  private count = 0;
  /** The root of the marks, from the oldest one to the newest one. */
  private marks: Link<K, V> = emptyRing();
  private marked = 0;
  /** The count of the iterations that did not end. A caller can leave one before its end, and then the count stays above 0. */
  private loops = 0;

  get size(): number {
    return this.count;
  }

  /** The entry at the start of the order, or `undefined` in an empty map. */
  get oldest(): Link<K, V> | undefined {
    const { after } = this.root;
    return after === this.root ? undefined : after;
  }

  /** The entry at the end of the order, or `undefined` in an empty map. */
  get newest(): Link<K, V> | undefined {
    const { before } = this.root;
    return before === this.root ? undefined : before;
  }

  /** This method gives the entry of a key. A layer can change its `value` and its `at`. */
  find(key: K): Link<K, V> | undefined {
    const link = this.index.get(key);
    return link === undefined || isMark(link) ? undefined : link;
  }

  /** This method gives the entry or the mark of a key, and `isMark` tells which one it is. */
  peek(key: K): Link<K, V> | undefined {
    return this.index.get(key);
  }

  /** This method sets the value and the number of a key, and gives its entry. A key that is present keeps its place, and a new key goes to the end. */
  set(key: K, value: V, at: number): Link<K, V> {
    const known = this.index.get(key);
    if (known === undefined) return this.insert(key, value, at);
    if (isMark(known)) {
      // No iteration stands on a mark, so the mark can be the entry again
      unlink(known);
      this.marked--;
      append(this.root, known);
      this.count++;
    }
    known.value = value;
    known.at = at;
    return known;
  }

  /** This method adds a key for which `peek` gives `undefined`. It does not look for the key a second time. */
  insert(key: K, value: V, at: number): Link<K, V> {
    const last = this.root.before;
    // A native Map also keeps the key -0 as 0
    const link: Link<K, V> = { key: key === 0 ? (0 as K) : key, value, at, before: last, after: this.root };
    last.after = link;
    this.root.before = link;
    this.index.set(key, link);
    this.count++;
    return link;
  }

  /** This method moves an entry to the end of the order. */
  toEnd(link: Link<K, V>): void {
    if (link.after === this.root) return;
    unlink(link);
    append(this.root, link);
  }

  delete(key: K): boolean {
    const link = this.find(key);
    if (link === undefined) return false;
    this.remove(link);
    return true;
  }

  /** This method deletes a live entry that `find`, `oldest`, `newest` or an iteration gave. */
  remove(link: Link<K, V>): void {
    unlink(link);
    this.count--;
    let mark = link;
    if (this.loops > 0) {
      // An iteration can stand on this entry. It goes on from `before`, so another object is the mark
      mark = { key: link.key, value: link.value, at: 0, before: link, after: undefined };
      link.after = undefined;
      this.index.set(link.key, mark);
    }
    mark.value = MARK as V;
    append(this.marks, mark);
    this.marked++;
    while (this.marked > this.count >> LIVE_FOR_EACH_MARK_BITS) {
      const oldest = this.marks.after!;
      unlink(oldest);
      // A mark that left and keeps this link holds each later mark, and V8 then copies them all at each collection of the young space
      oldest.after = undefined;
      this.marked--;
      this.index.delete(oldest.key);
    }
  }

  /** This method starts a function that keeps entries. During this time, a key that leaves and comes back gets another entry object. */
  whileKept<T>(run: () => T): T {
    this.loops++;
    try {
      return run();
    } finally {
      this.loops--;
    }
  }

  clear(): void {
    this.index = new Map();
    this.root = emptyRing();
    this.marks = emptyRing();
    this.count = this.marked = 0;
  }

  /** This iteration gives the entries from the oldest to the newest. It skips an entry that leaves, and gives one that comes. */
  *fromOldest(): IterableIterator<Link<K, V>> {
    this.loops++;
    try {
      let { root } = this;
      let at = root;
      for (;;) {
        // A clear makes a new list
        if (root !== this.root) at = root = this.root;
        while (at.after === undefined) at = at.before;
        at = at.after;
        if (at === root) return;
        yield at;
      }
    } finally {
      this.loops--;
    }
  }

  /** This iteration gives the entries from the newest to the oldest. It skips an entry that leaves. A clear ends it. */
  *fromNewest(): IterableIterator<Link<K, V>> {
    this.loops++;
    try {
      const { root } = this;
      let at = root.before;
      while (at !== root && root === this.root) {
        if (at.after !== undefined) yield at;
        at = at.before;
      }
    } finally {
      this.loops--;
    }
  }
}
