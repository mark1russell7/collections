// The heap of a linked list that is a queue. A removed node that keeps its links holds each later node, and V8 then copies
// them all at each collection of the young space. That made `push` and `shift` of a long list take about 4 times as long
// in some processes. The read counts bytes and no time, so it is the same on each machine.

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const YOUNG_MIB = 16;
const FLAGS = ["--expose-gc", `--min-semi-space-size=${YOUNG_MIB}`, `--max-semi-space-size=${YOUNG_MIB}`, "--import", "tsx"];

it.each(["linked-list/push-shift", "linked-list/unshift-pop", "linked-list/push-removeAt"])("%s grows the heap by less than two young spaces", (id) => {
  const child = fileURLToPath(new URL("queue-heap.ts", import.meta.url));
  const { bytes } = JSON.parse(execFileSync(process.execPath, [...FLAGS, child, "--case", id], { encoding: "utf8" })) as { bytes: number };
  // With the links, the heap grows by 50 to 70 MB. Without them, it grows by one young space: 17 MB
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThan(2 * YOUNG_MIB * 2 ** 20);
}, 30_000);
