// The list a reader walks with the keyboard.
//
// WHAT THE CASES CANNOT SAY. `spec/components/option_list.cases.toml` drives
// one list from its own focus. Left for here: the control that names a list
// and keeps the focus, the two events, a caller moving the active option,
// columns, and what the active row looks like with marked letters in it.

import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { released, servedAndReleased } from "./bands.js";
import { pageListeners, TOLD, TOLD_ONCE_LOADED } from "./faces.js";
import { OVERLAY_SCROLLBARS } from "./overlay.js";
import { OFFERED, PAGE, showParts, url } from "./pages.js";
import { contrast, differing, extremes } from "./pixels.js";

async function open(page, locale = "en") {
  await page.goto(url(PAGE.optionList, locale));
  await showParts(page);
  await expect(page.locator('[data-nd-option-list="walk"][data-nd-enhanced]')).toBeAttached();
}

const list = (page, name) => page.locator(`[data-nd-option-list="${name}"]`);
const box = (page, name) => list(page, name).locator(".nd-option-list-items");
const active = (page, name) => list(page, name).locator('.nd-option-item[data-nd-active="true"]');

/** Collects every event a list says, in order. */
async function listen(page) {
  await page.evaluate(() => {
    window.heard = [];
    for (const type of ["nd-option-active", "nd-option-choose"]) {
      document.addEventListener(type, (event) => {
        window.heard.push([type, event.detail.name, event.detail.value]);
      });
    }
  });
}

test("a control that names the list drives it, and keeps the focus", async ({ page }) => {
  await open(page);
  await listen(page);
  const input = page.locator("#example-option-list-box");
  await input.focus();
  // Nothing is active until the reader asks: the box is for typing in.
  await expect(active(page, "driven")).toHaveCount(0);

  await input.press("ArrowDown");
  await expect(active(page, "driven")).toHaveAttribute("data-nd-value", "settings");
  await input.press("ArrowDown");
  await expect(active(page, "driven")).toHaveAttribute("data-nd-value", "help");
  await expect(input).toBeFocused();

  // BOTH HOLDERS NAME THE SAME OPTION, and the name is a real id.
  const id = await active(page, "driven").getAttribute("id");
  expect(id).toBeTruthy();
  await expect(input).toHaveAttribute("aria-activedescendant", id);
  await expect(box(page, "driven")).toHaveAttribute("aria-activedescendant", id);

  await input.press("Enter");
  expect(await page.evaluate(() => window.heard)).toEqual([
    ["nd-option-active", "driven", "settings"],
    ["nd-option-active", "driven", "help"],
    ["nd-option-choose", "driven", "help"],
  ]);
});

test("in a control, Home, End, Space and letters stay the control's", async ({ page }) => {
  await open(page);
  const input = page.locator("#example-option-list-box");
  await input.focus();
  await input.pressSequentially("s h");
  await input.press("ArrowDown");
  await input.press("Home");
  // The caret moved and the list did not: the first option is still active,
  // and what was typed is all there, space included.
  await expect(active(page, "driven")).toHaveAttribute("data-nd-value", "settings");
  await expect(input).toHaveValue("s h");
  expect(await input.evaluate((el) => el.selectionStart)).toBe(0);

  // With Control the pair is the list's.
  await input.press("Control+End");
  await expect(active(page, "driven")).toHaveAttribute("data-nd-value", "sidebar");
  expect(await input.evaluate((el) => el.selectionStart)).toBe(0);
});

test("a press on a driven list chooses and leaves the focus in the control", async ({ page }) => {
  await open(page);
  await listen(page);
  const input = page.locator("#example-option-list-box");
  await input.focus();
  await list(page, "driven").locator('[data-nd-value="help"]').click();
  await expect(input).toBeFocused();
  expect(await page.evaluate(() => window.heard)).toEqual([
    ["nd-option-active", "driven", "help"],
    ["nd-option-choose", "driven", "help"],
  ]);
});

test("Enter and Space choose from the list itself, and a disabled option is not chosen", async ({
  page,
}) => {
  await open(page);
  await listen(page);
  await box(page, "states").focus();
  // The caller's own active option is where the walk starts from.
  await expect(active(page, "states")).toHaveAttribute("data-nd-value", "settings");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await page.keyboard.press("End");
  await expect(active(page, "states")).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.heard)).toEqual([
    ["nd-option-choose", "states", "settings"],
    ["nd-option-choose", "states", "settings"],
    ["nd-option-active", "states", "dev"],
  ]);
  // And Space did not scroll the page out from under the list.
  expect(await page.evaluate(() => document.activeElement.className)).toContain("nd-option-list-items");
});

test("an option a caller marks active takes the mark from the one the script moved to", async ({
  page,
}) => {
  await open(page);
  await box(page, "walk").focus();
  await page.keyboard.press("ArrowDown");
  await expect(active(page, "walk")).toHaveAttribute("data-nd-value", "help");

  // What a framework does when the state it renders from changes: one
  // attribute written on another element, and nothing taken off the first.
  await list(page, "walk")
    .locator('[data-nd-value="sidebar"]')
    .evaluate((option) => option.setAttribute("data-nd-active", "true"));
  await expect(active(page, "walk")).toHaveCount(1);
  await expect(active(page, "walk")).toHaveAttribute("data-nd-value", "sidebar");
  const id = await active(page, "walk").getAttribute("id");
  await expect(box(page, "walk")).toHaveAttribute("aria-activedescendant", id);

  // And an active option that leaves the list takes the pointer with it.
  await active(page, "walk").evaluate((option) => option.remove());
  await expect(box(page, "walk")).not.toHaveAttribute("aria-activedescendant");
});

test("an option rendered later is numbered, and never with an id already given", async ({ page }) => {
  await open(page);
  const ids = await page.evaluate(() => {
    const items = document.querySelector('[data-nd-option-list="walk"] .nd-option-list-items');
    items.firstElementChild.remove();
    const added = items.lastElementChild.cloneNode(true);
    added.removeAttribute("id");
    added.dataset.ndValue = "added";
    items.append(added);
    return new Promise((done) =>
      requestAnimationFrame(() => done([...items.children].map((one) => one.id))),
    );
  });
  expect(ids.every(Boolean), `an option has no id: ${ids}`).toBe(true);
  expect(new Set(ids).size, `two options share an id: ${ids}`).toBe(ids.length);
});

test("in columns the arrows across move to the option beside", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const columns = await list(page, "leader").evaluate((root) => {
    const lefts = [...root.querySelectorAll(".nd-option-item")].map(
      (one) => Math.round(one.getBoundingClientRect().left),
    );
    return new Set(lefts).size;
  });
  expect(columns, "the example draws one column at this width").toBeGreaterThan(1);

  await box(page, "leader").focus();
  const first = await active(page, "leader").boundingBox();
  await page.keyboard.press("ArrowRight");
  const beside = await active(page, "leader").boundingBox();
  expect(beside.x, "the Right arrow did not change column").toBeGreaterThan(first.x + 1);
  expect(Math.abs(beside.y - first.y), "the Right arrow changed row").toBeLessThan(first.height / 2);
  await page.keyboard.press("ArrowLeft");
  const back = await active(page, "leader").boundingBox();
  expect(Math.round(back.x)).toBe(Math.round(first.x));
  expect(Math.round(back.y)).toBe(Math.round(first.y));

  // Down fills a column before it starts the next, so it never moves sideways
  // until the column ends.
  await page.keyboard.press("ArrowDown");
  const under = await active(page, "leader").boundingBox();
  expect(Math.round(under.x)).toBe(Math.round(first.x));
  expect(under.y).toBeGreaterThan(first.y);
});

// THE LEADER MENU OF `NOCTUA.md §12.9`, as an interface draws it: each entry a
// key and the name of what it runs, in both languages. Its longest names are
// longer than the floor a column has, and wrapped inside it in 0.4.0. The
// site's list in columns asks to fit (`fit: true`), so every test below that
// measures it measures a list that asked.
const MENU = {
  en: [
    ["Space", "Show, focus or hide the sidebar"],
    ["S", "Open settings"],
    ["H", "Open help"],
    ["D", "Open the dev pages"],
    ["/", "Open the page's shortcuts"],
    ["W", "Open the window's actions"],
    ["Q", "Close a page"],
  ],
  "pt-BR": [
    ["Space", "Mostrar, focar ou esconder a barra"],
    ["S", "Abrir as configurações"],
    ["H", "Abrir a ajuda"],
    ["D", "Abrir as páginas de dev"],
    ["/", "Abrir os atalhos da página"],
    ["W", "Abrir as ações da janela"],
    ["Q", "Fechar uma página"],
  ],
};

/** The widest option of the list `one` holds, on one line, read from a copy no script holds. */
function widest(one) {
  const copy = one.cloneNode(true);
  copy.removeAttribute("data-nd-option-list");
  copy.style.position = "absolute";
  copy.style.visibility = "hidden";
  const copied = copy.querySelector(".nd-option-list-items");
  copied.removeAttribute("id");
  copied.style.columnWidth = "auto";
  copied.style.inlineSize = "max-content";
  one.parentElement.append(copy);
  const width = copied.getBoundingClientRect().width;
  copy.remove();
  return width;
}

for (const width of [1000, 1460]) {
  for (const locale of ["en", "pt-BR"]) {
    test(`in columns no name wraps while fewer columns would hold it, ${locale} at ${width}`, async ({ page }) => {
      // A COLUMN IS AS WIDE AS ITS WIDEST OPTION, and never under the floor.
      // The menu stands as wide as the drawer of a window this wide, its two
      // rails taken off, and is drawn at the list's own size.
      await page.setViewportSize({ width, height: 900 });
      await open(page, locale);
      const root = list(page, "leader");
      await expect(root, "the site's list in columns does not ask to fit").toHaveAttribute("data-nd-fit", "true");
      const floor = await root.evaluate((one) => {
        const probe = document.createElement("div");
        probe.style.inlineSize = "var(--noctua-space-64)";
        one.append(probe);
        const size = probe.getBoundingClientRect().width;
        probe.remove();
        return size;
      });
      expect(floor, "the page declares no floor").toBeGreaterThan(0);
      // The site's own menu: its widest option, or the floor where every
      // option is narrower.
      const before = await root.evaluate(widest);
      const drawn = await box(page, "leader").evaluate((one) => Number.parseFloat(getComputedStyle(one).columnWidth));
      expect(drawn, `${locale}: the site's menu is not as wide as its widest option`).toBeCloseTo(
        Math.max(floor, before),
        1,
      );

      await root.evaluate(
        (one, [entries, inline]) => {
          one.dataset.ndSize = "medium";
          one.style.inlineSize = `${inline}px`;
          const items = one.querySelector(".nd-option-list-items");
          const model = items.querySelector(".nd-option-item");
          items.replaceChildren(
            ...entries.map(([key, name], at) => {
              const item = model.cloneNode(true);
              item.removeAttribute("id");
              item.removeAttribute("data-nd-active");
              item.dataset.ndValue = `entry-${at}`;
              item.querySelector(".nd-option-item-shortcut").textContent = key;
              item.querySelector(".nd-option-item-label").textContent = name;
              return item;
            }),
          );
        },
        [MENU[locale], width - 49],
      );
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

      const most = await root.evaluate(widest);
      const facts = await root.evaluate((one) => {
        const items = one.querySelector(".nd-option-list-items");
        const style = getComputedStyle(items);
        const range = document.createRange();
        const lines = [...items.querySelectorAll(".nd-option-item-label")].map((label) => {
          range.selectNodeContents(label);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
        });
        return {
          inline: items.getBoundingClientRect().width,
          gap: Number.parseFloat(style.columnGap),
          columns: new Set([...items.querySelectorAll(".nd-option-item")].map((item) => Math.round(item.getBoundingClientRect().left))).size,
          wrapped: lines.filter((count) => count > 1).length,
        };
      });
      const column = Math.max(floor, most);
      const fit = Math.max(1, Math.floor((facts.inline + facts.gap) / (column + facts.gap)));
      expect(most, `${locale}: every name fits the floor, so this asks nothing`).toBeGreaterThan(floor);
      expect(facts.wrapped, `${locale} at ${width}: a name wraps in a column`).toBe(0);
      expect(facts.columns, `${locale} at ${width}: not as many columns as hold every name`).toBe(Math.min(fit, 7));
    });
  }
}

test("in columns a list that does not ask to fit is enhanced as 0.4.0 enhanced it, and never measured", async ({
  page,
}) => {
  // MEASURING IS ASKED FOR. A list in `columns` with no `fit` is 0.4.0's list:
  // its column is the floor and a longer name wraps in it, and the script
  // enhances it with nothing of a measure's. No observer of its size or of its
  // root, no listener for faces, its options heard as 0.4.0 heard them, and no
  // attribute or style written on it, at every change a list that fits is
  // measured again at. Measured all the same, a list made for 0.4.0 changed
  // under each way of measuring: a copy connected for the read, a reader's
  // scroll anchoring, a scroll offset clamped during the read. The module is
  // imported afresh with the spies in place, so what it does as it is
  // imported is heard as well.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const root = list(page, "leader");
  const floor = await root.evaluate((one) => {
    const probe = document.createElement("div");
    probe.style.inlineSize = "var(--noctua-space-64)";
    one.append(probe);
    const size = probe.getBoundingClientRect().width;
    probe.remove();
    return size;
  });
  const facts = await root.evaluate(
    async (one, [entries, inline, floor]) => {
      const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const shipped = await import("../../assets/option-list.js");
      shipped.releaseOptionLists(document);
      delete one.dataset.ndFit;
      delete one.dataset.ndEnhanced;
      one.style.removeProperty("--nd-option-column");
      one.dataset.ndSize = "medium";
      const holder = document.createElement("div");
      holder.style.inlineSize = `${inline}px`;
      one.before(holder);
      holder.append(one);
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      const item = ([key, name], value) => {
        const made = model.cloneNode(true);
        made.removeAttribute("id");
        made.removeAttribute("data-nd-active");
        made.dataset.ndValue = value;
        made.querySelector(".nd-option-item-shortcut").textContent = key;
        made.querySelector(".nd-option-item-label").textContent = name;
        return made;
      };
      items.replaceChildren(...entries.map((entry, at) => item(entry, `entry-${at}`)));
      await document.fonts.ready;
      await frames();

      // What the script does to this list, heard from before it is imported.
      const mine = (node) => node === one || one.contains(node);
      const heard = { sized: [], observed: [], faces: 0, styles: [], computed: 0, written: [] };
      const restore = [];
      const spy = (owner, name, wrap) => {
        const original = owner[name];
        owner[name] = wrap(original);
        restore.push(() => {
          owner[name] = original;
        });
      };
      spy(ResizeObserver.prototype, "observe", (original) =>
        function (target, ...rest) {
          if (mine(target)) heard.sized.push(target.className);
          return original.call(this, target, ...rest);
        },
      );
      spy(MutationObserver.prototype, "observe", (original) =>
        function (target, options) {
          if (mine(target)) heard.observed.push([target.className, options]);
          return original.call(this, target, options);
        },
      );
      spy(EventTarget.prototype, "addEventListener", (original) =>
        function (type, ...rest) {
          if (this === document.fonts) heard.faces += 1;
          return original.call(this, type, ...rest);
        },
      );
      spy(CSSStyleDeclaration.prototype, "setProperty", (original) =>
        function (name, ...rest) {
          if (this === one.style || this === items.style) heard.styles.push(name);
          return original.call(this, name, ...rest);
        },
      );
      spy(window, "getComputedStyle", (original) => (element, ...rest) => {
        if (mine(element)) heard.computed += 1;
        return original.call(window, element, ...rest);
      });
      const watcher = new MutationObserver((records) => {
        for (const record of records) {
          if (["style", "data-nd-measuring"].includes(record.attributeName) && record.target !== holder) {
            heard.written.push(`${record.target.className}: ${record.attributeName}`);
          }
        }
      });
      watcher.observe(holder, { subtree: true, attributes: true });

      // A module of its own, so what it does as it is imported is heard too.
      const fresh = await import(`../../assets/option-list.js?unfitted=${Date.now()}`);
      fresh.enhanceOptionLists(holder);
      await frames();
      const labels = () => one.querySelectorAll(".nd-option-item-label");
      const options = () => one.querySelectorAll(".nd-option-item");
      const changes = [
        () => {
          labels()[1].textContent = "Open settings, and every page of settings the window holds";
        },
        () => {
          labels()[2].firstChild.data = "Open help, and every page of help the window holds, beside the one open";
        },
        () => {
          options()[0].hidden = true;
        },
        () => {
          options()[0].hidden = false;
        },
        () => options()[6].remove(),
        () => items.append(item(["Q", "Close a page, or every page of the window at once"], "entry-added")),
        () => {
          one.dataset.ndSize = "small";
        },
        () => one.classList.add("nd-probe-unfitted"),
        () => {
          one.dataset.ndLayout = "rows";
        },
        () => {
          one.dataset.ndLayout = "columns";
        },
        () => {
          holder.style.inlineSize = `${inline * 0.75}px`;
        },
        () => {
          holder.hidden = true;
        },
        () => {
          holder.hidden = false;
        },
        // A face that loads, told as Chromium tells it, which is WebKitGTK's
        // `loading` and then the `loadingdone` WebKitGTK never fires.
        () => {
          document.fonts.dispatchEvent(new Event("loading"));
          document.fonts.dispatchEvent(new Event("loadingdone"));
        },
      ];
      for (const change of changes) {
        change();
        await frames();
      }
      watcher.disconnect();
      for (const undo of restore) undo();

      const range = document.createRange();
      const wrapped = () =>
        [...labels()].filter((label) => {
          range.selectNodeContents(label);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
        }).length;
      const unfitted = {
        column: one.style.getPropertyValue("--nd-option-column"),
        style: items.getAttribute("style"),
        drawn: Number.parseFloat(getComputedStyle(items).columnWidth),
        wrapped: wrapped(),
        enhanced: one.dataset.ndEnhanced,
      };
      // A width a page writes under the name is nothing to a list that does
      // not ask, as it was nothing to 0.4.0's.
      one.style.setProperty("--nd-option-column", `${floor * 3}px`);
      unfitted.paged = Number.parseFloat(getComputedStyle(items).columnWidth);
      one.style.removeProperty("--nd-option-column");

      // The same list, asking, is measured: so the spies above could hear one.
      fresh.releaseOptionLists(holder);
      one.dataset.ndFit = "true";
      fresh.enhanceOptionLists(holder);
      await frames();
      const fitted = { column: one.style.getPropertyValue("--nd-option-column"), wrapped: wrapped() };
      // And one that stops asking has its column taken off at once, in a
      // drawer that holds its size, so no size it takes tells it so.
      one.style.blockSize = `${one.getBoundingClientRect().height}px`;
      one.style.overflow = "clip";
      await frames();
      delete one.dataset.ndFit;
      await frames();
      const dropped = {
        column: one.style.getPropertyValue("--nd-option-column"),
        drawn: Number.parseFloat(getComputedStyle(items).columnWidth),
      };
      fresh.releaseOptionLists(holder);
      return { heard, unfitted, fitted, dropped };
    },
    [MENU.en, 1000 - 49, floor],
  );

  expect(facts.unfitted.enhanced, "the list was not enhanced, so this asks nothing").toBe("true");
  expect(facts.heard.sized, "a list that does not fit is observed for its size").toEqual([]);
  expect(facts.heard.observed, "a list that does not fit is heard otherwise than 0.4.0 heard it").toEqual([
    [
      "nd-option-list-items",
      { childList: true, subtree: true, attributes: true, attributeFilter: ["data-nd-active", "hidden"] },
    ],
  ]);
  expect(facts.heard.faces, "the script listens for faces with no list that fits").toBe(0);
  expect(facts.heard.styles, "a style is written on a list that does not fit").toEqual([]);
  expect(facts.heard.computed, "a list that does not fit is read for a measure").toBe(0);
  expect(facts.heard.written, "an attribute of a measure's is written on a list that does not fit").toEqual([]);
  expect(facts.unfitted.column, "a column is written on a list that does not fit").toBe("");
  expect(facts.unfitted.style, "a style is left on a list that does not fit").toBeNull();
  expect(facts.unfitted.drawn, "a list that does not fit is not drawn at the floor").toBeCloseTo(floor, 1);
  expect(facts.unfitted.wrapped, "no name wraps at the floor, so this asks nothing").toBeGreaterThan(0);
  expect(facts.unfitted.paged, "a page's own width under the name widens a list that does not fit").toBeCloseTo(floor, 1);
  expect(facts.fitted.column, "the same list asking to fit is not measured, so this asks nothing").not.toBe("");
  expect(facts.fitted.wrapped, "the same list asking to fit wraps a name").toBe(0);
  expect(facts.dropped.column, "a list that stops asking keeps its column").toBe("");
  expect(facts.dropped.drawn, "a list that stops asking is not drawn at the floor").toBeCloseTo(floor, 1);
});

/**
 * The site's menu in columns, its names in a face held back: as wide as the
 * drawer of a window this wide, its two rails taken off, and as tall as the
 * drawer holds it, whatever face its names are drawn in, so no box changes
 * size for the face. Told a face has loaded as `engine` tells it
 * (`faces.js`). Returns the list, what lets the face in, or answers for it
 * otherwise, and the column the list was measured at before it came.
 */
async function heldFace(page, engine) {
  if (engine) await page.addInitScript(engine);
  await page.setViewportSize({ width: 1460, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  let arrive;
  const held = new Promise((done) => {
    arrive = done;
  });
  await page.route("**/nd-probe-late-option.woff2", async (route) => {
    await route.fulfill((await held) ?? { body: face, contentType: "font/woff2" });
  });
  await open(page, "pt-BR");
  const root = list(page, "leader");
  await root.evaluate(
    (one, [entries, inline]) => {
      one.dataset.ndSize = "medium";
      // A mark of the test's own, which the copy `widest` measures keeps.
      one.dataset.ndProbeLate = "";
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...entries.map(([key, name], at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
    },
    [MENU["pt-BR"], 1460 - 49],
  );
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  // A drawer's height: the list's own, held, so the names that wrap under a
  // stale column grow nothing a resize would be heard from.
  await root.evaluate((one) => {
    one.style.blockSize = `${one.getBoundingClientRect().height}px`;
    one.style.overflow = "clip";
  });
  await page.evaluate(() => {
    const sheet = document.createElement("style");
    sheet.textContent =
      '@font-face { font-family: "NdProbeLateOption"; src: url("/nd-probe-late-option.woff2") format("woff2"); ' + // allow-literal: a face the test holds back, which no token names
      "font-display: block; size-adjust: 160%; }\n" +
      '[data-nd-probe-late] .nd-option-item-label { font-family: "NdProbeLateOption", sans-serif; }'; // allow-literal: the face held back, then the fallback
    document.head.append(sheet);
  });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const column = () => root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
  const before = await column();
  expect(before, "the list was not measured before the face arrived, so this asks nothing").toBeGreaterThan(0);
  expect(
    await page.evaluate(() => document.fonts.check('16px "NdProbeLateOption"')), // allow-literal: a size to ask the engine about the face with, which draws nothing
    "the face arrived before the list was measured, so this asks nothing",
  ).toBe(false);
  expect(await page.evaluate(() => document.fonts.status), "the face is not loading, so this asks nothing").toBe(
    "loading",
  );
  return { root, arrive, before };
}

/**
 * When a list is enhanced, against the face its names are drawn in: before
 * the face starts loading, as a page draws a list and then names a face for
 * it; and while it loads, as a page that draws as it opens does, its faces
 * still coming, where the face started loading before the list could hear it.
 */
const ENHANCED = ["before the face starts loading", "while the face loads"];

for (const [told, engine] of Object.entries(TOLD)) {
  for (const when of ENHANCED) {
    test(`in columns a face that arrives late is measured again, and no name wraps, enhanced ${when}, ${told}`, async ({
      page,
    }) => {
      // THE SAME NAMES AT ANOTHER WIDTH, and no box changes size for it. The
      // face is held back until the list has been measured in the one before
      // it, then let in.
      const held = await heldFace(page, engine);
      const { root, arrive } = held;
      let { before } = held;
      let script = "../../assets/option-list.js";
      const column = () => root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
      if (when === "while the face loads") {
        // Measured in the face that stands in for the one that loads, by a
        // script the page has only now: the page's own, told that the face
        // loads, would measure every list it has once it comes.
        script = "../../assets/option-list.js?late";
        before = await root.evaluate(async (one, script) => {
          const { releaseOptionLists } = await import("../../assets/option-list.js");
          const { enhanceOptionLists } = await import(script);
          releaseOptionLists(document);
          enhanceOptionLists(one.parentElement);
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          return Number.parseFloat(one.style.getPropertyValue("--nd-option-column"));
        }, script);
        expect(before, "the list enhanced while the face loads is not measured, so this asks nothing").toBeGreaterThan(0);
        expect(await page.evaluate(() => document.fonts.status), "the face loaded before the list was enhanced").toBe(
          "loading",
        );
      }
      arrive();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

      const most = await root.evaluate(widest);
      expect(most, "the face draws the names no wider, so this asks nothing").toBeGreaterThan(before + 1);
      expect(await column(), "a face that arrived late is not measured").toBeCloseTo(most, 1);
      const facts = await root.evaluate((one) => {
        const items = one.querySelector(".nd-option-list-items");
        const range = document.createRange();
        return {
          inline: items.getBoundingClientRect().width,
          gap: Number.parseFloat(getComputedStyle(items).columnGap),
          columns: new Set(
            [...items.querySelectorAll(".nd-option-item")].map((item) => Math.round(item.getBoundingClientRect().left)),
          ).size,
          wrapped: [...items.querySelectorAll(".nd-option-item-label")].filter((label) => {
            range.selectNodeContents(label);
            return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
          }).length,
        };
      });
      const fit = Math.max(1, Math.floor((facts.inline + facts.gap) / (most + facts.gap)));
      expect(facts.wrapped, "a name wraps in a column measured in the face before").toBe(0);
      expect(facts.columns, "not as many columns as hold every name in the face that arrived").toBe(Math.min(fit, 7));
      // AND THE COLUMN IS THE ONE A LIST ENHANCED IN THAT FACE IS GIVEN:
      // released and enhanced again where it stands, it writes what it kept.
      const kept = await column();
      const fresh = await root.evaluate(async (one, script) => {
        const { enhanceOptionLists, releaseOptionLists } = await import(script);
        releaseOptionLists(one.parentElement);
        enhanceOptionLists(one.parentElement);
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return Number.parseFloat(one.style.getPropertyValue("--nd-option-column"));
      }, script);
      expect(kept, "the column a late face left is not the one the list is given enhanced in it").toBe(fresh);
    });
  }

  test(`in columns a list released while a face loads is not measured as it arrives, ${told}`, async ({ page }) => {
    // A PAGE THAT DRAWS A REGION AGAIN releases its list while the face its
    // names are drawn in is still coming. The list is the page's again: the
    // face that arrives writes nothing on it, as nothing is written on a list
    // released with every face loaded.
    const { root, arrive } = await heldFace(page, engine);
    await root.evaluate(async (one) => {
      const { releaseOptionLists } = await import("../../assets/option-list.js");
      releaseOptionLists(one.parentElement);
      const out = [];
      const watcher = new MutationObserver((records) => {
        for (const record of records) out.push(`${record.target.className}: ${record.attributeName}`);
      });
      watcher.observe(one, { subtree: true, attributes: true, attributeFilter: ["style", "data-nd-measuring"] });
      window.ndProbeWritten = { watcher, out };
    });
    arrive();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const after = await root.evaluate((one) => {
      const { watcher, out } = window.ndProbeWritten;
      watcher.disconnect();
      return {
        written: out,
        column: one.style.getPropertyValue("--nd-option-column"),
        loaded: document.fonts.check('16px "NdProbeLateOption"'), // allow-literal: a size to ask the engine about the face with, which draws nothing
      };
    });
    expect(after.loaded, "the face did not arrive, so this asks nothing").toBe(true);
    expect(after.written, "a list released while a face loads is measured as it arrives").toEqual([]);
    expect(after.column, "a list released while a face loads has its column written back").toBe("");
  });
}

for (const [told, engine] of Object.entries(TOLD)) test(`in columns a face that fails to load is measured again, as WebKitGTK swaps its stand-in for the next of the family, ${told}`, async ({
  page,
}) => {
  // A FACE A PAGE NAMES AND CANNOT HAVE, as a page served without the
  // typefaces names them. While it loads, WebKitGTK 2.52.4 lays its words out
  // in a stand-in of its own, and once it has failed in the next of the
  // family, and with the column measured in the stand-in a name wraps, or the
  // list has fewer columns than its names fit in. Chromium lays the words out
  // in the next of the family at once, so the test plays the swap: the family
  // it falls to is written before the face fails, by a sheet the list does
  // not hear.
  const { root, arrive, before } = await heldFace(page, engine);
  const frames = () =>
    page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const column = () => root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
  await page.addStyleTag({
    content: '[data-nd-probe-late] .nd-option-item-label { font-family: "NdProbeLateOption", monospace; }', // allow-literal: the face held back, then the one it falls to
  });
  await frames();
  const next = await root.evaluate(widest);
  expect(next, "the names are no wider in the next of the family, so this asks nothing").toBeGreaterThan(before + 1);
  expect(await column(), "the list heard the swap by itself, so this asks nothing").toBe(before);
  arrive({ status: 404 });
  await page.evaluate(() => document.fonts.ready);
  await frames();
  const status = await page.evaluate(
    () => [...document.fonts].find((one) => one.family.includes("NdProbeLateOption")).status, // allow-literal: the face held back
  );
  expect(status, "the face loaded, so this asks nothing").toBe("error");
  expect(await column(), "a list is not measured once a face it waited for failed").toBeCloseTo(next, 1);
  const wrapped = await root.evaluate((one) => {
    const range = document.createRange();
    return [...one.querySelectorAll(".nd-option-item-label")].filter((label) => {
      range.selectNodeContents(label);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
    }).length;
  });
  expect(wrapped, "a name wraps in a column measured in the stand-in").toBe(0);
});

test("in columns many lists told of a face that has loaded already are measured once for one that came, and not where none did", async ({
  page,
}) => {
  // AS WEBKITGTK 2.52.4 TELLS A FACE IT TAKES FROM ITS MEMORY (`faces.js`):
  // one `loading` for each face a page draws, after each change of the
  // resolution, every one of them there and `ready` resolved. Each list was
  // laid out on one line and back at each, in the faces it was measured in.
  // Every list is held at its size, so nothing but a face has it measured.
  await page.addInitScript(TOLD_ONCE_LOADED);
  await page.setViewportSize({ width: 1000, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  let arrive;
  const held = new Promise((done) => {
    arrive = done;
  });
  await page.exposeFunction("ndArrive", () => arrive());
  await page.route("**/nd-probe-*.woff2", async (route) => {
    await held;
    await route.fulfill({ body: face, contentType: "font/woff2" });
  });
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  const steps = await page.evaluate(async () => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
    releaseOptionLists(document);
    const wrap = document.createElement("div");
    const source = document.querySelector('[data-nd-option-list="leader"]');
    for (let at = 0; at < 6; at += 1) {
      const one = source.cloneNode(true);
      one.dataset.ndOptionList = `many-${at}`;
      for (const label of one.querySelectorAll(".nd-option-item-label")) {
        label.style.setProperty("font-family", '"NdProbeTold", sans-serif'); // allow-literal: a face the test holds back, then the fallback
      }
      wrap.append(document.createElement("div"));
      wrap.lastElementChild.append(one);
    }
    document.body.replaceChildren(wrap);
    const all = [...wrap.children].map((holder) => holder.firstElementChild);
    const names = all.map((one) => one.dataset.ndOptionList);
    const columns = () => all.map((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
    enhanceOptionLists(wrap);
    for (const one of all) {
      one.style.blockSize = `${one.getBoundingClientRect().height}px`;
      one.style.overflow = "clip";
    }
    await frames();
    // The lists read through a change, by name, one entry for each read.
    const read = async (change) => {
      const out = [];
      const watcher = new MutationObserver((records) => {
        for (const { target, oldValue } of records) {
          if (oldValue === null) out.push(target.closest("[data-nd-option-list]").dataset.ndOptionList);
        }
      });
      watcher.observe(wrap, {
        subtree: true,
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ["data-nd-measuring"],
      });
      await change();
      await frames();
      watcher.disconnect();
      return { read: out.sort(), columns: columns() };
    };
    const load = async (sizeAdjust) => {
      const face = new FontFace("NdProbeTold", `url("/nd-probe-${sizeAdjust}.woff2")`, { sizeAdjust });
      document.fonts.add(face);
      await face.load();
      await frames();
      return face;
    };
    // Every face the page has now, told of already.
    await window.ndTell(1);
    const none = await read(() => window.ndTell(4));
    // AND ONE DRAWN AGAIN WHILE THE FACE LOADS, beside those told that it
    // does, is measured with them once it has.
    const coming = load("160%");
    await window.ndTell(1);
    const { status } = document.fonts;
    releaseOptionLists(wrap.lastElementChild);
    enhanceOptionLists(wrap.lastElementChild);
    await frames();
    let told;
    const came = await read(async () => {
      await window.ndArrive();
      told = await coming;
    });
    const more = await read(() => window.ndTell(4));
    // THE FACES, NOT HOW MANY: one taken off and another loaded under its
    // name leave as many loaded as before.
    const loaded = () => [...document.fonts].filter((face) => face.status === "loaded").length;
    const before = loaded();
    const swapped = await read(async () => {
      document.fonts.delete(told);
      await load("60%");
      await window.ndTell(4);
    });
    const counted = [before, loaded()];
    // What each is given enhanced in the face that came last.
    releaseOptionLists(wrap);
    enhanceOptionLists(wrap);
    await frames();
    const fresh = columns();
    // AND ONE THAT WENT, with none in its place: the names are drawn in the
    // face behind it.
    const gone = await read(async () => {
      for (const face of [...document.fonts]) if (face.family.includes("NdProbeTold")) document.fonts.delete(face);
      await window.ndTell(1);
    });
    // AND THOSE LEFT, once one of them is let go for good.
    releaseOptionLists(wrap.lastElementChild);
    const left = await read(async () => {
      await load("60%");
      await window.ndTell(1);
    });
    return { names, none, status, came, more, swapped, counted, fresh, gone, left };
  });
  const [own] = steps.none.columns;
  expect(own, "the lists were not measured, so this asks nothing").toBeGreaterThan(0);
  expect(steps.none.read, "told of faces it was measured in, a list was laid out on one line").toEqual([]);
  expect(steps.status, "the face loaded before a list was drawn again, so this asks less").toBe("loading");
  expect(steps.came.read, "a face came: the lists laid out on one line").toEqual(steps.names);
  expect(steps.more.read, "told again of the face that came, a list was laid out on one line").toEqual([]);
  expect(Math.min(...steps.came.columns), "a list was not measured in the face that came").toBeGreaterThan(own + 1);
  expect(steps.counted[1], "another number of faces is loaded, so this asks nothing").toBe(steps.counted[0]);
  expect(steps.swapped.read, "a face came in place of another: the lists laid out on one line").toEqual(steps.names);
  expect(steps.swapped.columns, "not the columns a list enhanced in the face that came is given").toEqual(steps.fresh);
  expect(steps.gone.read, "a face went: the lists laid out on one line").toEqual(steps.names);
  expect(steps.gone.columns, "not the columns of the face behind it").toEqual(steps.none.columns);
  expect(steps.left.read, "a face came once one list was let go: the lists laid out on one line").toEqual(steps.names.slice(0, -1));
});

test("in columns a list whose box keeps its width is measured again at another zoom, once for each, as WebKitGTK zooms", async ({ page }) => {
  // WEBKIT LAYS WORDS OUT AT THE ZOOM IT DRAWS THEM AT, so the widest name
  // takes another width of the page's own pixels at each: a menu in Russian
  // took 322.69 at 96 dots an inch and 313.98 at 168 in WebKitGTK 2.52.4,
  // where Chromium's is one width at every scale. In a dialog of one size at
  // both nothing resizes, and what tells the list is the `loading`
  // WebKitGTK says of each face a page draws after a zoom, no face among them
  // new. Kept in the column of the zoom before, a name wrapped, or a list with
  // room for two columns stood in one. So the zoom is played by a scale, by
  // names that take another width at it, which capitals the root gives only
  // there stand in for, and by faces told of again. The list is held at its
  // size, so nothing else has it measured.
  await page.addInitScript(TOLD_ONCE_LOADED);
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  const root = list(page, "leader");
  await root.evaluate(async (one) => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const style = document.createElement("style");
    style.textContent = "[data-nd-probe-zoomed] .nd-option-item-label { text-transform: uppercase; }";
    document.head.append(style);
    const { inlineSize, blockSize } = getComputedStyle(one);
    Object.assign(one.style, { inlineSize, blockSize, overflow: "clip" });
    await frames();
    window.ndRead = 0;
    new MutationObserver((records) => {
      window.ndRead += records.filter((record) => record.oldValue === null).length;
    }).observe(one, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-nd-measuring"] });
  });
  const cdp = await page.context().newCDPSession(page);
  const at = async () => ({
    ratio: await page.evaluate(() => devicePixelRatio),
    column: await root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column"))),
    widest: await root.evaluate(widest),
    read: await page.evaluate(() => window.ndRead),
  });
  // Every face the page has now, told of already.
  await page.evaluate(() => window.ndTell(1));
  const steps = [await at()];
  for (const ratio of [1.75, 1]) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1000, height: 900, deviceScaleFactor: ratio, mobile: false });
    await page.evaluate((zoomed) => {
      document.documentElement.toggleAttribute("data-nd-probe-zoomed", zoomed);
      return window.ndTell(4);
    }, ratio !== 1);
    steps.push(await at());
  }
  await cdp.send("Emulation.clearDeviceMetricsOverride");
  expect(steps.map(({ ratio }) => ratio), "the zooms, or this asks nothing").toEqual([1, 1.75, 1]);
  expect(steps[1].widest, "the names take no more at the zoom, so this asks nothing").toBeGreaterThan(steps[0].widest + 2);
  for (const step of steps) expect(step.column, `at a zoom of ${step.ratio}: the column the widest name takes there`).toBeCloseTo(step.widest, 1);
  expect(steps.map(({ read }) => read), "the reads of the list, one for each zoom however many faces are told").toEqual([0, 1, 2]);
});

test("in columns many lists enhanced in a closed panel while a face loads are each read as often as one, and measured once they are shown", async ({ page }) => {
  // A LIST THAT IS NOT DRAWN HAS NO WIDTH TO WRITE, and is measured as its
  // size is told once it is shown. Left as if it had been read in no face, it
  // was read again at every wait for the page's faces, and each list enhanced
  // while one loads starts a wait: 80 lists in a closed panel held WebKitGTK
  // 2.52.4 for 355 to 370 milliseconds as the page's faces came, where 0.4.3,
  // which read each of them as often as it read one, took 35 to 37.
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  let arrive;
  await page.exposeFunction("ndArrive", () => arrive());
  await page.route("**/nd-probe-*.woff2", async (route) => {
    await new Promise((done) => {
      arrive = done;
    });
    await route.fulfill({ body: face, contentType: "font/woff2" });
  });
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  const drawn = (count) =>
    page.evaluate(async (count) => {
      const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
      window.ndProbeSource ??= document.querySelector('[data-nd-option-list="leader"]').cloneNode(true);
      releaseOptionLists(document);
      const panel = document.createElement("div");
      panel.hidden = true;
      panel.append(
        ...Array.from({ length: count }, (_, at) => {
          const one = window.ndProbeSource.cloneNode(true);
          one.removeAttribute("data-nd-enhanced");
          one.style.removeProperty("--nd-option-column");
          one.dataset.ndOptionList = `many-${at}`;
          return one;
        }),
      );
      document.body.replaceChildren(panel);
      await frames();
      const reads = new Array(count).fill(0);
      new MutationObserver((records) => {
        for (const { target, oldValue } of records) {
          if (oldValue === null) reads[Number(target.closest("[data-nd-option-list]").dataset.ndOptionList.slice("many-".length))] += 1;
        }
      }).observe(panel, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-nd-measuring"] });
      const late = new FontFace("NdProbeLate", `url("/nd-probe-late-${count}.woff2")`);
      document.fonts.add(late);
      const loading = late.load();
      await frames();
      const { status } = document.fonts;
      enhanceOptionLists(panel);
      await frames();
      await window.ndArrive();
      await loading;
      await document.fonts.ready;
      await frames();
      const hidden = [...reads];
      const columns = () => [...panel.children].map((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
      const unshown = columns();
      panel.hidden = false;
      await frames();
      return { status, hidden, unshown, shown: columns() };
    }, count);
  const one = await drawn(1);
  expect(one.status, "the face loaded before the list was enhanced, so this asks nothing").toBe("loading");
  expect(one.unshown, "the list is drawn in its closed panel, so this asks nothing").toEqual([Number.NaN]);
  expect(one.shown[0], "one list, measured once it is shown").toBeGreaterThan(0);
  const many = await drawn(12);
  expect(many.status, "the face loaded before the lists were enhanced, so this asks nothing").toBe("loading");
  expect(many.hidden, "the reads of each of 12 lists in a closed panel, as the page's faces came").toEqual(Array(12).fill(one.hidden[0]));
  expect(many.shown, "12 lists, measured once they are shown").toEqual(Array(12).fill(one.shown[0]));
});

test("the page's faces are heard once however many lists fit their columns, and let go with the last", async ({ page }) => {
  // ONE LEFT BY THE LAST IS LEFT AGAIN AT EVERY DRAW, since a page releases
  // what it drew and enhances what it draws in its place.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const drawn = async (count) => {
    await page.evaluate(async (count) => {
      const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
      window.ndProbeSource ??= document.querySelector('[data-nd-option-list="leader"]').cloneNode(true);
      releaseOptionLists(document);
      document.body.replaceChildren(
        ...Array.from({ length: count }, (_, at) => {
          const one = window.ndProbeSource.cloneNode(true);
          one.removeAttribute("data-nd-enhanced");
          one.dataset.ndOptionList = `many-${at}`;
          return one;
        }),
      );
      enhanceOptionLists(document);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, count);
    return (await pageListeners(page)).loading;
  };
  const without = await drawn(0);
  for (const count of [1, 6, 12]) expect(await drawn(count), `${count} lists`).toBe(without + 1);
  expect(await drawn(0), "every list released").toBe(without);
});

test("in columns a list in a document that has no set of faces is measured, and let go, as 0.4.3 measured it", async ({ page }) => {
  // NO FACES TO WAIT FOR IS NO REASON TO THROW. A document an engine or a
  // host gives no `document.fonts` draws its names in the faces it has, and
  // 0.4.3 measured its lists in them.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  const root = list(page, "leader");
  await expect(root, "the list does not ask to fit, so this asks nothing").toHaveAttribute("data-nd-fit", "true");
  const seen = await page.evaluate(async () => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
    const one = document.querySelector('[data-nd-option-list="leader"]');
    const column = () => one.style.getPropertyValue("--nd-option-column");
    const drawn = async () => {
      enhanceOptionLists();
      await frames();
      const measured = column();
      releaseOptionLists();
      return [measured, column()];
    };
    releaseOptionLists();
    const withFaces = await drawn();
    Object.defineProperty(document, "fonts", { configurable: true, value: undefined });
    try {
      return { withFaces, without: await drawn() };
    } finally {
      delete document.fonts;
    }
  });
  expect(seen.withFaces[0], "the list is not measured, so this asks nothing").not.toBe("");
  expect(seen.without, "the column written with no set of faces, and once released").toEqual(seen.withFaces);
});

/** 0.4.2's `dist/option-list.js`, copied byte for byte from the release. */
const SCRIPT_042 = readFileSync(new URL("./option-list-0.4.2.js", import.meta.url), "utf8");

for (const [told, engine] of Object.entries(TOLD)) {
  for (const locale of OFFERED) {
    test(`${locale}: with no face arriving late, every list is measured as 0.4.2's script measured it, ${told}`, async ({
      browser,
    }) => {
      // THE SCRIPT CHANGED HOW IT HEARS A FACE, AND NOTHING ELSE. Every list on
      // the page asks to fit, and is driven by this script on one side and by
      // 0.4.2's on the other, each page in its own context: drawn again with
      // every face loaded, in columns, as a face no list draws loads, narrower,
      // with a name written again where it stands, at another size, in rows
      // and in columns again, and drawn again. Every box of every part, and
      // every attribute either script writes, the column among them, the same.
      test.setTimeout(120_000);
      const drive = async (script) => {
        const context = await browser.newContext({ viewport: { width: 1460, height: 900 } });
        const page = await context.newPage();
        if (engine) await page.addInitScript(engine);
        const errors = [];
        page.on("pageerror", (error) => errors.push(String(error)));
        // THE PAGE'S OWN FACES ON BOTH SIDES, waited for and drawn when they
        // come, as `table-fit.spec.js` says why.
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
          (at) => at.pathname === url(PAGE.optionList, locale),
          async (route) => {
            const response = await route.fetch();
            const body = (await response.text()).replaceAll(
              'class="nd-option-list" data-nd-option-list="',
              'class="nd-option-list" data-nd-fit="true" data-nd-option-list="',
            );
            await route.fulfill({ response, body });
          },
        );
        if (script) {
          await page.route(
            (at) => at.pathname === "/assets/option-list.js",
            (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: script }),
          );
        }
        await page.goto(url(PAGE.optionList, locale));
        await showParts(page);
        await page.evaluate(() => document.fonts.ready);
        const readings = await page.evaluate(async () => {
          const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const { enhanceOptionLists, releaseOptionLists } = await import("/assets/option-list.js");
          const roots = [...document.querySelectorAll("[data-nd-option-list]")];
          const read = () =>
            roots.flatMap((root) => {
              const corner = root.getBoundingClientRect();
              return [root, ...root.querySelectorAll("*")].map((part) => {
                const box = part.getBoundingClientRect();
                return [
                  `${root.getAttribute("data-nd-option-list")} ${part.localName}.${part.className}`,
                  [box.left - corner.left, box.top - corner.top, box.width, box.height]
                    .map((length) => Math.round(length * 1000) / 1000)
                    .join(","),
                  [...part.attributes].map((one) => `${one.name}=${one.value}`).sort().join(" "),
                ].join(" ");
              });
            });
          const out = {};
          const step = async (name, change) => {
            await change();
            await frames();
            out[name] = read();
          };
          await step("drawn again with every face loaded", () => {
            releaseOptionLists(document);
            enhanceOptionLists(document);
          });
          await step("in columns", () => {
            for (const root of roots) root.dataset.ndLayout = "columns";
          });
          await step("as a face no list draws loads", async () => {
            const face = new FontFace("NdProbeUnused", 'url("/assets/fonts/NoctuaIosevka-Regular.woff2")'); // allow-literal: a face the test loads, which no list draws
            document.fonts.add(face);
            await face.load();
          });
          await step("narrower", () => {
            for (const root of roots) root.style.maxInlineSize = "480px"; // allow-literal: a narrow box for the lists, which no token names
          });
          await step("with a name written again where it stands", () => {
            for (const root of roots) {
              const label = root.querySelector(".nd-option-item-label");
              const words = label?.firstChild;
              if (words?.nodeType === Node.TEXT_NODE) words.data = `${words.data}, and every page it opened`;
            }
          });
          await step("at another size", () => {
            for (const root of roots) root.dataset.ndSize = root.dataset.ndSize === "small" ? "large" : "small";
          });
          await step("in rows", () => {
            for (const root of roots) root.dataset.ndLayout = "rows";
          });
          await step("in columns again", () => {
            for (const root of roots) root.dataset.ndLayout = "columns";
          });
          await step("drawn again", () => {
            releaseOptionLists(document);
            enhanceOptionLists(document);
          });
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
        if (lines.length < 300) differences.push(`${step}: only ${lines.length} parts read`);
        // Every list in columns is measured, so a step there that measured few
        // asked little.
        const columns = lines.filter((line) => line.includes("--nd-option-column")).length;
        if (!["drawn again with every face loaded", "in rows"].includes(step) && columns < 10) {
          differences.push(`${step}: only ${columns} lists measured`);
        }
      }
      expect(differences.slice(0, 12)).toEqual([]);
    });
  }
}

test("in columns a name a caller relabels in place is measured again, and no name wraps", async ({ page }) => {
  // THE SAME OPTIONS, ONE OF THEM RENAMED WHERE IT STANDS, and no box changes
  // size for it: the menu stands as wide as the drawer of a window this wide,
  // its two rails taken off, and as tall as the drawer holds it. Only the
  // options changing says the widest one did. A caller renames an option two
  // ways: by its element's text, which puts a new text in it, and by the text
  // it already holds, as Dioxus and React write a text that changed.
  await page.setViewportSize({ width: 1460, height: 900 });
  await open(page);
  const root = list(page, "leader");
  await root.evaluate(
    (one, [entries, inline]) => {
      one.dataset.ndSize = "medium";
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...entries.map(([key, name], at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
    },
    [MENU.en, 1460 - 49],
  );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  // A drawer's height: the list's own, held, so the names that wrap under a
  // stale column grow nothing a resize would be heard from.
  await root.evaluate((one) => {
    one.style.blockSize = `${one.getBoundingClientRect().height}px`;
    one.style.overflow = "clip";
  });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const column = () => root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
  let before = await column();
  expect(before, "the list was not measured before it was renamed, so this asks nothing").toBeGreaterThan(0);

  for (const [way, at, name] of [
    ["its element's text", 1, "Open settings, and every page of settings the window holds"],
    ["the text it holds", 2, "Open help, and every page of help the window holds, beside the one open"],
  ]) {
    await root.evaluate(
      (one, [way, at, name]) => {
        const label = one.querySelectorAll(".nd-option-item-label")[at];
        if (way === "the text it holds") label.firstChild.data = name;
        else label.textContent = name;
      },
      [way, at, name],
    );
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const most = await root.evaluate(widest);
    expect(most, `renamed by ${way}, the names are no wider, so this asks nothing`).toBeGreaterThan(before + 1);
    expect(await column(), `a name renamed by ${way} is not measured`).toBeCloseTo(most, 1);
    const facts = await root.evaluate((one) => {
      const items = one.querySelector(".nd-option-list-items");
      const range = document.createRange();
      return {
        inline: items.getBoundingClientRect().width,
        gap: Number.parseFloat(getComputedStyle(items).columnGap),
        columns: new Set([...items.querySelectorAll(".nd-option-item")].map((item) => Math.round(item.getBoundingClientRect().left))).size,
        wrapped: [...items.querySelectorAll(".nd-option-item-label")].filter((label) => {
          range.selectNodeContents(label);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
        }).length,
      };
    });
    const fit = Math.max(1, Math.floor((facts.inline + facts.gap) / (most + facts.gap)));
    expect(facts.wrapped, `a name wraps in a column measured before it was renamed by ${way}`).toBe(0);
    expect(facts.columns, `not as many columns as hold every name, renamed by ${way}`).toBe(Math.min(fit, 7));
    before = most;
  }
});

test("a list turned from rows to columns is measured again, and no name wraps", async ({ page }) => {
  // THE LAYOUT CHANGES, and no box changes size for it: the menu stands as
  // wide as the drawer of a window this wide and as tall as the drawer holds
  // it. A list in rows is never measured, and an option renamed there takes
  // the column it had away; turned back to columns, only the layout changing
  // says a column has to be measured, and one left at the floor wrapped the
  // name that outgrew it.
  await page.setViewportSize({ width: 1460, height: 900 });
  await open(page);
  const root = list(page, "leader");
  await root.evaluate(
    (one, [entries, inline]) => {
      one.dataset.ndSize = "medium";
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...entries.map(([key, name], at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
    },
    [MENU.en, 1460 - 49],
  );
  const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => document.fonts.ready);
  await frames();
  // A drawer's height: the list's own, held, so neither the layout nor a
  // name that wraps grows anything a resize would be heard from.
  await root.evaluate((one) => {
    one.style.blockSize = `${one.getBoundingClientRect().height}px`;
    one.style.overflow = "clip";
  });
  await frames();
  const column = () => root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
  const before = await column();
  expect(before, "the list was not measured in columns, so this asks nothing").toBeGreaterThan(0);

  await root.evaluate((one) => {
    one.dataset.ndLayout = "rows";
  });
  await frames();
  await root.evaluate((one) => {
    one.querySelectorAll(".nd-option-item-label")[2].textContent =
      "Open help, and every page of help the window holds, beside the one open";
  });
  await frames();
  await root.evaluate((one) => {
    one.dataset.ndLayout = "columns";
  });
  await frames();
  const most = await root.evaluate(widest);
  expect(most, "renamed in rows, the names are no wider, so this asks nothing").toBeGreaterThan(before + 1);
  expect(await column(), "a list turned back to columns is not measured").toBeCloseTo(most, 1);
  const wrapped = await root.evaluate((one) => {
    const range = document.createRange();
    return [...one.querySelectorAll(".nd-option-item-label")].filter((label) => {
      range.selectNodeContents(label);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
    }).length;
  });
  expect(wrapped, "a name wraps in a list turned back to columns").toBe(0);
});

test("in columns a list given another size or class is measured again, and no name wraps", async ({ page }) => {
  // A SIZE OR A CLASS WIDENS THE NAMES, and no box changes size for it: the
  // menu stands as wide as the drawer of a window this wide and as tall as
  // the drawer holds it. Dioxus and React write a `size` or a `class` a
  // caller renders anew into the root that already stands, so only the
  // root's own attributes say a column has to be measured, and a column left
  // at the old width wrapped every name that outgrew it. The class is a
  // page's own, which sets the list's font size.
  await page.setViewportSize({ width: 1460, height: 900 });
  await open(page);
  const root = list(page, "leader");
  await page.addStyleTag({ content: ".nd-option-list.probe-roomy { font-size: var(--noctua-size-lead); }" });
  await root.evaluate(
    (one, [entries, inline]) => {
      one.dataset.ndSize = "small";
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...entries.map(([key, name], at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
    },
    [MENU.en, 1460 - 49],
  );
  const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => document.fonts.ready);
  await frames();
  // A drawer's height: the list's own, held, so neither the new size nor a
  // name that wraps grows anything a resize would be heard from.
  await root.evaluate((one) => {
    one.style.blockSize = `${one.getBoundingClientRect().height}px`;
    one.style.overflow = "clip";
  });
  await frames();
  const column = () => root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
  let before = await column();
  expect(before, "the list was not measured in columns, so this asks nothing").toBeGreaterThan(0);

  for (const way of ["its size", "a class"]) {
    await root.evaluate((one, how) => {
      if (how === "its size") one.dataset.ndSize = "medium";
      else one.classList.add("probe-roomy");
    }, way);
    await page.evaluate(() => document.fonts.ready);
    await frames();
    const most = await root.evaluate(widest);
    expect(most, `given ${way}, the names are no wider, so this asks nothing`).toBeGreaterThan(before + 1);
    expect(await column(), `a list given ${way} is not measured`).toBeCloseTo(most, 1);
    const wrapped = await root.evaluate((one) => {
      const range = document.createRange();
      return [...one.querySelectorAll(".nd-option-item-label")].filter((label) => {
        range.selectNodeContents(label);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
      }).length;
    });
    expect(wrapped, `a name wraps in a list given ${way}`).toBe(0);
    before = most;
  }
});

test("in columns a list enhanced while hidden is measured once it is shown, and no name wraps", async ({ page }) => {
  // A LIST THAT IS NOT DRAWN HAS NO WIDTH, and keeps none: a menu or a drawer
  // that is shut, a tab that is not chosen. Only its size changing says it is
  // drawn, and nothing else is heard then: its options, its attributes and
  // every face it draws in are as they were. The names and their faces are
  // drawn once before the list is hidden, so no face arrives late to measure it
  // again.
  //
  // AND IN THE FRAME IT IS FIRST DRAWN IN, WITH NOTHING SAID ON THE WINDOW. The
  // column is written where its size is heard, and changes that size: written
  // there and heard on, the engine said on the window that a size was left
  // unheard, which every page that counts its errors counted, and written a
  // frame later, the first frame drew every long name on two lines.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const root = list(page, "leader");
  await root.evaluate(
    (one, [entries, inline]) => {
      one.dataset.ndSize = "medium";
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...entries.map(([key, name], at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
    },
    [MENU.en, 1000 - 49],
  );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const most = await root.evaluate(widest);

  const column = () => root.evaluate((one) => one.style.getPropertyValue("--nd-option-column"));
  await root.evaluate(async (one) => {
    const shut = document.createElement("div");
    shut.id = "nd-probe-shut";
    shut.hidden = true;
    one.before(shut);
    shut.append(one);
    const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
    releaseOptionLists(document);
    enhanceOptionLists(document);
  });
  await expect(root, "the list was not enhanced again while hidden").toHaveAttribute("data-nd-enhanced", "true");
  expect(await column(), "a hidden list was measured, so this asks nothing").toBe("");

  // Frames go by with the list hidden, as they do before a reader opens what
  // holds it, so nothing its enhancement put in train is left to run once it
  // is shown.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(await column(), "a hidden list was measured, so this asks nothing").toBe("");
  await page.evaluate(() => {
    window.ndProbeErrors = [];
    window.addEventListener("error", (event) => window.ndProbeErrors.push(event.message));
  });
  // The first frame the list is drawn in runs this callback first and hears
  // its size after it, so what that frame drew with is read at the start of
  // the next.
  const first = await root.evaluate(async (one) => {
    document.getElementById("nd-probe-shut").hidden = false;
    await new Promise((done) => requestAnimationFrame(done));
    await new Promise((done) => requestAnimationFrame(done));
    return one.style.getPropertyValue("--nd-option-column");
  });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(await page.evaluate(() => window.ndProbeErrors), "showing the list said an error on the window").toEqual([]);
  expect(first, "the first frame the list is drawn in draws it with no column").not.toBe("");
  expect(most, "every name fits the floor, so this asks nothing").toBeGreaterThan(
    await root.evaluate((one) => {
      const probe = document.createElement("div");
      probe.style.inlineSize = "var(--noctua-space-64)";
      one.append(probe);
      const size = probe.getBoundingClientRect().width;
      probe.remove();
      return size;
    }),
  );
  expect(Number.parseFloat(await column()), "a list shown after it was enhanced is not measured").toBeCloseTo(most, 1);
  const facts = await root.evaluate((one) => {
    const items = one.querySelector(".nd-option-list-items");
    const range = document.createRange();
    return {
      inline: items.getBoundingClientRect().width,
      gap: Number.parseFloat(getComputedStyle(items).columnGap),
      columns: new Set([...items.querySelectorAll(".nd-option-item")].map((item) => Math.round(item.getBoundingClientRect().left))).size,
      wrapped: [...items.querySelectorAll(".nd-option-item-label")].filter((label) => {
        range.selectNodeContents(label);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
      }).length,
    };
  });
  const fit = Math.max(1, Math.floor((facts.inline + facts.gap) / (most + facts.gap)));
  expect(facts.wrapped, "a name wraps in a column measured while the list was hidden").toBe(0);
  expect(facts.columns, "not as many columns as hold every name").toBe(Math.min(fit, 7));

  // AND HEARD AGAIN AFTER IT WROTE. Hidden once more, given longer names it
  // cannot measure while it is not drawn, and shown, it is measured again.
  await root.evaluate(async (one, entries) => {
    document.getElementById("nd-probe-shut").hidden = true;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    for (const [at, label] of [...one.querySelectorAll(".nd-option-item-label")].entries()) {
      label.textContent = entries[at][1];
    }
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    document.getElementById("nd-probe-shut").hidden = false;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, MENU["pt-BR"]);
  const longer = await root.evaluate(widest);
  expect(longer, "the names are no wider, so this asks nothing").toBeGreaterThan(most + 1);
  expect(Number.parseFloat(await column()), "a list shown again after it wrote is not measured").toBeCloseTo(longer, 1);
  expect(await page.evaluate(() => window.ndProbeErrors), "showing the list again said an error on the window").toEqual([]);
});

test("in columns a list released before the frame it is heard again in is not heard again", async ({ page }) => {
  // A RELEASED LIST IS LET GO. Where the list answers a size it heard with a
  // width, it is heard again from the next frame, and only if it is still
  // enhanced then: a list released in between, as a consumer does with what
  // it takes off the page, was heard again, kept alive by its observer, and
  // had its column written back after it was released and at every size it
  // took. A list enhanced while hidden and then shown is one that answers a
  // size; it is released in the same frame, after it wrote.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const root = list(page, "leader");
  await root.evaluate(
    (one, [entries, inline]) => {
      one.dataset.ndSize = "medium";
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...entries.map(([key, name], at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
    },
    [MENU.en, 1000 - 49],
  );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  const facts = await root.evaluate(async (one) => {
    const frames = async (count) => {
      for (let at = 0; at < count; at += 1) await new Promise((done) => requestAnimationFrame(done));
    };
    const column = () => one.style.getPropertyValue("--nd-option-column");
    const shut = document.createElement("div");
    shut.hidden = true;
    one.before(shut);
    shut.append(one);
    const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
    releaseOptionLists(document);
    enhanceOptionLists(document);
    await frames(2);
    const hidden = column();
    // Heard after the list's own observer, which was made first, in the same
    // delivery: the list has written its column and waits for the next frame.
    const written = await new Promise((done) => {
      new ResizeObserver((_, observer) => {
        observer.disconnect();
        const wrote = column();
        releaseOptionLists(document);
        done(wrote);
      }).observe(one);
      shut.hidden = false;
    });
    const released = column();
    await frames(4);
    const later = column();
    one.style.inlineSize = `${one.getBoundingClientRect().width / 2}px`;
    await frames(4);
    return { hidden, written, released, later, resized: column() };
  });
  expect(facts.hidden, "a hidden list was measured, so this asks nothing").toBe("");
  expect(facts.written, "the list wrote no column as it was shown, so this asks nothing").not.toBe("");
  expect(facts.released, "a released list keeps its column").toBe("");
  expect(facts.later, "a list released before the next frame had its column written back").toBe("");
  expect(facts.resized, "a released list is heard as its size changes").toBe("");
});

test("in columns a released list is measured no more as its options, size, class, layout or `fit` change, or a face loads", async ({
  page,
}) => {
  // A RELEASED LIST IS LET GO BY EVERY OBSERVER A MEASURE HEARS IT BY. A list
  // that fits is heard for its options and for its root's own attributes as
  // well as for its size, and one released with either still listening went
  // on being measured at every change it heard: a router or a theme that turns
  // a class on a node it reuses, or a caller that renders it again in another
  // size, had the measure's attribute and its hold written on a list the page
  // had taken back, and its column written back on the root, where nothing
  // takes it off again. So each change is made while the list is enhanced,
  // where it is measured, and made again once it is released, where nothing of
  // a measure's may be written. And it is heard for the faces the page loads,
  // by a listener on the page's set of faces, which outlives the list: one left
  // there measured a released list at every face that loaded.
  await page.setViewportSize({ width: 1000, height: 900 });
  const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
  await page.route("**/nd-probe-*.woff2", (route) => route.fulfill({ body: face, contentType: "font/woff2" }));
  await open(page);
  const root = list(page, "leader");
  await expect(root, "the list does not ask to fit, so this asks nothing").toHaveAttribute("data-nd-fit", "true");
  await page.evaluate(() => document.fonts.ready);
  const facts = await root.evaluate(async (one) => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const items = one.querySelector(".nd-option-list-items");
    const column = () => one.style.getPropertyValue("--nd-option-column");
    await frames();
    const written = [];
    const watcher = new MutationObserver((records) => {
      for (const record of records) written.push(`${record.target.className}: ${record.attributeName}`);
    });
    watcher.observe(one, { subtree: true, attributes: true, attributeFilter: ["style", "data-nd-measuring"] });
    const changes = [
      [
        "a name written again",
        (when) => {
          items.querySelector(".nd-option-item-label").textContent = `Show, focus or hide the sidebar, ${when}`;
        },
      ],
      [
        "another size",
        () => {
          one.dataset.ndSize = one.dataset.ndSize === "small" ? "medium" : "small";
        },
      ],
      ["another class", () => one.classList.toggle("nd-probe-released")],
      [
        "a layout in rows",
        () => {
          one.dataset.ndLayout = "rows";
        },
      ],
      [
        "a layout in columns again",
        () => {
          one.dataset.ndLayout = "columns";
        },
      ],
      [
        "`fit` taken off",
        () => {
          delete one.dataset.ndFit;
        },
      ],
      [
        "`fit` given back",
        () => {
          one.dataset.ndFit = "true";
        },
      ],
      [
        // One the page had not, since a list is measured again in no face it
        // was measured in already.
        "a face that loads",
        async (when) => {
          const face = new FontFace("NdProbeReleased", `url("/nd-probe-${when}.woff2")`); // allow-literal: a face the test loads, which no token names
          document.fonts.add(face);
          await face.load();
        },
      ],
    ];
    const heard = async (when) => {
      const said = {};
      for (const [what, change] of changes) {
        written.length = 0;
        await change(when);
        await frames();
        said[what] = [...written];
      }
      return said;
    };
    const measured = column();
    const enhanced = await heard("enhanced");
    const { releaseOptionLists } = await import("../../assets/option-list.js");
    releaseOptionLists(document);
    await frames();
    const released = column();
    const after = await heard("released");
    watcher.disconnect();
    return { measured, enhanced, released, after, column: column(), style: items.getAttribute("style") };
  });

  expect(facts.measured, "the list was not measured, so this asks nothing").not.toBe("");
  for (const [what, said] of Object.entries(facts.enhanced)) {
    expect(said.length, `${what} wrote nothing on an enhanced list, so this asks nothing`).toBeGreaterThan(0);
  }
  expect(facts.released, "a released list keeps its column").toBe("");
  for (const [what, said] of Object.entries(facts.after)) {
    expect(said, `a released list is measured again at ${what}`).toEqual([]);
  }
  expect(facts.column, "a released list has its column written back").toBe("");
  expect(facts.style, "a style is left on a released list").toBeNull();
});

test("in columns a released list taken off the page is let go", async ({ page }) => {
  // NOTHING OF THE SCRIPT'S HOLDS A RELEASED LIST. A consumer that draws again
  // releases what it drew and enhances what it draws in its place, so whatever
  // a released list leaves behind is left again at every draw: a listener for
  // faces left on the page's set of faces held the list, its options and its
  // state for the life of the page. Released and taken off the page, the list
  // is taken back by the engine.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  await expect(list(page, "leader"), "the list does not ask to fit, so this asks nothing").toHaveAttribute(
    "data-nd-fit",
    "true",
  );
  await page.evaluate(() => document.fonts.ready);
  const measured = await page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const one = document.querySelector('[data-nd-option-list="leader"]');
    const column = one.style.getPropertyValue("--nd-option-column");
    const { releaseOptionLists } = await import("../../assets/option-list.js");
    releaseOptionLists(document);
    window.ndProbeGone = new WeakRef(one);
    one.remove();
    return column;
  });
  expect(measured, "the list was not measured, so this asks nothing").not.toBe("");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("HeapProfiler.collectGarbage");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.detach();
  expect(
    await page.evaluate(() => window.ndProbeGone.deref() === undefined),
    "a released list taken off the page is kept alive",
  ).toBe(true);
});

test("in columns a list measured inside a transform or a zoom is measured in its own pixels, and no name wraps", async ({
  page,
}) => {
  // A RECTANGLE IS WHERE A BOX IS DRAWN, scaled by every transform and zoom
  // around it, and a column is written in the list's own pixels. Measured in a
  // popover that opens from 60%, a list wrote a column 60% as wide and kept
  // it once the popover stood at its size: a transform changes no size, so
  // nothing measured it again. Measured where it opens from nothing, it wrote
  // none. Either way its widest names wrapped. And inside a zoom that stays,
  // the column it wrote was zoomed a second time. The list is as wide as it
  // was read before, from border to border, whichever box the page sizes it by.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const root = list(page, "leader");
  await root.evaluate(
    (one, [entries, inline]) => {
      one.dataset.ndSize = "medium";
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...entries.map(([key, name], at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
      const holder = document.createElement("div");
      holder.id = "nd-probe-holder";
      holder.style.inlineSize = `${inline}px`;
      one.before(holder);
      holder.append(one);
    },
    [MENU.en, 1000 - 49],
  );
  await page.evaluate(() => document.fonts.ready);
  const floor = await root.evaluate((one) => {
    const probe = document.createElement("div");
    probe.style.inlineSize = "var(--noctua-space-64)";
    one.append(probe);
    const size = probe.getBoundingClientRect().width;
    probe.remove();
    return size;
  });
  const column = () => root.evaluate((one) => Number.parseFloat(one.style.getPropertyValue("--nd-option-column")));
  const wrapped = () =>
    root.evaluate((one) => {
      const range = document.createRange();
      return [...one.querySelectorAll(".nd-option-item-label")].filter((label) => {
        range.selectNodeContents(label);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
      }).length;
    });
  /** Enhances the list again while what holds it is drawn with `property` at `value`, a frame on. */
  const enhanceUnder = (property, value) =>
    root.evaluate(
      async (one, [name, to]) => {
        document.getElementById("nd-probe-holder").style.setProperty(name, to);
        const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
        releaseOptionLists(document);
        enhanceOptionLists(document);
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      },
      [property, value],
    );
  /** Takes `property` off what holds the list, a frame on. */
  const settle = (property) =>
    root.evaluate(async (one, name) => {
      document.getElementById("nd-probe-holder").style.removeProperty(name);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, property);

  const padded = "#nd-probe-holder .nd-option-list-items { padding-inline: var(--noctua-space-4); border-inline: var(--noctua-space-1) solid; }";
  // This site sizes every box by its border, and a page with no reset sizes
  // it by its content, so both are asked.
  const sizing = (by) => `#nd-probe-holder .nd-option-list-items { box-sizing: ${by}; }`;
  for (const [sized, rule] of [
    ["by its content", sizing("content-box")],
    ["by its content, padded and bordered", `${padded} ${sizing("content-box")}`],
    ["by its border, padded and bordered", `${padded} ${sizing("border-box")}`],
  ]) {
    await page.evaluate((text) => {
      document.querySelector('style[data-probe="rule"]')?.remove();
      const sheet = document.createElement("style");
      sheet.dataset.probe = "rule";
      sheet.textContent = text;
      document.head.append(sheet);
    }, rule);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const most = await root.evaluate(widest);
    expect(most, `${sized}: every name fits the floor, so this asks nothing`).toBeGreaterThan(floor);

    for (const scale of ["scale(0.6)", "scale(0)"]) {
      await enhanceUnder("transform", scale);
      await settle("transform");
      expect(await column(), `${sized}, measured under ${scale}: the column is not the widest option`).toBeCloseTo(most, 1);
      expect(await wrapped(), `${sized}, measured under ${scale}: a name wraps once the list stands at its size`).toBe(0);
    }

    // A zoom draws a border in whole device pixels of its own, so the list
    // is not quite as wide inside it, and what is asked there is the wrap.
    await enhanceUnder("zoom", "0.6");
    expect(await wrapped(), `${sized}: inside a zoom, a name wraps`).toBe(0);
    await settle("zoom");
  }
  await page.evaluate(() => document.querySelector('style[data-probe="rule"]')?.remove());
});

test("in columns an option changed above what a reader sees moves none of the rows they see", async ({ page }) => {
  // THE PAGE KEEPS ITS PLACE, AS 0.4.0 KEPT IT. An option a caller removes,
  // adds or hides above the window moves every row below it, and an engine
  // that anchors its scrolling, as Chromium does, scrolls as far again, so the
  // rows a reader sees stay where they were. It does not where the same change
  // also changed the size of what holds those rows, and the list was measured
  // by being laid out as one column for the moment of a read, in the layout
  // that laid the change out: each change moved the rows on screen by a row,
  // though the column came out as wide as before. And a change made in the
  // task the last one was measured in is laid out with whatever that measure
  // left to lay out, so each change is also made twice in one task, the list
  // measuring the first between the two.
  // A list of forty options in one column, with only its last rows in sight at
  // the top of what scrolls it: the window, and a box. Out of the example's
  // stage, a box of its own that scrolls, through which Chromium anchors no
  // scrolling of the window.
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  const root = list(page, "leader");
  const floor = await root.evaluate((one) => {
    const probe = document.createElement("div");
    probe.style.inlineSize = "var(--noctua-space-64)";
    one.append(probe);
    const size = probe.getBoundingClientRect().width;
    probe.remove();
    return size;
  });
  await root.evaluate(
    (one, inline) => {
      one.closest(".nd-frame").after(one);
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...Array.from({ length: 40 }, (_, at) => {
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-label").textContent = `Option ${at + 1}`;
          return item;
        }),
      );
    },
    floor * 1.5,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(
    await root.evaluate((one) => one.style.getPropertyValue("--nd-option-column")),
    "the list was not measured, so this asks nothing",
  ).not.toBe("");

  /** Where the last row is in sight, from the top of what scrolls the list, and in what it scrolls. */
  const where = (boxed) =>
    root.evaluate((one, boxed) => {
      const scroller = boxed ? document.getElementById("nd-probe-scroller") : document.scrollingElement;
      const top = boxed ? scroller.getBoundingClientRect().top : 0;
      const shown = one.querySelectorAll(".nd-option-item:not([hidden])");
      const row = shown[shown.length - 1].getBoundingClientRect().top - top;
      return { row, scrolled: row + scroller.scrollTop };
    }, boxed);

  for (const boxed of [false, true]) {
    const scroller = boxed ? "a box" : "the window";
    await root.evaluate((one, boxed) => {
      let scroller = document.scrollingElement;
      let top = 0;
      if (boxed) {
        scroller = document.createElement("div");
        scroller.id = "nd-probe-scroller";
        scroller.style.blockSize = `${window.innerHeight / 2}px`;
        scroller.style.overflowY = "auto";
        const above = document.createElement("div");
        const below = document.createElement("div");
        above.style.blockSize = below.style.blockSize = `${window.innerHeight}px`;
        one.before(scroller);
        scroller.append(above, one, below);
        top = scroller.getBoundingClientRect().top;
      }
      // Its last four rows in sight, at the top.
      const last = one.querySelector(".nd-option-item:last-child").getBoundingClientRect();
      scroller.scrollTop += last.bottom - top - last.height * 4;
    }, boxed);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

    for (const times of [1, 2]) {
      for (const change of ["removed", "added", "hidden"]) {
        const said = times === 1 ? change : `${change} twice in one task`;
        const before = await where(boxed);
        await root.evaluate(
          async (one, [change, times]) => {
            const items = one.querySelector(".nd-option-list-items");
            for (let time = 0; time < times; time += 1) {
              // The list's observer answers a change a microtask after it.
              if (time > 0) await Promise.resolve();
              const first = items.querySelector(".nd-option-item:not([hidden])");
              if (change === "removed") first.remove();
              else if (change === "hidden") first.hidden = true;
              else {
                const added = first.cloneNode(true);
                added.removeAttribute("id");
                added.removeAttribute("data-nd-active");
                added.dataset.ndValue = `added-${times}-${time}`;
                items.prepend(added);
              }
            }
          },
          [change, times],
        );
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const after = await where(boxed);
        expect(
          Math.abs(after.scrolled - before.scrolled),
          `in ${scroller}, an option ${said} above moved no row, so this asks nothing`,
        ).toBeGreaterThan(1);
        expect(
          Math.abs(after.row - before.row),
          `in ${scroller}, an option ${said} above moved the rows a reader sees`,
        ).toBeLessThanOrEqual(1);
      }
    }
  }
});

test("in columns a name written wider above what a reader sees, which widens the column, leaves the row they see at the top where it was, as 0.4.3 left it", async ({ page }) => {
  // THE COLUMN IS WRITTEN AFTER THE READ, AND LAID OUT APART FROM THE WAY BACK
  // FROM IT. A measure that finds a column wider writes it once the list is
  // laid out as it was again, and the list is laid out in fewer columns for
  // it, the row at the top of what scrolls it where it was, as 0.4.3 left it.
  // Laid out in one layout with the way back from the read, the column moved
  // a reader at the top of a box by two rows, 51 pixels, in Chromium 150.
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  const root = list(page, "leader");
  const seen = await root.evaluate(async (one) => {
    const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const probe = document.createElement("div");
    probe.style.inlineSize = "var(--noctua-space-64)";
    one.append(probe);
    const floor = probe.getBoundingClientRect().width;
    probe.remove();
    one.closest(".nd-frame").after(one);
    one.style.inlineSize = `${floor * 2.6}px`;
    const items = one.querySelector(".nd-option-list-items");
    const model = items.querySelector(".nd-option-item");
    items.replaceChildren(
      ...Array.from({ length: 60 }, (_, at) => {
        const item = model.cloneNode(true);
        item.removeAttribute("id");
        item.removeAttribute("data-nd-active");
        item.dataset.ndValue = `entry-${at}`;
        item.querySelector(".nd-option-item-label").textContent = `Option ${at + 1}`;
        return item;
      }),
    );
    await document.fonts.ready;
    await frame();
    // A box of its own that scrolls, through which Chromium anchors no
    // scrolling of the window, scrolled down a quarter of the list's rows.
    const scroller = document.createElement("div");
    scroller.style.blockSize = `${window.innerHeight / 2}px`;
    scroller.style.overflowY = "auto";
    const above = document.createElement("div");
    const below = document.createElement("div");
    above.style.blockSize = below.style.blockSize = `${window.innerHeight}px`;
    one.before(scroller);
    scroller.append(above, one, below);
    await frame();
    const top = scroller.getBoundingClientRect().top;
    const rows = [...items.querySelectorAll(".nd-option-item")];
    scroller.scrollTop += rows[rows.length / 4].getBoundingClientRect().top - top - 4;
    await frame();
    const inSight = rows.find((row) => row.getBoundingClientRect().top >= top);
    const at = rows.indexOf(inSight);
    const before = { column: one.style.getPropertyValue("--nd-option-column"), row: inSight.getBoundingClientRect().top - top };
    rows[0].querySelector(".nd-option-item-label").textContent = "Option 1, written again with a name far longer than any other";
    await frame();
    return { at, before, after: { column: one.style.getPropertyValue("--nd-option-column"), row: inSight.getBoundingClientRect().top - top } };
  });
  expect(seen.before.column, "the list was not measured, so this asks nothing").not.toBe("");
  expect(
    Number.parseFloat(seen.after.column),
    "the column came out no wider, so this asks nothing",
  ).toBeGreaterThan(Number.parseFloat(seen.before.column) * 2);
  expect(
    Math.abs(seen.after.row - seen.before.row),
    `the row at the top of the box, option ${seen.at + 1}, moved from ${seen.before.row} to ${seen.after.row}`,
  ).toBeLessThanOrEqual(1);
});

test("in columns a measure keeps a reader where they scrolled to, where names wrap as drawn", async ({ page }) => {
  // THE LIST IS HELD AT ITS SIZE WHILE IT IS READ. A list whose names wrap
  // where it is drawn is shorter laid out as one column on one line, so for
  // the moment of the read what scrolls it, the window or a box, had less to
  // scroll, took back the room a reader had scrolled into, and did not give it
  // back when the list stood at its size again. A reader at the end of a page
  // or of a drawer was moved up by every line the wrapped names took, at any
  // change the list heard, a name written again as it was among them, as a
  // framework writes it. 0.4.0 measured nothing and moved nothing, and an
  // option hidden moves a reader only as far as the end comes up to meet them.
  // The list is the last thing on the page and in the box, so the rows at the
  // end are its own: where the page went on below it, Chromium kept the
  // reader's place by what was below, through the read and back.
  //
  // AND UNDER A POLICY THAT REFUSES INLINE STYLE, AS NOCTUA'S OWN WINDOW HAS
  // (`style-src 'self'`): a hold written as a `style` attribute is refused
  // there, holds nothing and is reported. The box is asked under one. And the
  // list's note keeps the margins a browser gives a paragraph, as on a page
  // with no reset: a hold on the root stopped them passing through its edge,
  // and what followed the root moved by as much.
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  const root = list(page, "leader");
  const floor = await root.evaluate((one) => {
    const probe = document.createElement("div");
    probe.style.inlineSize = "var(--noctua-space-64)";
    one.append(probe);
    const size = probe.getBoundingClientRect().width;
    probe.remove();
    return size;
  });
  await root.evaluate(
    (one, [entries, inline]) => {
      one.closest(".nd-frame").after(one);
      one.dataset.ndSize = "medium";
      one.style.inlineSize = `${inline}px`;
      const items = one.querySelector(".nd-option-list-items");
      const model = items.querySelector(".nd-option-item");
      items.replaceChildren(
        ...Array.from({ length: 40 }, (_, at) => {
          const [key, name] = entries[at % entries.length];
          const item = model.cloneNode(true);
          item.removeAttribute("id");
          item.removeAttribute("data-nd-active");
          item.dataset.ndValue = `entry-${at}`;
          item.querySelector(".nd-option-item-shortcut").textContent = key;
          item.querySelector(".nd-option-item-label").textContent = name;
          return item;
        }),
      );
      // The last option is the active one, as a reader who walked to it left it.
      items.lastElementChild.dataset.ndActive = "true";
      one.querySelector(".nd-option-list-note").style.marginBlock = "revert";
      for (let at = one; at && at !== document.body; at = at.parentElement) {
        for (let next = at.nextElementSibling; next; next = next.nextElementSibling) next.style.display = "none";
      }
    },
    [MENU.en, floor * 0.75],
  );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(
    await root.evaluate((one) => one.style.getPropertyValue("--nd-option-column")),
    "the list was not measured, so this asks nothing",
  ).not.toBe("");
  expect(
    await root.evaluate((one) => {
      const range = document.createRange();
      return [...one.querySelectorAll(".nd-option-item-label")].filter((label) => {
        range.selectNodeContents(label);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
      }).length;
    }),
    "no name wraps where the list is drawn, so this asks nothing",
  ).toBeGreaterThan(0);

  /** How far what scrolls the list is scrolled, and how far it can be. */
  const where = (boxed) =>
    root.evaluate((one, boxed) => {
      const scroller = boxed ? document.getElementById("nd-probe-scroller") : document.scrollingElement;
      return { scrolled: scroller.scrollTop, end: scroller.scrollHeight - scroller.clientHeight };
    }, boxed);

  // The list has no style of the page's own in the window, and a
  // `min-block-size` of the page's own in the box, and a measure leaves each
  // as the page wrote it.
  const own = (boxed) =>
    boxed
      ? {
          style: "min-block-size: var(--noctua-space-1) !important;",
          value: ["var(--noctua-space-1)", "important"],
        }
      : { style: null, value: ["", ""] };
  /** The list's `style` attribute, and its own `min-block-size` with its priority. */
  const styles = () =>
    box(page, "leader").evaluate((items) => ({
      style: items.getAttribute("style"),
      value: [items.style.getPropertyValue("min-block-size"), items.style.getPropertyPriority("min-block-size")],
    }));
  for (const boxed of [false, true]) {
    const scroller = boxed ? "a box, under a policy that refuses inline style" : "the window";
    // At the end of what scrolls it: the window, and a box half its height
    // holding the list at its own end, as a drawer does.
    await root.evaluate(
      (one, [boxed, held]) => {
        let scroller = document.scrollingElement;
        if (boxed) {
          const policy = document.createElement("meta");
          policy.httpEquiv = "Content-Security-Policy";
          policy.content = "style-src 'self'";
          document.head.append(policy);
          window.ndProbeRefused = [];
          document.addEventListener("securitypolicyviolation", (event) => {
            if (event.target?.closest?.(".nd-option-list")) window.ndProbeRefused.push(event.violatedDirective);
          });
          scroller = document.createElement("div");
          scroller.id = "nd-probe-scroller";
          scroller.style.blockSize = `${window.innerHeight / 2}px`;
          scroller.style.overflowY = "auto";
          const above = document.createElement("div");
          above.style.blockSize = `${window.innerHeight}px`;
          one.before(scroller);
          scroller.append(above, one);
          one.querySelector(".nd-option-list-items").style.setProperty("min-block-size", ...held);
        }
        scroller.scrollTop = scroller.scrollHeight;
      },
      [boxed, own(boxed).value],
    );
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    // Put in the box, the list takes another size and is measured as it
    // settles, and that measure keeps the reader at the end too.
    const start = await where(boxed);
    expect(start.scrolled, `${scroller} does not scroll, so this asks nothing`).toBeGreaterThan(0);
    expect(
      start.end - start.scrolled,
      `in ${scroller}, the list measured as it settled moved a reader from the end they scrolled to`,
    ).toBeLessThanOrEqual(1);

    for (const change of ["written again as it was", "marked active again", "hidden"]) {
      const before = await where(boxed);
      await root.evaluate((one, change) => {
        const shown = one.querySelectorAll(".nd-option-item:not([hidden])");
        if (change === "written again as it was") {
          const text = shown[0].querySelector(".nd-option-item-label").firstChild;
          text.data = `${text.data}`;
        } else if (change === "marked active again") {
          one.querySelector('.nd-option-item[data-nd-active="true"]').setAttribute("data-nd-active", "true");
        } else {
          shown[0].hidden = true;
        }
      }, change);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const after = await where(boxed);
      expect(
        Math.abs(after.scrolled - Math.min(before.scrolled, after.end)),
        `in ${scroller}, an option ${change} moved a reader from where they scrolled to`,
      ).toBeLessThanOrEqual(1);
    }
    expect(await styles(), `in ${scroller}, a measure left the list a style other than the page wrote`).toEqual(own(boxed));
  }
  expect(await page.evaluate(() => window.ndProbeRefused), "the page's policy refused what a measure wrote").toEqual([]);
});

test("in columns a measure leaves what the options hold as it was, and counts the words a shadow root draws", async ({
  page,
}) => {
  // A MEASURE ADDS NOTHING TO THE PAGE AND CHANGES NOTHING IN IT. No option the
  // components render holds a control or an element of the page's own, but a
  // page's own markup may. A copy of the list connected for one read was a
  // copy of each: a radio checked in it took the check from the page's own,
  // and an element of the page's own was connected again. And the words an
  // element draws in a shadow root, which no copy carries, were not counted,
  // so their options wrapped in a column too narrow for them. One element here
  // draws its words a microtask after it is connected, as a rendering library
  // does, and one has a shadow root a script attached.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const root = list(page, "leader");
  const floor = await root.evaluate((one) => {
    const probe = document.createElement("div");
    probe.style.inlineSize = "var(--noctua-space-64)";
    one.append(probe);
    const size = probe.getBoundingClientRect().width;
    probe.remove();
    return size;
  });
  await page.evaluate(() => {
    window.ndProbeConnected = 0;
    customElements.define(
      "nd-probe-late",
      class extends HTMLElement {
        connectedCallback() {
          window.ndProbeConnected += 1;
          if (this.shadowRoot) return;
          const shadow = this.attachShadow({ mode: "open" });
          queueMicrotask(() => {
            shadow.textContent = "Words an element draws in its own shadow root, once connected";
          });
        }
      },
    );
    // Every node a measure adds to the page or takes off it, the list's own
    // options aside, which are what this test changes.
    window.ndProbeAdded = [];
    new MutationObserver((records) => {
      for (const record of records) {
        if (record.target.closest?.(".nd-option-list-items")) continue;
        window.ndProbeAdded.push(...[...record.addedNodes, ...record.removedNodes].map((node) => node.nodeName));
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await root.evaluate((one, inline) => {
    one.dataset.ndSize = "medium";
    one.style.inlineSize = `${inline}px`;
    const items = one.querySelector(".nd-option-list-items");
    const model = items.querySelector(".nd-option-item");
    const held = [
      '<input type="radio" name="nd-probe-choice" value="first" checked> First',
      '<input type="radio" name="nd-probe-choice" value="second"> Second',
      "<nd-probe-late></nd-probe-late>",
      '<span class="nd-probe-attached"></span>',
      "Open settings",
      "Open help",
    ];
    items.replaceChildren(
      ...held.map((markup, at) => {
        const item = model.cloneNode(true);
        item.removeAttribute("id");
        item.removeAttribute("data-nd-active");
        item.dataset.ndValue = `entry-${at}`;
        item.querySelector(".nd-option-item-label").innerHTML = markup;
        return item;
      }),
    );
    items
      .querySelector(".nd-probe-attached")
      .attachShadow({ mode: "open" }).textContent = "Words a script wrote in a shadow root it attached itself";
  }, 1000 - 49);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  /** What the page holds, and how the list is drawn: its widest option on one line, laid out where it stands. */
  const facts = () =>
    root.evaluate((one) => {
      const items = one.querySelector(".nd-option-list-items");
      const heights = [...items.querySelectorAll(".nd-option-item")].map((item) => item.getBoundingClientRect().height);
      // An attribute this empties is the page's own, and stays.
      const style = items.getAttribute("style");
      items.style.columnWidth = "auto";
      items.style.inlineSize = "max-content";
      const most = items.getBoundingClientRect().width;
      items.style.removeProperty("column-width");
      items.style.removeProperty("inline-size");
      return {
        first: one.querySelector('input[value="first"]').checked,
        second: one.querySelector('input[value="second"]').checked,
        connected: window.ndProbeConnected,
        added: window.ndProbeAdded,
        style,
        column: Number.parseFloat(one.style.getPropertyValue("--nd-option-column")),
        most,
        tallest: Math.max(...heights),
        line: Math.min(...heights),
      };
    });

  for (const when of ["options changed under it", "enhanced again"]) {
    if (when === "enhanced again") {
      await root.evaluate(async (one) => {
        one.querySelector('input[value="first"]').checked = true;
        const { enhanceOptionLists, releaseOptionLists } = await import("../../assets/option-list.js");
        releaseOptionLists(document);
        enhanceOptionLists(document);
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
    }
    const now = await facts();
    expect(now.most, `${when}: every name fits the floor, so this asks nothing`).toBeGreaterThan(floor);
    expect(now.first, `${when}: the radio the page checked is no longer checked`).toBe(true);
    expect(now.second, `${when}: a radio the page did not check is checked`).toBe(false);
    expect(now.connected, `${when}: an element of the page's own was connected again`).toBe(1);
    expect(now.added, `${when}: a measure added to the page or took off it`).toEqual([]);
    expect(now.style, `${when}: the list's own style, none at first and an empty one after, is not as the page left it`).toBe(when === "enhanced again" ? "" : null);
    expect(now.column, `${when}: the column is not the widest option, words in a shadow root counted`).toBeCloseTo(now.most, 1);
    expect(now.tallest - now.line, `${when}: an option wraps in a column`).toBeLessThanOrEqual(1);
  }
});

test("a narrow window draws the columns as one, and nothing overflows", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const locale of ["en", "pt-BR", "qps"]) {
    await page.goto(url(PAGE.optionList, locale));
    await showParts(page);
    const facts = await list(page, "leader").evaluate((root) => {
      const stage = root.closest(".nd-example-stage") ?? root.parentElement;
      const edge = stage.getBoundingClientRect().right;
      const items = [...root.querySelectorAll(".nd-option-item")].map((one) => one.getBoundingClientRect());
      return {
        columns: new Set(items.map((one) => Math.round(one.left))).size,
        over: items.filter((one) => one.right > edge + 0.5).length,
        // The floor is the token's, read off the page rather than typed here.
        short: items.filter(
          (one) =>
            one.height <
            Number.parseFloat(getComputedStyle(root).getPropertyValue("--noctua-target-min")),
        ).length,
      };
    });
    expect(facts.over, `${locale}: an option runs past its stage`).toBe(0);
    expect(facts.short, `${locale}: an option is a target under the floor`).toBe(0);
    expect(facts.columns, `${locale}: more than two columns in the narrowest window`).toBeLessThanOrEqual(2);
  }
});

test("every size is a target no smaller than the floor", async ({ page }) => {
  await open(page);
  const floor = await page.evaluate(() =>
    Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--noctua-target-min"),
    ),
  );
  expect(floor, "the page declares no smallest target").toBeGreaterThan(0);
  const heights = await page.evaluate(() =>
    [...document.querySelectorAll(".nd-option-item")].map((one) => one.getBoundingClientRect().height),
  );
  expect(heights.length).toBeGreaterThan(10);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(floor);
});

test("the active row is told apart without colour, and moving it moves no name", async ({ page }) => {
  await open(page);
  const rows = list(page, "walk").locator(".nd-option-item");
  const before = await rows.evaluateAll((all) =>
    all.map((one) => one.querySelector(".nd-option-item-label").getBoundingClientRect().left),
  );
  await box(page, "walk").focus();
  await page.keyboard.press("ArrowDown");
  const after = await rows.evaluateAll((all) =>
    all.map((one) => one.querySelector(".nd-option-item-label").getBoundingClientRect().left),
  );
  // The bar's room is always there, so no name moves when the bar arrives.
  expect(after).toEqual(before);

  // THE BAR IS A SHAPE. With the fill taken away the active row still differs
  // from the row beside it, on its leading edge, where the bar is.
  await page.addStyleTag({ content: `.nd-option-item { background: transparent !important; }` });
  const strip = async (row) => {
    const at = await row.boundingBox();
    return page.screenshot({ clip: { x: at.x, y: at.y + 2, width: 6, height: at.height - 4 } });
  };
  const on = await strip(active(page, "walk"));
  const off = await strip(rows.first());
  expect(await differing(page, on, off), "the active row draws no bar").toBeGreaterThan(0);
});

test("a second seat's place in a list is drawn exactly as the keyboard's own", async ({ page }) => {
  // The mark is one attribute on one option, so a second seat's keyboard in
  // the same list had nowhere to be written: an interface drew it as a focus
  // on the option, which the stylesheet draws round the list. `seats.js`
  // writes `data-nd-seat-option`, and the rule that draws the mark draws it.
  await open(page);
  await page.mouse.move(0, 0);
  const items = box(page, "walk");
  const option = list(page, "walk").locator('[data-nd-value="help"]');
  const other = list(page, "walk").locator('[data-nd-value="sidebar"]');
  await items.scrollIntoViewIfNeeded();
  const seat = (target, on) =>
    target.evaluate(async (element, placed) => {
      const tag = document.querySelector('script[type="module"][src*="shell.js"]');
      const seats = await import(new URL("seats.js", tag.src).href);
      seats.seatOption("2", placed ? element : null);
    }, on);
  const mark = (target, on) =>
    target.evaluate((element, placed) => {
      if (placed) element.setAttribute("data-nd-active", "true");
      else element.removeAttribute("data-nd-active");
    }, on);

  await expect(active(page, "walk")).toHaveCount(0);
  const rest = await items.screenshot();

  await mark(option, true);
  const own = await items.screenshot();
  await mark(option, false);

  await seat(option, true);
  await expect(option).toHaveAttribute("data-nd-seat-option", "2");
  const second = await items.screenshot();
  expect(await differing(page, own, rest), "the active option is drawn like the rest").toBeGreaterThan(0);
  expect(await differing(page, own, second), "a second seat's option is not drawn as the mark is").toBe(0);

  // Two seats on two options are two rows drawn, and neither is the other's.
  await mark(other, true);
  const both = await items.screenshot();
  expect(await differing(page, both, second), "the keyboard's own option is not drawn beside a seat's").toBeGreaterThan(0);
  await seat(option, false);
  await expect(option).not.toHaveAttribute("data-nd-seat-option");
  const one = await items.screenshot();
  expect(await differing(page, both, one), "a seat that left is still drawn").toBeGreaterThan(0);
});

for (const scheme of ["light", "dark"]) {
  test(`matched letters stay readable on the active row, in ${scheme}`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: scheme });
    const page = await context.newPage();
    await open(page);
    // The hero's first row is active and carries the first two tones
    // (`NOCTUA.md §12.4`: the selected item keeps its match colours).
    const row = active(page, "overview-commands");
    await expect(row).toBeVisible();
    for (const word of ["1", "2"]) {
      const mark = row.locator(`mark[data-nd-word="${word}"]`).first();
      const { min, max } = await extremes(page, await mark.screenshot());
      expect(contrast(min, max), `word ${word} on the active row, ${scheme}`).toBeGreaterThanOrEqual(4.5);
    }
    // And the plain letters of the same name, on the row's own fill.
    const label = row.locator(".nd-option-item-label");
    const { min, max } = await extremes(page, await label.screenshot());
    expect(contrast(min, max), `the name on the active row, ${scheme}`).toBeGreaterThanOrEqual(4.5);
    await context.close();
  });
}

test("the selected option draws a tick, and only the selected one", async ({ page }) => {
  await open(page);
  const states = list(page, "states");
  await expect(states.locator('[aria-selected="true"] .nd-option-item-mark svg')).toBeVisible();
  await expect(states.locator(".nd-option-item-mark")).toHaveCount(1);
});

test("an empty list shows its sentence in every locale, and a group with nothing takes no room", async ({
  page,
}) => {
  for (const locale of ["en", "pt-BR"]) {
    await open(page, locale);
    const empty = list(page, "nothing");
    await expect(empty.locator(".nd-option-list-empty")).toBeVisible();
    await expect(empty.locator(".nd-option-list-items")).toBeHidden();
    // Every other list keeps the sentence to itself.
    await expect(list(page, "walk").locator(".nd-option-list-empty")).toHaveCount(0);
  }
  const group = list(page, "grouped").locator(".nd-option-group").first();
  await expect(group).toBeVisible();
  await group.evaluate((one) => {
    for (const option of one.querySelectorAll(".nd-option-item")) option.hidden = true;
  });
  await expect(group).toBeHidden();
  // Hiding every option of the list is the empty list again.
  await list(page, "walk").evaluate((root) => {
    for (const option of root.querySelectorAll(".nd-option-item")) option.hidden = true;
  });
  await expect(box(page, "walk")).toBeHidden();
});

test("a key an input method is using walks nothing and chooses nothing", async ({ page }) => {
  await open(page);
  await listen(page);
  // THE KEYS AS AN INPUT METHOD SENDS THEM: with the code an engine reports for
  // a key the input method took, marked as composing or not. WebKit, the
  // engine of the interface's window, sends the Enter that commits a
  // composition after `compositionend`, not composing, with that code. The mark
  // alone is not one: `composition.spec.js`.
  const composed = (el) => {
    let prevented = 0;
    for (const init of [
      { key: "Enter", keyCode: 229 },
      { key: "Enter", keyCode: 229, isComposing: true },
      { key: "ArrowDown", keyCode: 229 },
    ]) {
      const event = new KeyboardEvent("keydown", { ...init, bubbles: true, cancelable: true });
      el.dispatchEvent(event);
      if (event.defaultPrevented) prevented += 1;
    }
    return prevented;
  };

  // FROM A CONTROL THAT NAMES THE LIST, with an option active.
  const input = page.locator("#example-option-list-box");
  await input.focus();
  await input.press("ArrowDown");
  expect(await input.evaluate(composed), "a key the input method had was taken from it").toBe(0);
  await expect(active(page, "driven")).toHaveAttribute("data-nd-value", "settings");

  // AND FROM THE LIST ITSELF.
  await box(page, "walk").focus();
  const from = await active(page, "walk").getAttribute("data-nd-value");
  expect(await box(page, "walk").evaluate(composed), "a key the input method had was taken from it").toBe(0);
  await expect(active(page, "walk")).toHaveAttribute("data-nd-value", from);
  expect(
    (await page.evaluate(() => window.heard)).filter(([type]) => type === "nd-option-choose"),
    "an input method's Enter chose an option",
  ).toEqual([]);
});

/**
 * Where the active option of the list `name` is: how far inside its list's own
 * box and inside the part of the window the site's sticky header leaves, at
 * each end, and how far the page and the box have scrolled. A negative room is
 * that much of the option out of sight.
 */
const seen = (page, name) =>
  box(page, name).evaluate((el) => {
    const option = el.querySelector('[data-nd-active="true"]').getBoundingClientRect();
    const frame = el.getBoundingClientRect();
    const header = document.querySelector(".nd-header")?.getBoundingClientRect().bottom ?? 0;
    return {
      page: window.scrollY,
      scrolled: el.scrollTop,
      box: [option.top - frame.top, frame.bottom - option.bottom],
      window: [option.top - Math.max(header, 0), window.innerHeight - option.bottom],
    };
  });

/**
 * Holds an option inside a box: `room` is `[above, below]`, from `seen`.
 *
 * LESS THAN A PIXEL OUT IS IN. At this suite's device scale a scroll offset is
 * a whole pixel, and Chrome reaches one by dropping the fraction, not by
 * rounding: an option whose foot fell at 1768.70 in the page was brought to a
 * window scrolled to 1048, and 0.70 of a pixel of it stayed below the window.
 * A box at the end of its travel keeps the same kind of remainder, because its
 * scroll height is a whole pixel too. Where the foot falls depends on every
 * line above it, so on the face the machine draws them in, and half a pixel
 * passed here by luck (0.47) and failed on a runner. A whole pixel out is an
 * option the walk left behind, which is what this asks: before the page moved
 * at all, the option two arrows down ended 11 pixels below a 240-pixel window.
 */
function inside(room, what) {
  expect(room[0], `${what}: the option is cut off above`).toBeGreaterThan(-1);
  expect(room[1], `${what}: the option is cut off below`).toBeGreaterThan(-1);
}

test("walking a list moves the box that scrolls it, and the page only as far as the option needs", async ({
  page,
}) => {
  await open(page);
  const items = box(page, "walk");
  // A LIST TALLER THAN ITS BOX, as a command list in a drawer is, and a page
  // scrolled so that only the top of that box is in the window.
  await items.evaluate((el) => {
    el.style.maxBlockSize = "var(--noctua-space-16)";
    el.style.overflowY = "auto";
  });
  await items.focus();
  await page.evaluate(() => {
    const box = document.querySelector('[data-nd-option-list="walk"] .nd-option-list-items');
    window.scrollTo(0, box.getBoundingClientRect().top + window.scrollY - window.innerHeight + 12);
  });
  const before = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("End");
  await expect(active(page, "walk")).toHaveCount(1);
  const end = await seen(page, "walk");
  // The box was scrolled to the option, and the option is in it.
  expect(end.scrolled, "the list's own box did not scroll to the option").toBeGreaterThan(0);
  inside(end.box, "End, in the list's box");
  // AND IN THE WINDOW, which the page moved to by the least way: the option's
  // foot is at the window's.
  inside(end.window, "End, in the window");
  expect(end.page, "the option left the window and the page stayed").toBeGreaterThan(before);
  expect(end.window[1], "the page moved further than the option needed").toBeLessThanOrEqual(1);

  // A MOVE THE WINDOW ALREADY SHOWS moves the box alone.
  await page.keyboard.press("ArrowUp");
  const up = await seen(page, "walk");
  inside(up.box, "the up arrow, in the list's box");
  inside(up.window, "the up arrow, in the window");
  expect(up.page, "a move inside the window scrolled the page").toBe(end.page);
});

test("where only the page scrolls a list, a walk keeps the active option in the window", async ({ page }) => {
  // The interface's smallest window, and a list as long as a caller's.
  await page.setViewportSize({ width: 320, height: 240 });
  await open(page);
  const items = box(page, "walk");
  await items.evaluate((el) => {
    for (let at = 0; at < 9; at += 1) {
      const option = el.lastElementChild.cloneNode(true);
      option.removeAttribute("id");
      option.removeAttribute("data-nd-active");
      option.dataset.ndValue = `more-${at}`;
      el.append(option);
    }
  });
  const count = await list(page, "walk").locator(".nd-option-item").count();
  // The list starts half way down the window, so the walk runs off its foot.
  await items.evaluate((el) => {
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2);
    el.focus({ preventScroll: true });
  });
  await expect(active(page, "walk")).toHaveCount(1);
  const start = await seen(page, "walk");
  expect(start.scrolled, "the list has a box of its own that scrolls").toBe(0);

  let moved = false;
  for (let step = 1; step < count; step += 1) {
    const from = (await seen(page, "walk")).page;
    await page.keyboard.press("ArrowDown");
    const at = await seen(page, "walk");
    inside(at.window, `down to option ${step + 1} of ${count}`);
    if (at.page !== from) {
      moved = true;
      expect(at.window[1], `down to option ${step + 1}: the page moved further than it needed`).toBeLessThanOrEqual(1);
    }
  }
  expect(moved, "the walk never reached the foot of the window").toBe(true);

  // AND BACK UP, past the header that sticks to the top of the window.
  await page.keyboard.press("Home");
  const home = await seen(page, "walk");
  inside(home.window, "Home, below the header");
  expect(home.window[0], "Home: the page moved further than it needed").toBeLessThanOrEqual(1);
});

test("a released list answers no key, and can be enhanced again", async ({ page }) => {
  await open(page);
  await page.evaluate(async () => {
    const { releaseOptionLists } = await import("../../assets/option-list.js");
    releaseOptionLists(document);
  });
  await box(page, "walk").focus();
  await page.keyboard.press("ArrowDown");
  await expect(active(page, "walk")).toHaveCount(0);
  await page.evaluate(async () => {
    const { enhanceOptionLists } = await import("../../assets/option-list.js");
    enhanceOptionLists(document);
  });
  await page.keyboard.press("ArrowDown");
  await expect(active(page, "walk")).toHaveCount(1);
});

test("with the script blocked it is a named list, and nothing is hidden", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url(PAGE.optionList));
  // The page's own first example: the folds under it stay shut with no script.
  const first = list(page, "overview-commands");
  await expect(first.locator('ul[role="listbox"][aria-label]')).toBeVisible();
  await expect(first.locator('[role="group"]')).toHaveCount(2);
  for (const option of await first.locator('[role="option"]').all()) await expect(option).toBeVisible();
  // It has options, so the sentence it would say with none stays put away.
  await expect(first.locator(".nd-option-list-empty")).toBeHidden();
  await context.close();
});

test("with the script blocked a list in columns has columns at the floor, as many as its width holds", async ({
  browser,
}) => {
  // WITH NO SCRIPT A COLUMN IS THE FLOOR, as in 0.4.0. On a list that asks to
  // fit, a column is the larger of the floor and the width
  // `dist/option-list.js` measures, and with no script nothing measures. So
  // the property it writes is declared as the floor on the list that asks: a
  // `var()` of one declared nowhere drops the whole width, and every list in
  // columns draws as one tall column. The page's list in columns asks.
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(url(PAGE.optionList));
  const lists = await page.locator('.nd-option-list[data-nd-layout="columns"]').evaluateAll((all) =>
    all.map((root) => {
      const items = root.querySelector(".nd-option-list-items");
      const probe = document.createElement("div");
      probe.style.inlineSize = "var(--noctua-space-64)";
      root.append(probe);
      const floor = probe.getBoundingClientRect().width;
      probe.remove();
      const style = getComputedStyle(items);
      const gap = Number.parseFloat(style.columnGap);
      return {
        name: root.dataset.ndOptionList,
        fits: root.dataset.ndFit === "true",
        floor,
        column: Number.parseFloat(style.columnWidth),
        // How many columns at the floor the list's width holds.
        holds: Math.floor((items.getBoundingClientRect().width + gap) / (floor + gap)),
        columns: new Set([...items.querySelectorAll(".nd-option-item")].map((item) => Math.round(item.getBoundingClientRect().left))).size,
      };
    }),
  );
  expect(lists.length, "the page has no list in columns, so this asks nothing").toBeGreaterThan(0);
  expect(lists.filter((one) => one.fits).length, "no list in columns asks to fit, so this asks nothing").toBeGreaterThan(0);
  expect(lists.filter((one) => one.holds > 1).length, "no list holds two columns, so this asks nothing").toBeGreaterThan(0);
  for (const one of lists) {
    expect(one.floor, `${one.name}: the page declares no floor`).toBeGreaterThan(0);
    expect(one.column, `${one.name}: a column with no script is not the floor`).toBeCloseTo(one.floor, 1);
    if (one.holds > 1) expect(one.columns, `${one.name}: a list that holds ${one.holds} columns draws one`).toBeGreaterThan(1);
  }
  await context.close();
});

test("in columns a list that fits clips what hangs out of it only while it is read", async ({ page }) => {
  // THE LIST AND ITS ROOT CLIP FOR THE MOMENT OF A READ, so what a page hangs
  // on an option past the list's edge, a mark in the margin or a panel beside
  // it, is drawn and pressed there as it was on a list 0.4.3 measured.
  await open(page);
  const seen = await list(page, "leader").evaluate(async (one) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const option = one.querySelector(".nd-option-item");
    option.style.position = "relative";
    const mark = document.createElement("span");
    Object.assign(mark.style, { position: "absolute", insetBlockStart: "0", insetInlineEnd: "calc(100% + var(--noctua-space-4))", inlineSize: "var(--noctua-space-2)", blockSize: "var(--noctua-space-2)" });
    option.append(mark);
    mark.scrollIntoView({ block: "center" });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const { left, right, top, bottom } = mark.getBoundingClientRect();
    return {
      measured: one.style.getPropertyValue("--nd-option-column") !== "",
      past: right <= one.getBoundingClientRect().left + 0.5,
      hit: document.elementFromPoint((left + right) / 2, (top + bottom) / 2) === mark,
    };
  });
  expect(seen, "a mark in the list's margin").toEqual({ measured: true, past: true, hit: true });
});

test("in columns a measure reaches nothing that scrolls the list, down or across", async ({ page }) => {
  // THE READ STAYS IN THE LIST'S OWN BOX. A list that fits is read as one
  // column as wide as its widest name, and one column is taller than two: held
  // at its least alone, it grew for the read, the box that scrolled it had
  // more to scroll, and where scrollbars take room that box drew one, the
  // list was laid out again beside it, and a column fewer fitted. In WebKitGTK
  // 2.52.4 at a zoom of 1.04 a leader menu of seven in a drawer 166 pixels
  // tall was drawn in one column 280 tall beside a scrollbar of 20, where two
  // columns 160 tall fitted with none. A name wider than the room did the same
  // across. So through every read the box that scrolls the list is as tall and
  // as wide to scroll as it was drawn: with room for two columns, with less
  // room than the widest name, and where the page holds the list's root shorter
  // than the list, which runs out of it: clipped by that root, what ran out was
  // no more to scroll for the read, and a reader at the end was back at the
  // start.
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const root = list(page, "leader");
  await root.evaluate((one, entries) => {
    one.dataset.ndSize = "medium";
    const items = one.querySelector(".nd-option-list-items");
    const model = items.querySelector(".nd-option-item");
    items.replaceChildren(
      ...entries.map(([key, name], at) => {
        const item = model.cloneNode(true);
        item.removeAttribute("id");
        item.removeAttribute("data-nd-active");
        item.dataset.ndValue = `entry-${at}`;
        item.querySelector(".nd-option-item-shortcut").textContent = key;
        item.querySelector(".nd-option-item-label").textContent = name;
        return item;
      }),
    );
    const holder = document.createElement("div");
    holder.style.overflowY = "auto";
    one.before(holder);
    holder.append(one);
  }, MENU.en);
  await page.evaluate(() => document.fonts.ready);
  const reads = await root.evaluate(async (one) => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const holder = one.parentElement;
    const items = one.querySelector(".nd-option-list-items");
    const label = items.querySelector(".nd-option-item-label");
    await frames();
    const style = getComputedStyle(items);
    const column = Number.parseFloat(style.columnWidth);
    const gap = Number.parseFloat(style.columnGap) || 0;
    const scrolls = () => ({ down: holder.scrollHeight, across: holder.scrollWidth });
    const seen = [];
    let where = "";
    let drawn = null;
    const set = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      set.call(this, name, value);
      if (name === "data-nd-measuring" && this === items && where) seen.push({ where, drawn, read: scrolls() });
    };
    try {
      for (const [name, inline, held] of [
        // A gap over two columns, so the room holds two at any rounding.
        ["room for two columns", 2 * (column + gap), ""],
        ["less room than its widest name", column * 0.75, ""],
        ["a root shorter than the list", 2 * (column + gap), "var(--noctua-space-8)"],
      ]) {
        holder.style.inlineSize = `${inline}px`;
        holder.style.blockSize = "";
        await frames();
        // Shorter than one column and no shorter than the list is drawn, but
        // where its root is: there it scrolls what runs out of the root.
        holder.style.blockSize = `${one.getBoundingClientRect().height * (held ? 0.5 : 1.25)}px`;
        one.style.blockSize = held;
        await frames();
        drawn = scrolls();
        // A name written again as it was, as a framework writes it, is heard
        // and measured.
        where = name;
        label.textContent = `${label.textContent}`;
        await frames();
        where = "";
      }
    } finally {
      Element.prototype.setAttribute = set;
    }
    return seen;
  });
  for (const name of ["room for two columns", "less room than its widest name", "a root shorter than the list"]) {
    const these = reads.filter((one) => one.where === name);
    expect(these.length, `${name}: the list is measured`).toBeGreaterThan(0);
    for (const one of these) expect(one.read, `${name}: what scrolls the list, through the read`).toEqual(one.drawn);
  }
});

/** 0.4.3's `dist/option-list.js`, copied byte for byte from the release. */
const SCRIPT_043 = readFileSync(new URL("./option-list-0.4.3.js", import.meta.url), "utf8");

/** 0.4.3's option-list band (`tests/browser/option-list-0.4.3.css`). */
const V043 = released("option-list-0.4.3.css");

/** Where a page of the site's own sheets, a list and nothing else is served. */
const BARE = "/nd-probe-bare.html";

/** The leader menu, in columns and asking to fit, as an interface writes it. */
const LEADER = `<div class="nd-option-list" data-nd-option-list="probe" data-nd-layout="columns" data-nd-size="medium" data-nd-fit="true" data-nd-ring="over">
<ul class="nd-option-list-items" id="nd-probe" role="listbox" aria-label="Leader" tabindex="0">${MENU.en
  .map(
    ([key, name], at) =>
      `<li class="nd-option-item" role="option" data-nd-value="entry-${at}"><span class="nd-option-item-shortcut">${key}</span><span class="nd-option-item-text"><span class="nd-match-text nd-option-item-label">${name}</span></span></li>`,
  )
  .join("")}</ul>
<p class="nd-option-list-note" role="status"></p>
</div>`;

/**
 * A window as an application lays one out: a flex column, the work, and
 * under it a drawer whose share is a ceiling, its content the box that
 * scrolls the menu, as Noctua's own window holds its leader menu.
 */
const WINDOW = `<main id="nd-probe-window" style="display: flex; flex-direction: column; block-size: 100vh">
<div style="flex: 1 1 0; overflow: hidden"></div>
<div class="nd-drawer" role="region" aria-label="Probe" data-nd-drawer="probe" data-nd-side="bottom" data-nd-collapsed="false" data-nd-share="33" data-nd-ceiling="true">
<div class="nd-drawer-panel"><div id="nd-probe-content">${LEADER}</div></div>
</div>
</main>`;

/**
 * `WINDOW` with the menu in a wrapper that clips with `clip`, as a card that
 * clips its corners does, and as the frame each of the site's examples sits
 * in does, with a margin, a border and a padding of its own, and no wider than
 * what holds it, `max-inline-size: 100%`, a cap in per cent, which is no width
 * the wrapper stands at. The box that scrolls the menu is looked for past it,
 * so the menu is freed beside the drawer's scrollbar as it is with no wrapper.
 * And that box has a margin, a border and a padding too, and the menu's root
 * a padding outside its width.
 */
const WINDOW_CLIPPED = `<style>
#nd-probe-content { margin-inline: var(--noctua-space-1); border-inline: medium solid; padding-inline: var(--noctua-space-2) }
#nd-probe-content .nd-option-list { box-sizing: content-box; inline-size: auto; padding-inline: var(--noctua-space-1) }
</style>${WINDOW}`.replace(
  `<div id="nd-probe-content">${LEADER}</div>`,
  `<div id="nd-probe-content"><div style="overflow: clip; max-inline-size: 100%; margin-inline: var(--noctua-space-2); border-inline: medium solid; padding-inline: var(--noctua-space-1)">${LEADER}</div></div>`,
);

/** The menu where the page scrolls it, under a box the page keeps above it, in a box its note's margins stay inside. */
const PAGE_SCROLLED = `<div id="nd-probe-above"></div><div id="nd-probe-page" style="display: flow-root">${LEADER}</div>`;

/**
 * Opens a page that links the site's own sheets, holds `body` in the type
 * Noctua's own window gives its body and enhances its lists, with 0.4.3's option-list band and script in place of this release's
 * where `as043`, with no `<!doctype html>` where `quirks`, its faces waited
 * for and drawn when they come, and every error the window says kept in
 * `ndErrors`.
 */
async function openBare(page, body, as043 = false, quirks = false) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("**/fonts.css", async (route) => {
    const response = await route.fetch();
    const sheet = await response.text();
    await route.fulfill({ response, body: sheet.replaceAll("font-display: optional", "font-display: block") });
  });
  if (as043) {
    const { released: asIn043 } = servedAndReleased(V043);
    await page.route(
      (at) => at.pathname === "/components.css",
      (route) => route.fulfill({ status: 200, contentType: "text/css", body: asIn043 }),
    );
    await page.route(
      (at) => at.pathname === "/assets/option-list.js",
      (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: SCRIPT_043 }),
    );
  }
  await page.goto(url(PAGE.optionList, "en"));
  const { root, head } = await page.evaluate(() => ({
    root: [...document.documentElement.attributes]
      .filter((one) => one.name === "lang" || one.name === "dir" || one.name.startsWith("data-"))
      .map((one) => ` ${one.name}="${one.value}"`)
      .join(""),
    head: [...document.querySelectorAll('link[rel="stylesheet"]')]
      .map((one) => new URL(one.href).pathname)
      .filter((path) => path !== "/assets/shell.css")
      .map((path) => `<link rel="stylesheet" href="${path}">`)
      .join(""),
  }));
  await page.route(
    (at) => at.pathname === BARE,
    (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/html",
        body: `${quirks ? "" : "<!DOCTYPE html>"}<html${root}><head><meta charset="utf-8">${head}</head><body style="margin: 0; font-family: var(--noctua-font-ui); font-size: var(--noctua-size-body); line-height: var(--noctua-leading-body)">${body}<script>window.ndErrors = []; addEventListener("error", (event) => window.ndErrors.push(String(event.message)));</script><script type="module">const { enhanceOptionLists } = await import("/assets/option-list.js"); enhanceOptionLists(); window.ndEnhanced = true;</script></body></html>`,
      }),
  );
  await page.goto(BARE);
  await page.waitForFunction(() => window.ndEnhanced === true || window.ndErrors.length > 0);
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

/**
 * Walks `WINDOW` through what may bring a scrollbar for a moment, as wide as
 * two columns, a gap and half the scrollbar the browser draws, and reads it
 * after each step as `kind` says: `facts`, what a reader sees of the menu, or
 * `boxes`, every box and attribute of every part and where its box scrolls.
 */
function walkWindow(page, kind) {
  return page.evaluate(async (kind) => {
    const frames = (count = 2) =>
      new Promise((done) => {
        const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
        next(count);
      });
    const settle = async () => {
      await frames();
      await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
      await frames(4);
    };
    const frame = document.getElementById("nd-probe-window");
    const drawer = frame.querySelector(".nd-drawer");
    const content = document.getElementById("nd-probe-content");
    const one = content.querySelector(".nd-option-list");
    const items = one.querySelector(".nd-option-list-items");
    const label = items.querySelector(".nd-option-item-label");
    // Every read the script makes lays the list out on one line.
    let measured = 0;
    new MutationObserver((records) => {
      measured += records.filter((record) => record.oldValue === null).length;
    }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
    // The scrollbar this browser draws, read off a box of its own.
    const probe = document.createElement("div");
    probe.style.overflowY = "scroll";
    document.body.append(probe);
    const bar = probe.offsetWidth - probe.clientWidth;
    probe.remove();
    await settle();
    const style = getComputedStyle(items);
    const column = Number.parseFloat(style.columnWidth);
    const gap = Number.parseFloat(style.columnGap) || 0;
    // What the boxes around the menu take of the window, and the borders of
    // the one that scrolls it.
    const around = frame.getBoundingClientRect().width - items.getBoundingClientRect().width;
    const borders = () => {
      const { borderLeftWidth, borderRightWidth } = getComputedStyle(content);
      return Number.parseFloat(borderLeftWidth) + Number.parseFloat(borderRightWidth);
    };
    const own = borders();
    // IN THE BAND: room for two columns with no scrollbar, and for one beside it.
    const wide = around + 2 * column + gap + bar / 2;
    frame.style.inlineSize = `${wide}px`;
    let scrolledTo = null;
    let idle = 0;
    // What a name written again costs: the reads from the write to the end
    // of the step, or none where the step writes none.
    let rewrittenAt = null;
    let written = null;
    const read = (name) => {
      if (kind === "boxes") {
        const corner = frame.getBoundingClientRect();
        return [
          name,
          [frame, ...frame.querySelectorAll("*")].map((part) => {
            const box = part.getBoundingClientRect();
            return [
              `${part.localName}.${part.className}`,
              [box.left - corner.left, box.top - corner.top, box.width, box.height]
                .map((length) => Math.round(length * 1000) / 1000)
                .join(","),
              [...part.attributes].map((at) => `${at.name}=${at.value}`).sort().join(" "),
            ].join(" ");
          }),
          `scrolled ${content.scrollTop},${content.scrollLeft} of ${content.scrollHeight},${content.scrollWidth}`,
        ];
      }
      return {
        name,
        bar: Math.round(content.offsetWidth - borders() - content.clientWidth),
        scrolls: content.scrollHeight > content.clientHeight,
        columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
        scrolledTo,
        top: content.scrollTop,
        measured: idle,
        written,
      };
    };
    const out = [];
    const step = async (name, change) => {
      scrolledTo = null;
      rewrittenAt = null;
      await change();
      await settle();
      written = rewrittenAt === null ? null : measured - rewrittenAt;
      // And what it reads once nothing changes: ten frames more.
      const from = measured;
      await frames(10);
      idle = measured - from;
      out.push(read(name));
    };
    // A name written again as it was, as a framework writes it, which is
    // heard and measured.
    const rewrite = () => {
      rewrittenAt = measured;
      label.textContent = `${label.textContent}`;
    };
    // To the end of what the box scrolls, and a name written again.
    const atTheEnd = async () => {
      content.scrollTop = content.scrollHeight;
      await frames();
      scrolledTo = content.scrollTop;
      rewrite();
    };
    await step("as first drawn", () => {});
    await step("a smaller share, where it scrolls", () => {
      drawer.dataset.ndShare = "20";
    });
    await step("there, scrolled to the end, a name written again", atTheEnd);
    await step("its share again", () => {
      drawer.dataset.ndShare = "33";
    });
    await step("its share again while it moved", async () => {
      drawer.dataset.ndShare = "20";
      await frames(3);
      drawer.dataset.ndShare = "33";
    });
    await step("shut and opened", async () => {
      drawer.dataset.ndCollapsed = "true";
      await settle();
      drawer.dataset.ndCollapsed = "false";
    });
    await step("a shorter window, then a taller one", async () => {
      frame.style.blockSize = "60vh";
      await settle();
      frame.style.blockSize = "100vh";
    });
    await step("a narrower window, then a wider one", async () => {
      frame.style.inlineSize = `${around + column + gap}px`;
      await settle();
      frame.style.inlineSize = `${wide}px`;
    });
    // A FRACTION TOO NARROW FOR TWO COLUMNS, NO SCROLLBAR OR ONE, by less
    // than the box rounds the room inside it down by, so a scrollbar read in
    // full would count a column more.
    const two = around + 2 * column + gap;
    const fraction = two - Math.floor(two);
    const short = (Math.max(0, fraction - 0.5) + fraction / 2) / 2;
    await step("a box a fraction too narrow for two columns, with no scrollbar or one", async () => {
      frame.style.inlineSize = `${two - short}px`;
      await settle();
      rewrite();
    });
    // And a box whose borders are no scrollbar's.
    await step("a box with borders, too narrow inside them for two columns, with no scrollbar or one", async () => {
      content.style.borderInline = "medium solid";
      frame.style.inlineSize = `${two + borders() - own - 0.75}px`;
      await settle();
      rewrite();
    });
    await step("a box that always shows its scrollbar, scrolled to the end, a name written again", async () => {
      content.style.borderInline = "";
      frame.style.inlineSize = `${wide}px`;
      content.style.overflowY = "scroll";
      await settle();
      await atTheEnd();
    });
    await step("a box whose gutter stays, scrolled to the end, a name written again", async () => {
      content.style.overflowY = "";
      content.style.scrollbarGutter = "stable";
      await settle();
      await atTheEnd();
    });
    return { bar, fraction, out, errors: window.ndErrors };
  }, kind);
}

/**
 * Walks `PAGE_SCROLLED` through a window two columns, a gap and half the
 * page's scrollbar wide and made narrower and wide again, a window the menu
 * in one column overflows and in two does not, and reads it after each step
 * as `walkWindow` does.
 */
async function walkPage(page, kind) {
  const { column, gap, bar, two } = await page.evaluate(() => {
    const items = document.querySelector(".nd-option-list-items");
    window.ndMeasured = 0;
    new MutationObserver((records) => {
      window.ndMeasured += records.filter((record) => record.oldValue === null).length;
    }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
    const style = getComputedStyle(items);
    const probe = document.createElement("div");
    probe.style.overflowY = "scroll";
    document.body.append(probe);
    const bar = probe.offsetWidth - probe.clientWidth;
    probe.remove();
    return {
      column: Number.parseFloat(style.columnWidth),
      gap: Number.parseFloat(style.columnGap) || 0,
      bar,
      two: document.getElementById("nd-probe-page").getBoundingClientRect().height,
    };
  });
  const height = 600;
  // Above the menu, what leaves `spare` pixels under two columns.
  const above = (spare) =>
    page.evaluate((length) => {
      document.getElementById("nd-probe-above").style.blockSize = `${length}px`;
    }, height - two - spare);
  await above(Math.ceil(two) - two + 4);
  const wide = Math.ceil(2 * column + gap + bar / 2);
  const out = [];
  const step = async (name, ...widths) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
    }
    out.push(
      await page.evaluate(
        async ([name, kind]) => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          // And what it reads once nothing changes: ten frames more.
          const from = window.ndMeasured;
          await frames(10);
          const measured = window.ndMeasured - from;
          const page = document.documentElement;
          const items = document.querySelector(".nd-option-list-items");
          if (kind === "boxes") {
            return [
              name,
              [document.body, ...document.body.querySelectorAll("*")].map((part) => {
                const box = part.getBoundingClientRect();
                return [
                  `${part.localName}.${part.className}`,
                  [box.left, box.top, box.width, box.height].map((length) => Math.round(length * 1000) / 1000).join(","),
                  [...part.attributes].map((at) => `${at.name}=${at.value}`).sort().join(" "),
                ].join(" ");
              }),
              `scrolled ${page.scrollTop} of ${page.scrollHeight}`,
            ];
          }
          return {
            name,
            bar: innerWidth - page.clientWidth,
            scrolls: page.scrollHeight > page.clientHeight,
            columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
            measured,
          };
        },
        [name, kind],
      ),
    );
  };
  await step("as the page first draws it", wide);
  await step("a narrower window", Math.round(column));
  await step("a wider window again", wide);
  await above(1);
  await step("a window two columns fill to a pixel of, made narrower and wide again", Math.round(column), wide);
  return { bar, out, errors: await page.evaluate(() => window.ndErrors) };
}

test("where scrollbars take no room, a list in a drawer or the page is drawn and written as 0.4.3 drew and wrote it", async ({
  browser,
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE READ CHANGED, AND NOTHING A READER SEES WHERE A SCROLLBAR TAKES NO
  // ROOM. The menu in a drawer and the menu the page scrolls, driven with this
  // release's sheet and script on one side and 0.4.3's band
  // (`tests/browser/option-list-0.4.3.css`) and script
  // (`tests/browser/option-list-0.4.3.js`) on the other, each page in its own
  // context, with the scrollbars hidden, as the suite draws them, and as
  // overlays: every box of every part, every attribute either writes and where
  // what scrolls the menu stands, after each step, the same.
  test.setTimeout(120_000);
  const overlay = await playwright[browserName].launch({
    ...launchOptions,
    args: [...(launchOptions.args ?? []), OVERLAY_SCROLLBARS],
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  try {
    for (const [kind, launched] of [
      ["hidden", browser],
      ["overlay", overlay],
    ]) {
      const drive = async (as043) => {
        const context = await launched.newContext({ viewport: { width: 1000, height: 600 } });
        try {
          const page = await context.newPage();
          const thrown = await openBare(page, WINDOW, as043);
          const inWindow = await walkWindow(page, "boxes");
          const other = await context.newPage();
          const thrownToo = await openBare(other, PAGE_SCROLLED, as043);
          const inPage = await walkPage(other, "boxes");
          return { bar: [inWindow.bar, inPage.bar], out: [...inWindow.out, ...inPage.out], errors: [...thrown, ...thrownToo, ...inWindow.errors, ...inPage.errors] };
        } finally {
          await context.close();
        }
      };
      const now = await drive(false);
      const then = await drive(true);
      expect(now.bar, `${kind}: a scrollbar takes room`).toEqual([0, 0]);
      expect(now.errors, `${kind}: this script threw or the window said so`).toEqual([]);
      expect(then.errors, `${kind}: 0.4.3's script threw or the window said so`).toEqual([]);
      expect(now.out.length, `${kind}: as many steps`).toBe(then.out.length);
      const differences = [];
      now.out.forEach(([name, lines, scrolled], step) => {
        const [, before, scrolledThen] = then.out[step];
        if (lines.length < 10) differences.push(`${name}: only ${lines.length} parts read`);
        lines.forEach((line, index) => {
          if (line !== before[index]) differences.push(`${name}: ${line}\n  0.4.3: ${before[index]}`);
        });
        if (scrolled !== scrolledThen) differences.push(`${name}: ${scrolled}\n  0.4.3: ${scrolledThen}`);
      });
      expect(differences.slice(0, 12), kind).toEqual([]);
    }
  } finally {
    await overlay.close();
  }
});

/**
 * Asks of a walk of `WINDOW` and one of `PAGE_SCROLLED`, or of `WINDOW`
 * alone where `inPage` is null, in a browser that draws scrollbars that take
 * room, that the menu is in the columns its room holds with no scrollbar
 * wherever they leave nothing to scroll, in one where the room holds one, and
 * where a reader scrolled to wherever two would scroll too; that nothing
 * reads it again and again once it stands; and that no observer loop or throw
 * is told (`thrown`, what opening the pages told).
 */
function holdsTheColumnsItsRoomHolds(where, inWindow, inPage, thrown) {
  const walks = inPage ? [inWindow, inPage] : [inWindow];
  expect(
    walks.map((walk) => walk.bar),
    `${where}: this browser draws scrollbars that take room`,
  ).toEqual(walks.map(() => expect.any(Number)));
  expect(Math.min(...walks.map((walk) => walk.bar)), `${where}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
  expect(inWindow.fraction, `${where}: two columns end a fraction past a pixel, so the box a fraction narrower asks something`).toBeGreaterThan(1 / 16);
  const fits = { columns: 2, bar: 0, scrolls: false };
  for (const one of walks.flatMap((walk) => walk.out)) {
    const what = `${where}, ${one.name}`;
    const seen = { columns: one.columns, bar: one.bar, scrolls: one.scrolls };
    expect(one.measured, `${what}: read again and again once nothing changes`).toBe(0);
    // A NAME WRITTEN AGAIN IS READ ONCE, as 0.4.3 read it, where the list
    // stands in the columns its room holds with the scrollbar read as it is:
    // in a box that keeps its scrollbar's room whatever it holds, which
    // frees nothing, and in a box a fraction too narrow for a column more,
    // whose scrollbar read past its width, or its borders read as one, would
    // count one. Freed there, the list was put back at once, two layouts more
    // at every change.
    if (
      one.name === "a box a fraction too narrow for two columns, with no scrollbar or one" ||
      one.name === "a box with borders, too narrow inside them for two columns, with no scrollbar or one" ||
      one.name === "a box that always shows its scrollbar, scrolled to the end, a name written again" ||
      one.name === "a box whose gutter stays, scrolled to the end, a name written again"
    ) {
      expect(one.written, `${what}: a name written again was read more than once`).toBe(1);
    }
    // AND WHERE MORE COLUMNS WOULD SCROLL TOO, as its length says: it is not
    // read in the columns its room holds, nor laid out in them. Laid out there
    // as well, it was one layout more at every change, the reader put back
    // after it, and in WebKitGTK the box took back the place a reader had
    // scrolled to and laid the list out again at every frame (`freeOfBar`).
    if (one.name === "there, scrolled to the end, a name written again") {
      expect(one.written, `${what}: a name written again was laid out in more columns that would scroll too`).toBe(1);
    }
    if (
      one.name === "a smaller share, where it scrolls" ||
      one.name === "a narrower window" ||
      one.name === "a box a fraction too narrow for two columns, with no scrollbar or one" ||
      one.name === "a box with borders, too narrow inside them for two columns, with no scrollbar or one"
    ) {
      expect({ columns: seen.columns, scrolls: seen.scrolls }, `${what}: one column, and it scrolls`).toEqual({ columns: 1, scrolls: true });
    } else if (one.scrolledTo !== null && one.scrolledTo !== undefined) {
      expect(one.scrolledTo, `${what}: the box had nothing to scroll, so this asks nothing`).toBeGreaterThan(0);
      expect({ columns: seen.columns, top: one.top }, `${what}: one column, and the reader where they scrolled to`).toEqual({
        columns: 1,
        top: one.scrolledTo,
      });
    } else {
      expect(seen, `${what}: two columns, no scrollbar and nothing to scroll`).toEqual(fits);
    }
  }
  expect([...thrown, ...walks.flatMap((walk) => walk.errors)], `${where}: an observer loop, or a throw`).toEqual([]);
}

test("in columns a list is drawn in the columns its room holds, and not kept in fewer by a scrollbar they bring", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // A SCROLLBAR THAT TAKES ROOM CAN KEEP A LIST IN COLUMNS THAT NEED IT. In a
  // box a scrollbar's width short of two columns more than one, the menu in
  // two fits with no scrollbar and in one needs it: each layout keeps itself,
  // and an engine keeps the one it had. A drawer given its share again or a
  // page made narrower and wide again left the menu in the one column a
  // smaller box had needed, beside the scrollbar it needed, where two fitted
  // with none. So the menu is drawn in the columns its room holds with no
  // scrollbar wherever they leave nothing to scroll, and a reader who scrolled
  // stays where they scrolled to: where two columns would scroll too, and in
  // a box that keeps its scrollbar's room whatever it holds. Two columns that
  // fill a page to a pixel of its window are drawn. And once the menu stands,
  // nothing reads it again and again: not where two columns would scroll, nor
  // in a box a fraction too narrow for them, with borders or none. The runner
  // hides every scrollbar, so this browser draws them, as a window does.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const scale of [1, 1.75]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: scale });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, WINDOW);
        const inWindow = await walkWindow(page, "facts");
        const other = await context.newPage();
        const thrownToo = await openBare(other, PAGE_SCROLLED);
        const inPage = await walkPage(other, "facts");
        holdsTheColumnsItsRoomHolds(`at ${scale}`, inWindow, inPage, [...thrown, ...thrownToo]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list in a wrapper that clips with clip is drawn in the columns its room holds, as with no wrapper", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // A WRAPPER THAT CLIPS WITH `clip` SCROLLS NOTHING, so the box that scrolls
  // the list is looked for past it, as `spec/components/option_list.toml`
  // says: a card that clips its corners in a drawer, as each of the site's
  // examples is clipped by the frame it sits in. Taken for that box, the
  // wrapper read a scrollbar of less than none, nothing was freed, and a
  // drawer given its share again, or shut and opened, left the menu in one
  // column beside the drawer's scrollbar where two fitted with none. So did
  // its `max-inline-size: 100%`, read as a cap of 100 pixels it stood past,
  // its margin, its border or its padding left out of the room it takes, or
  // the menu's own padding, and the drawer's own, counted in it or taken from
  // it twice.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const scale of [1, 1.75]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: scale });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, WINDOW_CLIPPED);
        expect(
          await page.evaluate(() => getComputedStyle(document.querySelector("#nd-probe-content > div")).overflowY),
          `at ${scale}: the wrapper clips with clip, so this asks nothing`,
        ).toBe("clip");
        const inWindow = await walkWindow(page, "facts");
        holdsTheColumnsItsRoomHolds(`at ${scale}, in a wrapper that clips with clip`, inWindow, null, thrown);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list the page scrolls is drawn in the columns its room holds in an engine that says nothing of `scrollbar-gutter`", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // AN ENGINE THAT READS NO `scrollbar-gutter`, a WebKit of a system a year or
  // two old, has no such computed value, and a box there keeps no gutter: its
  // scrollbar comes and goes with what it scrolls. Read as a gutter that
  // stays, no list there was ever freed. Chromium reads it, so it is taken
  // out of what the page is told.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const computed = window.getComputedStyle;
      window.getComputedStyle = (...asked) =>
        new Proxy(computed.apply(window, asked), {
          get(style, name) {
            if (name === "scrollbarGutter") return undefined;
            const value = Reflect.get(style, name);
            return typeof value === "function" ? value.bind(style) : value;
          },
        });
    });
    const thrown = await openBare(page, PAGE_SCROLLED);
    const { bar, out, errors } = await walkPage(page, "facts");
    expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
    const seen = Object.fromEntries(out.map(({ name, columns, bar, scrolls }) => [name, { columns, scrollbar: bar > 0, scrolls }]));
    const fits = { columns: 2, scrollbar: false, scrolls: false };
    expect(seen).toEqual({
      "as the page first draws it": fits,
      "a narrower window": { columns: 1, scrollbar: true, scrolls: true },
      "a wider window again": fits,
      "a window two columns fill to a pixel of, made narrower and wide again": fits,
    });
    expect([...thrown, ...errors], "an observer loop, or a throw").toEqual([]);
  } finally {
    await browser.close();
  }
});

test("in columns a list in a page in quirks mode whose body scrolls is measured, and nothing throws", async ({ page }) => {
  // NO ELEMENT SCROLLS SUCH A PAGE. With no `<!doctype html>`, under a root
  // that hides what runs past it and over a body that scrolls it, as an old
  // page lays itself out, the engine names no scrolling element, and the
  // list's scrollbar is looked for on the root. Its style asked of nothing
  // threw, and no list of the page after it was enhanced.
  const thrown = await openBare(
    page,
    `<style>html { overflow: hidden } body { overflow: auto; block-size: 100vh }</style>${PAGE_SCROLLED}`,
    false,
    true,
  );
  const facts = await page.evaluate(() => ({
    mode: document.compatMode,
    scrolling: document.scrollingElement,
    measured: document.querySelector(".nd-option-list").style.getPropertyValue("--nd-option-column") !== "",
    errors: window.ndErrors,
  }));
  expect({ mode: facts.mode, scrolling: facts.scrolling }, "the engine names what scrolls the page, so this asks nothing").toEqual({
    mode: "BackCompat",
    scrolling: null,
  });
  expect({ measured: facts.measured, errors: [...thrown, ...facts.errors] }, "the column measured, and what the page threw").toEqual({
    measured: true,
    errors: [],
  });
});

test("in columns a list the page scrolls under a body that hides what runs past its width is drawn in the columns its room holds", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE PAGE SCROLLS IT, NOT THE BODY. A host that writes
  // `body { overflow-x: hidden }`, as many do, has a body whose `overflow-y`
  // computes to `auto`, and that overflow goes to the window: the body never
  // scrolls and has no scrollbar of its own. Taken for the box that scrolls
  // the list, it was read as one with no scrollbar, the page's was never
  // counted, and the menu stayed in one column beside the page's scrollbar
  // where two fit with none, as the walk the page scrolls asks.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, PAGE_SCROLLED);
      const body = await page.evaluate(() => {
        document.body.style.overflowX = "hidden";
        return getComputedStyle(document.body).overflowY;
      });
      expect(body, "the body's overflow-y is not auto, so this asks nothing").toBe("auto");
      const { bar, out, errors } = await walkPage(page, "facts");
      expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      for (const one of out) {
        const seen = { columns: one.columns, bar: one.bar, scrolls: one.scrolls };
        expect(one.measured, `${one.name}: read again and again once nothing changes`).toBe(0);
        if (one.name === "a narrower window") {
          expect({ columns: seen.columns, scrolls: seen.scrolls }, `${one.name}: one column, and it scrolls`).toEqual({ columns: 1, scrolls: true });
        } else {
          expect(seen, `${one.name}: two columns, no scrollbar and nothing to scroll`).toEqual({ columns: 2, bar: 0, scrolls: false });
        }
      }
      expect([...thrown, ...errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list with an option filtered out, its box scrolled above the window, is drawn in the columns its room holds", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // A HIDDEN OPTION IS NOWHERE, NOT AT THE WINDOW'S CORNER. An option
  // filtered out by `hidden` has an empty rectangle at the window's origin,
  // so where the list's top is far above the window, as in a box the page
  // has scrolled past, that option read as reaching far below the list: the
  // read with more columns looked as if it still scrolled, and the menu
  // stayed in one column beside its box's scrollbar where two fit with none,
  // and stayed so once the page was scrolled back.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(
        page,
        `<div style="block-size: calc(8 * var(--noctua-space-48))"></div><div id="nd-probe-box" style="overflow-y: auto">${LEADER}</div><div style="block-size: calc(12 * var(--noctua-space-48))"></div>`,
      );
      const seen = await page.evaluate(async () => {
        const frames = (count = 2) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const settle = async () => {
          await frames();
          await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
          await frames(4);
        };
        const box = document.getElementById("nd-probe-box");
        const items = box.querySelector(".nd-option-list-items");
        const probe = document.createElement("div");
        probe.style.overflowY = "scroll";
        document.body.append(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        const style = getComputedStyle(items);
        const column = Number.parseFloat(style.columnWidth);
        const gap = Number.parseFloat(style.columnGap) || 0;
        // IN THE BAND: room for two columns with no scrollbar, and for one beside it.
        const wide = 2 * column + gap + bar / 2;
        box.style.inlineSize = `${wide}px`;
        // Filtered: the last option is hidden, as a filter hides one.
        items.lastElementChild.hidden = true;
        await settle();
        // As tall as what it holds in two columns, and a little more.
        box.style.blockSize = `${box.scrollHeight + 4}px`;
        await settle();
        const read = (name) => ({
          name,
          top: Math.round(box.getBoundingClientRect().top),
          columns: new Set([...items.children].filter((item) => !item.hidden).map((item) => Math.round(item.getBoundingClientRect().left))).size,
          bar: box.offsetWidth - box.clientWidth,
          scrolls: box.scrollHeight > box.clientHeight,
        });
        const out = [read("at rest")];
        // The page scrolled past the box, its top far above the window.
        scrollTo(0, box.getBoundingClientRect().top + scrollY + 1200);
        await settle();
        box.style.inlineSize = `${column}px`;
        await settle();
        out.push(read("made narrow, above the window"));
        box.style.inlineSize = `${wide}px`;
        await settle();
        out.push(read("wide again, above the window"));
        scrollTo(0, 0);
        await settle();
        out.push(read("the page scrolled back"));
        return { bar, out, errors: window.ndErrors };
      });
      expect(seen.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      const [rest, narrow, wide, back] = seen.out;
      expect({ columns: rest.columns, bar: rest.bar, scrolls: rest.scrolls }, "at rest: two columns, no scrollbar").toEqual({ columns: 2, bar: 0, scrolls: false });
      expect(narrow.top, "the box's top is not above the window, so this asks nothing").toBeLessThan(-1000);
      expect({ columns: narrow.columns, scrolls: narrow.scrolls }, "made narrow: one column, and it scrolls").toEqual({ columns: 1, scrolls: true });
      for (const one of [wide, back]) {
        expect({ columns: one.columns, bar: one.bar, scrolls: one.scrolls }, `${one.name}: two columns, no scrollbar and nothing to scroll`).toEqual({
          columns: 2,
          bar: 0,
          scrolls: false,
        });
      }
      expect([...thrown, ...seen.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list the page scrolls, kept beside its scrollbar where more columns would scroll too, is not read again as the page grows", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE PAGE IS NOT HEARD. A list kept beside its box's scrollbar, in fewer
  // columns than its room holds without it because more would scroll too,
  // hears that box, whose height a drawer's share changes and the list's size
  // does not. The page's is the root, which every line a log writes and every
  // message a page shows makes taller: heard, the list was read in two
  // layouts more each time the page grew, beside a scrollbar the page never
  // gives back. AND A LIST THAT WRITES ITS COLUMN AS IT IS SHOWN, inside the
  // delivery that tells its size, changes how tall the page is there: heard for
  // the list beside it, the page's was a size the engine said it did not
  // deliver.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, PAGE_SCROLLED);
      const { column, gap, bar } = await page.evaluate(() => {
        const style = getComputedStyle(document.querySelector(".nd-option-list-items"));
        const probe = document.createElement("div");
        probe.style.overflowY = "scroll";
        document.body.append(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        // Above the menu, more than twice the window: the page scrolls in any columns.
        document.getElementById("nd-probe-above").style.blockSize = "calc(5 * var(--noctua-space-64))";
        return { column: Number.parseFloat(style.columnWidth), gap: Number.parseFloat(style.columnGap) || 0, bar };
      });
      expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      // IN THE BAND: room for two columns with no scrollbar, and for one beside it.
      await page.setViewportSize({ width: Math.ceil(2 * column + gap + bar / 2), height: 600 });
      const seen = await page.evaluate(async () => {
        const frames = (count = 2) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const settle = async () => {
          await frames();
          await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
          await frames(4);
        };
        const root = document.documentElement;
        const items = document.querySelector(".nd-option-list-items");
        await settle();
        await frames(10);
        let measured = 0;
        new MutationObserver((records) => {
          measured += records.filter((record) => record.oldValue === null).length;
        }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
        const kept = {
          columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
          bar: innerWidth - root.clientWidth,
          scrolls: root.scrollHeight > root.clientHeight,
        };
        // The page grows under the menu five times, as a log grows.
        const before = root.scrollHeight;
        for (let line = 0; line < 5; line += 1) {
          const grown = document.createElement("div");
          grown.style.blockSize = "var(--noctua-space-12)";
          document.body.append(grown);
          await settle();
        }
        const grown = root.scrollHeight - before;
        const read = measured;
        // A second list, in a part of the page not shown yet, each name longer
        // than the least a column is.
        const { enhanceOptionLists } = await import("/assets/option-list.js");
        const shut = document.createElement("div");
        shut.hidden = true;
        shut.append(items.parentElement.cloneNode(true));
        const second = shut.firstElementChild;
        second.removeAttribute("style");
        second.dataset.ndOptionList = "second";
        second.querySelector(".nd-option-list-items").id = "nd-probe-second";
        for (const label of second.querySelectorAll(".nd-option-item-label")) label.textContent = "a name longer than its column ".repeat(2);
        for (const option of second.querySelectorAll(".nd-option-item")) option.removeAttribute("id");
        document.body.append(shut);
        enhanceOptionLists(shut);
        await settle();
        shut.hidden = false;
        await settle();
        const written = second.style.getPropertyValue("--nd-option-column");
        return { kept, grown, measured: read, written, errors: window.ndErrors };
      });
      expect(seen.kept.bar, "the page shows no scrollbar, so this asks nothing").toBeGreaterThan(0);
      expect({ columns: seen.kept.columns, scrolls: seen.kept.scrolls }, "one column beside the page's scrollbar, and it scrolls").toEqual({
        columns: 1,
        scrolls: true,
      });
      expect(seen.grown, "the page did not grow, so this asks nothing").toBeGreaterThan(0);
      expect(seen.measured, "the page grew five times, and the list was read").toBe(0);
      expect(seen.written, "the second list wrote no column as it was shown, so this asks nothing").not.toBe("");
      expect([...thrown, ...seen.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

/** The menu in a box that scrolls it, under something else the box holds. */
const BOXED = `<div id="nd-probe-box" style="overflow-y: auto; display: flow-root"><div id="nd-probe-held"></div>${LEADER}</div>`;

test("in columns a list kept beside its scrollbar is not heard as what else its box holds shrinks or the window alone grows taller, and is drawn in the columns its room holds at its next change", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // WHAT IS NOT HEARD, AS `spec/components/option_list.toml` SAYS. A list
  // kept beside its scrollbar, because more columns would scroll too, hears
  // its own size and, in a box, that box's own size: neither changes as what
  // else the box holds shrinks, nor as the window grows taller over a page
  // that scrolls the list. So the list stays beside the scrollbar there,
  // where more columns would now leave nothing to scroll, until its next
  // change, a name written again, which draws it in them. The page is not
  // heard because every line a log writes would be a read (above), and a
  // box's other content would be an observer for each of its children.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      // What a reader sees of the menu, in the box or the page that scrolls it.
      const facts = (page) =>
        page.evaluate(async () => {
          await new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(8);
          });
          const items = document.querySelector(".nd-option-list-items");
          const box = document.getElementById("nd-probe-box");
          const root = document.documentElement;
          return {
            columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
            bar: box ? box.offsetWidth - box.clientWidth : innerWidth - root.clientWidth,
            scrolls: box ? box.scrollHeight > box.clientHeight : root.scrollHeight > root.clientHeight,
          };
        });
      const rewrite = (page) =>
        page.evaluate(() => {
          const label = document.querySelector(".nd-option-item-label");
          label.textContent = `${label.textContent}`;
        });
      // Room for two columns with no scrollbar, and for one beside it.
      const band = (page) =>
        page.evaluate(() => {
          const style = getComputedStyle(document.querySelector(".nd-option-list-items"));
          const probe = document.createElement("div");
          probe.style.overflowY = "scroll";
          document.body.append(probe);
          const bar = probe.offsetWidth - probe.clientWidth;
          probe.remove();
          return { wide: Math.ceil(2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0) + bar / 2), bar };
        });
      const fits = { columns: 2, bar: 0, scrolls: false };
      const beside = (seen) => ({ columns: seen.columns, besideABar: seen.bar > 0, scrolls: seen.scrolls });
      const kept = { columns: 1, besideABar: true, scrolls: true };

      // IN A BOX, two columns tall and a few pixels more.
      const inBox = await context.newPage();
      const thrown = await openBare(inBox, BOXED);
      const { wide, bar } = await band(inBox);
      expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      const tall = await inBox.evaluate(async (wide) => {
        const box = document.getElementById("nd-probe-box");
        box.style.inlineSize = `${wide}px`;
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const tall = box.scrollHeight + 4;
        box.style.blockSize = `${tall}px`;
        return tall;
      }, wide);
      const held = (length) =>
        inBox.evaluate((length) => {
          document.getElementById("nd-probe-held").style.blockSize = `${length}px`;
        }, length);
      expect(await facts(inBox), "in a box, as first drawn").toEqual(fits);
      await held(tall);
      expect(beside(await facts(inBox)), "in a box, what else it holds grown, so two columns scroll too").toEqual(kept);
      await held(0);
      expect(beside(await facts(inBox)), "in a box, what else it holds shrunk again: not heard").toEqual(kept);
      await rewrite(inBox);
      expect(await facts(inBox), "in a box, there, a name written again").toEqual(fits);

      // IN THE PAGE, a window two columns tall and a few pixels more.
      const onPage = await context.newPage();
      const thrownToo = await openBare(onPage, PAGE_SCROLLED);
      const room = await band(onPage);
      await onPage.setViewportSize({ width: room.wide, height: 600 });
      const whole = await onPage.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return Math.ceil(document.getElementById("nd-probe-page").getBoundingClientRect().bottom);
      });
      await onPage.setViewportSize({ width: room.wide, height: whole + 4 });
      expect(await facts(onPage), "in the page, as first drawn").toEqual(fits);
      await onPage.setViewportSize({ width: room.wide, height: whole - 40 });
      expect(beside(await facts(onPage)), "in the page, a shorter window, so two columns scroll too").toEqual(kept);
      await onPage.setViewportSize({ width: room.wide, height: whole + 4 });
      expect(beside(await facts(onPage)), "in the page, the window as tall again: not heard").toEqual(kept);
      await rewrite(onPage);
      expect(await facts(onPage), "in the page, there, a name written again").toEqual(fits);

      const errors = [...(await inBox.evaluate(() => window.ndErrors)), ...(await onPage.evaluate(() => window.ndErrors))];
      expect([...thrown, ...thrownToo, ...errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list the page scrolls, on a root with a margin and a border of its own, is drawn in the columns its room holds", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE ROOT'S OWN MARGIN AND BORDER ARE NOT ROOM. What the root says is
  // inside it is the window's width less its scrollbar, whatever margin or
  // border a page gives the root itself: counted as room, they kept the room
  // the scrollbar gives back from reaching the list by twice their width, and
  // the menu stayed in one column beside the page's scrollbar where two fit
  // with none, as the walk the page scrolls asks.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, PAGE_SCROLLED);
      // A pixel of each on either side, within the half scrollbar the walk's
      // window leaves past two columns.
      const sides = await page.evaluate(() => {
        const root = document.documentElement;
        root.style.marginInline = "1px"; // allow-literal: a pixel of the root's own, within the half scrollbar the walk leaves
        root.style.borderInline = "1px solid transparent"; // allow-literal: a pixel of the root's own, within the half scrollbar the walk leaves
        const style = getComputedStyle(root);
        return [style.marginLeft, style.marginRight, style.borderLeftWidth, style.borderRightWidth];
      });
      expect(sides, "the root has no margin or border of its own, so this asks nothing").toEqual(["1px", "1px", "1px", "1px"]); // allow-literal: the pixels written above, as the engine says them
      const { bar, out, errors } = await walkPage(page, "facts");
      expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(4);
      for (const one of out) {
        const seen = { columns: one.columns, bar: one.bar, scrolls: one.scrolls };
        expect(one.measured, `${one.name}: read again and again once nothing changes`).toBe(0);
        if (one.name === "a narrower window") {
          expect({ columns: seen.columns, scrolls: seen.scrolls }, `${one.name}: one column, and it scrolls`).toEqual({ columns: 1, scrolls: true });
        } else {
          expect(seen, `${one.name}: two columns, no scrollbar and nothing to scroll`).toEqual({ columns: 2, bar: 0, scrolls: false });
        }
      }
      expect([...thrown, ...errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list a page in quirks mode scrolls is drawn in the columns its room holds, and left beside the scrollbar where the root or the body has a margin of its own", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE BODY SCROLLS SUCH A PAGE, and says the window's room whatever margin
  // it or the root has: a list in a page with neither is read as one in any
  // box, and one short of that room by a margin is left beside a scrollbar the
  // window brought, as 0.4.3 left it and as the contract says.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const [of, columns] of [
      [null, 2],
      ["the root", 1],
      ["the body", 1],
    ]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, PAGE_SCROLLED, false, true);
        const scrolling = await page.evaluate((of) => {
          const own = { "the root": document.documentElement, "the body": document.body }[of];
          if (own) own.style.marginInline = "1px"; // allow-literal: a pixel of its own, within the half scrollbar the walk leaves
          return document.scrollingElement === document.body;
        }, of);
        expect(scrolling, "the body does not scroll the page, so this asks nothing").toBe(true);
        const { out, errors } = await walkPage(page, "facts");
        expect(out.map((one) => one.measured), `${of}: read again and again once nothing changes`).toEqual([0, 0, 0, 0]);
        // Drawn first with no scrollbar beside it, then in a narrower window,
        // which brings one, and in the window as wide as before, twice.
        expect(out.map((one) => one.columns), `${of}: its columns through the walk`).toEqual([2, 1, columns, columns]);
        expect([...thrown, ...errors], `${of}: an observer loop, or a throw`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list in a shadow root the page scrolls is left beside the page's scrollbar, and nothing throws", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE WALK FROM A LIST TO THE BOX THAT SCROLLS IT ENDS AT ITS SHADOW ROOT.
  // An element there has no parent past the root's own, so the page is taken
  // to scroll a list no box in its shadow tree scrolls, and the walk up from
  // the list ends before it: the room the page's scrollbar gives back is not
  // known to reach the list, which stays in the columns it is laid out in
  // beside that scrollbar, as 0.4.3 left it. Walked past that end, the list
  // asked the engine for the style of nothing at each change where its room
  // held a column more without the scrollbar, and threw there.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, `<div id="nd-probe-host"></div><div style="block-size: 200vh"></div>`);
      const { column, gap, bar, enhanced } = await page.evaluate(async (leader) => {
        const shadow = document.getElementById("nd-probe-host").attachShadow({ mode: "open" });
        // The page's own sheets, which reach nothing in a shadow root.
        const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map((link) => link.cloneNode());
        const loaded = links.map(
          (link) =>
            new Promise((done) => {
              link.addEventListener("load", done, { once: true });
              link.addEventListener("error", done, { once: true });
            }),
        );
        shadow.append(...links);
        await Promise.all(loaded);
        const held = document.createElement("div");
        held.style.display = "flow-root";
        held.innerHTML = leader;
        shadow.append(held);
        let enhanced = "";
        try {
          const { enhanceOptionLists } = await import("/assets/option-list.js");
          enhanceOptionLists(shadow);
        } catch (error) {
          enhanced = String(error);
        }
        // The first words the page draws, so the faces they are drawn in start
        // to load only now, and the column is the one read once they have come:
        // read before, it was as wide as the machine's own face made it.
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        await frames(3);
        await document.fonts.ready;
        await frames(2);
        const style = getComputedStyle(shadow.querySelector(".nd-option-list-items"));
        const probe = document.createElement("div");
        probe.style.overflowY = "scroll";
        document.body.append(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        return {
          column: Number.parseFloat(style.columnWidth),
          gap: Number.parseFloat(style.columnGap) || 0,
          bar,
          enhanced,
        };
      }, LEADER);
      expect(enhanced, "enhanced in its shadow root, the list threw").toBe("");
      expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(4);
      expect(column, "the list is laid out in columns in its shadow root, so this asks nothing").toBeGreaterThan(0);
      // A window two columns fit without the page's scrollbar and not beside
      // it, a narrower one and that again.
      const wide = Math.ceil(2 * column + gap + bar / 2);
      for (const width of [wide, Math.round(column), wide]) {
        await page.setViewportSize({ width, height: 600 });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
        const seen = await page.evaluate(
          ([column, gap]) => {
            const items = document.getElementById("nd-probe-host").shadowRoot.querySelector(".nd-option-list-items");
            const page = document.documentElement;
            const bar = innerWidth - page.clientWidth;
            const room = items.getBoundingClientRect().width;
            const holds = (width) => Math.max(1, Math.floor((width + gap) / (column + gap)));
            return {
              bar,
              more: holds(room + bar) > holds(room),
              columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
            };
          },
          [column, gap],
        );
        expect(seen.bar, `${width}: the page scrolls beside its scrollbar, so this asks nothing`).toBe(bar);
        expect(seen.columns, `${width}: the list in its shadow root, beside the page's scrollbar`).toBe(1);
        if (width === wide) expect(seen.more, `${width}: the room holds a column more without the scrollbar, so this asks nothing`).toBe(true);
      }
      expect([...thrown, ...(await page.evaluate(() => window.ndErrors))], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list whose room is under one column, with its box's scrollbar and without it, is read once at a change", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // ONE COLUMN IS THE FEWEST. A list whose room is narrower than its column
  // is in one column all the same, beside its box's scrollbar or without it.
  // Its room divides into none beside the scrollbar and one without, and one
  // saves nothing: read again in the column it stands in at every change, the
  // list was laid out for a column it already had.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, `<div id="nd-probe-box" style="overflow-y: auto; block-size: var(--noctua-space-48)">${LEADER}</div>`);
      const seen = await page.evaluate(async () => {
        const frames = (count = 2) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const settle = async () => {
          await frames();
          await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
          await frames(4);
        };
        const box = document.getElementById("nd-probe-box");
        const items = box.querySelector(".nd-option-list-items");
        const label = items.querySelector(".nd-option-item-label");
        const probe = document.createElement("div");
        probe.style.overflowY = "scroll";
        document.body.append(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        const column = Number.parseFloat(getComputedStyle(items).columnWidth);
        // What lies between the room inside the box and the list's.
        const inset = box.clientWidth - Number.parseFloat(getComputedStyle(items).width);
        // Half a scrollbar short of one column beside the scrollbar, and half
        // a scrollbar past it without.
        box.style.inlineSize = `${column + inset + bar / 2}px`;
        await settle();
        await frames(10);
        let measured = 0;
        new MutationObserver((records) => {
          measured += records.filter((record) => record.oldValue === null).length;
        }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
        const style = getComputedStyle(items);
        const now = {
          room: Number.parseFloat(style.width),
          column: Number.parseFloat(style.columnWidth),
          bar: box.offsetWidth - box.clientWidth,
          columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
          scrolls: box.scrollHeight > box.clientHeight,
        };
        // A name written again as it was, as a framework writes it.
        label.textContent = `${label.textContent}`;
        await settle();
        const written = measured;
        await frames(10);
        return { now, written, idle: measured - written, errors: window.ndErrors };
      });
      const { now } = seen;
      expect(now.bar, "the box shows no scrollbar, so this asks nothing").toBeGreaterThan(0);
      expect(now.room, "the list has room for a column beside the scrollbar, so this asks nothing").toBeLessThan(now.column);
      expect(now.room + now.bar - 0.5, "the list has no room for a column without the scrollbar either, so this asks nothing").toBeGreaterThanOrEqual(now.column);
      expect({ columns: now.columns, scrolls: now.scrolls }, "one column, and it scrolls").toEqual({ columns: 1, scrolls: true });
      expect(seen.written, "a name written again was read more than once").toBe(1);
      expect(seen.idle, "read again and again once nothing changes").toBe(0);
      expect([...thrown, ...seen.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

/** A `menu` in a box `spare` pixels taller than its two columns. */
const heldInTwo = (menu, spare) => async ({ playwright, browserName, launchOptions }) => {
  // NOTHING LEFT TO SCROLL IS NOTHING TO SCROLL. A box as tall as what it
  // holds in two columns, to the pixel, has nothing to scroll in them and no
  // scrollbar, and a list kept beside that box's scrollbar only where what
  // more columns save falls short of what it scrolls is freed into them when
  // the two are the same: kept there as well, it stayed in one column beside
  // a scrollbar two would take away.
  //
  // AND A LIST A FRACTION OF A PIXEL TALL HAS A PIXEL TO SPARE. A box says its
  // heights in whole pixels, so in one less than that taller than its columns
  // such a list may stay beside the scrollbar, as in 0.4.3 and as the contract
  // says. What it saves is read in fractions of one: with either height it is
  // read from rounded, it stayed there with the pixel to spare too.
  test.setTimeout(120_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, `<div id="nd-probe-box" style="overflow-y: auto">${menu}</div>`);
      const seen = await page.evaluate(async (spare) => {
        const frames = (count = 2) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const settle = async () => {
          await frames();
          await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
          await frames(4);
        };
        const box = document.getElementById("nd-probe-box");
        const items = box.querySelector(".nd-option-list-items");
        const probe = document.createElement("div");
        probe.style.overflowY = "scroll";
        document.body.append(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        const style = getComputedStyle(items);
        const column = Number.parseFloat(style.columnWidth);
        const gap = Number.parseFloat(style.columnGap) || 0;
        // IN THE BAND: room for two columns with no scrollbar, and for one beside it.
        const wide = 2 * column + gap + bar / 2;
        box.style.inlineSize = `${wide}px`;
        await settle();
        // As tall as what it holds in two columns, to the pixel, the note's
        // margins in it, and what it has to spare.
        const holds = box.getBoundingClientRect().height;
        box.style.blockSize = `${holds + spare}px`;
        await settle();
        const read = (name) => ({
          name,
          columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
          bar: box.offsetWidth - box.clientWidth,
          scrolls: box.scrollHeight > box.clientHeight,
        });
        const out = [read("at rest")];
        box.style.inlineSize = `${column}px`;
        await settle();
        out.push(read("made narrow"));
        box.style.inlineSize = `${wide}px`;
        await settle();
        out.push(read("wide again"));
        // AND NO LIST IS JUDGED BY WHAT IT SAVED WHEN IT WAS SHORTER: made wide
        // with two options gone, and again with them back, it saves more.
        const gone = [...items.children].slice(-2);
        for (const name of ["two options gone", "and back"]) {
          box.style.inlineSize = `${column}px`;
          await settle();
          if (name === "and back") items.append(...gone);
          else for (const option of gone) option.remove();
          box.style.inlineSize = `${wide}px`;
          await settle();
          out.push(read(name));
        }
        return { bar, holds, out, errors: window.ndErrors };
      }, spare);
      expect(seen.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      expect(Number.isInteger(seen.holds), `two columns are ${seen.holds} pixels tall, so this asks nothing`).toBe(spare === 0);
      const [rest, narrow, ...wide] = seen.out;
      expect({ columns: narrow.columns, scrolls: narrow.scrolls }, "made narrow: one column, and it scrolls").toEqual({ columns: 1, scrolls: true });
      for (const one of [rest, ...wide]) {
        expect({ columns: one.columns, bar: one.bar, scrolls: one.scrolls }, `${one.name}: two columns, no scrollbar and nothing to scroll`).toEqual({
          columns: 2,
          bar: 0,
          scrolls: false,
        });
      }
      expect([...thrown, ...seen.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
};

test("in columns a list whose columns leave its box exactly nothing to scroll is drawn in them", heldInTwo(LEADER, 0));

test(
  "in columns a list a fraction of a pixel tall whose columns leave its box a pixel to spare is drawn in them",
  // Small, and of eight, so either height rounded is read past the pixel.
  heldInTwo(LEADER.replace('"medium"', '"small"').replace("</ul>", `${LEADER.match(/<li [\s\S]*?<\/li>/)[0]}</ul>`), 1),
);

test("in columns a list keeps the columns its room holds beside the bar a page asks to be drawn, and beside one that hides itself", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE DRAWN BAR MEETS A LIST IN COLUMNS. A page that asks for it,
  // `data-nd-page-scrollbars="drawn"`, gives every scroller a bar that takes
  // room, the theme's, at one size: beside it the menu is held, step for step,
  // to what it is held to beside the engine's own bar above. In a box that asks
  // for one that hides itself, `data-nd-scrollbars="auto-hide"` with
  // `dist/scrollbars.js`, it is held to the same, whether the thumb shows or
  // not. The runner hides every scrollbar, so this browser draws them.
  test.setTimeout(180_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const scale of [1, 1.75]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: scale });
      try {
        const asked = async (body, hides = false) => {
          const page = await context.newPage();
          const thrown = await openBare(page, body);
          const token = await page.evaluate(async () => {
            document.documentElement.dataset.ndPageScrollbars = "drawn";
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))));
            const probe = document.createElement("div");
            probe.style.overflowY = "scroll";
            probe.style.inlineSize = "var(--noctua-space-2)";
            document.body.append(probe);
            const drawn = { bar: probe.offsetWidth - probe.clientWidth, token: probe.offsetWidth };
            probe.remove();
            return drawn;
          });
          expect(token.bar, `drawn, at ${scale}: the bar is the theme's, as wide as its token`).toBe(token.token);
          if (hides) {
            const rests = await page.evaluate(async () => {
              const content = document.getElementById("nd-probe-content");
              content.dataset.ndScrollbars = "auto-hide";
              (await import("/assets/scrollbars.js")).enhanceScrollbars();
              return getComputedStyle(content, "::-webkit-scrollbar-thumb").visibility;
            });
            expect(rests, `auto-hide, at ${scale}: the box's bar is one that hides`).toBe("hidden");
          }
          return { page, thrown };
        };
        const inDrawer = await asked(WINDOW);
        const inWindow = await walkWindow(inDrawer.page, "facts");
        const onPage = await asked(PAGE_SCROLLED);
        const inPage = await walkPage(onPage.page, "facts");
        holdsTheColumnsItsRoomHolds(`drawn, at ${scale}`, inWindow, inPage, [...inDrawer.thrown, ...onPage.thrown]);

        const hides = await asked(WINDOW, true);
        holdsTheColumnsItsRoomHolds(`auto-hide, at ${scale}`, await walkWindow(hides.page, "facts"), null, hides.thrown);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

/** The menu in a box that scrolls it, drawn under `wrap`, as wide as the window lets it be. */
const UNDER = (wrap) =>
  `<div id="nd-probe-wrap" style="transform-origin: 0 0; ${wrap}"><div id="nd-probe-box" style="overflow-y: auto; block-size: 50vh; inline-size: 100%">${LEADER}</div></div>`;

test("in columns a list in a box drawn under a zoom or a transform is drawn and read as 0.4.3 drew and read it, where scrollbars take no room", async ({
  browser,
}) => {
  // A RECTANGLE IS WHERE A BOX IS DRAWN, scaled by every zoom and transform
  // around it, and the room a box says it holds is in its own pixels. Read as
  // the one less the other, the scrollbar of a box drawn under a zoom of 1.25
  // or a transform of scale(1.05) was a quarter or a twentieth of its width,
  // where scrollbars take no room: in a box as wide as two columns and nearly
  // a third, the menu was counted in three, laid out in them at every frame,
  // and where two scrolled by less than three would save, a reader who
  // scrolled to the end was back at the top within two frames. As 0.4.3 drew
  // it: two columns, the reader where they scrolled to, nothing read once it
  // stands and a name written again read once, with this release's sheet and
  // script on one side and 0.4.3's band and script on the other, each in its
  // own context.
  for (const wrap of ["zoom: 1.25", "transform: scale(1.05)"]) {
    const drive = async (as043) => {
      const context = await browser.newContext({ viewport: { width: 1400, height: 800 } });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, UNDER(wrap), as043);
        const read = await page.evaluate(async () => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const box = document.getElementById("nd-probe-box");
          const items = box.querySelector(".nd-option-list-items");
          await frames(4);
          const style = getComputedStyle(items);
          const column = Number.parseFloat(style.columnWidth);
          const gap = Number.parseFloat(style.columnGap) || 0;
          // Two columns fit, and a third does not.
          box.style.inlineSize = `${3 * column + 2 * gap - 8}px`;
          await frames(6);
          // Two columns as tall as they are laid out, in the box's own
          // pixels, and the box a little shorter: it scrolls by less than a
          // third column would save.
          const scale = box.getBoundingClientRect().height / box.offsetHeight;
          const two = items.getBoundingClientRect().height / scale;
          box.style.blockSize = `${Math.round(two - 12)}px`;
          await frames(6);
          box.scrollTop = box.scrollHeight;
          await frames(2);
          const scrolledTo = box.scrollTop;
          // Every read the script makes lays the list out on one line.
          let measured = 0;
          new MutationObserver((records) => {
            measured += records.filter((record) => record.oldValue === null).length;
          }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
          await frames(30);
          const idle = measured;
          // And a name written again as it was, five times, as a framework
          // writes it: each is heard and read.
          const label = items.querySelector(".nd-option-item-label");
          for (let times = 0; times < 5; times += 1) {
            label.textContent = `${label.textContent}`;
            await frames(4);
          }
          return {
            bar: box.offsetWidth - box.clientWidth,
            columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
            scrolls: box.scrollHeight - box.clientHeight,
            scrolledTo,
            top: box.scrollTop,
            measured: idle,
            written: measured - idle,
            errors: window.ndErrors,
          };
        });
        return { ...read, errors: [...thrown, ...read.errors] };
      } finally {
        await context.close();
      }
    };
    const now = await drive(false);
    const then = await drive(true);
    expect([now.bar, then.bar], `${wrap}: a scrollbar takes room`).toEqual([0, 0]);
    expect(then.scrolledTo, `${wrap}: the box had nothing to scroll, so this asks nothing`).toBeGreaterThan(0);
    expect(
      { columns: now.columns, scrolledTo: now.scrolledTo, top: now.top, measured: now.measured, errors: now.errors },
      `${wrap}: two columns, the reader where they scrolled to, and nothing read once it stands`,
    ).toEqual({ columns: 2, scrolledTo: then.scrolledTo, top: then.scrolledTo, measured: 0, errors: [] });
    // A box read as wider than it is would free the list at every change and
    // put it back: two layouts more each time.
    expect([now.written, then.written], `${wrap}: a name written again five times, read more than five times`).toEqual([5, 5]);
    expect(now, `${wrap}: as 0.4.3 drew and read it`).toEqual(then);
  }
});

test("in columns a list in a box drawn under a zoom or a transform is drawn in the columns its room holds, and not kept in fewer by a scrollbar they bring", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // AND WHERE A SCROLLBAR TAKES ROOM, both are read in the box's own pixels:
  // its scrollbar, and how far down the options reach in the columns its
  // room holds without it, which is what that saves the box. A box made
  // narrower and wide again, as wide as two columns, a gap and half its
  // scrollbar, as tall as two columns and a tenth: in one it scrolls, and in
  // two it has nothing to scroll, which a reach read where the options are
  // drawn, a quarter longer, missed. The runner hides every scrollbar, so
  // this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const wrap of ["zoom: 1.25", "transform: scale(1.25)"]) {
      const context = await browser.newContext({ viewport: { width: 1400, height: 800 } });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, UNDER(wrap));
        const read = await page.evaluate(async () => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const box = document.getElementById("nd-probe-box");
          const items = box.querySelector(".nd-option-list-items");
          // The scrollbar this browser draws there, read off a box of its own.
          const probe = document.createElement("div");
          probe.style.overflowY = "scroll";
          box.before(probe);
          const bar = probe.offsetWidth - probe.clientWidth;
          probe.remove();
          await frames(4);
          const style = getComputedStyle(items);
          const column = Number.parseFloat(style.columnWidth);
          const gap = Number.parseFloat(style.columnGap) || 0;
          // IN THE BAND: two columns with no scrollbar, one beside it.
          const wide = 2 * column + gap + bar / 2;
          box.style.inlineSize = `${wide}px`;
          box.style.blockSize = "auto";
          await frames(6);
          const two = box.clientHeight;
          box.style.blockSize = `${Math.ceil(two * 1.1)}px`;
          box.style.inlineSize = `${column + gap}px`;
          await frames(6);
          const narrow = { bar: box.offsetWidth - box.clientWidth, scrolls: box.scrollHeight > box.clientHeight };
          box.style.inlineSize = `${wide}px`;
          await frames(6);
          let measured = 0;
          new MutationObserver((records) => {
            measured += records.filter((record) => record.oldValue === null).length;
          }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
          await frames(10);
          return {
            drawn: bar,
            narrow,
            wide: {
              columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
              bar: box.offsetWidth - box.clientWidth,
              scrolls: box.scrollHeight > box.clientHeight,
              measured,
            },
            errors: window.ndErrors,
          };
        });
        expect(read.drawn, `${wrap}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
        expect(read.narrow, `${wrap}: narrower, one column scrolls beside the scrollbar`).toEqual({ bar: read.drawn, scrolls: true });
        expect(read.wide, `${wrap}: wide again, two columns, no scrollbar and nothing to scroll, and nothing read once it stands`).toEqual({
          columns: 2,
          bar: 0,
          scrolls: false,
          measured: 0,
        });
        expect([...thrown, ...read.errors], `${wrap}: an observer loop, or a throw`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a box heard beside a list in fewer columns than its room holds is let go as the list is laid out in more", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE BOX LET GO WITH THE FREE. A box that scrolls a list beside its
  // scrollbar in fewer columns than its room holds without it is heard, so a
  // box made taller, which changes no size of the list's, frees the list. And
  // let go in the same delivery, once the list stands in more columns, which
  // take the scrollbar from it: still heard, its new width was one WebKitGTK
  // 2.52.4 said it did not deliver, "ResizeObserver loop completed with
  // undelivered notifications", as a drawer was given its share again and as
  // it slid. So the list is laid out in more columns, held at no size, which
  // is the free and not a read, once, and the box is let go, once. The runner
  // hides every scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const scale of [1, 1.75]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: scale });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, UNDER(""));
        const read = await page.evaluate(async () => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const box = document.getElementById("nd-probe-box");
          const items = box.querySelector(".nd-option-list-items");
          const probe = document.createElement("div");
          probe.style.overflowY = "scroll";
          box.before(probe);
          const bar = probe.offsetWidth - probe.clientWidth;
          probe.remove();
          await frames(4);
          const style = getComputedStyle(items);
          const column = Number.parseFloat(style.columnWidth);
          const gap = Number.parseFloat(style.columnGap) || 0;
          // IN THE BAND: two columns with no scrollbar, one beside it.
          const wide = 2 * column + gap + bar / 2;
          box.style.inlineSize = `${wide}px`;
          box.style.blockSize = "auto";
          await frames(6);
          const two = box.clientHeight;
          // Shorter than two columns: the list stands beside the scrollbar in
          // one, heard, since two would scroll too.
          box.style.blockSize = `${two - 20}px`;
          box.style.inlineSize = `${column + gap}px`;
          await frames(6);
          box.style.inlineSize = `${wide}px`;
          await frames(6);
          const columns = () => new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size;
          const beside = { columns: columns(), bar: box.offsetWidth - box.clientWidth };
          const order = [];
          const { unobserve } = ResizeObserver.prototype;
          ResizeObserver.prototype.unobserve = function (target) {
            if (target === box) order.push("let go");
            return unobserve.call(this, target);
          };
          const { setProperty } = CSSStyleDeclaration.prototype;
          CSSStyleDeclaration.prototype.setProperty = function (name, value, priority) {
            if (this === items.style && name === "column-count" && value && !this.getPropertyValue("min-block-size")) {
              order.push("laid out in more");
            }
            return setProperty.call(this, name, value, priority);
          };
          // Taller than two columns, and shorter than one.
          box.style.blockSize = `${two + 10}px`;
          await frames(6);
          ResizeObserver.prototype.unobserve = unobserve;
          CSSStyleDeclaration.prototype.setProperty = setProperty;
          return {
            drawn: bar,
            beside,
            freed: { columns: columns(), bar: box.offsetWidth - box.clientWidth, scrolls: box.scrollHeight > box.clientHeight },
            order,
            errors: window.ndErrors,
          };
        });
        const what = `at ${scale}`;
        expect(read.drawn, `${what}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
        expect(read.beside, `${what}: shorter than two columns, one beside the scrollbar`).toEqual({ columns: 1, bar: read.drawn });
        expect(read.order, `${what}: the list laid out in more columns, and the box let go`).toEqual(["laid out in more", "let go"]);
        expect(read.freed, `${what}: two columns, no scrollbar and nothing to scroll`).toEqual({ columns: 2, bar: 0, scrolls: false });
        expect([...thrown, ...read.errors], `${what}: an observer loop, or a throw`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list whose drawer opens to a share of what it holds stands in as many columns as before it was shut", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // HEARD UNTIL IT IS FREED. A drawer whose share is a ceiling is as tall as
  // what it holds and no taller, so as it opens it is shorter with the list in
  // more columns than with it in fewer: laid out in more there, its scrollbar
  // stays, and the list is put back beside it. Its box let go before that
  // layout, the drawer opened to its height with nothing to read the list
  // again, in one column, scrolled, where two had stood with nothing to
  // scroll before it was shut. A box as tall as three quarters of what it
  // holds is one frame of that slide, stood still. The runner hides every
  // scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, UNDER(""));
      const read = await page.evaluate(async () => {
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const box = document.getElementById("nd-probe-box");
        const items = box.querySelector(".nd-option-list-items");
        const probe = document.createElement("div");
        probe.style.overflowY = "scroll";
        box.before(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        await frames(4);
        const style = getComputedStyle(items);
        const column = Number.parseFloat(style.columnWidth);
        const gap = Number.parseFloat(style.columnGap) || 0;
        const stood = async () => {
          await frames(8);
          return {
            columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
            bar: box.offsetWidth - box.clientWidth,
            scrolls: box.scrollHeight > box.clientHeight,
          };
        };
        // IN THE BAND: two columns with no scrollbar, one beside it.
        box.style.inlineSize = `${2 * column + gap + bar / 2}px`;
        box.style.blockSize = "auto";
        const before = await stood();
        const two = box.clientHeight;
        // Shorter than two columns: they would scroll too.
        box.style.blockSize = `${two - 20}px`;
        const short = await stood();
        // On its way: three quarters of what it holds, whatever that is.
        box.style.blockSize = "calc-size(max-content, size * 0.75)";
        const sliding = await stood();
        // Open: as tall as two columns, and shorter than one.
        box.style.blockSize = `${two + 10}px`;
        return { bar, before, short, sliding, open: await stood(), errors: window.ndErrors };
      });
      expect(read.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      expect(read.before, "two columns fit with nothing to scroll").toEqual({ columns: 2, bar: 0, scrolls: false });
      expect(read.short, "shorter than two columns, one beside the scrollbar").toEqual({ columns: 1, bar: read.bar, scrolls: true });
      expect(read.sliding, "two columns scroll a box a share of them tall").toEqual({ columns: 1, bar: read.bar, scrolls: true });
      expect(read.open, "as tall as two columns, the list as it stood before").toEqual({ columns: 2, bar: 0, scrolls: false });
      expect([...thrown, ...read.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list whose box is at its cap before its slide ends stands in as many columns as before it was shut", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // AND HEARD WHERE NO SIZE CHANGES. A box that opens to what it holds, up to
  // a cap a little taller than two columns, is at its cap with the list in one
  // before its slide ends, and until it ends is a share of what it holds:
  // shorter than two columns with the list in two. Read at the last size the
  // box took and not at the end of the slide, the list stayed in one column,
  // scrolled, once the box stood still. So did one in a drawer whose share is
  // a ceiling, in WebKitGTK 2.52.4 at 168 dots an inch, at each of the three
  // widths walked where a scrollbar takes a column: the drawer was at its
  // share, to the engine's own step, a frame before its slide ended. The
  // runner hides every scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, UNDER(""));
      const read = await page.evaluate(async () => {
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const box = document.getElementById("nd-probe-box");
        const items = box.querySelector(".nd-option-list-items");
        const slid = async () => {
          await frames(2);
          await Promise.all(box.getAnimations().map((slide) => slide.finished));
          await frames(6);
        };
        box.style.overflowY = "scroll";
        const bar = box.offsetWidth - box.clientWidth;
        box.style.overflowY = "auto";
        await frames(4);
        const style = getComputedStyle(items);
        const two = 2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0);
        const stood = () => ({
          columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
          bar: box.offsetWidth - box.clientWidth,
          scrolls: box.scrollHeight > box.clientHeight,
        });
        // IN THE BAND: two columns with no scrollbar, one beside it.
        box.style.inlineSize = `${two + bar / 2}px`;
        const open = "calc-size(max-content, size)";
        box.style.blockSize = open;
        await frames(6);
        const before = stood();
        const cap = box.clientHeight + 10;
        // BESIDE THE SCROLLBAR, where two columns would leave it none again: what
        // else the box held is gone, which nothing tells the list. And a
        // transition that ends beside the box, which moves nothing of it: a
        // button's colour.
        const more = document.createElement("div");
        more.style.blockSize = "var(--noctua-space-8)";
        box.style.blockSize = `${box.clientHeight}px`;
        box.append(more);
        await frames(6);
        more.remove();
        await frames(6);
        const short = stood();
        const beside = document.createElement("div");
        box.before(beside);
        let read = 0;
        const reads = new MutationObserver((records) => {
          read += records.length;
        });
        reads.observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"] });
        beside.dispatchEvent(new TransitionEvent("transitionend", { propertyName: "color", bubbles: true }));
        await frames(3);
        reads.disconnect();
        beside.remove();
        box.style.maxBlockSize = `${cap}px`;
        box.style.transition = "block-size 400ms linear"; // allow-literal: a slide long enough to be seen at its cap, which no token names
        box.style.blockSize = "calc-size(max-content, size * 0)";
        await slid();
        box.style.blockSize = open;
        // The frames it stood at its cap in, one column beside the scrollbar,
        // as it slid on.
        let early = 0;
        do {
          await frames(1);
          if (box.getAnimations().length > 0 && box.clientHeight === cap && stood().columns === 1) early += 1;
        } while (box.getAnimations().length > 0);
        await frames(6);
        return { bar, before, short, read, early, after: stood(), errors: window.ndErrors };
      });
      expect(read.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      expect(read.before, "two columns fit with nothing to scroll").toEqual({ columns: 2, bar: 0, scrolls: false });
      expect(read.short, "what else the box held gone, one column beside the scrollbar").toEqual({ columns: 1, bar: read.bar, scrolls: true });
      expect(read.read, "a transition beside the box ended, and the list was read").toBe(0);
      expect(read.early, "the box was never at its cap as it slid, so this asks nothing").toBeGreaterThan(1);
      expect(read.after, "open again, the list as it stood before").toEqual(read.before);
      expect([...thrown, ...read.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns lists beside one scrollbar are not laid out as the box they share changes height, while it has more to scroll than each would save", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // WHAT A LIST WAS READ AT STANDS while its box alone changes height. A panel
  // that slides open tells every list in it at every frame, and each was laid
  // out four times at each, one after the other: eight in one panel took half
  // its frames in WebKitGTK 2.52.4 with scrollbars that take room, where 0.4.3
  // drew them all. So a list is read again only once the box has no more to
  // scroll than the list saves in more columns, and not as each part of a
  // slide around it ends; and one alone is freed there, as every other test of
  // this holds. The runner hides every scrollbar, so this browser draws them.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      for (const count of [1, 8]) {
        const page = await context.newPage();
        const lists = Array.from({ length: count }, (_, at) => LEADER.replace('id="nd-probe"', `id="nd-probe-${at}"`).replace('"probe"', `"probe-${at}"`));
        const thrown = await openBare(page, UNDER("").replace(LEADER, lists.join("")));
        const read = await page.evaluate(async () => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const box = document.getElementById("nd-probe-box");
          const items = [...box.querySelectorAll(".nd-option-list-items")];
          box.style.overflowY = "scroll";
          const bar = box.offsetWidth - box.clientWidth;
          box.style.overflowY = "auto";
          await frames(4);
          const style = getComputedStyle(items[0]);
          const two = 2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0);
          const columns = () => items.map((list) => new Set([...list.children].map((item) => Math.round(item.getBoundingClientRect().left))).size);
          // IN THE BAND: two columns with no scrollbar, one beside it.
          box.style.inlineSize = `${two + bar / 2}px`;
          box.style.blockSize = "auto";
          await frames(6);
          const open = box.clientHeight;
          box.style.blockSize = `${open / 4}px`;
          await frames(8);
          const beside = { columns: columns(), bar: box.offsetWidth - box.clientWidth };
          let laid = 0;
          const reads = new MutationObserver((records) => {
            laid += records.length;
          });
          for (const list of items) reads.observe(list, { attributes: true, attributeFilter: ["data-nd-measuring"] });
          let steps = 0;
          for (; steps < 10; steps += 1) {
            box.style.blockSize = `${open / 4 + ((open / 2) * (steps + 1)) / 10}px`;
            await frames(2);
          }
          const slid = laid;
          for (const property of ["block-size", "opacity", "transform"]) box.dispatchEvent(new TransitionEvent("transitionend", { propertyName: property, bubbles: true }));
          await frames(2);
          const ended = laid - slid;
          // Read still where its own words change.
          items[0].querySelector(".nd-option-item-label").firstChild.data += ".";
          await frames(2);
          const written = laid - slid - ended;
          box.style.blockSize = `${open}px`;
          await frames(8);
          reads.disconnect();
          const freed = { columns: columns(), scrolls: box.scrollHeight > box.clientHeight };
          const errors = [...window.ndErrors];
          // ITS OWN SIZE IS ALWAYS READ, one its page holds shorter than its
          // options too, which has more to scroll itself than it would save: in
          // three columns or two, then in one step in two or one and as tall as
          // two. Its root clips what runs out of it for a read, so the box
          // drops its scrollbar in it, before this as well, and the engine says
          // a size was not delivered: the errors asked for are the ones above.
          items[0].closest(".nd-option-list").style.blockSize = "var(--noctua-space-1)";
          box.style.inlineSize = `${1.5 * two + (Number.parseFloat(style.columnGap) || 0) / 2 + bar / 2}px`;
          box.style.blockSize = `${open / 8}px`;
          await frames(8);
          const three = columns();
          box.style.inlineSize = `${two + bar / 2}px`;
          box.style.blockSize = `${open}px`;
          await frames(8);
          return { bar, beside, slid, ended, written, freed, three, held: columns(), errors };
        });
        const what = `${count} in one box`;
        expect(read.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
        expect(read.beside, `${what}: shorter than two columns, each in one beside the scrollbar`).toEqual({ columns: Array(count).fill(1), bar: read.bar });
        expect(read.slid, `${what}: laid out as the box alone grew, ten steps`).toBe(0);
        expect(read.ended, `${what}: laid out as three transitions of the box ended`).toBe(0);
        expect(read.written, `${what}: a name written again is read`).toBeGreaterThan(0);
        // One is freed as its box holds it. Several, each read by itself, stay
        // beside a scrollbar none of them frees alone, as the contract says.
        if (count === 1) expect(read.freed, `${what}: as tall as two columns`).toEqual({ columns: [2], scrolls: false });
        else expect(read.freed.columns, `${what}: each beside the scrollbar`).toEqual(Array(count).fill(1));
        if (count === 1) expect([read.three, read.held], `${what}, held shorter than its options: beside the scrollbar in two columns of three, then in two of two`).toEqual([[2], [2]]);
        expect([...thrown, ...read.errors], `${what}: an observer loop, or a throw`).toEqual([]);
        await page.close();
      }
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a name written as a reader glides down the box lets the glide go on, where more columns would scroll too or would not come back", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // READ, NOT LAID OUT, WHERE IT WOULD NOT BE FREED. A list laid out in more
  // columns takes its box's scrollbar for that layout, and the box is written
  // back where its reader was, which ends a glide they had begun: a wheel's, a
  // key's or a `scrollTo`'s. So a list that would scroll in more columns too is
  // read held at its size and no more, and one the scrollbar's room does not
  // reach is left alone: a name written as the box glides down leaves the
  // glide its way to the end, as in 0.4.3. AND THE LIST'S OWN ROOT IS A BOX TOO:
  // a page may give it an `overflow` and a height, by the class it has there,
  // and clipped for the read it was no box that scrolls, so its glide ended
  // where it was. AND WHERE ITS LENGTH DOES NOT SAY SO: half of it would fit the
  // box, and its two columns, one an option longer, do not. The runner hides
  // every scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const own of [false, true, "root", "half"]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, reducedMotion: "no-preference" });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, UNDER(""));
        const read = await page.evaluate(async (own) => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const outer = document.getElementById("nd-probe-box");
          const root = outer.querySelector(".nd-option-list");
          const items = root.querySelector(".nd-option-list-items");
          outer.style.overflowY = "scroll";
          const bar = outer.offsetWidth - outer.clientWidth;
          outer.style.overflowY = "auto";
          const box = own === "root" ? root : outer;
          // Six menus long, so there is a way to glide, and two columns of it
          // scroll the box too.
          const menu = [...items.children];
          for (let more = 1; more < 6; more += 1) items.append(...menu.map((item) => item.cloneNode(true)));
          await frames(4);
          const style = getComputedStyle(items);
          const two = 2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0);
          if (own === true) {
            // A wrapper of a width of its own, which the scrollbar's room does
            // not reach, in a box two columns of it would not scroll.
            const wrap = document.createElement("div");
            wrap.style.inlineSize = `${two - bar / 2}px`;
            root.replaceWith(wrap);
            wrap.append(root);
            box.style.inlineSize = "100%";
            await frames(4);
            box.style.blockSize = `${0.6 * root.offsetHeight}px`;
          } else if (own === "root") {
            // By a rule, as a page writes it: a style on the root itself wins
            // over whatever the stylesheet writes there for the read.
            const sheet = document.createElement("style");
            sheet.textContent = `.nd-probe-scrolls { overflow-y: auto; max-block-size: 40vh; inline-size: ${two + bar / 2}px }`;
            document.head.append(sheet);
            root.classList.add("nd-probe-scrolls");
            outer.style.blockSize = "auto";
          } else {
            box.style.inlineSize = `${two + bar / 2}px`;
            if (own) {
              // An option more in the first of two columns than in the second,
              // and a box a quarter of an option shorter than they are.
              if (items.children.length % 2 === 0) items.lastElementChild.remove();
              const margins = box.scrollHeight - items.offsetHeight;
              box.style.blockSize = `${items.offsetHeight / 2 + items.children[0].offsetHeight / 4 + margins}px`;
            }
          }
          await frames(10);
          const columns = new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size;
          const end = box.scrollHeight - box.clientHeight;
          box.scrollTo({ top: end, behavior: "smooth" });
          for (let left = 60; left > 0 && box.scrollTop < end / 4; left -= 1) await frames(1);
          const begun = box.scrollTop;
          const label = items.querySelector(".nd-option-item-label");
          label.textContent = `${label.textContent}`;
          await Promise.resolve();
          let last = -1;
          for (let left = 200; left > 0 && last !== box.scrollTop; left -= 1) {
            last = box.scrollTop;
            await frames(4);
          }
          return { bar, columns, beside: box.offsetWidth - box.clientWidth, end, begun, stopped: box.scrollTop, errors: window.ndErrors };
        }, own);
        const what = own === "root" ? "down its own root" : own === "half" ? "in a box half of it would fit" : own ? "in a wrapper of a width of its own" : "where two columns scroll too";
        expect(read.bar, `${what}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
        expect({ columns: read.columns, beside: read.beside }, `${what}: one column beside the scrollbar`).toEqual({ columns: 1, beside: read.bar });
        expect(read.begun, `${what}: the box had glided nowhere, so this asks nothing`).toBeGreaterThan(0);
        expect(read.begun, `${what}: the box was at its end already, so this asks nothing`).toBeLessThan(read.end);
        expect(Math.abs(read.stopped - read.end), `${what}: the glide stopped short of the end`).toBeLessThan(1);
        expect([...thrown, ...read.errors], `${what}: an observer loop, or a throw`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

/** Boxes that scroll still whatever a list in them saves, and how tall each is of the list in one column. */
const SCROLLS_STILL = [
  { name: "in a box around a wrapper of a set height", box: 0.65, wrap: { blockSize: 1.1 } },
  // In two columns the box scrolls less than in one, and further than a glide
  // has gone as the name is written.
  { name: "in a box around a wrapper with a least height", box: 0.55, wrap: { minBlockSize: 0.95 } },
  { name: "in a box around a list with a least height of its own", box: 0.65, list: { minBlockSize: 1.1 } },
  { name: "in a page with a header and a main at least as tall as the window", page: true },
];

test("in columns a name written as a reader glides lets the glide go on in a box that scrolls whatever the list saves, as 0.4.3 let it", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE PLACE IS WRITTEN BACK ONLY WHERE THE LAYOUT IN MORE COLUMNS MOVED IT. A
  // list that would save as much height as its box has to scroll is laid out in
  // more columns for one layout, and its box written back where its reader was.
  // A place written ends a glide, though it is the one the box is at, and a
  // box that something else in it keeps as tall, a wrapper or a list with a
  // height of its own or a page's `main` with a `min-height: 100vh`, scrolls
  // still in that layout and holds its reader: there each name written as a
  // reader glided ended the glide where it was, 98 pixels down of 158 in
  // Chromium 150 and 80 of 100 in WebKitGTK 2.52.4, where 0.4.3 let it reach
  // its end. AND ONE WHO WAS MOVED IS PUT BACK: at the end of a box that scrolls
  // less with the list in two columns, a name written again leaves them there.
  // Against 0.4.3's band and script. The runner hides every scrollbar, so this
  // browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const kept of SCROLLS_STILL) {
      const drive = async (as043) => {
        const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, reducedMotion: "no-preference" });
        try {
          const page = await context.newPage();
          const body = kept.page
            ? `<div style="block-size: var(--noctua-space-32)"></div><main style="min-block-size: 100vh">${LEADER}</main>`
            : `<div id="nd-probe-box" style="overflow-y: auto"><div id="nd-probe-wrap">${LEADER}</div></div>`;
          const thrown = await openBare(page, body, as043);
          const sizes = await page.evaluate(async (kept) => {
            window.ndFrames = (count) =>
              new Promise((done) => {
                const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
                next(count);
              });
            const items = document.querySelector(".nd-option-list-items");
            const probe = document.createElement("div");
            probe.style.overflowY = "scroll";
            document.body.append(probe);
            const bar = probe.offsetWidth - probe.clientWidth;
            probe.remove();
            // Two menus long, so there is a way to glide.
            items.append(...[...items.children].map((item) => item.cloneNode(true)));
            await window.ndFrames(4);
            const style = getComputedStyle(items);
            const two = 2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0);
            const tall = items.children.length * items.children[0].offsetHeight;
            if (!kept.page) {
              const box = document.getElementById("nd-probe-box");
              const held = (of, set = {}) => {
                for (const [name, share] of Object.entries(set)) of.style[name] = `${share * tall}px`;
              };
              held(box, { blockSize: kept.box });
              held(document.getElementById("nd-probe-wrap"), kept.wrap);
              held(items, kept.list);
              box.style.inlineSize = `${two + bar / 2}px`;
            }
            return { bar, width: Math.round(two + bar / 2), height: Math.ceil(tall) };
          }, kept);
          if (kept.page) await page.setViewportSize({ width: sizes.width, height: sizes.height });
          const read = await page.evaluate(async (kept) => {
            const items = document.querySelector(".nd-option-list-items");
            const label = items.querySelector(".nd-option-item-label");
            const scroller = kept.page ? document.scrollingElement : document.getElementById("nd-probe-box");
            await window.ndFrames(12);
            let measured = 0;
            new MutationObserver((records) => {
              measured += records.filter((record) => record.oldValue === null).length;
            }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
            const columns = new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size;
            const end = scroller.scrollHeight - scroller.clientHeight;
            scroller.scrollTo({ top: end, behavior: "smooth" });
            for (let left = 60; left > 0 && scroller.scrollTop === 0; left -= 1) await window.ndFrames(1);
            const begun = scroller.scrollTop;
            // A name written again as it was, as a framework writes it.
            label.textContent = `${label.textContent}`;
            let last = -1;
            for (let left = 200; left > 0 && last !== scroller.scrollTop; left -= 1) {
              last = scroller.scrollTop;
              await window.ndFrames(4);
            }
            const [stopped, written] = [scroller.scrollTop, measured];
            scroller.scrollTo({ top: end, behavior: "instant" });
            await window.ndFrames(2);
            label.textContent = `${label.textContent}`;
            await window.ndFrames(4);
            return { columns, end, begun, written, stopped, rested: scroller.scrollTop, errors: window.ndErrors };
          }, kept);
          return { ...read, bar: sizes.bar, errors: [...thrown, ...read.errors] };
        } finally {
          await context.close();
        }
      };
      const now = await drive(false);
      const then = await drive(true);
      const { name } = kept;
      expect(now.bar, `${name}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
      for (const [read, of] of [
        [then, "0.4.3's"],
        [now, "this one's"],
      ]) {
        expect(read.columns, `${name}: ${of} list stands in one column beside the scrollbar`).toBe(1);
        expect(read.begun, `${name}: ${of} box had glided nowhere, so this asks nothing`).toBeGreaterThan(0);
        expect(read.begun, `${name}: ${of} box was at its end already, so this asks nothing`).toBeLessThan(read.end);
      }
      // Read, read again in two columns, and laid out in them.
      expect({ now: now.written, then: then.written }, `${name}: laid out in two columns for the name, else this asks nothing`).toEqual({ now: 3, then: 1 });
      expect(now.end, `${name}: as much to scroll as with 0.4.3`).toBe(then.end);
      expect(Math.abs(then.stopped - then.end), `${name}: 0.4.3's glide stopped short of the end`).toBeLessThan(1);
      expect(Math.abs(now.stopped - now.end), `${name}: the glide stopped at ${now.stopped} of ${now.end}`).toBeLessThan(1);
      expect(now.rested, `${name}: a reader at the end, once a name is written`).toBe(then.rested);
      expect(Math.abs(then.rested - then.end), `${name}: 0.4.3's reader was not at the end`).toBeLessThan(1);
      expect([...now.errors, ...then.errors], `${name}: an observer loop, or a throw`).toEqual([]);
    }
  } finally {
    await browser.close();
  }
});

test("in columns an option gone above what a reader sees moves none of the rows they see, where a scrollbar keeps the list in fewer columns", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE READ IN MORE COLUMNS KEEPS THE PAGE'S PLACE TOO. A list beside a
  // scrollbar is read in the columns its room holds without it, and there the
  // rows a reader sees stand in another column. Chromium 150, which keeps a row
  // in place from one layout to the next, held on to none after that read, and
  // the next option gone above a reader moved the rows they saw by up to its
  // height, once at each change, where 0.4.3 moved them by none. So the box
  // that scrolls the list is told to hold on to no row until the list is laid
  // out as it was (`freeOfBar`). Read at a change of the options and as the box
  // is made wider; with more in the box under the list; and where the page
  // scrolls it. AND A LIST WHOSE OWN ROOT SCROLLS, by a class its page gives
  // it, is not read in more columns for the scrollbar of a box around it: laid
  // out in them, its root had less to scroll, and its reader was put up by it.
  // The runner hides every scrollbar, so this browser draws them, as a window
  // does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const where of ["in a box", "in a box with more under the list", "in a box made wider", "in the page", "in its own root, in a box that scrolls"]) {
      const context = await browser.newContext({ viewport: { width: 1200, height: 600 } });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, where === "in the page" ? LEADER : UNDER(""));
        const { wide, tall, bar } = await page.evaluate(async (where) => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const probe = document.createElement("div");
          probe.style.overflowY = "scroll";
          document.body.append(probe);
          const bar = probe.offsetWidth - probe.clientWidth;
          probe.remove();
          const items = document.querySelector(".nd-option-list-items");
          // Three options, one as tall as nine and two as tall as thirteen, of
          // one name. Two columns of it are 25 options tall, the last alone in
          // the second, and three are 13. So in what scrolls it, over a third
          // of the two, it is read in three at each change and stays in two;
          // and while it is, a reader near its end is past every row, where the
          // engine lets go of the one it held.
          const row = items.children[0].offsetHeight;
          const option = items.children[0].cloneNode(true);
          option.style.boxSizing = "border-box";
          items.replaceChildren(
            ...[1, 1, 1, 9, 13, 13].map((rows) => {
              const item = option.cloneNode(true);
              item.style.blockSize = `${rows * row}px`;
              return item;
            }),
          );
          await frames(4);
          const style = getComputedStyle(items);
          const column = Number.parseFloat(style.columnWidth);
          const three = 3 * column + 2 * Number.parseFloat(style.columnGap);
          // IN THE BAND: three columns with no scrollbar, two beside it.
          const box = document.getElementById("nd-probe-box");
          const margins = (box ? box.scrollHeight : document.body.offsetHeight) - items.offsetHeight;
          const [wide, tall] = [Math.ceil(three) + bar / 2, 8.5 * row + margins];
          if (box) {
            box.style.blockSize = `${tall}px`;
            if (where === "in a box made wider") {
              box.style.inlineSize = `${column + bar}px`;
              await frames(6);
            }
            if (where === "in a box with more under the list") {
              const more = document.createElement("div");
              more.style.blockSize = `${row / 8}px`;
              box.append(more);
            }
            box.style.inlineSize = `${wide}px`;
            if (where.startsWith("in its own root")) {
              // Beside its root's scrollbar as well, and that root taller than
              // the box.
              const sheet = document.createElement("style");
              sheet.textContent = `.nd-probe-scrolls { box-sizing: border-box; overflow-y: auto; max-block-size: ${tall}px }`;
              document.head.append(sheet);
              box.style.inlineSize = `${wide + bar}px`;
              box.style.blockSize = `${tall - row}px`;
              items.parentElement.classList.add("nd-probe-scrolls");
            }
            await frames(6);
          }
          return { wide, tall, bar };
        }, where);
        expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
        if (where === "in the page") await page.setViewportSize({ width: wide, height: Math.round(tall) });
        const { beside, steps, errors } = await page.evaluate(async (where) => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const items = document.querySelector(".nd-option-list-items");
          const page = document.documentElement;
          const box = where === "in the page" ? page : where.startsWith("in its own root") ? items.parentElement : document.getElementById("nd-probe-box");
          const top = () => (box === page ? 0 : box.getBoundingClientRect().top);
          await frames(6);
          // Past the 13 options three columns are tall, short of the end.
          const row = items.children[4];
          box.scrollTop = 15 * items.children[0].offsetHeight;
          await frames(4);
          const seen = (change) => ({
            change,
            columns: new Set([...items.children].filter((item) => !item.hidden).map((item) => Math.round(item.getBoundingClientRect().left))).size,
            row: row.getBoundingClientRect().top - top(),
            scrolled: box.scrollTop,
          });
          const beside = box === page ? innerWidth - page.clientWidth : box.offsetWidth - box.clientWidth;
          const steps = [seen("")];
          let reads = 0;
          // Marked for each, and the mark taken off.
          new MutationObserver((records) => (reads += records.length / 2)).observe(items, { attributeFilter: ["data-nd-measuring"] });
          for (const change of ["removed", "removed", "hidden"]) {
            reads = 0;
            const option = items.querySelector(".nd-option-item:not([hidden])");
            if (change === "hidden") option.hidden = true;
            else option.remove();
            await frames(3);
            steps.push({ ...seen(change), reads });
          }
          return { beside, steps, errors: window.ndErrors };
        }, where);
        expect({ columns: steps[0].columns, beside }, `${where}: two columns beside the scrollbar`).toEqual({ columns: 2, beside: bar });
        for (const [at, step] of steps.entries()) {
          if (at === 0) continue;
          const what = `${where}, change ${at}, an option ${step.change} above`;
          expect(step.columns, `${what}: still two columns`).toBe(2);
          // For the option and for its root's new size, as it stands and in
          // three columns; and in its own root, which keeps its size, as it
          // stands.
          expect(step.reads, `${what}: read as often as told, and in three columns`).toBe(where.startsWith("in its own root") ? 1 : 4);
          expect(Math.abs(step.row - steps[at - 1].row), `${what}: it moved the rows a reader sees`).toBeLessThanOrEqual(1);
          expect(steps[at - 1].scrolled - step.scrolled, `${what}: it moved nothing, so this asks nothing`).toBeGreaterThan(1);
        }
        expect([...thrown, ...errors], `${where}: an observer loop, or a throw`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list its length says would scroll in more is laid out for a change no more than 0.4.3 laid it out, where a scrollbar keeps it in fewer", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // NOTHING IS READ TO LEARN WHAT THE LENGTH OF A LIST SAYS. Read all the same
  // in the columns its room holds without the scrollbar, twice at each key that
  // filters it, a list of a thousand options was laid out nine times for a key
  // where 0.4.3 laid it out five, and the key took nearly twice as long. By the
  // engine's own count of the layouts it makes, for a name written again as it
  // was and for options filtered out and back, in a box and in the page. The
  // runner hides every scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const where of ["in a box", "in the page"]) {
      const layouts = {};
      for (const as043 of [true, false]) {
        const context = await browser.newContext({ viewport: { width: 1000, height: 400 } });
        try {
          const page = await context.newPage();
          const thrown = await openBare(page, where === "in the page" ? LEADER : `<div id="nd-probe-box" style="overflow-y: auto; block-size: 100vh">${LEADER}</div>`, as043);
          const { wide, bar } = await page.evaluate(async () => {
            const items = document.querySelector(".nd-option-list-items");
            // Eight menus long: more than two of the window it is in.
            const menu = [...items.children];
            for (let more = 1; more < 8; more += 1) items.append(...menu.map((item) => item.cloneNode(true)));
            const probe = document.createElement("div");
            probe.style.overflowY = "scroll";
            document.body.append(probe);
            const bar = probe.offsetWidth - probe.clientWidth;
            probe.remove();
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const style = getComputedStyle(items);
            return { wide: Math.ceil(2 * Number.parseFloat(style.columnWidth) + Number.parseFloat(style.columnGap)) + Math.floor(bar / 2), bar };
          });
          expect(bar, "this browser draws scrollbars that take room").toBeGreaterThan(1);
          // IN THE BAND: two columns with no scrollbar, one beside it.
          await page.setViewportSize({ width: wide, height: 400 });
          const cdp = await context.newCDPSession(page);
          await cdp.send("Performance.enable");
          const count = async (change) => {
            await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
            const made = async () => (await cdp.send("Performance.getMetrics")).metrics.find(({ name }) => name === "LayoutCount").value;
            const before = await made();
            await page.evaluate(async (change) => {
              const options = [...document.querySelectorAll(".nd-option-item")];
              const name = options[0].querySelector(".nd-option-item-label").firstChild;
              if (change === "a name written again") name.data = `${name.data}`;
              else for (const option of options.slice(0, 7)) option.hidden = change === "options filtered out";
              await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))));
            }, change);
            return (await made()) - before;
          };
          const seen = {};
          for (const change of ["a name written again", "options filtered out", "options filtered back"]) seen[change] = await count(change);
          layouts[as043] = seen;
          const beside = await page.evaluate(() => {
            const items = document.querySelector(".nd-option-list-items");
            const style = getComputedStyle(items);
            const box = document.getElementById("nd-probe-box");
            return {
              columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
              bar: box ? box.offsetWidth - box.clientWidth : innerWidth - document.documentElement.clientWidth,
              short: 2 * Number.parseFloat(style.columnWidth) + Number.parseFloat(style.columnGap) - Number.parseFloat(style.width),
            };
          });
          expect({ columns: beside.columns, bar: beside.bar }, `${where}: one column beside the scrollbar`).toEqual({ columns: 1, bar });
          expect(beside.short, `${where}: two columns fit beside the scrollbar, so this asks nothing`).toBeGreaterThan(0);
          expect(beside.short, `${where}: two columns fit no more without the scrollbar, so this asks nothing`).toBeLessThan(bar - 0.5);
          expect([...thrown, ...(await page.evaluate(() => window.ndErrors))], `${where}: an observer loop, or a throw`).toEqual([]);
        } finally {
          await context.close();
        }
      }
      for (const [change, made] of Object.entries(layouts.true)) expect(made, `${where}, ${change}: no layout is counted, so this asks nothing`).toBeGreaterThan(0);
      expect(layouts.false, `${where}: the layouts of each change, to 0.4.3's`).toEqual(layouts.true);
    }
  } finally {
    await browser.close();
  }
});

test("in columns a read styles the list and its root, and none of what they hold", async ({ page }) => {
  // A READ LAYS THE WHOLE LIST OUT, AND STYLES TWO BOXES. The root was clipped
  // for it by a rule that found the root by the list it holds, `:has()`, and
  // Chromium 150 styled every part of every option twice at each read: a
  // keystroke that filters a list of a thousand took 111 to 113 milliseconds
  // where 0.4.3 took 65 to 67, and it takes that again. The engine's own count of
  // the elements it styles, as a name is written again as it was, in the text
  // that holds it: another text in its place, or a column of another width, has
  // the engine style them all whatever the read does.
  await openBare(page, LEADER);
  const options = 64;
  await page.evaluate(async (options) => {
    const items = document.querySelector(".nd-option-list-items");
    const model = items.children[0];
    items.replaceChildren(...Array.from({ length: options }, () => model.cloneNode(true)));
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, options);
  const cdp = await page.context().newCDPSession(page);
  const styled = async (change) => {
    const events = [];
    const hear = ({ value }) => events.push(...value);
    cdp.on("Tracing.dataCollected", hear);
    await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["devtools.timeline"] }, transferMode: "ReportEvents" });
    const reads = await page.evaluate(async (change) => {
      const items = document.querySelector(".nd-option-list-items");
      let reads = 0;
      const heard = new MutationObserver((records) => {
        reads += records.filter((record) => record.oldValue === null).length;
      });
      heard.observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
      const name = items.querySelector(".nd-option-item-label").firstChild;
      if (change === "a name written again") name.data = `${name.data}`;
      else items.style.fontStyle = "italic";
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      heard.disconnect();
      return reads;
    }, change);
    const done = new Promise((resolve) => cdp.once("Tracing.tracingComplete", resolve));
    await cdp.send("Tracing.end");
    await done;
    cdp.off("Tracing.dataCollected", hear);
    return { reads, count: events.reduce((sum, { name, args }) => sum + (name === "UpdateLayoutTree" ? (args.elementCount ?? 0) : 0), 0) };
  };
  // The least of two: on a desktop Chromium styles the whole page once more
  // some time after it starts, for the system's colours.
  const names = [await styled("a name written again"), await styled("a name written again")];
  expect(names.map(({ reads }) => reads), "a name written again is read once").toEqual([1, 1]);
  expect((await styled("a style of the list's own")).count, "what it holds, styled, or this counts nothing").toBeGreaterThan(options);
  expect(Math.min(...names.map(({ count }) => count)), `${names.map(({ count }) => count).join(" and ")} elements styled for a list of ${options}`).toBeLessThan(options / 4);
});

test("in columns a list whose own root scrolls, and has nothing to, keeps its columns as a name is written", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE READ BRINGS ITS ROOT NO SCROLLBAR. One column is taller than two, so
  // read with nothing clipped, a root a page lets scroll had more to scroll for
  // the moment of the read, drew its scrollbar, and stood in one column beside
  // it from then on, though two fitted with none: in WebKitGTK 2.52.4 at seven
  // widths of twelve. The list clips itself down for the read, so no box around
  // it, its root the first of them, has more to scroll. The runner hides every
  // scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const scale of [1, 1.75]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: scale });
      try {
        const page = await context.newPage();
        const thrown = await openBare(page, UNDER(""));
        const read = await page.evaluate(async () => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const box = document.getElementById("nd-probe-box");
          const root = box.querySelector(".nd-option-list");
          const items = root.querySelector(".nd-option-list-items");
          box.style.overflowY = "scroll";
          const bar = box.offsetWidth - box.clientWidth;
          box.style.overflowY = "auto";
          box.style.blockSize = "auto";
          await frames(4);
          const style = getComputedStyle(items);
          const two = 2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0);
          const sheet = document.createElement("style");
          document.head.append(sheet);
          const cap = (most) => {
            sheet.textContent = `.nd-probe-scrolls { overflow-y: auto; max-block-size: ${most}; inline-size: ${two + bar / 2}px }`;
          };
          cap("none");
          root.classList.add("nd-probe-scrolls");
          await frames(4);
          cap(`${root.offsetHeight + 6}px`);
          await frames(4);
          const stood = () => ({
            columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
            bar: root.offsetWidth - root.clientWidth,
          });
          const before = stood();
          const label = items.querySelector(".nd-option-item-label");
          label.textContent = `${label.textContent}`;
          await frames(6);
          return { bar, before, after: stood(), errors: window.ndErrors };
        });
        const what = `at ${scale}`;
        expect(read.bar, `${what}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
        expect(read.before, `${what}: two columns and nothing to scroll, or this asks nothing`).toEqual({ columns: 2, bar: 0 });
        expect(read.after, `${what}: once a name is written`).toEqual(read.before);
        expect([...thrown, ...read.errors], `${what}: an observer loop, or a throw`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list whose box drops its scrollbar for it says nothing undelivered of what else the box holds: a second list, or a paragraph the page watches", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // FREED IN THE NEXT FRAME. A box made wider tells its list, which is laid out
  // in the columns its room holds with no scrollbar, so the box drops it and is
  // wider again by as much, with all it holds. Freed in the delivery that told
  // the list, everything else heard there, by this script or by the page, was a
  // size the engine said it did not deliver: "ResizeObserver loop completed
  // with undelivered notifications" on the window, in WebKitGTK 2.52.4 at 20 of
  // 24 widths a panel of two lists was made wider to, and none with 0.4.3's
  // script. A page that counts its errors counts each. Chromium reads a size as
  // it tells each observer and that engine before it tells any, so here what
  // stands beside the list is heard first, by an observer made before the
  // list's. The runner hides every scrollbar, so this browser draws them, as a
  // window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const beside of ["a second list", "a paragraph the page watches"]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
      try {
        const page = await context.newPage();
        const second = beside === "a second list" ? LEADER.replace('id="nd-probe"', 'id="nd-probe-second"').replace('"probe"', '"second"') : '<p id="nd-probe-watched">Words of the page.</p>';
        const thrown = await openBare(page, UNDER("").replace(LEADER, second + LEADER));
        const read = await page.evaluate(async () => {
          const frames = (count) =>
            new Promise((done) => {
              const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
              next(count);
            });
          const box = document.getElementById("nd-probe-box");
          const items = document.getElementById("nd-probe");
          // One option, as tall in one column as in two.
          for (const option of [...(document.getElementById("nd-probe-second")?.children ?? [])].slice(1)) option.remove();
          const watched = document.getElementById("nd-probe-watched");
          if (watched) {
            const { enhanceOptionLists, releaseOptionLists } = await import("/assets/option-list.js");
            releaseOptionLists(box);
            new ResizeObserver(() => {}).observe(watched);
            enhanceOptionLists(box);
          }
          box.style.overflowY = "scroll";
          const bar = box.offsetWidth - box.clientWidth;
          box.style.overflowY = "auto";
          await frames(4);
          const style = getComputedStyle(items);
          const column = Number.parseFloat(style.columnWidth);
          const gap = Number.parseFloat(style.columnGap) || 0;
          const wide = `${2 * column + gap + bar / 2}px`;
          const stood = () => ({
            columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
            bar: box.offsetWidth - box.clientWidth,
          });
          box.style.blockSize = "auto";
          box.style.inlineSize = wide;
          await frames(6);
          const open = box.clientHeight;
          // As tall as two columns hold it, and narrow: one, beside the scrollbar.
          box.style.blockSize = `${open + 6}px`;
          box.style.inlineSize = `${column + gap}px`;
          await frames(6);
          const narrow = stood();
          box.style.inlineSize = wide;
          await frames(6);
          const freed = stood();
          // Released between the size it is told of and the frame it is freed
          // in, whose turn comes after one asked for in the frame before.
          const { releaseOptionLists } = await import("/assets/option-list.js");
          box.style.inlineSize = `${column + gap}px`;
          await frames(6);
          await frames(1);
          box.style.inlineSize = wide;
          await frames(1);
          releaseOptionLists(box);
          await frames(6);
          return { bar, narrow, wide: freed, released: items.parentElement.getAttribute("style"), errors: window.ndErrors };
        });
        expect(read.bar, `${beside}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
        expect(read.narrow, `${beside}: narrow, one column beside the scrollbar, or this asks nothing`).toEqual({ columns: 1, bar: read.bar });
        expect(read.wide, `${beside}: made wider, two columns and no scrollbar`).toEqual({ columns: 2, bar: 0 });
        expect(read.released ?? "", `${beside}: released before the frame it was to be freed in, and a column written on it`).toBe("");
        expect([...thrown, ...read.errors], `${beside}: an observer loop, or a throw`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a grouped list on a page with no reset stays in the columns its room holds at every frame its box is made wider in", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // A GROUP'S LABEL HAS THE BROWSER'S MARGINS where a page takes none away, as
  // this one does. A list drawn in columns keeps them in. Read as one column
  // it let the first of them out through its edge, so the box that scrolls it
  // had more to scroll for the read, and one with less than that to spare drew
  // a scrollbar, beside which the list was laid out in one column, at 16
  // frames of these 30 in WebKitGTK 2.52.4 at 96 dots an inch and at 5 in
  // Chromium 150, with a size the engine said it did not deliver at each. The
  // runner hides every scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    const page = await context.newPage();
    const options = LEADER.match(/<li class="nd-option-item"[\s\S]*?<\/li>/g);
    const group = (name, held) =>
      `<li class="nd-option-group" role="group" aria-label="${name}"><p class="nd-option-group-label" aria-hidden="true">${name}</p><ul class="nd-option-group-list" role="none">${held.join("")}</ul></li>`;
    const grouped = LEADER.replace(options.join(""), group("Pages", options.slice(0, 3)) + group("Windows", options.slice(3)));
    expect(grouped, "no option of the menu is in a group").not.toBe(LEADER);
    const thrown = await openBare(page, UNDER("").replace(LEADER, grouped));
    const read = await page.evaluate(async () => {
      const frames = (count) =>
        new Promise((done) => {
          const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
          next(count);
        });
      const box = document.getElementById("nd-probe-box");
      const items = document.getElementById("nd-probe");
      const stood = () => ({
        columns: new Set([...items.querySelectorAll(".nd-option-item")].map((item) => Math.round(item.getBoundingClientRect().left))).size,
        bar: box.offsetWidth - box.clientWidth,
      });
      box.style.overflowY = "scroll";
      const bar = stood().bar;
      box.style.overflowY = "auto";
      await frames(4);
      const style = getComputedStyle(items);
      const wide = Math.ceil(2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0));
      const margin = Number.parseFloat(getComputedStyle(items.querySelector(".nd-option-group-label")).marginTop);
      box.style.blockSize = "auto";
      box.style.inlineSize = `${wide}px`;
      await frames(6);
      // As tall as two columns hold it, and half a label's margin to spare.
      box.style.blockSize = `${box.getBoundingClientRect().height + margin / 2}px`;
      await frames(6);
      const still = stood();
      const moving = [];
      for (let by = 1; by <= 30; by += 1) {
        box.style.inlineSize = `${wide + by}px`;
        await frames(1);
        moving.push(stood());
      }
      return { bar, margin, still, moving, errors: window.ndErrors };
    });
    expect(read.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
    expect(read.margin, "the page takes a label's margins away, so this asks nothing").toBeGreaterThan(4);
    expect(read.still, "two columns and no scrollbar, or this asks nothing").toEqual({ columns: 2, bar: 0 });
    expect(read.moving.filter(({ columns, bar }) => columns !== 2 || bar !== 0), "frames of the way in one column, or beside a scrollbar").toEqual([]);
    expect([...thrown, ...read.errors], "an observer loop, or a throw").toEqual([]);
  } finally {
    await browser.close();
  }
});

/**
 * Where the room a scrollbar gives back as it goes does not reach the list, or
 * reaches it short of a column: a wrapper around the list whose `size` is two
 * columns and their gap and `bar` times the scrollbar's width, centred or not,
 * in a box that scrolls it (`box`, 900 pixels wide or, `band`, two columns,
 * their gap and half the scrollbar or, `narrow`, two scrollbars less than
 * them, so it scrolls the wrapper across too), or where the page does, in the
 * page or
 * fixed over it. A list the room does not reach is never laid out in more
 * columns (`reaches`); one it reaches short of them is, and is put back.
 */
const LOOSE = [
  { name: "a wrapper of a width of its own, in a box that scrolls it", reaches: false, box: "wide", size: "inline-size", bar: -1 / 2 },
  {
    name: "a wrapper of a width of its own, wider than the box that scrolls it",
    reaches: false,
    box: "narrow",
    size: "inline-size",
    bar: -1 / 2,
  },
  {
    name: "a wrapper of a width of its own centred in a box that scrolls it",
    reaches: true,
    box: "wide",
    size: "inline-size",
    bar: -1 / 2,
    centred: true,
  },
  {
    name: "a wrapper whose cap the scrollbar's room reaches, short of a column",
    reaches: true,
    box: "band",
    size: "max-inline-size",
    bar: -1 / 4,
  },
  {
    name: "a centred column at its cap, where the page scrolls the list",
    reaches: false,
    size: "max-inline-size",
    bar: -1 / 2,
    centred: true,
  },
  { name: "a fixed box over a page that scrolls", reaches: false, fixed: true, size: "inline-size", bar: -1 / 2 },
  {
    name: "a list its page caps short of two columns, in a box that scrolls it",
    reaches: true,
    box: "wide",
    size: "max-inline-size",
    bar: -1 / 2,
    list: true,
  },
];

test("in columns a list the room a scrollbar gives back does not reach stays where its reader scrolled to, and is read as 0.4.3 read it", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE ROOM A SCROLLBAR GIVES BACK REACHES ONLY A LIST THAT TAKES IT. A list
  // beside a scrollbar in fewer columns than its room and the scrollbar hold
  // is laid out in more for one layout, where they would leave nothing to
  // scroll, so the box drops the scrollbar and the list stands in the room it
  // leaves. A list in a wrapper of a width of its own, in a centred column at
  // its cap, or in a fixed box gets none of that room: laid out in more
  // columns all the same, the box dropped its scrollbar for the layout, took
  // back the place a reader had scrolled to, and drew the list beside the
  // scrollbar again as wide as before, so the next frame read and freed it
  // again, three reads a frame, and nobody could scroll it. 0.4.3 read it once
  // and left it. So such a list is read once at a change, as 0.4.3 read it,
  // and kept where its reader scrolled to; one the room reaches short of a
  // column is laid out in more and put back, the reader where they were, and
  // read no more once it stands. And so is a list its page caps itself, which
  // the room its root takes back does not reach: counted as its root's room,
  // it was told to be freed each time it was put back, so the next frame read
  // and freed it again, three reads a frame. With the scrollbars Chromium draws, at a
  // scale of 1 and 1.75, and beside the bar a page asks to be drawn, each
  // against 0.4.3's band and script. The runner hides every scrollbar, so
  // this browser draws them.
  //
  // AND PUT BACK AT ONCE, ACROSS TOO, where what scrolls the list glides,
  // `scroll-behavior: smooth`, and scrolls across: the place was put back by a
  // glide from the top, a name written again on its way there kept the way for
  // the place, and the box, a scrollbar wider for the layout, took that much
  // back of what its reader had scrolled across. So a name is written three
  // times there, a few frames apart, and the reader stays at every frame.
  test.setTimeout(300_000);
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const [scale, drawn, glides] of [
      [1, false, false],
      [1.75, false, false],
      [1, true, false],
      [1, false, true],
    ]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: scale });
      try {
        for (const loose of LOOSE) {
          const drive = async (as043) => {
            const page = await context.newPage();
            const thrown = await openBare(
              page,
              `<div id="nd-probe-above"></div><div id="nd-probe-box" style="display: flow-root"><div id="nd-probe-wrap">${LEADER}</div></div><div id="nd-probe-after"></div>`,
              as043,
            );
            const facts = await page.evaluate(
              async ({ loose, drawn, glides }) => {
                const frames = (count, each = () => {}) =>
                  new Promise((done) => {
                    const next = (left) => {
                      each();
                      if (left <= 0) done();
                      else requestAnimationFrame(() => next(left - 1));
                    };
                    next(count);
                  });
                if (drawn) document.documentElement.dataset.ndPageScrollbars = "drawn";
                await frames(3);
                const box = document.getElementById("nd-probe-box");
                const wrap = document.getElementById("nd-probe-wrap");
                const items = box.querySelector(".nd-option-list-items");
                const label = items.querySelector(".nd-option-item-label");
                const probe = document.createElement("div");
                probe.style.overflowY = "scroll";
                document.body.append(probe);
                const bar = probe.offsetWidth - probe.clientWidth;
                probe.remove();
                const style = getComputedStyle(items);
                const two = 2 * Number.parseFloat(style.columnWidth) + (Number.parseFloat(style.columnGap) || 0);
                // How tall the list's box is in two columns, which leave
                // nothing to scroll.
                wrap.style.inlineSize = `${two + 20}px`;
                await frames(6);
                const tall = box.getBoundingClientRect().height;
                wrap.style.inlineSize = "";
                (loose.list ? items : wrap).style.setProperty(loose.size, `${two + loose.bar * bar}px`);
                if (loose.centred) wrap.style.marginInline = "auto";
                if (loose.fixed) wrap.style.cssText += "position: fixed; inset-block-start: 0; inset-inline-start: 0";
                let scroller = document.scrollingElement;
                // Across, a scrollbar more beside what the box shows.
                const under = glides ? bar : 0;
                if (loose.box) {
                  box.style.overflowY = "auto";
                  box.style.inlineSize = { band: `${two + bar / 2}px`, narrow: `${two - 2 * bar}px`, wide: "calc(3.5 * var(--noctua-space-64))" }[loose.box];
                  box.style.blockSize = `${Math.ceil(tall) + 4 + under}px`;
                  scroller = box;
                } else if (loose.fixed) {
                  document.getElementById("nd-probe-after").style.blockSize = `${innerHeight + 30}px`;
                } else {
                  document.getElementById("nd-probe-above").style.blockSize = `${Math.floor(innerHeight - tall - 6 - under)}px`;
                }
                if (glides) {
                  scroller.style.scrollBehavior = "smooth";
                  const wide = document.createElement("div");
                  wide.style.inlineSize = "200vw";
                  wide.style.blockSize = "1px"; // allow-literal: as little as is laid out, so the box scrolls across for it and no more down
                  (loose.box ? box : document.getElementById("nd-probe-after")).append(wide);
                }
                await frames(10);
                let measured = 0;
                new MutationObserver((records) => {
                  measured += records.filter((record) => record.oldValue === null).length;
                }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
                scroller.scrollTo({ top: scroller.scrollHeight, left: glides ? scroller.scrollWidth : 0, behavior: "instant" });
                await frames(2);
                const { scrollTop: scrolledTo, scrollLeft: across } = scroller;
                // A name written again as it was, as a framework writes it.
                const before = measured;
                const places = new Set();
                for (let at = 0; at < (glides ? 3 : 1); at += 1) {
                  label.textContent = `${label.textContent}`;
                  await frames(4, () => places.add(`${scroller.scrollTop} ${scroller.scrollLeft}`));
                }
                const written = measured - before;
                const rested = measured;
                await frames(10, () => places.add(`${scroller.scrollTop} ${scroller.scrollLeft}`));
                return {
                  bar,
                  columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
                  scrolledTo,
                  top: scroller.scrollTop,
                  across,
                  kept: places.size === 1 && places.has(`${scrolledTo} ${across}`),
                  places: [...places].join(", "),
                  written,
                  idle: measured - rested,
                  errors: window.ndErrors,
                };
              },
              { loose, drawn, glides },
            );
            await page.close();
            return { ...facts, errors: [...thrown, ...facts.errors] };
          };
          const now = await drive(false);
          const then = await drive(true);
          const times = glides ? 3 : 1;
          const what = `${drawn ? "drawn" : "the engine's bar"}, at ${scale}, ${glides ? "gliding and scrolled across, " : ""}${loose.name}`;
          expect(now.bar, `${what}: this browser draws scrollbars that take room`).toBeGreaterThan(0);
          expect(then.scrolledTo, `${what}: with 0.4.3 there was nothing to scroll, so this asks nothing`).toBeGreaterThan(0);
          if (glides) expect(then.across, `${what}: with 0.4.3 there was nothing to scroll across, so this asks nothing`).toBeGreaterThan(0);
          expect(then, `${what}: 0.4.3 read it once and left it, so this asks nothing`).toMatchObject({ written: times, idle: 0, top: then.scrolledTo, kept: true });
          expect(
            { columns: now.columns, scrolledTo: now.scrolledTo, top: now.top, across: now.across },
            `${what}: the columns 0.4.3 drew, a reader scrolled where 0.4.3 let them, and kept there`,
          ).toEqual({ columns: then.columns, scrolledTo: then.scrolledTo, top: then.scrolledTo, across: then.across });
          expect(now.kept, `${what}: the reader at every frame from ${now.scrolledTo} down and ${now.across} across: ${now.places}`).toBe(true);
          expect(now.idle, `${what}: read again and again once nothing changes`).toBe(0);
          if (!loose.reaches) expect(now.written, `${what}: read once at a change, as 0.4.3 read it`).toBe(times);
          expect([...now.errors, ...then.errors], `${what}: an observer loop, or a throw`).toEqual([]);
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list released in the frame its box is first heard in is not heard through that box", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // THE BOX IS HEARD FROM THE NEXT FRAME, AND ONLY FOR A LIST STILL ENHANCED
  // THEN. A list beside its scrollbar in fewer columns than its room holds
  // without it, where those would scroll too, has the box that scrolls it
  // heard from the next frame. Released before that frame, as a consumer
  // releases what it is about to take off the page, the list was heard through
  // the box all the same, its observer kept alive by it: it was read at every
  // size the box took, and its column written back on the released root. The
  // runner hides every scrollbar, so this browser draws them, as a window
  // does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, UNDER(""));
      const read = await page.evaluate(async () => {
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const { releaseOptionLists } = await import("/assets/option-list.js");
        const box = document.getElementById("nd-probe-box");
        const root = box.querySelector(".nd-option-list");
        const items = box.querySelector(".nd-option-list-items");
        const probe = document.createElement("div");
        probe.style.overflowY = "scroll";
        box.before(probe);
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        await frames(4);
        const style = getComputedStyle(items);
        const column = Number.parseFloat(style.columnWidth);
        const gap = Number.parseFloat(style.columnGap) || 0;
        // IN THE BAND: two columns with no scrollbar, one beside it.
        const wide = 2 * column + gap + bar / 2;
        box.style.inlineSize = `${wide}px`;
        box.style.blockSize = "auto";
        await frames(6);
        const two = box.clientHeight;
        // Shorter than two columns, and narrow: one column, beside the
        // scrollbar, which two would need too.
        box.style.blockSize = `${two - 20}px`;
        box.style.inlineSize = `${column + gap}px`;
        await frames(6);
        // Wide again, and released in the delivery that heard it, after the
        // list's own observer, which was made first.
        const beside = await new Promise((done) => {
          new ResizeObserver((_, observer) => {
            observer.disconnect();
            const stood = {
              columns: new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size,
              bar: box.offsetWidth - box.clientWidth,
            };
            releaseOptionLists(box);
            done(stood);
          }).observe(root);
          box.style.inlineSize = `${wide}px`;
        });
        const released = root.style.getPropertyValue("--nd-option-column");
        await frames(3);
        let measured = 0;
        new MutationObserver((records) => {
          measured += records.filter((record) => record.oldValue === null).length;
        }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
        // Taller than two columns: a list heard through the box would be read.
        box.style.blockSize = `${two + 10}px`;
        await frames(6);
        return { bar, beside, released, measured, column: root.style.getPropertyValue("--nd-option-column"), errors: window.ndErrors };
      });
      expect(read.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      expect(read.beside, "the list stood beside the scrollbar in one column, so this asks nothing").toEqual({ columns: 1, bar: read.bar });
      expect(read.released, "a released list keeps its column, so this asks nothing").toBe("");
      expect({ measured: read.measured, column: read.column }, "a released list read as its box changed, and its column written back").toEqual({
        measured: 0,
        column: "",
      });
      expect([...thrown, ...read.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list drawn in more columns in the frame its box is first heard in is not heard through that box", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // AND ONLY WHILE IT STANDS BESIDE THE SCROLLBAR. A menu's drawer made wide
  // and the menu filtered as one task is a list read twice in it: beside its
  // scrollbar in one column where two would scroll too, so its box is heard
  // from the next frame, and with less than half its options, which two
  // columns hold with nothing to scroll. Heard through that box all the same,
  // it was read at every height the drawer took afterwards. The runner hides
  // every scrollbar, so this browser draws them, as a window does.
  const browser = await playwright[browserName].launch({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1000, height: 600 } });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, UNDER(""));
      const read = await page.evaluate(async () => {
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const box = document.getElementById("nd-probe-box");
        const items = box.querySelector(".nd-option-list-items");
        const stood = () => ({
          columns: new Set([...items.children].filter((item) => !item.hidden).map((item) => Math.round(item.getBoundingClientRect().left))).size,
          bar: box.offsetWidth - box.clientWidth,
        });
        box.style.overflowY = "scroll";
        const bar = box.offsetWidth - box.clientWidth;
        box.style.overflowY = "auto";
        await frames(4);
        const style = getComputedStyle(items);
        const column = Number.parseFloat(style.columnWidth);
        const gap = Number.parseFloat(style.columnGap) || 0;
        // IN THE BAND: two columns with no scrollbar, one beside it.
        const wide = 2 * column + gap + bar / 2;
        box.style.inlineSize = `${wide}px`;
        box.style.blockSize = "auto";
        await frames(6);
        const two = box.clientHeight;
        box.style.blockSize = `${two - 20}px`;
        box.style.inlineSize = `${column + gap}px`;
        await frames(6);
        // Wide again and a name written, which is read as the task's own
        // changes are, and then all but two of its options filtered out.
        box.style.inlineSize = `${wide}px`;
        const label = items.querySelector(".nd-option-item-label");
        label.textContent = `${label.textContent}`;
        await Promise.resolve();
        const beside = stood();
        for (const option of [...items.children].slice(2)) option.hidden = true;
        await Promise.resolve();
        const filtered = stood();
        await frames(6);
        let measured = 0;
        new MutationObserver((records) => {
          measured += records.filter((record) => record.oldValue === null).length;
        }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
        box.style.blockSize = `${two + 10}px`;
        await frames(6);
        return { bar, beside, filtered, measured, errors: window.ndErrors };
      });
      expect(read.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      expect(read.beside, "the list stood beside the scrollbar in one column, so this asks nothing").toEqual({ columns: 1, bar: read.bar });
      expect(read.filtered, "the options left stood in two columns with no scrollbar").toEqual({ columns: 2, bar: 0 });
      expect(read.measured, "a list in two columns read as its box changed").toBe(0);
      expect([...thrown, ...read.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("in columns a list in a box a tenth of a pixel too narrow for a column more is read once at a change, where a scrollbar takes a fraction of one", async ({
  playwright,
  browserName,
  launchOptions,
}) => {
  // A BOX SAYS ITS OWN WIDTH IN WHOLE PIXELS TOO, rounded, as it says the room
  // inside it. On a screen of 1.25 pixels to the page's one the engine's wide
  // scrollbar takes 15.2 of the page's, and the one less the other says 15 or 16. So a box's
  // width is read where it is drawn: read in whole pixels, a box a tenth of a
  // pixel too narrow for two columns without its scrollbar was read as holding
  // them, and its list was laid out in two and put back at every change. The
  // runner hides every scrollbar and says a scale to the page alone, so this
  // browser draws them, on a screen of that scale.
  const browser = await playwright[browserName].launch({
    ...launchOptions,
    args: [...(launchOptions.args ?? []), "--force-device-scale-factor=1.25"],
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  try {
    const context = await browser.newContext({ viewport: null, deviceScaleFactor: undefined });
    try {
      const page = await context.newPage();
      const thrown = await openBare(page, UNDER(""));
      const read = await page.evaluate(async () => {
        const frames = (count) =>
          new Promise((done) => {
            const next = (left) => (left <= 0 ? done() : requestAnimationFrame(() => next(left - 1)));
            next(count);
          });
        const box = document.getElementById("nd-probe-box");
        const items = box.querySelector(".nd-option-list-items");
        await frames(4);
        const style = getComputedStyle(items);
        const two = 2 * Number.parseFloat(style.columnWidth) + Number.parseFloat(style.columnGap);
        // A box beside it, always with its scrollbar, to find the width by: a
        // tenth of a pixel under two columns and its padding, where the whole
        // pixels say two columns fit.
        const probe = document.createElement("div");
        const inside = document.createElement("div");
        probe.style.overflowY = "scroll";
        for (const one of [probe, box]) one.style.scrollbarWidth = "auto";
        probe.append(inside);
        box.before(probe);
        let found = null;
        for (let padding = 0; !found && padding < 1; padding += 0.1) {
          const width = two + padding - 0.1;
          Object.assign(probe.style, { boxSizing: "border-box", paddingInlineEnd: `${padding}px`, inlineSize: `${width}px` });
          const room = Number.parseFloat(getComputedStyle(inside).width);
          if (room + probe.offsetWidth - probe.clientWidth - 0.5 >= two + 0.05) found = { padding, width };
        }
        const bar = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        if (!found) return { found };
        Object.assign(box.style, { boxSizing: "border-box", paddingInlineEnd: `${found.padding}px`, inlineSize: `${found.width}px` });
        await frames(6);
        const columns = () => new Set([...items.children].map((item) => Math.round(item.getBoundingClientRect().left))).size;
        const seen = { columns: columns(), bar: box.scrollHeight > box.clientHeight };
        let measured = 0;
        new MutationObserver((records) => {
          measured += records.filter((record) => record.oldValue === null).length;
        }).observe(items, { attributes: true, attributeFilter: ["data-nd-measuring"], attributeOldValue: true });
        const label = items.querySelector(".nd-option-item-label");
        label.textContent = `${label.textContent}`;
        await frames(6);
        return { found, bar, seen, measured, after: columns(), errors: window.ndErrors };
      });
      expect(read.found, "no width here is said in whole pixels as holding two columns, so this asks nothing").not.toBeNull();
      expect(read.bar, "this browser draws scrollbars that take room").toBeGreaterThan(0);
      expect(read.seen, "the list stands in one column beside the box's scrollbar, so this asks nothing").toEqual({ columns: 1, bar: true });
      expect({ measured: read.measured, after: read.after }, "read once, and left in one column").toEqual({ measured: 1, after: 1 });
      expect([...thrown, ...read.errors], "an observer loop, or a throw").toEqual([]);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});
