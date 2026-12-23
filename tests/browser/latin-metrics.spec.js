// Every default face sets Latin as 0.4.3's did.
//
// 0.4.4 cut the nine default faces again, to carry the combining marks a
// decomposed Latin letter needs (`spec/fonts.toml`, `latin`), and a recut face
// is new bytes in the default payload of every page. A Latin line must not
// move with them: the advance of every character 0.4.3's `latin` held, what
// every ordered pair of them kerns and the line's ascent and descent, at every
// weight the type tokens name, are what 0.4.3's faces measured
// (`latin-metrics-0.4.3.js`). `measure` in `latin-metrics.js` says how, and
// why only the characters each face maps.

import { test, expect } from "@playwright/test";
import { ANY, url } from "./pages.js";
import { expand, measure } from "./latin-metrics.js";
import { FACES } from "./latin-metrics-0.4.3.js";

/** A code point as the Unicode standard writes it. */
const named = (point) => `U+${point.toString(16).toUpperCase().padStart(4, "0")}`;

for (const [file, face] of Object.entries(FACES)) {
  test(`${file} sets Latin as 0.4.3's did`, async ({ page }) => {
    // Every ordered pair of some 470 characters, at up to four weights.
    test.setTimeout(120_000);
    const held = expand(face);
    await page.goto(url(ANY));
    const moved = [];
    for (const weight of face.weights) {
      const was = held.byWeight[weight];
      const is = await measure(
        page,
        `/assets/fonts/${file}`,
        { style: face.style, weight, variable: face.variable },
        held.points,
      );
      for (const side of ["ascent", "descent"]) {
        if (is[side] !== was[side]) moved.push(`at ${weight}, the line's ${side} is ${is[side]}, not ${was[side]}`);
      }
      held.points.forEach((point, i) => {
        if (is.advances[i] !== was.advances[i]) {
          moved.push(`at ${weight}, ${named(point)} advances ${is.advances[i]}, not ${was.advances[i]}`);
        }
      });
      held.points.forEach((first, i) =>
        held.points.forEach((second, j) => {
          if (is.kerning[i][j] !== was.kerning[i][j]) {
            moved.push(
              `at ${weight}, ${named(first)} before ${named(second)} kerns ${is.kerning[i][j]}, not ${was.kerning[i][j]}`,
            );
          }
        }),
      );
    }
    expect(moved.slice(0, 40), `${moved.length} of ${file}'s Latin numbers are not 0.4.3's`).toEqual([]);
  });
}
