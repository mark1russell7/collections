/**
 * The laws of the entry `/structure`, for the tests. Each law has its check over drawn values, and one wrong operation
 * that breaks it. The definitions agree with `@mark1russell7/structures`. That package is not on npm, so no test here starts
 * its `checkClaims`.
 */

import { type Random, random } from "@mark1russell7/rigor-generators";

interface Domain {
  readonly equals: (a: unknown, b: unknown) => boolean;
  readonly contains: (a: unknown) => boolean;
  readonly sample: (random: Random) => unknown;
  readonly show: (a: unknown) => string;
}

type Apply = (...values: unknown[]) => unknown;

interface Operation {
  readonly name: string;
  readonly apply: Apply;
}

/** A structure of any level. The fields of its level are present. */
export interface AnyStructure {
  readonly level: string;
  readonly name: string;
  readonly carrier: Domain;
  readonly claims: Readonly<Record<string, boolean>>;
  readonly refuted?: readonly { readonly law: string; readonly arguments: readonly unknown[] }[];
  readonly op: Operation;
  readonly identity: { readonly value: unknown };
  readonly leq: Operation;
  readonly meet: AnyStructure;
  readonly join: AnyStructure;
  readonly encode: Operation;
  readonly decode: Operation;
  readonly foreign: readonly unknown[];
  readonly source: AnyStructure;
  readonly target: AnyStructure;
  readonly map: Operation;
  readonly back: Operation;
  readonly element: Domain;
  readonly functions: readonly Operation[];
  readonly arrows: readonly Operation[];
  readonly of: Operation;
  readonly flatMap: Operation;
}

/** One type of the list `TYPES`. */
export interface AnyType {
  readonly name: string;
  readonly domain: Domain;
  readonly codecs: readonly AnyStructure[];
  readonly structures: readonly AnyStructure[];
  readonly maps: readonly AnyStructure[];
}

interface Law {
  /** This function draws the arguments of one case. */
  readonly draw: (structure: AnyStructure, random: Random) => readonly unknown[];
  /** This function tells if the law holds for one case. */
  readonly holds: (structure: AnyStructure, values: readonly any[]) => boolean;
  /** This function gives the structure with one wrong operation. The law then fails. */
  readonly fault: (structure: AnyStructure) => AnyStructure;
}

const values =
  (count: number): Law["draw"] =>
  ({ carrier }, random) =>
    Array.from({ length: count }, () => carrier.sample(random));

/** This function gives a member that is not equal to `value`. */
const otherThan = (domain: Domain, value: unknown): unknown => {
  const source = random("another member");
  for (;;) {
    const member = domain.sample(source);
    if (domain.show(member) !== domain.show(value)) return member;
  }
};

const changed = <F extends keyof AnyStructure>(structure: AnyStructure, field: F, change: (apply: Apply) => Apply): AnyStructure => {
  const operation = structure[field] as Operation;
  return { ...structure, [field]: { ...operation, apply: change(operation.apply) } };
};

const sameAs = ({ carrier }: AnyStructure, a: unknown, b: unknown): boolean => carrier.equals(a, b);

/** This function is a wrong operation: it gives the first value when the text of it comes first. */
const skips =
  ({ carrier }: AnyStructure) =>
  (apply: Apply): Apply =>
  (a, b) =>
    carrier.show(a) < carrier.show(b) ? a : apply(a, b);

const constant = (value: unknown) => (): Apply => () => value;

const wrongIdentity = (structure: AnyStructure): AnyStructure => ({
  ...structure,
  identity: { ...structure.identity, value: otherThan(structure.carrier, structure.identity.value) },
});

const isOdd = (domain: Domain, value: unknown): boolean => domain.show(value).length % 2 === 1;

const drawFunctions =
  (field: "functions" | "arrows", count: number, from: "carrier" | "element" = "carrier"): Law["draw"] =>
  (structure, random) => [structure[from].sample(random), ...Array.from({ length: count }, () => random.pick(structure[field]).apply)];

const isJson = (value: unknown): boolean => {
  const text = JSON.stringify(value) as string | undefined;
  return text !== undefined && JSON.stringify(JSON.parse(text)) === text;
};

/** Each law by its name. */
export const LAWS: Readonly<Record<string, Law>> = {
  closed: {
    draw: values(2),
    holds: (s, [a, b]) => s.carrier.contains(s.op.apply(a, b)),
    fault: (s) => changed(s, "op", constant(undefined)),
  },
  associative: {
    draw: values(3),
    holds: (s, [a, b, c]) => sameAs(s, s.op.apply(s.op.apply(a, b), c), s.op.apply(a, s.op.apply(b, c))),
    fault: (s) => changed(s, "op", skips(s)),
  },
  commutative: {
    draw: values(2),
    holds: (s, [a, b]) => sameAs(s, s.op.apply(a, b), s.op.apply(b, a)),
    fault: (s) => changed(s, "op", () => (a) => a),
  },
  idempotent: {
    draw: values(1),
    holds: (s, [a]) => sameAs(s, s.op.apply(a, a), a),
    fault: (s) => changed(s, "op", () => (a) => otherThan(s.carrier, a)),
  },
  leftIdentity: {
    draw: values(1),
    holds: (s, [a]) => sameAs(s, s.op.apply(s.identity.value, a), a),
    fault: wrongIdentity,
  },
  rightIdentity: {
    draw: values(1),
    holds: (s, [a]) => sameAs(s, s.op.apply(a, s.identity.value), a),
    fault: wrongIdentity,
  },
  reflexive: { draw: values(1), holds: (s, [a]) => s.leq.apply(a, a) === true, fault: (s) => changed(s, "leq", constant(false)) },
  antisymmetric: {
    draw: values(2),
    holds: (s, [a, b]) => !(s.leq.apply(a, b) === true && s.leq.apply(b, a) === true) || sameAs(s, a, b),
    fault: (s) => changed(s, "leq", constant(true)),
  },
  transitive: {
    draw: values(3),
    holds: (s, [a, b, c]) => !(s.leq.apply(a, b) === true && s.leq.apply(b, c) === true) || s.leq.apply(a, c) === true,
    fault: (s) => changed(s, "leq", (leq) => (a, b) => leq(a, b) === true || leq(b, a) === true),
  },
  meetAgrees: {
    draw: values(2),
    holds: (s, [a, b]) => sameAs(s, s.meet.op.apply(a, b), a) === s.leq.apply(a, b),
    fault: (s) => ({ ...s, meet: s.join }),
  },
  joinAgrees: {
    draw: values(2),
    holds: (s, [a, b]) => sameAs(s, s.join.op.apply(a, b), b) === s.leq.apply(a, b),
    fault: (s) => ({ ...s, join: s.meet }),
  },
  meetAbsorbs: {
    draw: values(2),
    holds: (s, [a, b]) => sameAs(s, s.meet.op.apply(a, s.join.op.apply(a, b)), a),
    fault: (s) => ({ ...s, meet: s.join }),
  },
  joinAbsorbs: {
    draw: values(2),
    holds: (s, [a, b]) => sameAs(s, s.join.op.apply(a, s.meet.op.apply(a, b)), a),
    fault: (s) => ({ ...s, join: s.meet }),
  },
  distributive: {
    draw: values(3),
    holds: (s, [a, b, c]) => sameAs(s, s.meet.op.apply(a, s.join.op.apply(b, c)), s.join.op.apply(s.meet.op.apply(a, b), s.meet.op.apply(a, c))),
    fault: (s) => ({ ...s, meet: changed(s.meet, "op", skips(s)) }),
  },
  encodesToJson: { draw: values(1), holds: (s, [a]) => isJson(s.encode.apply(a)), fault: (s) => changed(s, "encode", constant(undefined)) },
  decodesBack: {
    draw: values(1),
    holds: (s, [a]) => {
      const back = s.decode.apply(JSON.parse(JSON.stringify(s.encode.apply(a)))) as { tag: string; value: unknown };
      return back.tag === "ok" && sameAs(s, back.value, a);
    },
    fault: (s) => changed(s, "decode", constant({ tag: "ok", value: s.carrier.sample(random(1)) })),
  },
  refusesForeign: {
    draw: ({ foreign }, random) => [random.pick(foreign)],
    holds: (s, [json]) => (s.decode.apply(json) as { tag: string }).tag === "err",
    fault: (s) => changed(s, "decode", () => (json) => ({ tag: "ok", value: json })),
  },
  mapClosed: { draw: values(1), holds: (s, [a]) => s.target.carrier.contains(s.map.apply(a)), fault: (s) => changed(s, "map", constant(undefined)) },
  keepsOperations: {
    draw: values(2),
    holds: (s, [a, b]) => s.target.carrier.equals(s.map.apply(s.source.op.apply(a, b)), s.target.op.apply(s.map.apply(a), s.map.apply(b))),
    fault: (s) => changed(s, "map", (map) => (a) => (isOdd(s.carrier, a) ? s.target.identity.value : map(a))),
  },
  keepsIdentities: {
    draw: () => [],
    holds: (s) => s.target.carrier.equals(s.map.apply(s.source.identity.value), s.target.identity.value),
    fault: (s) => changed(s, "map", () => () => otherThan(s.target.carrier, s.target.identity.value)),
  },
  injective: {
    draw: values(1),
    holds: (s, [a]) => {
      const back = s.back.apply(s.map.apply(a));
      return back !== undefined && sameAs(s, back, a);
    },
    fault: (s) => changed(s, "map", () => () => s.target.identity.value),
  },
  mapIdentity: {
    draw: values(1),
    holds: (s, [c]) => sameAs(s, s.map.apply(c, (a: unknown) => a), c),
    fault: (s) => changed(s, "map", (map) => (c, f) => map(c, (a: string) => `${(f as Apply)(a) as string}!`)),
  },
  mapComposition: {
    draw: drawFunctions("functions", 2),
    holds: (s, [c, f, g]) => sameAs(s, s.map.apply(s.map.apply(c, f), g), s.map.apply(c, (a: unknown) => g(f(a)))),
    fault: (s) => changed(s, "map", (map) => (c, f) => map(map(c, f), f)),
  },
  unitLeft: {
    draw: drawFunctions("arrows", 1, "element"),
    holds: (s, [a, k]) => sameAs(s, s.flatMap.apply(s.of.apply(a), k), k(a)),
    fault: (s) => changed(s, "of", (of) => (a) => of(`${a as string}!`)),
  },
  unitRight: {
    draw: values(1),
    holds: (s, [c]) => sameAs(s, s.flatMap.apply(c, s.of.apply), c),
    fault: (s) => changed(s, "of", (of) => (a) => of(`${a as string}!`)),
  },
  flatMapAssociative: {
    draw: drawFunctions("arrows", 2),
    holds: (s, [c, k, l]) => sameAs(s, s.flatMap.apply(s.flatMap.apply(c, k), l), s.flatMap.apply(c, (a: unknown) => s.flatMap.apply(k(a), l))),
    fault: (s) => changed(s, "flatMap", (flatMap) => (c, k) => (flatMap(c, k) as readonly unknown[]).toReversed()),
  },
  mapAgrees: {
    draw: drawFunctions("functions", 1),
    holds: (s, [c, f]) => sameAs(s, s.map.apply(c, f), s.flatMap.apply(c, (a: unknown) => s.of.apply(f(a)))),
    fault: (s) => changed(s, "map", (map) => (c, f) => map(map(c, f), f)),
  },
};

/** The laws of a domain. The structure of each one is the domain itself, in the field `carrier`. */
export const DOMAIN_LAWS: Readonly<Record<string, Law>> = {
  sampleIsMember: {
    draw: values(1),
    holds: (s, [a]) => s.carrier.contains(a),
    fault: (s) => ({ ...s, carrier: { ...s.carrier, sample: () => undefined } }),
  },
  equalsItself: {
    draw: values(1),
    holds: (s, [a]) => sameAs(s, a, a),
    fault: (s) => ({ ...s, carrier: { ...s.carrier, equals: () => false } }),
  },
  showAgrees: {
    draw: values(2),
    holds: (s, [a, b]) => sameAs(s, a, b) === (s.carrier.show(a) === s.carrier.show(b)),
    fault: (s) => ({ ...s, carrier: { ...s.carrier, show: () => "" } }),
  },
};

/** This function gives a structure and each part of it that has laws of its own. */
export const withParts = (structure: AnyStructure): readonly AnyStructure[] =>
  structure.level === "lattice" ? [structure, structure.meet, structure.join] : [structure];

/** This function gives each structure of a type, with its parts. */
export const structuresOf = (type: AnyType): readonly AnyStructure[] => [...type.codecs, ...type.structures, ...type.maps].flatMap(withParts);

/** This function tells if a law holds for the case that a seed draws. An operation that throws breaks the law. */
export const holdsAt = (law: Law, structure: AnyStructure, seed: number): boolean => {
  try {
    return law.holds(structure, law.draw(structure, random(seed)));
  } catch {
    return false;
  }
};
