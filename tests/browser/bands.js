// A released sheet's bands, put in place of the bands the site serves.
//
// A patch release draws the markup of the release before it as that release
// drew it, except for the defect it fixes. Four specs hold that in the
// browser: `footer.spec.js`, a footer line to 0.4.0's rules
// (`tests/browser/footer-0.4.0.css`), what it holds under a notice to
// 0.4.1's (`tests/browser/footer-0.4.1.css`) and an expanded line to 0.4.2's
// (`tests/browser/footer-0.4.2.css`); `focus.spec.js`, an option list to
// 0.4.1's (`tests/browser/option-list-0.4.1.css`); `table-fit.spec.js`,
// every table laid out as `auto`, `scroll` and `stack` to 0.4.2's
// (`tests/browser/table-0.4.2.css`); and `selection.spec.js`, every page a
// sheet that now draws a selection reaches, until something is selected, to
// 0.4.3's (`tests/browser/selection-0.4.3.css`). Each fixture is the bands of the released
// `dist/components.css` that reach what it holds, copied byte for byte. The
// footer and the option list ask that no other band reaches it, so a band
// that changed since is in the comparison or in neither sheet's reach; a
// table's parts are reached by bands of every kind, so `table-fit.spec.js`
// names the bands 0.4.3 changed besides its own and why none reaches one.

import { readFileSync } from "node:fs";

/** Where a band starts: the line `components.css` opens each source's copy with. */
const BAND = /^(?=\/\* --- crates\/noctua-design-styles\/src\/)/m;

/** A sheet's bands, by the source each was copied from, and what comes before the first. */
export function bands(text) {
  const [lead, ...parts] = text.split(BAND);
  const named = parts.map((part) => {
    const name = /^\/\* --- (\S+) ---\n/.exec(part)?.[1];
    if (!name) throw new Error(`a band with no name: ${part.slice(0, 80)}`);
    return [name, part];
  });
  if (new Set(named.map(([name]) => name)).size !== named.length) throw new Error("a band is named twice");
  return { lead, named };
}

/** A fixture's bands, by name: `fixture` is a file beside this one. */
export function released(fixture) {
  return new Map(bands(readFileSync(new URL(`./${fixture}`, import.meta.url), "utf8")).named);
}

/**
 * The sheet the site serves, its bands, and the same sheet with each band of
 * `fixture` (a `Map` from `released`) in place of the band of the same name.
 */
export function servedAndReleased(fixture) {
  const served = readFileSync(new URL("../../docs-site/dist/components.css", import.meta.url), "utf8");
  const { lead, named } = bands(served);
  return { served, named, released: lead + named.map(([name, band]) => fixture.get(name) ?? band).join("") };
}
