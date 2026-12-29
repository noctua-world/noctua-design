// A selection, drawn in the palette on every desktop and in every engine that
// reads `color-mix()`, and in the engine's own colours in an older one.
//
// WHAT IS BEING GUARDED. Until 0.4.4 no sheet of this system said what a
// selection looks like, so each engine drew its platform's highlight under
// whatever ink the element had: Chromium its own blue, WebKitGTK the GTK
// theme's, which follows no palette and no mode, and under which a muted line
// fell below 4.5:1 and a dark page's selection nearly vanished. `base.css`
// now draws a selection as a wash of the accent under the page's own ink, and
// each sheet that fills a box holding words keeps that fill's own ink on it,
// tinted by the page's ink, and the neutral tone's by the surface at half the
// share (`noctua-defaults`, the layer a page's own rule beats).
//
// EVERYTHING IS READ FROM PIXELS. A selection is a highlight the engine
// paints; no computed style says what it painted, and a computed colour proves
// nothing anyway (invariant 6). Each test photographs a box at rest and with
// its words selected, and reads three colours from each picture: the ground,
// the colour most of the box is, and the ink, the colour furthest from it. The
// box is the selected run of words inside the box that draws the fill, so the
// page around a fill whose run is taller than it, a badge's, is never read.
// WebKitGTK is not in this suite; it was measured by hand, as `AGENTS.md`
// says under "Styling".

import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { released, servedAndReleased } from "./bands.js";
import { PAGE, clockStopper, forceColours, showParts, stopClock, url } from "./pages.js";
import { contrast, differing } from "./pixels.js";

/** Every palette the colour system ships. */
const PALETTES = [
  ...new Set(
    Object.values(
      JSON.parse(readFileSync(new URL("../../packages/tokens/vendor/json/axes.json", import.meta.url), "utf8"))
        .themes,
    ),
  ),
];

/** Every tone `dist/tones.css` declares, the palette's families and `neutral` and `muted`. */
const TONES = [
  ...readFileSync(new URL("../../dist/tones.css", import.meta.url), "utf8").matchAll(/^\[data-nd-tone="([^"]+)"\] \{$/gm),
].map(([, tone]) => tone);

const MODES = ["light", "dark"];

/** How much of the accent the wash is, at rest and where a reader asks for more contrast. */
const SHARE = { rest: 0.32, more: 0.4 };

/** The least the page's ink reads on a selection of the page's words. */
const INK = 7;

/** The least a selection of the page's words stands from the ground it is drawn on, by mode. */
const STANDS = { light: 1.3, dark: 1.6 };

/** WCAG 1.4.3, for words. A fill that reads under it at rest is held to what it reads at rest. */
const FLOOR = 4.5;

/** The least a selection on a fill stands from the fill. */
const SEEN = 1.1;

/** How far a painted channel may stand from the colour worked out for it, for rounding. */
const ROUNDING = 3;

/**
 * The ground and the ink of each box in a screenshot, decoded in the page.
 *
 * `boxes` are `[left, top, right, bottom]` in CSS pixels from the picture's
 * corner, and `ratio` is the picture's pixels to the CSS pixel. The ground is
 * the colour most of the box is; the ink is the colour furthest from it, which
 * is the ink itself wherever a stroke covers a whole pixel.
 */
async function decoded(page, buffer, boxes, ratio) {
  return page.evaluate(
    async ([data, wanted, scale]) => {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0);
      const { data: dots, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      return wanted.map(([left, top, right, bottom]) => {
        const counts = new Map();
        const x0 = Math.max(0, Math.ceil(left * scale));
        const y0 = Math.max(0, Math.ceil(top * scale));
        const x1 = Math.min(width, Math.floor(right * scale));
        const y1 = Math.min(height, Math.floor(bottom * scale));
        for (let y = y0; y < y1; y += 1) {
          for (let x = x0; x < x1; x += 1) {
            const at = (y * width + x) * 4;
            const key = (dots[at] << 16) | (dots[at + 1] << 8) | dots[at + 2];
            counts.set(key, (counts.get(key) ?? 0) + 1);
          }
        }
        const split = (key) => [key >> 16, (key >> 8) & 255, key & 255];
        let ground = null;
        let most = 0;
        for (const [key, count] of counts) {
          if (count > most) {
            most = count;
            ground = key;
          }
        }
        if (ground === null) return { ground: null, ink: null, read: 0 };
        const [r, g, b] = split(ground);
        let ink = ground;
        let far = -1;
        for (const key of counts.keys()) {
          const [kr, kg, kb] = split(key);
          const distance = (kr - r) ** 2 + (kg - g) ** 2 + (kb - b) ** 2;
          if (distance > far) {
            far = distance;
            ink = key;
          }
        }
        return { ground: split(ground), ink: split(ink), read: (x1 - x0) * (y1 - y0) };
      });
    },
    [buffer.toString("base64"), boxes, ratio],
  );
}

/** The largest per-channel distance between two colours. */
const apart = (one, two) => Math.max(...one.map((value, at) => Math.abs(value - two[at])));

/** `share` of `over` laid on `under`, as a translucent colour is composited. */
const laid = (over, under, share) => over.map((value, at) => share * value + (1 - share) * under[at]);

/** Selects every word inside `root`, or every character of a text field. */
async function select(page, root) {
  await root.evaluate((element) => {
    if (element.matches("input, textarea")) {
      // `select()` and not a range: an email field takes no range.
      element.focus();
      element.select();
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  });
  await frames(page);
}

/**
 * Two frames, by the engine's own clock where `stopClock` has stopped the
 * page's: a frame asked for of a stopped clock never comes.
 */
async function frames(page) {
  await page.evaluate(
    () =>
      new Promise((done) => {
        const frame = window.__pageClock?.real.requestAnimationFrame ?? requestAnimationFrame;
        frame(() => frame(done));
      }),
  );
}

/** Takes the selection away, and the focus a text field took for it. */
async function unselect(page) {
  await page.evaluate(() => {
    getSelection().removeAllRanges();
    document.activeElement?.blur();
  });
  await frames(page);
}

/** Links every palette's sheet, so a scope can name any of them, and waits for them. */
async function linkPalettes(page) {
  await page.evaluate(async (names) => {
    await Promise.all(
      names.map(
        (name) =>
          new Promise((done, fail) => {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = `/tokens/css/theme-${name}.css`;
            link.addEventListener("load", done, { once: true });
            link.addEventListener("error", () => fail(new Error(`${name}'s sheet did not load`)), { once: true });
            document.head.append(link);
          }),
      ),
    );
  }, PALETTES);
}

// --- The page's words ---------------------------------------------------------

/**
 * Where a reader selects words, on the page that shows each: prose, the four
 * text fields and a footer line, and words in a dark scope on a light page.
 * `field` names a text field, whose characters are selected and whose box is
 * read inside its padding; `fill` is what is typed into it, long enough to run
 * past its box, so every line read is selected from edge to edge.
 */
const TARGETS = [
  { name: "prose", path: PAGE.prose, find: 'main .nd-paragraph[data-nd-tone="default"]' },
  { name: "a muted line", path: PAGE.prose, find: 'main .nd-paragraph[data-nd-tone="muted"]' },
  { name: "the prompt", path: PAGE.prompt, find: ".nd-prompt-input", field: true },
  { name: "an input", path: PAGE.input, find: "main .nd-input-box[type='email']", field: true },
  { name: "a text area", path: PAGE.textarea, find: "main .nd-textarea-box", field: true },
  { name: "a search field", path: PAGE.search, find: "main .nd-search-input", field: true },
  { name: "a footer line", path: PAGE.footer, find: ".nd-footer-line-content:has(> .nd-icon-glyph)" },
  { name: "a dark scope on a light page", path: PAGE.themeScope, find: ".nd-scope--nested .nd-scope-title", scope: true },
  {
    // The one palette bound to `:root` is all such a page links, and it is
    // light where the reader's system is.
    name: "prose on a page whose root names neither its palette nor its mode",
    path: PAGE.prose,
    find: 'main .nd-paragraph[data-nd-tone="default"]',
    bare: true,
  },
];

const TYPED = "the selected words of a field, typed long enough to run past its box ".repeat(4);

/**
 * The colours a selection of one target is drawn in, at rest and selected,
 * with the accent and the page's ink read from swatches in its own scope.
 */
async function wordsOf(page, target, mode, ratio) {
  await page.goto(url(target.path));
  await showParts(page);
  if (target.bare) {
    await page.evaluate(async () => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "/tokens/css/ochre-balanced.css";
      const loaded = new Promise((done, fail) => {
        link.addEventListener("load", done, { once: true });
        link.addEventListener("error", () => fail(new Error("the palette's sheet did not load")), { once: true });
      });
      document.head.append(link);
      await loaded;
      for (const name of ["data-palette", "data-theme"]) document.documentElement.removeAttribute(name);
    });
  } else if (!target.scope) {
    await page.evaluate((theme) => document.documentElement.setAttribute("data-theme", theme), mode);
  }
  await page.evaluate(() => document.fonts.ready);
  const root = page.locator(target.find).first();
  await expect(root, `${target.name}: nothing on the page is ${target.find}`).toHaveCount(1);
  if (target.field) await root.evaluate((field, words) => (field.value = words), TYPED);
  await root.scrollIntoViewIfNeeded();
  // TWO SWATCHES IN THE TARGET'S OWN SCOPE, the accent and the page's ink,
  // just before it, so the colours a selection is worked out from are this
  // scope's, read from pixels as the selection is. In the flow: a swatch laid
  // over the page lay under its glass header, and read the header's blend.
  await root.evaluate((element) => {
    for (const colour of ["accent", "fg"]) {
      const mark = document.createElement("i");
      mark.className = "nd-probe-swatch";
      mark.setAttribute("data-colour", colour);
      mark.style.setProperty("display", "inline-block");
      mark.style.setProperty("inline-size", "var(--noctua-space-8)");
      mark.style.setProperty("block-size", "var(--noctua-space-8)");
      mark.style.setProperty("background-color", `var(--nc-color-${colour})`);
      element.before(mark);
    }
  });
  await root.scrollIntoViewIfNeeded();
  const boxes = await root.evaluate((element, field) => {
    const swatch = (colour) => {
      const box = element.parentElement.querySelector(`.nd-probe-swatch[data-colour="${colour}"]`).getBoundingClientRect();
      return [box.left + 2, box.top + 2, box.right - 2, box.bottom - 2];
    };
    const accent = swatch("accent");
    const ink = swatch("fg");
    let run;
    if (field) {
      // Inside the padding, one line high: the run of a field that is selected
      // whole, from edge to edge, under a line of characters.
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      const left = box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const top = box.top + parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop);
      const right = box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
      const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
      run = [left + 2, top + 2, right - 2, top + line - 2];
    } else {
      const range = document.createRange();
      range.selectNodeContents(element);
      const widest = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
      run = [widest.left + 1, widest.top + 1, widest.right - 1, widest.bottom - 1];
    }
    return { accent, ink, run };
  }, Boolean(target.field));
  const order = [boxes.run, boxes.accent, boxes.ink];
  const [rest, accent, ink] = await decoded(page, await page.screenshot(), order, ratio);
  await select(page, root);
  const [chosen] = await decoded(page, await page.screenshot(), order, ratio);
  await unselect(page);
  return { rest, chosen, accent: accent.ground, fg: ink.ground };
}

/** The claims a selection of the page's words answers to, as a list of what failed. */
function judgeWords(name, { rest, chosen, accent, fg }, share, mode) {
  const out = [];
  const wash = laid(accent, rest.ground, share).map(Math.round);
  if (apart(chosen.ground, wash) > ROUNDING) {
    out.push(`${name}: selected ${chosen.ground}, where the accent at ${share} over ${rest.ground} is ${wash}`);
  }
  if (apart(chosen.ink, fg) > 2 * ROUNDING) out.push(`${name}: the words are ${chosen.ink}, not the page's ink ${fg}`);
  const reads = contrast(chosen.ink, chosen.ground);
  if (reads < INK) out.push(`${name}: the words read ${reads.toFixed(2)}:1 on the selection`);
  const stands = contrast(chosen.ground, rest.ground);
  if (mode && stands < STANDS[mode]) out.push(`${name}: the selection stands ${stands.toFixed(2)}:1 from ${rest.ground}`);
  return out;
}

for (const ratio of [1, 1.75]) {
  test.describe(`at a device scale of ${ratio}`, () => {
    test.use({ deviceScaleFactor: ratio });
    for (const target of TARGETS) {
      for (const mode of target.scope || target.bare ? ["light"] : MODES) {
        test(`a selection of ${target.name} is the palette's wash under the page's ink, ${mode}`, async ({ page }) => {
          const seen = await wordsOf(page, target, mode, ratio);
          // A SCOPE'S SELECTION IS THE SCOPE'S: its accent and its ink, on its
          // surface. How far it stands from that surface is not asked: a
          // scope sets its own palette, which the sweep below holds.
          expect(judgeWords(target.name, seen, SHARE.rest, target.scope ? null : mode)).toEqual([]);
        });
      }
    }
  });
}

// --- Every palette ------------------------------------------------------------

/** The surfaces a page's words stand on, in the order the board lays them. */
const SURFACES = ["surface", "surface-subtle", "surface-raised", "modeline", "infoline"];

test("a selection of words is the wash under the page's ink in every palette, mode and surface", async ({ page }) => {
  test.setTimeout(120_000);
  await sweepWords(page, SHARE.rest);
});

/** Every palette in both modes, on every surface, under one selection, held to the wash at `share`. */
async function sweepWords(page, share) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url(PAGE.intro));
  await linkPalettes(page);
  const cells = await page.evaluate(
    ([palettes, modes, surfaces]) => {
      const board = document.createElement("div");
      board.className = "nd-probe-board";
      board.style.setProperty("display", "grid");
      board.style.setProperty("grid-template-columns", "repeat(6, 1fr)");
      for (const palette of palettes) {
        for (const mode of modes) {
          const scope = document.createElement("div");
          scope.setAttribute("data-noctua-scope", "");
          scope.setAttribute("data-palette", palette);
          scope.setAttribute("data-theme", mode);
          for (const surface of [...surfaces, "accent", "fg"]) {
            const row = document.createElement("p");
            row.style.setProperty("margin", "0");
            row.style.setProperty("padding", "var(--noctua-space-1) var(--noctua-space-2)");
            row.style.setProperty("color", "var(--nc-color-fg)");
            row.style.setProperty("background-color", `var(--nc-color-${surface})`);
            row.setAttribute("data-surface", surface);
            // The swatches hold no words, so the selection never reaches them.
            row.textContent = surfaces.includes(surface) ? "Selected" : "";
            row.style.setProperty("min-block-size", "var(--noctua-space-4)");
            scope.append(row);
          }
          board.append(scope);
        }
      }
      document.body.replaceChildren(board);
      return [...board.children].flatMap((scope) => {
        const swatch = (name) => {
          const box = scope.querySelector(`[data-surface="${name}"]`).getBoundingClientRect();
          return [box.left + 2, box.top + 2, box.right - 2, box.bottom - 2];
        };
        return surfaces.map((surface) => {
          const row = scope.querySelector(`[data-surface="${surface}"]`);
          const range = document.createRange();
          range.selectNodeContents(row);
          const [run] = range.getClientRects();
          return {
            name: `${scope.dataset.palette} ${scope.dataset.theme} on ${surface}`,
            mode: scope.dataset.theme,
            run: [run.left + 1, run.top + 1, run.right - 1, run.bottom - 1],
            accent: swatch("accent"),
            fg: swatch("fg"),
          };
        });
      });
    },
    [PALETTES, MODES, SURFACES],
  );
  await page.evaluate(() => document.fonts.ready);
  const boxes = cells.flatMap((cell) => [cell.run, cell.accent, cell.fg]);
  const rest = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
  await select(page, page.locator(".nd-probe-board"));
  const chosen = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
  const out = cells.flatMap((cell, at) =>
    judgeWords(
      cell.name,
      { rest: rest[at * 3], chosen: chosen[at * 3], accent: rest[at * 3 + 1].ground, fg: rest[at * 3 + 2].ground },
      share,
      cell.mode,
    ),
  );
  expect(cells.length, "the board is every palette in both modes on every surface").toBe(
    PALETTES.length * MODES.length * SURFACES.length,
  );
  expect(out.slice(0, 12), `${out.length} of ${cells.length}`).toEqual([]);
}

test("a subtree that names its palette alone draws a selection in that palette's wash", async ({ page }) => {
  // THE ROUTE THE COLOUR SYSTEM DOCUMENTS FOR A SUBTREE: `data-palette` and
  // nothing else on it, where every scope the board above builds names
  // `data-noctua-scope` and its mode as well. Its accent is its own, and so
  // is the wash on its words: the root's would be another hue.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url(PAGE.intro));
  await linkPalettes(page);
  const { cells, palette } = await page.evaluate((palettes) => {
    const root = document.documentElement.dataset.palette;
    const palette = ["rose-vivid", "jade-vivid"].find((name) => name !== root && palettes.includes(name));
    const board = document.createElement("div");
    board.className = "nd-probe-board";
    const blocks = [
      ["the page", null],
      [`a subtree in ${palette}`, palette],
    ];
    for (const [, name] of blocks) {
      const block = document.createElement("div");
      if (name) block.setAttribute("data-palette", name);
      for (const surface of ["surface", "accent", "fg"]) {
        const row = document.createElement("p");
        row.style.setProperty("margin", "0");
        row.style.setProperty("padding", "var(--noctua-space-1) var(--noctua-space-2)");
        row.style.setProperty("color", "var(--nc-color-fg)");
        row.style.setProperty("background-color", `var(--nc-color-${surface})`);
        row.style.setProperty("min-block-size", "var(--noctua-space-4)");
        row.setAttribute("data-surface", surface);
        row.textContent = surface === "surface" ? "Selected" : "";
        block.append(row);
      }
      board.append(block);
    }
    document.body.replaceChildren(board);
    const cells = [...board.children].map((block, at) => {
      const swatch = (name) => {
        const box = block.querySelector(`[data-surface="${name}"]`).getBoundingClientRect();
        return [box.left + 2, box.top + 2, box.right - 2, box.bottom - 2];
      };
      const range = document.createRange();
      range.selectNodeContents(block.querySelector('[data-surface="surface"]'));
      const [run] = range.getClientRects();
      return {
        name: blocks[at][0],
        run: [run.left + 1, run.top + 1, run.right - 1, run.bottom - 1],
        accent: swatch("accent"),
        fg: swatch("fg"),
      };
    });
    return { cells, palette };
  }, PALETTES);
  expect(palette, "no palette to set a subtree in").toBeTruthy();
  await page.evaluate(() => document.fonts.ready);
  const mode = await page.evaluate(() => document.documentElement.dataset.theme);
  const boxes = cells.flatMap((cell) => [cell.run, cell.accent, cell.fg]);
  const rest = await decoded(page, await page.screenshot(), boxes, 1);
  await select(page, page.locator(".nd-probe-board"));
  const chosen = await decoded(page, await page.screenshot(), boxes, 1);
  const seen = cells.map((cell, at) => ({
    rest: rest[at * 3],
    chosen: chosen[at * 3],
    accent: rest[at * 3 + 1].ground,
    fg: rest[at * 3 + 2].ground,
  }));
  // The two accents are far apart, so the page's wash on the subtree's words
  // is not the subtree's.
  expect(apart(seen[0].accent, seen[1].accent), `${palette}'s accent and the page's`).toBeGreaterThan(40);
  for (const [at, cell] of cells.entries()) {
    expect(judgeWords(cell.name, seen[at], SHARE.rest, mode)).toEqual([]);
  }
});

for (const carries of [true, false]) {
  for (const mode of MODES) {
    test(`around the one part of a ${mode} page that names a palette, words are selected in a neutral wash and their own ink${carries ? "" : ", in an engine that carries no selection down"}`, async ({
      page,
    }) => {
      // A PAGE THAT USES THE SYSTEM IN ONE PART OF ITSELF: its root names no
      // palette, so the accent resolves nowhere around the part. Mixed from
      // it with nothing in its place, the wash was no colour there, and
      // every word around the part, a text field's too, was drawn as not
      // selected, where 0.4.3 left the engine's own highlight.
      if (!carries) await carriesNoneDown(page);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(url(PAGE.intro));
      const boxes = await page.evaluate((mode) => {
        const root = document.documentElement;
        const palette = root.dataset.palette;
        for (const name of ["data-palette", "data-theme"]) root.removeAttribute(name);
        const board = document.createElement("div");
        board.className = "nd-probe-board";
        board.style.setProperty("padding", "var(--noctua-space-8)");
        board.style.setProperty("background-color", `var(--nc-gray-${mode === "light" ? 24 : 5})`);
        board.style.setProperty("color", `var(--nc-gray-${mode === "light" ? 2 : 23})`);
        const mark = (colour) => {
          const one = document.createElement("i");
          one.style.setProperty("display", "inline-block");
          one.style.setProperty("inline-size", "var(--noctua-space-8)");
          one.style.setProperty("block-size", "var(--noctua-space-8)");
          one.style.setProperty("background-color", `var(${colour})`);
          return one;
        };
        const words = (name, text) => Object.assign(document.createElement(name), { textContent: text });
        const field = Object.assign(document.createElement("textarea"), { value: "Words of a field of the page's" });
        for (const name of ["background-color", "color"]) field.style.setProperty(name, "inherit");
        const part = document.createElement("div");
        part.setAttribute("data-palette", palette);
        part.setAttribute("data-theme", mode);
        const held = words("p", "Words of the part");
        held.style.setProperty("color", "var(--nc-color-fg)");
        part.style.setProperty("background-color", "var(--nc-color-surface)");
        part.append(held, mark("--nc-color-accent"), mark("--nc-color-fg"));
        const before = words("h2", "A page that was here before");
        const after = words("p", "Words after the part");
        const neutral = mark("--nc-gray-14");
        board.append(neutral, before, part, after, field);
        document.body.replaceChildren(board);
        const run = (element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const { left, top, right, bottom } = range.getClientRects()[0];
          return [left + 1, top + 1, right - 1, bottom - 1];
        };
        const inside = (element, by = 2) => {
          const { left, top, right, bottom } = element.getBoundingClientRect();
          return [left + by, top + by, right - by, bottom - by];
        };
        // The start of the field's one line, under its words.
        const [left, top] = inside(field, 4);
        return [run(before), run(after), [left, top, left + 60, top + 10], run(held), inside(neutral), ...[...part.querySelectorAll("i")].map((one) => inside(one))];
      }, mode);
      await page.evaluate(() => document.fonts.ready);
      const rest = await decoded(page, await page.screenshot(), boxes, 1);
      await select(page, page.locator(".nd-probe-board"));
      const chosen = await decoded(page, await page.screenshot(), boxes, 1);
      await unselect(page);
      await select(page, page.locator(".nd-probe-board textarea"));
      const [field] = await decoded(page, await page.screenshot(), [boxes[2]], 1);
      const neutral = rest[4].ground;
      for (const [name, was, seen] of [
        ["a heading before the part", rest[0], chosen[0]],
        ["words after the part", rest[1], chosen[1]],
        ["a text field", rest[2], field],
      ]) {
        const wash = laid(neutral, was.ground, SHARE.rest).map(Math.round);
        expect(apart(seen.ground, wash), `${name}: selected ${seen.ground}, where the wash over ${was.ground} is ${wash}`).toBeLessThanOrEqual(ROUNDING);
        expect(contrast(seen.ground, was.ground), `${name}: how far the selection stands`).toBeGreaterThan(STANDS.light);
        expect(apart(seen.ink, was.ink), `${name}: the words are ${seen.ink}, not their own ${was.ink}`).toBeLessThanOrEqual(ROUNDING);
      }
      const part = { rest: rest[3], chosen: chosen[3], accent: rest[5].ground, fg: rest[6].ground };
      expect(judgeWords("the part's words", part, SHARE.rest, mode)).toEqual([]);
    });
  }
}

test("a subtree that names its mode alone draws a selection in its own ink and wash, under a page whose own are others", async ({
  page,
}) => {
  // `data-theme` AND NOTHING ELSE, which `scope.css` makes a scope: it
  // declares the palette's ink and accent again, so under a page that set its
  // own on the root, from the danger and success ramps, the subtree's words
  // are in the palette's colours. Its selection is too: an engine that
  // carries a selection down would otherwise draw the root's, its ink and its
  // wash worked out at the root.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url(PAGE.intro));
  const mode = await page.evaluate(() => document.documentElement.dataset.theme);
  const cells = await page.evaluate((mode) => {
    const root = document.documentElement.style;
    root.setProperty("--nc-color-fg", "var(--nc-danger-solid)");
    root.setProperty("--nc-color-accent", "var(--nc-success-solid)");
    const board = document.createElement("div");
    board.className = "nd-probe-board";
    const blocks = [
      ["the page, in its own ink and accent", false],
      ["a subtree that names its mode alone", true],
    ];
    for (const [, scoped] of blocks) {
      const block = document.createElement("div");
      if (scoped) block.setAttribute("data-theme", mode);
      for (const surface of ["surface", "accent", "fg"]) {
        const row = document.createElement("p");
        row.style.setProperty("margin", "0");
        row.style.setProperty("padding", "var(--noctua-space-1) var(--noctua-space-2)");
        row.style.setProperty("color", "var(--nc-color-fg)");
        row.style.setProperty("background-color", `var(--nc-color-${surface})`);
        row.style.setProperty("min-block-size", "var(--noctua-space-4)");
        row.setAttribute("data-surface", surface);
        row.textContent = surface === "surface" ? "Selected" : "";
        block.append(row);
      }
      board.append(block);
    }
    document.body.replaceChildren(board);
    return [...board.children].map((block, at) => {
      const swatch = (name) => {
        const box = block.querySelector(`[data-surface="${name}"]`).getBoundingClientRect();
        return [box.left + 2, box.top + 2, box.right - 2, box.bottom - 2];
      };
      const range = document.createRange();
      range.selectNodeContents(block.querySelector('[data-surface="surface"]'));
      const [run] = range.getClientRects();
      return {
        name: blocks[at][0],
        run: [run.left + 1, run.top + 1, run.right - 1, run.bottom - 1],
        accent: swatch("accent"),
        fg: swatch("fg"),
      };
    });
  }, mode);
  await page.evaluate(() => document.fonts.ready);
  const boxes = cells.flatMap((cell) => [cell.run, cell.accent, cell.fg]);
  const rest = await decoded(page, await page.screenshot(), boxes, 1);
  await select(page, page.locator(".nd-probe-board"));
  const chosen = await decoded(page, await page.screenshot(), boxes, 1);
  const seen = cells.map((cell, at) => ({
    rest: rest[at * 3],
    chosen: chosen[at * 3],
    accent: rest[at * 3 + 1].ground,
    fg: rest[at * 3 + 2].ground,
  }));
  // The page's accent and ink are far from the subtree's, so the page's wash
  // and ink on the subtree's words are not the subtree's.
  expect(apart(seen[0].accent, seen[1].accent), "the page's accent and the subtree's").toBeGreaterThan(40);
  expect(apart(seen[0].fg, seen[1].fg), "the page's ink and the subtree's").toBeGreaterThan(40);
  // The page's own ink and accent are solid steps of two ramps, which no
  // palette solved to read 7:1 on a wash or to stand from the page, so the
  // page's cell is held to its wash and its ink alone, and the subtree's to
  // everything a selection answers to.
  expect(judgeWords(cells[0].name, seen[0], SHARE.rest, null).filter((failed) => !/ read /.test(failed))).toEqual([]);
  expect(judgeWords(cells[1].name, seen[1], SHARE.rest, mode)).toEqual([]);
});

// --- A solid fill -------------------------------------------------------------

/**
 * Every box a sheet fills with a solid colour and draws words on in that
 * fill's own ink, each as the page that shows it renders it.
 *
 * `find` is the element copied off `path`, `set` the attributes written on
 * the copy (`null` takes one away), `words` the run of words read inside it
 * and `fill` the box that draws the fill, the copy itself where it is not
 * named, and `loses` an attribute taken off what `words` names. `across` is what the board lays the copies out over: every palette in
 * both modes, or every tone in one mode.
 */
const SITES = [
  {
    name: "a solid button",
    path: PAGE.button,
    find: '.nd-button[data-nd-variant="solid"][data-nd-tone="accent"]:not(:has(.nd-ai-slot))',
    words: ".nd-button-label",
  },
  {
    name: "a solid button with no tone",
    path: PAGE.button,
    find: '.nd-button[data-nd-variant="solid"][data-nd-tone="accent"]:not(:has(.nd-ai-slot))',
    words: ".nd-button-label",
    set: { "data-nd-tone": null },
  },
  ...["neutral", "danger", "success"].map((tone) => ({
    name: `a ${tone} solid button`,
    path: PAGE.button,
    find: '.nd-button[data-nd-variant="solid"][data-nd-tone="accent"]:not(:has(.nd-ai-slot))',
    words: ".nd-button-label",
    set: { "data-nd-tone": tone },
  })),
  {
    name: "a solid tag",
    path: PAGE.tag,
    find: '.nd-tag[data-nd-variant="solid"]:not(:has(.nd-tag-ai, .nd-tag-remove))',
    words: ".nd-tag-label",
    set: { "data-nd-tone": null },
  },
  {
    name: "a solid tag of a tone",
    path: PAGE.tag,
    find: '.nd-tag[data-nd-variant="solid"]:not(:has(.nd-tag-ai, .nd-tag-remove))',
    words: ".nd-tag-label",
    across: "tones",
  },
  {
    name: "a pressed tag",
    path: PAGE.tag,
    find: '.nd-tag:has(> [aria-pressed="true"])',
    words: ".nd-tag-label",
    set: { "data-nd-tone": null },
  },
  {
    name: "a pressed tag of a tone",
    path: PAGE.tag,
    find: '.nd-tag:has(> [aria-pressed="true"])',
    words: ".nd-tag-label",
    across: "tones",
  },
  // A TAG IN A NOTE OF THE PAGE'S IS A TAG. Its own rules leave out the note
  // its AI mark opens, and left out every note: one in an Info's note was
  // drawn in the page's ink on the page's wash, which on its fill neither
  // reads nor is seen.
  ...[
    ["a solid tag", '.nd-tag[data-nd-variant="solid"]:not(:has(.nd-tag-ai, .nd-tag-remove))'],
    ["a pressed tag", '.nd-tag:has(> [aria-pressed="true"])'],
  ].flatMap(([name, find]) => [
    { name: `${name} in a note`, path: PAGE.tag, find, words: ".nd-tag-label", set: { "data-nd-tone": null }, note: true },
    { name: `${name} of a tone in a note`, path: PAGE.tag, find, words: ".nd-tag-label", across: "tones", note: true },
  ]),
  {
    name: "a badge",
    path: PAGE.badge,
    find: ".nd-badge:has(> .nd-badge-mark)",
    words: ".nd-badge-mark",
    fill: ".nd-badge-mark",
    set: { "data-nd-tone": null },
  },
  {
    name: "a badge of a tone",
    path: PAGE.badge,
    find: ".nd-badge:has(> .nd-badge-mark)",
    words: ".nd-badge-mark",
    fill: ".nd-badge-mark",
    across: "tones",
  },
  {
    name: "a solid AI label",
    path: PAGE.aiLabel,
    find: '.nd-ai-label[data-nd-variant="solid"]',
    words: ".nd-ai-label-mark",
    fill: ".nd-ai-label-mark",
    set: { "data-nd-tone": null },
  },
  {
    name: "a solid AI label of a tone",
    path: PAGE.aiLabel,
    find: '.nd-ai-label[data-nd-variant="solid"]',
    words: ".nd-ai-label-mark",
    fill: ".nd-ai-label-mark",
    across: "tones",
  },
  {
    name: "an alert line",
    path: PAGE.messageBar,
    find: '.nd-message-bar[data-nd-presentation="line"]',
    words: ".nd-message-bar-body",
    across: "tones",
  },
  {
    // THE MARK A TAG HOLDS IS DRAWN IN THE TAG'S INK, on the tag's fill: it
    // gives up its own box there, so its selection is the tag's.
    name: "the AI mark a solid tag holds",
    path: PAGE.tag,
    find: ".nd-tag:has(> .nd-tag-ai)",
    words: ".nd-ai-label-mark",
    set: { "data-nd-variant": "solid" },
  },
  {
    name: "a select's active option",
    path: PAGE.select,
    find: ".nd-select-item",
    words: ".nd-select-item-label",
    set: { "data-nd-active": "" },
  },
  {
    name: "a tag picker's chosen option",
    path: PAGE.tagPicker,
    find: ".nd-tag-picker-item",
    set: { "aria-selected": "true" },
  },
  {
    name: "a date field's active option",
    path: PAGE.dateInput,
    find: ".nd-date-input-option",
    set: { "data-nd-active": "" },
  },
  {
    name: "a log's resume control",
    path: PAGE.log,
    find: ".nd-log-resume",
    words: ".nd-log-resume > span",
    set: { hidden: null },
  },
  {
    // A CHOSEN DAY IS THE ACCENT'S BORDER COLOUR UNDER THE PAGE'S INK, which
    // the page's own wash, the accent, moves toward that ink, further the
    // heavier it is.
    name: "a day between the ends of a date picker's range",
    path: PAGE.datePicker,
    find: '.nd-date-picker-cell[data-nd-in-range="between"]',
  },
  {
    name: "a day chosen in a date picker with no range",
    path: PAGE.datePicker,
    find: ".nd-date-picker-slot:has(> .nd-date-picker-input:checked)",
    words: ".nd-date-picker-cell",
    fill: ".nd-date-picker-cell",
    loses: "data-nd-in-range",
  },
];

/**
 * Copies of one element of the page it is on, laid out in scopes, with the
 * run of words to read in each, inside the box that draws its fill; each in
 * the body of an Info's note, standing in the flow, where `note`, and each
 * with its words written straight in it, in none of its parts, where
 * `straight`.
 */
async function board(page, site, cells) {
  return page.evaluate(
    ([{ find, words, fill, set, note, straight, loses }, wanted, palette]) => {
      const source = document.querySelector(find);
      if (!source) throw new Error(`nothing on the page is ${find}`);
      const root = document.createElement("div");
      root.className = "nd-probe-board";
      root.style.setProperty("display", "flex");
      root.style.setProperty("flex-wrap", "wrap");
      const copies = [];
      for (const cell of wanted) {
        const scope = document.createElement("div");
        scope.setAttribute("data-noctua-scope", "");
        scope.setAttribute("data-palette", cell.palette ?? palette);
        scope.setAttribute("data-theme", cell.mode);
        scope.style.setProperty("position", "relative");
        // Room for what a cell holds out of the flow, a log's resume control.
        scope.style.setProperty("min-block-size", "var(--noctua-space-16)");
        scope.style.setProperty("min-inline-size", "calc(4 * var(--noctua-space-16))");
        scope.style.setProperty("padding", "var(--noctua-space-4)");
        scope.style.setProperty("background-color", "var(--nc-color-surface)");
        scope.style.setProperty("color", "var(--nc-color-fg)");
        const copy = source.cloneNode(true);
        for (const [name, value] of Object.entries({ ...set, ...cell.set })) {
          if (value === null) copy.removeAttribute(name);
          else copy.setAttribute(name, value);
        }
        if (loses) copy.querySelector(words).removeAttribute(loses);
        // The button a pressed tag holds stays: it is what says it is pressed.
        if (straight) copy.replaceChildren("Words straight in it", ...copy.querySelectorAll(":scope > [aria-pressed]"));
        if (note) {
          const box = document.createElement("span");
          box.className = "nd-note nd-info-note";
          box.style.setProperty("position", "static");
          const body = document.createElement("span");
          body.className = "nd-note-body";
          body.append(copy);
          box.append(body);
          scope.append(box);
        } else {
          scope.append(copy);
        }
        copies.push(copy);
        root.append(scope);
      }
      document.body.replaceChildren(root);
      return copies.map((copy) => {
        // A FILL WHOSE WORDS ARE ITS OWN holds no element: its rule names the
        // box alone, and a part put in it would be drawn in the page's wash
        // wherever an engine does not carry the box's selection down, which
        // this engine does, so its pixels alone would not say so.
        if (!words && copy.firstElementChild) {
          throw new Error(`${find} holds ${copy.firstElementChild.localName}, which its selection rule does not name`);
        }
        const run = straight ? copy.firstChild : words ? copy.querySelector(words) : copy;
        const box = fill ? copy.querySelector(fill) : copy;
        const range = document.createRange();
        range.selectNodeContents(run);
        const widest = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
        const style = getComputedStyle(box);
        const edge = box.getBoundingClientRect();
        // The run inside the fill's padding box: a badge's run of digits is
        // taller than its mark, and above and below it is the page.
        return [
          Math.max(widest.left, edge.left + parseFloat(style.borderLeftWidth)) + 1,
          Math.max(widest.top, edge.top + parseFloat(style.borderTopWidth)) + 1,
          Math.min(widest.right, edge.right - parseFloat(style.borderRightWidth)) - 1,
          Math.min(widest.bottom, edge.bottom - parseFloat(style.borderBottomWidth)) - 1,
        ];
      });
    },
    [site, cells, await page.evaluate(() => document.documentElement.dataset.palette)],
  );
}

/** The claims a selection on a fill answers to, as a list of what failed. */
function judgeFill(name, rest, chosen) {
  const out = [];
  if (!rest.read || !chosen.read) return [`${name}: no pixel of the fill was read`];
  if (apart(chosen.ink, rest.ink) > 1) out.push(`${name}: the words are ${chosen.ink} selected and ${rest.ink} at rest`);
  const was = contrast(rest.ink, rest.ground);
  const reads = contrast(chosen.ink, chosen.ground);
  if (reads < Math.min(FLOOR, was) - 0.05) {
    out.push(`${name}: the words read ${reads.toFixed(2)}:1 selected and ${was.toFixed(2)}:1 at rest`);
  }
  const stands = contrast(chosen.ground, rest.ground);
  if (stands < SEEN) out.push(`${name}: the selection on ${rest.ground} stands ${stands.toFixed(2)}:1 from it`);
  return out;
}

/** What a board of copies of one site answers, at rest and selected. */
async function fills(page, site, cells) {
  await page.addInitScript(clockStopper);
  await page.goto(url(site.path));
  await showParts(page);
  await stopClock(page);
  if (!site.across) await linkPalettes(page);
  const boxes = await board(page, site, cells);
  await page.evaluate(() => document.fonts.ready);
  const ratio = await page.evaluate(() => devicePixelRatio);
  const rest = await decoded(page, await page.screenshot({ fullPage: true }), boxes, ratio);
  await select(page, page.locator(".nd-probe-board"));
  const chosen = await decoded(page, await page.screenshot({ fullPage: true }), boxes, ratio);
  return cells.flatMap((cell, at) => judgeFill(cell.name, rest[at], chosen[at]));
}

/** One copy of a site in each mode, and in the accent and the neutral tone where the site is laid out over tones. */
function few(site) {
  const sets = site.across === "tones" ? ["accent", "neutral"].map((tone) => ({ "data-nd-tone": tone })) : [undefined];
  return sets.flatMap((set) => MODES.map((mode) => ({ name: `${set ? `${set["data-nd-tone"]} ` : ""}${mode}`, mode, set })));
}

/** Every palette in both modes, as cells of a board, each with the attributes `set` adds. */
function everyPalette(set) {
  return PALETTES.flatMap((palette) => MODES.map((mode) => ({ name: `${palette} ${mode}`, palette, mode, set })));
}

/**
 * Every fill site's claims, held at rest and again where a reader asks for
 * more contrast: there the wash is heavier, which on every fill but one only
 * moves the fill further from its ink.
 */
function fillTests() {
  // At the zoom of a screen of 168 dots an inch: a stroke covers whole pixels
  // there, so the ink read is the ink itself, to the level.
  test.use({ deviceScaleFactor: 1.75 });
  for (const site of SITES) {
    if (site.across === "tones") {
      for (const mode of MODES) {
        test(`${site.name} keeps its own ink, and reads no worse than at rest, in every tone, ${mode}`, async ({
          page,
        }) => {
          test.setTimeout(120_000);
          await page.setViewportSize({ width: 1600, height: 900 });
          const cells = TONES.map((tone) => ({ name: `${tone} ${mode}`, mode, set: { "data-nd-tone": tone } }));
          const out = await fills(page, site, cells);
          expect(TONES.length, "the tones are the palette's families and two more").toBeGreaterThan(300);
          expect(out.slice(0, 12), `${out.length} of ${cells.length}`).toEqual([]);
        });
      }
      // THE NEUTRAL TONE IN EVERY PALETTE AS WELL. Its fill is the page's ink
      // and its words are the surface, so the wash on it is the one wash that
      // moves a fill toward its ink, and how far it can go is the palette's.
      test(`${site.name.replace(" of a tone", "")} in the neutral tone keeps its own ink, and reads no worse than at rest, in every palette and mode`, async ({
        page,
      }) => {
        test.setTimeout(120_000);
        await page.setViewportSize({ width: 1280, height: 900 });
        const cells = everyPalette({ "data-nd-tone": "neutral" });
        const out = await fills(page, { ...site, across: undefined }, cells);
        expect(out.slice(0, 12), `${out.length} of ${cells.length}`).toEqual([]);
      });
    } else {
      test(`${site.name} keeps its own ink, and reads no worse than at rest, in every palette and mode`, async ({
        page,
      }) => {
        test.setTimeout(120_000);
        await page.setViewportSize({ width: 1280, height: 900 });
        const cells = everyPalette();
        const out = await fills(page, site, cells);
        expect(out.slice(0, 12), `${out.length} of ${cells.length}`).toEqual([]);
      });
    }
  }
}

test.describe("a selection on a solid fill", () => {
  fillTests();
});

test.describe("words written straight in a solid fill, in none of its parts", () => {
  // A FILL'S RULE NAMES THE BOX AND WHAT IT HOLDS, and the system's own words
  // are always in a part of it. A page that writes them straight in the box
  // has only the box to name.
  test.use({ deviceScaleFactor: 1.75 });
  for (const site of SITES.filter(({ words, fill, note, name }) => words && !fill && !note && !/AI mark/.test(name))) {
    test(`${site.name} keeps its own ink under words written straight in it`, async ({ page }) => {
      expect(await fills(page, { ...site, straight: true }, few(site))).toEqual([]);
    });
  }
});

// --- What a fill holds that is not drawn on it -------------------------------

/** One element of another page, as the site renders it, read off that page's markup. */
async function borrowed(page, path, find) {
  return page.evaluate(
    async ([address, selector]) => {
      const text = await (await fetch(address)).text();
      const found = new DOMParser().parseFromString(text, "text/html").querySelector(selector);
      if (!found) throw new Error(`nothing on ${address} is ${selector}`);
      return found.outerHTML;
    },
    [url(path), find],
  );
}

/**
 * A box of its own a fill holds, with the colours its selection is worked out
 * from: the accent and the page's ink, read from swatches in the same scope.
 */
async function heldIn(page, { path, find, set, press, hold, words, mode }) {
  await page.addInitScript(clockStopper);
  await page.goto(url(path));
  await showParts(page);
  await stopClock(page);
  const held = hold ? await borrowed(page, ...hold) : null;
  const boxes = await page.evaluate(
    ([selector, attributes, pressed, inner, run, theme]) => {
      const copy = document.querySelector(selector).cloneNode(true);
      for (const [name, value] of Object.entries(attributes)) {
        if (value === null) copy.removeAttribute(name);
        else copy.setAttribute(name, value);
      }
      // A tag switched on, as its `pressed` writes it: the body a button.
      if (pressed) {
        const body = copy.querySelector(":scope > .nd-tag-body");
        const button = document.createElement("button");
        button.className = body.className;
        button.type = "button";
        button.setAttribute("aria-pressed", "true");
        button.append(...body.childNodes);
        body.replaceWith(button);
      }
      if (inner) copy.insertAdjacentHTML("beforeend", inner);
      for (const note of copy.querySelectorAll(".nd-note")) note.removeAttribute("hidden");
      const scope = document.createElement("div");
      scope.className = "nd-probe-board";
      scope.setAttribute("data-noctua-scope", "");
      scope.setAttribute("data-palette", document.documentElement.dataset.palette);
      scope.setAttribute("data-theme", theme);
      scope.style.setProperty("padding", "var(--noctua-space-16)");
      scope.style.setProperty("background-color", "var(--nc-color-surface)");
      // The swatches at the far end of the row: a note is laid at the
      // window's corner until a script places it, and covered them there.
      scope.style.setProperty("display", "flex");
      scope.style.setProperty("justify-content", "space-between");
      scope.append(copy);
      const swatches = document.createElement("span");
      for (const colour of ["accent", "fg"]) {
        const mark = document.createElement("i");
        mark.setAttribute("data-colour", colour);
        mark.style.setProperty("display", "inline-block");
        mark.style.setProperty("inline-size", "var(--noctua-space-8)");
        mark.style.setProperty("block-size", "var(--noctua-space-8)");
        mark.style.setProperty("background-color", `var(--nc-color-${colour})`);
        swatches.append(mark);
      }
      scope.append(swatches);
      document.body.replaceChildren(scope);
      const swatch = (colour) => {
        const box = scope.querySelector(`[data-colour="${colour}"]`).getBoundingClientRect();
        return [box.left + 2, box.top + 2, box.right - 2, box.bottom - 2];
      };
      const range = document.createRange();
      range.selectNodeContents(copy.querySelector(run));
      const widest = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
      return [[widest.left + 1, widest.top + 1, widest.right - 1, widest.bottom - 1], swatch("accent"), swatch("fg")];
    },
    [find, set ?? {}, press ?? false, held, words, mode],
  );
  await page.evaluate(() => document.fonts.ready);
  const ratio = await page.evaluate(() => devicePixelRatio);
  const [rest, accent, ink] = await decoded(page, await page.screenshot({ fullPage: true }), boxes, ratio);
  await select(page, page.locator(".nd-probe-board"));
  const [chosen] = await decoded(page, await page.screenshot({ fullPage: true }), boxes, ratio);
  return { rest, chosen, accent: accent.ground, fg: ink.ground };
}

/**
 * Boxes of their own a fill holds: the mark a solid button and an alert line
 * hold, a field of its own in its own ink, and the note a solid or a pressed
 * tag's mark opens, on a surface of its own. Each is the page's words, so its selection is the
 * page's, and a fill's own ink would draw it on a ground it was never solved
 * against.
 */
const HELD = [
  {
    name: "the AI mark a solid button holds",
    path: PAGE.button,
    find: '.nd-button[data-nd-variant="solid"]:has(.nd-ai-slot)',
    words: ".nd-ai-label-mark",
  },
  // THE TONES THAT NAME AN INK OF THEIR OWN name it in a rule of their own,
  // which leaves out what the plain rule does.
  ...["neutral", "danger", "success"].map((tone) => ({
    name: `the AI mark a ${tone} solid button holds`,
    path: PAGE.button,
    find: '.nd-button[data-nd-variant="solid"]:has(.nd-ai-slot)',
    set: { "data-nd-tone": tone },
    words: ".nd-ai-label-mark",
  })),
  ...["danger", "neutral"].map((tone) => ({
    name: `an AI mark a ${tone} alert line holds`,
    path: PAGE.messageBar,
    find: '.nd-message-bar[data-nd-presentation="line"][data-nd-tone]',
    set: { "data-nd-tone": tone },
    hold: [PAGE.button, ".nd-button .nd-ai-slot"],
    words: ".nd-ai-label-mark",
  })),
  ...["accent", "neutral"].flatMap((tone) => [
    {
      name: `the note a solid ${tone} tag's AI mark opens`,
      path: PAGE.tag,
      find: ".nd-tag:has(> .nd-tag-ai .nd-note)",
      set: { "data-nd-variant": "solid", "data-nd-tone": tone },
      words: ".nd-note-body",
    },
    {
      name: `the note a pressed ${tone} tag's AI mark opens`,
      path: PAGE.tag,
      find: '.nd-tag[data-nd-variant="soft"]:has(> .nd-tag-ai .nd-note)',
      set: { "data-nd-tone": tone },
      press: true,
      words: ".nd-note-body",
    },
  ]),
];

test.describe("what a fill holds that is not drawn on it", () => {
  test.use({ deviceScaleFactor: 1.75 });
  for (const held of HELD) {
    for (const mode of MODES) {
      test(`${held.name} is selected as the page's words are, ${mode}`, async ({ page }) => {
        const seen = await heldIn(page, { ...held, mode });
        expect(judgeWords(held.name, seen, SHARE.rest, null)).toEqual([]);
      });
    }
  }
});

/**
 * Serves `page` the sheet as an engine that carries no selection down reads
 * it: the question such an engine answers no to is asked of a selector no
 * engine has. This Chromium still carries a selection down, but there every
 * element has a rule of its own, which beats what it would inherit. With
 * `has` false every `:has()` is one no engine has too, as Firefox before 121,
 * which mixes a colour from 113, reads it: it drops the whole of a rule that
 * names one, whatever else its list of selectors names.
 */
async function carriesNoneDown(page, { has = true } = {}) {
  let sheet = readFileSync(new URL("../../docs-site/dist/components.css", import.meta.url), "utf8");
  if (!has) sheet = sheet.replaceAll(":has(", ":nd-none(");
  const asked = sheet.replaceAll("selector(::scroll-marker)", "selector(::nd-none)");
  expect(asked, "the sheet asks nothing of the engine").not.toBe(sheet);
  // And the root's own wash is taken off the root, as such an engine draws it
  // on the root alone: carried down here, it stood in for a wash on every
  // element that resolves to nothing.
  const read = asked.replace(":root::selection,", "");
  expect(read, "the sheet gives the root no wash").not.toBe(asked);
  await page.route(
    (at) => at.pathname.endsWith("/components.css"),
    (route) => route.fulfill({ status: 200, contentType: "text/css", body: read }),
  );
}

test.describe("in an engine that carries no selection down", () => {
  // Each part of a fill is drawn as its own rule says, in the page's wash where
  // the fill's names the box alone. And a page's selection on a box is the
  // box's own words', as `README.md` says.
  test.use({ deviceScaleFactor: 1.75 });
  test.beforeEach(({ page }) => carriesNoneDown(page));

  for (const site of SITES.filter(({ words, fill }) => words && !fill)) {
    test(`${site.name} keeps its own ink`, async ({ page }) => {
      expect(await fills(page, site, few(site))).toEqual([]);
    });
  }

  test("a solid tag of a tone keeps its own ink where the engine reads no `:has()`", async ({ page }) => {
    // THE NEUTRAL TONE'S GROUND IS ITS OWN RULE'S. Listed with the pressed
    // tag's, which is found by `:has()`, it went with it: the fill is the
    // page's ink, mixed there with the page's ink, and its words looked not
    // selected.
    await carriesNoneDown(page, { has: false });
    const site = SITES.find(({ name }) => name === "a solid tag of a tone");
    expect(await fills(page, site, few(site))).toEqual([]);
  });

  test("a page's own selection on a box is drawn on the box's own words alone", async ({ page }) => {
    await page.goto(url(PAGE.prose));
    await showParts(page);
    const boxes = await page.evaluate(() => {
      const own = document.createElement("style");
      own.textContent =
        ".nd-probe-own::selection { background-color: color-mix(in oklab, var(--nc-color-danger) 40%, transparent); color: var(--nc-color-danger); }";
      document.head.append(own);
      const board = document.createElement("div");
      board.style.setProperty("padding", "var(--noctua-space-8)");
      board.style.setProperty("font-size", "var(--noctua-size-h3)");
      const marks = ["danger", "accent", "fg"].map((colour) => {
        const mark = document.createElement("i");
        mark.style.setProperty("display", "inline-block");
        mark.style.setProperty("inline-size", "var(--noctua-space-8)");
        mark.style.setProperty("block-size", "var(--noctua-space-8)");
        mark.style.setProperty("background-color", `var(--nc-color-${colour})`);
        return mark;
      });
      const box = document.createElement("div");
      box.className = "nd-probe-own";
      const held = document.createElement("p");
      held.textContent = "Words of a paragraph inside the box.";
      box.append("Words the box holds itself.", held);
      board.append(...marks, box);
      document.body.replaceChildren(board);
      const run = (node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const { left, top, right, bottom } = range.getClientRects()[0];
        return [left + 1, top + 1, right - 1, bottom - 1];
      };
      const swatch = (mark) => {
        const { left, top, right, bottom } = mark.getBoundingClientRect();
        return [left + 2, top + 2, right - 2, bottom - 2];
      };
      return [run(box.firstChild), run(held), ...marks.map(swatch)];
    });
    await page.evaluate(() => document.fonts.ready);
    const [itself, held, danger, accent, fg] = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1.75);
    await select(page, page.locator(".nd-probe-own"));
    const chosen = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1.75);
    for (const [name, seen, ground, ink] of [
      ["the box's own words", chosen[0], laid(danger.ground, itself.ground, 0.4), danger.ground],
      ["the words of a paragraph it holds", chosen[1], laid(accent.ground, held.ground, SHARE.rest), fg.ground],
    ]) {
      expect(apart(seen.ground, ground.map(Math.round)), `${name} are selected in ${seen.ground}, not ${ground}`).toBeLessThanOrEqual(ROUNDING);
      expect(apart(seen.ink, ink), `${name} are ${seen.ink}, not ${ink}`).toBeLessThanOrEqual(ROUNDING);
    }
  });
});

test.describe("a glass button of a tone, which is no fill", () => {
  // IT DRAWS THE PAGE'S INK ON A PANE OF THE SURFACE, tinted by its tone, so
  // the solid button's rule leaves it out and its words are selected as the
  // page's are: the page's ink on the wash. Drawn as a fill's, they would be
  // the tone's light ink on the page's ink laid over a light pane, near 2:1.
  // The pane is drawn as a group of its own, under its backdrop's blur, and
  // the wash is laid on the pane before the pane is laid on the page, which
  // puts the ground a few levels off the wash laid on what the pane shows,
  // five at most here; and on the tone's tint the page's ink reads 6.8:1,
  // where the READMEs promise 8.5:1 only on the page's own surfaces.
  test.use({ deviceScaleFactor: 1.75 });
  for (const tone of ["accent", "neutral", "danger", "success"]) {
    for (const mode of MODES) {
      test(`a glass solid button of the ${tone} tone has its words selected as the page's are, ${mode}`, async ({ page }) => {
        const name = `the glass ${tone} button`;
        const { rest, chosen, accent, fg } = await heldIn(page, {
          path: PAGE.button,
          find: `.nd-button[data-nd-variant="solid"][data-nd-glass="true"][data-nd-tone="${tone}"]`,
          words: ".nd-button-label",
          mode,
        });
        const wash = laid(accent, rest.ground, SHARE.rest).map(Math.round);
        expect(apart(chosen.ground, wash), `${name} is selected in ${chosen.ground}, not the wash ${wash}`).toBeLessThanOrEqual(
          2 * ROUNDING,
        );
        expect(apart(chosen.ink, fg), `${name}'s words are ${chosen.ink}, not the page's ink ${fg}`).toBeLessThanOrEqual(2 * ROUNDING);
        expect(contrast(chosen.ink, chosen.ground), `${name}'s words read so on the selection`).toBeGreaterThanOrEqual(FLOOR);
      });
    }
  }
});

// --- A reader who asks for more contrast -----------------------------------------

test.describe("where a reader asks for more contrast", () => {
  // Asked of the page and not of the context: `test.use` does not carry it.
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
  });

  test("a selection of words is a heavier wash, still under the page's ink, in every palette, mode and surface", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await sweepWords(page, SHARE.more);
  });

  for (const mode of MODES) {
    test(`a selection of prose is a heavier wash, ${mode}`, async ({ page }) => {
      const seen = await wordsOf(page, TARGETS[0], mode, 1);
      expect(judgeWords("prose", seen, SHARE.more, mode)).toEqual([]);
      // AND IT STANDS FURTHER OUT than the wash at rest would.
      const rest = laid(seen.accent, seen.rest.ground, SHARE.rest);
      expect(contrast(seen.chosen.ground, seen.rest.ground)).toBeGreaterThan(contrast(rest, seen.rest.ground));
    });
  }

  test("a day chosen in a date picker names its own ink with its own wash, in a box a page draws a selection of its own on", async ({
    page,
  }) => {
    // BOTH OR NEITHER. A page's selection on a box is carried down in this
    // engine to whatever no rule matches, and a colour a rule leaves out is
    // still the page's: the page's ink on this wash is one nobody solved.
    await page.goto(url(PAGE.datePicker));
    const [day, words] = await page.evaluate(() => {
      const sheet = document.createElement("style");
      sheet.textContent = ".nd-probe-own::selection { background-color: var(--nc-color-danger); color: var(--nc-color-on-danger); }";
      document.head.append(sheet);
      const cell = document.querySelector('.nd-date-picker-cell[data-nd-in-range="between"]');
      cell.closest(".nd-date-picker").classList.add("nd-probe-own");
      const plain = document.querySelector(".nd-date-picker-cell:not([data-nd-in-range])");
      // Each colour painted, and read as the levels it is painted in.
      const canvas = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
      const painted = (style) => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = style.getPropertyValue("color");
        canvas.fillRect(0, 0, 1, 1);
        return [...canvas.getImageData(0, 0, 1, 1).data];
      };
      const ink = painted(getComputedStyle(cell));
      return [cell, plain].map((one) => ({ ink, own: painted(getComputedStyle(one, "::selection")) }));
    });
    expect(words.own, "the page's selection reaches no day, so this asks nothing").not.toEqual(words.ink);
    expect(day.own, "the chosen day's ink").toEqual(day.ink);
  });

  test.describe("on a solid fill", () => {
    fillTests();
  });
});

// --- Forced colours -------------------------------------------------------------

/** Takes every rule of a selection off the page's sheets, as 0.4.3's had none, and says how many it took. */
async function takeRules(page) {
  const removed = await page.evaluate(() => {
    let count = 0;
    const strip = (rules) => {
      for (let at = rules.length - 1; at >= 0; at -= 1) {
        const rule = rules[at];
        if (rule.selectorText?.includes("::selection")) {
          rule.parentRule ? rule.parentRule.deleteRule(at) : rule.parentStyleSheet.deleteRule(at);
          count += 1;
        } else if (rule.cssRules) {
          strip(rule.cssRules);
        }
      }
    };
    for (const sheet of document.styleSheets) strip(sheet.cssRules);
    return count;
  });
  await frames(page);
  return removed;
}

test("under forced colours a selection is the system's, as if the sheets said nothing of it", async ({ page }) => {
  // The engine forces a selection's colours as it forces every other, so the
  // system's highlight is drawn whatever a sheet says. Held so: a rule a sheet
  // writes under forced colours, or one that takes a box out of them, is a
  // selection drawn in a colour the reader's system did not choose.
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(url(PAGE.button));
  await forceColours(page);
  await showParts(page);
  const main = page.locator("main");
  const shot = () => page.screenshot({ animations: "disabled" });
  const before = await shot();
  await select(page, main);
  const system = await shot();
  const removed = await takeRules(page);
  const without = await shot();
  expect(removed, "no rule of a selection was found to take away").toBeGreaterThan(9);
  expect(await differing(page, before, system), "nothing on the page was selected").toBeGreaterThan(0);
  expect(await differing(page, system, without), "the sheets' selection shows through forced colours").toBe(0);
});

// --- What a selection costs ------------------------------------------------------

test("every rule of a selection names its box outside `:is()` and `:where()`, so an engine passes it by elsewhere", () => {
  // CHROMIUM WORKS OUT A SELECTION'S COLOURS FOR EVERY ELEMENT IT RESTYLES,
  // selected or not, and passes a rule by on an element outside its box at
  // once only where the selector itself names the box: inside `:is()` every
  // rule is matched in full against every element. Written as
  // `:is(BOX, BOX *)::selection`, the fills' twenty rules took the walk of
  // focus over the Lineage page in `focus.spec.js` from 10 to 12 seconds to 21
  // and 22, against a budget of 30, where a list of selectors takes it to 12
  // to 16. A clock on a loaded machine is too loud to be a test, so the form
  // is what is held here, on the sheet the site serves.
  const sheet = readFileSync(new URL("../../docs-site/dist/components.css", import.meta.url), "utf8").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
  const preludes = [...sheet.matchAll(/([^{};]*)\{/g)]
    .map(([, prelude]) => prelude.trim())
    .filter((prelude) => prelude.includes("::selection"));
  expect(preludes.length, "no rule of a selection was found").toBeGreaterThan(9);
  expect(preludes.filter((prelude) => /:(?:is|where)\(/.test(prelude))).toEqual([]);
});

// --- Which engine is given a wash, and on every element ------------------------

/** What an engine answers that reads the mix a selection is drawn with. */
const MIXES = "(color: color-mix(in oklab, red, red))";

/** What an engine answers that carries a selection down: Chromium's `:host-context()`, and a selector it parses from 135. */
const CARRIES = "selector(:host-context(*)) and selector(::scroll-marker)";

/** Every rule of a selection on the sheet the site serves, with the `@supports` conditions it is inside. */
function selectionRules() {
  const sheet = readFileSync(new URL("../../docs-site/dist/components.css", import.meta.url), "utf8").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
  const rules = [];
  const open = [];
  let from = 0;
  for (const match of sheet.matchAll(/[{}]/g)) {
    const text = sheet.slice(from, match.index);
    from = match.index + 1;
    if (match[0] === "{") {
      open.push(text.trim());
      continue;
    }
    const prelude = open.pop() ?? "";
    if (prelude.includes("::selection")) {
      const conditions = open
        .filter((outer) => outer.startsWith("@supports"))
        .map((outer) => outer.replace(/^@supports\s+/, "").replace(/\s+/g, " "));
      rules.push({ prelude, body: text, conditions });
    }
  }
  return rules;
}

test("every rule of a selection stands where the engine reads the mix it is drawn with", async ({ page }) => {
  // CHROMIUM BEFORE 111, SAFARI BEFORE 16.2 AND FIREFOX BEFORE 113 READ NO
  // `color-mix()`. Each keeps one that holds a `var()` as it reads the sheet
  // and finds no colour in it as it draws, and a rule that matches takes the
  // engine's own highlight away, whichever of the two properties it names: so
  // no rule of a selection may reach one, a rule that gives its ink alone
  // among them.
  const rules = selectionRules();
  expect(rules.length, "no rule of a selection was found").toBeGreaterThan(9);
  expect(rules.filter(({ conditions }) => !conditions.includes(MIXES)).map(({ prelude }) => prelude)).toEqual([]);
  expect(await page.evaluate((condition) => CSS.supports(condition), MIXES), "this Chromium reads the mix").toBe(true);
});

test("in an engine that reads no `color-mix()` a selection is the engine's own, as in 0.4.3", async ({ page }) => {
  // THE FUNCTION UNDER A NAME NO ENGINE HAS, in every sheet, which is how an
  // older engine reads it: kept where it holds a `var()`, no colour as it is
  // drawn, and no to the sheet's question. The other question is answered no
  // too, as every engine that old answers it. Held against the page with every
  // rule of a selection taken off it, as 0.4.3's sheets had none: a rule that
  // is read there leaves the selected words with no ground at all.
  let mixed = 0;
  await page.route(
    (at) => at.pathname.endsWith(".css"),
    async (route) => {
      const response = await route.fetch();
      const sheet = await response.text();
      const read = sheet.replaceAll("color-mix(", "nd-none(").replaceAll("selector(::scroll-marker)", "selector(::nd-none)");
      if (read !== sheet) mixed += 1;
      await route.fulfill({ response, body: read });
    },
  );
  await page.goto(url(PAGE.button));
  await showParts(page);
  // An edit of the sheet the rules are in, as taking them off is one: after the
  // first of a page Chromium drew one row of a button's words a level apart,
  // whatever the edit changed.
  await page.evaluate(() => {
    const sheet = [...document.styleSheets].find((one) => one.href?.endsWith("/components.css"));
    sheet.deleteRule(sheet.insertRule(".nd-none {}", sheet.cssRules.length));
  });
  const shot = () => page.screenshot({ animations: "disabled" });
  const before = await shot();
  await select(page, page.locator("main"));
  const selected = await shot();
  await takeRules(page);
  const without = await shot();
  expect(mixed, "no sheet of the page mixes a colour, so this asks nothing").toBeGreaterThan(0);
  expect(await differing(page, before, selected), "nothing on the page was selected").toBeGreaterThan(0);
  expect(await differing(page, selected, without), "the sheets' selection is drawn in an engine that cannot mix it").toBe(0);
});

test("only an engine that carries no selection down is given a wash on every element", async ({ page }) => {
  // CHROMIUM UP TO 133 HAS `:host-context()` AND CARRIES NOTHING DOWN, so
  // asked of `:host-context()` alone, whether to write the wash would leave
  // every word there in the engine's own colours. This suite runs one
  // Chromium, past 134, so the condition is held on the sheet the site serves:
  // the wash on every element is written under the exact negation of the
  // selector Chromium parses only from the release after the one that began
  // carrying a selection down, as well as of `:host-context()`. And this
  // Chromium answers the two, so what `a page's own selection` holds below is
  // held with no rule on every element.
  //
  // AND NO RULE TAKES ITS PARENT'S, `inherit`. Where an engine carries a
  // selection down that is what no rule at all takes, but a page's selection in
  // a layer named before the system's loses to it; and where none is carried it
  // is the element's own ground, transparent on a paragraph, which Chromium
  // before 134 draws as no selection at all.
  const rules = selectionRules();
  expect(rules.filter(({ body }) => /:\s*inherit\b/.test(body)).map(({ prelude }) => prelude), "told to take its parent's selection").toEqual([]);
  const everywhere = rules.filter(({ prelude }) => prelude.split(",").some((one) => /^\*?::selection$/.test(one.trim())));
  expect(
    everywhere.map(({ prelude, conditions, body }) => ({ prelude, conditions, wash: /color-mix\(/.test(body) })),
    "the wash on every element, under the negation of what an engine answers that carries a selection down",
  ).toEqual([{ prelude: "::selection", conditions: [MIXES, `not (${CARRIES})`], wash: true }]);
  expect(await page.evaluate((condition) => CSS.supports(condition), CARRIES), "this Chromium carries a selection down").toBe(true);
});

// --- A page's own selection -------------------------------------------------------

/**
 * A page's own selection, a translucent danger, and where the page writes it:
 * outside any layer, in a layer named after the system's sheets, or in one
 * named before them, as an entry sheet that names its layers first does, which
 * loses to a rule of the system's and is drawn wherever it has none: on every
 * word but a solid fill's, where an engine carries a selection down, as 0.4.3
 * drew it, and on none where every word has the system's wash.
 */
const OWN = "::selection { background-color: color-mix(in oklab, var(--nc-color-danger) 40%, transparent); color: var(--nc-color-danger); }";

for (const [where, sheet, first, on, carries = true] of [
  ["outside any layer", OWN, null, { words: true, fill: true }],
  ["in a layer named after the system's sheets", `@layer page { ${OWN} }`, null, { words: true, fill: true }],
  ["in a layer named before the system's sheets", `@layer page { ${OWN} }`, "@layer page;", { words: true, fill: false }],
  ["in a layer named before the system's sheets, in an engine that carries no selection down,", `@layer page { ${OWN} }`, "@layer page;", { words: false, fill: false }, false],
]) {
  const drawn = on.words && on.fill ? "words and on a fill" : on.words ? "words and not on a fill" : "neither words nor a fill";
  test(`a page's own selection ${where} is drawn on ${drawn}`, async ({ page }) => {
    if (!carries) await carriesNoneDown(page);
    await page.goto(url(PAGE.button));
    await showParts(page);
    const boxes = await page.evaluate(
      ([rule, named]) => {
        if (named) {
          const ahead = document.createElement("style");
          ahead.textContent = named;
          document.head.prepend(ahead);
        }
        const own = document.createElement("style");
        own.textContent = rule;
        document.head.append(own);
        const words = document.querySelector('main .nd-example-note');
        const button = document.querySelector('main .nd-button[data-nd-variant="solid"][data-nd-tone="accent"]');
        const scope = document.createElement("div");
        scope.className = "nd-probe-board";
        scope.style.setProperty("padding", "var(--noctua-space-8)");
        for (const colour of ["accent", "danger", "fg"]) {
          const mark = document.createElement("i");
          mark.setAttribute("data-colour", colour);
          mark.style.setProperty("display", "inline-block");
          mark.style.setProperty("inline-size", "var(--noctua-space-8)");
          mark.style.setProperty("block-size", "var(--noctua-space-8)");
          mark.style.setProperty("background-color", `var(--nc-color-${colour})`);
          scope.append(mark);
        }
        scope.append(words.cloneNode(true), button.cloneNode(true));
        document.body.replaceChildren(scope);
        const run = (element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const widest = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
          return [widest.left + 1, widest.top + 1, widest.right - 1, widest.bottom - 1];
        };
        const swatch = (colour) => {
          const box = scope.querySelector(`[data-colour="${colour}"]`).getBoundingClientRect();
          return [box.left + 2, box.top + 2, box.right - 2, box.bottom - 2];
        };
        return [
          run(scope.querySelector(".nd-example-note")),
          run(scope.querySelector(".nd-button-label")),
          swatch("accent"),
          swatch("danger"),
          swatch("fg"),
        ];
      },
      [sheet, first],
    );
    await page.evaluate(() => document.fonts.ready);
    const [words, fill, accent, danger, fg] = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
    await select(page, page.locator(".nd-probe-board"));
    const [wordsChosen, fillChosen] = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
    const wordsExpected = on.words
      ? laid(danger.ground, words.ground, 0.4)
      : laid(accent.ground, words.ground, SHARE.rest);
    const fillExpected = on.fill
      ? laid(danger.ground, fill.ground, 0.4)
      : laid(fg.ground, fill.ground, SHARE.rest);
    expect(apart(wordsChosen.ground, wordsExpected.map(Math.round)), `the words are selected in ${wordsChosen.ground}`).toBeLessThanOrEqual(
      ROUNDING,
    );
    expect(
      apart(fillChosen.ground, fillExpected.map(Math.round)),
      `the fill is selected in ${fillChosen.ground}`,
    ).toBeLessThanOrEqual(ROUNDING);
    // A page's rule sets the ink too, and where it is drawn it is the ink.
    expect(apart(fillChosen.ink, on.fill ? danger.ground : fill.ink), `the fill's words are ${fillChosen.ink}`).toBeLessThanOrEqual(2);
    expect(apart(wordsChosen.ink, on.words ? danger.ground : fg.ground), `the words are ${wordsChosen.ink}`).toBeLessThanOrEqual(2);
  });
}

/**
 * A page's own selection written on its root, and which element of the page
 * names its palette, the root or the body, as the READMEs' own page has it.
 * Carried down, it reaches the words where no rule of the system's stands
 * between, and what the page adds to have it reach them is what the READMEs
 * say: what the root holds, `:root ::selection`.
 */
for (const [name, selector, first, names, drawn] of [
  ["on the root alone is drawn on the words, where the root names the palette", ":root::selection", false, "root", true],
  ["on the root alone stops at a body that names the palette", ":root::selection", false, "body", false],
  ["on the root and on what it holds is drawn on the words, where the body names the palette", ":root::selection, :root ::selection", false, "body", true],
  ["on the root alone, in a layer named before the system's sheets, is drawn on no word", "html::selection", true, "root", false],
  ["on the root and on what it holds, in a layer named before the system's sheets, is drawn on the words", ":root::selection, :root ::selection", true, "body", true],
]) {
  test(`a page's own selection ${name}`, async ({ page }) => {
    await page.goto(url(PAGE.intro));
    const boxes = await page.evaluate(
      ([selector, first, names]) => {
        const rule = `${selector} { background-color: color-mix(in oklab, var(--nc-gray-10) 40%, transparent); color: var(--nc-gray-1); }`;
        const own = document.createElement("style");
        // In colours of the neutral ramp, which resolve on a root that names
        // no palette too.
        own.textContent = first ? `@layer page { ${rule} }` : rule;
        document.head.append(own);
        const root = document.documentElement;
        if (first) {
          const ahead = document.createElement("style");
          ahead.textContent = "@layer page;";
          document.head.prepend(ahead);
        }
        if (names === "body") for (const one of ["data-palette", "data-theme"]) {
          document.body.setAttribute(one, root.getAttribute(one));
          root.removeAttribute(one);
        }
        const board = document.createElement("div");
        board.className = "nd-probe-board";
        const words = document.createElement("p");
        words.className = "nd-paragraph";
        words.append("Words of the page, ");
        words.append(Object.assign(document.createElement("b"), { textContent: "and bold words" }));
        const marks = ["--nc-gray-10", "--nc-color-accent"].map((colour) => {
          const mark = document.createElement("i");
          mark.style.setProperty("display", "inline-block");
          mark.style.setProperty("inline-size", "var(--noctua-space-8)");
          mark.style.setProperty("block-size", "var(--noctua-space-8)");
          mark.style.setProperty("background-color", `var(${colour})`);
          return mark;
        });
        board.append(...marks, words);
        document.body.replaceChildren(board);
        const box = (one, by) => {
          const { left, top, right, bottom } = one;
          return [left + by, top + by, right - by, bottom - by];
        };
        return [...words.childNodes].map((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return box(range.getClientRects()[0], 1);
        }).concat(marks.map((mark) => box(mark.getBoundingClientRect(), 2)));
      },
      [selector, first, names],
    );
    await page.evaluate(() => document.fonts.ready);
    const rest = await decoded(page, await page.screenshot(), boxes, 1);
    await select(page, page.locator(".nd-probe-board"));
    const chosen = await decoded(page, await page.screenshot(), boxes, 1);
    const wash = drawn ? laid(rest[2].ground, rest[0].ground, 0.4) : laid(rest[3].ground, rest[0].ground, SHARE.rest);
    for (const at of [0, 1]) {
      expect(apart(chosen[at].ground, wash.map(Math.round)), `selected ${chosen[at].ground}, not ${wash.map(Math.round)}`).toBeLessThanOrEqual(ROUNDING);
    }
  });
}

// EVERY SHEET THAT DRAWS A FILL PUTS ITS RULE IN THE LAYER, each by itself:
// one written outside it beats a page's own selection, which names no box.
for (const name of [
  "a solid tag",
  "a badge",
  "a solid AI label",
  "an alert line",
  "a select's active option",
  "a tag picker's chosen option",
  "a date field's active option",
  "a log's resume control",
]) {
  test(`a page's own selection outside any layer is drawn on ${name}`, async ({ page }) => {
    const site = SITES.find((one) => one.name === name);
    await page.addInitScript((rule) => {
      document.addEventListener("DOMContentLoaded", () => {
        const own = document.createElement("style");
        own.textContent = rule;
        document.head.append(own);
      });
    }, OWN);
    await page.goto(url(site.path));
    await showParts(page);
    const [run] = await board(page, site, [{ mode: "light", set: site.across && { "data-nd-tone": "danger" } }]);
    const mark = await page.evaluate(() => {
      const one = document.createElement("i");
      one.style.setProperty("inline-size", "var(--noctua-space-8)");
      one.style.setProperty("block-size", "var(--noctua-space-8)");
      one.style.setProperty("background-color", "var(--nc-color-danger)");
      document.querySelector(".nd-probe-board > [data-theme]").after(one);
      const { left, top, right, bottom } = one.getBoundingClientRect();
      return [left + 2, top + 2, right - 2, bottom - 2];
    });
    await page.evaluate(() => document.fonts.ready);
    const [rest, danger] = await decoded(page, await page.screenshot({ fullPage: true }), [run, mark], 1);
    await select(page, page.locator(".nd-probe-board"));
    const [chosen] = await decoded(page, await page.screenshot({ fullPage: true }), [run], 1);
    const expected = laid(danger.ground, rest.ground, 0.4).map(Math.round);
    expect(apart(chosen.ground, expected), `${name} is selected in ${chosen.ground}, not the page's ${expected}`).toBeLessThanOrEqual(ROUNDING);
  });
}

/**
 * A page's own selection, a translucent danger, written on a box alone, or on
 * the box and on what it holds, which is the rule the READMEs give a page.
 */
const ON_A_BOX = "background-color: color-mix(in oklab, var(--nc-color-danger) 40%, transparent); color: var(--nc-color-fg);";

for (const [rule, holds] of [
  [".nd-probe-own::selection", false],
  [".nd-probe-own::selection, .nd-probe-own ::selection", true],
]) {
  const name = holds
    ? "a page's own selection on a box and on what it holds reaches every part the box holds, a solid fill's words too"
    : "a page's own selection on a box reaches everything the box holds, as in 0.4.3, a note, a soft tag's note, an AI label and the one a glass button of a tone holds too, but for a solid fill, which draws its own";
  test(name, async ({ page }) => {
    // CHROMIUM CARRIES A BOX'S SELECTION TO WHAT IT HOLDS. A box's
    // `::selection` is inherited by every element inside it that no rule of
    // its own matches, so a page of 0.4.3 that wrote its selection once, on a
    // box, had it drawn over the box's own words and over every paragraph and
    // bold word it held. A rule of this system's that matched every element
    // was one of their own: inside the box they were drawn in the system's
    // wash, and only the box's own words in the page's colours. So in an
    // engine that carries a selection down, the system writes its wash where
    // a page's colours change and nothing on any other element, and the page's
    // box keeps reaching what it holds.
    //
    // BUT FOR WHAT DRAWS ITS OWN. The words of a solid fill are drawn in the
    // fill's own ink, and a rule that matches the fill beats what it would
    // inherit, so there the page's box is not carried down: the fill keeps the
    // system's selection. A page of 0.4.3 had its own drawn there too, and
    // has it again by naming what the box holds, `.x ::selection`, as the
    // READMEs say; outside a layer it beats every rule of the system's.
    //
    // A NOTE AND AN AI LABEL ARE NO FILL. Drawn on the page's ground, an
    // Info's note and the AI label a component holds take the page's box, as
    // in 0.4.3. A rule of the system's on every note and every AI slot, which
    // only those a fill holds need, gave them its wash and kept the page's
    // selection from them. So does the note a soft tag's AI mark opens: only
    // a solid or a pressed tag is a fill, and a rule on the note of every
    // tag drew a soft one's in the wash, 62 levels from the page's colour in
    // Chromium 151.
    await page.goto(url(PAGE.button));
    await showParts(page);
    const tag = await borrowed(page, PAGE.tag, '.nd-tag[data-nd-variant="solid"][data-nd-tone="accent"]:not(:has(.nd-tag-ai, .nd-tag-remove))');
    const slot = await borrowed(page, PAGE.button, ".nd-button .nd-ai-slot");
    const soft = await borrowed(page, PAGE.tag, '.nd-tag[data-nd-variant="soft"]:has(> .nd-tag-ai .nd-note)');
    const boxes = await page.evaluate(
      ([selector, markup, held, softly]) => {
        const own = document.createElement("style");
        own.textContent = selector;
        document.head.append(own);
        const board = document.createElement("div");
        board.className = "nd-probe-board";
        board.style.setProperty("padding", "var(--noctua-space-8)");
        const marks = [];
        for (const colour of ["danger", "fg"]) {
          const mark = document.createElement("i");
          mark.style.setProperty("display", "inline-block");
          mark.style.setProperty("inline-size", "var(--noctua-space-8)");
          mark.style.setProperty("block-size", "var(--noctua-space-8)");
          mark.style.setProperty("background-color", `var(--nc-color-${colour})`);
          marks.push(mark);
        }
        const box = document.createElement("div");
        box.className = "nd-probe-own";
        box.style.setProperty("font-size", "var(--noctua-size-h3)");
        box.append("Words the box holds itself, written straight in it.");
        const paragraph = document.createElement("p");
        paragraph.className = "nd-paragraph";
        paragraph.append("Words of a paragraph inside the box, ");
        const bold = document.createElement("b");
        bold.textContent = "and bold words in it";
        paragraph.append(bold, ".");
        const button = document
          .querySelector('main .nd-button[data-nd-variant="solid"][data-nd-tone="accent"]:not(:has(.nd-ai-slot))')
          .cloneNode(true);
        const parts = document.createElement("p");
        parts.append(button, " ");
        parts.insertAdjacentHTML("beforeend", markup);
        // A note of the page's, an Info's, standing in the flow.
        const note = document.createElement("span");
        note.className = "nd-note nd-info-note";
        note.style.setProperty("position", "static");
        const body = document.createElement("span");
        body.className = "nd-note-body";
        body.textContent = "Words of a note inside the box.";
        note.append(body);
        // And the AI label a component holds, out of any fill.
        const labelled = document.createElement("p");
        labelled.className = "nd-paragraph";
        labelled.append("Words an AI label marks ");
        labelled.insertAdjacentHTML("beforeend", held);
        // And the note a soft tag's AI mark opens, open and in the flow.
        const tagged = document.createElement("p");
        tagged.insertAdjacentHTML("beforeend", softly);
        const opened = tagged.querySelector(".nd-tag-ai .nd-note");
        opened.removeAttribute("hidden");
        opened.style.setProperty("position", "static");
        // And the AI label a glass solid button of a tone holds, which is no fill.
        const glass = document.querySelector('main .nd-button[data-nd-variant="solid"]:has(.nd-ai-slot)').cloneNode(true);
        glass.setAttribute("data-nd-glass", "true");
        glass.setAttribute("data-nd-tone", "accent");
        box.append(paragraph, parts, note, labelled, tagged, glass);
        board.append(...marks, box);
        document.body.replaceChildren(board);
        const run = (node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          const widest = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
          return [widest.left + 1, widest.top + 1, widest.right - 1, widest.bottom - 1];
        };
        const swatch = (mark) => {
          const edge = mark.getBoundingClientRect();
          return [edge.left + 2, edge.top + 2, edge.right - 2, edge.bottom - 2];
        };
        return [
          run(box.firstChild),
          run(paragraph.firstChild),
          run(bold),
          run(button.querySelector(".nd-button-label")),
          run(parts.querySelector(".nd-tag-label")),
          run(body),
          run(labelled.querySelector(".nd-ai-slot .nd-ai-label-mark")),
          run(opened.querySelector(".nd-note-body")),
          run(glass.querySelector(".nd-ai-label-mark")),
          ...marks.map(swatch),
        ];
      },
      [`${rule} { ${ON_A_BOX} }`, tag, slot, soft],
    );
    await page.evaluate(() => document.fonts.ready);
    const rest = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
    await select(page, page.locator(".nd-probe-own"));
    const chosen = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
    const [danger, fg] = [rest[9].ground, rest[10].ground];
    const words = [
      [0, "the box's own words"],
      [1, "the words of a paragraph it holds"],
      [2, "the bold words in that paragraph"],
      [5, "the note's words"],
      [6, "the AI label's words"],
      [7, "the words of the note a soft tag's AI mark opens"],
      [8, "the words of the AI label a glass button of a tone holds"],
      ...(holds ? [[3, "the solid button's words"], [4, "the solid tag's words"]] : []),
    ];
    for (const [at, name] of words) {
      const expected = laid(danger, rest[at].ground, 0.4).map(Math.round);
      expect(apart(chosen[at].ground, expected), `${name} are selected in ${chosen[at].ground}, not the page's ${expected}`).toBeLessThanOrEqual(
        ROUNDING,
      );
    }
    for (const [at, name] of [
      [3, "the solid button's words"],
      [4, "the solid tag's words"],
    ]) {
      if (holds) {
        // The page's rule names the page's ink, and on the fill that is its ink.
        expect(apart(chosen[at].ink, fg), `${name} are ${chosen[at].ink}, not the page's ink ${fg}`).toBeLessThanOrEqual(2);
      } else {
        const expected = laid(fg, rest[at].ground, SHARE.rest).map(Math.round);
        expect(
          apart(chosen[at].ground, expected),
          `${name} are selected in ${chosen[at].ground}, not the fill's own selection ${expected}`,
        ).toBeLessThanOrEqual(ROUNDING);
        expect(apart(chosen[at].ink, rest[at].ink), `${name} are ${chosen[at].ink}, not the fill's ink ${rest[at].ink}`).toBeLessThanOrEqual(2);
      }
    }
  });
}

test("a page's own selection on a box reaches a scope there that names neither its palette nor its mode, as in 0.4.3", async ({
  page,
}) => {
  // A SCOPE'S COLOURS ARE ITS OWN WHERE IT NAMES THEM. `data-noctua-scope`
  // alone resolves the semantic contract again at its element, against the
  // palette and the mode it inherits, so its colours are its parent's, and
  // so is its selection: a page's selection on a box reaches it, as in 0.4.3.
  // A scope that names its palette or its mode, as every `ThemeScope` does,
  // draws its own wash (the tests above).
  await page.goto(url(PAGE.button));
  await showParts(page);
  const boxes = await page.evaluate((rule) => {
    const own = document.createElement("style");
    own.textContent = rule;
    document.head.append(own);
    const board = document.createElement("div");
    board.className = "nd-probe-board";
    board.style.setProperty("padding", "var(--noctua-space-8)");
    const mark = document.createElement("i");
    mark.style.setProperty("display", "inline-block");
    mark.style.setProperty("inline-size", "var(--noctua-space-8)");
    mark.style.setProperty("block-size", "var(--noctua-space-8)");
    mark.style.setProperty("background-color", "var(--nc-color-danger)");
    const box = document.createElement("div");
    box.className = "nd-probe-own";
    box.style.setProperty("font-size", "var(--noctua-size-h3)");
    const scope = document.createElement("p");
    scope.setAttribute("data-noctua-scope", "");
    scope.textContent = "Words of a scope that names neither its palette nor its mode.";
    box.append(scope);
    board.append(mark, box);
    document.body.replaceChildren(board);
    const range = document.createRange();
    range.selectNodeContents(scope);
    const widest = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
    const swatch = mark.getBoundingClientRect();
    return [
      [widest.left + 1, widest.top + 1, widest.right - 1, widest.bottom - 1],
      [swatch.left + 2, swatch.top + 2, swatch.right - 2, swatch.bottom - 2],
    ];
  }, `.nd-probe-own::selection { ${ON_A_BOX} }`);
  await page.evaluate(() => document.fonts.ready);
  const rest = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
  await select(page, page.locator(".nd-probe-own"));
  const [chosen] = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
  const expected = laid(rest[1].ground, rest[0].ground, 0.4).map(Math.round);
  expect(apart(chosen.ground, expected), `the scope's words are selected in ${chosen.ground}, not the page's ${expected}`).toBeLessThanOrEqual(
    ROUNDING,
  );
});

test("a page's own selection that names its background alone draws a link and muted words in the page's ink", async ({
  page,
}) => {
  // THE SYSTEM NAMES BOTH, AND THE CASCADE TAKES EACH ON ITS OWN. A page's
  // rule that names only a background wins the background, and the words
  // under it take the system's `color`, the page's ink, where 0.4.3, which
  // named none, left a link and a muted word in their own colours (README.md,
  // "A selection is drawn in the palette").
  await page.goto(url(PAGE.button));
  await showParts(page);
  const boxes = await page.evaluate(() => {
    const own = document.createElement("style");
    own.textContent =
      ".nd-probe-own::selection, .nd-probe-own *::selection { background-color: color-mix(in oklab, var(--nc-color-danger) 40%, transparent); }";
    document.head.append(own);
    const board = document.createElement("div");
    board.className = "nd-probe-board";
    board.style.setProperty("padding", "var(--noctua-space-8)");
    const mark = document.createElement("i");
    mark.style.setProperty("display", "inline-block");
    mark.style.setProperty("inline-size", "var(--noctua-space-8)");
    mark.style.setProperty("block-size", "var(--noctua-space-8)");
    mark.style.setProperty("background-color", "var(--nc-color-fg)");
    const box = document.createElement("p");
    box.className = "nd-probe-own";
    box.style.setProperty("font-size", "var(--noctua-size-h3)");
    const link = document.createElement("a");
    link.href = "#";
    link.textContent = "a link the box holds";
    const muted = document.createElement("span");
    muted.style.setProperty("color", "var(--nc-color-fg-muted)");
    muted.textContent = "muted words in it";
    box.append(link, " and ", muted);
    board.append(mark, box);
    document.body.replaceChildren(board);
    const run = (node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const widest = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
      return [widest.left + 1, widest.top + 1, widest.right - 1, widest.bottom - 1];
    };
    const swatch = mark.getBoundingClientRect();
    return [run(link), run(muted), [swatch.left + 2, swatch.top + 2, swatch.right - 2, swatch.bottom - 2]];
  });
  await page.evaluate(() => document.fonts.ready);
  const rest = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
  await select(page, page.locator(".nd-probe-own"));
  const chosen = await decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
  const ink = rest[2].ground;
  for (const [at, [name, is]] of [
    ["the link", "is"],
    ["the muted words", "are"],
  ].entries()) {
    expect(apart(rest[at].ink, ink), `${name} ${is} ${rest[at].ink} at rest, the page's ink ${ink}`).toBeGreaterThan(40);
    expect(apart(chosen[at].ink, ink), `${name} ${is} selected in ${chosen[at].ink}, not the page's ink ${ink}`).toBeLessThanOrEqual(
      ROUNDING,
    );
  }
});

for (const mode of MODES) {
  test(`a part a page draws on a ground of its own has its selected words in the page's ink until it names its own selection, ${mode}`, async ({
    page,
  }) => {
    // THE SYSTEM CANNOT TELL A GROUND IT DID NOT DRAW. A part of the page on a
    // ground of its own, as a code theme's dark block on a light page, named
    // no selection in 0.4.3 and had the engine's own colours there, its blue
    // and its white. The system's wash is laid over whatever ground it falls
    // on, under the page's ink, so the part's selected words are the page's
    // ink on the wash over its ground (README.md, "A selection is drawn in the
    // palette"). A rule of the part's own that names both, on the part and on
    // what it holds, draws its words in its ink again.
    await page.goto(url(PAGE.button));
    await showParts(page);
    const boxes = await page.evaluate((mode) => {
      document.documentElement.setAttribute("data-theme", mode);
      const board = document.createElement("div");
      board.style.setProperty("padding", "var(--noctua-space-8)");
      const mark = document.createElement("i");
      mark.style.setProperty("display", "inline-block");
      mark.style.setProperty("inline-size", "var(--noctua-space-8)");
      mark.style.setProperty("block-size", "var(--noctua-space-8)");
      mark.style.setProperty("background-color", "var(--nc-color-fg)");
      // Its ground and its ink the page's turned about, so neither is the
      // ground the system drew under the page.
      const part = document.createElement("pre");
      part.className = "nd-probe-part";
      part.style.setProperty("padding", "var(--noctua-space-6)");
      part.style.setProperty("font-size", "var(--noctua-size-h3)");
      part.style.setProperty("background-color", "var(--nc-color-fg)");
      part.style.setProperty("color", "var(--nc-color-surface)");
      const words = document.createElement("span");
      words.textContent = "const shown = theme.dark;";
      part.append(words);
      board.append(mark, part);
      document.body.replaceChildren(board);
      const range = document.createRange();
      range.selectNodeContents(words);
      const run = [...range.getClientRects()].sort((a, b) => b.width - a.width)[0];
      const swatch = mark.getBoundingClientRect();
      return [
        [run.left + 1, run.top + 1, run.right - 1, run.bottom - 1],
        [swatch.left + 2, swatch.top + 2, swatch.right - 2, swatch.bottom - 2],
      ];
    }, mode);
    await page.evaluate(() => document.fonts.ready);
    const shot = async () => decoded(page, await page.screenshot({ fullPage: true }), boxes, 1);
    const [rest, swatch] = await shot();
    const ink = swatch.ground;
    expect(apart(rest.ink, ink), `${mode}: the part's ink ${rest.ink} is the page's ${ink}, so this asks nothing`).toBeGreaterThan(40);
    await select(page, page.locator(".nd-probe-part"));
    const [chosen] = await shot();
    expect(
      apart(chosen.ink, ink),
      `${mode}: the part's words selected in ${chosen.ink} on ${chosen.ground}, not the page's ink ${ink} (${contrast(chosen.ink, chosen.ground).toFixed(2)}:1)`,
    ).toBeLessThanOrEqual(ROUNDING);
    await unselect(page);
    // The part's own selection, as the README tells a page to write it.
    await page.evaluate(() => {
      const own = document.createElement("style");
      own.textContent =
        ".nd-probe-part::selection, .nd-probe-part ::selection { color: var(--nc-color-surface); background-color: color-mix(in oklab, var(--nc-color-accent) 40%, transparent); }";
      document.head.append(own);
    });
    await select(page, page.locator(".nd-probe-part"));
    const [owned] = await shot();
    expect(apart(owned.ink, rest.ink), `${mode}: named, the part's words selected in ${owned.ink}, not its ink ${rest.ink}`).toBeLessThanOrEqual(
      ROUNDING,
    );
    expect(contrast(owned.ink, owned.ground), `${mode}: named, the part's words on ${owned.ground}`).toBeGreaterThanOrEqual(FLOOR);
  });
}

// --- 0.4.3, band for band -----------------------------------------------------

/** 0.4.3's bands of the ten sheets that draw a selection now. */
const V043 = released("selection-0.4.3.css");

/** The query a page asks for the sheet with 0.4.3's bands in place of these. */
const AS_IN_043 = "nd-as-in-0.4.3";

/** Every page that shows a box a sheet gives a selection's colours to, and the prose. */
const DRAWN = [
  PAGE.prose,
  PAGE.button,
  PAGE.tag,
  PAGE.badge,
  PAGE.aiLabel,
  PAGE.messageBar,
  PAGE.select,
  PAGE.tagPicker,
  PAGE.dateInput,
  PAGE.log,
  PAGE.prompt,
  PAGE.input,
  PAGE.footer,
];

for (const path of DRAWN) {
  for (const mode of MODES) {
    test(`${path} draws as 0.4.3 drew it until something is selected, ${mode}`, async ({ page }) => {
      // A DEFECT FIX, AND ONLY OF A SELECTION. Every page that shows one of the
      // ten sheets' boxes is photographed whole with the sheet the site serves
      // and with 0.4.3's ten bands in place of these, and the two pictures are
      // one, pixel for pixel: what 0.4.4 adds is drawn only in a selection.
      // Then a selection of the page's words differs, which is the fix, and
      // says the swap was made.
      test.setTimeout(120_000);
      const { served, named, released: asIn043 } = servedAndReleased(V043);
      expect(
        [...V043.keys()].every((name) => named.some(([one]) => one === name)),
        "a band of 0.4.3's is not a band the site serves",
      ).toBe(true);
      expect(asIn043, "0.4.3's bands are the bands the site serves, so this asks nothing").not.toBe(served);
      let asked = 0;
      await page.route(
        (at) => at.searchParams.has(AS_IN_043),
        (route) => {
          asked += 1;
          return route.fulfill({ status: 200, contentType: "text/css", body: asIn043 });
        },
      );
      await page.addInitScript(clockStopper);
      await page.goto(url(path));
      await showParts(page);
      await page.evaluate((theme) => document.documentElement.setAttribute("data-theme", theme), mode);
      await page.evaluate(() => document.fonts.ready);
      await stopClock(page);
      const swap = (to) =>
        page.evaluate(async (query) => {
          const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find(
            (one) => new URL(one.href).pathname.endsWith("/components.css"),
          );
          // The sheet the site serves, or the same address asking for 0.4.3's bands.
          const address = new URL(link.href);
          address.search = "";
          if (query) address.searchParams.set(query, "");
          await new Promise((done, fail) => {
            link.addEventListener("load", done, { once: true });
            link.addEventListener("error", () => fail(new Error(`${address} did not load`)), { once: true });
            link.href = address.href;
          });
          const frame = window.__pageClock.real.requestAnimationFrame;
          await new Promise((done) => frame(() => frame(done)));
        }, to);
      const shot = () => page.screenshot({ fullPage: true, animations: "disabled" });
      const now = await shot();
      await swap(AS_IN_043);
      const then = await shot();
      await select(page, page.locator("main"));
      const thenChosen = await shot();
      await unselect(page);
      await swap(null);
      const again = await shot();
      await select(page, page.locator("main"));
      const nowChosen = await shot();
      expect(asked, "the sheet with 0.4.3's bands was never asked for").toBeGreaterThan(0);
      expect(await differing(page, now, again), "the page moved while it was photographed").toBe(0);
      expect(await differing(page, now, then), "a box is drawn otherwise than 0.4.3 drew it, with nothing selected").toBe(0);
      expect(await differing(page, nowChosen, thenChosen), "a selection is drawn as 0.4.3 drew it").toBeGreaterThan(0);
    });
  }
}
