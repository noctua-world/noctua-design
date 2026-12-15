// The component that draws the drawings.
//
// WHAT THIS FILE IS ACTUALLY ASKING, and why it is not `icons.spec.js`. That
// one is about the GALLERY: which drawings exist, that each one is vendored,
// that none of them names a colour. This is about the COMPONENT: the box it
// renders, the two states its `label` chooses between, and the three sizes.
//
// The promotion these tests arrived with is what makes them possible. `Icon`
// used to be generated outside the catalogue, so it had no page, no props table
// and no variant grid — there was nothing here to measure.

import { expect, test } from "@playwright/test";

import { differing } from "./pixels.js";
import { PAGE, SIDEBAR, clockStopper, showParts, stopClock, url, walker } from "./pages.js";

// Every walk in this file declares its tests through this line, so that a
// report names this file rather than `pages.js` (`walker` says why).
const walk = walker((title, fn) => test(title, fn));

/** The component's own page, with the folded sections open. */
async function iconPage(page) {
  await page.goto(url(PAGE.icon));
  await showParts(page);
}

/**
 * The zoom WebKit drew Noctua Central's window at when every glyph shrank: a
 * screen of 168 dots an inch, which WebKitGTK zooms every page by over 96.
 */
const WEBKIT_ZOOM = 1.75;

/**
 * And a zoom under 1, which WebKitGTK gives a page on an X11 screen of 72 dots
 * an inch, where a glyph's unzoomed `1em` is over its step rather than under.
 */
const WEBKIT_ZOOM_UNDER_ONE = 0.75;

/**
 * Every drawn glyph on the page, measured as it stands, then with
 * `data-nd-page-zoom` alone on the root, then with `--nd-page-zoom` alone,
 * then with the page saying its zoom (both) under WebKit's rule, played in
 * Chromium.
 *
 * WEBKIT DOES NOT ZOOM A FONT SIZE DECLARED ON AN SVG ELEMENT, and nothing this
 * suite runs is WebKit. Chromium zooms them, under a device pixel ratio and
 * under CSS `zoom` alike, so neither shows the defect: measured on a page of
 * SVGs in Chromium at a ratio of 1.75 and with `zoom: 1.75` on the root and on
 * a row, every SVG whatever declared its font size kept its box beside the
 * text. In WebKitGTK 2.52 at a zoom of 1.75 every glyph on every page of the
 * site was 1/1.75 of its box at a zoom of 1, and a glyph with no font size
 * declared, inheriting one, was not. So the rule is played rather than met:
 * the page's own sheets say which glyphs have a font size declared — by a rule
 * that matches them, the inline style or the attribute, `inherit` and `unset`
 * included, as WebKit counts them — and each of those is given 1/1.75 of its
 * own, which is what WebKit computes for it at that zoom, while everything
 * else on the page keeps its size. A glyph whose box, or the box around it,
 * moves under that, in a page that says it is drawn at 1.75, is a glyph WebKit
 * draws there at another size than the text it stands with.
 *
 * AND ITS LINES, WHICH WEBKIT DRAWS THE ZOOM TIMES AS HEAVY. The outermost SVG
 * is a CSS box, so WebKit zooms the stroke width on it, whoever declared it;
 * the shapes inside are not zoomed, and draw the width they inherit in units of
 * the drawing's own grid. Measured as ink in WebKitGTK 2.52 at 1.75: 3.07 units
 * where the spec says 1.75, said or not, and a `Checkbox`'s tick 8.75 where its
 * rule says 5; Chromium at a ratio of 1.75 draws 1.75 and 5. So that is played
 * too: each glyph is given its own stroke width times the zoom, read before
 * any is written, and a shape inside it that draws another width than it does
 * with no zoom, in a page that says its zoom, is a line WebKit draws heavier.
 *
 * AND `--nd-page-zoom` ALONE MOVES NOTHING: a page that does not say its zoom
 * with `data-nd-page-zoom` is 0.4.0's, whatever custom properties it sets.
 *
 * NOR DOES `data-nd-page-zoom` WITH NO ZOOM REACHING IT, as where a policy
 * refuses the inline style that would carry it: each rule reads a zoom of 1
 * there, so every glyph keeps the box, the place and the weight it has with
 * nothing said, as Chromium draws it and under WebKit's rule played on both
 * sides, at 1.75 and at a zoom under 1. Without that reading, a rule's `var(--nd-page-zoom)` is invalid at
 * computed-value time, which is `unset`: a box of `auto`, and a line of 1, the
 * initial width, in place of 1.75 and of the tick's 5.
 *
 * READ OFF THE SHEETS IN THE PAGE, not asked of the browser glyph by glyph.
 * The devtools protocol says which rules match one element per call, and the
 * gallery of drawings has some 1,800 glyphs: that took the page past its
 * thirty seconds. A sheet is read here as the cascade reads it — a media query
 * and a `@supports` as they stand on this page, a layer as nothing at all — and
 * a rule under a condition it cannot weigh (a container query, `@scope`, a
 * nested rule) that declares a font size and matches a glyph is named rather
 * than guessed at.
 *
 * Measured synchronously, both times: a page's observers answer a change on
 * the next frame, and the claim is about the layout the change itself makes.
 */
async function underWebKitsZoom(page) {
  return page.evaluate(([zoom, under]) => {
    // `font` as well, for a shorthand whose longhands wait on a `var()`. An
    // `all` sets the longhand, which is read like any other.
    const declares = (style) =>
      ["font-size", "font"].some((name) => style.getPropertyValue(name) !== "");
    const holds = (media) => matchMedia(media.mediaText || "all").matches;
    const rules = [];
    const visit = (list, under) => {
      for (const rule of list) {
        if (rule instanceof CSSStyleRule) {
          if (declares(rule.style)) rules.push({ selector: rule.selectorText, under });
          if (rule.cssRules.length > 0) visit(rule.cssRules, "a nested rule");
        } else if (rule instanceof CSSImportRule) {
          if (rule.styleSheet && holds(rule.media)) visit(rule.styleSheet.cssRules, under);
        } else if (rule instanceof CSSMediaRule) {
          if (holds(rule.media)) visit(rule.cssRules, under);
        } else if (rule instanceof CSSSupportsRule) {
          if (CSS.supports(rule.conditionText)) visit(rule.cssRules, under);
        } else if (rule instanceof CSSLayerBlockRule) {
          visit(rule.cssRules, under);
        } else if (rule.cssRules) {
          visit(rule.cssRules, under ?? rule.cssText.slice(0, rule.cssText.indexOf("{")).trim());
        }
      }
    };
    for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) {
      if (!sheet.disabled && holds(sheet.media)) visit(sheet.cssRules, null);
    }

    const unresolved = new Set();
    const declared = (el) => {
      let found = el.hasAttribute("font-size") || declares(el.style);
      for (const { selector, under } of rules) {
        let hit = false;
        try {
          hit = el.matches(selector);
        } catch {
          unresolved.add(`a selector this cannot read: ${selector}`);
        }
        if (hit && under) unresolved.add(`${under} { ${selector} }`);
        else if (hit) found = true;
      }
      return found;
    };

    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [r.x + scrollX, r.y + scrollY, r.width, r.height];
    };
    const around = (el) => ({
      glyph: box(el),
      parent: box(el.parentElement),
      before: box(el.previousElementSibling),
      after: box(el.nextElementSibling),
    });
    const drawn = [...document.querySelectorAll("svg.nd-icon-glyph")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 || r.height > 0;
      })
      .map((el) => ({ el, declared: declared(el) }));
    const owner = (el) => el.parentElement?.className?.baseVal ?? el.parentElement?.className ?? "";

    // AND BEFORE ANY ZOOM, THE BOX IS THE GLYPH'S OWN FONT SIZE, as 0.4.0 drew
    // it. A rule that gives a glyph a box of its own outside the zoom a page
    // says leaves it at a size its font size no longer makes, and the zoom
    // below cannot see that: the box is not the one that moves. The used size,
    // not the drawn one, so a glyph in a turned scene is held to its own box
    // rather than to its projection.
    const unsized = drawn
      .map(({ el }) => [el, getComputedStyle(el)])
      .filter(([, style]) =>
        [style.width, style.height].some(
          (side) => Math.abs(Number.parseFloat(side) - Number.parseFloat(style.fontSize)) > 0.01,
        ),
      )
      .map(
        ([el, style]) =>
          `${el.getAttribute("data-nd-icon")} in "${owner(el)}": ` +
          `${style.width} by ${style.height}, in a font size of ${style.fontSize}`,
      );

    // The box a glyph's rules give it, read as the cascade computes it rather
    // than as it is drawn, because Chromium draws an SVG whose `width` and
    // `height` compute to `auto` at the `1em` its attributes write, and so
    // draws a box rule gone `unset` at the box it had. WebKit at a zoom does
    // not: in WebKitGTK 2.52 at 168 dots an inch, with the attribute said and
    // no zoom, the largest glyph of the `Checkbox` page was 7.83 pixels where
    // it is 13.71 once both its sides were `auto`, its `1em` over the zoom
    // again. With one side `auto`, the other and the drawing's square drew it
    // at 13.71 in both engines; each side is held to its own here all the same.
    const side = (value) =>
      value instanceof CSSUnitValue ? `${Math.round(value.value * 100) / 100}${value.unit}` : String(value);
    const sides = (el) => {
      const style = el.computedStyleMap();
      return `${side(style.get("width"))} by ${side(style.get("height"))}`;
    };
    const boxed = drawn.map(({ el }) => sides(el));
    const reboxedSince = (than = boxed) =>
      drawn.flatMap(({ el }, index) => {
        const now = sides(el);
        if (now === than[index]) return [];
        return [`${el.getAttribute("data-nd-icon")} in "${owner(el)}": its box ${than[index]} -> ${now}`];
      });

    // The width each shape in a stroked glyph draws its line at, in the
    // drawing's own units. A filled glyph, which `Icon` writes with
    // `stroke="none"`, draws none.
    const width = (el) => Number.parseFloat(getComputedStyle(el).getPropertyValue("stroke-width"));
    const lines = (el) =>
      el.getAttribute("stroke") === "none"
        ? []
        : [...el.querySelectorAll("*")].filter((shape) => shape instanceof SVGGeometryElement).map(width);
    const weighed = drawn.map(({ el }) => lines(el));
    const reweighedSince = (than = weighed) =>
      drawn.flatMap(({ el }, index) => {
        const now = lines(el);
        const was = than[index];
        if (now.length === was.length && now.every((width, i) => Math.abs(width - was[i]) <= 0.01)) {
          return [];
        }
        return [`${el.getAttribute("data-nd-icon")} in "${owner(el)}": its lines ${was} -> ${now}`];
      });

    const before = drawn.map(({ el }) => around(el));
    const movedSince = (than = before) => {
      const moved = [];
      drawn.forEach(({ el }, index) => {
        const now = around(el);
        for (const [part, was] of Object.entries(than[index])) {
          const is = now[part];
          if (!was || !is) continue;
          if (was.some((value, i) => Math.abs(value - is[i]) > 0.01)) {
            moved.push(
              `${el.getAttribute("data-nd-icon")} in "${owner(el)}": ` +
                `its ${part} ${was.map(Math.round)} -> ${is.map(Math.round)}`,
            );
            break;
          }
        }
      });
      return moved;
    };

    // The attribute alone, with no zoom to read: a zoom of 1.
    const root = document.documentElement;
    root.setAttribute("data-nd-page-zoom", "");
    const zoomless = [...movedSince(), ...reboxedSince(), ...reweighedSince()];
    root.removeAttribute("data-nd-page-zoom");

    // AND SO UNDER WEBKIT'S RULE, played on both sides of the comparison:
    // each declared font size over the zoom, as below, read before any is
    // written. In Chromium a glyph's `1em` is its step, so a rule under the
    // attribute that reads the step in `rem`, which WebKit zooms, where the
    // glyph is `1em`, which it does not, cannot be told from one that reads
    // the `em`. An expanded notice's glyph on the footer page once had that
    // margin, and stood 3.44 pixels above its first line with the attribute
    // alone in WebKitGTK 2.52 at 168 dots an inch, where with nothing said it
    // is on it.
    //
    // AT A ZOOM OVER 1 AND AT ONE UNDER IT, since WebKit's unzoomed `em` is
    // under the step over 1 and over it under 1: a rule that reads the smaller
    // of the two reads the `em` at 1.75 alone. That glyph's margin, once read
    // so, stood it 2.67 pixels below its first line in WebKitGTK 2.52 at 0.75,
    // the zoom it gives an X11 screen of 72 dots an inch.
    //
    // The stroke width is not played: both sides read one width, which WebKit
    // zooms alike. Each glyph's inline style is put back as it was.
    for (const at of [zoom, under]) {
      const inline = drawn.map(({ el }) => el.getAttribute("style"));
      const unzoomed = drawn.map(({ el }) => Number.parseFloat(getComputedStyle(el).fontSize));
      drawn.forEach(({ el, declared: shrinks }, index) => {
        if (shrinks) el.style.setProperty("font-size", `${unzoomed[index] / at}px`, "important");
      });
      const small = {
        around: drawn.map(({ el }) => around(el)),
        sides: drawn.map(({ el }) => sides(el)),
        lines: drawn.map(({ el }) => lines(el)),
      };
      root.setAttribute("data-nd-page-zoom", "");
      zoomless.push(
        ...[...movedSince(small.around), ...reboxedSince(small.sides), ...reweighedSince(small.lines)].map(
          (seen) => `under WebKit's zoom of ${at}, ${seen}`,
        ),
      );
      root.removeAttribute("data-nd-page-zoom");
      drawn.forEach(({ el }, index) => {
        if (inline[index] === null) el.removeAttribute("style");
        else el.setAttribute("style", inline[index]);
      });
    }

    // The zoom alone, which no rule may read outside `[data-nd-page-zoom]`.
    root.style.setProperty("--nd-page-zoom", String(zoom));
    const unsaid = [...movedSince(), ...reweighedSince()];

    // Said, and drawn as WebKit draws it: each declared font size over the
    // zoom, and each glyph's stroke width times it, all read before any is
    // written, so the page's style is worked out once rather than once a glyph.
    root.setAttribute("data-nd-page-zoom", "");
    const own = drawn.map(({ el }) => Number.parseFloat(getComputedStyle(el).fontSize));
    const weight = drawn.map(({ el }) => width(el));
    drawn.forEach(({ el, declared: shrinks }, index) => {
      if (shrinks) el.style.setProperty("font-size", `${own[index] / zoom}px`, "important");
      el.style.setProperty("stroke-width", `${weight[index] * zoom}px`, "important");
    });
    const moved = movedSince();
    const reweighed = reweighedSince();
    return {
      drawn: drawn.length,
      declared: drawn.filter(({ declared: shrinks }) => shrinks).length,
      stroked: weighed.flat().length,
      unsized,
      zoomless,
      unsaid,
      moved,
      reweighed,
      unresolved: [...unresolved],
    };
  }, [WEBKIT_ZOOM, WEBKIT_ZOOM_UNDER_ONE]);
}

// EVERY PAGE THE SIDEBAR LINKS: `PAGE` and the pages it leaves out, so no
// component's glyph goes unmeasured for being shown only on one of those.
walk(
  "every glyph is its font size, and at a WebKit zoom its page says the size of its text and the weight it has at no zoom",
  { pages: SIDEBAR.en.map(([slug, href]) => [slug, href.replace(/^(\.\.\/)+/, "")]) },
  async ({ page, path }) => {
    // A page that keeps time redraws between the measurements otherwise.
    await page.addInitScript(clockStopper);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(url(path));
    await page.evaluate(() => document.fonts.ready);
    await showParts(page);
    await stopClock(page);
    const seen = await underWebKitsZoom(page);
    expect(seen.unresolved, `${path}: a font size this cannot place on a glyph`).toEqual([]);
    expect(seen.unsized, `${path}: a glyph whose box is not its own font size`).toEqual([]);
    expect(seen.zoomless, `${path}: a glyph moved where its page says a zoom it gives no value`).toEqual([]);
    expect(seen.unsaid, `${path}: a glyph moved by a zoom its page did not say`).toEqual([]);
    expect(seen.moved, `${path}: a glyph WebKit draws at another size than its text`).toEqual([]);
    expect(seen.reweighed, `${path}: a glyph WebKit draws heavier than at no zoom`).toEqual([]);
    // A FLOOR, because a page where no glyph declares a font size passes the
    // rule by measuring nothing (`NOCTUA.md §19.5`). The header alone draws
    // more than this, each one sized by a rule, and stroked.
    const none = `${path}: no glyph with a font size of its own was measured`;
    expect(seen.declared, none).toBeGreaterThan(5);
    expect(seen.stroked, `${path}: no stroked line of a glyph was measured`).toBeGreaterThan(5);
  },
);

test("an unlabelled icon is out of the accessibility tree entirely", async ({ page }) => {
  await iconPage(page);
  // EVERY DRAWING WITH NO NAME, not only the ones already saying they are
  // hidden. The old sweep asked for `aria-hidden="true"` first. That filter
  // threw away the one icon this test exists to find. An unnamed drawing left
  // in the tree is announced as *graphic* in the middle of a sentence.
  //
  // The three attributes go together. Out of the tree, no role to claim from
  // inside it, and out of the tab order in the engines that put SVG in it.
  const wrong = await page.evaluate(() =>
    [...document.querySelectorAll("svg:not([aria-label])")]
      .filter(
        (el) =>
          el.getAttribute("aria-hidden") !== "true" ||
          el.getAttribute("role") !== null ||
          el.getAttribute("focusable") !== "false",
      )
      .map((el) => el.getAttribute("data-nd-icon") ?? el.getAttribute("class")),
  );
  expect(wrong, "an unnamed icon a screen reader can still reach").toEqual([]);
  // A FLOOR, because an empty selection satisfies every filter above. The
  // header alone draws more drawings than this.
  const counted = await page.locator("svg:not([aria-label])").count();
  expect(counted, "no unlabelled icon was measured at all").toBeGreaterThan(5);
});

test("a labelled icon is a role=img with that name and no aria-hidden", async ({ page }) => {
  await iconPage(page);
  const named = page.locator("svg.nd-icon-glyph[aria-label]").first();
  await expect(named).toBeAttached();
  expect(await named.getAttribute("role")).toBe("img");
  expect(await named.getAttribute("aria-hidden")).toBeNull();
  expect((await named.getAttribute("aria-label"))?.trim()).toBeTruthy();
});

test("the three sizes are three different boxes", async ({ page }) => {
  await iconPage(page);
  // The variant grid draws one per value, and `size` is the only enum prop
  // this component has — so this is also the check that the grid is not three
  // copies of one picture.
  const drawn = await page.evaluate(() => {
    const seen = {};
    for (const size of ["small", "medium", "large"]) {
      const el = document.querySelector(
        `.nd-variant-stage[data-nd-slug="icon"] svg.nd-icon-glyph[data-nd-size="${size}"]`,
      );
      if (el) seen[size] = el.getBoundingClientRect().height;
    }
    return seen;
  });
  expect(Object.keys(drawn).sort()).toEqual(["large", "medium", "small"]);
  expect(drawn.small).toBeLessThan(drawn.medium);
  expect(drawn.medium).toBeLessThan(drawn.large);
});

test("an icon with no size is the body step, in a heading as in a caption", async ({ page }) => {
  await iconPage(page);
  // THE CLAIM `size`'S DOCUMENTATION MAKES, and the example's note: the step
  // sets the box, not the text around it. They used to say the opposite — that
  // the drawing was `1em` and took the size of the text it stood in — over an
  // example that drew both icons at the body step, since the step is a font
  // size given to the glyph itself, and a test that held each box to the
  // glyph's own font size, which agreed with both.
  const measured = await page.evaluate(() => {
    const one = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      return {
        box: el.getBoundingClientRect().height,
        text: Number.parseFloat(getComputedStyle(el.parentElement).fontSize),
      };
    };
    return {
      heading: one(".nd-example-stage .nd-heading > svg.nd-icon-glyph"),
      caption: one(".nd-example-stage .nd-text > svg.nd-icon-glyph"),
      step: one('.nd-variant-stage[data-nd-slug="icon"] svg.nd-icon-glyph[data-nd-size="medium"]'),
    };
  });
  expect(measured.heading, "the example has no icon in a heading").not.toBeNull();
  expect(measured.caption, "the example has no icon in a caption").not.toBeNull();
  expect(measured.step, "the variant grid has no body-step icon").not.toBeNull();
  // Two texts of two sizes, or the same box beside both proves nothing.
  expect(measured.heading.text).not.toBeCloseTo(measured.caption.text, 1);
  expect(measured.heading.box).toBeCloseTo(measured.step.box, 2);
  expect(measured.caption.box).toBeCloseTo(measured.step.box, 2);
});

/**
 * The glyph as 0.4.0 wrote it, cloned out of the variant grid into a stage over
 * the page, once per place a page puts one, under a page's own rules.
 *
 * Each case is `[name, markup]`, where `GLYPH` stands for the glyph,
 * `GLYPH(name)` for the glyph with a class of the page's added to it, and
 * `GLYPH[token]` for the glyph with `width` and `height` attributes of that
 * token's size in pixels in place of its `1em`. With a `zoom`, the stage says
 * it is drawn at that zoom (`data-nd-page-zoom` and `--nd-page-zoom`), and
 * every glyph in it is given its own font size over the zoom, which is what
 * WebKit computes for a font size declared on an SVG there; the system's rules
 * declare one on every glyph. What comes back is the box of each case's first glyph, and the
 * size of each token named, read off a box of that height so that no number
 * here is a copy of a token's.
 */
async function onAPage(page, rules, cases, tokens, zoom = null) {
  return page.evaluate(
    ([sheet, written, named, played]) => {
      const glyph = document.querySelector(
        '.nd-variant-stage[data-nd-slug="icon"] svg.nd-icon-glyph[data-nd-size="medium"]',
      ).outerHTML;
      const stage = document.createElement("div");
      stage.id = "nd-page-own";
      // OVER THE WHOLE WINDOW, opaque: a glyph's screenshot is its box, and a
      // header's words showing through two boxes differ between them whatever
      // colour the glyphs are.
      stage.style.cssText =
        "position: fixed; inset: 0; z-index: 2147483647; display: grid; align-content: start; " +
        "grid-template-columns: repeat(auto-fill, var(--noctua-space-16)); " +
        "background: var(--nc-color-surface);";
      const style = document.createElement("style");
      style.textContent = sheet;
      stage.append(style);
      document.body.append(stage);
      const size = (token) => {
        const probe = document.createElement("div");
        probe.style.blockSize = `var(${token})`;
        stage.append(probe);
        const measured = probe.getBoundingClientRect().height;
        probe.remove();
        return measured;
      };
      for (const [name, markup] of written) {
        const holder = document.createElement("div");
        holder.dataset.case = name;
        holder.innerHTML = markup.replace(
          /GLYPH(?:\(([^)]*)\))?(?:\[([^\]]*)\])?/g,
          (_, extra, sides) => {
            let one = extra
              ? glyph.replace('class="nd-icon-glyph"', `class="nd-icon-glyph ${extra}"`)
              : glyph;
            if (sides) {
              const edge = String(size(sides));
              one = one.replace('width="1em"', `width="${edge}"`); // allow-literal: the attribute `Icon` writes
              one = one.replace('height="1em"', `height="${edge}"`); // allow-literal: the attribute `Icon` writes
            }
            return one;
          },
        );
        stage.append(holder);
      }
      if (played) {
        stage.setAttribute("data-nd-page-zoom", "");
        stage.style.setProperty("--nd-page-zoom", String(played));
        const glyphs = [...stage.querySelectorAll("svg.nd-icon-glyph")];
        const own = glyphs.map((el) => Number.parseFloat(getComputedStyle(el).fontSize));
        glyphs.forEach((el, index) => {
          el.style.setProperty("font-size", `${own[index] / played}px`, "important");
        });
      }
      return {
        box: Object.fromEntries(
          written.map(([name]) => {
            const r = stage.querySelector(`[data-case="${name}"] svg`).getBoundingClientRect();
            return [name, [r.width, r.height]];
          }),
        ),
        size: Object.fromEntries(named.map((token) => [token, size(token)])),
      };
    },
    [rules, cases, tokens, zoom],
  );
}

const PAGE_OWN_SIZES = `
  #nd-page-own .large { font-size: var(--noctua-size-h1); }
  #nd-page-own .small { font-size: var(--noctua-size-caption); }
`;
const SIZES = ["--noctua-size-body", "--noctua-size-caption", "--noctua-size-h1"];
const PAGE_OWN_CASES = [
  // A glyph keeps its step whatever the text around it is.
  ["in large text", `<p class="large">GLYPH</p>`],
  ["in small text", `<p class="small">GLYPH</p>`],
  // A font size on the glyph itself is its size, larger or smaller.
  ["made larger", `<p>GLYPH(large)</p>`],
  ["made smaller", `<p>GLYPH(small)</p>`],
  // The two that follow their text follow it either way.
  ["a rating's star in large text", `<div class="nd-rating large">GLYPH</div>`],
  ["a rating's star in small text", `<div class="nd-rating small">GLYPH</div>`],
  // A pair, as a toggle draws it: the second is the pressed one, hidden.
  ["a toggle's glyph in large text", `<span class="nd-button-swap large">GLYPHGLYPH</span>`],
  ["a toggle's glyph in small text", `<span class="nd-button-swap small">GLYPHGLYPH</span>`],
];

/** What each of `PAGE_OWN_CASES` is, in the three sizes `SIZES` names. */
function pageOwnWants(size) {
  const body = size["--noctua-size-body"];
  const caption = size["--noctua-size-caption"];
  const h1 = size["--noctua-size-h1"];
  // Three different sizes, or a case that met the wrong one could pass.
  expect(new Set([body, caption, h1]).size).toBe(3);
  return {
    "in large text": body,
    "in small text": body,
    "made larger": h1,
    "made smaller": caption,
    "a rating's star in large text": h1,
    "a rating's star in small text": caption,
    "a toggle's glyph in large text": h1,
    "a toggle's glyph in small text": caption,
  };
}

function expectSquare(box, want) {
  for (const [name, edge] of Object.entries(want)) {
    expect(box[name][0], `${name}: its width`).toBeCloseTo(edge, 2);
    expect(box[name][1], `${name}: its height`).toBeCloseTo(edge, 2);
  }
}

test("a page's own font size on a glyph or around it sizes it as 0.4.0 did", async ({ page }) => {
  await iconPage(page);
  // A SMALLER SIZE AMONG THEM. A box held at least at its step, to keep it at
  // its text's size where WebKit draws the step small, kept a glyph a page
  // made smaller at the step, which 0.4.0 drew at the page's size.
  const { box, size } = await onAPage(page, PAGE_OWN_SIZES, PAGE_OWN_CASES, SIZES);
  expectSquare(box, pageOwnWants(size));
});

test("at a WebKit zoom its page says, a glyph is the size it is at no zoom", async ({ page }) => {
  await iconPage(page);
  // Every case above, under WebKit's rule at 1.75 in a stage that says so:
  // each the size it is with no zoom, a smaller font size on a glyph as well,
  // since the zoom said is what tells a glyph WebKit drew small from one a page
  // made small.
  const { box, size } = await onAPage(page, PAGE_OWN_SIZES, PAGE_OWN_CASES, SIZES, WEBKIT_ZOOM);
  expectSquare(box, pageOwnWants(size));
});

test("a page's rule on every glyph leaves a star and a toggle's glyph at their text's size", async ({
  page,
}) => {
  await iconPage(page);
  // 0.4.0 GAVE THEM THEIR TEXT'S SIZE AT TWO CLASSES, `.nd-rating
  // .nd-icon-glyph` and `.nd-button-swap > .nd-icon-glyph`, outside any layer,
  // so a page's rule on every glyph at one class, linked after the system's
  // sheets as the READMEs say, or any rule in a layer, sized every other glyph
  // and left those two at their text's. The page-wide rule here is
  // `.nd-icon-glyph` with a `:where()` to keep it to the stage.
  const rules = `
    :where(#nd-page-own .page-wide) .nd-icon-glyph { font-size: var(--noctua-size-h1); }
    @layer page {
      :where(#nd-page-own .layered) :is(svg) { font-size: var(--noctua-size-h1); }
    }
  `;
  const under = (where) => [
    [`a glyph ${where}`, `<div class="${where}"><p>GLYPH</p></div>`],
    [`a star ${where}`, `<div class="${where}"><div class="nd-rating">GLYPH</div></div>`],
    [
      `a toggle's glyph ${where}`,
      `<div class="${where}"><button class="nd-button" type="button">` +
        `<span class="nd-button-swap">GLYPHGLYPH</span></button></div>`,
    ],
  ];
  const { box, size } = await onAPage(
    page,
    rules,
    [...under("page-wide"), ...under("layered")],
    ["--noctua-size-body", "--noctua-size-small", "--noctua-size-h1"],
  );
  const body = size["--noctua-size-body"];
  const small = size["--noctua-size-small"];
  const h1 = size["--noctua-size-h1"];
  expect(new Set([body, small, h1]).size).toBe(3);
  // A rating's text is the body step, and a medium button's pair the small
  // step, as its other glyphs are.
  expectSquare(box, {
    "a glyph page-wide": h1,
    "a star page-wide": body,
    "a toggle's glyph page-wide": small,
    "a glyph layered": body,
    "a star layered": body,
    "a toggle's glyph layered": small,
  });
});

test("a page's own width on a glyph wins, as it won over 0.4.0's attributes", async ({ page }) => {
  await iconPage(page);
  // A TYPE SELECTOR, the weakest a rule can be and stronger than nothing, a
  // rule in a cascade layer, and the glyph's own attributes: each sized a
  // glyph over the `width` and `height` attributes 0.4.0 wrote, and still
  // does. Written `:is(svg)`, which weighs what the type selector in it
  // weighs, because the bare form is what `gates::hand_drawn_icon` reads as a
  // drawing.
  const rules = `
    :where(#nd-page-own .typed) :is(svg) {
      inline-size: var(--noctua-space-12);
      block-size: var(--noctua-space-12);
    }
    @layer page {
      :where(#nd-page-own .layered) :is(svg) {
        inline-size: var(--noctua-space-12);
        block-size: var(--noctua-space-12);
      }
    }
  `;
  const cases = [
    ["sized by a type selector", `<p class="typed">GLYPH</p>`],
    ["sized in a layer", `<p class="layered">GLYPH</p>`],
    ["sized by its attributes", `<p>GLYPH[--noctua-space-12]</p>`],
  ];
  const tokens = ["--noctua-space-12", "--noctua-size-body"];
  const { box, size } = await onAPage(page, rules, cases, tokens);
  const edge = size["--noctua-space-12"];
  expect(edge).not.toBeCloseTo(size["--noctua-size-body"], 0);
  expectSquare(box, Object.fromEntries(cases.map(([name]) => [name, edge])));

  // AND AT A ZOOM THE PAGE SAYS, but for the layer: the box a zoom said gives
  // the attributes is outside every layer, at no specificity, so a rule of the
  // page's own outside one wins, and one in a layer does not, as the docs say.
  const zoomed = await onAPage(page, rules, cases, tokens, WEBKIT_ZOOM);
  expectSquare(zoomed.box, {
    "sized by a type selector": edge,
    "sized by its attributes": edge,
    "sized in a layer": zoomed.size["--noctua-size-body"],
  });
});

test("a page's own weight on a glyph wins at a zoom it says, as it won over 0.4.0's attribute", async ({
  page,
}) => {
  await iconPage(page);
  // THE WEIGHT A ZOOM SAID GIVES is keyed on the attribute `Icon` writes and
  // weighs nothing, outside every layer (`icon-glyph.css`). So a page's own
  // attribute and a page's own rule outside a layer weigh a glyph as they did,
  // and a rule in a layer does not, as the docs say of the box.
  const rules = `
    :where(#nd-page-own .typed) :is(svg) { stroke-width: var(--noctua-border-rule); }
    @layer page {
      :where(#nd-page-own .layered) :is(svg) { stroke-width: var(--noctua-border-rule); }
    }
  `;
  const cases = [
    ["weighed by a type selector", `<p class="typed">GLYPH</p>`],
    ["weighed in a layer", `<p class="layered">GLYPH</p>`],
    ["weighed by its attribute", `<p>GLYPH</p>`],
  ];
  const { size } = await onAPage(page, rules, cases, ["--noctua-border-rule"], WEBKIT_ZOOM);
  const weights = await page.evaluate((zoom) => {
    const glyph = (name) => document.querySelector(`#nd-page-own [data-case="${name}"] svg`);
    const spec = Number.parseFloat(glyph("weighed by its attribute").getAttribute("stroke-width"));
    glyph("weighed by its attribute").setAttribute("stroke-width", String(spec * 2));
    const read = (name) => Number.parseFloat(getComputedStyle(glyph(name)).getPropertyValue("stroke-width"));
    return {
      spec,
      zoom,
      typed: read("weighed by a type selector"),
      layered: read("weighed in a layer"),
      attribute: read("weighed by its attribute"),
    };
  }, WEBKIT_ZOOM);
  const rule = size["--noctua-border-rule"];
  expect(rule).not.toBeCloseTo(weights.spec, 1);
  expect(weights.typed, "a page's rule outside a layer").toBeCloseTo(rule, 2);
  expect(weights.attribute, "a page's own attribute").toBeCloseTo(weights.spec * 2, 2);
  expect(weights.layered, "a page's rule in a layer").toBeCloseTo(weights.spec / weights.zoom, 2);
});

test("a page's own colour on a glyph or around it paints the glyph", async ({ page }) => {
  await iconPage(page);
  const rules = "#nd-page-own .warned { color: var(--nc-color-danger); }";
  await onAPage(page, rules, [["one", "<p>GLYPH</p>"]], []);
  // ONE GLYPH IN ONE PLACE, shot once per colour: two glyphs drawn side by side
  // in one colour differed in a few pixels of their edges, which is a
  // difference a colour that changed nothing would still have passed on.
  const paint = async (where) => {
    await page.evaluate((given) => {
      const glyph = document.querySelector('#nd-page-own [data-case="one"] svg');
      glyph.classList.toggle("warned", given === "to it");
      glyph.parentElement.classList.toggle("warned", given === "around it");
    }, where);
    return page.locator('#nd-page-own [data-case="one"] svg').screenshot();
  };
  const plain = await paint("nowhere");
  const around = await paint("around it");
  const itself = await paint("to it");
  // Read from the pixels, not from `color`: the stroke is what a reader sees.
  const unpainted = "a colour left the glyph as it was";
  expect(await differing(page, plain, around), `${unpainted}, given around it`).toBeGreaterThan(0);
  expect(await differing(page, plain, itself), `${unpainted}, given to it`).toBeGreaterThan(0);
  // And the one colour reached two ways is one picture.
  expect(await differing(page, around, itself)).toBe(0);
});

test("every icon on the page is a vendored drawing and not a coloured one", async ({ page }) => {
  await iconPage(page);
  // A drawing that NAMES its own colour cannot follow a theme, which is the
  // frozen-colour trap wearing a different hat. The wrapper paints; the
  // geometry inside it may say only that it is not choosing.
  //
  // `currentColor` is that: it resolves to whatever `color` the icon inherits,
  // so it follows a themed scope exactly as the wrapper does. Ten Lucide
  // drawings fill a half-unit dot with it — `palette` is one, and it is on
  // every page of this site — and this refused all ten until it was told the
  // difference between declining to choose and choosing.
  const coloured = await page.evaluate(() => {
    const FOLLOWS_THE_THEME = ["currentColor", "none"];
    return [...document.querySelectorAll("svg.nd-icon-glyph")]
      .flatMap((el) =>
        [...el.children].flatMap((child) =>
          ["fill", "stroke"]
            .filter(
              (name) =>
                child.hasAttribute(name) &&
                !FOLLOWS_THE_THEME.includes(child.getAttribute(name)),
            )
            .map((name) => `${el.getAttribute("data-nd-icon")} ${name}="${child.getAttribute(name)}"`),
        ),
      );
  });
  expect(coloured, "a drawing that paints itself").toEqual([]);
});
