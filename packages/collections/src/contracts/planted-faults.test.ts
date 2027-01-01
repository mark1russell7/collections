/**
 * The gate of the laws themselves. A law that no fault can break proves nothing. So each test here plants a fault in one
 * subject and starts the laws of that subject. The laws must fail. When a class gets a public method with no law, or when
 * somebody removes a law, a test here names the method.
 *
 * The faults:
 * - A class: each public method does nothing or loses its result, one method at a time.
 * - A layer: a write does not go to the base, and a read loses its result, on each kind of base.
 * - A view: a write goes through to the base, and a read loses its result.
 * - A lock: a call loses its result, and a call starts late.
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { methodsOfClasses, plantFault, withFaultyLayer, type LayerFault } from "./faults.js";
import { layerLaw, lockLaw, structureLaw, viewLaw, type LawRun } from "./laws.js";
import { layers, locks, structures, views, type Kind, type Layer, type Structure } from "./structures.js";

/** The limit of one test in milliseconds. */
const TIME = 60_000;

/** One seed for each run, so the result of a fault is the same each time. A fault needs no short example. */
const RUN: LawRun = { seed: 1229, endOnFailure: true };

const classes = methodsOfClasses(readFileSync(new URL("../../test/api/public-api.txt", import.meta.url), "utf8"));

/** The structure of a line. A plain object is a holder of one structure. */
const subjectOf = ({ create }: Structure): object => {
  const made = create();
  return made.constructor === Object ? (Object.values(made)[0] as object) : made;
};

/** The lines of the register, by the prototype of their structure. A class with two interfaces has two lines. */
const lines = Map.groupBy(structures, (line): object => Object.getPrototypeOf(subjectOf(line)));

/** This function tells if a structure breaks one of the laws of its lines. */
async function breaksLaw(own: readonly Structure[]): Promise<boolean> {
  try {
    for (const line of own) await structureLaw(line, RUN);
    return false;
  } catch {
    return true;
  }
}

describe.each([...lines].map(([prototype, own]) => ({ name: prototype.constructor.name, prototype, own })))("$name", ({ name, prototype, own }) => {
  it("follows its laws with no fault", async () => {
    for (const line of own) await structureLaw(line, RUN);
  }, TIME);

  it("breaks a law with a fault in any one of its public methods", async () => {
    const methods = classes.get(name) ?? [];
    expect(methods.length).toBeGreaterThan(9);
    const missed: string[] = [];
    for (const method of methods) {
      const putBack = plantFault(prototype, method);
      try {
        if (!(await breaksLaw(own))) missed.push(method.name);
      } finally {
        putBack();
      }
    }
    expect(missed, "the methods with no law").toEqual([]);
  }, TIME);
});

/** Each layer of a list, one time for each kind of its base. */
const onEachKind = (list: readonly Layer[]): { name: string; kind: Kind; layer: Layer }[] =>
  list.flatMap((layer) => layer.kinds.map((kind) => ({ name: layer.name, kind, layer: { ...layer, kinds: [kind] } })));

/** A write that each base of a kind has. */
const writeOf = (kind: Kind): string => (kind === "map" ? "set" : "add");
/** A read that each base of a kind has. */
const readOf = (kind: Kind): string => (kind === "map" ? "getOrUndefined" : "contains");

const noEffect: LayerFault = () => () => true;
const lostResult: LayerFault =
  (layered, _base, method) =>
  (...args: unknown[]) =>
    void layered[method](...args);
const goesThrough: LayerFault =
  (_layered, base, method) =>
  (...args: unknown[]) =>
    base[method](...args);
const lostPromise: LayerFault =
  (layered, _base, method) =>
  async (...args: unknown[]) =>
    void (await layered[method](...args));
const startsLate: LayerFault =
  (layered, _base, method) =>
  async (...args: unknown[]) => {
    for (let turn = 0; turn < 20; turn++) await Promise.resolve();
    return layered[method](...args);
  };

const planted = (layer: Layer, method: string, fault: LayerFault): Layer => ({ ...layer, make: withFaultyLayer(layer.make, method, fault) });

/** The laws of the layers, with the fault of a write and the fault of a read that each of them must find. */
const LAWS = [
  { name: "a layer", list: layers, write: noEffect, read: lostResult },
  { name: "a view", list: views, write: goesThrough, read: lostResult },
  { name: "a lock", list: locks, write: startsLate, read: lostPromise },
] as const;

/**
 * This function starts the law of a row on a layer. The rows hold no law, because the gate of the awaits cannot find the
 * callers of a function in a table.
 */
function follows(name: (typeof LAWS)[number]["name"], layer: Layer): Promise<void> {
  switch (name) {
    case "a layer":
      return layerLaw(layer, RUN);
    case "a view":
      return viewLaw(layer, RUN);
    case "a lock":
      return lockLaw(layer, RUN);
  }
}

describe.each(LAWS)("the law of $name", ({ name, list, write, read }) => {
  it.each(onEachKind(list))("finds a fault of $name on a $kind", async ({ kind, layer }) => {
    // The control: with a wrapper that changes nothing, the layer follows the law
    const same: LayerFault = (layered, _base, method) => layered[method].bind(layered);
    await follows(name, planted(layer, writeOf(kind), same));
    await expect(follows(name, planted(layer, writeOf(kind), write)), "a fault of the write").rejects.toThrow("Property failed");
    await expect(follows(name, planted(layer, readOf(kind), read)), "a fault of the read").rejects.toThrow("Property failed");
  }, TIME);
});
