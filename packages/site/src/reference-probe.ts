/**
 * The probe of the reference page. The site check starts it in a browser at each width, as it starts `check-probe.ts`.
 * It compares the page with the data of the same build, so an old page or a missing export stops the deploy.
 */

// The site check gives these helpers to the probe. Each element of this page is an HTML element.
declare const check: (name: string, ok: unknown, detail?: unknown) => boolean;
declare const until: <T>(fn: () => T | Promise<T>, ms?: number) => Promise<T>;
declare const $: (selector: string) => HTMLElement | null;
declare const $$: (selector: string) => HTMLElement[];

interface Name {
  readonly name: string;
  readonly key: string;
}
interface Model {
  readonly packageName: string;
  readonly entries: readonly { readonly subpath: string; readonly names: readonly Name[] }[];
  readonly declarations: Readonly<Record<string, { readonly text: string; readonly doc?: string }>>;
}

// The calls of the page come before the call of this probe
const foreign = performance.getEntriesByType("resource").filter((entry) => new URL(entry.name).origin !== location.origin);
check("the page makes no call to another server", foreign.length === 0, foreign.map((entry) => entry.name));

const [model] = ((await (await fetch("../data/reference.json")).json()) as { packages: readonly Model[] }).packages;
const entries = model?.entries ?? [];
const names = entries.flatMap((entry) => entry.names);
const declarations = Object.entries(model?.declarations ?? {});
check("the data has the exports of the package", names.length > 300 && declarations.length > 300, [names.length, declarations.length]);

const headings = $$(".sp-ref-entry > h3 code").map((code) => code.textContent);
const paths = entries.map((entry) => `${model?.packageName ?? ""}${entry.subpath.slice(1)}`);
check("the page has a section for each entry point", headings.join() === paths.join(), headings);

const articles = $$(".sp-ref-item");
const titles = new Set(articles.map((article) => article.querySelector("h4 a")?.textContent));
const missing = names.filter((item) => !titles.has(item.name)).map((item) => item.name);
check("the page has an article for each export", missing.length === 0, missing.slice(0, 10));

const full = articles.filter((article) => article.querySelector(":scope > .sp-ref-code") !== null);
const signatures = new Set(full.map((article) => article.querySelector(":scope > .sp-ref-code")?.textContent));
const old = declarations.filter(([, { text }]) => !signatures.has(text)).map(([key]) => key);
check("the page has the signature of each declaration of the data", old.length === 0 && full.length === declarations.length, [full.length, old.slice(0, 10)]);

const nameOf = (article: Element): string => article.id;
const bare = full.filter((article) => !article.querySelector("h4 .sp-pill")?.textContent || !article.querySelector(".sp-ref-doc")?.textContent);
check("each declaration has its kind and its doc comment", bare.length === 0, bare.slice(0, 10).map(nameOf));

const isSource = (link: HTMLAnchorElement): boolean => /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/v\d+\.\d+\.\d+\/\S+\.ts#L\d+$/.test(link.href);
const unsourced = full.filter((article) => ![...article.querySelectorAll<HTMLAnchorElement>(".sp-ref-doc a")].some(isSource) && !(article.textContent ?? "").includes("does not have this export"));
check("each declaration links to its source line, or tells that the release does not have it", unsourced.length === 0, unsourced.slice(0, 10).map(nameOf));

const input = $("#sp-ref-filter") as HTMLInputElement | null;
const search = (query: string): void => {
  if (input === null) return;
  input.value = query;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};
const shown = (): string[] => articles.filter((article) => !article.hidden).map(nameOf);
search("lrucache");
check("the search box keeps only the names with its text", await until(() => shown().length > 0 && shown().length < 20 && shown().every((name) => name.toLowerCase().includes("lrucache"))), shown().slice(0, 10));
search("");
check("an empty search shows each name", await until(() => shown().length === articles.length), shown().length);
