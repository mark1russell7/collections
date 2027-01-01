/**
 * The laws of each type of the entry `/structure`, over random values. `checkPackage` of `@mark1russell7/structures` checks
 * the form of the data, each refutation, and each claimed law with `checkClaims`. The same law fails for a wrong
 * operation. Thus a law that cannot fail is not a proof here.
 */

import type { Lattice as CommonLattice, Monoid as CommonMonoid, Semigroup as CommonSemigroup } from "@mark1russell7/structures";
import { type AnyStructure, checkPackage, type DomainLaw, partsOf, type TypeForm } from "@mark1russell7/structures/catalog";
import { describe, expect, expectTypeOf, it } from "vitest";
import manifest from "../../package.json" with { type: "json" };
import * as entry from "../structure/index.js";
import { claimsOf, failuresOf, testClaims, withDomainFault } from "./structure-laws.js";

/** The same seed each run, so that each run tests the same cases. */
const OPTIONS = { seed: 20261229, samples: 300 };

const types: readonly TypeForm<any>[] = entry.TYPES;
const structuresOf = ({ codecs, structures, maps }: TypeForm<any>): readonly AnyStructure[] => [...codecs, ...structures, ...maps];
const withParts = (structure: AnyStructure): readonly AnyStructure[] => [structure, ...partsOf(structure).flatMap(([, part]) => withParts(part))];

describe("the entry `/structure`", () => {
  it("has the form of a type library, and each claimed law of each type holds", () => {
    const { problems, reports } = checkPackage(manifest, entry, OPTIONS);
    const claims = types.flatMap(structuresOf).flatMap(withParts).flatMap(claimsOf);
    expect(problems).toEqual([]);
    expect(claims.length).toBeGreaterThan(100);
    expect(reports).toHaveLength(claims.length + 3 * types.length);
  });

  it("gives each type its own name", () => {
    expect(new Set(types.map(({ name }) => name)).size).toBe(types.length);
  });
});

describe.each(types.map((type) => [type.name, type] as const))("the laws of the type %s", (_name, type) => {
  it.each<DomainLaw>(["sampleIsMember", "equalsItself", "showAgrees"])("domain: a wrong domain breaks %s", (law) => {
    const { reports } = checkPackage(manifest, { TYPES: [withDomainFault(type, law)] }, OPTIONS);
    expect(failuresOf(reports, `${type.name}/domain`)).toContain(law);
  });

  for (const structure of structuresOf(type).flatMap(withParts)) testClaims(structure, OPTIONS);
});

/** This function gives the path of each empty text in the data. An empty name, symbol or note tells a reader nothing. */
const emptyTexts = (value: unknown, path: string): readonly string[] => {
  if (value === "") return [path];
  if (typeof value !== "object" || value === null) return [];
  const skipped = new Set(["foreign", "arguments", "value"]);
  return Object.entries(value).flatMap(([key, inner]) => (skipped.has(key) ? [] : emptyTexts(inner, `${path}/${key}`)));
};

it("each name, symbol, description and note of the data has a text", () => {
  expect(emptyTexts(entry.TYPES, "TYPES")).toEqual([]);
  expect(emptyTexts([{ name: "" }], "TYPES")).toEqual(["TYPES/0/name"]);
});

it("the plain records are the common form", () => {
  expectTypeOf<entry.Semigroup<string>>().toEqualTypeOf<CommonSemigroup<string>>();
  expectTypeOf<entry.Monoid<string>>().toEqualTypeOf<CommonMonoid<string>>();
  expectTypeOf<entry.Lattice<string>>().toEqualTypeOf<CommonLattice<string>>();
});
