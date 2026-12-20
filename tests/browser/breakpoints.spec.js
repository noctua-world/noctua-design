// A breakpoint is where it was under a zoom only where a page asks.
//
// WebKit reads a `rem` in a media query at the zoom it draws the page at, and
// the window's width and a pixel at none, so under a zoom of 1.75 every media
// query of the system's switched at 1.75 times its width. A page that wants
// the components to switch at their width under any zoom asks for it,
// `data-nd-page-breakpoints="px"`, and each rule in a media query in `rem` has
// a twin in pixels that only such a page reads, while the rule itself is kept
// from it (`AGENTS.md`, "A breakpoint is where it was under a zoom only where
// a page asks"; `gates::zoom_twin` holds the twins to their blocks, rule for
// rule). A page that says its zoom, `data-nd-page-zoom`, as 0.4.1 told it to
// for its glyphs, and asks nothing reads 0.4.1's queries, so its own media
// queries in `rem` switch with the components' as they did in 0.4.1. A
// container query has no twin: WebKit zooms a container's width as it zooms
// a `rem`, so every page reads each as 0.4.1 wrote it, and a twin in pixels
// would switch at the breakpoint over the zoom.
//
// WHAT CHROMIUM CAN SHOW, which zooms nothing a page says: that a page that
// says nothing, and one that says its zoom and asks nothing, read 0.4.1's
// queries, at the reader's own font size; that a page that asks switches its
// media queries where a page at sixteen pixels to the `rem` does, whatever
// font size the reader sets; and that its containers are a page's that says
// nothing, at every width. WebKitGTK, where the zoom is, is not in this
// suite: its switches were read in WebKitGTK 2.52 by hand, at a zoom of 0.75,
// 1.5 and 1.75 said and unsaid, each container sized by what holds it, as
// every component sizes its own. This spec gives each container a length of
// its own, which Chromium reads as any other, and which WebKitGTK reads
// unzoomed (`AGENTS.md`).

import { expect, test } from "@playwright/test";

import { released, servedAndReleased } from "./bands.js";
import { PAGE, url } from "./pages.js";

/** The bands of 0.4.1's sheet that reach the components below (`tests/browser/breakpoints-0.4.1.css`). */
const V041 = released("breakpoints-0.4.1.css");

/** The query a page asks for the sheet with 0.4.1's bands in place of the site's. */
const AS_IN_041 = "nd-as-in-0.4.1";

/**
 * Every part a width query of the system's reaches, as each component's
 * markup writes it, with nothing a script adds but what the queries ask for:
 * a dialog and its body, the search's hotkey in the control that opens it,
 * its panel over the page and its dialog, a task flow, two months of a date
 * picker, a panel and a tag picker's panel, a split pane by pane, and a table
 * laid out on its own, one in rows and one in a grid.
 */
const FIXTURE = `
  <dialog class="nd-dialog-surface" open><div class="nd-dialog-body">A body</div></dialog>
  <button class="nd-search-open" type="button">Search <kbd class="nd-search-hotkey">/</kbd></button>
  <div class="nd-search" data-nd-presentation="popover" data-nd-enhanced>
    <div class="nd-search-panel"><a class="nd-search-result" href="#">A result</a></div>
  </div>
  <dialog class="nd-search-dialog" open>A search</dialog>
  <div class="nd-task-flow">
    <div class="nd-task-flow-body">
      <div class="nd-task-flow-progress">1 of 2</div>
      <div class="nd-task-flow-task">A task</div>
      <ol class="nd-task-flow-list"><li>One</li><li>Two</li></ol>
    </div>
  </div>
  <div class="nd-date-picker">
    <table class="nd-date-picker-pane"><tbody><tr><td>1</td></tr></tbody></table>
    <table class="nd-date-picker-pane"><tbody><tr><td>1</td></tr></tbody></table>
  </div>
  <div class="nd-panel">A panel</div>
  <div class="nd-panel nd-tag-picker-panel">Tags</div>
  <div class="nd-split" data-nd-collapse="none" style="--nd-split-value: 40">
    <div class="nd-split-track">
      <div class="nd-split-pane" data-nd-side="start">Start</div>
      <div class="nd-split-handle" role="separator" aria-valuenow="0"></div>
      <div class="nd-split-pane" data-nd-side="end">End</div>
    </div>
  </div>
  <div class="nd-split" data-nd-collapse="none" style="--nd-split-value: 60">
    <div class="nd-split-track">
      <div class="nd-split-pane" data-nd-side="start">Start</div>
      <div class="nd-split-handle" role="separator" aria-valuenow="100"></div>
      <div class="nd-split-pane" data-nd-side="end">End</div>
    </div>
  </div>
  ${["rows", "grid"]
    .map(
      (rules) => `
  <div class="nd-table-scroll">
    <table class="nd-table" data-nd-layout="auto" data-nd-rules="${rules}" data-nd-density="compact">
      <caption class="nd-table-caption">A table</caption>
      <thead><tr class="nd-table-row"><th class="nd-table-header-cell" data-nd-align="end">Name</th><th class="nd-table-header-cell" data-nd-align="center">Sum</th></tr></thead>
      <tbody><tr class="nd-table-row">
        <td class="nd-table-cell nd-table-pinned" data-nd-align="numeric"><span class="nd-table-label">Name</span>1</td>
        <td class="nd-table-cell" data-nd-align="center"><span class="nd-table-label">Sum</span>2</td>
      </tr></tbody>
      <tfoot><tr class="nd-table-row"><td class="nd-table-cell">All</td><td class="nd-table-cell">3</td></tr></tfoot>
    </table>
  </div>`,
    )
    .join("")}
`;

/** The parts whose width is the container's, for a container query. */
const CONTAINERS = ".nd-search-open, .nd-task-flow, .nd-split, .nd-table-scroll";

/** A reader's font sizes, in pixels: under the default, the default, and over it. */
const FONTS = [12, 16, 20];

/** The widths read: one under and at each switch, of `sm` and `md`, at each font size. */
const WIDTHS = [...new Set(FONTS.flatMap((font) => [30 * font - 1, 30 * font, 48 * font - 1, 48 * font]))].sort(
  (a, b) => a - b,
);

/**
 * Opens the components at a reader's font size, with the site's sheets, the
 * sheet with 0.4.1's bands where `as041`, the page saying its zoom where
 * `said`, and asking for breakpoints in pixels where `asks`.
 */
async function openAt(page, { font, as041, said, asks }) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.enable");
  await cdp.send("Page.setFontSizes", { fontSizes: { standard: font } });
  await page.goto(url(PAGE.intro));
  const sheets = await page.evaluate(() =>
    [...document.querySelectorAll('link[rel="stylesheet"]')]
      .map((one) => one.href)
      .filter((href) => !new URL(href).pathname.endsWith("/assets/shell.css")),
  );
  const links = sheets
    .map((href) => {
      const to = new URL(href);
      if (as041 && to.pathname.endsWith("/components.css")) to.searchParams.set(AS_IN_041, "");
      return `<link rel="stylesheet" href="${to.href}">`;
    })
    .join("");
  const root = `${asks ? ' data-nd-page-breakpoints="px"' : ""}${said ? ' data-nd-page-zoom="1.5" style="--nd-page-zoom: 1.5"' : ""}`;
  await page.setContent(`<!DOCTYPE html><html lang="en" dir="ltr"${root}><head>${links}</head><body>${FIXTURE}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
}

/**
 * What the served sheet's width queries hold, read in the page: every rule of
 * one, with its query, whether it is a container's and what it declares; the
 * rules a page reads that reach no part here (`asks`: a page that asks for
 * breakpoints in pixels, which reads a media query's twin in pixels and a
 * container query in `rem`, where any other page reads both in `rem`); and how
 * many rules each kind of query holds in each unit.
 */
async function widthRules(page, asks) {
  return page.evaluate((asks) => {
    const sheet = [...document.styleSheets].find((one) => one.href && new URL(one.href).pathname.endsWith("/components.css"));
    const rules = [];
    const walk = (list, inside) => {
      for (const rule of list) {
        const query = rule.conditionText ?? null;
        const width = query && /min-width/.test(query) ? { query, container: rule instanceof CSSContainerRule } : inside;
        if (rule.selectorText !== undefined && width) rules.push({ ...width, selector: rule.selectorText, declares: [...rule.style] });
        if (rule.cssRules) walk(rule.cssRules, width);
      }
    };
    walk(sheet.cssRules, null);
    const read = rules.filter(({ query, container }) => (asks && !container ? /px/ : /rem/).test(query));
    const count = (kind, unit) => rules.filter(({ query, container }) => container === kind && unit.test(query)).length;
    return {
      rules: rules.length,
      unreached: read.filter(({ selector }) => !document.querySelector(selector)).map(({ query, selector }) => `${query}: ${selector}`),
      declared: [...new Set(rules.flatMap(({ declares }) => declares))],
      inRem: rules.filter(({ query }) => /rem/.test(query)).length,
      mediaInRem: count(false, /rem/),
      mediaInPixels: count(false, /px/),
      containersInRem: count(true, /rem/),
      containersInPixels: count(true, /px/),
    };
  }, asks);
}

/**
 * What a width query declares that says it switched: all of it but a length
 * the engine resolves against the window or the container, a box's size, its
 * place in a placed box or a grid's tracks, which change at every width.
 */
const SWITCHED = (name) =>
  !/^(width|height|inline-size|block-size|min-|max-|left|right|top|bottom|inset|grid-template)/.test(name);

/**
 * What the components are, at each width: with the window at the width and
 * each container at the one under every switch (`media`), and with the window
 * wide and each container's content at the width (`container`). For each part,
 * every longhand the engine computes but a custom property, as one string,
 * and apart from it the properties a width query declares that say whether it
 * switched (`SWITCHED`).
 */
async function readAt(page, declared) {
  const reads = { media: [], container: [] };
  for (const sweep of ["media", "container"]) {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width: sweep === "media" ? width : 1600, height: 900 });
      const read = await page.evaluate(
        ([inside, containers, properties]) => {
          for (const one of document.querySelectorAll(containers)) {
            one.style.boxSizing = "content-box";
            one.style.paddingInline = "0";
            one.style.borderInlineWidth = "0";
            one.style.inlineSize = `${inside}px`;
          }
          const parts = [...document.body.querySelectorAll("*")];
          return parts.map((part) => {
            const style = getComputedStyle(part);
            const all = [...style]
              .filter((name) => !name.startsWith("--"))
              .map((name) => `${name}: ${style.getPropertyValue(name)}`)
              .join("; ");
            return {
              part: `${part.tagName.toLowerCase()}.${[...part.classList].join(".")}`,
              all,
              switched: properties.map((name) => style.getPropertyValue(name)).join("; "),
            };
          });
        },
        [sweep === "media" ? 300 : width, CONTAINERS, declared],
      );
      reads[sweep].push({ width, read });
    }
  }
  return reads;
}

/** The longhands two reads of a part differ in, each with both values. */
const differ = (one, two) => {
  const then = new Map(two.split("; ").map((pair) => pair.split(": ")));
  return one
    .split("; ")
    .map((pair) => pair.split(": "))
    .filter(([name, value]) => then.get(name) !== value)
    .map(([name, value]) => `${name}: ${value}, not ${then.get(name)}`);
};

/** The widths a read's switches change between, in the sweep's order. */
const switches = (reads) =>
  reads.slice(1).flatMap((now, index) => {
    const then = reads[index];
    return now.read.some((part, at) => part.switched !== then.read[at].switched) ? [`${then.width}-${now.width}`] : [];
  });

test("a page that says nothing reads 0.4.1's breakpoints, and a page that asks for breakpoints in pixels switches its media queries at sixteen pixels to the rem", async ({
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
  const others = named.filter(([name]) => !V041.has(name));
  let asked = 0;
  const reads = new Map();
  for (const font of FONTS) {
    for (const [name, at] of [
      ["says nothing", { as041: false, said: false }],
      ["says nothing, with 0.4.1's bands", { as041: true, said: false }],
      ["asks for breakpoints in pixels", { as041: false, said: true, asks: true }],
    ]) {
      const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
      const page = await context.newPage();
      await page.route(
        (address) => address.searchParams.has(AS_IN_041),
        (route) => {
          asked += 1;
          return route.fulfill({ status: 200, contentType: "text/css", body: as041 });
        },
      );
      await openAt(page, { font, ...at });
      // EVERY RULE OF A WIDTH QUERY REACHES A PART HERE, and the properties
      // they declare are the ones a switch is read by.
      const seen = await widthRules(page, at.asks);
      if (!at.as041) {
        expect(seen.unreached, `${font}px, ${name}: rules of a width query this page reaches no part with`).toEqual([]);
        expect(seen.inRem, "the sheet holds few rules in width queries in rem").toBeGreaterThanOrEqual(30);
        expect(seen.mediaInRem, "the sheet holds few rules in media queries in rem").toBeGreaterThan(5);
        expect(seen.mediaInPixels, "each rule in a media query in rem has its twin in pixels").toBe(seen.mediaInRem);
        expect(seen.containersInRem, "the sheet holds few rules in container queries in rem").toBeGreaterThan(10);
        expect(seen.containersInPixels, "a container query has no twin in pixels").toBe(0);
      }
      // AND NO OTHER BAND REACHES WHAT IS READ.
      if (font === 16 && !at.as041) {
        const reached = await page.evaluate((bands) => {
          const parts = [document.documentElement, document.body, ...document.body.querySelectorAll("*")];
          const found = [];
          let count = 0;
          for (const [band, text] of bands) {
            const sheet = new CSSStyleSheet();
            sheet.replaceSync(text);
            const walk = (rules) => {
              for (const rule of rules) {
                if (rule.selectorText !== undefined) {
                  const selector = rule.selectorText.replace(/::[\w-]+(?:\([^()]*\))?/g, "");
                  if (selector.trim() !== "") {
                    count += 1;
                    for (const part of parts) {
                      let hit = false;
                      try {
                        hit = part.matches(selector);
                      } catch {
                        found.push(`${band}: \`${selector}\` cannot be asked`);
                      }
                      if (hit) found.push(`${band}: \`${selector}\` reaches ${part.tagName.toLowerCase()}.${[...part.classList].join(".")}`);
                    }
                  }
                }
                if (rule.cssRules) walk(rule.cssRules);
              }
            };
            walk(sheet.cssRules);
          }
          return { found: [...new Set(found)], count };
        }, others);
        expect(reached.found.slice(0, 20), `${name}: a band not in breakpoints-0.4.1.css reaches a part (${reached.found.length})`).toEqual([]);
        expect(reached.count, "no rule of another band was asked").toBeGreaterThan(1000);
      }
      reads.set(`${font} ${name}`, await readAt(page, seen.declared.filter(SWITCHED)));
      await context.close();
    }
  }
  expect(asked, "the sheet with 0.4.1's bands was not loaded once a font size").toBe(FONTS.length);

  for (const font of FONTS) {
    const unsaid = reads.get(`${font} says nothing`);
    const then = reads.get(`${font} says nothing, with 0.4.1's bands`);
    const asked = reads.get(`${font} asks for breakpoints in pixels`);
    for (const sweep of ["media", "container"]) {
      // A PAGE THAT SAYS NOTHING IS 0.4.1'S, every longhand of every part.
      unsaid[sweep].forEach(({ width, read }, index) => {
        read.forEach((part, at) => {
          expect(differ(part.all, then[sweep][index].read[at].all), `${font}px, ${sweep} at ${width}: ${part.part}, as 0.4.1's bands draw it`).toEqual([]);
        });
      });
      // AND IT SWITCHES AT THE READER'S FONT SIZE, which says this asks
      // something: `sm` at 30 of it and `md` at 48 in the window, and `sm` in a
      // container.
      const sm = `${30 * font - 1}-${30 * font}`;
      const md = `${48 * font - 1}-${48 * font}`;
      expect(switches(unsaid[sweep]), `${font}px, ${sweep}: where a page that says nothing switches`).toEqual(
        sweep === "media" ? [sm, md] : [sm],
      );
      // A PAGE THAT ASKS FOR BREAKPOINTS IN PIXELS SWITCHES ITS MEDIA QUERIES
      // AT SIXTEEN PIXELS TO THE REM, at any font size a reader sets, and
      // nowhere else, and its containers where a page that says nothing does.
      expect(switches(asked[sweep]), `${font}px, ${sweep}: where a page that asks for breakpoints in pixels switches`).toEqual(
        sweep === "media" ? ["479-480", "767-768"] : [sm],
      );
      // AND ITS CONTAINERS ARE A PAGE'S THAT SAYS NOTHING, every longhand of
      // every part at every width, the window wide enough that every media
      // query has switched on both.
      if (sweep === "container") {
        asked.container.forEach(({ width, read }, index) => {
          read.forEach((part, at) => {
            expect(differ(part.all, unsaid.container[index].read[at].all), `${font}px, container at ${width}: ${part.part}, asked, as unsaid`).toEqual([]);
          });
        });
      }
      // AND IT IS DRAWN AS A PAGE THAT SAYS NOTHING where neither has
      // switched or both have: every longhand of every part, at the narrowest
      // width and the widest.
      for (const index of [0, WIDTHS.length - 1]) {
        asked[sweep][index].read.forEach((part, at) => {
          expect(differ(part.all, unsaid[sweep][index].read[at].all), `${font}px, ${sweep} at ${WIDTHS[index]}: ${part.part}, asked, as unsaid`).toEqual([]);
        });
      }
    }
  }
  // AT THE DEFAULT FONT SIZE A PAGE THAT ASKS FOR BREAKPOINTS IN PIXELS IS A
  // PAGE THAT SAYS NOTHING, at every width read.
  for (const sweep of ["media", "container"]) {
    reads.get("16 asks for breakpoints in pixels")[sweep].forEach(({ width, read }, index) => {
      read.forEach((part, at) => {
        expect(differ(part.all, reads.get("16 says nothing")[sweep][index].read[at].all), `at the default font size, ${sweep} at ${width}: ${part.part}, asked, as unsaid`).toEqual([]);
      });
    });
  }
});

// A PAGE THAT SAYS ITS ZOOM AND ASKS NOTHING IS 0.4.1'S. 0.4.1 told a page
// WebKit zooms to say so for its glyphs, and there its own media queries in
// `rem` switched with the components' at the zoom times their width. Had the
// attribute moved the components' queries to pixels, the two would switch
// apart until the page rewrote its own: in WebKitGTK 2.52.4 under 1.75 a
// panel took its place at 480 and a page's query at `30rem` at 840. So the
// zoom said moves no breakpoint, and in Chromium, at every font size a reader
// sets, such a page draws every longhand of every part a width query reaches
// as 0.4.1's bands draw it on the same page.
test("a page that says its zoom and asks nothing reads 0.4.1's breakpoints, at its reader's font size", async ({ browser }) => {
  test.setTimeout(240_000);
  const { released: as041 } = servedAndReleased(V041);
  let asked = 0;
  const reads = new Map();
  for (const font of FONTS) {
    for (const [name, at] of [
      ["says its zoom", { as041: false, said: true, asks: false }],
      ["says its zoom, with 0.4.1's bands", { as041: true, said: true, asks: false }],
    ]) {
      const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
      const page = await context.newPage();
      await page.route(
        (address) => address.searchParams.has(AS_IN_041),
        (route) => {
          asked += 1;
          return route.fulfill({ status: 200, contentType: "text/css", body: as041 });
        },
      );
      await openAt(page, { font, ...at });
      const seen = await widthRules(page, false);
      if (!at.as041) {
        expect(seen.unreached, `${font}px, ${name}: rules of a width query this page reaches no part with`).toEqual([]);
        expect(seen.mediaInPixels, "the served sheet holds the twins this page is kept from").toBeGreaterThan(5);
      }
      reads.set(`${font} ${name}`, await readAt(page, seen.declared.filter(SWITCHED)));
      await context.close();
    }
  }
  expect(asked, "the sheet with 0.4.1's bands was not loaded once a font size").toBe(FONTS.length);

  for (const font of FONTS) {
    const said = reads.get(`${font} says its zoom`);
    const then = reads.get(`${font} says its zoom, with 0.4.1's bands`);
    for (const sweep of ["media", "container"]) {
      // EVERY LONGHAND OF EVERY PART, at every width, as 0.4.1's bands draw
      // it on a page that says its zoom.
      said[sweep].forEach(({ width, read }, index) => {
        read.forEach((part, at) => {
          expect(differ(part.all, then[sweep][index].read[at].all), `${font}px, ${sweep} at ${width}: ${part.part}, said, as 0.4.1's bands draw it`).toEqual([]);
        });
      });
      // AND IT SWITCHES AT THE READER'S FONT SIZE, as a page's own query in
      // `rem` does: `sm` at 30 of it and `md` at 48 in the window, and `sm` in
      // a container.
      const sm = `${30 * font - 1}-${30 * font}`;
      const md = `${48 * font - 1}-${48 * font}`;
      expect(switches(said[sweep]), `${font}px, ${sweep}: where a page that says its zoom and asks nothing switches`).toEqual(
        sweep === "media" ? [sm, md] : [sm],
      );
    }
  }
});
