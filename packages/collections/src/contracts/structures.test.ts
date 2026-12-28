/**
 * The model-based property tests of each structure, each layer and each stack of layers (C10). The register in
 * `structures.ts` has one line for each of them. The last tests compare the register with the public API.
 */

import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { compose } from "../core/middleware.js";
import * as api from "../index.js";
import { runModel, runModelAsync, type Step } from "./model.js";
import { layers, locks, structures, views, type Kind, type Layer, type Structure } from "./structures.js";

/** The limit of one test in milliseconds. The random sequences are long, and a loaded machine is slow. */
const TIME = 30_000;

describe.each(structures)("$name", ({ create, contract }) => {
  it("follows its plain model for random operation sequences", async () => {
    const options = { create: () => ({ sut: create() as any, model: contract.model() }), check: contract.check, maxSteps: 150 };
    if (contract.kind === "async queue") await runModelAsync({ ...options, steps: contract.steps });
    else runModel({ ...options, steps: contract.steps as fc.Arbitrary<Step<any, any>> });
  }, TIME);
});

/** Random layers below and above one layer, a base that they go on, and the steps of the contract of the base. */
interface Stack {
  readonly base: Structure;
  readonly below: readonly Layer[];
  readonly above: readonly Layer[];
  readonly steps: readonly Step<any, any>[];
}

const goesOn = (kind: Kind) => (layer: Layer): boolean => layer.kinds.includes(kind);

const stacksOf = (layer: Layer): fc.Arbitrary<Stack> =>
  fc.constantFrom(...structures.filter(({ contract }) => goesOn(contract.kind)(layer))).chain((base) => {
    const others = fc.array(fc.constantFrom(...layers.filter(goesOn(base.contract.kind))), { maxLength: 2 });
    const steps = base.contract.steps as fc.Arbitrary<Step<any, any>>;
    return fc.record({ base: fc.constant(base), below: others, above: others, steps: fc.array(steps, { maxLength: 40, size: "medium" }) });
  });

/** This function puts the layers on a base. The first layer is the outermost one. */
const stackOn = (base: object, stack: readonly Layer[]): any => compose(...stack.map(({ make }) => make()))(base);

describe.each(layers)("$name, between other layers", (layer) => {
  it("does not change the operations of its base", () => {
    fc.assert(
      fc.property(stacksOf(layer), ({ base, below, above, steps }) => {
        const { check, model: newModel } = base.contract;
        const sut = stackOn(base.create(), [...above, layer, ...below]);
        const model = newModel();
        for (const step of steps) {
          step.run(sut, model);
          check(sut, model);
        }
      }),
      { numRuns: 100 },
    );
  }, TIME);
});

describe.each(views)("$name, over other layers", (view) => {
  it("reads as its base, and a write through it changes nothing", () => {
    fc.assert(
      fc.property(stacksOf(view), ({ base, below, steps }) => {
        const { check, model: newModel } = base.contract;
        const written = stackOn(base.create(), below);
        const read = stackOn(written, [view]);
        const model = newModel();
        for (const step of steps) {
          step.run(written, model);
          check(read, model);
          // The write throws, or its own expectation fails, because the view does not do it
          try {
            step.run(read, structuredClone(model));
          } catch {
            // The next check shows that the base is the same
          }
          check(written, model);
        }
      }),
      { numRuns: 100 },
    );
  }, TIME);
});

type Call = readonly [method: string, ...args: unknown[]];

/**
 * The calls that start at one time: only writes, which keep their order, or only reads. A waiting writer goes before a
 * waiting reader, so a batch of the two has no one order. A map has other methods than a collection.
 */
const batchOf = (kind: Kind): fc.Arbitrary<readonly Call[]> => {
  const few = fc.integer({ min: 0, max: 5 });
  const letter = fc.constantFrom("a", "b");
  const some = fc.array(few, { maxLength: 4 });
  const [writes, reads]: readonly [fc.Arbitrary<Call>, fc.Arbitrary<Call>] =
    kind === "map"
      ? [
          fc.oneof(fc.tuple(fc.constantFrom("set", "setIfAbsent", "replace"), few, letter), fc.tuple(fc.constant("delete"), few)),
          fc.oneof(fc.tuple(fc.constantFrom("has", "getOrUndefined"), few), fc.tuple(fc.constantFrom("keys", "values", "entries"))),
        ]
      : [
          fc.oneof(fc.tuple(fc.constantFrom("add", "remove"), few), fc.tuple(fc.constantFrom("addAll", "removeAll", "retainAll"), some)),
          fc.oneof(fc.tuple(fc.constant("contains"), few), fc.tuple(fc.constant("toArray"))),
        ];
  return fc.oneof(fc.array(writes, { maxLength: 6 }), fc.array(reads, { maxLength: 6 }));
};

/** The value of a result to compare: the elements of an iterable, and each other value as it is. */
const plainOf = (result: any): unknown => (typeof result?.[Symbol.iterator] === "function" && typeof result !== "string" ? [...result] : result);

describe.each(locks)("$name, over other layers", (lock) => {
  it("gives the results of its base to calls that start at one time", async () => {
    const run = stacksOf(lock).chain((stack) =>
      fc.record({ stack: fc.constant(stack), batches: fc.array(batchOf(stack.base.contract.kind), { maxLength: 8 }) }),
    );
    await fc.assert(
      fc.asyncProperty(run, async ({ stack: { base, below }, batches }) => {
        const locked = stackOn(base.create(), [lock, ...below]);
        const plain = base.create() as any;
        for (const batch of batches) {
          const results = await Promise.all(batch.map(([method, ...args]) => locked[method](...args)));
          expect(results.map(plainOf)).toEqual(batch.map(([method, ...args]) => plainOf(plain[method](...args))));
          expect([...locked]).toEqual([...plain]);
        }
      }),
      { numRuns: 200 },
    );
  }, TIME);
});

/** The exported classes that hold no elements, each with its reason. */
const NOT_STRUCTURES: Readonly<Record<string, string>> = {
  Emitter: "it holds listeners",
  StorageListeners: "it holds listeners",
};

describe("the register of the laws", () => {
  // The report has each export with its type, and the check of the public API fails when the report is old
  const report = readFileSync(new URL("../../test/api/public-api.txt", import.meta.url), "utf8");
  const root = report.slice(report.indexOf("### build/index.d.ts#")).split("\n### ").filter((part) => /^(### )?build\/index\.d\.ts#/.test(part));
  const nameOf = (part: string): string => /#(\w+)/.exec(part)?.[1] ?? "";

  it("has a line for each structure that the package exports", () => {
    const names = root
      .filter((part) => /^(export )?declare class /m.test(part))
      .map(nameOf)
      .filter((name) => !(name in NOT_STRUCTURES));
    // The exact class: a TreeSet holds a TreeMap, and that is not a line for TreeMap. A plain object is a holder of one structure
    const made = structures.map(({ create }) => create()).flatMap((x) => (x.constructor === Object ? Object.values(x) : [x]));
    const classes = new Set(made.map((x) => x.constructor));
    expect(names.filter((name) => !classes.has((api as unknown as Record<string, Function>)[name]!))).toEqual([]);
    expect(names).toHaveLength(13);
  });

  it("has a line for each layer that the package exports", () => {
    const isLayer = (part: string): boolean =>
      /^export declare function [^]*\): Middleware</m.test(part) || /: typeof synchronized;/.test(part);
    const names = root.filter(isLayer).map(nameOf);
    const lines = new Set([...layers, ...views, ...locks].map(({ name }) => name));
    expect(names.filter((name) => !lines.has(name))).toEqual([]);
    expect(names).toHaveLength(28);
  });
});
