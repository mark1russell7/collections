/**
 * The structures bench compares equal work: the two arms of each case give one result. This test starts each arm on a
 * small size with no clock. The times come from the workflow Bench.
 */

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { GROWTH_CASES } from "../../bench/growth-cases.js";
import { STRUCTURE_CASES, structureArm } from "../../bench/structures-cases.js";
import { SUITES, suiteOf } from "../../bench/suites.js";

const SIZE = 150;

describe("the structures bench", () => {
  it.each(STRUCTURE_CASES)("%s: the two arms give one result, at each pass", (id) => {
    const [rival, ours] = [structureArm(id, "old", SIZE), structureArm(id, "new", SIZE)];
    const expected = rival.result();
    expect(expected).not.toBe(0);
    for (let pass = 0; pass < 3; pass++) {
      rival.pass();
      ours.pass();
      expect([rival.result(), ours.result()]).toEqual([expected, expected]);
    }
  });

  it("reads the memory of each structure, and has an id for each case", () => {
    expect(new Set(STRUCTURE_CASES).size).toBe(STRUCTURE_CASES.length);
    const structures = new Set(STRUCTURE_CASES.map((id) => id.split("/")[0]));
    const read = STRUCTURE_CASES.filter((id) => structureArm(id, "new", 2).fill !== undefined).map((id) => id.split("/")[0]);
    expect(read).toEqual([...structures]);
  });

  it("has a case for each file of src/impl", () => {
    const files = readdirSync(new URL("../impl", import.meta.url)).filter((name) => !name.endsWith(".test.ts")).map((name) => name.replace(".ts", ""));
    const structures = new Set(STRUCTURE_CASES.map((id) => id.split("/")[0]!));
    expect(files.filter((name) => !structures.has(name))).toEqual([]);
  });

  it("has a case for each structure of the other folders, and a reason for each file with no structure", () => {
    const structures = new Set(STRUCTURE_CASES.map((id) => id.split("/")[0]!));
    // A file of these folders has structures with cases, or it is not a structure that keeps elements
    const decided: Readonly<Record<string, readonly string[] | string>> = {
      "behaviors/lru": ["lru-map", "lru-cache"],
      "behaviors/ttl": ["ttl-map", "ttl-cache", "ttl-collection"],
      "behaviors/bounded": "a layer that only limits the count of the elements of another structure",
      "behaviors/composite": "the shared methods of the layers",
      "behaviors/evented": "a layer that only tells its changes",
      "behaviors/members": "the shared members of the layers",
      "behaviors/readonly": "a layer that only refuses changes",
      "behaviors/safe": "a layer that only gives results in the place of errors",
      "behaviors/synchronized": "a layer that only sets the order of the calls",
      "async/async-queue": ["async-queue"],
      "async/rw-lock": "a lock with no elements",
      "async/semaphore": "a lock with no elements",
      "async/settled": "a result of a promise",
      "ranges/range-set": ["range-set"],
      "ranges/index": "the entry of the folder",
      "structure/bag": ["bag"],
      "structure/tree": ["tree"],
      "structure/summed-tree": ["summed-tree"],
      "structure/tree-diff": "a function over two trees",
      "structure/count": "a number",
      "structure/text": "a native text",
      "structure/list": "functions over a native array",
      "structure/object": "functions over a native object",
      "structure/set": "functions over the hash set and the tree set",
      "structure/range": "the laws of the range set",
      "structure/rows": "functions over a native array, and bench/row-table.test.ts compares their times with the native forms",
      "structure/form": "the shared types of the folder",
      "structure/types": "the list of the types",
      "structure/index": "the entry of the folder",
      "dag/traversal": ["dag"],
      "dag/builder": "functions over the nodes of a DAG",
      "dag/executor": "the run of a DAG",
      "dag/types": "types only",
      "dag/index": "the entry of the folder",
      "core/capacity": "a check of a number",
      "core/events": "the emitter of the events",
      "core/layers": "the chain of the layers, and the suite layers has its cases",
      "core/listener-error": "the error of a listener",
      "core/middleware": "the types and the functions of a layer",
      "core/policies": "the types of the policies",
      "core/removals": "the channel of the removals",
      "core/steady-map": "the map below the layers with a limit. They have cases, and the suite growth compares the map with a native one",
      "core/system-clock": "a clock",
      "core/traits": "types only",
      "fx/collectors": "functions over an iterable",
      "fx/iter": "functions over an iterable",
      "fx/lru-memo": "a function that keeps its results in an LRU cache, and the cache has cases",
      "fx/parts": "a function over an iterable",
      "fx/unique-keys": "a function over an iterable",
    };
    // No file of these folders has a structure. A new folder needs a line here or above
    const noStructures = ["contracts", "graph", "interfaces", "order", "storage", "summary-tree", "testing", "utils"];
    const folders = [...new Set(Object.keys(decided).map((name) => name.split("/")[0]!))];
    const files = folders.flatMap((folder) =>
      readdirSync(new URL(`../${folder}`, import.meta.url)).filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts")).map((name) => `${folder}/${name.replace(".ts", "")}`),
    );
    const all = readdirSync(new URL("..", import.meta.url), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);
    expect(all.sort()).toEqual([...folders, ...noStructures, "impl"].sort());
    expect(files.sort()).toEqual(Object.keys(decided).sort());
    const cased = Object.values(decided).flatMap((entry) => (typeof entry === "string" ? [] : entry));
    expect(cased.filter((name) => !structures.has(name))).toEqual([]);
    // The table of the rows is a helper of the growth bench, not a structure of this package
    expect([...new Set(GROWTH_CASES.map(({ id }) => id.split("/")[0]!))].filter((name) => !structures.has(name))).toEqual(["row-table"]);
  });

  it("refuses a case and a suite that do not exist", () => {
    for (const id of ["array-list/sort/Array", "array-list/fill/Set", "", "hash-map"]) expect(() => structureArm(id, "new", 2)).toThrow(RangeError);
    expect(() => suiteOf("toString")).toThrow(RangeError);
    expect(() => suiteOf(undefined)).toThrow(RangeError);
  });

  it("each record tells its suite, its release, its commit, its date and its run", () => {
    const folder = new URL("../../bench/records/", import.meta.url);
    const names = readdirSync(folder);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const record = JSON.parse(readFileSync(new URL(name, folder), "utf8")) as Record<string, unknown> & { suite: string; date: string; cases: Record<string, unknown>[] };
      const suite = suiteOf(record.suite);
      expect(name).toBe(`${record.suite}-${record.date}.json`);
      expect(record, name).toMatchObject({
        schema: "bench/1",
        old: suite.old,
        new: suite.new,
        release: expect.stringMatching(/^\d+\.\d+\.\d+$/) as unknown,
        commit: expect.stringMatching(/^[0-9a-f]{40}$/) as unknown,
        date: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) as unknown,
        run: expect.stringMatching(/^\d+$/) as unknown,
      });
      const ids = record.cases.map((item) => item["case"] as string);
      // A record of the structures holds the limits of the speed gate, so it stays when the suite gets a new case
      if (record.suite === "structures") expect([new Set(ids).size, ids.some((id) => suite.cases.includes(id))], name).toEqual([ids.length, true]);
      else expect(ids, name).toEqual(suite.cases);
      for (const { low, ratio, high } of record.cases) expect(Number(low) <= Number(ratio) && Number(ratio) <= Number(high), name).toBe(true);
    }
  });

  it("the workflow offers each suite", () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
    const workflow = readFileSync(join(root, ".github/workflows/bench.yml"), "utf8");
    expect(workflow).toContain(`options: [${Object.keys(SUITES).join(", ")}]`);
  });
});
