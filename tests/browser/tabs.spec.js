// The strip, its tabs and its panels.
//
// WHAT THIS FILE IS ACTUALLY ASKING. Two claims, and both are invisible when
// broken:
//
// 1. **Nothing claims a role it cannot honour.** With the script blocked there
//    is no `role="tablist"`, no `role="tab"` and no `role="tabpanel"`, every
//    panel is on the page, and each tab is a link down to the one it names.
//    A strip that shipped the roles and could not hide a panel would look
//    exactly the same and lie to every screen reader that read it.
// 2. **Manual activation does not choose.** An arrow key that shows a panel
//    under `manual` looks like a working tab strip and is the one behaviour
//    that prop exists to change.
//
// The walk itself is `stops()` and `roving()` in `shell.js`, the same pair a
// toolbar and a radio group use, so a regression here is a regression there.

import { expect, test } from "@playwright/test";

import { PAGE, url, showParts } from "./pages.js";

/** The page, enhanced, and the first strip on it. */
async function strip(page, selector = "[data-nd-tabs]") {
  await page.goto(url(PAGE.tabs));
  await showParts(page);
  const set = page.locator(selector).first();
  await expect(set).toHaveAttribute("role", "tablist");
  return set;
}

test("with no script every panel is on the page and no role is claimed", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url(PAGE.tabs));

  const shape = await page.evaluate(() => {
    const strips = [...document.querySelectorAll("[data-nd-tabs]")];
    const panels = [...document.querySelectorAll(".nd-tab-panel")];
    return {
      strips: strips.length,
      roles: strips.map((el) => el.getAttribute("role")).filter(Boolean).length,
      tabRoles: [...document.querySelectorAll(".nd-tab")]
        .map((el) => el.getAttribute("role"))
        .filter(Boolean).length,
      panels: panels.length,
      hidden: panels.filter((el) => el.hidden).length,
      // The strip is a table of contents: every tab points at a panel that
      // really is on the page.
      dangling: [...document.querySelectorAll(".nd-tab[href]")].filter(
        (el) => !document.querySelector(el.getAttribute("href")),
      ).length,
    };
  });
  await context.close();

  expect(shape.strips).toBeGreaterThan(0);
  expect(shape.roles, "a role nothing can honour").toBe(0);
  expect(shape.tabRoles, "a tab that cannot show a panel").toBe(0);
  expect(shape.panels).toBeGreaterThan(0);
  expect(shape.hidden, "a panel hidden behind a control that cannot work").toBe(0);
  expect(shape.dangling, "a tab pointing at nothing").toBe(0);
});

test("with a script the roles and the wiring are complete both ways", async ({ page }) => {
  const set = await strip(page);
  const wired = await set.evaluate((el) => {
    const tabs = [...el.querySelectorAll('[role="tab"]')];
    return tabs.map((tab) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      return {
        selected: tab.getAttribute("aria-selected"),
        panelRole: panel?.getAttribute("role"),
        // Both ways round: the tab controls the panel and the panel is named
        // by the tab.
        back: panel?.getAttribute("aria-labelledby") === tab.id,
        hidden: panel?.hidden,
      };
    });
  });
  expect(wired.length).toBeGreaterThan(1);
  expect(wired.every((one) => one.panelRole === "tabpanel")).toBe(true);
  expect(wired.every((one) => one.back), "a panel not named by its tab").toBe(true);
  // Exactly one shown, and it is the one that says so.
  expect(wired.filter((one) => one.selected === "true")).toHaveLength(1);
  expect(wired.filter((one) => one.hidden === false)).toHaveLength(1);
});

test("the strip is one tab stop, not one per tab", async ({ page }) => {
  const set = await strip(page);
  const stops = await set.evaluate(
    (el) => [...el.querySelectorAll('[role="tab"]')].filter((tab) => tab.tabIndex === 0).length,
  );
  expect(stops, "a strip of six tabs is not six tab stops").toBe(1);
});

test("an arrow key moves and, by default, shows the panel it moved to", async ({ page }) => {
  const set = await strip(page, '[data-nd-tabs][data-nd-activation="automatic"]');
  const tabs = set.locator('[role="tab"]');
  await tabs.nth(0).focus();
  await page.keyboard.press("ArrowRight");

  const after = await set.evaluate((el) => {
    const all = [...el.querySelectorAll('[role="tab"]')];
    return {
      focused: all.indexOf(document.activeElement),
      chosen: all.findIndex((tab) => tab.getAttribute("aria-selected") === "true"),
    };
  });
  expect(after.focused).toBe(1);
  expect(after.chosen, "automatic activation follows the focus").toBe(1);
});

test("manual activation moves the focus and waits to be told", async ({ page }) => {
  const set = await strip(page, '[data-nd-tabs][data-nd-activation="manual"]');
  const tabs = set.locator('[role="tab"]');
  await tabs.nth(0).focus();
  await page.keyboard.press("ArrowRight");

  const moved = await set.evaluate((el) => {
    const all = [...el.querySelectorAll('[role="tab"]')];
    return {
      focused: all.indexOf(document.activeElement),
      chosen: all.findIndex((tab) => tab.getAttribute("aria-selected") === "true"),
    };
  });
  // THE ONE PLACE A TAB DIFFERS FROM A RADIO. The focus moved and the panel
  // did not, which is the whole of `manual`.
  expect(moved.focused).toBe(1);
  expect(moved.chosen).toBe(0);

  await page.keyboard.press("Enter");
  const told = await set.evaluate((el) =>
    [...el.querySelectorAll('[role="tab"]')].findIndex(
      (tab) => tab.getAttribute("aria-selected") === "true",
    ),
  );
  expect(told).toBe(1);
});

test("Home and End reach the ends of the strip", async ({ page }) => {
  const set = await strip(page, '[data-nd-tabs][data-nd-activation="automatic"]');
  const tabs = set.locator('[role="tab"]');
  const count = await tabs.count();
  await tabs.nth(0).focus();
  await page.keyboard.press("End");
  expect(
    await set.evaluate((el) => [...el.querySelectorAll('[role="tab"]')].indexOf(document.activeElement)),
  ).toBe(count - 1);
  await page.keyboard.press("Home");
  expect(
    await set.evaluate((el) => [...el.querySelectorAll('[role="tab"]')].indexOf(document.activeElement)),
  ).toBe(0);
});

test("a vertical strip is walked with the other pair of arrows", async ({ page }) => {
  const set = await strip(page, '[data-nd-tabs][aria-orientation="vertical"]');
  const tabs = set.locator('[role="tab"]');
  await tabs.nth(0).focus();
  // A horizontal bar that answered Up and Down would swallow the keys a reader
  // scrolls with, and a vertical one that answered Left and Right would be
  // unreachable by the keys pointing along it.
  await page.keyboard.press("ArrowRight");
  expect(
    await set.evaluate((el) => [...el.querySelectorAll('[role="tab"]')].indexOf(document.activeElement)),
  ).toBe(0);
  await page.keyboard.press("ArrowDown");
  expect(
    await set.evaluate((el) => [...el.querySelectorAll('[role="tab"]')].indexOf(document.activeElement)),
  ).toBe(1);
});

test("a refused tab keeps its place and shows nothing", async ({ page }) => {
  const set = await strip(page, '[data-nd-tabs]:has(.nd-tab[aria-disabled="true"])');
  const refused = set.locator('.nd-tab[aria-disabled="true"]').first();
  await expect(refused).toBeVisible();
  // It stays in the strip and in the walk: a tab a reader cannot find is a
  // panel they conclude does not exist.
  expect(await refused.getAttribute("role")).toBe("tab");
  // NOT VACUOUS. Both of these are written by the script. A comparison below
  // is then a statement about a state that exists, rather than about two
  // absent attributes. The check before this one passed on a page where
  // nothing had run at all.
  expect(await refused.getAttribute("aria-selected"), "the script wrote no state").toBe("false");
  const panel = page.locator(`#${await refused.getAttribute("aria-controls")}`);
  await expect(panel, "a refused tab points at no panel").toBeAttached();
  await expect(panel).toBeHidden();

  /** Where it sits in the strip, and how long the strip is. */
  const place = () =>
    set.evaluate((el) => {
      const tabs = [...el.querySelectorAll(".nd-tab")];
      const at = tabs.findIndex((tab) => tab.getAttribute("aria-disabled") === "true");
      return `${at} of ${tabs.length}`;
    });
  const before = await place();

  // `force`, because Playwright reads `aria-disabled` as unactionable, which
  // is the point of the attribute rather than a reason to skip the press.
  await refused.click({ force: true });
  expect(await place(), "a refused tab moved or left the strip").toBe(before);
  expect(await refused.getAttribute("aria-selected"), "a refused tab chose itself").toBe("false");
  await expect(panel, "a refused tab showed its panel").toBeHidden();
});

test("the chosen tab is marked by more than a colour", async ({ page }) => {
  const set = await strip(page);
  const marked = await set.evaluate((el) => {
    const tabs = [...el.querySelectorAll('[role="tab"]')];
    const on = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
    const off = tabs.find((tab) => tab.getAttribute("aria-selected") !== "true");
    if (!on || !off) return null;
    const read = (node) => {
      const style = getComputedStyle(node);
      return {
        weight: Number.parseFloat(style.fontWeight),
        edge: style.borderBottomColor,
        edgeWidth: Number.parseFloat(style.borderBottomWidth),
        inline: style.borderInlineEndColor,
        inlineWidth: Number.parseFloat(style.borderInlineEndWidth),
      };
    };
    return { on: read(on), off: read(off) };
  });
  expect(marked, "the strip has no chosen tab, or nothing to compare it with").not.toBeNull();

  // THE SIGNAL THAT IS NOT A COLOUR, per `NOCTUA.md §8.8.6`, and the one the
  // check before this one measured and then never asserted. The chosen tab is
  // heavier than the rest, so a reader who cannot tell two hues apart still
  // knows which tab they are on.
  expect(marked.on.weight, "the chosen tab is no heavier than the rest").toBeGreaterThan(
    marked.off.weight,
  );
  // And the mark under it is a rule with real thickness. A rule of no width
  // leaves the colour doing all of the work again, which is the defect this
  // title names.
  const rule = Math.max(marked.on.edgeWidth, marked.on.inlineWidth);
  expect(rule, "the mark under the chosen tab has no thickness").toBeGreaterThan(0);
  // The colour is the second signal rather than the only one.
  expect(marked.on.edge === marked.off.edge && marked.on.inline === marked.off.inline).toBe(false);
});

test("the script says whether a panel scrolls, before its ring is drawn", async ({ page }) => {
  // A PANEL THAT SCROLLS KEEPS THE OUTLINE (`otp-field.css`). A ring drawn as
  // a box over what a panel holds is placed against what the panel scrolls,
  // and scrolls away with it, so the stylesheet draws one only on a panel the
  // script has read as still, `data-nd-scrolls="false"`. A page can make a
  // panel scroll at any time, so it is read when the panel is shown, when the
  // keyboard or a seat gives it the focus, and when it scrolls, which a panel
  // made to scroll while it has the focus does before anything moves.
  const set = await strip(page);
  const id = await set.locator('[role="tab"][aria-selected="true"]').getAttribute("aria-controls");
  const panel = page.locator(`#${id}`);
  await expect(panel, "a still panel shown").toHaveAttribute("data-nd-scrolls", "false");

  await panel.evaluate((one) => {
    one.style.blockSize = "var(--noctua-space-16)";
    one.style.overflow = "auto";
  });
  await expect(panel, "the panel was read before anything asked, so this asks nothing").toHaveAttribute(
    "data-nd-scrolls",
    "false",
  );
  await panel.focus();
  await expect(panel, "a panel that scrolls, given the keyboard's focus").toHaveAttribute("data-nd-scrolls", "true");

  await panel.evaluate((one) => {
    one.blur();
    one.style.overflow = "";
    one.setAttribute("data-nd-seat-focus", "2");
  });
  await expect(panel, "a still panel, given a seat's focus").toHaveAttribute("data-nd-scrolls", "false");

  await panel.evaluate((one) => {
    one.style.overflow = "auto";
    const words = document.createElement("p");
    words.textContent = "Words that run on past the panel's height. ".repeat(24);
    one.append(words);
  });
  await expect(panel, "the panel was read before it scrolled, so this asks nothing").toHaveAttribute(
    "data-nd-scrolls",
    "false",
  );
  await panel.evaluate((one) => {
    one.scrollTop = one.scrollHeight;
  });
  await expect(panel, "a panel made to scroll while it has the focus, once it scrolls").toHaveAttribute(
    "data-nd-scrolls",
    "true",
  );

  // Taken back off, the strip leaves nothing of it behind.
  await page.evaluate(async () => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    const { releaseTabs } = await import(new URL("tabs.js", tag.src).href);
    releaseTabs(document);
  });
  await expect(panel, "a released panel still says whether it scrolls").not.toHaveAttribute("data-nd-scrolls");
});

test("the script says how far out over a panel's border its ring stands", async ({ page }) => {
  // THE BOX THAT DRAWS A STILL PANEL'S RING IS PLACED AGAINST IT, which stands
  // it inside the panel's border, where the panel's outline is not drawn: on a
  // panel a page had bordered it drew a second ring beside the first. So the
  // script writes how far out the box stands, each side's border width, as it
  // reads whether the panel scrolls, and nothing on a panel with no border.
  const set = await strip(page);
  const id = await set.locator('[role="tab"][aria-selected="true"]').getAttribute("aria-controls");
  const panel = page.locator(`#${id}`);
  const inset = () => panel.evaluate((one) => one.style.getPropertyValue("--nd-tab-panel-ring-inset"));
  expect(await inset(), "a panel with no border shown").toBe("");

  // A border of a different width on each side, so the sides cannot change places.
  const widths = await panel.evaluate((one) => {
    one.style.borderStyle = "solid";
    one.style.borderWidth =
      "var(--noctua-border-hairline) var(--noctua-border-strong) var(--noctua-space-1) var(--noctua-space-2)";
    const style = getComputedStyle(one);
    return ["Top", "Right", "Bottom", "Left"].map((side) => Number.parseFloat(style[`border${side}Width`]));
  });
  expect(new Set(widths).size, "two sides of the border are as wide, so this asks nothing").toBe(4);
  expect(await inset(), "the panel was read before it had a border, so this asks nothing").toBe("");
  await panel.focus();
  await expect
    .poll(inset, "a panel with a border, given the keyboard's focus")
    .toBe(widths.map((width) => `${-width}px`).join(" "));

  await panel.evaluate((one) => {
    one.blur();
    one.style.borderStyle = "";
    one.setAttribute("data-nd-seat-focus", "2");
  });
  await expect.poll(inset, "a panel whose border is gone, given a seat's focus").toBe("");

  await panel.evaluate((one) => {
    one.removeAttribute("data-nd-seat-focus");
    one.style.borderStyle = "solid";
  });
  await panel.focus();
  await expect.poll(inset, "the panel was not read with its border back, so this asks nothing").not.toBe("");
  // Taken back off, the strip leaves nothing of it behind.
  await page.evaluate(async () => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    const { releaseTabs } = await import(new URL("tabs.js", tag.src).href);
    releaseTabs(document);
  });
  expect(await inset(), "a released panel still says how far out its ring stands").toBe("");
});

test("the script says whether what a still panel holds covers its ring, and whether the page left it in the flow", async ({
  page,
}) => {
  // THE BOX THAT DRAWS A STILL PANEL'S RING OVER WHAT IT HOLDS IS PLACED
  // AGAINST IT, and a placed panel is painted with the placed boxes: placed
  // whenever it had the focus, a panel scrolled under a header of the page's
  // own with no z-index was drawn over the header and took its clicks. So as the
  // keyboard or a seat gives a still panel the focus, the script writes whether
  // a box the panel holds is painted over the band its ring is drawn in,
  // `data-nd-covered`, which the stylesheet draws the box on alone, and
  // `"false"` where nothing covers it, where the outline is drawn inside the
  // panel. Where placing the panel would move a box it holds that shows, or at
  // a box with a tree of its own, the reading stops there and the attribute is
  // taken off: inside the panel, a box covering its edge hid the ring there, so
  // it keeps 0.4.0's ring, off its box. And `data-nd-in-flow` where the page
  // left the panel in the flow, the one panel the stylesheet places.
  const set = await strip(page);
  const tab = set.locator('[role="tab"][aria-selected="true"]');
  const id = await tab.getAttribute("aria-controls");
  const panel = page.locator(`#${id}`);
  await expect(panel, "a panel shown, with no focus").not.toHaveAttribute("data-nd-covered");
  await expect(panel, "a panel shown, with no focus").not.toHaveAttribute("data-nd-in-flow");
  const focus = async (via) => {
    await panel.evaluate((one) => {
      one.blur();
      one.removeAttribute("data-nd-seat-focus");
    });
    if (via === "keyboard") {
      await tab.focus();
      await page.keyboard.press("Tab");
      await expect(panel, "the keyboard does not reach the panel, so this asks nothing").toBeFocused();
    } else {
      await panel.evaluate((one) => one.setAttribute("data-nd-seat-focus", "2"));
    }
  };
  // Words after what the panel holds, so the panel is as wide as a line of
  // them and a block it holds runs across it.
  // A template marked `data-nd-probe-root` is made the shadow root of the box
  // that holds it, as a page's own element makes one.
  const holding = (html) =>
    panel.evaluate((one, markup) => {
      one.innerHTML = `${markup}<p>Words in a panel, from its start to its end, after what it holds.</p>`;
      for (const template of one.querySelectorAll("template[data-nd-probe-root]")) {
        template.parentElement.attachShadow({ mode: "open" }).append(template.content.cloneNode(true));
      }
    }, html);
  const position = () => panel.evaluate((one) => getComputedStyle(one).position);

  const fill = "block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)";
  const placedFill = `<div style="position:relative;${fill}"></div>`;
  const cases = [
    { name: "words alone", html: "<p>Words in a panel, from its start to its end.</p>", covered: false },
    { name: "a fill in the flow, which its ring is drawn over", html: `<div style="${fill}"></div>`, covered: false },
    { name: "a placed fill at its edge", html: placedFill, covered: true },
    {
      name: "a fill that sticks",
      html: `<div style="position:sticky;inset-block-start:0;${fill}"></div>`,
      covered: true,
    },
    { name: "a fill a transform lifts", html: `<div style="transform:translateX(0);${fill}"></div>`, covered: true },
    { name: "a fill an opacity lifts", html: `<div style="opacity:0.99;${fill}"></div>`, covered: true },
    // EVERY OTHER PROPERTY THAT LIFTS A BOX OVER THE OUTLINE OF ONE THAT HOLDS
    // IT, one each: a box any of them lifts, at the panel's edge, hid the ring
    // there, and a reading that missed one drew no box over it.
    ...[
      ["a translate", "translate:0 0"],
      ["a rotate", "rotate:0deg"],
      ["a scale", "scale:1"],
      ["a filter", "filter:drop-shadow(0 var(--noctua-space-1) var(--noctua-space-1) var(--nc-color-border))"],
      ["a backdrop filter", "backdrop-filter:blur(var(--noctua-space-1))"], // allow-literal: a fill the property lifts, read by the script, not a glass of its own
      ["a clip path", "clip-path:inset(0)"],
      ["a mask", "mask-image:linear-gradient(var(--nc-color-fg), var(--nc-color-fg))"],
      ["a perspective", "perspective:var(--noctua-space-64)"],
      ["a blend mode", "mix-blend-mode:multiply"],
      ["an isolation", "isolation:isolate"],
      ["a containment of its paint", "contain:paint"],
      ["a promise to change its opacity", "will-change:opacity"],
      // AND EVERY ONE THE SCRIPT ONCE MISSED, read as `"false"`: the outline
      // was drawn inside the panel, under the fill, where 0.4.0 drew it off
      // the box, whole.
      ["a content visibility", "content-visibility:auto"],
      ["a content visibility that skips what it holds", "content-visibility:hidden"],
      ["a three-dimensional context", "transform-style:preserve-3d"],
      ["a back face hidden", "backface-visibility:hidden"],
      ["a name for a view transition", "view-transition-name:nd-probe"],
      ["a reflection", "-webkit-box-reflect:below"],
      ["a mask's border", "-webkit-mask-box-image:linear-gradient(var(--nc-color-fg), var(--nc-color-fg))"],
      ["an offset path", "offset-path:ray(0deg);offset-rotate:0deg"],
      ["a promise to change its containment", "will-change:contain"],
      ["a promise to change its path", "will-change:offset-path"],
      ["a promise to change its name for a view transition", "will-change:view-transition-name"],
      ["a promise to change its reflection", "will-change:-webkit-box-reflect"],
      ["a promise in capitals", "will-change:TRANSFORM"],
      ["a promise among others", "will-change:scroll-position, opacity"],
    ].map(([what, style]) => ({ name: `a fill ${what} lifts`, html: `<div style="${style};${fill}"></div>`, covered: true })),
    // A PROMISE IS READ WHOLE: one to change where it scrolls, or an origin,
    // lifts nothing, and read as `position` or `transform` within it the panel
    // was placed to draw a box it did not need. Nor does a box for queries.
    ...[
      ["a promise to change where it scrolls", "will-change:scroll-position"],
      ["a promise to change its origin", "will-change:transform-origin"],
      ["a promise to change its mask's place", "will-change:mask-position"],
      ["a box for queries", "container-type:inline-size"],
    ].map(([what, style]) => ({
      name: `a fill ${what} does not lift`,
      html: `<div style="${style};${fill}"></div>`,
      covered: false,
    })),
    {
      name: "a fill a z-index lifts, in a flex box",
      html: `<div style="display:flex"><div style="z-index:1;flex:1;${fill}"></div></div>`,
      covered: true,
    },
    {
      name: "a fill a z-index lifts, in a grid",
      html: `<div style="display:grid"><div style="z-index:1;${fill}"></div></div>`,
      covered: true,
    },
    {
      name: "a fill a z-index does not lift, in a block",
      html: `<div><div style="z-index:1;${fill}"></div></div>`,
      covered: false,
    },
    {
      name: "a placed fill clear of its edge",
      html: `<div style="position:relative;margin-inline:var(--noctua-space-4);${fill}"></div>`,
      covered: false,
    },
    {
      name: "a fill at its edge, held by a placed box clear of it",
      html:
        '<div style="position:relative;margin-inline:var(--noctua-space-4)">' +
        `<div style="margin-inline:calc(-1 * var(--noctua-space-4));${fill}"></div></div>`,
      covered: true,
    },
    {
      name: "a placed fill and a box placed against what holds the panel",
      html: `${placedFill}<span style="position:absolute;inset-block-start:0">Placed</span>`,
      covered: null,
    },
    {
      name: "a placed fill and a box fixed to the window",
      html: `${placedFill}<span style="position:fixed;inset-block-end:0">Fixed</span>`,
      covered: null,
    },
    {
      name: "a placed fill and a box placed inside it",
      html: `<div style="position:relative;${fill}"><span style="position:absolute;inset-block-start:0">Placed</span></div>`,
      covered: true,
    },
    {
      name: "a placed fill and a line for a screen reader alone",
      html: `${placedFill}<span class="nd-visually-hidden">Read alone</span>`,
      covered: true,
    },
    // A BOX AN ENGINE PAINTS OVER THE RING for a reason its style does not
    // give: read as `"false"`, the outline was drawn inside the panel and
    // hidden beside a video, a canvas or a box that scrolls what it holds in
    // WebKitGTK, and beside a meter or a player in Chromium. Each covers the
    // band in both engines, as a property one engine alone lifts by does.
    {
      name: "a box that scrolls what it holds",
      html: `<div style="overflow:auto;${fill}"><div style="block-size:var(--noctua-space-32)"></div></div>`,
      covered: true,
    },
    {
      name: "a box that scrolls and holds no more than it shows",
      html: `<div style="overflow:auto;${fill}"></div>`,
      covered: false,
    },
    { name: "a video", html: `<video style="display:block;inline-size:100%;${fill}"></video>`, covered: true },
    { name: "a canvas", html: `<canvas style="display:block;inline-size:100%;${fill}"></canvas>`, covered: true },
    { name: "a player", html: '<audio controls style="display:block;inline-size:100%"></audio>', covered: true },
    { name: "a meter", html: '<meter value="0.5" style="display:block;inline-size:100%"></meter>', covered: true },
    // A BOX WITH A TREE OF ITS OWN, which the script does not enter: a placed
    // box inside a shadow root hid the ring at the panel's edge in both
    // engines, and one placed against something outside the panel would move.
    // Wherever it stands, the reading stops there.
    {
      name: "a box with a shadow root",
      html: `<div><template data-nd-probe-root><div style="position:relative;${fill}"></div></template></div>`,
      covered: null,
    },
    {
      name: "a custom element",
      html: `<nd-probe-element style="display:block;${fill}"></nd-probe-element>`,
      covered: null,
    },
    {
      name: "a placed fill and a custom element clear of its edge",
      html: `${placedFill}<nd-probe-element style="display:block;margin-inline:var(--noctua-space-4)">Held</nd-probe-element>`,
      covered: null,
    },
  ];
  for (const one of cases) {
    await holding(one.html);
    for (const via of ["keyboard", "seat"]) {
      await focus(via);
      const where = `${one.name}, with the ${via}'s focus`;
      if (one.covered === null) await expect(panel, `${where}: read whole`).not.toHaveAttribute("data-nd-covered");
      else await expect(panel, where).toHaveAttribute("data-nd-covered", String(one.covered));
      if (one.covered) await expect(panel, `${where}: left in the flow`).toHaveAttribute("data-nd-in-flow", "");
      else await expect(panel, `${where}: left in the flow`).not.toHaveAttribute("data-nd-in-flow");
      expect(await position(), `${where}: placed`).toBe(one.covered ? "relative" : "static");
    }
  }

  // A PANEL THE PAGE PLACES is read where the page put it, and not placed again.
  await holding(placedFill);
  await panel.evaluate((one) => {
    one.blur();
    one.removeAttribute("data-nd-seat-focus");
    one.style.position = "sticky";
    one.style.insetBlockStart = "0";
  });
  await focus("keyboard");
  await expect(panel, "a panel the page places").toHaveAttribute("data-nd-covered", "true");
  await expect(panel, "a panel the page places is read as left in the flow").not.toHaveAttribute("data-nd-in-flow");
  expect(await position(), "a panel the page places, with the focus").toBe("sticky");

  // A PANEL MADE TO SCROLL keeps its outline, and nothing of the box is left.
  await panel.evaluate((one) => {
    one.blur();
    one.style.position = "";
    one.style.insetBlockStart = "";
  });
  await focus("keyboard");
  await expect(panel, "a still panel holding a placed fill").toHaveAttribute("data-nd-in-flow", "");
  await panel.evaluate((one) => {
    one.blur();
    one.style.blockSize = "var(--noctua-space-16)";
    one.style.overflow = "auto";
  });
  await focus("keyboard");
  await expect(panel, "a panel that scrolls").toHaveAttribute("data-nd-scrolls", "true");
  await expect(panel, "a panel that scrolls is read as covered").not.toHaveAttribute("data-nd-covered");
  await expect(panel, "a panel that scrolls is read as left in the flow").not.toHaveAttribute("data-nd-in-flow");

  // Taken back off, the strip leaves nothing of it behind.
  await panel.evaluate((one) => {
    one.blur();
    one.style.blockSize = "";
    one.style.overflow = "";
  });
  await focus("seat");
  await expect(panel, "a still panel holding a placed fill, again").toHaveAttribute("data-nd-covered", "true");
  await page.evaluate(async () => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    const { releaseTabs } = await import(new URL("tabs.js", tag.src).href);
    releaseTabs(document);
  });
  await expect(panel, "a released panel still says whether its ring is covered").not.toHaveAttribute("data-nd-covered");
  await expect(panel, "a released panel still says whether it is in the flow").not.toHaveAttribute("data-nd-in-flow");
});

test("a still panel's focus reads as much of it whatever it holds, in less than a frame", async ({ page }) => {
  // THE FOCUS IS THE KEYBOARD'S WAY INTO A PANEL, the Tab from the strip, and
  // a seat's, so what the script reads there has a ceiling. Read whole at each
  // such focus, a table of two thousand rows held the Tab for a tenth of a
  // second and one of ten thousand for half a second, where 0.4.0 read
  // nothing. So the script reads so many of the boxes a panel holds and no
  // more, and a panel holding more keeps 0.4.0's outline, off its box, and its
  // place in the flow: a box it did not read may be one that placing the panel
  // would move, or one that covers the band inside it.
  const set = await strip(page);
  const tab = set.locator('[role="tab"][aria-selected="true"]');
  const panel = page.locator(`#${await tab.getAttribute("aria-controls")}`);
  // A placed fill at its edge, which covers the ring of a panel read whole,
  // then a table of `rows` rows, or as many boxes of no size inside a box
  // placed for a screen reader alone, every one of which is read to learn
  // whether that box shows. Words after them, so the panel is as wide as a
  // line of them and the fill runs across it.
  const holding = (rows, kind) =>
    panel.evaluate(
      (one, [count, what]) => {
        one.blur();
        one.removeAttribute("data-nd-seat-focus");
        // A value the script never writes, so an answer it took off is told
        // apart from one it never gave.
        one.setAttribute("data-nd-covered", "unread");
        const row = "<tr><td>A row</td><td>Its second cell</td><td>Its third</td></tr>";
        const held =
          what === "table"
            ? `<table><tbody>${row.repeat(count)}</tbody></table>`
            : `<div class="nd-visually-hidden">${"<span></span>".repeat(count * 4)}</div>`;
        one.innerHTML =
          '<div style="position:relative;block-size:var(--noctua-space-8);background:var(--nc-color-surface-subtle)"></div>' +
          `${held}<p>Words in a panel, from its start to its end, after what it holds.</p>`;
        return one.querySelectorAll("*").length;
      },
      [rows, kind],
    );
  // One focus: how many styles were read from its arrival to the script's
  // answer, how long that took, and the answer.
  const focus = async (via) => {
    if (via === "keyboard") {
      await tab.focus();
      await panel.evaluate((one) => {
        const original = window.getComputedStyle;
        const probe = { reads: 0, took: null, covered: "unread" };
        window.ndFocusProbe = probe;
        let start = 0;
        // Before the target's listeners, and after the script's, which was
        // added to the panel first.
        const arrive = (event) => {
          if (event.target !== one) return;
          window.removeEventListener("focus", arrive, true);
          start = performance.now();
          window.getComputedStyle = function (...args) {
            probe.reads += 1;
            return original.apply(this, args);
          };
        };
        window.addEventListener("focus", arrive, true);
        one.addEventListener(
          "focus",
          () => {
            probe.took = performance.now() - start;
            window.getComputedStyle = original;
            probe.covered = one.getAttribute("data-nd-covered");
          },
          { once: true },
        );
      });
      await page.keyboard.press("Tab");
      await expect(panel, "the keyboard does not reach the panel, so this asks nothing").toBeFocused();
      return page.evaluate(() => window.ndFocusProbe);
    }
    // A seat's focus is written and never dispatched, and the script hears it
    // in the microtask after the write, before the one that follows it.
    return panel.evaluate(async (one) => {
      const original = window.getComputedStyle;
      let reads = 0;
      window.getComputedStyle = function (...args) {
        reads += 1;
        return original.apply(this, args);
      };
      const start = performance.now();
      one.setAttribute("data-nd-seat-focus", "2");
      await Promise.resolve();
      const took = performance.now() - start;
      window.getComputedStyle = original;
      return { reads, took, covered: one.getAttribute("data-nd-covered") };
    });
  };

  for (const [via, kind] of [
    ["keyboard", "table"],
    ["seat", "table"],
    ["keyboard", "hidden"],
    ["seat", "hidden"],
  ]) {
    await holding(4, kind);
    const few = await focus(via);
    expect(few.covered, `${via}, ${kind}: a placed fill at the edge of a small panel is not read, so this asks nothing`).toBe(
      "true",
    );
    const read = [];
    for (const rows of [3000, 12000]) {
      const boxes = await holding(rows, kind);
      const one = await focus(via);
      const where = `${via}, ${kind} of ${boxes} boxes`;
      expect(one.took, `${where}: the focus took more than a frame`).toBeLessThan(1000 / 60);
      expect(one.covered, `${where}: the script was not heard before the next microtask, so this asks nothing`).not.toBe(
        "unread",
      );
      expect(one.covered, `${where}: a panel holding more than is read is said to be read whole`).toBeNull();
      await expect(panel, `${where}: a panel holding more than is read is left in the flow`).not.toHaveAttribute(
        "data-nd-in-flow",
      );
      expect(await panel.evaluate((el) => getComputedStyle(el).position), `${where}: placed`).toBe("static");
      read.push(one.reads);
    }
    expect(read[1], `${via}, ${kind}: four times the boxes, and more is read at the focus`).toBe(read[0]);
  }
});
