// The data of the reference page of the site. The reader of the API report gives each export with its doc comment, so no
// person writes the page. `site-pages build` makes the page `reference/` from the file.
import { packageModel } from "@mark1russell7/api-report";

/** The file at the root of the built site that `site-pages build` reads. */
export const REFERENCE_FILE = "reference.json";

/** The part of a Vite plugin that this file uses. */
export interface ReferencePlugin {
  readonly name: string;
  readonly apply: "build";
  generateBundle(this: { emitFile(file: { type: "asset"; fileName: string; source: string }): unknown }): void;
}

/**
 * This function gives the text of the file in the format `api-model/1`, from the built `.d.ts` files of the package in the
 * folder. It throws an error when the package has no build.
 */
export function referenceText(packageDir: string): string {
  return JSON.stringify({ format: "api-model/1", packages: [packageModel(packageDir)] });
}

/** This function gives the Vite plugin that writes the file into the built site. */
export function referenceData(packageDir: string): ReferencePlugin {
  return {
    name: "reference-data",
    apply: "build",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: REFERENCE_FILE, source: referenceText(packageDir) });
    },
  };
}
