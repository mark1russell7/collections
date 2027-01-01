/**
 * The source lines of the reference page. `api-report model` gives each export with its declaration and its doc comment, and no line.
 * This module finds the line of each export in the source of a release, and adds a link to it to the doc comment.
 *
 * The module knows no package: the model, the files of the release and the form of a link are its input.
 */
import { posix } from "node:path";
import type { ReferenceDeclaration, ReferenceFile, ReferencePackage } from "@mark1russell7/site-pages";
import { parseSync } from "vite";

/** The files of one release: this function gives the text of a file, or undefined when the release does not have the file. */
export type ReadSource = (path: string) => string | undefined;

/** The place of a declaration: its file and its line. The first line is 1. */
export interface SourcePlace {
  readonly file: string;
  readonly line: number;
}

/** One release of a package. */
export interface Release {
  /** The version of the release, for the text of the page. */
  readonly version: string;
  /** The folder of the package in the repository. The page shows each path from this folder. */
  readonly folder: string;
  /** The source file of each entry point of the release, by its subpath. */
  readonly entries: ReadonlyMap<string, string>;
  readonly read: ReadSource;
  /** This function gives the address of a place at the release. */
  readonly href: (place: SourcePlace) => string;
}

type Program = ReturnType<typeof parseSync>["program"];

/** The parts of a module that the search uses. */
interface Module {
  readonly text: string;
  readonly program: Program;
  readonly imports: ReadonlyMap<string, { readonly from: string; readonly name: string | null }>;
  readonly exports: readonly { readonly name: string | null; readonly local: string | null; readonly from: string | undefined; readonly imported: string | null }[];
}

/** This function gives the offset of each name that a module declares at its top level. The first overload of a function counts. */
function declaredNames(program: Program): Map<string, number> {
  const found = new Map<string, number>();
  for (const statement of program.body) {
    const declaration = (statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration") && statement.declaration ? statement.declaration : statement;
    const ids = declaration.type === "VariableDeclaration" ? declaration.declarations.map((item) => item.id) : "id" in declaration ? [declaration.id] : [];
    for (const id of ids) if (id?.type === "Identifier" && !found.has(id.name)) found.set(id.name, statement.start);
  }
  return found;
}

/** This class finds the declaration of an export through the `export` and `import` statements of the files. */
export class SourceIndex {
  readonly #read: ReadSource;
  readonly #modules = new Map<string, Module>();

  constructor(read: ReadSource) {
    this.#read = read;
  }

  /**
   * This method gives the place of an export of a file, or undefined when the file does not export the name.
   * It throws an error when the file exports the name and no file declares it.
   */
  placeOf(file: string, name: string): SourcePlace | undefined {
    return this.#find(file, name, new Set());
  }

  #find(file: string, name: string, seen: Set<string>): SourcePlace | undefined {
    const step = `${file}\n${name}`;
    if (seen.has(step)) return undefined;
    seen.add(step);
    const module = this.#module(file);
    const named = module.exports.find((item) => item.name === name);
    if (named === undefined) {
      for (const all of module.exports) {
        const place = all.name === null && all.from !== undefined ? this.#find(this.#resolve(file, all.from), name, seen) : undefined;
        if (place !== undefined) return place;
      }
      return undefined;
    }
    const imported = named.local === null ? undefined : module.imports.get(named.local);
    const from = named.from ?? imported?.from;
    const target = named.from === undefined ? imported?.name : named.imported;
    let place: SourcePlace | undefined;
    if (from === undefined) place = named.local === null ? undefined : this.#declared(file, module, named.local);
    else if (typeof target === "string") place = this.#find(this.#resolve(file, from), target, seen);
    if (place === undefined) throw new Error(`${file} exports ${name}, and no file declares it.`);
    return place;
  }

  #declared(file: string, module: Module, name: string): SourcePlace | undefined {
    const offset = declaredNames(module.program).get(name);
    return offset === undefined ? undefined : { file, line: module.text.slice(0, offset).split("\n").length };
  }

  /** This method gives the file of a relative import. The source names the built file, for example `./list.js` for `list.ts`. */
  #resolve(file: string, specifier: string): string {
    const path = posix.join(posix.dirname(file), specifier);
    const found = [path, path.replace(/\.js$/, ".ts")].find((item) => item.endsWith(".ts") && this.#read(item) !== undefined);
    if (found === undefined) throw new Error(`${file} imports ${specifier}, and the release has no such source file.`);
    return found;
  }

  #module(file: string): Module {
    const known = this.#modules.get(file);
    if (known !== undefined) return known;
    const text = this.#read(file);
    if (text === undefined) throw new Error(`The release has no file ${file}.`);
    const { program, module, errors } = parseSync(file, text);
    if (errors.length > 0) throw new Error(`${file} is not correct TypeScript: ${errors[0]?.message ?? ""}`);
    const made: Module = {
      text,
      program,
      imports: new Map(module.staticImports.flatMap((item) => item.entries.map((entry) => [entry.localName.value, { from: item.moduleRequest.value, name: entry.importName.name }] as const))),
      exports: module.staticExports.flatMap((item) =>
        item.entries.map((entry) => ({ name: entry.exportName.name, local: entry.localName.name, from: entry.moduleRequest?.value, imported: entry.importName.name })),
      ),
    };
    this.#modules.set(file, made);
    return made;
  }
}

/** This function gives the tag of a declaration: a link to its line, or a remark for an export that the release does not have. */
export function sourceTag(place: SourcePlace | undefined, release: Release): string {
  if (place === undefined) return `@remarks Release ${release.version} does not have this export. The next release has it.`;
  return `@see {@link ${release.href(place)} | ${posix.relative(release.folder, place.file)}, line ${place.line}}, the source in release ${release.version}.`;
}

/**
 * This function gives a copy of a package model, where the doc comment of each declaration ends with its source. A declaration with no
 * doc comment stays as it is, so the page does not count the link as a doc comment.
 */
export function withSources(model: ReferencePackage, release: Release): ReferencePackage {
  const index = new SourceIndex(release.read);
  const declarations: Record<string, ReferenceDeclaration> = { ...model.declarations };
  const done = new Set<string>();
  for (const { subpath, names } of model.entries) {
    const file = release.entries.get(subpath);
    for (const { name, key, kind } of names) {
      const declaration = declarations[key];
      if (kind !== "declaration" || declaration?.doc === undefined || done.has(key)) continue;
      done.add(key);
      const place = file === undefined ? undefined : index.placeOf(file, name);
      declarations[key] = { ...declaration, doc: `${declaration.doc.trimEnd()}\n${sourceTag(place, release)}` };
    }
  }
  return { ...model, declarations };
}

/** This function gives a copy of the file of `api-report model`, with the source of each declaration of the package. */
export function fileWithSources(file: ReferenceFile, packageName: string, release: Release): ReferenceFile {
  if (!file.packages.some((model) => model.packageName === packageName)) throw new Error(`The file has no package ${packageName}.`);
  return { ...file, packages: file.packages.map((model) => (model.packageName === packageName ? withSources(model, release) : model)) };
}
