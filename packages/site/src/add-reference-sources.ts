/**
 * The last step of the build of the reference data: `node src/add-reference-sources.ts <reference.json> <package folder>`.
 * It adds the source line of each export at the newest release. The folder is relative to the root of the repository.
 * A shallow clone with no tag keeps the data as it is. The probe of the page fails for a page with no source lines, so no such page
 * goes live.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readReference } from "@mark1russell7/site-pages";
import { fileWithSources } from "./reference-sources.ts";
import { newestRelease } from "./release-source.ts";

const [data, folder] = process.argv.slice(2);
if (data === undefined || folder === undefined) throw new Error("Usage: node src/add-reference-sources.ts <reference.json> <package folder>");
const root = fileURLToPath(new URL("../../..", import.meta.url));
const { name } = JSON.parse(readFileSync(`${root}${folder}/package.json`, "utf8")) as { name: string };
const release = newestRelease(root, folder);
if (release === undefined) process.stderr.write("The clone is shallow and has no release tag, so the reference has no source lines.\n");
else writeFileSync(data, JSON.stringify(fileWithSources(readReference(readFileSync(data, "utf8")), name, release)));
