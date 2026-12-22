/**
 * This function gives the elements of an iterable as an array.
 *
 * An operation that changes a structure for each element of an iterable reads all the elements first. The iterable can
 * be the structure itself, a view of it, or a generator that reads it. A loop over it then has no end, or it skips
 * elements.
 */
export function snapshot<T>(elements: Iterable<T>): readonly T[] {
  return Array.isArray(elements) ? (elements as T[]) : Array.from(elements);
}
