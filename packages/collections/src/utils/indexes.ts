/** This function tells if a value is an index before `end`: a whole number from 0. NaN and a fraction are not indexes. */
export const isIndex = (index: number, end: number): boolean => Number.isInteger(index) && index >= 0 && index < end;

/** This function tells if two values are the start and the end of a range of a structure with `size` elements. */
export const isRange = (from: number, to: number, size: number): boolean => isIndex(to, size + 1) && isIndex(from, to + 1);
