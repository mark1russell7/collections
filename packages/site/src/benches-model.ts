/** The numbers of the bench charts, with no browser. A record is a report of the workflow Bench. */

/** One case of a record. The fields `low` and `high` are the 95 % interval of `ratio`, the new time over the old time. */
export interface BenchCase {
  readonly case: string;
  readonly oldMicroseconds: number;
  readonly newMicroseconds: number;
  readonly ratio: number;
  readonly low: number;
  readonly high: number;
  readonly rounds: number;
  readonly oldBytesPerElement?: number;
  readonly newBytesPerElement?: number;
}

/** One record: the times of a suite, with the release, the commit and the date of the code that ran. */
export interface BenchRecord {
  readonly suite: string;
  /** The text of the base side. */
  readonly old: string;
  readonly new: string;
  readonly release: string;
  readonly commit: string;
  readonly date: string;
  readonly run: string;
  readonly cases: readonly BenchCase[];
  readonly env: readonly { readonly env: { readonly cpu: string; readonly node: string } }[];
}

/** One row of a chart. A ratio with no interval has equal ends. */
export interface Row {
  readonly name: string;
  readonly ratio: number;
  readonly low: number;
  readonly high: number;
}

/** The words for the two sides of the line at 1. */
export interface Words {
  readonly below: string;
  readonly above: string;
}

export const TIME_WORDS: Words = { below: "faster", above: "slower" };
export const MEMORY_WORDS: Words = { below: "less memory", above: "more memory" };

/** This function groups the records by suite. The newest record of each suite comes first. */
export function bySuite(records: readonly BenchRecord[]): ReadonlyMap<string, readonly BenchRecord[]> {
  const newest = [...records].sort((a, b) => b.date.localeCompare(a.date) || Number(b.run) - Number(a.run));
  return Map.groupBy(newest, (record) => record.suite);
}

/** This function gives a row for the time of each case. */
export function timeRows(record: BenchRecord): readonly Row[] {
  return record.cases.map(({ case: name, ratio, low, high }) => ({ name: caseName(name), ratio, low, high }));
}

/** This function gives a row for each case with a read of the memory on its two sides. */
export function memoryRows(record: BenchRecord): readonly Row[] {
  return record.cases.flatMap(({ case: name, oldBytesPerElement: before, newBytesPerElement: after }) => {
    if (before === undefined || after === undefined || before <= 0 || after <= 0) return [];
    const ratio = after / before;
    return [{ name: caseName(name), ratio, low: ratio, high: ratio }];
  });
}

/** This function writes the id of a case for a reader: `hash-set/loop/Set` gives `hash-set, loop, against Set`. */
export function caseName(id: string): string {
  const [structure, work, rival] = id.split("/");
  return rival === undefined ? id : `${String(structure)}, ${String(work)}, against ${rival}`;
}

/** This function writes a ratio with three digits: `0.35×`, `1.14×` or `36×`. */
export function ratioText(ratio: number): string {
  return `${String(Number(ratio.toPrecision(3)))}×`;
}

/** This function tells the side of a row. An interval that holds 1 shows no clear difference. */
export function sideText({ low, high }: Row, words: Words): string {
  if (high < 1) return words.below;
  return low > 1 ? words.above : "no clear difference";
}

/** This function gives the row with the largest clear difference, or `undefined` when each interval holds 1. */
export function largestDifference(rows: readonly Row[]): Row | undefined {
  const clear = rows.filter(({ low, high }) => high < 1 || low > 1);
  return clear.reduce<Row | undefined>((best, row) => (best === undefined || Math.abs(Math.log(row.ratio)) > Math.abs(Math.log(best.ratio)) ? row : best), undefined);
}

/** A log axis of ratios. It always holds 1. */
export interface Axis {
  readonly ticks: readonly number[];
  /** This function gives the place of a ratio on the axis, in percent from the left. */
  readonly place: (ratio: number) => number;
}

/** The largest number of ticks, and the smallest gap between two ticks in percent. The labels fit side by side on a phone. */
const MOST_TICKS = 6;
const SMALLEST_GAP = 15;

/** The tick sets from fine to coarse: even steps near 1, then the 1-2-5 steps, then the powers of 10 and of 100. */
const STEPS: readonly number[] = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5];
const DECADES: readonly number[] = [0.0001, 0.001, 0.01, 0.1, 1, 10, 100, 1000, 10_000];

const clean = (value: number): number => Number(value.toPrecision(6));

/** This function makes the axis of the rows. It takes the finest tick set whose labels have space. */
export function axisOf(rows: readonly Row[]): Axis {
  const low = Math.log(Math.min(1, ...rows.map((row) => row.low)));
  const high = Math.log(Math.max(1, ...rows.map((row) => row.high)));
  // Equal rows have no span. The smallest span shows 5 % on each side of 1.
  const pad = Math.max((high - low) * 0.08, high - low < 0.02 ? 0.05 : 0);
  const [start, end] = [low - pad, high + pad];
  const place = (ratio: number): number => ((Math.log(ratio) - start) / (end - start)) * 100;
  const inside = (ticks: readonly number[]): readonly number[] => ticks.filter((tick) => tick > 0 && place(tick) >= 0 && place(tick) <= 100);

  const near = STEPS.map((step) => inside(Array.from({ length: 401 }, (_, index) => clean(1 + (index - 200) * step))));
  const wide = [[1, 2, 5], [1, 3], [1]].map((parts) => inside(DECADES.flatMap((decade) => parts.map((part) => clean(decade * part)))));
  const widest = inside(DECADES.filter((_, index) => index % 2 === 0));
  const fits = (ticks: readonly number[]): boolean =>
    ticks.length <= MOST_TICKS && ticks.every((tick, index) => index === 0 || place(tick) - place(ticks[index - 1]!) >= SMALLEST_GAP);
  const sets = [...near, ...wide, widest].filter(fits);
  const ticks = sets.reduce<readonly number[]>((best, set) => (set.length > best.length ? set : best), [1]);
  return { ticks, place };
}
