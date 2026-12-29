import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REFERENCE_FILE, referenceData, referenceText } from "./reference-data.ts";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "reference-data-"));
  mkdirSync(join(folder, "build"));
  const types = "./build/index.d.ts";
  writeFileSync(join(folder, "package.json"), JSON.stringify({ name: "lib", version: "1.0.0", type: "module", exports: { ".": { types, default: "./build/index.js" } } }));
  writeFileSync(join(folder, "build/index.d.ts"), "/** This function gives the size. */\ndeclare function size(): number;\nexport { size };\n");
});

afterEach(() => rmSync(folder, { recursive: true, force: true }));

describe("the data of the reference page", () => {
  it("has the format of the reader, and each export with its doc comment", () => {
    const file = JSON.parse(referenceText(folder)) as { format: string; packages: { packageName: string; entries: { subpath: string; names: { name: string; key: string }[] }[]; declarations: Record<string, { text: string; doc?: string }> }[] };
    expect(file.format).toBe("api-model/1");
    expect(file.packages.map((item) => item.packageName)).toEqual(["lib"]);
    const [{ entries, declarations }] = file.packages as [(typeof file.packages)[number]];
    expect(entries.map((entry) => [entry.subpath, entry.names.map((item) => item.name)])).toEqual([[".", ["size"]]]);
    expect(declarations[entries[0]?.names[0]?.key ?? ""]).toMatchObject({ doc: "This function gives the size." });
  });

  it("goes to reference.json at the root of the built site, and a build alone writes it", () => {
    const plugin = referenceData(folder);
    const emitted: { type: string; fileName: string; source: string }[] = [];
    plugin.generateBundle.call({ emitFile: (file) => emitted.push(file) });
    expect(plugin.apply).toBe("build");
    expect(emitted).toEqual([{ type: "asset", fileName: REFERENCE_FILE, source: referenceText(folder) }]);
  });

  it("stops the build when the package has no built declaration files", () => {
    rmSync(join(folder, "build"), { recursive: true });
    expect(() => referenceText(folder)).toThrow();
  });
});
