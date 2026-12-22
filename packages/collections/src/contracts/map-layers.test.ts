/**
 * The MapLike contract over the layers (C10): a layer that does not reach its limit does not change the operations of
 * its base. Each layer follows the same steps as the structures.
 */

import { describe, it } from "vitest";
import { boundedMap } from "../behaviors/bounded.js";
import { eventedMap } from "../behaviors/evented.js";
import { lruMap } from "../behaviors/lru.js";
import { ttlMap } from "../behaviors/ttl.js";
import type { Middleware } from "../core/middleware.js";
import { hashMap } from "../impl/hash-map.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import { treeMap } from "../impl/tree-map.js";
import type { MapLike } from "../interfaces/map.js";
import { checkEntries, mapSteps } from "./map-steps.js";
import { runModel } from "./model.js";

type S = MapLike<number, string>;
type Disposable = S & { readonly dispose?: () => void };

const LIMIT = 100_000;

const layers: [string, () => Middleware<S, S>][] = [
  ["boundedMap", () => boundedMap<number, string>({ capacity: LIMIT })],
  ["boundedMap with drop-oldest", () => boundedMap<number, string>({ capacity: LIMIT, policy: "drop-oldest" })],
  ["eventedMap", () => eventedMap<number, string>() as Middleware<S, S>],
  ["lruMap", () => lruMap<number, string>({ capacity: LIMIT }) as Middleware<S, S>],
  ["ttlMap", () => ttlMap<number, string>({ ttl: 1e9, checkInterval: 1e9 })],
];

const bases = [
  ["HashMap", () => hashMap<number, string>(), "any"],
  ["LinkedHashMap", () => linkedHashMap<number, string>(), "insertion"],
  ["TreeMap", () => treeMap<number, string>(), "sorted"],
] as const;

describe.each(layers)("%s below its limit follows the MapLike contract", (_, layer) => {
  it.each(bases)("over %s", (_name, base, order) => {
    runModel<Disposable, Map<number, string>>({
      create: () => ({ sut: layer()(base() as S), model: new Map() }),
      steps: mapSteps,
      check: (s, m) => checkEntries(s, m, order),
      dispose: (s) => s.dispose?.(),
      maxSteps: 60,
      numRuns: 40,
    });
  }, 15_000);
});
