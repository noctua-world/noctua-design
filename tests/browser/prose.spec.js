// The reading column, and the document rhythm `flow` gives it.
//
// WHAT IS BEING GUARDED. `Prose { flow }` is how the interface draws a help
// page from its closed Markdown subset (`NOCTUA.md §12.16`): a run of blocks
// nobody spaced by hand. The example on `/prose/` holds every construct of the
// subset, and it is the fixture a change to any of them is looked at against,
// so the first claim here is that it still holds all of them. The rest is
// geometry, measured rather than read off a stylesheet: where each block lands.

import { expect, test } from "@playwright/test";

import { url } from "./pages.js";

const PAGE = "prose/";
const FLOW = ".nd-prose-block[data-nd-flow='true']";

/** A token's length in pixels, measured on a box and not parsed off a string. */
async function token(page, name) {
  return page.evaluate((property) => {
    const probe = document.createElement("div");
    probe.style.position = "absolute";
    probe.style.blockSize = `var(${property})`;
    document.body.append(probe);
    const size = probe.getBoundingClientRect().height;
    probe.remove();
    return size;
  }, name);
}

/** Every block of the flow, with its edges and what it is. */
async function blocks(page) {
  return page.locator(FLOW).first().evaluate((flow) => {
    const box = flow.getBoundingClientRect();
    return {
      top: box.top,
      blocks: [...flow.children].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          what: el.matches(".nd-heading")
            ? "heading"
            : el.matches(".nd-divider")
              ? "break"
              : "block",
          top: r.top,
          bottom: r.bottom,
        };
      }),
    };
  });
}

test("the flow example holds every construct of the Markdown subset", async ({ page }) => {
  await page.goto(url(PAGE));
  const flow = page.locator(FLOW).first();
  await expect(flow).toBeVisible();
  // THE CLOSED SUBSET, ONE SELECTOR EACH. A construct dropped from the
  // fixture is a construct whose drawing nobody looks at again.
  const constructs = {
    "a heading": ":scope > h3.nd-heading",
    "a second level of heading": ":scope > h4.nd-heading",
    "a paragraph": ":scope > p.nd-paragraph",
    emphasis: "em",
    "strong text": "strong",
    "inline code": "p code, li code",
    "a link": "a[href]",
    "a list inside a list": "ul ul",
    "a block quote": "blockquote",
    "a fenced block of code": ".nd-codeblock",
    "a table": "table",
    "a thematic break": ":scope > .nd-divider",
  };
  for (const [name, selector] of Object.entries(constructs)) {
    expect(await flow.locator(selector).count(), `the fixture has no ${name}`).toBeGreaterThan(0);
  }
});

test("a heading sits nearer what it heads than what it ends, and nothing is above the first block", async ({
  page,
}) => {
  await page.goto(url(PAGE));
  const { top, blocks: all } = await blocks(page);
  expect(all.length, "the flow drew too few blocks to say anything").toBeGreaterThan(6);
  expect(Math.abs(all[0].top - top), "room was left above the first block").toBeLessThanOrEqual(1);

  // THE ROOM ITSELF, NOT ONLY WHICH SIDE HAS MORE. A column with no flow
  // also leaves a heading more room above than below, because its gap and the
  // heading's own margin add up there, so the claim is the two tokens: a
  // heading's room above a third level or deeper, and a gap's below.
  const [above, below] = [
    await token(page, "--noctua-space-heading"),
    await token(page, "--noctua-space-gap"),
  ];
  let headings = 0;
  for (let at = 1; at < all.length - 1; at += 1) {
    if (all[at].what !== "heading") continue;
    headings += 1;
    const over = all[at].top - all[at - 1].bottom;
    const under = all[at + 1].top - all[at].bottom;
    expect(under, "a heading is no nearer what it heads than what it ends").toBeLessThan(over);
    expect(Math.abs(over - above), "the room above a heading is not a heading's").toBeLessThanOrEqual(1);
    expect(Math.abs(under - below), "the room under a heading is not a gap's").toBeLessThanOrEqual(1);
  }
  expect(headings, "no heading inside the flow to measure").toBeGreaterThan(0);
});

test("two blocks are a paragraph's room apart, and a break keeps at least that", async ({ page }) => {
  await page.goto(url(PAGE));
  const room = await token(page, "--noctua-space-paragraph");
  const { blocks: all } = await blocks(page);
  let measured = 0;
  for (let at = 1; at < all.length; at += 1) {
    const [before, after] = [all[at - 1], all[at]];
    const gap = after.top - before.bottom;
    if (before.what === "break" || after.what === "break") {
      expect(gap, "a break is closer to a block than a paragraph's room").toBeGreaterThanOrEqual(
        room - 1,
      );
    } else if (before.what === "block" && after.what === "block") {
      expect(Math.abs(gap - room), "two blocks are not a paragraph's room apart").toBeLessThanOrEqual(
        1,
      );
      measured += 1;
    }
  }
  expect(measured, "no two plain blocks in a row to measure").toBeGreaterThan(2);
});

test("without flow the column keeps its one gap", async ({ page }) => {
  await page.goto(url(PAGE));
  const room = await token(page, "--noctua-space-paragraph");
  const gaps = await page
    .locator(".nd-prose-block:not([data-nd-flow='true'])")
    .evaluateAll((els) => els.map((el) => Number.parseFloat(getComputedStyle(el).rowGap)));
  expect(gaps.length).toBeGreaterThan(0);
  for (const gap of gaps) expect(Math.abs(gap - room)).toBeLessThanOrEqual(0.5);
});

test("a first or second level heading in a flow has a section's room above it", async ({ page }) => {
  // THE FIXTURE CANNOT HOLD ONE. The page has its own first and second level
  // headings, so the subset's `#` and `##` are drawn a level down there, and a
  // rule for the two levels nobody draws on this page is a rule nothing
  // measures. So the flow is given one of each, in place of a heading it
  // already has, with the same classes and attributes.
  await page.goto(url(PAGE));
  const section = await token(page, "--noctua-space-section");
  const below = await token(page, "--noctua-space-gap");
  expect(section, "the page declares no section room").toBeGreaterThan(0);
  for (const level of ["h1", "h2"]) {
    const room = await page.locator(FLOW).first().evaluate((flow, tag) => {
      const old = flow.querySelector(":scope > .nd-heading:not(:first-child)");
      const heading = document.createElement(tag);
      for (const { name, value } of old.attributes) heading.setAttribute(name, value);
      heading.textContent = old.textContent;
      old.replaceWith(heading);
      const at = heading.getBoundingClientRect();
      const room = {
        over: at.top - heading.previousElementSibling.getBoundingClientRect().bottom,
        under: heading.nextElementSibling.getBoundingClientRect().top - at.bottom,
      };
      heading.replaceWith(old);
      return room;
    }, level);
    expect(Math.abs(room.over - section), `the room above an ${level} is not a section's`).toBeLessThanOrEqual(1);
    expect(Math.abs(room.under - below), `the room under an ${level} is not a gap's`).toBeLessThanOrEqual(1);
  }
});

// ROOM FOR WHAT IS WIDER THAN A LINE. `Prose { wide }` lets a table, a block of
// code and a picture take the width of the column while the text keeps the
// measure, and the example on `/prose/` holds one of each: a table of more
// columns than the measure holds, a line of code longer than it, a short block
// that stays at it, and a picture with a sentence under it. Every claim is a
// width read off a box, against the column and against the measure measured in
// the paragraph's own font.

const WIDE = ".nd-prose-block[data-nd-wide='true']";

/**
 * The wide example's column, its measure, and the box of every block in it:
 * the Dioxus half's, or with `react` the one React drew into the slot.
 */
async function wideBlocks(page, { off = false, measure = null, react = false } = {}) {
  return page.locator(react ? `[data-nd-react-slot] ${WIDE}` : WIDE).first().evaluate(
    async (column, [off, measure]) => {
      if (off) column.removeAttribute("data-nd-wide");
      if (measure) column.setAttribute("data-nd-measure", measure);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const style = getComputedStyle(column);
      const box = column.getBoundingClientRect();
      const inner = box.width - Number.parseFloat(style.paddingInlineStart) - Number.parseFloat(style.paddingInlineEnd);
      const paragraph = column.querySelector(":scope > .nd-paragraph");
      const probe = document.createElement("div");
      probe.style.position = "absolute";
      probe.style.inlineSize = `var(${measure === "lead" ? "--noctua-measure-lead" : "--noctua-measure"})`;
      paragraph.append(probe);
      const cap = probe.getBoundingClientRect().width;
      probe.remove();
      const width = (el) => el.getBoundingClientRect().width;
      const scroller = (el) => el.querySelector(".nd-table-scroll, .nd-codeblock-code");
      const table = column.querySelector(":scope > .nd-table-frame");
      // What the table's columns need at their narrowest, whatever box holds it.
      const held = table.querySelector(".nd-table");
      const was = held.style.inlineSize;
      held.style.inlineSize = "min-content";
      const tableNeeds = width(held);
      held.style.inlineSize = was;
      const [long, short] = [...column.querySelectorAll(":scope > .nd-codeblock-figure")];
      const line = long.querySelector(".nd-codeblock-code");
      const picture = column.querySelector(":scope > .nd-image");
      const out = {
        column: inner,
        measure: cap,
        paragraphs: [...column.querySelectorAll(":scope > .nd-paragraph")].map(width),
        table: { width: width(table), needs: tableNeeds, scrolls: scroller(table).scrollWidth > scroller(table).clientWidth + 1 },
        long: { width: width(long), line: line.scrollWidth, scrolls: line.scrollWidth > line.clientWidth + 1 },
        short: width(short),
        picture: width(picture),
        caption: width(picture.querySelector(".nd-image-caption")),
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
      if (off) column.setAttribute("data-nd-wide", "true");
      if (measure) column.setAttribute("data-nd-measure", "default");
      return out;
    },
    [off, measure],
  );
}

test("a wide column lets its table, its code and its picture take the column, and the text keeps the measure", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1460, height: 900 });
  await page.goto(url(PAGE));
  const at = await wideBlocks(page);
  // THE EXAMPLE HAS TO BE ABLE TO SAY IT. A column no wider than the measure,
  // or a table and a line that fit inside it, would pass every claim below.
  expect(at.column, "the column is no wider than the measure").toBeGreaterThan(at.measure + 100);
  expect(at.table.needs, "the table fits the measure, so it shows nothing").toBeGreaterThan(at.measure + 1);
  expect(at.long.line, "the long line fits the measure, so it shows nothing").toBeGreaterThan(at.measure + 1);

  for (const width of at.paragraphs) {
    expect(Math.abs(width - at.measure), "a paragraph left the measure").toBeLessThanOrEqual(1);
  }
  expect(Math.abs(at.table.width - at.column), "the table's frame is not the column").toBeLessThanOrEqual(1);
  expect(at.table.scrolls, "the table scrolls inside a column that holds it").toBe(false);
  expect(Math.abs(at.picture - at.column), "the picture does not fill the column").toBeLessThanOrEqual(1);
  // THE CAPTION IS A SENTENCE. It keeps the measure of its own, smaller face,
  // so it stands inside the paragraph's measure and well inside the picture.
  expect(at.caption, "the picture's caption left the measure").toBeLessThanOrEqual(at.measure + 1);
  // A BLOCK OF CODE IS AS WIDE AS ITS LONGEST LINE, from the measure up. The
  // line fits this column, so the block neither scrolls nor stretches to it.
  expect(at.long.scrolls, "the long line scrolls inside a column that holds it").toBe(false);
  expect(at.long.width, "the long block stayed at the measure").toBeGreaterThan(at.measure + 1);
  expect(at.long.width, "the long block is wider than its line, so it stretched").toBeLessThan(at.column - 1);
  expect(Math.abs(at.short - at.measure), "a short block of code left the measure").toBeLessThanOrEqual(1);
  expect(at.page, "the page scrolls sideways").toBeLessThanOrEqual(0);
});

test("a wide block in a column narrower than it scrolls inside the column, and the page does not", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto(url(PAGE));
  const at = await wideBlocks(page);
  expect(at.long.line, "the long line fits this column, so it shows nothing").toBeGreaterThan(at.column + 1);
  expect(Math.abs(at.long.width - at.column), "the long block is not the column").toBeLessThanOrEqual(1);
  expect(at.long.scrolls, "the long line does not scroll at the column").toBe(true);
  expect(Math.abs(at.short - at.measure), "a short block of code left the measure").toBeLessThanOrEqual(1);
  expect(at.page, "the page scrolls sideways").toBeLessThanOrEqual(0);
});

test("a column that does not ask for wide holds every block to the measure, as it did", async ({ page }) => {
  // THE MARKUP A COLUMN WROTE BEFORE `wide`: the same blocks with the
  // attribute taken away. Every one of them is back at the measure, and what
  // is wider than it scrolls in its own box, which is the picture 0.4.0 drew.
  await page.setViewportSize({ width: 1460, height: 900 });
  await page.goto(url(PAGE));
  const at = await wideBlocks(page, { off: true });
  for (const [name, width] of [
    ["the table's frame", at.table.width],
    ["the long block of code", at.long.width],
    ["the short block of code", at.short],
    ["the picture", at.picture],
  ]) {
    expect(Math.abs(width - at.measure), `${name} left the measure`).toBeLessThanOrEqual(1);
  }
  expect(at.table.scrolls, "the table fits the measure, so it shows nothing").toBe(true);
  expect(at.long.scrolls, "the long line fits the measure, so it shows nothing").toBe(true);
});

test("under the lead measure a short block of code keeps that measure, and under none wide changes nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1460, height: 900 });
  await page.goto(url(PAGE));
  const lead = await wideBlocks(page, { measure: "lead" });
  expect(lead.measure, "the lead measure is not the narrower one").toBeLessThan((await wideBlocks(page)).measure);
  for (const width of lead.paragraphs) {
    expect(Math.abs(width - lead.measure), "a paragraph left the lead measure").toBeLessThanOrEqual(1);
  }
  expect(Math.abs(lead.short - lead.measure), "a short block of code left the lead measure").toBeLessThanOrEqual(1);
  expect(Math.abs(lead.table.width - lead.column), "the table's frame is not the column").toBeLessThanOrEqual(1);
  expect(Math.abs(lead.picture - lead.column), "the picture does not fill the column").toBeLessThanOrEqual(1);
  expect(lead.caption, "the picture's caption left the lead measure").toBeLessThanOrEqual(lead.measure + 1);

  // UNDER `none` EVERY BLOCK HAS THE COLUMN ALREADY, so the attribute moves
  // nothing: the same widths with it and without it.
  const [on, off] = [
    await wideBlocks(page, { measure: "none" }),
    await wideBlocks(page, { measure: "none", off: true }),
  ];
  for (const key of ["table", "long", "short", "picture", "caption"]) {
    const [a, b] = [on[key].width ?? on[key], off[key].width ?? off[key]];
    expect(Math.abs(a - b), `${key} moved under measure none`).toBeLessThanOrEqual(0.5);
  }
});

// THE SAME COLUMN IN BOTH HALVES. React draws the example into a slot inside
// the stage, and a slot sized to what it holds would size the column to its
// longest line of code, so the column would pass the stage in a narrow window
// and stop short of it in a wide one. One test per width, because the site
// remembers the half a reader chose, and a page opened in React would be
// switched back to Dioxus by the press that should leave it.
for (const width of [1000, 1460]) {
  test(`the React half of the wide example puts every block where the Dioxus half does, at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(url(PAGE));
    const dioxus = await wideBlocks(page);
    // The site's switcher mounts without fetching the components it keeps out
    // of the first chunk, so a block of code draws nothing in React on the
    // site. This fetches CodeBlock's into the module the switcher uses, so the
    // test measures the column and not that gap.
    await page.evaluate(async () => {
      const base = document.documentElement.getAttribute("data-noctua-base") || "";
      const react = await import(`${base}assets/react/example-react.js`);
      await react.preload(["CodeBlock"]);
    });
    const stage = page.locator("[data-nd-example]", { has: page.locator(WIDE) }).first();
    await page.locator('[data-nd-action="impl"]').click();
    await stage.scrollIntoViewIfNeeded();
    await expect(stage).toHaveAttribute("data-nd-showing", "react", { timeout: 20000 });
    await expect(stage.locator(`[data-nd-react-slot] ${WIDE} > .nd-codeblock-figure`)).toHaveCount(2);
    const react = await wideBlocks(page, { react: true });
    expect(Math.abs(react.column - dioxus.column), `at ${width} the React column is not the Dioxus one`).toBeLessThanOrEqual(0.5);
    for (const [name, a, b] of [
      ["the table's frame", react.table.width, dioxus.table.width],
      ["the long block of code", react.long.width, dioxus.long.width],
      ["the short block of code", react.short, dioxus.short],
      ["the picture", react.picture, dioxus.picture],
      ["the picture's caption", react.caption, dioxus.caption],
    ]) {
      expect(Math.abs(a - b), `at ${width} ${name} is not where Dioxus put it`).toBeLessThanOrEqual(0.5);
    }
    expect(react.long.scrolls, `at ${width} the long line scrolls in one half only`).toBe(dioxus.long.scrolls);
    expect(react.page, `at ${width} the page scrolls sideways under React`).toBeLessThanOrEqual(0);
  });
}
