/**
 * The model-based property tests of each structure, each layer and each stack of layers (C10). The register in
 * `structures.ts` has one line for each of them. The last tests compare the register with the public API.
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as api from "../index.js";
import { layerLaw, lockLaw, structureLaw, viewLaw } from "./laws.js";
import { layers, locks, structures, views } from "./structures.js";

/** The limit of one test in milliseconds. The random sequences are long, and a loaded machine is slow. */
const TIME = 30_000;

describe.each(structures)("$name", (structure) => {
  it("follows its plain model for random operation sequences", () => structureLaw(structure), TIME);
});

describe.each(layers)("$name, between other layers", (layer) => {
  it("does not change the operations of its base", () => layerLaw(layer), TIME);
});

describe.each(views)("$name, over other layers", (view) => {
  it("reads as its base, and a write through it changes nothing", () => viewLaw(view), TIME);
});

describe.each(locks)("$name, over other layers", (lock) => {
  it("gives the results of its base to calls that start at one time", () => lockLaw(lock), TIME);
});

/** The exported classes that hold no elements, each with its reason. */
const NOT_STRUCTURES: Readonly<Record<string, string>> = {
  Emitter: "it holds listeners",
  StorageListeners: "it holds listeners",
};

describe("the register of the laws", () => {
  // The report has each export with its type, and the check of the public API fails when the report is old
  const report = readFileSync(new URL("../../test/api/public-api.txt", import.meta.url), "utf8");
  const root = report.slice(report.indexOf("\n### ")).split("\n### ").filter((part) => /^\.[:#]/.test(part));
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
