/** The texts: the items of each type of this entry. A type of texts stands for the type of any item in the law tests. */

import type { Draw } from "./form.js";

/** The edge values. Three of them are names that each object inherits, and two look like an array index. */
const EDGES: readonly string[] = ["", "a", "b", "ab", "10", "2", "__proto__", "constructor", "toString"];

const LETTERS: readonly string[] = ["a", "b", "c", "é", "\u{1F600}"];

/** This function draws a list of up to `most` values. */
export const drawMany = <T>(random: Draw, most: number, draw: (random: Draw) => T): T[] => Array.from({ length: random.int(0, most) }, () => draw(random));

/** This function tells if a value of any type is a list of texts. */
export const isTexts = (value: unknown): value is readonly string[] => Array.isArray(value) && value.every((item) => typeof item === "string");

/** The domain of the texts. A sample is an edge value or up to three letters, so two samples are frequently equal. */
export const TEXTS = {
  name: "Text",
  description: "the strings, unit by unit",
  exact: true,
  equals: (a: string, b: string): boolean => a === b,
  contains: (a: string): boolean => typeof a === "string",
  sample: (random: Draw): string => (random.chance(0.5) ? random.pick(EDGES) : drawMany(random, 3, () => random.pick(LETTERS)).join("")),
  show: (a: string): string => JSON.stringify(a),
} as const;

/** The functions on texts that the laws of a map read. The first one makes some different texts equal. */
export const TEXT_FUNCTIONS = [
  { name: "head", symbol: "head", arity: 1, apply: (a: string): string => a.slice(0, 1) },
  { name: "mark", symbol: "mark", arity: 1, apply: (a: string): string => `${a}!` },
  { name: "double", symbol: "double", arity: 1, apply: (a: string): string => a + a },
] as const;
