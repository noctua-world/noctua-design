// What a focus ring is drawn as, and what drawing it never changes.
//
// `NOCTUA.md §9.8`: the focus is always visible. A ring is an outline, and an
// outline takes the corners of the box it is drawn round, so two promises
// follow and both are asked here, in a real engine:
//
// 1. THE FOCUS CHANGES NO CORNER. `base.css` set the control radius on whatever
//    had the focus. A consumer that made its page area a keyboard stop got a
//    rounded frame drawn round the whole page, and a segment of a joined group
//    was rounded where its neighbours meet it while it had the focus. Every
//    element that can take the focus, on every page, is asked whether its
//    corners, or those of anything around it, change when it does.
// 2. A REGION IS MARKED INSIDE ITSELF, SQUARE, AND A CONTROL KEEPS ITS ROUNDED
//    RING. A region, a list of choices and a box that scrolls are as wide as
//    what holds them, so a ring outside them is a frame that whatever holds
//    them cuts. Theirs is drawn inside their box, and it is read in pixels: in
//    the box, at the corner, seen against what is under it, and nowhere outside.
//
// THE FOCUS IS A SEAT'S. `data-nd-seat-focus` is styled exactly as
// `:focus-visible` is (`gates::seat_twin`, and `seats.spec.js` in pixels), and
// it moves no focus: a script that answers the focus, as a list does by marking
// an option, would change the picture for a reason that is not the ring.

import { expect, test } from "@playwright/test";

import { PAGE, forceColours, showParts, url, walker } from "./pages.js";
import { contrast, pixelAt } from "./pixels.js";

// Every walk in this file declares its tests through this line, so that a
// report names this file rather than `pages.js` (`walker` says why).
const walk = walker((title, fn) => test(title, fn));

const FOCUS = "data-nd-seat-focus";

/** What can take the focus, the way the site's own sweeps find it. */
const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex]";

walk("the focus changes no corner", {}, async ({ page, path }) => {
  await page.goto(url(path));
  await showParts(page);
  const changed = await page.evaluate(
    ([selector, focus]) => {
      const corners = (element) => {
        const style = getComputedStyle(element);
        return [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ].join(" ");
      };
      const named = (element) =>
        element.tagName.toLowerCase() +
        [...element.classList]
          .filter((name) => name.startsWith("nd-"))
          .map((name) => `.${name}`)
          .join("");
      const found = [];
      for (const element of document.querySelectorAll(selector)) {
        // What a focus rule can reach: the element, what it holds, what holds
        // it (`:focus-within` and `:has()`), and its siblings (`~` and `+`).
        const near = [element, ...element.querySelectorAll("*")];
        for (let up = element.parentElement; up; up = up.parentElement) near.push(up);
        near.push(...[...(element.parentElement?.children ?? [])].filter((it) => it !== element));
        const before = near.map(corners);
        element.setAttribute(focus, "1");
        const after = near.map(corners);
        element.removeAttribute(focus);
        near.forEach((it, index) => {
          if (before[index] === after[index]) return;
          const whose = it === element ? "its own" : `${named(it)}'s`;
          found.push(`${named(element)}: ${whose} corners, ${before[index]} to ${after[index]}`);
        });
      }
      return [...new Set(found)];
    },
    [FOCUSABLE, FOCUS],
  );
  expect(changed, "corners the focus changes").toEqual([]);
});

/** How wide the system says a ring is, read off a box that width. */
async function ringWidth(page) {
  return page.evaluate(() => {
    const probe = document.createElement("i");
    probe.style.cssText = "position:absolute;display:block;inline-size:var(--noctua-focus-width)";
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  });
}

/**
 * A box the reader can reach as a consumer draws one: the page area of a
 * window, which a keyboard is sent to as a whole. It holds words to its edge,
 * as a page does, so the ring is seen over what the region holds.
 */
async function ownRegion(page) {
  await page.evaluate(() => {
    const region = document.createElement("div");
    region.id = "nd-probe-region";
    region.setAttribute("role", "region");
    region.setAttribute("aria-label", "Probe");
    region.tabIndex = 0;
    region.style.cssText = "block-size:var(--noctua-space-48);overflow:auto";
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "A page of words that reaches the edge of the region that holds it. ".repeat(40);
    region.append(words);
    document.querySelector(".nd-main").prepend(region);
  });
}

const REGIONS = [
  {
    name: "a list of choices",
    path: PAGE.optionList,
    selector: '[data-nd-option-list="walk"][data-nd-enhanced] .nd-option-list-items',
  },
  // THE CODE TAKES THE FOCUS AND ITS SURFACE DRAWS THE RING, round the code
  // and over the lines a ring of the code's own was painted under: a marked
  // line's fill lay over it. The surface keeps the corners the reader's preset
  // gives it, and the ring follows them.
  {
    name: "a block of code",
    path: PAGE.codeBlock,
    selector: ".nd-codeblock-code[role='region']",
    corners: "its own",
  },
  // CAPPED AND COLLAPSED, the surface fades what it holds out at its foot, and
  // the ring is drawn on the surface: faded with the code, its foot was gone.
  // The code runs on under the cap, so the ring is read on the surface's own
  // box, inside its hairline.
  {
    name: "a block of code that is capped",
    path: PAGE.codeBlock,
    selector: ".nd-codeblock[data-nd-collapsed='true'] > .nd-codeblock-code[role='region']",
    drawn: (target) => target.locator("xpath=.."),
    padding: true,
    corners: "its own",
  },
  { name: "a log", path: PAGE.log, selector: ".nd-log-lines" },
  { name: "a panel of tabs", path: PAGE.tabs, selector: ".nd-tab-panel[role='tabpanel']:not([hidden])" },
  {
    name: "a table that scrolls",
    path: PAGE.tables,
    selector: ".nd-table-scroll[role='region']",
    width: 480, // allow-literal: a window narrow enough for a table to scroll
  },
  { name: "a page's own region", path: PAGE.intro, selector: "#nd-probe-region", setup: ownRegion },
];

/**
 * The region, at rest and with the focus, as two screenshots of the box the
 * ring is drawn in and a margin round it, with where that box falls in them.
 * With `padding`, the box is the one inside the border of `drawn`, which is
 * where a ring drawn over what it holds stands.
 */
async function bothWays(page, target, drawn = target, padding = false) {
  await page.mouse.move(0, 0);
  await drawn.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const box = await drawn.boundingBox();
  if (padding) {
    const [left, top, right, bottom] = await drawn.evaluate((element) => {
      const style = getComputedStyle(element);
      return ["Left", "Top", "Right", "Bottom"].map((side) => Number.parseFloat(style[`border${side}Width`]) || 0);
    });
    box.x += left;
    box.y += top;
    box.width -= left + right;
    box.height -= top + bottom;
  }
  const margin = 6;
  const clip = {
    x: Math.max(0, Math.floor(box.x) - margin),
    y: Math.max(0, Math.floor(box.y) - margin),
  };
  clip.width = Math.ceil(box.x + box.width) + margin - clip.x;
  clip.height = Math.min(Math.ceil(box.y + box.height) + margin, page.viewportSize().height) - clip.y;
  const rest = await page.screenshot({ clip });
  await target.evaluate((element, focus) => element.setAttribute(focus, "1"), FOCUS);
  const seated = await page.screenshot({ clip });
  await target.evaluate((element, focus) => element.removeAttribute(focus), FOCUS);
  const at = {
    left: box.x - clip.x,
    top: box.y - clip.y,
    right: box.x + box.width - clip.x,
    bottom: box.y + box.height - clip.y,
  };
  return { rest, seated, at };
}

/** One point in both pictures. */
async function compared(page, shots, [x, y]) {
  const was = await pixelAt(page, shots.rest, Math.floor(x), Math.floor(y));
  const is = await pixelAt(page, shots.seated, Math.floor(x), Math.floor(y));
  return { was, is, moved: was.some((value, channel) => value !== is[channel]) };
}

const near = (one, two) => one.every((value, channel) => Math.abs(value - two[channel]) <= 8);

/**
 * Asks the ring of a region where it is drawn, in pixels.
 *
 * INSIDE THE BOX, ALL ROUND IT, AS WIDE AS THE SYSTEM'S RING. Along each side,
 * at points from one end to the other and at both pixels of the ring's width,
 * the picture with the focus is the ring's colour, whatever the region holds
 * there: a ring under what the region holds is no ring.
 *
 * SEEN AGAINST WHAT THE REGION IS DRAWN ON. The ground of a side is the colour
 * most of its points have just inside the ring, and the ring stands at 3:1 or
 * more against it, which is what `NOCTUA.md §9.8` asks of a state a reader
 * sees. What the ring is drawn over is not its ground: a table's last rule, a
 * hairline under the ring, is covered, not beside it.
 *
 * IN THE CORNER, where it is square. A ring with rounded corners leaves the
 * corner pixel as it was.
 *
 * AND NOT OUTSIDE IT, where whatever holds the region would cut it.
 */
async function inside(page, region, target, where) {
  const width = await ringWidth(page);
  const drawn = region.drawn?.(target) ?? target;
  const shots = await bothWays(page, target, drawn, region.padding);
  const { left, top, right, bottom } = shots.at;
  const depths = [0.5, width - 0.5];
  const along = [0.2, 0.35, 0.5, 0.65, 0.8];
  const sides = {
    "its start": (t, d) => [left + d, top + (bottom - top) * t],
    "its end": (t, d) => [right - d, top + (bottom - top) * t],
    "its top": (t, d) => [left + (right - left) * t, top + d],
    "its foot": (t, d) => [left + (right - left) * t, bottom - d],
  };
  const ring = (await compared(page, shots, sides["its top"](0.5, depths[0]))).is;
  for (const [side, at] of Object.entries(sides)) {
    const grounds = new Map();
    for (const t of along) {
      for (const depth of depths) {
        const seen = await compared(page, shots, at(t, depth));
        expect(near(seen.is, ring), `${where}: the ring is drawn inside ${side}, ${depth}px in`).toBe(true);
      }
      const key = (await compared(page, shots, at(t, width + 1.5))).was.join();
      grounds.set(key, (grounds.get(key) ?? 0) + 1);
    }
    const ground = [...grounds].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
    expect(contrast(ring, ground), `${where}: the ring is seen against what is under it, at ${side}`).toBeGreaterThanOrEqual(3);
  }
  if (region.corners !== "its own") {
    const corner = await compared(page, shots, [left + depths[0], top + depths[0]]);
    expect(near(corner.is, ring), `${where}: the ring is square in its corner`).toBe(true);
  }
  const outside = {
    "before its start": [left - width - 1, (top + bottom) / 2],
    "after its end": [right + width + 1, (top + bottom) / 2],
    "above its top": [(left + right) / 2, top - width - 1],
    "under its foot": [(left + right) / 2, bottom + width + 1],
  };
  for (const [side, point] of Object.entries(outside)) {
    if (point[1] >= shots.at.bottom + 6 || point[1] < 0 || point[0] < 0) continue;
    const seen = await compared(page, shots, point);
    expect(seen.moved, `${where}: nothing of the ring is drawn ${side}`).toBe(false);
  }
}

/** The corners the region has, with the focus: none, or its own. */
async function corners(region, target) {
  const drawn = region.drawn?.(target) ?? target;
  const read = () =>
    drawn.evaluate((element) => {
      const s = getComputedStyle(element);
      return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius];
    });
  const rest = await read();
  await target.evaluate((element, focus) => element.setAttribute(focus, "1"), FOCUS);
  const seated = await read();
  await target.evaluate((element, focus) => element.removeAttribute(focus), FOCUS);
  return { rest, seated };
}

async function open(page, region, mode) {
  if (region.width) await page.setViewportSize({ width: region.width, height: 900 }); // allow-literal: a viewport is not a token
  await page.goto(url(region.path));
  if (mode === "forced") await forceColours(page);
  await showParts(page);
  if (mode !== "forced") {
    await page.evaluate((theme) => document.documentElement.setAttribute("data-theme", theme), mode);
  }
  await region.setup?.(page);
  const target = page.locator(region.selector).first();
  await expect(target, region.name).toBeVisible();
  return target;
}

for (const mode of ["light", "dark"]) {
  for (const region of REGIONS) {
    test(`${region.name} is marked inside itself, in ${mode}`, async ({ page }) => {
      const target = await open(page, region, mode);
      const { rest, seated } = await corners(region, target);
      expect(seated, `${region.name}: the focus changes no corner`).toEqual(rest);
      if (region.corners !== "its own") {
        const square = ["0px", "0px", "0px", "0px"]; // allow-literal: a computed corner of no radius
        expect(seated, `${region.name}: a region is square`).toEqual(square);
      }
      await inside(page, region, target, `${region.name}, ${mode}`);
    });
  }
}

test("under forced colours a region's ring is still drawn inside it", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  for (const region of REGIONS) {
    const target = await open(page, region, "forced");
    await inside(page, region, target, `${region.name}, forced colours`);
  }
});

const CONTROLS = [
  { name: "a button", path: PAGE.button, selector: '.nd-example-stage .nd-button[data-nd-shape="rounded"][data-nd-variant="solid"]' },
  { name: "a switch", path: PAGE.switchControl, selector: ".nd-example-stage .nd-switch" },
  { name: "a link", path: PAGE.prose, selector: "a.nd-a" },
  { name: "a disclosure", path: "disclosure/", selector: ".nd-example-stage .nd-disclosure-summary" },
];

test("a control keeps its rounded ring, drawn round it", async ({ page }) => {
  for (const control of CONTROLS) {
    await page.goto(url(control.path));
    await showParts(page);
    const locator = page.locator(control.selector).first();
    await expect(locator, control.name).toBeVisible();
    const radius = await page.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.cssText = "position:absolute;display:block;inline-size:var(--noctua-radius-control)";
      document.body.append(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    });
    expect(radius, "the site's controls are rounded, or this asks nothing").toBeGreaterThan(0);
    const style = await locator.evaluate((element, focus) => {
      const read = () => {
        const s = getComputedStyle(element);
        return { corner: Number.parseFloat(s.borderTopLeftRadius), offset: Number.parseFloat(s.outlineOffset) };
      };
      const rest = read();
      element.setAttribute(focus, "1");
      const seated = read();
      element.removeAttribute(focus);
      return { rest, seated };
    }, FOCUS);
    expect(style.rest.corner, `${control.name}: a control's corners, at rest`).toBe(radius);
    expect(style.seated.corner, `${control.name}: the same corners with the focus`).toBe(radius);
    expect(style.seated.offset, `${control.name}: the ring stands off the control`).toBeGreaterThanOrEqual(0);
  }

  // And in pixels, for the button: the ring is drawn above it, and not in the
  // corner a square ring would fill.
  await page.goto(url(PAGE.button));
  const button = page.locator(CONTROLS[0].selector).first();
  const width = await ringWidth(page);
  const shots = await bothWays(page, button);
  const { left, top, right } = shots.at;
  const offset = await button.evaluate((element, focus) => {
    element.setAttribute(focus, "1");
    const read = Number.parseFloat(getComputedStyle(element).outlineOffset);
    element.removeAttribute(focus);
    return read;
  }, FOCUS);
  const band = top - offset - width / 2;
  const above = await compared(page, shots, [(left + right) / 2, band]);
  expect(above.moved, "the ring is drawn above the button").toBe(true);
  expect(contrast(above.is, above.was), "the ring is seen against the page").toBeGreaterThanOrEqual(3);
  const corner = await compared(page, shots, [left - offset - width / 2, band]);
  expect(corner.moved, "the ring's corner is rounded, not square").toBe(false);
});
