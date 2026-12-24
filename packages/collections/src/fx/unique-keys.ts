/**
 * The options of `uniqueKeys`.
 *
 * - `separator` stands between a key and its suffix. The default is `#`.
 * - `first` gives the first suffix that a repeated key tries: a whole number of 0 or more. The default is `copy`.
 *   `index` is the place of the item in the list. `copy` is the count of its key up to that place, 2 for the second item.
 */
export interface UniqueKeysOptions {
  readonly separator?: string;
  readonly first?: (index: number, copy: number) => number;
}

/**
 * This function makes the keys of a list unique. A renderer that keys the children of a list needs one key for each child.
 *
 * - The result has one key for each key of the list, in the same order, and no key two times.
 * - The first item of a key keeps the key. Each next item gets the key with a suffix, for example `a#2`.
 * - A suffixed key is not the own key of a different item. For `a`, `a` and `a#2`, the second item gets `a#3`.
 * - The same list gives the same keys.
 * - A `first` that is not a whole number of 0 or more gives a `RangeError`.
 */
export function uniqueKeys(keys: Iterable<string>, options: UniqueKeysOptions = {}): string[] {
  const { separator = "#", first = (_index: number, copy: number): number => copy } = options;
  const list = [...keys];
  const used = new Set(list);
  // For each key, the count of its items and the next suffix with no try. A suffix under it is not free.
  const seen = new Map<string, { copies: number; next: number }>();
  return list.map((key, index) => {
    const state = seen.get(key);
    if (state === undefined) {
      seen.set(key, { copies: 1, next: 0 });
      return key;
    }
    state.copies += 1;
    const start = first(index, state.copies);
    if (!Number.isSafeInteger(start) || start < 0) {
      throw new RangeError(`The first suffix ${String(start)} is not valid: it needs a whole number of 0 or more.`);
    }
    let suffix = Math.max(start, state.next);
    let unique = `${key}${separator}${suffix}`;
    while (used.has(unique)) {
      suffix += 1;
      unique = `${key}${separator}${suffix}`;
    }
    state.next = suffix + 1;
    used.add(unique);
    return unique;
  });
}
