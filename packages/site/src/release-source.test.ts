import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { filesAt, newestRelease, releaseTag } from "./release-source.ts";

let root: string;
const git = (...args: string[]): void => {
  execFileSync("git", ["-C", root, "-c", "user.name=test", "-c", "user.email=test@example.org", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { stdio: "pipe" });
};
const write = (path: string, text: string): void => writeFileSync(join(root, path), text);
const commit = (): void => {
  git("add", "-A");
  git("commit", "-qm", "x");
};

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "release-source-"));
  mkdirSync(join(root, "pkg/src"), { recursive: true });
  git("init", "-q");
  write("pkg/package.json", JSON.stringify({ exports: { ".": "./src/index.ts", "./package.json": "./package.json" }, repository: { url: "git+https://github.com/owner/lib.git" } }));
  write("pkg/src/index.ts", "// é\nexport const a = 1;\n");
  write("pkg/src/empty.ts", "");
  write("pkg/src/z.ts", "export const z = 1;\n");
  commit();
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("the newest release", () => {
  it("stops with the repair when the clone has no tag", () => {
    expect(() => releaseTag(root)).toThrow("git fetch --tags");
  });

  it("has the files of the tag and not of the work after it", () => {
    git("tag", "v1.0.0");
    write("pkg/src/index.ts", "\n\nexport const a = 2;\n");
    commit();
    const release = newestRelease(root, "pkg")!;
    expect(release.version).toBe("1.0.0");
    expect([...release.entries]).toEqual([[".", "pkg/src/index.ts"]]);
    expect(release.read("pkg/src/index.ts")).toBe("// é\nexport const a = 1;\n");
    expect(release.read("pkg/src/none.ts")).toBeUndefined();
    expect(release.href({ file: "pkg/src/index.ts", line: 2 })).toBe("https://github.com/owner/lib/blob/v1.0.0/pkg/src/index.ts#L2");
  });

  it("is undefined in a shallow clone with no tag, as in a CI job that only examines the build", () => {
    const shallow = `${root}-shallow`;
    execFileSync("git", ["clone", "-q", "--depth", "1", "--no-tags", `file://${root}`, shallow], { stdio: "pipe" });
    try {
      expect(newestRelease(shallow, "pkg")).toBeUndefined();
    } finally {
      rmSync(shallow, { recursive: true, force: true });
    }
  });

  it("reads each file whole, also after an empty file", () => {
    const files = filesAt(root, "v1.0.0", "pkg");
    expect([...files.keys()].sort()).toEqual(["pkg/package.json", "pkg/src/empty.ts", "pkg/src/index.ts", "pkg/src/z.ts"]);
    expect(files.get("pkg/src/empty.ts")).toBe("");
    expect(files.get("pkg/src/z.ts")).toBe("export const z = 1;\n");
  });
});
