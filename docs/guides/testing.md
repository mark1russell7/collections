# Contract checks

The entry `@mark1russell7/collections/testing` gives the small checks of a contract suite. A contract suite is one set of tests that each implementation of an interface must pass, for example each storage of a list. The entry imports no test framework, so a suite operates under `vitest`, `node:test` or a plain script.

## The checks

| Check | What it does |
| --- | --- |
| `holds(condition, what)` | It throws a `ContractViolation` with the text `what` when `condition` is false. |
| `same(actual, expected, what)` | It throws a `ContractViolation` when the two values are not equal by `deepEq` of the root entry. The message shows the two values. |
| `rejects(start, what)` | It starts an operation that must give a rejected promise, and gives the error. |
| `show(value)` | It gives the text of a value for a message, with a `Map` as its entries. |

```ts
import assert from "node:assert/strict";
import { arrayList } from "@mark1russell7/collections";
import { ContractViolation, holds, same } from "@mark1russell7/collections/testing";

const list = arrayList<number>();
list.add(1);
list.add(2);

holds(list.size === 2, "the size after two adds is 2");
same([...list], [1, 2], "the order of the values");

assert.throws(() => same([...list], [2, 1], "the order of the values"), ContractViolation);
assert.throws(() => same([...list], [2, 1], "the order"), /the order: expected \[2,1\], got \[1,2\]/);
```

## A rejected promise

`rejects` is for an async method. The method must give a promise that rejects. A method that throws at once, before it gives a promise, breaks the contract too: each caller of an async method expects a promise.

```ts
import assert from "node:assert/strict";
import { ContractViolation, rejects } from "@mark1russell7/collections/testing";

const error = await rejects(() => Promise.reject(new RangeError("no key")), "a get of a missing key");
assert.ok(error instanceof RangeError);

await assert.rejects(
  rejects(() => Promise.resolve(1), "a get of a missing key"),
  /a get of a missing key: the promise did not reject/
);

await assert.rejects(
  rejects(() => {
    throw new Error("sync");
  }, "a get of a missing key"),
  ContractViolation
);
```

## One deep equality

`same` compares with `deepEq` of the root entry, the deep equality of the collections. The guide of [equality, hashes and order](equality-and-order.md) tells its rules. Before version 0.13.0, this entry had its own function `deepEqual`, with a different meaning for dates, sets and -0. Use `deepEq` in its place.

```ts
import assert from "node:assert/strict";
import { ContractViolation, same } from "@mark1russell7/collections/testing";

same(new Map([["a", [1]]]), new Map([["a", [1]]]), "the map");
same(new Date(0), new Date(0), "the date");
same(0, -0, "zero");
assert.throws(() => same({ a: 1 }, { a: 1, b: undefined }, "the record"), ContractViolation);
```

To tell 0 from -0, use `holds` with `Object.is`.

## A suite for each implementation

Write the suite one time, as a function of a maker. Then start it for each implementation.

```ts
import { arrayList, linkedList, type List } from "@mark1russell7/collections";
import { holds, same } from "@mark1russell7/collections/testing";

function listContract(name: string, make: () => List<number>): void {
  const list = make();
  list.add(3);
  list.add(1);
  same([...list], [3, 1], `${name}: add keeps the order`);
  holds(list.remove(3), `${name}: remove gives true for a value of the list`);
  same([...list], [1], `${name}: remove removes the value`);
}

listContract("arrayList", () => arrayList<number>());
listContract("linkedList", () => linkedList<number>());
```

A suite for a test runner wraps each check in a test case. The checks stay the same in each runner.
