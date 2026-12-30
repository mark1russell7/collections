/** The source of the newest release of a package, from the tags of its Git repository. */
import { execFileSync } from "node:child_process";
import { posix } from "node:path";
import type { Release } from "./reference-sources.ts";

/** This function starts Git with a list of arguments and no shell, and gives its output. */
function git(root: string, args: readonly string[], input?: string): Buffer {
  return execFileSync("git", ["-C", root, ...args], { input, maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "pipe"] });
}

/**
 * This function gives the newest release tag before the commit of the clone. A shallow clone with no tag gives undefined: a CI job
 * that only examines the build has such a clone. A full clone with no tag throws an error.
 */
export function releaseTag(root: string): string | undefined {
  try {
    return git(root, ["describe", "--tags", "--abbrev=0", "--match", "v[0-9]*", "HEAD"]).toString().trim();
  } catch (error) {
    if (git(root, ["rev-parse", "--is-shallow-repository"]).toString().trim() === "true") return undefined;
    throw new Error("The clone has no release tag, so the reference has no source lines. Start `git fetch --tags`.", { cause: error });
  }
}

/** This function gives the text of each TypeScript file and each `package.json` of a folder at a tag. It starts Git two times. */
export function filesAt(root: string, tag: string, folder: string): Map<string, string> {
  const rows = git(root, ["ls-tree", "-r", "-z", tag, "--", `${folder}/`]).toString().split("\0");
  const files = rows.flatMap((row) => {
    const [, id = "", path = ""] = /^\d+ blob (\w+)\t(.*)$/s.exec(row) ?? [];
    return path.endsWith(".ts") || path === `${folder}/package.json` ? [{ id, path }] : [];
  });
  const output = git(root, ["cat-file", "--batch"], files.map(({ id }) => `${id}\n`).join(""));
  const texts = new Map<string, string>();
  let at = 0;
  // Each answer is a line `<id> blob <size>`, the bytes of the file and a new line
  for (const { path } of files) {
    const end = output.indexOf(10, at);
    const size = Number(output.toString("utf8", at, end).split(" ")[2]);
    texts.set(path, output.toString("utf8", end + 1, end + 1 + size));
    at = end + 1 + size + 1;
  }
  return texts;
}

/** The fields of a `package.json` that the release needs. */
interface Manifest {
  readonly exports?: Readonly<Record<string, unknown>>;
  readonly repository?: { readonly url?: string };
}

/** This function gives the newest release of the package in a folder of the repository, or undefined in a shallow clone with no tag. */
export function newestRelease(root: string, folder: string): Release | undefined {
  const tag = releaseTag(root);
  if (tag === undefined) return undefined;
  const files = filesAt(root, tag, folder);
  const manifest = JSON.parse(files.get(`${folder}/package.json`) ?? "{}") as Manifest;
  const entries = new Map<string, string>();
  for (const [subpath, target] of Object.entries(manifest.exports ?? {})) {
    if (typeof target === "string" && target.endsWith(".ts")) entries.set(subpath, posix.join(folder, target));
  }
  if (entries.size === 0) throw new Error(`${folder}/package.json at ${tag} has no entry point with a source file.`);
  const repository = /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(manifest.repository?.url ?? "")?.[1];
  if (repository === undefined) throw new Error(`${folder}/package.json at ${tag} names no GitHub repository.`);
  return {
    version: tag.slice(1),
    folder,
    entries,
    read: (path) => files.get(path),
    href: ({ file, line }) => `https://github.com/${repository}/blob/${tag}/${file}#L${line}`,
  };
}
