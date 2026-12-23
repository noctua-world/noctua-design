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
//
// THE RUNNER HIDES EVERY SCROLLBAR (`--hide-scrollbars`), so each test here
// starts a browser of its own that draws them.
//
// COLOURS ARE READ OFF PIXELS, as everywhere in this suite (`pixels.js`).

import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { PAGE, forceColours, url } from "./pages.js";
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

/** Runs `use` with a browser that draws its scrollbars, and closes it. */
async function drawing({ playwright, browserName, launchOptions }, use) {
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    return await use(browser);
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
 * says of each the room its bars take, the width its standard property
 * computes to, and where it is.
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
  await frames(page);
  const shot = await page.screenshot();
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
      expect(await rail(), "asked: the rail draws none").toBe("none");
      await context.close();
    });
  });
}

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

test("under forced colours a page that asks for the drawn scrollbar has the engine's, and it is seen", async ({ playwright, browserName, launchOptions }) => {
  // A THUMB DRAWN BY A SHEET IS A FILL, and under forced colours the system
  // paints every fill as the window: the drawn thumb was the window's white on
  // the window's white, and the box showed no bar at all. So under forced
  // colours the engine draws its own bar again, in the system's colours.
  await drawing({ playwright, browserName, launchOptions }, async (browser) => {
    const { context, page } = await open(browser);
    await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-scrollbars", "drawn"));
    await forceColours(page);
    const { token, facts } = await scrollers(page, [{ id: "plain" }, { id: "drawn", ask: "drawn" }]);
    for (const id of ["plain", "drawn"]) {
      expect(facts[id].width, `${id}: the engine's bar`).toBe("thin");
      const { ground, thumb } = await thumbOf(page, 1, facts[id], token);
      expect(contrast(thumb, ground), `${id}: the thumb ${thumb} on ${ground} is seen`).toBeGreaterThanOrEqual(3);
    }
    await context.close();
  });
});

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
 * cascade. Read and changed through the engine's own parser, so a rule is a
 * rule however it is written.
 */
async function asIn043(page) {
  await page.evaluate((rules) => {
    const sheets = [...document.styleSheets];
    const theme = sheets.find((sheet) => sheet.href?.endsWith("/theme.css"));
    if (!theme) throw new Error("the page links no theme.css");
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
    if (!fromTheme) throw new Error("no scrollbar rule was taken out of theme.css");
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

for (const scale of [1, 1.75]) {
  test(`a page that asks nothing draws every scrollbar as 0.4.3 did, at a scale of ${scale}`, async ({ playwright, browserName, launchOptions }) => {
    // NOTHING CHANGES FOR A PAGE THAT ASKS NOTHING. The site's `theme.css`
    // still holds 0.4.3's rules for the bar, byte for byte, and the page is
    // drawn twice: with the sheets the site serves, and with every rule of
    // theirs that draws a scrollbar taken out and 0.4.3's put back, as
    // 0.4.3's sheets drew it. Every scroller of the page and three of the
    // test's own take the same room and compute the same standard
    // properties, and the two pictures are the same, light and dark.
    const theme = readFileSync(new URL("../../docs-site/dist/theme.css", import.meta.url), "utf8");
    expect(theme, "the site's theme.css holds 0.4.3's scrollbar rules").toContain(RULES_043);
    await drawing({ playwright, browserName, launchOptions }, async (browser) => {
      for (const scheme of ["light", "dark"]) {
        const { context, page } = await open(browser, { scale, scheme });
        await scrollers(page, [{ id: "plain" }, { id: "both", wide: true }, { id: "third" }]);
        // The page settled: its faces in, and two frames with nothing left to lay out.
        await page.evaluate(() => document.fonts.ready);
        await frames(page);
        const now = { facts: await everyScroller(page), shot: await page.screenshot() };
        await asIn043(page);
        const then = { facts: await everyScroller(page), shot: await page.screenshot() };
        expect(now.facts.length, `${scheme}: the page has scrollers`).toBeGreaterThan(4);
        expect(now.facts, `${scheme}: every scroller as 0.4.3 had it`).toEqual(then.facts);
        expect(now.shot.equals(then.shot), `${scheme}: the page as 0.4.3 drew it`).toBe(true);
        await context.close();
      }
    });
  });
}
