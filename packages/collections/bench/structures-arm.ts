/**
 * One arm of the structures bench, in its own process: `--arm old|new --case <id>`. The arm `new` is this package, and
 * the arm `old` is the rival of the case. This child prints the median time of a pass as the JSON line of `freshRun`.
 * The child of the work `fill` also prints the live bytes of each element. It needs the Node flag `--expose-gc`.
 */

import { parseArgs } from "node:util";
import { timeArm } from "@mark1russell7/rigor-bench";
import { heapAfterGc } from "@mark1russell7/rigor-bench/fresh";
import { median } from "@mark1russell7/rigor-statistics";
import { ELEMENTS, structureArm } from "./structures-cases.js";

const WARM_MS = 150;
const SAMPLE_MS = 5;
const SAMPLES = 21;

const { values } = parseArgs({ options: { arm: { type: "string" }, case: { type: "string" } } });
if ((values.arm !== "old" && values.arm !== "new") || values.case === undefined) throw new RangeError("this child needs --arm old|new and --case <id>");

const arm = structureArm(values.case, values.arm);
const { ms, warm } = timeArm(arm.pass, { samples: SAMPLES, targetMs: SAMPLE_MS, warmMs: WARM_MS });

/** The live bytes of this process: the heap, and the buffers outside it, for example the typed arrays of a library. */
const liveBytes = (): number => heapAfterGc() + process.memoryUsage().arrayBuffers;

/** The count of the structures of one read of the memory. */
const READS = 5;

/**
 * This function gives the live bytes of a filled structure for each element. The elements themselves exist before the first read.
 * It keeps each structure, and it gives the median growth from one read to the next one. The first growth alone is not
 * correct: the last structure of the timed passes can stay in memory at the read before it, and then leave.
 */
function bytesPerElement(fill: () => unknown): number {
  const held: unknown[] = [];
  const growth: number[] = [];
  let before = liveBytes();
  for (let read = 0; read < READS; read++) {
    held.push(fill());
    const after = liveBytes();
    growth.push(after - before);
    before = after;
  }
  if (held.length !== READS) throw new Error("the structures must live until the last read");
  return median(growth) / ELEMENTS;
}

const memory = arm.fill === undefined ? {} : { bytesPerElement: bytesPerElement(arm.fill) };
console.log(JSON.stringify({ ms, warm, hash: String(arm.result()), ...memory }));
