// What a component's blocks are spaced by, on a page that resets nothing.
//
// A component sets the margins of every part it renders as a block the browser
// spaces ("No component leans on the page's reset", in `AGENTS.md`). A
// paragraph, a heading, a list, a figure and a quotation each come with margins
// of their own, and the site's shell takes most of them away with a reset of
// its own. A consumer's page need not have one. There a hint under a checkbox
// stood a line away from its label, a list's note pushed its options down, and
// a heading kept a gap under it that the site's headings do not have. Nothing on
// the site showed it, because the site resets.
//
// So each part is measured twice with the site's reset gone: as the browser
// spaces it, and with a reset of the kind a consumer's page may carry laid over
// it. A part whose component sets its spacing is the same in both.
//
// AND THE PAGE'S OWN SPACING STILL WINS. What a component only takes from the
// browser is a zero in the `noctua-defaults` layer, which every rule of the
// page's beats, so a page that spaces a paragraph with a utility in a layer of
// its own keeps that spacing. Each part is drawn under such a rule as well.
//
// TWO WAYS, because neither alone sees every part:
//
// 1. EVERY PAGE THE SITE BUILDS, and the page of conformance cases, which loads
//    no stylesheet of the site's and drives both halves. A part is measured
//    where its component put it, under every rule that reaches it there.
// 2. EVERY PART EITHER HALF CAN RENDER, read off their generated sources and
//    off the scripts that build parts on a reader's request, rendered on its
//    own. A list's note, a summary under a table and a dialog's title are
//    built where no page shows them until a reader asks.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

import { showParts, url, walker } from "./pages.js";

// Every walk in this file declares its tests through this line, so that a
// report names this file rather than `pages.js` (`walker` says why).
const walk = walker((title, fn) => test(title, fn));

const root = fileURLToPath(new URL("../..", import.meta.url));

/** The blocks a browser spaces by itself, by margin or by indent. */
const SPACED = [
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "menu",
  "dl",
  "dd",
  "figure",
  "blockquote",
  "pre",
  "fieldset",
  "hr",
];

/** What a consumer's reset may say, laid over the page last. */
const RESET = `${SPACED.join(", ")} { margin: 0; padding: 0 }`;

/** Every page the site builds, read off the built site as `seats.spec.js` does. */
const BUILT = `${root}docs-site/dist/en/`;
const PAGES = readdirSync(BUILT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(`${BUILT}${entry.name}/index.html`))
  .map((entry) => [entry.name, `${entry.name}/`])
  .sort();

/** The page of conformance cases: both halves, and no stylesheet of the site's. */
const CASES = "/conformance/";

/**
 * Every part either half renders as a spaced block, as `tag.class`, read off
 * the generated sources and the scripts.
 *
 * A PART WHOSE CLASS IS WORKED OUT AT RUN TIME IS NOT HERE. A component's own
 * block, whose class carries its props, is on that component's page, which the
 * walk measures, and so is a part whose tag is a prop, such as a disclosure's
 * heading.
 */
function parts() {
  const tags = SPACED.join("|");
  const found = new Map();
  const add = (tag, names, where) => {
    // A class the source writes whole, and not one with a hole in it.
    const classes = names
      .split(/\s+/)
      .filter((name) => name.startsWith("nd-") && !/[^a-z0-9-]/.test(name));
    if (classes.length === 0) return;
    const key = `${tag}.${classes.join(".")}`;
    if (!found.has(key)) found.set(key, { tag, classes, where: new Set() });
    found.get(key).where.add(where);
  };
  const files = (dir, ext) =>
    readdirSync(`${root}${dir}`)
      .filter((name) => name.endsWith(ext))
      .map((name) => [name, readFileSync(`${root}${dir}${name}`, "utf8")]);

  // React: `h("p", { className: "nd-…" … })`, its props on one line or many.
  const react = new RegExp(`h\\(\\s*"(${tags})"\\s*,\\s*\\{([^{}]*?)className:\\s*"([^"]+)"`, "g");
  for (const [name, text] of files("packages/react/src/components/", ".js")) {
    for (const match of text.matchAll(react)) add(match[1], match[3], `react ${name}`);
  }

  // Dioxus: `p { class: "nd-…" … }`, its attributes on the line or below it.
  const opens = new RegExp(`^\\s*(${tags}) \\{(.*)$`);
  for (const [name, text] of files("crates/noctua-design/src/components/", ".rs")) {
    const lines = text.split("\n");
    lines.forEach((line, at) => {
      const open = opens.exec(line);
      if (!open) return;
      const named = (text) => /^\s*class: "([^"]*)"/.exec(text);
      const inline = named(open[2]);
      if (inline) return add(open[1], inline[1], `dioxus ${name}`);
      for (const next of lines.slice(at + 1, at + 12)) {
        const own = named(next);
        if (own) return add(open[1], own[1], `dioxus ${name}`);
        // An element's attributes come before what it holds, so a line that
        // opens or closes a block is past them, and a class below it is a
        // child's.
        if (/[{}]\s*$/.test(next) || /^\s*\}/.test(next)) return;
      }
    });
  }

  // A script: `x = document.createElement("p"); x.className = "nd-…"`.
  const built = new RegExp(
    `(\\w+) = document\\.createElement\\("(${tags})"\\);\\s*\\1\\.className = "([^"]+)"`,
    "g",
  );
  for (const [name, text] of files("crates/noctua-design-runtime/src/", ".js")) {
    for (const match of text.matchAll(built)) add(match[2], match[3], `runtime ${name}`);
  }
  return found;
}

const PARTS = parts();

/**
 * Parts each reading of the sources has to find, one per way of writing them.
 * A reading that finds none of these has stopped reading, and an empty list
 * of parts is a list every component passes.
 */
const KNOWN = {
  "p.nd-choice-hint": "react checkbox.js",
  "p.nd-pagination-summary": "dioxus pagination.rs",
  "p.nd-otp-field-note": "dioxus otp_field.rs",
  "p.nd-select-note": "runtime select.js",
  "ul.nd-date-input-list": "runtime date-input.js",
};

/**
 * Takes the site's reset away: every rule of its shell that spaces bare tags.
 * Says which tags it took them off, so a reset that moved is not a reset left
 * in place.
 */
async function withoutTheSitesReset(page) {
  return page.evaluate(() => {
    const taken = [];
    for (const sheet of document.styleSheets) {
      if (!sheet.href?.endsWith("/assets/shell.css")) continue;
      for (let at = sheet.cssRules.length - 1; at >= 0; at -= 1) {
        const rule = sheet.cssRules[at];
        if (!/^[a-z0-9]+(\s*,\s*[a-z0-9]+)*$/.test(rule.selectorText ?? "")) continue;
        if (!/margin|padding/.test(rule.style.cssText)) continue;
        taken.push(...rule.selectorText.split(/\s*,\s*/));
        sheet.deleteRule(at);
      }
    }
    return taken;
  });
}

/**
 * Each part under `scope` that a component's stylesheet names, measured as the
 * browser spaces it and again under `reset`, as the parts that differ.
 *
 * A COMPONENT'S PART, AND NOT THE SITE'S. An example may lay out a sample of
 * its own with a class of a component on it, and the site's shell spaces that
 * sample. A part with any class the components' stylesheet does not name is
 * the site's.
 */
async function differences(page, scope, reset, tags) {
  return page.evaluate(
    async ([scope, reset, tags]) => {
      const href = [...document.styleSheets].find((sheet) =>
        sheet.href?.endsWith("/components.css"),
      ).href;
      const css = await (await fetch(href)).text();
      const named = new Map();
      const known = (name) => {
        if (!named.has(name)) named.set(name, new RegExp(`\\.${name}(?![\\w-])`).test(css));
        return named.get(name);
      };
      const read = (element) => {
        const style = getComputedStyle(element);
        const sides = (what) =>
          ["Top", "Right", "Bottom", "Left"].map((side) => style[`${what}${side}`]).join(" ");
        return `margin ${sides("margin")}, padding ${sides("padding")}`;
      };
      const measured = [...document.querySelectorAll(scope)].filter((element) => {
        if (!element.matches(tags)) return false;
        const classes = [...element.classList];
        return classes.length > 0 && classes.every(known);
      });
      const before = measured.map(read);
      const style = document.createElement("style");
      style.textContent = reset;
      document.head.append(style);
      const after = measured.map(read);
      style.remove();
      const key = (element) =>
        `${element.tagName.toLowerCase()}.${[...element.classList].join(".")}`;
      const found = new Set();
      measured.forEach((element, at) => {
        if (before[at] !== after[at]) found.add(`${key(element)}: ${before[at]} | ${after[at]}`);
      });
      return { differ: [...found].sort(), seen: [...new Set(measured.map(key))] };
    },
    [scope, reset, tags.join(", ")],
  );
}

walk(
  "a component spaces its own blocks",
  {
    pages: PAGES,
    tally: (results) => {
      const seen = new Set(results.flat());
      // A walk that measured nothing passes every page. These are blocks
      // whose component is on its own page, one of each tag.
      for (const part of [
        "p.nd-paragraph",
        "ul.nd-list",
        "dl.nd-list",
        "blockquote.nd-blockquote",
        "pre.nd-codeblock",
      ]) {
        expect(seen, `the walk never measured ${part}`).toContain(part);
      }
    },
  },
  async ({ page, path }) => {
    await page.goto(url(path));
    await showParts(page);
    expect(await withoutTheSitesReset(page), "the site's reset was not found").toContain("p");
    const { differ, seen } = await differences(page, ".nd-example-stage *", RESET, SPACED);
    expect(
      differ,
      "parts a page's reset spaces, as the browser spaces them | under a reset",
    ).toEqual([]);
    return seen.map((key) => key.split(".").slice(0, 2).join("."));
  },
);

test("both halves space their own blocks on a page that resets nothing", async ({ page }) => {
  await page.goto(CASES);
  // The React half mounts after the page loads, as `cases.spec.js` waits for it.
  await page.waitForFunction(() => document.documentElement.dataset.ndReact !== undefined);
  const react = await page.evaluate(() => document.documentElement.dataset.ndReact);
  const halves = react === "mounted" ? ["dioxus", "react"] : ["dioxus"];
  if (react === "mounted") {
    // Mounted is asked for, and drawn a turn later: every case the Dioxus half
    // drew, the React half has drawn too before anything is measured.
    await page.waitForFunction(() => {
      const drawn = (half) =>
        [...document.querySelectorAll(`[data-nd-impl="${half}"]`)].filter(
          (slot) => slot.children.length > 0,
        ).length;
      return drawn("react") === drawn("dioxus");
    });
  } else {
    test.info().annotations.push({
      type: "issue",
      description: "the React bundle is absent, so only the Dioxus half was measured",
    });
  }
  const measured = [];
  for (const half of halves) {
    const { differ, seen } = await differences(page, `[data-nd-impl="${half}"] *`, RESET, SPACED);
    expect(seen.length, `no part of the ${half} half was measured`).toBeGreaterThan(0);
    expect(
      differ,
      `the ${half} half: parts a page's reset spaces, as the browser spaces them | under a reset`,
    ).toEqual([]);
    measured.push(seen.sort());
  }
  if (measured.length === 2) {
    expect(measured[1], "the two halves render other blocks").toEqual(measured[0]);
  }
});

test("the sources are read for every part they render", () => {
  for (const [part, where] of Object.entries(KNOWN)) {
    expect([...(PARTS.get(part)?.where ?? [])], `${part} was not read off ${where}`).toContain(
      where,
    );
  }
});

test("every part either half renders spaces itself, on its own", async ({ page }) => {
  await page.goto(CASES);
  const differ = await page.evaluate(
    ([parts, reset]) => {
      const box = document.createElement("div");
      document.body.append(box);
      const read = (element) => {
        const style = getComputedStyle(element);
        const sides = (what) =>
          ["Top", "Right", "Bottom", "Left"].map((side) => style[`${what}${side}`]).join(" ");
        return `margin ${sides("margin")}, padding ${sides("padding")}`;
      };
      const made = parts.map(([tag, classes]) => {
        const element = document.createElement(tag);
        element.className = classes.join(" ");
        element.textContent = "Text";
        box.append(element);
        return element;
      });
      const before = made.map(read);
      const style = document.createElement("style");
      style.textContent = reset;
      document.head.append(style);
      const after = made.map(read);
      style.remove();
      box.remove();
      return parts
        .map(([tag, classes], at) =>
          before[at] === after[at]
            ? null
            : `${tag}.${classes.join(".")}: ${before[at]} | ${after[at]}`,
        )
        .filter(Boolean);
    },
    [[...PARTS.values()].map(({ tag, classes }) => [tag, classes]), RESET],
  );
  expect(differ, "parts a page's reset spaces, as the browser spaces them | under a reset").toEqual(
    [],
  );
});

/**
 * Blocks whose class a body works out at run time, which `parts()` cannot read
 * off the sources: the components a page writes most, each on its own.
 */
const WRITTEN = [
  ["p", ["nd-paragraph"]],
  ["h2", ["nd-heading"]],
  ["ul", ["nd-list"]],
  ["ol", ["nd-list"]],
  ["dl", ["nd-list"]],
  ["blockquote", ["nd-blockquote"]],
  ["h3", ["nd-disclosure-text"]],
];

/**
 * The sides no rule of the page's in a layer moves, because the component
 * zeroes them outside any layer, as 0.4.0 shipped them. A page's layered rule
 * never reached these, so they are left as they were: moving one into
 * `noctua-defaults` is a change of its own, with its own release note.
 */
const UNLAYERED = {
  "blockquote.nd-blockquote": "top right bottom left",
  "figure.nd-codeblock-figure": "top right bottom left",
  "h1.nd-fieldset-heading": "top right bottom left",
  "h2.nd-dialog-title": "top right bottom left",
  "h2.nd-error-summary-title": "top right bottom left",
  "h2.nd-popover-title": "top right bottom left",
  "h2.nd-task-flow-heading": "top right bottom left",
  "p.nd-carousel-counter": "top right bottom left",
  "p.nd-color-picker-note": "top right bottom left",
  "p.nd-date-picker-status": "top right bottom left",
  "p.nd-dialog-mark": "top right bottom left",
  "p.nd-dialog-note": "top right bottom left",
  "p.nd-dialog-requester": "top right bottom left",
  "p.nd-error-summary-description": "bottom",
  "p.nd-field-error": "top right bottom left",
  "p.nd-field-hint": "top right bottom left",
  "p.nd-file-input-note": "top right bottom left",
  "p.nd-input-counter": "top right bottom left",
  "p.nd-key-capture-refusal": "top right bottom left",
  "p.nd-label.nd-identifier": "top right bottom left",
  "p.nd-lineage-empty": "top right bottom left",
  "p.nd-otp-field-note": "top right bottom left",
  "p.nd-table-summary": "top right bottom left",
  "p.nd-task-flow-progress-text": "top right bottom left",
  "p.nd-textarea-counter": "top right bottom left",
  "p.nd-time-input-note": "top right bottom left",
  "ul.nd-carousel-track": "top right bottom left",
  "ul.nd-color-picker-code-list": "top right bottom left",
  "ul.nd-color-picker-committed": "top right bottom left",
  "ul.nd-color-picker-swatches": "top right bottom left",
  "ul.nd-date-input-list": "top right bottom left",
  "ul.nd-error-summary-list": "bottom",
  "ul.nd-file-input-list": "top right bottom left",
  "ul.nd-option-group-list": "top right bottom left",
  "ul.nd-option-list-items": "top right bottom left",
  "ul.nd-pagination-list": "top right bottom left",
  "ul.nd-search-group-list": "top right bottom left",
  "ul.nd-search-recent-list": "top right bottom left",
  "ul.nd-search-results": "top right bottom left",
  "ul.nd-select-group-list": "top right bottom left",
  "ul.nd-select-list": "top right bottom left",
  "ul.nd-table-columns-list": "top right bottom left",
  "ul.nd-table-export-list": "top right bottom left",
  "ul.nd-tag-picker-list": "top right bottom left",
  "ul.nd-tag-picker-tags": "top right bottom left",
  "ul.nd-tree-group": "top right bottom left",
};

/**
 * The sides of each part that a rule in a layer of the page's, spacing every
 * side, leaves at zero, keyed `tag.class`. The page names its layer after the
 * system's sheets, as the READMEs ask, or, with `first`, before them.
 */
async function layeredZeros(page, first) {
  await page.goto(CASES);
  const zeros = await page.evaluate(
    ([parts, first]) => {
      const box = document.createElement("div");
      document.body.append(box);
      const sheet = document.createElement("style");
      sheet.textContent =
        "@layer nd-probe-page { [data-nd-probe-page] { margin: var(--noctua-space-6); } }";
      if (first) document.head.prepend(sheet);
      else document.head.append(sheet);
      const found = [];
      for (const [tag, classes] of parts) {
        const element = document.createElement(tag);
        element.className = classes.join(" ");
        element.dataset.ndProbePage = "";
        element.textContent = "Text";
        box.append(element);
        const style = getComputedStyle(element);
        const lost = ["Top", "Right", "Bottom", "Left"].filter(
          (side) => Number.parseFloat(style[`margin${side}`]) === 0,
        );
        if (lost.length > 0) found.push([`${tag}.${classes.join(".")}`, lost.join(" ").toLowerCase()]);
        element.remove();
      }
      sheet.remove();
      box.remove();
      return found;
    },
    [[...[...PARTS.values()].map(({ tag, classes }) => [tag, classes]), ...WRITTEN], first],
  );
  return Object.fromEntries(zeros.sort(([one], [other]) => one.localeCompare(other)));
}

test("a page's rule in a layer of its own spaces what a component took from the browser", async ({ page }) => {
  // A PATCH RELEASE DOES NOT TAKE A PAGE'S SPACING AWAY. A component zeroes the
  // margins a browser gives a paragraph, a heading or a list, and a page that
  // spaces one with a rule of its own in a cascade layer, as every utility of
  // Tailwind's is, must still win. An author rule outside any layer beats every
  // layer whatever its weight, so a zero written outside one undid `mt-4` on a
  // paragraph and `mb-6` on a heading. Each part is drawn on its own, with a
  // rule in a layer the page declares after the system's sheets spacing every
  // side, and a side that stays at zero is one the page lost.
  expect(
    await layeredZeros(page, false),
    "the sides of each part a page's layered rule does not move, past the ones 0.4.0 shipped so",
  ).toEqual(UNLAYERED);
});

test("a page's layers named before the system's sheets rank under its defaults, as the READMEs say", async ({ page }) => {
  // THE ORDER IS THE PAGE'S TO KEEP, AND IT IS NEW IN 0.4.1. A layer ranks by
  // where it is first named, and no sheet can rank below a layer a page has
  // already named, so a page that names its layers before it links these
  // sheets (an entry stylesheet importing Tailwind, linked before them) ranks
  // `noctua-defaults` over them, and every zero in it beats the page's spacing.
  // The READMEs ask for the order and say what happens without it; this holds
  // what they say, so a change that makes the order matter less, or more, is
  // seen here and they change with it.
  const first = await layeredZeros(page, true);
  for (const [part, sides] of Object.entries(UNLAYERED)) {
    expect(first[part], `${part} loses what it lost with the page's layer named after`).toBe(sides);
  }
  const layered = Object.fromEntries(Object.entries(first).filter(([part]) => !(part in UNLAYERED)));
  expect(layered, "the parts whose zeros are in the layer, beating a page's layer named before it").toMatchObject({
    "p.nd-paragraph": "top right bottom left",
    "ul.nd-list": "top right bottom left",
  });
});
