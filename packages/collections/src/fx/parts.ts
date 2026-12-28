/**
 * The limit of one part of a list: a count of values, a sum of bytes, or the two.
 *
 * - `count` is the largest number of values in a part. It is a whole number of 1 or more.
 * - `bytes` is the largest sum of `bytesOf` in a part. It is a finite number above 0.
 * - `bytesOf` gives the bytes of one value. Add the bytes of a separator here, for example 1 for a comma of JSON.
 */
export type PartsLimit<T> =
  | { readonly count: number; readonly bytes?: undefined; readonly bytesOf?: undefined }
  | { readonly count?: number | undefined; readonly bytes: number; readonly bytesOf: (value: T) => number };

/**
 * This function splits a list into parts, each under a limit of values or bytes. A sender with a limit for each
 * request sends one part in each request.
 *
 * - The parts hold each value one time, in the order of the list. No part is empty, and an empty list has no parts.
 * - A part ends only when the next value does not fit. No split in this order has fewer parts.
 * - A value over the limit of bytes is alone in its part. This is the only part that can be over the limit.
 * - A limit that is not valid, or a size that is negative or not finite, gives a `RangeError`.
 *
 * The function uses `bytesOf` one time for each value. For a limit of values on a lazy iterable, use `chunk`.
 */
export function partsOf<T>(values: Iterable<T>, limit: PartsLimit<T>): T[][] {
  const { count = Number.POSITIVE_INFINITY, bytes = Number.POSITIVE_INFINITY, bytesOf } = limit;
  if (limit.count === undefined && limit.bytes === undefined) throw new RangeError("The limit of the parts needs a count or a number of bytes.");
  if (limit.count !== undefined && !(Number.isSafeInteger(count) && count >= 1)) {
    throw new RangeError(`The count ${String(count)} is not a limit: it needs a whole number of 1 or more.`);
  }
  if (limit.bytes !== undefined && !(Number.isFinite(bytes) && bytes > 0)) {
    throw new RangeError(`The number of bytes ${String(bytes)} is not a limit: it needs a finite number above 0.`);
  }
  const parts: T[][] = [];
  let part: T[] = [];
  let used = 0;
  for (const value of values) {
    const size = bytesOf === undefined ? 0 : bytesOf(value);
    if (!(Number.isFinite(size) && size >= 0)) throw new RangeError(`The size ${String(size)} of a value is not a number of bytes.`);
    if (part.length > 0 && (part.length >= count || used + size > bytes)) {
      parts.push(part);
      part = [];
      used = 0;
    }
    part.push(value);
    used += size;
  }
  if (part.length > 0) parts.push(part);
  return parts;
}
