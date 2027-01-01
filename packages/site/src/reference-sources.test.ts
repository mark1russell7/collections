import { type ReferenceFile, renderReferencePage } from "@mark1russell7/site-pages";
import { describe, expect, it } from "vitest";
import { fileWithSources, type Release, SourceIndex, withSources } from "./reference-sources.ts";

const files: Readonly<Record<string, string>> = {
  "lib/index.ts": [
    'export * from "./list.js";',
    'export { size as count, type Shape } from "./deep/index.js";',
    'import { local as kept } from "./list.js";',
    "export { kept };",
    "/** A comment. */",
    "export const first = 1, second = 2;",
    "function late(): void {}",
    "export { late as soon };",
  ].join("\n"),
  "lib/list.ts": "// é 😀\nexport function local(): void;\nexport function local(x?: number): void {}\n\n/** Text. */\nexport abstract class List {}\n",
  "lib/deep/index.ts": 'export * from "../index.js";\nexport interface Shape {}\n\nexport const size = 1;\n',
  "lib/broken.ts": 'export { gone } from "./list.js";\nexport { missing } from "./nowhere.js";\n',
};
const read = (path: string): string | undefined => files[path];
const release: Release = { version: "1.2.3", folder: "lib", entries: new Map([[".", "lib/index.ts"]]), read, href: ({ file, line }) => `https://example.org/v1.2.3/${file}#L${line}` };

const file: ReferenceFile = {
  format: "api-model/1",
  packages: [
    {
      packageName: "lib",
      entries: [
        { subpath: ".", names: [{ name: "List", key: ".#List", isType: false, kind: "declaration" }, { name: "fresh", key: ".#fresh", isType: false, kind: "declaration" }, { name: "bare", key: ".#bare", isType: false, kind: "declaration" }] },
        { subpath: "./new", names: [{ name: "Other", key: "./new#Other", isType: true, kind: "declaration" }] },
      ],
      declarations: {
        ".#List": { text: "declare abstract class List {}", doc: "This class is a list.\n" },
        ".#fresh": { text: "declare const fresh: 1;", doc: "This value is new." },
        ".#bare": { text: "declare const bare: 1;" },
        "./new#Other": { text: "interface Other {}", doc: "This type is in a new entry." },
      },
    },
  ],
};

describe("the place of an export", () => {
  const index = new SourceIndex(read);

  it.each([
    ["List", "lib/list.ts", 6],
    ["local", "lib/list.ts", 2],
    ["kept", "lib/list.ts", 2],
    ["count", "lib/deep/index.ts", 4],
    ["Shape", "lib/deep/index.ts", 2],
    ["second", "lib/index.ts", 6],
    ["soon", "lib/index.ts", 7],
  ])("finds %s through the statements of the files", (name, where, line) => {
    expect(index.placeOf("lib/index.ts", name)).toEqual({ file: where, line });
  });

  it("gives nothing for a name that the file does not export, also in a circle of files", () => {
    expect(index.placeOf("lib/index.ts", "late")).toBeUndefined();
    expect(index.placeOf("lib/deep/index.ts", "none")).toBeUndefined();
  });

  it("stops for an export with no declaration and for a file that is missing", () => {
    expect(() => index.placeOf("lib/broken.ts", "gone")).toThrow("exports gone, and no file declares it");
    expect(() => index.placeOf("lib/broken.ts", "missing")).toThrow("imports ./nowhere.js");
    expect(() => index.placeOf("lib/none.ts", "x")).toThrow("no file lib/none.ts");
  });
});

describe("the reference data with sources", () => {
  const made = fileWithSources(file, "lib", release);
  const doc = (key: string): string | undefined => made.packages[0]?.declarations[key]?.doc;

  it("ends each doc comment with the line at the release", () => {
    expect(doc(".#List")).toBe("This class is a list.\n@see {@link https://example.org/v1.2.3/lib/list.ts#L6 | list.ts, line 6}, the source in release 1.2.3.");
  });

  it("tells that the release does not have a new export or a new entry", () => {
    expect(doc(".#fresh")).toContain("Release 1.2.3 does not have this export.");
    expect(doc("./new#Other")).toContain("Release 1.2.3 does not have this export.");
  });

  it("leaves a declaration with no doc comment, so the gate still counts it", () => {
    expect(doc(".#bare")).toBeUndefined();
  });

  it("does not change its input, and stops for a package that the file does not have", () => {
    expect(file.packages[0]?.declarations[".#List"]?.doc).toBe("This class is a list.\n");
    expect(() => fileWithSources(file, "other", release)).toThrow("no package other");
    expect(withSources(file.packages[0]!, release).entries).toBe(file.packages[0]?.entries);
  });

  it("shows as a link in the page of site-pages", () => {
    const page = renderReferencePage(made, { repository: "owner/lib", base: "/lib/", generatedAt: "2026-01-01T00:00:00Z", commit: null });
    expect(page).toContain('href="https://example.org/v1.2.3/lib/list.ts#L6"');
    expect(page).toContain(">list.ts, line 6</a>");
  });
});
