// The lines at the bottom of a window, and the corner at each end of them.
//
// WHAT THE CASES CANNOT SAY. `spec/components/footer.cases.toml` and
// `spec/components/footer_line.cases.toml` hold the markup: the role, the name,
// the attributes. Everything `NOCTUA.md §12.3` says about a footer is geometry
// and paint, and that is asked here: how tall a line is, how wide a corner, that
// nothing draws a border, that four shades are four, what a folded footer is
// and what opens it, that a cut line ends in an ellipsis, when the control
// that expands a line shows, and that an expanded notice, and a notice of one
// line with no script, is drawn as 0.4.0's rules draw it
// (`tests/browser/footer-0.4.0.css`), what it holds under the notice as
// 0.4.1's rules lay it out, but the empty row a `snug` line takes away
// (`tests/browser/footer-0.4.1.css`), and the whole line as 0.4.2's rules lay
// it out, but in a line shorter than what it holds, where what it holds starts
// under the notice (`tests/browser/footer-0.4.2.css`).
// And what a screen reader is told, read from the engine's own accessibility
// tree: a notice, and never what a pointer or a keyboard is on
// (`NOCTUA.md §12.6`).

import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { released, servedAndReleased } from "./bands.js";
import { TOLD } from "./faces.js";
import { LOCALES, OFFERED, PAGE, showParts, url } from "./pages.js";
import { contrast, extremes, pixelAt } from "./pixels.js";

async function open(page, locale = "en") {
  await page.goto(url(PAGE.footer, locale));
  await showParts(page);
}

/** The page's first example: three lines, two corners, one expanding control. */
const whole = (page) => page.locator('.nd-footer:has([data-nd-action="overview-footer-expand"])').first();

/** A token's length in pixels, measured on a box and not parsed off a string. */
async function token(page, name) {
  return page.evaluate((property) => {
    const probe = document.createElement("div");
    probe.style.position = "absolute";
    probe.style.blockSize = `var(${property})`;
    document.body.append(probe);
    const size = probe.getBoundingClientRect().height;
    probe.remove();
    return size;
  }, name);
}

const box = (locator) => locator.evaluate((one) => {
  const at = one.getBoundingClientRect();
  return { left: at.left, right: at.right, top: at.top, bottom: at.bottom, width: at.width, height: at.height };
});

for (const width of [320, 768, 1280]) {
  test(`a line is one line tall and a corner one rail wide, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const locale of LOCALES) {
      await open(page, locale);
      const line = await token(page, "--noctua-shell-line");
      const rail = await token(page, "--noctua-shell-rail");
      expect(line, "the page declares no line height").toBeGreaterThan(0);
      expect(rail, "the page declares no rail width").toBeGreaterThan(0);

      const footer = whole(page);
      const outer = await box(footer);
      const lines = await footer.locator(".nd-footer-line").evaluateAll((all) =>
        all.map((one) => {
          const at = one.getBoundingClientRect();
          return { left: at.left, right: at.right, top: at.top, bottom: at.bottom, height: at.height };
        }),
      );
      expect(lines.length).toBe(3);
      // The first two are one line and no more. The third is the line a
      // reader types in, which grows with what is in it and never goes under.
      for (const at of [0, 1]) {
        expect(lines[at].height, `${locale}: line ${at} is not one line tall`).toBeCloseTo(line, 1);
      }
      expect(lines[2].height, `${locale}: the last line is under one line`).toBeGreaterThanOrEqual(line - 0.05);
      // STACKED WITH NOTHING BETWEEN THEM: a gap would be the border the
      // footer is not allowed to draw, in the colour of whatever is behind it.
      expect(lines[1].top, `${locale}: a gap under the first line`).toBeCloseTo(lines[0].bottom, 1);
      expect(lines[2].top, `${locale}: a gap under the second line`).toBeCloseTo(lines[1].bottom, 1);
      expect(outer.height, `${locale}: the footer is not its three lines`).toBeCloseTo(
        lines[0].height + lines[1].height + lines[2].height,
        1,
      );

      const start = await box(footer.locator('.nd-footer-corner[data-nd-side="start"]'));
      const end = await box(footer.locator('.nd-footer-corner[data-nd-side="end"]'));
      for (const [name, corner] of [["start", start], ["end", end]]) {
        expect(corner.width, `${locale}: the ${name} corner is not a rail wide`).toBeCloseTo(rail, 1);
        expect(corner.height, `${locale}: the ${name} corner is not as tall as the footer`).toBeCloseTo(outer.height, 1);
        expect(corner.top).toBeCloseTo(outer.top, 1);
      }
      // AT THE ENDS, AND THE LINES RUN FROM ONE TO THE OTHER. In every locale
      // here the start is the left.
      expect(start.left).toBeCloseTo(outer.left, 1);
      expect(end.right).toBeCloseTo(outer.right, 1);
      for (const one of lines) {
        expect(one.left, `${locale}: a line starts under the corner`).toBeCloseTo(start.right, 1);
        expect(one.right, `${locale}: a line ends under the corner`).toBeCloseTo(end.left, 1);
      }

      // And the footer is no wider than what holds it.
      const over = await footer.evaluate((one) => {
        const stage = one.closest(".nd-example-stage") ?? one.parentElement;
        return one.getBoundingClientRect().right - stage.getBoundingClientRect().right;
      });
      expect(over, `${locale}: the footer runs past its stage`).toBeLessThanOrEqual(0.5);
    }
  });
}

test("nothing in a footer draws a border", async ({ page }) => {
  await open(page);
  const widths = await page.evaluate(() =>
    [...document.querySelectorAll(".nd-footer, .nd-footer-line, .nd-footer-line-content, .nd-footer-corner")].map(
      (one) => {
        const style = getComputedStyle(one);
        return (
          Number.parseFloat(style.borderTopWidth) +
          Number.parseFloat(style.borderBottomWidth) +
          Number.parseFloat(style.borderLeftWidth) +
          Number.parseFloat(style.borderRightWidth) +
          (style.outlineStyle === "none" ? 0 : Number.parseFloat(style.outlineWidth))
        );
      },
    ),
  );
  expect(widths.length).toBeGreaterThan(20);
  expect(Math.max(...widths)).toBe(0);
});

for (const scheme of ["light", "dark"]) {
  test(`the three lines and the corners are four shades, in ${scheme}`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: scheme });
    const page = await context.newPage();
    await open(page);
    const footer = whole(page);
    await footer.scrollIntoViewIfNeeded();
    const picture = await page.screenshot();
    // A POINT WITH NOTHING DRAWN ON IT: two pixels in from the trailing end of
    // each line, under the middle of its height, where no glyph reaches.
    const shade = async (locator, inset) => {
      const at = await locator.boundingBox();
      return pixelAt(page, picture, at.x + at.width - inset, at.y + at.height - 3);
    };
    const shades = {
      modeline: await shade(footer.locator('.nd-footer-line[data-nd-kind="modeline"]'), 3),
      info: await shade(footer.locator('.nd-footer-line[data-nd-kind="info"] .nd-footer-line-content'), 3),
      prompt: await shade(footer.locator('.nd-footer-line[data-nd-kind="prompt"]'), 3),
      corner: await shade(footer.locator('.nd-footer-corner[data-nd-side="end"]'), 3),
    };
    const names = Object.keys(shades);
    for (const [at, one] of names.entries()) {
      for (const other of names.slice(at + 1)) {
        expect(shades[one], `${one} and ${other} are one shade in ${scheme}`).not.toEqual(shades[other]);
      }
    }
    // VERY CLOSE, THOUGH: the lines are told apart, not set against each
    // other. No two of the four are as far apart as text is from its ground.
    for (const one of names) {
      for (const other of names) {
        expect(contrast(shades[one], shades[other]), `${one} against ${other}`).toBeLessThan(1.5);
      }
    }
    // And the words on each line are readable on its shade. The last line's
    // are typed: it is a `Prompt`, and the page's own surface is under them.
    await footer.locator(".nd-prompt-input").fill("close the page");
    await page.locator("h1").first().click();
    for (const [kind, words] of [
      ["modeline", ".nd-footer-line-content > span"],
      ["info", ".nd-footer-line-content > span"],
      ["prompt", ".nd-prompt-input"],
    ]) {
      const text = footer.locator(`.nd-footer-line[data-nd-kind="${kind}"] ${words}`).first();
      const { min, max } = await extremes(page, await text.screenshot());
      expect(contrast(min, max), `the words on the ${kind} line, ${scheme}`).toBeGreaterThanOrEqual(4.5);
    }
    await context.close();
  });
}

test("a line cuts what does not fit, and an expanded one wraps and grows", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of LOCALES) {
    await open(page, locale);
    const line = await token(page, "--noctua-shell-line");

    const cut = page.locator('.nd-footer-line:has([data-nd-action="example-footer-expand"])');
    const facts = await cut.evaluate((one) => {
      const content = one.querySelector(".nd-footer-line-content");
      const last = content.lastElementChild.getBoundingClientRect();
      // Where the last words are laid out against where the box ends: past
      // it, so they are there and cut, not wrapped under the first.
      const range = document.createRange();
      range.selectNodeContents(content.lastElementChild);
      const words = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
      return {
        height: one.getBoundingClientRect().height,
        past: words - content.getBoundingClientRect().right,
        sameRow: Math.abs(last.top - content.firstElementChild.getBoundingClientRect().top) < last.height,
      };
    });
    expect(facts.height, `${locale}: a cut line grew`).toBeCloseTo(line, 1);
    expect(facts.past, `${locale}: nothing is cut at 320, so the example shows nothing`).toBeGreaterThan(0);
    expect(facts.sameRow, `${locale}: the content wrapped under itself`).toBe(true);

    const grown = page.locator('.nd-footer-line:has([data-nd-action="example-footer-collapse"])');
    const wrapped = await grown.evaluate((one) => {
      const content = one.querySelector(".nd-footer-line-content");
      const edge = content.getBoundingClientRect();
      const runs = [...content.querySelectorAll("span")].map((run) => run.getBoundingClientRect());
      return {
        height: one.getBoundingClientRect().height,
        over: runs.filter((run) => run.right > edge.right + 0.5 || run.bottom > edge.bottom + 0.5).length,
      };
    });
    expect(wrapped.height, `${locale}: an expanded line is still one line`).toBeGreaterThan(line * 1.5);
    expect(wrapped.over, `${locale}: an expanded line still cuts its content`).toBe(0);
  }
});

/** Whether anything is drawn in the control's box: its glyph, against a flat ground. */
async function drawn(page, control) {
  const { min, max } = await extremes(page, await control.screenshot());
  return contrast(min, max) > 1.5;
}

test("the expanding control shows under a pointer and under the focus, and is a full target", async ({
  page,
}) => {
  // A LINE THAT SHOWS ALL IT HOLDS, which hides its control until a pointer
  // or the focus reaches it. A cut line shows it at rest, which the test after
  // this one asks.
  await open(page);
  const line = whole(page).locator('.nd-footer-line[data-nd-kind="info"]');
  const control = line.locator(".nd-footer-line-toggle");
  await line.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const hidden = await line.locator(".nd-footer-line-content").evaluate((one) => one.scrollWidth - one.clientWidth);
  expect(hidden, "the line is cut, so it asks nothing about a line that fits").toBeLessThanOrEqual(0);
  expect(await drawn(page, control), "the control shows on a line nothing is on").toBe(false);

  // A target all the same, and no smaller for being unseen.
  const floor = await token(page, "--noctua-target-min");
  const size = await control.boundingBox();
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(floor);

  // Anywhere on the line, not only on the control.
  const at = await line.boundingBox();
  await page.mouse.move(at.x + 8, at.y + at.height / 2);
  expect(await drawn(page, control), "a pointer on the line does not show the control").toBe(true);

  await page.mouse.move(0, 0);
  expect(await drawn(page, control)).toBe(false);
  await control.focus();
  expect(await drawn(page, control), "the focus does not show the control").toBe(true);
  await control.blur();

  // AND AN EXPANDED LINE KEEPS IT, with no pointer and no focus anywhere near.
  const kept = page.locator('[data-nd-action="example-footer-collapse"]');
  await kept.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  expect(await drawn(page, kept), "an expanded line hides the way back").toBe(true);
});

test("a cut line shows its control with nothing on it, and only while it is cut", async ({ page }) => {
  // THERE IS MORE, AND THE LINE SAYS SO. A control that waits for a pointer
  // keeps the rest of a cut line from every reader with no reason to look.
  // `dist/footer-line.js` writes `data-nd-cut` while what the line holds does
  // not all show, and measures again when the window or the words change.
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const line = whole(page).locator('.nd-footer-line[data-nd-kind="info"]');
  const control = line.locator(".nd-footer-line-toggle");
  const rest = async () => {
    await line.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
  };
  await rest();
  await expect(line, "a line cut at 320 does not say so").toHaveAttribute("data-nd-cut", "true");
  expect(await drawn(page, control), "a cut line hides the way to the rest").toBe(true);

  // THE WINDOW WIDENS, and all of it shows.
  await page.setViewportSize({ width: 1280, height: 800 });
  await rest();
  await expect(line, "a line that fits still says it is cut").not.toHaveAttribute("data-nd-cut");
  expect(await drawn(page, control), "the control shows on a line with nothing more").toBe(false);

  // THE WORDS GROW in a window that stays as it is, and shrink back.
  const words = line.locator(".nd-footer-line-content > span").last();
  const said = await words.textContent();
  await words.evaluate((one, text) => {
    one.textContent = `${text} ${text} ${text}`;
  }, said);
  await rest();
  await expect(line, "words that grew past the line are not measured").toHaveAttribute("data-nd-cut", "true");
  expect(await drawn(page, control), "the control hides on a line its words outgrew").toBe(true);
  await words.evaluate((one, text) => {
    one.textContent = text;
  }, said);
  await rest();
  await expect(line, "words that shrank are not measured").not.toHaveAttribute("data-nd-cut");
  expect(await drawn(page, control)).toBe(false);
});

test("taken back off, a line says nothing of a cut, and put back on, it says so again", async ({ page }) => {
  // A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT for a consumer with a
  // router, and a `data-nd-cut` left behind would keep a control showing that
  // nothing would hide again.
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const footer = whole(page);
  const line = footer.locator('.nd-footer-line[data-nd-kind="info"]');
  await expect(line).toHaveAttribute("data-nd-cut", "true");
  // The part that gives way is named by the script, and by nothing after it.
  const giving = line.locator(".nd-footer-line-content > [data-nd-gives-way]");
  await expect(giving, "the script names no part that gives way").toHaveCount(1);
  const module = await page.evaluateHandle(async () => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    return import(new URL("footer-line.js", tag.src).href);
  });
  await footer.evaluate((root, lines) => lines.releaseFooterLines(root), module);
  await expect(line).not.toHaveAttribute("data-nd-cut");
  await expect(line).not.toHaveAttribute("data-nd-enhanced");
  await expect(giving, "a released line still names the part that gives way").toHaveCount(0);
  // Nothing measures it any more: words that change are not read.
  await line.locator(".nd-footer-line-content > span").last().evaluate((one) => {
    one.textContent += " and more";
  });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(line).not.toHaveAttribute("data-nd-cut");
  // Nor is a line the window narrows: one still heard for its size was read
  // there and marked cut again, with a part named to give way, and nothing
  // would take either off. The line is cut at that width, as it says once it
  // is enhanced again below.
  const wide = (await box(line)).width;
  await page.setViewportSize({ width: 280, height: 800 });
  await frames(page);
  expect((await box(line)).width, "the window narrows no line, so this asks nothing").toBeLessThan(wide - 1);
  expect(await line.getAttribute("data-nd-cut"), "a released line is measured as the window narrows it").toBeNull();
  expect(await giving.count(), "a released line names a part that gives way as the window narrows it").toBe(0);
  await footer.evaluate((root, lines) => lines.enhanceFooterLines(root), module);
  await expect(line).toHaveAttribute("data-nd-cut", "true");
  await expect(giving).toHaveCount(1);
});

/**
 * Whether `box` ends in an ellipsis where it is cut: the same box drawn as the
 * stylesheet draws it and again with every ellipsis in it taken away. A box
 * cut with no ellipsis draws the two alike.
 */
async function ellipsised(box) {
  const drawn = await box.screenshot();
  const ends = (one, value) => {
    for (const end of [one, ...one.querySelectorAll("*")]) {
      if (value === "" || getComputedStyle(end).textOverflow === "ellipsis") end.style.textOverflow = value;
    }
  };
  await box.evaluate(ends, "clip");
  const clipped = await box.screenshot();
  await box.evaluate(ends, "");
  return !drawn.equals(clipped);
}

test("a cut line ends in an ellipsis, and so does a cut notice", async ({ page }) => {
  // A CUT SAYS IT IS ONE (`NOCTUA.md §12.6`). One line tall, an info line ends
  // the words of its last part with an ellipsis where it cuts them, and never
  // draws half a glyph at the line's end.
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of LOCALES) {
    await open(page, locale);
    const line = page.locator('.nd-footer-line:has([data-nd-action="example-footer-expand"])');
    await line.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    const content = line.locator(".nd-footer-line-content");
    await expect(line, `${locale}: nothing is cut at 320, so the example shows nothing`).toHaveAttribute(
      "data-nd-cut",
      "true",
    );
    expect(await ellipsised(content), `${locale}: the cut words end in no ellipsis`).toBe(true);

    // A NOTICE, on a line of one line, longer than the line.
    const noticed = page.locator('.nd-footer-line[data-nd-notice="true"]:not([data-nd-expanded])').first();
    await noticed.scrollIntoViewIfNeeded();
    const words = noticed.locator(".nd-footer-line-said");
    await words.evaluate((one) => {
      one.textContent = `${one.textContent} ${one.textContent} ${one.textContent} ${one.textContent}`;
    });
    const over = await words.evaluate((one) => one.scrollWidth - one.clientWidth);
    expect(over, `${locale}: a notice four times over fits at 320, so this asks nothing`).toBeGreaterThan(0);
    expect(await ellipsised(words), `${locale}: the cut notice ends in no ellipsis`).toBe(true);
    await expect(noticed, `${locale}: a notice that outgrew its line is not measured`).toHaveAttribute(
      "data-nd-cut",
      "true",
    );
  }
});

/**
 * A footer of the caller's own, at the end of the page and `width` wide, whose
 * lines are `lines`: `[kind, what the content holds]`. What a caller writes is
 * what is asked about, so the markup is written here as both bodies emit it.
 */
async function lines(page, width, held) {
  return page.evaluate(
    ([inline, all]) => {
      document.querySelector('[data-probe="footer"]')?.remove();
      const footer = document.createElement("footer");
      footer.className = "nd-footer";
      footer.setAttribute("role", "group");
      footer.setAttribute("aria-label", "Probe");
      footer.dataset.ndVisibility = "always";
      footer.dataset.probe = "footer";
      footer.style.inlineSize = `${inline}px`;
      footer.innerHTML = all
        .map(
          ([kind, inside], at) =>
            `<div class="nd-footer-line" data-nd-kind="${kind}" data-probe="line-${at}">` +
            `<div class="nd-footer-line-content">${inside}</div></div>`,
        )
        .join("");
      document.querySelector(".nd-main").append(footer);
    },
    [width, held],
  );
}

/** Runs `enhanceFooterLines` or `releaseFooterLines` on the probe footer. */
async function script(page, verb) {
  await page.evaluate(async (name) => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    const lines = await import(new URL("footer-line.js", tag.src).href);
    lines[name](document.querySelector('[data-probe="footer"]'));
  }, verb);
}

const frames = (page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/**
 * Where every part and every run of words of the probe lines is drawn, from
 * the line's own corner, for `count` pairs of a modeline then an info line
 * holding the same, as `lines` writes them two by two.
 */
async function paired(page, count) {
  return page.evaluate((pairs) => {
    const where = (line) => {
      const origin = line.getBoundingClientRect();
      const at = [];
      const range = document.createRange();
      const walk = (node) => {
        for (const one of node.childNodes) {
          if (one.nodeType === Node.TEXT_NODE) range.selectNodeContents(one);
          const rects = one.nodeType === Node.TEXT_NODE ? range.getClientRects() : one.getClientRects?.() ?? [];
          for (const rect of rects) {
            at.push([rect.left - origin.left, rect.top - origin.top, rect.width, rect.height].map((n) => n.toFixed(2)));
          }
          if (one.nodeType === Node.ELEMENT_NODE) walk(one);
        }
      };
      walk(line.querySelector(".nd-footer-line-content"));
      return { at, cut: line.getAttribute("data-nd-cut") };
    };
    return Array.from({ length: pairs }, (_, at) => ({
      modeline: where(document.querySelector(`[data-probe="line-${2 * at}"]`)),
      info: where(document.querySelector(`[data-probe="line-${2 * at + 1}"]`)),
    }));
  }, count);
}

test("a line that fits is laid out as it was: an info line holds what a modeline does", async ({ page }) => {
  // A PATCH RELEASE KEEPS ITS MARKUP. The ellipsis came to the info line
  // without making its content another box: a line that fits draws every part
  // where a modeline, which the change did not touch, draws it. Two blocks
  // side by side, a part pushed to the end, words then a part, a run laid out
  // as a row after a short part, words alone, a glyph and its words.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  const held = [
    "<div>First</div><div>Second</div>",
    '<span>Left</span><span style="margin-inline-start: auto">12:04</span>',
    "Saved. <span>Next</span>",
    `<span>Short</span><span class="nd-example-run">${glyph}<span>Opens the page</span></span>`,
    "Saved.",
    `${glyph}<span>Opens the page</span>`,
  ];
  await lines(page, 900, held.flatMap((inside) => [["modeline", inside], ["info", inside]]));
  await script(page, "enhanceFooterLines");
  const drawn = await paired(page, held.length);
  for (const [at, { modeline, info }] of drawn.entries()) {
    expect(info.at.length, `${held[at]}: nothing is drawn, so this asks nothing`).toBeGreaterThan(0);
    expect(info.at, `${held[at]}: an info line that fits lays it out apart from a modeline`).toEqual(modeline.at);
    expect(info.cut, `${held[at]}: a line that fits says it is cut`).toBeNull();
  }
});

test("with no script a line too narrow for what it holds is laid out as it was, each part's words in its box", async ({
  page,
}) => {
  // EVERY LINE WITH NO SCRIPT IS DRAWN AS 0.4.0 DREW IT, a line too narrow
  // for what it holds included, and a patch release owes it to a page that
  // takes the new stylesheet and no script. The part that gives way is
  // narrowed to the room left only on a line marked cut. Narrowed on every
  // line, it was cut nowhere until the script came, and the words of a part
  // that draws a box of its own ran out past it: a key's chip had its border
  // through a letter, and a fragment of code's veil stopped short of its
  // words. 0.4.0 drew the part whole and cut it at the line's own edge, and a
  // modeline, which the change did not touch, still does.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const held = [
    '<span>Press</span><kbd class="nd-kbd">Alt+Super+Space, then Escape</kbd>',
    '<span>Saved in</span><code class="nd-code-inline" data-nd-tone="default">~/.config/noctua/keybindings.json</code>',
    "<span>Branch main</span><span>Saved to the drafts, which are kept for a week</span>",
  ];
  await lines(page, 330, held.flatMap((inside) => [["modeline", inside], ["info", inside]]));
  await frames(page);
  const drawn = await paired(page, held.length);
  const parts = await page.locator('[data-probe="footer"] [data-nd-kind="info"] .nd-footer-line-content').evaluateAll(
    (all) =>
      all.map((content) => {
        const part = content.lastElementChild;
        const range = document.createRange();
        range.selectNodeContents(part);
        const style = getComputedStyle(part);
        const box = part.getBoundingClientRect();
        const end = (side) => Number.parseFloat(style[`border${side}Width`]) + Number.parseFloat(style[`padding${side}`]);
        return {
          over: range.getBoundingClientRect().right - content.getBoundingClientRect().right,
          past: range.getBoundingClientRect().right - (box.right - end("Right")),
        };
      }),
  );
  for (const [at, { modeline, info }] of drawn.entries()) {
    expect(parts[at].over, `${held[at]}: the line holds it all, so this asks nothing`).toBeGreaterThan(1);
    expect(parts[at].past, `${held[at]}: the last part's words run out of its own box`).toBeLessThanOrEqual(1 / 64);
    expect(info.at, `${held[at]}: an info line with no script lays it out apart from a modeline`).toEqual(modeline.at);
  }
});

test("words alone are set where they were, whatever the page aligns its text or its row to", async ({ page }) => {
  // WORDS ALONE ARE A LINE OF TEXT ONLY ON A CUT LINE, where the line ends
  // them in an ellipsis. In 0.4.0 they were a part as wide as themselves in a
  // row, so the page's own `justify-content` and `align-items` for the row
  // placed them, and its `text-align` and `text-align-last` did not. Laid out
  // as text on every line, they took the page's last-line alignment and
  // dropped its alignment for the row, and words taller than the line stood
  // at its top, where the row centred them. A modeline, which the change did
  // not touch, still sets them as 0.4.0 did, in either direction, with no
  // script and with one. Words taller than the line and no wider are cut down
  // it with the script, and stand in its middle and at its start all the
  // same, whatever the page aligns its text and its last line to.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const footer = '[data-probe="footer"]';
  const rules = [
    ...["center", "end", "left", "right", "justify"].map((align) => `${footer} { text-align: ${align} }`),
    ...["center", "end", "justify"].map((align) => `${footer} { text-align-last: ${align} }`),
    ...["center", "flex-end"].map((justify) => `${footer} .nd-footer-line-content { justify-content: ${justify} }`),
    ...["flex-start", "flex-end"].map((align) => `${footer} .nd-footer-line-content { align-items: ${align} }`),
  ];
  // Taller than the line and no wider, so cut down it alone, and laid out as
  // text where the page's alignment for its text would move it.
  const tall = `${footer} .nd-footer-line-content { font-size: calc(var(--noctua-shell-line) * 1.5) }`;
  const taller = [
    tall,
    ...["text-align: center", "text-align: end", "text-align-last: center"].map((align) => `${tall} ${footer} { ${align} }`),
  ];
  for (const direction of ["ltr", "rtl"]) {
    for (const rule of [...rules, ...taller]) {
      const where = `${direction}, ${rule}`;
      await lines(page, 600, [
        ["modeline", "Saved."],
        ["info", "Saved."],
      ]);
      // THE PAGE'S OWN SHEET, after the system's.
      await page.evaluate(
        ([dir, text]) => {
          document.querySelector('[data-probe="footer"]').dir = dir;
          document.querySelector('[data-probe="rule"]')?.remove();
          const sheet = document.createElement("style");
          sheet.dataset.probe = "rule";
          sheet.textContent = text;
          document.head.append(sheet);
        },
        [direction, rule],
      );
      for (const run of ["with no script", "with the script"]) {
        if (run === "with the script") await script(page, "enhanceFooterLines");
        await frames(page);
        const [{ modeline, info }] = await paired(page, 1);
        expect(info.at.length, `${where}, ${run}: nothing is drawn, so this asks nothing`).toBeGreaterThan(0);
        expect(info.at, `${where}, ${run}: words alone are set apart from where a modeline sets them`).toEqual(
          modeline.at,
        );
        if (taller.includes(rule) && run === "with the script") {
          expect(info.cut, `${where}: words taller than the line are not cut, so this asks nothing`).toBe("true");
        } else if (run === "with the script") {
          expect(info.cut, `${where}: words that fit are cut`).toBeNull();
        }
      }
    }
  }
  await page.evaluate(() => document.querySelector('[data-probe="rule"]')?.remove());
});

test("a line is cut at a width whichever way it came there", async ({ page }) => {
  // THE PART THAT GIVES WAY IS READ AS IT WILL CUT. It is narrowed to the
  // room left only on a line marked cut, so the script narrows it while it
  // reads, and the line is read the same way cut or whole. Read as drawn, a
  // line whose words reach into its own end padding and no further was whole
  // when it came from a wider width, where the part was drawn whole, and cut
  // when it came from a narrower one, where the part was narrowed: two answers
  // for one width, and the one a reader saw hung on the width before.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const words = "Close the page and every page it opened, then open the help.";
  await lines(page, 900, [["info", `<span>Saved</span><span>${words}</span>`]]);
  await script(page, "enhanceFooterLines");
  const line = page.locator('[data-probe="line-0"]');
  const content = line.locator(".nd-footer-line-content");
  await line.scrollIntoViewIfNeeded();
  // The footer's width at which the words end half way into the content's end
  // padding: past where the part ends once narrowed, and short of the cut.
  const band = await content.evaluate((one) => {
    const range = document.createRange();
    range.selectNodeContents(one.lastElementChild);
    const style = getComputedStyle(one);
    const end = Number.parseFloat(style.paddingRight);
    const inner = one.getBoundingClientRect().right - end;
    const footer = one.closest(".nd-footer").getBoundingClientRect().width;
    return { width: footer + (range.getBoundingClientRect().right - inner) - end / 2, end };
  });
  expect(band.end, "the line has no end padding, so this asks nothing").toBeGreaterThan(1);
  const at = async (inline) => {
    await page.evaluate((width) => {
      document.querySelector('[data-probe="footer"]').style.inlineSize = `${width}px`;
    }, inline);
    await frames(page);
  };
  await expect(line, "the line at 900 is cut, so this asks nothing").not.toHaveAttribute("data-nd-cut");
  await at(band.width);
  const fromWide = await line.getAttribute("data-nd-cut");
  const endedFromWide = await ellipsised(content);
  await at(band.width / 2);
  await expect(line, "the line at half the width is not cut, so this asks nothing").toHaveAttribute("data-nd-cut", "true");
  await at(band.width);
  const fromNarrow = await line.getAttribute("data-nd-cut");
  expect(fromWide, "come to from a wider width, the line is read as it was drawn").toBe(fromNarrow);
  expect(fromNarrow, "words past where the part cuts are not counted").toBe("true");
  expect(endedFromWide, "the cut words end in no ellipsis").toBe(true);
});

test("words alone are cut where 0.4.0 cut them with no script, and end in an ellipsis on a line the script cuts", async ({
  page,
}) => {
  // WITH NO SCRIPT, WORDS ALONE ARE DRAWN AS 0.4.0 DREW THEM. The line cuts
  // them at its padding edge, and an ellipsis is drawn at its content edge, a
  // padding's width before it: drawn on every line, it cut words that reached
  // into that padding and showed whole in 0.4.0, "before it." becoming
  // "befor…". So the words end in one only on a line the script marks cut,
  // as a part that gives way does, and the script reads the line as it will
  // cut it, so a line whose words reach into the padding is cut at that width
  // whichever width it came from.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const words = "Closes the focused page and returns the focus to the page before it.";
  await lines(page, 900, [["info", words]]);
  const line = page.locator('[data-probe="line-0"]');
  const content = line.locator(".nd-footer-line-content");
  await line.scrollIntoViewIfNeeded();
  // The footer's width at which the words end half way into the content's end
  // padding, and one at which they run past the line.
  const band = await content.evaluate((one) => {
    const range = document.createRange();
    range.selectNodeContents(one);
    const style = getComputedStyle(one);
    const end = Number.parseFloat(style.paddingRight);
    const inner = one.getBoundingClientRect().right - end;
    const footer = one.closest(".nd-footer").getBoundingClientRect().width;
    return { width: footer + (range.getBoundingClientRect().right - inner) - end / 2, end };
  });
  expect(band.end, "the line has no end padding, so this asks nothing").toBeGreaterThan(1);
  const at = async (inline) => {
    await page.evaluate((width) => {
      document.querySelector('[data-probe="footer"]').style.inlineSize = `${width}px`;
    }, inline);
    await frames(page);
  };
  /** How far past the content's padding edge the words reach. */
  const past = () =>
    content.evaluate((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      return range.getBoundingClientRect().right - one.getBoundingClientRect().right;
    });
  for (const [width, name] of [
    [band.width, "into the line's end padding"],
    [band.width / 2, "past the line"],
  ]) {
    await at(width);
    const reach = await past();
    if (name === "past the line") expect(reach, `${name}: the words fit, so this asks nothing`).toBeGreaterThan(0);
    else {
      expect(reach, `${name}: the words do not reach the padding, so this asks nothing`).toBeGreaterThan(-band.end);
      expect(reach, `${name}: the words run past the line, so this asks nothing`).toBeLessThan(0);
    }
    expect(await ellipsised(content), `with no script, words alone ${name} end in an ellipsis`).toBe(false);
  }

  await at(band.width);
  await script(page, "enhanceFooterLines");
  await expect(line, "words into the line's end padding, with the script").toHaveAttribute("data-nd-cut", "true");
  expect(await ellipsised(content), "words alone on a line the script cuts end in no ellipsis").toBe(true);
  await at(900);
  await expect(line, "the line at 900 is cut, so this asks nothing").not.toHaveAttribute("data-nd-cut");
  await at(band.width);
  await expect(line, "come to from a wider width, words into the padding are read as whole").toHaveAttribute(
    "data-nd-cut",
    "true",
  );
});

test("a notice takes a line of words alone while the script reads and cuts it", async ({ page }) => {
  // A NOTICE TAKES THE LINE, AND THE SCRIPT DOES NOT GIVE IT BACK. Words alone
  // are laid out as a line of text where the script cuts a line or reads one,
  // and the rule that lays them out so weighed more than the one that puts the
  // content away under a notice. So reading a line with a notice drew its
  // words beside the notice, measured them there and cut the line on them, and
  // the cut kept them drawn: the notice was squeezed to "S…" before words it
  // had put away. A notice that fits is all the line shows and leaves it whole,
  // a long one is all it shows and cuts it on its own words, and one that comes
  // to a line its words alone have cut takes it and leaves it whole.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  const long = "Close the page and return the focus to the page before it, which is a long sentence";
  const cases = [
    { name: "a notice that fits, over long words alone", held: long, said: "Saved.", cut: false },
    {
      name: "a long notice, over short words alone",
      held: "Saved",
      said: "The draft was saved to the drafts folder, where it is kept for a week and then removed",
      cut: true,
    },
    { name: "a notice that comes to a line its words alone cut", held: long, said: "Saved.", cut: false, later: true },
  ];
  await lines(page, 420, cases.map(({ held }) => ["info", held]));
  for (const [at, one] of cases.entries()) if (!one.later) await noticed(page, at, glyph, one.said);
  await script(page, "enhanceFooterLines");
  await frames(page);
  for (const [at, one] of cases.entries()) {
    if (!one.later) continue;
    const line = page.locator(`[data-probe="line-${at}"]`);
    await expect(line, `${one.name}: the words alone fit, so this asks nothing`).toHaveAttribute("data-nd-cut", "true");
    await noticed(page, at, glyph, one.said);
  }
  await frames(page);
  for (const [at, one] of cases.entries()) {
    const line = page.locator(`[data-probe="line-${at}"]`);
    await expect(line.locator(".nd-footer-line-content"), `${one.name}: the words are drawn beside it`).toBeHidden();
    if (one.cut) await expect(line, `${one.name}: the cut notice is not measured`).toHaveAttribute("data-nd-cut", "true");
    else await expect(line, `${one.name}: a notice that fits is counted as cut`).not.toHaveAttribute("data-nd-cut");
    const drawn = await line.evaluate((root) => {
      const said = root.querySelector(".nd-footer-line-said");
      const range = document.createRange();
      range.selectNodeContents(said);
      const notice = root.querySelector(".nd-footer-line-notice").getBoundingClientRect();
      return { notice: notice.width, line: root.getBoundingClientRect().width, past: range.getBoundingClientRect().right - notice.right };
    });
    expect(drawn.notice, `${one.name}: the notice does not take the line`).toBeCloseTo(drawn.line, 1);
    if (one.cut) expect(drawn.past, `${one.name}: the notice fits, so this asks nothing`).toBeGreaterThan(0);
  }
});

test("a line is measured again as its words are rewritten in place, and as a part's class, style or `hidden` change", async ({
  page,
}) => {
  // WHAT A LINE HOLDS CHANGES WITHOUT A NODE COMING OR GOING. Dioxus and React
  // rewrite a status by setting the data of the text they already drew, and a
  // caller shows a part by taking its `hidden` away, or draws it otherwise by
  // its class or its style. None of these changes the size of a box the script
  // watches, since the content is as wide as the line whatever it holds, so the
  // script hears each of them, and `data-nd-cut` follows it there and back.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const long = "Closes the focused page and returns the focus to the page before it, then opens the help.";
  const line = page.locator('[data-probe="line-0"]');
  const cases = [
    {
      name: "words rewritten in place",
      held: '<span>Saved</span><span data-probe="part">Short.</span>',
      cut: (part, words) => {
        part.firstChild.data = words;
      },
      whole: (part) => {
        part.firstChild.data = "Short.";
      },
    },
    {
      name: "a part shown and hidden",
      held: `<span>Saved</span><span data-probe="part" hidden>${long}</span>`,
      cut: (part) => {
        part.hidden = false;
      },
      whole: (part) => {
        part.hidden = true;
      },
    },
    {
      name: "a part's class",
      held: `<span>Saved</span><span data-probe="part" class="nd-visually-hidden">${long}</span>`,
      cut: (part) => {
        part.classList.remove("nd-visually-hidden");
      },
      whole: (part) => {
        part.classList.add("nd-visually-hidden");
      },
    },
    {
      name: "a part's style",
      held: `<span>Saved</span><span data-probe="part" style="display: none">${long}</span>`,
      cut: (part) => {
        part.style.display = "";
      },
      whole: (part) => {
        part.style.display = "none";
      },
    },
  ];
  for (const one of cases) {
    await lines(page, 600, [["info", one.held]]);
    await script(page, "enhanceFooterLines");
    await line.scrollIntoViewIfNeeded();
    await expect(line, `${one.name}: the line holds what does not fit, so this asks nothing`).not.toHaveAttribute(
      "data-nd-cut",
    );
    const part = line.locator('[data-probe="part"]');
    await part.evaluate(one.cut, long);
    await expect(line, `${one.name}: the line is not measured again once it does not fit`).toHaveAttribute(
      "data-nd-cut",
      "true",
    );
    await part.evaluate(one.whole);
    await expect(line, `${one.name}: the line is not measured again once it fits`).not.toHaveAttribute("data-nd-cut");
  }
});

test("a line is measured again as its kind changes, though no box it is measured by changes size", async ({ page }) => {
  // A KIND TURNED ALONE RESIZES NOTHING THE SCRIPT WATCHES. A caller turns a
  // line from a modeline to an info line by its `kind`, and the line and its
  // content keep their sizes: only the part that gives way, which the script
  // names, would be narrowed. So the script hears the kind itself. Turned to
  // an info line, a cut line's last part gives way and ends its words in an
  // ellipsis; turned back, it names no part, and the line is cut at its own
  // edge as a modeline is.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const said = "Saved the page to disk, with every picture and every page it opened";
  await lines(page, 420, [["modeline", `<span>Branch main</span><span data-probe="part">${said}</span>`]]);
  await script(page, "enhanceFooterLines");
  const line = page.locator('[data-probe="line-0"]');
  const content = line.locator(".nd-footer-line-content");
  const part = line.locator('[data-probe="part"]');
  await line.scrollIntoViewIfNeeded();
  await expect(line, "the modeline is not cut at 420, so this asks nothing").toHaveAttribute("data-nd-cut", "true");
  await expect(part, "a modeline names a part that gives way").not.toHaveAttribute("data-nd-gives-way");
  // A face that finishes loading measures every line again, kind or no kind.
  await page.evaluate(() => document.fonts.ready);
  await frames(page);
  const sizes = async () => [await box(line), await box(content)].map(({ width, height }) => [width, height]);
  const before = await sizes();
  await line.evaluate((one) => one.setAttribute("data-nd-kind", "info"));
  await expect(part, "the line is not measured again as it turns to an info line").toHaveAttribute(
    "data-nd-gives-way",
    "",
  );
  await expect(line, "the info line is not cut at 420").toHaveAttribute("data-nd-cut", "true");
  expect(await sizes(), "the line or its content changed size as it turned, so this asks nothing").toEqual(before);
  expect(await ellipsised(part), "the part that gives way does not end its words in an ellipsis").toBe(true);
  await line.evaluate((one) => one.setAttribute("data-nd-kind", "modeline"));
  await expect(part, "the line is not measured again as it turns back to a modeline").not.toHaveAttribute(
    "data-nd-gives-way",
  );
  await expect(line, "the modeline is not cut at 420").toHaveAttribute("data-nd-cut", "true");
  expect(await sizes(), "the line or its content changed size as it turned back, so this asks nothing").toEqual(before);
});

/**
 * Turns probe line `at` into a line with a notice of `words`, markup allowed,
 * after `glyph`, as both bodies write one.
 */
async function noticed(page, at, glyph, words) {
  await page.locator(`[data-probe="line-${at}"]`).evaluate(
    (line, [drawn, said]) => {
      const notice = document.createElement("div");
      notice.className = "nd-footer-line-notice";
      notice.innerHTML = drawn;
      const part = document.createElement("span");
      part.className = "nd-footer-line-said";
      part.innerHTML = said;
      notice.append(part);
      line.prepend(notice);
      line.setAttribute("data-nd-notice", "true");
    },
    [glyph, words],
  );
}

for (const scale of [1, 1.75]) {
  test(`a line that fits draws its words whole, ink past them included, at a scale of ${scale}`, async ({ browser }) => {
    // A LINE THAT FITS CUTS NOTHING. A glyph draws past its advance: an italic
    // f's hook past the last letter, a J's tail before the first, the marks
    // Devanagari, Thai, Arabic and Vietnamese stack above and below a letter.
    // A part that gives way cut at the edges of its own words cut those off a
    // line with nothing to cut, where 0.4.0 drew them whole. So each line is
    // drawn as the stylesheet draws it, with no script and with one, and again
    // with nothing in it cut, and the three are the same. Cut at the edges of
    // its words once more, each must differ, or it asks nothing.
    const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await open(page);
    const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
    const held = [
      "<span>Saved</span><span><em>the draft of the staff</em></span>",
      '<span>Copied</span><span style="font-style: italic">to the clipboard by myself</span>',
      `${glyph}<span>Janela de ajuda</span>`,
      `${glyph}<span lang="hi">क्ष्म्य हृ ड़ॢ</span>`,
      `${glyph}<span lang="th">ปั้น ญู้ ฐู ฎุ ฏิ์</span>`,
    ];
    const notices = ["Janela de ajuda", "क्ष्म्य हृ ड़ॢ", "بِسْمِ ٱللَّٰهِ", "ỖỠẬẪẴ Ấp Ủ Ổ Ợ Ẵ"];
    await lines(page, 900, [...held, ...notices.map(() => "")].map((inside) => ["info", inside]));
    for (const [at, words] of notices.entries()) await noticed(page, held.length + at, glyph, words);
    await frames(page);
    await page.evaluate(() => document.fonts.ready);
    await frames(page);
    const count = held.length + notices.length;
    const before = [];
    for (let at = 0; at < count; at += 1) before.push(await page.locator(`[data-probe="line-${at}"]`).screenshot());
    await script(page, "enhanceFooterLines");
    await frames(page);
    for (let at = 0; at < count; at += 1) {
      const name = at < held.length ? held[at] : `the notice ${notices[at - held.length]}`;
      const line = page.locator(`[data-probe="line-${at}"]`);
      const part = line.locator(
        at < held.length ? ".nd-footer-line-content > :last-child" : ".nd-footer-line-said",
      );
      await expect(line, `${name}: a line that fits says it is cut`).not.toHaveAttribute("data-nd-cut");
      const drawn = await line.screenshot();
      const as = async (overflow) => {
        await part.evaluate((one, value) => one.style.setProperty("overflow", value, "important"), overflow);
        const shot = await line.screenshot();
        await part.evaluate((one) => one.style.removeProperty("overflow"));
        return shot;
      };
      const whole = await as("visible");
      const edged = await as("clip");
      expect(edged.equals(whole), `${name}: draws nothing past its own box, so this asks nothing`).toBe(false);
      expect(before[at].equals(whole), `${name}: with no script, a line that fits cuts its words' ink`).toBe(true);
      expect(drawn.equals(whole), `${name}: a line that fits cuts its words' ink`).toBe(true);
    }
    await context.close();
  });
}

test("a cut line cuts across it only, and a mark above or below a letter stays whole", async ({ page }) => {
  // ACROSS THE LINE, AND NOT DOWN IT. The part that gives way on a cut line
  // ends its words in an ellipsis at the line's end, and the marks a script
  // stacks above and below a letter reach past the box of their line of text.
  // Cut down the line as well, they were sliced off words that are not cut
  // there. So each cut line is drawn as the stylesheet draws it and again cut
  // down the line too, and the two must differ. Thai and Arabic, whose marks
  // reach past their line in this engine; WebKit draws more scripts' past it.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  const words = ["ปั้น ญู้ ฐู ฎุ ฏิ์", "بِسْمِ ٱللَّٰهِ"].map((said) => `${said} ${said} ${said}`);
  await lines(page, 160, [
    ...words.map((said) => ["info", `${glyph}<span>${said}</span>`]),
    ...words.map(() => ["info", ""]),
  ]);
  for (const [at, said] of words.entries()) await noticed(page, words.length + at, glyph, said);
  await frames(page);
  await page.evaluate(() => document.fonts.ready);
  await script(page, "enhanceFooterLines");
  await frames(page);
  for (let at = 0; at < 2 * words.length; at += 1) {
    const name = `${at < words.length ? "the last part" : "the notice"} ${words[at % words.length]}`;
    const line = page.locator(`[data-probe="line-${at}"]`);
    const part = line.locator(at < words.length ? ".nd-footer-line-content > :last-child" : ".nd-footer-line-said");
    await expect(line, `${name}: the line is not cut at 160, so this asks nothing`).toHaveAttribute("data-nd-cut", "true");
    const drawn = await line.screenshot();
    await part.evaluate((one) => one.style.setProperty("overflow-y", "clip", "important"));
    const down = await line.screenshot();
    await part.evaluate((one) => one.style.removeProperty("overflow-y"));
    expect(drawn.equals(down), `${name}: a cut line cuts the marks above and below its letters`).toBe(false);
  }
});

test("a part that cuts itself keeps its own cut on a cut line", async ({ page }) => {
  // A PART'S OWN CUT IS ITS OWN. The part that gives way on a cut line is cut
  // across the line and not down it, and that was written over the overflow
  // of a part that cuts itself: an `Avatar` cuts its initials and its picture
  // to its circle, and cut across only, Chromium drew both square, because a
  // box cut on one axis keeps no rounded corners. So an avatar last on a cut
  // line is drawn as it is with its own overflow put back, and not as it is
  // with none. Its initials, and its picture over them.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  const initials = '<span class="nd-avatar-initials nd-identifier" aria-hidden="true">AL</span>';
  const picture = '<img class="nd-avatar-image" src="../../assets/portraits/ada.svg" alt="">';
  const avatar = (inside) =>
    `<span class="nd-avatar" data-nd-size="small" data-nd-shape="circle" data-nd-tone="neutral" aria-hidden="true">${inside}</span>`;
  const held = [avatar(initials), avatar(`${initials}${picture}`)];
  await lines(page, 900, held.map((part) => ["info", `${glyph}<span>Saved the page to disk</span>${part}`]));
  await page.locator('[data-probe="footer"] img').evaluate((one) => one.decode());
  // As wide as puts the avatar's middle on the line's end, so its corner nearer
  // the words is drawn and the rest is cut.
  const width = await page.locator('[data-probe="line-0"]').evaluate((line) => {
    const footer = line.closest(".nd-footer").getBoundingClientRect();
    const content = line.querySelector(".nd-footer-line-content");
    const part = content.lastElementChild.getBoundingClientRect();
    const end = content.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(content).paddingRight);
    return part.left + part.width / 2 - footer.left + (footer.right - end);
  });
  await page.evaluate((inline) => {
    document.querySelector('[data-probe="footer"]').style.inlineSize = `${inline}px`;
  }, width);
  await script(page, "enhanceFooterLines");
  await frames(page);
  for (const [at, part] of ["its initials", "its picture"].entries()) {
    const line = page.locator(`[data-probe="line-${at}"]`);
    const avatar = line.locator(".nd-avatar");
    await expect(line, `${part}: the line is not cut, so this asks nothing`).toHaveAttribute("data-nd-cut", "true");
    const drawn = await line.screenshot();
    const as = async (overflow) => {
      await avatar.evaluate((one, value) => one.style.setProperty("overflow", value, "important"), overflow);
      const shot = await line.screenshot();
      await avatar.evaluate((one) => one.style.removeProperty("overflow"));
      return shot;
    };
    const own = await as("hidden");
    const none = await as("visible");
    expect(none.equals(own), `${part}: the avatar's circle cuts nothing it shows, so this asks nothing`).toBe(false);
    expect(drawn.equals(own), `${part}: a cut line takes away the cut of an avatar`).toBe(true);
  }
});

test("only the last part a cut line lays out gives way, and words after a part leave it whole", async ({ page }) => {
  // WORDS AFTER A PART ARE A RUN OF THEIR OWN, which no rule can narrow, so
  // the part before them gave way in their place, squeezed to nothing: a
  // label before a path, a file's name in the middle of a sentence. A cut line
  // that ends in words after a part is cut at its own edge as 0.4.0 cut it,
  // and lays out what a modeline holding the same lays out, which the change
  // did not touch. A glyph never gives way, so words after one are the same.
  // A part is what the line lays out: a name kept for a screen reader alone,
  // a part placed against the window, or a part with no box, after the words
  // is no part, and the words' own part gives way and ends them in an
  // ellipsis.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  const said = "Saved the page to disk, with every picture and every page it opened";
  const whole = [
    "<b>File:</b> /home/someone/projects/a/very/long/path/that/does/not/fit/in/the/line/at/all.rs",
    'Saved <code class="nd-code-inline" data-nd-tone="default">configuration-file-name.toml</code> to the folder the window keeps its settings in',
    `${glyph} ${said}`,
  ];
  const ending = [
    `<span>${said}</span><span class="nd-visually-hidden">in the drafts</span>`,
    `<span>${said}</span><span hidden>in the drafts</span>`,
    `<span>${said}</span><span style="position: fixed">in the drafts</span>`,
  ];
  await lines(page, 420, [...whole.flatMap((inside) => [["modeline", inside], ["info", inside]]), ...ending.map((inside) => ["info", inside])]);
  await script(page, "enhanceFooterLines");
  await frames(page);
  const drawn = await paired(page, whole.length);
  for (const [at, { modeline, info }] of drawn.entries()) {
    expect(info.cut, `${whole[at]}: the line is not cut at 420, so this asks nothing`).toBe("true");
    expect(info.at, `${whole[at]}: a cut info line squeezes a part before its words`).toEqual(modeline.at);
  }
  for (const [at, inside] of ending.entries()) {
    const line = page.locator(`[data-probe="line-${2 * whole.length + at}"]`);
    await expect(line, `${inside}: the line is not cut at 420, so this asks nothing`).toHaveAttribute("data-nd-cut", "true");
    const words = line.locator(".nd-footer-line-content > span").first();
    expect(await ellipsised(words), `${inside}: the words' own part does not end them in an ellipsis`).toBe(true);
  }
});

test("white space round the last part is no words, and the part still gives way", async ({ page }) => {
  // MARKUP WRITTEN BY HAND IS INDENTED. A template or a page of the caller's
  // own puts a line break and an indent before and after each part, and a row
  // lays out white space as nothing, so the last part is still the last thing
  // the line draws. Read as words, that white space after it named no part,
  // and a cut line ended its words with no ellipsis. A comment is no words
  // either.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const said = "Saved the page to disk, with every picture and every page it opened";
  const held = [
    `\n  <span>${said}</span>\n`,
    `\n\t<span>Branch main</span>\n\t<span>${said}</span>\n`,
    `<span>${said}</span>\r\n  <!-- the time goes here -->\f\n`,
  ];
  await lines(page, 360, held.map((inside) => ["info", inside]));
  await script(page, "enhanceFooterLines");
  await frames(page);
  for (const [at, inside] of held.entries()) {
    const name = JSON.stringify(inside);
    const line = page.locator(`[data-probe="line-${at}"]`);
    await expect(line, `${name}: the line is not cut at 360, so this asks nothing`).toHaveAttribute("data-nd-cut", "true");
    const last = line.locator(".nd-footer-line-content > span").last();
    await expect(last, `${name}: the last part is not named as the part that gives way`).toHaveAttribute(
      "data-nd-gives-way",
      "",
    );
    expect(await ellipsised(last), `${name}: the last part does not end its words in an ellipsis`).toBe(true);
  }
});

for (const scale of [1.25, 1.75]) {
  test(`a line is cut exactly where its words end in an ellipsis, at a scale of ${scale}`, async ({ browser }) => {
    // MEASURED WHERE THE WORDS ARE DRAWN, NOT IN WHOLE PIXELS. A box's
    // `scrollWidth` and `clientWidth` are each rounded on their own, and at a
    // scale that is no whole number Chromium ends words in an ellipsis a
    // fraction of a pixel before the two differ. So the line is narrowed a
    // sixteenth of a pixel at a time across the width its words need, and at
    // each width it says it is cut exactly when an ellipsis is drawn.
    const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await open(page);
    const words = "Close the page and every page it opened, then open the help.";
    await lines(page, 900, [["info", words], ["info", `<span>${words}</span>`]]);
    await script(page, "enhanceFooterLines");
    for (const at of [0, 1]) {
      const line = page.locator(`[data-probe="line-${at}"]`);
      const content = line.locator(".nd-footer-line-content");
      await line.scrollIntoViewIfNeeded();
      // The width the words need, and the footer's width that gives it them.
      const fit = await content.evaluate((one) => {
        const range = document.createRange();
        range.selectNodeContents(one);
        const style = getComputedStyle(one);
        const box = one.getBoundingClientRect();
        const inner = box.width - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
        const footer = one.closest(".nd-footer").getBoundingClientRect().width;
        return footer - inner + range.getBoundingClientRect().width;
      });
      const seen = { cut: 0, whole: 0 };
      for (let step = -8; step <= 8; step += 1) {
        await page.evaluate((inline) => {
          document.querySelector('[data-probe="footer"]').style.inlineSize = `${inline}px`;
        }, fit + step / 16);
        await frames(page);
        const cut = (await line.getAttribute("data-nd-cut")) === "true";
        const ended = await ellipsised(content);
        seen[cut ? "cut" : "whole"] += 1;
        expect(cut, `line ${at}, ${step}/16 of a pixel from fitting: cut is not where the ellipsis is`).toBe(ended);
      }
      expect(seen.cut, `line ${at}: the walk never reached a cut, so it asks nothing`).toBeGreaterThan(0);
      expect(seen.whole, `line ${at}: the walk never reached a fit, so it asks nothing`).toBeGreaterThan(0);
    }
    await context.close();
  });
}

test("a line is cut as at its own size under a zoom or a scale() round the footer, and keeps its answer at none", async ({
  page,
}) => {
  // MEASURED IN ONE SPACE. A rectangle is where a box is drawn, scaled by a
  // zoom or a `scale()` around the footer, and a border or a padding is a
  // length in the box's own pixels. Held to edges a padding's own length in
  // from where its box is drawn, the words of a line that fits stood past them
  // under a zoom under 1 or in a panel that opens from 90%, and the line said
  // it was cut and showed its control with nothing more to show, and went on
  // saying so once the panel stood at its size: a transform changes no size,
  // so nothing measures again. Under a zoom over 1, words that reach into the
  // end padding, cut at the line's own size, were not. So each line is read
  // in a holder at each zoom and scale, and says what it says with none: as
  // the system draws it, and again padded on a page whose widths leave the
  // padding out, where the width the layout gives the line is not the width
  // of the box it draws. A line under `scale(0)` is drawn nowhere and can be
  // read nowhere, so what it says stays what it said, through a change and
  // after the scale ends.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const kbd = await page.locator(".nd-kbd").first().evaluate((one) => one.outerHTML);
  const reach = "Close the page and every page it opened, then open the help.";
  const held = ["Closes the focused page.", `<span>Press</span>${kbd}`, reach, `${reach} `.repeat(30)];
  await lines(page, 1000, held.map((inside) => ["info", inside]));
  // The footer's width that leaves the third line's words a pixel past its
  // content edge, inside its end padding.
  const width = await page.locator('[data-probe="line-2"] .nd-footer-line-content').evaluate((one) => {
    const range = document.createRange();
    range.selectNodeContents(one);
    const style = getComputedStyle(one);
    const padding = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
    const inner = one.getBoundingClientRect().width - padding;
    const footer = one.closest(".nd-footer").getBoundingClientRect().width;
    return footer - inner + range.getBoundingClientRect().width - 1;
  });
  await page.evaluate((inline) => {
    const footer = document.querySelector('[data-probe="footer"]');
    footer.style.inlineSize = `${inline}px`;
    const holder = document.createElement("div");
    holder.dataset.probe = "holder";
    footer.before(holder);
    holder.append(footer);
  }, width);
  const read = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-probe="footer"] > .nd-footer-line')].map((line) =>
        line.getAttribute("data-nd-cut"),
      ),
    );
  const under = async (rule) => {
    await script(page, "releaseFooterLines");
    await page.evaluate((css) => {
      document.querySelector('[data-probe="holder"]').style.cssText = css;
    }, rule);
    await script(page, "enhanceFooterLines");
    await frames(page);
    return read();
  };
  for (const padded of [false, true]) {
    await page.evaluate((on) => {
      for (const line of document.querySelectorAll('[data-probe="footer"] > .nd-footer-line')) {
        line.style.cssText = on ? "box-sizing: content-box; padding-inline: var(--noctua-space-8)" : "";
      }
    }, padded);
    const drawn = padded ? "padded, its width without the padding" : "as the system draws it";
    const own = await under("");
    expect(own, `${drawn}: at its own size a line that fits is cut, or one that does not fit is not`).toEqual([
      null,
      null,
      "true",
      "true",
    ]);
    for (const rule of ["zoom: 0.75", "zoom: 1.5", "transform: scale(0.9)", "transform: scale(0.5)"]) {
      expect(await under(rule), `${drawn}: under ${rule}, a line is not cut as at its own size`).toEqual(own);
      await page.evaluate(() => {
        document.querySelector('[data-probe="holder"]').style.cssText = "";
      });
      await frames(page);
      expect(await read(), `${drawn}: once ${rule} ends, a line is not cut as at its own size`).toEqual(own);
    }
  }

  // Drawn at no size, the lines change and are not read.
  const own = await under("");
  await page.evaluate(() => {
    document.querySelector('[data-probe="holder"]').style.transform = "scale(0)";
    for (const content of document.querySelectorAll('[data-probe="footer"] .nd-footer-line-content')) {
      content.setAttribute("style", "--probe: 1");
    }
  });
  await frames(page);
  expect(await read(), "a line drawn at no size changed its answer").toEqual(own);
  await page.evaluate(() => {
    document.querySelector('[data-probe="holder"]').style.transform = "";
  });
  await frames(page);
  expect(await read(), "once the scale ends, a line drawn at no size changed its answer").toEqual(own);
});

test("words cut by a box of the caller's own inside the line cut the line", async ({ page }) => {
  // A CALLER THAT CUTS ITS OWN WORDS HAS CUT THE LINE. Nothing reaches past
  // the line's end, and the words inside the caller's box still do not all
  // show. The same box holding words that fit is no cut.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const box = (words) =>
    `<span style="display: inline-block; max-inline-size: var(--noctua-space-32); overflow: hidden; vertical-align: middle">${words}</span><span>end</span>`;
  await lines(page, 900, [
    ["info", box("The caller cuts these words in a box of its own")],
    ["info", box("Fits")],
  ]);
  await script(page, "enhanceFooterLines");
  const reach = await page.locator('[data-probe="line-0"] .nd-footer-line-content').evaluate((one) => {
    const last = one.lastElementChild.getBoundingClientRect();
    return one.getBoundingClientRect().right - last.right;
  });
  expect(reach, "the line itself is cut, so this asks nothing about the caller's box").toBeGreaterThan(0);
  await expect(page.locator('[data-probe="line-0"]'), "words the caller's box cuts are not counted").toHaveAttribute(
    "data-nd-cut",
    "true",
  );
  await expect(page.locator('[data-probe="line-1"]')).not.toHaveAttribute("data-nd-cut");
});

test("a name kept for a screen reader alone is no cut, in what a line holds or in its notice", async ({ page }) => {
  // OUT OF THE FLOW IS OUT OF THE LINE. A name a screen reader reads and no
  // one sees is a box a pixel square, out of the flow, whose words reach past
  // it by design and are never drawn. Walked into, it would mark a line that
  // fits as cut, and its control would show with nothing more to show.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  const hidden = '<span class="nd-visually-hidden">Saved to the drafts, which are kept for a week</span>';
  const held = [`Saved. ${hidden}`, `<span>Branch main</span>${hidden}`, `<span>Branch main</span><span>Saved. ${hidden}</span>`];
  await lines(page, 900, [...held, ""].map((inside) => ["info", inside]));
  await noticed(page, held.length, glyph, `Saved. ${hidden}`);
  await script(page, "enhanceFooterLines");
  await frames(page);
  const reach = await page.locator('[data-probe="footer"] .nd-visually-hidden').evaluateAll((all) =>
    all.map((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      return range.getBoundingClientRect().width - one.getBoundingClientRect().width;
    }),
  );
  expect(reach.length, "no name is kept for a screen reader, so this asks nothing").toBe(held.length + 1);
  for (const over of reach) {
    expect(over, "the hidden name's words do not reach past its box, so this asks nothing").toBeGreaterThan(1);
  }
  for (let at = 0; at <= held.length; at += 1) {
    const name = at < held.length ? held[at] : "the notice";
    await expect(page.locator(`[data-probe="line-${at}"]`), `${name}: a hidden name is counted as a cut`).not.toHaveAttribute(
      "data-nd-cut",
    );
  }
});

test("a part drawn against the window, an open hint over a control in the line, is no cut", async ({ page }) => {
  // OUT OF THE FLOW AGAINST THE WINDOW TOO. A `Tooltip`'s bubble, as a
  // `Popover` and a `Menu`, is `position: fixed`, hung by `anchor.js` above or
  // below its control and as wide as its words, and a line holds it while it
  // is open. Walked into, its words stood outside the line, and a line that
  // fits said it was cut and showed its control with nothing more to show.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const button = await page.locator(".nd-footer-line-content > .nd-button").first().evaluate((one) => one.outerHTML);
  const hint = (kind) =>
    `<span>Branch main</span><span class="nd-tooltip" data-nd-tooltip="probe-${kind}" data-nd-placement="start" data-nd-delay="none">` +
    `${button}<span class="nd-tooltip-bubble" id="nd-tooltip-probe-${kind}" role="tooltip" hidden>` +
    "Opens the sidebar, where every page this window holds is listed</span></span>";
  const kinds = ["modeline", "info"];
  await lines(page, 600, kinds.map((kind) => [kind, hint(kind)]));
  await script(page, "enhanceFooterLines");
  await page.evaluate(async () => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    const { enhanceTooltips } = await import(new URL("tooltip.js", tag.src).href);
    enhanceTooltips(document.querySelector('[data-probe="footer"]'));
  });
  for (const [at, kind] of kinds.entries()) {
    const line = page.locator(`[data-probe="line-${at}"]`);
    await line.locator(".nd-button").focus();
    await expect(line.locator(".nd-tooltip-bubble"), `${kind}: the hint does not open, so this asks nothing`).toBeVisible();
    await frames(page);
    const outside = await line.evaluate((root) => {
      const range = document.createRange();
      range.selectNodeContents(root.querySelector(".nd-tooltip-bubble"));
      const words = range.getBoundingClientRect();
      const box = root.getBoundingClientRect();
      return words.bottom <= box.top || words.top >= box.bottom || words.left < box.left || words.right > box.right;
    });
    expect(outside, `${kind}: the hint's words are drawn inside the line, so this asks nothing`).toBe(true);
    await expect(line, `${kind}: a part drawn against the window is counted as a cut`).not.toHaveAttribute("data-nd-cut");
  }
});

test("a part with no box of its own is walked through, and is no edge", async ({ page }) => {
  // A PART LAID OUT AS `display: contents` DRAWS NO BOX: what it holds is laid
  // out where it stands, and its own rectangle is nothing, at the page's
  // corner. A caller's wrapper is often one. Read as a box, as the last child
  // that gives way or as a box inside one that cuts, its edges stood at that
  // corner, and a line that fits said it was cut and showed its control with
  // nothing more to show. So it is walked through, at any depth, and what it
  // holds is held to the edges around it: the same parts on a line too narrow
  // for them still cut it.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const held = [
    '<span>Saved</span><span style="display: contents"><span>12:04</span></span>',
    '<span>Saved</span><span style="display: contents">12:04</span>',
    '<span>Saved</span><span><span style="display: contents; overflow: hidden">12:04</span></span>',
  ];
  await lines(page, 900, held.map((inside) => ["info", inside]));
  await script(page, "enhanceFooterLines");
  await frames(page);
  for (const [at, inside] of held.entries()) {
    await expect(page.locator(`[data-probe="line-${at}"]`), `${inside}: a line that fits says it is cut`).not.toHaveAttribute(
      "data-nd-cut",
    );
  }
  await page.evaluate(() => {
    document.querySelector('[data-probe="footer"]').style.inlineSize = "var(--noctua-space-16)";
  });
  await frames(page);
  for (const [at, inside] of held.entries()) {
    const line = page.locator(`[data-probe="line-${at}"]`);
    const over = await line.locator(".nd-footer-line-content").evaluate((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      return range.getBoundingClientRect().right - one.getBoundingClientRect().right;
    });
    expect(over, `${inside}: the narrow line holds it all, so this asks nothing`).toBeGreaterThan(1);
    await expect(line, `${inside}: what the part holds is not walked into`).toHaveAttribute("data-nd-cut", "true");
  }
});

test("a second line of words is a cut, and a control a pixel taller than the line is not", async ({ page }) => {
  // DOWN AS WELL AS ACROSS. Words that wrap under the first line in a box of
  // the caller's own are cut at the line's foot. A control is a box, and a box
  // counts across the line only: a small `Button` that is taller than the line
  // by its border, above and below, hides nothing.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const button = await page
    .locator('.nd-footer-line[data-nd-kind="modeline"] .nd-button[data-nd-size="small"]')
    .first()
    .evaluate((one) => one.outerHTML);
  await lines(page, 900, [
    ["info", '<div style="white-space: normal; inline-size: var(--noctua-space-48)">Two lines of words that the line has no room for</div>'],
    ["info", `<span>Short</span>${button}`],
  ]);
  const border = "2px"; // allow-literal: a small Button's border, one pixel above the line and one below it
  await page
    .locator('[data-probe="line-1"] .nd-button')
    .evaluate((one, over) => one.style.setProperty("block-size", `calc(var(--noctua-shell-line) + ${over})`), border);
  await script(page, "enhanceFooterLines");
  const taller = await page.locator('[data-probe="line-1"]').evaluate((one) => {
    const content = one.querySelector(".nd-footer-line-content").getBoundingClientRect();
    const control = one.querySelector(".nd-button").getBoundingClientRect();
    return control.height - content.height;
  });
  expect(taller, "the control is no taller than the line, so this asks nothing").toBeGreaterThan(1);
  await expect(page.locator('[data-probe="line-0"]'), "a second line of words is not counted").toHaveAttribute(
    "data-nd-cut",
    "true",
  );
  await expect(page.locator('[data-probe="line-1"]'), "a control's border is counted as a cut").not.toHaveAttribute(
    "data-nd-cut",
  );
});

test("words that stand above the top of a line, or of a box that cuts in it, cut the line", async ({ page }) => {
  // UP AS WELL AS DOWN. A page that aligns the row to its end stands a part
  // taller than the line on the line's foot, and the words run out past its
  // top and reach nothing below. A box of the caller's own that cuts down,
  // and stands its words on its foot, cuts their tops the same way. The same
  // parts no taller than the line are no cut.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const tall = "font-size: calc(var(--noctua-shell-line) * 1.5)";
  const own = "display: inline-flex; align-items: flex-end; block-size: var(--noctua-space-4); overflow: hidden; line-height: 4";
  const held = [
    ["a part taller than the line", `<span>Saved</span><span style="${tall}">12:04</span>`],
    ["a box that cuts down", `<span>Saved</span><span style="${own}">12:04</span>`],
    ["parts that fit", "<span>Saved</span><span>12:04</span>"],
  ];
  await lines(page, 900, held.map(([, inside]) => ["info", inside]));
  await page.evaluate(() => {
    const sheet = document.createElement("style");
    sheet.textContent = '[data-probe="footer"] .nd-footer-line-content { align-items: flex-end }';
    document.head.append(sheet);
  });
  await script(page, "enhanceFooterLines");
  await frames(page);
  for (const [at, [name]] of held.entries()) {
    const line = page.locator(`[data-probe="line-${at}"]`);
    // Where the last part's words run against the box that cuts them: the
    // part's own where it cuts, and the line's elsewhere.
    const reach = await line.evaluate((one) => {
      const part = one.querySelector(".nd-footer-line-content").lastElementChild;
      const cuts = getComputedStyle(part).overflowY === "hidden";
      const edge = (cuts ? part : part.parentElement).getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(part);
      const words = range.getBoundingClientRect();
      return { above: edge.top - words.top, below: words.bottom - edge.bottom };
    });
    expect(reach.below, `${name}: the words run past the foot, so this asks nothing`).toBeLessThanOrEqual(0);
    if (at < 2) {
      expect(reach.above, `${name}: the words stand inside the top, so this asks nothing`).toBeGreaterThan(1);
      await expect(line, `${name}: words above the top are not counted`).toHaveAttribute("data-nd-cut", "true");
    } else {
      expect(reach.above, `${name}: the words stand above the top, so this asks nothing`).toBeLessThanOrEqual(0);
      await expect(line, `${name}: a line that fits says it is cut`).not.toHaveAttribute("data-nd-cut");
    }
  }
});

test("a line set right to left is cut where its words run past its left edge", async ({ page }) => {
  // AT THE START AS WELL AS THE END. A line set right to left lays out what it
  // holds from its right edge, so words that do not fit run out past its left
  // one and reach nothing past the right. Words alone, a last part that gives
  // way and a notice each cut the line there: the line says so, its control
  // shows with nothing on the line, and the words end in an ellipsis. The same
  // parts on a line that holds them are no cut.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  const toggle = await whole(page).locator(".nd-footer-line-toggle").first().evaluate((one) => one.outerHTML);
  const words = "Close the page and every page it opened, then open the help for the page the focus is on.";
  const kinds = ["words alone", "a last part", "a notice"];
  const held = [words, `<span>Saved</span><span>${words}</span>`, "Saved."];
  const fits = ["Saved.", "<span>Saved</span><span>12:04</span>", "Saved."];
  await lines(page, 400, [...held, ...fits].map((inside) => ["info", inside]));
  await noticed(page, 2, glyph, words);
  await noticed(page, 5, glyph, "Saved.");
  await page.evaluate((control) => {
    const footer = document.querySelector('[data-probe="footer"]');
    footer.dir = "rtl";
    for (const line of footer.querySelectorAll(".nd-footer-line")) line.insertAdjacentHTML("beforeend", control);
  }, toggle);
  await page.locator('[data-probe="footer"]').scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  // Where the words the line shows first run, against the box that shows
  // them, with no script: past its left edge, and short of its right.
  const reach = await page.locator('[data-probe="footer"] .nd-footer-line').evaluateAll((all) =>
    all.map((line) => {
      const shown = line.querySelector(".nd-footer-line-said") ?? line.querySelector(".nd-footer-line-content");
      const range = document.createRange();
      range.selectNodeContents(shown);
      const at = range.getBoundingClientRect();
      const edge = shown.closest(".nd-footer-line > *").getBoundingClientRect();
      return { left: edge.left - at.left, right: at.right - edge.right };
    }),
  );
  for (const [at, kind] of kinds.entries()) {
    expect(reach[at].left, `${kind}: the words fit, so this asks nothing`).toBeGreaterThan(1);
    expect(reach[at].right, `${kind}: the words run past the right edge, so this asks nothing`).toBeLessThanOrEqual(0);
  }
  await script(page, "enhanceFooterLines");
  await frames(page);
  for (const [at, kind] of [...kinds, ...kinds].entries()) {
    const line = page.locator(`[data-probe="line-${at}"]`);
    const control = line.locator(".nd-footer-line-toggle");
    if (at < kinds.length) {
      await expect(line, `${kind}: words past the left edge are not counted`).toHaveAttribute("data-nd-cut", "true");
      await expect(control, `${kind}: the cut line hides the way to the rest`).toHaveCSS("opacity", "1");
      const shown = line.locator(at === 2 ? ".nd-footer-line-said" : ".nd-footer-line-content");
      expect(await ellipsised(shown), `${kind}: the cut words end in no ellipsis`).toBe(true);
    } else {
      await expect(line, `${kind}: a line set right to left that fits says it is cut`).not.toHaveAttribute("data-nd-cut");
      await expect(control, `${kind}: the control shows on a line with nothing more`).toHaveCSS("opacity", "0");
    }
  }
});

/**
 * When a line is enhanced, against the face its words are drawn in: before
 * the face starts loading, as a page draws a line and then names a face for
 * it; and while it loads, as a page that draws as it opens does, its faces
 * still coming, where the face started loading before the line could hear it.
 */
const ENHANCED = ["before the face starts loading", "while the face loads"];

// The page is told a face has loaded as each engine tells it (`faces.js`).
for (const [told, engine] of Object.entries(TOLD)) {
  for (const when of ENHANCED) {
    test(`a face that arrives late is measured again, enhanced ${when}, ${told}`, async ({ page }) => {
      // THE SAME WORDS AT ANOTHER WIDTH, and no box changes size for it: the
      // line is as wide as its footer whatever face it is drawn in. The face
      // is held back until the line has been measured in the one before it.
      if (engine) await page.addInitScript(engine);
      await page.setViewportSize({ width: 1280, height: 900 });
      const face = readFileSync("docs-site/dist/assets/fonts/NoctuaIosevka-Regular.woff2");
      let arrive;
      const held = new Promise((done) => {
        arrive = done;
      });
      await page.route("**/nd-probe-late.woff2", async (route) => {
        await held;
        await route.fulfill({ body: face, contentType: "font/woff2" });
      });
      await open(page);
      await lines(page, 600, [["info", "Close the page and every page it opened."]]);
      await script(page, "enhanceFooterLines");
      const line = page.locator('[data-probe="line-0"]');
      await expect(line, "the words do not fit before the face arrives, so this asks nothing").not.toHaveAttribute(
        "data-nd-cut",
      );
      // Every line on the page released before the face starts loading, so
      // none hears it start: one held would measure them all once it came.
      if (when === "while the face loads") {
        await page.evaluate(async () => {
          const tag = document.querySelector('script[type="module"][src*="shell.js"]');
          const { releaseFooterLines } = await import(new URL("footer-line.js", tag.src).href);
          releaseFooterLines(document);
        });
        await expect(page.locator("[data-nd-enhanced='footer-line']"), "a line is still enhanced").toHaveCount(0);
      }
      await page.evaluate(() => {
        const sheet = document.createElement("style");
        sheet.textContent =
          '@font-face { font-family: "NdProbeLate"; src: url("/nd-probe-late.woff2") format("woff2"); ' + // allow-literal: a face the test holds back, which no token names
          "font-display: block; size-adjust: 300%; }\n" +
          '[data-probe="line-0"] .nd-footer-line-content { font-family: "NdProbeLate", sans-serif; }'; // allow-literal: the face held back, then the fallback
        document.head.append(sheet);
      });
      await frames(page);
      expect(await page.evaluate(() => document.fonts.status), "the face is not loading, so this asks nothing").toBe(
        "loading",
      );
      if (when === "while the face loads") {
        await script(page, "enhanceFooterLines");
        await frames(page);
        await expect(line, "the line was not enhanced again, so this asks nothing").toHaveAttribute(
          "data-nd-enhanced",
          "footer-line",
        );
        expect(await page.evaluate(() => document.fonts.status), "the face loaded before the line was enhanced").toBe(
          "loading",
        );
      }
      await expect(line, "the line was cut before the face arrived").not.toHaveAttribute("data-nd-cut");
      arrive();
      await page.evaluate(() => document.fonts.ready);
      await expect(line, "a face that arrived late is not measured").toHaveAttribute("data-nd-cut", "true");
      // AND IT SAYS WHAT A LINE ENHANCED IN THAT FACE SAYS: released and
      // enhanced again, it is cut as it was.
      await script(page, "releaseFooterLines");
      await expect(line, "the line was not released, so this asks nothing").not.toHaveAttribute("data-nd-cut");
      await script(page, "enhanceFooterLines");
      await expect(line, "a line enhanced in the face that arrived is not cut").toHaveAttribute("data-nd-cut", "true");
    });
  }
}

/** 0.4.2's `dist/footer-line.js`, copied byte for byte from the release. */
const SCRIPT_042 = readFileSync(new URL("./footer-line-0.4.2.js", import.meta.url), "utf8");

for (const [told, engine] of Object.entries(TOLD)) {
  for (const locale of OFFERED) {
    test(`${locale}: with no face arriving late, every line is measured as 0.4.2's script measured it, ${told}`, async ({
      browser,
    }) => {
      // THE SCRIPT CHANGED HOW IT HEARS A FACE, AND NOTHING ELSE. Every line on
      // the page is driven by this script on one side and by 0.4.2's on the
      // other, each page in its own context: drawn again with every face
      // loaded, as a face no line draws loads, in footers 320 pixels wide,
      // with longer words, each kind turned, each line expanded or collapsed,
      // at the page's width again, and drawn again. Every box of every part,
      // and every attribute either script writes, the same.
      test.setTimeout(120_000);
      const drive = async (script) => {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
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
        if (script) {
          await page.route(
            (at) => at.pathname === "/assets/footer-line.js",
            (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: script }),
          );
        }
        await open(page, locale);
        await page.evaluate(() => document.fonts.ready);
        const readings = await page.evaluate(async () => {
          const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const tag = document.querySelector('script[type="module"][src*="shell.js"]');
          const { enhanceFooterLines, releaseFooterLines } = await import(new URL("footer-line.js", tag.src).href);
          const footers = [...document.querySelectorAll(".nd-footer")];
          const all = [...document.querySelectorAll(".nd-footer-line")];
          const read = () =>
            all.flatMap((line, at) => {
              const corner = line.getBoundingClientRect();
              return [line, ...line.querySelectorAll("*")].map((part) => {
                const box = part.getBoundingClientRect();
                return [
                  `${at} ${part.localName}.${part.className}`,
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
            releaseFooterLines(document);
            enhanceFooterLines(document);
          });
          await step("as a face no line draws loads", async () => {
            const face = new FontFace("NdProbeUnused", 'url("/assets/fonts/NoctuaIosevka-Regular.woff2")'); // allow-literal: a face the test loads, which no line draws
            document.fonts.add(face);
            await face.load();
          });
          await step("in footers 320 pixels wide", () => {
            for (const footer of footers) footer.style.inlineSize = "320px"; // allow-literal: a narrow window's footer, which no token names
          });
          await step("with longer words", () => {
            for (const line of all) {
              const content = line.querySelector(".nd-footer-line-content");
              const words = [...(content?.childNodes ?? [])].find((one) => one.nodeType === Node.TEXT_NODE && one.data.trim());
              if (words) words.data = `${words.data} and every page it opened`;
            }
          });
          await step("each kind turned", () => {
            for (const line of all) {
              const kind = line.getAttribute("data-nd-kind");
              if (kind === "info") line.setAttribute("data-nd-kind", "modeline");
              else if (kind === "modeline") line.setAttribute("data-nd-kind", "info");
            }
          });
          await step("each line expanded or collapsed", () => {
            for (const line of all) {
              if (line.hasAttribute("data-nd-expanded")) line.removeAttribute("data-nd-expanded");
              else line.setAttribute("data-nd-expanded", "true");
            }
          });
          await step("at the page's width again", () => {
            for (const footer of footers) footer.style.removeProperty("inline-size");
          });
          await step("drawn again", () => {
            releaseFooterLines(document);
            enhanceFooterLines(document);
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
        if (lines.length !== then.readings[step].length) differences.push(`${step}: ${lines.length} parts, 0.4.2 ${then.readings[step].length}`);
        if (lines.length < 200) differences.push(`${step}: only ${lines.length} parts read`);
      }
      // A line is cut in a footer 320 pixels wide, so a drive that cut none
      // asked nothing of the measure.
      const cut = now.readings["in footers 320 pixels wide"].filter((line) => line.includes("data-nd-cut=true")).length;
      if (cut < 5) differences.push(`only ${cut} lines cut at 320`);
      expect(differences.slice(0, 12)).toEqual([]);
    });
  }
}

test("a line taken off the page is let go", async ({ page }) => {
  // A ROUTER DROPS A PAGE WITHOUT RELEASING IT FIRST. The line is released as
  // `releaseFooterLines` would release it, and nothing here keeps it alive:
  // once its caller lets go of it, the engine takes it back.
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  await lines(page, 300, [["info", "Close the page and every page it opened, then open the help."]]);
  await script(page, "enhanceFooterLines");
  const line = page.locator('[data-probe="line-0"]');
  await expect(line).toHaveAttribute("data-nd-cut", "true");
  const left = await page.evaluate(async () => {
    const one = document.querySelector('[data-probe="line-0"]');
    window.ndProbeGone = new WeakRef(one);
    document.querySelector('[data-probe="footer"]').remove();
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return { cut: one.getAttribute("data-nd-cut"), enhanced: one.getAttribute("data-nd-enhanced") };
  });
  expect(left, "a line off the page is still held and measured").toEqual({ cut: null, enhanced: null });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("HeapProfiler.collectGarbage");
  await frames(page);
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.detach();
  expect(await page.evaluate(() => window.ndProbeGone.deref() === undefined), "a dropped line is kept alive").toBe(
    true,
  );
});

test("a prompt line's notice is measured, and what it holds is not", async ({ page }) => {
  // A PROMPT LINE GROWS TO HOLD WHAT IS TYPED, so what it holds is never cut.
  // Its notice is one line, and ends in an ellipsis on a line of any kind.
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const line = whole(page).locator('.nd-footer-line[data-nd-kind="prompt"]');
  await line.scrollIntoViewIfNeeded();
  await expect(line).not.toHaveAttribute("data-nd-cut");
  await line.evaluate((one) => {
    const notice = document.createElement("div");
    notice.className = "nd-footer-line-notice";
    const said = document.createElement("span");
    said.className = "nd-footer-line-said";
    said.textContent = "The setting was saved, and every page that shows it was opened again with the new value.";
    notice.append(said);
    one.prepend(notice);
    one.setAttribute("data-nd-notice", "true");
  });
  await expect(line, "a prompt line's cut notice is not measured").toHaveAttribute("data-nd-cut", "true");
  expect(await ellipsised(line.locator(".nd-footer-line-said")), "the cut notice ends in no ellipsis").toBe(true);
});

test("the focus on something past the cut does not scroll the line sideways", async ({ page }) => {
  // A BOX THAT CUTS WITH `hidden` IS ONE A FOCUS SCROLLS, and it stays
  // scrolled after the focus leaves, with the start of the line out of sight
  // and nothing to say so. The line cuts with `clip`, which nothing scrolls.
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  await lines(page, 300, [
    ["info", '<span>Close the page and every page it opened, then <a href="#help">open the help</a></span>'],
  ]);
  await script(page, "enhanceFooterLines");
  const line = page.locator('[data-probe="line-0"]');
  await expect(line).toHaveAttribute("data-nd-cut", "true");
  await line.locator("a").focus();
  const scrolled = await line.evaluate((one) =>
    [one, ...one.querySelectorAll("*")].reduce((sum, box) => sum + box.scrollLeft, 0),
  );
  expect(scrolled, "the focus scrolled the line sideways").toBe(0);
});

test("on a screen with no pointer that hovers, the control always shows", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  await open(page);
  expect(await page.evaluate(() => matchMedia("(hover: hover)").matches), "this context still hovers").toBe(false);
  const control = page.locator('[data-nd-action="example-footer-expand"]');
  await control.scrollIntoViewIfNeeded();
  expect(await drawn(page, control), "nothing would ever show the control on a touch screen").toBe(true);
  await context.close();
});

test("a folded footer is a strip, and a pointer, the focus and `shown` each open it", async ({ page }) => {
  await open(page);
  const line = await token(page, "--noctua-shell-line");
  // The one with a control in it, which is the example and not the picture of
  // the value under "Every variant".
  const folded = page.locator('.nd-footer[data-nd-visibility="auto"]:not([data-nd-shown="true"]):has(.nd-button)');
  await folded.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);

  const strip = await box(folded);
  expect(strip.height, "a folded footer is not folded").toBeLessThan(line / 2);
  expect(strip.height, "a folded footer leaves nothing to point at").toBeGreaterThan(0);

  // IT OPENS IN THE FLOW. What holds it grows by what the footer grew, so the
  // footer took its height and lies over nothing.
  const holder = () => folded.evaluate((one) => one.parentElement.getBoundingClientRect().height);
  const before = await holder();
  await page.mouse.move(strip.left + strip.width / 2, strip.top + strip.height / 2);
  const opened = await box(folded);
  expect(opened.height, "a pointer on the strip does not open it").toBeCloseTo(3 * line, 1);
  expect((await holder()) - before, "the footer opened over the page").toBeCloseTo(opened.height - strip.height, 1);

  await page.mouse.move(0, 0);
  expect((await box(folded)).height, "it stays open with nothing on it").toBeCloseTo(strip.height, 1);

  // THE KEYBOARD REACHES IT FOLDED, and reaching it opens it: nothing that
  // holds the focus is ever cut away.
  await folded.locator(".nd-button").first().focus();
  expect((await box(folded)).height, "the focus inside does not open it").toBeCloseTo(3 * line, 1);
  await page.evaluate(() => document.activeElement.blur());
  expect((await box(folded)).height).toBeCloseTo(strip.height, 1);

  const shown = page.locator('.nd-footer[data-nd-visibility="auto"][data-nd-shown="true"]:has(.nd-button)');
  expect((await box(shown)).height, "`shown` does not open a folded footer").toBeCloseTo(3 * line, 1);
});

test("a ring in a footer is drawn inside the control it is on", async ({ page }) => {
  await open(page);
  const footer = whole(page);
  const control = footer.locator('.nd-footer-line[data-nd-kind="modeline"] .nd-button').first();
  await control.scrollIntoViewIfNeeded();
  const at = await control.boundingBox();
  const clip = { x: at.x - 4, y: at.y - 4, width: at.width + 8, height: at.height + 8 };
  const rest = await page.screenshot({ clip });
  // By the keyboard, so the ring is one `:focus-visible` draws.
  await page.keyboard.press("Tab");
  await control.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
  const ringed = await page.screenshot({ clip });
  // Every pixel that changed is inside the control's own box: four in from
  // each side of the clip is where the box starts.
  const strays = await page.evaluate(
    async ([a, b, width, height]) => {
      const read = async (data) => {
        const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
        const bitmap = await createImageBitmap(blob);
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        return { data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data, width: bitmap.width };
      };
      const one = await read(a);
      const two = await read(b);
      let changed = 0;
      let outside = 0;
      for (let i = 0; i < one.data.length; i += 4) {
        if (one.data[i] === two.data[i] && one.data[i + 1] === two.data[i + 1] && one.data[i + 2] === two.data[i + 2]) {
          continue;
        }
        changed += 1;
        const dot = i / 4;
        const x = dot % one.width;
        const y = (dot - x) / one.width;
        if (x < 3 || y < 3 || x > width + 4 || y > height + 4) outside += 1;
      }
      return { changed, outside };
    },
    [rest.toString("base64"), ringed.toString("base64"), at.width, at.height],
  );
  expect(strays.changed, "the focused control draws no ring at all").toBeGreaterThan(0);
  expect(strays.outside, "the ring is drawn outside its control, where the next line paints over it").toBe(0);
});

test("on this site the control that expands a line expands it, and says so", async ({ page }) => {
  // THE PAGE PLAYS THE CALLER. A line's one script only measures, and its
  // caller turns `expanded`, so `shell.js` writes what a caller rendering the
  // line again would write. An example whose control does nothing when it is
  // pressed is a page that offers what it does not deliver. Narrow, so the
  // line has more in it than one line holds.
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const line = whole(page).locator('.nd-footer-line[data-nd-kind="info"]');
  const control = line.locator(".nd-footer-line-toggle");
  const glyph = control.locator(".nd-icon-glyph");
  const height = async () => (await line.boundingBox()).height;
  await line.scrollIntoViewIfNeeded();
  await expect(control).toHaveAttribute("aria-expanded", "false");
  const label = await control.getAttribute("aria-label");
  const short = await height();
  const turned = () => glyph.evaluate((el) => getComputedStyle(el).transform);
  const flat = await turned();

  await control.click();
  await expect(line).toHaveAttribute("data-nd-expanded", "true");
  await expect(control).toHaveAttribute("aria-expanded", "true");
  const other = await control.getAttribute("aria-label");
  expect(other, "the control kept the name for what it has done").not.toBe(label);
  // THE GLYPH POINTS THE WAY THE LINE WILL GO, turned from the attribute.
  expect(await turned(), "the glyph still points the way the line grew").not.toBe(flat);
  expect(await height(), "the line did not grow").toBeGreaterThan(short);

  await control.click();
  await expect(line).not.toHaveAttribute("data-nd-expanded");
  await expect(control).toHaveAttribute("aria-expanded", "false");
  await expect(control).toHaveAttribute("aria-label", label);
  expect(await turned()).toBe(flat);
  expect(await height()).toBeCloseTo(short, 1);
});

test("in the smallest window a prompt that grows leaves the work its room", async ({ page }) => {
  // THE INTERFACE'S SMALLEST WINDOW (`NOCTUA.md §12.19`). Eight lines of
  // prompt are most of a window 240 pixels tall, and a footer that tall took
  // the whole of it: the prompt stops at a share of the window as well as at
  // its count of lines, and scrolls past it.
  await page.setViewportSize({ width: 320, height: 240 });
  await open(page);
  const footer = whole(page);
  const text = footer.locator(".nd-prompt-input");
  await text.focus();
  for (let lines = 0; lines < 9; lines += 1) {
    await page.keyboard.type("x");
    await page.keyboard.press("Shift+Enter");
  }
  const share = await token(page, "--noctua-shell-prompt-share");
  expect(share, "the page declares no share of the window for a prompt").toBeGreaterThan(0);
  const facts = await footer.evaluate((root) => {
    const prompt = root.querySelector(".nd-prompt-input");
    return {
      footer: root.getBoundingClientRect().height,
      prompt: prompt.getBoundingClientRect().height,
      hidden: prompt.scrollHeight - prompt.clientHeight,
    };
  });
  expect(facts.prompt, "the prompt grew past its share of the window").toBeLessThanOrEqual(share + 0.5);
  expect(facts.hidden, "the prompt stopped growing and does not scroll").toBeGreaterThan(0);
  expect(facts.footer, "the footer is as tall as the window").toBeLessThan(240 - share);
});

/**
 * How a screen reader is told of what `selector` holds: the politeness of the
 * nearest live region around it in Chrome's own accessibility tree, or `none`.
 *
 * READ FROM THE TREE, NOT FROM THE ATTRIBUTES. A role that implies a region,
 * an `aria-live` that undoes it and a region that is hidden all reach this as
 * the engine resolved them. A text node carries no property of its own, so
 * the walk goes up to the first node that does.
 */
async function politeness(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  expect(nodeId, `nothing on the page is ${selector}`).toBeGreaterThan(0);
  const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: true });
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  // The node asked about is the one whose DOM node is the element, and its
  // ancestors are the chain of `parentId`s among what came back.
  const { node: described } = await cdp.send("DOM.describeNode", { nodeId });
  let at = nodes.find((node) => node.backendDOMNodeId === described.backendNodeId);
  while (at) {
    const live = at.properties?.find((property) => property.name === "live")?.value?.value;
    if (live && live !== "off") {
      await cdp.detach();
      return live;
    }
    at = byId.get(at.parentId);
  }
  await cdp.detach();
  return "none";
}

test("a hover on the info line is never announced, and a notice is", async ({ page }) => {
  // A HOVER IS NOT A NOTICE (`NOCTUA.md §12.6`). What a pointer or a keyboard
  // is on changes with every movement, and a live region around it would read
  // each one out. The line keeps notices in a part of their own, and that part
  // alone is a polite region.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const line = page.locator('.nd-footer-line:has([data-nd-action="example-footer-notice"])');
  await line.scrollIntoViewIfNeeded();
  await expect(line, "the expanded line shows its notice and what the pointer is on").toHaveAttribute(
    "data-nd-expanded",
    "true",
  );
  await line.evaluate((one) => {
    one.querySelector(".nd-footer-line-said").setAttribute("data-probe", "notice");
    one.querySelector(".nd-footer-line-content .nd-example-run").setAttribute("data-probe", "hover");
  });
  expect(await politeness(page, '[data-probe="notice"]'), "the notice is not announced").toBe("polite");
  expect(await politeness(page, '[data-probe="hover"]'), "what the pointer is on is announced").toBe("none");

  // EVERY LINE ON THE PAGE: whatever a line holds is in no region.
  const holds = await page.locator(".nd-footer-line-content").count();
  expect(holds).toBeGreaterThan(5);
  const loud = await page.evaluate(() =>
    [...document.querySelectorAll(".nd-footer-line-content")].filter(
      (one) =>
        one.closest('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]') ||
        one.querySelector('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]'),
    ).length,
  );
  expect(loud, "a line's content is in a live region").toBe(0);
});

test("a notice the caller writes later is said by the region already on the page", async ({ page }) => {
  // A REGION ADDED WITH ITS FIRST NOTICE IN IT IS SAID BY SOME SCREEN READERS
  // AND NOT BY OTHERS. So a live line keeps its region while it has nothing to
  // say, and a notice is written into it. The caller is played here as one that
  // patches the page: the notice goes, what the pointer is on changes, and a
  // new notice arrives, in the element that was there from the start.
  await open(page);
  await page
    .locator('.nd-footer-line[data-nd-notice="true"]:not(:has(.nd-footer-line-toggle))')
    .first()
    .evaluate((one) => one.setAttribute("data-probe", "line"));
  const line = page.locator('[data-probe="line"]');
  await line.scrollIntoViewIfNeeded();
  await line.evaluate((one) => {
    const region = one.querySelector(".nd-footer-line-notice");
    region.setAttribute("data-probe", "region");
    // No notice: the attribute goes and the region empties, and stays.
    one.removeAttribute("data-nd-notice");
    region.replaceChildren();
  });
  await expect(line.locator(".nd-footer-line-content"), "with no notice the line shows what it holds").toBeVisible();
  expect(await politeness(page, '[data-probe="region"]'), "the empty region left the tree").toBe("polite");
  await line.evaluate((one) => {
    const run = one.querySelector(".nd-footer-line-content .nd-example-run span");
    run.textContent = "Opens the help for the focused page.";
    run.setAttribute("data-probe", "moved");
  });
  expect(await politeness(page, '[data-probe="moved"]'), "a pointer that moved is announced").toBe("none");

  await line.evaluate((one) => {
    const region = one.querySelector('[data-probe="region"]');
    const said = document.createElement("span");
    said.className = "nd-footer-line-said";
    said.textContent = "The page was closed.";
    said.setAttribute("data-probe", "said");
    region.append(said);
    one.setAttribute("data-nd-notice", "true");
  });
  expect(await politeness(page, '[data-probe="said"]'), "the new notice is not announced").toBe("polite");
  await expect(line.locator(".nd-footer-line-content"), "the notice did not take the line").toBeHidden();
});

for (const width of [320, 1280]) {
  test(`a notice keeps the line it wins, and wraps beside its glyph, at ${width}`, async ({ page }) => {
    // ONE LINE, THE NOTICE ALONE. On a line of one line the notice is all the
    // line shows, as tall as a line, and what the pointer is on is put away.
    // Expanded, the notice comes first, its words beside the glyph however
    // many lines they take, and the content under it.
    await page.setViewportSize({ width, height: 900 });
    for (const locale of LOCALES) {
      await open(page, locale);
      const line = await token(page, "--noctua-shell-line");
      const one = page.locator('.nd-footer-line[data-nd-notice="true"]:not([data-nd-expanded])').first();
      await one.scrollIntoViewIfNeeded();
      expect((await box(one)).height, `${locale}: a line with a notice is not one line`).toBeCloseTo(line, 1);
      await expect(one.locator(".nd-footer-line-content")).toBeHidden();

      const grown = page.locator('.nd-footer-line:has([data-nd-action="example-footer-notice"])');
      const parts = await grown.evaluate((root) => {
        const at = (el) => el.getBoundingClientRect();
        const glyph = at(root.querySelector(".nd-footer-line-notice > .nd-icon-glyph"));
        const said = at(root.querySelector(".nd-footer-line-said"));
        const notice = at(root.querySelector(".nd-footer-line-notice"));
        const content = at(root.querySelector(".nd-footer-line-content"));
        return { glyph, said, notice, content, over: root.scrollWidth - root.clientWidth };
      });
      const where = `${locale} at ${width}px`;
      expect(parts.said.left, `${where}: the words went under the glyph`).toBeGreaterThanOrEqual(parts.glyph.right);
      expect(parts.glyph.top, `${where}: the glyph is not beside the words`).toBeLessThan(parts.said.bottom);
      expect(parts.content.top, `${where}: the content is not under the notice`).toBeGreaterThanOrEqual(
        parts.notice.bottom - 0.5,
      );
      expect(parts.over, `${where}: the expanded line runs sideways`).toBeLessThanOrEqual(0);
    }
  });
}

/**
 * The zooms WebKit draws Noctua Central's window at, as `icon.spec.js` plays
 * them: a screen of 168 dots an inch, which WebKitGTK zooms every page by over
 * 96, and one under 1, as an X11 screen of 72 dots an inch, which it zooms by
 * 0.75. WebKit's unzoomed `1em` is under a glyph's step over a zoom of 1 and
 * over it under 1, so a rule that reads the smaller of the two is played at
 * both.
 */
const WEBKIT_ZOOM = 1.75;
const WEBKIT_ZOOM_UNDER_ONE = 0.75;

test("an expanded notice's glyph keeps its box and its place at a WebKit zoom said on any element around it", async ({
  page,
}) => {
  // ITS BOX AT A ZOOM OF 1, AND CENTRED AGAINST ITS WORDS AS THERE. A zoom a
  // page says on any element around a glyph, the line and its notice among
  // them, gives the glyph a box of `1em` times the zoom (`icon-glyph.css`),
  // where WebKit leaves the `em` unzoomed. The notice is 0.4.0's flex row,
  // which centres whatever box the glyph has against all its words, so the
  // glyph stands where it stands at a zoom of 1, on a notice of one line and
  // on one of many.
  //
  // AND WITH THE ATTRIBUTE ALONE, no zoom reaching it, which is a zoom of 1:
  // the glyph is the box WebKit draws with nothing said, under the step at a
  // zoom over 1 and over it under 1, and stands where it stands then.
  //
  // AT A FONT SIZE OF THE PAGE'S OWN AS WELL, under the step and over it, so
  // a box worked out from the step is told from one worked out from the `em`.
  //
  // WEBKIT'S RULE PLAYED, as `icon.spec.js` plays it, since nothing this suite
  // runs is WebKit: each glyph of the line is given its own font size over the
  // zoom, read before any is written, which is what WebKit computes for a font
  // size declared on an SVG, whether or not the page says the zoom. Glyphs
  // elsewhere on the page do not bear on where this one stands in its line.
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const locale of LOCALES) {
    await open(page, locale);
    const line = await token(page, "--noctua-shell-line");
    const step = await token(page, "--noctua-size-small");
    const larger = await token(page, "--noctua-size-h3");
    const smaller = step * 0.75;
    const grown = page.locator('.nd-footer-line:has([data-nd-action="example-footer-notice"])');
    await grown.scrollIntoViewIfNeeded();
    const seen = await grown.evaluate(
      async (root, [zooms, sizes]) => {
        const said = root.querySelector(".nd-footer-line-said");
        const words = said.textContent;
        const glyph = root.querySelector(".nd-footer-line-notice > .nd-icon-glyph");
        const footer = root.closest(".nd-footer");
        if (!footer) throw new Error("the expanded line is in no footer, so the footer is not one place asked");
        const glyphs = [...root.querySelectorAll("svg.nd-icon-glyph")];
        const centre = (rect) => rect.top + rect.height / 2;
        // Where the glyph and its words stand under WebKit's rule at `zoom`,
        // at a font size of the page's own or none, read in one task, before
        // the line's observers answer any change, and put back before the
        // next.
        const measure = (zoom, ownSize) => {
          if (ownSize !== null) glyph.style.setProperty("font-size", `${ownSize}px`);
          const own = glyphs.map((one) => Number.parseFloat(getComputedStyle(one).fontSize));
          glyphs.forEach((one, index) => {
            one.style.setProperty("font-size", `${own[index] / zoom}px`, "important");
          });
          const top = root.getBoundingClientRect().top;
          const box = glyph.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(said);
          const at = {
            glyph: centre(box) - top,
            box: box.height,
            words: centre(said.getBoundingClientRect()) - top,
            lines: new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size,
          };
          for (const one of glyphs) one.style.removeProperty("font-size");
          return at;
        };
        const owns = [null, ...sizes];
        const places = [
          ["the root", document.documentElement],
          ["the footer", footer],
          ["the line", root],
          ["the notice", glyph.parentElement],
        ];
        const readings = [];
        for (const many of [false, true]) {
          said.textContent = many ? Array(12).fill(words).join(" ") : words;
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          for (const own of owns) {
            // AT A ZOOM OF 1, the place every other reading is held to.
            readings.push({ many, own, zoom: 1, where: null, zoomed: false, ...measure(1, own) });
            for (const zoom of zooms) {
              // NOTHING SAID, the place the attribute alone is held to.
              readings.push({ many, own, zoom, where: null, zoomed: false, ...measure(zoom, own) });
              for (const [where, el] of places) {
                for (const zoomed of [true, false]) {
                  el.setAttribute("data-nd-page-zoom", "");
                  if (zoomed) el.style.setProperty("--nd-page-zoom", String(zoom));
                  readings.push({ many, own, zoom, where, zoomed, ...measure(zoom, own) });
                  el.removeAttribute("data-nd-page-zoom");
                  el.style.removeProperty("--nd-page-zoom");
                }
              }
            }
          }
        }
        said.textContent = words;
        return readings;
      },
      [
        [WEBKIT_ZOOM, WEBKIT_ZOOM_UNDER_ONE],
        [smaller, larger],
      ],
    );
    const find = (many, own, zoom) =>
      seen.find((at) => at.many === many && at.own === own && at.zoom === zoom && at.where === null);
    expect(seen.length, `${locale}: not every reading was made`).toBe(2 * 3 * (1 + 2 * (1 + 4 * 2)));
    for (const at of seen) {
      const how = at.where === null ? "nothing said" : at.zoomed ? "said" : "said with no zoom reaching it";
      const where =
        `${locale}, ${at.many ? "on many lines" : "on one line"}, ${how}` +
        (at.where === null ? "" : ` on ${at.where}`) +
        ` at ${at.zoom}` +
        (at.own === null ? "" : `, at a font size of ${at.own}`);
      if (at.many) expect(at.lines, `${where}: the notice took one line, so this asks nothing`).toBeGreaterThan(2);
      else expect(at.lines, `${where}: the notice is not one line, so this asks nothing`).toBe(1);
      // Wherever it stands, against the middle of its words, as 0.4.0 stood it.
      expect(at.glyph, `${where}: the glyph is not centred against its words`).toBeCloseTo(at.words, 0);
      const size = at.own ?? step;
      if (at.where === null) {
        // The size WebKit draws a glyph at where nothing is said.
        expect(at.box, `${where}: the glyph is not the size WebKit draws`).toBeCloseTo(size / at.zoom, 1);
      } else if (at.zoomed) {
        // Said: the box and the place it has at a zoom of 1.
        const one = find(at.many, at.own, 1);
        expect(at.box, `${where}: the glyph is not the size it is at a zoom of 1`).toBeCloseTo(size, 1);
        expect(at.box, `${where}: the glyph is not the box it is at a zoom of 1`).toBeCloseTo(one.box, 1);
        expect(at.glyph, `${where}: the glyph is not where it stands at a zoom of 1`).toBeCloseTo(one.glyph, 0);
        expect(at.words, `${where}: the words are not where they stand at a zoom of 1`).toBeCloseTo(one.words, 0);
      } else {
        // With no zoom reaching it, the size and the place it has where
        // nothing is said.
        const unsaid = find(at.many, at.own, at.zoom);
        expect(at.box, `${where}: the glyph is not the size it is with nothing said`).toBeCloseTo(unsaid.box, 2);
        expect(at.glyph, `${where}: the glyph is not where it stands with nothing said`).toBeCloseTo(unsaid.glyph, 2);
      }
    }
    // A FLOOR, so each font size of the page's own is one the step does not
    // already draw: one under it, and one over it by more than the half
    // pixel the centre is held to.
    expect(step - smaller, `${locale}: the smaller font size is the step`).toBeGreaterThan(2);
    expect(larger - step, `${locale}: the larger font size is the step`).toBeGreaterThan(2);
    // AND SO THAT THE ZOOM UNDER 1 ASKS WHAT 1.75 DOES NOT: there the glyph's
    // unzoomed box is over its step by more than the half pixel.
    const under = find(false, null, WEBKIT_ZOOM_UNDER_ONE);
    expect(under.box - step, `${locale}: under a zoom of 1, the glyph's box is not over its step`).toBeGreaterThan(1);
    // AND ONE GLYPH TALLER THAN THE LINE, which makes a notice of one line
    // taller, so a place held to a zoom of 1 is asked of a notice that grew.
    const tall = find(false, larger, WEBKIT_ZOOM_UNDER_ONE);
    expect(tall.box - line, `${locale}: no glyph here is taller than the line`).toBeGreaterThan(1);
    // AND A GLYPH WHOSE BOX THE ZOOM CHANGES BY MORE THAN THE HALF PIXEL ITS
    // PLACE IS HELD TO, so a box left unzoomed where the zoom is said is seen.
    const zoomed = find(true, null, WEBKIT_ZOOM);
    expect(step - zoomed.box, `${locale}: WebKit's zoom leaves the glyph its step`).toBeGreaterThan(2);
  }
});

/**
 * The bands of 0.4.0's sheet that reach a line with an expanded notice, by
 * the source each was copied from (`tests/browser/footer-0.4.0.css`).
 */
const V040 = released("footer-0.4.0.css");

/**
 * Rules a page may have written for 0.4.0's notice, its glyph or its words,
 * each linked after the system's sheets, as a page links its own.
 */
const PAGE_RULES = [
  ["nothing", ""],
  ["its own alignment of the notice", ".nd-footer .nd-footer-line-notice { align-items: flex-end; }"],
  ["its own baseline alignment of the notice", ".nd-footer .nd-footer-line-notice { align-items: baseline; }"],
  ["its own stretch of the notice", ".nd-footer .nd-footer-line-notice { align-items: stretch; }"],
  ["its own alignment of the glyph", ".nd-footer-line-notice > svg { align-self: flex-end; }"],
  [
    "its own width and height on the glyph",
    ".nd-footer-line-notice > svg { width: var(--noctua-space-6); height: var(--noctua-space-6); }",
  ],
  [
    "a font size of its own on the glyph taller than the line",
    ".nd-footer-line-notice > svg.nd-icon-glyph[data-nd-size] { font-size: calc(var(--noctua-shell-line) + var(--noctua-space-2)); }",
  ],
  ["its own auto margin on the glyph", ".nd-footer-line-notice > svg { margin-inline-end: auto; }"],
  ["its own padding on the words", ".nd-footer-line-said { padding-block: var(--noctua-space-1); }"],
  ["its own flex on the words", ".nd-footer-line-said { flex: 1; }"],
  ["its own auto margin on the words", ".nd-footer-line-said { margin-inline-start: auto; }"],
  [
    "its own font size on the words taller than the line",
    ".nd-footer-line-said { font-size: var(--noctua-shell-line); }",
  ],
  ["its own gap", ".nd-footer-line-notice { gap: var(--noctua-space-1); }"],
  ["its own justify-content", ".nd-footer .nd-footer-line-notice { justify-content: flex-end; }"],
  ["its own flex-direction on the notice", ".nd-footer-line-notice { flex-direction: row-reverse; }"],
  [
    "its own column on the notice",
    ".nd-footer .nd-footer-line-notice { flex-direction: column; align-items: flex-start; }",
  ],
  ["its own wrap on the notice", ".nd-footer-line-notice { flex-wrap: wrap; }"],
  ["its own padding on the notice", ".nd-footer .nd-footer-line-notice { padding-block: var(--noctua-space-1); }"],
  [
    "its own border on the notice",
    ".nd-footer .nd-footer-line-notice { border-block: var(--noctua-border-strong) solid; }",
  ],
  ["its own font size on the notice", ".nd-footer .nd-footer-line-notice { font-size: var(--noctua-size-h3); }"],
];

/** The query a page asks for the sheet with 0.4.0's bands in place of these. */
const AS_IN_040 = "nd-as-in-0.4.0";

/**
 * What a later release fixed in an expanded notice's computed styles and in
 * none of its boxes: the part, the longhand, its value now and in 0.4.0.
 *
 * 0.4.3 gives each row of the line's grid a least of what it holds
 * (`footer.css`), which moves no box of a line as tall as what it holds, the
 * only line this test reads; the test of a line shorter than what it holds,
 * below, holds every box of both to 0.4.2's bands
 * (`tests/browser/footer-0.4.2.css`). Each is a value exactly, so any other
 * value of the longhand is a difference, and each must be seen.
 */
const FIXED_SINCE_040 = [["line", "grid-auto-rows", "minmax(min-content, auto)", "auto"]];

/**
 * The sheet the site serves, its bands, and the same sheet with each band of
 * `tests/browser/footer-0.4.0.css` in place of the band of the same name.
 */
function sheets() {
  const { served, named, released: asIn040 } = servedAndReleased(V040);
  return { served, named, asIn040 };
}

for (const scale of [1, 1.75]) {
  test(`an expanded notice is laid out by 0.4.0's rules, a page's own included, at a scale of ${scale}`, async ({
    browser,
  }) => {
    // AS 0.4.0 LAID IT OUT, a flex row whose glyph is centred against all its
    // words. A grid that kept the glyph on its first line drew 0.4.0's markup
    // otherwise with nothing asking for it, and a page's own rules for the row
    // stopped placing what they placed: a page's `flex-direction`, `flex` and
    // auto margins placed nothing, its baseline, padding and border stood the
    // glyph elsewhere, and words it made taller than the line started at the
    // notice's top. 0.4.1 is a patch release.
    //
    // SO THE SITE'S SHEET IS HELD TO 0.4.0'S, on the same page and the same
    // markup: the line is read with the sheet the site serves, and again with
    // each band of `tests/browser/footer-0.4.0.css` put in place of the band
    // of the same name, and every box, every line of the words, and every
    // computed style but a colour and a custom property, of the footer, the
    // line, the notice, its glyph and its words, what the line holds and the
    // control that expands it, is the same, but each computed style a later
    // release fixed and that moves no box here, `FIXED_SINCE_040`, at exactly
    // its value then and now. On a notice of one line and of
    // many, with and without content under it, left to right and right to
    // left, with nothing of the page's and with each rule in `PAGE_RULES`
    // linked after the sheets. The line does not ask to be `snug`, so content
    // that holds nothing keeps the row 0.4.0 drew under the notice (the test
    // below holds a line that asks).
    //
    // AND NO OTHER BAND REACHES THE LINE, or one that changed since 0.4.0
    // would be in both sheets and in neither comparison: a rule of every
    // other band, its pseudo-element taken off, matches none of those
    // elements, in every state asked. A band that comes to reach them is
    // copied from 0.4.0's sheet into `tests/browser/footer-0.4.0.css`.
    //
    // At rest: a pointer, the focus and a second seat are not asked.
    test.setTimeout(120_000);
    const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const { served, named, asIn040 } = sheets();
    for (const name of V040.keys()) {
      expect(
        named.map(([one]) => one),
        `the site's sheet has no band from ${name}`,
      ).toContain(name);
    }
    expect(asIn040, "0.4.0's bands are the sheet the site serves, so this asks nothing").not.toBe(served);
    let asked = 0;
    await page.route(
      (url) => url.searchParams.has(AS_IN_040),
      (route) => {
        asked += 1;
        return route.fulfill({ status: 200, contentType: "text/css", body: asIn040 });
      },
    );
    const others = named.filter(([name]) => !V040.has(name));
    for (const locale of LOCALES) {
      await open(page, locale);
      await page.evaluate(() => document.fonts.ready);
      const grown = page.locator('.nd-footer-line:has([data-nd-action="example-footer-notice"])');
      await grown.scrollIntoViewIfNeeded();
      const seen = await grown.evaluate(
        async (line, [rules, others, query, fixes]) => {
          const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const footer = line.closest(".nd-footer");
          const notice = line.querySelector(":scope > .nd-footer-line-notice");
          const parts = {
            footer,
            line,
            notice,
            glyph: notice.querySelector(":scope > .nd-icon-glyph"),
            said: notice.querySelector(":scope > .nd-footer-line-said"),
            content: line.querySelector(":scope > .nd-footer-line-content"),
            toggle: line.querySelector(":scope > .nd-footer-line-toggle"),
          };
          for (const [name, el] of Object.entries(parts)) if (!el) throw new Error(`the line has no ${name}`);
          const { said, content } = parts;
          const words = said.textContent;
          const held = [...content.childNodes];
          const dir = footer.getAttribute("dir");
          // Every longhand the engine computes, but a colour, which no
          // comparison of strings proves anything about, and a custom
          // property, which lays nothing out.
          const names = [...getComputedStyle(notice)].filter(
            (name) =>
              !name.startsWith("--") &&
              !/color|shadow|^fill$|^stroke$|^background-image$|^border-image-source$|^filter$/.test(name),
          );
          const states = [false, true].flatMap((many) =>
            [false, true].flatMap((empty) => [false, true].map((rtl) => ({ many, empty, rtl }))),
          );
          if (line.hasAttribute("data-nd-snug")) throw new Error("the line asks to be snug");
          const enter = ({ many, empty, rtl }) => {
            said.textContent = many ? Array(12).fill(words).join(" ") : words;
            if (empty) content.replaceChildren();
            if (rtl) footer.setAttribute("dir", "rtl");
          };
          const leave = () => {
            said.textContent = words;
            content.replaceChildren(...held);
            if (dir === null) footer.removeAttribute("dir");
            else footer.setAttribute("dir", dir);
          };
          const read = () => {
            const corner = line.getBoundingClientRect();
            const rect = (at) =>
              [at.left - corner.left, at.top - corner.top, at.width, at.height].map(
                (length) => Math.round(length * 1000) / 1000,
              );
            const range = document.createRange();
            range.selectNodeContents(said);
            const lines = [...range.getClientRects()];
            return {
              lines: new Set(lines.map((at) => Math.round(at.top))).size,
              boxes: {
                ...Object.fromEntries(
                  Object.entries(parts).map(([name, el]) => [name, rect(el.getBoundingClientRect())]),
                ),
                words: lines.map(rect),
              },
              styles: Object.fromEntries(
                Object.entries(parts).map(([name, el]) => {
                  const style = getComputedStyle(el);
                  return [name, names.map((property) => style.getPropertyValue(property))];
                }),
              ),
            };
          };
          const run = async () => {
            const readings = [];
            for (const [name, rule] of rules) {
              const sheet = document.createElement("style");
              sheet.textContent = rule;
              document.head.append(sheet);
              for (const state of states) {
                enter(state);
                await frame();
                readings.push({ name, ...state, ...read() });
                leave();
              }
              sheet.remove();
            }
            await frame();
            return readings;
          };

          // WHAT ELSE REACHES THE LINE, in every state, with the site's sheet.
          const selectors = others.map(([band, text]) => {
            const sheet = new CSSStyleSheet();
            sheet.replaceSync(text);
            const list = [];
            const walk = (rules) => {
              for (const rule of rules) {
                if (rule.selectorText !== undefined) {
                  list.push(rule.selectorText.replace(/::[\w-]+(?:\([^()]*\))?/g, ""));
                }
                if (rule.cssRules) walk(rule.cssRules);
              }
            };
            walk(sheet.cssRules);
            return [band, list];
          });
          const reached = new Set();
          const unasked = new Set();
          let asked = 0;
          for (const state of states) {
            enter(state);
            for (const [band, list] of selectors) {
              for (const selector of list) {
                if (selector.trim() === "") continue;
                asked += 1;
                for (const [name, el] of Object.entries(parts)) {
                  try {
                    if (el.matches(selector)) reached.add(`${band}: \`${selector}\` reaches the ${name}`);
                  } catch {
                    unasked.add(`${band}: \`${selector}\``);
                  }
                }
              }
            }
            leave();
          }

          const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((one) =>
            new URL(one.href).pathname.endsWith("/components.css"),
          );
          if (!link) throw new Error("the page links no components.css");
          const href = link.href;
          const swap = (to) =>
            new Promise((done, fail) => {
              link.addEventListener("load", done, { once: true });
              link.addEventListener("error", () => fail(new Error(`${to} did not load`)), { once: true });
              link.href = to;
            });
          const now = await run();
          const url = new URL(href);
          url.searchParams.set(query, "");
          await swap(url.href);
          await frame();
          const then = await run();
          await swap(href);
          await frame();

          const differences = [];
          const fixedSeen = new Set();
          now.forEach((at, index) => {
            const was = then[index];
            const where =
              `${at.name}, ${at.many ? "many lines" : "one line"}, ` +
              `${at.empty ? "nothing under it" : "content under it"}, ${at.rtl ? "right to left" : "left to right"}`;
            for (const [name, box] of Object.entries(at.boxes)) {
              if (JSON.stringify(box) !== JSON.stringify(was.boxes[name])) {
                differences.push(
                  `${where}: the ${name} at ${JSON.stringify(box)}, in 0.4.0 ${JSON.stringify(was.boxes[name])}`,
                );
              }
            }
            for (const [name, values] of Object.entries(at.styles)) {
              values.forEach((value, property) => {
                if (value !== was.styles[name][property]) {
                  const fixed = fixes.findIndex(
                    ([part, longhand, today, then040]) =>
                      part === name && longhand === names[property] && today === value && then040 === was.styles[name][property],
                  );
                  if (fixed !== -1) {
                    fixedSeen.add(fixed);
                    return;
                  }
                  differences.push(
                    `${where}: the ${name}'s ${names[property]} is ${value}, in 0.4.0 ${was.styles[name][property]}`,
                  );
                }
              });
            }
          });
          // Each rule of the page's moves a box somewhere, or it asks nothing.
          const plain = now.filter((at) => at.name === "nothing");
          const inert = rules
            .map(([name]) => name)
            .filter(
              (name) =>
                name !== "nothing" &&
                now
                  .filter((at) => at.name === name)
                  .every((at, index) => JSON.stringify(at.boxes) === JSON.stringify(plain[index].boxes)),
            );
          return {
            differences: differences.slice(0, 40),
            count: differences.length,
            unseen: fixes.filter((_, index) => !fixedSeen.has(index)),
            reached: [...reached],
            unasked: [...unasked],
            asked,
            names: names.length,
            inert,
            lines: plain.map(({ many, lines }) => ({ many, lines })),
          };
        },
        [PAGE_RULES, others, AS_IN_040, FIXED_SINCE_040],
      );
      expect(seen.differences, `${locale}: what is drawn otherwise than 0.4.0's rules draw it (${seen.count})`).toEqual(
        [],
      );
      expect(seen.unseen, `${locale}: a fix since 0.4.0 that changes nothing, so it is no fix`).toEqual([]);
      expect(seen.reached, `${locale}: a band not in footer-0.4.0.css reaches the line`).toEqual([]);
      expect(seen.unasked, `${locale}: selectors of another band that cannot be asked`).toEqual([]);
      // FLOORS: every rule of every other band was asked, the comparison read
      // the longhands, each rule of the page's moved something, and the
      // notice was one line and many.
      expect(seen.asked, `${locale}: no rule of another band was asked`).toBeGreaterThan(1000);
      expect(seen.names, `${locale}: few computed styles were read`).toBeGreaterThan(100);
      expect(seen.inert, `${locale}: rules of the page's that move nothing, so they ask nothing`).toEqual([]);
      for (const { many, lines } of seen.lines) {
        if (many) expect(lines, `${locale}: the notice took one line, so this asks nothing`).toBeGreaterThan(2);
        else expect(lines, `${locale}: the notice is not one line, so this asks nothing`).toBe(1);
      }
    }
    expect(asked, "the sheet with 0.4.0's bands was not loaded once a locale").toBe(LOCALES.length);
    await context.close();
  });
}

/**
 * The bands of 0.4.1's sheet that reach a line with an expanded notice, by
 * the source each was copied from (`tests/browser/footer-0.4.1.css`).
 */
const V041 = released("footer-0.4.1.css");

/** The query a page asks for the sheet with 0.4.1's bands in place of these. */
const AS_IN_041 = "nd-as-in-0.4.1";

/**
 * What the content under an expanded notice may hold, and whether that is
 * nothing: no node at all; a comment, as Dioxus writes one where a caller
 * gives no children; a text node with no text, as a caller that writes an
 * empty string leaves; white space; an element with nothing in it; and words.
 * Built in the page by its place in this list (`fill` there).
 */
const UNDER_NOTICE = [
  { what: "no node", nothing: true },
  { what: "a comment, as Dioxus writes for no children", nothing: true },
  { what: "a text node with no text", nothing: true },
  { what: "white space", nothing: false },
  { what: "an element with nothing in it", nothing: false },
  { what: "words", nothing: false },
];

/**
 * What a page may draw on the content itself, in a sheet linked after the
 * system's: a placeholder where it holds nothing, an `::after` of its own, a
 * rule above it, and a floor of its own at the weight of the system's. With
 * `draws`, it draws on content that holds nothing; with `floor`, it gives the
 * content a floor of its own. 0.4.2 put content that holds nothing away on
 * every line, and with it all three drawings and the page's floor.
 */
const ON_CONTENT = [
  { what: "nothing of the page's", rule: "" },
  {
    what: "a placeholder of the page's where it holds nothing",
    rule: '.nd-footer .nd-footer-line-content:empty::before { content: "No details"; }',
    draws: true,
  },
  {
    what: "an ::after of the page's",
    rule: '.nd-footer .nd-footer-line-content::after { content: "More"; }',
    draws: true,
  },
  {
    what: "a rule of the page's above it",
    rule: ".nd-footer .nd-footer-line-content { border-block-start: var(--noctua-border-strong) solid; }",
    draws: true,
  },
  {
    what: "a floor of the page's at the weight of the system's",
    rule:
      '.nd-footer-line[data-nd-expanded="true"] > .nd-footer-line-content ' +
      "{ min-block-size: calc(var(--noctua-shell-line) + var(--noctua-space-2)); }",
    floor: true,
  },
];

for (const scale of [1, 1.75]) {
  test(`under an expanded notice, content is laid out as in 0.4.1, and a snug line takes the floor from content that holds nothing, at a scale of ${scale}`, async ({
    browser,
  }) => {
    // AN EMPTY ROW UNDER AN EXPANDED NOTICE. The content stands under the
    // notice with a floor of one line, so in 0.4.0 and 0.4.1 a line whose
    // content held nothing drew an empty row of one line under its notice.
    // Put away on every line, content that holds nothing took with it what a
    // page draws on it, and no rule tells the two apart, so a line asks for
    // the row to go: `snug`, `data-nd-snug="true"` (`footer.css`).
    //
    // SO THE SITE'S SHEET IS HELD TO 0.4.1'S, on the same page and the same
    // markup, as the test above holds it to 0.4.0's: the line is read with
    // the sheet the site serves, and again with each band of
    // `tests/browser/footer-0.4.1.css` put in place of the band of the same
    // name. A line that does not ask is laid out as 0.4.1 laid it out, the
    // empty row included: every box of the footer, the line, the notice, its
    // glyph and its words, the content and what it holds, and the control
    // that expands the line, and the content's display, floor and place. So
    // is a line that asks, where its content holds something, white space or
    // an empty element included. Where it holds nothing, a line that asks is
    // laid out as 0.4.1 laid out the same line with no content at all, and
    // the content is still laid out, no taller than nothing; and where the
    // page draws on that content, as 0.4.1 laid out the line with the
    // content's floor taken off and nothing else, so the page's drawing takes
    // the room it draws. A floor of the page's at the system's weight is the
    // content's floor on both, as in 0.4.1. With nothing of the page's on a
    // notice of one line and of many, left to right and right to left, and
    // with each drawing of the page's on a notice of one line, left to right;
    // in each locale.
    //
    // AND THE COMPARISON SEES THE ROW: with 0.4.1's rules a line that asks,
    // whose content holds nothing, is taller than the site draws it, by the
    // floor where the page draws nothing on the content.
    //
    // AND NO OTHER BAND REACHES THE LINE, or one that changed since 0.4.1
    // would be in both sheets and in neither comparison.
    test.setTimeout(120_000);
    const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const { served, named, released: asIn041 } = servedAndReleased(V041);
    for (const name of V041.keys()) {
      expect(
        named.map(([one]) => one),
        `the site's sheet has no band from ${name}`,
      ).toContain(name);
    }
    expect(asIn041, "0.4.1's bands are the sheet the site serves, so this asks nothing").not.toBe(served);
    let asked = 0;
    await page.route(
      (url) => url.searchParams.has(AS_IN_041),
      (route) => {
        asked += 1;
        return route.fulfill({ status: 200, contentType: "text/css", body: asIn041 });
      },
    );
    const others = named.filter(([name]) => !V041.has(name));
    for (const locale of LOCALES) {
      await open(page, locale);
      await page.evaluate(() => document.fonts.ready);
      const floor = await token(page, "--noctua-shell-line");
      const grown = page.locator('.nd-footer-line:has([data-nd-action="example-footer-notice"])');
      await grown.scrollIntoViewIfNeeded();
      const seen = await grown.evaluate(
        async (line, [cases, drawn, others, query]) => {
          const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          if (!line.matches('[data-nd-notice="true"][data-nd-expanded="true"]')) {
            throw new Error("the line is not an expanded notice");
          }
          if (line.hasAttribute("data-nd-snug")) throw new Error("the line asks to be snug before the test asks");
          const footer = line.closest(".nd-footer");
          const notice = line.querySelector(":scope > .nd-footer-line-notice");
          const parts = {
            footer,
            line,
            notice,
            glyph: notice.querySelector(":scope > .nd-icon-glyph"),
            said: notice.querySelector(":scope > .nd-footer-line-said"),
            toggle: line.querySelector(":scope > .nd-footer-line-toggle"),
          };
          const content = line.querySelector(":scope > .nd-footer-line-content");
          for (const [name, el] of Object.entries({ ...parts, content })) {
            if (!el) throw new Error(`the line has no ${name}`);
          }
          if (content.hasAttribute("style")) throw new Error("the content has a style of its own");
          const { said, toggle } = parts;
          const words = said.textContent;
          const held = [...content.childNodes];
          const dir = footer.getAttribute("dir");
          const fill = (index) =>
            [
              () => [],
              () => [document.createComment("placeholder")],
              () => [document.createTextNode("")],
              () => [document.createTextNode(" ")],
              () => [document.createElement("span")],
              () => [document.createTextNode(words)],
            ][index]();
          // Every case with nothing of the page's, on a notice of one line and
          // of many, in both directions; and every case under each drawing of
          // the page's, on a notice of one line, left to right. Each asking
          // and not.
          const states = drawn.flatMap((on, rule) =>
            cases.flatMap((it, index) =>
              (rule === 0 ? [false, true] : [false]).flatMap((many) =>
                [false, true].flatMap((snug) =>
                  (rule === 0 ? [false, true] : [false]).map((rtl) => ({
                    ...it,
                    index,
                    rule,
                    on: on.what,
                    draws: on.draws === true,
                    floored: on.floor === true,
                    many,
                    snug,
                    rtl,
                  })),
                ),
              ),
            ),
          );
          // With `asIn041`, a line that asks and whose content holds nothing
          // is laid out as 0.4.1 would lay it out less the floor: with no
          // content, where the page draws nothing on it, and with the floor
          // taken off the content alone where the page draws on it. A floor
          // of the page's is the content's own in both.
          const away = (state) => state.snug && state.nothing && !state.draws && !state.floored;
          const unfloored = (state) => state.snug && state.nothing && state.draws;
          let sheet = null;
          const enter = (state, asIn041 = false) => {
            said.textContent = state.many ? Array(12).fill(words).join(" ") : words;
            content.replaceChildren(...fill(state.index));
            if (drawn[state.rule].rule !== "") {
              sheet = document.createElement("style");
              sheet.textContent = drawn[state.rule].rule;
              document.head.append(sheet);
            }
            if (state.snug) line.setAttribute("data-nd-snug", "true");
            if (asIn041 && away(state)) content.remove();
            if (asIn041 && unfloored(state)) content.style.setProperty("min-block-size", "0px");
            if (state.rtl) footer.setAttribute("dir", "rtl");
          };
          const leave = () => {
            said.textContent = words;
            if (!content.isConnected) toggle.before(content);
            content.replaceChildren(...held);
            content.removeAttribute("style");
            sheet?.remove();
            sheet = null;
            line.removeAttribute("data-nd-snug");
            if (dir === null) footer.removeAttribute("dir");
            else footer.setAttribute("dir", dir);
          };
          const read = () => {
            const corner = line.getBoundingClientRect();
            const rect = (el) => {
              const at = el.getBoundingClientRect();
              return [at.left - corner.left, at.top - corner.top, at.width, at.height].map(
                (length) => Math.round(length * 1000) / 1000,
              );
            };
            const style = content.isConnected ? getComputedStyle(content) : null;
            return {
              height: corner.height,
              boxes: Object.fromEntries(Object.entries(parts).map(([name, el]) => [name, rect(el)])),
              content: style && {
                display: style.display,
                floor: style.minBlockSize,
                box: rect(content),
                held: [...content.children].map(rect),
                grid: [style.gridRowStart, style.gridColumnStart],
              },
            };
          };
          // `only` reads the states it names, and none of the others.
          const run = async (asIn041, only = () => true) => {
            const readings = [];
            for (const state of states) {
              if (!only(state)) {
                readings.push(null);
                continue;
              }
              enter(state, asIn041);
              await frame();
              readings.push({ ...state, ...read() });
              leave();
            }
            await frame();
            return readings;
          };

          // WHAT ELSE REACHES THE LINE, in every state, with the site's sheet.
          const selectors = others.map(([band, text]) => {
            const parsed = new CSSStyleSheet();
            parsed.replaceSync(text);
            const list = [];
            const walk = (rules) => {
              for (const rule of rules) {
                if (rule.selectorText !== undefined) {
                  list.push(rule.selectorText.replace(/::[\w-]+(?:\([^()]*\))?/g, ""));
                }
                if (rule.cssRules) walk(rule.cssRules);
              }
            };
            walk(parsed.cssRules);
            return [band, list];
          });
          const reached = new Set();
          const unasked = new Set();
          let asked = 0;
          for (const state of states.filter((one) => one.rule === 0)) {
            enter(state);
            const reach = { ...parts, content, ...Object.fromEntries([...content.children].map((el, at) => [`content's ${at}`, el])) };
            for (const [band, list] of selectors) {
              for (const selector of list) {
                if (selector.trim() === "") continue;
                asked += 1;
                for (const [name, el] of Object.entries(reach)) {
                  try {
                    if (el.matches(selector)) reached.add(`${band}: \`${selector}\` reaches the ${name}`);
                  } catch {
                    unasked.add(`${band}: \`${selector}\``);
                  }
                }
              }
            }
            leave();
          }

          const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((one) =>
            new URL(one.href).pathname.endsWith("/components.css"),
          );
          if (!link) throw new Error("the page links no components.css");
          const href = link.href;
          const swap = (to) =>
            new Promise((done, fail) => {
              link.addEventListener("load", done, { once: true });
              link.addEventListener("error", () => fail(new Error(`${to} did not load`)), { once: true });
              link.href = to;
            });
          const now = await run(false);
          const url = new URL(href);
          url.searchParams.set(query, "");
          await swap(url.href);
          await frame();
          const then = await run(true);
          // 0.4.1's own line, where `then` is read otherwise.
          const kept = await run(false, (state) => away(state) || unfloored(state));
          await swap(href);
          await frame();
          return { now, then, kept: kept.map((one, index) => one ?? then[index]), reached: [...reached], unasked: [...unasked], asked };
        },
        [UNDER_NOTICE, ON_CONTENT, others, AS_IN_041],
      );
      expect(seen.reached, `${locale}: a band not in footer-0.4.1.css reaches the line`).toEqual([]);
      expect(seen.unasked, `${locale}: selectors of another band that cannot be asked`).toEqual([]);
      expect(seen.asked, `${locale}: no rule of another band was asked`).toBeGreaterThan(1000);
      seen.now.forEach((at, index) => {
        const was = seen.then[index];
        const kept = seen.kept[index];
        const where =
          `${locale}, ${at.snug ? "snug" : "not snug"}, ${at.what}, ${at.on}, ` +
          `${at.many ? "many lines" : "one line"}, ${at.rtl ? "right to left" : "left to right"}`;
        expect(at.boxes, `${where}: the line's parts, as 0.4.1 drew them`).toEqual(was.boxes);
        if (at.snug && at.nothing && !at.draws && !at.floored) {
          // NO ROW, and the content still laid out: no taller than nothing,
          // with 0.4.1's display.
          expect(was.content, `${where}: 0.4.1's line was read with its content`).toBeNull();
          expect(at.content.display, `${where}: the content's display`).toBe(kept.content.display);
          expect(at.content.floor, `${where}: the content keeps a floor`).toBe("0px");
          expect(at.content.box[3], `${where}: the content takes a row`).toBe(0);
          expect(
            Math.abs(kept.height - at.height - floor),
            `${where}: 0.4.1's rules drew no row of one line, so this asks nothing`,
          ).toBeLessThan(0.5);
        } else {
          expect(at.content, `${where}: the content, as 0.4.1 laid it out`).toEqual(was.content);
        }
        if (at.snug && at.nothing && at.draws) {
          // WHAT THE PAGE DRAWS ON IT TAKES THE ROOM IT DRAWS, and the floor
          // no more.
          expect(at.content.floor, `${where}: the content keeps a floor`).toBe("0px");
          expect(at.content.box[3], `${where}: what the page draws takes no room`).toBeGreaterThan(0);
          expect(kept.height - at.height, `${where}: 0.4.1's rules drew no taller line, so this asks nothing`).toBeGreaterThan(
            0.5,
          );
        }
        if (!at.snug) {
          expect(at.content, `${where}: the content, as 0.4.1 laid it out with what it holds`).toEqual(kept.content);
          if (!at.floored) {
            expect(at.content.box[3], `${where}: the content is under its floor`).toBeGreaterThanOrEqual(floor - 0.01);
          }
        }
        if (at.floored) {
          expect(at.content.floor, `${where}: the page's floor is not the content's`).toBe(kept.content.floor);
          expect(at.content.floor, `${where}: the page's floor is the system's, so this asks nothing`).not.toBe(
            `${floor}px`,
          );
        }
      });
    }
    expect(asked, "the sheet with 0.4.1's bands was not loaded once a locale").toBe(LOCALES.length);
    await context.close();
  });
}

/**
 * The bands of 0.4.2's sheet that reach a line with an expanded notice, by
 * the source each was copied from (`tests/browser/footer-0.4.2.css`).
 */
const V042 = released("footer-0.4.2.css");

/** The query a page asks for the sheet with 0.4.2's bands in place of these. */
const AS_IN_042 = "nd-as-in-0.4.2";

/**
 * A line the page makes shorter than what it holds, as a window's footer of a
 * bounded height does: the footer one line tall, and the line shrinking in it
 * and scrolling what it holds past its room.
 */
const SHORT =
  ".nd-footer[data-probe-short] { block-size: var(--noctua-shell-line); }\n" +
  ".nd-footer[data-probe-short] > .nd-footer-line { flex-shrink: 1; overflow-x: hidden; overflow-y: auto; }";

/**
 * What a page may say of an expanded line's own rows, in a sheet linked after
 * the system's, at a weight under the system's rules for an expanded notice:
 * rows as tall as what each holds, in a line the page makes taller than both,
 * so each stands as tall as what it holds and no taller. In no layer, and in
 * a layer of the page's, named after the system's sheets, as a page that
 * imports Tailwind there keeps every utility. No release before 0.4.3
 * declared the line's rows, so a page's were the rows it drew.
 */
const ON_LINE = [
  {
    what: "rows of the page's own in a line it makes taller than what it holds",
    rule:
      '.nd-footer-line[data-nd-expanded="true"] ' +
      "{ grid-auto-rows: max-content; block-size: calc(var(--noctua-shell-line) * 6); }",
  },
  {
    what: "rows of the page's own in a layer of its own, as Tailwind's utilities are, in a line it makes taller than what it holds",
    rule:
      "@layer theme, base, components, utilities;\n" +
      '@layer utilities { .nd-footer-line[data-nd-expanded="true"] ' +
      "{ grid-auto-rows: max-content; block-size: calc(var(--noctua-shell-line) * 6); } }",
  },
];

for (const scale of [1, 1.75]) {
  test(`what a line holds under its expanded notice starts under it in a line shorter than both, and is laid out as in 0.4.2 elsewhere, at a scale of ${scale}`, async ({
    browser,
  }) => {
    // THE CONTENT WAS DRAWN OVER THE NOTICE'S WORDS. The two rows of an
    // expanded notice were `auto`, and the notice and the content each declare
    // a floor of one line, so in a line the page makes shorter than both, one
    // that shrinks in a footer of a bounded height and scrolls itself, the rows
    // shared the line's height and the content started inside the notice. A
    // row's least is what it holds now (`footer.css`).
    //
    // SO THE SITE'S SHEET IS HELD TO 0.4.2'S, on the same page and the same
    // markup, as the tests above hold it to 0.4.0's and 0.4.1's: the line is
    // read with the sheet the site serves, and again with each band of
    // `tests/browser/footer-0.4.2.css` put in place of the band of the same
    // name. A line as tall as what it holds is laid out as 0.4.2 laid it out:
    // every box of the footer, the line, the notice, its glyph and its words,
    // the content and what it holds, and the control that expands the line,
    // and the content's display, floor and place in the grid, snug or not,
    // whatever the content holds, with nothing of the page's on a notice of
    // one line and of many, left to right and right to left, and with each
    // drawing of the page's on a notice of one line, left to right; in each
    // locale. In a line shorter than what it holds, every box but the
    // content's is 0.4.2's, the content is 0.4.2's size and lays out what it
    // holds as 0.4.2 did, and it starts where the first row ends, under the
    // notice and the control: snug or not, whatever it holds, on a notice of
    // one line and of many, in both directions.
    //
    // AND THE COMPARISON SEES THE DEFECT: with 0.4.2's rules, the content of
    // a short line under a notice of many lines starts inside the notice.
    //
    // A PAGE'S OWN ROWS ARE THE LINE'S, as in 0.4.2, which declared none: the
    // least of what each holds is declared in `noctua-defaults`, the layer
    // every rule outside it beats, so the page's rows in a line it makes
    // taller than what it holds (`ON_LINE`), in no layer and in a layer of its
    // own named after the system's sheets, are drawn as 0.4.2 drew them, each
    // drawing of the page's above, and the content stands right under the
    // notice, not where a row of the system's would stretch it to. That line
    // is taller than what its rows hold with 0.4.2's rules, or the page's rows
    // would ask nothing.
    //
    // AND NO OTHER BAND REACHES THE LINE, or one that changed since 0.4.2
    // would be in both sheets and in neither comparison.
    test.setTimeout(120_000);
    const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const { served, named, released: asIn042 } = servedAndReleased(V042);
    for (const name of V042.keys()) {
      expect(
        named.map(([one]) => one),
        `the site's sheet has no band from ${name}`,
      ).toContain(name);
    }
    expect(asIn042, "0.4.2's bands are the sheet the site serves, so this asks nothing").not.toBe(served);
    let asked = 0;
    await page.route(
      (url) => url.searchParams.has(AS_IN_042),
      (route) => {
        asked += 1;
        return route.fulfill({ status: 200, contentType: "text/css", body: asIn042 });
      },
    );
    const others = named.filter(([name]) => !V042.has(name));
    let overlapped = 0;
    let shortened = 0;
    for (const locale of LOCALES) {
      await open(page, locale);
      await page.evaluate(() => document.fonts.ready);
      const grown = page.locator('.nd-footer-line:has([data-nd-action="example-footer-notice"])');
      await grown.scrollIntoViewIfNeeded();
      const seen = await grown.evaluate(
        async (line, [cases, drawn, others, query, short]) => {
          const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          if (!line.matches('[data-nd-notice="true"][data-nd-expanded="true"]')) {
            throw new Error("the line is not an expanded notice");
          }
          if (line.hasAttribute("data-nd-snug")) throw new Error("the line asks to be snug before the test asks");
          const footer = line.closest(".nd-footer");
          const notice = line.querySelector(":scope > .nd-footer-line-notice");
          const parts = {
            footer,
            line,
            notice,
            glyph: notice.querySelector(":scope > .nd-icon-glyph"),
            said: notice.querySelector(":scope > .nd-footer-line-said"),
            toggle: line.querySelector(":scope > .nd-footer-line-toggle"),
          };
          const content = line.querySelector(":scope > .nd-footer-line-content");
          for (const [name, el] of Object.entries({ ...parts, content })) {
            if (!el) throw new Error(`the line has no ${name}`);
          }
          if (content.hasAttribute("style")) throw new Error("the content has a style of its own");
          if (footer.hasAttribute("data-probe-short")) throw new Error("the footer is short before the test asks");
          const { said } = parts;
          const words = said.textContent;
          const held = [...content.childNodes];
          const dir = footer.getAttribute("dir");
          const shortSheet = document.createElement("style");
          shortSheet.textContent = short;
          document.head.append(shortSheet);
          const fill = (index) =>
            [
              () => [],
              () => [document.createComment("placeholder")],
              () => [document.createTextNode("")],
              () => [document.createTextNode(" ")],
              () => [document.createElement("span")],
              () => [document.createTextNode(words)],
            ][index]();
          // Every case with nothing of the page's, on a notice of one line and
          // of many, in both directions, in a line as tall as what it holds
          // and in one shorter; and every case under each drawing of the
          // page's, on a notice of one line, left to right, as tall as what it
          // holds. Each asking to be snug and not.
          const states = drawn.flatMap((on, rule) =>
            cases.flatMap((it, index) =>
              (rule === 0 ? [false, true] : [false]).flatMap((many) =>
                [false, true].flatMap((snug) =>
                  (rule === 0 ? [false, true] : [false]).flatMap((rtl) =>
                    (rule === 0 ? [false, true] : [false]).map((shortened) => ({
                      ...it,
                      index,
                      rule,
                      on: on.what,
                      many,
                      snug,
                      rtl,
                      shortened,
                    })),
                  ),
                ),
              ),
            ),
          );
          let sheet = null;
          const enter = (state) => {
            said.textContent = state.many ? Array(12).fill(words).join(" ") : words;
            content.replaceChildren(...fill(state.index));
            if (drawn[state.rule].rule !== "") {
              sheet = document.createElement("style");
              sheet.textContent = drawn[state.rule].rule;
              document.head.append(sheet);
            }
            if (state.snug) line.setAttribute("data-nd-snug", "true");
            if (state.shortened) footer.setAttribute("data-probe-short", "");
            if (state.rtl) footer.setAttribute("dir", "rtl");
          };
          const leave = () => {
            said.textContent = words;
            content.replaceChildren(...held);
            sheet?.remove();
            sheet = null;
            line.removeAttribute("data-nd-snug");
            footer.removeAttribute("data-probe-short");
            if (dir === null) footer.removeAttribute("dir");
            else footer.setAttribute("dir", dir);
          };
          const read = () => {
            const corner = line.getBoundingClientRect();
            const rect = (el, from = corner) => {
              const at = el.getBoundingClientRect();
              return [at.left - from.left, at.top - from.top, at.width, at.height].map(
                (length) => Math.round(length * 1000) / 1000,
              );
            };
            const style = getComputedStyle(content);
            const own = content.getBoundingClientRect();
            return {
              height: corner.height,
              tall: line.scrollHeight > line.clientHeight + 1,
              boxes: Object.fromEntries(Object.entries(parts).map(([name, el]) => [name, rect(el)])),
              content: {
                display: style.display,
                floor: style.minBlockSize,
                box: rect(content),
                held: [...content.children].map((el) => rect(el, own)),
                grid: [style.gridRowStart, style.gridColumnStart],
              },
            };
          };
          const run = async () => {
            const readings = [];
            for (const state of states) {
              enter(state);
              await frame();
              readings.push({ ...state, ...read() });
              leave();
            }
            await frame();
            return readings;
          };

          // WHAT ELSE REACHES THE LINE, in every state, with the site's sheet.
          const selectors = others.map(([band, text]) => {
            const parsed = new CSSStyleSheet();
            parsed.replaceSync(text);
            const list = [];
            const walk = (rules) => {
              for (const rule of rules) {
                if (rule.selectorText !== undefined) {
                  list.push(rule.selectorText.replace(/::[\w-]+(?:\([^()]*\))?/g, ""));
                }
                if (rule.cssRules) walk(rule.cssRules);
              }
            };
            walk(parsed.cssRules);
            return [band, list];
          });
          const reached = new Set();
          const unasked = new Set();
          let asked = 0;
          for (const state of states.filter((one) => one.rule === 0)) {
            enter(state);
            const reach = { ...parts, content, ...Object.fromEntries([...content.children].map((el, at) => [`content's ${at}`, el])) };
            for (const [band, list] of selectors) {
              for (const selector of list) {
                if (selector.trim() === "") continue;
                asked += 1;
                for (const [name, el] of Object.entries(reach)) {
                  try {
                    if (el.matches(selector)) reached.add(`${band}: \`${selector}\` reaches the ${name}`);
                  } catch {
                    unasked.add(`${band}: \`${selector}\``);
                  }
                }
              }
            }
            leave();
          }

          const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((one) =>
            new URL(one.href).pathname.endsWith("/components.css"),
          );
          if (!link) throw new Error("the page links no components.css");
          const href = link.href;
          const swap = (to) =>
            new Promise((done, fail) => {
              link.addEventListener("load", done, { once: true });
              link.addEventListener("error", () => fail(new Error(`${to} did not load`)), { once: true });
              link.href = to;
            });
          const now = await run();
          const url = new URL(href);
          url.searchParams.set(query, "");
          await swap(url.href);
          await frame();
          const then = await run();
          await swap(href);
          await frame();
          shortSheet.remove();
          return { now, then, reached: [...reached], unasked: [...unasked], asked };
        },
        [UNDER_NOTICE, [...ON_CONTENT, ...ON_LINE], others, AS_IN_042, SHORT],
      );
      expect(seen.reached, `${locale}: a band not in footer-0.4.2.css reaches the line`).toEqual([]);
      expect(seen.unasked, `${locale}: selectors of another band that cannot be asked`).toEqual([]);
      expect(seen.asked, `${locale}: no rule of another band was asked`).toBeGreaterThan(1000);
      seen.now.forEach((at, index) => {
        const was = seen.then[index];
        const rows = ON_LINE.some(({ what }) => what === at.on);
        const tall = rows ? "in a line taller than it holds" : "in a line as tall as it holds";
        const where =
          `${locale}, ${at.snug ? "snug" : "not snug"}, ${at.what}, ${at.on}, ` +
          `${at.many ? "many lines" : "one line"}, ${at.rtl ? "right to left" : "left to right"}, ` +
          `${at.shortened ? "in a line shorter than it holds" : tall}`;
        expect(at.boxes, `${where}: the line's parts, as 0.4.2 drew them`).toEqual(was.boxes);
        if (rows) {
          // THE PAGE'S ROWS ASK SOMETHING: 0.4.2's line has room under what
          // its rows hold, which a row whose most is `auto` would take.
          expect(
            was.content.box[1] + was.content.box[3],
            `${where}: 0.4.2's line is no taller than what its rows hold, so this asks nothing`,
          ).toBeLessThan(was.height - 1);
        }
        if (!at.shortened) {
          expect(at.content, `${where}: the content, as 0.4.2 laid it out`).toEqual(was.content);
          return;
        }
        if (at.tall) shortened += 1;
        // UNDER THE FIRST ROW, the notice and the control, and otherwise as
        // 0.4.2 laid it out.
        const { notice, toggle } = at.boxes;
        const under = Math.max(notice[1] + notice[3], toggle[1] + toggle[3]);
        expect(Math.abs(at.content.box[1] - under), `${where}: the content starts at ${at.content.box[1]}, not under the notice and the control at ${under}`).toBeLessThan(0.01);
        expect(at.content.box[0], `${where}: the content's start, as 0.4.2 placed it`).toBe(was.content.box[0]);
        expect(at.content.box.slice(2), `${where}: the content's size, as 0.4.2 laid it out`).toEqual(was.content.box.slice(2));
        expect(at.content.held, `${where}: what the content holds, as 0.4.2 laid it out in it`).toEqual(was.content.held);
        expect([at.content.display, at.content.floor, at.content.grid], `${where}: the content's display, floor and place`).toEqual([
          was.content.display,
          was.content.floor,
          was.content.grid,
        ]);
        const before = Math.max(was.boxes.notice[1] + was.boxes.notice[3], was.boxes.toggle[1] + was.boxes.toggle[3]);
        if (was.content.box[1] < before - 1) overlapped += 1;
      });
    }
    expect(shortened, "no line was shorter than what it holds, so this asks nothing").toBeGreaterThan(LOCALES.length * 24);
    expect(overlapped, "0.4.2's rules drew no content inside the notice, so this asks nothing").toBeGreaterThan(0);
    expect(asked, "the sheet with 0.4.2's bands was not loaded once a locale").toBe(LOCALES.length);
    await context.close();
  });
}

/**
 * A page's rows on an expanded line, in a layer of the page's it names before
 * it links the system's sheets, as a page that links its Tailwind entry first
 * names Tailwind's four, in a line it makes taller than what it holds.
 */
const NAMED_FIRST =
  "@layer theme, base, components, utilities;\n" +
  '@layer utilities { .nd-footer-line[data-nd-expanded="true"] ' +
  "{ grid-auto-rows: max-content; block-size: calc(var(--noctua-shell-line) * 6); } }";

for (const scale of [1, 1.75]) {
  test(`with no script, a page's layered rows on an expanded notice line are drawn as in 0.4.2, its layers named before the system's sheets, at a scale of ${scale}`, async ({
    browser,
  }) => {
    // 0.4.2 TOLD A PAGE THAT DOES NOT LOAD `footer-line.js` THAT IT MAY LINK
    // ITS SHEETS IN EITHER ORDER, as nothing of the system's it draws is in a
    // layer. The least rows of an expanded notice line are in
    // `noctua-defaults`, which a page that names its layers first ranks over
    // its own, so they are declared only on a line the script has enhanced,
    // where 0.4.2 already told the page to link its layers after the sheets.
    // Declared on every line, a page's `max-content` rows in Tailwind's
    // `utilities` lost to them with no script, and the content of a line six
    // lines tall started 84 pixels down it in Chromium 150, where 0.4.2 drew
    // it right under the notice, at 32. So, the line released, its every box
    // is 0.4.2's, the content under the notice as 0.4.2 placed it, in each
    // locale.
    const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const { served, released: asIn042 } = servedAndReleased(V042);
    expect(asIn042, "0.4.2's bands are the sheet the site serves, so this asks nothing").not.toBe(served);
    let asked = 0;
    await page.route(
      (url) => url.searchParams.has(AS_IN_042),
      (route) => {
        asked += 1;
        return route.fulfill({ status: 200, contentType: "text/css", body: asIn042 });
      },
    );
    for (const locale of LOCALES) {
      await open(page, locale);
      await page.evaluate(() => document.fonts.ready);
      const grown = page.locator('.nd-footer-line:has([data-nd-action="example-footer-notice"])');
      await grown.scrollIntoViewIfNeeded();
      const seen = await grown.evaluate(
        async (line, [rule, query]) => {
          const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          if (!line.matches('[data-nd-notice="true"][data-nd-expanded="true"]')) {
            throw new Error("the line is not an expanded notice");
          }
          const { enhanceFooterLines, releaseFooterLines } = await import("/assets/footer-line.js");
          const footer = line.closest(".nd-footer");
          if (line.getAttribute("data-nd-enhanced") !== "footer-line") throw new Error("the script did not enhance the line");
          releaseFooterLines(footer);
          if (line.hasAttribute("data-nd-enhanced")) throw new Error("the line is still enhanced");
          const parts = {
            line,
            notice: line.querySelector(":scope > .nd-footer-line-notice"),
            content: line.querySelector(":scope > .nd-footer-line-content"),
            toggle: line.querySelector(":scope > .nd-footer-line-toggle"),
          };
          for (const [name, el] of Object.entries(parts)) if (!el) throw new Error(`the line has no ${name}`);
          // Named before every sheet the page links, so before the layer
          // `base.css` names.
          const sheet = document.createElement("style");
          sheet.textContent = rule;
          document.head.querySelector('link[rel="stylesheet"]').before(sheet);
          const read = () => {
            const corner = line.getBoundingClientRect();
            return Object.fromEntries(
              Object.entries(parts).map(([name, el]) => {
                const at = el.getBoundingClientRect();
                return [
                  name,
                  [at.left - corner.left, at.top - corner.top, at.width, at.height].map(
                    (length) => Math.round(length * 1000) / 1000,
                  ),
                ];
              }),
            );
          };
          const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((one) =>
            new URL(one.href).pathname.endsWith("/components.css"),
          );
          if (!link) throw new Error("the page links no components.css");
          const href = link.href;
          const swap = (to) =>
            new Promise((done, fail) => {
              link.addEventListener("load", done, { once: true });
              link.addEventListener("error", () => fail(new Error(`${to} did not load`)), { once: true });
              link.href = to;
            });
          await frame();
          const now = read();
          const url = new URL(href);
          url.searchParams.set(query, "");
          await swap(url.href);
          await frame();
          const then = read();
          await swap(href);
          sheet.remove();
          enhanceFooterLines(footer);
          await frame();
          return { now, then };
        },
        [NAMED_FIRST, AS_IN_042],
      );
      const where = `${locale}, no script, the page's rows in a layer named before the system's sheets`;
      // THE PAGE'S ROWS ASK SOMETHING: 0.4.2's line has room under what its
      // rows hold, which a row whose most is `auto` would take.
      const { content, line } = seen.then;
      expect(content[1] + content[3], `${where}: 0.4.2's line is no taller than what its rows hold, so this asks nothing`).toBeLessThan(
        line[3] - 1,
      );
      expect(seen.now, `${where}: the line's parts, as 0.4.2 drew them`).toEqual(seen.then);
    }
    expect(asked, "the sheet with 0.4.2's bands was not loaded once a locale").toBe(LOCALES.length);
    await context.close();
  });
}

test("a notice's words a page cuts itself are cut as 0.4.0 cut them with no script, and end in an ellipsis on a cut line", async ({
  page,
}) => {
  // AN ELLIPSIS ONLY WHERE THE SCRIPT CUTS THE LINE OR READS IT. 0.4.0 wrote
  // no `text-overflow` on a notice's words, so a page that cut them itself,
  // with an `overflow` of its own, had them cut at their edge, through a
  // letter. Written on every line of one line, the system's ellipsis came to
  // that page with no script and nothing asking for it: "The setting" was
  // drawn "The sett…". So with no script the line is drawn as 0.4.0's rules
  // (`tests/browser/footer-0.4.0.css`) draw it, and the words' overflow and
  // ellipsis are what those rules make them, whatever the page says of their
  // overflow. On a line the script cuts, they end in an ellipsis all the same.
  await page.setViewportSize({ width: 1280, height: 900 });
  const { asIn040 } = sheets();
  await page.route(
    (url) => url.searchParams.has(AS_IN_040),
    (route) => route.fulfill({ status: 200, contentType: "text/css", body: asIn040 }),
  );
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  /** Links the sheet with 0.4.0's bands, or the site's own again, and waits for it. */
  const link = (as040) =>
    page.evaluate(
      ([on, query]) => {
        const sheet = [...document.querySelectorAll('link[rel="stylesheet"]')].find((one) =>
          new URL(one.href).pathname.endsWith("/components.css"),
        );
        if (!sheet) throw new Error("the page links no components.css");
        const to = new URL(sheet.href);
        if (on) to.searchParams.set(query, "");
        else to.searchParams.delete(query);
        if (to.href === sheet.href) throw new Error(`the page already links ${to.href}`);
        return new Promise((done, fail) => {
          sheet.addEventListener("load", done, { once: true });
          sheet.addEventListener("error", () => fail(new Error(`${to.href} did not load`)), { once: true });
          sheet.href = to.href;
        });
      },
      [as040, AS_IN_040],
    );
  const said = "The setting was saved, and every page that shows it was opened again with the new value.";
  for (const [name, rule] of [
    ["nothing of the page's", ""],
    ["the page's own `overflow: hidden` on the words", ".nd-footer-line-said { overflow: hidden; }"],
    ["the page's own `overflow: clip` on the words", ".nd-footer-line-said { overflow: clip; }"],
  ]) {
    await lines(page, 420, [["info", "Saved"]]);
    await noticed(page, 0, glyph, said);
    // THE PAGE'S OWN SHEET, after the system's.
    await page.evaluate((text) => {
      document.querySelector('[data-probe="rule"]')?.remove();
      const sheet = document.createElement("style");
      sheet.dataset.probe = "rule";
      sheet.textContent = text;
      document.head.append(sheet);
    }, rule);
    const line = page.locator('[data-probe="line-0"]');
    const words = line.locator(".nd-footer-line-said");
    const drawn = async () => {
      await frames(page);
      return {
        shot: await line.screenshot(),
        style: await words.evaluate((one) => {
          const style = getComputedStyle(one);
          return { overflowX: style.overflowX, overflowY: style.overflowY, textOverflow: style.textOverflow };
        }),
      };
    };
    const past = await line.evaluate((root) => {
      const range = document.createRange();
      range.selectNodeContents(root.querySelector(".nd-footer-line-said"));
      const notice = root.querySelector(".nd-footer-line-notice").getBoundingClientRect();
      return range.getBoundingClientRect().right - notice.right;
    });
    expect(past, `${name}: the notice fits, so this asks nothing`).toBeGreaterThan(0);

    // WITH NO SCRIPT, as 0.4.0's rules draw it.
    const now = await drawn();
    await link(true);
    const then = await drawn();
    await link(false);
    expect(now.shot.equals(then.shot), `${name}: with no script, the line is drawn otherwise than 0.4.0 drew it`).toBe(
      true,
    );
    expect(await ellipsised(words), `${name}: with no script, the words end in an ellipsis`).toBe(false);
    expect(now.style, `${name}: with no script, the words' overflow and ellipsis are not 0.4.0's`).toEqual(then.style);

    // WITH THE SCRIPT, the line is cut and says so.
    await script(page, "enhanceFooterLines");
    await expect(line, `${name}: the cut notice is not measured`).toHaveAttribute("data-nd-cut", "true");
    await frames(page);
    expect(await ellipsised(words), `${name}: on a line the script cuts, the words end in no ellipsis`).toBe(true);
  }
  await page.evaluate(() => document.querySelector('[data-probe="rule"]')?.remove());
});

test("a notice is cut at a width whichever way it came there", async ({ page }) => {
  // A NOTICE'S WORDS ARE READ WHERE THE ELLIPSIS WOULD END THEM. They end in
  // one only on a line the script cuts or reads, and the script reads the line
  // with `data-nd-measuring`, so it holds them to their own content edge
  // whether the line is cut yet or not. Ended in one on a cut line alone, they
  // were read on a line that fits against the notice's padding edge: words
  // that reach into the notice's end padding and no further were whole when
  // the line came from a wider width and cut when it came from a narrower one,
  // two answers for one width, and the one a reader saw hung on the width
  // before.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const glyph = await page.locator(".nd-footer-line-content > .nd-icon-glyph").first().evaluate((one) => one.outerHTML);
  await lines(page, 900, [["info", "Saved"]]);
  await noticed(page, 0, glyph, "Close the page and every page it opened, then open the help.");
  await script(page, "enhanceFooterLines");
  const line = page.locator('[data-probe="line-0"]');
  const notice = line.locator(".nd-footer-line-notice");
  await line.scrollIntoViewIfNeeded();
  // The footer's width at which the words end half way into the notice's end
  // padding: past their own content edge, where the ellipsis is drawn, and
  // short of the edge the notice cuts at.
  const band = await notice.evaluate((one) => {
    const range = document.createRange();
    range.selectNodeContents(one.querySelector(".nd-footer-line-said"));
    const end = Number.parseFloat(getComputedStyle(one).paddingRight);
    const inner = one.getBoundingClientRect().right - end;
    const footer = one.closest(".nd-footer").getBoundingClientRect().width;
    return { width: footer + (range.getBoundingClientRect().right - inner) - end / 2, end };
  });
  expect(band.end, "the notice has no end padding, so this asks nothing").toBeGreaterThan(1);
  const at = async (inline) => {
    await page.evaluate((width) => {
      document.querySelector('[data-probe="footer"]').style.inlineSize = `${width}px`;
    }, inline);
    await frames(page);
  };
  await expect(line, "the notice at 900 is cut, so this asks nothing").not.toHaveAttribute("data-nd-cut");
  await at(band.width);
  const fromWide = await line.getAttribute("data-nd-cut");
  await at(band.width / 2);
  await expect(line, "the notice at half the width is not cut, so this asks nothing").toHaveAttribute(
    "data-nd-cut",
    "true",
  );
  await at(band.width);
  const fromNarrow = await line.getAttribute("data-nd-cut");
  expect(fromWide, "come to from a wider width, the notice is read otherwise than from a narrower one").toBe(
    fromNarrow,
  );
  expect(fromNarrow, "words past where the ellipsis ends them are not counted").toBe("true");
  expect(await ellipsised(line.locator(".nd-footer-line-said")), "the cut notice ends in no ellipsis").toBe(true);
});
