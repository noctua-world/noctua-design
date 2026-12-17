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
//    the box, at the corner, seen against what is under it, and nowhere outside.
//    Where a block of code's ring is drawn as a box over the code, a press goes
//    through the box to the code. A list in columns that asks for its ring
//    over what it holds (`ring`) draws it as a box over its options while it
//    has the focus, which WebKit paints over an outline inside the list: read
//    over options placed as WebKit paints them,
//    and, with them in the flow, the same pixels as without the box, so the
//    box draws the list's own ring, once, in a page's colour, style, offset
//    and corners for it too, none where a page takes it away and under a box
//    the page places after the list, and what a page puts in the list in the
//    list's colour is drawn as at rest. A list that asks and holds a refused
//    option, which its opacity lifts over an outline in both engines, draws
//    its ring over that option, in rows, in a list that scrolls itself, in
//    groups the page fills and in columns, and draws nothing else
//    differently; a list in columns lays nothing under its ring but under
//    forced colours, since WebKit's pointer misses what is laid under a box's
//    columns. A list that does not ask is drawn, hit and placed by 0.4.1's
//    rules, in pixels, as a pointer finds it and as boxes are placed against
//    it, with a page's own boxes around it and in it. A box whose
//    edges what a page puts in it may stand at is marked outside itself,
//    square, as 0.4.0 marked it: a table, whose header sticks to the edges of
//    the box that scrolls, a carousel's track, whose slides a page places or
//    lifts, and a tab's panel, still or scrolling, holding a block of code or
//    a table's sticky header at its edges, the system's or a page's own. Its
//    ring is read off the box, all round, beside what stands at its edge, and
//    a panel is the box in the flow 0.4.0 drew, with the focus as at rest.
//
// THE FOCUS IS A SEAT'S. `data-nd-seat-focus` is styled exactly as
// `:focus-visible` is (`gates::seat_twin`, and `seats.spec.js` in pixels), and
// it moves no focus: a script that answers the focus, as a list does by marking
// an option, would change the picture for a reason that is not the ring.

import { expect, test } from "@playwright/test";

import { released, servedAndReleased } from "./bands.js";
import { PAGE, forceColours, showParts, url, walker } from "./pages.js";
import { contrast, differing, pixelAt } from "./pixels.js";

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
          // A RADIO THE ENGINE DRAWS HAS THE ENGINE'S CORNERS. Chrome 158 gives a
          // radio of the platform's appearance round corners whatever a rule
          // says, an inline `!important` too, at rest and with the focus, where
          // Chrome 150 gives it none: corners no page's rule and no rule of the
          // system's reaches, so neither those at rest nor its ring's are any
          // this walk can ask about. The system's Radio, Rating and DatePicker
          // (a DateInput's month too) draw such radios, hidden or clear; no rule
          // `CORNERS_FOCUSED` names matches one, and a radio drawn with
          // `appearance: none` is asked about as any stop is.
          const engines = element.matches('input[type="radio" i]') && style.appearance !== "none";
          const round = !engines && radii(style).some((corner) => Number.parseFloat(corner) > 0);
          if (round) {
            const shipped = unlayered.filter((rule) => element.matches(rule));
            // A stop found round names its corners, whether it held the focus or
            // a seat's, and what had the focus, so a failure says whether a rule
            // for the focus could have rounded it.
            if (shipped.length === 0) {
              const held = [":focus", ":focus-visible", `[${focus}]`].filter((state) => element.matches(state));
              const active = document.activeElement ? named(document.activeElement) : "none";
              found.lost.push(`${named(element)} (corners ${radii(style).join(" ")}; ${held.join(" ") || "no focus"}; active ${active})`);
            }
            found.kept.push(...shipped);
          }
          const rules = focused.filter((rule) => element.matches(rule));
          if (rules.length === 0 || engines) continue;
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
 * A box of the page's own the reader can reach, as a consumer draws one, with
 * the role it is given and the id `nd-probe-<role>`: a region, the page area
 * of a window, which a keyboard is sent to as a whole; or a grid or a tree
 * that takes the focus whole, as one that points at its active cell or item
 * does. The system's own grids and trees give the focus to a cell or an item,
 * so a page's own is the one such box the focus reaches. It holds words to its
 * edge, as a page does, in the rows, cells or items its role owns, so the ring
 * is seen over what the box holds.
 */
const ownBox = (role) => async (page) => {
  await page.evaluate((role) => {
    const box = document.createElement("div");
    box.id = `nd-probe-${role}`;
    box.setAttribute("role", role);
    box.setAttribute("aria-label", "Probe");
    box.tabIndex = 0;
    box.style.cssText = "block-size:var(--noctua-space-48);overflow:auto";
    const owned = { region: [], grid: ["row", "gridcell"], treegrid: ["row", "gridcell"], tree: ["treeitem"] };
    let holder = box;
    for (const part of owned[role]) {
      const made = document.createElement("div");
      made.setAttribute("role", part);
      holder.append(made);
      holder = made;
    }
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "A page of words that reaches the edge of the region that holds it. ".repeat(40);
    holder.append(words);
    document.querySelector(".nd-main").prepend(box);
  }, role);
};

const ownRegion = ownBox("region");

/**
 * The panel `#nd-probe-panel` a test has put on the page, given to
 * `dist/tabs.js` as a page's own is: a strip of one tab that names it, hidden,
 * is put before it and enhanced by the script the page loaded, so the panel is
 * shown and made a stop, as a `role="tabpanel"`.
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
 * The panel of tabs the page shows, made a box that scrolls, as a page makes
 * one by giving it a height and an overflow, holding more than that height,
 * and scrolled to its end.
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
  { name: "a page's own region", path: PAGE.intro, selector: "#nd-probe-region", setup: ownRegion },
  // A GRID OR A TREE THAT TAKES THE FOCUS WHOLE is as wide as what holds it,
  // as a region is, so it keeps its own corners and is marked inside itself,
  // where nothing that holds it cuts the ring.
  { name: "a page's own grid", path: PAGE.intro, selector: "#nd-probe-grid", setup: ownBox("grid") },
  { name: "a page's own tree grid", path: PAGE.intro, selector: "#nd-probe-treegrid", setup: ownBox("treegrid") },
  { name: "a page's own tree", path: PAGE.intro, selector: "#nd-probe-tree", setup: ownBox("tree") },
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

// A PANEL IS THE BOX IN THE FLOW 0.4.0 DREW, WITH THE FOCUS AS AT REST. Its
// ring is its own outline, off its box, so the focus places nothing. Placed
// while it had the focus, a panel was painted with the placed boxes, after a
// header of the page's own placed before it with no z-index: scrolled under a
// header that sticks, it was drawn over the header and took its clicks, and a
// box placed inside it was placed against the panel rather than against what
// holds it. Asked of a panel in a box of the page's own at its foot, placed as
// a page places a header and what it holds, holding a box placed against the
// page's box and a placed fill across its edge, which a ring inside the panel
// is drawn under: with nothing focused, with the keyboard's focus and with a
// seat's.
test("a panel is the box in the flow 0.4.0 drew, with the focus as at rest", async ({ page }) => {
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
    const fill = document.createElement("div");
    fill.style.cssText = "position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
    const placed = document.createElement("span");
    placed.id = "nd-probe-placed";
    placed.style.cssText = "position:absolute;inset-block-start:0;inset-inline-start:0";
    placed.textContent = "Placed";
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words in a panel, from its start to its end. ".repeat(40);
    const after = document.createElement("div");
    after.style.blockSize = "100vh";
    panel.append(fill, placed, words);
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
      const at = one.getBoundingClientRect();
      const placed = document.querySelector("#nd-probe-placed").getBoundingClientRect();
      const box = head.getBoundingClientRect();
      const hit = document.elementFromPoint((box.left + box.right) / 2, box.top + (box.height * 3) / 4);
      return {
        head: box.toJSON(),
        panel: at.toJSON(),
        position: getComputedStyle(one).position,
        hit: hit && (head.contains(hit) ? "the header" : hit.closest("#nd-probe-panel") ? "the panel" : hit.tagName),
        panelFromHolder: { top: at.top - holder.top, left: at.left - holder.left, width: at.width, height: at.height },
        placedFromHolder: placed.top - holder.top,
      };
    });
  // The panel's top halfway up the header, which sticks over it.
  const under = () =>
    page.evaluate(() => {
      const head = document.querySelector("#nd-probe-head").getBoundingClientRect();
      const one = document.querySelector("#nd-probe-panel").getBoundingClientRect();
      const stuck = Number.parseFloat(getComputedStyle(document.querySelector("#nd-probe-head")).insetBlockStart);
      window.scrollBy(0, one.top - (stuck + head.height / 2));
    });
  const laid = await read();
  expect(laid.panelFromHolder.top, "the panel begins where its holder does, so this asks nothing").toBeGreaterThan(1);
  expect(laid.placedFromHolder, "the box the panel holds is placed against the panel").toBeCloseTo(0, 1);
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
    for (const [side, length] of Object.entries(scrolled.panelFromHolder)) {
      expect(length, `${what}: the panel's ${side} moved`).toBeCloseTo(laid.panelFromHolder[side], 1);
    }
  };
  await asked("at rest");
  for (const via of ["keyboard", "seat"]) {
    await panel.evaluate((one, attribute) => {
      one.blur();
      one.removeAttribute(attribute);
    }, FOCUS);
    if (via === "keyboard") {
      await page.locator("#nd-probe-before").focus();
      await page.keyboard.press("Tab");
      await expect(panel, "the keyboard does not reach the panel, so this asks nothing").toBeFocused();
      expect(await panel.evaluate((one) => one.matches(":focus-visible")), "the keyboard's ring is not drawn").toBe(true);
    } else {
      await panel.evaluate((one, attribute) => one.setAttribute(attribute, "2"), FOCUS);
    }
    await asked(`with the ${via}'s focus`);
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

// THE BOX A BLOCK OF CODE'S RING IS DRAWN AS TAKES NO POINTER. The surface
// draws the ring as a box over the whole of its code, and a box is hit by a
// pointer as any other is unless it says it is not. The surface takes no
// focus, so a press its box took from the code also took the focus from it,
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

/** The leader menu of the option list's page: a list in columns that asks for its ring over its options, enhanced. */
const COLUMNS = '[data-nd-option-list="leader"][data-nd-layout="columns"][data-nd-ring="over"][data-nd-enhanced] > .nd-option-list-items';

/** Its options placed, which Chromium paints after an outline drawn in the flow, as WebKit paints a box's columns. */
const PLACED_OPTIONS = '[data-nd-option-list="leader"] .nd-option-item { position: relative; }';

/** The cases a list in columns is read in. */
const COLUMN_MODES = ["light", "dark", "forced"];
const COLUMN_ZOOMS = [1, 1.5];

/**
 * The list in columns, or the list `selector` names, in a context of its own
 * at `zoom`, the zoom said to the page where it is not 1 (`data-nd-page-zoom`,
 * `--nd-page-zoom`), in `mode` and `dir`, scrolled to the middle of the window
 * with the pointer away.
 */
async function columnsAt(browser, { mode, zoom, dir }, selector = COLUMNS) {
  const viewport = { width: 1280, height: 900 }; // allow-literal: a viewport is not a token
  const context = await browser.newContext({ deviceScaleFactor: zoom, viewport });
  const page = await context.newPage();
  // THE PAGE'S OWN FACES FROM THE FIRST PICTURE. Those it preloads are
  // `font-display: optional`, so one a suite under load brought in after the
  // moment that waits was left for a fallback until a rule of the page
  // changed: taking a rule out between two pictures then redrew the keys in
  // the face, thousands of pixels no rule changed. Here a face is waited for,
  // and drawn when it comes.
  await page.route("**/fonts.css", async (route) => {
    const response = await route.fetch();
    const sheet = await response.text();
    const waited = sheet.replaceAll("font-display: optional", "font-display: block");
    expect(waited, "fonts.css no longer preloads a face it may leave unused, so this route asks nothing").not.toBe(sheet);
    await route.fulfill({ response, body: waited });
  });
  await page.goto(url(PAGE.optionList));
  if (mode === "forced") await forceColours(page);
  await showParts(page);
  await page.evaluate(
    ([theme, direction, said]) => {
      const root = document.documentElement;
      if (theme) root.setAttribute("data-theme", theme);
      root.setAttribute("dir", direction);
      if (said !== 1) {
        root.setAttribute("data-nd-page-zoom", "");
        root.style.setProperty("--nd-page-zoom", String(said));
      }
      root.style.scrollBehavior = "auto";
    },
    [mode === "forced" ? null : mode, dir, zoom],
  );
  const list = page.locator(selector);
  await expect(list, selector === COLUMNS ? "the list in columns" : `the list ${selector}`).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  return { context, page, list };
}

/** The keyboard's focus or a seat's on the list, and nothing else's. */
async function focusColumns(page, list, via) {
  await page.evaluate(() => document.activeElement?.blur());
  await list.evaluate((one, attribute) => one.removeAttribute(attribute), FOCUS);
  if (via === "keyboard") {
    await page.keyboard.press("Shift");
    await list.focus();
    const visible = await list.evaluate((one) => one.matches(":focus-visible"));
    expect(visible, "the keyboard's focus is not drawn, so this asks nothing").toBe(true);
  } else {
    await list.evaluate((one, attribute) => one.setAttribute(attribute, "1"), FOCUS);
  }
}

/**
 * Marks the options that stand at the list's edges, as a reader's keyboard,
 * a second seat's and a pointer would: the active one at the top and the
 * start, a second seat's at the top and the end, and a hovered one at the
 * foot. Returns the points the ring is read at, in the window's pixels: along
 * each side from corner to corner, and across each marked option at each side
 * it stands at, in the middle of the ring's width; the ground just inside the
 * top; the middle of the active option, for the pointer; and the clip. With
 * `corners` false the sides are read short of their corners, which Chromium's
 * own ring under forced colours rounds for the keyboard.
 */
async function markColumns(list, corners = true) {
  return list.evaluate(async (one, square) => {
    one.scrollIntoView({ block: "center", behavior: "instant" });
    const options = [...one.querySelectorAll(".nd-option-item")];
    for (const option of options) {
      for (const mark of ["data-nd-active", "data-nd-seat-option", "data-nd-seat-hover"]) option.removeAttribute(mark);
    }
    const box = one.getBoundingClientRect();
    const style = getComputedStyle(one);
    // The ring's width where it is drawn: the list's own outline, or, where
    // the list gives that outline no width and its box draws it, the box's.
    const after = getComputedStyle(one, "::after");
    const width = Math.max(Number.parseFloat(style.outlineWidth), after.content === "none" ? 0 : Number.parseFloat(after.outlineWidth));
    const depth = -Number.parseFloat(style.outlineOffset) - width / 2;
    const rtl = style.direction === "rtl";
    const near = (a, b) => Math.abs(a - b) < 1;
    const edges = (r) => ({
      top: near(r.top, box.top),
      foot: near(r.bottom, box.bottom),
      left: near(r.left, box.left),
      right: near(r.right, box.right),
    });
    const start = rtl ? "right" : "left";
    const end = rtl ? "left" : "right";
    const placed = options.map((option) => ({ option, rect: option.getBoundingClientRect() }));
    const pick = (test) => placed.find(({ rect }) => test(edges(rect)));
    const active = pick((at) => at.top && at[start]);
    const seat = pick((at) => at.top && at[end] && !at[start]);
    const hovered = pick((at) => at.foot && !at.top);
    active?.option.setAttribute("data-nd-active", "true");
    seat?.option.setAttribute("data-nd-seat-option", "2");
    hovered?.option.setAttribute("data-nd-seat-hover", "1");
    await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
    const points = [];
    for (const t of [...(square ? [0.03] : []), 0.2, 0.35, 0.5, 0.65, 0.8, ...(square ? [0.97] : [])]) {
      points.push([`its top at ${t}`, box.left + box.width * t, box.top + depth]);
      points.push([`its foot at ${t}`, box.left + box.width * t, box.bottom - depth]);
      points.push([`its left at ${t}`, box.left + depth, box.top + box.height * t]);
      points.push([`its right at ${t}`, box.right - depth, box.top + box.height * t]);
    }
    for (const [name, mark] of [["the active option", active], ["a second seat's option", seat], ["a hovered option", hovered]]) {
      if (!mark) continue;
      const r = mark.rect;
      const at = edges(r);
      if (at.top) points.push([`over ${name}, at the top`, (r.left + r.right) / 2, box.top + depth]);
      if (at.foot) points.push([`over ${name}, at the foot`, (r.left + r.right) / 2, box.bottom - depth]);
      if (at.left) points.push([`over ${name}, at the left`, box.left + depth, (r.top + r.bottom) / 2]);
      if (at.right) points.push([`over ${name}, at the right`, box.right - depth, (r.top + r.bottom) / 2]);
    }
    const margin = 4;
    const clip = {
      x: Math.floor(box.left) - margin,
      y: Math.floor(box.top) - margin,
      width: Math.ceil(box.width) + 2 * margin,
      height: Math.ceil(box.height) + 2 * margin,
    };
    return {
      marked: [Boolean(active), Boolean(seat), Boolean(hovered)],
      points,
      ground: [(box.left + box.right) / 2, box.top + width + 1.5],
      press: active ? [(active.rect.left + active.rect.right) / 2, (active.rect.top + active.rect.bottom) / 2] : null,
      clip,
    };
  }, corners);
}

/** The colour at each point of a screenshot of `clip` taken at `zoom`, decoded once. */
async function coloursAt(page, buffer, clip, zoom, points) {
  return page.evaluate(
    async ([data, at]) => {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bitmap, 0, 0);
      const { data: px } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      return at.map(([x, y]) => {
        const i = (Math.min(y, bitmap.height - 1) * bitmap.width + Math.min(x, bitmap.width - 1)) * 4;
        return [px[i], px[i + 1], px[i + 2]];
      });
    },
    [
      buffer.toString("base64"),
      points.map(([x, y]) => [Math.floor((x - clip.x) * zoom), Math.floor((y - clip.y) * zoom)]),
    ],
  );
}

/** Takes the rules that draw a list's ring as a box over its options out of the sheet, and gives a way to put them back. */
async function withoutColumnsBox(page) {
  return page.evaluate(() => {
    const found = [];
    for (const sheet of document.styleSheets) {
      if (!sheet.href?.endsWith("/components.css")) continue;
      [...sheet.cssRules].forEach((rule, index) => {
        const inner = rule instanceof CSSMediaRule ? [...rule.cssRules].map((one) => one.selectorText ?? "") : [];
        if (inner.some((text) => text.includes(".nd-option-list-items") && text.endsWith("::after"))) {
          found.push({ sheet, index, text: rule.cssText });
        }
      });
    }
    for (const { sheet, index } of [...found].reverse()) sheet.deleteRule(index);
    window.__ndColumnsBox = found;
    return found.length;
  });
}

// A LIST IN COLUMNS THAT ASKS DRAWS ITS RING OVER ITS OPTIONS, the leader
// menu, whose example asks (`ring: over`). WebKit paints what a box
// lays out in columns over an outline drawn inside that box: in WebKitGTK the
// active option's fill and bar and a hovered option's fill hid the ring of a
// focused list in columns where they stand at its edges. Chromium paints the
// outline over them, so here the options are placed, which this engine paints
// after an outline drawn in the flow as WebKit paints a box's columns, and the
// ring is read along all four sides, from corner to corner, and across each
// marked option at the side it stands at: the active one at the top and the
// start, a second seat's at the top and the end, a hovered one at the foot.
// With the keyboard's focus and a seat's, in both directions, at a zoom of 1
// and at 1.5 with the zoom said. And a pointer at the active option hits it,
// through the box. Under forced colours the box is not drawn, since Chromium
// draws its own ring there and WebKitGTK forces no colours: the options are
// left in the flow and the ring is read over them as Chromium draws it, short
// of the corners, which Chromium rounds for the keyboard there.
for (const mode of COLUMN_MODES) {
  for (const zoom of COLUMN_ZOOMS) {
    test(`a list in columns draws its ring over its options, in ${mode}, at a zoom of ${zoom}`, async ({ browser }) => {
      for (const dir of ["ltr", "rtl"]) {
        const { context, page, list } = await columnsAt(browser, { mode, zoom, dir });
        if (mode !== "forced") await page.addStyleTag({ content: PLACED_OPTIONS });
        for (const via of ["keyboard", "seat"]) {
          const where = `${mode}, at ${zoom}, ${dir}, with the ${via}'s focus`;
          await page.evaluate(() => document.activeElement?.blur());
          await list.evaluate((one, attribute) => one.removeAttribute(attribute), FOCUS);
          const resting = await markColumns(list, mode !== "forced");
          const rest = await page.screenshot({ clip: resting.clip });
          await focusColumns(page, list, via);
          const read = await markColumns(list, mode !== "forced");
          expect(read.marked, `${where}: no option stands at the edge it is marked for, so this asks nothing`).toEqual([
            true,
            true,
            true,
          ]);
          expect(read.clip, `${where}: the focus moved the list`).toEqual(resting.clip);
          const shot = await page.screenshot({ clip: read.clip });
          const at = [...read.points.map(([, x, y]) => [x, y]), read.ground];
          const colours = await coloursAt(page, shot, read.clip, zoom, at);
          const was = await coloursAt(page, rest, read.clip, zoom, at);
          const ground = colours.pop();
          was.pop();
          // THE RING IS THE COLOUR OF MOST OF THE SIDES, read where the list
          // shows the page it is drawn on. Chromium's own ring for the
          // keyboard under forced colours lets what it is drawn over show
          // through, so there it is that colour only over the page.
          const common = (colours) => {
            const counts = new Map();
            for (const colour of colours) counts.set(colour.join(), (counts.get(colour.join()) ?? 0) + 1);
            return [...counts].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
          };
          const sides = read.points.map(([name], index) => index).filter((index) => !read.points[index][0].startsWith("over"));
          const drawnOn = common(sides.map((index) => was[index]));
          const bare = read.points.map((_, index) => index).filter((index) => near(was[index], drawnOn));
          const ring = common(bare.map((index) => colours[index]));
          expect(contrast(ring, ground), `${where}: the ring is not seen against what the list is drawn on`).toBeGreaterThanOrEqual(3);
          read.points.forEach(([name], index) => {
            const seen = colours[index];
            expect(seen.join() !== was[index].join(), `${where}: no ring is drawn ${name}, ${seen} as at rest`).toBe(true);
            if (mode !== "forced" || bare.includes(index)) {
              expect(near(seen, ring), `${where}: the ring is drawn ${name}, ${seen} where it is ${ring}`).toBe(true);
            }
          });
          const hit = await page.evaluate(([x, y]) => {
            const found = document.elementFromPoint(x, y);
            return found?.closest(".nd-option-item")?.getAttribute("data-nd-active") ?? found?.className ?? "nothing";
          }, read.press);
          expect(hit, `${where}: a pointer at the active option hits it`).toBe("true");
        }
        await context.close();
      }
    });
  }
}

/** A page's own colour for the ring of the focused list, a class and a state, linked after the system's sheets. */
const PAGE_RING = `${COLUMNS}:is(:focus-visible, [data-nd-seat-focus]) { outline-color: var(--nc-color-fg); }`;

/** A page's own corners for the list, which its outline takes, and the box's with it. */
const PAGE_CORNERS = `${COLUMNS} { border-radius: var(--noctua-radius-surface); }`;

/** A page's own style and offset for the ring of the focused list, which the box draws it in. */
const PAGE_DASHED = `${COLUMNS}:is(:focus-visible, [data-nd-seat-focus]) {
  outline-style: dashed;
  outline-offset: calc(-3 * var(--noctua-focus-width));
}`;

/** A page that takes the ring of the focused list away. */
const PAGE_NO_RING = `${COLUMNS}:is(:focus-visible, [data-nd-seat-focus]) { outline: none; }`;

/** A box of the page's own, placed after the list. */
const OVER = "own-over";

/**
 * Places a box of the page's own after the list, beside it in what holds it,
 * with no z-index and in a colour no ring is drawn in: over the list's start
 * edge, from a quarter of its height to three quarters, and a little past
 * it. Placed where it is wanted whatever it is placed against. Returns its
 * box, in the window's pixels.
 */
async function placeOverStart(list) {
  return list.evaluate((one, name) => {
    const root = one.closest(".nd-option-list");
    let over = root.nextElementSibling;
    if (!over?.classList.contains(name)) {
      over = document.createElement("div");
      over.className = name;
      root.after(over);
    }
    const style = over.style;
    style.position = "absolute";
    style.left = "0";
    style.top = "0";
    style.background = "var(--nc-color-danger)";
    style.forcedColorAdjust = "none";
    const origin = over.getBoundingClientRect();
    const box = one.getBoundingClientRect();
    const wide = 24;
    const past = 4;
    const left = getComputedStyle(one).direction === "rtl" ? box.right + past - wide : box.left - past;
    style.left = `${left - origin.left}px`;
    style.top = `${box.top + box.height / 4 - origin.top}px`;
    style.width = `${wide}px`;
    style.height = `${box.height / 2}px`;
    const placed = over.getBoundingClientRect();
    return { left: placed.left, top: placed.top, right: placed.right, bottom: placed.bottom };
  }, OVER);
}

/**
 * What a page does to the ring of the focused list, each case added to the
 * ones before it. `forced: false` where the case draws nothing new under
 * forced colours, whose colours are the system's; `over` where it places a
 * box of its own after the list, over its start edge.
 */
const PAGE_CASES = [
  { what: "the system's ring" },
  { what: "the page's colour for the ring", sheet: PAGE_RING, forced: false },
  { what: "the page's colour for the ring and its corners for the list", sheet: PAGE_CORNERS },
  { what: "the page's colour for the ring, its corners for the list and a box of its own over its start", over: true },
  { what: "the page's colour, style and offset for the ring, its corners and its box", sheet: PAGE_DASHED },
  { what: "the page's ring taken away", sheet: PAGE_NO_RING },
];

// AND THE BOX DRAWS THE LIST'S OWN RING, ONCE. With the options in the flow,
// as a page draws them, the picture of the focused list, its options marked at
// its edges, is the picture with the box's rules taken out of the sheet, pixel
// for pixel, in every case above: Chromium draws the ring of 0.4.1 with the
// box as without it. Drawn twice, the list's outline and the box's, the ring's
// soft edges at a zoom of 1.5 were drawn darker, and under forced colours the
// box drew Chromium's ring again in another colour. And the same with a
// page's own colour for the list's ring: it reaches the box, and the list's
// own outline, which keeps it, is not drawn beside it. A list that carried the
// ring's colour in its own colour drew the page's colour twice. And with the
// page's own corners for the list as well, which the box takes from it: a box
// with corners of its own drew a square ring round a rounded list. And with
// the page's own style and offset for the ring, which reach the box as its
// colour does: a box that drew a style or an offset of its own drew a solid
// ring, or one where the system draws it. And with the page's `outline: none`
// for the focused list, which takes the ring away, the box's with it: a box
// that drew a style of its own drew a ring in the list's colour there.
//
// AND A BOX OF THE PAGE'S PLACED AFTER THE LIST IS DRAWN OVER ITS RING, AS AT
// REST. Placed with no z-index, beside the list in what holds it, over its
// start edge, it was drawn over the list's own outline; the box over the list
// has no z-index either, so it is painted before the page's box. Read at the
// ring's points the page's box covers, the focused list is that box's colour
// as at rest, and the picture is the one without the box over the list. A
// box over the list with a z-index of its own drew the ring over the page's.
for (const mode of COLUMN_MODES) {
  for (const zoom of COLUMN_ZOOMS) {
    test(`a list in columns draws the ring it drew without the box, in ${mode}, at a zoom of ${zoom}`, async ({ browser }) => {
      for (const dir of ["ltr", "rtl"]) {
        const { context, page, list } = await columnsAt(browser, { mode, zoom, dir });
        const before = {};
        for (const { what, sheet, over = false, forced = true } of PAGE_CASES) {
          if (sheet) await page.addStyleTag({ content: sheet });
          for (const via of ["keyboard", "seat"]) {
            const where = `${mode}, at ${zoom}, ${dir}, with the ${via}'s focus and ${what}`;
            let rest = null;
            if (over) {
              await page.evaluate(() => document.activeElement?.blur());
              await list.evaluate((one, attribute) => one.removeAttribute(attribute), FOCUS);
              const resting = await markColumns(list);
              const placed = await placeOverStart(list);
              rest = { clip: resting.clip, placed, shot: await page.screenshot({ clip: resting.clip }) };
            }
            await focusColumns(page, list, via);
            const read = await markColumns(list);
            const drawn = await page.screenshot({ clip: read.clip });
            const removed = await withoutColumnsBox(page);
            expect(removed, `${where}: the sheet draws no box over a list in columns, so this asks nothing`).toBe(1);
            await page.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))));
            const without = await page.screenshot({ clip: read.clip });
            // A case asks something only where the list's own ring, drawn
            // with no box, is not the ring of the case before it; read so,
            // a box that drew the ring of the case before it fails below,
            // on the pixels it changes.
            if (via in before && (forced || mode !== "forced")) {
              expect(await differing(page, before[via], without), `${where}: what the page adds is not drawn, so this asks nothing`).toBeGreaterThan(0);
            }
            before[via] = without;
            if (over) {
              expect(read.clip, `${where}: the focus moved the list`).toEqual(rest.clip);
              const { left, top, right, bottom } = rest.placed;
              const under = read.points.filter(([, x, y]) => x > left + 1 && x < right - 1 && y > top + 1 && y < bottom - 1);
              expect(under.length, `${where}: the page's box covers no point of the ring, so this asks nothing`).toBeGreaterThan(0);
              const at = under.map(([, x, y]) => [x, y]);
              const seen = await coloursAt(page, drawn, read.clip, zoom, at);
              const was = await coloursAt(page, rest.shot, read.clip, zoom, at);
              under.forEach(([name], index) => {
                expect(seen[index], `${where}: the page's box is not drawn ${name} as at rest`).toEqual(was[index]);
              });
            }
            expect(await differing(page, drawn, without), `${where}: the pixels the box changes`).toBe(0);
            await page.evaluate(() => {
              for (const { sheet, index, text } of window.__ndColumnsBox) sheet.insertRule(text, index);
            });
          }
        }
        await context.close();
      }
    });
  }
}

/** A row of the page's own at the head of the list, and a rule between its columns, both drawn in the list's colour. */
const OWN_ROW = "own-row";
const OWN_IN_LIST_COLOUR = `
  ${COLUMNS} { column-rule: var(--noctua-border-rule) solid; }
  .${OWN_ROW} { padding: var(--noctua-space-2); border-block-end: var(--noctua-border-rule) solid; }
`;

/**
 * The list's inside, short of its ring, with no option marked: the clip of
 * its box less the ring's room and a pixel at each side, and the points the
 * page's row's rule, the rule between the first two columns and the ground
 * between them are read at, in the window's pixels.
 */
async function insideColumns(list) {
  return list.evaluate(
    async (one, row) => {
      one.scrollIntoView({ block: "center", behavior: "instant" });
      for (const option of one.querySelectorAll(".nd-option-item")) {
        for (const mark of ["data-nd-active", "data-nd-seat-option", "data-nd-seat-hover"]) option.removeAttribute(mark);
      }
      await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
      const box = one.getBoundingClientRect();
      const room = -Number.parseFloat(getComputedStyle(one).outlineOffset) + 1;
      const own = one.querySelector(`.${row}`);
      const mine = own.getBoundingClientRect();
      const rule = Number.parseFloat(getComputedStyle(own).borderBlockEndWidth);
      const first = one.querySelector(".nd-option-item").getBoundingClientRect();
      const next = [...one.querySelectorAll(".nd-option-item")]
        .map((option) => option.getBoundingClientRect())
        .find((rect) => rect.left >= first.right || rect.right <= first.left);
      const gap = next.left >= first.right ? [first.right, next.left] : [next.right, first.left];
      const middle = box.top + box.height / 2;
      const clip = {
        x: Math.ceil(box.left + room),
        y: Math.ceil(box.top + room),
        width: Math.floor(box.width - 2 * room),
        height: Math.floor(box.height - 2 * room),
      };
      return {
        clip,
        row: [(mine.left + mine.right) / 2, mine.bottom - rule / 2],
        rule: [(gap[0] + gap[1]) / 2, middle],
        ground: [gap[0] + (gap[1] - gap[0]) / 4, middle],
      };
    },
    OWN_ROW,
  );
}

// WHAT A PAGE PUTS IN THE LIST IN THE LIST'S COLOUR IS DRAWN AS AT REST WHILE
// THE LIST HAS THE FOCUS. The box needs the list's own outline not drawn, and
// a list that hid it by drawing itself in a transparent colour hid with it
// everything a page puts in it in that colour: a row of its own, a border in
// `currentColor`, a rule between its columns with no colour of its own. So
// the inside of the focused list, short of its ring, is the inside at rest,
// pixel for pixel, with a row of the page's at its head and a rule between
// its columns, both seen against the page at rest. In light and dark, at a
// zoom of 1 and of 1.5 said, in both directions, with the keyboard's focus
// and a seat's.
for (const mode of ["light", "dark"]) {
  for (const zoom of COLUMN_ZOOMS) {
    test(`a list in columns draws what it holds in its colour as at rest, in ${mode}, at a zoom of ${zoom}`, async ({ browser }) => {
      for (const dir of ["ltr", "rtl"]) {
        const { context, page, list } = await columnsAt(browser, { mode, zoom, dir });
        await page.addStyleTag({ content: OWN_IN_LIST_COLOUR });
        await list.evaluate((one, row) => {
          const own = document.createElement("li");
          own.setAttribute("role", "presentation");
          own.className = row;
          own.textContent = "Recent";
          one.prepend(own);
        }, OWN_ROW);
        for (const via of ["keyboard", "seat"]) {
          const where = `${mode}, at ${zoom}, ${dir}, with the ${via}'s focus`;
          await page.evaluate(() => document.activeElement?.blur());
          await list.evaluate((one, attribute) => one.removeAttribute(attribute), FOCUS);
          const resting = await insideColumns(list);
          const rest = await page.screenshot({ clip: resting.clip });
          const [row, rule, ground] = await coloursAt(page, rest, resting.clip, zoom, [resting.row, resting.rule, resting.ground]);
          expect(contrast(row, ground), `${where}: the page's row draws no rule at rest, so this asks nothing`).toBeGreaterThanOrEqual(3);
          expect(contrast(rule, ground), `${where}: no rule is drawn between the columns at rest, so this asks nothing`).toBeGreaterThanOrEqual(3);
          await focusColumns(page, list, via);
          const read = await insideColumns(list);
          expect(read.clip, `${where}: the focus moved the list`).toEqual(resting.clip);
          const shot = await page.screenshot({ clip: read.clip });
          expect(await differing(page, rest, shot), `${where}: the pixels inside the ring the focus changes`).toBe(0);
        }
        await context.close();
      }
    });
  }
}

/** A refused option's mark, which its opacity lifts over an outline drawn in the list. */
const REFUSED = '.nd-option-item[aria-disabled="true"]';

/**
 * The lists a refused option is read in, each with what a page gives it: one
 * in rows; one in rows that scrolls itself, scrolled to its end, where a box
 * laid over the list drew the ring where the list stood before it scrolled;
 * one in groups the page fills, where a refused option laid down alone was
 * drawn under its group's fill; and the list in columns. A refused option's
 * words are what they were without the rules, to the `level` they are blended
 * to. And what the system draws alone, at a zoom of 1, is the picture without
 * the rules, `whole`, pixel for pixel. The list is drawn as a picture of its
 * own while a refused option is laid down in it, so over a fill of the page's,
 * in a box that scrolls itself and at a fractional zoom the engine blends it
 * a level off in a channel and draws the edges of a refused option's fill and
 * bar a device pixel apart (`option-list.css`).
 */
const REFUSED_LISTS = [
  { name: "a list in rows", list: '[data-nd-option-list="states"][data-nd-enhanced] > .nd-option-list-items', level: 0, whole: true },
  {
    name: "a list in rows that scrolls itself",
    list: '[data-nd-option-list="states"][data-nd-enhanced] > .nd-option-list-items',
    page: '[data-nd-option-list="states"] > .nd-option-list-items { max-block-size: var(--noctua-space-16); overflow: auto; }',
    level: 1,
    whole: false,
  },
  {
    name: "a list in groups the page fills",
    list: '[data-nd-option-list="grouped"][data-nd-enhanced] > .nd-option-list-items',
    page: '[data-nd-option-list="grouped"] :is(.nd-option-group, .nd-option-group-list) { background: var(--nc-color-surface); }',
    level: 1,
    whole: false,
  },
  { name: "a list in columns", list: COLUMNS, level: 0, whole: true },
];

/**
 * Refuses and marks options that stand at the list's edges, inside a border
 * the page gives it, as a reader's keyboard, a second seat's and a pointer
 * would mark them: the active one, at the top and the start, or the last at
 * the foot where none stands at the top (a list scrolled to its end, or one
 * that opens with a group's name), or the first shown where none stands at
 * either (one that opens with a group's name and ends with a box of the
 * page's); a second seat's, at the top and the end, where one stands there
 * apart from the active one (a list in columns); and a hovered one, the last
 * at the foot. Each is made refused, `aria-disabled="true"`, and what lies
 * between them is left as it was, so the ring is also read where the list
 * shows the page. A list that scrolls itself is scrolled to its end first.
 * Returns, in the window's pixels: the points the ring is read at, along each
 * side from corner to corner and across each marked option at each side it
 * stands at, each with the axis that crosses the ring there; a point of the
 * ground just above the list, which it is drawn on; the middle of the active
 * option, for the pointer; the clip; the clip of the list's inside short of
 * its ring; and the clip of each marked option's words. With `corners` false
 * the sides are read short of their corners, which Chromium's own ring under
 * forced colours rounds for the keyboard.
 */
async function markRefused(list, corners = true) {
  return list.evaluate(async (one, square) => {
    one.scrollIntoView({ block: "center", behavior: "instant" });
    one.scrollTop = one.scrollHeight;
    const options = [...one.querySelectorAll(".nd-option-item")];
    for (const option of options) {
      for (const mark of ["data-nd-active", "data-nd-seat-option", "data-nd-seat-hover"]) option.removeAttribute(mark);
    }
    await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
    const box = one.getBoundingClientRect();
    const style = getComputedStyle(one);
    const after = getComputedStyle(one, "::after");
    const width = Math.max(Number.parseFloat(style.outlineWidth), after.content === "none" ? 0 : Number.parseFloat(after.outlineWidth));
    const depth = -Number.parseFloat(style.outlineOffset) - width / 2;
    const rtl = style.direction === "rtl";
    const near = (a, b) => Math.abs(a - b) < 1;
    const start = rtl ? "right" : "left";
    const end = rtl ? "left" : "right";
    // Inside a border of the page's, where an option stands at an edge.
    const inner = {
      top: box.top + Number.parseFloat(style.borderTopWidth),
      bottom: box.bottom - Number.parseFloat(style.borderBottomWidth),
      left: box.left + Number.parseFloat(style.borderLeftWidth),
      right: box.right - Number.parseFloat(style.borderRightWidth),
    };
    // What of each option is shown, inside the box that scrolls it.
    const shown = options
      .map((option) => {
        const r = option.getBoundingClientRect();
        const rect = {
          top: Math.max(r.top, inner.top),
          bottom: Math.min(r.bottom, inner.bottom),
          left: Math.max(r.left, inner.left),
          right: Math.min(r.right, inner.right),
        };
        return { option, rect };
      })
      .filter(({ rect }) => rect.bottom - rect.top > 1 && rect.right - rect.left > 1);
    const edges = (r) => ({
      top: near(r.top, inner.top),
      foot: near(r.bottom, inner.bottom),
      left: near(r.left, inner.left),
      right: near(r.right, inner.right),
    });
    const active =
      shown.find(({ rect }) => edges(rect).top && edges(rect)[start]) ??
      shown.findLast(({ rect }) => edges(rect).foot) ??
      shown[0];
    const seat = shown.find(({ rect }) => edges(rect).top && edges(rect)[end] && !edges(rect)[start]);
    const hovered = shown.findLast((it) => it !== active && it !== seat && edges(it.rect).foot);
    for (const [mark, it, value] of [
      ["data-nd-active", active, "true"],
      ["data-nd-seat-option", seat, "2"],
      ["data-nd-seat-hover", hovered, "1"],
    ]) {
      if (!it) continue;
      it.option.setAttribute("aria-disabled", "true");
      it.option.setAttribute(mark, value);
    }
    await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
    const points = [];
    for (const t of [...(square ? [0.03] : []), 0.2, 0.35, 0.5, 0.65, 0.8, ...(square ? [0.97] : [])]) {
      points.push([`its top at ${t}`, box.left + box.width * t, box.top + depth, "y"]);
      points.push([`its foot at ${t}`, box.left + box.width * t, box.bottom - depth, "y"]);
      points.push([`its left at ${t}`, box.left + depth, box.top + box.height * t, "x"]);
      points.push([`its right at ${t}`, box.right - depth, box.top + box.height * t, "x"]);
    }
    for (const [name, mark] of [["the active option", active], ["a second seat's option", seat], ["a hovered option", hovered]]) {
      if (!mark) continue;
      const r = mark.rect;
      const at = edges(r);
      if (at.top) points.push([`over ${name}, at the top`, (r.left + r.right) / 2, box.top + depth, "y"]);
      if (at.foot) points.push([`over ${name}, at the foot`, (r.left + r.right) / 2, box.bottom - depth, "y"]);
      if (at.left) points.push([`over ${name}, at the left`, box.left + depth, (r.top + r.bottom) / 2, "x"]);
      if (at.right) points.push([`over ${name}, at the right`, box.right - depth, (r.top + r.bottom) / 2, "x"]);
    }
    const margin = 4;
    const room = -Number.parseFloat(style.outlineOffset) + 1;
    const words = [active, seat, hovered]
      .filter(Boolean)
      .map(({ option }) => option.querySelector(".nd-option-item-text").getBoundingClientRect())
      .map((r) => ({
        top: Math.max(r.top, box.top + room),
        bottom: Math.min(r.bottom, box.bottom - room),
        left: Math.max(r.left, box.left + room),
        right: Math.min(r.right, box.right - room),
      }))
      .filter((r) => r.bottom - r.top >= 1 && r.right - r.left >= 1)
      .map((r) => ({
        x: Math.ceil(r.left),
        y: Math.ceil(r.top),
        width: Math.floor(r.right) - Math.ceil(r.left),
        height: Math.floor(r.bottom) - Math.ceil(r.top),
      }));
    return {
      marked: [active, seat, hovered].filter(Boolean).length,
      overs: points.filter(([name]) => name.startsWith("over")).length,
      points,
      ground: [box.left + box.width / 2, box.top - margin / 2, "y"],
      press: [(active.rect.left + active.rect.right) / 2, (active.rect.top + active.rect.bottom) / 2],
      words,
      clip: {
        x: Math.floor(box.left) - margin,
        y: Math.floor(box.top) - margin,
        width: Math.ceil(box.width) + 2 * margin,
        height: Math.ceil(box.height) + 2 * margin,
      },
      inside: {
        x: Math.ceil(box.left + room),
        y: Math.ceil(box.top + room),
        width: Math.floor(box.width - 2 * room),
        height: Math.floor(box.height - 2 * room),
      },
    };
  }, corners);
}

/**
 * The colours across the ring at each point of a screenshot of `clip` taken
 * at `zoom`: the device pixel at the point and the one each side of it along
 * the axis that crosses the ring there. At a fractional zoom the engine snaps
 * the ring to whole device pixels a pixel from where the list's box says it
 * is, so the middle of its width is one of the three.
 */
async function acrossAt(page, buffer, clip, zoom, points) {
  return page.evaluate(
    async ([data, at]) => {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bitmap, 0, 0);
      const { data: px } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      const read = (x, y) => {
        const i = (Math.min(Math.max(y, 0), bitmap.height - 1) * bitmap.width + Math.min(Math.max(x, 0), bitmap.width - 1)) * 4;
        return [px[i], px[i + 1], px[i + 2]];
      };
      return at.map(([x, y, axis]) => [-1, 0, 1].map((step) => (axis === "x" ? read(x + step, y) : read(x, y + step))));
    },
    [
      buffer.toString("base64"),
      points.map(([, x, y, axis]) => [Math.floor((x - clip.x) * zoom), Math.floor((y - clip.y) * zoom), axis]),
    ],
  );
}

/** How many pixels of two screenshots differ by more than `level` in some channel. */
async function differingBeyond(page, one, two, level) {
  return page.evaluate(
    async ([a, b, most]) => {
      const read = async (data) => {
        const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
        const bitmap = await createImageBitmap(blob);
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        return { data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data, width: bitmap.width, height: bitmap.height };
      };
      const first = await read(a);
      const second = await read(b);
      if (first.width !== second.width || first.height !== second.height) return Infinity;
      let count = 0;
      for (let i = 0; i < first.data.length; i += 4) {
        for (let channel = 0; channel < 4; channel += 1) {
          if (Math.abs(first.data[i + channel] - second.data[i + channel]) > most) {
            count += 1;
            break;
          }
        }
      }
      return count;
    },
    [one.toString("base64"), two.toString("base64"), level],
  );
}

/**
 * Takes the rules that lay a refused option under the ring out of the sheet,
 * and gives a way to put them back: the two for a list not in columns, and the
 * query that holds the two for a list in columns under forced colours, whole.
 */
async function withoutRefusedUnder(page, refused) {
  return page.evaluate((mark) => {
    const found = [];
    const lays = (rule) => rule instanceof CSSStyleRule && rule.selectorText.includes(`:has(${mark})`);
    for (const sheet of document.styleSheets) {
      if (!sheet.href?.endsWith("/components.css")) continue;
      [...sheet.cssRules].forEach((rule, index) => {
        if (lays(rule) || (rule instanceof CSSMediaRule && [...rule.cssRules].some(lays))) {
          found.push({ sheet, index, text: rule.cssText });
        }
      });
    }
    for (const { sheet, index } of [...found].reverse()) sheet.deleteRule(index);
    window.__ndRefusedUnder = found;
    return found.length;
  }, refused);
}

/** The ring is drawn at a point where one of the colours across it is the ring's. */
const ringAt = (across, ring) => across.some((colour) => near(colour, ring));

// A LIST THAT ASKS FOR ITS RING OVER WHAT IT HOLDS DRAWS IT OVER A REFUSED
// OPTION. A refused option is dimmed by an opacity, which lifts it, and both
// engines paint a lifted box after an outline drawn inside the list: its fill
// and its bar, active, a second seat's or hovered, drew over the ring at half
// strength along every side it stands at, in Chromium and in WebKitGTK, and
// its bar did so under forced colours whatever marked it. A list that does not
// ask is drawn so, as in 0.4.1, which a test below holds; each list here
// asks, `data-nd-ring="over"`. Here the options at the list's edges are
// refused and marked, and the ring is read along all four sides, from corner
// to corner, and across each marked option at each side it stands at, against
// the picture at rest, in a list in rows, in one that scrolls itself, in
// groups the page fills and in columns; with the keyboard's focus and a
// seat's, both directions, at a zoom of 1 and of 1.5 said, in light, dark and
// forced colours. A pointer at the active option hits it, in Chromium, which
// hit-tests what is laid down; the test after this one holds a list in columns
// to what WebKit's pointer needs. The list's inside, short of its ring, is the
// picture with the rules that lay the option down taken out of the sheet, so
// nothing but the ring changes; and without them, and in columns without the
// box that draws the ring there outside forced colours, the ring is cut, so
// the case asks what it says. Under forced colours the ring is read as the
// columns' is, the colour of most of the sides only where the list shows the
// page.
for (const mode of COLUMN_MODES) {
  for (const zoom of COLUMN_ZOOMS) {
    for (const dir of ["ltr", "rtl"]) {
      test(`a list that holds a refused option draws its ring over it, in ${mode}, at a zoom of ${zoom}, ${dir}`, async ({ browser }) => {
        for (const one of REFUSED_LISTS) {
          const { context, page, list } = await columnsAt(browser, { mode, zoom, dir }, one.list);
          await list.evaluate((el) => el.closest(".nd-option-list").setAttribute("data-nd-ring", "over"));
          if (one.page) await page.addStyleTag({ content: one.page });
          for (const via of ["keyboard", "seat"]) {
            const where = `${one.name}, ${mode}, at ${zoom}, ${dir}, with the ${via}'s focus`;
            await page.evaluate(() => document.activeElement?.blur());
            await list.evaluate((el, attribute) => el.removeAttribute(attribute), FOCUS);
            const resting = await markRefused(list, mode !== "forced");
            const rest = await page.screenshot({ clip: resting.clip });
            await focusColumns(page, list, via);
            const read = await markRefused(list, mode !== "forced");
            expect(read.overs, `${where}: no refused option stands at an edge, so this asks nothing`).toBeGreaterThan(0);
            expect(read.clip, `${where}: the focus moved the list`).toEqual(resting.clip);
            const shot = await page.screenshot({ clip: read.clip });
            const across = await acrossAt(page, shot, read.clip, zoom, read.points);
            const was = await acrossAt(page, rest, read.clip, zoom, [["the ground", ...read.ground], ...read.points]);
            const drawnOn = was.shift()[1];
            // THE RING IS THE COLOUR OF MOST OF THE SIDES WHERE THE LIST SHOWS
            // THE GROUND IT IS DRAWN ON, read across its width at the pixel
            // that stands furthest from that ground.
            const common = (colours) => {
              const counts = new Map();
              for (const colour of colours) counts.set(colour.join(), (counts.get(colour.join()) ?? 0) + 1);
              return [...counts].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
            };
            const bare = read.points.map((_, index) => index).filter((index) => was[index].every((colour) => near(colour, drawnOn)));
            expect(bare.length, `${where}: the list shows its ground nowhere the ring is read, so the ring has no colour to be`).toBeGreaterThan(0);
            const core = (colours) => [...colours].sort((a, b) => contrast(b, drawnOn) - contrast(a, drawnOn))[0];
            const ring = common(bare.map((index) => core(across[index])));
            expect(contrast(ring, drawnOn), `${where}: the ring is not seen against what the list is drawn on`).toBeGreaterThanOrEqual(3);
            const cut = (colours) =>
              read.points
                .map(([name], index) => [name, index])
                .filter(([, index]) => mode !== "forced" || bare.includes(index))
                .filter(([, index]) => !ringAt(colours[index], ring))
                .map(([name, index]) => `${name} ${colours[index][1]}`);
            read.points.forEach(([name], index) => {
              const changed = across[index].some((colour, step) => colour.join() !== was[index][step].join());
              expect(changed, `${where}: no ring is drawn ${name}, ${across[index][1]} as at rest`).toBe(true);
            });
            expect(cut(across), `${where}: where the ring is not ${ring}`).toEqual([]);

            const hit = await page.evaluate(([x, y]) => {
              const found = document.elementFromPoint(x, y)?.closest(".nd-option-item");
              return found ? `${found.getAttribute("data-nd-active")} ${found.getAttribute("aria-disabled")}` : "nothing";
            }, read.press);
            expect(hit, `${where}: a pointer at the active refused option hits it`).toBe("true true");

            // Without the rules, and without the box a list in columns draws
            // its ring as outside forced colours, which lies over a refused
            // option as over the rest.
            const inside = await page.screenshot({ clip: read.inside });
            const words = [];
            for (const clip of read.words) words.push(await page.screenshot({ clip }));
            const removed = await withoutRefusedUnder(page, REFUSED);
            expect(removed, `${where}: the sheet lays no refused option under the ring, so this asks nothing`).toBe(3);
            const boxed = one.list === COLUMNS && mode !== "forced";
            if (boxed) expect(await withoutColumnsBox(page), `${where}: the sheet draws no box over a list in columns`).toBe(1);
            await page.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))));
            const without = await page.screenshot({ clip: read.clip });
            const cutWithout = cut(await acrossAt(page, without, read.clip, zoom, read.points));
            expect(cutWithout.length, `${where}: the ring is whole without the rules, so this asks nothing`).toBeGreaterThan(0);
            for (const [index, clip] of read.words.entries()) {
              const unlaid = await page.screenshot({ clip });
              expect(
                await differingBeyond(page, words[index], unlaid, one.level),
                `${where}: the pixels of a refused option's words that laying it down changes, by more than ${one.level}`,
              ).toBe(0);
            }
            if (one.whole && zoom === 1) {
              const insideWithout = await page.screenshot({ clip: read.inside });
              expect(await differing(page, inside, insideWithout), `${where}: the pixels inside the ring that laying the refused options down changes`).toBe(0);
            }
            // Put back in the reverse order they were taken out in, so each
            // rule goes back to the index it was read at.
            await page.evaluate((box) => {
              if (box) for (const { sheet, index, text } of window.__ndColumnsBox) sheet.insertRule(text, index);
              for (const { sheet, index, text } of window.__ndRefusedUnder) sheet.insertRule(text, index);
            }, boxed);
          }
          await context.close();
        }
      });
    }
  }
}

/**
 * The lists in columns a refused option is laid down in or not: the leader
 * menu, whose options the list holds directly, and the list in groups laid out
 * in columns, as a page renders it with `layout: columns`. Each with the value
 * of the option refused in it, in a group in the second.
 */
const REFUSED_COLUMNS = [
  { name: "the list in columns", root: '[data-nd-option-list="leader"]', refuse: "dev" },
  { name: "a list in groups in columns", root: '[data-nd-option-list="grouped"]', refuse: "window.hide" },
];

// A LIST IN COLUMNS LAYS NOTHING UNDER ITS RING BUT UNDER FORCED COLOURS.
// WebKit hit-tests nothing laid under what a box lays out in columns: in
// WebKitGTK 2.52 a press on a refused option laid down there, and on every
// option of a group laid down, enabled ones too, landed on the list, chose
// nothing and took no hover, where 0.4.1 chose the option. The box drawn over
// a focused list in columns draws the ring over a refused option already, so a
// list in columns lays nothing down but under forced colours, where no box is
// drawn, Chromium hit-tests what is laid down, and WebKitGTK forces no colours.
// Chromium's pointer reaches what is laid down, so a pointer here could not
// tell: what is asked is what WebKit's pointer needs, that nothing the list
// holds, an option, a group or what they hold, is given a z-index, and that
// the list is not made a stacking context of its own, as in 0.4.1, while the
// box is drawn over it. With the keyboard's focus and a seat's. And under
// forced colours the same list lays its refused option, or the group that
// holds it, down, so each case asks something.
for (const mode of COLUMN_MODES) {
  test(`a list in columns lays nothing under its ring but under forced colours, in ${mode}`, async ({ browser }) => {
    for (const one of REFUSED_COLUMNS) {
      const { context, page } = await columnsAt(browser, { mode, zoom: 1, dir: "ltr" }, COLUMNS);
      await page.locator(one.root).evaluate((root) => {
        root.setAttribute("data-nd-layout", "columns");
        root.setAttribute("data-nd-ring", "over");
      });
      const list = page.locator(`${one.root}[data-nd-enhanced] > .nd-option-list-items`);
      await list.evaluate((el, value) => {
        el.scrollIntoView({ block: "center", behavior: "instant" });
        el.querySelector(`.nd-option-item[data-nd-value="${value}"]`).setAttribute("aria-disabled", "true");
      }, one.refuse);
      for (const via of ["keyboard", "seat"]) {
        const where = `${one.name}, ${mode}, with the ${via}'s focus`;
        await focusColumns(page, list, via);
        const read = await list.evaluate((el) => {
          const named = (box) => box.dataset.ndValue ?? box.getAttribute("aria-label") ?? box.className;
          return {
            columns: getComputedStyle(el).columnWidth !== "auto",
            box: getComputedStyle(el, "::after").content !== "none",
            isolation: getComputedStyle(el).isolation,
            laid: [...el.querySelectorAll("*")].filter((box) => getComputedStyle(box).zIndex !== "auto").map(named),
          };
        });
        expect(read.columns, `${where}: the list is not laid out in columns, so this asks nothing`).toBe(true);
        if (mode === "forced") {
          expect(read.box, `${where}: a box is drawn over the list under forced colours`).toBe(false);
          expect(read.laid.length, `${where}: nothing is laid under the ring where no box draws it`).toBeGreaterThan(0);
        } else {
          expect(read.box, `${where}: no box is drawn over the list, so this asks nothing`).toBe(true);
          expect(read.laid, `${where}: what the list holds that is given a z-index, which WebKit's pointer misses`).toEqual([]);
          expect(read.isolation, `${where}: the list is made a stacking context of its own`).toBe("auto");
        }
      }
      await context.close();
    }
  });
}

/** The bands of 0.4.1's sheet that reach an option list (`tests/browser/option-list-0.4.1.css`). */
const V041 = released("option-list-0.4.1.css");

/** The query a page asks for the sheet with 0.4.1's bands in place of the site's. */
const AS_IN_041 = "nd-as-in-0.4.1";

/**
 * The lists held to 0.4.1's rules, each as 0.4.1's markup writes it. The list
 * in columns with its `ring` taken off, a list in groups in columns and a list
 * in rows, each with its options at its edges refused and marked, which a list
 * that asks draws its ring over; and a list in rows that asks and holds no
 * refused option, which nothing it asks for reaches.
 */
const UNASKED = [
  { name: "the list in columns", root: '[data-nd-option-list="leader"]', refuse: true, ask: false },
  { name: "a list in groups in columns", root: '[data-nd-option-list="group-columns"]', refuse: true, ask: false },
  { name: "a list in rows", root: '[data-nd-option-list="states"]', refuse: true, ask: false },
  { name: "a list in rows that asks and holds no refused option", root: '[data-nd-option-list="mixed"]', refuse: false, ask: true },
];

/** A box of the page's, placed before the list, and a badge it places on an option. */
const OWN_BEFORE = "own-before";
const OWN_BADGE = "own-badge";

/**
 * What a page gives a list it made for 0.4.1, each case on its own: nothing;
 * a box placed before the list with no z-index over its start, a badge placed
 * on its first option, a padding and a place of its own on the list's root,
 * so the badge is placed against the root, and an `::after` of its own on the
 * listbox, in the flow; and a list that scrolls itself, scrolled, with a
 * border of the page's.
 */
const UNASKED_PAGE = [
  { what: "nothing of the page's" },
  {
    what: "a box placed before it, a badge on an option, its own place and padding and an `::after` of its own",
    boxes: true,
    sheet: (root) => `
      ${root} { position: relative; padding: var(--noctua-space-4); }
      ${root} > .nd-option-list-items::after { content: "End of the list"; display: block; }
      .${OWN_BADGE} {
        position: absolute;
        inset-block-start: 0;
        inset-inline-end: 0;
        inline-size: var(--noctua-space-3);
        block-size: var(--noctua-space-3);
        background: var(--nc-color-success);
        forced-color-adjust: none;
      }
      .${OWN_BEFORE} { position: absolute; background: var(--nc-color-danger); forced-color-adjust: none; }
    `,
  },
  {
    what: "a list that scrolls itself, scrolled, with a border of the page's",
    sheet: (root) => `
      ${root} > .nd-option-list-items {
        max-block-size: var(--noctua-space-24);
        overflow: auto;
        border: var(--noctua-border-strong) solid var(--nc-color-border);
      }
    `,
  },
];

/**
 * Gives the list what `one` of `UNASKED_PAGE` says, and returns a way to take
 * it off again. Every element of the list and the page's own boxes is named
 * for the comparison, so what a pointer hits is told apart by name.
 */
async function givePage(page, list, root, one, ask) {
  const sheet = one.sheet ? await page.addStyleTag({ content: one.sheet(root) }) : null;
  await list.evaluate(
    (el, [boxes, before, badge, asks]) => {
      const holder = el.closest(".nd-option-list");
      if (asks) holder.setAttribute("data-nd-ring", "over");
      else holder.removeAttribute("data-nd-ring");
      if (boxes) {
        const own = document.createElement("div");
        own.className = before;
        holder.before(own);
        const mark = document.createElement("span");
        mark.className = badge;
        el.querySelector(".nd-option-item").append(mark);
      }
      [holder, ...holder.querySelectorAll("*")].forEach((one, index) => one.setAttribute("data-ab", `list ${index}`));
      const own = document.querySelector(`.${before}`);
      if (own) own.setAttribute("data-ab", "the page's box");
    },
    [Boolean(one.boxes), OWN_BEFORE, OWN_BADGE, ask],
  );
  return async () => {
    await list.evaluate(
      (el, [before, badge]) => {
        const holder = el.closest(".nd-option-list");
        document.querySelector(`.${before}`)?.remove();
        holder.querySelector(`.${badge}`)?.remove();
        for (const one of document.querySelectorAll("[data-ab]")) one.removeAttribute("data-ab");
        el.scrollTop = 0;
        el.scrollLeft = 0;
      },
      [OWN_BEFORE, OWN_BADGE],
    );
    if (sheet) await sheet.evaluate((tag) => tag.remove());
  };
}

/**
 * Places the page's box before the list over its start, from its top to a
 * third of its height and a third of its width, and reads what the page draws
 * and hits there: the boxes of the list's root, its listbox, every option and
 * group, the page's box and its badge, and what the badge is placed against;
 * where each of them stands in paint (its place, z-index and isolation, and
 * the listbox's `::after`); and what a pointer hits at each point of a grid
 * over the clip, at the middle of the page's box and of the badge.
 */
async function readUnasked(list, clip) {
  return list.evaluate(
    (el, [before, badge, area]) => {
      const holder = el.closest(".nd-option-list");
      const box = el.getBoundingClientRect();
      const own = document.querySelector(`.${before}`);
      if (own) {
        own.style.left = "0";
        own.style.top = "0";
        const origin = own.getBoundingClientRect();
        const rtl = getComputedStyle(el).direction === "rtl";
        const wide = box.width / 3;
        own.style.left = `${(rtl ? box.right - wide : box.left) - origin.left}px`;
        own.style.top = `${box.top - origin.top}px`;
        own.style.width = `${wide}px`;
        own.style.height = `${box.height / 3}px`;
      }
      const rect = (one) => {
        const r = one.getBoundingClientRect();
        return [r.left, r.top, r.width, r.height].map((length) => Math.round(length * 1000) / 1000);
      };
      const named = (one) => one?.closest?.("[data-ab]")?.getAttribute("data-ab") ?? one?.tagName ?? "nothing";
      const parts = [holder, ...holder.querySelectorAll("*"), ...(own ? [own] : [])];
      const mark = holder.querySelector(`.${badge}`);
      const points = [];
      for (let i = 0; i < 9; i += 1) {
        for (let j = 0; j < 7; j += 1) {
          points.push([area.x + ((i + 0.5) * area.width) / 9, area.y + ((j + 0.5) * area.height) / 7]);
        }
      }
      for (const one of [own, mark]) {
        if (!one) continue;
        const r = one.getBoundingClientRect();
        points.push([(r.left + r.right) / 2, (r.top + r.bottom) / 2]);
      }
      const after = getComputedStyle(el, "::after");
      return {
        boxes: Object.fromEntries(parts.map((one) => [named(one), rect(one)])),
        against: mark ? named(mark.offsetParent) : null,
        paint: Object.fromEntries(
          parts.map((one) => {
            const style = getComputedStyle(one);
            return [named(one), [style.position, style.zIndex, style.isolation, style.transform].join(" ")];
          }),
        ),
        after: [after.content, after.position, after.display, after.outlineStyle, after.outlineWidth].join(" "),
        hits: points.map(([x, y]) => `${Math.round(x)},${Math.round(y)}: ${named(document.elementFromPoint(x, y))}`),
      };
    },
    [OWN_BEFORE, OWN_BADGE, clip],
  );
}

// A LIST THAT DOES NOT ASK FOR ITS RING OVER WHAT IT HOLDS IS DRAWN BY 0.4.1'S
// RULES. Drawing the ring over what the list holds placed the focused list in
// columns, which changed what 0.4.1 drew around it: a box of the page's placed
// before it with no z-index was drawn under it and lost its clicks to it, a
// badge on an option was placed against it and moved, its own `::after` was
// taken for the box and left the flow, and a list that scrolls itself, or has
// a border of the page's, drew the ring where it stood. And laying a refused
// option under the ring changed the same in rows. A patch release draws
// 0.4.1's markup as 0.4.1 drew it, so both are asked for with `ring`, and a
// list that does not ask is drawn by 0.4.1's rules.
//
// SO THE SITE'S SHEET IS HELD TO 0.4.1'S, on the same page and the same
// markup: a list is read with the sheet the site serves, and again with each
// band of `tests/browser/option-list-0.4.1.css` put in place of the band of
// the same name, and the picture of the list and what is around it, pixel for
// pixel, what a pointer hits over it, every box of the list and of the page's
// boxes, what the badge is placed against, and the place, z-index, isolation
// and transform of every part of the list and its listbox's `::after` are the
// same. With the list's options at its edges marked by the keyboard, a second
// seat and the pointer, refused where the list holds refused options, with the
// keyboard's focus and a seat's, in both directions, in light, dark and forced
// colours, at a zoom of 1 and of 1.5 said, with each case of `UNASKED_PAGE`.
// And a list in rows that asks and holds no refused option is drawn so too.
//
// AND NO OTHER BAND REACHES THE LIST, or one that changed since 0.4.1 would
// be in both sheets and in neither comparison: a rule of every other band,
// its pseudo-element taken off, matches nothing the list holds, with the
// focus and its options marked. A band that comes to reach it is copied from
// 0.4.1's sheet into `tests/browser/option-list-0.4.1.css`.
//
// AND THE COMPARISON SEES WHAT ASKING CHANGES: the same lists, asking, are
// read with the site's sheet, and each but the list in rows that holds no
// refused option is drawn otherwise than 0.4.1 drew it in some case; in
// columns the box placed before the list is drawn under it and loses its
// clicks to it, and the badge is placed against the listbox.
for (const mode of COLUMN_MODES) {
  for (const zoom of COLUMN_ZOOMS) {
    test(`a list that does not ask for its ring over what it holds is drawn by 0.4.1's rules, in ${mode}, at a zoom of ${zoom}`, async ({
      browser,
    }) => {
      test.setTimeout(240_000);
      const { served, named, released: as041 } = servedAndReleased(V041);
      for (const name of V041.keys()) {
        expect(
          named.map(([one]) => one),
          `the site's sheet has no band from ${name}`,
        ).toContain(name);
      }
      expect(as041, "0.4.1's bands are the sheet the site serves, so this asks nothing").not.toBe(served);
      const others = named.filter(([name]) => !V041.has(name)).map(([name, text]) => [name, text]);
      for (const dir of ["ltr", "rtl"]) {
        const { context, page } = await columnsAt(browser, { mode, zoom, dir });
        // Which options each list's markup refuses, put back before each read.
        await page.evaluate((roots) => {
          window.__ndRefusedAtFirst = roots.map((root) =>
            [...document.querySelectorAll(`${root} .nd-option-item`)].map((one) => one.getAttribute("aria-disabled")),
          );
        }, UNASKED.map((one) => one.root));
        let asked = 0;
        await page.route(
          (address) => address.searchParams.has(AS_IN_041),
          (route) => {
            asked += 1;
            return route.fulfill({ status: 200, contentType: "text/css", body: as041 });
          },
        );
        /** Links the sheet with 0.4.1's bands, or the site's own, and waits for it. */
        const link = (as) =>
          page.evaluate(
            ([on, query]) => {
              const sheet = [...document.querySelectorAll('link[rel="stylesheet"]')].find((one) =>
                new URL(one.href).pathname.endsWith("/components.css"),
              );
              if (!sheet) throw new Error("the page links no components.css");
              const to = new URL(sheet.href);
              if (on) to.searchParams.set(query, "");
              else to.searchParams.delete(query);
              if (to.href === sheet.href) return null;
              return new Promise((done, fail) => {
                sheet.addEventListener("load", () => requestAnimationFrame(() => requestAnimationFrame(done)), { once: true });
                sheet.addEventListener("error", () => fail(new Error(`${to.href} did not load`)), { once: true });
                sheet.href = to.href;
              });
            },
            [as, AS_IN_041],
          );
        const reads = { served: new Map(), asked: new Map(), released: new Map() };
        const reached = new Set();
        let matched = 0;
        for (const pass of ["served", "asked", "released"]) {
          await link(pass === "released");
          for (const one of UNASKED) {
            const list = page.locator(`${one.root}[data-nd-enhanced] > .nd-option-list-items`);
            await expect(list, `${one.name}: the list`).toHaveCount(1);
            const asks = one.ask || pass === "asked";
            for (const it of UNASKED_PAGE) {
              const takeOff = await givePage(page, list, one.root, it, asks);
              for (const via of ["keyboard", "seat"]) {
                const where = `${one.name}, ${it.what}, ${dir}, with the ${via}'s focus`;
                await page.evaluate(() => document.activeElement?.blur());
                await list.evaluate((el, attribute) => el.removeAttribute(attribute), FOCUS);
                await list.evaluate((el, index) => {
                  const atFirst = window.__ndRefusedAtFirst[index];
                  [...el.querySelectorAll(".nd-option-item")].forEach((option, at) => {
                    if (atFirst[at] === null) option.removeAttribute("aria-disabled");
                    else option.setAttribute("aria-disabled", atFirst[at]);
                  });
                }, UNASKED.indexOf(one));
                await focusColumns(page, list, via);
                const marked = await (one.refuse ? markRefused(list) : markColumns(list)).catch((error) => {
                  throw new Error(`${pass}, ${where}: ${error.message}`);
                });
                const clip = {
                  x: marked.clip.x - 8,
                  y: marked.clip.y - 8,
                  width: marked.clip.width + 16,
                  height: marked.clip.height + 16,
                };
                const read = await readUnasked(list, clip);
                read.shot = await page.screenshot({ clip });
                reads[pass].set(where, read);
                if (pass === "served" && !it.sheet) {
                  // WHAT ELSE REACHES THE LIST, marked and with the focus.
                  const seen = await list.evaluate((el, bands) => {
                    const holder = el.closest(".nd-option-list");
                    const parts = [holder, ...holder.querySelectorAll("*")];
                    const found = [];
                    let asked = 0;
                    for (const [band, text] of bands) {
                      const sheet = new CSSStyleSheet();
                      sheet.replaceSync(text);
                      const walk = (rules) => {
                        for (const rule of rules) {
                          if (rule.selectorText !== undefined) {
                            const selector = rule.selectorText.replace(/::[\w-]+(?:\([^()]*\))?/g, "");
                            if (selector.trim() !== "") {
                              asked += 1;
                              for (const part of parts) {
                                let hit = false;
                                try {
                                  hit = part.matches(selector);
                                } catch {
                                  found.push(`${band}: \`${selector}\` cannot be asked`);
                                }
                                if (hit) found.push(`${band}: \`${selector}\` reaches ${part.getAttribute("class") || part.tagName}`);
                              }
                            }
                          }
                          if (rule.cssRules) walk(rule.cssRules);
                        }
                      };
                      walk(sheet.cssRules);
                    }
                    return { found: [...new Set(found)], asked };
                  }, others);
                  for (const one of seen.found) reached.add(`${where}: ${one}`);
                  matched += seen.asked;
                }
              }
              await takeOff();
            }
          }
        }
        await link(false);
        expect([...reached].slice(0, 20), `a band not in option-list-0.4.1.css reaches a list (${reached.size})`).toEqual([]);
        expect(matched, "no rule of another band was asked").toBeGreaterThan(1000);
        expect(asked, "the sheet with 0.4.1's bands was not loaded").toBe(1);

        /** What two reads of one list differ in, but its picture. */
        const differences = (one, two) =>
          ["boxes", "against", "paint", "after", "hits"].filter((key) => JSON.stringify(one[key]) !== JSON.stringify(two[key]));
        for (const [where, now] of reads.served) {
          const then = reads.released.get(where);
          const at = `${mode}, at ${zoom}, ${where}`;
          for (const key of differences(now, then)) {
            expect(now[key], `${at}: its ${key}, as 0.4.1's rules draw it`).toEqual(then[key]);
          }
          expect(await differing(page, now.shot, then.shot), `${at}: the pixels that differ from 0.4.1's`).toBe(0);
        }
        // AND ASKING IS SEEN.
        for (const one of UNASKED.filter((list) => !list.ask)) {
          let seen = 0;
          for (const [where, now] of reads.asked) {
            if (!where.startsWith(`${one.name},`)) continue;
            const then = reads.released.get(where);
            if (differences(now, then).length > 0 || (await differing(page, now.shot, then.shot)) > 0) seen += 1;
          }
          expect(seen, `${mode}, at ${zoom}, ${dir}: ${one.name}, asking, is drawn as 0.4.1 drew it, so this asks nothing`).toBeGreaterThan(0);
        }
        if (mode !== "forced") {
          for (const one of UNASKED.filter((list) => !list.ask && list.root !== '[data-nd-option-list="states"]')) {
            for (const via of ["keyboard", "seat"]) {
              const where = `${one.name}, ${UNASKED_PAGE[1].what}, ${dir}, with the ${via}'s focus`;
              const now = reads.asked.get(where);
              const then = reads.released.get(where);
              expect(now.hits, `${where}: asking, the box before the list still takes its clicks, so this asks nothing`).not.toEqual(then.hits);
              expect(now.against, `${where}: asking, the badge is placed against what 0.4.1 placed it, so this asks nothing`).not.toEqual(then.against);
            }
          }
        }
        await context.close();
      }
    });
  }
}

// A PAGE'S RULE FOR WHATEVER HAS THE FOCUS STILL PLACES A REGION'S RING, as in
// 0.4.0, where a region of no component took its ring from the system's rule
// for the focus alone. The rule that draws a region's ring inside it is written
// at that weight: asked of the roles in `:is()`, it outweighed a page's own
// `:focus-visible`, linked after the system's sheets, on a list of choices and
// on a region of the page's own, which drew the page's ring outside them in
// 0.4.0 and the system's inside them after. A component's own rule for its
// region, a class and a state, as the log's and a tab panel's were in 0.4.0,
// still decides its ring over the page's rule: the log's inside it, and the
// panel's off its box.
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
    const length = await page.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.cssText = "position:absolute;display:block;inline-size:var(--noctua-space-1)";
      document.body.append(probe);
      const size = probe.getBoundingClientRect().width;
      probe.remove();
      return size;
    });
    const own = await offset();
    if (one.page) {
      expect(own, `${one.name}: its ring is not drawn inside it, so this asks nothing`).toBeCloseTo(-width, 1);
    } else {
      expect(Math.abs(own - length), `${one.name}: its ring stands where the page's rule puts it, so this asks nothing`).toBeGreaterThan(1);
    }
    await page.addStyleTag({ content: rule });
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
      expect(placed, `${one.name}: a page's rule for whatever has the focus outweighs its own`).toBeCloseTo(own, 1);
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
 * A tab's panel a page writes itself: `role="tabpanel"` on a stop of its own,
 * with no class of the system's, holding a fill placed at its edges and words
 * after it.
 */
async function ownPanel(page) {
  await page.evaluate(() => {
    const panel = document.createElement("div");
    panel.id = "nd-probe-own-panel";
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-label", "Probe");
    panel.tabIndex = 0;
    const fill = document.createElement("div");
    fill.style.cssText = "position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
    const words = document.createElement("p");
    words.style.margin = "0";
    words.textContent = "Words in a page's own panel, from its start to its end. ".repeat(8);
    panel.append(fill, words);
    document.querySelector(".nd-main").prepend(panel);
  });
}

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
// laid over them, or dimmed by an opacity. A tab's panel holds what a page puts
// in it, and inside it the ring was gone beside a block of code or a table's
// header that sticks, taken to its edges: no script can read whole which boxes
// an engine paints over an outline, so none reads a panel for its ring.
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
  // A TAB'S PANEL, still, holding a block of code or a table whose header
  // sticks at its edges, and scrolled to its end, where a ring drawn as a box
  // over what it holds had scrolled away. And a page's own, which the region's
  // rule would mark inside, under the fill at its edge.
  { name: "a panel of tabs", path: PAGE.tabs, selector: ".nd-tab-panel[role='tabpanel']:not([hidden])" },
  {
    name: "a panel of tabs holding a block of code",
    path: PAGE.codeBlock,
    selector: "#nd-probe-panel",
    setup: (page) => panelOf(page, CODE),
    along: middleOf(".nd-codeblock"),
  },
  {
    name: "a panel of tabs holding a table whose header sticks",
    path: PAGE.tables,
    selector: "#nd-probe-panel",
    width: 1280, // allow-literal: a window wide enough for a table to be drawn as one
    setup: (page) => panelOf(page, '.nd-table-frame:has(.nd-table[data-nd-sticky-header="true"])'),
    along: middleOf("thead .nd-table-header-cell"),
  },
  {
    name: "a panel of tabs that scrolls, scrolled to its end",
    path: PAGE.tabs,
    selector: ".nd-tab-panel[role='tabpanel']:not([hidden])",
    setup: scrolled,
  },
  {
    name: "a page's own panel of tabs",
    path: PAGE.intro,
    selector: "#nd-probe-own-panel",
    setup: ownPanel,
    along: middleOf("div"),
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
