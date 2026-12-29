// The scrollbars a page or a box asks for.
//
// `dist/theme.css` gives every scroller the engine's own bar, thin and in the
// page's colours, and a page that asks nothing keeps it as 0.4.3 drew it. An
// ask changes that, and a box's own wins over its page's:
//
// - `drawn`, on the root as `data-nd-page-scrollbars` or on one scroller as
//   `data-nd-scrollbars`: the bar `theme.css` draws, `--noctua-space-2` wide
//   in the page's pixels. WebKitGTK draws its own bar in the screen's pixels,
//   so beside the page's text it was smaller the larger the zoom: with overlay
//   scrolling off it took 21, 17, 14 and 12 of the page's pixels at 96, 120,
//   144 and 168 dots an inch.
// - `engine`, on one scroller: the thin bar again, under a page that asks for
//   the drawn one.
// - `auto-hide`, on one scroller: the drawn bar, hidden at rest (below).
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

test("an engine that draws no bar a sheet describes keeps its own thin one where the drawn one is asked for, and one that hides itself, always shown", async ({ playwright, browserName, launchOptions }) => {
  // FIREFOX READS NO `::-webkit-scrollbar`, and `auto` there is its wide bar.
  // Played here by asking the sheets' own condition of a name no engine has,
  // so what they write for an engine that draws the bar is not read.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const boxes = [{ id: "plain" }, { id: "drawn", ask: "drawn" }, { id: "hides", ask: "auto-hide" }];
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
    const { token, facts } = await scrollers(page, boxes);
    for (const { id } of boxes) {
      expect([facts[id].width, facts[id].colour], `${id}: the thin bar, in its colours`).toEqual(["thin", unasked.plain.colour]);
      const { ground, thumb } = await thumbOf(page, 1, facts[id], token);
      expect(thumb, `${id}: a thumb is drawn`).not.toEqual(ground);
    }
    // And a code block keeps no room for a bar it may not need.
    await page.goto(url(PAGE.codeBlock));
    await page.setViewportSize({ width: 560, height: 700 });
    await page.evaluate(() => document.fonts.ready);
    const none = await codeBlocks(page);
    await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
    expect(await codeBlocks(page), "a code block, as a page that asks nothing has it").toEqual(none);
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
  test(`around the one part of a ${scheme} page that names a palette, the drawn thumb is drawn in the ink of the page's own words`, async ({ playwright, browserName, launchOptions }) => {
    // A PAGE THAT USES THE SYSTEM IN ONE PART OF ITSELF: its root names no
    // palette, so the system's ink resolves nowhere around the part. Mixed
    // from it with nothing in its place, the thumb was no colour, and a bar
    // asked for there was an empty strip, at rest and under a pointer, where
    // the page had the engine's own bar until it asked. AND WHERE NOTHING ASKS
    // THE THUMB IS WHAT 0.4.3 MADE IT, no colour: a page written for it that
    // sets both standard properties to `auto` itself draws there what it drew.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      for (const contrastMore of [false, true]) {
        const { context, page } = await open(browser, { scheme, contrastMore });
        await page.evaluate((light) => {
          const root = document.documentElement;
          for (const name of ["data-palette", "data-theme"]) root.removeAttribute(name);
          const long = document.createElement("div");
          long.style.blockSize = "calc(64 * var(--noctua-space-64))";
          const { style } = document.body;
          style.background = `var(--nc-gray-${light ? 24 : 5})`;
          style.color = `var(--nc-gray-${light ? 2 : 23})`;
          style.overflow = "visible";
          root.style.overflow = "auto";
          document.body.replaceChildren(long);
        }, scheme === "light");
        expect(
          await page.evaluate(() => getComputedStyle(document.body).getPropertyValue("--nc-color-fg")),
          "the system's ink resolves on this page, so this asks nothing",
        ).toBe("");
        // A box that asks on a page that asks nothing, one whose bar hides
        // itself, shown with no script, and one that asks nothing and is given
        // the drawn bar's room by the page's own style, then the window of a
        // page that asks.
        const { token, facts } = await scrollers(page, [
          { id: "asks", ask: "drawn" },
          { id: "hides", ask: "auto-hide" },
          { id: "own" },
        ]);
        const own = await page.evaluate(() => {
          const box = document.getElementById("own");
          Object.assign(box.style, { scrollbarWidth: "auto", scrollbarColor: "auto" });
          return box.offsetWidth - box.clientWidth;
        });
        expect(own, "the box that asks nothing has not the drawn bar's room, so this asks nothing").toBe(token);
        const quiet = await thumbOf(page, 1, facts.own, token);
        expect(quiet.thumb, "a thumb is drawn where nothing asks, and 0.4.3 drew none").toEqual(quiet.ground);
        await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
        const { width } = page.viewportSize();
        const seen = { "the window": { rect: { left: width / 2, top: 0, right: width } }, ...facts };
        for (const [who, at] of Object.entries(seen)) {
          const what = `${who}${contrastMore ? ", more contrast" : ""}`;
          await page.mouse.move(at.rect.left + token, at.rect.top + token * 3);
          const { ground, thumb } = await thumbOf(page, 1, at, token);
          await page.mouse.move(at.rect.right - token / 2, at.rect.top + token * 1.5);
          const { thumb: under } = await thumbOf(page, 1, at, token);
          for (const [state, rgb, least] of [["at rest", thumb, 1.2], ["under a pointer", under, 1.5]]) {
            expect(contrast(rgb, ground), `${what}, ${state}: a thumb is drawn, ${rgb} on ${ground}`).toBeGreaterThan(
              contrastMore ? 3 : least,
            );
          }
        }
        await context.close();
      }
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
  // as a part of a control a reader has to see is owed. And a bar that hides
  // itself does not hide from that reader.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    for (const contrastMore of [false, true]) {
      const { context, page } = await open(browser, { contrastMore });
      await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
      const { token, facts } = await scrollers(page, [{ id: "plain" }, { id: "hides", ask: "auto-hide" }]);
      const { ground, thumb } = await thumbOf(page, 1, facts.plain, token);
      const hides = await thumbOf(page, 1, facts.hides, token);
      if (contrastMore) {
        expect(contrast(thumb, ground), `more contrast: the thumb ${thumb} on ${ground}`).toBeGreaterThanOrEqual(3);
        expect(hides.thumb, "more contrast: the thumb of a bar that hides itself, at rest").toEqual(thumb);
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
      const { token, facts } = await scrollers(page, [{ id: "plain" }, { id: "drawn", ask: "drawn" }, { id: "hides", ask: "auto-hide" }]);
      const thumbs = {};
      for (const id of ["plain", "drawn", "hides"]) thumbs[id] = await thumbOf(page, 1, facts[id], token);
      return { facts, thumbs };
    });
    for (const id of ["plain", "drawn", "hides"]) {
      expect(seen.facts[id].width, `${id}: the engine's bar`).toBe("thin");
      const { ground, thumb } = seen.thumbs[id];
      expect(contrast(thumb, ground), `${id}: the thumb ${thumb} on ${ground} is seen`).toBeGreaterThanOrEqual(3);
    }
    // The engine's bar is another height, so a code block keeps no room for it.
    await page.goto(url(PAGE.codeBlock));
    await page.setViewportSize({ width: 560, height: 700 });
    await forceColours(page);
    await page.evaluate(() => document.fonts.ready);
    const none = await codeBlocks(page);
    await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
    expect(await codeBlocks(page), "a code block, as a page that asks nothing has it").toEqual(none);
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
    // every zoom, so 12 of the page's at 168 dots an inch.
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
 * The same rules as the site's `theme.css` holds them, byte for byte but for
 * one name in the thumb's two: the ink an ask says for its thumb, in the place
 * of the system's where no palette resolves, and nothing where nothing asks.
 */
const RULES = RULES_043.replaceAll(
  "  background: color-mix(in oklab, var(--nc-color-fg) ",
  "  background: color-mix(in oklab, var(--nc-color-fg, var(--nd-scrollbar-ink)) ",
);

/**
 * Takes out of the page's sheets every rule that draws a scrollbar, and puts
 * 0.4.3's in their place: out of `theme.css` every rule that names a
 * scrollbar at all, with 0.4.3's rules where that sheet stands in the
 * cascade, and out of `components.css` the prompt's, which gives its field and
 * its mirror the thin bar again and which 0.4.3 did not have. Read and changed
 * through the engine's own parser, so a rule is a rule however it is written.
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
      (rule) => /nd-prompt/.test(rule.selectorText ?? "") && rule.style.getPropertyValue("scrollbar-width") !== "",
    );
    if (!fromTheme) throw new Error("no scrollbar rule was taken out of theme.css");
    if (!fromComponents) throw new Error("the prompt's rule was not taken out of components.css");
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
      // still holds 0.4.3's rules for the bar, with the name of an ask's ink
      // in the thumb's two (`RULES`), and the page is drawn twice: with the
      // sheets the site serves, and with every rule of theirs that draws a
      // scrollbar taken out and 0.4.3's put back, as 0.4.3's sheets drew it.
      // Every scroller of the page and four of the test's own, one of them
      // given the bar the thumb's rules draw as a page written for 0.4.3 gives
      // it, both standard properties `auto` by the page's own style, which no
      // other here is drawn by, take the same room and compute the same standard
      // properties, and the two pictures are the same, light and dark, in
      // every strip a bar of the page is drawn in, the window's and each
      // scroller's, to the pixel: not elsewhere, where a loaded machine drew
      // an icon of the page a level apart in two pictures of the same page.
      // And the same again with the pointer on that one's thumb.
      // On the prompt's page each field holds more than it shows, so the bar
      // the prompt gives its field again is drawn and held to 0.4.3's too.
      const theme = readFileSync(new URL("../../docs-site/dist/theme.css", import.meta.url), "utf8");
      expect(RULES.split("--nd-scrollbar-ink").length, "0.4.3's thumb had two rules, and an ask's ink is named in each").toBe(3);
      expect(theme, "the site's theme.css holds 0.4.3's scrollbar rules, an ask's ink named in the thumb's").toContain(RULES);
      await drawing({ playwright, browserName, launchOptions }, async (browser) => {
        for (const scheme of ["light", "dark"]) {
          const { context, page } = await open(browser, { scale, scheme, page: path });
          if (prepare) await prepare(page);
          const { token, facts } = await scrollers(page, [
            { id: "plain" },
            { id: "both", wide: true },
            { id: "third" },
            { id: "own" },
          ]);
          const own = await page.evaluate(() => {
            const box = document.getElementById("own");
            Object.assign(box.style, { scrollbarWidth: "auto", scrollbarColor: "auto" });
            return box.offsetWidth - box.clientWidth;
          });
          expect(own, `${scheme}: the box a page of 0.4.3's gives the drawn bar has not its room`).toBe(token);
          const thumb = [facts.own.rect.right - token / 2, facts.own.rect.top + token * 1.5];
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
          const drawn = async () => {
            await page.mouse.move(0, 0);
            const rest = { facts: await everyScroller(page), strips: await barStrips(page), shot: await still(page) };
            await page.mouse.move(...thumb);
            return { ...rest, under: await still(page) };
          };
          const now = await drawn();
          await asIn043(page);
          const then = await drawn();
          expect(now.facts.length, `${scheme}: the page has scrollers`).toBeGreaterThan(4);
          expect(now.facts, `${scheme}: every scroller as 0.4.3 had it`).toEqual(then.facts);
          expect(now.strips, `${scheme}: every bar where 0.4.3 had it`).toEqual(then.strips);
          const reads = async (shot) => pixelAt(page, shot, ...thumb.map((one) => one * scale));
          const [atRest, underPointer] = [await reads(then.shot), await reads(then.under)];
          expect(underPointer, `${scheme}: the pointer is on no thumb, ${atRest} at rest`).not.toEqual(atRest);
          for (const [state, one, other] of [["at rest", now.shot, then.shot], ["under a pointer", now.under, then.under]]) {
            const apart = await differIn(page, one, other, now.strips, scale);
            expect(apart.compared, `${scheme}, ${state}: the page's bars are drawn in no pixel`).toBeGreaterThan(1000);
            expect(apart.differ, `${scheme}, ${state}: the page's bars as 0.4.3 drew them, ${apart.count} pixels apart`).toEqual([]);
          }
          await context.close();
        }
      });
    });
  }
}

// --- The bar that hides itself ----------------------------------------------
//
// `data-nd-scrollbars="auto-hide"` on a box is the drawn bar, its thumb not
// painted at rest. `dist/scrollbars.js` hears the box scroll and a pointer move
// over it from one root, and marks the box for as long as its thumb shows. The
// site's shell hears the whole document, so a box a test puts in the page is
// one drawn after the call.
//
// WHAT ONLY WEBKITGTK SHOWS was measured by hand in 2.52.4, at 96 and 168 dots
// an inch with GTK's overlay scrolling on and off, since the suite has no such
// browser: the thumb is painted and gone as the mark comes and goes, at rest,
// scrolled, in a box that reads from the right, in one inside another and in a
// shadow root; it shows under a pointer and while it is dragged with the
// pointer off it; and the bar's room is the same throughout, 8 pixels at both.
// A window's bar does the same where the body asks, and under a high-contrast
// GTK theme the thumb always shows. A mark that changes no property of the box
// repaints nothing there. Over a box of 22,000 elements in one child a mark took
// 0.02 milliseconds of styling, and 72 with that property inherited. A list
// box's thumb follows the page's theme with the thin bar and did not with the
// drawn one, and a frame that asks for `auto-hide` has its bar, at both
// resolutions.

/** How long a thumb stays after the last thing that showed it. */
const IDLE = 1000;

/** Whether a box is marked as one whose thumb shows. */
const marked = (page, id = "hides") => page.evaluate((id) => document.getElementById(id).hasAttribute("data-nd-bar-shown"), id);

/** Waits until a box's thumb has gone. */
const rests = (page, id = "hides") => expect.poll(() => marked(page, id), { message: `${id}: the thumb goes` }).toBe(false);

/** Scrolls a box to its middle, so neither thumb starts its track, and waits for the page to hear it. */
async function middle(page) {
  await page.evaluate(() => {
    const box = document.getElementById("hides");
    box.scrollTo((box.scrollWidth - box.clientWidth) / 2, (box.scrollHeight - box.clientHeight) / 2);
  });
  await frames(page, 3);
}

/** The length in pixels of the thumb painted down a box and of the one along its foot: 0 for none. */
async function thumbs(page, { rect: { left, top, right, bottom }, across, down }) {
  const shot = await still(page);
  return [
    await runAlong(page, shot, [right - across / 2, top], [0, 1], bottom - top - down),
    down ? await runAlong(page, shot, [left, bottom - down / 2], [1, 0], right - left - across) : 0,
  ];
}

/** The strips a box's two bars are drawn in. */
const stripsOf = ({ rect: { left, top, right, bottom }, across, down }) => [
  [right - across, top, right, bottom],
  [left, bottom - down, right, bottom],
];

/** What a page writes to draw a thumb of its own, weighed as a page would. */
const OWN_THUMB = "#hides::-webkit-scrollbar-thumb { background: var(--nc-accent-solid); border: var(--noctua-border-hairline) solid; }";

for (const [scale, scheme, ramp, own] of [
  [1, "light", null, ""],
  [1, "dark", "danger", ""],
  [1.75, "light", "danger", ""],
  [1.75, "dark", null, ""],
  [1, "light", null, OWN_THUMB],
]) {
  test(`a bar that hides itself paints nothing at rest and is the drawn bar as its box scrolls, in the same room, ${scheme}${ramp ? ", in a red theme" : ""}${own ? ", in a page's own colours" : ""}, at a scale of ${scale}`, async ({ playwright, browserName, launchOptions }) => {
    // HELD TO PICTURES OF THE SAME BOX: at rest to one with no bar at all, and
    // as it scrolls to one that asks for the drawn bar, in every pixel of the
    // strips the two bars and their corner take. So its colours, its corner
    // and its least thumb are the drawn bar's in any theme.
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      const { context, page } = await open(browser, { scale, scheme });
      if (ramp) await paint(page, ramp);
      if (own) await page.addStyleTag({ content: own });
      const { token, facts } = await scrollers(page, [{ id: "hides", ask: "auto-hide", wide: true }]);
      const box = facts.hides;
      expect([box.across, box.down], "the drawn bar's room, both ways").toEqual([token, token]);
      const as = (style, ask = "auto-hide") =>
        page.evaluate(
          ([style, ask]) => {
            const box = document.getElementById("hides");
            Object.assign(box.style, style);
            box.setAttribute("data-nd-scrollbars", ask);
            return [box.offsetWidth - box.clientWidth, box.offsetHeight - box.clientHeight];
          },
          [style, ask],
        );
      const apart = async (one, two) => {
        const { compared, count } = await differIn(page, one, two, stripsOf(box), scale);
        expect(compared, "the strips hold pixels").toBeGreaterThan(token * token);
        return count;
      };

      await middle(page);
      await expect.poll(() => marked(page), "it scrolled").toBe(true);
      // Held shown for its picture, which a loaded machine may take longer over than the wait.
      await page.evaluate(() => {
        const box = document.getElementById("hides");
        window.held = new MutationObserver(() => box.toggleAttribute("data-nd-bar-shown", true));
        window.held.observe(box, { attributes: true });
      });
      expect(await as({}), "shown: the same room").toEqual([token, token]);
      const shown = await still(page);
      expect(await as({}, "drawn"), "the drawn bar's room").toEqual([token, token]);
      expect(await apart(shown, await still(page)), "shown: the drawn bar, pixel for pixel").toBe(0);
      await page.evaluate(() => {
        window.held.disconnect();
        document.getElementById("hides").removeAttribute("data-nd-bar-shown");
      });
      expect(await as({}), "at rest: the same room").toEqual([token, token]);
      const rest = await still(page);
      expect(await apart(rest, shown), "the drawn bar is seen").toBeGreaterThan(token * token);
      await as({ overflow: "hidden" });
      expect(await apart(rest, await still(page)), "at rest: no pixel of a bar").toBe(0);
      await context.close();
    });
  });
}

test("the thumb of a bar that hides itself shows for every scroll of its box, however it is made, and goes a moment after the last", async ({ playwright, browserName, launchOptions }) => {
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const { facts } = await scrollers(page, [{ id: "hides", ask: "auto-hide" }, { id: "other", ask: "auto-hide" }]);
    const { left, top } = facts.hides.rect;
    await page.evaluate(() => {
      const box = document.getElementById("hides");
      box.tabIndex = 0;
      window.seen = { last: 0, gone: 0 };
      box.addEventListener("scroll", () => (window.seen.last = performance.now()));
      new MutationObserver(() => box.hasAttribute("data-nd-bar-shown") || (window.seen.gone = performance.now())).observe(box, { attributes: true });
    });
    // The pointer that turns the wheel is over the box before, and at rest.
    await page.mouse.move(left + 40, top + 40);
    for (const [how, scroll] of [
      ["a script", () => page.evaluate(() => document.getElementById("hides").scrollBy(0, 20))],
      ["the wheel", () => page.mouse.wheel(0, 20)],
      ["a key", async () => {
        await page.evaluate(() => document.getElementById("hides").focus({ preventScroll: true }));
        await page.keyboard.press("PageDown");
      }],
    ]) {
      await rests(page);
      expect(await thumbs(page, facts.hides), `${how}: none at rest`).toEqual([0, 0]);
      await scroll();
      await expect.poll(() => marked(page), `${how}: it shows`).toBe(true);
      await rests(page);
      const { last, gone } = await page.evaluate(() => window.seen);
      expect(gone - last, `${how}: it goes a moment after the last scroll`).toBeGreaterThanOrEqual(IDLE - 1);
      expect(gone - last, `${how}: and no longer after it`).toBeLessThan(2 * IDLE);
    }
    expect(await marked(page, "other"), "a box that did not scroll").toBe(false);

    // A SCROLL LONGER THAN THE WAIT keeps it shown throughout.
    const throughout = await page.evaluate(
      (idle) =>
        new Promise((done) => {
          const box = document.getElementById("hides");
          const start = performance.now();
          let shown = 0;
          const step = () => {
            if (shown) shown = box.hasAttribute("data-nd-bar-shown") ? shown + 1 : -1;
            else if (box.hasAttribute("data-nd-bar-shown")) shown = 1;
            if (shown < 0 || performance.now() - start > idle * 1.5) return done(shown);
            box.scrollTop = box.scrollTop > 100 ? 0 : box.scrollTop + 1;
            requestAnimationFrame(step);
          };
          step();
        }),
      IDLE,
    );
    expect(throughout, "a scroll of a second and a half").toBeGreaterThan(5);
    await context.close();
  });
});

test("the thumb of a bar that hides itself shows while a pointer moves over its box, is on the thumb or drags it, and goes with the pointer at rest", async ({ playwright, browserName, launchOptions }) => {
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const { token, facts } = await scrollers(page, [{ id: "hides", ask: "auto-hide" }]);
    const { left, top, right } = facts.hides.rect;
    const painted = async () => (await thumbs(page, facts.hides))[0] > 0;
    await middle(page);
    await rests(page);
    await page.evaluate(() => {
      window.writes = 0;
      new MutationObserver((records) => (window.writes += records.length)).observe(document.getElementById("hides"), { attributes: true });
    });
    await page.mouse.move(left + 40, top + 40);
    await page.mouse.move(left + 60, top + 60, { steps: 8 });
    expect(await marked(page), "a pointer that moves over it").toBe(true);
    expect(await page.evaluate(() => window.writes), "one mark for nine moves").toBe(1);
    await rests(page);
    expect(await painted(), "a pointer at rest over it").toBe(false);
    // The track's foot, where no thumb is: the bar is the box's own.
    await page.mouse.move(right - token / 2, top + 4);
    expect(await marked(page), "a pointer that moves on its track").toBe(true);

    // ON THE THUMB, for as long as it is there, and no longer than that.
    const thumb = await page.evaluate(() => {
      const box = document.getElementById("hides");
      return ((box.scrollTop + box.clientHeight / 2) / box.scrollHeight) * box.clientHeight;
    });
    await page.mouse.move(right - token / 2, top + thumb);
    await rests(page);
    expect(await painted(), "a pointer at rest on the thumb").toBe(true);
    const before = await page.evaluate(() => document.getElementById("hides").scrollTop);
    await page.mouse.down();
    await page.mouse.move(right - token / 2, top + thumb + 10);
    await page.mouse.move(right + 60, top + thumb + 10);
    await rests(page);
    expect(await painted(), "held still by a pointer that has left it").toBe(true);
    expect(await page.evaluate(() => document.getElementById("hides").scrollTop), "the engine drags it").toBeGreaterThan(before);
    await page.mouse.up();
    await page.mouse.move(right + 80, top + thumb + 40);
    await rests(page);
    expect(await painted(), "let go").toBe(false);
    await context.close();
  });
});

test("a pointer shows the bar of every box around it that asks, a scroll that of the box that scrolls alone, and the page's own scroll none", async ({ playwright, browserName, launchOptions }) => {
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const { facts } = await scrollers(page, [{ id: "hides", ask: "auto-hide" }]);
    const { left, top } = facts.hides.rect;
    await page.evaluate(() => {
      const outer = document.getElementById("hides");
      for (const [id, ask] of [["inner", "auto-hide"], ["plain", "drawn"]]) {
        const box = document.createElement("div");
        box.id = id;
        box.setAttribute("data-nd-scrollbars", ask);
        Object.assign(box.style, { overflow: "auto", blockSize: "var(--noctua-space-12)" });
        box.innerHTML = '<div style="block-size: var(--noctua-space-64)"></div>';
        outer.prepend(box);
      }
      const tall = document.createElement("div");
      tall.style.blockSize = "300vh";
      document.body.append(tall);
      document.documentElement.style.overflow = "auto";
    });
    const shown = async () => [await marked(page), await marked(page, "inner"), await marked(page, "plain")];
    const scroll = (id) => page.evaluate((id) => (id ? document.getElementById(id) : window).scrollBy(0, 10), id);
    const quiet = () => Promise.all([rests(page), rests(page, "inner")]);
    await scroll("inner");
    await expect.poll(shown, "the inner box scrolls").toEqual([false, true, false]);
    await quiet();
    await scroll("plain");
    await frames(page, 3);
    expect(await shown(), "a box in it whose bar does not hide scrolls").toEqual([false, false, false]);
    await scroll();
    await frames(page, 3);
    expect(await page.evaluate(() => scrollY), "the page scrolls").toBeGreaterThan(0);
    // What a script sends the document itself is about no box.
    await page.evaluate(() => document.dispatchEvent(new PointerEvent("pointermove")));
    expect(await shown(), "the page scrolls, and a move is sent the document").toEqual([false, false, false]);
    await page.mouse.move(left + 20, top + 60);
    expect(await shown(), "a pointer over the inner box is over both").toEqual([true, true, false]);
    // An engine draws a window's bar by the body's rules where the root asks
    // for the drawn bar and the body asks as well. The root's own thin bar,
    // where it asks nothing, is the engine's, whatever the body asks.
    const body = () => page.evaluate(() => document.body.hasAttribute("data-nd-bar-shown"));
    const strip = () =>
      page.evaluate(() => ({
        room: innerWidth - document.documentElement.clientWidth,
        width: getComputedStyle(document.documentElement).scrollbarWidth,
      }));
    const plain = await strip();
    expect(plain.width, "a page that asks nothing").toBe("thin");
    await page.evaluate(() => document.body.setAttribute("data-nd-scrollbars", "auto-hide"));
    await frames(page, 2);
    expect(await strip(), "a body that asks alone: the window keeps the engine's bar").toEqual(plain);
    await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
    await frames(page, 2);
    expect(await strip(), "a body that asks under a root that does: the window has the drawn bar").toEqual({
      room: (await scrollers(page, [])).token,
      width: "auto",
    });
    expect(await body(), "a body that asks, at rest").toBe(false);
    await scroll();
    await expect.poll(body, "a body that asks: the window scrolls").toBe(true);
    await context.close();
  });
});

test("a pointer over what a slot holds shows the bar of the box around the slot, and of one around its host", async ({ playwright, browserName, launchOptions }) => {
  // What a component is given stands in the page's own tree, and the box that
  // scrolls it in the component's shadow root: no ancestor of it is that box.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const { facts } = await scrollers(page, [{ id: "hides", ask: "auto-hide" }]);
    const { left, top } = facts.hides.rect;
    await page.evaluate(async () => {
      const host = document.createElement("div");
      const root = host.attachShadow({ mode: "open" });
      const box = document.createElement("div");
      box.setAttribute("data-nd-scrollbars", "auto-hide");
      Object.assign(box.style, { overflow: "auto", blockSize: "var(--noctua-space-24)" });
      box.append(document.createElement("slot"));
      root.append(box);
      const given = document.createElement("div");
      given.style.blockSize = "var(--noctua-space-64)";
      host.append(given);
      document.getElementById("hides").prepend(host);
      window.box = box;
      (await import("/assets/scrollbars.js")).enhanceScrollbars(root);
    });
    const shown = async () => [await page.evaluate(() => window.box.hasAttribute("data-nd-bar-shown")), await marked(page)];
    expect(await shown(), "at rest").toEqual([false, false]);
    await page.mouse.move(left + 20, top + 20);
    expect(await shown(), "a pointer over what the slot holds").toEqual([true, true]);
    await context.close();
  });
});

test("a form that asks is a box like another, whatever its controls are named", async ({ playwright, browserName, launchOptions }) => {
  // A form answers for a control by its name, before a method or a property of
  // its own: one that writes a message has a `body`, two of that name answer as
  // a list, and one that asks for data has a `dataset`. And a window answers for
  // an element by its `id`, as a list of matches may have.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    for (const [what, controls] of [
      ["a control named body", '<textarea name="body"></textarea>'],
      ["two of them", '<input type="radio" name="body"><input type="radio" name="body">'],
      ["a control named matches", '<input id="matches">'],
      ["a control named dataset", '<select name="dataset"></select>'],
      ["controls named as an element's methods", '<input id="getAttribute"><input name="toggleAttribute"><input name="removeAttribute">'],
    ]) {
      await page.evaluate((controls) => {
        const form = document.createElement("form");
        form.id = "asks";
        form.setAttribute("data-nd-scrollbars", "auto-hide");
        Object.assign(form.style, { overflow: "auto", blockSize: "var(--noctua-space-12)" });
        form.innerHTML = `${controls}<div style="block-size: var(--noctua-space-64)"></div>`;
        document.body.prepend(form);
      }, controls);
      expect(await marked(page, "asks"), `${what}: at rest`).toBe(false);
      await page.evaluate(() => document.getElementById("asks").scrollBy(0, 20));
      await expect.poll(() => marked(page, "asks"), `${what}: the form scrolls`).toBe(true);
      await rests(page, "asks");
      await page.evaluate(() => document.getElementById("asks").dispatchEvent(new PointerEvent("pointermove", { bubbles: true })));
      expect(await marked(page, "asks"), `${what}: a pointer moves over the form`).toBe(true);
      await page.evaluate(() => document.getElementById("asks").remove());
    }
    await context.close();
  });
});

test("a bar that hides itself is the drawn one with no script and once its root is released, and one call hears a root however often it is made", async ({ playwright, browserName, launchOptions }) => {
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const boxes = [{ id: "hides", ask: "auto-hide" }];
    const painted = async () => (await thumbs(page, (await scrollers(page, boxes)).facts.hides))[0] > 0;
    const call = (name) =>
      page.evaluate(async (name) => (await import("/assets/scrollbars.js"))[name](), name);
    const scrolled = async () => {
      await middle(page);
      return marked(page);
    };
    // A box put in after the call, which nothing has touched.
    expect(await painted(), "heard").toBe(false);
    await call("enhanceScrollbars");
    expect(await painted(), "called twice").toBe(false);
    await call("releaseScrollbars");
    expect(await painted(), "released once").toBe(true);
    expect(await scrolled(), "released: nothing is heard").toBe(false);
    await call("enhanceScrollbars");
    expect(await painted(), "called again").toBe(false);
    expect(await scrolled(), "called again: heard").toBe(true);
    await call("releaseScrollbars");
    await rests(page);

    await page.route("**/scrollbars.js", (route) => route.abort());
    await page.reload();
    expect(await painted(), "the script blocked").toBe(true);
    await context.close();
  });
});

test("an element, a link and a shadow root are roots as the document is, and a fragment throws nothing", async ({ playwright, browserName, launchOptions }) => {
  // A link has a `host` of its own, a string, where a shadow root has the
  // element that holds it.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await page.evaluate(async () => (await import("/assets/scrollbars.js")).releaseScrollbars());
    for (const kind of ["div", "a", "a shadow root"]) {
      const { facts } = await scrollers(page, [{ id: "hides", ask: "auto-hide" }]);
      const call = (name) =>
        page.evaluate(
          async ([kind, name]) => {
            const module = await import("/assets/scrollbars.js");
            const theme = [...document.querySelectorAll("link")].find((link) => link.href.endsWith("/theme.css"));
            if (!window.root?.isConnected) {
              const wrap = document.createElement(kind === "a" ? "a" : "div");
              if (kind === "a") wrap.href = "https://noctua.world/";
              document.body.append(wrap);
              window.root = kind === "a shadow root" ? wrap.attachShadow({ mode: "open" }) : wrap;
              window.wrap = wrap;
              window.inside = document.getElementById("hides");
              if (kind === "a shadow root") {
                const sheet = theme.cloneNode();
                const loaded = new Promise((done) => (sheet.onload = done));
                window.root.append(sheet, window.inside);
                await loaded;
              } else window.root.append(window.inside);
            }
            module[name](window.root);
            module[name](document.createDocumentFragment());
          },
          [kind, name],
        );
      const painted = async () => (await thumbs(page, facts.hides))[0] > 0;
      const gone = () => expect.poll(() => page.evaluate(() => window.inside.hasAttribute("data-nd-bar-shown")), `${kind}: it goes`).toBe(false);
      await call("enhanceScrollbars");
      expect(await painted(), `${kind}: heard, at rest`).toBe(false);
      await page.mouse.move(facts.hides.rect.left + 40, facts.hides.rect.top + 40, { steps: 3 });
      expect(await page.evaluate(() => window.inside.hasAttribute("data-nd-bar-shown")), `${kind}: a pointer over it`).toBe(true);
      await gone();
      await page.mouse.move(1, 1);
      await call("releaseScrollbars");
      expect(await painted(), `${kind}: released`).toBe(true);
      await page.evaluate(() => {
        window.wrap.remove();
        window.root = null;
      });
    }
    await context.close();
  });
});

test("a bar's mark styles its box and nothing the box holds, and a root's its boxes", async ({ playwright, browserName, launchOptions }) => {
  // THE 4,000 ROWS HERE ARE THE BOX'S OWN CHILDREN, which Chromium styles again
  // at any change of the box's own style where the box has a `::selection` of
  // its own: `base.css` gives each palette and each theme one, and a page may
  // give one to any box. So the property a mark changes for WebKitGTK is not
  // written in this engine, and the thumb is painted without.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await scrollers(page, [{ id: "hides", ask: "auto-hide" }]);
    await page.evaluate(async () => {
      (await import("/assets/scrollbars.js")).releaseScrollbars();
      document.getElementById("hides").innerHTML = "<p><b>w</b></p>".repeat(4000);
    });
    await still(page);
    const cdp = await context.newCDPSession(page);
    /** How many elements the engine styles as `change` is made. */
    const styled = async (change) => {
      const events = [];
      const hear = ({ value }) => events.push(...value);
      cdp.on("Tracing.dataCollected", hear);
      await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["devtools.timeline"] }, transferMode: "ReportEvents" });
      await change();
      await frames(page, 3);
      const done = new Promise((resolve) => cdp.once("Tracing.tracingComplete", resolve));
      await cdp.send("Tracing.end");
      await done;
      cdp.off("Tracing.dataCollected", hear);
      const passes = events.filter((event) => event.name === "UpdateLayoutTree").map((event) => event.args.elementCount ?? 0);
      expect(passes.length, "the engine styled something").toBeGreaterThan(0);
      return passes.reduce((sum, count) => sum + count, 0);
    };
    const call = (name) => styled(() => page.evaluate(async (name) => (await import("/assets/scrollbars.js"))[name](), name));
    const mark = (on) => styled(() => page.evaluate((on) => document.getElementById("hides").toggleAttribute("data-nd-bar-shown", on), on));
    /** Has the box name a scope of its own, or none. */
    const names = (scope) =>
      page.evaluate((scope) => {
        const box = document.getElementById("hides");
        for (const name of ["data-palette", "data-theme"]) box.removeAttribute(name);
        if (scope) box.setAttribute(...scope);
      }, scope);
    expect(await styled(() => page.evaluate(() => (document.getElementById("hides").style.fontStyle = "italic"))), "what it holds, styled").toBeGreaterThan(8000);
    // EACH IS MADE TWICE AND THE LEAST OF THE TWO COUNTS. On a desktop Chromium
    // styles the whole page once more some time after it starts, for the
    // system's colours, and that pass fell in one of these windows in 1 run of
    // 40 to 120. A mark that styled what the box holds would at each.
    const over = [];
    for (const scope of [null, ["data-palette", "ember"], ["data-theme", "dark"]]) {
      await names(scope);
      await still(page);
      const counts = { heard: [], shown: [], gone: [], released: [] };
      for (let time = 0; time < 2; time += 1) {
        counts.heard.push(await call("enhanceScrollbars"));
        counts.shown.push(await mark(true));
        counts.gone.push(await mark(false));
        counts.released.push(await call("releaseScrollbars"));
      }
      for (const [what, both] of Object.entries(counts)) {
        if (Math.min(...both) >= 100) over.push(`${scope?.join(" ") ?? "a plain box"}, ${what}: ${both.join(" and ")} elements styled`);
      }
    }
    expect(over, "marks that styled what the box holds").toEqual([]);
    await context.close();
  });
});

test("where an engine carries no selection down, a mark changes a property of its box that nothing the box holds inherits", async ({ playwright, browserName, launchOptions }) => {
  // WEBKITGTK READS A BAR'S RULES AGAIN ONLY AS ITS BOX'S OWN STYLE CHANGES, and
  // a property the box's words inherited would style them all at each mark. Such
  // an engine is played by asking the sheet's condition of a name none has.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await page.route(/\/theme\.css$/, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replaceAll("selector(::scroll-marker)", "selector(::nd-none)");
      await route.fulfill({ response, body });
    });
    await page.reload();
    await scrollers(page, [{ id: "hides", ask: "auto-hide" }]);
    const says = (shown) =>
      page.evaluate((shown) => {
        const box = document.getElementById("hides");
        box.toggleAttribute("data-nd-bar-shown", shown);
        return [box, box.firstElementChild].map((one) => getComputedStyle(one).getPropertyValue("--nd-bar-rests"));
      }, shown);
    expect(await says(false), "at rest").toEqual(["1", ""]);
    expect(await says(true), "shown").toEqual(["", ""]);
    await page.evaluate(async () => (await import("/assets/scrollbars.js")).releaseScrollbars());
    expect(await says(false), "not heard").toEqual(["", ""]);
    await context.close();
  });
});

test("a list box and a frame keep the thin bar under every ask, and a list box's thumb shows at rest", async ({ playwright, browserName, launchOptions }) => {
  // WEBKITGTK READS A LIST BOX'S BAR ONCE, as it lays the box out: drawn, its
  // thumb stayed in the ink of the theme it was laid out in, 1.04 to 1 on its
  // ground once a page went dark, and hidden at rest it came back for no mark.
  // A FRAME'S BAR it draws by the rules of the frame's element, and tells its
  // scrolls to the page in the frame alone, so one hidden at rest never showed.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    const { facts } = await scrollers(page, [{ id: "plain" }, { id: "hides", ask: "auto-hide" }]);
    const thin = [facts.plain.width, facts.plain.colour, facts.plain.across];
    expect(thin[0], "a page that asks nothing: the thin bar").toBe("thin");
    /** The box `hides` drawn anew as another element, and the bar it has. */
    const as = (name, attributes, ask) =>
      page.evaluate(([name, attributes, ask]) => {
        const old = document.getElementById("hides");
        const box = document.createElement(name);
        box.id = "hides";
        box.className = "sb-probe";
        for (const [key, value] of Object.entries(attributes)) box.setAttribute(key, value);
        if (ask) box.setAttribute("data-nd-scrollbars", ask);
        box.style.cssText = old.style.cssText;
        box.style.border = "0";
        if (name === "select") box.innerHTML = "<option>one</option>".repeat(80);
        old.replaceWith(box);
        const { left, top, right, bottom } = box.getBoundingClientRect();
        const { scrollbarWidth, scrollbarColor } = getComputedStyle(box);
        return { bar: [scrollbarWidth, scrollbarColor], rect: { left, top, right, bottom }, across: box.offsetWidth - box.clientWidth, down: 0 };
      }, [name, attributes, ask]);
    for (const asked of [false, true]) {
      if (asked) await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
      for (const ask of [null, "drawn", "auto-hide"]) {
        const where = `${asked ? "a page that asks" : "a page that asks nothing"}, ${ask ?? "no"} ask`;
        for (const attributes of [{ size: "6" }, { multiple: "" }]) {
          const list = await as("select", attributes, ask);
          expect([...list.bar, list.across], `${where}: ${Object.keys(attributes)}`).toEqual(thin);
          expect((await thumbs(page, list))[0], `${where}: ${Object.keys(attributes)}, its thumb at rest`).toBeGreaterThan(8);
        }
        for (const name of ["iframe", "object", "embed"]) {
          expect((await as(name, {}, ask)).bar, `${where}: ${name}`).toEqual(thin.slice(0, 2));
        }
      }
    }
    await context.close();
  });
});

/**
 * The page's code blocks as they stand: the first whose lines run past it and
 * the first whose lines fit. Of each, the block's height, the room of its bar,
 * and how far under its last line the bar starts and the surface ends.
 */
const codeBlocks = (page) =>
  page.evaluate(() => {
    const boxes = [...document.querySelectorAll(".nd-codeblock-code")].filter((one) => one.getClientRects().length > 0);
    const of = (box) => {
      const surface = box.parentElement;
      const edge = parseFloat(getComputedStyle(surface).borderBlockEndWidth);
      const line = box.lastElementChild.getBoundingClientRect().bottom;
      return {
        tall: surface.getBoundingClientRect().height,
        bar: box.offsetHeight - box.clientHeight,
        over: getComputedStyle(box).overflow,
        toBar: box.getBoundingClientRect().bottom - (box.offsetHeight - box.clientHeight) - line,
        toEdge: surface.getBoundingClientRect().bottom - edge - line,
      };
    };
    return {
      past: of(boxes.find((box) => box.scrollWidth > box.clientWidth)),
      fits: of(boxes.find((box) => box.scrollWidth <= box.clientWidth)),
    };
  });

test("the drawn bar lies in the foot of a code block, which is as tall as one with no bar whether or not a line runs past it", async ({ playwright, browserName, launchOptions }) => {
  // THE ROOM IS KEPT, NEVER BROUGHT BY A LINE. In a flex or a grid layout
  // WebKitGTK 2.52.4 gives a box the room of a bar that comes only once all
  // around it is laid out: the code grew 8 pixels past its surface, which cut
  // the whole bar off, at first load and as the window was made narrower. With
  // the room kept the bar was inside it there in a flex row, in a grid and in a
  // block, at 96 and 168 dots an inch with GTK's overlay scrolling on and off,
  // and each block as tall as with no bar. This holds what brings that about.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser, { page: PAGE.codeBlock });
    await page.setViewportSize({ width: 560, height: 700 });
    await page.evaluate(() => document.fonts.ready);
    const ask = (where, value) =>
      page.evaluate(
        ([where, value]) => {
          for (const one of document.querySelectorAll("[data-nd-page-scrollbars], .nd-codeblock-code[data-nd-scrollbars]")) {
            one.removeAttribute("data-nd-page-scrollbars");
            one.removeAttribute("data-nd-scrollbars");
          }
          if (/page/.test(where)) document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn");
          if (/code/.test(where)) for (const one of document.querySelectorAll(".nd-codeblock-code")) one.setAttribute("data-nd-scrollbars", value);
        },
        [where, value],
      );
    const token = 8;
    const none = await codeBlocks(page);
    expect(none.fits, "asked nothing: no bar where the lines fit").toMatchObject({ bar: 0, over: "auto", toEdge: 2 * token });
    expect(none.past.bar, "asked nothing: a bar where one runs past").toBeGreaterThan(0);
    for (const [where, value] of [["page", ""], ["code", "drawn"], ["code", "auto-hide"], ["page and code", "auto-hide"]]) {
      await ask(where, value);
      const asked = await codeBlocks(page);
      const what = `${where} ${value}`;
      for (const kind of ["past", "fits"]) {
        expect(asked[kind], `${what}, ${kind}: the bar in the foot`).toMatchObject({ bar: token, toBar: token, toEdge: 2 * token });
      }
      expect(asked.fits.tall, `${what}: as tall as where nothing asks`).toBe(none.fits.tall);
      expect(asked.past.tall, `${what}: as tall as with no bar`).toBe(none.past.tall - none.past.bar);
    }
    for (const where of ["code", "page and code"]) {
      await ask(where, "engine");
      expect(await codeBlocks(page), `${where} engine: as a page that asks nothing`).toEqual(none);
    }
    // A page's own weight for its code block is what it was.
    await ask("page", "");
    await page.addStyleTag({ content: ".nd-codeblock-code { padding: 0; max-block-size: 2lh; }" });
    const own = await page.evaluate(() => {
      const box = document.querySelector(".nd-codeblock-code");
      box.scrollTop = 1000;
      return [getComputedStyle(box).paddingBlockEnd, box.scrollTop > 0];
    });
    expect(own, "a page's own padding, and a height of its own that scrolls").toEqual(["0px", true]);
    await context.close();
  });
});

test("the scrollbars page shows each bar in a box of its own that asks for it, and the two drawn ones in a red theme", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    for (const scheme of ["light", "dark"]) {
      const { context, page } = await open(browser, { scheme, page: PAGE.scrollbars });
      const boxes = page.locator(".nd-scroll-demo");
      const asks = await boxes.evaluateAll((all) => all.map((box) => box.getAttribute("data-nd-scrollbars")));
      expect(asks, `${scheme}: the asks`).toEqual([null, "drawn", "auto-hide", "drawn", "auto-hide"]);
      for (const [at, ask] of asks.entries()) {
        const what = `${scheme}, ${at}, ${ask}`;
        const box = boxes.nth(at);
        await box.scrollIntoViewIfNeeded();
        await page.mouse.move(1, 1);
        await expect.poll(() => box.evaluate((box) => box.hasAttribute("data-nd-bar-shown")), what).toBe(false);
        const facts = await box.evaluate((box) => {
          const token = document.createElement("div");
          token.style.inlineSize = "var(--noctua-space-2)";
          document.body.append(token);
          const width = token.getBoundingClientRect().width;
          token.remove();
          const { left, top, right, bottom } = box.getBoundingClientRect();
          const line = box.clientLeft;
          return {
            token: width,
            across: box.offsetWidth - box.clientWidth - 2 * line,
            width: getComputedStyle(box).scrollbarWidth,
            rect: { left: left + line, top: top + line, right: right - line, bottom: bottom - line },
            region: box.getAttribute("role") === "region" && !!box.getAttribute("aria-label") && box.tabIndex === 0,
          };
        });
        expect(facts.region, `${what}: a named region with a tab stop`).toBe(true);
        const { ground, thumb } = await thumbOf(page, 1, facts, facts.token);
        if (ask) expect(facts.across, `${what}: the token's width`).toBe(facts.token);
        else expect([facts.width, facts.across > 0], `${what}: the thin bar, beside what it scrolls`).toEqual(["thin", true]);
        if (ask === "auto-hide") {
          expect(thumb, `${what}: hidden at rest`).toEqual(ground);
          await box.evaluate((box) => box.scrollBy(0, 1));
          await expect.poll(() => box.evaluate((box) => box.hasAttribute("data-nd-bar-shown")), what).toBe(true);
        } else {
          expect(thumb, `${what}: a thumb is drawn`).not.toEqual(ground);
          if (at > 2) expect(leads(thumb, RED), `${what}: a red thumb, ${thumb}`).toBeGreaterThanOrEqual(12);
        }
        if (at > 2) expect(leads(ground, RED), `${what}: a red ground, ${ground}`).toBeGreaterThanOrEqual(6);
      }
      await context.close();
    }
  });
});
