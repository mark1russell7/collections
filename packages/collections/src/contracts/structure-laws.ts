/**
 * One wrong operation for each law of the entry `/structure`. The laws come from `@mark1russell7/structures`, and its
 * `checkClaims` tests them. A test plants the fault of each claimed law, and the law must then fail.
 */

import { random } from "@mark1russell7/rigor-generators";
import { type AnyStructure, type Carrier, checkClaims, type DomainLaw, type LawName, type LawReport, type RunOptions, type TypeForm } from "@mark1russell7/structures/catalog";
import { expect, it } from "vitest";

type Domain = Carrier<any>;
type Apply = (...values: any[]) => unknown;

/** The view of a structure that a fault reads: the fields of each level. The fields of its own level are present. */
interface Fields {
  readonly carrier: Domain;
  readonly identity: { readonly value: unknown };
  readonly target: Fields;
  readonly meet: Fields;
  readonly join: Fields;
}

type OperationField = "op" | "leq" | "encode" | "decode" | "map" | "of" | "flatMap";

/** This function gives the structure with one wrong operation. */
type Fault = (structure: Fields) => object;

const changed = (structure: Fields, field: OperationField, change: (apply: Apply) => Apply): Fields => {
  const operation = (structure as unknown as Record<OperationField, { readonly apply: Apply }>)[field];
  return { ...structure, [field]: { ...operation, apply: change(operation.apply) } };
};

/** This function gives a member that is not equal to `value`. */
const otherThan = (domain: Domain, value: unknown): unknown => {
  const source = random("another member");
  for (;;) {
    const member: unknown = domain.sample(source);
    if (!domain.equals(member, value)) return member;
  }
};

const constant = (value: unknown) => (): Apply => () => value;

/** This function is a wrong operation: it gives the first value when the text of it comes first. */
const skips =
  ({ carrier }: Fields) =>
  (apply: Apply): Apply =>
  (a, b) =>
    carrier.show(a) < carrier.show(b) ? a : apply(a, b);

const wrongIdentity: Fault = (s) => ({ ...s, identity: { ...s.identity, value: otherThan(s.carrier, s.identity.value) } });
const wrongUnit: Fault = (s) => changed(s, "of", (of) => (a) => of(`${a as string}!`));
const mapsTwice: Fault = (s) => changed(s, "map", (map) => (c, f) => map(map(c, f), f));

const isOdd = (domain: Domain, value: unknown): boolean => domain.show(value).length % 2 === 1;

/** The fault of each law that a structure of this package claims. */
export const FAULTS: Readonly<Partial<Record<LawName, Fault>>> = {
  closed: (s) => changed(s, "op", constant(undefined)),
  associative: (s) => changed(s, "op", skips(s)),
  commutative: (s) => changed(s, "op", () => (a) => a),
  idempotent: (s) => changed(s, "op", () => (a) => otherThan(s.carrier, a)),
  leftIdentity: wrongIdentity,
  rightIdentity: wrongIdentity,
  reflexive: (s) => changed(s, "leq", constant(false)),
  antisymmetric: (s) => changed(s, "leq", constant(true)),
  transitive: (s) => changed(s, "leq", (leq) => (a, b) => leq(a, b) === true || leq(b, a) === true),
  meetAgrees: (s) => ({ ...s, meet: s.join }),
  joinAgrees: (s) => ({ ...s, join: s.meet }),
  meetAbsorbs: (s) => ({ ...s, meet: s.join }),
  joinAbsorbs: (s) => ({ ...s, join: s.meet }),
  distributive: (s) => ({ ...s, meet: changed(s.meet, "op", skips(s)) }),
  encodesToJson: (s) => changed(s, "encode", constant(undefined)),
  decodesBack: (s) => changed(s, "decode", constant({ tag: "ok", value: s.carrier.sample(random(1)) })),
  refusesForeign: (s) => changed(s, "decode", () => (json) => ({ tag: "ok", value: json })),
  mapClosed: (s) => changed(s, "map", constant(undefined)),
  keepsOperations: (s) => changed(s, "map", (map) => (a) => (isOdd(s.carrier, a) ? s.target.identity.value : map(a))),
  keepsIdentities: (s) => changed(s, "map", constant(otherThan(s.target.carrier, s.target.identity.value))),
  injective: (s) => changed(s, "map", constant(s.target.identity.value)),
  mapIdentity: (s) => changed(s, "map", (map) => (c, f) => map(c, (a: unknown) => `${f(a) as string}!`)),
  mapComposition: mapsTwice,
  unitLeft: wrongUnit,
  unitRight: wrongUnit,
  flatMapAssociative: (s) => changed(s, "flatMap", (flatMap) => (c, k) => (flatMap(c, k) as readonly unknown[]).toReversed()),
  mapAgrees: mapsTwice,
};

/** This function gives a structure with the fault of one law. */
export const withFault = (structure: AnyStructure, law: LawName): AnyStructure => {
  const fault = FAULTS[law];
  if (fault === undefined) throw new RangeError(`the law ${law} has no fault`);
  return fault(structure as unknown as Fields) as AnyStructure;
};

const DOMAIN_FAULTS: Readonly<Record<DomainLaw, Partial<Domain>>> = {
  sampleIsMember: { contains: () => false },
  equalsItself: { equals: () => false },
  showAgrees: { show: () => "" },
};

/** This function gives a type with the fault of one law of its domain. Its codecs and structures have the new domain. */
export const withDomainFault = (type: TypeForm<any>, law: DomainLaw): TypeForm<any> => {
  const domain: Domain = { ...type.domain, ...DOMAIN_FAULTS[law] };
  const over = <S extends { readonly carrier: Domain }>(structure: S): S => ({ ...structure, carrier: domain });
  return { ...type, domain, codecs: type.codecs.map(over), structures: type.structures.map(over), maps: [] };
};

/** This function gives the laws that fail in one structure. A failure in a part of it does not count. */
export const failuresOf = (reports: readonly LawReport<string>[], path: string): readonly string[] =>
  reports.filter((report) => report.path === path && report.failure !== null).map(({ law }) => law);

/** This function gives the laws that a structure claims. The claims of its parts are not in the list. */
export const claimsOf = (structure: AnyStructure): readonly LawName[] => Object.keys(structure.claims) as LawName[];

/** This function makes one test for each claimed law of a structure. The law holds, and it fails for a wrong operation. */
export const testClaims = (structure: AnyStructure, options: RunOptions): void => {
  it.each(claimsOf(structure))(`${structure.name}: %s holds, and a wrong operation breaks it`, (law) => {
    expect(failuresOf(checkClaims(structure, options), structure.name)).not.toContain(law);
    expect(failuresOf(checkClaims(withFault(structure, law), options), structure.name)).toContain(law);
  });
};
