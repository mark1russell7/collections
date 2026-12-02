/**
 * A set of integer ranges as data. Examples are the byte ranges of a file in a store, the down spans of a check
 * and the free slots of a calendar.
 *
 * - A range is half-open: `start` is the first integer of the range, and `end` is the integer after the last.
 * - A range set is in its normal form when its ranges are sorted, not empty, and have a gap between each two.
 * - Each function accepts ranges in any order, with overlaps and empty ranges. Each function gives the normal form.
 * - The values are safe integers, also negative ones. A range with `start` above `end` is not a range.
 */

/** A half-open range of integers: from `start` to `end - 1`. A range with `start === end` is empty. */
export interface IntegerRange {
  readonly start: number;
  readonly end: number;
}

/** A set of integer ranges in its normal form: sorted, with no empty range and with a gap between each two ranges. */
export type RangeSet = readonly IntegerRange[];

/** This function tells if a value is a range with two safe integers and `start <= end`. */
export function isIntegerRange(value: unknown): value is IntegerRange {
  if (value === null || typeof value !== "object") return false;
  const { start, end } = value as { readonly start?: unknown; readonly end?: unknown };
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && (start as number) <= (end as number);
}

function requireRange(range: IntegerRange): void {
  if (!isIntegerRange(range)) {
    throw new RangeError(`The value ${JSON.stringify(range)} is not an integer range: it needs two safe integers with start <= end.`);
  }
}

/** This function gives the normal form of a list of ranges. The ranges that touch or overlap become one range. */
export function normalizeRanges(ranges: readonly IntegerRange[]): IntegerRange[] {
  ranges.forEach(requireRange);
  const sorted = ranges.filter((range) => range.end > range.start).sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: IntegerRange[] = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last !== undefined && range.start <= last.end) {
      if (range.end > last.end) merged[merged.length - 1] = { start: last.start, end: range.end };
    } else {
      merged.push({ start: range.start, end: range.end });
    }
  }
  return merged;
}

/** This function gives each integer that is in one of the two sets, in the normal form. */
export function unionRanges(a: readonly IntegerRange[], b: readonly IntegerRange[]): IntegerRange[] {
  return normalizeRanges([...a, ...b]);
}

/** This function gives each integer that is in the two sets, in the normal form. */
export function intersectRanges(a: readonly IntegerRange[], b: readonly IntegerRange[]): IntegerRange[] {
  const left = normalizeRanges(a);
  const right = normalizeRanges(b);
  const out: IntegerRange[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const x = left[i]!;
    const y = right[j]!;
    const start = Math.max(x.start, y.start);
    const end = Math.min(x.end, y.end);
    if (start < end) out.push({ start, end });
    // The range that ends first has no more overlap. Two ranges of one normal set do not touch, so `out` stays normal.
    if (x.end <= y.end) i += 1;
    else j += 1;
  }
  return out;
}

/** This function gives each integer of `a` that is not in `b`, in the normal form. */
export function subtractRanges(a: readonly IntegerRange[], b: readonly IntegerRange[]): IntegerRange[] {
  const right = normalizeRanges(b);
  const out: IntegerRange[] = [];
  let j = 0;
  for (const range of normalizeRanges(a)) {
    let start = range.start;
    // The ranges of `b` that end at or before this range cannot cut a later range of `a`.
    while (j < right.length && right[j]!.end <= start) j += 1;
    let k = j;
    while (k < right.length && right[k]!.start < range.end) {
      const cut = right[k]!;
      if (cut.start > start) out.push({ start, end: cut.start });
      start = Math.max(start, cut.end);
      if (cut.end > range.end) break;
      k += 1;
    }
    if (start < range.end) out.push({ start, end: range.end });
  }
  return out;
}

/** This function adds one range to a set, and gives the normal form. */
export function addRange(set: readonly IntegerRange[], range: IntegerRange): IntegerRange[] {
  return unionRanges(set, [range]);
}

/** This function removes one range from a set, and gives the normal form. */
export function removeRange(set: readonly IntegerRange[], range: IntegerRange): IntegerRange[] {
  requireRange(range);
  return subtractRanges(set, [range]);
}

/** This function gives the count of the integers in a set. An overlap counts once. */
export function rangeLength(set: readonly IntegerRange[]): number {
  return normalizeRanges(set).reduce((total, range) => total + range.end - range.start, 0);
}

/** This function gives the ranges of `span` that are not in the set. A range outside `span` changes nothing. */
export function missingRanges(span: IntegerRange, set: readonly IntegerRange[]): IntegerRange[] {
  requireRange(span);
  return subtractRanges([span], set);
}

/**
 * This function gives the chunks that fill the missing ranges of `span`. Each chunk is in one cell of a grid of
 * `chunkSize` that starts at 0. Thus a chunk after a cut has the same bounds as before the cut, and each chunk has
 * `chunkSize` integers or fewer.
 */
export function planChunks(span: IntegerRange, chunkSize: number, received: readonly IntegerRange[] = []): IntegerRange[] {
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1) throw new RangeError(`The chunk size ${String(chunkSize)} is not a safe integer of 1 or more.`);
  const chunks: IntegerRange[] = [];
  for (const gap of missingRanges(span, received)) {
    let start = gap.start;
    while (start < gap.end) {
      const end = Math.min(gap.end, (Math.floor(start / chunkSize) + 1) * chunkSize);
      chunks.push({ start, end });
      start = end;
    }
  }
  return chunks;
}
