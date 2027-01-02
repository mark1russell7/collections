/**
 * Default implementations of equality, hashing, and comparison functions.
 *
 * This module gives sensible defaults for primitive types and utilities for
 * making custom comparators.
 */

import type { Eq, Hash, Compare } from "../core/traits.js";

// ============================================================================
// Default Equality
// ============================================================================

/**
 * The default equality of each collection: SameValueZero, the equality of a native `Map` and `Set`.
 *
 * It is `===`, but NaN equals NaN. Two objects are equal only when they are the same object.
 */
export const defaultEq: Eq<any> = (a, b) => a === b || (Number.isNaN(a) && Number.isNaN(b));

/**
 * Structural equality for objects (shallow comparison of properties).
 * This function compares own enumerable properties with `defaultEq`.
 */
export const shallowEq: Eq<any> = (a, b) => {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object") return false;
  if (a === null || b === null) return false;

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);

  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!defaultEq(a[key], b[key])) return false;
  }

  return true;
};

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;

/** The pairs that one comparison holds equal. The log lets a failed try remove its pairs. */
interface HeldPairs {
  readonly partners: Map<object, Set<object>>;
  readonly log: [object, object][];
}

function releasePairs(held: HeldPairs, mark: number): void {
  while (held.log.length > mark) {
    const [a, b] = held.log.pop()!;
    held.partners.get(a)?.delete(b);
  }
}

function equalElements(a: ArrayLike<unknown>, b: ArrayLike<unknown>): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!defaultEq(a[i], b[i])) return false;
  }
  return true;
}

/** The kinds of `equalObjects` and `hashFields`, so that the relation and its hash stay in step. */
const isBinary = (value: object): value is ArrayBufferLike | DataView =>
  value instanceof DataView || value instanceof ArrayBuffer || (typeof SharedArrayBuffer !== "undefined" && value instanceof SharedArrayBuffer);

const isOpaque = (value: object): boolean => value instanceof Promise || value instanceof WeakMap || value instanceof WeakSet || value instanceof WeakRef;

const isBoxed = (value: object): boolean =>
  value instanceof Number || value instanceof String || value instanceof Boolean || value instanceof BigInt || value instanceof Symbol;

function bytesOf(value: ArrayBufferLike | DataView): Uint8Array {
  return ArrayBuffer.isView(value) ? new Uint8Array(value.buffer, value.byteOffset, value.byteLength) : new Uint8Array(value);
}

function enumerableKeys(value: object): (string | symbol)[] {
  return Reflect.ownKeys(value).filter((key) => Object.prototype.propertyIsEnumerable.call(value, key));
}

function equalKeys(a: any, b: any, held: HeldPairs): boolean {
  const keys = enumerableKeys(a);
  if (keys.length !== enumerableKeys(b).length) return false;
  return keys.every((key) => Object.prototype.propertyIsEnumerable.call(b, key) && equalValues(a[key], b[key], held));
}

/**
 * The comparison of the entries of two maps, or of the members of two sets. A primitive key finds
 * its partner by `has`. An object key tries each object key of `b` that is not taken yet. The first
 * partner is correct, because the relation is an equivalence.
 */
function equalEntries(a: Map<unknown, unknown> | Set<unknown>, b: Map<unknown, unknown> | Set<unknown>, held: HeldPairs): boolean {
  if (a.size !== b.size) return false;
  const valueAt = (key: unknown): unknown => (b instanceof Map ? b.get(key) : key);
  const free = [...b.entries()].filter(([key]) => isObject(key));
  for (const [key, value] of a.entries()) {
    if (!isObject(key)) {
      if (!b.has(key) || !equalValues(value, valueAt(key), held)) return false;
      continue;
    }
    const at = free.findIndex(([otherKey, otherValue]) => {
      const mark = held.log.length;
      if (equalValues(key, otherKey, held) && equalValues(value, otherValue, held)) return true;
      releasePairs(held, mark);
      return false;
    });
    if (at < 0) return false;
    free.splice(at, 1);
  }
  return true;
}

/** The comparison of two objects with the same prototype. */
function equalObjects(a: any, b: any, held: HeldPairs): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!equalValues(a[i], b[i], held)) return false;
    }
    return true;
  }
  if (isBinary(a)) return equalElements(bytesOf(a), bytesOf(b));
  if (ArrayBuffer.isView(a)) return equalElements(a as unknown as ArrayLike<unknown>, b);
  if (isOpaque(a)) return false;
  if (a instanceof Date && !defaultEq(a.getTime(), b.getTime())) return false;
  if (a instanceof RegExp && (a.source !== b.source || a.flags !== b.flags)) return false;
  if (a instanceof Error && !(a.name === b.name && a.message === b.message && equalValues(a.cause, b.cause, held))) return false;
  if (isBoxed(a) && !defaultEq(a.valueOf(), b.valueOf())) return false;
  if ((a instanceof Map || a instanceof Set) && !equalEntries(a, b, held)) return false;
  return equalKeys(a, b, held);
}

/**
 * The comparison of two values. A pair stays held after it passes, so a shared or cyclic part
 * costs one visit. A failure ends the whole comparison, or the try in `equalEntries`, which
 * releases its pairs.
 */
function equalValues(a: unknown, b: unknown, held: HeldPairs): boolean {
  if (defaultEq(a, b)) return true;
  if (!isObject(a) || !isObject(b)) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  let partners = held.partners.get(a);
  if (partners?.has(b)) return true;
  if (partners === undefined) {
    partners = new Set();
    held.partners.set(a, partners);
  }
  partners.add(b);
  held.log.push([a, b]);
  return equalObjects(a, b, held);
}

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
export const deepEq: Eq<any> = (a, b): boolean => equalValues(a, b, { partners: new Map(), log: [] });

/**
 * Equality by one property or one function of the values. The results compare with `defaultEq`.
 *
 * @example
 * const userEq = eqBy<User, 'id'>('id')
 * // or with accessor function:
 * const userEq = eqBy<User>((u) => u.id)
 */
export const eqBy = <T, K extends keyof T = keyof T>(
  keyOrFn: K | ((value: T) => any)
): Eq<T> => {
  const accessor = typeof keyOrFn === "function" ? keyOrFn : (v: T) => v[keyOrFn];
  return (a, b) => defaultEq(accessor(a), accessor(b));
};

// ============================================================================
// Default Hashing
// ============================================================================

/** The hash of one primitive or function. */
function hashPrimitive(value: unknown): number {
  if (value === null) return 0;
  if (value === undefined) return 1;
  switch (typeof value) {
    case "boolean":
      return value ? 1 : 0;
    case "number":
      return hashNumber(value);
    case "string":
      return hashString(value);
    case "symbol":
      return hashString(value.toString());
    case "bigint":
      return hashString(value.toString());
    default:
      return 2;
  }
}

/** The levels of an object that `defaultHash` reads. A cyclic value unfolds to this depth and stops. */
const HASH_DEPTH = 16;

/**
 * The visits of one call without the memo. A value of ordinary size does not pay for a memo.
 * The count is small, because a cycle or a shared part unfolds in these visits. Such a value costs
 * at most this count of visits more than with a memo from the start.
 */
const HASH_FREE_VISITS = 64;

/** The state of one call. After the free visits, `memo` holds each hash by object and by remaining depth. */
interface HashState {
  freeVisits: number;
  memo: Map<object, number[]> | undefined;
}

/** This function adds one hash to a running hash. The result depends on the order. */
const mix = (hash: number, part: number): number => (Math.imul(hash, 31) + part) | 0;

/** The finalizer of MurmurHash3. It makes a sum of entries depend on each pair, not on each half. */
function scramble(hash: number): number {
  let mixed = hash ^ (hash >>> 16);
  mixed = Math.imul(mixed, 0x85ebca6b);
  mixed ^= mixed >>> 13;
  mixed = Math.imul(mixed, 0xc2b2ae35);
  return mixed ^ (mixed >>> 16);
}

/** The start values of the kinds. Two kinds do not compare equal, so their hashes can differ. */
const KIND = { array: 3, binary: 5, elements: 7, opaque: 11, record: 13 } as const;

const hashAt = (value: unknown, depth: number, state: HashState): number =>
  isObject(value) ? hashObject(value, depth, state) : hashPrimitive(value);

function hashElements(start: number, elements: ArrayLike<unknown>): number {
  let hash = start;
  for (let i = 0; i < elements.length; i++) hash = mix(hash, hashPrimitive(elements[i]));
  return hash;
}

/** The sum of the entries of a map or a set. A sum does not depend on the order of the entries. */
function hashEntries(value: Map<unknown, unknown> | Set<unknown>, depth: number, state: HashState): number {
  let sum = 0;
  for (const [key, entry] of value.entries()) sum = (sum + scramble(mix(hashAt(key, depth, state), hashAt(entry, depth, state)))) | 0;
  return sum;
}

/** The sum of the own enumerable keys and their values, as `equalKeys` reads them. */
function hashKeys(value: any, depth: number, state: HashState): number {
  let sum = 0;
  for (const key of Object.keys(value)) sum = (sum + scramble(mix(hashString(key), hashAt(value[key], depth, state)))) | 0;
  for (const key of Object.getOwnPropertySymbols(value)) {
    if (Object.prototype.propertyIsEnumerable.call(value, key)) sum = (sum + scramble(mix(hashPrimitive(key), hashAt(value[key], depth, state)))) | 0;
  }
  return sum;
}

/** The hash of the fields of one object. This function reads only what `equalObjects` reads. */
function hashFields(value: any, depth: number, state: HashState): number {
  if (Array.isArray(value)) {
    let hash: number = KIND.array;
    for (let i = 0; i < value.length; i++) hash = mix(hash, hashAt(value[i], depth, state));
    return hash;
  }
  // The fast path of a plain object. Only a view needs a check here, because `isView` does not read the prototype.
  const prototype: unknown = Object.getPrototypeOf(value);
  if ((prototype === Object.prototype || prototype === null) && !ArrayBuffer.isView(value)) return mix(KIND.record, hashKeys(value, depth, state));
  if (isBinary(value)) return hashElements(KIND.binary, bytesOf(value));
  if (ArrayBuffer.isView(value)) return hashElements(KIND.elements, value as unknown as ArrayLike<unknown>);
  if (isOpaque(value)) return KIND.opaque;
  let hash: number = KIND.record;
  if (value instanceof Date) hash = mix(hash, hashNumber(value.getTime()));
  if (value instanceof RegExp) hash = mix(mix(hash, hashString(value.source)), hashString(value.flags));
  if (value instanceof Error) {
    hash = mix(mix(mix(hash, hashAt(value.name, depth, state)), hashAt(value.message, depth, state)), hashAt(value.cause, depth, state));
  }
  if (isBoxed(value)) hash = mix(hash, hashPrimitive(value.valueOf()));
  if (value instanceof Map || value instanceof Set) hash = mix(hash, hashEntries(value, depth, state));
  return mix(hash, hashKeys(value, depth, state));
}

/** The hash of one object at one depth. The depth falls with each level, so a cycle ends. */
function hashObject(value: object, depth: number, state: HashState): number {
  if (depth === 0) return 0;
  if (state.freeVisits > 0) {
    state.freeVisits--;
    return hashFields(value, depth - 1, state);
  }
  const memo = (state.memo ??= new Map());
  let byDepth = memo.get(value);
  if (byDepth === undefined) {
    byDepth = [];
    memo.set(value, byDepth);
  }
  const known = byDepth[depth];
  if (known !== undefined) return known;
  const hash = hashFields(value, depth - 1, state);
  byDepth[depth] = hash;
  return hash;
}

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
export const defaultHash: Hash<any> = (value: any): number =>
  isObject(value) ? hashObject(value, HASH_DEPTH, { freeVisits: HASH_FREE_VISITS, memo: undefined }) : hashPrimitive(value);

/**
 * Hash function for strings using djb2 algorithm.
 */
export const hashString = (str: string): number => {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i); // hash * 33 + c
    hash = hash & hash; // Convert to 32-bit integer
  }
  return hash >>> 0; // Convert to unsigned
};

/**
 * Hash function for numbers.
 */
export const hashNumber = (num: number): number => {
  if (Number.isNaN(num)) return 0;
  if (!Number.isFinite(num)) return num > 0 ? 1 : -1;

  // For integers, use the number itself
  if (Number.isInteger(num)) {
    return num | 0; // Convert to 32-bit int
  }

  // For floats, hash the string representation
  return hashString(num.toString());
};

/**
 * This function combines hash values into one hash.
 * Useful for hashing objects with multiple fields.
 *
 * @example
 * const pointHash: Hash<Point> = (p) =>
 *   combineHashes(hashNumber(p.x), hashNumber(p.y))
 */
export const combineHashes = (...hashes: number[]): number => {
  let combined = 0;
  for (const hash of hashes) {
    combined = ((combined << 5) - combined) + hash;
    combined = combined & combined; // Convert to 32-bit int
  }
  return combined >>> 0; // Convert to unsigned
};

/**
 * This function makes a hash function that hashes by a property.
 *
 * @example
 * const userHash = hashBy<User>((u) => u.id)
 */
export const hashBy = <T>(accessor: (value: T) => any): Hash<T> => {
  return (value) => defaultHash(accessor(value));
};

// ============================================================================
// Default Comparison
// ============================================================================

/**
 * This function gives the place of the type of a value in the order of `defaultCompare`.
 * The order is `null`, `undefined`, booleans, numbers, bigints, strings, dates, symbols, and then the other values.
 */
const typeRank = (value: unknown): number => {
  if (value === null) return 0;
  switch (typeof value) {
    case "undefined":
      return 1;
    case "boolean":
      return 2;
    case "number":
      return 3;
    case "bigint":
      return 4;
    case "string":
      return 5;
    case "symbol":
      return 7;
    default:
      return value instanceof Date ? 6 : 8;
  }
};

/** This map gives each object, function and symbol a number in the order of its first comparison. */
const identities = new WeakMap<WeakKey, number>();
let nextIdentity = 0;

/** This function gives the number of a value in `identities`, and adds the value at its first use. */
const identityOf = (value: WeakKey): number => {
  let identity = identities.get(value);
  if (identity === undefined) {
    identity = nextIdentity++;
    identities.set(value, identity);
  }
  return identity;
};

/** This function gives the text of a value with `String`. For a value that `String` refuses, for example an object with no prototype, it gives the tag of `Object.prototype.toString`. */
const textOf = (value: unknown): string => {
  try {
    return String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
};

/** This function compares two different symbols, objects or functions of one rank: first by their text, then by their identity. */
const compareByIdentity = (a: object | symbol, b: object | symbol): number => {
  const text = textOf(a).localeCompare(textOf(b));
  if (text !== 0) return Math.sign(text);
  // Symbol.for gives a registered symbol, which is not a key of a WeakMap. Registered symbols come first.
  const registeredA = typeof a === "symbol" && Symbol.keyFor(a) !== undefined;
  const registeredB = typeof b === "symbol" && Symbol.keyFor(b) !== undefined;
  if (registeredA !== registeredB) return registeredA ? -1 : 1;
  return identityOf(a) < identityOf(b) ? -1 : 1;
};

/**
 * This comparator gives a total order of all values: first by type, then by value.
 * - The types come in this order: `null`, `undefined`, booleans, numbers, bigints, strings, dates, symbols, and then the other values.
 * - Numbers and dates compare as `numberCompare` and `dateCompare` compare them.
 * - Strings compare by `localeCompare`, and `false` comes before `true`.
 * - Two different symbols, objects or functions compare by their text, with `String`. Two of them with the same text keep the order of their first comparison.
 */
export const defaultCompare: Compare<any> = (a, b) => {
  if (a === b) return 0;
  const rankA = typeRank(a);
  const rankB = typeRank(b);
  if (rankA !== rankB) return rankA < rankB ? -1 : 1;
  switch (rankA) {
    case 2:
      return a ? 1 : -1;
    case 3:
      return numberCompare(a, b);
    case 4:
      return a < b ? -1 : 1;
    case 5:
      return Math.sign(a.localeCompare(b));
    case 6:
      return dateCompare(a, b);
    default:
      return compareByIdentity(a, b);
  }
};

/**
 * This comparator gives the order of numbers by value. It gives -1, 0 or 1.
 * - `NaN` comes first, and two `NaN` values give 0.
 * - Two equal infinities give 0, and 0 equals -0.
 */
export const numberCompare: Compare<number> = (a, b) => {
  if (Number.isNaN(a)) return Number.isNaN(b) ? 0 : -1;
  if (Number.isNaN(b)) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
};

/**
 * String comparison using locale-aware sorting.
 */
export const stringCompare: Compare<string> = (a, b) => a.localeCompare(b);

/**
 * Case-insensitive string comparison.
 */
export const stringCompareIgnoreCase: Compare<string> = (a, b) =>
  a.toLowerCase().localeCompare(b.toLowerCase());

/**
 * This comparator gives the order of dates by time, with `numberCompare`. An invalid date has the time `NaN`, so it comes
 * first, and two invalid dates give 0.
 */
export const dateCompare: Compare<Date> = (a, b) => numberCompare(a.getTime(), b.getTime());

/**
 * Boolean comparison (false < true).
 */
export const booleanCompare: Compare<boolean> = (a, b) =>
  a === b ? 0 : a ? 1 : -1;

// ============================================================================
// Comparator Combinators
// ============================================================================

/**
 * This function reverses a comparator.
 *
 * @example
 * const descending = reversed(numberCompare)
 */
export const reversed = <T>(compare: Compare<T>): Compare<T> =>
  (a, b) => compare(b, a);

/**
 * This function makes a comparator that compares by a specific property or function.
 *
 * @example
 * const byAge = comparing<Person>((p) => p.age)
 * const byName = comparing<Person, 'name'>('name')
 */
export const comparing = <T, K extends keyof T = keyof T>(
  keyOrFn: K | ((value: T) => any),
  compare: Compare<any> = defaultCompare
): Compare<T> => {
  const accessor = typeof keyOrFn === "function" ? keyOrFn : (v: T) => v[keyOrFn];
  return (a, b) => compare(accessor(a), accessor(b));
};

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
export const thenComparing = <T>(...comparators: Compare<T>[]): Compare<T> => {
  return (a, b) => {
    for (const compare of comparators) {
      const result = compare(a, b);
      if (result !== 0) return result;
    }
    return 0;
  };
};

/**
 * This function makes a comparator that treats null/undefined as less than all other values.
 *
 * @example
 * const compare = nullsFirst(numberCompare)
 */
export const nullsFirst = <T>(compare: Compare<T>): Compare<T | null | undefined> => {
  return (a, b) => {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    return compare(a, b);
  };
};

/**
 * This function makes a comparator that treats null/undefined as greater than all other values.
 *
 * @example
 * const compare = nullsLast(numberCompare)
 */
export const nullsLast = <T>(compare: Compare<T>): Compare<T | null | undefined> => {
  return (a, b) => {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    return compare(a, b);
  };
};

/**
 * This function makes a comparator from a key extraction function.
 * Elements are compared by their extracted keys.
 *
 * @example
 * const byLength = comparingKey<string>((s) => s.length)
 */
export const comparingKey = <T, K>(
  keyExtractor: (value: T) => K,
  keyCompare: Compare<K> = defaultCompare
): Compare<T> => {
  return (a, b) => keyCompare(keyExtractor(a), keyExtractor(b));
};
