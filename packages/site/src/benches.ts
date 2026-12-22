/** The bench charts: one section for each suite, from the records that the build puts in the page. */

import { byId, setupTheme } from "@mark1russell7/site-pages/chrome";
import "@mark1russell7/site-pages/scroll-cue.css";
import {
  axisOf,
  bySuite,
  caseName,
  largestDifference,
  MEMORY_WORDS,
  memoryRows,
  ratioText,
  sideText,
  TIME_WORDS,
  timeRows,
  type BenchRecord,
  type Row,
  type Words,
} from "./benches-model.ts";

const REPOSITORY = "https://github.com/mark1russell7/collections";

const records = import.meta.glob<BenchRecord>("../../collections/bench/records/*.json", { eager: true, import: "default" });

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  if (className !== "") made.className = className;
  made.append(...children);
  return made;
}

function link(href: string, text: string): HTMLAnchorElement {
  const made = element("a", "", text);
  made.href = href;
  return made;
}

/** This function draws the rows as dots with their intervals on one log axis. */
function chart(title: string, rows: readonly Row[], words: Words): HTMLElement {
  const { ticks, place } = axisOf(rows);
  const at = (node: HTMLElement, ratio: number): HTMLElement => {
    node.style.left = `${String(place(ratio))}%`;
    return node;
  };
  const lines = (): HTMLElement[] => [...ticks.map((tick) => at(element("i", "grid"), tick)), at(element("i", "one"), 1)];

  const list = element("ul", "ratios");
  for (const row of rows) {
    const text = `${ratioText(row.ratio)}, ${sideText(row, words)}`;
    const interval = row.low === row.high ? "" : `95 % interval ${ratioText(row.low)} to ${ratioText(row.high)}`;
    const bar = at(element("i", "interval"), row.low);
    bar.style.width = `${String(place(row.high) - place(row.low))}%`;
    const tip = at(element("span", "tip", element("strong", "", text), interval), row.ratio);
    tip.style.translate = `-${String(place(row.ratio))}% 0`;
    const plot = element("div", "plot", ...lines(), bar, at(element("i", "dot"), row.ratio), tip);
    plot.tabIndex = 0;
    plot.setAttribute("role", "img");
    plot.setAttribute("aria-label", [row.name, text, interval].filter((part) => part !== "").join(", "));
    list.append(element("li", "", element("span", "case", row.name), plot));
  }

  const axis = element("div", "axis", ...ticks.map((tick) => at(element("span", "", ratioText(tick)), tick)));
  const ends = element("p", "ends", element("span", "", `← ${words.below}`), element("span", "", `${words.above} →`));
  const scale = element("div", "scale", axis, ends);
  scale.setAttribute("aria-hidden", "true");

  const largest = largestDifference(rows);
  const summary = largest === undefined ? "No case shows a clear difference." : `The largest difference: ${largest.name}, ${ratioText(largest.ratio)}, ${sideText(largest, words)}.`;
  return element("div", "chart", element("h3", "", title), element("p", "", summary), list, scale, element("p", "note", "The dashed line is 1×: the two sides are equal."));
}

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

/** This function writes each number of a record in a table. */
function table(record: BenchRecord): HTMLElement {
  const memory = memoryRows(record).length > 0;
  const columns = ["Case", "Old, µs", "New, µs", "New ÷ old", "95 % interval", "Rounds", ...(memory ? ["Old, bytes each", "New, bytes each"] : [])];
  const head = element("tr");
  for (const column of columns) {
    const cell = element("th", "", column);
    cell.scope = "col";
    head.append(cell);
  }
  const body = element("tbody");
  for (const item of record.cases) {
    const name = element("th", "", caseName(item.case));
    name.scope = "row";
    const bytes = (value: number | undefined): string => (value === undefined ? "–" : number.format(value));
    const cells = [
      number.format(item.oldMicroseconds),
      number.format(item.newMicroseconds),
      ratioText(item.ratio),
      `${ratioText(item.low)} to ${ratioText(item.high)}`,
      String(item.rounds),
      ...(memory ? [bytes(item.oldBytesPerElement), bytes(item.newBytesPerElement)] : []),
    ];
    body.append(element("tr", "", name, ...cells.map((cell) => element("td", "", cell))));
  }
  const scroll = element("div", "scroll-cue", element("table", "costs numbers", element("thead", "", head), body));
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", `The numbers of the suite ${record.suite}, ${record.date}`);
  return element("details", "", element("summary", "", "Each number as a table"), scroll);
}

/** This function writes the release, the date and the source of a record. */
function source(record: BenchRecord): HTMLElement {
  const date = element("time", "", record.date);
  date.dateTime = record.date;
  const machines = [...new Set(record.env.map(({ env }) => `${env.cpu}, Node ${env.node}`))].join("; ");
  return element(
    "p",
    "note source",
    "Release ",
    element("strong", "", record.release),
    ", measured on ",
    date,
    " at commit ",
    link(`${REPOSITORY}/commit/${record.commit}`, record.commit.slice(0, 7)),
    ", ",
    link(`${REPOSITORY}/actions/runs/${record.run}`, "the CI run"),
    `. ${machines}.`,
  );
}

function charts(record: BenchRecord): readonly HTMLElement[] {
  const memory = memoryRows(record);
  return [
    source(record),
    chart("Time", timeRows(record), TIME_WORDS),
    ...(memory.length > 0 ? [chart("Memory of each element", memory, MEMORY_WORDS)] : []),
    table(record),
  ];
}

setupTheme(byId<HTMLButtonElement>("theme"), "theme");

byId("bench-records").replaceChildren(
  ...[...bySuite(Object.values(records))].map(([suite, [newest, ...earlier]]) => {
    const title = element("h2", "", `Suite ${suite}`);
    title.id = `suite-${suite}`;
    const section = element("section", "demo bench", title);
    section.setAttribute("aria-labelledby", title.id);
    if (newest !== undefined) section.append(element("p", "", `New: ${newest.new}. Old: ${newest.old}.`), ...charts(newest));
    section.append(
      ...earlier.map((record) => element("details", "", element("summary", "", `Release ${record.release}, ${record.date}`), ...charts(record))),
    );
    return section;
  }),
);
