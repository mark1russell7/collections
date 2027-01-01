/**
 * The heap of a queue that keeps its size, in its own process: `--case <id>`. This child fills the structure, replaces
 * each element many times and prints the largest growth of the heap in bytes as JSON. Start it with `--expose-gc` and a fixed
 * size of the young space. The collections before the first step make the filled elements old, as they are in a long queue.
 */

import { parseArgs } from "node:util";
import { linkedList } from "../src/impl/linked-list.js";

const SIZE = 100_000;
const STEPS = 20 * SIZE;
const READ_EACH = 10_000;

const numbers = Array.from({ length: SIZE }, (_, x) => x);

/** One function for each case. It adds the element `x` at one end and removes an old element at the other end. */
const cases: Readonly<Record<string, () => (x: number) => void>> = {
  "linked-list/push-shift": () => {
    const list = linkedList(numbers);
    return (x) => void (list.push(x), list.shift());
  },
  "linked-list/unshift-pop": () => {
    const list = linkedList(numbers);
    return (x) => void (list.unshift(x), list.pop());
  },
  "linked-list/push-removeAt": () => {
    const list = linkedList(numbers);
    return (x) => void (list.push(x), list.removeAt(1));
  },
};

const { values } = parseArgs({ options: { case: { type: "string" } } });
const make = cases[values.case ?? ""];
if (make === undefined) throw new RangeError(`this child needs --case ${Object.keys(cases).join("|")}`);

const step = make();
if (globalThis.gc === undefined) throw new Error("this child needs --expose-gc");
for (let i = 0; i < 3; i++) globalThis.gc();
const start = process.memoryUsage().heapUsed;
let most = start;
for (let i = 0; i < STEPS; i++) {
  step(SIZE + i);
  if (i % READ_EACH === 0) most = Math.max(most, process.memoryUsage().heapUsed);
}
console.log(JSON.stringify({ bytes: most - start }));
