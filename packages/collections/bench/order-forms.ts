/**
 * The forms of a map with a limit in time or in count, side by side. Each form holds a value and one number (a time) for each
 * key, and it knows the oldest key. The bench and the tests compare their steps, their bytes and their times:
 *
 * - `native` is one native `Map` with an object for each entry, the form of the versions up to 0.13.11.
 * - `parts` is a linked list with an index of small native maps.
 * - `ring` is one native `Map` with the order in typed arrays. A deleted key leaves the native `Map` at once.
 * - `ring-marks` is `ring`, and a deleted key stays in the native `Map` for some time, as in `marks`.
 * - `half` is one native `Map` where a deleted entry keeps its key and a mark. When more than half are marks, a new map starts.
 * - `buckets` has 8 native maps by time. The oldest one goes away as a whole.
 * - `marks` is `SteadyMap`, the core of the layers. At most one mark stays for each 16 live entries.
 */

import { SteadyMap } from "../src/core/steady-map.js";
import { hashNumber, hashString } from "../src/utils/defaults.js";

type Key = number | string;

/** The operations that the layers use. A `set` of a key that is present keeps its place in the order. */
export interface OrderForm {
  /** This method gives the value of an entry whose number is above `now`. */
  get(key: Key, now: number): number | undefined;
  set(key: Key, value: number, at: number): void;
  delete(key: Key): boolean;
  oldest(): Key | undefined;
}

class NativeForm implements OrderForm {
  private readonly map = new Map<Key, { value: number; expiresAt: number; createdAt: number }>();
  get(key: Key, now: number): number | undefined {
    const entry = this.map.get(key);
    return entry !== undefined && entry.expiresAt > now ? entry.value : undefined;
  }
  set(key: Key, value: number, at: number): void {
    this.map.set(key, { value, expiresAt: at, createdAt: at });
  }
  delete(key: Key): boolean {
    return this.map.delete(key);
  }
  oldest(): Key | undefined {
    // The loop of the layers read the first entry in this way
    for (const [key] of this.map) return key;
    return undefined;
  }
}

/** An entry of a linked list. The root of a list stands before the first entry and after the last one. */
interface Link {
  readonly key: Key;
  value: number;
  at: number;
  before: Link;
  after: Link;
}
const emptyRing = (): Link => {
  const root = { key: 0, value: 0, at: 0 } as Link;
  root.before = root;
  root.after = root;
  return root;
};
const append = (root: Link, key: Key, value: number, at: number): Link => {
  const link: Link = { key, value, at, before: root.before, after: root };
  root.before.after = link;
  root.before = link;
  return link;
};
const unlink = (link: Link): void => {
  link.before.after = link.after;
  link.after.before = link.before;
};

/** The mean count of the entries in a small map of `parts`. */
const PART_SIZE = 16;

class PartsForm implements OrderForm {
  private readonly root = emptyRing();
  private readonly parts: Map<Key, Link>[] = [new Map()];
  private mask = 0;
  private count = 0;

  get(key: Key, now: number): number | undefined {
    const link = this.partOf(key).get(key);
    return link !== undefined && link.at > now ? link.value : undefined;
  }
  set(key: Key, value: number, at: number): void {
    const part = this.partOf(key);
    const known = part.get(key);
    if (known !== undefined) {
      known.value = value;
      known.at = at;
      return;
    }
    part.set(key, append(this.root, key, value, at));
    if (++this.count > this.parts.length * PART_SIZE) this.split();
  }
  delete(key: Key): boolean {
    const part = this.partOf(key);
    const link = part.get(key);
    if (link === undefined) return false;
    part.delete(key);
    unlink(link);
    this.count--;
    return true;
  }
  oldest(): Key | undefined {
    return this.root.after === this.root ? undefined : this.root.after.key;
  }
  private partOf(key: Key): Map<Key, Link> {
    const hash = typeof key === "string" ? hashString(key) : hashNumber(key);
    const half = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
    const index = (half ^ (half >>> 13)) & this.mask;
    return this.parts[index < this.parts.length ? index : index & (this.mask >> 1)]!;
  }
  private split(): void {
    const added = this.parts.length;
    if (added > this.mask) this.mask = this.mask * 2 + 1;
    const from = added & (this.mask >> 1);
    const links = this.parts[from]!;
    this.parts[from] = new Map();
    this.parts.push(new Map());
    for (const [key, link] of links) this.partOf(key).set(key, link);
  }
}

/** The count of the live entries for each mark that `ring-marks` keeps, as in `SteadyMap`. */
const LIVE_FOR_EACH_MARK = 16;

/**
 * The slots of the entries are in arrays. The slot 0 is the root of the live entries, and the slot 1 is the root of the marks.
 * A slot with no entry is in the list of the free slots.
 */
class RingForm implements OrderForm {
  private readonly slots = new Map<Key, number>();
  private readonly keys: (Key | undefined)[] = [undefined, undefined];
  private readonly values: (number | undefined)[] = [undefined, undefined];
  private at = new Float64Array(16);
  private before = new Uint32Array(16);
  private after = new Uint32Array(16);
  private free = 0;
  private live = 0;
  private marked = 0;

  private readonly marks: boolean;

  constructor(marks: boolean) {
    this.marks = marks;
    this.before[1] = this.after[1] = 1;
  }
  get(key: Key, now: number): number | undefined {
    const slot = this.slots.get(key);
    // A mark has the number of no live entry
    return slot !== undefined && this.at[slot]! > now ? this.values[slot] : undefined;
  }
  set(key: Key, value: number, at: number): void {
    let slot = this.slots.get(key);
    if (slot === undefined) {
      slot = this.place();
      this.keys[slot] = key;
      this.slots.set(key, slot);
      this.link(slot, 0);
      this.live++;
    } else if (this.values[slot] === undefined) {
      this.unlink(slot);
      this.marked--;
      this.link(slot, 0);
      this.live++;
    }
    this.values[slot] = value;
    this.at[slot] = at;
  }
  delete(key: Key): boolean {
    const slot = this.slots.get(key);
    if (slot === undefined || this.values[slot] === undefined) return false;
    this.unlink(slot);
    this.values[slot] = undefined;
    this.at[slot] = -Infinity;
    this.live--;
    this.link(slot, 1);
    this.marked++;
    while (this.marked > (this.marks ? Math.floor(this.live / LIVE_FOR_EACH_MARK) : 0)) this.drop(this.after[1]!);
    return true;
  }
  oldest(): Key | undefined {
    return this.keys[this.after[0]!];
  }
  private drop(slot: number): void {
    this.unlink(slot);
    this.marked--;
    this.slots.delete(this.keys[slot]!);
    this.keys[slot] = undefined;
    this.after[slot] = this.free;
    this.free = slot;
  }
  private place(): number {
    if (this.free !== 0) {
      const slot = this.free;
      this.free = this.after[slot]!;
      return slot;
    }
    const slot = this.keys.length;
    this.keys.push(undefined);
    this.values.push(undefined);
    if (slot === this.at.length) {
      const length = slot + (slot >> 1);
      const [at, before, after] = [new Float64Array(length), new Uint32Array(length), new Uint32Array(length)];
      at.set(this.at);
      before.set(this.before);
      after.set(this.after);
      [this.at, this.before, this.after] = [at, before, after];
    }
    return slot;
  }
  private link(slot: number, root: number): void {
    const last = this.before[root]!;
    this.before[slot] = last;
    this.after[slot] = root;
    this.after[last] = slot;
    this.before[root] = slot;
  }
  private unlink(slot: number): void {
    this.after[this.before[slot]!] = this.after[slot]!;
    this.before[this.after[slot]!] = this.before[slot]!;
  }
}

class HalfForm implements OrderForm {
  private readonly root = emptyRing();
  private links = new Map<Key, Link | undefined>();
  private live = 0;
  get(key: Key, now: number): number | undefined {
    const link = this.links.get(key);
    return link !== undefined && link.at > now ? link.value : undefined;
  }
  set(key: Key, value: number, at: number): void {
    const known = this.links.get(key);
    if (known === undefined) {
      this.links.set(key, append(this.root, key, value, at));
      this.live++;
      return;
    }
    known.value = value;
    known.at = at;
  }
  delete(key: Key): boolean {
    const link = this.links.get(key);
    if (link === undefined) return false;
    unlink(link);
    this.links.set(key, undefined);
    if (--this.live * 2 < this.links.size) {
      this.links = new Map();
      for (let at = this.root.after; at !== this.root; at = at.after) this.links.set(at.key, at);
    }
    return true;
  }
  oldest(): Key | undefined {
    return this.root.after === this.root ? undefined : this.root.after.key;
  }
}

const BUCKETS = 8;

/** A new bucket starts when the newest one has an eighth of the entries. An entry stays in its bucket, so a read tries each bucket. */
class BucketsForm implements OrderForm {
  private readonly buckets: Map<Key, { value: number; at: number }>[] = [new Map()];
  private live = 0;
  get(key: Key, now: number): number | undefined {
    for (let i = this.buckets.length - 1; i >= 0; i--) {
      const entry = this.buckets[i]!.get(key);
      if (entry !== undefined) return entry.at > now ? entry.value : undefined;
    }
    return undefined;
  }
  set(key: Key, value: number, at: number): void {
    for (const bucket of this.buckets) {
      const entry = bucket.get(key);
      if (entry === undefined) continue;
      entry.value = value;
      entry.at = at;
      return;
    }
    let newest = this.buckets.at(-1)!;
    if (newest.size > 16 && newest.size * BUCKETS >= this.live && this.buckets.length < 2 * BUCKETS) this.buckets.push((newest = new Map()));
    newest.set(key, { value, at });
    this.live++;
  }
  delete(key: Key): boolean {
    for (const [i, bucket] of this.buckets.entries()) {
      if (!bucket.delete(key)) continue;
      this.live--;
      if (bucket.size === 0 && this.buckets.length > 1) this.buckets.splice(i, 1);
      return true;
    }
    return false;
  }
  oldest(): Key | undefined {
    for (const [key] of this.buckets[0]!) return key;
    return undefined;
  }
}

class MarksForm implements OrderForm {
  private readonly map = new SteadyMap<Key, number>();
  get(key: Key, now: number): number | undefined {
    const link = this.map.find(key);
    return link !== undefined && link.at > now ? link.value : undefined;
  }
  set(key: Key, value: number, at: number): void {
    this.map.set(key, value, at);
  }
  delete(key: Key): boolean {
    return this.map.delete(key);
  }
  oldest(): Key | undefined {
    return this.map.oldest?.key;
  }
}

/** The forms by name. The first one is the base of each ratio. */
export const ORDER_FORMS = {
  native: () => new NativeForm(),
  parts: () => new PartsForm(),
  ring: () => new RingForm(false),
  "ring-marks": () => new RingForm(true),
  half: () => new HalfForm(),
  buckets: () => new BucketsForm(),
  marks: () => new MarksForm(),
} satisfies Readonly<Record<string, () => OrderForm>>;
export type OrderFormName = keyof typeof ORDER_FORMS;
