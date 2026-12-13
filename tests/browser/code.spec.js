// What a fragment of code inside a sentence is drawn as.
//
// `Code` was a chip: a fill with a step of the scale at each side. The fill is
// a veil, there so a background pattern does not run behind a monospaced face,
// and on the page it stands at 1.06:1 in light and 1.04:1 in dark, which no
// reader sees. So the chip was its padding alone, and a fragment read as a word
// with a space before and after it that the sentence does not have.
//
// It is not made a chip that shows. `NOCTUA.md §9.7` puts text on the
// background with nothing decorative around it, and the monospaced face
// already says that the words are code. So the fragment's box is its words,
// and the sentence spaces it as it spaces any other word.

import { expect, test } from "@playwright/test";

import { OFFERED, showParts, url, walker } from "./pages.js";

// Every walk in this file declares its tests through this line, so that a
// report names this file rather than `pages.js` (`walker` says why).
const walk = walker((title, fn) => test(title, fn));

walk(
  "a fragment of code is as wide as its words",
  {
    axes: { locale: OFFERED },
    title: ({ locale }) => `a fragment of code is as wide as its words, in ${locale}`,
    // A walk that found no fragment anywhere passes every page.
    tally: (counts, { locale }) => {
      expect(
        counts.reduce((sum, count) => sum + count, 0),
        `no fragment of code was measured in ${locale}`,
      ).toBeGreaterThan(20);
    },
  },
  async ({ page, path, locale }) => {
    await page.goto(url(path, locale));
    await showParts(page);
    const wider = await page.evaluate(() => {
      const found = [];
      let measured = 0;
      const range = document.createRange();
      for (const code of document.querySelectorAll(".nd-code-inline")) {
        const boxes = [...code.getClientRects()];
        if (boxes.length === 0) continue;
        range.selectNodeContents(code);
        const words = [...range.getClientRects()].filter((rect) => rect.width > 0);
        if (words.length === 0) continue;
        measured += 1;
        // A fragment the page lays out as a block of its own, such as an
        // icon's name centred under it, is as wide as the page makes it, and
        // what is asked of it is that the stylesheet keeps no room inside it.
        const style = getComputedStyle(code);
        if (style.display !== "inline") {
          const start = Number.parseFloat(style.paddingLeft);
          const end = Number.parseFloat(style.paddingRight);
          if (start > 0 || end > 0)
            found.push(`${code.textContent.trim().slice(0, 40)}: padding ${start}px and ${end}px`);
          continue;
        }
        // The first piece of the box against the first words in it, and the
        // last against the last: a fragment broken over two lines is two
        // pieces, and only its ends had the room.
        const start = words[0].left - boxes[0].left;
        const end = boxes.at(-1).right - words.at(-1).right;
        if (Math.abs(start) > 0.5 || Math.abs(end) > 0.5) {
          found.push(
            `${code.textContent.trim().slice(0, 40)}: ${start.toFixed(1)}px before, ${end.toFixed(1)}px after`,
          );
        }
      }
      return { found, measured };
    });
    expect(wider.found, "fragments of code with room beside their words").toEqual([]);
    return wider.measured;
  },
);
