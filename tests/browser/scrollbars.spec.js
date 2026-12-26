// The scrollbars a page or a box asks for.
//
// `dist/theme.css` gives every scroller the engine's own bar, thin and in the
// page's colours, and a page that asks nothing keeps it as 0.4.3 drew it. Two
// asks change that, and a box's own ask wins over its page's:
//
// - `drawn`, on the root as `data-nd-page-scrollbars` or on one scroller as
//   `data-nd-scrollbars`: the bar `theme.css` draws, `--noctua-space-2` wide
//   in the page's pixels. WebKitGTK draws its own bar in the screen's pixels,
//   so beside the page's text it was smaller the larger the zoom: with overlay
//   scrolling off it took 21, 17, 14 and 12 of the page's pixels at 96, 120,
//   144 and 168 dots an inch.
// - `engine`, on one scroller: the thin bar again, under a page that asks for
//   the drawn one.
// - `overlay`, on one scroller: bars `dist/scrollbars.js` draws over what it
//   scrolls, taking none of its room (below).
//
// THE RUNNER HIDES EVERY SCROLLBAR (`--hide-scrollbars`), so each test here
// starts a browser of its own that draws them.
//
// COLOURS ARE READ OFF PIXELS, as everywhere in this suite (`pixels.js`).

import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { PAGE, forceColours, forcesColours, url } from "./pages.js";
import { contrast, pixelAt } from "./pixels.js";

/** Waits for the frames a change asks for to be drawn. */
const frames = (page, count = 2) =>
  page.evaluate(
    (count) =>
      new Promise((done) => {
        const next = (left) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
        next(count);
      }),
    count,
  );

/**
 * Runs `use` with a browser that draws its scrollbars, and closes it. An error
 * no page of it caught fails the test: a bar that measures or moves what is
 * not there throws in a frame or a listener of its own, and draws on.
 */
async function drawing({ playwright, browserName, launchOptions }, use) {
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  const thrown = [];
  const context = browser.newContext.bind(browser);
  browser.newContext = async (...options) => {
    const made = await context(...options);
    made.on("weberror", (error) => thrown.push(String(error.error())));
    return made;
  };
  try {
    const used = await use(browser);
    expect(thrown, "what the pages threw").toEqual([]);
    return used;
  } finally {
    await browser.close();
  }
}

/** A page of the site at a scale, with a drawer's rail on it. */
async function open(browser, { scale = 1, page: path = PAGE.drawer, scheme = "light", contrastMore = false } = {}) {
  const context = await browser.newContext({
    deviceScaleFactor: scale,
    viewport: { width: 1000, height: 700 },
    colorScheme: scheme,
    locale: "en-US",
  });
  const page = await context.newPage();
  if (contrastMore) await page.emulateMedia({ contrast: "more" });
  await page.goto(url(path));
  return { context, page };
}

/**
 * Puts scrollers over the page, each with the attributes it is given, and
 * says of each the room its bars take, the width and the colours its standard
 * properties compute to, and where it is.
 *
 * Each is a box of the surface's colour, standing over the page in a row, a
 * column of content four times its height in it, and, where `wide`, a row of
 * it four times its width as well. The token's own width is measured on a box
 * beside them.
 */
async function scrollers(page, boxes) {
  return page.evaluate((boxes) => {
    for (const old of document.querySelectorAll(".sb-probe")) old.remove();
    const facts = {};
    boxes.forEach(({ id, ask, wide }, index) => {
      const box = document.createElement("div");
      box.className = "sb-probe";
      box.id = id;
      if (ask) box.setAttribute("data-nd-scrollbars", ask);
      Object.assign(box.style, {
        position: "fixed",
        insetBlockStart: "var(--noctua-space-16)",
        insetInlineStart: `calc(var(--noctua-space-8) + ${index} * var(--noctua-space-64))`,
        inlineSize: "var(--noctua-space-48)",
        blockSize: "var(--noctua-space-32)",
        overflow: "auto",
        background: "var(--nc-color-surface)",
        zIndex: "var(--noctua-layer-tooltip)",
      });
      const inside = document.createElement("div");
      inside.style.blockSize = "calc(4 * var(--noctua-space-32))";
      if (wide) inside.style.inlineSize = "calc(4 * var(--noctua-space-48))";
      box.append(inside);
      document.body.append(box);
    });
    const token = document.createElement("div");
    token.style.inlineSize = "var(--noctua-space-2)";
    document.body.append(token);
    const width = token.getBoundingClientRect().width;
    token.remove();
    for (const box of document.querySelectorAll(".sb-probe")) {
      const { left, top, right, bottom } = box.getBoundingClientRect();
      facts[box.id] = {
        across: box.offsetWidth - box.clientWidth,
        down: box.offsetHeight - box.clientHeight,
        width: getComputedStyle(box).scrollbarWidth,
        colour: getComputedStyle(box).scrollbarColor,
        rect: { left, top, right, bottom },
      };
    }
    return { token: width, facts };
  }, boxes);
}

/**
 * The colour of a box's ground, and of the thumb of the bar down its end edge
 * where the box is scrolled to the top: a point half the token in from the
 * edge, near the top.
 */
async function thumbOf(page, scale, { rect }, token) {
  const shot = await still(page);
  const ground = await pixelAt(page, shot, (rect.left + token * 2) * scale, (rect.top + token * 2) * scale);
  const thumb = await pixelAt(page, shot, (rect.right - token / 2) * scale, (rect.top + token * 1.5) * scale);
  return { ground, thumb };
}

/** How far one channel stands above the other two: a hue, read crudely. */
const leads = (rgb, channel) => rgb[channel] - Math.max(...rgb.filter((_, index) => index !== channel));

const RED = 0;
const GREEN = 1;

/**
 * Makes the page predominantly one hue with the colour system's own tokens:
 * its ink and its muted ink from a ramp's text steps, its ground from the same
 * ramp's element step. Where `ink` alone is asked for, the ground is the
 * page's own and the ink is the ramp's solid step, its most saturated, so a
 * thumb drawn from it shows the hue on a ground that has none. No colour is
 * written.
 */
async function paint(page, ramp, { ink = false } = {}) {
  await page.evaluate(
    ({ ramp, ink }) => {
      const root = document.documentElement.style;
      root.setProperty("--nc-color-fg", ink ? `var(--nc-${ramp}-solid)` : `var(--nc-${ramp}-text-strong)`);
      root.setProperty("--nc-color-fg-muted", `var(--nc-${ramp}-text-muted)`);
      if (ink) root.removeProperty("--nc-color-surface");
      else root.setProperty("--nc-color-surface", `var(--nc-${ramp}-bg-element-hover)`);
    },
    { ramp, ink },
  );
}

/** The ramps a page is painted from, and the channel each one's hue leads in. */
const HUES = [
  ["danger", RED],
  ["success", GREEN],
];

for (const scale of [1, 1.25, 1.5, 1.75]) {
  test(`a page that asks for the drawn scrollbar has it at the token's width at a scale of ${scale}, and a box's own ask wins`, async ({ playwright, browserName, launchOptions }) => {
    // THE DRAWN BAR IS THE TOKEN'S WIDTH IN THE PAGE'S PIXELS, so the same at
    // every scale. The engine draws it only where both standard properties
    // are `auto`, which the ask sets on the root and on everything in it: a
    // box inside the page has it, and a component's own `scrollbar-width:
    // none`, the drawer's rail's, still wins. A box that asks for `engine`
    // keeps the thin bar under the page's ask, and a box that asks for
    // `drawn` has the drawn one on a page that asks nothing. A page that asks
    // nothing keeps the thin bar, as 0.4.3 drew it.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { scale });
      const boxes = [
        { id: "plain" },
        { id: "drawn", ask: "drawn" },
        { id: "engine", ask: "engine" },
        { id: "both", wide: true },
      ];
      const rail = () => page.evaluate(() => getComputedStyle(document.querySelector(".nd-drawer-rail")).scrollbarWidth);

      const unasked = await scrollers(page, boxes);
      expect(unasked.facts.plain.width, "asked nothing: the thin bar").toBe("thin");
      expect(unasked.facts.plain.across, "asked nothing: a bar that takes room").toBeGreaterThan(0);
      expect(unasked.facts.engine.width, "asked nothing, a box asks for the engine's: the thin bar").toBe("thin");
      expect(unasked.facts.drawn.width, "asked nothing, a box asks for the drawn one: both auto").toBe("auto");
      expect(unasked.facts.drawn.across, "asked nothing, a box asks for the drawn one: the token's width").toBe(unasked.token);

      await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
      const asked = await scrollers(page, boxes);
      expect(asked.facts.plain.width, "asked: both standard properties auto").toBe("auto");
      expect(asked.facts.plain.across, "asked: the token's width").toBe(asked.token);
      expect(asked.facts.both.across, "asked: the token's width down the box").toBe(asked.token);
      expect(asked.facts.both.down, "asked: the token's height along its foot").toBe(asked.token);
      expect(asked.facts.drawn.across, "asked, and the box asks too: the token's width").toBe(asked.token);
      expect(asked.facts.engine.width, "asked, and a box asks for the engine's: the thin bar").toBe("thin");
      expect(asked.facts.engine.across, "asked, and a box asks for the engine's: the thin bar's room").toBe(
        unasked.facts.plain.across,
      );
      expect(asked.facts.engine.colour, "asked, and a box asks for the engine's: the thin bar's colours").toBe(
        unasked.facts.plain.colour,
      );
      expect(await rail(), "asked: the rail draws none").toBe("none");
      await context.close();
    });
  });
}

test("an engine that draws no bar a sheet describes keeps its own thin one where the drawn one is asked for, and draws none where a box has its overlay bars", async ({ playwright, browserName, launchOptions }) => {
  // FIREFOX READS NO `::-webkit-scrollbar`, and `auto` there is its wide bar.
  // Played here by asking the sheets' own condition of a name no engine has,
  // so what they write for an engine that draws the bar is not read.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const boxes = [{ id: "plain" }, { id: "drawn", ask: "drawn" }];
    const { facts: unasked } = await scrollers(page, boxes);
    await page.route(/\/(theme|components)\.css$/, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replaceAll("selector(::-webkit-scrollbar)", "selector(::-nd-none)");
      await route.fulfill({ response, body });
    });
    await page.reload();
    expect(
      await page.evaluate(() => [CSS.supports("selector(::-webkit-scrollbar)"), CSS.supports("selector(::-nd-none)")]),
      "this engine has the first and not the second, so this asks something",
    ).toEqual([true, false]);
    await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
    const { facts } = await scrollers(page, boxes);
    for (const id of ["plain", "drawn"]) {
      expect([facts[id].width, facts[id].colour], `${id}: the thin bar, in its colours`).toEqual(["thin", unasked.plain.colour]);
    }
    await overlay(page);
    expect((await overlayFacts(page)).width, "a box with its overlay bars: no bar of the engine's").toBe("none");
    await context.close();
  });
});

for (const scheme of ["light", "dark"]) {
  test(`the drawn bar is drawn in the page's own colours, a red page's red and a green page's green, in ${scheme}`, async ({ playwright, browserName, launchOptions }) => {
    // THE THUMB IS THE PAGE'S INK, mixed at the point of use, over the box's
    // own ground. A page that makes itself red from the colour system's
    // tokens, its ink and its ground from the danger ramp, has a red thumb on
    // a red ground, and the same page made green from the success ramp a
    // green one: no colour is written for a bar anywhere. And the hue is the
    // ink's, not only the ground's showing through: on the page's own ground,
    // the ink alone made red or green makes the thumb so.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { scheme });
      await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
      for (const ink of [false, true]) {
        for (const [ramp, channel] of HUES) {
          await paint(page, ramp, { ink });
          const what = `${ramp}${ink ? ", the ink alone" : ""}`;
          const { token, facts } = await scrollers(page, [{ id: "plain" }]);
          const { ground, thumb } = await thumbOf(page, 1, facts.plain, token);
          expect(contrast(thumb, ground), `${what}: a thumb is drawn, ${thumb} on ${ground}`).toBeGreaterThan(1.2);
          expect(leads(thumb, channel), `${what}: the thumb ${thumb} is the page's hue`).toBeGreaterThanOrEqual(12);
        }
      }
      await context.close();
    });
  });
}

for (const scheme of ["light", "dark"]) {
  test(`where both drawn bars meet, the corner between them is the box's own ground, in ${scheme}`, async ({ playwright, browserName, launchOptions }) => {
    // THE CORNER IS THE BOX'S GROUND. A box that scrolls both ways under the
    // drawn bar has a square where its two bars meet, which Chromium fills
    // with a white of its own where no rule says what it is: on a dark page,
    // and on a page made red from the colour system's tokens, a white square
    // at the box's corner. So under either ask, the page's and the box's
    // own, the corner shows the box's ground, whatever the page's colours.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { scheme });
      for (const painted of [false, true]) {
        if (painted) await paint(page, "danger");
        for (const asker of ["the box", "the page"]) {
          const what = `${asker} asks${painted ? ", the page made red" : ""}`;
          await page.evaluate((onPage) => {
            if (onPage) document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn");
            else document.documentElement.removeAttribute("data-nd-page-scrollbars");
          }, asker === "the page");
          const { token, facts } = await scrollers(page, [{ id: "both", wide: true, ask: asker === "the box" ? "drawn" : undefined }]);
          const { rect, across, down } = facts.both;
          expect([across, down], `${what}: both drawn bars, at the token's width`).toEqual([token, token]);
          const shot = await still(page);
          const ground = await pixelAt(page, shot, rect.left + token * 2, rect.top + token * 2);
          const corner = await pixelAt(page, shot, rect.right - token / 2, rect.bottom - token / 2);
          expect(contrast(corner, ground), `${what}: the corner ${corner} is the box's ground ${ground}`).toBeLessThan(1.05);
        }
      }
      await context.close();
    });
  });
}

test("the drawn thumb has the contrast a reader asks for, in the muted ink", async ({ playwright, browserName, launchOptions }) => {
  // MORE CONTRAST, WHERE A READER ASKS FOR IT. The drawn thumb is the ink at a
  // quarter, which a reader who asks for more contrast barely sees: under the
  // ask it is the muted ink itself, three to one against the ground at least,
  // as a part of a control a reader has to see is owed.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    for (const contrastMore of [false, true]) {
      const { context, page } = await open(browser, { contrastMore });
      await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
      const { token, facts } = await scrollers(page, [{ id: "plain" }]);
      const { ground, thumb } = await thumbOf(page, 1, facts.plain, token);
      if (contrastMore) {
        expect(contrast(thumb, ground), `more contrast: the thumb ${thumb} on ${ground}`).toBeGreaterThanOrEqual(3);
      } else {
        expect(contrast(thumb, ground), `as drawn: the thumb ${thumb} on ${ground}`).toBeLessThan(3);
      }
      await context.close();
    }
  });
});

/**
 * What `read` reads of a page under forced colours, read where the engine
 * still forces them once it has read, and read again where it let go of them.
 *
 * THE EMULATION CAN LET GO. In four of five whole runs of the suite at three
 * workers, boxes a test made just after `forceColours` had seen the engine
 * force the page's colours were drawn in the page's own, a thumb of
 * 180,180,180 on the surface's 253,253,253, while their bars were the forced
 * media query's `thin`: the query still matched, and the forcing was gone. A
 * reader whose system forces colours has them for as long as they look, so a
 * read that ends with the forcing gone says nothing of the page: the colours
 * are asked for again, the engine is seen to force them, and it is read
 * again. Three such reads and the test stops.
 */
async function readForced(page, read) {
  for (let tries = 0; tries < 3; tries += 1) {
    const seen = await read();
    if (await forcesColours(page)) return seen;
    await forceColours(page);
  }
  throw new Error("the engine let go of forced colours in each of three reads");
}

test("under forced colours a page that asks for the drawn scrollbar has the engine's, and it is seen", async ({ playwright, browserName, launchOptions }) => {
  // A THUMB DRAWN BY A SHEET IS A FILL, and under forced colours the system
  // paints every fill as the window: the drawn thumb was the window's white on
  // the window's white, and the box showed no bar at all. So under forced
  // colours the engine draws its own bar again, in the system's colours.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
    await forceColours(page);
    const seen = await readForced(page, async () => {
      const { token, facts } = await scrollers(page, [{ id: "plain" }, { id: "drawn", ask: "drawn" }]);
      const thumbs = {};
      for (const id of ["plain", "drawn"]) thumbs[id] = await thumbOf(page, 1, facts[id], token);
      return { facts, thumbs };
    });
    for (const id of ["plain", "drawn"]) {
      expect(seen.facts[id].width, `${id}: the engine's bar`).toBe("thin");
      const { ground, thumb } = seen.thumbs[id];
      expect(contrast(thumb, ground), `${id}: the thumb ${thumb} on ${ground} is seen`).toBeGreaterThanOrEqual(3);
    }
    await context.close();
  });
});

/**
 * The longest run of pixels along one line of a picture that stand apart from
 * its first, a box's ground: from `[x, y]` to `[x + dx * count, y + dy * count]`
 * in the picture's own pixels.
 */
const runAlong = (page, shot, [x, y], [dx, dy], count) =>
  page.evaluate(
    async ([data, x, y, dx, dy, count]) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0);
      const { data: dots, width } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const at = (step) => (((y + dy * step) * width + (x + dx * step)) * 4);
      const ground = [0, 1, 2].map((channel) => dots[at(0) + channel]);
      let run = 0;
      let longest = 0;
      for (let step = 0; step < count; step += 1) {
        const apart = Math.max(...[0, 1, 2].map((channel) => Math.abs(dots[at(step) + channel] - ground[channel])));
        run = apart > 8 ? run + 1 : 0;
        longest = Math.max(longest, run);
      }
      return longest;
    },
    [shot.toString("base64"), Math.round(x), Math.round(y), dx, dy, Math.floor(count)],
  );

/**
 * Two boxes over the page, one whose content is 400 times its height and one
 * 400 times its width, each scrolled to its middle: the room their bars take,
 * the length in the page's pixels of each one's thumb, read off the picture
 * through the middle of its bar, and the two tokens a drawn bar is made of.
 */
async function longThumbs(page, scale) {
  const facts = await page.evaluate(() => {
    const made = {};
    for (const [index, id] of ["tall", "wide"].entries()) {
      const box = document.createElement("div");
      box.className = "sb-probe";
      Object.assign(box.style, {
        position: "fixed",
        insetBlockStart: "var(--noctua-space-16)",
        insetInlineStart: `calc(var(--noctua-space-8) + ${index} * var(--noctua-space-64))`,
        inlineSize: "var(--noctua-space-48)",
        blockSize: "var(--noctua-space-32)",
        overflow: "auto",
        background: "var(--nc-color-surface)",
        zIndex: "var(--noctua-layer-tooltip)",
      });
      const inside = document.createElement("div");
      if (id === "tall") inside.style.blockSize = "calc(400 * var(--noctua-space-32))";
      else Object.assign(inside.style, { inlineSize: "calc(400 * var(--noctua-space-48))", blockSize: "var(--noctua-space-4)" });
      box.append(inside);
      document.body.append(box);
      box.scrollTop = (box.scrollHeight - box.clientHeight) / 2;
      box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
      const { left, top, right, bottom } = box.getBoundingClientRect();
      made[id] = { left, top, right, bottom, across: box.offsetWidth - box.clientWidth, down: box.offsetHeight - box.clientHeight };
    }
    const token = (name) => {
      const mark = document.createElement("div");
      mark.style.inlineSize = `var(--noctua-space-${name})`;
      document.body.append(mark);
      const width = mark.getBoundingClientRect().width;
      mark.remove();
      return width;
    };
    return { ...made, bar: token(2), least: token(8) };
  });
  const { tall, wide, bar, least } = facts;
  const shot = await still(page);
  const down = await runAlong(page, shot, [(tall.right - bar / 2) * scale, tall.top * scale], [0, 1], (tall.bottom - tall.top) * scale);
  const along = await runAlong(page, shot, [wide.left * scale, (wide.bottom - bar / 2) * scale], [1, 0], (wide.right - wide.left - bar) * scale);
  return { room: { across: tall.across, down: wide.down }, down: down / scale, along: along / scale, bar, least };
}

for (const scale of [1, 1.75]) {
  test(`the drawn thumb is never shorter than the token, down a long box and along a wide one, at a scale of ${scale}`, async ({ playwright, browserName, launchOptions }) => {
    // ONE LENGTH IN THE PAGE'S PIXELS AT EVERY ZOOM, as the bar's width is.
    // Left to the engine, the thumb of a box whose content is many times its
    // size is as long as the engine's own bar is thick: 17 of the page's
    // pixels in Chromium 150, and in WebKitGTK 2.52.4 21 of the screen's at
    // every zoom, so 12 of the page's at 168 dots an inch, a dot beside the
    // overlay thumb's 32.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { scale });
      await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
      const { room, down, along, bar, least } = await longThumbs(page, scale);
      expect(room, "the drawn bar down the tall box and along the wide one's foot").toEqual({ across: bar, down: bar });
      // A pixel of rounding at each end of a thumb whose ends are round.
      expect(down, `the thumb down the tall box is ${down} of the page's pixels`).toBeGreaterThanOrEqual(least - 2);
      expect(along, `the thumb along the wide box is ${along} of the page's pixels`).toBeGreaterThanOrEqual(least - 2);
      await context.close();
    });
  });
}

test("a page's own least length for its scrollbar's thumb is drawn wherever the page writes it, on a page that asks nothing and under the drawn ask", async ({ playwright, browserName, launchOptions }) => {
  // A PAGE WRITTEN FOR 0.4.3 MAY DRAW ITS OWN BAR: both standard properties
  // back at `auto` and a rule of its own for the thumb, at the weight of the
  // pseudo-element alone. No sheet gave a thumb a length then, so the page's
  // was drawn wherever it stood: linked before the system's sheets or after
  // them, in a layer of its own named before them or after them, or in none.
  // The least the drawn ask reads weighed more, and computed to `auto` where
  // nothing asked, so such a thumb was as short as the engine lets it be.
  // Under the ask the page's own wins but in a layer named before, which
  // ranks under every rule of the system's.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const OWN = "::-webkit-scrollbar-thumb { min-height: var(--noctua-space-16); min-width: var(--noctua-space-16); }";
    const LAYERED = `@layer page { ${OWN} }`;
    for (const [asks, where, sheet, wins] of [
      [false, "after", OWN, true],
      [false, "before", OWN, true],
      [false, "after", LAYERED, true],
      [false, "before", LAYERED, true],
      [true, "after", OWN, true],
      [true, "before", OWN, true],
      [true, "after", LAYERED, true],
      [true, "before", LAYERED, false],
      [true, "after", "", false],
    ]) {
      const { context, page } = await open(browser);
      const own = await page.evaluate(
        ([asks, where, sheet]) => {
          if (asks) document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn");
          const style = document.createElement("style");
          style.textContent = sheet;
          document.head[where === "before" ? "prepend" : "append"](style);
          const auto = document.createElement("style");
          auto.textContent = "* { scrollbar-width: auto; scrollbar-color: auto; }";
          document.head.append(auto);
          const mark = document.createElement("div");
          mark.style.inlineSize = "var(--noctua-space-16)";
          document.body.append(mark);
          const width = mark.getBoundingClientRect().width;
          mark.remove();
          return width;
        },
        [asks, where, sheet],
      );
      const { down, along, least } = await longThumbs(page, 1);
      const label = `${asks ? "under the ask" : "asking nothing"}, ${sheet ? `the page's length ${where} the system's sheets${sheet === LAYERED ? " in a layer" : ""}` : "no length of the page's"}`;
      for (const [axis, length] of [["down", down], ["along", along]]) {
        // A pixel of rounding at each end of a thumb whose ends are round.
        expect(Math.abs(length - (wins ? own : least)), `${label}: the thumb ${axis} is ${length}`).toBeLessThanOrEqual(2);
      }
      await context.close();
    }
  });
});

for (const mode of ["as a reader finds it", "under more contrast", "under forced colours"]) {
  test(`the drawn bar is one bar along the window of a page that asks for it, in a box of that page and in a box that asks alone, ${mode}`, async ({ playwright, browserName, launchOptions }) => {
    // THREE THINGS CARRY THE ASK, and each of them is a scroller: the page,
    // whose own bars run along the window's edges, a box in it, which asks
    // nothing itself, and a box that asks in a page that does not. Each has
    // the bar at the token's width along both its axes, the thumb no shorter
    // than the token, the corner its own ground, tinted here; the muted ink and, under the
    // pointer, the ink for a reader who asks for more contrast; and the
    // engine's thin bar where the system forces the colours.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { contrastMore: mode === "under more contrast" });
      if (mode === "under forced colours") await forceColours(page);
      for (const who of ["the page", "a box of the page", "a box alone"]) {
        const what = `${who}, ${mode}`;
        const facts = await page.evaluate((who) => {
          for (const old of document.querySelectorAll(".sb-probe")) old.remove();
          const root = document.documentElement;
          root.toggleAttribute("data-nd-page-scrollbars", false);
          if (who !== "a box alone") root.setAttribute("data-nd-page-scrollbars", "drawn");
          const token = (name) => {
            const mark = document.createElement("div");
            mark.style.inlineSize = `var(--noctua-space-${name})`;
            document.body.append(mark);
            const width = mark.getBoundingClientRect().width;
            mark.remove();
            return width;
          };
          const inside = document.createElement("div");
          Object.assign(inside.style, { blockSize: "calc(400 * var(--noctua-space-32))", inlineSize: "calc(400 * var(--noctua-space-48))", background: "var(--nc-accent-bg-element-hover)" });
          let box = root;
          if (who === "the page") {
            inside.className = "sb-probe";
            Object.assign(inside.style, { position: "absolute", insetBlockStart: "0", insetInlineStart: "0", zIndex: "var(--noctua-layer-tooltip)" });
            Object.assign(root.style, { overflow: "auto", background: "var(--nc-accent-bg-element-hover)" });
            document.body.style.overflow = "visible";
            document.body.append(inside);
          } else {
            root.style.overflow = "";
            box = document.createElement("div");
            box.className = "sb-probe";
            if (who === "a box alone") box.setAttribute("data-nd-scrollbars", "drawn");
            Object.assign(box.style, {
              position: "fixed",
              insetBlockStart: "var(--noctua-space-16)",
              insetInlineStart: "var(--noctua-space-8)",
              inlineSize: "calc(2 * var(--noctua-space-64))",
              blockSize: "var(--noctua-space-64)",
              overflow: "auto",
              background: "var(--nc-accent-bg-element-hover)",
              zIndex: "var(--noctua-layer-tooltip)",
            });
            box.append(inside);
            document.body.append(box);
          }
          box.scrollTop = (box.scrollHeight - box.clientHeight) / 2;
          box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
          const { left, top, right, bottom } =
            box === root ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : box.getBoundingClientRect();
          return {
            left,
            top,
            right,
            bottom,
            across: right - left - box.clientWidth,
            down: bottom - top - box.clientHeight,
            width: getComputedStyle(box).scrollbarWidth,
            bar: token(2),
            least: token(8),
          };
        }, who);
        if (mode === "under forced colours") {
          expect(facts.width, `${what}: the engine's bar`).toBe("thin");
          continue;
        }
        const { left, top, right, bottom, bar, least } = facts;
        expect([facts.across, facts.down], `${what}: the token's width along both axes`).toEqual([bar, bar]);
        await page.mouse.move(left + (right - left) / 4, top + (bottom - top) / 4);
        const rest = await still(page);
        const ground = await pixelAt(page, rest, left + bar * 2, top + bar * 2);
        expect(await pixelAt(page, rest, right - bar / 2, bottom - bar / 2), `${what}: the corner is the ground`).toEqual(ground);
        // A pixel of rounding at each end of a thumb whose ends are round.
        const down = await runAlong(page, rest, [right - bar / 2, top], [0, 1], bottom - top - bar);
        const along = await runAlong(page, rest, [left, bottom - bar / 2], [1, 0], right - left - bar);
        expect(Math.min(down, along), `${what}: the thumbs, ${down} down it and ${along} along it`).toBeGreaterThanOrEqual(least - 2);
        for (const [axis, x, y] of [
          ["down it", right - bar / 2, (top + bottom - bar) / 2],
          ["along it", (left + right - bar) / 2, bottom - bar / 2],
        ]) {
          const thumb = await pixelAt(page, rest, x, y);
          await page.mouse.move(x, y);
          const under = await pixelAt(page, await still(page), x, y);
          if (mode === "under more contrast") {
            expect(contrast(thumb, ground), `${what}: the thumb ${axis}, ${thumb} on ${ground}`).toBeGreaterThanOrEqual(3);
          } else {
            expect(contrast(thumb, ground), `${what}: the thumb ${axis}, ${thumb} on ${ground}`).toBeLessThan(3);
          }
          expect(contrast(under, ground), `${what}: under the pointer, ${under}, it stands out more than ${thumb}`).toBeGreaterThan(contrast(thumb, ground) + 0.2);
        }
      }
      await context.close();
    });
  });
}

/**
 * 0.4.3'S SCROLLBAR, KEPT TO HOLD A PAGE THAT ASKS NOTHING TO IT. The rules of
 * `dist/theme.css` that draw a scrollbar, as 0.4.3 shipped them
 * (`tests/browser/theme-0.4.3.css`).
 */
const V043 = readFileSync(new URL("./theme-0.4.3.css", import.meta.url), "utf8");

/** The fixture's rules, without the header that says where they come from. */
const RULES_043 = V043.slice(V043.indexOf("/* One scrollbar treatment"));

/**
 * Takes out of the page's sheets every rule that draws a scrollbar, and puts
 * 0.4.3's in their place: out of `theme.css` every rule that names a
 * scrollbar at all, with 0.4.3's rules where that sheet stands in the
 * cascade, and out of `components.css` every rule of the band that draws the
 * overlay bars, and the prompt's, which gives its field and its mirror the
 * thin bar again and which 0.4.3 did not have. Read and changed through the
 * engine's own parser, so a rule is a rule however it is written.
 */
async function asIn043(page) {
  await page.evaluate((rules) => {
    const sheets = [...document.styleSheets];
    const theme = sheets.find((sheet) => sheet.href?.endsWith("/theme.css"));
    const components = sheets.find((sheet) => sheet.href?.endsWith("/components.css"));
    if (!theme || !components) throw new Error("the page links no theme.css or no components.css");
    const strip = (list, drop) => {
      let dropped = 0;
      for (let at = list.cssRules.length - 1; at >= 0; at -= 1) {
        const rule = list.cssRules[at];
        if (!(rule instanceof CSSStyleRule) && rule.cssRules) {
          const inner = strip(rule, drop);
          dropped += inner;
          if (inner && rule.cssRules.length === 0) list.deleteRule(at);
        } else if (drop(rule)) {
          list.deleteRule(at);
          dropped += 1;
        }
      }
      return dropped;
    };
    const fromTheme = strip(theme, (rule) => rule.cssText.includes("scrollbar"));
    const fromComponents = strip(
      components,
      (rule) =>
        /nd-scrollbar|data-nd-(page-)?scrollbars/.test(rule.selectorText ?? "") ||
        (/nd-prompt/.test(rule.selectorText ?? "") && rule.style.getPropertyValue("scrollbar-width") !== ""),
    );
    if (!fromTheme) throw new Error("no scrollbar rule was taken out of theme.css");
    if (!fromComponents) throw new Error("no rule of the overlay bars was taken out of components.css");
    const earlier = document.createElement("style");
    earlier.textContent = rules;
    theme.ownerNode.after(earlier);
  }, RULES_043);
}

/** Every scroller in the page, by what it is, the room its bars take and its standard properties. */
const everyScroller = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .filter((element) => {
        const style = getComputedStyle(element);
        return /auto|scroll/.test(style.overflowX + style.overflowY) && element.offsetWidth > 0;
      })
      .map((element) => {
        const style = getComputedStyle(element);
        return [
          element.id || element.className || element.tagName,
          element.offsetWidth - element.clientWidth,
          element.offsetHeight - element.clientHeight,
          style.scrollbarWidth,
          style.scrollbarColor,
        ].join(" ");
      }),
  );

/**
 * The strips every scrollbar of the page is drawn in, the window's and each
 * scroller's, in the window's pixels as `[left, top, right, bottom]`: what of
 * its padding box its client box leaves, which is the bars and their corner
 * and nothing the box holds, as far as the window and every box around it
 * that clips show it.
 */
const barStrips = (page) =>
  page.evaluate(() => {
    const strips = [];
    const clipBy = (area, element) => {
      for (let around = element.parentElement; around && around !== document.documentElement; around = around.parentElement) {
        const style = getComputedStyle(around);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const box = around.getBoundingClientRect();
        area = [
          Math.max(area[0], box.left + around.clientLeft),
          Math.max(area[1], box.top + around.clientTop),
          Math.min(area[2], box.left + around.clientLeft + around.clientWidth),
          Math.min(area[3], box.top + around.clientTop + around.clientHeight),
        ];
      }
      return area;
    };
    const add = (outer, inner, element) => {
      for (let area of [
        [outer[0], outer[1], inner[0], outer[3]],
        [inner[2], outer[1], outer[2], outer[3]],
        [outer[0], outer[1], outer[2], inner[1]],
        [outer[0], inner[3], outer[2], outer[3]],
      ]) {
        area = [Math.max(area[0], 0), Math.max(area[1], 0), Math.min(area[2], innerWidth), Math.min(area[3], innerHeight)];
        if (element) area = clipBy(area, element);
        if (area[2] - area[0] >= 1 && area[3] - area[1] >= 1) strips.push(area);
      }
    };
    const root = document.documentElement;
    add([0, 0, innerWidth, innerHeight], [0, 0, root.clientWidth, root.clientHeight], null);
    for (const element of document.querySelectorAll("body *")) {
      const style = getComputedStyle(element);
      if (!/auto|scroll/.test(style.overflowX + style.overflowY) || element.offsetWidth === 0) continue;
      const box = element.getBoundingClientRect();
      const outer = [
        box.left + parseFloat(style.borderLeftWidth),
        box.top + parseFloat(style.borderTopWidth),
        box.right - parseFloat(style.borderRightWidth),
        box.bottom - parseFloat(style.borderBottomWidth),
      ];
      const inner = [box.left + element.clientLeft, box.top + element.clientTop];
      inner.push(inner[0] + element.clientWidth, inner[1] + element.clientHeight);
      add(outer, inner, element);
    }
    return strips;
  });

/**
 * The pixels two pictures of the page differ in inside `strips`, and how many
 * were compared: every pixel wholly inside a strip, at `ratio` pixels to the
 * CSS pixel, so none is shared with what stands beside it.
 */
const differIn = (page, one, two, strips, ratio) =>
  page.evaluate(
    async ([one, two, strips, ratio]) => {
      const dots = async (data) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const context = canvas.getContext("2d");
        context.drawImage(bitmap, 0, 0);
        return context.getImageData(0, 0, bitmap.width, bitmap.height);
      };
      const [a, b] = [await dots(one), await dots(two)];
      if (a.width !== b.width || a.height !== b.height) return { compared: 0, differ: [["the pictures' sizes differ"]] };
      const counted = new Set();
      const differ = [];
      for (const [left, top, right, bottom] of strips) {
        for (let y = Math.ceil(top * ratio); y < Math.min(a.height, Math.floor(bottom * ratio)); y += 1) {
          for (let x = Math.ceil(left * ratio); x < Math.min(a.width, Math.floor(right * ratio)); x += 1) {
            const at = (y * a.width + x) * 4;
            if (counted.has(at)) continue;
            counted.add(at);
            if (a.data[at] !== b.data[at] || a.data[at + 1] !== b.data[at + 1] || a.data[at + 2] !== b.data[at + 2]) {
              differ.push([x, y]);
            }
          }
        }
      }
      return { compared: counted.size, differ: differ.slice(0, 5), count: differ.length };
    },
    [one.toString("base64"), two.toString("base64"), strips, ratio],
  );

/**
 * A picture of the page once two in a row are the same. Under a loaded
 * machine an icon or a face can still be arriving after two frames, and a
 * picture taken then differs from the next for a reason that is not the
 * scrollbar; the comparison is between two pages each at rest.
 */
async function still(page) {
  let shot = await page.screenshot();
  for (let tries = 0; tries < 10; tries += 1) {
    await frames(page);
    const next = await page.screenshot();
    if (next.equals(shot)) return next;
    shot = next;
  }
  throw new Error("the page did not come to rest in ten pictures");
}

/**
 * Fills every prompt on the page past its height, so its field scrolls and
 * draws its bar, with no focus on it and so no block cursor.
 */
async function fillPrompts(page) {
  const filled = await page.evaluate(() => {
    const fields = [...document.querySelectorAll(".nd-prompt-input")];
    for (const field of fields) {
      field.value = "word ".repeat(400).trimEnd();
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return fields.filter((field) => field.scrollHeight > field.clientHeight).length;
  });
  expect(filled, "no prompt on the page scrolls, so this asks nothing of its bar").toBeGreaterThan(0);
}

for (const scale of [1, 1.75]) {
  for (const [where, path, prepare] of [
    ["", PAGE.drawer, null],
    [", a prompt's bar too", PAGE.prompt, fillPrompts],
  ]) {
    test(`a page that asks nothing draws every scrollbar as 0.4.3 did, at a scale of ${scale}${where}`, async ({ playwright, browserName, launchOptions }) => {
      // NOTHING CHANGES FOR A PAGE THAT ASKS NOTHING. The site's `theme.css`
      // still holds 0.4.3's rules for the bar, byte for byte, and the page is
      // drawn twice: with the sheets the site serves, and with every rule of
      // theirs that draws a scrollbar taken out and 0.4.3's put back, as
      // 0.4.3's sheets drew it. Every scroller of the page and three of the
      // test's own take the same room and compute the same standard
      // properties, and the two pictures are the same, light and dark, in
      // every strip a bar of the page is drawn in, the window's and each
      // scroller's, to the pixel: not elsewhere, where a loaded machine drew
      // an icon of the page a level apart in two pictures of the same page.
      // On the prompt's page each field holds more than it shows, so the bar
      // the prompt gives its field again is drawn and held to 0.4.3's too.
      const theme = readFileSync(new URL("../../docs-site/dist/theme.css", import.meta.url), "utf8");
      expect(theme, "the site's theme.css holds 0.4.3's scrollbar rules").toContain(RULES_043);
      await drawing({ playwright, browserName, launchOptions }, async (browser) => {
        for (const scheme of ["light", "dark"]) {
          const { context, page } = await open(browser, { scale, scheme, page: path });
          if (prepare) await prepare(page);
          await scrollers(page, [{ id: "plain" }, { id: "both", wide: true }, { id: "third" }]);
          // BOTH PICTURES COME AFTER AN EDIT OF THE SHEETS, as `asIn043` makes
          // one for the second. An edit of a sheet through the object model
          // has Chromium build the page's faces again, and a face that came
          // after its wait, an `optional` one late on a loaded machine, is
          // drawn from then on where the face before it was: the prompt
          // page's code block was laid out in another face for the first
          // picture and in ours for the second, a pixel shorter, and every
          // scroller under it stood a pixel higher, with no bar changed. So
          // the faces are in, the sheets are edited, and the faces are in
          // again, before the first.
          await page.evaluate(() => document.fonts.ready);
          await page.evaluate(() => {
            const components = [...document.styleSheets].find((sheet) => sheet.href?.endsWith("/components.css"));
            if (!components) throw new Error("the page links no components.css");
            components.deleteRule(components.insertRule(".sb-unused {}", components.cssRules.length));
          });
          // The page settled: its faces in, and two frames with nothing left to lay out.
          await page.evaluate(() => document.fonts.ready);
          await frames(page);
          const now = { facts: await everyScroller(page), strips: await barStrips(page), shot: await still(page) };
          await asIn043(page);
          const then = { facts: await everyScroller(page), strips: await barStrips(page), shot: await still(page) };
          expect(now.facts.length, `${scheme}: the page has scrollers`).toBeGreaterThan(4);
          expect(now.facts, `${scheme}: every scroller as 0.4.3 had it`).toEqual(then.facts);
          expect(now.strips, `${scheme}: every bar where 0.4.3 had it`).toEqual(then.strips);
          const apart = await differIn(page, now.shot, then.shot, now.strips, scale);
          expect(apart.compared, `${scheme}: the page's bars are drawn in no pixel`).toBeGreaterThan(1000);
          expect(apart.differ, `${scheme}: the page's bars as 0.4.3 drew them, ${apart.count} pixels apart`).toEqual([]);
          await context.close();
        }
      });
    });
  }
}

// --- Bars over what a box scrolls -----------------------------------------
//
// `data-nd-scrollbars="overlay"` on a box of the page's own, and
// `dist/scrollbars.js` draws its bars over what it scrolls: shown while it
// scrolls, while a pointer is at its edge and while a thumb is dragged, and
// gone a moment after. The box takes the engine's bar away only once these
// are drawn.

/**
 * Puts one box that asks for overlay bars over the page, and gives it its
 * bars, unless `given` is false. Its first child is a paragraph with margins,
 * four times as tall as the box and, where `wide`, four times as wide.
 * `window.__sbGiven` counts the times an element of bars is put in it, so a
 * box that is refused is seen to be given none even for a frame.
 */
async function overlay(page, { wide = false, padded = false, dir = "", layout = "", style = {}, given = true } = {}) {
  await page.evaluate(
    async ({ wide, padded, dir, layout, style, given }) => {
      document.querySelector("#sb-overlay")?.remove();
      const box = document.createElement("div");
      box.id = "sb-overlay";
      box.tabIndex = 0;
      box.setAttribute("data-nd-scrollbars", "overlay");
      if (dir) box.dir = dir;
      Object.assign(box.style, {
        position: "fixed",
        insetBlockStart: "var(--noctua-space-16)",
        insetInlineStart: "var(--noctua-space-16)",
        inlineSize: "var(--noctua-space-64)",
        blockSize: "var(--noctua-space-48)",
        overflow: "auto",
        background: "var(--nc-color-surface)",
        zIndex: "var(--noctua-layer-tooltip)",
      });
      if (layout) box.style.display = layout;
      Object.assign(box.style, style);
      if (padded) {
        box.style.padding =
          "var(--noctua-space-4) var(--noctua-space-6) var(--noctua-space-3) var(--noctua-space-2)";
      }
      const inside = document.createElement("p");
      inside.textContent = "What the box scrolls.";
      inside.style.marginBlock = "var(--noctua-space-4)";
      inside.style.blockSize = "calc(4 * var(--noctua-space-48))";
      inside.style.background = "var(--nc-color-surface)";
      if (wide) inside.style.inlineSize = "calc(4 * var(--noctua-space-64))";
      box.append(inside);
      document.body.append(box);
      window.__sbGiven = 0;
      new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) if (node.classList?.contains("nd-scrollbars")) window.__sbGiven += 1;
        }
      }).observe(box, { childList: true });
      if (!given) return;
      const { enhanceScrollbars } = await import("/assets/scrollbars.js");
      enhanceScrollbars(box);
    },
    { wide, padded, dir, layout, style, given },
  );
  await frames(page);
}

/** The box, its bars, and where each is, in the window's pixels. */
const overlayFacts = (page) =>
  page.evaluate(() => {
    const box = document.querySelector("#sb-overlay");
    const rect = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height });
    const style = getComputedStyle(box);
    const outer = box.getBoundingClientRect();
    const inner = {
      left: outer.left + parseFloat(style.borderLeftWidth),
      top: outer.top + parseFloat(style.borderTopWidth),
    };
    inner.right = inner.left + box.clientWidth;
    inner.bottom = inner.top + box.clientHeight;
    const content = box.querySelector("p").getBoundingClientRect();
    const facts = {
      first: box.firstElementChild.className,
      room: [box.offsetWidth - box.clientWidth, box.offsetHeight - box.clientHeight],
      width: style.scrollbarWidth,
      scroll: [box.scrollLeft, box.scrollTop],
      range: [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight],
      client: [box.clientWidth, box.clientHeight],
      inner,
      content: { left: content.left - inner.left + box.scrollLeft, top: content.top - inner.top + box.scrollTop, width: content.width },
      hidden: box.querySelector(".nd-scrollbars")?.getAttribute("aria-hidden") ?? null,
      focusable: box.querySelectorAll(".nd-scrollbars [tabindex], .nd-scrollbars button, .nd-scrollbars a").length,
    };
    for (const track of box.querySelectorAll(".nd-scrollbar")) {
      facts[track.dataset.ndAxis] = {
        shown: track.hasAttribute("data-nd-shown"),
        dragging: track.hasAttribute("data-nd-dragging"),
        opacity: Number(getComputedStyle(track).opacity),
        track: rect(track.getBoundingClientRect()),
        thumb: rect(track.firstElementChild.getBoundingClientRect()),
      };
    }
    return facts;
  });

/** The token a bar is as thick as, and the one a thumb is at rest, in pixels. */
const thickness = (page) =>
  page.evaluate(() => {
    const probe = document.createElement("div");
    document.body.append(probe);
    probe.style.inlineSize = "var(--noctua-space-2)";
    const bar = probe.getBoundingClientRect().width;
    probe.style.inlineSize = "var(--noctua-space-1)";
    const thumb = probe.getBoundingClientRect().width;
    probe.remove();
    return { bar, thumb };
  });

/** How long, in the page's own time, a bar stays after the box last moved. */
const IDLE = 1000;

for (const dir of ["ltr", "rtl"]) {
  test(`a box that asks for overlay bars has them over its edges, taking no room, ${dir}`, async ({ playwright, browserName, launchOptions }) => {
    // OVER WHAT IT SCROLLS AND AGAINST ITS EDGES. The bar down the box runs
    // along its end edge, the right one where it reads from the left and the
    // left one where it reads from the right, as tall as what the box shows
    // but for the corner where the bar along its foot meets it; the bar along
    // the foot is as wide. Both are the token's thickness, and the thumbs are
    // as long as what the box shows is of what it holds, and as far along as
    // the box is scrolled, along a line read from the left whichever way the
    // box reads. The box takes no room for any of it, and showing a bar moves
    // nothing in it. With padding the bars stand at the box's edges and not
    // its content's.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser);
      const sizes = await thickness(page);
      for (const padded of [false, true]) {
        await overlay(page, { wide: true, padded, dir });
        const rest = await overlayFacts(page);
        const label = `${dir}${padded ? ", padded" : ""}`;
        expect(rest.first, `${label}: the bars are the box's first child`).toBe("nd-scrollbars");
        expect(rest.room, `${label}: no room taken`).toEqual([0, 0]);
        expect(rest.width, `${label}: the engine's bar is gone`).toBe("none");
        expect(rest.hidden, `${label}: hidden from assistive technology`).toBe("true");
        expect(rest.focusable, `${label}: nothing in the bars takes the focus`).toBe(0);
        expect(rest.y.shown || rest.x.shown, `${label}: nothing shows at rest`).toBe(false);

        await page.evaluate(() => {
          const box = document.querySelector("#sb-overlay");
          box.scrollTop = box.scrollHeight;
          box.scrollLeft = box.dir === "rtl" ? -box.scrollWidth : box.scrollWidth;
        });
        await frames(page);
        const end = await overlayFacts(page);
        const near = (a, b, what) => expect(Math.abs(a - b), `${label}: ${what}, ${a} and ${b}`).toBeLessThanOrEqual(1);
        expect(end.y.shown && end.x.shown, `${label}: both shown as both moved`).toBe(true);
        expect(end.y.opacity, `${label}: the bar down the box shows at once`).toBe(1);
        // The bar down the box, along its end edge.
        near(end.y.track.width, sizes.bar, "the bar down the box is the token's thickness");
        if (dir === "rtl") near(end.y.track.left, end.inner.left, "down the box's left edge");
        else near(end.y.track.right, end.inner.right, "down the box's right edge");
        near(end.y.track.top, end.inner.top, "from its top");
        near(end.y.track.bottom, end.inner.bottom - sizes.bar, "to the corner");
        // The bar along its foot.
        near(end.x.track.height, sizes.bar, "the bar along the foot is the token's thickness");
        near(end.x.track.bottom, end.inner.bottom, "along the box's foot");
        if (dir === "rtl") {
          near(end.x.track.left, end.inner.left + sizes.bar, "from the corner");
          near(end.x.track.right, end.inner.right, "to the right edge");
        } else {
          near(end.x.track.left, end.inner.left, "from the left edge");
          near(end.x.track.right, end.inner.right - sizes.bar, "to the corner");
        }
        // The thumbs: as long as the share shown, at the end scrolled to.
        const along = end.y.track.height;
        near(end.y.thumb.height, Math.max(along * (end.client[1] / (end.client[1] + end.range[1])), 0), "the thumb's length");
        near(end.y.thumb.bottom, end.y.track.bottom, "the thumb at the foot of its track");
        if (dir === "rtl") near(end.x.thumb.left, end.x.track.left, "the thumb at the left, where the box scrolled to");
        else near(end.x.thumb.right, end.x.track.right, "the thumb at the right, where the box scrolled to");
        // Nothing moved for it.
        expect(end.room, `${label}: still no room`).toEqual([0, 0]);
        expect(end.client, `${label}: what the box shows is as wide and as tall`).toEqual(rest.client);
        expect(end.content, `${label}: what it holds stands where it stood`).toEqual(rest.content);
        // And back at the start, the thumbs at the start: the top, and the
        // side the box reads from.
        await page.evaluate(() => {
          const box = document.querySelector("#sb-overlay");
          box.scrollTop = 0;
          box.scrollLeft = 0;
        });
        await frames(page);
        const start = await overlayFacts(page);
        near(start.y.thumb.top, start.y.track.top, "the thumb at the top of its track");
        if (dir === "rtl") near(start.x.thumb.right, start.x.track.right, "the thumb at the right, where the box starts");
        else near(start.x.thumb.left, start.x.track.left, "the thumb at the left, where the box starts");
      }
      await context.close();
    });
  });
}

test("an overlay bar an engine lets go with what the box holds is moved back to the box's edges", async ({ playwright, browserName, launchOptions }) => {
  // WHERE THE ENGINE LETS IT SLIP. WebKitGTK does not hold the sticky element
  // the bars are drawn in along the line of a box that reads from the right
  // and is scrolled along it, so the bars would go with what the box holds.
  // Chromium holds it, so the slip is made here by an element that sticks down
  // the box and not along it, and the bars must still be at the box's edges
  // once the box is scrolled, along both axes, and back at its start. Where the
  // engine holds the element, as every one does in a box that reads from the
  // left, nothing is written on it.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    const moved = () => page.evaluate(() => document.querySelector("#sb-overlay > .nd-scrollbars").style.translate);
    const scroll = async (to) => {
      await page.evaluate((to) => {
        const box = document.querySelector("#sb-overlay");
        if (to !== "the end across") box.scrollTop = to === "the start" ? 0 : box.scrollHeight;
        if (to !== "the end down") box.scrollLeft = to === "the start" ? 0 : box.dir === "rtl" ? -box.scrollWidth : box.scrollWidth;
      }, to);
      await frames(page);
      return overlayFacts(page);
    };
    for (const dir of ["ltr", "rtl"]) {
      await overlay(page, { wide: true, padded: true, dir });
      await scroll("the end");
      expect(await moved(), `${dir}: held by the engine, nothing written`).toBe("");
      // Held to within a rounding of the engine's: padded by a fraction of a
      // pixel, it stands a hundredth of one off, which is no slip.
      await overlay(page, { wide: true, dir, style: { padding: "0.4em 0.7em" } }); // allow-literal: a page's padding, of a fraction of a pixel, which no step of the scale is
      await scroll("the end");
      expect(await moved(), `${dir}: held by the engine, padded by a fraction of a pixel, nothing written`).toBe("");
    }

    await overlay(page, { wide: true, padded: true, dir: "rtl" });
    const slip = () => page.evaluate(() => (document.querySelector("#sb-overlay > .nd-scrollbars").style.insetInlineStart = "auto"));
    await slip();
    // To both ends, and to each alone: WebKitGTK lets it slip along the line
    // of the box and not down it.
    for (const to of ["the end", "the start", "the end across", "the start", "the end down"]) {
      const facts = await scroll(to);
      const near = (a, b, what) => expect(Math.abs(a - b), `scrolled to ${to}: ${what}, ${a} and ${b}`).toBeLessThanOrEqual(1);
      near(facts.y.track.left, facts.inner.left, "the bar down the box on its left edge");
      near(facts.y.track.top, facts.inner.top, "from its top");
      near(facts.x.track.bottom, facts.inner.bottom, "the bar along its foot at its foot");
      near(facts.x.track.right, facts.inner.right, "to its right edge");
      near(facts.x.track.width, facts.client[0] - sizes.bar, "as wide as the box but for the corner");
    }

    // AND ALONG THE LINE ALONE. Moved down by anything at all the element, as
    // tall as nothing, was taller than nothing to WebKitGTK, whose box it then
    // held open, scrolled off words that got shorter.
    await overlay(page, { wide: true, dir: "rtl" });
    await slip();
    await scroll("the end across");
    const [across, down = "0px"] = (await moved()).split(" ");
    expect(Number.parseFloat(across), `slipped across, so moved back across: ${across}`).toBeLessThan(-20);
    expect(down, "slipped across alone, so moved back that way alone").toBe("0px");

    // And by a number after a frame that read none: one the page does not
    // draw has no place, and its bars are moved back again as it is shown.
    const display = (value) => page.evaluate((value) => (document.querySelector("#sb-overlay").style.display = value), value);
    await display("none");
    // The frame its hiding asks for is the one after the frame that hides it.
    await frames(page, 4);
    await display("");
    await frames(page);
    const { y, inner } = await scroll("the start");
    const off = y.track.left - inner.left;
    expect(Math.abs(off), `hidden, shown again and scrolled back, the bar down the box, ${off} off its edge`).toBeLessThanOrEqual(1);

    // TURNED TO READ FROM THE LEFT, where every engine holds the bars, it keeps
    // nothing of how far they were moved back.
    await scroll("the end across");
    expect(Number.parseFloat(await moved()), "moved back before the box is turned, or this asks nothing").toBeLessThan(-20);
    await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      box.dir = "ltr";
      box.scrollLeft = 0;
    });
    const turned = await scroll("the end down");
    expect(Math.abs(turned.y.track.right - turned.inner.right), "turned to read from the left, the bar down the box off its right edge").toBeLessThanOrEqual(1);
    await context.close();
  });
});

test("a box scrolled across whose words get shorter goes back within them where the engine lets its bars slip", async ({ playwright, browserName, launchOptions }) => {
  // THE BARS HOLD NO PLACE OPEN. A log emptied or a list filtered leaves less
  // to scroll than the box had been scrolled by, and the engine puts it back
  // within what is left. Moved back to the box's edge over a slip, the bars
  // were what still stood out there: WebKitGTK 2.52.4 kept a box that reads
  // from the right scrolled off its own words over nothing, for good. The slip
  // is made as in the test above. Each box is asked where it stands beside one
  // like it with no bars, once nothing is left to scroll and once some is; one
  // that reads from the left as well, whose bars no engine lets slip.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    for (const dir of ["ltr", "rtl"]) {
      for (const [left, inlineSize] of [["nothing", ""], ["some", "calc(2 * var(--noctua-space-64))"]]) {
        await overlay(page, { wide: true, dir });
        const facts = await page.evaluate(async (inlineSize) => {
          const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const box = document.querySelector("#sb-overlay");
          if (box.dir === "rtl") box.querySelector(".nd-scrollbars").style.insetInlineStart = "auto";
          const twin = box.cloneNode(true);
          twin.removeAttribute("id");
          twin.removeAttribute("data-nd-scrollbars");
          twin.querySelector(".nd-scrollbars").remove();
          twin.style.scrollbarWidth = "none";
          document.body.append(twin);
          const both = [box, twin];
          const stand = () => both.map((one) => [one.scrollLeft, one.scrollWidth - one.clientWidth]);
          for (const one of both) one.scrollLeft = one.dir === "rtl" ? -one.scrollWidth : one.scrollWidth;
          await frames();
          const before = stand();
          const moved = box.querySelector(".nd-scrollbars").style.translate;
          for (const one of both) {
            const words = document.createElement("p");
            words.textContent = "Less.";
            words.style.inlineSize = inlineSize;
            one.querySelector("p").replaceWith(words);
          }
          await frames();
          await frames();
          const after = stand();
          twin.remove();
          return { before, moved, after };
        }, inlineSize);
        const label = `${dir}, with ${left} left to scroll`;
        expect(Math.abs(facts.before[0][0]), `${label}: the box was not scrolled across, so this asks nothing`).toBeGreaterThan(0);
        if (dir === "rtl") expect(facts.moved, `${label}: its bars were not moved back, so this asks nothing`).not.toBe("");
        expect(facts.after[0], `${label}: where the box stands and what it scrolls, as with no bars`).toEqual(facts.after[1]);
        expect(facts.after[0][1] > 0, `${label}: what is left to scroll`).toBe(left === "some");
      }
    }
    await context.close();
  });
});

test("a box goes back within its words when its rows are written shorter where they stand, while its bars show, while one is held and at rest, and its bars go where they were seen", async ({ playwright, browserName, launchOptions }) => {
  // A ROW WRITTEN SHORTER WHERE IT STANDS TELLS NOBODY. A name changed, or a
  // page put in another language, changes no child's size, each a block as
  // wide as the box, so no frame is asked for. Counted in what the box scrolls,
  // bars moved back over a slip held it where it was scrolled to: WebKitGTK
  // 2.52.4 kept a box that reads from the right off its own words, blank, for
  // as long as they stood there, with the pointer at rest on one of them too.
  // So the box is asked where it stands, beside one like it with no bars, in
  // the frame after the words are written: while its bars show, while a pointer
  // holds one, once they have gone, and once a pointer went over its words
  // since, which draws a frame and shows none. The slip is made as in the test
  // above. And they are nowhere but at the box's edge while a reader sees one,
  // as they go too.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    for (const when of ["while a bar shows", "while a pointer holds one", "once none does", "once none does, a pointer over its words since"]) {
      await overlay(page, { wide: true, dir: "rtl" });
      const facts = await page.evaluate(
        async ({ idle, when }) => {
          const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
          const wait = () => new Promise((resolve) => setTimeout(resolve, idle * 1.6));
          const box = document.querySelector("#sb-overlay");
          const bars = box.querySelector(".nd-scrollbars");
          bars.style.insetInlineStart = "auto";
          Object.assign(box.querySelector("p").style, { inlineSize: "auto", whiteSpace: "nowrap" });
          const write = (one, text) => (one.querySelector("p").firstChild.data = text);
          write(box, "What the box scrolls. ".repeat(40));
          const twin = box.cloneNode(true);
          twin.removeAttribute("id");
          twin.removeAttribute("data-nd-scrollbars");
          twin.querySelector(".nd-scrollbars").remove();
          twin.style.scrollbarWidth = "none";
          document.body.append(twin);
          const both = [box, twin];
          const stand = () => both.map((one) => [one.scrollLeft, one.scrollWidth - one.clientWidth]);
          // Every frame from the scroll until the words are written.
          const seen = { shown: 0, off: [] };
          const [down, across] = [...bars.children];
          let looking = true;
          (async () => {
            for (await frame(); looking; await frame()) {
              const edge = box.getBoundingClientRect();
              for (const [track, off] of [[down, () => down.getBoundingClientRect().left - edge.left], [across, () => across.getBoundingClientRect().right - edge.right]]) {
                if (Number(getComputedStyle(track).opacity) === 0) continue;
                seen.shown += 1;
                if (Math.abs(off()) > 1) seen.off.push([track.dataset.ndAxis, off()]);
              }
            }
          })();
          for (const one of both) one.scrollTo({ left: -600, top: 40, behavior: "instant" });
          await frame();
          await frame();
          const before = stand();
          const moved = bars.style.translate;
          const point = async (across) => {
            const { left, top, height } = box.getBoundingClientRect();
            box.dispatchEvent(new PointerEvent("pointermove", { clientX: left + across, clientY: top + height / 2, pointerType: "mouse", bubbles: true }));
            await frame();
            await frame();
          };
          // At the bar down the box, on its left: it holds that bar and no other.
          if (when === "while a pointer holds one") await point(2);
          if (when !== "while a bar shows") await wait();
          // A pointer over the words asks for a frame and shows no bar.
          if (when.includes("over its words")) await point(box.clientWidth / 2);
          const showing = [down, across].filter((track) => track.hasAttribute("data-nd-shown")).length;
          // Until here: the box going back is a scroll, which they are a frame behind.
          looking = false;
          for (const one of both) write(one, "Less.");
          await frame();
          await frame();
          const after = stand();
          await frame();
          const off = down.getBoundingClientRect().left - box.getBoundingClientRect().left;
          twin.remove();
          return { before, moved, showing, after, off, seen };
        },
        { idle: IDLE, when },
      );
      expect(facts.before, `${when}: the box and its twin were not scrolled across, so this asks nothing`).toEqual([[-600, facts.before[1][1]], [-600, facts.before[1][1]]]);
      expect(facts.moved, `${when}: its bars were not moved back, so this asks nothing`).not.toBe("");
      expect(facts.showing, `${when}: the bars that showed as the words were written`).toBe({ "while a bar shows": 2, "while a pointer holds one": 1 }[when] ?? 0);
      expect(facts.after, `${when}: where the box stands and what it scrolls, and its twin with no bars`).toEqual([[0, 0], [0, 0]]);
      if (facts.showing) expect(Math.abs(facts.off), `${when}: the bar down the box, once it has gone back`).toBeLessThanOrEqual(1);
      expect(facts.seen.shown, `${when}: no bar was seen, so this asks nothing`).toBeGreaterThan(when === "while a bar shows" ? 0 : 20);
      expect(facts.seen.off, `${when}: a bar seen away from the box's edge, and by how much`).toEqual([]);
    }
    // ONE A POINTER HOLDS STAYS WHERE IT IS SEEN, once the other's wait is over
    // and past it.
    await overlay(page, { wide: true, dir: "rtl" });
    await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      box.querySelector(".nd-scrollbars").style.insetInlineStart = "auto";
      box.scrollTo({ left: -200, top: 40, behavior: "instant" });
    });
    await frames(page);
    const { inner } = await overlayFacts(page);
    await page.mouse.move(inner.left + 40, inner.top + 60);
    await page.mouse.move(inner.left + 2, inner.top + 60, { steps: 2 });
    await page.waitForFunction(() => !document.querySelector('#sb-overlay [data-nd-axis="x"]').hasAttribute("data-nd-shown"));
    await frames(page);
    const { y } = await overlayFacts(page);
    expect(y.shown, "a pointer at the box's edge holds the bar down it").toBe(true);
    expect(Math.abs(y.track.left - inner.left), `the bar held, ${y.track.left - inner.left} off the box's edge`).toBeLessThanOrEqual(1);
    await context.close();
  });
});

test("an overlay bar moved back in a box of any width stands at its edge at the end of the longest line, and shows to the box's last fraction of a pixel", async ({ playwright, browserName, launchOptions }) => {
  // A BOX'S SCALE IS READ OVER THE WIDTH IT IS LAID OUT AT. A share of a window
  // is seldom a whole number of pixels, and a box says its own width rounded:
  // the rounding was taken for a scale, and the further along a line the box
  // was scrolled the further off its edge the bar was moved back, 10.6 pixels
  // past it at the end of a line of 7,184 in WebKitGTK 2.52.4. With a scale of
  // its own around it too, and with the padding in the width and out of it. The
  // slip is made as in the tests above.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const off = {};
    for (const boxSizing of ["border-box", "content-box"]) {
      for (const transform of ["none", "scale(1.5)"]) {
        for (const inlineSize of ["calc(80.1 * var(--noctua-space-1))", "calc(80.15 * var(--noctua-space-1))"]) {
          await overlay(page, { wide: true, dir: "rtl", style: { inlineSize, boxSizing, transform, transformOrigin: "0 0", insetInline: "0 auto", border: "var(--noctua-space-1) solid", padding: "var(--noctua-space-2)" } });
          const read = await page.evaluate(async () => {
            const box = document.querySelector("#sb-overlay");
            box.querySelector(".nd-scrollbars").style.insetInlineStart = "auto";
            box.querySelector("p").style.inlineSize = "calc(120 * var(--noctua-space-64))";
            const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            await frames();
            box.scrollLeft = -1e6;
            await frames();
            const scale = new DOMMatrix(getComputedStyle(box).transform).a || 1;
            const edge = box.getBoundingClientRect();
            const track = box.querySelector('[data-nd-axis="y"]');
            const along = (track.getBoundingClientRect().left - edge.left) / scale - parseFloat(getComputedStyle(box).borderLeftWidth);
            return { scrolled: box.scrollLeft, whole: box.offsetWidth - edge.width / scale, along };
          });
          const label = `${boxSizing}, ${transform}, ${inlineSize}`;
          expect(read.scrolled, `${label}: scrolled far along, or this asks nothing`).toBeLessThan(-20000);
          expect(Math.abs(read.whole), `${label}: a width that is no whole number of pixels, or this asks nothing`).toBeGreaterThan(0.2);
          off[label] = Math.abs(read.along) < 1 ? "at its edge" : read.along;
        }
      }
    }
    expect(off, "where the bar down the box stands").toEqual(Object.fromEntries(Object.keys(off).map((label) => [label, "at its edge"])));

    // AND THE STRIP OF ITS EDGE GOES TO THE EDGE. What a box says it shows is
    // rounded down as well as up, and a pointer pushed to the end of a window
    // is past it by less than a pixel.
    for (const [axis, style] of [
      ["y", { inlineSize: "calc(80.1 * var(--noctua-space-1))" }],
      ["x", { blockSize: "calc(48.1 * var(--noctua-space-1))" }],
    ]) {
      await overlay(page, { wide: true, style });
      const shown = await page.evaluate(async (axis) => {
        const box = document.querySelector("#sb-overlay");
        const edge = box.getBoundingClientRect();
        const past = axis === "y" ? edge.width - box.clientWidth : edge.height - box.clientHeight;
        const at = axis === "y" ? [edge.right - 0.1, edge.top + 40] : [edge.left + 40, edge.bottom - 0.1];
        box.dispatchEvent(new PointerEvent("pointermove", { clientX: at[0], clientY: at[1] }));
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return { past, shown: box.querySelector(`[data-nd-axis="${axis}"]`).hasAttribute("data-nd-shown") };
      }, axis);
      expect(shown.past, `${axis}: the box is a fraction larger than it says, or this asks nothing`).toBeGreaterThan(0.2);
      expect(shown.shown, `${axis}: a pointer a tenth of a pixel in from the box's end`).toBe(true);
    }
    await context.close();
  });
});

test("a scroller laid out as a flow root, an inline block or a list item, or one that always scrolls, is given overlay bars", async ({ playwright, browserName, launchOptions }) => {
  // A BLOCK CONTAINER IS MORE THAN `display: block`. A list whose rows scroll
  // is a `list-item`, a pane that holds its floats a `flow-root`, a box set in
  // a line an `inline-block`, and each lays what it holds out as blocks, so
  // each is given its bars. So is a box that asks for scrollbars whatever it
  // holds, `overflow: scroll`, whose bar shows along the axis it scrolls and
  // not along the other.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const seen = await page.evaluate(async () => {
      const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const holder = document.createElement("div");
      Object.assign(holder.style, { position: "fixed", inset: "0", background: "var(--nc-color-surface)", zIndex: "var(--noctua-layer-tooltip)" });
      document.body.append(holder);
      const facts = {};
      for (const [kind, style] of Object.entries({
        "a flow root": { display: "flow-root" },
        "an inline block": { display: "inline-block" },
        "a list item": { display: "list-item" },
        "a box that always scrolls": { overflow: "scroll" },
      })) {
        const box = document.createElement("div");
        Object.assign(box.style, { overflow: "auto", inlineSize: "var(--noctua-space-48)", blockSize: "var(--noctua-space-32)" }, style);
        const inside = document.createElement("div");
        inside.style.blockSize = "calc(4 * var(--noctua-space-32))";
        box.append(inside);
        holder.append(box);
        const room = box.offsetWidth - box.clientWidth;
        box.setAttribute("data-nd-scrollbars", "overlay");
        const { enhanceScrollbars } = await import("/assets/scrollbars.js");
        enhanceScrollbars(box);
        await frames();
        box.scrollTop = 40;
        await frames();
        facts[kind] = {
          display: getComputedStyle(box).display,
          engine: room > 0,
          room: box.offsetWidth - box.clientWidth,
          shown: [...box.querySelectorAll(":scope > .nd-scrollbars > .nd-scrollbar[data-nd-shown]")].map((track) => track.dataset.ndAxis),
        };
        box.remove();
      }
      holder.remove();
      return facts;
    });
    const given = (display) => ({ display, engine: true, room: 0, shown: ["y"] });
    expect(seen, "each box's layout, whether the engine's bar took room in it, the room left it, and the bars shown as it scrolls down").toEqual({
      "a flow root": given("flow-root"),
      "an inline block": given("inline-block"),
      "a list item": given("list-item"),
      "a box that always scrolls": given("block"),
    });
    await context.close();
  });
});

test("a box whose bars were let go is given them again, and a page released with a box in it that was refused throws nothing", async ({ playwright, browserName, launchOptions }) => {
  // A ROUTER RELEASES A PAGE AND ENHANCES THE NEXT, a box they share among
  // them, and a box laid out as a grid for a while is a block again: each is
  // given its bars by the next call, as if it never had any. And a page is
  // released whole, the boxes that ask and were refused, a flex row, with it.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    const seen = await page.evaluate(async () => {
      const { enhanceScrollbars, releaseScrollbars } = await import("/assets/scrollbars.js");
      const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const box = document.querySelector("#sb-overlay");
      const shows = async () => {
        await frames();
        box.scrollTop = box.scrollTop ? 0 : 40;
        await frames();
        return box.querySelectorAll(":scope > .nd-scrollbars > .nd-scrollbar[data-nd-shown]").length;
      };
      const facts = { given: await shows() };
      const refused = document.createElement("div");
      refused.setAttribute("data-nd-scrollbars", "overlay");
      refused.style.display = "flex";
      box.before(refused);
      enhanceScrollbars();
      facts.refused = refused.childElementCount;
      try {
        releaseScrollbars();
        facts.threw = "";
      } catch (error) {
        facts.threw = String(error);
      }
      facts.released = box.querySelectorAll(".nd-scrollbars").length;
      enhanceScrollbars();
      facts.again = await shows();
      Object.assign(box.style, { display: "grid", gridTemplateColumns: "1fr 1fr" });
      await frames();
      facts.grid = box.querySelectorAll(".nd-scrollbars").length;
      box.style.display = "";
      enhanceScrollbars();
      facts.block = await shows();
      refused.remove();
      return facts;
    });
    expect(seen, "the bars shown as it scrolls, or held, at each turn, and what release threw").toEqual({
      given: 1,
      refused: 0,
      threw: "",
      released: 0,
      again: 1,
      grid: 0,
      block: 1,
    });
    await context.close();
  });
});

test("an overlay bar shows while its box scrolls, however it is scrolled, and goes a moment after", async ({ playwright, browserName, launchOptions }) => {
  // WHILE IT SCROLLS, ALONG THE AXIS THAT MOVED. A script's scroll, the wheel
  // and a key each show the bar down the box and not the one along its foot,
  // at once; a second later, with nothing moving, it goes, over the slow
  // duration. A box at rest asks for no frame at all.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { wide: true });
    await page.evaluate(() => {
      window.__sbFrames = 0;
      const ask = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        if (callback.name === "draw") window.__sbFrames += 1;
        return ask(callback);
      };
    });
    await page.waitForTimeout(IDLE / 2);
    const quiet = await page.evaluate(() => window.__sbFrames);
    expect(quiet, "a box at rest asks for no frame").toBe(0);

    const ways = {
      script: () => page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 40 })),
      wheel: async () => {
        const facts = await overlayFacts(page);
        await page.mouse.move(facts.inner.left + facts.client[0] / 2, facts.inner.top + facts.client[1] / 2);
        await page.mouse.wheel(0, 60);
      },
      key: async () => {
        await page.focus("#sb-overlay");
        await page.keyboard.press("PageDown");
      },
    };
    for (const [way, move] of Object.entries(ways)) {
      await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
      await page.mouse.move(0, 0);
      const before = (await overlayFacts(page)).scroll[1];
      await move();
      await page.waitForFunction((before) => document.querySelector("#sb-overlay").scrollTop !== before, before);
      const started = await page.evaluate(() => performance.now());
      await frames(page);
      const moving = await overlayFacts(page);
      expect(moving.y.shown, `${way}: the bar down the box shows`).toBe(true);
      expect(moving.x.shown, `${way}: the bar along its foot does not`).toBe(false);
      await page.waitForTimeout(IDLE / 2);
      expect((await overlayFacts(page)).y.shown, `${way}: still there half a second later`).toBe(true);
      await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
      const gone = (await page.evaluate(() => performance.now())) - started;
      expect(gone, `${way}: gone a second after the box stopped`).toBeGreaterThanOrEqual(IDLE - 50);
      expect(gone, `${way}: gone a second after the box stopped`).toBeLessThan(IDLE * 2);
      const fading = (await overlayFacts(page)).y.opacity;
      expect(fading, `${way}: fading out, not gone in a frame`).toBeGreaterThan(0);
    }
    // ALONG THE AXIS THAT MOVED SINCE THE BOX LAST SCROLLED, not since it was
    // given its bars: scrolled down, then across alone, it shows the bar along
    // its foot and not the one down it, and then down alone, the other way
    // round. A box that scrolls both ways, as one whose `overflow-y` alone is
    // `auto` does, meets this at its second scroll.
    for (const [axis, other, by] of [
      ["x", "y", { left: 40 }],
      ["y", "x", { top: 40 }],
    ]) {
      await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
      const before = (await overlayFacts(page)).scroll;
      expect(before[1], "the box was scrolled down, so this asks nothing").toBeGreaterThan(0);
      await page.evaluate((by) => document.querySelector("#sb-overlay").scrollBy(by), by);
      await page.waitForFunction(
        ([left, top]) => {
          const box = document.querySelector("#sb-overlay");
          return box.scrollLeft !== left || box.scrollTop !== top;
        },
        before,
      );
      await frames(page);
      const facts = await overlayFacts(page);
      expect({ [axis]: facts[axis].shown, [other]: facts[other].shown }, `scrolled along ${axis} alone, after ${other}: the bars shown`).toEqual({
        [axis]: true,
        [other]: false,
      });
    }
    await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
    await page.evaluate(() => {
      window.__sbFrames = 0;
    });
    await page.waitForTimeout(IDLE / 2);
    expect(await page.evaluate(() => window.__sbFrames), "at rest again: no frame").toBe(0);
    await context.close();
  });
});

test("an overlay bar stays shown through a scroll that lasts longer than its wait", async ({ playwright, browserName, launchOptions }) => {
  // THE WAIT STARTS AGAIN AT EVERY MOVE. A reader who holds a wheel, or drags
  // what the box holds, scrolls it without a break for longer than the second
  // a bar waits: the bar stays shown in every frame of that scroll, and goes a
  // second after it ends. A wait left from the scroll's first frame would take
  // it away in the middle, and every frame after would bring it back.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    await page.mouse.move(0, 0);
    const seen = await page.evaluate(
      (lasts) =>
        new Promise((done) => {
          const box = document.querySelector("#sb-overlay");
          const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
          const started = performance.now();
          let frames = 0;
          let first = null;
          let shownAt = 0;
          let hidden = 0;
          const next = () => {
            const now = performance.now();
            const shown = track.hasAttribute("data-nd-shown");
            if (shown && first === null) {
              first = frames;
              shownAt = now;
            } else if (!shown && first !== null) hidden += 1;
            if (now - started >= lasts) {
              done({ frames, first, shownFor: now - shownAt, hidden, scrolled: box.scrollTop, range: box.scrollHeight - box.clientHeight });
              return;
            }
            box.scrollTop += 1;
            frames += 1;
            requestAnimationFrame(next);
          };
          requestAnimationFrame(next);
        }),
      IDLE * 1.6,
    );
    expect(seen.scrolled, "the box scrolled to its end before the scroll was over, so this asks nothing").toBeLessThan(seen.range);
    expect(seen.first, "the bar never showed").not.toBeNull();
    expect(seen.first, "the bar showed late").toBeLessThanOrEqual(3);
    expect(seen.shownFor, "the scroll went on for less than the wait after the bar showed, so this asks nothing").toBeGreaterThan(IDLE * 1.25);
    expect(seen.hidden, `frames the bar was gone in, of ${seen.frames}`).toBe(0);
    await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
    await context.close();
  });
});

test("an overlay bar shows for a scroll a page makes in the frame its bars are drawn in", async ({ playwright, browserName, launchOptions }) => {
  // A SCROLL IS TOLD BY ITS EVENT, NOT BY WHAT A FRAME LAST READ. A page that
  // scrolls its box in a frame of its own, as a chat does to the end once a
  // row is put in, asks for that frame before anything of the bars' does, so
  // a frame the bars asked for in between, for the row or for a pointer
  // moving over the box, is drawn after the scroll and reads where it went.
  // The scroll's event comes a frame later; told against that read, it moved
  // nothing, and the bar never showed for it.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    const ways = {
      "a row put in": () => {
        const box = document.querySelector("#sb-overlay");
        requestAnimationFrame(() => {
          box.scrollTop = box.scrollHeight;
        });
        const row = document.createElement("p");
        row.textContent = "A row put in.";
        box.append(row);
      },
      "a pointer moving over the box": () => {
        const box = document.querySelector("#sb-overlay");
        requestAnimationFrame(() => {
          box.scrollTop += 40;
        });
        const { left, top, width, height } = box.getBoundingClientRect();
        box.dispatchEvent(
          new PointerEvent("pointermove", { bubbles: true, clientX: left + width / 2, clientY: top + height / 2 }),
        );
      },
    };
    for (const [way, scroll] of Object.entries(ways)) {
      await page.evaluate(() => {
        document.querySelector("#sb-overlay").scrollTop = 0;
      });
      // The bar that scroll shows, and its going.
      await frames(page);
      await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
      await page.mouse.move(0, 0);
      const before = (await overlayFacts(page)).scroll[1];
      await page.evaluate(scroll);
      // Whether the bar down the box shows in any of the ten frames after.
      const seen = await page.evaluate(
        () =>
          new Promise((done) => {
            const track = document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]');
            let shown = false;
            const next = (left) => {
              shown ||= track.hasAttribute("data-nd-shown");
              if (left) requestAnimationFrame(() => next(left - 1));
              else done(shown);
            };
            next(10);
          }),
      );
      const after = (await overlayFacts(page)).scroll[1];
      expect(after, `${way}: the page scrolled the box`).toBeGreaterThan(before);
      expect.soft(seen, `${way}: the bar down the box shows for the scroll`).toBe(true);
    }
    await context.close();
  });
});

/**
 * What of a box's style no layout decides, and so may be read as the box is
 * given its bars.
 */
const UNLAID = ["display", "position", "direction", "writingMode", "columnCount", "columnWidth", "overflowX", "overflowY"];

test("an overlay bar shows for a scroll made in the task that gives its box its bars", async ({ playwright, browserName, launchOptions }) => {
  // A CHAT IS GIVEN ITS BARS AND SCROLLED TO ITS END IN ONE BREATH, and the
  // scroll's event is told before the bars' first frame, with nothing read yet
  // of where the box stood. It is told from the box's start, so the bar down
  // the box shows for it, as it does for every scroll after.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { given: false });
    const seen = await page.evaluate(async () => {
      const box = document.querySelector("#sb-overlay");
      const { enhanceScrollbars } = await import("/assets/scrollbars.js");
      enhanceScrollbars(box);
      box.scrollTop = box.scrollHeight;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return { scrolled: box.scrollTop > 0, shown: box.querySelector('.nd-scrollbar[data-nd-axis="y"]').hasAttribute("data-nd-shown") };
    });
    expect(seen).toEqual({ scrolled: true, shown: true });
    await context.close();
  });
});

test("a box is given its overlay bars with nothing laid out: its style alone is read until their first frame", async ({ playwright, browserName, launchOptions }) => {
  // A SIZE OR A PLACE READ AS A BOX IS GIVEN ITS BARS IS A LAYOUT. WebKitGTK
  // 2.52.4 runs a module before the stylesheets in the page's head have
  // loaded, and a layout then makes every scroller's bar with no
  // `::-webkit-scrollbar` rule to read: where `enhanceScrollbars()` read
  // where the box stood as the README's own module called it, under a page
  // that asked for the drawn bar every scroller kept GTK's own for the life
  // of the page, the window's too, and the box drew GTK's bar beside its own.
  // WebKitGTK draws no frame before the sheets have come. Chromium draws a
  // bar afresh as a sheet comes, so what is held here is what the call reads:
  // no size and no place of any element, and of a style only what no layout
  // decides. The box is read in the first frame, and its bars work from then.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { wide: true, given: false });
    const called = await page.evaluate(async (unlaid) => {
      const box = document.querySelector("#sb-overlay");
      const { enhanceScrollbars } = await import("/assets/scrollbars.js");
      const reads = [];
      const styles = new Set();
      const undo = [];
      const spy = (proto, name) => {
        const own = Object.getOwnPropertyDescriptor(proto, name);
        if (!own) return;
        const told = { ...own };
        if (own.get) {
          told.get = function () {
            reads.push(name);
            return own.get.call(this);
          };
        } else if (typeof own.value === "function") {
          told.value = function (...args) {
            reads.push(name);
            return own.value.apply(this, args);
          };
        }
        Object.defineProperty(proto, name, told);
        undo.push(() => Object.defineProperty(proto, name, own));
      };
      // Every read and call of an element that lays the page out.
      for (const name of [
        "scrollTop",
        "scrollLeft",
        "scrollWidth",
        "scrollHeight",
        "clientTop",
        "clientLeft",
        "clientWidth",
        "clientHeight",
        "getBoundingClientRect",
        "getClientRects",
        "checkVisibility",
        "scroll",
        "scrollTo",
        "scrollBy",
        "scrollIntoView",
      ]) {
        spy(Element.prototype, name);
      }
      for (const name of ["offsetTop", "offsetLeft", "offsetWidth", "offsetHeight", "offsetParent", "innerText", "outerText", "focus"]) {
        spy(HTMLElement.prototype, name);
      }
      const computed = window.getComputedStyle;
      window.getComputedStyle = (element, pseudo) =>
        new Proxy(computed.call(window, element, pseudo), {
          get(style, key) {
            if (typeof key === "string") styles.add(key);
            const value = style[key];
            return typeof value === "function" ? value.bind(style) : value;
          },
        });
      try {
        enhanceScrollbars(box);
      } finally {
        window.getComputedStyle = computed;
        for (const one of undo) one();
      }
      return {
        reads,
        laid: [...styles].filter((name) => !unlaid.includes(name)),
        styles: [...styles],
        first: box.firstElementChild?.className ?? "",
      };
    }, UNLAID);
    expect(called.first, "the bars are put in the box as it is given them").toBe("nd-scrollbars");
    expect(called.styles, "the box's style is read as it is given its bars, so this asks nothing").toContain("display");
    expect(called.reads, "a size or a place read as the box is given its bars").toEqual([]);
    expect(called.laid, "a style a layout decides read as the box is given its bars").toEqual([]);
    await frames(page);
    await page.evaluate(() => {
      document.querySelector("#sb-overlay").scrollTop = 40;
    });
    await frames(page);
    const facts = await overlayFacts(page);
    expect({ y: facts.y.shown, x: facts.x.shown }, "scrolled down once its bars are drawn: the bars shown").toEqual({ y: true, x: false });
    await context.close();
  });
});

test("an overlay bar is told from where its box stood in the first frame its bars were drawn in", async ({ playwright, browserName, launchOptions }) => {
  // WHERE IT STOOD WHEN ITS BARS CAME, NOT ITS START. A box a page scrolled
  // down in a frame before it gave the box its bars, as a framework restores
  // a reader's place, and then scrolled across alone, moved along its foot
  // alone: it shows the bar along its foot and not the one down it. Told from
  // its start, its first scroll showed both.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { wide: true, given: false });
    await page.evaluate(() => {
      document.querySelector("#sb-overlay").scrollTop = 200;
    });
    // Its scroll's event comes, and is gone, before the bars do.
    await frames(page);
    await page.evaluate(async () => {
      const { enhanceScrollbars } = await import("/assets/scrollbars.js");
      enhanceScrollbars(document.querySelector("#sb-overlay"));
    });
    await frames(page);
    const given = await overlayFacts(page);
    expect(given.scroll, "the box was not scrolled down alone, so this asks nothing").toEqual([0, 200]);
    expect({ y: given.y.shown, x: given.x.shown }, "given its bars, nothing moved: the bars shown").toEqual({ y: false, x: false });
    await page.evaluate(() => {
      document.querySelector("#sb-overlay").scrollLeft = 30;
    });
    await page.waitForFunction(() => document.querySelector("#sb-overlay").scrollLeft === 30);
    await frames(page);
    const across = await overlayFacts(page);
    expect({ y: across.y.shown, x: across.x.shown }, "scrolled across alone once its bars came: the bars shown").toEqual({ y: false, x: true });
    await context.close();
  });
});

test("an overlay bar goes while a pointer moves over what its box holds, and a frame that shows none writes on none", async ({ playwright, browserName, launchOptions }) => {
  // THE WAIT IS OF THE BAR'S OWN, NOT OF EVERY FRAME. A reader who scrolls and
  // then moves the pointer over what the box holds, reading along it, asks for
  // a frame at every move, and the bar still goes a second after the scroll:
  // a wait each of those frames started again kept it over the words for as
  // long as the pointer moved. And a box whose bars do not show, as it grows
  // or a pointer crosses it, is measured and its bars are left as they are.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { wide: true });
    const seen = await page.evaluate(async (idle) => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const box = document.querySelector("#sb-overlay");
      const bars = box.querySelector(".nd-scrollbars");
      const { left, top, width, height } = box.getBoundingClientRect();
      const move = (at) =>
        box.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: left + width / 2 + (at % 40), clientY: top + height / 2 }));
      let written = 0;
      const watch = new MutationObserver((records) => {
        written += records.length;
      });
      watch.observe(bars, { attributes: true, subtree: true, childList: true });
      move(0);
      await frame();
      box.querySelector("p").style.blockSize = "calc(6 * var(--noctua-space-48))";
      move(1);
      await frame();
      watch.disconnect();
      box.scrollBy({ top: 40 });
      await frame();
      const shown = Boolean(bars.querySelector("[data-nd-shown]"));
      const started = performance.now();
      let gone = null;
      for (let at = 0; performance.now() - started < idle * 2; at += 1) {
        move(at);
        await frame();
        if (gone === null && !bars.querySelector("[data-nd-shown]")) gone = performance.now() - started;
      }
      return { written, shown, gone };
    }, IDLE);
    expect(seen.written, "written on bars that do not show, as the box grew and a pointer crossed it").toBe(0);
    expect(seen.shown, "scrolled, the bar did not show, so this asks nothing").toBe(true);
    expect(seen.gone, "the bar stayed for as long as a pointer moved over what the box holds").not.toBeNull();
    expect(seen.gone, "gone before its wait was over").toBeGreaterThan(IDLE / 2);
    await context.close();
  });
});

test("an overlay thumb stays in its track while its box is drawn past its ends, as a rubber band draws it", async ({ playwright, browserName, launchOptions }) => {
  // WEBKIT ON macOS DRAWS A BOX PAST ITS ENDS under a trackpad, and says so:
  // scrolled a little less than none at its start, a little more than all at
  // its end. The thumb stands at that end of its track, whole, and does not go
  // past it. Chromium scrolls a box no further than it reaches, so where the
  // box stands is said for it here.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    const seen = await page.evaluate(async () => {
      const box = document.querySelector("#sb-overlay");
      const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
      const range = box.scrollHeight - box.clientHeight;
      const facts = {};
      for (const [end, at] of [
        ["before its start", -40],
        ["past its end", range + 40],
      ]) {
        Object.defineProperty(box, "scrollTop", { configurable: true, get: () => at });
        box.dispatchEvent(new Event("scroll"));
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const [thumb, whole] = [track.firstElementChild.getBoundingClientRect(), track.getBoundingClientRect()];
        facts[end] = { shown: track.hasAttribute("data-nd-shown"), from: Math.round(thumb.top - whole.top), to: Math.round(whole.bottom - thumb.bottom) };
      }
      return { facts, free: Math.round(track.clientHeight - track.firstElementChild.offsetHeight) };
    });
    expect(seen.free, "the thumb is as long as its track, so this asks nothing").toBeGreaterThan(40);
    expect(seen.facts, "how far the thumb stands from its track's start and from its end").toEqual({
      "before its start": { shown: true, from: 0, to: seen.free },
      "past its end": { shown: true, from: seen.free, to: 0 },
    });
    await context.close();
  });
});

test("an overlay bar goes without a fade for a reader who asks for less motion", async ({ playwright, browserName, launchOptions }) => {
  // NO TRANSITION UNDER REDUCED MOTION. The bar fades over the slow duration,
  // which is none for a reader who asks for less motion: there it is gone in
  // the frame its wait ends, and its thumb grows under a pointer at once.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await overlay(page);
    await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 40 }));
    await frames(page);
    expect((await overlayFacts(page)).y.opacity, "shown").toBe(1);
    await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
    expect((await overlayFacts(page)).y.opacity, "gone at once").toBe(0);
    const durations = await page.evaluate(() =>
      [".nd-scrollbar", ".nd-scrollbar-thumb"].map(
        (selector) => getComputedStyle(document.querySelector(`#sb-overlay ${selector}`)).transitionDuration,
      ),
    );
    expect(durations, "nothing moves over time").toEqual(["0s", "0s"]);
    await context.close();
  });
});

test("an overlay bar fades away over the slow duration, and its thumb grows under a pointer over the base one", async ({ playwright, browserName, launchOptions }) => {
  // WHAT GOES IS SEEN TO GO, AND WHAT GROWS TO GROW, over the durations the
  // rest of the system moves at: read as the transitions the engine runs in
  // the frame the bar's wait ends and in the frame a pointer reaches it. It
  // shows at once, by none.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    await overlay(page, { wide: true });
    const token = await page.evaluate(() => {
      const mark = document.createElement("div");
      document.body.append(mark);
      const read = (name) => {
        mark.style.transitionDuration = `var(--noctua-duration-${name})`;
        return Number.parseFloat(getComputedStyle(mark).transitionDuration) * 1000;
      };
      const tokens = { base: read("base"), slow: read("slow") };
      mark.remove();
      return tokens;
    });
    expect(Math.min(token.base, token.slow), "the durations are more than none").toBeGreaterThan(0);
    const { inner, client } = await overlayFacts(page);
    /** The transitions a bar and its thumb run once `data-nd-shown` is written or taken off, or the pointer is on it. */
    const runs = (axis, until) =>
      page.evaluate(
        ([axis, until]) =>
          new Promise((done) => {
            const track = document.querySelector(`#sb-overlay .nd-scrollbar[data-nd-axis="${axis}"]`);
            const read = (element) => element.getAnimations().map((run) => [run.transitionProperty, run.effect.getTiming().duration]);
            const look = () => {
              const there = until === "hover" ? track.matches("[data-nd-shown]:hover") : track.hasAttribute("data-nd-shown") === (until === "shown");
              if (there) done({ track: read(track), thumb: read(track.firstElementChild) });
              else requestAnimationFrame(look);
            };
            look();
          }),
        [axis, until],
      );
    for (const [axis, at, side] of [
      ["y", [inner.right - sizes.bar / 2, inner.top + client[1] / 2], "width"],
      ["x", [inner.left + client[0] / 2, inner.bottom - sizes.bar / 2], "height"],
    ]) {
      await page.mouse.move(0, 0);
      await runs(axis, "gone");
      await page.mouse.move(inner.left + client[0] / 2, inner.top + client[1] / 2);
      const reached = runs(axis, "hover");
      await page.mouse.move(...at, { steps: 2 });
      expect(await reached, `along ${axis}: under a pointer`).toEqual({ track: [], thumb: [[side, token.base]] });
      const gone = runs(axis, "gone");
      await page.mouse.move(0, 0);
      expect((await gone).track, `along ${axis}: gone`).toEqual([["opacity", token.slow]]);
    }
    await context.close();
  });
});

test("an overlay bar shows while a pointer is at the box's edge, and its thumb drags and its track pages", async ({ playwright, browserName, launchOptions }) => {
  // UNDER A POINTER AT THE EDGE. A pointer over the strip the bar is drawn in
  // shows it and keeps it while it stays; the bar goes a second after it
  // leaves. Its thumb, under the pointer, grows to the track's thickness.
  // Dragged, the thumb follows the pointer and the box scrolls as far as the
  // thumb went, in the share its travel is of the box's, held while the
  // pointer is anywhere; pressed below the thumb or above it, or along the
  // box's foot right of it or left of it, the track scrolls the box toward
  // the press by most of what it shows, as a page key does.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    await overlay(page);
    const rest = await overlayFacts(page);
    const edge = { x: rest.inner.right - sizes.bar / 2, y: rest.inner.top + rest.client[1] / 2 };
    await page.mouse.move(rest.inner.left + rest.client[0] / 2, edge.y);
    await page.mouse.move(edge.x, edge.y, { steps: 2 });
    await frames(page);
    let facts = await overlayFacts(page);
    expect(facts.y.shown, "a pointer at the edge shows the bar").toBe(true);
    await page.waitForTimeout(IDLE * 1.5);
    facts = await overlayFacts(page);
    expect(facts.y.shown, "and keeps it while it stays").toBe(true);
    expect(facts.y.thumb.width, "the thumb under it as thick as the track").toBeCloseTo(sizes.bar, 0);

    // The thumb, dragged.
    const thumb = { x: facts.y.thumb.left + facts.y.thumb.width / 2, y: facts.y.thumb.top + facts.y.thumb.height / 2 };
    await page.mouse.move(thumb.x, thumb.y);
    await page.mouse.down();
    await frames(page);
    expect((await overlayFacts(page)).y.dragging, "dragged").toBe(true);
    const by = 30;
    await page.mouse.move(thumb.x - rest.client[0], thumb.y + by, { steps: 3 });
    await frames(page);
    facts = await overlayFacts(page);
    const travel = facts.y.track.height - facts.y.thumb.height;
    expect(Math.abs(facts.scroll[1] - (by * facts.range[1]) / travel), `the box scrolled as far as the thumb went: ${facts.scroll[1]}`).toBeLessThanOrEqual(1);
    expect(Math.abs(facts.y.thumb.top - facts.y.track.top - by), "and the thumb went with the pointer").toBeLessThanOrEqual(1);
    await page.waitForTimeout(IDLE * 1.5);
    expect((await overlayFacts(page)).y.shown, "held while dragged, the pointer off the box").toBe(true);
    await page.mouse.up();
    await frames(page);
    facts = await overlayFacts(page);
    expect(facts.y.dragging, "let go").toBe(false);
    await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });

    // The track, pressed below the thumb.
    await page.mouse.move(edge.x, rest.inner.bottom - sizes.bar);
    await frames(page);
    const before = (await overlayFacts(page)).scroll[1];
    await page.mouse.down();
    await page.mouse.up();
    await frames(page);
    facts = await overlayFacts(page);
    expect(Math.abs(facts.scroll[1] - before - facts.client[1] * 0.875), `a page down: ${before} to ${facts.scroll[1]}`).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.activeElement?.id ?? ""), "the press took no focus").not.toBe("sb-overlay");
    // And pressed above the thumb, a page up, back where it was.
    expect(facts.y.thumb.top - facts.y.track.top, "the thumb is at the top of its track, so this asks nothing").toBeGreaterThan(sizes.bar);
    const down = facts.scroll[1];
    await page.mouse.move(edge.x, rest.inner.top + sizes.bar / 2);
    await frames(page);
    await page.mouse.down();
    await page.mouse.up();
    await frames(page);
    facts = await overlayFacts(page);
    expect(Math.abs(down - facts.scroll[1] - facts.client[1] * 0.875), `a page up: ${down} to ${facts.scroll[1]}`).toBeLessThanOrEqual(1);
    await page.mouse.move(edge.x, rest.inner.bottom - sizes.bar);
    await frames(page);
    // Nor does a press of another button, which the bar does not answer: the
    // focus and the selection stay in a field outside the box that has them,
    // and the middle button's release pastes nothing there, which Linux's
    // paste of the primary selection did where the press alone was cancelled.
    await page.evaluate(() => {
      const field = document.createElement("input");
      field.id = "sb-field";
      field.value = "some words here";
      Object.assign(field.style, {
        position: "fixed",
        insetBlockStart: "var(--noctua-space-16)",
        insetInlineEnd: "var(--noctua-space-16)",
        zIndex: "var(--noctua-layer-tooltip)",
      });
      document.body.append(field);
      window.__sbField = [];
      for (const type of ["paste", "beforeinput", "input"]) field.addEventListener(type, () => window.__sbField.push(type));
      field.focus();
      field.setSelectionRange(0, 4);
    });
    await frames(page);
    expect((await overlayFacts(page)).y.shown, "the pointer at the edge shows the bar, so this asks nothing").toBe(true);
    await page.mouse.down({ button: "middle" });
    await page.mouse.up({ button: "middle" });
    await frames(page);
    expect(await page.evaluate(() => document.activeElement?.id ?? ""), "a middle press took no focus").not.toBe("sb-overlay");
    expect(
      await page.evaluate(() => {
        const field = document.getElementById("sb-field");
        return { focused: document.activeElement === field, value: field.value, selection: [field.selectionStart, field.selectionEnd], heard: window.__sbField };
      }),
      "a middle press took the field's focus or its selection, or pasted into it",
    ).toEqual({ focused: true, value: "some words here", selection: [0, 4], heard: [] });
    await page.evaluate(() => document.getElementById("sb-field").remove());

    // WHERE THE BOX READS FROM THE RIGHT the bar down it is drawn along its
    // left edge, and that is the strip a pointer shows it from, and drags its
    // thumb from; the right edge shows nothing.
    for (const [edge, shows] of [
      ["left", true],
      ["right", false],
    ]) {
      await page.mouse.move(0, 0);
      await overlay(page, { dir: "rtl" });
      const box = await overlayFacts(page);
      const x = edge === "left" ? box.inner.left + 2 : box.inner.right - 2;
      await page.mouse.move(box.inner.left + box.client[0] / 2, box.inner.top + box.client[1] / 2);
      await frames(page);
      expect((await overlayFacts(page)).y.shown, `rtl: a pointer in the middle shows the bar`).toBe(false);
      await page.mouse.move(x, box.inner.top + box.client[1] / 2, { steps: 2 });
      await frames(page);
      facts = await overlayFacts(page);
      expect(facts.y.shown, `rtl: a pointer at the ${edge} edge ${shows ? "shows no bar" : "shows the bar"}`).toBe(shows);
      if (!shows) continue;
      const held = { x: facts.y.thumb.left + facts.y.thumb.width / 2, y: facts.y.thumb.top + facts.y.thumb.height / 2 };
      await page.mouse.move(held.x, held.y);
      await page.mouse.down();
      await page.mouse.move(held.x, held.y + 30, { steps: 3 });
      await page.mouse.up();
      await frames(page);
      expect((await overlayFacts(page)).scroll[1], "rtl: the thumb dragged from the left edge scrolled nothing").toBeGreaterThan(0);
    }

    // LET GO OVER WHAT THE BOX HOLDS, AND NOTHING AFTER. The pointer leaves
    // no box and moves no more, so the drag's end alone asks for the frame
    // that starts the bar's wait: the bar goes a moment after, where it stayed
    // shown until the pointer next moved.
    await page.mouse.move(0, 0);
    await overlay(page);
    const box = await overlayFacts(page);
    await page.mouse.move(box.inner.left + box.client[0] / 2, box.inner.top + box.client[1] / 2);
    await page.mouse.move(box.inner.right - sizes.bar / 2, box.inner.top + box.client[1] / 2, { steps: 2 });
    await frames(page);
    facts = await overlayFacts(page);
    expect(facts.y.shown, "the pointer at the edge shows the bar, so this asks nothing").toBe(true);
    const grip = { x: facts.y.thumb.left + facts.y.thumb.width / 2, y: facts.y.thumb.top + facts.y.thumb.height / 2 };
    await page.mouse.move(grip.x, grip.y);
    await page.mouse.down();
    await page.mouse.move(box.inner.left + box.client[0] / 2, grip.y + 30, { steps: 3 });
    await frames(page);
    expect((await overlayFacts(page)).y.dragging, "dragged to over what the box holds, so this asks nothing").toBe(true);
    await page.mouse.up();
    await frames(page);
    expect((await overlayFacts(page)).y.dragging, "let go over what the box holds").toBe(false);
    await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });

    // ALONG ITS FOOT THE TRACK PAGES ACROSS: pressed right of the thumb, a
    // page toward the end, and left of it, a page back.
    await page.mouse.move(0, 0);
    await overlay(page, { wide: true });
    const wide = await overlayFacts(page);
    const foot = wide.inner.bottom - sizes.bar / 2;
    await page.mouse.move(wide.inner.left + wide.client[0] / 2, wide.inner.top + wide.client[1] / 2);
    await page.mouse.move(wide.inner.right - sizes.bar * 2, foot, { steps: 2 });
    await frames(page);
    facts = await overlayFacts(page);
    expect(facts.x.shown, "a pointer at the foot shows the bar along it, so this asks nothing").toBe(true);
    expect(facts.x.thumb.right, "the pointer is right of the thumb, so this asks nothing").toBeLessThan(wide.inner.right - sizes.bar * 2);
    await page.mouse.down();
    await page.mouse.up();
    await frames(page);
    facts = await overlayFacts(page);
    expect(Math.abs(facts.scroll[0] - facts.client[0] * 0.875), `a page right: 0 to ${facts.scroll[0]}`).toBeLessThanOrEqual(1);
    const right = facts.scroll[0];
    expect(facts.x.thumb.left - facts.x.track.left, "the thumb is at the left of its track, so this asks nothing").toBeGreaterThan(sizes.bar);
    await page.mouse.move(wide.inner.left + sizes.bar / 2, foot);
    await frames(page);
    await page.mouse.down();
    await page.mouse.up();
    await frames(page);
    facts = await overlayFacts(page);
    expect(Math.abs(right - facts.scroll[0] - facts.client[0] * 0.875), `a page left: ${right} to ${facts.scroll[0]}`).toBeLessThanOrEqual(1);
    await context.close();
  });
});

test("a pointer past an overlay box's edges shows no bar: over a panel the box holds that stands beyond it, or over the box's border", async ({ playwright, browserName, launchOptions }) => {
  // WHAT THE BOX HEARS IS NOT ALL INSIDE IT. A pointer over anything the box
  // holds reaches its listeners, and the panel of a menu, a select, a popover
  // or a tag picker stands `position: fixed` inside its trigger, so it may
  // overhang the box's end edge; a pointer over the box's own border is over
  // the box too. Neither is the strip a bar is drawn in. Read as past the
  // strip's inner edge, a pointer there showed the bar down the box, or the
  // one along its foot, and kept it shown while it stayed.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    const heard = () => page.evaluate(() => window.__sbHeard);
    const listen = () =>
      page.evaluate(() => {
        window.__sbHeard = 0;
        document.querySelector("#sb-overlay").addEventListener("pointermove", () => {
          window.__sbHeard += 1;
        });
      });
    const shownAt = async (point, what) => {
      await page.mouse.move(0, 0);
      await frames(page);
      const before = await heard();
      await page.mouse.move(point.x, point.y);
      await frames(page);
      expect(await heard(), `${what}: the box heard the pointer, so this asks nothing`).toBeGreaterThan(before);
      const facts = await overlayFacts(page);
      return { y: facts.y.shown, x: facts.x.shown };
    };
    const none = { y: false, x: false };

    // A panel the box holds, past its end edge, level with the middle of it.
    await overlay(page);
    await listen();
    const box = await overlayFacts(page);
    await page.evaluate(() => {
      const panel = document.createElement("div");
      panel.id = "sb-panel";
      Object.assign(panel.style, {
        position: "fixed",
        insetBlockStart: "var(--noctua-space-16)",
        insetInlineStart: "calc(var(--noctua-space-16) + var(--noctua-space-64) + var(--noctua-space-4))",
        inlineSize: "var(--noctua-space-16)",
        blockSize: "var(--noctua-space-48)",
        background: "var(--nc-color-surface)",
      });
      document.querySelector("#sb-overlay p").append(panel);
    });
    const panel = await page.evaluate(() => document.getElementById("sb-panel").getBoundingClientRect().toJSON());
    expect(panel.left, "the panel stands past the box's end edge, so this asks nothing").toBeGreaterThan(box.inner.right);
    const over = { x: panel.left + panel.width / 2, y: box.inner.top + box.client[1] / 2 };
    expect(await shownAt(over, "over the panel"), "over a panel the box holds, past its end edge").toEqual(none);
    await page.waitForTimeout(IDLE / 2);
    expect((await overlayFacts(page)).y.shown, "and a moment later").toBe(false);

    // The box's border, at its end edge, its foot, and its top at the end
    // edge, where the box reads from the left; at its left edge, where the
    // bar down a box that reads from the right is drawn.
    for (const dir of ["ltr", "rtl"]) {
      await page.mouse.move(0, 0);
      await overlay(page, { wide: true, dir, style: { border: "var(--noctua-space-3) solid" } });
      await listen();
      const edges = await overlayFacts(page);
      const border = edges.inner.left - (await page.evaluate(() => document.querySelector("#sb-overlay").getBoundingClientRect().left));
      expect(border, "the box has a border, so this asks nothing").toBeGreaterThan(sizes.bar);
      const middle = { x: edges.inner.left + edges.client[0] / 2, y: edges.inner.top + edges.client[1] / 2 };
      const points =
        dir === "ltr"
          ? [
              ["over its right border", { x: edges.inner.right + border / 2, y: middle.y }],
              ["over its foot's border", { x: middle.x, y: edges.inner.bottom + border / 2 }],
              ["over its top border, at its end edge", { x: edges.inner.right - sizes.bar / 2, y: edges.inner.top - border / 2 }],
            ]
          : [["over its left border", { x: edges.inner.left - border / 2, y: middle.y }]];
      for (const [where, point] of points) {
        expect(await shownAt(point, `${dir}, ${where}`), `${dir}: a pointer ${where}`).toEqual(none);
      }
      // And in the strip inside that border, the bar shows.
      const strip = dir === "ltr" ? edges.inner.right - sizes.bar / 2 : edges.inner.left + sizes.bar / 2;
      expect((await shownAt({ x: strip, y: middle.y }, `${dir}, in the strip`)).y, `${dir}: a pointer in the strip inside the border`).toBe(true);
    }
    await context.close();
  });
});

test("an overlay bar is drawn only along an axis its box scrolls, and pressed only by the primary button, and the back and forward buttons still go back and forward over it", async ({ playwright, browserName, launchOptions }) => {
  // WHAT THE BOX SCROLLS, NOT WHAT IT HOLDS. A box that hides what runs past
  // its width, `overflow-x: hidden` beside `overflow-y: auto`, as an info line
  // is, holds a row wider than it and scrolls none of it: no bar is drawn
  // along its foot under a pointer there, and a drag there moves nothing. And
  // a press of another button on a track, the middle one or the right one,
  // scrolls nothing, as the engine's own bar answers neither.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    await overlay(page, { wide: true, style: { overflowX: "hidden", overflowY: "auto" } });
    let rest = await overlayFacts(page);
    expect(rest.range[0], "the box holds nothing wider than it, so this asks nothing").toBeGreaterThan(0);
    const foot = { x: rest.inner.left + sizes.bar * 2, y: rest.inner.bottom - sizes.bar / 2 };
    await page.mouse.move(rest.inner.left + rest.client[0] / 2, rest.inner.top + rest.client[1] / 2);
    await page.mouse.move(foot.x, foot.y, { steps: 2 });
    await frames(page);
    let facts = await overlayFacts(page);
    expect(facts.x.shown, "a bar along the foot of a box that does not scroll along it").toBe(false);
    await page.mouse.down();
    await page.mouse.move(foot.x + rest.client[0] / 2, foot.y, { steps: 3 });
    await page.mouse.up();
    await frames(page);
    facts = await overlayFacts(page);
    expect(facts.scroll[0], "a drag along its foot scrolled what it hides").toBe(0);

    // And down it: a strip that scrolls across, `overflow-y: hidden`, holds
    // more than its height and scrolls none of it, so no bar is drawn down its
    // edge under a pointer there, and a press and a drag there move nothing.
    await overlay(page, { wide: true, style: { overflowX: "auto", overflowY: "hidden" } });
    rest = await overlayFacts(page);
    expect(rest.range[1], "the box holds nothing taller than it, so this asks nothing").toBeGreaterThan(0);
    const side = { x: rest.inner.right - sizes.bar / 2, y: rest.inner.top + sizes.bar * 2 };
    await page.mouse.move(rest.inner.left + rest.client[0] / 2, rest.inner.top + rest.client[1] / 2);
    await page.mouse.move(side.x, side.y, { steps: 2 });
    await frames(page);
    facts = await overlayFacts(page);
    expect(facts.y.shown, "a bar down a box that does not scroll down").toBe(false);
    await page.mouse.down();
    await page.mouse.move(side.x, side.y + rest.client[1] / 2, { steps: 3 });
    await page.mouse.up();
    await frames(page);
    facts = await overlayFacts(page);
    expect(facts.scroll[1], "a press and a drag down its edge scrolled what it hides").toBe(0);
    // In the corner that edge shares with its foot, the pointer is over the
    // foot's strip alone.
    expect(facts.x.shown, "no bar along its foot yet, so this asks something").toBe(false);
    await page.mouse.move(side.x, rest.inner.bottom - sizes.bar / 2, { steps: 2 });
    await frames(page);
    facts = await overlayFacts(page);
    expect({ x: facts.x.shown, y: facts.y.shown }, "the bars shown in the corner of a box that scrolls across alone").toEqual({ x: true, y: false });
    expect(Math.abs(facts.x.track.left - rest.inner.left), "the bar along its foot starts at its left edge").toBeLessThanOrEqual(1);
    expect(Math.abs(facts.x.track.right - rest.inner.right), "and ends at its right one, no other bar beside it").toBeLessThanOrEqual(1);

    // The track down the box, pressed below its thumb by the other buttons.
    await overlay(page);
    rest = await overlayFacts(page);
    const edge = { x: rest.inner.right - sizes.bar / 2, y: rest.inner.top + rest.client[1] / 2 };
    await page.mouse.move(rest.inner.left + rest.client[0] / 2, edge.y);
    await page.mouse.move(edge.x, rest.inner.bottom - sizes.bar, { steps: 2 });
    await frames(page);
    expect((await overlayFacts(page)).y.shown, "the pointer at the edge shows the bar, so this asks nothing").toBe(true);
    for (const button of ["middle", "right"]) {
      await page.mouse.down({ button });
      await page.mouse.up({ button });
      await frames(page);
      expect((await overlayFacts(page)).scroll[1], `a ${button} press on the track scrolled the box`).toBe(0);
    }
    // And the primary one does, so the press reached the track.
    await page.mouse.down();
    await page.mouse.up();
    await frames(page);
    expect((await overlayFacts(page)).scroll[1], "the primary press did not reach the track").toBeGreaterThan(0);

    // THE BACK AND THE FORWARD BUTTON go back and forward over a shown bar, as
    // over the engine's own: Chromium 150 goes nowhere on a cancelled release
    // of either, which a bar that cancelled every release but the primary
    // one's did. Neither is a button the page's mouse has, so the engine is
    // given them as a pointer of its own would.
    const at = { x: edge.x, y: rest.inner.bottom - sizes.bar };
    await page.evaluate(() => history.pushState(null, "", "#sb-history"));
    const cdp = await context.newCDPSession(page);
    for (const [button, buttons, hash] of [
      ["back", 8, ""],
      ["forward", 16, "#sb-history"],
    ]) {
      expect((await overlayFacts(page)).y.shown, `the pointer at the edge shows the bar before the ${button} press, so this asks nothing`).toBe(true);
      await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...at, button, buttons, clickCount: 1 });
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...at, button, buttons: 0, clickCount: 1 });
      await expect.poll(() => page.evaluate(() => location.hash), { message: `a ${button} press on the bar went nowhere`, timeout: 2000 }).toBe(hash);
    }
    await cdp.detach();
    await context.close();
  });
});

test("a selection dragged into an overlay bar's strip goes on under the bar, from what the box holds, from outside it and after its drag scrolls the box, and the bar takes a pointer again once let go", async ({ playwright, browserName, launchOptions }) => {
  // A PRESS THAT BEGAN OFF THE BARS GOES ON UNDER THEM. A reader drags a
  // selection from what the box holds into the strip of its edge, where the
  // bar shows for the pointer there or for the scroll the drag made past the
  // box's foot. Once the bar took the pointer, WebKitGTK 2.52.4 moved the
  // selection's end to the box's start, before the element the bars are in,
  // so the selection ran from the box's start to where the drag began. A
  // press made outside the box and dragged into the strip did the same.
  // Chromium kept the selection, so what is held here is what the engine
  // finds under the held press, which is what WebKitGTK selected to: what the
  // box holds, never the bar. Let go, with no move after, the bar takes the
  // pointer again, and so it does once a finger that panned the box is
  // cancelled, a touch that ends with no release.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    const under = ({ x, y }) =>
      page.evaluate(([x, y]) => {
        const hit = document.elementFromPoint(x, y);
        return hit?.closest(".nd-scrollbar") ? "the bar" : hit?.closest("#sb-overlay") ? "what the box holds" : "the page";
      }, [x, y]);
    const at = (facts) => ({ x: facts.inner.right - sizes.bar / 2, y: facts.inner.top + facts.client[1] / 2 });
    const content = (facts) => ({ x: facts.inner.left + sizes.bar * 4, y: facts.inner.top + sizes.bar * 3 });

    // From what the box holds, the bar shown by the pointer at the edge.
    await overlay(page);
    let rest = await overlayFacts(page);
    let edge = at(rest);
    await page.mouse.move(content(rest).x, content(rest).y);
    await page.mouse.down();
    await page.mouse.move(edge.x, edge.y, { steps: 4 });
    await frames(page);
    expect((await overlayFacts(page)).y.shown, "from what the box holds: the pointer at the edge shows the bar, so this asks something").toBe(true);
    expect(await under(edge), "from what the box holds: under the held press").toBe("what the box holds");
    await page.mouse.up();
    await frames(page);
    expect(await under(edge), "from what the box holds: let go, under the pointer").toBe("the bar");

    // From what the box holds, the bar shown by the scroll the drag makes past
    // the box's foot, and the pointer brought back up into the strip.
    await page.mouse.move(0, 0);
    await overlay(page);
    rest = await overlayFacts(page);
    edge = at(rest);
    await page.mouse.move(content(rest).x, content(rest).y);
    await page.mouse.down();
    await page.mouse.move(content(rest).x, rest.inner.bottom + sizes.bar * 4, { steps: 4 });
    await expect.poll(async () => (await overlayFacts(page)).scroll[1], { message: "the drag past the foot scrolled the box, so this asks nothing" }).toBeGreaterThan(0);
    await page.mouse.move(edge.x, edge.y, { steps: 4 });
    await frames(page);
    expect((await overlayFacts(page)).y.shown, "after the drag scrolled the box: the bar shows, so this asks something").toBe(true);
    expect(await under(edge), "after the drag scrolled the box: under the held press").toBe("what the box holds");
    await page.mouse.up();
    await frames(page);
    expect(await under(edge), "after the drag scrolled the box: let go, under the pointer").toBe("the bar");

    // From words outside the box, beside its end edge, dragged straight into
    // the strip, where the box hears no press begin.
    await page.mouse.move(0, 0);
    await overlay(page);
    rest = await overlayFacts(page);
    edge = at(rest);
    await page.evaluate(([left, top]) => {
      document.querySelector("#sb-outside")?.remove();
      const words = document.createElement("p");
      words.id = "sb-outside";
      words.textContent = "Words beside the box, which a reader selects.";
      Object.assign(words.style, {
        position: "fixed",
        left: `${left}px`,
        top: `${top}px`,
        margin: "0",
        background: "var(--nc-color-surface)",
        zIndex: "var(--noctua-layer-tooltip)",
      });
      document.body.append(words);
    }, [rest.inner.right + sizes.bar * 4, edge.y - sizes.bar]);
    await page.mouse.move(rest.inner.right + sizes.bar * 6, edge.y);
    await page.mouse.down();
    await page.mouse.move(edge.x, edge.y, { steps: 4 });
    await frames(page);
    expect((await overlayFacts(page)).y.shown, "from outside the box: the pointer at the edge shows the bar, so this asks something").toBe(true);
    expect(await page.evaluate(() => getSelection().toString().length), "from outside the box: the press began a selection, so this asks something").toBeGreaterThan(0);
    expect(await under(edge), "from outside the box: under the held press").toBe("what the box holds");
    await page.mouse.up();
    await frames(page);
    expect(await under(edge), "from outside the box: let go, under the pointer").toBe("the bar");
    await context.close();

    // A finger that pans what the box holds is cancelled, and the bar the pan
    // shows takes a pointer again.
    const touching = await browser.newContext({
      deviceScaleFactor: 1,
      viewport: { width: 1000, height: 700 },
      colorScheme: "light",
      locale: "en-US",
      hasTouch: true,
    });
    const tapped = await touching.newPage();
    await tapped.goto(url(PAGE.drawer));
    await overlay(tapped);
    rest = await overlayFacts(tapped);
    await tapped.evaluate(() => {
      window.__sbCancelled = 0;
      document.querySelector("#sb-overlay").addEventListener("pointercancel", () => (window.__sbCancelled += 1));
    });
    const cdp = await touching.newCDPSession(tapped);
    const finger = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y), id: 1 })) });
    const from = content(rest);
    await finger("touchStart", [[from.x, from.y + sizes.bar * 8]]);
    for (let step = 1; step <= 6; step += 1) await finger("touchMove", [[from.x, from.y + sizes.bar * (8 - step)]]);
    await finger("touchEnd", []);
    await expect.poll(() => tapped.evaluate(() => window.__sbCancelled), { message: "the pan was not cancelled, so this asks nothing" }).toBeGreaterThan(0);
    await tapped.waitForFunction(() => document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"][data-nd-shown]'));
    expect(
      await tapped.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest(".nd-scrollbar")), [at(rest).x, at(rest).y]),
      "after the cancelled pan, the bar takes no pointer",
    ).toBe(true);
    await cdp.detach();
    await touching.close();
  });
});

test("a press off an overlay bar is off it from the start, and one on it stays the bar's as it moves", async ({ playwright, browserName, launchOptions }) => {
  // FROM THE PRESS, NOT FROM ITS FIRST MOVE. A bar shown for a scroll is under
  // the pointer's first move where a reader presses what the box holds and
  // goes into the strip in one step, so the bars take no pointer once the
  // press is made. And a press on a bar is the bar's until it is let go: moved
  // along the track it was made on, its release is told to the bar, which
  // cancels a middle one before Linux pastes for it.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    await overlay(page);
    const rest = await overlayFacts(page);
    const edge = { x: rest.inner.right - sizes.bar / 2, y: rest.inner.bottom - sizes.bar * 3 };
    const under = () =>
      page.evaluate(({ x, y }) => {
        const shown = document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]').hasAttribute("data-nd-shown");
        return { shown, bar: Boolean(document.elementFromPoint(x, y)?.closest(".nd-scrollbar")) };
      }, edge);
    await page.mouse.move(rest.inner.left + sizes.bar * 4, rest.inner.top + sizes.bar * 3);
    await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 20 }));
    await frames(page);
    expect(await under(), "scrolled, the bar shows and takes the pointer, so this asks something").toEqual({ shown: true, bar: true });
    await page.mouse.down();
    expect(await under(), "pressed on what the box holds, before any move").toEqual({ shown: true, bar: false });
    await page.mouse.up();
    expect(await under(), "let go").toEqual({ shown: true, bar: true });

    await page.evaluate(() => {
      window.__sbReleased = [];
      addEventListener("mouseup", (event) => window.__sbReleased.push([Boolean(event.target.closest?.(".nd-scrollbar")), event.defaultPrevented]));
    });
    await page.mouse.move(edge.x, edge.y - sizes.bar, { steps: 2 });
    await frames(page);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(edge.x, edge.y, { steps: 3 });
    await frames(page);
    expect(await under(), "pressed on the bar with the middle button and moved along it").toEqual({ shown: true, bar: true });
    await page.mouse.up({ button: "middle" });
    expect(await page.evaluate(() => window.__sbReleased), "whether the release was the bar's, and cancelled").toEqual([[true, true]]);
    await context.close();
  });
});

test("an overlay thumb drags along each axis of a box that scrolls both ways, and one as long as its track takes the box to its end", async ({ playwright, browserName, launchOptions }) => {
  // EACH THUMB SCROLLS ITS OWN AXIS, OVER THE TRACK THE CORNER LEAVES IT, a
  // box that reads from the right among them: dragged, the thumb goes with the
  // pointer, the box as far as the thumb went from where it stood, and its
  // other axis nowhere. A box that asks for `scroll-behavior: smooth` goes with
  // it as the engine's own bar takes it, at once: glided to, each place a move
  // wrote was left for the next, and the thumb stood still under a pointer
  // that moved. And
  // in a box that shows less than a thumb's least the thumb is all the track,
  // so there is nowhere for it to go: a drag takes the box to the end it is
  // dragged toward, and back.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    const grab = async (axis) => {
      const { inner, client } = await overlayFacts(page);
      const middle = { x: inner.left + client[0] / 2, y: inner.top + client[1] / 2 };
      await page.mouse.move(middle.x, middle.y);
      const rtl = await page.evaluate(() => document.querySelector("#sb-overlay").dir === "rtl");
      const edge = axis === "x" ? { x: middle.x, y: inner.bottom - sizes.bar / 2 } : { x: rtl ? inner.left + sizes.bar / 2 : inner.right - sizes.bar / 2, y: middle.y };
      await page.mouse.move(edge.x, edge.y, { steps: 2 });
      await frames(page);
      const facts = await overlayFacts(page);
      expect(facts[axis].shown, `the bar along ${axis} shows, so this asks something`).toBe(true);
      const { thumb } = facts[axis];
      const at = { x: thumb.left + thumb.width / 2, y: Math.min(thumb.top + thumb.height / 2, inner.bottom - 1) };
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      return { facts, at };
    };
    for (const [dir, axis, by, scrollBehavior] of [
      ["ltr", "y", { x: 0, y: 30 }, "auto"],
      ["ltr", "x", { x: 30, y: 0 }, "auto"],
      ["rtl", "y", { x: 0, y: 30 }, "auto"],
      ["rtl", "x", { x: -30, y: 0 }, "auto"],
      ["ltr", "y", { x: 0, y: 30 }, "smooth"],
      ["rtl", "x", { x: -30, y: 0 }, "smooth"],
    ]) {
      await page.mouse.move(0, 0);
      await overlay(page, { wide: true, dir, style: { scrollBehavior } });
      await page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        box.scrollTo({ top: 40, left: box.dir === "rtl" ? -90 : 90, behavior: "instant" });
      });
      await frames(page);
      const { facts, at } = await grab(axis);
      await page.mouse.move(at.x + by.x, at.y + by.y, { steps: 3 });
      await frames(page);
      const after = await overlayFacts(page);
      await page.mouse.up();
      const long = axis === "y" ? "height" : "width";
      const start = axis === "y" ? "top" : "left";
      const travel = facts[axis].track[long] - facts[axis].thumb[long];
      const [index, moved] = axis === "y" ? [1, by.y] : [0, by.x];
      const label = `${dir}, along ${axis}${scrollBehavior === "smooth" ? ", in a box that glides" : ""}`;
      expect(Math.abs(after.scroll[index] - facts.scroll[index] - (moved * facts.range[index]) / travel), `${label}: the box scrolled from ${facts.scroll[index]} to ${after.scroll[index]}`).toBeLessThanOrEqual(1);
      expect(after.scroll[1 - index], `${label}: its other axis`).toBe(facts.scroll[1 - index]);
      expect(Math.abs(after[axis].thumb[start] - facts[axis].thumb[start] - moved), `${label}: the thumb went with the pointer`).toBeLessThanOrEqual(1);
    }

    await page.mouse.move(0, 0);
    await overlay(page, { style: { blockSize: "var(--noctua-space-6)" } });
    const { facts, at } = await grab("y");
    expect(facts.y.thumb.height, "the thumb is shorter than its track, so this asks nothing").toBeGreaterThanOrEqual(facts.y.track.height);
    await page.mouse.move(at.x, at.y + 3, { steps: 3 });
    await frames(page);
    const down = (await overlayFacts(page)).scroll[1];
    await page.mouse.move(at.x, at.y, { steps: 3 });
    await frames(page);
    const back = (await overlayFacts(page)).scroll[1];
    await page.mouse.up();
    expect({ down, back }, "dragged down, then back where it began").toEqual({ down: facts.range[1], back: 0 });
    await context.close();
  });
});

test("an overlay thumb dragged and let go by a lost capture is let go, and a thumb at its least length stays in its track", async ({ playwright, browserName, launchOptions }) => {
  // A DRAG ENDS HOWEVER ITS CAPTURE ENDS. A page that takes the pointer for
  // something else while a thumb is dragged takes its capture with it: the
  // thumb is let go, and its bar goes a second later, the pointer still
  // pressed and away from the box. And a box that holds sixty times what it
  // shows has a thumb of its least length, which ends where its track ends
  // once the box is scrolled to its end, and not past it.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    await overlay(page);
    const rest = await overlayFacts(page);
    const edge = { x: rest.inner.right - sizes.bar / 2, y: rest.inner.top + rest.client[1] / 2 };
    await page.mouse.move(rest.inner.left + rest.client[0] / 2, edge.y);
    await page.mouse.move(edge.x, edge.y, { steps: 2 });
    await frames(page);
    let facts = await overlayFacts(page);
    await page.evaluate(() => {
      document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]').addEventListener(
        "pointerdown",
        (event) => {
          window.__sbPointer = event.pointerId;
        },
        { once: true },
      );
    });
    await page.mouse.move(facts.y.thumb.left + facts.y.thumb.width / 2, facts.y.thumb.top + facts.y.thumb.height / 2);
    await page.mouse.down();
    await frames(page);
    expect((await overlayFacts(page)).y.dragging, "dragged, so this asks nothing").toBe(true);
    await page.evaluate(() => {
      document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]').releasePointerCapture(window.__sbPointer);
    });
    // The capture is lost as the pointer next moves, away from the box.
    await page.mouse.move(rest.inner.left - sizes.bar * 4, rest.inner.bottom + sizes.bar * 4, { steps: 2 });
    await frames(page);
    facts = await overlayFacts(page);
    expect(facts.y.dragging, "its capture lost, the thumb is still dragged").toBe(false);
    await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
    await page.mouse.up();

    // A PRESS WHOSE CAPTURE THE ENGINE REFUSES STARTS NO DRAG: a drag is the
    // pressed track's, and one it cannot hold would be heard by whatever the
    // pointer moves over next.
    await overlay(page);
    await page.mouse.move(rest.inner.left + rest.client[0] / 2, edge.y);
    await page.mouse.move(edge.x, edge.y, { steps: 2 });
    await frames(page);
    facts = await overlayFacts(page);
    await page.evaluate(() => {
      document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]').setPointerCapture = () => {
        throw new DOMException("The pointer is not held.", "NotFoundError");
      };
      window.addEventListener("error", (event) => event.preventDefault(), { once: true });
    });
    const pressed = { x: facts.y.thumb.left + facts.y.thumb.width / 2, y: facts.y.thumb.top + facts.y.thumb.height / 2 };
    await page.mouse.move(pressed.x, pressed.y);
    await page.mouse.down();
    await page.mouse.move(pressed.x, pressed.y + 30, { steps: 3 });
    await frames(page);
    facts = await overlayFacts(page);
    await page.mouse.up();
    expect({ dragging: facts.y.dragging, scroll: facts.scroll }, "a press whose capture was refused dragged the thumb").toEqual({
      dragging: false,
      scroll: [0, 0],
    });

    for (const axis of ["y", "x"]) {
      await overlay(page, { wide: true });
      await page.evaluate((axis) => {
        const inside = document.querySelector("#sb-overlay p");
        inside.style[axis === "y" ? "blockSize" : "inlineSize"] = "calc(60 * var(--noctua-space-64))";
      }, axis);
      await frames(page, 3);
      await page.evaluate((axis) => {
        const box = document.querySelector("#sb-overlay");
        if (axis === "y") box.scrollTop = box.scrollHeight;
        else box.scrollLeft = box.scrollWidth;
      }, axis);
      await page.waitForFunction((axis) => document.querySelector(`#sb-overlay .nd-scrollbar[data-nd-axis="${axis}"][data-nd-shown]`), axis);
      await frames(page, 3);
      const end = await page.evaluate((axis) => {
        const box = document.querySelector("#sb-overlay");
        const track = box.querySelector(`.nd-scrollbar[data-nd-axis="${axis}"]`);
        const thumb = track.firstElementChild;
        const style = getComputedStyle(thumb);
        const along = (part) => {
          const { top, bottom, left, right } = part.getBoundingClientRect();
          return axis === "y" ? { from: top, to: bottom } : { from: left, to: right };
        };
        return {
          least: Number.parseFloat(axis === "y" ? style.minHeight : style.minWidth),
          share: axis === "y" ? (box.clientHeight * box.clientHeight) / box.scrollHeight : (box.clientWidth * box.clientWidth) / box.scrollWidth,
          thumb: along(thumb),
          track: along(track),
        };
      }, axis);
      const what = `along ${axis}`;
      expect(end.share, `${what}: the share the box shows is not under the thumb's least, so this asks nothing`).toBeLessThan(end.least);
      const long = end.thumb.to - end.thumb.from;
      expect(Math.abs(long - end.least), `${what}: the thumb is ${long} long, its least ${end.least}`).toBeLessThan(0.5);
      expect(Math.abs(end.thumb.to - end.track.to), `${what}: the thumb ends at ${end.thumb.to}, its track at ${end.track.to}`).toBeLessThan(0.5);
    }
    await context.close();
  });
});

test("an overlay thumb is let go at its pointer's release or cancel where no lost capture is said, and a primary press on a bar sends the page no mousedown", async ({ playwright, browserName, launchOptions }) => {
  // A DRAG ENDS AT ITS POINTER'S LAST EVENT. Chromium 150 and WebKitGTK
  // 2.52.4 say the capture went right after a mouse's release, and that alone
  // ends a drag; the release and the cancel are heard as well, for an engine
  // slower to say it or one that does not, where the thumb stayed dragged
  // after the button came up and followed a pointer nothing pressed. Each is
  // given here as a page's own event, which lets no capture go, so only the
  // thumb's hearing of it ends the drag. AND A PRIMARY PRESS ON A SHOWN BAR
  // IS CANCELLED AS IT STARTS, so the engine sends the page no `mousedown`
  // for it: a page's own listener for one, as a menu that closes on a press
  // outside it, hears none, and the press still pages the box.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    const atEdge = async () => {
      const rest = await overlayFacts(page);
      const edge = { x: rest.inner.right - sizes.bar / 2, y: rest.inner.top + rest.client[1] / 2 };
      await page.mouse.move(rest.inner.left + rest.client[0] / 2, edge.y);
      await page.mouse.move(edge.x, edge.y, { steps: 2 });
      await frames(page);
      const facts = await overlayFacts(page);
      expect(facts.y.shown, "the pointer at the edge shows the bar, so this asks nothing").toBe(true);
      return { rest, edge, facts };
    };
    for (const type of ["pointerup", "pointercancel"]) {
      await overlay(page);
      const { facts } = await atEdge();
      await page.evaluate(() => {
        document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]').addEventListener(
          "pointerdown",
          (event) => {
            window.__sbPointer = event.pointerId;
          },
          { once: true },
        );
      });
      const thumb = { x: facts.y.thumb.left + facts.y.thumb.width / 2, y: facts.y.thumb.top + facts.y.thumb.height / 2 };
      await page.mouse.move(thumb.x, thumb.y);
      await page.mouse.down();
      await frames(page);
      expect((await overlayFacts(page)).y.dragging, `dragged before its ${type}, so this asks nothing`).toBe(true);
      await page.evaluate((type) => {
        document
          .querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]')
          .dispatchEvent(new PointerEvent(type, { pointerId: window.__sbPointer, pointerType: "mouse", isPrimary: true, bubbles: true }));
      }, type);
      await page.mouse.move(thumb.x, thumb.y + 30, { steps: 3 });
      await frames(page);
      const after = await overlayFacts(page);
      await page.mouse.up();
      expect({ dragging: after.y.dragging, scroll: after.scroll }, `after a ${type}, the thumb still dragged`).toEqual({
        dragging: false,
        scroll: [0, 0],
      });
    }

    await overlay(page);
    const { rest, edge } = await atEdge();
    await page.evaluate(() => {
      window.__sbHeard = [];
      const box = document.querySelector("#sb-overlay");
      for (const type of ["pointerdown", "mousedown"]) box.addEventListener(type, () => window.__sbHeard.push(type));
    });
    await page.mouse.move(edge.x, rest.inner.bottom - sizes.bar, { steps: 2 });
    await page.mouse.down();
    await page.mouse.up();
    await frames(page);
    expect(await page.evaluate(() => window.__sbHeard), "what the box heard of a primary press on its bar").toEqual(["pointerdown"]);
    expect((await overlayFacts(page)).scroll[1], "the primary press did not reach the track").toBeGreaterThan(0);
    await context.close();
  });
});

test("an overlay thumb in a track shorter than its least length stands at the track's start, wherever its box is scrolled", async ({ playwright, browserName, launchOptions }) => {
  // A BOX THAT SHOWS LESS THAN THE THUMB'S LEAST, `--noctua-space-8`. The
  // stylesheet keeps the thumb at its least, so it runs past the track's end,
  // where the box cuts it, and the whole edge the bar is drawn along reads as
  // the thumb. The script takes its length to be the track's, so it stands at
  // the track's start wherever the box is scrolled: placed by its least, it
  // would stand before the start by as far as the box is scrolled through.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { style: { blockSize: "var(--noctua-space-6)" } });
    for (const to of ["the start", "the middle", "the end"]) {
      await page.evaluate((to) => {
        const box = document.querySelector("#sb-overlay");
        const range = box.scrollHeight - box.clientHeight;
        box.scrollTop = { "the start": 1, "the middle": range / 2, "the end": range }[to];
      }, to);
      await page.waitForFunction(() => document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"][data-nd-shown]'));
      await frames(page, 3);
      const seen = await page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
        const thumb = track.firstElementChild;
        return {
          shows: box.clientHeight,
          least: Number.parseFloat(getComputedStyle(thumb).minHeight),
          thumb: thumb.getBoundingClientRect().toJSON(),
          track: track.getBoundingClientRect().toJSON(),
        };
      });
      expect(seen.shows, "the box shows less than the thumb's least, so this asks something").toBeLessThan(seen.least);
      expect(
        Math.abs(seen.thumb.top - seen.track.top),
        `scrolled to ${to}, the thumb starts at ${seen.thumb.top}, its track at ${seen.track.top}`,
      ).toBeLessThan(0.5);
    }
    await context.close();
  });
});

test("an overlay thumb held still by a finger keeps its bar, follows that finger alone while a second presses its track, and stays dragged once the second lifts", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // HELD STILL, A THUMB KEEPS ITS BAR. A finger hovers nothing, so the drag
  // alone holds the bar shown: past the wait of the scroll that showed it,
  // a finger that took the thumb and has not moved still has it under it,
  // where the bar went and stopped taking the pointer until the finger moved.
  //
  // A DRAG IS ITS POINTER'S. On a touch screen a second finger may press the
  // track while the first drags the thumb: the press pages once, as a press
  // on the track does, and the track holds that finger too, so its moves and
  // its lifting reach the track. Neither is the drag's: the box does not jump
  // to where the second finger went, and the thumb is still dragged by the
  // first once the second lifts.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const context = await browser.newContext({
      deviceScaleFactor: 1,
      viewport: { width: 1000, height: 700 },
      colorScheme: "light",
      locale: "en-US",
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(url(PAGE.drawer));
    await overlay(page);
    await page.evaluate(() => {
      const track = document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"]');
      window.__sbTouches = [];
      for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
        track.addEventListener(type, (event) => window.__sbTouches.push([type, event.pointerType, event.isPrimary]));
      }
      // A scroll shows the bar, which a finger cannot hover.
      document.querySelector("#sb-overlay").scrollTop = 1;
    });
    await page.waitForFunction(() => document.querySelector('#sb-overlay .nd-scrollbar[data-nd-axis="y"][data-nd-shown]'));
    const rest = await overlayFacts(page);
    const cdp = await context.newCDPSession(page);
    const touch = (type, points) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map(([x, y, id]) => ({ x: Math.round(x), y: Math.round(y), id })),
      });
    const seen = (type, primary) =>
      page.evaluate(([type, primary]) => window.__sbTouches.filter((one) => one[0] === type && one[2] === primary).length, [type, primary]);
    const scrolled = async () => (await overlayFacts(page)).scroll[1];

    // The first finger takes the thumb.
    const first = [rest.y.thumb.left + rest.y.thumb.width / 2, rest.y.thumb.top + rest.y.thumb.height / 2, 1];
    await touch("touchStart", [first]);
    await expect.poll(async () => (await overlayFacts(page)).y.dragging, { message: "the first finger did not take the thumb" }).toBe(true);
    // It holds still for longer than the bar waits.
    await page.waitForTimeout(IDLE * 1.5);
    const held = await overlayFacts(page);
    expect({ shown: held.y.shown, dragging: held.y.dragging, opacity: held.y.opacity }, "held still under a finger, the thumb's bar").toEqual({
      shown: true,
      dragging: true,
      opacity: 1,
    });
    const start = await scrolled();
    const travel = rest.y.track.height - rest.y.thumb.height;

    // The second presses the track below the thumb, which pages once.
    const second = [rest.y.track.left + rest.y.track.width / 2, rest.y.track.bottom - 4, 2];
    await touch("touchStart", [first, second]);
    await expect.poll(scrolled, { message: "the second finger's press did not page" }).toBeGreaterThan(start + rest.client[1] / 2);
    const paged = await scrolled();

    // It moves up the track, and the box stays where the press left it.
    const moves = await seen("pointermove", false);
    await touch("touchMove", [first, [second[0], second[1] - 30, 2]]);
    await expect.poll(() => seen("pointermove", false), { message: "the second finger's move did not reach the track" }).toBeGreaterThan(moves);
    await frames(page);
    expect(await scrolled(), "the box went where the second finger went").toBe(paged);

    // It lifts, and the first still drags the thumb. A touch ends with the
    // points it lifts.
    await touch("touchEnd", [[second[0], second[1] - 30, 2]]);
    await expect.poll(() => seen("pointerup", false), { message: "the second finger did not lift" }).toBeGreaterThan(0);
    await frames(page);
    expect((await overlayFacts(page)).y.dragging, "the second finger's lifting let the first's drag go").toBe(true);
    const by = 20;
    await touch("touchMove", [[first[0], first[1] + by, 1]]);
    await expect
      .poll(async () => Math.abs((await scrolled()) - (start + (by * rest.range[1]) / travel)), {
        message: "the box did not follow the first finger once the second lifted",
      })
      .toBeLessThanOrEqual(1);
    await touch("touchEnd", [[first[0], first[1] + by, 1]]);
    await expect.poll(async () => (await overlayFacts(page)).y.dragging, { message: "lifted, the thumb is still dragged" }).toBe(false);
    await context.close();
  });
});

test("an overlay bar's thumb follows what its box holds as it grows, a child it had and one put in later", async ({ playwright, browserName, launchOptions }) => {
  // WHAT THE BOX HOLDS IS HEARD. A footer's line or a drawer's list changes
  // what it holds while its bar shows: the thumb is as long as the share of
  // the box it shows, the frame after the box holds four times as much, with
  // no scroll between, whether what grew was there when the bars were given
  // or was put in the box after.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const grows = (later) =>
      page.evaluate(async (later) => {
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
            next(count);
          });
        const box = document.querySelector("#sb-overlay");
        let inside = box.querySelector("p");
        if (later) {
          // The box's own child holds nothing, and the one put in holds a
          // third more than the box shows.
          inside.style.blockSize = "0";
          inside = document.createElement("div");
          inside.style.blockSize = "var(--noctua-space-64)";
          box.append(inside);
          await frames(3);
        }
        const from = inside.getBoundingClientRect().height;
        box.scrollTop = 10;
        await frames(3);
        const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
        const thumb = track.firstElementChild;
        const before = thumb.getBoundingClientRect().height;
        inside.style.blockSize = `${from * 4}px`;
        await frames(3);
        const least = Number.parseFloat(getComputedStyle(thumb).minHeight) || 0;
        return {
          shown: track.hasAttribute("data-nd-shown"),
          before,
          after: thumb.getBoundingClientRect().height,
          expected: Math.min(box.clientHeight, Math.max(least, (box.clientHeight * box.clientHeight) / box.scrollHeight)),
        };
      }, later);
    for (const [what, later] of [
      ["a child it had", false],
      ["a child put in later", true],
    ]) {
      await overlay(page);
      const read = await grows(later);
      expect(read.shown, `${what}: the bar still shows`).toBe(true);
      expect(read.after, `${what}: the thumb is shorter for what the box holds now`).toBeLessThan(read.before - 1);
      expect(Math.abs(read.after - read.expected), `${what}: the thumb is ${read.after}, the share the box shows is ${read.expected}`).toBeLessThan(0.5);
    }

    // CHILDREN TAKEN OUT, as a list filtered or a notice dismissed: no size the
    // box or a child that stays has changes, and the thumb is as long as the
    // share the box shows of what it holds now. What leaves is no longer
    // watched.
    await overlay(page);
    const out = await page.evaluate(async () => {
      const frames = (count) =>
        new Promise((done) => {
          const next = (left) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
          next(count);
        });
      const box = document.querySelector("#sb-overlay");
      box.querySelector("p").remove();
      const children = [0, 1, 2, 3].map(() => {
        const child = document.createElement("div");
        child.style.blockSize = "var(--noctua-space-48)";
        box.append(child);
        return child;
      });
      await frames(3);
      box.scrollTop = 10;
      await frames(3);
      const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
      const thumb = track.firstElementChild;
      const before = thumb.getBoundingClientRect().height;
      const unwatched = [];
      const unobserve = ResizeObserver.prototype.unobserve;
      ResizeObserver.prototype.unobserve = function (target) {
        unwatched.push(target);
        return unobserve.call(this, target);
      };
      try {
        children[2].remove();
        children[3].remove();
        await frames(3);
      } finally {
        ResizeObserver.prototype.unobserve = unobserve;
      }
      const least = Number.parseFloat(getComputedStyle(thumb).minHeight) || 0;
      return {
        shown: track.hasAttribute("data-nd-shown"),
        before,
        after: thumb.getBoundingClientRect().height,
        expected: Math.min(box.clientHeight, Math.max(least, (box.clientHeight * box.clientHeight) / box.scrollHeight)),
        unwatched: [children[2], children[3]].map((child) => unwatched.includes(child)),
      };
    });
    expect(out.shown, "children taken out: the bar still shows").toBe(true);
    expect(out.after, "children taken out: the thumb is longer for what the box holds now").toBeGreaterThan(out.before + 1);
    expect(Math.abs(out.after - out.expected), `children taken out: the thumb is ${out.after}, the share the box shows is ${out.expected}`).toBeLessThan(0.5);
    expect(out.unwatched, "children taken out are still watched").toEqual([true, true]);

    // SHRUNK BELOW ITS HEIGHT WHILE ITS BAR SHOWS, a box that no longer scrolls
    // shows no bar, at once and not a moment after.
    await overlay(page);
    const shrunk = await page.evaluate(async () => {
      const frames = (count) =>
        new Promise((done) => {
          const next = (left) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
          next(count);
        });
      const box = document.querySelector("#sb-overlay");
      const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
      box.scrollTop = 20;
      await frames(3);
      const before = track.hasAttribute("data-nd-shown");
      box.querySelector("p").style.blockSize = "0";
      await frames(3);
      return { before, after: track.hasAttribute("data-nd-shown"), scrolls: box.scrollHeight - box.clientHeight };
    });
    expect(shrunk.before, "scrolled, the bar shows, so this asks nothing").toBe(true);
    expect(shrunk.scrolls, "the box still scrolls, so this asks nothing").toBeLessThan(1);
    expect(shrunk.after, "shrunk below its height, the box still shows its bar").toBe(false);
    await context.close();
  });
});

test("a box with overlay bars and nothing to scroll shows none and scrolls by nothing they add, whatever its height rounds to", async ({ playwright, browserName, launchOptions }) => {
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    // WHAT A BOX SAYS IS ROUNDED, what it holds and what it shows apart:
    // WebKitGTK 2.52.4 at 120 dots an inch said 103 and 102 of a box 102.4
    // pixels tall that no wheel moved, and a bar as tall as the box showed
    // under a pointer at its edge, on 12 of 36 boxes of one to twelve lines.
    // This browser rounds the two alike, so the box is told to say it here; and
    // one that hides two pixels shows its bars.
    for (const [more, shown] of [
      [1, false],
      [2, true],
    ]) {
      for (const [axis, says, of] of [
        ["y", "scrollHeight", "clientHeight"],
        ["x", "scrollWidth", "clientWidth"],
      ]) {
        await overlay(page, { style: { blockSize: "auto" } });
        const read = await page.evaluate(
          async ({ axis, says, of, more }) => {
            const frames = (count) =>
              new Promise((done) => {
                const next = (left) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
                next(count);
              });
            const box = document.querySelector("#sb-overlay");
            Object.defineProperty(box, says, { get: () => box[of] + more });
            const edge = box.getBoundingClientRect();
            const middle = [(edge.left + edge.right) / 2, (edge.top + edge.bottom) / 2];
            const at = axis === "y" ? [edge.right - 2, middle[1]] : [middle[0], edge.bottom - 2];
            box.dispatchEvent(new PointerEvent("pointermove", { clientX: at[0], clientY: at[1] }));
            await frames(2);
            return box.querySelector(`.nd-scrollbar[data-nd-axis="${axis}"]`).hasAttribute("data-nd-shown");
          },
          { axis, says, of, more },
        );
        expect(read, `${axis}: a box that says it hides ${more} pixels, a pointer at its edge`).toBe(shown);
      }
    }

    // AND THE BARS STAND INSIDE WHAT IT SHOWS. The height a box says rounds up
    // as well as down, and a track as tall as it ran past the foot of one 73.6
    // pixels tall, which in WebKitGTK at a fractional zoom was a pixel more to
    // scroll: on 30 of 96 boxes that scroll across alone at 120 dots an inch.
    // A box of one line is shorter than a thumb's least, and a thumb no bar
    // shows gave it the difference to scroll, here and there alike.
    const tall = "calc(4.6 * var(--noctua-space-4))"; // 73.6 pixels
    const edged = { blockSize: tall, border: "thin solid", padding: "calc(0.2 * var(--noctua-space-4))" };
    for (const [name, style] of [
      ["73.6 pixels tall", { blockSize: tall }],
      ["73.6 pixels tall, its border and padding in it", { ...edged, boxSizing: "border-box" }],
      ["73.6 pixels tall and a border and a padding", { ...edged, boxSizing: "content-box" }],
      ["of one line", { blockSize: "auto" }],
    ]) {
      await overlay(page, { wide: true, style, given: false });
      const read = await page.evaluate(async () => {
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
            next(count);
          });
        const box = document.querySelector("#sb-overlay");
        const inside = box.querySelector("p");
        inside.textContent = "";
        Object.assign(inside.style, { marginBlock: "0", blockSize: "calc(5 * var(--noctua-space-1))" });
        const range = () => box.scrollHeight - box.clientHeight;
        const before = range();
        const { enhanceScrollbars } = await import("/assets/scrollbars.js");
        enhanceScrollbars(box);
        await frames(3);
        box.scrollTop = 9;
        const moved = box.scrollTop;
        const foot = box.getBoundingClientRect().bottom - (Number.parseFloat(getComputedStyle(box).borderBottomWidth) || 0);
        const down = box.querySelector('.nd-scrollbar[data-nd-axis="y"]').getBoundingClientRect();
        const across = box.querySelector('.nd-scrollbar[data-nd-axis="x"]').getBoundingClientRect();
        return { before, after: range(), moved, past: [down.bottom - foot, across.bottom - foot], across: box.scrollWidth > box.clientWidth };
      });
      expect({ before: read.before, across: read.across }, `${name}: it scrolls across alone, or this asks nothing`).toEqual({ before: 0, across: true });
      expect({ after: read.after, moved: read.moved }, `${name}: its bars gave it something to scroll down`).toEqual({ after: 0, moved: 0 });
      for (const past of read.past) {
        expect(past, `${name}: a track past its foot`).toBeLessThan(0.05);
        expect(past, `${name}: a track that ends a pixel or more short of its foot`).toBeGreaterThan(-1);
      }
    }

    // AND A THUMB GOES TO THE END OF THAT TRACK and no further: placed along
    // the height the box says, it ran a pixel past the track, which cuts it,
    // and dragged to the track's end it left the box short of its own.
    await overlay(page, { style: { blockSize: tall } });
    const ends = () =>
      page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
        const { left, top, width, height, bottom } = track.firstElementChild.getBoundingClientRect();
        const along = track.getBoundingClientRect();
        return { at: [left + width / 2, top + height / 2], free: along.height - height, past: bottom - along.bottom, top: box.scrollTop, range: box.scrollHeight - box.clientHeight };
      });
    await page.evaluate(() => (document.querySelector("#sb-overlay").scrollTop = 1e6));
    await frames(page);
    const end = await ends();
    expect(end.top, "the box scrolled to its end, or this asks nothing").toBeGreaterThan(100);
    expect(Math.abs(end.past), `at the end of the box, a thumb ${end.past} past its track`).toBeLessThan(0.05);
    await page.evaluate(() => (document.querySelector("#sb-overlay").scrollTop = 0));
    await frames(page);
    const { at, free } = await ends();
    await page.mouse.move(at[0], at[1]);
    await page.mouse.down();
    await page.mouse.move(at[0], at[1] + free, { steps: 4 });
    const dragged = await ends();
    await page.mouse.up();
    expect(dragged.range - dragged.top, "a thumb dragged to its track's end left the box short of its own").toBeLessThan(2);
    await context.close();
  });
});

test("an overlay bar on a box drawn under a transform is shown at its drawn edge, stands there, and its thumb drags as far as it is drawn", async ({ playwright, browserName, launchOptions }) => {
  // A RECTANGLE IS WHERE A BOX IS DRAWN, scaled by the transform around it,
  // and what the box says of its room is in its own pixels. So the strip of
  // the edge a pointer shows the bar from, where the bars stand in a padded
  // and bordered box, and how far a drag scrolls are all read in the box's
  // own pixels and the scale it is drawn at: under `scale(1.5)` the bar shows
  // under a pointer at the drawn edge, stands along it, and a thumb dragged
  // 30 pixels scrolls as far as a thumb drawn that much farther along its
  // track goes.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { padded: true });
    const drawn = () =>
      page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        const style = getComputedStyle(box);
        const outer = box.getBoundingClientRect();
        const scale = outer.width / box.offsetWidth;
        const left = outer.left + Number.parseFloat(style.borderLeftWidth) * scale;
        const top = outer.top + Number.parseFloat(style.borderTopWidth) * scale;
        const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]');
        const rect = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height });
        return {
          scale,
          inner: { left, top, right: left + box.clientWidth * scale, bottom: top + box.clientHeight * scale },
          scroll: box.scrollTop,
          range: box.scrollHeight - box.clientHeight,
          shown: track.hasAttribute("data-nd-shown"),
          track: rect(track.getBoundingClientRect()),
          thumb: rect(track.firstElementChild.getBoundingClientRect()),
        };
      });
    await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      box.style.border = "var(--noctua-space-1) solid";
      box.style.transformOrigin = "0 0";
      box.style.transform = "scale(1.5)";
    });
    await frames(page, 3);
    const sizes = await thickness(page);
    const rest = await drawn();
    expect(rest.scale, "drawn half as large again").toBeCloseTo(1.5, 3);
    expect(rest.shown, "at rest, no bar").toBe(false);
    // A pointer in the drawn edge's strip, past where the box's own pixels
    // would end it.
    const edge = { x: rest.inner.right - (sizes.bar * rest.scale) / 2, y: rest.inner.top + (rest.inner.bottom - rest.inner.top) / 2 };
    await page.mouse.move(rest.inner.left + 4, edge.y);
    await page.mouse.move(edge.x, edge.y, { steps: 2 });
    await frames(page);
    let facts = await drawn();
    expect(facts.shown, "a pointer at the drawn edge shows the bar").toBe(true);
    expect(Math.abs(facts.track.right - facts.inner.right), `the bar stands along the drawn edge: ${facts.track.right} and ${facts.inner.right}`).toBeLessThanOrEqual(1);
    expect(Math.abs(facts.track.top - facts.inner.top), `and from the drawn top: ${facts.track.top} and ${facts.inner.top}`).toBeLessThanOrEqual(1);

    const thumb = { x: facts.thumb.left + facts.thumb.width / 2, y: facts.thumb.top + facts.thumb.height / 2 };
    await page.mouse.move(thumb.x, thumb.y);
    await page.mouse.down();
    await frames(page);
    const by = 30;
    await page.mouse.move(thumb.x, thumb.y + by, { steps: 3 });
    await frames(page);
    facts = await drawn();
    const travel = facts.track.height - facts.thumb.height;
    expect(Math.abs(facts.scroll - (by * facts.range) / travel), `the box scrolled as far as the drawn thumb went: ${facts.scroll}`).toBeLessThanOrEqual(1);
    await page.mouse.up();
    await context.close();
  });
});

test("an overlay bar follows its box as it is given another height and other padding, in one frame however much is told, and keeps it as a framework writes its ask or its children again", async ({ playwright, browserName, launchOptions }) => {
  // THE BOX MOVES UNDER ITS BARS. A drawer dragged taller, or a density that
  // pads it otherwise, changes no size of what the box holds: the bar runs to
  // the box's new foot and stands at its edges the frame after, with no scroll
  // between. Padded otherwise, a box whose size has its padding in it changes
  // the size of its content, and one whose size has it out, as on a page that
  // sets no `box-sizing`, the size of its borders alone. A wheel turned over a
  // pointer that moves tells the bars many times in a frame, and they ask for
  // one. And a framework that draws the box again writes the ask it had, which
  // is no change of it, and may write its children without the bars, which are
  // put back and go on hearing how the box is laid out: turned into a flex row
  // after, it lets them go.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    await overlay(page, { wide: true, padded: true });
    await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 20, left: 20 }));
    await frames(page);
    // Shown afresh before each change and not once for them all: a bar goes a
    // second after the last scroll, and ten readings took as long on a machine
    // with other work. By a pixel down and across and then back, and the change
    // comes once that scroll is drawn, so nothing scrolls after it.
    let by = 1;
    const change = async (style) => {
      by = -by;
      await page.evaluate((by) => document.querySelector("#sb-overlay").scrollBy({ top: by, left: by }), by);
      await frames(page, 3);
      await page.evaluate((style) => Object.assign(document.querySelector("#sb-overlay").style, style), style);
      await frames(page, 3);
    };
    const stands = async (what) => {
      const { inner, y, x } = await overlayFacts(page);
      expect({ y: y.shown, x: x.shown }, `${what}: the bars show, so this asks something`).toEqual({ y: true, x: true });
      const edges = { top: y.track.top - inner.top, right: y.track.right - inner.right, bottom: y.track.bottom + sizes.bar - inner.bottom, left: x.track.left - inner.left, foot: x.track.bottom - inner.bottom, end: x.track.right + sizes.bar - inner.right };
      for (const [edge, off] of Object.entries(edges)) expect(Math.abs(off), `${what}: the bars stand ${off} off the box's ${edge}`).toBeLessThanOrEqual(1);
    };
    await stands("as it was given them");
    await change({ blockSize: "var(--noctua-space-64)" });
    await stands("made taller");
    for (const boxSizing of ["border-box", "content-box"]) {
      for (const padding of ["var(--noctua-space-1)", "var(--noctua-space-1) var(--noctua-space-8) var(--noctua-space-1) var(--noctua-space-1)", "var(--noctua-space-1) var(--noctua-space-8) var(--noctua-space-1) var(--noctua-space-6)", "var(--noctua-space-6) var(--noctua-space-8) var(--noctua-space-4) var(--noctua-space-6)"]) {
        await change({ boxSizing, padding });
        await stands(`a ${boxSizing} padded by ${padding}`);
      }
    }

    const seen = await page.evaluate(async () => {
      const box = document.querySelector("#sb-overlay");
      const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const held = () => box.querySelectorAll(":scope > .nd-scrollbars").length;
      let asked = 0;
      const ask = window.requestAnimationFrame;
      window.requestAnimationFrame = (callback) => {
        if (callback.name === "draw") asked += 1;
        return ask.call(window, callback);
      };
      for (let at = 0; at < 5; at += 1) {
        box.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: at, clientY: at }));
        box.dispatchEvent(new Event("scroll"));
      }
      window.requestAnimationFrame = ask;
      const bars = box.querySelector(".nd-scrollbars");
      await frame();
      box.setAttribute("data-nd-scrollbars", "overlay");
      await frame();
      const same = box.firstChild === bars && held();
      bars.remove();
      await frame();
      const back = box.firstChild === bars && held();
      // The child as wide in the row as it was, so the bars alone tell.
      Object.assign(box.querySelector("p").style, { inlineSize: "100%", flex: "none" });
      await frame();
      box.style.display = "flex";
      await frame();
      return { asked, same, back, flex: held() };
    });
    expect(seen, "frames asked for ten events told at once, and the bars held as its ask is written again, as they are taken away, and as it turns into a flex row").toEqual({
      asked: 1,
      same: 1,
      back: 1,
      flex: 0,
    });
    await context.close();
  });
});

test("an overlay thumb is drawn for what its box holds once the box and its words get shorter in one frame, or its padding goes to its other side", async ({ playwright, browserName, launchOptions }) => {
  // A BAR STILL PLACED FOR THE BOX THAT WAS COUNTS IN NOTHING. The frame that
  // follows a box made shorter reads it with its bar still as tall as the box
  // was: counted in what the box scrolls, it had the box say, where its words
  // got shorter too, that it holds what the bar runs to, and its thumb was
  // short and out of place, or a bar showed on a box that fits, until the next
  // scroll. So did a box whose padding at its top grew, or at its end shrank,
  // by the difference. Nothing scrolls after the change, and each thumb is as
  // long and as far along its track as the box is scrolled through what it
  // holds.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const px = (count) => `calc(${count} * var(--noctua-space-1))`;
    const box = { boxSizing: "border-box", inlineSize: px(50), blockSize: px(75), padding: "0" };
    for (const [what, axis, before, words, after, less] of [
      ["made shorter", "y", {}, [40, 250], { blockSize: px(50) }, [40, 62]],
      ["padded at its top", "y", {}, [40, 250], { paddingBlockStart: px(8) }, [40, 70]],
      ["no longer padded at its end", "x", { paddingInlineEnd: px(8) }, [250, 60], { paddingInlineEnd: "0" }, [53, 60]],
    ]) {
      await overlay(page, { style: { ...box, ...before } });
      const size = ([wide, tall]) => {
        const inside = document.querySelector("#sb-overlay p");
        inside.textContent = "";
        const calc = (count) => `calc(${count} * var(--noctua-space-1))`;
        Object.assign(inside.style, { margin: "0", inlineSize: calc(wide), blockSize: calc(tall) });
      };
      await page.evaluate(size, words);
      await frames(page, 3);
      await page.evaluate((axis) => document.querySelector("#sb-overlay").scrollBy(axis === "y" ? { top: 8 } : { left: 8 }), axis);
      await frames(page);
      const shown = (await overlayFacts(page))[axis].shown;
      expect(shown, `${what}: its bar shows, or this asks nothing`).toBe(true);
      await page.evaluate(`(${size})(${JSON.stringify(less)}); Object.assign(document.querySelector("#sb-overlay").style, ${JSON.stringify(after)});`);
      await frames(page, 4);
      const facts = await overlayFacts(page);
      const at = axis === "y" ? 1 : 0;
      const [along, start] = axis === "y" ? ["height", "top"] : ["width", "left"];
      const { track, thumb } = facts[axis];
      expect(facts.range[at], `${what}: it scrolls still, or this asks nothing`).toBeGreaterThan(1);
      const length = (track[along] * facts.client[at]) / (facts.client[at] + facts.range[at]);
      const place = ((track[along] - length) * facts.scroll[at]) / facts.range[at];
      const near = (read, meant, of) => expect(Math.abs(read - meant), `${what}: ${of}, ${read} where ${meant} is meant`).toBeLessThanOrEqual(1);
      near(thumb[along], length, "how long the thumb is");
      near(thumb[start] - track[start], place, "how far along its track");
    }
    await context.close();
  });
});

test("the bars of many boxes given them or resized together are drawn in as many layouts of the page as two boxes' are", async ({ playwright, browserName, launchOptions }) => {
  // ONE FRAME FOR EVERY BOX THAT ASKED, EACH READ BEFORE ANY IS WRITTEN. A
  // page asks for the bars of each of its code blocks as it opens, and a window
  // made narrower resizes them all. Drawn in a frame of its own each, a box was
  // read after the one before it had been written, which lays the page out
  // again: 200 boxes given their bars together held WebKitGTK 2.52.4 for 64 to
  // 68 milliseconds, and drawn in one frame for 40. The layouts are the
  // engine's own count.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    const layouts = async () => (await cdp.send("Performance.getMetrics")).metrics.find(({ name }) => name === "LayoutCount").value;
    const drawn = async (count) => {
      await page.evaluate(async (count) => {
        const { releaseScrollbars } = await import("/assets/scrollbars.js");
        releaseScrollbars();
        document.body.replaceChildren(
          ...Array.from({ length: count }, () => {
            const box = document.createElement("div");
            box.className = "sb-many";
            box.dataset.ndScrollbars = "overlay";
            Object.assign(box.style, { inlineSize: "var(--noctua-space-64)", blockSize: "var(--noctua-space-8)", overflow: "auto" });
            const inside = document.createElement("p");
            inside.textContent = "What the box scrolls.";
            inside.style.blockSize = "calc(4 * var(--noctua-space-8))";
            box.append(inside);
            return box;
          }),
        );
      }, count);
      await frames(page, 4);
      const over = async (change) => {
        const before = await layouts();
        await change();
        await frames(page, 4);
        return (await layouts()) - before;
      };
      const given = await over(() =>
        page.evaluate(async () => {
          const { enhanceScrollbars } = await import("/assets/scrollbars.js");
          enhanceScrollbars();
        }),
      );
      const resized = await over(() =>
        page.evaluate(() => {
          for (const box of document.querySelectorAll(".sb-many")) box.style.blockSize = "var(--noctua-space-12)";
        }),
      );
      // Each still has its bar, as long as the box shows it now.
      const stands = await page.evaluate(() =>
        [...document.querySelectorAll(".sb-many")].map((box) => box.querySelector(".nd-scrollbars").style.getPropertyValue("--nd-scrollport-block") === `${box.clientHeight}px`),
      );
      return { given, resized, stands: stands.length === count && stands.every(Boolean) };
    };
    const few = await drawn(2);
    expect(few.stands, "the bars of a box are read as it stands, so this asks something").toBe(true);
    expect(few.given, "no layout is counted, so this asks nothing").toBeGreaterThan(0);
    expect(await drawn(12), "12 boxes, as 2").toEqual(few);

    // AND WHERE THEIR BARS WERE MOVED BACK, as WebKitGTK's are in boxes that
    // read from the right and are scrolled along their line (made here as in
    // the tests above). Taken off as each was read, a move laid the
    // page out again for each box, and 200 of them made narrower together held
    // that engine for 140 to 164 milliseconds, where it takes 55 to 59.
    const slipped = async (count) => {
      const { stands } = await drawn(count);
      await page.evaluate(() => {
        for (const box of document.querySelectorAll(".sb-many")) {
          box.dir = "rtl";
          box.querySelector("p").style.inlineSize = "calc(4 * var(--noctua-space-64))";
          box.querySelector(".nd-scrollbars").style.insetInlineStart = "auto";
          box.scrollLeft = -40;
        }
      });
      await frames(page, 4);
      const before = await layouts();
      await page.evaluate(() => {
        for (const box of document.querySelectorAll(".sb-many")) box.style.inlineSize = "var(--noctua-space-48)";
      });
      await frames(page, 4);
      const resized = (await layouts()) - before;
      const moved = await page.evaluate(() => [...document.querySelectorAll(".sb-many > .nd-scrollbars")].filter((bars) => bars.style.translate !== "").length);
      return { stands, resized, moved: moved === count };
    };
    const two = await slipped(2);
    expect(two.moved, "the bars of each were moved back, or this asks nothing").toBe(true);
    expect(await slipped(12), "12 boxes whose bars were moved back, as 2").toEqual(two);
    await drawn(12);

    // AND ONE RELEASED WHILE THEY WAIT FOR THAT FRAME leaves it to the others,
    // whichever of them asked for it.
    const left = await page.evaluate(async () => {
      const { releaseScrollbars } = await import("/assets/scrollbars.js");
      const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const [first, ...others] = document.querySelectorAll(".sb-many");
      const scrolled = Promise.all([first, ...others].map((box) => new Promise((resolve) => box.addEventListener("scroll", resolve, { once: true }))));
      for (const box of [first, ...others]) box.scrollTo({ top: 4, behavior: "instant" });
      // Heard after the bars' own listeners, each of which asks for the frame.
      others.at(-1).addEventListener("scroll", () => releaseScrollbars(first), { once: true });
      await scrolled;
      await frame();
      return { released: first.querySelectorAll(".nd-scrollbars").length, shown: others.map((box) => box.querySelector('[data-nd-axis="y"]').hasAttribute("data-nd-shown")) };
    });
    expect(left, "one of 12 released as they all wait to be drawn").toEqual({ released: 0, shown: Array(11).fill(true) });
    await context.close();
  });
});

test("an overlay bar on a bordered box drawn under a transform shows in the drawn strip alone, and is moved back where the engine lets it slip as far as it is drawn", async ({ playwright, browserName, launchOptions }) => {
  // EVERY LENGTH OF THE BOX'S OWN IS DRAWN AT ITS SCALE: its borders, what it
  // shows, the strip of its edge and how far the bars slipped. Under
  // `scale(1.5)` a pointer at the drawn strip's inner side, or at the drawn
  // end of what the box shows, is in the strip, down the box and along its
  // foot; one over the drawn border above it is not. And bars an engine lets
  // go with what the box holds, as WebKitGTK does in a box that reads from the
  // right (made here as in the tests above), are moved back in the box's own
  // pixels, in one frame, to its drawn edges.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page, { wide: true, style: { border: "var(--noctua-space-3) solid", transformOrigin: "0 0", transform: "scale(1.5)" } });
    const sizes = await thickness(page);
    const drawn = () =>
      page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        const outer = box.getBoundingClientRect();
        const scale = outer.width / box.offsetWidth;
        const [left, top] = [outer.left + box.clientLeft * scale, outer.top + box.clientTop * scale];
        const read = (axis) => {
          const track = box.querySelector(`.nd-scrollbar[data-nd-axis="${axis}"]`);
          return { shown: track.hasAttribute("data-nd-shown"), track: track.getBoundingClientRect().toJSON() };
        };
        return {
          scale,
          border: box.clientLeft * scale,
          inner: { left, top, right: left + box.clientWidth * scale, bottom: top + box.clientHeight * scale },
          y: read("y"),
          x: read("x"),
        };
      });
    const { scale, border, inner } = await drawn();
    expect(scale, "drawn half as large again").toBeCloseTo(1.5, 3);
    const strip = sizes.bar * scale;
    const middle = { x: (inner.left + inner.right) / 2, y: (inner.top + inner.bottom) / 2 };
    const seen = {};
    for (const [where, point] of Object.entries({
      "at the strip's inner side, down the box": { x: inner.right - strip + 2, y: middle.y },
      "at the end of what the box shows": { x: inner.right - 2, y: middle.y },
      "over the border above the strip": { x: inner.right - strip / 2, y: inner.top - border / 6 },
      "at the strip's inner side, along its foot": { x: middle.x, y: inner.bottom - strip + 2 },
      "at the foot of what the box shows": { x: middle.x, y: inner.bottom - 2 },
      "in the middle": middle,
    })) {
      await page.mouse.move(0, 0);
      await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
      await page.mouse.move(point.x, point.y);
      await frames(page);
      const facts = await drawn();
      seen[where] = ["y", "x"].filter((axis) => facts[axis].shown);
    }
    expect(seen, "the bars a pointer shows").toEqual({
      "at the strip's inner side, down the box": ["y"],
      "at the end of what the box shows": ["y"],
      "over the border above the strip": [],
      "at the strip's inner side, along its foot": ["x"],
      "at the foot of what the box shows": ["x"],
      "in the middle": [],
    });

    await page.mouse.move(0, 0);
    await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      box.dir = "rtl";
      box.querySelector(".nd-scrollbars").style.insetInlineStart = "auto";
      box.scrollTop = 90;
      box.scrollLeft = -120;
    });
    await frames(page);
    const slipped = await drawn();
    const near = (a, b, what) => expect(Math.abs(a - b), `let slip and moved back: ${what}, ${a} and ${b}`).toBeLessThanOrEqual(1);
    near(slipped.y.track.left, slipped.inner.left, "the bar down the box on its drawn edge");
    near(slipped.y.track.top, slipped.inner.top, "from its drawn top");
    near(slipped.x.track.bottom, slipped.inner.bottom, "the bar along its foot at its drawn foot");
    near(slipped.x.track.right, slipped.inner.right, "to its drawn right edge");
    await context.close();
  });
});

test("the bars of a box that reads from the left stay on it, turned, mirrored or drawn at an uneven scale, however often it scrolls", async ({ playwright, browserName, launchOptions }) => {
  // THE ENGINE HOLDS THEM, SO NOTHING MOVES THEM. Where a rotation draws the
  // element was taken for how far an engine had let it slip: under a half turn
  // the bars were moved off the box by twice as much at each scroll, thousands
  // of pixels after five, and the box, whose own bar the sheet has taken away,
  // was left with none a reader could see or take.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const seen = {};
    for (const transform of ["rotate(180deg)", "rotate(90deg)", "rotate(3deg)", "scaleX(-1)", "scale(1, .5)"]) {
      await overlay(page, { wide: true, padded: true, style: { transform, insetBlockStart: "calc(3 * var(--noctua-space-32))", insetInlineStart: "calc(3 * var(--noctua-space-32))" } });
      seen[transform] = await page.evaluate(async () => {
        const box = document.querySelector("#sb-overlay");
        const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        let shown = 0;
        for (const [left, top] of [[40, 90], [200, 20], [80, 200]]) {
          box.scrollTo({ left, top, behavior: "instant" });
          await frames();
          shown += box.querySelectorAll(".nd-scrollbar[data-nd-shown]").length;
        }
        const edge = box.getBoundingClientRect();
        const past = [...box.querySelectorAll(".nd-scrollbar")].map((track) => {
          const at = track.getBoundingClientRect();
          return Math.max(edge.left - at.left, edge.top - at.top, at.right - edge.right, at.bottom - edge.bottom);
        });
        return { shown, off: past.some((by) => by > 1) ? past : "on the box" };
      });
    }
    expect(seen, "the bars shown over three scrolls, and where they stand").toEqual(Object.fromEntries(Object.keys(seen).map((transform) => [transform, { shown: 6, off: "on the box" }])));
    await context.close();
  });
});

test("a selection that runs through a box with overlay bars copies its words alone, and no bar with them", async ({ playwright, browserName, launchOptions }) => {
  // WHAT IS COPIED IS WHAT A READER SELECTED. Dragged from a heading above the
  // box into it, or all of the page, a selection held the element the bars are
  // in: pasted into a letter, it left a grey thumb there for good, and an empty
  // line stood before the box's own words where it began at the box. Both the
  // drag and the keys, with a bar shown as it is copied.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    // The page holds a heading, the box and nothing else.
    const lay = (heading) =>
      page.evaluate(async (heading) => {
        const box = document.querySelector("#sb-overlay");
        box.querySelector("p").style.blockSize = "auto";
        for (const words of ["Second.", "Third.", "Fourth.", "Fifth.", "Sixth."]) box.append(Object.assign(document.createElement("p"), { textContent: words }));
        document.body.replaceChildren(box);
        if (heading) box.before(Object.assign(document.createElement("h2"), { id: "sb-above", textContent: "A heading above it." }));
        Object.assign(box.style, { position: "static", blockSize: "var(--noctua-space-24)" });
        box.scrollTo({ top: 1, behavior: "instant" });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, heading);
    const copied = async () => {
      await page.keyboard.press("Control+c");
      return page.evaluate(async () => {
        const [item] = await navigator.clipboard.read();
        const html = await (await item.getType("text/html")).text();
        return {
          shown: document.querySelectorAll("#sb-overlay .nd-scrollbar[data-nd-shown]").length > 0,
          bars: html.match(/class="nd-scrollbar/g)?.length ?? 0,
          text: (await (await item.getType("text/plain")).text()).split("\n").filter((line, at) => line !== "" || at === 0),
        };
      });
    };
    const words = ["What the box scrolls.", "Second.", "Third.", "Fourth.", "Fifth.", "Sixth."];
    await overlay(page);
    await lay(false);
    await page.keyboard.press("Control+a");
    expect(await copied(), "all of a page that starts at the box").toEqual({ shown: true, bars: 0, text: words });

    await overlay(page);
    await lay(true);
    const from = await page.locator("#sb-above").boundingBox();
    const into = await page.locator("#sb-overlay").boundingBox();
    await page.mouse.move(from.x + 1, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(into.x + 40, into.y + into.height / 2, { steps: 4 });
    await page.mouse.up();
    await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 1, behavior: "instant" }));
    await frames(page);
    const dragged = await copied();
    expect(dragged.text.slice(0, 2), "dragged from the heading into the box").toEqual(["A heading above it.", words[0]]);
    expect({ shown: dragged.shown, bars: dragged.bars }, "dragged from the heading into the box").toEqual({ shown: true, bars: 0 });
    await context.close();
  });
});

for (const mode of ["as a reader finds it", "under more contrast", "under forced colours"]) {
  test(`a second seat's hover and drag on an overlay bar are drawn as the pointer's, along each axis, ${mode}`, async ({ playwright, browserName, launchOptions }) => {
    // `NOCTUA.md §9.7`: a state another seat brings arrives as an attribute and
    // is drawn exactly like the pointer's. `seats.spec.js` finds no bar shown,
    // so the pictures are compared here, along each axis: the bar under the
    // pointer and the bar a seat says is hovered, then the thumb the pointer
    // drags, the one a seat says is dragged, and the one the script says is
    // dragged with no pointer over it, as a finger that slides off the bar
    // drags it.
    //
    // WHAT THE BAR LIES OVER IS PAINTED IN THE ACCENT, and keeps it where the
    // system forces the colours, as a picture does, so the surface behind a
    // bar under a pointer is seen: the accent shows through it a little, and
    // through neither of the other two.
    test.setTimeout(90_000);
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { contrastMore: mode === "under more contrast" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const forced = mode === "under forced colours";
      if (forced) await forceColours(page);
      const sizes = await thickness(page);
      await overlay(page, { wide: true });
      const lies = (background) =>
        page.evaluate((background) => {
          const inside = document.querySelector("#sb-overlay > p");
          inside.style.background = background;
          inside.style.margin = "0";
          inside.style.forcedColorAdjust = "none";
        }, background);
      const facts = await overlayFacts(page);
      const clip = { x: facts.inner.left, y: facts.inner.top, width: facts.client[0], height: facts.client[1] };
      const middle = [clip.x + clip.width / 2, clip.y + clip.height / 2];
      const read = async () => {
        await frames(page);
        return page.screenshot({ clip });
      };
      const picture = () => (forced ? readForced(page, read) : read());
      await lies("none");
      const surface = await pixelAt(page, await picture(), clip.width / 2, clip.height / 2);
      await lies("var(--nc-accent-solid)");
      for (const axis of ["y", "x"]) {
        const what = `along ${axis}, ${mode}`;
        const edge = axis === "y" ? [facts.inner.right - sizes.bar / 2, middle[1]] : [middle[0], facts.inner.bottom - sizes.bar / 2];
        const bars = async () => (await overlayFacts(page))[axis];
        /** The thumb's colour in a picture, its corner's, the track's past it, and what the bar lies over. */
        const colours = async (shot) => {
          const { thumb, track } = await bars();
          const at = (x, y) => pixelAt(page, shot, x - clip.x, y - clip.y);
          return {
            thumb: await at((thumb.left + thumb.right) / 2, (thumb.top + thumb.bottom) / 2),
            corner: await at(thumb.left, thumb.top),
            track: axis === "y" ? await at((track.left + track.right) / 2, track.bottom - 2) : await at(track.right - 2, (track.top + track.bottom) / 2),
            ground: await at(...middle),
          };
        };
        /** The bar shown as a seat or the script says it with `attribute`, the pointer off the box. */
        const said = async (attribute) => {
          await page.mouse.move(0, 0);
          await page.waitForFunction(() => !document.querySelector("#sb-overlay .nd-scrollbar[data-nd-shown]"), null, { timeout: IDLE * 4 });
          const mark = (on) =>
            page.evaluate(
              ([axis, attribute, on]) => {
                const track = document.querySelector(`#sb-overlay .nd-scrollbar[data-nd-axis="${axis}"]`);
                for (const name of ["data-nd-shown", attribute]) if (name) track.toggleAttribute(name, on);
              },
              [axis, attribute, on],
            );
          await mark(true);
          const shot = await picture();
          const seen = await colours(shot);
          const { thumb, track } = await bars();
          await mark(false);
          const across = axis === "y" ? ["left", "right", "width"] : ["top", "bottom", "height"];
          const middleOf = (part) => (part[across[0]] + part[across[1]]) / 2;
          return { shot, seen, thick: thumb[across[2]], off: Math.abs(middleOf(thumb) - middleOf(track)) };
        };
        const show = async () => {
          await page.mouse.move(...middle);
          await page.mouse.move(...edge, { steps: 2 });
          await frames(page);
        };

        const rest = await said(null);
        expect(rest.thick, `${what}: at rest the thumb is half the track`).toBeCloseTo(sizes.thumb, 1);
        expect(rest.off, `${what}: at rest the thumb is in the middle of the track`).toBeLessThan(0.5);
        expect(rest.seen.track, `${what}: at rest nothing is drawn behind the bar`).toEqual(rest.seen.ground);

        // HOVER.
        await show();
        const hovered = await picture();
        expect((await bars()).shown, `${what}: the pointer at the edge shows the bar`).toBe(true);
        const under = await colours(hovered);
        const seat = await said("data-nd-seat-hover");
        expect(seat.shot.equals(hovered), `${what}: a seat's hover draws the bar as the pointer's`).toBe(true);
        expect(seat.thick, `${what}: under a pointer the thumb is as thick as the track`).toBeCloseTo(sizes.bar, 1);
        expect(under.thumb, `${what}: under a pointer the thumb is another colour`).not.toEqual(rest.seen.thumb);
        expect(under.corner, `${what}: the thumb's ends are round`).not.toEqual(under.thumb);
        if (mode === "as a reader finds it") {
          expect(contrast(under.track, under.ground), `${what}: behind a bar under a pointer is the surface, ${under.track} over ${under.ground}`).toBeGreaterThan(1.5);
          expect(under.track, `${what}: and what the bar lies over is seen through it`).not.toEqual(surface);
        } else {
          expect(under.track, `${what}: behind a bar under a pointer is the surface and nothing else`).toEqual(surface);
        }

        // DRAG.
        await show();
        const { thumb } = await bars();
        await page.mouse.move((thumb.left + thumb.right) / 2, (thumb.top + thumb.bottom) / 2);
        await page.mouse.down();
        expect((await bars()).dragging, `${what}: the thumb is dragged`).toBe(true);
        const dragged = await picture();
        await page.mouse.up();
        for (const attribute of ["data-nd-seat-drag", "data-nd-dragging"]) {
          expect((await said(attribute)).shot.equals(dragged), `${what}: ${attribute} draws the bar as the pointer's drag`).toBe(true);
        }

        // AND ON THE BOX'S OWN SURFACE, where nothing under it colours it, the
        // thumb is seen at rest, stands out more under a pointer, and more again
        // dragged: from the muted ink to the ink for a reader who asks for more
        // contrast, and in another of the system's colours where it forces them.
        await lies("none");
        const [resting, hover, drag] = [(await said(null)).seen.thumb, (await said("data-nd-seat-hover")).seen.thumb, (await said("data-nd-seat-drag")).seen.thumb];
        await lies("var(--nc-accent-solid)");
        const stands = [resting, hover, drag].map((thumb) => contrast(thumb, surface));
        const seen = `${what}: at rest ${resting}, under a pointer ${hover}, dragged ${drag}, on ${surface}`;
        if (mode === "as a reader finds it") {
          expect(stands[0], seen).toBeGreaterThan(1.5);
          expect(stands[1], seen).toBeGreaterThan(stands[0] + 0.5);
          expect(stands[2], seen).toBeGreaterThan(stands[1] + 0.5);
        } else {
          expect(Math.min(...stands), seen).toBeGreaterThanOrEqual(3);
          expect(drag, seen).toEqual(hover);
          if (forced) expect(hover, seen).not.toEqual(resting);
          else expect(stands[1], seen).toBeGreaterThan(stands[0] + 0.5);
        }
      }
      await context.close();
    });
  });
}

test("a page's rule for what a box holds neither hides, sizes, spaces nor moves the box's overlay bars", async ({ playwright, browserName, launchOptions }) => {
  // THE ELEMENT THE BARS ARE DRAWN IN IS ONE MORE CHILD OF THE PAGE'S BOX, and
  // a page that lays its box's children out with a rule of its own lays that
  // one out too. Weighed with the ask, the sheet's own rule stands over it:
  // under each declaration a page's `.box > div` might make, alone, the bars
  // stand at the box's edges at both of its ends, what it holds stands where
  // it stood and is as long, and the script has moved nothing back.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const seen = async (rule) => {
      await page.evaluate((rule) => {
        document.querySelector("#sb-rule")?.remove();
        const sheet = document.createElement("style");
        sheet.id = "sb-rule";
        sheet.textContent = `.sb-ruled > div { ${rule} }`;
        document.head.append(sheet);
      }, rule);
      await overlay(page, { wide: true, padded: true });
      await page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        box.classList.add("sb-ruled");
        box.scrollTop = box.scrollHeight;
        box.scrollLeft = box.scrollWidth;
      });
      await frames(page, 3);
      const { x, y, content, range, client, room } = await overlayFacts(page);
      const moved = await page.evaluate(() => document.querySelector("#sb-overlay > .nd-scrollbars").style.translate);
      return { x, y, content, range, client, room, moved };
    };
    const plain = await seen("");
    expect(plain.x.shown && plain.y.shown, "both bars shown at the box's ends, so this asks something").toBe(true);
    expect(plain.moved, "the engine holds the element, so this asks something").toBe("");
    for (const rule of [
      "display: inline-block",
      "float: inline-end",
      "inline-size: var(--noctua-space-8)",
      "min-inline-size: calc(8 * var(--noctua-space-64))",
      "max-inline-size: var(--noctua-space-8)",
      "block-size: var(--noctua-space-8)",
      "min-block-size: var(--noctua-space-8)",
      "margin: var(--noctua-space-3)",
      "border: medium solid",
      "padding: var(--noctua-space-3)",
      "position: static",
      "inset: var(--noctua-space-3)",
    ]) {
      expect(await seen(rule), `under ${rule}`).toEqual(plain);
    }
    await context.close();
  });
});

test("a page's rule for every div a box holds neither sizes, spaces nor moves its overlay bars' tracks and thumbs", async ({ playwright, browserName, launchOptions }) => {
  // A RULE BY DESCENDANT REACHES WHAT IS IN THE BARS TOO. A pane of `div` rows
  // is often written `.pane div { padding: … }`, which outweighs a rule by one
  // class: the bar was drawn four times as wide and gave the box as much to
  // scroll. No track or thumb is a `div`, so under each declaration a page
  // might make, alone, they stand as with none.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const seen = async (rule) => {
      await page.evaluate((rule) => {
        document.querySelector("#sb-rule")?.remove();
        const sheet = document.createElement("style");
        sheet.id = "sb-rule";
        sheet.textContent = `.sb-ruled div { ${rule} }`;
        document.head.append(sheet);
      }, rule);
      await overlay(page, { wide: true, padded: true });
      await page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        box.classList.add("sb-ruled");
        box.scrollTop = box.scrollHeight;
        box.scrollLeft = box.scrollWidth;
      });
      await frames(page, 3);
      const { x, y, range } = await overlayFacts(page);
      return { x, y, range };
    };
    const plain = await seen("");
    expect(plain.x.shown && plain.y.shown, "both bars shown at the box's ends, so this asks something").toBe(true);
    for (const rule of [
      "padding: var(--noctua-space-1) var(--noctua-space-3)",
      "border: medium solid",
      "margin: var(--noctua-space-3)",
      "position: relative",
      "inline-size: var(--noctua-space-8)",
      "min-inline-size: calc(8 * var(--noctua-space-64))",
      "max-block-size: var(--noctua-space-1)",
      "inset: var(--noctua-space-3)",
      "display: none",
      "transform: none !important",
      "opacity: 0",
    ]) {
      expect(await seen(rule), `under ${rule}`).toEqual(plain);
    }
    await context.close();
  });
});

test("a press on an overlay bar is no click: no link, label or card around its box hears one, whichever button, once or twice, let go on the bar or off it", async ({ playwright, browserName, launchOptions }) => {
  // AS OVER THE ENGINE'S OWN BAR, for which Chromium 150 and WebKitGTK 2.52.4
  // send no `click`, `auxclick` or `dblclick`. They sent all three from these
  // bars, so a reader who scrolled a preview by its bar followed the link the
  // preview is in, turned the checkbox of the label it is in, or opened the
  // card. A press on what the box holds is a click as before. AND WHEREVER IT
  // IS LET GO: the bar is eight pixels wide, and a pointer that drifts off it
  // before the button comes up let it go over the words, which was a click
  // there, and for the middle button a release nobody cancelled, on which Linux
  // pastes the primary selection into the field that has the focus.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    let opened = 0;
    context.on("page", () => (opened += 1));
    for (const around of ["a", "label", "div"]) {
      await overlay(page);
      await page.evaluate((around) => {
        document.querySelector("#sb-around")?.remove();
        history.replaceState(null, "", location.pathname);
        const outer = document.createElement(around);
        outer.id = "sb-around";
        if (around === "a") outer.href = "#sb-gone";
        const box = document.querySelector("#sb-overlay");
        if (around === "label") {
          const check = document.createElement("input");
          check.type = "checkbox";
          outer.append(check);
        }
        document.body.append(outer);
        outer.append(box);
        window.__sbHeard = [];
        for (const type of ["click", "auxclick", "dblclick"]) outer.addEventListener(type, () => window.__sbHeard.push(type));
        outer.addEventListener("mouseup", (event) => {
          if (event.button === 1 && !event.defaultPrevented) window.__sbHeard.push("a middle release");
        });
      }, around);
      await frames(page);
      const did = () =>
        page.evaluate(() => ({ heard: window.__sbHeard.splice(0), gone: location.hash, checked: document.querySelector("#sb-around input")?.checked ?? false }));
      const nothing = { heard: [], gone: "", checked: false };
      const { inner } = await overlayFacts(page);
      const sizes = await thickness(page);
      const x = inner.right - sizes.bar / 2;
      await page.mouse.move(x - 4 * sizes.bar, inner.bottom - 20);
      await page.mouse.move(x, inner.bottom - 20, { steps: 2 });
      await frames(page);
      await page.mouse.click(x, inner.bottom - 20);
      await frames(page);
      expect((await overlayFacts(page)).scroll[1], `${around}: the press reached the track, or this asks nothing`).toBeGreaterThan(20);
      expect(await did(), `${around}: a press on the track`).toEqual(nothing);
      for (const button of ["middle", "right"]) {
        await page.mouse.click(x, inner.bottom - 20, { button });
        expect(await did(), `${around}: a press of the ${button} button`).toEqual(nothing);
      }
      await page.mouse.dblclick(x, inner.bottom - 20);
      expect(await did(), `${around}: two presses soon after each other`).toEqual(nothing);
      for (const button of ["left", "middle", "right"]) {
        await page.mouse.move(x, inner.bottom - 20);
        await page.mouse.down({ button });
        await page.mouse.move(x - 4 * sizes.bar, inner.bottom - 20, { steps: 2 });
        await page.mouse.up({ button });
        expect(await did(), `${around}: a press of the ${button} button on the track, let go over the words`).toEqual(nothing);
      }
      const { thumb } = (await overlayFacts(page)).y;
      const from = thumb.top + thumb.height / 2;
      await page.mouse.move(x, from);
      await page.mouse.down();
      await page.mouse.move(x, from - 20, { steps: 3 });
      await page.mouse.up();
      expect(await did(), `${around}: a thumb dragged`).toEqual(nothing);
      await page.mouse.click(inner.left + 20, inner.top + 40);
      const { heard, gone, checked } = await did();
      expect(heard, `${around}: a press on what the box holds is a click`).toContain("click");
      expect({ gone, checked }, `${around}: and does what it does there`).toEqual({ gone: around === "a" ? "#sb-gone" : "", checked: around === "label" });
    }
    expect(opened, "pages opened by a middle press on the bar of a box in a link").toBe(0);
    await context.close();
  });
});

test("a box given its bars again, by itself and under the document, keeps one set of them, and the page is at rest", async ({ playwright, browserName, launchOptions }) => {
  // A CONSUMER RUNS ITS ENHANCERS AGAIN over a root already enhanced, as a
  // router does after a navigation and Noctua Central's `enhance(root)` does.
  // A box given a second set would hold two elements that each want to stand
  // first, and each one's observer would put its own back first, which wakes
  // the other's, without end: the page would stop answering. So a box given
  // its bars already is passed by, and release takes the one set away.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    const seen = await page.evaluate(async () => {
      const box = document.querySelector("#sb-overlay");
      const { enhanceScrollbars } = await import("/assets/scrollbars.js");
      let records = 0;
      const quiet = new MutationObserver((list) => {
        records += list.length;
      });
      quiet.observe(box, { childList: true });
      enhanceScrollbars(box);
      enhanceScrollbars(document);
      await new Promise((done) => {
        const next = (left) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
        next(10);
      });
      quiet.disconnect();
      return { sets: box.querySelectorAll(":scope > .nd-scrollbars").length, records, given: window.__sbGiven };
    });
    expect(seen, "enhanced twice more: one set, given once, and nothing moved among the box's children").toEqual({
      sets: 1,
      records: 0,
      given: 1,
    });
    const engine = await page.evaluate(() => {
      const plain = document.createElement("div");
      Object.assign(plain.style, { overflow: "scroll", blockSize: "var(--noctua-space-8)" });
      document.body.append(plain);
      const room = plain.offsetWidth - plain.clientWidth;
      plain.remove();
      return room;
    });
    expect(engine, "this browser draws the engine's bar with room").toBeGreaterThan(0);
    await page.evaluate(async () => {
      const { releaseScrollbars } = await import("/assets/scrollbars.js");
      releaseScrollbars(document);
    });
    await frames(page);
    const facts = await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      return { bars: box.querySelectorAll(".nd-scrollbars").length, room: box.offsetWidth - box.clientWidth };
    });
    expect(facts, "released once: the engine's bar").toEqual({ bars: 0, room: engine });
    await context.close();
  });
});

test("a second copy of the script passes over a box the first gave its bars, and releases it", async ({ playwright, browserName, launchOptions }) => {
  // TWO COPIES ON ONE PAGE, two bundles that each hold the script or one
  // address with a version in it and one with none. A second set of bars in a
  // box is the page stopped for good: each copy puts its own first again as the
  // other does. So a copy knows what every other gave, and takes it off too.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    const seen = await page.evaluate(async () => {
      const box = document.querySelector("#sb-overlay");
      const first = await import("/assets/scrollbars.js");
      const second = await import("/assets/scrollbars.js?copy=2");
      const sets = () => box.querySelectorAll(":scope > .nd-scrollbars").length;
      const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      second.enhanceScrollbars();
      await frames();
      const given = sets();
      second.releaseScrollbars();
      const released = sets();
      second.enhanceScrollbars();
      first.enhanceScrollbars();
      await frames();
      return { copies: first.enhanceScrollbars !== second.enhanceScrollbars, given, released, again: sets() };
    });
    expect(seen, "two copies, and the sets of bars in a box: given by both, released by the second, given again by both").toEqual({
      copies: true,
      given: 1,
      released: 0,
      again: 1,
    });
    await context.close();
  });
});

test("a box's bars go with its ask, with release, and stay first among its children", async ({ playwright, browserName, launchOptions }) => {
  // WHAT A FRAMEWORK AND A ROUTER DO TO A BOX. A child put before the bars
  // finds them first again; released, or with its ask taken away, the box has
  // the engine's bar back and no bars of its own; a box laid out as flex,
  // grid or columns, by a count or by a width, keeps the engine's bar and is
  // given none, and so do the root and the body, whose bar is the window's.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    await page.evaluate(() => document.querySelector("#sb-overlay").prepend(document.createElement("span")));
    await frames(page);
    expect((await overlayFacts(page)).first, "first again").toBe("nd-scrollbars");
    // AND A RUN OF TEXT, which a framework writes straight into the box. Put
    // before the bars, it finds them first again; put after them and taken
    // out, it moves nothing; and nothing throws. What hears the size of the
    // box's children hears elements alone: given a text, it threw before
    // the bars were put first again, and they stood where the text ends.
    const thrown = [];
    page.on("pageerror", (error) => thrown.push(String(error)));
    const texts = [];
    for (const what of ["a text put first", "a text put last", "the last text taken out"]) {
      await page.evaluate((what) => {
        const box = document.querySelector("#sb-overlay");
        if (what === "a text put first") box.prepend(document.createTextNode("Before. "));
        else if (what === "a text put last") box.append(document.createTextNode(" After."));
        else box.lastChild.remove();
      }, what);
      await frames(page);
      texts.push([
        what,
        await page.evaluate(() => {
          const box = document.querySelector("#sb-overlay");
          return box.firstChild === box.querySelector(":scope > .nd-scrollbars");
        }),
      ]);
    }
    expect({ texts, thrown }, "the bars first among the box's children, text and all, and what the page threw").toEqual({
      texts: [
        ["a text put first", true],
        ["a text put last", true],
        ["the last text taken out", true],
      ],
      thrown: [],
    });

    const engine = await page.evaluate(() => {
      const plain = document.createElement("div");
      Object.assign(plain.style, { overflow: "scroll", blockSize: "var(--noctua-space-8)" });
      document.body.append(plain);
      const room = plain.offsetWidth - plain.clientWidth;
      plain.remove();
      return room;
    });
    expect(engine, "this browser draws the engine's bar with room").toBeGreaterThan(0);

    await page.evaluate(async () => {
      const { releaseScrollbars } = await import("/assets/scrollbars.js");
      releaseScrollbars(document.querySelector("#sb-overlay"));
    });
    let facts = await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      return { bars: box.querySelectorAll(".nd-scrollbars").length, room: box.offsetWidth - box.clientWidth };
    });
    expect(facts, "released: the engine's bar").toEqual({ bars: 0, room: engine });

    await overlay(page);
    await page.evaluate(() => document.querySelector("#sb-overlay").removeAttribute("data-nd-scrollbars"));
    await frames(page);
    facts = await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      return { bars: box.querySelectorAll(".nd-scrollbars").length, room: box.offsetWidth - box.clientWidth };
    });
    expect(facts, "the ask taken away: the engine's bar").toEqual({ bars: 0, room: engine });

    // REFUSED AS IT IS ASKED, and so never given bars at all: a box let go
    // in its first frame would have had them put in and taken out, which a
    // framework watching its children hears.
    for (const layout of ["flex", "grid"]) {
      await overlay(page, { layout });
      facts = await page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        return { bars: box.querySelectorAll(".nd-scrollbars").length, room: box.offsetWidth - box.clientWidth, given: window.__sbGiven };
      });
      expect(facts, `${layout}: the engine's bar`).toEqual({ bars: 0, room: engine, given: 0 });
    }
    for (const [columns, style] of [
      ["a column count", { columnCount: "2" }],
      ["a column width", { columnWidth: "var(--noctua-space-16)" }],
    ]) {
      // What a box in columns holds past its height runs into more columns
      // along the line, so its bar is the one across.
      await overlay(page, { style });
      facts = await page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        return { bars: box.querySelectorAll(".nd-scrollbars").length, room: box.offsetHeight - box.clientHeight, given: window.__sbGiven };
      });
      expect(facts, `${columns}: the engine's bar`).toEqual({ bars: 0, room: engine, given: 0 });
    }

    // HIDDEN WHEN IT IS ASKED, a box is given its bars all the same, and has
    // them as it is shown and scrolled, as a box hidden after it is asked does.
    await overlay(page, { style: { display: "none" } });
    await page.evaluate(() => {
      const box = document.querySelector("#sb-overlay");
      box.style.display = "";
    });
    await frames(page);
    await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 20 }));
    await frames(page, 3);
    const hidden = await overlayFacts(page);
    expect(
      { first: hidden.first, room: hidden.room, shown: hidden.y?.shown ?? false },
      "hidden as it was asked, then shown and scrolled: its bars",
    ).toEqual({ first: "nd-scrollbars", room: [0, 0], shown: true });

    const window_ = await page.evaluate(async () => {
      document.querySelector("#sb-overlay")?.remove();
      const tall = document.createElement("div");
      tall.style.blockSize = "300vh";
      document.body.append(tall);
      const room = () => innerWidth - document.documentElement.clientWidth;
      const before = room();
      for (const box of [document.documentElement, document.body]) box.setAttribute("data-nd-scrollbars", "overlay");
      const { enhanceScrollbars } = await import("/assets/scrollbars.js");
      enhanceScrollbars();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return {
        before,
        root: document.documentElement.querySelectorAll(":scope > .nd-scrollbars").length,
        body: document.body.querySelectorAll(":scope > .nd-scrollbars").length,
        room: room(),
      };
    });
    expect(window_.before, "the page scrolls beside the engine's bar, so this asks nothing").toBeGreaterThan(0);
    expect(window_, "the root and the body: the window's bar, and no bars of their own").toEqual({
      before: window_.before,
      root: 0,
      body: 0,
      room: window_.before,
    });
    await context.close();
  });
});

test("a box released as it scrolls and while its bar waits to go keeps no observer, frame or wait of its bars, and draws nothing on them after", async ({ playwright, browserName, launchOptions }) => {
  // A ROUTER RELEASES A BOX IT KEEPS AND ENHANCES IT AGAIN, page after page.
  // What release leaves behind piles up with each: an observer of the box's
  // size and of what it holds, which went on measuring the box at every
  // resize for bars no longer there; an observer of its ask; a frame asked as
  // it scrolled, or the wait after which its bar goes, either drawing on bars
  // that are gone. So the box is released in the scroll that asks its bars
  // for a frame, while its bar waits to go, and every observer the bars made
  // is disconnected, no frame or wait of theirs is left, and the box resized,
  // its child resized, scrolled and asked again past that wait asks for no
  // frame and writes nothing on the bars it had.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    // What the bars make, told apart by where it is made from.
    await page.evaluate(() => {
      const ours = () => new Error().stack.includes("/assets/scrollbars.js");
      const made = (window.__sbMade = []);
      for (const name of ["MutationObserver", "ResizeObserver"]) {
        const Real = window[name];
        window[name] = class extends Real {
          constructor(callback) {
            super(callback);
            if (ours()) made.push(this);
          }
          observe(...rest) {
            this.watching = true;
            return super.observe(...rest);
          }
          disconnect() {
            this.watching = false;
            return super.disconnect();
          }
        };
      }
      const pending = (window.__sbPending = { frames: new Set(), waits: new Set(), asked: 0 });
      const [ask, unask, wait, unwait] = [requestAnimationFrame, cancelAnimationFrame, setTimeout, clearTimeout].map((one) => one.bind(window));
      window.requestAnimationFrame = (callback) => {
        if (!ours()) return ask(callback);
        pending.asked += 1;
        const id = ask((time) => {
          pending.frames.delete(id);
          callback(time);
        });
        pending.frames.add(id);
        return id;
      };
      window.cancelAnimationFrame = (id) => {
        pending.frames.delete(id);
        unask(id);
      };
      window.setTimeout = (callback, delay, ...rest) => {
        if (!ours()) return wait(callback, delay, ...rest);
        const id = wait(() => {
          pending.waits.delete(id);
          callback(...rest);
        }, delay);
        pending.waits.add(id);
        return id;
      };
      window.clearTimeout = (id) => {
        pending.waits.delete(id);
        unwait(id);
      };
    });
    await overlay(page);
    const seen = await page.evaluate(async (idle) => {
      const { releaseScrollbars } = await import("/assets/scrollbars.js");
      const { frames, waits } = window.__sbPending;
      const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const box = document.querySelector("#sb-overlay");
      const bars = box.querySelector(".nd-scrollbars");
      box.scrollBy({ top: 20 });
      await frame();
      const shown = bars.querySelector('[data-nd-axis="y"]').hasAttribute("data-nd-shown");
      // Heard after the bars' own listener, which asks for their frame.
      const pendingAtRelease = await new Promise((resolve) => {
        box.addEventListener(
          "scroll",
          () => {
            const left = { frames: frames.size, waits: waits.size };
            releaseScrollbars(box);
            resolve(left);
          },
          { once: true },
        );
        box.scrollBy({ top: 20 });
      });
      const made = window.__sbMade;
      const left = { frames: frames.size, waits: waits.size, watching: made.filter((one) => one.watching).length };
      let written = 0;
      new MutationObserver((records) => {
        written += records.length;
      }).observe(bars, { attributes: true, subtree: true, childList: true });
      const asked = window.__sbPending.asked;
      box.style.blockSize = "var(--noctua-space-32)";
      box.querySelector("p").style.blockSize = "calc(5 * var(--noctua-space-48))";
      await frame();
      box.scrollBy({ top: 20 });
      box.setAttribute("data-nd-scrollbars", "overlay");
      await new Promise((resolve) => setTimeout(resolve, idle * 1.5));
      await frame();
      return {
        shown,
        pendingAtRelease,
        made: made.length,
        left,
        after: { asked: window.__sbPending.asked - asked, written, bars: box.querySelectorAll(".nd-scrollbars").length },
      };
    }, IDLE);
    expect(seen.shown, "scrolled, the bar was not shown, so this asks nothing").toBe(true);
    expect(seen.pendingAtRelease.frames, "the scroll asked the bars for no frame, so this asks nothing of one").toBeGreaterThan(0);
    expect(seen.pendingAtRelease.waits, "the bar was not waiting to go, so this asks nothing of its wait").toBeGreaterThan(0);
    expect(seen.made, "the bars made no observer, so this asks nothing of one").toBeGreaterThan(0);
    expect(seen.left, "released: an observer still watching, or a frame or a wait of the bars still to come").toEqual({
      frames: 0,
      waits: 0,
      watching: 0,
    });
    expect(seen.after, "released, then resized, scrolled and asked again: a frame asked, or the bars it had written").toEqual({
      asked: 0,
      written: 0,
      bars: 0,
    });
    await context.close();
  });
});

test("a box released at rest hears nothing more for its bars: not a scroll, a pointer over it, a press or a leave", async ({ playwright, browserName, launchOptions }) => {
  // WHAT THE BARS HEARD OF THE BOX GOES WITH THEM. A box a router keeps is
  // released with nothing asked and nothing waiting, and is scrolled, crossed
  // and pressed for the rest of its page: a listener left behind asked for a
  // frame at each, and measured the box for bars no longer there.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await overlay(page);
    const box = await overlayFacts(page);
    await page.evaluate(async () => {
      const { releaseScrollbars } = await import("/assets/scrollbars.js");
      const box = document.querySelector("#sb-overlay");
      const bars = box.querySelector(".nd-scrollbars");
      window.__sbAfter = { heard: [], asked: 0, written: 0 };
      const ask = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        if (callback.name === "draw") window.__sbAfter.asked += 1;
        return ask(callback);
      };
      new MutationObserver((records) => {
        window.__sbAfter.written += records.length;
      }).observe(bars, { attributes: true, subtree: true, childList: true });
      releaseScrollbars(box);
      for (const type of ["scroll", "pointermove", "pointerdown", "pointerup", "pointerleave"]) {
        box.addEventListener(type, () => window.__sbAfter.heard.push(type), { once: true });
      }
    });
    await page.mouse.move(box.inner.left + box.client[0] / 2, box.inner.top + box.client[1] / 2, { steps: 2 });
    await page.mouse.down();
    await page.mouse.up();
    await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 20 }));
    await frames(page);
    await page.mouse.move(0, 0);
    await frames(page);
    const { heard, asked, written } = await page.evaluate(() => window.__sbAfter);
    expect(heard.sort(), "what the box heard, or this asks nothing").toEqual(["pointerdown", "pointerleave", "pointermove", "pointerup", "scroll"]);
    expect({ asked, written }, "released at rest: frames asked for the bars it had, and writes on them").toEqual({ asked: 0, written: 0 });
    await context.close();
  });
});

/**
 * Puts each kind of box over the page twice, once asking for overlay bars and
 * once not, each a scroller of the token's size holding more than it shows,
 * gives bars to every box that asks, and says of each kind the room both take,
 * how many elements of bars the one that asks holds, and its text.
 */
const unaskable = (page) =>
  page.evaluate(async () => {
    const holder = document.createElement("div");
    holder.id = "sb-unaskable";
    Object.assign(holder.style, {
      position: "fixed",
      inset: "0",
      display: "flex",
      flexWrap: "wrap",
      alignContent: "start",
      gap: "var(--noctua-space-4)",
      padding: "var(--noctua-space-4)",
      background: "var(--nc-color-surface)",
      zIndex: "var(--noctua-layer-tooltip)",
    });
    const words = "What the box scrolls, set long enough to run past it. ".repeat(12);
    const sized = (box) => {
      Object.assign(box.style, {
        inlineSize: "var(--noctua-space-48)",
        blockSize: "var(--noctua-space-32)",
        overflow: "auto",
        margin: "0",
      });
      return box;
    };
    const kinds = {
      "a text field": () => {
        const box = sized(document.createElement("textarea"));
        box.value = words;
        return box;
      },
      "a list box": () => {
        const box = sized(document.createElement("select"));
        box.multiple = true;
        for (let at = 0; at < 30; at += 1) box.append(new Option(`Option ${at + 1}`));
        return box;
      },
      "an editable box": () => {
        const box = sized(document.createElement("div"));
        box.contentEditable = "true";
        for (let at = 0; at < 4; at += 1) box.append(Object.assign(document.createElement("p"), { textContent: words }));
        return box;
      },
      "a box whose lines run down": () => {
        const box = sized(document.createElement("div"));
        box.lang = "ja";
        box.style.writingMode = "vertical-rl";
        box.append(Object.assign(document.createElement("p"), { textContent: "縦に書かれた行が箱の幅を越えて続く。".repeat(40) }));
        return box;
      },
    };
    for (const [kind, make] of Object.entries(kinds)) {
      for (const ask of [true, false]) {
        const box = make();
        box.dataset.kind = kind;
        if (ask) box.setAttribute("data-nd-scrollbars", "overlay");
        holder.append(box);
      }
    }
    // A text field of one line, whose own scrolling no bar shows: it is given
    // no element either.
    const line = Object.assign(document.createElement("input"), { value: words });
    line.dataset.kind = "a line";
    line.setAttribute("data-nd-scrollbars", "overlay");
    holder.append(line);
    document.body.append(holder);
    const { enhanceScrollbars } = await import("/assets/scrollbars.js");
    enhanceScrollbars(holder);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const room = (box) => [box.offsetWidth - box.clientWidth, box.offsetHeight - box.clientHeight];
    const facts = {};
    for (const box of holder.querySelectorAll("[data-nd-scrollbars]")) {
      const control = holder.querySelector(`[data-kind="${box.dataset.kind}"]:not([data-nd-scrollbars])`);
      facts[box.dataset.kind] = {
        bars: box.querySelectorAll(".nd-scrollbars").length,
        room: room(box),
        alone: control ? room(control) : null,
      };
    }
    return facts;
  });

test("a text field, a list box, an editable box and a box whose lines run down keep the engine's bar and are given none", async ({ playwright, browserName, launchOptions }) => {
  // WHERE AN ELEMENT PUT FIRST IN THE BOX IS NOT A PICTURE OF IT. A text field
  // and a list box draw none of their children, so the element was never drawn
  // and the box lost the engine's bar to it, and scrolled with none; an
  // editable box took the element as text of its own; and the bars stand along
  // the right and the foot of a box whose lines run across, so one whose lines
  // run down had them drawn outside it. Each keeps the room the engine's bar
  // takes in a box like it that asks nothing, and holds no element of bars;
  // and what a reader types over the whole of the editable box is its own.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const facts = await unaskable(page);
    expect(Object.keys(facts).length, "every kind was put on the page").toBe(5);
    for (const [kind, { bars, room, alone }] of Object.entries(facts)) {
      if (alone) {
        expect(Math.max(...alone), `${kind}: a box like it that asks nothing has no bar, so this asks nothing`).toBeGreaterThan(0);
        expect(room, `${kind}: the engine's bar`).toEqual(alone);
      }
      expect(bars, `${kind}: given bars`).toBe(0);
    }
    const editable = page.locator('#sb-unaskable [data-kind="an editable box"][data-nd-scrollbars]');
    await editable.focus();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("New text");
    const typed = await editable.evaluate((box) => ({
      bars: box.querySelector(".nd-scrollbars")?.textContent ?? "",
      text: box.textContent,
    }));
    expect(typed.bars, "what was typed went into the bars").toBe("");
    expect(typed.text, "what was typed is not the box's").toBe("New text");
    await context.close();
  });
});

test("a box that stops being a block across after its bars are drawn has the engine's bar back, and a hidden one keeps its bars", async ({ playwright, browserName, launchOptions }) => {
  // A QUERY, A CLASS OR A LATE SHEET LAYS THE BOX OUT OTHERWISE. Left in a box
  // turned into a grid, the element took its first cell, every child moved a
  // cell on and the bar down the box stood in its middle, while the engine's
  // bar stayed away. Each way a box stops being a block with its lines across
  // is turned on a box already given its bars, one at a time: it lets them go,
  // in the layout that turns it, before that layout is drawn, and has the room
  // the engine's bar takes in a box like it that asks nothing; in the grid its
  // own child is in the first cell. The box's child keeps its size in the
  // grid, the flex row and the columns, so only the element's own size tells
  // that the box turned. A box whose lines turn to run down changes no size an
  // observer is told, in its own writing mode, and lets them go as it next
  // scrolls. A box hidden by `display: none` and shown again keeps its bars
  // and still shows them as it scrolls; and hidden, it stands nowhere, so
  // nothing is read of where its bars stand: a padded box read so had its
  // bars moved by its padding, and stood that far past its edge for the
  // frame it was shown again in.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const turn = (style, child = {}, scroll = false) =>
      page.evaluate(
        async ({ style, child, scroll }) => {
          const box = document.querySelector("#sb-overlay");
          const own = box.querySelector("p");
          Object.assign(own.style, child);
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const before = box.querySelectorAll(":scope > .nd-scrollbars").length;
          Object.assign(box.style, style);
          // READ IN THE LAYOUT THAT TURNS IT, before it is drawn: by an
          // observer made after the script's, which is told after it, in the
          // frame that lays the box out, as an observation's first size is.
          let after = await new Promise((resolve) => {
            const seen = new ResizeObserver(() => {
              seen.disconnect();
              const first = own.getBoundingClientRect();
              const inner = box.getBoundingClientRect();
              resolve({ bars: box.querySelectorAll(".nd-scrollbars").length, offset: first.left - inner.left - box.clientLeft });
            });
            seen.observe(own);
          });
          if (scroll) {
            box.scrollBy({ left: -40, top: 40 });
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            after = { bars: box.querySelectorAll(".nd-scrollbars").length };
          }
          const twin = box.cloneNode(true);
          twin.removeAttribute("id");
          twin.removeAttribute("data-nd-scrollbars");
          twin.querySelector(".nd-scrollbars")?.remove();
          document.body.append(twin);
          const room = (element) => [element.offsetWidth - element.clientWidth, element.offsetHeight - element.clientHeight];
          const facts = { before, after, room: room(box), alone: room(twin) };
          twin.remove();
          return facts;
        },
        { style, child, scroll },
      );
    for (const [layout, style, child, scroll] of [
      ["a grid", { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "var(--noctua-space-3)" }],
      ["a flex row", { display: "flex" }, { inlineSize: "100%", flex: "none" }],
      ["columns", { columnCount: "2" }],
      ["lines that run down, scrolled", { writingMode: "vertical-rl" }, {}, true],
    ]) {
      await overlay(page, { wide: true });
      const facts = await turn(style, child, scroll);
      expect(facts.before, `${layout}: the box had its bars, so this asks nothing`).toBe(1);
      expect(facts.after.bars, `${layout}: its bars are still there`).toBe(0);
      if (layout === "a grid") expect(facts.after.offset, "its own child is not in the first cell").toBeCloseTo(0, 0);
      expect(Math.max(...facts.alone), `${layout}: a box like it that asks nothing has no bar, so this asks nothing`).toBeGreaterThan(0);
      expect(facts.room, `${layout}: the engine's bar`).toEqual(facts.alone);
    }

    // MADE EDITABLE, it is a box this file refuses.
    await overlay(page);
    const editable = await page.evaluate(async () => {
      const box = document.querySelector("#sb-overlay");
      box.contentEditable = "true";
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return box.querySelectorAll(".nd-scrollbars").length;
    });
    expect(editable, "made editable, its bars are still there").toBe(0);

    // HIDDEN AND SHOWN AGAIN, the bars stay and still follow the box.
    await overlay(page, { padded: true });
    const hidden = await page.evaluate(async () => {
      const box = document.querySelector("#sb-overlay");
      const bars = box.querySelector(".nd-scrollbars");
      const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      box.style.display = "none";
      // The frame its hiding asks for is the one after the frame that hides it.
      await frames();
      await frames();
      const moved = bars.style.translate;
      box.style.display = "";
      // Where the bar down the box stands as the box is shown, before a frame.
      const track = box.querySelector('.nd-scrollbar[data-nd-axis="y"]').getBoundingClientRect();
      const edge = box.getBoundingClientRect().left + box.clientLeft + box.clientWidth - track.right;
      await frames();
      box.scrollBy({ top: 40 });
      return { moved, edge };
    });
    expect(hidden.moved, "hidden, its bars were moved by where it stood").toBe("");
    expect(hidden.edge, "shown again, the bar down it stood off its edge").toBeCloseTo(0, 1);
    await frames(page);
    const shown = await overlayFacts(page);
    expect(shown.first, "hidden and shown again, its bars are gone").toBe("nd-scrollbars");
    expect(shown.room, "hidden and shown again, the engine's bar is back").toEqual([0, 0]);
    expect(shown.y.shown, "hidden and shown again, the bar does not show as it scrolls").toBe(true);

    // TAKEN OUT OF THE DOCUMENT FOR A FEW FRAMES AND PUT BACK, as a page keeps
    // a pane it does not show, it keeps them too; and a box given them out of
    // the document has them as it is put in.
    for (const [how, given] of [["put back", true], ["given its bars out of the document", false]]) {
      await overlay(page, { padded: true, given });
      const held = await page.evaluate(async (given) => {
        const { enhanceScrollbars } = await import("/assets/scrollbars.js");
        const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const box = document.querySelector("#sb-overlay");
        box.remove();
        if (!given) enhanceScrollbars(box);
        await frames();
        await frames();
        document.body.append(box);
        await frames();
        await frames();
        box.scrollBy({ top: 40 });
        return window.__sbGiven;
      }, given);
      expect(held, `${how}: given its bars once`).toBe(1);
      await frames(page);
      const { first, room, y } = await overlayFacts(page);
      expect(first, `${how}: its bars are gone`).toBe("nd-scrollbars");
      expect(room, `${how}: the engine's bar is back`).toEqual([0, 0]);
      expect(y.shown, `${how}: the bar does not show as it scrolls`).toBe(true);
    }
    await context.close();
  });
});

test("under a page that asks for the drawn bar, a box's overlay bars take its bar away by its own rule, and it has the drawn bar back once they go", async ({ playwright, browserName, launchOptions }) => {
  // `scrollbar-width` STAYS `auto` THERE, AND THE BOX'S OWN STYLE CHANGES.
  // WebKitGTK makes a scroller's bar as the box is laid out, the drawn one
  // only where both standard properties are `auto` then: a box laid out again
  // under `none`, shown after `display: none` or turned into a grid, and then
  // let go had GTK's own bar back, 21 of the page's pixels at 96 dots an inch,
  // beside the drawn 8 of every other scroller. And it reads the drawn bar's
  // rules again only when the box's own style changes. This suite has no
  // WebKitGTK, so what it was measured to need is held here: the box drawing
  // its bars keeps `auto` and takes no room, its own style says it holds them,
  // and once they go, released after it was hidden and shown or let go as it
  // turns into a grid, it has the drawn bar's room and says so no more.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
    const read = () =>
      page.evaluate(() => {
        const box = document.querySelector("#sb-overlay");
        const style = getComputedStyle(box);
        return {
          bars: box.querySelectorAll(":scope > .nd-scrollbars").length,
          room: box.offsetWidth - box.clientWidth,
          width: style.scrollbarWidth,
          held: style.getPropertyValue("--nd-scrollbars-held").trim(),
        };
      });
    for (const [how, letGo] of [
      ["hidden, shown and released", async () => {
        await page.evaluate(async () => {
          const box = document.querySelector("#sb-overlay");
          const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          box.style.display = "none";
          await frames();
          box.style.display = "";
          await frames();
          const { releaseScrollbars } = await import("/assets/scrollbars.js");
          releaseScrollbars(box);
        });
      }],
      ["turned into a grid of three columns", async () => {
        await page.evaluate(() => {
          Object.assign(document.querySelector("#sb-overlay").style, { display: "grid", gridTemplateColumns: "repeat(3, 1fr)" });
        });
      }],
    ]) {
      await overlay(page);
      expect(await read(), `${how}: given its bars`).toEqual({ bars: 1, room: 0, width: "auto", held: "1" });
      await letGo();
      await frames(page, 3);
      expect(await read(), `${how}: its bars gone`).toEqual({ bars: 0, room: Math.round(sizes.bar), width: "auto", held: "" });
    }
    await context.close();
  });
});

test("under a page that asks for the drawn bar, a box with overlay bars inside another says it holds them by itself, and says so no more once they go", async ({ playwright, browserName, launchOptions }) => {
  // THE INNER BOX'S OWN STYLE CHANGES WITH ITS BARS, whatever the box around
  // it says. What it says is what WebKitGTK reads its bars' rules again for
  // (above): inherited, it was said to the inner box by the outer one, given
  // its bars first, so the inner box's style did not change as its own came.
  // It kept the drawn bar beside them, 8 of the page's pixels at 96 dots an
  // inch, and released while the outer one kept its bars, it had no bar.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const sizes = await thickness(page);
    const seen = await page.evaluate(async () => {
      const { enhanceScrollbars, releaseScrollbars } = await import("/assets/scrollbars.js");
      const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn");
      const box = (holds) => {
        const area = document.createElement("div");
        area.setAttribute("data-nd-scrollbars", "overlay");
        area.style.cssText = "overflow: auto; block-size: var(--noctua-space-64)";
        const inside = document.createElement("div");
        inside.style.blockSize = "200vh";
        area.append(...holds, inside);
        return area;
      };
      const inner = box([]);
      const outer = box([inner]);
      document.body.append(outer);
      const read = () =>
        [outer, inner].map((area) => ({
          bars: area.querySelectorAll(":scope > .nd-scrollbars").length,
          room: area.offsetWidth - area.clientWidth,
          held: getComputedStyle(area).getPropertyValue("--nd-scrollbars-held").trim(),
        }));
      const out = {};
      enhanceScrollbars(outer);
      await frames();
      out.given = read();
      releaseScrollbars(inner);
      await frames();
      out.released = read();
      enhanceScrollbars(outer);
      await frames();
      out.again = read();
      releaseScrollbars(outer);
      return out;
    });
    const drawn = { bars: 1, room: 0, held: "1" };
    const none = { bars: 0, room: Math.round(sizes.bar), held: "" };
    expect(seen, "the outer box and the inner one").toEqual({ given: [drawn, drawn], released: [drawn, none], again: [drawn, drawn] });
    await context.close();
  });
});

for (const scheme of ["light", "dark"]) {
  test(`an overlay bar is drawn in the page's own colours, a red page's red and a green page's green, in ${scheme}`, async ({ playwright, browserName, launchOptions }) => {
    // THE THUMB IS THE PAGE'S INK, mixed at the point of use, over the box's
    // own ground: a page made red from the danger ramp's tokens has a red
    // thumb and the same page made green from the success ramp's a green one,
    // and on the page's own ground the ink alone makes it so.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { scheme });
      for (const ink of [false, true]) {
        for (const [ramp, channel] of HUES) {
          await paint(page, ramp, { ink });
          const what = `${ramp}${ink ? ", the ink alone" : ""}`;
          await overlay(page);
          await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 1 }));
          await frames(page);
          const facts = await overlayFacts(page);
          const shot = await page.screenshot();
          const thumb = await pixelAt(page, shot, facts.y.thumb.left + facts.y.thumb.width / 2, facts.y.thumb.top + facts.y.thumb.height / 2);
          const ground = await pixelAt(page, shot, facts.inner.left + facts.client[0] / 2, facts.inner.top + facts.client[1] / 2);
          expect(contrast(thumb, ground), `${what}: a thumb is drawn, ${thumb} on ${ground}`).toBeGreaterThan(1.2);
          expect(leads(thumb, channel), `${what}: the thumb ${thumb} is the page's hue`).toBeGreaterThanOrEqual(12);
        }
      }
      await context.close();
    });
  });
}

test("an overlay thumb is seen under more contrast and under forced colours", async ({ playwright, browserName, launchOptions }) => {
  // MORE CONTRAST: the thumb in the muted ink, and in the ink itself under a
  // pointer. FORCED COLOURS: every fill is the window's, so the thumb is drawn
  // again in the text colour, which the system keeps, and in the highlight
  // under a pointer.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    for (const mode of ["more", "forced"]) {
      const { context, page } = await open(browser, { contrastMore: mode === "more" });
      if (mode === "forced") await forceColours(page);
      await overlay(page);
      await page.evaluate(() => document.querySelector("#sb-overlay").scrollBy({ top: 1 }));
      await frames(page);
      const read = async () => {
        const facts = await overlayFacts(page);
        const shot = await page.screenshot();
        const thumb = await pixelAt(page, shot, facts.y.thumb.left + facts.y.thumb.width / 2, facts.y.thumb.top + facts.y.thumb.height / 2);
        const ground = await pixelAt(page, shot, facts.inner.left + facts.client[0] / 2, facts.inner.top + facts.client[1] / 2);
        return { facts, thumb, ground };
      };
      const shown = mode === "forced" ? await readForced(page, read) : await read();
      expect(contrast(shown.thumb, shown.ground), `${mode}: the thumb ${shown.thumb} on ${shown.ground}`).toBeGreaterThanOrEqual(3);
      const { thumb } = shown.facts.y;
      await page.mouse.move(thumb.left + thumb.width / 2, thumb.top + thumb.height / 2, { steps: 2 });
      await frames(page);
      const held = mode === "forced" ? await readForced(page, read) : await read();
      expect(held.thumb, `${mode}: under a pointer, another colour`).not.toEqual(shown.thumb);
      expect(contrast(held.thumb, held.ground), `${mode}: under a pointer, the thumb ${held.thumb} on ${held.ground}`).toBeGreaterThanOrEqual(3);
      await context.close();
    }
  });
});

test("overlay bars stand over a sticky header their box holds, under a page's header where the box is stacked apart, and a panel the box holds stands over that header", async ({ playwright, browserName, launchOptions }) => {
  // WHERE THE BARS ARE IN THE PAGE'S STACKING. They are drawn at the overlay
  // layer of the stacking context their box is in, as the README says: over
  // everything the box holds, a header it keeps stuck at the sticky layer, as
  // a table's is, among it, which a bar at a lower layer was drawn under.
  // That layer is the page's own where the box makes no context of its own,
  // so a page whose header at a lower layer passes over such a box stacks the
  // box apart, `isolation: isolate` on an element around it, and the bars go
  // under that header with what the box holds. The box itself is never made a
  // context, which would have kept a floating panel it holds, fixed at the
  // popover layer as every panel of this system is, under the page's header.
  // Under more contrast, and with a pointer on the bar, its track and its
  // thumb are opaque, so each is read as itself.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser, { contrastMore: true });
    const scene = (kind) =>
      page.evaluate(async (kind) => {
        const board = document.createElement("div");
        board.style.padding = "var(--noctua-space-8)";
        const header = document.createElement("div");
        Object.assign(header.style, {
          position: "relative",
          zIndex: "var(--noctua-layer-sticky)",
          inlineSize: "calc(2 * var(--noctua-space-64))",
          blockSize: "var(--noctua-space-16)",
          background: "var(--nc-color-accent)",
        });
        const box = document.createElement("div");
        box.id = "sb-stacked";
        box.tabIndex = 0;
        box.setAttribute("data-nd-scrollbars", "overlay");
        Object.assign(box.style, {
          inlineSize: "var(--noctua-space-64)",
          blockSize: "var(--noctua-space-48)",
          overflow: "auto",
          background: "var(--nc-color-surface)",
        });
        const held = document.createElement("div");
        Object.assign(held.style, {
          position: "sticky",
          insetBlockStart: "0",
          zIndex: "var(--noctua-layer-sticky)",
          blockSize: "var(--noctua-space-16)",
          background: "var(--nc-color-danger)",
        });
        const inside = document.createElement("p");
        inside.style.margin = "0";
        inside.style.blockSize = "calc(4 * var(--noctua-space-48))";
        let panel = null;
        if (kind === "held") {
          box.append(held, inside);
          board.append(box);
        } else {
          // The box's top runs under the page's header.
          box.append(inside);
          const under = kind === "apart" ? document.createElement("div") : box;
          if (kind === "apart") {
            under.style.isolation = "isolate";
            under.append(box);
          }
          under.style.marginBlockStart = "calc(-1 * var(--noctua-space-8))";
          if (kind === "panel") {
            panel = document.createElement("div");
            Object.assign(panel.style, {
              position: "fixed",
              zIndex: "var(--noctua-layer-popover)",
              inlineSize: "var(--noctua-space-8)",
              blockSize: "var(--noctua-space-8)",
              background: "var(--nc-color-success)",
            });
            box.append(panel);
          }
          board.append(header, under);
        }
        document.body.replaceChildren(board);
        if (panel) {
          const at = header.getBoundingClientRect();
          panel.style.left = `${at.right - at.width / 4}px`;
          panel.style.top = `${at.top + 4}px`;
        }
        const { enhanceScrollbars } = await import("/assets/scrollbars.js");
        enhanceScrollbars(board);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const style = getComputedStyle(box);
        const outer = box.getBoundingClientRect();
        const inner = { left: outer.left + parseFloat(style.borderLeftWidth), top: outer.top + parseFloat(style.borderTopWidth) };
        inner.right = inner.left + box.clientWidth;
        inner.bottom = inner.top + box.clientHeight;
        const swatch = (element) => {
          const r = element.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, bottom: r.bottom };
        };
        return {
          inner,
          header: swatch(header),
          held: kind === "held" ? swatch(held) : null,
          panel: panel ? swatch(panel) : null,
          bar: Number.parseFloat(getComputedStyle(box.querySelector(".nd-scrollbar")).width),
        };
      }, kind);
    const look = async (where) => {
      // A pointer on the bar, low in the box, where nothing passes over it.
      await page.mouse.move(where.inner.left + 4, where.inner.bottom - 8);
      await page.mouse.move(where.inner.right - where.bar / 2, where.inner.bottom - 8, { steps: 2 });
      await frames(page, 3);
      const facts = await page.evaluate(() => {
        const track = document.querySelector('#sb-stacked .nd-scrollbar[data-nd-axis="y"]');
        return {
          shown: track.hasAttribute("data-nd-shown"),
          thumb: track.firstElementChild.getBoundingClientRect().toJSON(),
          track: track.getBoundingClientRect().toJSON(),
        };
      });
      return { facts, shot: await page.screenshot() };
    };
    const at = (shot, x, y) => pixelAt(page, shot, x, y);

    // A header the box holds, stuck at the sticky layer: the track and the
    // thumb are over it.
    let where = await scene("held");
    let { facts, shot } = await look(where);
    expect(facts.shown, "held: the pointer on the bar shows it, so this asks nothing").toBe(true);
    const danger = await at(shot, where.held.x - where.bar * 4, where.held.y);
    const ground = await at(shot, where.inner.left + 8, where.inner.bottom - 8);
    const x = facts.track.left + facts.track.width / 2;
    const thumbOver = await at(shot, x, facts.thumb.top + 4);
    const trackOver = await at(shot, x, facts.thumb.bottom + 4);
    const thumbUnder = await at(shot, x, where.inner.bottom - 4);
    expect(facts.thumb.bottom + 4, "the thumb ends inside the header, so this asks nothing").toBeLessThan(where.held.bottom);
    expect(thumbOver, `the thumb over the box's own sticky header is ${thumbOver}, the header ${danger}`).not.toEqual(danger);
    expect(trackOver, `the track over the box's own sticky header is ${trackOver}, the header ${danger}`).not.toEqual(danger);
    expect(trackOver, "the track over the header is the box's ground, as below it").toEqual(ground);
    expect(thumbUnder, "so this asks nothing: the track low in the box is its ground too").toEqual(ground);

    // The box stacked apart under a page's header at the sticky layer: the
    // bars go under that header where it passes over the box.
    where = await scene("apart");
    ({ facts, shot } = await look(where));
    expect(facts.shown, "apart: the pointer on the bar shows it, so this asks nothing").toBe(true);
    const accent = await at(shot, where.header.x - where.inner.left / 2, where.header.y);
    const covered = await at(shot, x, where.inner.top + 4);
    expect(where.inner.top + 4, "the box runs under the header, so this asks nothing").toBeLessThan(where.header.bottom);
    expect(covered, `the bar where the page's header passes over the box stacked apart is ${covered}, the header ${accent}`).toEqual(accent);

    // A panel the box holds, fixed at the popover layer, over the page's header.
    where = await scene("panel");
    shot = await page.screenshot();
    const panel = await at(shot, where.panel.x, where.panel.y);
    const header = await at(shot, where.header.x - where.inner.left / 2, where.header.y);
    expect(panel, `a panel the box holds is ${panel} where it passes over the page's header, the header's ${header}`).not.toEqual(header);
    await context.close();
  });
});

test("the scrollbars page shows the three, each in a box of its own that asks for it", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE PAGE IS THE THREE BARS, not a description of them: a box that asks
  // nothing draws the thin bar, one that asks for the drawn bar has it at the
  // token's width, and one that asks for overlay bars has them, first in it,
  // and takes no room for them. Each is a named region a keyboard reaches.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    for (const scale of [1, 1.75]) {
      const { context, page } = await open(browser, { scale, page: PAGE.scrollbars });
      const { bar } = await thickness(page);
      const boxes = await page.evaluate(() =>
        [...document.querySelectorAll(".nd-scroll-demo")].map((box) => {
          const style = getComputedStyle(box);
          const border = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
          return {
            ask: box.getAttribute("data-nd-scrollbars"),
            room: box.offsetWidth - box.clientWidth - border,
            width: style.scrollbarWidth,
            first: box.firstElementChild.className,
            scrolls: box.scrollHeight > box.clientHeight,
            region: box.getAttribute("role") === "region" && !!box.getAttribute("aria-label") && box.tabIndex === 0,
          };
        }),
      );
      expect(boxes.map((box) => box.ask), `at ${scale}: the three asks`).toEqual([null, "drawn", "overlay"]);
      for (const box of boxes) {
        expect(box.scrolls, `at ${scale}, ${box.ask}: the box scrolls`).toBe(true);
        expect(box.region, `at ${scale}, ${box.ask}: a named region with a tab stop`).toBe(true);
      }
      const [plain, drawn, over] = boxes;
      expect(plain.width, `at ${scale}: asked nothing, the thin bar`).toBe("thin");
      expect(plain.room, `at ${scale}: asked nothing, a bar that takes room`).toBeGreaterThan(0);
      expect(drawn.room, `at ${scale}: the drawn bar, the token's width`).toBe(bar);
      expect(over.first, `at ${scale}: the overlay bars, first in the box`).toBe("nd-scrollbars");
      expect(over.room, `at ${scale}: the overlay bars take no room`).toBe(0);
      await context.close();
    }
  });
});
