// A heading's words, and an option's, break at a hyphen where a page asks.
//
// `data-nd-page-hyphens="auto"`, on an element around the components, gives a
// heading, an option's name and its detail `hyphens: auto`, and the code they
// hold `hyphens: manual` back, since a hyphen drawn in code is a character the
// code does not have. Code anywhere else under the ask is given nothing, and
// inherits the page's own `hyphens` as with no ask. A page that does not ask
// draws every part as 0.4.2 did:
// each inherits the page's own `hyphens`, the code in it too, whether the page
// sets none or sets `auto` around it. Each part keeps `overflow-wrap: anywhere`, so no box is wider or narrower at
// its least than in 0.4.2, which this file measures with the ask and without.
//
// WHAT IS NOT ASKED HERE: where a word breaks. Hyphenation is the engine's,
// from a dictionary for the element's language, and neither the Chromium the
// suite runs nor WebKitGTK on a machine without one has any, so the breaks
// are drawn as without the ask there. What is asked is what each part is
// given, and that the ask reaches no part outside the element that asks.

import { expect, test } from "@playwright/test";

import { LOCALES, OFFERED, PAGE, showParts, url } from "./pages.js";

/** The parts the ask reaches, by class. */
const KINDS = ["nd-heading", "nd-option-item-label", "nd-option-item-detail"];
const PARTS = KINDS.map((kind) => `.${kind}`).join(", ");

/** Each part's `hyphens`, `overflow-wrap`, least width, and the `hyphens` of the code in it. */
function read(page) {
  return page.evaluate(([selector, kinds]) => [...document.querySelectorAll(selector)].map((part) => {
    const style = getComputedStyle(part);
    // Its least width: its box at `min-content`, in fractions of a pixel, put back after.
    const before = part.style.inlineSize;
    part.style.inlineSize = "min-content";
    const least = part.getBoundingClientRect().width;
    part.style.inlineSize = before;
    const kind = kinds.find((name) => part.classList.contains(name));
    return {
      kind,
      part: `${kind} "${part.textContent.trim().slice(0, 32)}"`,
      hyphens: style.hyphens,
      wrap: style.overflowWrap,
      least,
      code: [...part.querySelectorAll(".nd-code-inline")].map((code) => getComputedStyle(code).hyphens),
      lang: part.closest("[lang]")?.getAttribute("lang") ?? "",
    };
  }), [PARTS, KINDS]);
}

/** The pages, and the parts each shows: `PAGE.component` is the heading's page. */
const PAGES = [
  [PAGE.component, ["nd-heading"]],
  [PAGE.optionList, ["nd-option-item-label", "nd-option-item-detail"]],
];

for (const locale of LOCALES) {
  for (const [slug, shown] of PAGES) {
    test(`${locale} ${slug}: a heading's and an option's words break at a hyphen only where a page asks`, async ({ page }) => {
      await page.goto(url(slug, locale));
      await showParts(page);
      await page.evaluate(() => document.fonts.ready);
      // THE PAGE TELLS THE ASK, in the language a reader reads it in, in the
      // docs of the part it reaches: where a reader looks for why a word
      // breaks. Told only in the READMEs, it was on no page of the site and
      // had no Portuguese.
      if (OFFERED.includes(locale)) {
        const told = await page.evaluate(() => ({
          lang: document.documentElement.lang,
          code: [...document.querySelectorAll("main .nd-message code")].map((code) => code.textContent.trim()),
        }));
        expect(told.lang).toBe(locale);
        expect(told.code, `the ask, in a doc of ${slug} in ${locale}`).toContain('data-nd-page-hyphens="auto"');
      }
      // A fragment of code in the first heading and the first name of each
      // kind, as a page writes one, so the code's own rule is read.
      await page.evaluate(([selector, kinds]) => {
        const seen = new Set();
        for (const part of document.querySelectorAll(selector)) {
          const kind = kinds.find((name) => part.classList.contains(name));
          if (seen.has(kind)) continue;
          seen.add(kind);
          const code = document.createElement("code");
          code.className = "nd-code-inline";
          code.textContent = "commands.dispatch";
          part.append(" ", code);
        }
      }, [PARTS, KINDS]);

      const unasked = await read(page);
      const kinds = new Set(unasked.map(({ kind }) => kind));
      expect(PAGE.component).toBe("heading/");
      for (const kind of shown) expect(kinds.has(kind), `a ${kind} on ${slug}`).toBe(true);
      for (const part of unasked) {
        expect(part.hyphens, `${part.part}, unasked`).toBe("manual");
        expect(part.wrap, `${part.part}, unasked`).toBe("anywhere");
        expect(part.code.every((hyphens) => hyphens === "manual"), `the code in ${part.part}, unasked`).toBe(true);
        // A dictionary is for a language, so the part says one.
        expect(part.lang, `${part.part}'s language`).toBe(locale);
      }

      // A PAGE'S OWN `hyphens`, AND NO ASK. `manual` above is also what every
      // part inherits on a page that sets none, so a rule that wrote `manual`
      // with no ask passed there: Code's, ungated, drew every fragment of code
      // in a heading of a 0.4.2 page whose sheet says `hyphens: auto` around it
      // as `manual`. With the page's own `auto` on its body, every part and the
      // code in it inherit it, as in 0.4.2.
      await page.evaluate(() => document.body.style.setProperty("hyphens", "auto"));
      const own = await read(page);
      expect(own.length).toBe(unasked.length);
      for (const part of own) {
        expect(part.hyphens, `${part.part}, the page's own auto, unasked`).toBe("auto");
        expect(
          part.code.every((hyphens) => hyphens === "auto"),
          `the code in ${part.part}, the page's own auto, unasked`,
        ).toBe(true);
      }
      expect(own.filter((part) => part.code.length > 0).length, "no code is read, so this asks nothing").toBe(kinds.size);
      await page.evaluate(() => document.body.style.removeProperty("hyphens"));

      // Asked on the first example's stage: what is in it hyphenates, what is not does not.
      const marked = await page.evaluate((selector) => {
        const stage = [...document.querySelectorAll(".nd-example-stage")].find((s) => s.querySelector(selector));
        stage.setAttribute("data-nd-page-hyphens", "auto");
        return [...document.querySelectorAll(selector)].map((part) => stage.contains(part));
      }, PARTS);
      expect(marked.some(Boolean), "a stage that holds a part").toBe(true);
      expect(marked.some((inside) => !inside), "a part outside that stage").toBe(true);
      const some = await read(page);
      some.forEach((part, index) => {
        expect(part.hyphens, `${part.part}, ${marked[index] ? "inside" : "outside"} the stage that asks`).toBe(marked[index] ? "auto" : "manual");
        expect(part.code.every((hyphens) => hyphens === "manual"), `the code in ${part.part}, asked around it`).toBe(true);
      });

      // Asked on the root: every part hyphenates, and none is wider or narrower at its least.
      await page.evaluate(() => document.documentElement.setAttribute("data-nd-page-hyphens", "auto"));
      const asked = await read(page);
      expect(asked.length).toBe(unasked.length);
      asked.forEach((part, index) => {
        expect(part.hyphens, `${part.part}, asked`).toBe("auto");
        expect(part.wrap, `${part.part}, asked`).toBe("anywhere");
        expect(part.code.every((hyphens) => hyphens === "manual"), `the code in ${part.part}, asked`).toBe(true);
        expect(part.code.length, `the code in ${part.part}`).toBe(unasked[index].code.length);
        expect(Math.abs(part.least - unasked[index].least), `${part.part}'s least width, asked against unasked`).toBeLessThan(0.01);
      });
      // The code is on the parts it was put in: one of each kind.
      expect(asked.filter((part) => part.code.length > 0).length).toBe(kinds.size);

      // AND THE ASK REACHES NO CODE BUT THE CODE IN THOSE PARTS. With the
      // page's own `auto` on its body again, every fragment of code under the
      // ask and outside the parts inherits it, as with no ask: one in a
      // paragraph of the stage that asks, and every one the page draws. Code's
      // rule gated on the ask alone drew each of them `manual`, the page's own
      // prose included, which the ask does not say it reaches.
      const code = await page.evaluate((selector) => {
        document.body.style.setProperty("hyphens", "auto");
        const stage = document.querySelector('.nd-example-stage[data-nd-page-hyphens="auto"]');
        const paragraph = document.createElement("p");
        const placed = document.createElement("code");
        placed.className = "nd-code-inline";
        placed.textContent = "commands.dispatch";
        paragraph.append(placed);
        stage.append(paragraph);
        const out = [...document.querySelectorAll(".nd-code-inline")].map((one) => ({
          held: one.closest(selector) !== null,
          placed: one === placed,
          hyphens: getComputedStyle(one).hyphens,
          text: one.textContent.trim().slice(0, 32),
        }));
        paragraph.remove();
        document.body.style.removeProperty("hyphens");
        return out;
      }, PARTS);
      const held = code.filter((one) => one.held);
      const free = code.filter((one) => !one.held);
      expect(held.length, "the code put in the parts").toBe(kinds.size);
      expect(free.filter((one) => one.placed).length, "the code put in the stage that asks, outside the parts").toBe(1);
      expect(free.length, "no code the page draws outside the parts, so this asks little").toBeGreaterThan(1);
      for (const one of held) expect(one.hyphens, `"${one.text}" in a part, asked, the page's own auto`).toBe("manual");
      for (const one of free) {
        expect(one.hyphens, `"${one.text}" outside the parts, asked, the page's own auto`).toBe("auto");
      }
    });
  }
}
