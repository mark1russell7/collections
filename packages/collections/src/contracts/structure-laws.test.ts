/**
 * The laws of each type of the entry `/structure`, over random values. Each claimed law holds, and the same law fails
 * for a wrong operation. Thus a law that cannot fail is not a proof here.
 */

import * as fc from "fast-check";
import { describe, expect, expectTypeOf, it } from "vitest";
import { TYPES } from "../structure/index.js";
import { type AnyStructure, type AnyType, DOMAIN_LAWS, holdsAt, LAWS, structuresOf } from "./structure-laws.js";

const types = TYPES as unknown as readonly AnyType[];

/** The same seed each run, so that each run tests the same cases. */
const OPTIONS = { seed: 20261229, numRuns: 300 };

const property = (law: (typeof LAWS)[string], structure: AnyStructure) => fc.property(fc.nat(), (seed) => holdsAt(law, structure, seed));

const test = (name: string, law: (typeof LAWS)[string], structure: AnyStructure): void => {
  it(name, async () => {
    await fc.assert(property(law, structure), OPTIONS);
  });
  it(`${name}: a wrong operation fails`, async () => {
    await expect(fc.assert(property(law, law.fault(structure)), OPTIONS)).rejects.toThrow("Property failed");
  });
};

describe.each(types.map((type) => [type.name, type] as const))("the type %s", (_name, type) => {
  const domain = { name: "domain", carrier: type.domain } as AnyStructure;
  for (const [name, law] of Object.entries(DOMAIN_LAWS)) test(`domain: ${name}`, law, domain);

  for (const structure of structuresOf(type)) {
    for (const name of Object.keys(structure.claims)) test(`${structure.name}: ${name}`, LAWS[name]!, structure);

    for (const { law, arguments: values } of structure.refuted ?? []) {
      it(`${structure.name}: the refutation of ${law} breaks the law`, () => {
        expect(structure.claims[law]).toBeUndefined();
        expect(LAWS[law]!.holds(structure, values)).toBe(false);
      });
    }
  }

  it("has a codec and a structure on its domain, and each type has its own name", () => {
    expect(type.codecs.some(({ carrier }) => carrier === type.domain)).toBe(true);
    expect(type.structures.some(({ carrier }) => carrier === type.domain)).toBe(true);
    expect(types.filter(({ name }) => name === type.name)).toHaveLength(1);
  });
});

/** This function gives the path of each empty text in the data. An empty name, symbol or note tells a reader nothing. */
const emptyTexts = (value: unknown, path: string): readonly string[] => {
  if (value === "") return [path];
  if (typeof value !== "object" || value === null) return [];
  const skipped = new Set(["foreign", "arguments", "value"]);
  return Object.entries(value).flatMap(([key, inner]) => (skipped.has(key) ? [] : emptyTexts(inner, `${path}/${key}`)));
};

it("each name, symbol, description and note of the data has a text", () => {
  expect(emptyTexts(TYPES, "TYPES")).toEqual([]);
  expect(emptyTexts([{ name: "" }], "TYPES")).toEqual(["TYPES/0/name"]);
});

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

it("each encoder gives a value of JSON by its type", () => {
  type Encoded = ReturnType<(typeof TYPES)[number]["codecs"][number]["encode"]["apply"]>;
  expectTypeOf<Encoded>().toExtend<Json>();
});
