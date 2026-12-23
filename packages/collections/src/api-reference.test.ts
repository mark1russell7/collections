/**
 * The reference `docs/reference.md` has each export of the package with its doc comment. `api-report update` writes
 * the file and `api-report check` compares it with the build. This test fails when an export has no doc comment.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const reference = readFileSync(join(root, "docs/reference.md"), "utf8");

interface Declaration {
  readonly head: string;
  readonly hasDoc: boolean;
}

/** This function gives the declarations of the code blocks of the page. Each declaration follows its doc comment. */
function declarationsOf(page: string): Declaration[] {
  const declarations: Declaration[] = [];
  for (const [, , block = ""] of page.matchAll(/^(`{3,})ts\n([\s\S]*?)^\1$/gm)) {
    if (block.startsWith("import {")) continue;
    let last = "";
    for (const line of block.split("\n")) {
      const head = /^(?:abstract )?(?:class|interface|type|function|const|let|enum|namespace) [\w$]+/.exec(line)?.[0];
      // The next overload of a function has the doc comment of the first one
      if (head !== undefined && head !== declarations.at(-1)?.head) declarations.push({ head, hasDoc: last.endsWith("*/") });
      if (line !== "") last = line;
    }
  }
  return declarations;
}

describe("the reference of the package", () => {
  it("finds a declaration with no doc comment", () => {
    const page = "```ts\n/** Text. */\nfunction a(): void;\nfunction a(x: number): void;\n\nfunction b(): void;\n```\n";
    expect(declarationsOf(page)).toEqual([
      { head: "function a", hasDoc: true },
      { head: "function b", hasDoc: false },
    ]);
  });

  it("has a doc comment for each export", () => {
    const declarations = declarationsOf(reference);
    expect(declarations.length).toBeGreaterThan(300);
    expect(declarations.filter(({ hasDoc }) => !hasDoc).map(({ head }) => head)).toEqual([]);
  });
});
