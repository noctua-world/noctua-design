// What a focus ring is drawn as, and what drawing it never changes.
//
// `NOCTUA.md §9.8`: the focus is always visible. A ring is an outline, and an
// outline takes the corners of the box it is drawn round, so two promises
// follow and both are asked here, in a real engine:
//
// 1. THE FOCUS ROUNDS WHAT IT ROUNDED IN 0.4.0, AND NOTHING ELSE. `base.css`
//    gives whatever has the focus a control's corners, at the weight of the
//    state alone, as 0.4.0 did, so a link, a bare button, a menu's item or a
//    split's handle, of the system's or of a page's own, draws no box and has
//    a rounded ring. Two things are left as they are: a region, which rounded
//    was a frame round the whole page, and a segment of a joined group, which
//    rounded stood apart from its neighbours where they meet. Every element
//    that can take the focus, on every page, is asked whether its corners, or
//    those of anything around it, change when it does, and whether a stop the
//    rule for the focus reaches is rounded by it. A glass dot's pane is square
//    at rest, and the ring of a stop that draws no box is rounded under a
//    page's layered reset, as in 0.4.0. And one that draws no box of its own,
//    round a rounded box it holds as large as itself, is asked whether its ring
//    is rounded too.
// 2. A REGION IS MARKED INSIDE ITSELF, SQUARE, AND A CONTROL KEEPS ITS ROUNDED
//    RING. A region, a list of choices and a box that scrolls are as wide as
//    what holds them, so a ring outside them is a frame that whatever holds
//    them cuts. Theirs is drawn inside their box, and it is read in pixels: in
//    the box, at the corner, seen against what is under it, and nowhere outside,
//    over what a panel holds as well as over words. Where the ring is drawn as
//    a box over what a region holds, a press goes through the box to what is
//    under it. A box that scrolls what may stand at its edges, or that a
//    script could not read whole, is marked outside itself, as in 0.4.0: a
//    table, whose header sticks to the edges of the box that scrolls, a
//    carousel's track, whose slides a page places or lifts, and a panel that
//    scrolls, holds more than its focus reads, or holds a box with a shadow
//    root, which the script does not enter. Its ring is read off the box, all
//    round, beside what stands at its edge.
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

/**
 * Stops that draw no box of their own, which have no corners at rest and a
 * control's with the focus, as 0.4.0 gave them: by `base.css`'s rule for the
 * focus, or by a rule of their own marked for `gates::focus_corners`. Rounded
 * at rest, these corners rounded a page's fill on the stop and the pane a glass
 * dot draws; written in a layer so a page's own could win, they lost to a
 * page's layered reset, as Tailwind's preflight is, and the ring of a switch or
 * a dot was square under it. Each is met on some page, so a stop that stopped
 * being rounded with the focus is a change of its own: a menu's item, a
 * split's handle and a table column's handle were square while the rule for
 * the focus set no corners.
 */
const CORNERS_FOCUSED = [
  ".nd-a",
  ".nd-ai-label-control",
  ".nd-carousel-dot",
  ".nd-disclosure-summary",
  ".nd-error-summary-link",
  ".nd-footer-line-toggle",
  ".nd-lineage-piece",
  ".nd-lineage-tie",
  ".nd-menu-item",
  ".nd-number-input-step",
  ".nd-slider-track",
  ".nd-split-handle",
  ".nd-switch",
  ".nd-table-group-button",
  ".nd-table-resize",
  ".nd-table-sort",
  ".nd-tree-body",
  ".nd-tree-item",
];

/**
 * What the focus leaves its own corners on (`base.css`): a region, which
 * rounded was a frame round the page, and a segment of a joined group, which
 * rounded stood apart from its neighbours.
 */
const LEFT_AS_THEY_ARE = [
  '[role="region"]',
  '[role="listbox"]',
  '[role="tabpanel"]',
  '[role="log"]',
  '[role="grid"]',
  '[role="treegrid"]',
  '[role="tree"]',
  '.nd-segmented:not([data-nd-appearance="spread"]) > .nd-segmented-item',
];

/** The rule for the focus alone, as `base.css` writes it. */
const FOCUSED = ":is(:focus-visible, [data-nd-seat-focus])";

walk(
  "the focus rounds what 0.4.0 rounded and nothing else, and a ring takes the corners of what it marks",
  {
    // Each stop is met somewhere rounded with the focus alone: one no page
    // shows asks nothing, and one that stopped is a change of its own.
    tally: (pages) => {
      expect(
        [...new Set(pages.flatMap((one) => one.rounded))].sort(),
        "the stops that draw no box, rounded with the focus alone as 0.4.0 rounded them, each met",
      ).toEqual([...CORNERS_FOCUSED].sort());
      expect(
        pages.reduce((sum, one) => sum + one.reached, 0),
        "the rule for the focus reaches no stop on any page, so this asks nothing",
      ).toBeGreaterThan(0);
    },
  },
  async ({ page, path }) => {
    await page.goto(url(path));
    await showParts(page);
    const { changed, rounded, unrounded, reached, read } = await page.evaluate(
      ([selector, focus, focused, left, state]) => {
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
        const met = new Set();
        const seated = new Map();
        const none = "0px 0px 0px 0px"; // allow-literal: a computed corner of no radius, four times
        const stops = [...document.querySelectorAll(selector)];
        for (const element of stops) {
          // What a focus rule can reach: the element, what it holds, what holds
          // it (`:focus-within` and `:has()`), and its siblings (`~` and `+`).
          const near = [element, ...element.querySelectorAll("*")];
          for (let up = element.parentElement; up; up = up.parentElement) near.push(up);
          near.push(...[...(element.parentElement?.children ?? [])].filter((it) => it !== element));
          const before = near.map(corners);
          element.setAttribute(focus, "1");
          const after = near.map(corners);
          element.removeAttribute(focus);
          seated.set(element, after[0]);
          // 0.4.0's: its own corners, all four with the focus, on what the
          // focus does not leave as it is.
          const kept = left.some((rule) => element.matches(rule));
          near.forEach((it, index) => {
            if (before[index] === after[index]) return;
            const whose = it === element ? "its own" : `${named(it)}'s`;
            const zeroes = after[index].split(" ").filter((corner) => Number.parseFloat(corner) === 0).length;
            if (it === element && !kept && zeroes === 0) {
              if (before[index] === none) for (const rule of focused.filter((one) => element.matches(one))) met.add(rule);
              return;
            }
            found.push(`${named(element)}: ${whose} corners, ${before[index]} to ${after[index]}`);
          });
        }

        // AND WHAT THE RULE FOR THE FOCUS REACHES, IT ROUNDS. A rule at its
        // weight, written just after it, says which stops it reaches: those a
        // rule of their own, heavier or later, does not decide. Each of them
        // that the focus does not leave as it is has a control's corners.
        const sheet = [...document.styleSheets].find(
          (one) => one.href && new URL(one.href).pathname.endsWith("/components.css"),
        );
        const rules = [...sheet.cssRules];
        const ring = rules.findIndex((rule) => rule.selectorText === state);
        const rounding = rules[ring + 1]?.selectorText?.startsWith(`${state}:where(`) ? 1 : 0;
        const at = sheet.insertRule(`${state} { border-radius: 3px; }`, ring + 1 + rounding); // allow-literal: a radius no rule of the system's writes
        // A control's corners where the stop stands, since a scope may give
        // its controls other corners than the page's.
        const control = (element) => {
          const probe = document.createElement("i");
          probe.style.borderRadius = getComputedStyle(element).getPropertyValue("--noctua-radius-control");
          document.body.append(probe);
          const corner = getComputedStyle(probe).borderTopLeftRadius;
          probe.remove();
          return Array(4).fill(corner).join(" ");
        };
        const flat = [];
        const reached = new Set();
        for (const element of stops) {
          if (left.some((rule) => element.matches(rule))) continue;
          element.setAttribute(focus, "1");
          const reach = corners(element) === "3px 3px 3px 3px"; // allow-literal: the probe's radius, four times
          element.removeAttribute(focus);
          if (!reach) continue;
          reached.add(named(element));
          if (seated.get(element) !== control(element)) flat.push(`${named(element)}: ${seated.get(element)}`);
        }
        sheet.deleteRule(at);
        return {
          changed: [...new Set(found)],
          rounded: [...met],
          unrounded: [...new Set(flat)],
          reached: reached.size,
          read: ring >= 0,
        };
      },
      [FOCUSABLE, FOCUS, CORNERS_FOCUSED, LEFT_AS_THEY_ARE, FOCUSED],
    );
    expect(read, "the rule for the focus is not found in the system's sheet, so this asks nothing").toBe(true);
    expect(changed, "corners the focus changes").toEqual([]);
    expect(unrounded, "stops the rule for the focus reaches, and does not round with it").toEqual([]);

    // AND A RING ROUND A BOX THAT DRAWS NOTHING FOLLOWS THE ROUNDED BOX IT HOLDS.
    // An outline takes the corners of the box it is drawn round, so a stop that
    // draws no box of its own, round a rounded box as large as itself, takes a
    // control's corners with the focus: square, its ring stood off the corners
    // of the box a reader sees, as a `Lineage` piece's did round its card.
    const square = await page.evaluate(
      ([selector, focus]) => {
        const draws = (style) =>
          style.backgroundImage !== "none" ||
          !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor) ||
          style.boxShadow !== "none" ||
          ["Top", "Right", "Bottom", "Left"].some(
            (side) => Number.parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none",
          );
        const rounded = (style) =>
          [
            style.borderTopLeftRadius,
            style.borderTopRightRadius,
            style.borderBottomRightRadius,
            style.borderBottomLeftRadius,
          ].some((corner) => Number.parseFloat(corner) > 0);
        const same = (one, two) =>
          ["left", "top", "right", "bottom"].every((side) => Math.abs(one[side] - two[side]) <= 1);
        const found = [];
        for (const element of document.querySelectorAll(selector)) {
          const box = element.getBoundingClientRect();
          if (box.width === 0 || box.height === 0 || draws(getComputedStyle(element))) continue;
          element.setAttribute(focus, "1");
          const style = getComputedStyle(element);
          const ringed =
            style.outlineStyle !== "none" && Number.parseFloat(style.outlineOffset) >= 0 && !draws(style);
          const own = rounded(style);
          element.removeAttribute(focus);
          if (!ringed || own) continue;
          const held = [...element.querySelectorAll("*")].find((inside) => {
            const drawn = getComputedStyle(inside);
            return draws(drawn) && rounded(drawn) && same(inside.getBoundingClientRect(), box);
          });
          if (!held) continue;
          const name = (one) =>
            one.tagName.toLowerCase() +
            [...one.classList]
              .filter((it) => it.startsWith("nd-"))
              .map((it) => `.${it}`)
              .join("");
          found.push(`${name(element)}, round ${name(held)}`);
        }
        return [...new Set(found)];
      },
      [FOCUSABLE, FOCUS],
    );
    expect(square, "square rings round a rounded box they hold").toEqual([]);
    return { rounded, reached };
  },
);

/**
 * The rules that gave a stop drawing no box of its own its corners at rest in
 * 0.4.0, outside any layer. A page's layered rule never reached these, so they
 * are left as they were: moving one into `noctua-defaults` is a change of its
 * own, with its own release note.
 */
const CORNERS_UNLAYERED = [
  ".nd-date-picker-control",
  ".nd-dialog-close",
  ".nd-info-marker",
  ".nd-input-control",
  ".nd-key-capture-clear",
  ".nd-message-bar-dismiss",
  ".nd-note-close",
  '.nd-number-input[data-nd-stepping="primary"] .nd-number-input-step',
  ".nd-popover-close",
  ".nd-search-clear",
  ".nd-search-forget",
  ".nd-search-input",
  ".nd-search-result-link",
  ".nd-table-export-item",
  ".nd-table-search-clear",
  ".nd-table-search-open",
  ".nd-tag-body",
  ".nd-tag-picker-clear",
  ".nd-toast-dismiss",
  ".nd-tree-toggle",
];

// A PAGE'S LAYERED RESET SHAPES A STOP'S CORNERS AT REST, AND NOT THE RING
// 0.4.0 ROUNDED WITH THE FOCUS. At rest a stop that draws no box of its own has
// no corners of the system's but those 0.4.0 shipped outside any layer, so a
// page's own rule for them wins, in a layer of its own or in none: written
// outside any layer at rest, they rounded a link a page filled with
// `bg-yellow-200 rounded-none`. With the focus, the stops `CORNERS_FOCUSED`
// names take a control's corners outside any layer, as 0.4.0's rule for the
// focus did, so a page's layered reset leaves their ring rounded: Tailwind's
// preflight squares every button and input in `@layer base`, and the ring of a
// switch, a carousel dot or a footer line's control was square under it while
// those corners were written at rest in a layer of the system's. Every page is
// read with the site's own sheet set aside and a rule in a layer the page names
// after the system's sheets squaring every corner.
walk(
  "a page's layered reset shapes a stop's corners at rest, and not the ring 0.4.0 rounded with the focus",
  {
    // The rules 0.4.0 shipped so are each met somewhere, still giving a stop
    // its corners: one moved into the layer is a change of its own. And each
    // rule that rounds a stop with the focus is met rounding one under the
    // page's reset.
    tally: (pages) => {
      expect(
        [...new Set(pages.flatMap((one) => one.kept))].sort(),
        "the rules 0.4.0 shipped outside any layer, each still giving a stop its corners",
      ).toEqual([...CORNERS_UNLAYERED].sort());
      expect(
        [...new Set(pages.flatMap((one) => one.ringed))].sort(),
        "the rules that round a stop with the focus, each met rounding one under a page's layered reset",
      ).toEqual([...CORNERS_FOCUSED].sort());
    },
  },
  async ({ page, path }) => {
    await page.goto(url(path));
    await showParts(page);
    const seen = await page.evaluate(
      ([selector, unlayered, focused, focus]) => {
        const site = [...document.querySelectorAll('link[rel="stylesheet"]')].filter((link) =>
          new URL(link.href).pathname.endsWith("/assets/shell.css"),
        );
        for (const link of site) link.disabled = true;
        const sheet = document.createElement("style");
        sheet.textContent = "@layer nd-probe-page { :where(*) { border-radius: 0; } }";
        document.head.append(sheet);
        const draws = (style) =>
          style.backgroundImage !== "none" ||
          !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor) ||
          style.boxShadow !== "none" ||
          ["Top", "Right", "Bottom", "Left"].some(
            (side) => Number.parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none",
          );
        const named = (element) =>
          element.tagName.toLowerCase() +
          [...element.classList]
            .filter((name) => name.startsWith("nd-"))
            .map((name) => `.${name}`)
            .join("");
        const radii = (style) => [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ];
        const found = { lost: [], kept: [], squared: [], ringed: [], site: site.length };
        for (const element of document.querySelectorAll(selector)) {
          const style = getComputedStyle(element);
          if (draws(style)) continue;
          const round = radii(style).some((corner) => Number.parseFloat(corner) > 0);
          if (round) {
            const shipped = unlayered.filter((rule) => element.matches(rule));
            if (shipped.length === 0) found.lost.push(named(element));
            found.kept.push(...shipped);
          }
          const rules = focused.filter((rule) => element.matches(rule));
          if (rules.length === 0) continue;
          element.setAttribute(focus, "1");
          const ringed = radii(getComputedStyle(element)).every((corner) => Number.parseFloat(corner) > 0);
          element.removeAttribute(focus);
          if (ringed) found.ringed.push(...rules);
          else found.squared.push(named(element));
        }
        sheet.remove();
        for (const link of site) link.disabled = false;
        return {
          lost: [...new Set(found.lost)].sort(),
          kept: [...new Set(found.kept)],
          squared: [...new Set(found.squared)].sort(),
          ringed: [...new Set(found.ringed)],
          site: found.site,
        };
      },
      [FOCUSABLE, CORNERS_UNLAYERED, CORNERS_FOCUSED, FOCUS],
    );
    expect(seen.site, "the site's own sheet is not set aside, so this asks nothing").toBe(1);
    expect(seen.lost, "stops whose corners a page's layered rule does not reach at rest").toEqual([]);
    expect(seen.squared, "stops whose ring a page's layered reset squares").toEqual([]);
    return { kept: seen.kept, ringed: seen.ringed };
  },
);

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

/**
 * The panel `#nd-probe-panel` a test has put on the page, given to
 * `dist/tabs.js` as a page's own is: a strip of one tab that names it, hidden,
 * is put before it and enhanced by the script the page loaded, so the panel is
 * shown, made a stop and read at every focus, as `data-nd-covered` among the
 * rest.
 */
async function enhance(page) {
  await page.evaluate(async () => {
    const panel = document.querySelector("#nd-probe-panel");
    const strip = document.createElement("div");
    strip.dataset.ndTabs = "probe";
    strip.hidden = true;
    const tab = document.createElement("a");
    tab.className = "nd-tab";
    tab.href = "#nd-probe-panel";
    tab.setAttribute("aria-controls", "nd-probe-panel");
    tab.textContent = "Probe";
    strip.append(tab);
    panel.before(strip);
    const shell = document.querySelector('script[type="module"][src*="shell.js"]');
    const { enhanceTabs } = await import(new URL("tabs.js", shell.src).href);
    enhanceTabs(strip.parentElement);
  });
  await expect(page.locator("#nd-probe-panel"), "the script did not take the panel").toHaveAttribute("role", "tabpanel");
}

/**
 * A tab's panel as `dist/tabs.js` leaves one, holding `what`, a copy of the
 * first part of the page `selector` names, and words after it. Each is taken
 * to the panel's edges, as a page puts them there.
 */
async function panelOf(page, selector) {
  await page.evaluate((what) => {
    const panel = document.createElement("div");
    panel.id = "nd-probe-panel";
    panel.className = "nd-tab-panel";
    panel.setAttribute("aria-label", "Probe");
    const part = document.querySelector(what).cloneNode(true);
    for (const named of [part, ...part.querySelectorAll("[id]")]) named.removeAttribute("id");
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words after it, from the start of the panel to its end. ".repeat(4);
    panel.append(part, words);
    document.querySelector(".nd-main").prepend(panel);
  }, selector);
  await enhance(page);
}

/**
 * A tab's panel as `dist/tabs.js` leaves one, holding `markup` at its edges
 * and words after it, as a page puts them there.
 */
async function panelWith(page, markup) {
  await page.evaluate((html) => {
    const panel = document.createElement("div");
    panel.id = "nd-probe-panel";
    panel.className = "nd-tab-panel";
    panel.setAttribute("aria-label", "Probe");
    panel.innerHTML = html;
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words after it, from the start of the panel to its end. ".repeat(4);
    panel.append(words);
    document.querySelector(".nd-main").prepend(panel);
  }, markup);
  await enhance(page);
}

/**
 * The panel of tabs the page shows, made a box that scrolls, as a page makes
 * one by giving it a height and an overflow, holding more than that height,
 * and scrolled to its end. `dist/tabs.js` reads it as the page left it.
 */
async function scrolled(page) {
  await page.locator(".nd-tab-panel[role='tabpanel']:not([hidden])").first().evaluate((panel) => {
    panel.style.blockSize = "var(--noctua-space-32)";
    panel.style.overflow = "auto";
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words that run on past the panel's height, from its start to its end. ".repeat(24);
    panel.append(words);
    panel.scrollTop = panel.scrollHeight;
  });
}

/** A block of code a page shows, which a panel holds at its edges. */
const CODE = ".nd-frame-stage .nd-codeblock-figure:not([data-nd-collapsible])";

/** Where down a box, as a share of its height, the middle of `part` stands. */
const middleOf = (part) => async (target) => {
  const [box, row] = await Promise.all([target.boundingBox(), target.locator(part).first().boundingBox()]);
  return [(row.y + row.height / 2 - box.y) / box.height];
};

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
  // A PANEL HOLDS WHAT A PAGE PUTS IN IT, and an outline inside it is painted
  // under every placed box it holds: a block of code taken to its edges hid the
  // ring's sides for the code's whole height, and a table's header that
  // sticks, lifted by a z-index of its own, hid them beside the row of
  // headings. The panel draws its ring over what it holds.
  {
    name: "a panel of tabs holding a block of code",
    path: PAGE.codeBlock,
    selector: "#nd-probe-panel",
    setup: (page) => panelOf(page, CODE),
  },
  {
    name: "a panel of tabs holding a table whose header sticks",
    path: PAGE.tables,
    selector: "#nd-probe-panel",
    width: 1280, // allow-literal: a window wide enough for a table to be drawn as one
    setup: (page) => panelOf(page, '.nd-table-frame:has(.nd-table[data-nd-sticky-header="true"])'),
    along: middleOf("thead .nd-table-header-cell"),
  },
  // A FILL A CONTENT VISIBILITY LIFTS, as a page speeds up a long one: the
  // script missed the property, and drew the outline inside the panel, under
  // the fill's whole height on both sides.
  {
    name: "a panel of tabs holding a fill a content visibility lifts",
    path: PAGE.tabs,
    selector: "#nd-probe-panel",
    setup: (page) =>
      panelWith(
        page,
        '<div style="content-visibility:auto;block-size:var(--noctua-space-16);background:var(--nc-color-surface-subtle)"></div>',
      ),
    along: middleOf("div"),
  },
  // A PLAYER AT ITS EDGE, whose controls Chromium paints over an outline
  // inside the panel, as WebKitGTK paints a video, a canvas and a box that
  // scrolls: the script missed it, and the ring was gone beside the player.
  {
    name: "a panel of tabs holding a player at its edge",
    path: PAGE.tabs,
    selector: "#nd-probe-panel",
    setup: (page) => panelWith(page, '<audio controls style="display:block;inline-size:100%"></audio>'),
    along: middleOf("audio"),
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
  const along = [0.2, 0.35, 0.5, 0.65, 0.8, ...((await region.along?.(drawn)) ?? [])];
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

// AND NEVER OVER THE PAGE. A panel's ring is a box lifted over what the panel
// holds where that covers its edge, a table's sticky header among it, and for
// as long as the panel has the focus the panel is a stacking context of its
// own, so the lift stays inside it: what the page stands over the panel at the
// same height, as a sticky header of the page's own does once it scrolls, is
// drawn over the ring too. The panel holds a placed box with a fill across its
// whole width, so the box is drawn. The panel and what stands over it are the
// page's own, at its foot, because a stacking context round an example's stage
// would keep the lift in it whatever the panel did, and the site's frosted
// header would blur the two together at its top.
test("a panel's ring is drawn under what the page stands over the panel", async ({ page }) => {
  await page.goto(url(PAGE.tabs));
  await showParts(page);
  await page.evaluate(() => {
    const panel = document.createElement("div");
    panel.id = "nd-probe-panel";
    panel.className = "nd-tab-panel";
    panel.setAttribute("aria-label", "Probe");
    const fill = document.createElement("div");
    fill.style.cssText = "position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words in a panel, from its start to its end. ".repeat(12);
    panel.append(fill, words);
    document.body.append(panel);
  });
  await enhance(page);
  const panel = page.locator("#nd-probe-panel");
  await panel.evaluate((one, focus) => one.setAttribute(focus, "1"), FOCUS);
  await expect(panel, "the panel draws no box over what it holds, so this asks nothing").toHaveAttribute(
    "data-nd-covered",
    "true",
  );
  await panel.evaluate((one, focus) => one.removeAttribute(focus), FOCUS);
  await panel.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const box = await panel.boundingBox();
  await page.evaluate(({ x, y }) => {
    const over = document.createElement("div");
    over.id = "nd-probe-over";
    over.style.cssText =
      "position:fixed;z-index:var(--noctua-layer-sticky);background:var(--nc-color-surface);" +
      "inline-size:var(--noctua-space-12);block-size:var(--noctua-space-3)";
    over.style.insetInlineStart = `calc(${x}px - var(--noctua-space-6))`;
    over.style.insetBlockStart = `${y}px`;
    document.body.prepend(over);
  }, { x: box.x, y: box.y + box.height / 3 });
  const over = await page.locator("#nd-probe-over").evaluate((element) => element.getBoundingClientRect().toJSON());
  expect(over.bottom, "the page's box stands over the whole of the panel's side, so this asks nothing").toBeLessThan(
    box.y + box.height * 0.8,
  );
  const shots = await bothWays(page, panel);
  const { left, top, bottom } = shots.at;
  const under = top + (over.top + over.height / 2 - box.y);
  for (const depth of [0.5, 1.5]) {
    const covered = await compared(page, shots, [left + depth, under]);
    expect(covered.moved, `the ring is drawn over what the page stands over the panel, ${depth}px in`).toBe(false);
  }
  const free = await compared(page, shots, [left + 0.5, top + (bottom - top) * 0.9]);
  expect(free.moved, "no ring is drawn where nothing stands over the panel, so this asks nothing").toBe(true);
});

// A PANEL IS THE BOX IN THE FLOW 0.4.0 DREW, AT REST AND WITH THE FOCUS,
// WHEREVER ITS OUTLINE IS ITS RING. The box that draws its ring over what it
// holds is placed against it, and a placed box is painted with the placed
// boxes, after a header of the page's own placed before it with no z-index: a
// panel scrolled under a header that sticks was drawn over the header and took
// its clicks, at rest and then whenever it had the focus. And a box placed
// inside it was placed against the panel rather than against what holds it.
// So the panel is placed only where what it holds covers its ring, and never
// where placing it moves a box it holds. Asked of a panel the script reads, in
// a box of the page's own at its foot, placed as a page places a header and
// what it holds, which then stands over the panel as 0.4.0 drew it: with
// nothing focused, with the keyboard's focus and with a seat's, holding words
// and a box placed against the page's box; holding a placed box with a fill
// across its edge as well, which the box placed outside it keeps from being
// covered; and holding words alone.
test("a panel stays under a page's header and places nothing, at rest and with the focus", async ({ page }) => {
  await page.goto(url(PAGE.tabs));
  await showParts(page);
  await page.evaluate(() => {
    const holder = document.createElement("div");
    holder.id = "nd-probe-holder";
    holder.style.position = "relative";
    const head = document.createElement("div");
    head.id = "nd-probe-head";
    head.style.cssText =
      "position:sticky;inset-block-start:var(--nd-header-h);block-size:var(--noctua-space-12);" +
      "background:var(--nc-color-surface)";
    const before = document.createElement("button");
    before.type = "button";
    before.id = "nd-probe-before";
    before.textContent = "A header of the page's own";
    head.append(before);
    const panel = document.createElement("div");
    panel.id = "nd-probe-panel";
    panel.className = "nd-tab-panel";
    panel.setAttribute("aria-label", "Probe");
    const placed = document.createElement("span");
    placed.id = "nd-probe-placed";
    placed.style.cssText = "position:absolute;inset-block-start:0;inset-inline-start:0";
    placed.textContent = "Placed";
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words in a panel, from its start to its end. ".repeat(40);
    const after = document.createElement("div");
    after.style.blockSize = "100vh";
    panel.append(placed, words);
    holder.append(head, panel, after);
    document.body.append(holder);
  });
  await enhance(page);
  const panel = page.locator("#nd-probe-panel");
  const read = () =>
    page.evaluate(() => {
      const holder = document.querySelector("#nd-probe-holder").getBoundingClientRect();
      const head = document.querySelector("#nd-probe-head");
      const one = document.querySelector("#nd-probe-panel");
      const panel = one.getBoundingClientRect();
      const placed = document.querySelector("#nd-probe-placed")?.getBoundingClientRect();
      const box = head.getBoundingClientRect();
      const hit = document.elementFromPoint((box.left + box.right) / 2, box.top + (box.height * 3) / 4);
      return {
        head: box.toJSON(),
        panel: panel.toJSON(),
        position: getComputedStyle(one).position,
        hit: hit && (head.contains(hit) ? "the header" : hit.closest("#nd-probe-panel") ? "the panel" : hit.tagName),
        panelFromHolder: panel.top - holder.top,
        placedFromHolder: placed ? placed.top - holder.top : 0,
      };
    });
  // The panel's top halfway up the header, which sticks over it.
  const under = () =>
    page.evaluate(() => {
      const head = document.querySelector("#nd-probe-head").getBoundingClientRect();
      const panel = document.querySelector("#nd-probe-panel").getBoundingClientRect();
      const stuck = Number.parseFloat(getComputedStyle(document.querySelector("#nd-probe-head")).insetBlockStart);
      window.scrollBy(0, panel.top - (stuck + head.height / 2));
    });
  const asked = async (what) => {
    await under();
    const scrolled = await read();
    expect(scrolled.panel.top, `${what}: the panel is not under the header, so this asks nothing`).toBeLessThan(
      scrolled.head.bottom - 1,
    );
    expect(scrolled.panel.top, `${what}: the panel is not under the header, so this asks nothing`).toBeGreaterThan(
      scrolled.head.top,
    );
    expect(scrolled.position, `${what}: the panel is placed`).toBe("static");
    expect(scrolled.hit, `${what}: the panel is drawn over the page's header, and takes its clicks`).toBe("the header");
    expect(scrolled.placedFromHolder, `${what}: the box the panel holds is placed against the panel`).toBeCloseTo(0, 1);
  };
  const focus = async (via) => {
    await panel.evaluate((one, attribute) => {
      one.blur();
      one.removeAttribute(attribute);
    }, FOCUS);
    if (via === "keyboard") {
      await page.locator("#nd-probe-before").focus();
      await page.keyboard.press("Tab");
      await expect(panel, "the keyboard does not reach the panel, so this asks nothing").toBeFocused();
    } else {
      await panel.evaluate((one, attribute) => one.setAttribute(attribute, "2"), FOCUS);
    }
    await expect(panel, "the panel is not read as still, so this asks nothing").toHaveAttribute("data-nd-scrolls", "false");
  };

  const laid = await read();
  expect(laid.panelFromHolder, "the panel begins where its holder does, so this asks nothing").toBeGreaterThan(1);
  expect(laid.placedFromHolder, "the box the panel holds is placed against the panel").toBeCloseTo(0, 1);
  await asked("at rest");
  for (const via of ["keyboard", "seat"]) {
    await focus(via);
    await asked(`with the ${via}'s focus, holding a box placed outside it`);
  }

  // A FILL ACROSS ITS EDGE, which only the box could draw the ring over, and
  // the box placed against the page's own, which placing the panel would move.
  await panel.evaluate((one) => {
    const fill = document.createElement("div");
    fill.id = "nd-probe-fill";
    fill.style.cssText = "position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
    one.prepend(fill);
  });
  for (const via of ["keyboard", "seat"]) {
    await focus(via);
    await expect(panel, `with the ${via}'s focus, the box placed outside it is moved`).not.toHaveAttribute(
      "data-nd-covered",
    );
    await asked(`with the ${via}'s focus, holding a fill and a box placed outside it`);
  }

  // WORDS ALONE, which nothing covers: the panel's outline is its ring.
  await panel.evaluate((one) => {
    one.querySelector("#nd-probe-fill").remove();
    one.querySelector("#nd-probe-placed").remove();
  });
  for (const via of ["keyboard", "seat"]) {
    await focus(via);
    await expect(panel, `with the ${via}'s focus, words cover the ring`).toHaveAttribute("data-nd-covered", "false");
    await asked(`with the ${via}'s focus, holding words`);
  }
  await panel.evaluate((one, attribute) => {
    one.blur();
    one.removeAttribute(attribute);
  }, FOCUS);
});

/**
 * Who answers a pointer at the middle of `target`: `"it"` when the element
 * the engine hits is `target` or inside it, and the element's id, class or tag
 * when it is something else.
 */
async function hitAt(page, target) {
  const box = await target.boundingBox();
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const hit = await target.evaluate((one, { x, y }) => {
    const found = document.elementFromPoint(x, y);
    if (!found) return "nothing";
    if (one.contains(found)) return "it";
    return found.id || found.className || found.tagName;
  }, point);
  return { hit, point };
}

// THE BOX A RING IS DRAWN AS OVER WHAT A REGION HOLDS TAKES NO POINTER. A still
// panel whose ring what it holds would cover draws it as a box over the whole
// panel, lifted to the sticky layer, and a block of code's surface draws its
// ring as a box over the whole of its code. A box is hit by a pointer as any
// other is unless it says it is not, and nothing else in the suite presses
// through one: taken out, a press on a button inside the panel reached the
// panel and pressed nothing. Asked of a panel the script reads, holding a fill
// at its edge and a button among its words, with the keyboard's focus and with
// a seat's, by the point the engine hits at the button's middle and by a press
// there.
test("a press inside a panel whose ring is drawn over what it holds reaches what is pressed", async ({ page }) => {
  await page.goto(url(PAGE.tabs));
  await showParts(page);
  await page.evaluate(() => {
    const before = document.createElement("button");
    before.type = "button";
    before.id = "nd-probe-before";
    before.textContent = "Before the panel";
    const panel = document.createElement("div");
    panel.id = "nd-probe-panel";
    panel.className = "nd-tab-panel";
    panel.setAttribute("aria-label", "Probe");
    const fill = document.createElement("div");
    fill.style.cssText = "position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words in a panel, from its start to its end, and a control among them. ";
    const press = document.createElement("button");
    press.type = "button";
    press.id = "nd-probe-press";
    press.textContent = "Press";
    press.dataset.presses = "0";
    press.addEventListener("click", () => {
      press.dataset.presses = String(Number(press.dataset.presses) + 1);
    });
    words.append(press);
    panel.append(fill, words);
    document.body.append(before, panel);
  });
  await enhance(page);
  const panel = page.locator("#nd-probe-panel");
  const press = page.locator("#nd-probe-press");
  await panel.evaluate((element) => element.scrollIntoView({ block: "center" }));

  for (const via of ["keyboard", "seat"]) {
    await press.evaluate((one) => {
      one.dataset.presses = "0";
    });
    await panel.evaluate((one, attribute) => {
      one.blur();
      one.removeAttribute(attribute);
    }, FOCUS);
    if (via === "keyboard") {
      await page.locator("#nd-probe-before").focus();
      await page.keyboard.press("Tab");
      await expect(panel, "the keyboard does not reach the panel, so this asks nothing").toBeFocused();
    } else {
      await panel.evaluate((one, attribute) => one.setAttribute(attribute, "2"), FOCUS);
    }
    const where = `with the ${via}'s focus`;
    await expect(panel, `${where}, the panel draws no box over what it holds, so this asks nothing`).toHaveAttribute(
      "data-nd-covered",
      "true",
    );
    const drawn = await panel.evaluate((one) => getComputedStyle(one, "::after").content);
    expect(drawn, `${where}, no box is drawn over what the panel holds, so this asks nothing`).not.toBe("none");

    const { hit, point } = await hitAt(page, press);
    expect(hit, `${where}, what a pointer at the button's middle hits`).toBe("it");
    await page.mouse.click(point.x, point.y);
    await expect(press, `${where}, a press on the button`).toHaveAttribute("data-presses", "1");
  }
  await panel.evaluate((one, attribute) => {
    one.blur();
    one.removeAttribute(attribute);
  }, FOCUS);
});

// AND A BLOCK OF CODE KEEPS THE PRESS ITS RING IS DRAWN OVER. The surface takes
// no focus, so a press its box took from the code also took the focus from it,
// to nothing. Asked of a block of code and of one that is capped, with the
// keyboard's focus and with a seat's, by the point the engine hits at the
// middle of the first line and by a press there, which leaves the focus on the
// code.
test("a press on a block of code whose ring is drawn reaches the code", async ({ page }) => {
  await page.goto(url(PAGE.codeBlock));
  await showParts(page);
  const blocks = [
    { name: "a block of code", selector: ".nd-codeblock-code[role='region']" },
    {
      name: "a block of code that is capped",
      selector: ".nd-codeblock[data-nd-collapsed='true'] > .nd-codeblock-code[role='region']",
    },
  ];
  for (const block of blocks) {
    const code = page.locator(block.selector).first();
    const surface = code.locator("xpath=..");
    const line = code.locator(".nd-codeblock-line").first();
    await expect(line, `${block.name} has no line, so this asks nothing`).toBeVisible();
    for (const via of ["keyboard", "seat"]) {
      const where = `${block.name}, with the ${via}'s focus`;
      await page.evaluate(() => document.activeElement?.blur());
      await code.evaluate((one, attribute) => one.removeAttribute(attribute), FOCUS);
      await surface.evaluate((element) => element.scrollIntoView({ block: "center" }));
      if (via === "keyboard") {
        await code.focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await expect(code, `${where}: the keyboard does not reach the code, so this asks nothing`).toBeFocused();
      } else {
        await code.evaluate((one, attribute) => one.setAttribute(attribute, "2"), FOCUS);
      }
      const drawn = await surface.evaluate((one) => getComputedStyle(one, "::after").content);
      expect(drawn, `${where}: the surface draws no ring over the code, so this asks nothing`).not.toBe("none");

      const { hit, point } = await hitAt(page, line);
      expect(hit, `${where}: what a pointer at the middle of the first line hits`).toBe("it");
      await page.mouse.click(point.x, point.y);
      await expect(code, `${where}: a press on the code leaves the focus on it`).toBeFocused();
      await code.evaluate((one, attribute) => one.removeAttribute(attribute), FOCUS);
    }
  }
});

// A PAGE'S OWN RULES FOR ITS PANEL WIN WHILE IT HAS THE FOCUS, as they did in
// 0.4.0, whose one rule there was a ring at the weight of a class and a state.
// Written heavier and outside any layer, the rule that places the ring's box
// took a panel the page had placed out of its place, and a ring of the page's
// own was put out. So what places the box is in the layer every rule outside
// it beats, and the box draws the panel's own outline again, over what the
// panel holds: a page's ring for its panel is the ring, and a page that takes
// the ring away takes it away. Asked of the page's first set of tabs, stacked
// in a box of the page's own, given the focus by the keyboard and by a seat.
test("a page's own rules for a panel hold while it has the focus", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url(PAGE.tabs));
  await showParts(page);
  // The page's own class and its own rules, at the weight a page writes them.
  const placed =
    '.nd-example-stack:has(> [data-nd-tabs="overview-tabs"]) { position: relative; block-size: var(--noctua-space-64); }' +
    ".nd-probe-own { position: absolute; inset: var(--noctua-space-16) 0 0 0; }";
  const ring =
    ".nd-probe-own:focus-visible { outline: var(--noctua-focus-width) solid var(--nc-color-danger); outline-offset: var(--noctua-space-2); }";
  const none = ".nd-probe-own:focus-visible { outline: none; }";
  const own = await page.addStyleTag({ content: placed + ring });
  const tab = page.locator("#nd-tabs-overview-tabs-items");
  const panel = page.locator("#nd-tabs-overview-tabs-items-panel");
  await panel.evaluate((one) => one.classList.add("nd-probe-own"));
  const width = await ringWidth(page);
  const offset = await page.evaluate(() => {
    const probe = document.createElement("i");
    probe.style.cssText = "position:absolute;display:block;inline-size:var(--noctua-space-2)";
    document.body.append(probe);
    const length = probe.getBoundingClientRect().width;
    probe.remove();
    return length;
  });
  const read = () =>
    panel.evaluate((one) => {
      const at = one.getBoundingClientRect();
      return { position: getComputedStyle(one).position, top: at.top, height: at.height };
    });

  await panel.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const rest = await read();
  expect(rest.position, "the page places no panel, so this asks nothing").toBe("absolute");
  const box = await panel.boundingBox();
  const margin = offset + 2 * width;
  const clip = {
    x: Math.floor(box.x - margin),
    y: Math.floor(box.y - margin),
    width: Math.ceil(box.width + 2 * margin),
    height: Math.ceil(box.height + 2 * margin),
  };
  const shots = { rest: await page.screenshot({ clip }) };
  const middle = { x: box.x + box.width / 2 - clip.x, y: box.y + box.height / 2 - clip.y };
  const left = box.x - clip.x;
  const top = box.y - clip.y;
  const points = {
    "inside its start": [left + 0.5, middle.y],
    "inside its top": [middle.x, top + 0.5],
    "where the page's ring stands, above its top": [middle.x, top - offset - width / 2],
  };
  const moved = async ([x, y]) => (await compared(page, shots, [x, y])).moved;
  const focus = async () => {
    await tab.focus();
    await page.keyboard.press("Tab");
    await expect(panel, "the keyboard does not reach the panel, so this asks nothing").toBeFocused();
    await expect(panel, "the panel is not read as still, so this asks nothing").toHaveAttribute("data-nd-scrolls", "false");
  };

  // THE KEYBOARD'S FOCUS, and the page's own ring.
  await focus();
  const focused = await read();
  expect(focused.position, "the page's place for the panel, with the focus").toBe(rest.position);
  expect(focused.top, "where the page put the panel, with the focus").toBeCloseTo(rest.top, 1);
  expect(focused.height, "as tall as the page made the panel, with the focus").toBeCloseTo(rest.height, 1);
  shots.seated = await page.screenshot({ clip });
  expect(await moved(points["where the page's ring stands, above its top"]), "the page's own ring is not drawn").toBe(true);
  expect(await moved(points["inside its start"]), "a ring the page did not ask for is drawn inside its start").toBe(false);
  expect(await moved(points["inside its top"]), "a ring the page did not ask for is drawn inside its top").toBe(false);

  // A PAGE THAT TAKES THE RING AWAY.
  await panel.evaluate((one) => one.blur());
  await own.evaluate((tag, css) => {
    tag.textContent = css;
  }, placed + none);
  await page.mouse.move(0, 0);
  shots.rest = await page.screenshot({ clip });
  await focus();
  shots.seated = await page.screenshot({ clip });
  for (const [where, point] of Object.entries(points)) {
    expect(await moved(point), `a page that takes the ring away still has one, ${where}`).toBe(false);
  }

  // A PAGE'S RULE FOR WHATEVER HAS THE FOCUS is not one for its panel, and
  // 0.4.0's ring outweighed it.
  await panel.evaluate((one) => one.blur());
  await own.evaluate((tag, css) => {
    tag.textContent = css;
  }, `${placed}:focus-visible { outline: none; }`);
  await page.mouse.move(0, 0);
  shots.rest = await page.screenshot({ clip });
  await focus();
  shots.seated = await page.screenshot({ clip });
  expect(await moved(points["inside its start"]), "a page's rule for every focused element takes the panel's ring").toBe(true);

  // A SEAT'S FOCUS, which the page's ring is not written for, so the panel's
  // own is drawn, and on the box the page placed.
  await panel.evaluate((one) => one.blur());
  await own.evaluate((tag, css) => {
    tag.textContent = css;
  }, placed + ring);
  await page.mouse.move(0, 0);
  shots.rest = await page.screenshot({ clip });
  await panel.evaluate((one, attribute) => one.setAttribute(attribute, "2"), FOCUS);
  await expect(panel, "a seat's panel is not read as still, so this asks nothing").toHaveAttribute("data-nd-scrolls", "false");
  const seated = await read();
  expect(seated.position, "the page's place for the panel, with a seat's focus").toBe(rest.position);
  expect(seated.top, "where the page put the panel, with a seat's focus").toBeCloseTo(rest.top, 1);
  expect(seated.height, "as tall as the page made the panel, with a seat's focus").toBeCloseTo(rest.height, 1);
  shots.seated = await page.screenshot({ clip });
  expect(await moved(points["inside its start"]), "a seat's ring is not drawn on the panel the page placed").toBe(true);
  await panel.evaluate((one, attribute) => one.removeAttribute(attribute), FOCUS);

  // A PLACED BOX WITH A FILL ACROSS ITS START, which only the box that draws
  // the ring over what the panel holds marks, so the panel draws it, and still
  // where the page put the panel: placed outside any layer, and placed in a
  // layer of the page's own named before the system's sheets, which ranks
  // under every layer they name.
  await panel.evaluate((one) => {
    const fill = document.createElement("div");
    fill.id = "nd-probe-fill";
    fill.style.cssText = "position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
    one.prepend(fill);
  });
  const across = await page.locator("#nd-probe-fill").evaluate((one) => {
    const at = one.getBoundingClientRect();
    return at.top + at.height / 2;
  });
  const overFill = [left + 0.5, across - clip.y];
  for (const layered of [false, true]) {
    const where = layered ? "placed in a layer named first" : "placed outside any layer";
    await panel.evaluate((one) => one.blur());
    if (layered) {
      await page.evaluate(() => {
        const first = document.createElement("style");
        first.textContent = "@layer nd-probe-page;";
        document.head.prepend(first);
      });
    }
    await own.evaluate(
      (tag, css) => {
        tag.textContent = css;
      },
      layered ? `@layer nd-probe-page { ${placed} }` : placed,
    );
    await page.mouse.move(0, 0);
    const still = await read();
    expect(still.position, `${where}: the page places no panel, so this asks nothing`).toBe("absolute");
    expect(still.top, `${where}: the page's place moved at rest, so this asks nothing`).toBeCloseTo(rest.top, 1);
    shots.rest = await page.screenshot({ clip });
    await focus();
    await expect(panel, `${where}: the panel draws no box over what it holds`).toHaveAttribute("data-nd-covered", "true");
    await expect(panel, `${where}: the panel is read as left in the flow`).not.toHaveAttribute("data-nd-in-flow");
    const drawn = await read();
    expect(drawn.position, `${where}: the page's place for the panel, with the focus`).toBe(rest.position);
    expect(drawn.top, `${where}: where the page put the panel, with the focus`).toBeCloseTo(rest.top, 1);
    expect(drawn.height, `${where}: as tall as the page made the panel, with the focus`).toBeCloseTo(rest.height, 1);
    shots.seated = await page.screenshot({ clip });
    expect(await moved(overFill), `${where}: no ring is drawn over the box the panel holds`).toBe(true);
  }
  await panel.evaluate((one) => one.blur());
});

// A PANEL THE PAGE ROUNDS OR BORDERS IS MARKED ONCE, ON ITS OWN EDGE, as 0.4.0
// marked it. The box that draws a still panel's outline again over what it
// holds is placed against the panel, which stands it inside the panel's border,
// and it had corners of its own: round a panel the page rounded, a square ring
// stood out past every rounded corner, and inside a panel the page bordered a
// second ring ran along the border, beside the panel's own over it. So the box
// takes the panel's corners and stands out over its border. Asked of the page's
// first panel as the script leaves it, holding a placed box with a fill across
// its start, which is where the box is drawn, with the system's ring and the
// page's own, by the keyboard and by a seat, at the points where the second
// ring stood; and under a ring the page draws inside its border, which only the
// box draws over what the panel holds.
test("a panel the page rounds or borders is marked once, on its own edge", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url(PAGE.tabs));
  await showParts(page);
  const tab = page.locator("#nd-tabs-overview-tabs-items");
  const panel = page.locator("#nd-tabs-overview-tabs-items-panel");
  await panel.evaluate((one) => one.classList.add("nd-probe-own"));
  const own = await page.addStyleTag({ content: "/* the page's own rules */" });
  const width = await ringWidth(page);
  const [radius, border, offset] = await page.evaluate((values) => {
    return values.map((value) => {
      const probe = document.createElement("i");
      probe.style.cssText = `position:absolute;display:block;inline-size:${value}`;
      document.body.append(probe);
      const length = probe.getBoundingClientRect().width;
      probe.remove();
      return length;
    });
  }, ["var(--noctua-space-4)", "var(--noctua-space-1)", "var(--noctua-space-2)"]);
  // Where the second ring stood is apart from where the one ring stands, and a
  // corner is round well past the ring's width.
  expect(radius, "the page's corner is not round past the ring, so this asks nothing").toBeGreaterThan(4 * width);
  expect(border, "the border is no wider than the ring, so this asks nothing").toBeGreaterThan(width);
  expect(offset, "the page's ring stands no further out than the border is wide, so this asks nothing").toBeGreaterThan(
    border + width,
  );
  // Tall enough that each side runs straight between its corners.
  const tall = ".nd-probe-own { min-block-size: var(--noctua-space-24); }";
  const rounded = ".nd-probe-own { border-radius: var(--noctua-space-4); }";
  const bordered = ".nd-probe-own { border: var(--noctua-space-1) solid var(--nc-color-border-strong); }";
  const ring = (at) =>
    `.nd-probe-own:focus-visible { outline: var(--noctua-focus-width) solid var(--nc-color-danger); outline-offset: ${at}; }`;
  // A box the panel holds at its start, placed, with a fill across the panel,
  // and with `bleed` across the panel's border too, as a page takes a part it
  // puts in a bordered box to the box's edge.
  const fill = async (on, bleed) =>
    panel.evaluate(
      (one, [wanted, over]) => {
        one.querySelector("#nd-probe-fill")?.remove();
        if (!wanted) return;
        const box = document.createElement("div");
        box.id = "nd-probe-fill";
        box.style.cssText =
          "position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
        if (over) box.style.marginInline = "calc(-1 * var(--noctua-space-1))";
        one.prepend(box);
      },
      [on, bleed],
    );

  // Each point is a depth into the panel from its own edge, a negative one
  // outside it, at the middle of its start or its top, or into its corner.
  const look = async ({ css, via, placed = true, bleed = false, covered = placed, drawn, clean }) => {
    await panel.evaluate((one, attribute) => {
      one.blur();
      one.removeAttribute(attribute);
    }, FOCUS);
    await own.evaluate((tag, text) => {
      tag.textContent = text;
    }, tall + css);
    await fill(placed, bleed);
    await panel.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    const box = await panel.boundingBox();
    const margin = Math.ceil(offset + 2 * width + 2);
    const clip = {
      x: Math.floor(box.x - margin),
      y: Math.floor(box.y - margin),
      width: Math.ceil(box.width + 2 * margin),
      height: Math.ceil(box.height + 2 * margin),
    };
    const shots = { rest: await page.screenshot({ clip }) };
    if (via === "keyboard") {
      await tab.focus();
      await page.keyboard.press("Tab");
      await expect(panel, "the keyboard does not reach the panel, so this asks nothing").toBeFocused();
    } else {
      await panel.evaluate((one, attribute) => one.setAttribute(attribute, "2"), FOCUS);
    }
    await expect(panel, "the panel is not read as still, so this asks nothing").toHaveAttribute("data-nd-scrolls", "false");
    await expect(panel, "the script misreads whether what the panel holds covers its ring").toHaveAttribute(
      "data-nd-covered",
      String(covered),
    );
    shots.seated = await page.screenshot({ clip });
    const left = box.x - clip.x;
    const top = box.y - clip.y;
    const across = placed
      ? await page.locator("#nd-probe-fill").evaluate((one) => {
          const at = one.getBoundingClientRect();
          return at.top + at.height / 2;
        })
      : box.y + box.height / 2;
    const where = {
      start: (depth) => [left + depth, across - clip.y],
      top: (depth) => [left + box.width / 2, top + depth],
      corner: (depth) => [left + depth, top + depth],
    };
    for (const [side, depth, what] of drawn) {
      const seen = await compared(page, shots, where[side](depth));
      expect(seen.moved, `${what}: no ring is drawn ${depth}px into its ${side}`).toBe(true);
    }
    for (const [side, depth, what] of clean) {
      const seen = await compared(page, shots, where[side](depth));
      expect(seen.moved, `${what}: a second ring is drawn ${depth}px into its ${side}`).toBe(false);
    }
  };

  // THE SYSTEM'S RING ROUND A PANEL THE PAGE ROUNDS: its corners are the
  // panel's, and the square box's corner is where none is drawn.
  await look({
    css: rounded,
    via: "keyboard",
    drawn: [["start", width / 2, "a rounded panel"], ["top", width / 2, "a rounded panel"]],
    clean: [["corner", 0.5, "a rounded panel"], ["corner", width - 0.5, "a rounded panel"]],
  });
  // INSIDE A PANEL THE PAGE BORDERS, over the border and not beside it.
  await look({
    css: bordered,
    via: "seat",
    bleed: true,
    drawn: [["start", width / 2, "a bordered panel"], ["top", width / 2, "a bordered panel"]],
    clean: [
      ["start", border + 0.5, "a bordered panel"],
      ["start", border + width - 0.5, "a bordered panel"],
      ["top", border + 0.5, "a bordered panel"],
    ],
  });
  // THE PAGE'S OWN RING ROUND A PANEL IT ROUNDS AND BORDERS, outside it,
  // where nothing the panel holds covers it, so the panel's outline is the
  // ring and no box is drawn.
  const outside = -offset - width / 2;
  const within = -(offset - border) - width / 2;
  await look({
    css: rounded + bordered + ring("var(--noctua-space-2)"),
    via: "keyboard",
    covered: false,
    drawn: [["start", outside, "the page's ring"], ["top", outside, "the page's ring"]],
    clean: [
      ["start", within, "the page's ring"],
      ["top", within, "the page's ring"],
      ["corner", outside, "the page's ring"],
      ["corner", within, "the page's ring"],
    ],
  });
  // A RING THE PAGE DRAWS INSIDE THE BORDER lies over what the panel holds,
  // so only the box draws it over the placed box at the panel's side.
  await look({
    css: bordered + ring("calc(-1 * (var(--noctua-space-1) + var(--noctua-focus-width)))"),
    via: "keyboard",
    drawn: [["start", border + width / 2, "over a placed box"]],
    clean: [["start", 2 * border + width / 2, "over a placed box"]],
  });
  await panel.evaluate((one, attribute) => {
    one.blur();
    one.removeAttribute(attribute);
  }, FOCUS);
});

// A PAGE'S RULE FOR WHATEVER HAS THE FOCUS STILL PLACES A REGION'S RING, as in
// 0.4.0, where a region of no component took its ring from the system's rule
// for the focus alone. The rule that draws a region's ring inside it is written
// at that weight: asked of the roles in `:is()`, it outweighed a page's own
// `:focus-visible`, linked after the system's sheets, on a list of choices and
// on a region of the page's own, which drew the page's ring outside them in
// 0.4.0 and the system's inside them after. A component's own rule for its
// region, a class and a state, as the log's and a tab panel's were in 0.4.0,
// still decides its ring over the page's rule.
test("a page's rule for whatever has the focus places a region's ring, as in 0.4.0", async ({ page }) => {
  const rule =
    ":is(:focus-visible, [data-nd-seat-focus]) { outline-offset: var(--noctua-space-1); }\n" +
    ":focus-visible { outline-offset: var(--noctua-space-1); }";
  const cases = [
    { name: "a list of choices", path: PAGE.optionList, selector: REGIONS[0].selector, page: true },
    { name: "a page's own region", path: PAGE.intro, selector: "#nd-probe-region", setup: ownRegion, page: true },
    { name: "a log", path: PAGE.log, selector: ".nd-log-lines", page: false },
    { name: "a panel of tabs", path: PAGE.tabs, selector: ".nd-tab-panel[role='tabpanel']:not([hidden])", page: false },
  ];
  for (const one of cases) {
    await page.goto(url(one.path));
    await showParts(page);
    await one.setup?.(page);
    const target = page.locator(one.selector).first();
    await expect(target, one.name).toBeVisible();
    const width = await ringWidth(page);
    // Read after the microtask a seat's focus is heard in, as the ring is drawn.
    const offset = () =>
      target.evaluate(async (element, focus) => {
        element.setAttribute(focus, "1");
        await Promise.resolve();
        const read = Number.parseFloat(getComputedStyle(element).outlineOffset);
        element.removeAttribute(focus);
        return read;
      }, FOCUS);
    expect(await offset(), `${one.name}: its ring is not drawn inside it, so this asks nothing`).toBeCloseTo(-width, 1);
    await page.addStyleTag({ content: rule });
    const length = await page.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.cssText = "position:absolute;display:block;inline-size:var(--noctua-space-1)";
      document.body.append(probe);
      const size = probe.getBoundingClientRect().width;
      probe.remove();
      return size;
    });
    const placed = await offset();
    if (one.page) {
      expect(placed, `${one.name}: the page's rule for whatever has the focus does not place its ring`).toBeCloseTo(length, 1);
      // And with the keyboard's own focus, which the page's bare
      // `:focus-visible` is written for: a key pressed, then the focus moved.
      await page.keyboard.press("Shift");
      await target.focus();
      const keyed = await target.evaluate((element) => ({
        visible: element.matches(":focus-visible"),
        offset: Number.parseFloat(getComputedStyle(element).outlineOffset),
      }));
      expect(keyed.visible, `${one.name}: the keyboard's focus is not drawn, so this asks nothing`).toBe(true);
      expect(keyed.offset, `${one.name}: the page's rule does not place the keyboard's ring`).toBeCloseTo(length, 1);
      await target.evaluate((element) => element.blur());
    } else {
      expect(placed, `${one.name}: a page's rule for whatever has the focus outweighs its own`).toBeCloseTo(-width, 1);
    }
  }
});

test("under forced colours a region's ring is still drawn inside it", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  for (const region of REGIONS) {
    const target = await open(page, region, "forced");
    await inside(page, region, target, `${region.name}, forced colours`);
  }
});

/**
 * More boxes than `dist/tabs.js` reads of a panel at its focus (`READ`), which
 * a panel holding them has not been read whole.
 */
const MORE_THAN_READ = 600;

/** The gallery's slides, each a card with a fill, drawn with `style` too. */
const slides = (style) => (page) =>
  page.locator('[data-nd-carousel="gallery"] [data-nd-carousel-track]').evaluate((track, css) => {
    for (const slide of track.querySelectorAll("[data-nd-carousel-slide]")) {
      slide.style.cssText += `;background:var(--nc-color-surface-subtle);${css}`;
    }
  }, style);

// A BOX THAT SCROLLS WHAT MAY STAND AT ITS EDGES IS MARKED OUTSIDE ITSELF, as
// in 0.4.0. An outline inside a box is painted under every box it holds that
// is placed or lifted, and a ring drawn over what a box holds would scroll
// away with it.
//
// A table's row of headings sticks to the top of the box that scrolls and its
// frozen columns to its start, each on a fill of its own, and a ring inside the
// box was painted under them: its sides were gone beside the row of headings,
// and its top once the row stuck. A carousel's track scrolls the slides a page
// gives it, and inside it the ring was gone under slides placed for a caption
// laid over them, or dimmed by an opacity. A panel that scrolls, or one that
// holds more than the script reads at its focus, which may hold such a box,
// lost the ring beside a block of code at its edges, and one holding a box
// with a shadow root lost it beside a placed box inside that root.
const MARKED_OUTSIDE = [
  {
    name: "a table that scrolls",
    path: PAGE.tables,
    selector: ".nd-table-scroll[role='region']",
    width: 480, // allow-literal: a window narrow enough for a table to scroll
  },
  {
    name: "a table whose header sticks",
    path: PAGE.tables,
    selector: '.nd-table-scroll:has(> .nd-table[data-nd-sticky-header="true"])',
    width: 1280, // allow-literal: a window wide enough for a table to be drawn as one
    along: middleOf("thead .nd-table-header-cell"),
  },
  {
    name: "a table whose header has stuck",
    path: PAGE.tables,
    selector: '.nd-table-scroll:has(> .nd-table[data-nd-sticky-header="true"])',
    width: 1280, // allow-literal: a window wide enough for a table to be drawn as one
    setup: (page) =>
      page.evaluate(() => {
        const box = document.querySelector('.nd-table-scroll:has(> .nd-table[data-nd-sticky-header="true"])');
        box.scrollTop = box.scrollHeight;
      }),
    along: middleOf("thead .nd-table-header-cell"),
  },
  {
    name: "a carousel's track, its slides placed",
    path: PAGE.carousel,
    selector: '[data-nd-carousel="gallery"] [data-nd-carousel-track]',
    setup: slides("position:relative"),
  },
  {
    name: "a carousel's track, its slides dimmed",
    path: PAGE.carousel,
    selector: '[data-nd-carousel="gallery"] [data-nd-carousel-track]',
    setup: slides("opacity:0.9"),
  },
  // A ring drawn as a box over what a panel holds is placed against what the
  // panel scrolls, and scrolled with it: once the panel was scrolled its top
  // was gone, and at its end the whole of it. So a panel that scrolls is read
  // scrolled to its end, and holding a block of code at its edges.
  {
    name: "a panel of tabs that scrolls, scrolled to its end",
    path: PAGE.tabs,
    selector: ".nd-tab-panel[role='tabpanel']:not([hidden])",
    setup: scrolled,
  },
  {
    name: "a panel of tabs that scrolls, holding a block of code",
    path: PAGE.codeBlock,
    selector: "#nd-probe-panel",
    setup: async (page) => {
      await panelOf(page, CODE);
      await page.locator("#nd-probe-panel").evaluate((panel) => {
        panel.style.maxBlockSize = "var(--noctua-space-48)";
        panel.style.overflowY = "auto";
      });
    },
  },
  // A BOX WITH A SHADOW ROOT AT ITS EDGE, holding a placed fill the script
  // does not read: inside the panel, the ring was gone beside it.
  {
    name: "a panel of tabs holding a box with a shadow root at its edge",
    path: PAGE.tabs,
    selector: "#nd-probe-panel",
    setup: async (page) => {
      await panelWith(page, '<div id="nd-probe-host"></div>');
      await page.locator("#nd-probe-host").evaluate((host) => {
        host.attachShadow({ mode: "open" }).innerHTML =
          '<div style="position:relative;block-size:var(--noctua-space-16);background:var(--nc-color-surface-subtle)"></div>';
      });
    },
    along: middleOf("#nd-probe-host"),
  },
  {
    name: "a panel of tabs holding more than its focus reads, and a block of code",
    path: PAGE.codeBlock,
    selector: "#nd-probe-panel",
    setup: async (page) => {
      await panelOf(page, CODE);
      await page.locator("#nd-probe-panel").evaluate((panel, count) => {
        const boxes = document.createElement("div");
        boxes.innerHTML = "<span></span>".repeat(count);
        panel.append(boxes);
      }, MORE_THAN_READ);
    },
    along: middleOf(".nd-codeblock"),
  },
];

/**
 * Asks the ring of a box marked outside itself where it is drawn, in pixels.
 *
 * OFF THE BOX, ALL ROUND IT, AS WIDE AS THE SYSTEM'S RING, at the offset the
 * box asks for, which stands it off as a control's ring stands: along each
 * side, from one end to the other and beside every row `along` names, the
 * picture with the focus is the ring's colour, at 3:1 or more against what it
 * is drawn on. SQUARE IN ITS CORNER, as the box is. And NOTHING IN THE BOX
 * CHANGES, so nothing it holds is drawn over and nothing covers the ring.
 */
async function outside(page, region, target, where) {
  const width = await ringWidth(page);
  // Read after the microtask a seat's focus is heard in, as the ring is drawn.
  const offset = await target.evaluate(async (element, focus) => {
    element.setAttribute(focus, "1");
    await Promise.resolve();
    const read = Number.parseFloat(getComputedStyle(element).outlineOffset);
    element.removeAttribute(focus);
    return read;
  }, FOCUS);
  expect(offset, `${where}: the ring is not stood off the box`).toBeGreaterThanOrEqual(0);
  const shots = await bothWays(page, target);
  const { left, top, right, bottom } = shots.at;
  const depths = [offset + 0.5, offset + width - 0.5];
  const along = [0.2, 0.35, 0.5, 0.65, 0.8, ...((await region.along?.(target)) ?? [])];
  const sides = {
    "its start": (t, d) => [left - d, top + (bottom - top) * t],
    "its end": (t, d) => [right + d, top + (bottom - top) * t],
    "its top": (t, d) => [left + (right - left) * t, top - d],
    "its foot": (t, d) => [left + (right - left) * t, bottom + d],
  };
  const ring = (await compared(page, shots, sides["its top"](0.5, depths[0]))).is;
  for (const [side, at] of Object.entries(sides)) {
    for (const t of along) {
      for (const depth of depths) {
        const seen = await compared(page, shots, at(t, depth));
        expect(near(seen.is, ring), `${where}: the ring is drawn off ${side}, ${depth}px out, at ${t}`).toBe(true);
        expect(contrast(ring, seen.was), `${where}: the ring is seen against what is under it, at ${side}`).toBeGreaterThanOrEqual(3);
      }
      const within = at(t, -0.5);
      const kept = await compared(page, shots, within);
      expect(kept.moved, `${where}: the box changes inside ${side}, at ${t}`).toBe(false);
    }
  }
  const corner = await compared(page, shots, [left - depths[0], top - depths[0]]);
  expect(near(corner.is, ring), `${where}: the ring is square in its corner`).toBe(true);
}

for (const mode of ["light", "dark", "forced"]) {
  for (const region of MARKED_OUTSIDE) {
    test(`${region.name} is marked outside itself, in ${mode}`, async ({ page }) => {
      if (mode === "forced") await page.emulateMedia({ forcedColors: "active" });
      const target = await open(page, region, mode);
      const { rest, seated } = await corners(region, target);
      const square = ["0px", "0px", "0px", "0px"]; // allow-literal: a computed corner of no radius
      expect(seated, `${region.name}: the focus changes a corner`).toEqual(rest);
      expect(seated, `${region.name}: the box is not square`).toEqual(square);
      await outside(page, region, target, `${region.name}, ${mode}`);
    });
  }
}

// A button draws its box, and its corners are its own at rest. A switch's row,
// a link and a disclosure's summary draw none, and have none at rest, so a
// page's fill or rule on them is square, as in 0.4.0: they take a control's
// corners with the focus.
const CONTROLS = [
  { name: "a button", path: PAGE.button, selector: '.nd-example-stage .nd-button[data-nd-shape="rounded"][data-nd-variant="solid"]', box: true },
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
    if (control.box) {
      expect(style.rest.corner, `${control.name}: a control's corners, at rest`).toBe(radius);
    } else {
      expect(style.rest.corner, `${control.name}: it draws no box, and has corners at rest`).toBe(0);
    }
    expect(style.seated.corner, `${control.name}: a control's corners with the focus`).toBe(radius);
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

// A PAGE'S OWN LINK AND BUTTON ARE ROUNDED WITH THE FOCUS, AS 0.4.0 ROUNDED
// THEM, AND ITS OWN REGION IS NOT. The rule for the focus gives what has it a
// control's corners. Written for the system's controls alone, a link and a
// bare button of a page's own, which draw no box, had a square ring where
// 0.4.0 drew a rounded one, beside a system link's rounded one, and a page had
// to give each its corners itself. A region of the page's own keeps its
// corners, as every region does. Asked with the keyboard's focus and a seat's.
test("a page's own link and button are rounded with the focus, as in 0.4.0, and its region is not", async ({ page }) => {
  await page.goto(url(PAGE.intro));
  await showParts(page);
  await page.evaluate(() => {
    const holder = document.createElement("div");
    holder.id = "nd-probe-own";
    const start = document.createElement("span");
    start.id = "nd-probe-start";
    start.tabIndex = 0;
    start.textContent = "Before";
    const link = document.createElement("a");
    link.id = "nd-probe-link";
    link.href = "#nd-probe-own";
    link.textContent = "A link of the page's own";
    const button = document.createElement("button");
    button.id = "nd-probe-button";
    button.type = "button";
    button.style.cssText = "background:none;border:0;padding:0;font:inherit;color:inherit";
    button.textContent = "A button of the page's own";
    const region = document.createElement("div");
    region.id = "nd-probe-region";
    region.setAttribute("role", "region");
    region.setAttribute("aria-label", "Probe");
    region.tabIndex = 0;
    region.textContent = "A region of the page's own";
    holder.append(start, link, button, region);
    document.querySelector(".nd-main").prepend(holder);
  });
  const radius = await page.evaluate(() => {
    const probe = document.createElement("i");
    probe.style.cssText = "position:absolute;display:block;inline-size:var(--noctua-radius-control)";
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  });
  expect(radius, "the system's controls are not rounded, so this asks nothing").toBeGreaterThan(0);
  const stops = [
    ["nd-probe-link", "a link of the page's own", radius],
    ["nd-probe-button", "a bare button of the page's own", radius],
    ["nd-probe-region", "a region of the page's own", 0],
  ];

  // THE KEYBOARD'S FOCUS, one stop after another.
  await page.locator("#nd-probe-start").focus();
  for (const [id, name, corner] of stops) {
    await page.keyboard.press("Tab");
    const one = page.locator(`#${id}`);
    await expect(one, `${name}: the keyboard does not reach it, so this asks nothing`).toBeFocused();
    const seen = await one.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        visible: element.matches(":focus-visible"),
        ring: style.outlineStyle,
        corners: [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ].map((corner) => Number.parseFloat(corner)),
      };
    });
    expect(seen.visible, `${name}: the focus is not one a reader sees, so this asks nothing`).toBe(true);
    expect(seen.ring, `${name}: no ring is drawn, so this asks nothing`).not.toBe("none");
    expect(seen.corners, `${name}: its corners with the keyboard's focus`).toEqual([corner, corner, corner, corner]);
  }
  await page.evaluate(() => document.activeElement.blur());

  // A SEAT'S FOCUS, which moves no focus.
  for (const [id, name, corner] of stops) {
    const seen = await page.locator(`#${id}`).evaluate((element, focus) => {
      const at = () => {
        const style = getComputedStyle(element);
        return [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ].map((corner) => Number.parseFloat(corner));
      };
      const rest = at();
      element.setAttribute(focus, "1");
      const seated = at();
      element.removeAttribute(focus);
      return { rest, seated };
    }, FOCUS);
    expect(seen.rest, `${name}: it has corners at rest, so this asks nothing`).toEqual([0, 0, 0, 0]);
    expect(seen.seated, `${name}: its corners with a seat's focus`).toEqual([corner, corner, corner, corner]);
  }
});

// A GLASS DOT'S PANE IS SQUARE AT REST, AS 0.4.0 DREW IT. A carousel dot draws
// no box of its own but the frosted pane a glass carousel gives it, in the
// dot's own corners, which it takes only with the focus. Given a pill at rest
// for its ring, the pane was a circle where 0.4.0 drew a square, with nothing
// focused. Read in pixels, on a glass carousel's dot set on a ground the pane
// is told from: the pane reaches the dot's corners, and with the focus it is
// the pill the ring is.
test("a glass dot's pane is square at rest, as in 0.4.0", async ({ page }) => {
  await page.goto(url(PAGE.carousel));
  await showParts(page);
  await page.evaluate(() => {
    const ground = document.createElement("div");
    ground.id = "nd-probe-glass";
    ground.style.cssText = "background:var(--nc-color-fg);padding:var(--noctua-space-4)";
    const carousel = document.createElement("div");
    carousel.className = "nd-carousel";
    carousel.dataset.ndGlass = "true";
    const dots = document.createElement("div");
    dots.className = "nd-carousel-dots";
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "nd-carousel-dot";
    dot.setAttribute("aria-label", "Probe");
    dots.append(dot);
    carousel.append(dots);
    ground.append(carousel);
    document.querySelector(".nd-main").prepend(ground);
  });
  const dot = page.locator("#nd-probe-glass .nd-carousel-dot");
  await dot.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.mouse.move(0, 0);
  const box = await dot.boundingBox();
  const clip = {
    x: Math.floor(box.x) - 2,
    y: Math.floor(box.y) - 2,
    width: Math.ceil(box.width) + 4,
    height: Math.ceil(box.height) + 4,
  };
  const corners = [
    ["its top start", [box.x + 1, box.y + 1]],
    ["its top end", [box.x + box.width - 1, box.y + 1]],
    ["its foot start", [box.x + 1, box.y + box.height - 1]],
  ];
  const shot = { rest: await page.screenshot({ clip }) };
  await dot.evaluate((element, focus) => element.setAttribute(focus, "1"), FOCUS);
  shot.seated = await page.screenshot({ clip });
  await dot.evaluate((element, focus) => element.removeAttribute(focus), FOCUS);
  const at = (which, [x, y]) => pixelAt(page, shot[which], Math.floor(x - clip.x), Math.floor(y - clip.y));
  const pane = await at("rest", [box.x + box.width / 2, box.y + 1]);
  const ground = await at("rest", [box.x + box.width / 2, box.y - 1]);
  expect(near(pane, ground), "the pane is not told from its ground, so this asks nothing").toBe(false);
  for (const [name, point] of corners) {
    expect(near(await at("rest", point), pane), `the pane is rounded at ${name}, at rest`).toBe(true);
    expect(near(await at("seated", point), pane), `the pane is square at ${name}, with the focus`).toBe(false);
  }
});
