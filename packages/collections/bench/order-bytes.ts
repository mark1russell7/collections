/**
 * One read of the memory of a form, in its own process: `--arm <form> --size <count>`, with the Node flag `--expose-gc`.
 * This child prints the live bytes of one entry as one JSON line. Another structure in the process changes the heap, so
 * each read has a fresh one.
 */

import { parseArgs } from "node:util";
import { BYTE_SIZES, entryBytes } from "./order-cases.js";
import { ORDER_FORMS, type OrderFormName } from "./order-forms.js";

const { values } = parseArgs({ options: { arm: { type: "string" }, size: { type: "string" } } });
const form = (Object.keys(ORDER_FORMS) as OrderFormName[]).find((name) => name === values.arm);
const size = BYTE_SIZES.find((entry) => String(entry) === values.size);
if (form === undefined || size === undefined) throw new RangeError(`this child needs --arm ${Object.keys(ORDER_FORMS).join("|")} and --size ${BYTE_SIZES.join("|")}`);

console.log(JSON.stringify(entryBytes(form, size)));
