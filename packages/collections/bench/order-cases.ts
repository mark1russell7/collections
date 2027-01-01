/**
 * The operations that compare the forms of `order-forms.ts`, in time, in bytes and in steps. The id of a case is
 * `<operation>/<size>`. A pass leaves the count of the entries as it is, so each pass does the same work.
 */

import { heapAfterGc } from "@mark1russell7/rigor-bench/fresh";
import { ORDER_FORMS, type OrderForm, type OrderFormName } from "./order-forms.js";
import { shuffled } from "./structures-cases.js";

/** The count of the operations of a pass. */
export const ORDER_OPERATIONS = 1_000;

/** The time of the first entry. A clock gives milliseconds since 1970, and V8 keeps such a number in an object of its own. */
export const FIRST_TIME = 1_790_000_000_000;

/** A key of 36 characters, the length of a UUID. */
const textKey = (x: number): string => `session-${String(x).padStart(28, "0")}`;

interface Filled {
  readonly form: OrderForm;
  readonly size: number;
}
/** One operation. `turn` is the count of the operations before it. */
type Operation = (filled: Filled, key: number | string, turn: number) => number;

const replace = (form: OrderForm, key: number | string, turn: number): number => {
  const had = form.delete(key) ? 1 : 0;
  form.set(key, turn, FIRST_TIME + turn);
  return had;
};

export const ORDER_OPERATION_OF: Readonly<Record<string, { readonly text?: true; readonly run: Operation }>> = {
  get: { run: ({ form }, key) => form.get(key, 0)! },
  "get-text": { text: true, run: ({ form }, key) => form.get(key, 0)! },
  set: { run: ({ form }, key, turn) => (form.set(key, turn, FIRST_TIME + turn), 1) },
  "delete-set": { run: ({ form }, key, turn) => replace(form, key, turn) },
  "delete-set-text": { text: true, run: ({ form }, key, turn) => replace(form, key, turn) },
  "delete-set-one-key": { run: ({ form }, _, turn) => replace(form, 0, turn) },
  // An eighth of the keys leave one after the other, and each one comes back after a tenth of the size of other keys left
  "delete-set-late": {
    run: ({ form, size }, _, turn) => {
      const cycle = size >> 3;
      const back = Math.floor(size / 10);
      form.delete(turn % cycle);
      if (turn >= back) form.set((turn - back) % cycle, turn, FIRST_TIME + turn);
      return 1;
    },
  },
  // The oldest key leaves and a new key comes. The caller knows the key, as in a table of the open sessions
  "delete-new": { run: ({ form, size }, _, turn) => (form.delete(turn), form.set(size + turn, turn, FIRST_TIME + turn), 1) },
  // The map finds the oldest key, as in a cache that is full
  "oldest-new": { run: ({ form, size }, _, turn) => (form.delete(form.oldest()!), form.set(size + turn, turn, FIRST_TIME + turn), 1) },
};

/** The sizes of the forms in the workflow Bench. */
export const ORDER_SIZES = [1_000, 100_000] as const;
/** The sizes of the read of the bytes. */
export const BYTE_SIZES = [10_000, 100_000, 1_000_000] as const;

export const ORDER_CASES: readonly string[] = Object.keys(ORDER_OPERATION_OF).flatMap((operation) => ORDER_SIZES.map((size) => `${operation}/${size}`));

/** This function fills a form with the keys from 0, in the order of their times. */
function filledForm(name: OrderFormName, size: number, firstTime: number, keyOf: (x: number) => number | string): OrderForm {
  const form = ORDER_FORMS[name]();
  for (let x = 0; x < size; x++) form.set(keyOf(x), x, firstTime + x);
  return form;
}

const same = (x: number): number => x;

/** This function gives the pass of a case. */
export function orderPass(name: OrderFormName, id: string): () => number {
  const [operation = "", count] = id.split("/");
  const size = Number(count);
  const entry = Object.hasOwn(ORDER_OPERATION_OF, operation) ? ORDER_OPERATION_OF[operation] : undefined;
  if (entry === undefined || !Number.isInteger(size) || size < 1) throw new RangeError(`no order case ${id}`);
  const keyOf = entry.text ? textKey : same;
  const filled: Filled = { form: filledForm(name, size, FIRST_TIME, keyOf), size };
  const picks = shuffled(size, "order").slice(0, ORDER_OPERATIONS).map((x) => keyOf(x));
  let turn = 0;
  return () => {
    let sum = 0;
    for (let i = 0; i < ORDER_OPERATIONS; i++) sum += entry.run(filled, picks[i % picks.length]!, turn++);
    return sum;
  };
}

/** The live bytes of one entry: after the fill, and after each entry left and a new key came in its place. */
export interface EntryBytes {
  readonly filled: number;
  readonly replaced: number;
}

/** The limits of `settledBytes`: two reads agree within this count of bytes, and the read ends after this count of reads. */
const [SETTLED_BYTES, MAX_READS] = [4_096, 20];

/**
 * This function reads the live bytes of the process when two reads in sequence agree.
 * A process frees the memory of its start late: on Node 26 with coverage, one read gave 500 KB that the next read did not give.
 */
function settledBytes(): number {
  const live = (): number => heapAfterGc() + process.memoryUsage().arrayBuffers;
  let last = live();
  for (let read = 1; read < MAX_READS; read++) {
    const next = live();
    if (Math.abs(next - last) <= SETTLED_BYTES) return next;
    last = next;
  }
  throw new Error(`the live bytes did not settle in ${MAX_READS} reads`);
}

/** This function reads the live bytes of one entry of a form. It needs the Node flag `--expose-gc` and a process of its own. */
export function entryBytes(name: OrderFormName, size: number, firstTime = FIRST_TIME): EntryBytes {
  const replaceAll = (form: ReturnType<typeof filledForm>): void => {
    for (let x = 0; x < size; x++) {
      form.delete(x);
      form.set(size + x, x, firstTime + size + x);
    }
  };
  // The code of the form is on the heap too, so a form of the same size does the same work first. It has a function of its own, because the frame of this function keeps each value of a call.
  const warmUp = (): void => replaceAll(filledForm(name, size, firstTime, same));
  warmUp();
  const before = settledBytes();
  const form = filledForm(name, size, firstTime, same);
  const filled = (settledBytes() - before) / size;
  replaceAll(form);
  const replaced = (settledBytes() - before) / size;
  if (form.oldest() !== size) throw new Error("the form must live until the last read");
  return { filled, replaced };
}
