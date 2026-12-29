// A `fit` table: a table while its columns, at their least, fit its box, and
// stacked while they do not, at any width.
//
// WHAT IS ASKED. `dist/table.js` lays the table out at its least and writes
// `data-nd-fit`. This file asks that the judgement holds what it claims, as a
// reader sees it: judged a table, it scrolls nothing sideways, stands no
// fraction of a pixel past its box and breaks no word inside, a fragment of
// code included; judged stacked, a box narrower than its least would have
// scrolled, every value is named by its label, and nothing stands past the
// box, a value with no break in it included. At boxes of 320, 600, 800 and
// 1280 pixels, a pixel either side of its least and a sixty-fourth of one
// under it, in en and pt-BR, at a scale of 1 and 1.75, and again on every
// frame of a box that changes width, where it is laid out at its least on none
// of them, as a face arrives late, enhanced as it starts loading or while it
// loads, or fails to, as its root's text size, the page's zoom or the zoom it says on its
// root changes, as what the table holds changes, a fold in a cell a reader
// opens or closes included, and as a page draws it again in another font or
// once a face arrived while it was released, and not when a page draws it
// again as it was, released before what it holds and enhanced after it; a
// class a page changes while it is released is measured; enhanced or changed
// while it is not drawn, it is measured once it is shown; a box a page narrows
// for a frame and gives back leaves it to that box. And in a browser that
// draws its scrollbars: a table while its room holds its least, and stacked, a
// table again only once its box holds its least and two scrollbars more, which
// is all the band costs, of the width they are at each zoom; a table whose own
// drawing brings scrollbars, under a `height`, in a page, or both, settles and
// never turns frame after frame, and one whose drawing brings three, under a
// `height` in a panel in a page, settles a scrollbar later, the table in the
// page's tree, in a shadow root or in a slot, where the page itself is the one
// that scrolls, at the browser's own zoom too, and in boxes that ask for the
// drawn scrollbar over a page whose own take no room; one in a box that
// asks for the drawn scrollbar over a page whose own take no room settles too,
// and in a page that asks for it once a table is judged; and one hidden once
// judged and shown again in the same box is what it was. A box a page pads or
// borders is judged on what they leave, and settles, with its scrollbars
// hidden and drawn; and where scrollbars take no room, a stacked table is held
// to its room, and settles, where its borders are laid out wider than its
// style says. A page's own observer around it, and in a browser that draws its
// scrollbars the one a second table's box is heard by, is told of a turn of
// its verdict at most once a turn, and of nothing while the verdict holds or
// around `auto`. Many tables a change reaches are laid out at their least
// together, then judged, then measured: as they are first drawn, as they turn,
// as a cell is written in each, as a face comes and as the window is zoomed.
// Told of faces they were measured in, they are laid out for nothing; a draw
// of them is three layouts however many there are; stacked, they read a
// scrollbar once for each ask, however their box moves; and what is around
// them is heard once for all, until the last is released.
//
// AND `auto`, `scroll` AND `stack` ARE 0.4.2'S. Every table on the page is
// laid out in each, with the sheet the site serves and with 0.4.2's table
// band (`tests/browser/table-0.4.2.css`) in place of its own, and every box of
// every part, and what lays each out, is the same; and driven by this script
// and by 0.4.2's (`tests/browser/table-0.4.2.js`), through a change of
// layout and of density, and every box, every pinned column's start and every
// attribute either writes is the same.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { released, servedAndReleased } from "./bands.js";
import { pageListeners, TOLD, TOLD_ONCE_LOADED } from "./faces.js";
import { OVERLAY_SCROLLBARS } from "./overlay.js";
import { OFFERED, PAGE, showParts, url } from "./pages.js";

/** The page's `fit` example. */
const FIT = '[data-nd-table="invoices-fit"]';

/** The widths a box is given, in a reader's order: narrowing, then widening. */
const WIDTHS = [1280, 800, 600, 320, 600, 800, 1280];

/**
 * A sixty-fourth of a pixel, the unit Chromium 150 and WebKitGTK 2.52.4 lay a
 * box out in: a box that much narrower than its least is narrower than it.
 */
const UNIT = 1 / 64;

/**
 * What the script reads a least to: Chromium 150 writes a computed length to
 * six figures. A box within that of its least may be judged either way.
 */
const READ = 0.005;

/** Opens the tables page in a locale, its folds open and the `fit` table in view. */
async function open(page, locale = "en") {
  await page.goto(url(PAGE.tables, locale));
  await showParts(page);
  await page.evaluate(() => document.fonts.ready);
  const table = page.locator(FIT);
  await table.scrollIntoViewIfNeeded();
  await expect(table).toHaveAttribute("data-nd-enhanced", "table");
  return table;
}

/**
 * Helpers put on `window` in the page, so each test reads the table one way:
 * `ndFit.width(px)` gives the table's frame a width, `ndFit.read()` says what
 * the table is now, and `ndFit.frames()` waits for two frames. Of the `fit`
 * example, or of the table `selector` names, in the document or in a shadow
 * root on the page, `window.ndRoot`.
 */
async function helpers(page, selector = FIT) {
  await page.evaluate((selector) => {
    const table = (window.ndRoot ?? document).querySelector(selector);
    const frame = table.closest(".nd-table-frame");
    const scroll = table.closest(".nd-table-scroll");
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    // WHERE THE SCRIPT LAYS THE TABLE OUT AT ITS LEAST, which is the work it
    // does only when what sets the least changes. It writes `inline-size:
    // min-content` on the table's `style` and takes it off again, and each
    // time it takes it off is counted here. `least` below takes the records of
    // its own writes away, so only the script's are counted.
    let laid = 0;
    const tally = (records) => {
      for (const record of records) if (record.oldValue?.includes("min-content")) laid += 1;
    };
    const layouts = new MutationObserver(tally);
    layouts.observe(table, { attributes: true, attributeFilter: ["style"], attributeOldValue: true });
    // And the faces the document has loaded, which a layout at the least
    // follows, and nothing about a box does.
    const loaded = () => [...document.fonts].filter((face) => face.status === "loaded").length;
    let since = { laid: 0, faces: loaded() };
    // The layouts at the least since the last reading, and the faces loaded since.
    const gauged = () => {
      tally(layouts.takeRecords());
      const out = { laid: laid - since.laid, faces: loaded() - since.faces };
      since = { laid, faces: loaded() };
      return out;
    };
    // The table's least, measured as a table, outside the script, unrounded:
    // this page draws it at no `scale()`, so its box as drawn is its layout.
    const least = () => {
      tally(layouts.takeRecords());
      const judged = table.getAttribute("data-nd-fit");
      const style = table.getAttribute("style");
      table.setAttribute("data-nd-fit", "table");
      table.style.setProperty("inline-size", "min-content", "important");
      const width = table.getBoundingClientRect().width;
      if (style === null) table.removeAttribute("style");
      else table.setAttribute("style", style);
      table.setAttribute("data-nd-fit", judged);
      layouts.takeRecords();
      return width;
    };
    // Each word drawn across two lines, in what a reader sees: a stacked
    // table's heading row is off the screen. A run of a language written with
    // no spaces is a word in a column's heading, which holds it whole, and in
    // a value it breaks where its language breaks, as under `auto`.
    const unspaced = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
    const broken = () => {
      const cut = [];
      const stacked = table.getAttribute("data-nd-fit") === "stack";
      for (const cell of table.querySelectorAll(".nd-table-cell, .nd-table-header-cell")) {
        const heading = cell.closest("thead") !== null;
        if (stacked && heading) continue;
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          // Nor what is not drawn, such as what a closed fold holds, which an
          // engine lays out in no width and so across as many lines as it has
          // letters.
          if (!node.parentElement.checkVisibility()) continue;
          for (const word of node.data.matchAll(/\S+/g)) {
            if (!heading && unspaced.test(word[0])) continue;
            const range = document.createRange();
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            const lines = new Set(
              [...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top)),
            );
            if (lines.size > 1) cut.push(word[0]);
          }
        }
      }
      return cut;
    };
    // The width the box gives the table, unrounded: its width as drawn, less
    // what a scrollbar and its borders take.
    const room = () => scroll.getBoundingClientRect().width - (scroll.offsetWidth - scroll.clientWidth);
    const read = () => {
      const box = scroll.getBoundingClientRect();
      const values = [...table.querySelectorAll("tbody .nd-table-cell")].filter((cell) => !cell.hidden);
      return {
        fit: table.getAttribute("data-nd-fit"),
        least: least(),
        client: room(),
        // How far the table stands past the box, which a table judged to fit
        // must not, by a fraction of a pixel either.
        over: table.getBoundingClientRect().width - room(),
        wide: scroll.scrollWidth > scroll.clientWidth + 1,
        tall: scroll.scrollHeight > scroll.clientHeight + 1,
        role: scroll.getAttribute("role"),
        stop: scroll.getAttribute("tabindex"),
        display: getComputedStyle(table).display,
        broken: broken(),
        // Labels drawn over values, and values that stand past the box.
        named: values.filter((cell) => {
          const label = cell.querySelector(".nd-table-label");
          return label && getComputedStyle(label).display !== "none" && label.textContent.trim() !== "";
        }).length,
        values: values.length,
        past: [...table.querySelectorAll("tbody .nd-table-value, tbody .nd-table-header-cell")]
          .filter((part) => {
            const range = document.createRange();
            range.selectNodeContents(part);
            const words = range.getBoundingClientRect();
            return words.width > 0 && (words.right > box.right + 1 || words.left < box.left - 1);
          })
          .map((part) => part.textContent.trim()),
      };
    };
    const width = async (px) => {
      frame.style.setProperty("inline-size", `${px}px`);
      frame.style.setProperty("max-inline-size", "none");
      frame.style.setProperty("flex", "none");
      await frames();
    };
    // WHAT THE WINDOW HEARS. A verdict written where the box's size is heard
    // changes that size, and an engine says so on the window ("ResizeObserver
    // loop completed with undelivered notifications"), which a page that
    // counts its errors counts.
    const errors = [];
    window.addEventListener("error", (event) => errors.push(event.message));
    window.ndFit = { table, frame, scroll, frames, least, read, width, gauged, errors };
  }, selector);
}

/**
 * A BOX THAT CHANGES WIDTH IS COMPARED WITH THE LEAST, AND LAYS NOTHING OUT.
 * The least follows what the table holds, the faces and font it is drawn in
 * and its zoom, and none of them moves with the box, so the script lays the
 * table out at its least for none of the widths a box is given: a drawer that
 * animates costs a comparison on each frame. Laid out on each delivery of a
 * box whose width changed, every verdict was still right, and nothing else
 * in this file or in `table.spec.js` saw it. Where a face loaded while the box
 * moved, its layout is the face's, and nothing is asked. Says whether it asked.
 */
function still(at, where) {
  if (at.moved.faces !== 0) return 0;
  expect(at.moved.laid, `${where}: the table laid out at its least for a box that changed width`).toBe(0);
  return 1;
}

/** What a reading must be, by what was judged. */
function holds(at, where) {
  expect(at.fit, `${where}: a least of ${at.least} in a box of ${at.client}`).toBe(
    at.least <= at.client ? "table" : "stack",
  );
  // A STOP WHILE IT SCROLLS, EITHER WAY, AND ONLY THEN.
  const scrolls = at.wide || at.tall;
  expect(at.role === "region", `${where}: a region while it scrolls, ${JSON.stringify(at)}`).toBe(scrolls);
  expect(at.stop === "0", `${where}: a stop while it scrolls`).toBe(scrolls);
  if (at.fit === "table") {
    expect(at.display, where).toBe("table");
    expect(at.wide, `${where}: a table judged to fit scrolls sideways`).toBe(false);
    expect(at.over, `${where}: a table judged to fit stands past its box`).toBeLessThanOrEqual(READ);
    expect(at.broken, `${where}: words broken inside while it is a table`).toEqual([]);
    expect(at.named, `${where}: a label drawn while it is a table`).toBe(0);
  } else {
    expect(at.display, where).toBe("block");
    expect(at.wide, `${where}: a stacked table scrolls sideways`).toBe(false);
    expect(at.past, `${where}: values past the box`).toEqual([]);
    expect(at.named, `${where}: every value named by its column`).toBe(at.values);
  }
}

for (const scale of [1, 1.75]) {
  for (const locale of OFFERED) {
    test(`${locale}, at a scale of ${scale}: a fit table is a table while its columns fit the box at their least, and stacked while they do not`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1400, height: 900 } });
      const page = await context.newPage();
      await open(page, locale);
      await helpers(page);
      const seen = new Set();
      // Each width the box is given, and what the script laid out for it.
      const step = (px) =>
        page.evaluate(async (to) => {
          window.ndFit.gauged();
          await window.ndFit.width(to);
          const moved = window.ndFit.gauged();
          return { ...window.ndFit.read(), moved };
        }, px);
      let compared = 0;
      for (const px of WIDTHS) {
        const at = await step(px);
        holds(at, `${locale}, ${px}`);
        compared += still(at, `${locale}, ${px}`);
        seen.add(at.fit);
      }
      // And either side of its least, which is where it turns: a pixel, and
      // the unit a box is laid out in, which a least and a box compared as
      // whole pixels cannot tell apart. Compared so, a least of 609.15 was
      // judged to fit a box of 608.6, both 609, in WebKitGTK 2.52.4 at a zoom
      // of 1.75, and the box scrolled a device pixel sideways.
      const least = await page.evaluate(() => window.ndFit.least());
      for (const [px, fit] of [
        [least, "table"],
        [least - 1, "stack"],
        [least - UNIT, "stack"],
        [least, "table"],
        [least + 1, "table"],
      ]) {
        const at = await step(px);
        expect(at.fit, `${locale}, ${px}, its least ${least}`).toBe(fit);
        holds(at, `${locale}, ${px}`);
        compared += still(at, `${locale}, ${px}`);
      }
      expect([...seen].sort(), "the widths turned it neither way").toEqual(["stack", "table"]);
      expect(compared, "a face loaded at every width, so no width asked what a box costs").toBeGreaterThan(WIDTHS.length);
      expect(await page.evaluate(() => window.ndFit.errors), "what the window heard").toEqual([]);
      await context.close();
    });
  }
}

test("it is judged again on every frame of a box that changes width", async ({ page }) => {
  // A DRAWER THAT OPENS, AS A READER SEES IT: the box narrows over frames,
  // and the table is judged in each, not once the box has settled.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  let samples = await page.evaluate(async () => {
    const { table, frame, scroll, frames, width, gauged } = window.ndFit;
    await width(1280);
    const least = window.ndFit.least();
    gauged();
    const seen = [];
    // Observed after the observer the table's box is heard by, so it reads
    // what that one wrote, and the box as it is laid out, unrounded.
    const watch = new ResizeObserver((entries) => {
      const client = entries[entries.length - 1].contentBoxSize[0].inlineSize;
      seen.push({ fit: table.getAttribute("data-nd-fit"), client, least });
    });
    watch.observe(scroll);
    // The widths the test opens with, a box a reader narrows and widens again.
    const wide = { inlineSize: "1280px" }; // allow-literal: a box width this test asks for, not a step of the scale
    const narrow = { inlineSize: "320px" }; // allow-literal: the same, at its least
    const animation = frame.animate([wide, narrow, wide], { duration: 900 });
    await animation.finished;
    await frames();
    watch.disconnect();
    return { seen, moved: gauged(), errors: window.ndFit.errors };
  });
  expect(samples.errors, "what the window heard").toEqual([]);
  // And on none of those frames is the table laid out at its least (`still`).
  expect(samples.moved.faces, "a face loaded while the box moved, so this asks nothing").toBe(0);
  expect(still(samples, "over the animation"), "nothing asked of the animation").toBe(1);
  samples = samples.seen;
  expect(samples.length, "the box changed width on too few frames to say").toBeGreaterThan(10);
  const wrong = samples.filter(
    (at) => Math.abs(at.least - at.client) > READ && at.fit !== (at.least <= at.client ? "table" : "stack"),
  );
  expect(wrong, "a frame judged on a box it no longer had").toEqual([]);
  expect(new Set(samples.map((at) => at.fit)).size, "the animation turned it neither way").toBe(2);
});

test("a page's own observer around it is told of a turn of its verdict, at most once a turn, and never around auto", async ({
  page,
}) => {
  // A VERDICT RESIZES EVERY BOX AROUND THE TABLE, inside the delivery its own
  // box is heard in, and an engine tells the window of an observation it could
  // not deliver there ("ResizeObserver loop completed with undelivered
  // notifications"). The table's own box stops being heard for that frame,
  // which covers that box alone: an observer a page keeps on an element the
  // verdict resizes, its body here, is told so at a turn, in Chromium 150 as
  // in WebKitGTK 2.52.4, where an earlier account said WebKitGTK alone and on
  // the table's own box. Written after the delivery, a verdict would be drawn
  // a frame late at every turn, so the limit is said instead. Asked: around a
  // `fit` table, at most one a turn and none while its verdict holds, and
  // around an `auto` table, as in 0.4.2, none.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  const runs = await page.evaluate(async () => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const errors = [];
    window.addEventListener("error", (event) => errors.push(event.message));
    const own = new ResizeObserver(() => {});
    own.observe(document.body);
    const drive = async (name, widths) => {
      const table = document.querySelector(`[data-nd-table="${name}"]`);
      const frame = table.closest(".nd-table-frame");
      frame.style.setProperty("max-inline-size", "none");
      frame.style.setProperty("flex", "none");
      frame.style.setProperty("inline-size", `${widths[0]}px`);
      await frames();
      await frames();
      // Each verdict written is a turn: the script writes only one that changes.
      let turned = 0;
      const turns = new MutationObserver((records) => {
        turned += records.length;
      });
      turns.observe(table, { attributes: true, attributeFilter: ["data-nd-fit"] });
      errors.length = 0;
      for (const px of widths.slice(1)) {
        frame.style.setProperty("inline-size", `${px}px`);
        await frames();
      }
      await frames();
      turned += turns.takeRecords().length;
      turns.disconnect();
      return { name, widths, turned, heard: [...errors] };
    };
    const out = [
      await drive("invoices-fit", [1280, 400, 1280, 400, 1280]),
      await drive("invoices-fit", [1280, 1000, 1280, 900, 1280]),
      await drive("invoices", [1280, 400, 1280, 400, 1280]),
    ];
    own.disconnect();
    return out;
  });
  const [turning, holding, auto] = runs;
  expect(turning.turned, "the widths turned it neither way, so this asks nothing").toBe(4);
  expect(turning.heard.length, "the window was told more than once a turn").toBeLessThanOrEqual(turning.turned);
  expect(
    turning.heard.length,
    "the window was told of no turn: the limit `table.js` and AGENTS.md say is no longer the engine's, so say so",
  ).toBeGreaterThan(0);
  for (const message of turning.heard) expect(message).toContain("ResizeObserver loop");
  expect(holding.turned, "the widths turned it, so this asks nothing").toBe(0);
  expect(holding.heard, "told while its verdict held").toEqual([]);
  expect(auto.heard, "told around an `auto` table, as 0.4.2 never was").toEqual([]);
});

test("with scrollbars that take room, the observer a second table's box is heard by is told of a turn that brings or takes the page's scrollbar, at most once a turn", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE PAGE'S SCROLLBAR RESIZES EVERY BOX ACROSS IT. A turn of a `fit`
  // table's verdict that makes the page scroll, or stop, resizes a second
  // table's box inside the delivery the first was heard in, and the observer
  // the second table's box is heard by, `fit` or `auto`, is one the engine
  // could not deliver to there: a page of two tables and no observer of its own is
  // told so at a turn, in Chromium 150 with its scrollbars drawn. Asked:
  // beside a `fit` table and beside an `auto` one, at most one a turn and
  // none while the verdict holds.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    await open(page);
    const runs = [];
    for (const second of ["fit", "auto"]) {
      runs.push(
        await page.evaluate(async (layout) => {
          const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const { enhanceTables, releaseTables } = await import("/assets/table.js");
          const markup = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
          const source = markup.querySelector('[data-nd-table="invoices-fit"]').closest(".nd-table-frame");
          releaseTables(document);
          document.body.replaceChildren();
          document.body.style.cssText = "margin: 0; padding: 0; display: block";
          const make = (name, as) => {
            const frame = document.importNode(source, true);
            const table = frame.querySelector("[data-nd-table]");
            frame.setAttribute("data-nd-table-frame", name);
            table.setAttribute("data-nd-table", name);
            table.setAttribute("data-nd-layout", as);
            const caption = table.querySelector(".nd-table-caption span");
            caption.id = `nd-table-${name}-caption`;
            frame.querySelector(".nd-table-scroll").setAttribute("aria-labelledby", caption.id);
            document.body.append(frame);
            return table;
          };
          const first = make("first", "fit");
          make("second", layout);
          enhanceTables(document.body);
          for (let index = 0; index < 4; index += 1) await frames();
          const frame = first.closest(".nd-table-frame");
          frame.style.setProperty("max-inline-size", "none");
          frame.style.setProperty("flex", "none");
          const judged = first.getAttribute("data-nd-fit");
          first.setAttribute("data-nd-fit", "table");
          first.style.setProperty("inline-size", "min-content", "important");
          const least = first.getBoundingClientRect().width;
          first.removeAttribute("style");
          first.setAttribute("data-nd-fit", judged);
          const page = (fit) => {
            const was = first.getAttribute("data-nd-fit");
            first.setAttribute("data-nd-fit", fit);
            const scrolls = document.documentElement.scrollHeight > innerHeight;
            first.setAttribute("data-nd-fit", was);
            return scrolls;
          };
          const errors = [];
          const heard = (event) => errors.push(event.message);
          window.addEventListener("error", heard);
          const drive = async (widths) => {
            frame.style.setProperty("inline-size", `${widths[0]}px`);
            await frames();
            await frames();
            let turned = 0;
            const turns = new MutationObserver((records) => {
              turned += records.length;
            });
            turns.observe(first, { attributes: true, attributeFilter: ["data-nd-fit"] });
            errors.length = 0;
            for (const px of widths.slice(1)) {
              frame.style.setProperty("inline-size", `${px}px`);
              await frames();
            }
            await frames();
            turned += turns.takeRecords().length;
            turns.disconnect();
            return { turned, heard: [...errors] };
          };
          const turning = await drive([least + 100, least - 100, least + 100, least - 100, least + 100]);
          const holding = await drive([least + 100, least + 60, least + 100, least + 80, least + 100]);
          window.removeEventListener("error", heard);
          return { layout, scrolls: { table: page("table"), stack: page("stack") }, turning, holding };
        }, second),
      );
    }
    for (const { layout, scrolls, turning, holding } of runs) {
      const where = `beside ${layout === "fit" ? "a `fit`" : "an `auto`"} table`;
      expect(scrolls, `${where}: the page does not scroll only while it is stacked, so this asks nothing`).toEqual({
        table: false,
        stack: true,
      });
      expect(turning.turned, `${where}: the widths turned it neither way, so this asks nothing`).toBe(4);
      expect(turning.heard.length, `${where}: the window was told more than once a turn`).toBeLessThanOrEqual(turning.turned);
      expect(
        turning.heard.length,
        `${where}: the window was told of no turn: the limit \`table.js\` and AGENTS.md say is no longer the engine's, so say so`,
      ).toBeGreaterThan(0);
      for (const message of turning.heard) expect(message).toContain("ResizeObserver loop");
      expect(holding.turned, `${where}: the widths turned it, so this asks nothing`).toBe(0);
      expect(holding.heard, `${where}: told while its verdict held`).toEqual([]);
    }
  } finally {
    await browser.close();
  }
});

/**
 * When a table is enhanced, against the face its words are drawn in: as the
 * face starts loading, the face named for a table its enhancement lays out;
 * and while it loads, as a page that draws a region again does while its
 * faces are still coming, where the face started loading, and the document
 * said so, before the table could hear it. Only the document's `status` says
 * it then: with it not read, the table kept the least it measured in the face
 * before, and stayed a table of 587 pixels at its least in a box of 566, which
 * scrolled sideways, and nothing else in this file saw it.
 */
const ENHANCED = ["as the face starts loading", "while the face loads"];

// The page is told a face has loaded as each engine tells it (`faces.js`).
for (const [told, engine] of Object.entries(TOLD)) for (const when of ENHANCED) test(`a face that arrives late is measured again, enhanced ${when}, ${told}`, async ({ page }) => {
  // THE SAME WORDS AT ANOTHER WIDTH, and the box does not move for it. The face
  // is held back until the table has been judged in the one before it.
  if (engine) await page.addInitScript(engine);
  await page.setViewportSize({ width: 1400, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  let arrive;
  const held = new Promise((done) => {
    arrive = done;
  });
  await page.route("**/nd-probe-late.woff2", async (route) => {
    await held;
    await route.fulfill({ body: face, contentType: "font/woff2" });
  });
  await page.route("**/nd-probe-early.woff2", (route) => route.fulfill({ body: face, contentType: "font/woff2" }));
  await open(page);
  await helpers(page);
  // Its least in the face it is drawn in and in the one that arrives, on a
  // copy, so the box can stand between the two.
  const [before, after] = await page.evaluate(async () => {
    const { table } = window.ndFit;
    const early = new FontFace("NdProbeEarly", 'url("/nd-probe-early.woff2")'); // allow-literal: a face the test loads, which no token names
    document.fonts.add(early);
    await early.load();
    const leastIn = (family) => {
      const copy = table.cloneNode(true);
      copy.removeAttribute("data-nd-table");
      copy.setAttribute("data-nd-fit", "table");
      copy.style.setProperty("inline-size", "min-content", "important");
      if (family) copy.style.setProperty("font-family", family);
      table.parentElement.append(copy);
      const width = copy.offsetWidth;
      copy.remove();
      return width;
    };
    return [leastIn(null), leastIn('"NdProbeEarly", monospace')];
  });
  expect(after, "the face that arrives late is no wider, so this asks nothing").toBeGreaterThan(before + 2);
  const box = Math.round((before + after) / 2);
  // Where the face loads already, it is a script the page has only now that
  // enhances the table: the page's own, told that the face loads, would
  // measure every table it has once it comes.
  const script = when === "while the face loads" ? "/assets/table.js?late" : "/assets/table.js";
  const judged = await page.evaluate(
    async ([px, loading, script]) => {
      const { table, frame, frames, width } = window.ndFit;
      await width(px);
      const late = new FontFace("NdProbeLate", 'url("/nd-probe-late.woff2")'); // allow-literal: a face the test holds back, which no token names
      document.fonts.add(late);
      const { releaseTables } = await import("/assets/table.js");
      const { enhanceTables } = await import(script);
      releaseTables(frame);
      // Drawn in the late face, with the face it has now standing in for it.
      table.style.setProperty("font-family", `"NdProbeLate", ${getComputedStyle(table).fontFamily}`);
      // Released, it starts the face loading as it is laid out, and the
      // document says so a frame later, to no table.
      let said = false;
      if (loading) {
        document.fonts.addEventListener("loading", () => {
          said = true;
        });
        table.getBoundingClientRect();
        await frames();
      }
      const before = { said, status: document.fonts.status, late: late.status };
      enhanceTables(frame);
      await frames();
      return { fit: table.getAttribute("data-nd-fit"), status: late.status, before };
    },
    [box, when === "while the face loads", script],
  );
  expect(judged.status, "the face arrived before the table was judged").not.toBe("loaded");
  if (when === "while the face loads") {
    expect(judged.before, "the face was not loading, and said so, before the table was enhanced").toEqual({
      said: true,
      status: "loading",
      late: engine ? "error" : "loading",
    });
  }
  expect(judged.fit, `its least in the face it has fits a box of ${box}`).toBe("table");
  arrive();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await window.ndFit.frames();
  });
  const now = await page.evaluate(() => window.ndFit.read());
  expect(now.least, "the face did not arrive").toBeGreaterThan(box);
  holds(now, `after the face arrived, in a box of ${box}`);
  expect(now.fit).toBe("stack");
  // AND DRAWN AGAIN AS IT WAS, as a page that draws a region again draws it,
  // it keeps what it measured in the face that came.
  const again = await page.evaluate(async (script) => {
    const { frame, frames, read } = window.ndFit;
    const { releaseTables, enhanceTables } = await import(script);
    releaseTables(frame);
    enhanceTables(frame);
    await frames();
    return read();
  }, script);
  holds(again, `drawn again after the face arrived, in a box of ${box}`);
  expect(again.fit).toBe("stack");
});

for (const [told, engine] of Object.entries(TOLD)) test(`a face that fails to load is measured again, as WebKitGTK swaps its stand-in for the next of the family, ${told}`, async ({ page }) => {
  // A FACE A PAGE NAMES AND CANNOT HAVE, as a page served without the
  // typefaces names them. While it loads, WebKitGTK 2.52.4 lays its words out
  // in a stand-in of its own, and once it has failed in the next of the
  // family. The docs example was over 20 pixels narrower in the stand-in, and
  // with the least measured there it stayed a table in a box that much under
  // its least and scrolled sideways, where 0.4.3 measured it again. Chromium
  // lays the words out in the next of the family at once, so the test plays
  // the swap: the family it falls to is written as the face fails, on the
  // table's own style, which the script does not hear.
  if (engine) await page.addInitScript(engine);
  await page.setViewportSize({ width: 1400, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  let fail;
  const held = new Promise((done) => {
    fail = done;
  });
  await page.route("**/nd-probe-fails.woff2", async (route) => {
    await held;
    await route.fulfill({ status: 404 });
  });
  await page.route("**/nd-probe-next.woff2", (route) => route.fulfill({ body: face, contentType: "font/woff2" }));
  await open(page);
  await helpers(page);
  const loading = await page.evaluate(async () => {
    const { table, frame, frames, width, least } = window.ndFit;
    await width(1280);
    const next = new FontFace("NdProbeNext", 'url("/nd-probe-next.woff2")'); // allow-literal: a face the test loads, which no token names
    const fails = new FontFace("NdProbeFails", 'url("/nd-probe-fails.woff2")'); // allow-literal: a face the test holds back and fails, which no token names
    document.fonts.add(next);
    document.fonts.add(fails);
    await next.load();
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    releaseTables(frame);
    table.style.setProperty("font-family", `"NdProbeFails", ${getComputedStyle(table).fontFamily}`);
    enhanceTables(frame);
    await frames();
    const at = { least: least(), status: fails.status, set: document.fonts.status };
    table.style.setProperty("font-family", '"NdProbeFails", "NdProbeNext", monospace');
    await frames();
    return { ...at, next: least() };
  });
  expect(loading.set, "the face failed before the table was judged").toBe("loading");
  expect(loading.status, "the face says of itself what the engine says of one that loads").toBe(engine ? "error" : "loading");
  expect(loading.next, "it is no wider in the next of the family, so this asks nothing").toBeGreaterThan(loading.least + 4);
  fail();
  const failed = await page.evaluate(async (px) => {
    const { frames, width, read } = window.ndFit;
    await document.fonts.ready;
    await frames();
    await width(px);
    return { status: [...document.fonts].find((one) => one.family.includes("NdProbeFails")).status, read: read() };
  }, loading.next - 2);
  expect(failed.status, "the face loaded, so this asks nothing").toBe("error");
  holds(failed.read, `after the face failed, two pixels under its least of ${loading.next}`);
  expect(failed.read.fit).toBe("stack");
});

test("a table drawn again in a font it was not measured in is measured again", async ({ page }) => {
  // WHAT IT WAS MEASURED IN, NOT WHAT THE PAGE HOLDS WHEN IT IS RELEASED. A
  // font the page gives what holds the table is not heard in place, and a
  // page that gives it and draws the region again releases the table with
  // the least it measured in the font before; drawn again, it is compared
  // with the font it measured that least in, and laid out again.
  await page.setViewportSize({ width: 1400, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  await page.route("**/nd-probe-wide.woff2", (route) => route.fulfill({ body: face, contentType: "font/woff2" }));
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, frame, frames, width, least, read } = window.ndFit;
    const wide = new FontFace("NdProbeWide", 'url("/nd-probe-wide.woff2")'); // allow-literal: a face the test loads, which no token names
    document.fonts.add(wide);
    await wide.load();
    const before = least();
    frame.style.setProperty("font-family", '"NdProbeWide", monospace');
    const after = least();
    frame.style.removeProperty("font-family");
    await width(Math.round((before + after) / 2));
    const out = [["in its own font", read()]];
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    frame.style.setProperty("font-family", '"NdProbeWide", monospace');
    releaseTables(frame);
    enhanceTables(frame);
    await frames();
    out.push(["drawn again in a wider one", read()]);
    frame.style.removeProperty("font-family");
    return { before, after, out };
  });
  expect(steps.after, "the font is no wider, so this asks nothing").toBeGreaterThan(steps.before + 2);
  const [[, own], [, wider]] = steps.out;
  expect(own.fit).toBe("table");
  holds(own, "in its own font");
  holds(wider, "drawn again in a wider font");
  expect(wider.fit).toBe("stack");
});

test("a table released before a face arrives and drawn again once it has is measured again", async ({ page }) => {
  // WHAT IT WAS MEASURED IN, THE FACES INCLUDED. A page that releases a region,
  // waits for what it draws next, and enhances it again does not hear a face
  // that arrives between, since a released table listens for none; drawn
  // again as it was, in the same markup and font, it is compared with the
  // faces it measured its least in, and laid out again. Asked with the face
  // held back until the table has been judged in the one before it, and let
  // through while the table is released.
  await page.setViewportSize({ width: 1400, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  let arrive;
  const held = new Promise((done) => {
    arrive = done;
  });
  await page.route("**/nd-probe-between.woff2", async (route) => {
    await held;
    await route.fulfill({ body: face, contentType: "font/woff2" });
  });
  await page.route("**/nd-probe-measure.woff2", (route) => route.fulfill({ body: face, contentType: "font/woff2" }));
  await open(page);
  await helpers(page);
  const judged = await page.evaluate(async () => {
    const { table, frame, frames, width, least, read } = window.ndFit;
    // Its least in the face it has and in the one that arrives, read in a
    // face of the same file loaded now.
    const measure = new FontFace("NdProbeMeasure", 'url("/nd-probe-measure.woff2")'); // allow-literal: a face the test loads, which no token names
    document.fonts.add(measure);
    await measure.load();
    const before = least();
    const family = getComputedStyle(table).fontFamily;
    table.style.setProperty("font-family", `"NdProbeMeasure", ${family}`);
    const after = least();
    table.style.setProperty("font-family", `"NdProbeBetween", ${family}`);
    const box = Math.round((before + after) / 2);
    const between = new FontFace("NdProbeBetween", 'url("/nd-probe-between.woff2")'); // allow-literal: a face the test holds back, which no token names
    document.fonts.add(between);
    // Drawn again with the face it is named in, which starts it loading.
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    releaseTables(frame);
    enhanceTables(frame);
    await width(box);
    await frames();
    return { before, after, box, at: read(), status: between.status };
  });
  expect(judged.after, "the face that arrives is no wider, so this asks nothing").toBeGreaterThan(judged.before + 2);
  expect(judged.status, "the face arrived before the table was judged").not.toBe("loaded");
  holds(judged.at, `in the face it has, in a box of ${judged.box}`);
  expect(judged.at.fit).toBe("table");
  // Released, the face let through, and drawn again once it has arrived.
  await page.evaluate(async () => {
    const { frame } = window.ndFit;
    const { releaseTables } = await import("/assets/table.js");
    releaseTables(frame);
  });
  arrive();
  const again = await page.evaluate(async () => {
    const { frame, frames, read } = window.ndFit;
    await document.fonts.ready;
    const { enhanceTables } = await import("/assets/table.js");
    const status = document.fonts.status;
    enhanceTables(frame);
    await frames();
    return { at: read(), status };
  });
  expect(again.status, "a face was still loading as it was drawn again, so this asks nothing").toBe("loaded");
  expect(again.at.least, "the face did not arrive").toBeGreaterThan(judged.box);
  holds(again.at, `drawn again once the face arrived, in a box of ${judged.box}`);
  expect(again.at.fit).toBe("stack");
});

/**
 * How the font a table inherits changes with no face loading and nothing in
 * the table changing, as its root's `style` sets its text size. And so again
 * on a page that asks for tabular figures, where Chromium writes the computed
 * `font` shorthand as nothing. One changed anywhere else is measured where the
 * table is drawn again, as the test above holds.
 */
const INHERITED = {
  "its root's text size": null,
  "its root's text size, on a page that asks for tabular figures": ["font-variant-numeric", "tabular-nums"],
};

for (const [what, asked] of Object.entries(INHERITED)) test(`the font its root's style sets changing is measured again: ${what}`, async ({ page }) => {
  // NOT COMPARED, THE LEAST WAS NOT MEASURED AGAIN: the table was judged
  // against the least it measured in the size before, 544 pixels where the
  // larger text made it 680, so it stayed a table and scrolled sideways in a
  // box of 600.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async (style) => {
    const { frames, width, least, read } = window.ndFit;
    const root = document.documentElement;
    if (style) root.style.setProperty(...style);
    await frames();
    const larger = `calc(${getComputedStyle(root).fontSize} * 1.25)`;
    const before = least();
    root.style.setProperty("font-size", larger);
    const after = least();
    root.style.removeProperty("font-size");
    await width(Math.round((before + after) / 2));
    const out = [["in the text it was measured in", read()]];
    root.style.setProperty("font-size", larger);
    await frames();
    out.push(["its root's text larger", read()]);
    root.style.removeProperty("font-size");
    await frames();
    out.push(["its root's text back", read()]);
    if (style) root.style.removeProperty(style[0]);
    return { before, after, out };
  }, asked);
  expect(steps.after, "the larger text is no wider, so this asks nothing").toBeGreaterThan(steps.before + 2);
  for (const [where, at] of steps.out) holds(at, where);
  expect(steps.out.map(([, at]) => at.fit)).toEqual(["table", "stack", "table"]);
  expect(await page.evaluate(() => window.ndFit.errors), "what the window heard").toEqual([]);
});

test("a zoom that moves its least is measured again, as WebKitGTK zooms", async ({ page }) => {
  // WEBKIT LAYS WORDS OUT AT THE ZOOM IT DRAWS THEM AT, so a table's least in
  // the page's pixels moves with the zoom: the docs example's was 544 at a zoom
  // of 1, 555 at 0.75 and 541 at 1.75 in WebKitGTK 2.52.4, where Chromium's is
  // 544 at every scale. A zoom there is a `devicePixelRatio` of its own and a
  // `resize` of the window, which is wider in the page's pixels by as much,
  // and the computed font does not change: read by hand. So the zoom is played
  // as WebKitGTK plays it, a scale and a window of its width at that scale,
  // and words that take another width at it, which capitals given only at
  // that resolution stand in for.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const cdp = await page.context().newCDPSession(page);
  const zoom = (ratio) =>
    cdp.send("Emulation.setDeviceMetricsOverride", {
      width: Math.round(1400 / ratio),
      height: Math.round(900 / ratio),
      deviceScaleFactor: ratio,
      mobile: false,
    });
  const { before, after } = await page.evaluate(() => {
    const { frame, least } = window.ndFit;
    const style = document.createElement("style");
    style.textContent = "@media (resolution: 0.75dppx) { .nd-probe-zoomed { text-transform: uppercase; } }";
    document.head.append(style);
    frame.classList.add("nd-probe-zoomed");
    const at1 = least();
    frame.style.setProperty("text-transform", "uppercase");
    const at075 = least();
    frame.style.removeProperty("text-transform");
    return { before: at1, after: at075 };
  });
  expect(after, "the words are no wider at the zoom, so this asks nothing").toBeGreaterThan(before + 2);
  const box = Math.round((before + after) / 2);
  const read = () => page.evaluate(async () => {
    await window.ndFit.frames();
    return window.ndFit.read();
  });
  await page.evaluate((px) => window.ndFit.width(px), box);
  const steps = [["at a zoom of 1", await read()]];
  await zoom(0.75);
  steps.push(["zoomed to 0.75 while it is enhanced", await read()]);
  await zoom(1);
  steps.push(["back to 1", await read()]);
  // ZOOMED WHILE IT IS RELEASED, as a page that draws a region again may be:
  // the least it kept was measured at another zoom. The window's `resize`
  // passes while it is released, so only what it kept says so.
  await page.evaluate(async () => {
    const { releaseTables } = await import("/assets/table.js");
    releaseTables(window.ndFit.frame);
  });
  await zoom(0.75);
  await page.evaluate(async () => {
    await window.ndFit.frames();
    const { enhanceTables } = await import("/assets/table.js");
    enhanceTables(window.ndFit.frame);
  });
  steps.push(["released at 1 and drawn again at 0.75", await read()]);
  await cdp.send("Emulation.clearDeviceMetricsOverride");
  for (const [where, at] of steps) holds(at, where);
  expect(steps.map(([, at]) => at.fit)).toEqual(["table", "stack", "table", "stack"]);
});

test("the zoom its page says on its root is measured again, as it sizes the glyphs the table holds", async ({
  page,
}) => {
  // A GLYPH IS `1em` TIMES THE ZOOM A PAGE SAYS (`icon-glyph.css`), so a
  // table holding a `Tag` with a glyph, a `Button` with an icon or a choice
  // control is wider at its least once its page says its zoom. Saying it
  // resizes no box, and changes no font, no ratio and nothing in the table;
  // and Noctua Central says it a round trip after WebKitGTK's own `resize`.
  // So the least measured at that resize stayed: a table of `Tag`s with a
  // check, its least 452.58 pixels before a zoom of 1.75 was said and 459.44
  // after, stayed a table in boxes of 453.44 to 458.44 and scrolled 6 to 1
  // pixels sideways in WebKitGTK 2.52.4, and in Chromium 150 as well. Played
  // as a page says it, on its root, after the table is enhanced: at once, as
  // Central says it, the zoom alone, and the attribute after the zoom; and
  // while the table is released, as a page that draws a region again may.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, frame, frames, width, least, read } = window.ndFit;
    const root = document.documentElement;
    // Every `Tag` in it given the glyph the `Tag` page's first one draws.
    const tags = new DOMParser().parseFromString(await (await fetch("/en/tag/")).text(), "text/html");
    const glyph = tags.querySelector(".nd-tag-glyph");
    for (const label of table.querySelectorAll(".nd-tag-label")) label.before(document.importNode(glyph, true));
    await frames();
    const say = (zoom) => {
      root.setAttribute("data-nd-page-zoom", zoom);
      root.style.setProperty("--nd-page-zoom", zoom);
    };
    const unsay = () => {
      root.removeAttribute("data-nd-page-zoom");
      root.style.removeProperty("--nd-page-zoom");
    };
    const before = least();
    say("1.75");
    const after = least();
    unsay();
    await width(Math.round((before + after) / 2));
    const out = [["with no zoom said", read()]];
    say("1.75");
    await frames();
    out.push(["its root says 1.75, as Noctua Central says it", read()]);
    root.style.setProperty("--nd-page-zoom", "1");
    await frames();
    out.push(["its root says 1", read()]);
    unsay();
    await frames();
    out.push(["its root says nothing", read()]);
    root.style.setProperty("--nd-page-zoom", "1.75");
    await frames();
    out.push(["its root holds 1.75 and does not say it", read()]);
    root.setAttribute("data-nd-page-zoom", "");
    await frames();
    out.push(["and then says it", read()]);
    unsay();
    await frames();
    out.push(["its root says nothing again", read()]);
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    releaseTables(frame);
    say("1.75");
    enhanceTables(frame);
    await frames();
    out.push(["released with nothing said and drawn again at 1.75", read()]);
    unsay();
    await frames();
    return { before, after, out };
  });
  expect(steps.after, "the glyphs are no wider at the zoom said, so this asks nothing").toBeGreaterThan(
    steps.before + 2,
  );
  for (const [where, at] of steps.out) holds(at, where);
  expect(steps.out.map(([, at]) => at.fit)).toEqual([
    "table",
    "stack",
    "table",
    "table",
    "table",
    "stack",
    "table",
    "stack",
  ]);
  expect(await page.evaluate(() => window.ndFit.errors), "what the window heard").toEqual([]);
});

test("what a table holds changing is measured again, and stacked a value breaks where it must", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, width, frames, read } = window.ndFit;
    await width(800);
    const out = [];
    const cell = table.querySelector('tbody .nd-table-cell[data-nd-column="client"] .nd-table-value');
    const words = cell.firstChild;
    const was = words.data;
    out.push(["as drawn", read()]);
    // A value with no break in it, wider than the box: a word changed in place.
    words.data = "registriescommandsdispatch".repeat(5);
    await frames();
    out.push(["a long value", read()]);
    words.data = was;
    await frames();
    out.push(["the value back", read()]);
    // A fragment of code, which breaks anywhere on its own, keeps its least
    // whole while the table is one.
    const code = document.createElement("code");
    code.className = "nd-code-inline";
    code.textContent = "commands.dispatch";
    cell.append(" ", code);
    await frames();
    out.push(["code in a cell", read()]);
    code.previousSibling.remove();
    code.remove();
    // A row that comes, and one that goes.
    const body = table.querySelector("tbody");
    const row = body.querySelector(".nd-table-row").cloneNode(true);
    row.querySelector('[data-nd-column="client"] .nd-table-value').textContent =
      "HidreletricaInterestadualDeDesenvolvimentoSustentavel".repeat(2);
    body.append(row);
    await frames();
    out.push(["a row that comes", read()]);
    row.hidden = true;
    await frames();
    out.push(["that row hidden", read()]);
    row.remove();
    await frames();
    out.push(["that row gone", read()]);
    // A heading of three words wraps at its words at the table's least, where
    // one kept to a line would have held the table wider.
    const heading = table.querySelector('thead .nd-table-header-cell[data-nd-column="due"]');
    const named = heading.innerHTML;
    heading.textContent = "Payment due date";
    await frames();
    await width(window.ndFit.least());
    const lines = () => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      return new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top))).size;
    };
    out.push(["a heading of three words, at the least", { ...read(), lines: lines(), white: getComputedStyle(heading).whiteSpace }]);
    heading.innerHTML = named;
    await width(800);
    return out;
  });
  const [drawn, long, back, code, comes, hidden, gone, words] = steps;
  for (const [where, at] of steps) holds(at, where);
  expect(drawn[1].fit, "the table does not fit a box of 800 as drawn, so this asks nothing").toBe("table");
  expect(long[1].fit, "a value wider than the box").toBe("stack");
  expect(long[1].broken.length, "the long value is not broken where it must be").toBeGreaterThan(0);
  expect(back[1].fit).toBe("table");
  expect(code[1].least, "the code's least is a letter").toBeGreaterThan(drawn[1].least);
  expect(comes[1].fit, "a row with a longer word than the box").toBe("stack");
  expect(hidden[1].fit).toBe("table");
  expect(gone[1].fit).toBe("table");
  expect(words[1].fit).toBe("table");
  expect(words[1].white, "a column's heading keeps to its line").toBe("normal");
  expect(words[1].lines, "the heading kept to one line at the table's least").toBeGreaterThan(1);
});

/** The docs example written in Japanese, as a page in that language draws it. */
const JAPANESE = {
  headings: ["請求書番号", "取引先の名前", "支払期限日", "支払い状況", "請求金額"],
  rows: [
    ["請求書一", "オーロラ", "三月三日", "支払済み", "四千九百円"],
    ["請求書二", "ブラッケン", "三月十一日", "未払い", "千二百四十円"],
    ["請求書三", "シントラ", "三月二十四日", "期限切れ", "六百八十円"],
  ],
};

/** Writes the `fit` example's words as `words` has them, in `lang`. */
async function rewrite(page, words, lang) {
  await page.evaluate(
    async ([{ headings, rows }, lang]) => {
      const { table } = window.ndFit;
      table.setAttribute("lang", lang);
      [...table.querySelectorAll("thead .nd-table-heading-words")].forEach((words, at) => {
        words.textContent = headings[at];
      });
      [...table.querySelectorAll("tbody .nd-table-row")].slice(0, rows.length).forEach((row, at) => {
        const cells = [...row.children];
        cells[0].querySelector(".nd-table-heading-words").textContent = rows[at][0];
        cells.slice(1).forEach((cell, column) => {
          cell.querySelector(".nd-table-value").textContent = rows[at][column + 1];
          cell.querySelector(".nd-table-label").textContent = headings[column + 1];
        });
      });
      for (const row of [...table.querySelectorAll("tbody .nd-table-row")].slice(rows.length)) row.remove();
      await document.fonts.ready;
      await window.ndFit.frames();
    },
    [words, lang],
  );
}

test("written with no spaces, a heading's runs are held whole while it is a table", async ({ page }) => {
  // A LANGUAGE WRITTEN WITH NO SPACES may break between any two of its
  // characters, so its least is a character: a table of Japanese columns fitted
  // every box down to 369 pixels in Chromium 150 and in WebKitGTK 2.52.4,
  // drawing a heading of six characters on six lines, where `auto` stacked it
  // under 480. While it is a table, a column's heading holds such a run whole,
  // so the table stacks before one has to break.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  await rewrite(page, JAPANESE, "ja");
  const steps = [];
  for (const px of WIDTHS) {
    steps.push([`at ${px}`, await page.evaluate(async (to) => {
      await window.ndFit.width(to);
      return window.ndFit.read();
    }, px)]);
  }
  const least = await page.evaluate(() => window.ndFit.least());
  for (const px of [least, least - 1, least + 1]) {
    steps.push([`at ${px}, its least ${least}`, await page.evaluate(async (to) => {
      await window.ndFit.width(to);
      return window.ndFit.read();
    }, px)]);
  }
  for (const [where, at] of steps) holds(at, where);
  expect(new Set(steps.map(([, at]) => at.fit)).size, "the widths turned it neither way").toBe(2);
});

test("a value of sentences written with no spaces breaks where its language does while it is a table", async ({
  page,
}) => {
  // HELD WHOLE, A SENTENCE IS A WORD AS WIDE AS ITSELF. With every run of a
  // value held whole as a heading's is (`keep-all`), this table's least was
  // 888 pixels in Chromium 150 and 1086 in WebKitGTK 2.52.4, whose `keep-all`
  // breaks after neither 、 nor 。: it stacked in a box of 700, and in WebKitGTK
  // in one of 1000, where `auto` drew it with each value on four lines and on
  // two. A value breaks where its language does, and the least is 647 in both,
  // its headings' runs and its words written with spaces.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const address = "東京都千代田区丸の内一丁目の本社ビル、十二階の経理部";
  const notes = "支払いは月末までにお願いします。遅れる場合はご連絡ください。";
  await rewrite(
    page,
    {
      headings: JAPANESE.headings,
      rows: JAPANESE.rows.map(([number, , due, status, amount], at) => [number, at === 1 ? notes : address, due, status, amount]),
    },
    "ja",
  );
  const steps = [];
  for (const px of [1000, 700]) {
    steps.push([`at ${px}`, await page.evaluate(async (to) => {
      await window.ndFit.width(to);
      const lines = (cell) => {
        const range = document.createRange();
        range.selectNodeContents(cell.querySelector(".nd-table-value").firstChild);
        return new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top))).size;
      };
      const client = [...window.ndFit.table.querySelectorAll('tbody .nd-table-cell[data-nd-column="client"]')];
      return { ...window.ndFit.read(), lines: client.map(lines) };
    }, px)]);
  }
  for (const [where, at] of steps) {
    holds(at, where);
    expect(at.fit, `${where}: a least of ${at.least}, the sentences held whole`).toBe("table");
  }
  expect(Math.min(...steps[1][1].lines), "at 700 the sentences fitted on one line, so this asks nothing").toBeGreaterThan(1);
});

test("stacked, a nowrap value wraps and a truncate value keeps its cut; a table, a row's heading keeps its nowrap", async ({
  page,
}) => {
  // WHAT `wrap` SAYS UNDER `fit`, as the docs of a cell and of a heading say
  // it. Stacked, a value has the box's width to itself and a `nowrap` one
  // wraps, but a `truncate` one keeps its cut, the whole value still in the
  // markup. While it is a table, only a column's `nowrap` heading wraps at its
  // words: a row's heading is a value, and keeps its `nowrap`.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, width, frames, read } = window.ndFit;
    const rows = [...table.querySelectorAll("tbody .nd-table-row")];
    const cut = rows[0].querySelector('[data-nd-column="client"]');
    const kept = rows[1].querySelector('[data-nd-column="client"]');
    const named = rows[2].querySelector('.nd-table-header-cell[scope="row"]');
    cut.setAttribute("data-nd-wrap", "truncate");
    cut.querySelector(".nd-table-value").textContent = "Aurora Holdings International Trading Company of the Southern Hemisphere";
    kept.setAttribute("data-nd-wrap", "nowrap");
    kept.querySelector(".nd-table-value").textContent = "Bracken Mill Cooperative Society of the Northern Valleys";
    named.setAttribute("data-nd-wrap", "nowrap");
    named.querySelector(".nd-table-heading-words").textContent = "Northern regional invoice";
    await frames();
    // The lines its words are drawn on, read off its text alone: a range
    // over an element counts the boxes in it as well, whose tops are not a
    // line's.
    const lines = (part) => {
      const tops = new Set();
      const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
      }
      return tops.size;
    };
    const look = () => {
      const value = cut.querySelector(".nd-table-value");
      return {
        ...read(),
        cut: {
          lines: lines(value),
          white: getComputedStyle(value).whiteSpace,
          ellipsis: getComputedStyle(value).textOverflow,
          hidden: value.scrollWidth > value.clientWidth,
          whole: value.textContent.endsWith("Southern Hemisphere"),
        },
        kept: { lines: lines(kept.querySelector(".nd-table-value")), white: getComputedStyle(kept).whiteSpace },
        named: { lines: lines(named), white: getComputedStyle(named).whiteSpace },
      };
    };
    await width(1280);
    const wide = look();
    await width(320);
    const narrow = look();
    return { wide, narrow };
  });
  const { wide, narrow } = steps;
  expect(wide.fit, `a least of ${wide.least}, so this asks nothing of a table`).toBe("table");
  expect(wide.wide, "a table judged to fit scrolls sideways").toBe(false);
  expect(wide.named, "a row's nowrap heading, while it is a table").toEqual({ lines: 1, white: "nowrap" });
  expect(narrow.fit).toBe("stack");
  expect(narrow.wide, "a stacked table scrolls sideways").toBe(false);
  expect(narrow.kept.white, "a nowrap value, stacked").toBe("normal");
  expect(narrow.kept.lines, "a nowrap value, stacked, kept to its line").toBeGreaterThan(1);
  expect(narrow.cut, "a truncate value, stacked").toEqual({
    lines: 1,
    white: "nowrap",
    ellipsis: "ellipsis",
    hidden: true,
    whole: true,
  });
});

test("asked to fit and judged a table, every heading sits over its own column, a pinned one too", async ({ page }) => {
  // A PINNED HEADING WITH A RESIZE HANDLE IS `relative`, to place its handle,
  // at a weight over the pin's `sticky`, so its pin read as an offset: under
  // `fit` judged a table, the heading of a second pinned column stood its pin
  // to the right of its column, over the next heading, where `auto` gives the
  // pin back in its query. Every table on the page asks for `fit` here, as a
  // caller that switches a table from `auto` does, and each judged a table is
  // walked as `table.spec.js` walks the page's own.
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.route(
    (at) => at.pathname === url(PAGE.tables, "en"),
    async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/data-nd-layout="(?:auto|scroll|stack)"/g, 'data-nd-layout="fit"');
      await route.fulfill({ response, body });
    },
  );
  await page.goto(url(PAGE.tables, "en"));
  await showParts(page);
  await page.evaluate(() => document.fonts.ready);
  for (const px of [640, 800, 1280]) {
    const { judged, pinned, wrong } = await page.evaluate(async (to) => {
      const tables = [...document.querySelectorAll("[data-nd-table]")];
      for (const table of tables) {
        const frame = table.closest(".nd-table-frame");
        frame.style.setProperty("inline-size", `${to}px`);
        frame.style.setProperty("max-inline-size", "none");
        frame.style.setProperty("flex", "none");
      }
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const bad = [];
      const judged = [];
      let pinned = 0;
      for (const table of tables) {
        const name = table.getAttribute("data-nd-table");
        if (table.getAttribute("data-nd-layout") !== "fit") bad.push(`${name}: asks for ${table.getAttribute("data-nd-layout")}`);
        if (table.getAttribute("data-nd-fit") !== "table") continue;
        judged.push(name);
        const head = table.querySelector("thead .nd-table-row");
        const body = [...table.querySelectorAll("tbody .nd-table-row")].filter(
          (row) => !row.hasAttribute("data-nd-detail-for") && !row.classList.contains("nd-table-group"),
        );
        if (!head) continue;
        let at = 0;
        for (const heading of [...head.children]) {
          const index = at;
          at += heading.colSpan || 1;
          const column = heading.getAttribute("data-nd-column");
          if (!column || heading.hidden || (heading.colSpan || 1) > 1) continue;
          const cell = body[0]?.children[index];
          if (!cell || cell.hidden) continue;
          const over = heading.getBoundingClientRect();
          const under = cell.getBoundingClientRect();
          if (Math.abs(over.x - under.x) > 2) {
            bad.push(`${name}: ${column} heading at ${Math.round(over.x)}, its cell at ${Math.round(under.x)}`);
          }
          if (heading.classList.contains("nd-table-pinned")) {
            pinned += 1;
            const position = getComputedStyle(heading).position;
            if (position !== "sticky") bad.push(`${name}: ${column} is pinned and ${position}`);
          }
        }
      }
      return { judged, pinned, wrong: bad };
    }, px);
    expect(wrong, `at ${px}`).toEqual([]);
    expect(judged, `at ${px}: the pinned table was not judged a table, so this asks nothing`).toContain("column-pin");
    expect(pinned, `at ${px}: no pinned heading was walked`).toBeGreaterThan(1);
  }
});

test("its box is a stop while it scrolls either way, and only then", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, width, frames, read } = window.ndFit;
    const out = [];
    await width(320);
    out.push(["stacked, as tall as it is", read()]);
    // Capped, the stacked rows scroll down.
    table.setAttribute("data-nd-height", "short");
    await frames();
    out.push(["stacked, capped", read()]);
    await width(1280);
    out.push(["a table, capped", read()]);
    table.removeAttribute("data-nd-height");
    await frames();
    out.push(["a table, as tall as it is", read()]);
    return out;
  });
  for (const [where, at] of steps) holds(at, where);
  const [free, capped] = steps;
  expect(free[1].role, "the stacked box was a stop with nothing to scroll").toBe(null);
  expect(capped[1].tall, "the cap scrolled nothing, so this asks nothing").toBe(true);
  expect(capped[1].role).toBe("region");
});

test("rows written in a box of one height make it a stop as they come to scroll it, and no stop as they go", async ({ page }) => {
  // NEITHER THE BOX NOR THE WIDTH OF WHAT IT HOLDS CHANGES, as in a panel a
  // page lays out and appends to: a row is heard by what the table holds
  // alone, and the box is read again there or by nothing.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, scroll, width, frames, read, errors } = window.ndFit;
    const out = [];
    for (const [px, verdict] of [[1280, "a table"], [320, "stacked"]]) {
      await width(px);
      // As tall as what it holds and a little more.
      scroll.style.setProperty("block-size", `${scroll.scrollHeight + 24}px`);
      await frames();
      const box = JSON.stringify(scroll.getBoundingClientRect());
      out.push([`${verdict}, before`, read()]);
      const body = table.tBodies[table.tBodies.length - 1];
      const added = Array.from({ length: 12 }, () => body.lastElementChild.cloneNode(true));
      body.append(...added);
      await frames();
      out.push([`${verdict}, rows appended`, read()]);
      for (const row of added) row.remove();
      await frames();
      out.push([`${verdict}, rows taken out`, read()]);
      if (JSON.stringify(scroll.getBoundingClientRect()) !== box) throw new Error("the box changed size, so this asks nothing");
      scroll.style.removeProperty("block-size");
    }
    return { out, errors };
  });
  expect(steps.out.map(([, at]) => at.tall), "the rows scrolled nothing, so this asks nothing").toEqual([false, true, false, false, true, false]);
  expect(steps.out.map(([, at]) => at.fit)).toEqual(["table", "table", "table", "stack", "stack", "stack"]);
  for (const [where, at] of steps.out) holds(at, where);
  expect(steps.errors).toEqual([]);
});

test("a table that scrolls nothing is no stop once enhanceTables returns, one in skipped content included", async ({ page }) => {
  // THE STOP IS SERVED, AND IT GOES BEFORE THE CALL RETURNS, as 0.4.3 took it
  // off. Left to where the box is heard, which is where a table is judged, it
  // stood for the rest of the frame: a page that drew a table and focused its
  // first control in the same task focused the box, and lost the focus to
  // nothing as the stop went. And a box in skipped content is heard only once
  // a reader is near it, so there a table with nothing to scroll stayed a
  // region and a stop: Tab from the control before it went to the box and then
  // nowhere. A box that does scroll keeps its stop through the call.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  const seen = await page.evaluate(async () => {
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const markup = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
    const source = markup.querySelector('[data-nd-table="invoices-fit"]').closest(".nd-table-frame");
    releaseTables(document);
    const wrap = document.createElement("div");
    const table = (name) => {
      const frame = document.importNode(source, true);
      frame.querySelector(".nd-table").setAttribute("data-nd-table", name);
      return frame;
    };
    const control = (name) => {
      const button = document.createElement("button");
      button.id = name;
      button.textContent = name;
      return button;
    };
    const stop = (name) => {
      const box = wrap.querySelector(`[data-nd-table="${name}"]`).closest(".nd-table-scroll");
      return { role: box.getAttribute("role"), tabindex: box.getAttribute("tabindex") };
    };
    const at = () => document.activeElement.id || document.activeElement.className || document.activeElement.localName;
    // A panel drawn and its first stop focused, as a page's router does.
    document.body.replaceChildren(wrap);
    wrap.append(table("drawn"), control("first"));
    const served = stop("drawn");
    enhanceTables(wrap);
    wrap.querySelector('button, [tabindex="0"]').focus();
    const drawn = { called: stop("drawn"), focused: at() };
    await frames();
    drawn.later = at();
    // Sections far down the page, laid out only as a reader is near them.
    wrap.replaceChildren(
      ...["one", "two", "three"].flatMap((name) => {
        const section = document.createElement("section");
        section.style.cssText = "content-visibility: auto; contain-intrinsic-block-size: 200vh";
        section.append(control(`before-${name}`), table(name), control(`after-${name}`));
        const gap = document.createElement("div");
        gap.style.blockSize = "600vh";
        return [gap, section];
      }),
    );
    enhanceTables(wrap);
    const skipped = { called: ["one", "two", "three"].map(stop) };
    await frames();
    skipped.judged = [...wrap.querySelectorAll(".nd-table")].map((one) => one.getAttribute("data-nd-fit"));
    skipped.later = ["one", "two", "three"].map(stop);
    // And a box with something to scroll.
    wrap.style.inlineSize = "320px"; // allow-literal: a box width this test asks for, not a step of the scale
    wrap.replaceChildren(table("capped"));
    wrap.querySelector(".nd-table").setAttribute("data-nd-height", "short");
    enhanceTables(wrap);
    const capped = { called: stop("capped") };
    await frames();
    capped.later = stop("capped");
    return { served, drawn, skipped, capped };
  });
  const none = { role: null, tabindex: null };
  const kept = { role: "region", tabindex: "0" };
  expect(seen.served, "the table is served with no stop, so this asks nothing").toEqual(kept);
  expect(seen.drawn, "drawn, and its first stop focused in the same task").toEqual({ called: none, focused: "first", later: "first" });
  expect(seen.skipped.judged, "a table in skipped content was judged, so this asks nothing of one that is not").toEqual([null, null, null]);
  expect(seen.skipped.called, "in skipped content, once the call returns").toEqual([none, none, none]);
  expect(seen.skipped.later, "in skipped content, frames after").toEqual([none, none, none]);
  expect(seen.capped, "under a height it scrolls in").toEqual({ called: kept, later: kept });
});

/**
 * An engine that has no `checkVisibility()`, which WebKit had none of until
 * the version of Safari 17.4: every box is read there, as 0.4.3 read it.
 */
const SEEN = {
  ...TOLD,
  "in an engine that does not say whether a box is drawn": () => {
    delete Element.prototype.checkVisibility;
  },
};
for (const [told, engine] of Object.entries(SEEN)) test(`in skipped content, a table no reader has been near is a stop while it scrolls and only then once its face has come, ${told}`, async ({ page }) => {
  // ITS BOX IS NOT HEARD, AND THE TAB KEY REACHES IT. Enhanced on a cold load,
  // a table far down the page is read in the face that stands in for its own.
  // A few pixels too wide in that one, it kept the stop it was served with
  // once its own came and it fitted: Tab went from the control before it to
  // the box, which was then drawn, heard and no stop, and the focus to
  // nowhere. 0.4.3 took the stop off as the face came, and gave one to a table
  // the face made too wide. Read once for a face, and not again as the page is
  // told of one it has.
  if (engine) await page.addInitScript(engine);
  await page.setViewportSize({ width: 1400, height: 900 });
  const fonts = "docs-site/dist/assets/fonts";
  const files = { narrow: readFileSync(`${fonts}/NotoSans.woff2`), broad: readFileSync(`${fonts}/NoctuaIosevka-Regular.woff2`) };
  const arrive = {};
  const held = Object.fromEntries(Object.keys(files).map((name) => [name, new Promise((done) => (arrive[name] = done))]));
  await page.exposeFunction("ndArrive", (name) => arrive[name]());
  await page.route("**/nd-probe-*.woff2", async (route) => {
    const [, when, name] = route.request().url().match(/nd-probe-(\w+)-(\w+)\.woff2/);
    if (when === "late") await held[name];
    await route.fulfill({ body: files[name], contentType: "font/woff2" });
  });
  await open(page);
  await many(page, 0);
  await page.evaluate(async () => {
    const { wrap, frames, draw, tables, least } = window.ndMany;
    const { enhanceTables } = await import("/assets/table.js");
    const add = (when, name) => {
      const face = new FontFace(`NdProbe-${when}-${name}`, `url("/nd-probe-${when}-${name}.woff2")`); // allow-literal: a face the test loads, which no token names
      document.fonts.add(face);
      return face;
    };
    await Promise.all([add("early", "narrow").load(), add("early", "broad").load()]);
    const control = (id) => Object.assign(document.createElement("button"), { id, textContent: id });
    const section = document.createElement("section");
    window.ndSkipped = async (from, to) => {
      // Its least in each face, on the table drawn, so the box stands between.
      wrap.removeAttribute("style");
      draw(1);
      const leasts = [from, to].map((name) => {
        wrap.style.fontFamily = `"NdProbe-early-${name}"`;
        return least();
      });
      wrap.style.fontFamily = `"NdProbe-late-${to}", "NdProbe-early-${from}"`;
      wrap.style.inlineSize = `${(leasts[0] + leasts[1]) / 2}px`;
      const table = tables()[0];
      const frame = table.closest(".nd-table-frame");
      const served = frame.cloneNode(true);
      draw(0);
      await frames();
      const fresh = served.querySelector(".nd-table");
      for (const name of ["data-nd-enhanced", "data-nd-fit"]) fresh.removeAttribute(name);
      const box = served.querySelector(".nd-table-scroll");
      box.setAttribute("role", "region");
      box.setAttribute("tabindex", "0");
      section.style.cssText = "content-visibility: auto; contain-intrinsic-block-size: 200vh";
      section.replaceChildren(served);
      const gap = document.createElement("div");
      gap.style.blockSize = "600vh";
      wrap.replaceChildren(control("before"), gap, section, control("after"));
      const at = () => ({ stop: box.getAttribute("tabindex"), role: box.getAttribute("role"), scrolls: box.scrollWidth > box.clientWidth + 1, judged: fresh.getAttribute("data-nd-fit") });
      const late = add("late", to);
      enhanceTables(wrap);
      const called = at();
      const loading = late.load();
      await frames();
      const waiting = at();
      await window.ndArrive(to);
      await loading;
      await frames();
      const came = at();
      // Told again of the faces it has, as WebKitGTK tells them at a zoom.
      const wide = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
      let reads = 0;
      Object.defineProperty(Element.prototype, "scrollWidth", {
        ...wide,
        get() {
          if (this === box) reads += 1;
          return wide.get.call(this);
        },
      });
      document.fonts.dispatchEvent(new Event("loading"));
      await frames();
      Object.defineProperty(Element.prototype, "scrollWidth", wide);
      document.querySelector("#before").focus({ preventScroll: true });
      return { leasts, called, waiting, came, reads };
    };
  });
  const free = { stop: null, role: null, scrolls: false, judged: null };
  const kept = { stop: "0", role: "region", scrolls: true, judged: null };
  for (const [from, to, before, after] of [["broad", "narrow", kept, free], ["narrow", "broad", free, kept]]) {
    const seen = await page.evaluate(([from, to]) => window.ndSkipped(from, to), [from, to]);
    const where = `${from} to ${to}, its least from ${seen.leasts[0]} to ${seen.leasts[1]}`;
    expect(Math.abs(seen.leasts[0] - seen.leasts[1]), `${where}: the two faces are as wide, so this asks nothing`).toBeGreaterThan(4);
    expect(seen.called, `${where}: once the call returns`).toEqual(before);
    expect(seen.waiting, `${where}: while its face is on its way`).toEqual(before);
    expect(seen.came, `${where}: once its face has come`).toEqual(after);
    expect(seen.reads, `${where}: read again for a face it has`).toBe(0);
    if (after !== free) continue;
    await page.keyboard.press("Tab");
    await page.evaluate(() => window.ndMany.frames());
    expect(await page.evaluate(() => document.activeElement.id), `${where}: Tab from the control before it`).toBe("after");
  }
});

/**
 * Whatever is judged holds what it claims, as a reader sees it, where a
 * scrollbar may stand in the box: judged a table, it scrolls nothing
 * sideways, stands no fraction of a pixel past its room and breaks no word;
 * stacked, it scrolls nothing sideways and names every value. `holds` asks
 * that as well, and that the verdict is the room's alone, which is not so in
 * the band a stacked table is held in where scrollbars take room.
 */
function claims(at, where) {
  expect(at.wide, `${where}: it scrolls sideways, ${JSON.stringify(at)}`).toBe(false);
  if (at.fit === "table") {
    expect(at.over, `${where}: a table judged to fit stands past its box`).toBeLessThanOrEqual(READ);
    expect(at.broken, `${where}: words broken inside while it is a table`).toEqual([]);
  } else {
    expect(at.fit, where).toBe("stack");
    expect(at.past, `${where}: values past the box`).toEqual([]);
    expect(at.named, `${where}: every value named by its column`).toBe(at.values);
  }
}

test("with scrollbars that take room, a table stays one while its room holds its least, and a stacked one is a table again once its box holds two scrollbars more", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE BAND, AND ALL IT COSTS. The runner hides every scrollbar, as overlay
  // scrollbars do, WebKitGTK's default, and there a table is a table at its
  // least from either side (the first test in this file). Where scrollbars
  // take room a table drawn in place of its stack may bring one, and it is
  // held stacked until its box, its own scrollbar in it, holds its least and
  // two scrollbars more (the next test says why). Asked, in a browser that
  // draws its scrollbars, as the docs example is drawn, under `medium`, whose
  // stack scrolls nothing down, and under `short`, whose stack does: reached
  // from a narrower box, stacked a pixel short of two scrollbars over its
  // least, there still once a word in it is written again, which measures it
  // again, and a table a pixel past them; reached from a wider one, a table a
  // pixel over its least and a scrollbar it may show, and stacked a pixel
  // under its least. And whatever is judged holds what it claims.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await open(page);
    await helpers(page);
    for (const height of ["as drawn", "medium", "short"]) {
      const { bar, steps } = await page.evaluate(async (cap) => {
        const { table, frames, width, least, read } = window.ndFit;
        if (cap !== "as drawn") table.setAttribute("data-nd-height", cap);
        // The scrollbar a box draws, read off a box of its own.
        const probe = document.createElement("div");
        probe.style.setProperty("overflow-y", "scroll");
        document.body.append(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        await width(1280);
        const at = least();
        const steps = [];
        // The frame's width is the box's, its own scrollbar in it.
        const words = table.querySelector("tbody .nd-table-value").firstChild;
        for (const [from, over] of [
          [320, 2 * bar - 1],
          ["there", 2 * bar - 1],
          [320, 2 * bar + 1],
          [1280, cap === "as drawn" ? 1 : bar + 1],
          [1280, -1],
        ]) {
          if (from === "there") words.data = `${words.data}`;
          else {
            await width(from);
            await width(at + over);
          }
          await frames();
          steps.push({ from, over, at: read() });
        }
        table.removeAttribute("data-nd-height");
        await frames();
        return { bar, steps };
      }, height);
      expect(bar, `${height}: the browser drew no scrollbar, so this asks nothing`).toBeGreaterThan(1);
      const wanted = ["stack", "stack", "table", "table", "stack"];
      for (const [index, { from, over, at }] of steps.entries()) {
        const where = `${height}, from ${from} to ${over} over its least of ${at.least}, a scrollbar of ${bar}`;
        claims(at, where);
        expect(at.fit, where).toBe(wanted[index]);
      }
    }
  } finally {
    await browser.close();
  }
});

test("with scrollbars that take another width at another zoom, a stacked table is a table again two of those at that zoom over its least", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // A SCROLLBAR'S WIDTH IN THE PAGE'S PIXELS MOVES WITH THE ZOOM. WebKitGTK
  // 2.52.4 draws its own in the screen's, so with overlay scrolling off it
  // takes 12 of the page's at 168 dots an inch and 21 at 96. Held to the width
  // read at the first, a table on a window moved to a screen of the second was
  // held to two scrollbars of 12, and 24 to 40 pixels over its least, where its
  // own drawing brings two of 21, it turned on every frame. Chromium keeps a
  // scrollbar's width at every scale, so the page gives its own the two widths,
  // at the two resolutions.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await open(page);
    const scrollbar = (px) => `::-webkit-scrollbar { inline-size: ${px}px !important; }`;
    await page.addStyleTag({
      content: `* { scrollbar-width: auto !important; scrollbar-color: auto !important; }
        ${scrollbar(21)} @media (resolution: 1.75dppx) { ${scrollbar(12)} }`,
    });
    await helpers(page);
    const cdp = await page.context().newCDPSession(page);
    for (const [ratio, bar] of [[1.75, 12], [1, 21], [1.75, 12]]) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: Math.round(1400 / ratio),
        height: Math.round(900 / ratio),
        deviceScaleFactor: ratio,
        mobile: false,
      });
      const steps = await page.evaluate(async (bar) => {
        const { frames, width, least, read } = window.ndFit;
        await frames();
        const probe = document.createElement("div");
        probe.style.setProperty("overflow-y", "scroll");
        document.body.append(probe);
        const drawn = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        const at = least();
        const steps = [];
        for (const over of [2 * bar - 1, 2 * bar + 1]) {
          await width(at - 100);
          await width(at + over);
          steps.push({ over, drawn, at: read() });
        }
        return steps;
      }, bar);
      for (const [index, { over, drawn, at }] of steps.entries()) {
        const where = `at a scale of ${ratio}, ${over} over its least of ${at.least}`;
        expect(drawn, `${where}: the scrollbar the browser draws`).toBe(bar);
        claims(at, where);
        expect(at.fit, where).toBe(["stack", "table"][index]);
      }
    }
  } finally {
    await browser.close();
  }
});

/**
 * Gives a page `ndStand`, which puts a table's `frame` in the box `scroller`
 * of the page `holder`, both the test's own: in the page's tree, or `within` a
 * shadow root in that box, or a slot in it, with `holder` in the shadow root
 * around the slot and the table in the page's tree. `ndRoot` is then what a
 * script is given to enhance, and `helpers` to find, the table in.
 */
async function stands(page) {
  await page.evaluate(() => {
    window.ndStand = async (frame, holder, scroller, within) => {
      const host = Object.assign(document.createElement("div"), { className: "nd-probe-host" });
      document.body.append(within === "a slot" ? host : holder);
      if (!within) {
        window.ndRoot = holder;
        scroller.append(frame);
        return;
      }
      if (within === "a shadow root") scroller.append(host);
      const shadow = host.attachShadow({ mode: "open" });
      await Promise.all(
        [...document.querySelectorAll('link[rel="stylesheet"]')].map((link) => {
          const sheet = link.cloneNode();
          const loaded = new Promise((done) => sheet.addEventListener("load", done));
          shadow.append(sheet);
          return loaded;
        }),
      );
      if (within === "a slot") {
        scroller.append(document.createElement("slot"));
        shadow.append(holder);
      }
      window.ndRoot = within === "a slot" ? host : shadow;
      window.ndRoot.append(frame);
    };
  });
}

/**
 * Where a table's own drawing brings a scrollbar its stack does not: its box,
 * under a `height`; the page around it, which scrolls only while it is a
 * table; and both at once.
 */
const BRINGS = ["under a height", "in a page that scrolls", "under a height in a page that scrolls"];

/**
 * Holds a table to its band in each place its own drawing brings scrollbars,
 * where `asks` says what the table's box and the page around it ask of their
 * bars, each `null` for one that asks nothing, `within` that the table is in a
 * shadow root in that page, or in a slot of it with the page itself in the
 * shadow root around the slot, and `root` what the document's root is given to
 * ask for before that table is made and once those of the cases before were
 * judged.
 */
async function settles(browser, cases) {
  // A SCROLLBAR THE TABLE BRINGS IS NOT ROOM. Two columns whose headings wrap
  // over several lines at its least, and one row: drawn as a table it is
  // taller than its stack, so where only the table makes its box or its page
  // scroll down, the table brings the scrollbar. Judged on the room its stack
  // leaves, it was a table, its scrollbar left less than its least, it was
  // stacked, the stack dropped the scrollbar and it was a table again, on
  // every frame, 39 turns in 40 in Chromium 150 and in WebKitGTK 2.52.4 with
  // overlay scrolling off. Held stacked until its box holds one scrollbar
  // over its least, it turned on every frame still where its box and its
  // page both scroll only while it is a table, which take two. So a stacked
  // table is a table again once its box holds its least and two scrollbars:
  // drawn as a table it then holds its least in what they leave, and stacked
  // again its box is narrower than that. Asked, from a wider box and a
  // narrower one, at a pixel under its least, half a scrollbar over, one and a
  // pixel over, one and a half, and two and a pixel: it settles and turns at
  // most once; whatever it settles on holds what it claims; from a narrower
  // box it is a table only two scrollbars and a pixel over. And drawn again as
  // it was, held in the band, it is not laid out at its least, nor drawn as a
  // table for a frame. Thirty widths watched for 24 frames each, in three
  // places, take 27 seconds on a loaded machine, past the runner's 30 once.
  test.setTimeout(120_000);
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await open(page);
    await stands(page);
    for (const [where, asks, within = null, root = null] of cases) {
      const place = `${where}, asking ${asks.join(" and ")}${within ? `, in ${within}` : ""}${root ? `, its root asking ${root} since` : ""}`;
      if (root) await page.evaluate((root) => document.documentElement.setAttribute("data-nd-page-scrollbars", root), root);
      // The page's own `fit` example, as the page was served, cut down.
      await page.evaluate(async ([where, [own, around], within]) => {
        const { enhanceTables, releaseTables } = await import("/assets/table.js");
        if (window.ndRoot) {
          releaseTables(window.ndRoot);
          window.ndHolder.remove();
          document.querySelector(".nd-probe-host")?.remove();
        }
        const markup = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
        const frame = document.importNode(
          markup.querySelector('[data-nd-table="invoices-fit"]').closest(".nd-table-frame"),
          true,
        );
        const table = frame.querySelector("[data-nd-table]");
        // Its own name and ids, so the page holds each once.
        frame.setAttribute("data-nd-table-frame", "settles");
        table.setAttribute("data-nd-table", "settles");
        const caption = table.querySelector(".nd-table-caption span");
        caption.id = "nd-table-settles-caption";
        frame.querySelector(".nd-table-scroll").setAttribute("aria-labelledby", caption.id);
        for (const group of [...table.querySelectorAll(":scope > colgroup")].slice(2)) group.remove();
        for (const row of table.querySelectorAll("tr")) for (const cell of [...row.children].slice(2)) cell.remove();
        for (const row of [...table.querySelectorAll("tbody tr")].slice(1)) row.remove();
        table.querySelector("tfoot")?.remove();
        const headings = [
          "Number of deployments that failed during the last seven days",
          "Average minutes taken to recover from each of those failures",
        ];
        for (const [index, words] of table.querySelectorAll("thead .nd-table-heading-words").entries()) {
          words.textContent = headings[index];
        }
        const row = table.querySelector("tbody tr");
        row.querySelector("th .nd-table-heading-words").textContent = "3";
        row.querySelector("td .nd-table-label").textContent = headings[1];
        row.querySelector("td .nd-table-value").textContent = "42";
        if (where !== "in a page that scrolls") table.setAttribute("data-nd-height", "short");
        // Over the page, in a box of its own that scrolls only when it is
        // told a height (`in a page`).
        const holder = document.createElement("div");
        holder.className = "nd-probe-holder";
        holder.style.cssText = "position: fixed; inset-block-start: 0; inset-inline-start: 0; overflow: auto";
        holder.style.setProperty("inline-size", `${innerWidth / 2}px`);
        holder.style.setProperty("block-size", `${innerHeight}px`);
        if (own) frame.querySelector(".nd-table-scroll").setAttribute("data-nd-scrollbars", own);
        if (around) holder.setAttribute("data-nd-scrollbars", around);
        window.ndHolder = holder;
        await window.ndStand(frame, holder, holder, within);
        enhanceTables(window.ndRoot);
      }, [where, asks, within]);
      await helpers(page, '[data-nd-table="settles"]');
      const out = await page.evaluate(async ([where, [own, around]]) => {
        const { table, frame, scroll, frames, least, read, gauged } = window.ndFit;
        const holder = window.ndHolder;
        const paged = where !== "under a height";
        // The scrollbar a box draws, read off a box of its own: one that asks
        // for nothing, and one that asks as the table's or the page does.
        const [plain, bar] = [null, own ?? around].map((ask) => {
          const probe = document.createElement("div");
          if (ask) probe.setAttribute("data-nd-scrollbars", ask);
          probe.style.setProperty("overflow-y", "scroll");
          document.body.append(probe);
          const width = probe.offsetWidth - probe.clientWidth;
          probe.remove();
          return width;
        });
        // The room the box is given: its frame's width, or the page's width
        // in a page, which a scrollbar of the page's takes from the box.
        const give = (px) => (paged ? holder : frame).style.setProperty("inline-size", `${px}px`);
        frame.style.setProperty("max-inline-size", "none");
        frame.style.setProperty("flex", "none");
        give(innerWidth / 2);
        await frames();
        const at = least();
        // What it is drawn as each way, read as the page lays it out.
        const drawn = (fit, what) => {
          const judged = table.getAttribute("data-nd-fit");
          table.setAttribute("data-nd-fit", fit);
          const value = what();
          table.setAttribute("data-nd-fit", judged);
          return value;
        };
        // How tall each way, half a scrollbar over its least, and a page as
        // tall as halfway between, so it scrolls only while it is a table.
        give(at + bar / 2);
        await frames();
        const tall = () => frame.getBoundingClientRect().height;
        const heights = { table: drawn("table", tall), stack: drawn("stack", tall) };
        if (paged) holder.style.setProperty("block-size", `${(heights.table + heights.stack) / 2}px`);
        await frames();
        // Each frame's verdict, from the frame after the box is given its room.
        const watch = async () => {
          const seen = [];
          for (let index = 0; index < 24; index += 1) {
            await new Promise((done) => requestAnimationFrame(done));
            seen.push(table.getAttribute("data-nd-fit"));
          }
          return seen;
        };
        const steps = [];
        for (const from of [at - 100, at + 200]) {
          for (const over of [-1, bar / 2, bar + 1, 1.5 * bar, 2 * bar + 1]) {
            give(from);
            await frames();
            await frames();
            give(at + over);
            const seen = await watch();
            steps.push({ from: from - at, over, at: { ...read(), seen } });
          }
        }
        // Drawn again as it was, held in the band, as a page draws a region.
        give(at - 100);
        await frames();
        await frames();
        give(at + bar + 1);
        await frames();
        await frames();
        const { releaseTables, enhanceTables } = await import("/assets/table.js");
        gauged();
        releaseTables(frame);
        enhanceTables(frame);
        const again = { ...read(), seen: await watch(), laid: gauged().laid };
        return { plain, bar, heights, steps, again, errors: window.ndFit.errors };
      }, [where, asks]);
      const { plain, bar, heights, steps, again } = out;
      expect(bar, `${place}: a box drew no scrollbar, so this asks nothing`).toBeGreaterThan(1);
      if (asks.some(Boolean)) expect(plain, `${place}: the page's own scrollbar takes room, so this asks nothing`).toBe(0);
      expect(heights.table, `${place}: its table is not taller than its stack, so this asks nothing`).toBeGreaterThan(
        heights.stack,
      );
      for (const { from, over, at } of steps) {
        const where = `${place}, from ${from} over its least to ${over} over, a scrollbar of ${bar}`;
        claims(at, where);
        const turns = at.seen.filter((fit, index) => index > 0 && fit !== at.seen[index - 1]).length;
        expect(turns, `${where}: it turned more than once, ${at.seen.join(" ")}`).toBeLessThanOrEqual(1);
        expect(new Set(at.seen.slice(10)).size, `${where}: it did not settle, ${at.seen.join(" ")}`).toBe(1);
        expect(at.seen.at(-1), `${where}: it settled on another verdict than it is read as`).toBe(at.fit);
        if (over === -1) expect(at.fit, `${where}: its columns do not fit`).toBe("stack");
        if (over === 2 * bar + 1) expect(at.fit, `${where}: its columns fit what two scrollbars leave`).toBe("table");
        if (from < 0 && over < 2 * bar) expect(at.fit, `${where}: a table from a narrower box in the band`).toBe("stack");
      }
      // So the case asks something: from a wider box, half a scrollbar over
      // its least, the scrollbar its table brings stacks it.
      expect(
        steps.find(({ from, over }) => from > 0 && over === bar / 2).at.fit,
        `${place}: its table brought no scrollbar, so this asks nothing`,
      ).toBe("stack");
      claims(again, `${place}, drawn again as it was`);
      expect(again.seen, `${place}: drawn again as it was, it was drawn as a table`).toEqual(again.seen.map(() => "stack"));
      expect(again.laid, `${place}: drawn again as it was, it was laid out at its least`).toBe(0);
      expect(out.errors, `${place}: what the window heard`).toEqual([]);
    }
  } finally {
    await browser.close();
  }
}

test("with scrollbars that take room, a table whose own drawing brings scrollbars settles, and never turns frame after frame", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // And where the page asks for the drawn bar, narrower than its own, once
  // those tables are judged: a table only two of that bar over its least.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  await settles(browser, [...BRINGS.map((where) => [where, [null, null]]), ["in a page that scrolls", [null, null], null, "drawn"]]);
});

test("in a box that asks for the drawn scrollbar over a page whose own take no room, a table whose own drawing brings one settles", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE ASK DRAWS A BAR THAT TAKES ROOM WHERE THE PAGE'S OWN TAKES NONE, as
  // WebKitGTK's takes none by default. Held to the page's own bar there was no
  // band, and a table up to a bar over its least turned on every frame, 59
  // turns in 60 in Chromium 150 and in WebKitGTK 2.52.4: in its own box, which
  // asks, and in one that asks around it, the table in its tree, in a shadow
  // root in it or in a slot of it, which it is no child of. So it did where the
  // page asks on its root once a table has been judged, the band left at the
  // page's own bar, read before.
  const browser = await playwright[browserName].launch({
    ...launchOptions,
    args: [...(launchOptions.args ?? []), OVERLAY_SCROLLBARS],
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  await settles(browser, [
    ["under a height", ["drawn", null]],
    ["in a page that scrolls", [null, "auto-hide"]],
    // The widest bar of the two, where the page around it asks for the engine's.
    ["under a height in a page that scrolls", ["auto-hide", "engine"]],
    ["in a page that scrolls", [null, "drawn"], "a shadow root"],
    ["in a page that scrolls", [null, "drawn"], "a slot"],
    ["in a page that scrolls", [null, null], null, "drawn"],
  ]);
});

/**
 * Where a table whose own drawing brings three scrollbars stands: in the
 * page's tree, or `within` a shadow root or a slot (`stands`); in a page that
 * is a box over the document, or `itself` the one that scrolls, at the `zoom`
 * of the browser's own; and in boxes that ask for the bar `asks` names over a
 * page whose own take no room.
 */
const THREE = {
  "": {},
  ", in a shadow root": { within: "a shadow root" },
  ", in a slot": { within: "a slot" },
  ", where the page itself scrolls": { itself: true },
  ", where the page itself scrolls at a browser zoom of 67%": { itself: true, zoom: 0.67 },
  ", in boxes that ask for the drawn one over a page whose own take none": { asks: "drawn" },
};

for (const [place, { within = null, itself = false, zoom = 1, asks = null }] of Object.entries(THREE)) test(`with scrollbars that take room, a table whose own drawing brings three scrollbars settles, a scrollbar later${place}`, async ({
  playwright,
  browserName,
  launchOptions,
}, testInfo) => {
  // THREE IS MORE THAN THE BAND. A box under a `height`, in a panel that
  // scrolls only while it is a table, in a page that does too: drawn as a
  // table, three scrollbars take the box's room. A table two and a half
  // scrollbars over its least was a table, was stacked in what three left,
  // and was a table again once the stack gave them back, on every frame, 29
  // turns in 30 in Chromium 150 with its scrollbars drawn and in WebKitGTK
  // 2.52.4 with overlay scrolling off. Its band takes a scrollbar more for
  // each turn its own drawing undoes, so it settles. Asked, from a wider box
  // and a narrower one, each a draw of its own, at a pixel under its least,
  // half a scrollbar over, two and a half and three and a pixel: it settles,
  // turns at most three times and holds what it claims; two and a half over,
  // it is stacked from either side, and three and a pixel over, a table. And
  // drawn again as it was, held stacked two and a half over, it is not laid
  // out at its least, nor drawn as a table for a frame.
  //
  // AND IN A SHADOW ROOT IN THAT PANEL, OR A SLOT OF ONE THAT HOLDS IT. What
  // three scrollbars take is the drawing's only as far as the boxes around the
  // table can show as many (`scrollers`), and around a table in a shadow root
  // or a slot they are no parents of it. Not counted there, its band took no
  // more than two, and two and a half over its least the table turned on every
  // frame.
  //
  // AND WHERE THE PAGE ITSELF IS THE ONE THAT SCROLLS, the commonest page
  // there is: its root's `overflow` says nothing of it, so the walk counts it
  // apart, and in a box over the document that count was one to spare and held
  // nothing. The three it brings are then as many as are counted, and at a
  // browser zoom of 67% they take up to 0.0047 pixels more than three read off
  // a box, which is what the slack in `brought` is for: with none, the table
  // turned on every frame there, as at 100 and 110 dots an inch in WebKitGTK
  // 2.52.4 with overlay scrolling off. An emulated resolution keeps a
  // scrollbar's width in the page's pixels, so the zoom is the browser's,
  // given in its profile. At 90%, 110% and 175% they may take more than the
  // slack, and the table turns on every frame there, as in 0.4.3
  // (`[state.fit]` in the contract), so none of those is asked.
  //
  // AND IN BOXES THAT ASK FOR THE DRAWN BAR over a page whose own take no
  // room, where the bar read is the widest the boxes ask for: read off the
  // page's own it was none, and nothing was learned from a turn.
  test.setTimeout(120_000);
  const options = {
    ...launchOptions,
    args: [...(launchOptions.args ?? []), ...(asks ? [OVERLAY_SCROLLBARS] : [])],
    ignoreDefaultArgs: ["--hide-scrollbars"],
  };
  const viewport = { width: 1400, height: 900 };
  const profile = zoom === 1 ? null : testInfo.outputPath("profile");
  if (profile) {
    // What the browser zooms each page to: a power of 1.2, for its one partition.
    mkdirSync(join(profile, "Default"), { recursive: true });
    const partition = { default_zoom_level: { x: Math.log(zoom) / Math.log(1.2) } };
    writeFileSync(join(profile, "Default", "Preferences"), JSON.stringify({ partition }));
  }
  const browser = await (profile
    ? playwright[browserName].launchPersistentContext(profile, { ...options, viewport })
    : playwright[browserName].launch(options));
  try {
    const page = await (profile ? browser.newPage() : browser.newPage({ viewport }));
    await open(page);
    expect(await page.evaluate(() => devicePixelRatio), "the zoom the page is drawn at").toBeCloseTo(zoom, 5);
    await stands(page);
    await page.evaluate(async ([within, itself, asks]) => {
      const { enhanceTables } = await import("/assets/table.js");
      const markup = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
      const frame = document.importNode(
        markup.querySelector('[data-nd-table="invoices-fit"]').closest(".nd-table-frame"),
        true,
      );
      const table = frame.querySelector("[data-nd-table]");
      frame.setAttribute("data-nd-table-frame", "nested");
      table.setAttribute("data-nd-table", "nested");
      const caption = table.querySelector(".nd-table-caption span");
      caption.id = "nd-table-nested-caption";
      frame.querySelector(".nd-table-scroll").setAttribute("aria-labelledby", caption.id);
      table.setAttribute("data-nd-height", "medium");
      // One row, whose client is many short words: drawn as a table at its
      // least, the column is narrow and the row tall.
      const rows = [...table.querySelectorAll("tbody tr")];
      for (const row of rows.slice(1)) row.remove();
      const client = rows[0].querySelector('[data-nd-column="client"] .nd-table-value');
      client.textContent = Array.from({ length: 60 }, (_, at) => ["one", "two", "six", "ten", "red", "big"][at % 6]).join(" ");
      // A page of its own over the page, which scrolls only once it is told a
      // height, and in it a panel that scrolls only once it is told one.
      // Or the document itself, holding nothing else, as wide as its root is
      // told: less than the window by as much as it is to be narrower.
      const holder = document.createElement("div");
      holder.className = "nd-probe-holder";
      if (itself) {
        document.body.replaceChildren();
        document.body.style.cssText = "display: block; min-block-size: 0; margin: 0; padding: 0";
        window.ndWhole = document.documentElement.getBoundingClientRect().width;
      } else {
        holder.style.cssText = "position: fixed; inset-block-start: 0; inset-inline-start: 0; overflow: auto";
        holder.style.setProperty("block-size", `${innerHeight}px`);
      }
      const spacer = document.createElement("div");
      spacer.style.setProperty("block-size", "100px"); // allow-literal: a page's own spacer above the panel, not a step of the scale
      const panel = document.createElement("div");
      panel.style.setProperty("overflow-y", "auto");
      holder.append(spacer, panel);
      if (asks) for (const box of [frame.querySelector(".nd-table-scroll"), panel, holder]) box.setAttribute("data-nd-scrollbars", asks);
      window.ndSpacer = spacer;
      window.ndPanel = panel;
      window.ndHolder = itself ? document.documentElement : holder;
      await window.ndStand(frame, holder, panel, within);
      enhanceTables(window.ndRoot);
    }, [within, itself, asks]);
    await helpers(page, '[data-nd-table="nested"]');
    const out = await page.evaluate(async ([itself, asks]) => {
      const { table, frame, scroll, frames, least, read, gauged } = window.ndFit;
      const { ndSpacer: spacer, ndPanel: panel, ndHolder: holder, ndRoot: root } = window;
      // The scrollbar a box draws, and one that asks as those around the table
      // do, unrounded, since a zoom gives it a fraction of a pixel.
      const [plain, bar] = [null, asks].map((ask) => {
        const probe = document.createElement("div");
        if (ask) probe.setAttribute("data-nd-scrollbars", ask);
        probe.style.setProperty("overflow-y", "scroll");
        const inside = document.createElement("div");
        probe.append(inside);
        document.body.append(probe);
        const width = probe.getBoundingClientRect().width - inside.getBoundingClientRect().width;
        probe.remove();
        return width;
      });
      frame.style.setProperty("max-inline-size", "none");
      frame.style.setProperty("flex", "none");
      const give = (px) => holder.style.setProperty("inline-size", itself ? `calc(100% - ${window.ndWhole - px}px)` : `${px}px`);
      give(innerWidth / 2);
      await frames();
      const at = least();
      const drawn = (fit, what) => {
        const judged = table.getAttribute("data-nd-fit");
        table.setAttribute("data-nd-fit", fit);
        const value = what();
        table.setAttribute("data-nd-fit", judged);
        return value;
      };
      // How tall the frame is each way two and a half scrollbars over its
      // least; the panel stops halfway between, and the page halfway between
      // what it holds each way, so both scroll only while it is a table.
      give(at + 2.5 * bar);
      await frames();
      const tall = () => frame.getBoundingClientRect().height;
      const heights = { table: drawn("table", tall), stack: drawn("stack", tall) };
      const stop = (heights.table + heights.stack) / 2;
      panel.style.setProperty("max-block-size", `${stop}px`);
      const holds = (stop + heights.stack) / 2;
      if (itself) spacer.style.setProperty("block-size", `${innerHeight - holds}px`);
      else holder.style.setProperty("block-size", `${100 + holds}px`);
      await frames();
      const scrolled = () => ({
        box: scroll.scrollHeight > scroll.clientHeight + 1,
        panel: panel.scrollHeight > panel.clientHeight + 1,
        page: holder.scrollHeight > holder.clientHeight + 1,
      });
      const brings = { table: drawn("table", scrolled), stack: drawn("stack", scrolled) };
      // `read` takes off the scrollbar the box shows in whole pixels, as the
      // engine says one, so it is given back the fraction a zoom draws.
      const told = () => {
        const [at, whole] = [read(), scroll.offsetWidth - scroll.clientWidth];
        return { ...at, over: at.over - (whole > 0 ? whole - bar : 0) };
      };
      const watch = async () => {
        const seen = [];
        for (let index = 0; index < 30; index += 1) {
          await new Promise((done) => requestAnimationFrame(done));
          seen.push(table.getAttribute("data-nd-fit"));
        }
        return seen;
      };
      // Each step a box the table has not been drawn in, so its band is
      // learned again: a table drawn again where it changed is measured again.
      const fresh = async () => {
        const { releaseTables, enhanceTables } = await import("/assets/table.js");
        releaseTables(root);
        table.querySelector("tbody tr").dataset.ndStep = String(Math.random());
        enhanceTables(root);
      };
      const steps = [];
      for (const from of [at - 100, at + 200]) {
        for (const over of [-1, bar / 2, 2.5 * bar, 3 * bar + 1]) {
          give(from);
          await fresh();
          await frames();
          await frames();
          const before = table.getAttribute("data-nd-fit");
          give(at + over);
          const seen = await watch();
          steps.push({ from: from - at, over, before, at: { ...told(), seen } });
        }
      }
      // Drawn again as it was, held a scrollbar under three, as a page draws
      // a region.
      give(at + 200);
      await fresh();
      await frames();
      await frames();
      give(at + 2.5 * bar);
      await frames();
      await frames();
      await frames();
      const { releaseTables, enhanceTables } = await import("/assets/table.js");
      gauged();
      releaseTables(root);
      enhanceTables(root);
      const again = { ...told(), seen: await watch(), laid: gauged().laid };
      return { plain, bar, heights, brings, steps, again, errors: window.ndFit.errors };
    }, [itself, asks]);
    const { plain, bar, heights, brings, steps, again } = out;
    expect(bar, "a box drew no scrollbar, so this asks nothing").toBeGreaterThan(1);
    if (asks) expect(plain, "the page's own scrollbar takes room, so this asks nothing").toBe(0);
    expect(heights.table, "its table is not taller than its stack, so this asks nothing").toBeGreaterThan(heights.stack);
    expect(brings.table, "drawn as a table, its box, the panel and the page do not all scroll, so this asks nothing").toEqual({
      box: true,
      panel: true,
      page: true,
    });
    expect(brings.stack, "stacked, something scrolls down, so this asks nothing").toEqual({
      box: false,
      panel: false,
      page: false,
    });
    for (const { from, over, before, at } of steps) {
      const where = `from ${from} over its least to ${over} over, a scrollbar of ${bar}, ${before} before`;
      claims(at, where);
      const turns = [before, ...at.seen].filter((fit, index, all) => index > 0 && fit !== all[index - 1]).length;
      expect(turns, `${where}: it turned more than three times, ${at.seen.join(" ")}`).toBeLessThanOrEqual(3);
      expect(new Set(at.seen.slice(10)).size, `${where}: it did not settle, ${at.seen.join(" ")}`).toBe(1);
      expect(at.seen.at(-1), `${where}: it settled on another verdict than it is read as`).toBe(at.fit);
      if (over === -1) expect(at.fit, `${where}: its columns do not fit`).toBe("stack");
      if (over === 2.5 * bar) expect(at.fit, `${where}: its columns do not fit what three scrollbars leave`).toBe("stack");
      if (over === 3 * bar + 1) expect(at.fit, `${where}: its columns fit what three scrollbars leave`).toBe("table");
    }
    claims(again, "drawn again as it was");
    expect(again.fit, "drawn again as it was, two and a half scrollbars over its least").toBe("stack");
    expect(again.seen, "drawn again as it was, it was drawn as a table").toEqual(again.seen.map(() => "stack"));
    expect(again.laid, "drawn again as it was, it was laid out at its least").toBe(0);
    expect(out.errors, "what the window heard").toEqual([]);
  } finally {
    await browser.close();
    if (profile) rmSync(profile, { recursive: true, force: true });
  }
});

/**
 * A box a page narrows for a frame and gives back, as a pointer that drags a
 * window's edge or a splitter across a table's least gives it: over its least,
 * under and over again, one frame each, in pixels over its least.
 */
const BACK_AND_FORTH = [
  [40, -60, 40],
  [4, -4, 4],
  [0.5, -0.5, 0.5],
];

test("a box a page narrows for a frame and gives back leaves the table to its box", async ({ page }) => {
  // NOTHING IS LEARNED FROM A BOX THAT MOVES. A table judged a table,
  // stacked the frame after in a narrower box and given its room back the
  // frame after that is what a table that brings a scrollbar looked like to
  // the script that learned one, and so is a box a page narrows for a frame:
  // learned so, a box given 40 pixels over the least, 60 under and 40 over
  // held the table stacked 40 pixels over its least, drawn again as it was
  // too, in Chromium 150 with its scrollbars hidden and in WebKitGTK 2.52.4
  // with its overlay ones, where no scrollbar takes room. Asked where
  // scrollbars take none, as the runner draws them: after each back and forth
  // it is a table, and drawn again as it was.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const out = await page.evaluate(async (sequences) => {
    const { table, frame, frames, width, least, read } = window.ndFit;
    const frame1 = () => new Promise((done) => requestAnimationFrame(done));
    await width(1280);
    const at = least();
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const runs = [];
    for (const steps of sequences) {
      // Stacked first, then each step on a frame of its own, the verdict read
      // on the frame after it, and held for twenty.
      await width(at - 100);
      await frames();
      const seen = [];
      for (const over of steps) {
        frame.style.setProperty("inline-size", `${at + over}px`);
        await frame1();
        seen.push(table.getAttribute("data-nd-fit"));
      }
      for (let index = 0; index < 20; index += 1) await frame1();
      const held = read();
      releaseTables(frame);
      enhanceTables(frame);
      await frames();
      runs.push({ steps, seen, held, again: read() });
    }
    return { at, runs, errors: window.ndFit.errors };
  }, BACK_AND_FORTH);
  for (const { steps, seen, held, again } of out.runs) {
    const where = `given ${steps.join(", ")} over its least of ${out.at}`;
    expect(seen.slice(0, 2), `${where}: the back and forth turned it neither way, so this asks nothing`).toEqual([
      "table",
      "stack",
    ]);
    holds(held, `${where}, held`);
    expect(held.fit, `${where}, held`).toBe("table");
    holds(again, `${where}, drawn again as it was`);
    expect(again.fit, `${where}, drawn again as it was`).toBe("table");
  }
  expect(out.errors, "what the window heard").toEqual([]);
});

test("a table drawn again as it was is not laid out again", async ({ page }) => {
  // A PAGE THAT DRAWS A REGION AGAIN releases and enhances every table in it,
  // the unchanged ones too. Measuring each again laid each out at its least on
  // every draw, so one that comes back as it went keeps what it measured. Its
  // least is laid out by writing `inline-size` on it, which a page sees.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const [unchanged, changed, footed, edged, held] = await page.evaluate(async () => {
    const { table, frame, scroll, frames, width, read } = window.ndFit;
    await width(600);
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const draw = async (between) => {
      const writes = [];
      const watch = new MutationObserver((records) => {
        for (const record of records) writes.push(record.attributeName);
      });
      watch.observe(table, { attributes: true, attributeFilter: ["style", "data-nd-fit"] });
      releaseTables(frame);
      between();
      enhanceTables(frame);
      await frames();
      writes.push(...watch.takeRecords().map((record) => record.attributeName));
      watch.disconnect();
      return { writes, at: read() };
    };
    const once = await draw(() => {});
    const words = table.querySelector('tbody .nd-table-cell[data-nd-column="client"] .nd-table-value').firstChild;
    const twice = await draw(() => {
      words.data = `${words.data} Holdings`;
    });
    // AND ONE WITH A TOTAL IN ITS FOOT, which the script writes again at each
    // enhancement: a value written as it was is no change to what it holds.
    await draw(() => {
      const foot = document.createElement("tfoot");
      foot.className = "nd-table-section";
      foot.setAttribute("role", "rowgroup");
      const row = table.querySelector("tbody .nd-table-row").cloneNode(true);
      const cells = [...row.children];
      cells[0].querySelector(".nd-table-heading-words").textContent = "Total";
      for (const cell of cells.slice(1)) {
        cell.querySelector(".nd-table-value").textContent = "";
        cell.removeAttribute("data-nd-sort-value");
      }
      const amount = row.querySelector('[data-nd-column="amount"]');
      amount.setAttribute("data-nd-aggregate", "sum");
      amount.querySelector(".nd-table-value").textContent = "R$ 0,00";
      foot.append(row);
      table.append(foot);
    });
    const total = table.querySelector('tfoot [data-nd-column="amount"] .nd-table-value').textContent;
    const footed = await draw(() => {});
    // AND IN A BOX WITHIN HALF A PIXEL OF ITS LEAST, on the other side of it
    // from the box's `clientWidth`, which is rounded. Judged on that as it was
    // enhanced, it was judged the other way and back on every draw, a stacked
    // layout each time; it keeps its verdict until its box tells its width.
    const least = window.ndFit.least();
    const edge = Math.floor(least) + 0.5;
    const box = (least + edge) / 2;
    await width(box);
    const edged = { ...(await draw(() => {})), box, least, rounded: scroll.clientWidth };
    // AND HOLDING AN `Info` AND A `Tooltip`, which write on what is inside it
    // as they are enhanced, the `Info` showing its marker: released before
    // them and enhanced after them, as a page that draws a region again is
    // told to, it comes back as it went.
    const markup = async (path) =>
      new DOMParser().parseFromString(await (await fetch(path)).text(), "text/html");
    const info = (await markup(location.href)).querySelector('[data-nd-table="balances"] [data-nd-info]');
    const tip = (await markup("/en/tooltip/")).querySelector("[data-nd-tooltip]");
    await width(800);
    // Their ids made the table's own, so the page holds each once.
    for (const [part, id] of [
      [info.querySelector(".nd-info-marker"), "nd-probe-info"],
      [info.querySelector(".nd-info-note"), "nd-probe-info-note"],
      [tip.querySelector(".nd-tooltip-bubble"), "nd-probe-tip"],
    ]) {
      part.id = id;
    }
    info.querySelector(".nd-info-marker").setAttribute("aria-controls", "nd-probe-info-note");
    table.querySelector('thead [data-nd-column="amount"] .nd-table-heading-words').append(document.importNode(info, true));
    table.querySelector('tbody .nd-table-cell[data-nd-column="client"]').append(document.importNode(tip, true));
    const { enhanceInfos, releaseInfos } = await import("/assets/info.js");
    const { enhanceTooltips, releaseTooltips } = await import("/assets/tooltip.js");
    const around = () => {
      releaseInfos(frame);
      releaseTooltips(frame);
      enhanceInfos(frame);
      enhanceTooltips(frame);
    };
    // Twice, since releasing a note writes its `hidden` as a script writes it,
    // empty where the markup wrote `true`, and the first copy is the markup's.
    await draw(around);
    await draw(around);
    const shown = !table.querySelector(".nd-info-marker").hidden;
    const held = { ...(await draw(around)), shown, tip: table.querySelector("[data-nd-tooltip]").dataset.ndEnhanced };
    return [once, twice, { ...footed, total }, edged, held];
  });
  holds(unchanged.at, "drawn again as it was");
  holds(changed.at, "drawn again with a word changed");
  holds(footed.at, "drawn again as it was, with a total");
  holds(edged.at, `drawn again as it was in a box of ${edged.box}, its least ${edged.least}`);
  holds(held.at, "drawn again as it was, holding an Info and a Tooltip");
  expect(unchanged.writes, "the table was laid out at its least again").toEqual([]);
  expect(changed.writes, "a changed table kept what it measured before").toContain("style");
  expect(footed.total, "the total was not counted, so this asks nothing").not.toBe("R$ 0,00");
  expect(footed.writes, "a table with a total was laid out at its least again").toEqual([]);
  expect(
    edged.rounded < edged.least,
    `the box's clientWidth, ${edged.rounded}, is on the box's side of its least, so this asks nothing`,
  ).toBe(edged.box > edged.least);
  expect(edged.writes, "a table in a box within half a pixel of its least was judged again").toEqual([]);
  expect(held.shown, "the Info's marker was not shown, so this asks nothing").toBe(true);
  expect(held.at.fit, "the table holding them was stacked, its headings out of sight").toBe("table");
  expect(held.tip, "the Tooltip was not enhanced, so this asks nothing").toBe("tooltip");
  expect(held.writes, "a table holding an Info and a Tooltip was laid out at its least again").toEqual([]);
});

test("many tables a change reaches are laid out at their least together, then judged, then measured", async ({ page }) => {
  // ONE LAYOUT OF THE PAGE FOR EVERY TABLE A CHANGE REACHES, NOT ONE EACH.
  // Each table laid out at its least after the one before had written its
  // verdict, and its box read after its own, was a layout of the page for
  // each: a page of 200 took two to four times `auto`'s to draw first, to
  // turn, and to hear a cell written in each (`heardFit`, `measureAgain`).
  // Its least is laid out by writing `inline-size` on it and taking it off,
  // its verdict is `data-nd-fit`, and its box is measured where its `role` is
  // written, so the order of those writes is the order of the work: every
  // table set to its least before any is taken off it, and every verdict
  // written before any box is measured.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  const [first, turned, changed] = await page.evaluate(async () => {
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const markup = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
    const source = markup.querySelector('[data-nd-table="invoices-fit"]').closest(".nd-table-frame");
    releaseTables(document);
    const wrap = document.createElement("div");
    document.body.replaceChildren(wrap);
    const tables = [];
    for (let at = 0; at < 6; at += 1) {
      const frame = document.importNode(source, true);
      const table = frame.querySelector(".nd-table");
      table.setAttribute("data-nd-table", `many-${at}`);
      wrap.append(frame);
      tables.push(table);
    }
    await frames();
    // What a change wrote, in the order it was written, until it settles: the
    // writes themselves, heard as they are made.
    const watched = async (change) => {
      const order = [];
      const boxes = new Set(tables.map((table) => table.closest(".nd-table-scroll")));
      const styles = new Set(tables.map((table) => table.style));
      const element = Element.prototype;
      const style = CSSStyleDeclaration.prototype;
      const { setAttribute, removeAttribute } = element;
      const { setProperty, removeProperty } = style;
      const attribute = (at, name) => {
        if (name === "data-nd-fit" && tables.includes(at)) order.push("judged");
        if (name === "role" && boxes.has(at)) order.push("measured");
      };
      element.setAttribute = function (name, value) {
        attribute(this, name);
        return setAttribute.call(this, name, value);
      };
      element.removeAttribute = function (name) {
        attribute(this, name);
        return removeAttribute.call(this, name);
      };
      style.setProperty = function (name, value, priority) {
        if (name === "inline-size" && styles.has(this)) order.push(value === "min-content" ? "least" : "back");
        return setProperty.call(this, name, value, priority);
      };
      style.removeProperty = function (name) {
        if (name === "inline-size" && styles.has(this)) order.push("back");
        return removeProperty.call(this, name);
      };
      try {
        change();
        await frames();
        await frames();
      } finally {
        Object.assign(element, { setAttribute, removeAttribute });
        Object.assign(style, { setProperty, removeProperty });
      }
      const verdicts = tables.map((table) => table.getAttribute("data-nd-fit"));
      return { order, verdicts };
    };
    const first = await watched(() => enhanceTables(wrap));
    const turned = await watched(() => {
      wrap.style.inlineSize = "320px"; // allow-literal: a box width this test asks for, not a step of the scale
    });
    await watched(() => {
      wrap.style.inlineSize = "";
    });
    const changed = await watched(() => {
      for (const table of tables) {
        table.querySelector('tbody .nd-table-cell[data-nd-column="client"] .nd-table-value').append(" Holdings");
      }
    });
    return [first, turned, changed];
  });
  // Every table set to its least before any is taken off it, and once.
  const together = (order, where) => {
    const least = order.flatMap((step, at) => (step === "least" ? [at] : []));
    const back = order.flatMap((step, at) => (step === "back" ? [at] : []));
    expect(least.length, `${where}: the tables laid out at their least, ${order.join(" ")}`).toBe(6);
    expect(back.length, `${where}: the tables taken off their least, ${order.join(" ")}`).toBe(6);
    expect(Math.max(...least) < Math.min(...back), `${where}: one table at a time, ${order.join(" ")}`).toBe(true);
  };
  together(first.order, "drawn first");
  expect(first.verdicts, "the tables were not judged tables in a box of 1400").toEqual(Array(6).fill("table"));
  together(changed.order, "a cell written in each");
  // Every verdict written before any box is measured.
  const judged = turned.order.flatMap((step, at) => (step === "judged" ? [at] : []));
  const measured = turned.order.flatMap((step, at) => (step === "measured" ? [at] : []));
  expect(turned.verdicts, "the tables were not stacked in a box of 320").toEqual(Array(6).fill("stack"));
  expect(judged.length, `turned: the verdicts written, ${turned.order.join(" ")}`).toBe(6);
  expect(measured.length, `turned: the boxes measured, ${turned.order.join(" ")}`).toBe(6);
  expect(Math.max(...judged) < Math.min(...measured), `turned: one table at a time, ${turned.order.join(" ")}`).toBe(
    true,
  );
});

/**
 * A page of `count` `fit` tables, the docs example's, each in the page's own
 * width, and what is asked of it: `watched` runs a change and says every table
 * set to its least and taken off it, in the order it was, until the page
 * settles.
 */
async function many(page, count) {
  await page.evaluate(async (count) => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const markup = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
    const source = markup.querySelector('[data-nd-table="invoices-fit"]').closest(".nd-table-frame");
    releaseTables(document);
    const wrap = document.createElement("div");
    document.body.replaceChildren(wrap);
    const draw = (count) => {
      releaseTables(wrap);
      wrap.replaceChildren(
        ...Array.from({ length: count }, (_, at) => {
          const frame = document.importNode(source, true);
          frame.querySelector(".nd-table").setAttribute("data-nd-table", `many-${at}`);
          return frame;
        }),
      );
      enhanceTables(wrap);
    };
    const tables = () => [...wrap.querySelectorAll(".nd-table")];
    const least = () => {
      const copy = tables()[0].cloneNode(true);
      copy.removeAttribute("data-nd-table");
      copy.setAttribute("data-nd-fit", "table");
      copy.style.setProperty("inline-size", "min-content", "important");
      wrap.append(copy);
      const width = Number.parseFloat(getComputedStyle(copy).inlineSize);
      copy.remove();
      return width;
    };
    const watched = async (change) => {
      const order = [];
      const names = new Map(tables().map((table) => [table.style, table.getAttribute("data-nd-table")]));
      const style = CSSStyleDeclaration.prototype;
      const { setProperty, removeProperty } = style;
      style.setProperty = function (name, value, priority) {
        if (name === "inline-size" && names.has(this)) order.push([value === "min-content" ? "least" : "back", names.get(this)]);
        return setProperty.call(this, name, value, priority);
      };
      style.removeProperty = function (name) {
        if (name === "inline-size" && names.has(this)) order.push(["back", names.get(this)]);
        return removeProperty.call(this, name);
      };
      // And how often a box is read before any table is laid out for it.
      let early = 0;
      const wide = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
      Object.defineProperty(Element.prototype, "scrollWidth", {
        ...wide,
        get() {
          if (order.length === 0 && this.matches(".nd-table-scroll")) early += 1;
          return wide.get.call(this);
        },
      });
      try {
        await change();
        await frames();
        await frames();
      } finally {
        Object.assign(style, { setProperty, removeProperty });
        Object.defineProperty(Element.prototype, "scrollWidth", wide);
      }
      return { order, early, verdicts: tables().map((table) => table.getAttribute("data-nd-fit")) };
    };
    window.ndMany = { wrap, frames, draw, tables, least, watched };
    draw(count);
    await frames();
  }, count);
}

/** Every one of `count` tables set to its least once, all of them before any is taken off it. */
function inOnePass({ order }, count, where) {
  const steps = order.map(([step]) => step).join(" ");
  const least = order.flatMap(([step], at) => (step === "least" ? [at] : []));
  const back = order.flatMap(([step], at) => (step === "back" ? [at] : []));
  expect(least.length, `${where}: the tables laid out at their least, ${steps}`).toBe(count);
  expect(new Set(least.map((at) => order[at][1])).size, `${where}: a table was laid out at its least twice`).toBe(count);
  expect(Math.max(...least) < Math.min(...back), `${where}: one table at a time, ${steps}`).toBe(true);
}

test("many stacked tables read a scrollbar once for each ask around them, and none as their box changes width", async ({ page }) => {
  // THE BAND'S SCROLLBAR IS READ OFF A BOX PUT IN THE PAGE, A LAYOUT OF IT. Read
  // for each table at each frame of a box that slides, 160 stacked tables laid
  // the page out 4,698 times in 30 frames in Chromium 150, where once for each
  // ask is 29, a frame each.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 6);
  const { read, seen } = await page.evaluate(async () => {
    const { wrap, tables, least } = window.ndMany;
    const at = least();
    const next = () => new Promise((done) => requestAnimationFrame(done));
    // The boxes put in the body, by what each asks.
    const read = [];
    const watch = new MutationObserver((records) => {
      for (const { addedNodes } of records) for (const node of addedNodes) read.push(node.getAttribute("data-nd-scrollbars"));
    });
    watch.observe(document.body, { childList: true });
    wrap.setAttribute("data-nd-scrollbars", "drawn");
    const seen = new Set();
    for (let frame = 0; frame < 20; frame += 1) {
      wrap.style.setProperty("inline-size", `${at - 100 + frame}px`);
      await next();
      if (frame > 1) for (const table of tables()) seen.add(table.getAttribute("data-nd-fit"));
    }
    await next();
    watch.disconnect();
    return { read, seen: [...seen] };
  });
  expect(seen, "the tables were not stacked throughout, so this asks nothing").toEqual(["stack"]);
  expect(read.filter((ask) => ask === "drawn"), "the box that asks for the drawn scrollbar").toHaveLength(1);
  expect(read.filter((ask) => ask === null).length, "the box that asks for nothing").toBeLessThanOrEqual(1);
});

test("many tables told of a face that has loaded already are measured in one pass, and none where no face came", async ({
  page,
}) => {
  // AS WEBKITGTK 2.52.4 TELLS A FACE IT TAKES FROM ITS MEMORY (`faces.js`):
  // one `loading` for each face a page draws, after each change of the
  // resolution, every one of them there and `ready` resolved. Each table
  // measured again at each by a listener of its own, one at a time, was a
  // layout of the page or two for every table at every face: Noctua Central's
  // page of commands, 166 tables, was drawn next 4 to 9 seconds later.
  await page.addInitScript(TOLD_ONCE_LOADED);
  await page.setViewportSize({ width: 1400, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  let arrive;
  const held = new Promise((done) => {
    arrive = done;
  });
  await page.exposeFunction("ndArrive", () => arrive());
  await page.route("**/nd-probe-*.woff2", async (route) => {
    if (route.request().url().includes("NdProbeTold")) await held;
    await route.fulfill({ body: face, contentType: "font/woff2" });
  });
  await open(page);
  await many(page, 8);
  const steps = await page.evaluate(async () => {
    const { wrap, frames, draw, least, watched } = window.ndMany;
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const family = getComputedStyle(wrap).fontFamily;
    const load = async (name, sizeAdjust) => {
      const face = new FontFace(name, `url("/nd-probe-${name}-${sizeAdjust}.woff2")`, { sizeAdjust });
      document.fonts.add(face);
      await face.load();
      await frames();
      return face;
    };
    // Its least in its own face and in a wider one, and a box between them.
    const own = least();
    const probe = await load("NdProbeBefore", "130%");
    wrap.style.setProperty("font-family", `"NdProbeBefore", ${family}`);
    const wide = least();
    document.fonts.delete(probe);
    wrap.style.setProperty("font-family", `"NdProbeTold", ${family}`);
    wrap.style.setProperty("inline-size", `${Math.round((own + wide) / 2)}px`);
    draw(8);
    await frames();
    // Every face the page has now, told of already.
    await window.ndTell(1);
    const none = await watched(() => window.ndTell(4));
    // AND ONE DRAWN AGAIN WHILE THE FACE LOADS, beside those told that it
    // does, is measured with them once it has.
    let told;
    let status;
    const came = await watched(async () => {
      const coming = load("NdProbeTold", "130%");
      await window.ndTell(1);
      ({ status } = document.fonts);
      releaseTables(wrap.lastElementChild);
      enhanceTables(wrap.lastElementChild);
      await window.ndArrive();
      told = await coming;
      await window.ndTell(4);
    });
    // THE FACES, NOT HOW MANY: one taken off and another loaded under its
    // name leave as many loaded as before.
    const loaded = () => [...document.fonts].filter((face) => face.status === "loaded").length;
    const before = loaded();
    let last;
    const swapped = await watched(async () => {
      document.fonts.delete(told);
      last = await load("NdProbeTold", "60%");
      await window.ndTell(4);
    });
    const after = loaded();
    // And one taken off with none in its place leaves the others, all of them
    // faces the tables were measured in.
    const went = await watched(async () => {
      document.fonts.delete(last);
      await window.ndTell(4);
    });
    return { own, wide, none, status, came, swapped, went, counted: [before, after] };
  });
  expect(steps.wide, "the face is no wider, so this asks nothing").toBeGreaterThan(steps.own + 2);
  expect(steps.none.order, "told of faces it was measured in, a table was laid out at its least").toEqual([]);
  expect(steps.none.verdicts, "the tables do not fit in their own face, so this asks nothing").toEqual(
    Array(8).fill("table"),
  );
  expect(steps.status, "the face loaded before a table was drawn again, so this asks less").toBe("loading");
  inOnePass(steps.came, 8, "a face came");
  expect(steps.came.verdicts, "measured in the face that came").toEqual(Array(8).fill("stack"));
  expect(steps.counted[1], "another number of faces is loaded, so this asks nothing").toBe(steps.counted[0]);
  inOnePass(steps.swapped, 8, "a face came in place of another");
  expect(steps.swapped.verdicts, "measured in the face that came in place of another").toEqual(Array(8).fill("table"));
  inOnePass(steps.went, 8, "a face went");
  // Its box is measured once it is judged. Read before as well, as one no
  // reader has been near is, it is a layout of the page more.
  expect(steps.went.early, "a face went: a table that has a least had its box read before it").toBe(0);
});

test("a zoom of the window lays every table out at its least in one pass", async ({ page }) => {
  // A ZOOM IS A `resize` AT ANOTHER `devicePixelRatio`, which reaches every
  // table. Heard by a listener of each table's own, they were measured one at
  // a time, since an engine empties the microtasks after each listener: 166
  // tables of the docs example took 0.75 seconds to zoom to 1.5 in WebKitGTK
  // 2.52.4, and take 0.45 in one pass.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 8);
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => {
    const { watched } = window.ndMany;
    window.ndZoomed = watched(() => new Promise((done) => addEventListener("resize", done, { once: true })));
  });
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 933, height: 600, deviceScaleFactor: 1.5, mobile: false });
  const zoomed = await page.evaluate(() => window.ndZoomed);
  await cdp.send("Emulation.clearDeviceMetricsOverride");
  inOnePass(zoomed, 8, "zoomed to 1.5");
});

test("a window made narrower and a page that writes another property on its root lay no table out at its least", async ({ page }) => {
  // BOTH ARE HEARD, AND EACH IS A COMPARISON: a `resize` with the ratio the
  // tables were measured at, which a window dragged by its edge sends at every
  // frame, and a root whose `style` changed and whose font and zoom did not, as
  // a page that keeps a width or a colour of its own there writes it.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 8);
  await page.evaluate(() => {
    const { watched } = window.ndMany;
    window.ndResized = watched(() => new Promise((done) => addEventListener("resize", done, { once: true })));
  });
  await page.setViewportSize({ width: 1300, height: 900 });
  expect((await page.evaluate(() => window.ndResized)).order, "a window made narrower").toEqual([]);
  const said = await page.evaluate(() =>
    window.ndMany.watched(() => document.documentElement.style.setProperty("--nd-probe-own", "1")),
  );
  expect(said.order, "a property of the page's own on its root").toEqual([]);
});

test("many tables that were never drawn are read by nothing that changes around them, and judged once they are", async ({ page }) => {
  // A TABLE NEVER DRAWN HAS NO LEAST FOR A CHANGE AROUND IT TO MOVE. A page
  // keeps its tables in folds, or in a panel no one has opened: the least of
  // each is measured where its box is first heard, which is once it is drawn.
  // Asked as the tables with a least are, each was in no face, no font and no
  // zoom yet, so every step of a window dragged by its edge and every property
  // a page writes on its root had each of them read, and each read laid out
  // the fold it is in: 166 tables in closed folds held WebKitGTK 2.52.4 for
  // 310 milliseconds at a step, where 0.4.3 read none and took 2. So in either
  // no table is read for a `resize`, a write on the root or a face told, and
  // each is judged as it is shown.
  await page.addInitScript(TOLD_ONCE_LOADED);
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 6);
  const seen = await page.evaluate(async () => {
    const { wrap, frames, draw, tables } = window.ndMany;
    // Every read of a table's box, of what it scrolls and of its style.
    const reading = async (change) => {
      let reads = 0;
      const inside = (element) => element instanceof Element && wrap.contains(element);
      const { getComputedStyle: style } = window;
      const { getClientRects, getBoundingClientRect } = Element.prototype;
      const wide = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
      window.getComputedStyle = function (element, ...rest) {
        if (inside(element)) reads += 1;
        return style.call(window, element, ...rest);
      };
      Element.prototype.getClientRects = function () {
        if (inside(this)) reads += 1;
        return getClientRects.call(this);
      };
      Element.prototype.getBoundingClientRect = function () {
        if (inside(this)) reads += 1;
        return getBoundingClientRect.call(this);
      };
      Object.defineProperty(Element.prototype, "scrollWidth", {
        ...wide,
        get() {
          if (inside(this)) reads += 1;
          return wide.get.call(this);
        },
      });
      try {
        await change();
        await frames();
      } finally {
        window.getComputedStyle = style;
        Object.assign(Element.prototype, { getClientRects, getBoundingClientRect });
        Object.defineProperty(Element.prototype, "scrollWidth", wide);
      }
      return reads;
    };
    const fold = document.createElement("details");
    fold.append(Object.assign(document.createElement("summary"), { textContent: "Tables" }));
    const panel = document.createElement("div");
    document.body.append(fold, panel);
    const out = {};
    for (const [where, holder, shut] of [
      ["in a closed fold", fold, (closed) => (fold.open = !closed)],
      ["in a hidden panel", panel, (closed) => (panel.hidden = closed)],
    ]) {
      shut(true);
      holder.append(wrap);
      draw(6);
      await frames();
      const resized = await reading(() => {
        for (let at = 0; at < 3; at += 1) dispatchEvent(new Event("resize"));
      });
      const written = await reading(async () => {
        for (let at = 0; at < 3; at += 1) {
          document.documentElement.style.setProperty("--nd-probe-own", String(at));
          await Promise.resolve();
        }
      });
      const told = await reading(() => window.ndTell(2));
      const shown = await reading(() => shut(false));
      out[where] = { resized, written, told, shown: shown > 0, verdicts: tables().map((table) => table.getAttribute("data-nd-fit")) };
    }
    return out;
  });
  for (const [where, at] of Object.entries(seen)) {
    expect(at.shown, `${where}: no read was counted as they are shown, so this asks nothing`).toBe(true);
    expect({ resized: at.resized, written: at.written, told: at.told }, `${where}: reads of tables never drawn`).toEqual({
      resized: 0,
      written: 0,
      told: 0,
    });
    expect(at.verdicts, `${where}: judged once they are shown`).toEqual(Array(6).fill("table"));
  }
});

test("a page of tables drawn again as they were asks for its faces once and works its style out as often, however many it holds", async ({ page }) => {
  // EVERY TABLE IS READ BEFORE ANY IS WRITTEN, as `releaseTables` and
  // `enhanceTables` draw a region again: each table compared with its copy, in
  // the faces and the font it was measured in. Read as each was enhanced, after
  // the writes of the one before it, the page's style was worked out again for
  // every table. The styles worked out are the engine's own count.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 4);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const styles = async () =>
    (await cdp.send("Performance.getMetrics")).metrics.find(({ name }) => name === "RecalcStyleCount").value;
  const again = async (count) => {
    await page.evaluate(async (count) => {
      window.ndMany.draw(count);
      await window.ndMany.frames();
      await window.ndMany.frames();
    }, count);
    const before = await styles();
    const { faces, order } = await page.evaluate(async () => {
      const { wrap, watched } = window.ndMany;
      const { releaseTables, enhanceTables } = await import("/assets/table.js");
      const set = Object.getPrototypeOf(document.fonts);
      const each = set[Symbol.iterator];
      let faces = 0;
      set[Symbol.iterator] = function () {
        faces += 1;
        return each.call(this);
      };
      try {
        const { order } = await watched(() => {
          releaseTables(wrap);
          enhanceTables(wrap);
        });
        return { faces, order };
      } finally {
        set[Symbol.iterator] = each;
      }
    });
    return { styles: (await styles()) - before, faces, order };
  };
  await again(4);
  const few = await again(4);
  expect(few.order, "drawn again as they were, a table was laid out at its least, so this asks nothing").toEqual([]);
  expect(few.faces, "4 tables: the times the page's faces were asked for").toBe(1);
  expect(await again(24), "24 tables, as 4").toEqual(few);
});

test("the page around the tables is heard once however many there are, and let go with the last", async ({ page }) => {
  // WHAT ONE LISTENER OF EACH TABLE'S OWN COST is the two cases above; and one
  // the last table leaves is left again at every draw, since a page releases
  // what it drew and enhances what it draws in its place. The page's root is
  // heard by an observer, which the engine lists nowhere, so the page counts
  // those that hear it.
  await page.addInitScript(() => {
    const hearing = new Set();
    const { observe, disconnect } = MutationObserver.prototype;
    MutationObserver.prototype.observe = function (target, options) {
      if (target === document.documentElement) hearing.add(this);
      return observe.call(this, target, options);
    };
    MutationObserver.prototype.disconnect = function () {
      hearing.delete(this);
      return disconnect.call(this);
    };
    window.ndHearingRoot = () => hearing.size;
  });
  const heard = async () => ({ ...(await pageListeners(page)), root: await page.evaluate(() => window.ndHearingRoot()) });
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 0);
  const without = await heard();
  const drawn = async (count) => {
    await page.evaluate(async (count) => {
      const { draw, frames } = window.ndMany;
      draw(count);
      await frames();
    }, count);
    return heard();
  };
  const once = { loading: without.loading + 1, resize: without.resize + 1, root: without.root + 1 };
  for (const count of [1, 8, 24]) expect(await drawn(count), `${count} tables`).toEqual(once);
  expect(await drawn(0), "every table released").toEqual(without);
});

test("a page of tables released and taken out of the document is kept by nothing", async ({ page }) => {
  // A ROUTER LEAVES A PAGE OF TABLES FOR ONE WITH NONE. What heard the page
  // around them is let go with the last, and kept once it was, it held in
  // Chromium the page it was made for, every table and its boxes, until a page
  // with a `fit` table came. Asked of the engine's own collection.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 6);
  await page.evaluate(async () => {
    const { wrap, tables } = window.ndMany;
    const { releaseTables } = await import("/assets/table.js");
    window.ndGone = tables().map((table) => new WeakRef(table));
    delete window.ndMany;
    releaseTables(wrap);
    wrap.remove();
  });
  const cdp = await page.context().newCDPSession(page);
  // Twice, a task apart: what the first lets go may hold what the second finds.
  await cdp.send("HeapProfiler.collectGarbage");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  await cdp.send("HeapProfiler.collectGarbage");
  const kept = await page.evaluate(() => window.ndGone.filter((one) => one.deref() !== undefined).length);
  expect(kept, "the tables of 6 still in memory").toBe(0);
});

test("a table in a document that has no set of faces is judged, and let go, as 0.4.3 judged it", async ({ page }) => {
  // NO FACES TO WAIT FOR IS NO REASON TO THROW. A document an engine or a
  // host gives no `document.fonts` draws its words in the faces it has, and
  // 0.4.3 judged its tables in them.
  const thrown = [];
  page.on("pageerror", (error) => thrown.push(String(error)));
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 0);
  const seen = await page.evaluate(async () => {
    const { wrap, draw, frames, tables } = window.ndMany;
    const judged = async () => {
      const verdicts = [];
      for (const width of ["", "320px"]) { // allow-literal: a box width this test asks for, not a step of the scale
        wrap.style.inlineSize = width;
        draw(1);
        await frames();
        verdicts.push(tables()[0].getAttribute("data-nd-fit"));
      }
      draw(0);
      return verdicts;
    };
    Object.defineProperty(document, "fonts", { configurable: true, value: undefined });
    try {
      return await judged();
    } finally {
      delete document.fonts;
    }
  });
  expect(seen, "judged in a box of 1400, and in one of 320").toEqual(["table", "stack"]);
  expect(thrown, "what the page threw").toEqual([]);
});

test("a page of tables is laid out three times to draw it, however many it holds, and read nowhere else", async ({ page }) => {
  // AS IT IS DRAWN, AT THEIR LEAST AND AS THEY ARE JUDGED. Each table's box
  // read as it was enhanced, after its own writes and not with every other's,
  // laid the page out for every table; the font and the faces they were
  // measured in, read once they were taken off their least, worked its style
  // out once more; the set of faces asked for its `status` by every table does
  // so each time in WebKitGTK; and a table that fits, taken off the verdict it
  // was measured in and given it again, had its cells styled twice to stand
  // as they stood. A draw of Noctua Central's page of commands, 166 tables,
  // took half as long again for them. AND ASKED WITH NO TABLE LEFT TO WRITE:
  // asked by the first, the page was styled before the others were written,
  // and WebKitGTK 2.52.4 took 1.6 to 3.6 seconds to enhance 166 tables with a
  // menu and a total, where it takes a third of one. The layouts are the
  // engine's own count, and so are the times it works the style out: once more
  // for each table, a container its queries ask the width of, where each box
  // read after the one before was written worked it out twice.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await many(page, 4);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const counted = async () => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    const of = (name) => metrics.find((metric) => metric.name === name).value;
    return { layouts: of("LayoutCount"), styles: of("RecalcStyleCount") };
  };
  const drawn = async (count) => {
    const before = await counted();
    const heard = await page.evaluate(async (count) => {
      const { wrap, draw, frames } = window.ndMany;
      const undo = [];
      const getter = (owner, name, note) => {
        const own = Object.getOwnPropertyDescriptor(owner, name);
        Object.defineProperty(owner, name, {
          ...own,
          get() {
            note();
            return own.get.call(this);
          },
        });
        undo.push(() => Object.defineProperty(owner, name, own));
      };
      let asked = 0;
      let unwritten = 0;
      let faces = 0;
      const set = Object.getPrototypeOf(document.fonts);
      const each = set[Symbol.iterator];
      set[Symbol.iterator] = function () {
        faces += 1;
        return each.call(this);
      };
      undo.push(() => {
        set[Symbol.iterator] = each;
      });
      let least = false;
      let back = false;
      let late = 0;
      getter(Object.getPrototypeOf(document.fonts), "status", () => {
        asked += 1;
        unwritten += wrap.querySelectorAll("[data-nd-table]:not([data-nd-enhanced])").length;
      });
      getter(FontFace.prototype, "status", () => {
        if (back) late += 1;
      });
      const { getComputedStyle } = window;
      window.getComputedStyle = (element, ...rest) => {
        if (back && element.matches(".nd-table")) late += 1;
        return getComputedStyle.call(window, element, ...rest);
      };
      const { setProperty, removeProperty } = CSSStyleDeclaration.prototype;
      CSSStyleDeclaration.prototype.setProperty = function (name, value, priority) {
        if (name === "inline-size" && value === "min-content") least = true;
        return setProperty.call(this, name, value, priority);
      };
      CSSStyleDeclaration.prototype.removeProperty = function (name) {
        if (name === "inline-size" && least) back = true;
        return removeProperty.call(this, name);
      };
      undo.push(() => {
        window.getComputedStyle = getComputedStyle;
        Object.assign(CSSStyleDeclaration.prototype, { setProperty, removeProperty });
      });
      const written = [];
      const watch = new MutationObserver((records) => {
        for (const { target, oldValue } of records) written.push([target.getAttribute("data-nd-table"), oldValue]);
      });
      watch.observe(wrap, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-nd-fit"] });
      try {
        draw(count);
        await frames();
        await frames();
      } finally {
        watch.disconnect();
        for (const one of undo) one();
      }
      return { asked, unwritten, faces, back, late, written };
    }, count);
    const after = await counted();
    return { ...heard, layouts: after.layouts - before.layouts, styles: after.styles - before.styles };
  };
  await drawn(4);
  let few = null;
  for (const count of [4, 24]) {
    const { layouts, styles, asked, unwritten, faces, back, late, written } = await drawn(count);
    const verdicts = await page.evaluate(() => window.ndMany.tables().map((table) => table.getAttribute("data-nd-fit")));
    const where = `${count} tables`;
    expect(verdicts, `${where}: not judged tables in a box of 1400, so this asks nothing`).toEqual(Array(count).fill("table"));
    expect(back, `${where}: none was laid out at its least, so this asks nothing`).toBe(true);
    expect(layouts, `${where}: the layouts of the page`).toBe(3);
    few ??= styles;
    expect(styles, `${where}: the times the page's style was worked out, over ${few} for 4`).toBeLessThanOrEqual(few + count - 4);
    expect(asked, `${where}: the times the set of faces was asked for its status`).toBe(1);
    expect(unwritten, `${where}: the tables still to be written as it was asked`).toBe(0);
    expect(faces, `${where}: the times the page's faces were asked for`).toBe(1);
    expect(late, `${where}: what they were measured in, read once they were taken off their least`).toBe(0);
    expect(written, `${where}: a verdict written on each table, once`).toEqual(
      Array.from({ length: count }, (_, at) => [`many-${at}`, null]),
    );
  }
});

test("a table enhanced or changed while it is not drawn is judged once it is shown", async ({ page }) => {
  // A PANEL THAT IS CLOSED, a drawer's page that is not shown or a tab that is
  // not chosen: under a `display: none` a table has no least to lay out, and
  // one read there is not a number, which fits no box and is never measured
  // again, so the table stayed stacked in a box of 1280 once it was shown, in
  // Chromium 150 and WebKitGTK 2.52.4 alike, and nothing else in this file saw
  // it: the page's folds hide no table from layout in Chromium. Asked, at a
  // box it fits and one it does not: enhanced while it is not drawn, as a page
  // draws a region it has not shown, and with its words changed while it is
  // not drawn, as a page fills one; laid out at its least for neither while it
  // is not drawn, and judged as it fits once it is shown.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, frame, frames, width, gauged, read } = window.ndFit;
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const holder = frame.parentElement;
    const words = table.querySelector('tbody .nd-table-cell[data-nd-column="client"] .nd-table-value').firstChild;
    const was = words.data;
    const out = [];
    for (const px of [1280, 320]) {
      for (const when of ["enhanced", "changed"]) {
        // Judged first in the box it does not fit, and given the box it is
        // shown in while it is not drawn, so a verdict from before it was
        // hidden is not the one it is asked for.
        await width(px === 1280 ? 320 : 1280);
        if (when === "enhanced") {
          releaseTables(frame);
          // As a page draws it, with no verdict in its markup, which a table
          // drawn again as it was would keep.
          table.removeAttribute("data-nd-fit");
        }
        holder.hidden = true;
        gauged();
        await width(px);
        if (when === "enhanced") enhanceTables(frame);
        else words.data = `${was} Holdings`;
        await frames();
        const hidden = { drawn: table.getClientRects().length, laid: gauged().laid };
        holder.hidden = false;
        await frames();
        out.push({ px, when, hidden, at: read() });
        words.data = was;
        await frames();
      }
    }
    return { out, errors: window.ndFit.errors };
  });
  for (const { px, when, hidden, at } of steps.out) {
    const where = `${when} while it was not drawn, shown in a box of ${px}`;
    expect(hidden.drawn, `${where}: the table was drawn, so this asks nothing`).toBe(0);
    holds(at, where);
    expect(at.fit, `${where}, its least ${at.least}`).toBe(px === 1280 ? "table" : "stack");
    expect(hidden.laid, `${where}: laid out at its least while it was not drawn`).toBe(0);
  }
  expect(steps.errors, "what the window heard").toEqual([]);
});

test("with scrollbars that take room, a table hidden and shown again in the box it was judged in is what it was", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // A TABLE THAT IS NOT DRAWN KEEPS ITS VERDICT. A panel that closes, a tab
  // another is chosen over (`Tabs` sets `hidden` on its panel), a drawer's
  // page put away: the table's box is not drawn, and its observer tells a box
  // of none. Judged on that, a table a pixel or a scrollbar wider than its
  // least was stacked as it was hidden, and shown again in the same box it
  // stayed stacked, since a stacked table is a table again only two
  // scrollbars past its least where scrollbars take room: in Chromium 150
  // with its scrollbars drawn, and in WebKitGTK 2.52.4 with overlay scrolling
  // off at a zoom of 1 and 1.75. Drawn again in that box, it was a table.
  // Asked, in a browser that draws its scrollbars, a pixel and a scrollbar
  // over its least, hidden by a `display: none` and by `hidden`: a table once
  // it is shown, holding what it claims. And a box a page narrows to nothing,
  // the table drawn in it, is a box like any other, and stacks it.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await open(page);
    await helpers(page);
    const { bar, steps, none } = await page.evaluate(async () => {
      const { table, frame, scroll, frames, width, least, read } = window.ndFit;
      const holder = frame.parentElement;
      // The scrollbar a box draws, read off a box of its own.
      const probe = document.createElement("div");
      probe.style.setProperty("overflow-y", "scroll");
      document.body.append(probe);
      const bar = probe.offsetWidth - probe.clientWidth;
      probe.remove();
      await width(1280);
      const at = least();
      const hides = {
        "a display: none": (on) => {
          if (on) holder.style.setProperty("display", "none");
          else holder.style.removeProperty("display");
        },
        hidden: (on) => {
          holder.hidden = on;
        },
      };
      const steps = [];
      for (const over of [1, bar]) {
        for (const [how, hide] of Object.entries(hides)) {
          // Reached from a wider box, where it is a table.
          await width(1280);
          await width(at + over);
          const before = table.getAttribute("data-nd-fit");
          hide(true);
          await frames();
          const drawn = table.getClientRects().length;
          hide(false);
          await frames();
          steps.push({ over, how, before, drawn, at: read() });
        }
      }
      await width(1280);
      await width(0);
      const none = {
        box: scroll.getBoundingClientRect().width,
        drawn: table.getClientRects().length,
        fit: table.getAttribute("data-nd-fit"),
      };
      await width(1280);
      return { bar, steps, none };
    });
    expect(bar, "the browser drew no scrollbar, so this asks nothing").toBeGreaterThan(1);
    for (const { over, how, before, drawn, at } of steps) {
      const where = `${over} over its least of ${at.least}, hidden by ${how}, a scrollbar of ${bar}`;
      expect(before, `${where}: it was not a table before it was hidden, so this asks nothing`).toBe("table");
      expect(drawn, `${where}: the table was drawn while it was hidden, so this asks nothing`).toBe(0);
      claims(at, where);
      expect(at.fit, `${where}: shown again in the box it was a table in`).toBe("table");
    }
    expect(none.box, "the box was not narrowed to nothing, so this asks nothing").toBe(0);
    expect(none.drawn, "the table was not drawn in a box of none, so this asks nothing").toBeGreaterThan(0);
    expect(none.fit, "a box narrowed to nothing, the table drawn in it").toBe("stack");
  } finally {
    await browser.close();
  }
});

/**
 * A frame a page gives the table's box of its own, in pixels a side: a
 * border, inline padding, and both, the last wider than two scrollbars where
 * they take room.
 */
const EDGES = [{ border: 1 }, { padding: 8 }, { border: 1, padding: 16 }];

test("a box a page pads or borders is judged on what its padding and borders leave, and settles", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE BOX A STACKED TABLE IS HELD TO IS THE BOX LESS ITS OWN PADDING AND
  // BORDERS. Its room leaves them out, and held to the box with them in it a
  // stacked table was a table once its box held its least and two
  // scrollbars, stacked in its room, and a table again, on every frame: 60
  // turns in 60 in Chromium 150 at a pixel of border or 8 pixels of padding
  // past its least with its scrollbars hidden, and at 16 of padding a side
  // with them drawn. Where scrollbars take no room a stacked table is now
  // held to its room, as a table is (the next test says why), and where they
  // take room to this box. Asked with its scrollbars hidden, as overlay
  // scrollbars take no room, and drawn: from a narrower box, stacked a pixel
  // short of its least in what its padding and borders leave, and a table two
  // scrollbars and a pixel past it; from a wider box, a table a pixel past it
  // and stacked a pixel short. It settles and turns at most once, a table
  // scrolls nothing sideways, and with its scrollbars drawn, hidden and
  // shown again a pixel past its least, it is what it was. Two browsers, three
  // frames and four widths each watched for 30 frames took 18 seconds alone
  // and 28 on a loaded machine, near the runner's 30.
  test.setTimeout(120_000);
  for (const drawn of [false, true]) {
    const browser = await playwright[browserName].launch(
      drawn ? { ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] } : launchOptions,
    );
    try {
      const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
      await open(page);
      await helpers(page);
      for (const edge of EDGES) {
        const out = await page.evaluate(async (edge) => {
          const { table, frame, scroll, frames, width, least } = window.ndFit;
          const holder = frame.parentElement;
          // The scrollbar a box draws, read off a box of its own.
          const probe = document.createElement("div");
          probe.style.setProperty("overflow-y", "scroll");
          document.body.append(probe);
          const bar = probe.offsetWidth - probe.clientWidth;
          probe.remove();
          const style = scroll.getAttribute("style");
          if (edge.border) scroll.style.setProperty("border", `${edge.border}px solid`);
          if (edge.padding) scroll.style.setProperty("padding-inline", `${edge.padding}px`);
          const computed = getComputedStyle(scroll);
          const across = [
            "padding-inline-start",
            "padding-inline-end",
            "border-inline-start-width",
            "border-inline-end-width",
          ].reduce((sum, name) => sum + Number.parseFloat(computed.getPropertyValue(name)), 0);
          await width(1280);
          const at = least();
          // Each frame's verdict, from the frame after the box is given its width.
          const watch = async () => {
            const seen = [];
            for (let index = 0; index < 30; index += 1) {
              await new Promise((done) => requestAnimationFrame(done));
              seen.push(table.getAttribute("data-nd-fit"));
            }
            return seen;
          };
          const steps = [];
          // The frame's width is the box's, its padding and borders in it.
          for (const [from, over, wanted] of [
            [320, -1, "stack"],
            [320, 2 * bar + 1, "table"],
            [1280, 1, "table"],
            [1280, -1, "stack"],
          ]) {
            await width(from);
            await frames();
            frame.style.setProperty("inline-size", `${at + across + over}px`);
            const seen = await watch();
            steps.push({ from, over, wanted, seen, wide: scroll.scrollWidth > scroll.clientWidth + 1 });
          }
          // Hidden and shown again a pixel past its least, from a wider box.
          await width(1280);
          await width(at + across + 1);
          const before = table.getAttribute("data-nd-fit");
          holder.style.setProperty("display", "none");
          await frames();
          holder.style.removeProperty("display");
          await frames();
          await frames();
          const shown = { before, after: table.getAttribute("data-nd-fit") };
          if (style === null) scroll.removeAttribute("style");
          else scroll.setAttribute("style", style);
          await width(1280);
          return { bar, across, least: at, steps, shown };
        }, edge);
        const { bar, across, steps, shown } = out;
        const how = `${JSON.stringify(edge)} on the box (${across} across), scrollbars ${drawn ? `drawn (${bar})` : "hidden"}, a least of ${out.least}`;
        if (drawn) expect(bar, `${how}: the browser drew no scrollbar, so this asks nothing`).toBeGreaterThan(1);
        else expect(bar, `${how}: the browser drew its scrollbars, so this asks nothing`).toBe(0);
        expect(across, `${how}: the box has no padding or border, so this asks nothing`).toBeGreaterThan(0);
        for (const { from, over, wanted, seen, wide } of steps) {
          const where = `${how}, from ${from} to ${over} over its least in what its padding and borders leave`;
          const turns = seen.filter((fit, index) => index > 0 && fit !== seen[index - 1]).length;
          expect(turns, `${where}: it turned more than once, ${seen.join(" ")}`).toBeLessThanOrEqual(1);
          expect(new Set(seen.slice(10)).size, `${where}: it did not settle, ${seen.join(" ")}`).toBe(1);
          expect(seen.at(-1), where).toBe(wanted);
          expect(wide, `${where}: it scrolls sideways`).toBe(false);
        }
        if (drawn) {
          expect(shown.before, `${how}: it was not a table before it was hidden, so this asks nothing`).toBe("table");
          expect(shown.after, `${how}: shown again in the box it was a table in`).toBe("table");
        }
      }
      expect(await page.evaluate(() => window.ndFit.errors), "what the window heard").toEqual([]);
    } finally {
      await browser.close();
    }
  }
});

/**
 * What the box's style says of each of its borders, against the pixel each is
 * laid out at: half a layout unit under it, as WebKitGTK 2.52.4 says a border
 * it lays out wider than its style (a 1px border at a zoom of 1.25 says 0.8px
 * a side and is laid out at 0.8047).
 */
const SAID = 1 - UNIT / 2;

test("where scrollbars take no room, a stacked table is held to its room, though its borders are laid out wider than its style says, and settles", async ({
  page,
}) => {
  // A STACKED TABLE WAS HELD TO ITS BOX LESS THE BORDERS ITS STYLE SAYS, and
  // a table to its room, which leaves out the borders as they are laid out.
  // WebKitGTK 2.52.4 lays a fractional border or padding out up to a layout
  // unit wider than its style says, so where scrollbars take no room, its
  // overlay ones and with no band to take the difference, a box that much
  // over its room held a stacked table that its room did not: a table, then
  // stacked in its room, then a table again, on every frame, at a zoom of
  // 0.75, 1.25 and 1.75. Chromium 150 lays a border out no wider than its
  // style says, so here the box's style is told to say each of its 1px
  // borders half a layout unit under it, as WebKitGTK says one. With its
  // scrollbars hidden, as overlay scrollbars take no room: from a narrower
  // box and from a wider one, a layout unit short of its least in its room
  // it is stacked and stays so, and at its least it is a table, settling
  // with at most one turn and scrolling nothing sideways.
  await open(page);
  await helpers(page);
  const out = await page.evaluate(
    async ([unit, said]) => {
      const { table, frame, scroll, frames, width, least } = window.ndFit;
      // The scrollbar a box draws, read off a box of its own.
      const probe = document.createElement("div");
      probe.style.setProperty("overflow-y", "scroll");
      document.body.append(probe);
      const bar = probe.offsetWidth - probe.clientWidth;
      probe.remove();
      const style = scroll.getAttribute("style");
      scroll.style.setProperty("border", "1px solid"); // allow-literal: a border of the page's own, a pixel as it is laid out
      const laid = scroll.offsetWidth - scroll.clientWidth;
      // WHAT THE BOX'S STYLE SAYS OF ITS BORDERS, half a layout unit a side
      // under what they are laid out at, for the box alone.
      const real = window.getComputedStyle;
      const SIDES = ["border-inline-start-width", "border-inline-end-width"];
      window.getComputedStyle = (element, pseudo) => {
        const computed = real.call(window, element, pseudo);
        if (element !== scroll) return computed;
        return new Proxy(computed, {
          get(target, key) {
            if (key === "getPropertyValue") {
              return (name) => (SIDES.includes(name) ? `${said}px` : target.getPropertyValue(name));
            }
            const value = Reflect.get(target, key, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      };
      const told = SIDES.map((name) => getComputedStyle(scroll).getPropertyValue(name));
      try {
        await width(1280);
        const at = least();
        const steps = [];
        // The frame's width is the box's, its borders in it.
        for (const [from, over, wanted] of [
          [320, -unit, "stack"],
          [1280, -unit, "stack"],
          [320, 0, "table"],
          [1280, 0, "table"],
        ]) {
          await width(from);
          await frames();
          frame.style.setProperty("inline-size", `${at + laid + over}px`);
          const seen = [];
          for (let index = 0; index < 30; index += 1) {
            await new Promise((done) => requestAnimationFrame(done));
            seen.push(table.getAttribute("data-nd-fit"));
          }
          steps.push({ from, over, wanted, seen, wide: scroll.scrollWidth > scroll.clientWidth + 1 });
        }
        return { bar, laid, told, least: at, steps };
      } finally {
        window.getComputedStyle = real;
        if (style === null) scroll.removeAttribute("style");
        else scroll.setAttribute("style", style);
        await width(1280);
      }
    },
    [UNIT, SAID],
  );
  const { bar, laid, told, steps } = out;
  const how = `a border of a pixel a side said as ${told.join(" and ")}, a least of ${out.least}`;
  expect(bar, `${how}: the browser drew its scrollbars, so this asks nothing`).toBe(0);
  expect(laid, `${how}: the borders are not laid out at a pixel each, so this asks nothing`).toBe(2);
  expect(told, `${how}: the box's style says its borders as laid out, so this asks nothing`).toEqual([`${SAID}px`, `${SAID}px`]);
  for (const { from, over, wanted, seen, wide } of steps) {
    const where = `${how}, from ${from} to ${over} over its least in its room`;
    const turns = seen.filter((fit, index) => index > 0 && fit !== seen[index - 1]).length;
    expect(turns, `${where}: it turned more than once, ${seen.join(" ")}`).toBeLessThanOrEqual(1);
    expect(new Set(seen.slice(10)).size, `${where}: it did not settle, ${seen.join(" ")}`).toBe(1);
    expect(seen.at(-1), where).toBe(wanted);
    expect(wide, `${where}: it scrolls sideways`).toBe(false);
  }
  expect(await page.evaluate(() => window.ndFit.errors), "what the window heard").toEqual([]);
});

test("a Disclosure in a cell that opens or closes is measured again, and a change it does not hear is made while it is released", async ({
  page,
}) => {
  // A DISCLOSURE IS `<details>`, AND A READER OPENS IT. What it folds away sets
  // the least once it is open, and its `open` is the one thing that changes:
  // no row, no word, no `hidden`. Not heard, a table judged a table went on
  // scrolling sideways once a fold holding a fragment of code with no break in
  // it was opened, and one drawn with it open stayed stacked once it was
  // closed, in a box wider than its least; and a page drawing it again kept
  // the least, since its copy was taken with the fold as it was, in WebKitGTK
  // 2.52.4 and Chromium 150 alike. Asked here as a reader drives it, a click
  // on its summary, with a draw of the page between, and drawn open by a page.
  // AND WHAT IT DOES NOT HEAR, a class, a style or another attribute changed
  // inside it, a page changes while the table is released, where it is no
  // longer its copy and is measured again.
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page);
  await helpers(page);
  const steps = await page.evaluate(async () => {
    const { table, frame, frames, width, read } = window.ndFit;
    const { releaseTables, enhanceTables } = await import("/assets/table.js");
    const draw = async (between = () => {}) => {
      releaseTables(frame);
      between();
      enhanceTables(frame);
      await frames();
    };
    // The site's own Disclosure, folded, holding a fragment of code with no
    // break in it, as a page puts what a log line said in a table.
    const markup = new DOMParser().parseFromString(await (await fetch("/en/disclosure/")).text(), "text/html");
    const folded = markup
      .querySelector("details.nd-disclosure:not([open]) > summary > span.nd-disclosure-text")
      .closest("details");
    const fold = document.importNode(folded, true);
    const code = document.createElement("code");
    code.className = "nd-code-inline";
    code.textContent = "nc_daemon_socket_refused_while_another_session_holds_it";
    fold.querySelector(".nd-paragraph").replaceChildren("Logged as ", code, " in the journal.");
    const summary = fold.querySelector("summary");
    await width(800);
    const value = table.querySelector('tbody .nd-table-cell[data-nd-column="client"] .nd-table-value');
    value.append(" ", fold);
    await frames();
    const out = [];
    const step = async (where, act) => {
      await act();
      await frames();
      out.push([where, { ...read(), open: fold.open }]);
    };
    await step("folded", () => {});
    await step("opened by a click", () => summary.click());
    await step("open, drawn again", () => draw());
    await step("closed by a click", () => summary.click());
    await step("closed, drawn again", () => draw());
    await step("drawn open", () => draw(() => (fold.open = true)));
    await step("drawn open, closed by a click", () => summary.click());
    await step("and its box moved", () => width(810));
    await step("opened by a click again", () => summary.click());
    await step("and its box moved again", () => width(800));
    await step("closed by a click again", () => summary.click());
    // A value a page's class makes wider than the box, and that class taken
    // off, each while the table is released.
    const sheet = document.createElement("style");
    sheet.textContent = `.nd-probe-wide { font-size: calc(${getComputedStyle(value).fontSize} * 8); }`;
    document.head.append(sheet);
    await step("a class added while it is released", () => draw(() => value.classList.add("nd-probe-wide")));
    await step("that class taken off while it is released", () =>
      draw(() => value.classList.remove("nd-probe-wide")),
    );
    sheet.remove();
    fold.previousSibling.remove();
    fold.remove();
    await frames();
    return { out, errors: window.ndFit.errors };
  });
  const fits = {
    folded: "table",
    "opened by a click": "stack",
    "open, drawn again": "stack",
    "closed by a click": "table",
    "closed, drawn again": "table",
    "drawn open": "stack",
    "drawn open, closed by a click": "table",
    "and its box moved": "table",
    "opened by a click again": "stack",
    "and its box moved again": "stack",
    "closed by a click again": "table",
    "a class added while it is released": "stack",
    "that class taken off while it is released": "table",
  };
  for (const [where, at] of steps.out) {
    holds(at, where);
    // So the case asks something: the fold, open, holds a least the box does
    // not, and folded one it does.
    expect(at.fit, `${where}: its least ${at.least} in a box of ${at.client}, open ${at.open}`).toBe(fits[where]);
  }
  expect(steps.out.map(([where]) => where), "every step was read").toEqual(Object.keys(fits));
  expect(steps.errors, "what the window heard").toEqual([]);
});

test("with the script blocked, a fit table is an auto table", async ({ browser }) => {
  // EVERY TWIN, EVERY LONGHAND, EVERY PLACE. With no script `fit` is `auto`
  // because each of `auto`'s rules, stacked and in its query, names `fit`
  // beside it at its weight. A twin taken out of a rule that moves no box, the
  // query's `text-align: end`, or that this table's density and rules do not
  // reach, its compact padding, drew a column of amounts at the start, or
  // default padding where `auto` draws compact, in a test that read four
  // longhands and each part's size on the table as drawn. So every longhand
  // but a colour, and where each part stands in its frame, is read as `fit`
  // and as `auto`, as drawn and then under every density and every rule, with
  // a column at the centre, one at the end and one pinned, each of which a
  // twin of its own lays out; either side of the query's `30rem`.
  test.setTimeout(120_000);
  const displays = new Set();
  for (const locale of OFFERED) {
    for (const width of [390, 600, 1280]) {
      const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 900 } });
      const page = await context.newPage();
      await page.goto(url(PAGE.tables, locale));
      await showParts(page);
      await page.evaluate(() => document.fonts.ready);
      const seen = await page.locator(FIT).evaluate((table) => {
        const frame = table.closest(".nd-table-frame");
        const names = [...getComputedStyle(document.documentElement)].filter(
          (name) =>
            !name.startsWith("--") &&
            !/color|shadow|^fill$|^stroke$|^background-image$|^border-image-source$|^filter$/.test(name),
        );
        const read = () => {
          const corner = frame.getBoundingClientRect();
          return [frame, ...frame.querySelectorAll("*")].map((part) => {
            const style = getComputedStyle(part);
            const box = part.getBoundingClientRect();
            return [
              `${part.localName}.${part.getAttribute("class") ?? ""}`,
              [box.left - corner.left, box.top - corner.top, box.width, box.height]
                .map((length) => Math.round(length * 1000) / 1000)
                .join(","),
              names.map((name) => style.getPropertyValue(name)),
            ];
          });
        };
        const differences = [];
        let parts = 0;
        const compare = (where) => {
          const fit = read();
          table.setAttribute("data-nd-layout", "auto");
          const auto = read();
          table.setAttribute("data-nd-layout", "fit");
          parts += fit.length;
          fit.forEach(([part, box, values], index) => {
            const [, then, before] = auto[index];
            const moved = names.flatMap((name, at) =>
              values[at] === before[at] ? [] : [`${name}: ${values[at]}, auto ${before[at]}`],
            );
            if (box !== then || moved.length > 0) {
              differences.push(`${where}: ${part} at ${box}, auto at ${then}; ${moved.slice(0, 4).join("; ")}`);
            }
          });
        };
        compare("as drawn");
        // A column at each alignment the query gives back, and one pinned, as
        // `dist/table.js` marks a pinned column's cells.
        const cells = (column) =>
          table.querySelectorAll(`:is(.nd-table-cell, .nd-table-header-cell)[data-nd-column="${column}"]`);
        for (const cell of cells("client")) cell.setAttribute("data-nd-align", "center");
        for (const cell of cells("due")) cell.setAttribute("data-nd-align", "end");
        for (const cell of cells("invoice")) cell.classList.add("nd-table-pinned");
        const aligned = ["start", "center", "end", "numeric"].map(
          (align) => table.querySelectorAll(`tbody [data-nd-align="${align}"]`).length > 0,
        );
        for (const density of ["default", "compact", "comfortable"]) {
          for (const rules of ["rows", "columns", "grid", "none"]) {
            table.setAttribute("data-nd-density", density);
            table.setAttribute("data-nd-rules", rules);
            compare(`${density}, ${rules}`);
          }
        }
        return { differences, parts, names: names.length, aligned, display: getComputedStyle(table).display };
      });
      expect(seen.differences.slice(0, 12), `${locale}, at ${width}`).toEqual([]);
      expect(seen.names, "the longhands read").toBeGreaterThan(200);
      expect(seen.parts, "the parts read").toBeGreaterThan(1000);
      expect(seen.aligned, "a column at each alignment").toEqual([true, true, true, true]);
      displays.add(seen.display);
      await context.close();
    }
  }
  // Either side of the query: stacked, and a table.
  expect([...displays].sort(), "the widths reached one side of the query").toEqual(["block", "table"]);
});

/** 0.4.2's table band. */
const V042 = released("table-0.4.2.css");

/** The query a page asks for the sheet with 0.4.2's table band in place of this one. */
const AS_IN_042 = "nd-as-in-0.4.2";

for (const width of [390, 1280]) {
  test(`auto, scroll and stack lay every table out as 0.4.2 did, at ${width}`, async ({ page }) => {
    // THE BAND CHANGED, AND NOT FOR THESE. `fit` writes its selectors beside
    // `auto`'s and `stack`'s, at their weight, so every table on the page is
    // laid out in each of the three with the sheet the site serves and with
    // 0.4.2's band in place of its own, and every part of it is where it was
    // and laid out as it was. The other bands 0.4.3 changed reach no part of a
    // table here: a footer line's, and the rules a page's
    // `data-nd-page-hyphens` asks for, which this page does not.
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    const { served, named, released: asIn042 } = servedAndReleased(V042);
    expect(named.map(([one]) => one)).toContain([...V042.keys()][0]);
    expect(asIn042, "0.4.2's band is the band the site serves, so this asks nothing").not.toBe(served);
    let asked = 0;
    await page.route(
      (at) => at.searchParams.has(AS_IN_042),
      (route) => {
        asked += 1;
        return route.fulfill({ status: 200, contentType: "text/css", body: asIn042 });
      },
    );
    for (const locale of OFFERED) {
      await page.goto(url(PAGE.tables, locale));
      await showParts(page);
      await page.evaluate(() => document.fonts.ready);
      // THE OTHER BANDS 0.4.3 CHANGED reach no part of a table here: the footer
      // line's grid, and what `data-nd-page-hyphens` asks of a heading, an
      // option and a fragment of code, which nothing on this page asks.
      const reached = await page.evaluate(() => ({
        asked: document.querySelectorAll("[data-nd-page-hyphens]").length,
        lines: document.querySelectorAll("[data-nd-table] .nd-footer-line, .nd-table-frame .nd-footer-line").length,
      }));
      expect(reached, `${locale}: a band 0.4.3 changed besides the table's reaches a table`).toEqual({ asked: 0, lines: 0 });
      const differences = await page.evaluate(async ([query, { headings, rows }, address]) => {
        const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const tables = [...document.querySelectorAll("[data-nd-table]")];
        // AND ONE IN A LANGUAGE WRITTEN WITH NO SPACES, a long run in a value
        // among its words: a rule that holds such a run whole, or breaks it,
        // moves its boxes in each layout where it reaches it.
        const japanese = document.querySelector('[data-nd-table="invoices-fit"]');
        japanese.setAttribute("lang", "ja");
        [...japanese.querySelectorAll("thead .nd-table-heading-words")].forEach((words, at) => {
          words.textContent = headings[at];
        });
        [...japanese.querySelectorAll("tbody .nd-table-row")].slice(0, rows.length).forEach((row, at) => {
          const cells = [...row.children];
          cells[0].querySelector(".nd-table-heading-words").textContent = rows[at][0];
          cells.slice(1).forEach((cell, column) => {
            cell.querySelector(".nd-table-value").textContent = column === 0 && at === 0 ? address : rows[at][column + 1];
            cell.querySelector(".nd-table-label").textContent = headings[column + 1];
          });
        });
        await document.fonts.ready;
        // EVERY LONGHAND THE ENGINE COMPUTES, as `footer.spec.js` reads a
        // line's, but a colour, which no comparison of strings proves anything
        // about, and a custom property, which lays nothing out. Nine named
        // longhands read here before, and a `word-break` given to every table
        // went unseen.
        const names = [...getComputedStyle(document.documentElement)].filter(
          (name) =>
            !name.startsWith("--") &&
            !/color|shadow|^fill$|^stroke$|^background-image$|^border-image-source$|^filter$/.test(name),
        );
        // AT REST: what an animation moves is read at its start in both
        // sheets, as an indeterminate bar's stripes in a cell are.
        const read = () => {
          for (const animation of document.getAnimations()) {
            animation.pause();
            animation.currentTime = 0;
          }
          return tables.flatMap((table) => {
            const frame = table.closest(".nd-table-frame") ?? table;
            const corner = frame.getBoundingClientRect();
            return [frame, ...frame.querySelectorAll("*")].map((part) => {
              const style = getComputedStyle(part);
              const box = part.getBoundingClientRect();
              return [
                `${table.getAttribute("data-nd-table")} ${part.localName}.${part.className}`,
                [box.left - corner.left, box.top - corner.top, box.width, box.height]
                  .map((length) => Math.round(length * 1000) / 1000)
                  .join(","),
                names.map((name) => style.getPropertyValue(name)),
              ];
            });
          });
        };
        const run = async () => {
          const readings = {};
          for (const layout of ["auto", "scroll", "stack"]) {
            for (const table of tables) table.setAttribute("data-nd-layout", layout);
            await frames();
            readings[layout] = read();
          }
          return readings;
        };
        const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((one) =>
          new URL(one.href).pathname.endsWith("/components.css"),
        );
        const href = link.href;
        const swap = (to) =>
          new Promise((done, fail) => {
            link.addEventListener("load", done, { once: true });
            link.addEventListener("error", () => fail(new Error(`${to} did not load`)), { once: true });
            link.href = to;
          });
        const now = await run();
        const then = new URL(href);
        then.searchParams.set(query, "");
        await swap(then.href);
        const was = await run();
        await swap(href);
        const out = [];
        for (const layout of Object.keys(now)) {
          now[layout].forEach(([part, box, values], index) => {
            const [, then, before] = was[layout][index];
            const moved = names.flatMap((name, at) =>
              values[at] === before[at] ? [] : [`${name}: ${values[at]}, 0.4.2 ${before[at]}`],
            );
            if (box !== then || moved.length > 0) {
              out.push(`${layout}: ${part} at ${box}, 0.4.2 at ${then}; ${moved.slice(0, 4).join("; ")}`);
            }
          });
          if (now[layout].length < 1000) out.push(`${layout}: only ${now[layout].length} parts read`);
        }
        if (names.length < 200) out.push(`only ${names.length} longhands read`);
        return out;
      }, [AS_IN_042, JAPANESE, "東京都千代田区丸の内一丁目の本社ビル、十二階の経理部"]);
      expect(differences.slice(0, 12), `${locale}`).toEqual([]);
    }
    expect(asked, "the sheet with 0.4.2's band was never asked for").toBeGreaterThan(0);
  });
}

/** 0.4.2's `dist/table.js`, copied byte for byte from the release. */
const SCRIPT_042 = readFileSync(new URL("./table-0.4.2.js", import.meta.url), "utf8");

for (const width of [800, 1280]) {
  for (const locale of OFFERED) {
    test(`${locale}, at ${width}: a table that does not ask for fit is driven as 0.4.2's script drove it`, async ({
      browser,
    }) => {
      // THE SCRIPT CHANGED, AND NOT FOR THESE. The test above lays every table
      // out with 0.4.3's script on both sides, so it sees only the sheet. Here
      // the sheet is the one the site serves on both sides, and the script is
      // this one on one and 0.4.2's on the other, each page in its own
      // context: every table on the page, `fit` written as `auto` before
      // anything runs, laid out as `auto`, `scroll` and `stack`, then turned to
      // `compact` and back and stacked and turned back, as a page that changes
      // its tables' attributes does. Every box of every part, where a pinned
      // column starts, and every attribute either script writes, the same.
      test.setTimeout(120_000);
      const drive = async (script) => {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(String(error)));
        // THE PAGE'S OWN FACES ON BOTH SIDES. Those it preloads are
        // `font-display: optional`, so a suite under load that brought the
        // code face in after one page's first paint left that page in a
        // narrower fallback for its life: the source above the first table
        // took a line fewer, and every part with no box, read from the
        // frame's corner, stood 28.8px apart from the other page's. Here a
        // face is waited for and drawn when it comes, as in `focus.spec.js`.
        await page.route("**/fonts.css", async (route) => {
          const response = await route.fetch();
          const sheet = await response.text();
          const waited = sheet.replaceAll("font-display: optional", "font-display: block");
          expect(waited, "fonts.css no longer preloads a face it may leave unused, so this route asks nothing").not.toBe(
            sheet,
          );
          await route.fulfill({ response, body: waited });
        });
        await page.route(
          (at) => at.pathname === url(PAGE.tables, locale),
          async (route) => {
            const response = await route.fetch();
            const body = (await response.text()).replaceAll('data-nd-layout="fit"', 'data-nd-layout="auto"');
            await route.fulfill({ response, body });
          },
        );
        if (script) {
          await page.route(
            (at) => at.pathname === "/assets/table.js",
            (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: script }),
          );
        }
        await page.goto(url(PAGE.tables, locale));
        await showParts(page);
        await page.evaluate(() => document.fonts.ready);
        const readings = await page.evaluate(async () => {
          const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const tables = [...document.querySelectorAll("[data-nd-table]")];
          const read = () =>
            tables.flatMap((table) => {
              const frame = table.closest(".nd-table-frame") ?? table;
              const corner = frame.getBoundingClientRect();
              return [frame, ...frame.querySelectorAll("*")].map((part) => {
                const style = getComputedStyle(part);
                const box = part.getBoundingClientRect();
                return [
                  `${table.getAttribute("data-nd-table")} ${part.localName}.${part.className}`,
                  [box.left - corner.left, box.top - corner.top, box.width, box.height]
                    .map((length) => Math.round(length * 1000) / 1000)
                    .join(","),
                  style.display,
                  style.position,
                  style.insetInlineStart,
                  [...part.attributes].map((one) => `${one.name}=${one.value}`).sort().join(" "),
                ].join(" ");
              });
            });
          const out = {};
          for (const layout of ["auto", "scroll", "stack"]) {
            for (const table of tables) table.setAttribute("data-nd-layout", layout);
            await frames();
            out[layout] = read();
          }
          const density = tables.map((table) => table.getAttribute("data-nd-density"));
          for (const table of tables) table.setAttribute("data-nd-layout", "auto");
          await frames();
          for (const table of tables) table.setAttribute("data-nd-density", "compact");
          await frames();
          out["auto, compact"] = read();
          tables.forEach((table, at) => table.setAttribute("data-nd-density", density[at]));
          await frames();
          out["auto, as drawn"] = read();
          for (const table of tables) table.setAttribute("data-nd-layout", "stack");
          await frames();
          for (const table of tables) table.setAttribute("data-nd-layout", "auto");
          await frames();
          out["auto, after a stack"] = read();
          return out;
        });
        await context.close();
        return { readings, errors };
      };
      const now = await drive(null);
      const then = await drive(SCRIPT_042);
      expect(now.errors, "this script threw").toEqual([]);
      expect(then.errors, "0.4.2's script threw").toEqual([]);
      const differences = [];
      for (const [step, lines] of Object.entries(now.readings)) {
        lines.forEach((line, index) => {
          if (line !== then.readings[step][index]) differences.push(`${step}: ${line}\n  0.4.2: ${then.readings[step][index]}`);
        });
        if (lines.length < 1000) differences.push(`${step}: only ${lines.length} parts read`);
      }
      expect(differences.slice(0, 12)).toEqual([]);
    });
  }
}
