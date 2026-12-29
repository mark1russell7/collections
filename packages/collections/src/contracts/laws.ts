/**
 * The laws of the register as functions: one for a structure, a layer, a view and a lock. Each law is a property test on
 * `fast-check`. It rejects when the subject breaks it. `structures.test.ts` starts each law on each line of the register, and
 * `planted-faults.test.ts` starts the same laws on subjects with one planted fault.
 */

import * as fc from "fast-check";
import { expect } from "vitest";
import { compose } from "../core/middleware.js";
import { runModel, runModelAsync, type Step } from "./model.js";
import { layers, structures, type Kind, type Layer, type Structure } from "./structures.js";

/** The parameters of a run that a caller can change, for example the seed. */
export type LawRun = Pick<fc.Parameters<any>, "seed" | "numRuns" | "endOnFailure">;

/** The law of a structure: it follows its plain model for random operation sequences. */
export async function structureLaw({ create, contract, own }: Structure, run: LawRun = {}): Promise<void> {
  const check = (sut: any, model: any): void => {
    contract.check(sut, model);
    own.check?.(sut, model);
  };
  const steps = own.steps === undefined ? contract.steps : fc.oneof({ weight: 5, arbitrary: contract.steps }, { weight: 1, arbitrary: own.steps });
  const options = { create: () => ({ sut: create() as any, model: contract.model() }), check, maxSteps: 150, parameters: run };
  if (contract.kind === "async queue") await runModelAsync({ ...options, steps });
  else await runModel({ ...options, steps: steps as fc.Arbitrary<Step<any, any>> });
}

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

/** The law of a layer: between other layers, it does not change the operations of its base. */
export async function layerLaw(layer: Layer, run: LawRun = {}): Promise<void> {
  await fc.assert(
    fc.property(stacksOf(layer), ({ base, below, above, steps }) => {
      const { check, model: newModel } = base.contract;
      const sut = stackOn(base.create(), [...above, layer, ...below]);
      const model = newModel();
      for (const step of steps) {
        step.run(sut, model);
        check(sut, model);
      }
    }),
    { numRuns: 100, ...run },
  );
}

/** The law of a view: over other layers, it reads as its base, and a write through it changes nothing. */
export async function viewLaw(view: Layer, run: LawRun = {}): Promise<void> {
  await fc.assert(
    fc.property(stacksOf(view), ({ base, below, steps }) => {
      const { check, model: newModel } = base.contract;
      const written = stackOn(base.create(), below);
      const read = stackOn(written, [view]);
      const model = newModel();
      for (const step of steps) {
        // The write throws, or its own expectation fails, because the view does not do it. It comes before the same step
        // on the base: a second `add` of an element changes no set, so a write that goes through is not visible after it.
        try {
          step.run(read, structuredClone(model));
        } catch {
          // The next check shows that the base is the same
        }
        check(written, model);
        step.run(written, model);
        check(read, model);
      }
    }),
    { numRuns: 100, ...run },
  );
}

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

/** The law of a lock: over other layers, it gives the results of its base to calls that start at one time. */
export async function lockLaw(lock: Layer, run: LawRun = {}): Promise<void> {
  const locked = stacksOf(lock).chain((stack) =>
    fc.record({ stack: fc.constant(stack), batches: fc.array(batchOf(stack.base.contract.kind), { maxLength: 8 }) }),
  );
  await fc.assert(
    fc.asyncProperty(locked, async ({ stack: { base, below }, batches }) => {
      const sut = stackOn(base.create(), [lock, ...below]);
      const plain = base.create() as any;
      for (const batch of batches) {
        const results = await Promise.all(batch.map(([method, ...args]) => sut[method](...args)));
        expect(results.map(plainOf)).toEqual(batch.map(([method, ...args]) => plainOf(plain[method](...args))));
        expect([...sut]).toEqual([...plain]);
      }
    }),
    { numRuns: 200, ...run },
  );
}
