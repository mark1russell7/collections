/**
 * The probe of the benches page. The site check starts it in a browser at each width, as it starts `check-probe.ts`.
 */

// The site check gives these helpers to the probe. Each element of this page is an HTML element.
declare const check: (name: string, ok: unknown, detail?: unknown) => boolean;
declare const until: <T>(fn: () => T | Promise<T>, ms?: number) => Promise<T>;
declare const $: (selector: string) => HTMLElement | null;
declare const $$: (selector: string) => HTMLElement[];
declare const click: (target: string | Element) => void;

const box = (element: Element): DOMRect => element.getBoundingClientRect();

check("the page has a chart with a row for each case", await until(() => $$(".chart .plot").length > 0), $$(".chart .plot").length);
check("each record gives its release and its date", $$(".source").length > 0 && $$(".source").every((line) => /Release \d+\.\d+\.\d+, measured on \d{4}-\d\d-\d\d/.test(line.textContent ?? "")), $(".source")?.textContent);

const plots = $$(".chart .plot").filter((plot) => box(plot).width > 0);
const outside = plots.filter((plot) => [...plot.querySelectorAll(".dot, .interval")].some((mark) => box(mark).left < box(plot).left - 7 || box(mark).right > box(plot).right + 7));
check("each dot and interval is in its plot", outside.length === 0, outside.map((plot) => plot.getAttribute("aria-label")));

const labels = $$(".chart .axis").map((axis) => [...axis.children].map(box));
check("no two labels of an axis touch", labels.every((row) => row.every((label, index) => index === 0 || label.left >= row[index - 1]!.right)), labels.map((row) => row.map(({ left, right }) => [Math.round(left), Math.round(right)])));

const first = plots[0];
const tip = first?.querySelector(".tip");
first?.focus();
// A page with no focus of the window does not match `:focus`, so the check needs that focus.
const shown = tip != null && getComputedStyle(tip).display === "block" && box(tip).left >= 0 && box(tip).right <= innerWidth;
check("the focus of a row shows its numbers", shown || !document.hasFocus(), [document.hasFocus(), tip?.textContent]);
first?.blur();

click(".bench details summary");
check("the table has a row for each case", await until(() => $$(".numbers tbody tr").length > 0), $$(".numbers tbody tr").length);
click(".bench details summary");
