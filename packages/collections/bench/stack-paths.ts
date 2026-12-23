import type { Random } from "@mark1russell7/rigor-generators";

/** The size of a generated stack of `stackPaths`. */
export interface StackShape {
  /** The copies of the program. Each copy has its own chain of parts. */
  readonly copies: number;
  /** The channels that send the message. Each channel has its own chain of parts. */
  readonly channels: number;
  /** The sources of the events. Each source has its own chain of parts. */
  readonly sources: number;
}

/**
 * This function gives the path sets of a generated stack, as the indices of its parts, and the count of the parts.
 * Thus the probes of the rungs of `pathSetReliability` use the form of a real stack, not random sets.
 *
 * - A path set is one copy, one channel and one source, so the count of the path sets is `copies * channels * sources`.
 * - Each path set has the 4 parts that each path needs: a country, a region, a power grid and a person.
 * - Each copy, channel and source has a chain of 3 to 6 parts of its own.
 * - Each chain also needs one part of a shared pool: a provider of 6 for a copy or a channel, and one DNS provider of
 *   8, one CA of 5 and one CDN of 3 for a source. The pools give the shared parts of different chains.
 */
export function stackPaths(shape: StackShape, r: Random): { readonly paths: number[][]; readonly parts: number } {
  let parts = 0;
  const make = (count: number): number[] => Array.from({ length: count }, () => parts++);
  const base = make(4);
  const providers = make(6);
  const dns = make(8);
  const cas = make(5);
  const cdns = make(3);
  const chain = (pools: readonly (readonly number[])[]): number[] => [...make(r.int(3, 6)), ...pools.map((pool) => r.pick(pool))];
  const copies = Array.from({ length: shape.copies }, () => chain([providers]));
  const channels = Array.from({ length: shape.channels }, () => chain([providers]));
  const sources = Array.from({ length: shape.sources }, () => chain([dns, cas, cdns]));
  const paths: number[][] = [];
  for (const copy of copies) for (const channel of channels) for (const source of sources) paths.push([...base, ...copy, ...channel, ...source]);
  return { paths, parts };
}
