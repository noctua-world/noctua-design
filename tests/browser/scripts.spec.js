// Every script renders, and the fallback fires exactly where it should.
//
// `NOCTUA.md §7.3.1` is the reason Noto was chosen over any other family. This
// file is where that reason is checked rather than asserted: fourteen scripts,
// each rendered and each measured for tofu.
//
// # Why width, and not a font-loading API
//
// There is no way to ask a browser "did you render .notdef". What there is: a
// tofu box is a fixed-width rectangle, so a string of them has a width that
// scales exactly with its character count and does not change when the font
// stack changes. Real glyphs do neither. Measuring the rendered width against
// the same string in a font that definitely lacks the script separates the two.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { test, expect } from "@playwright/test";
import { ANY, PAGE, url } from "./pages.js";
import { charactersOf } from "./woff2.js";

/** The rendered width of a string in a given stack, in CSS pixels. */
async function widthIn(page, text, family) {
  return page.evaluate(
    ([text, family]) => {
      const probe = document.createElement("span");
      probe.textContent = text;
      // A measuring probe, deliberately outside the token system: 64px is a
      // measurement rig, not a design decision, and the family is the variable
      // under test — binding either to a token would measure the token instead
      // of the question.
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-size:64px;font-family:${family}`; // allow-literal: see above
      document.body.appendChild(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    },
    [text, family],
  );
}

test("no script renders as tofu", async ({ page }) => {
  await page.goto(url(PAGE.typography));
  await page.waitForLoadState("networkidle");

  const samples = await page.locator("[data-nd-script]").evaluateAll((els) =>
    els.map((el) => ({
      id: el.dataset.ndScript,
      ideographic: el.querySelector(".nd-script-sample").dataset.ndIdeographic === "true",
      text: el.querySelector(".nd-script-sample").textContent,
    })),
  );
  expect(samples.length, "the script table did not render").toBe(14);

  // Every one of the fourteen, with no exemptions. Until the eleven script
  // faces were subset into assets/fonts/ this loop ran over four of them and
  // the other ten were a documented gap; that gap is closed, so the loop is
  // the whole table again.
  for (const sample of samples) {
    const real = await widthIn(page, sample.text, "var(--noctua-font-sans)");
    expect(real, `${sample.id} rendered nothing at all`).toBeGreaterThan(0);

    // `document.fonts.check` is the question actually being asked: can a loaded
    // face render this text. Width alone cannot answer it for CJK, because an
    // ideograph is exactly 1em wide and so is the browser's tofu box — the two
    // measure identical, and an earlier version of this test called a correctly
    // rendered Chinese line tofu on that basis.
    const covered = await page.evaluate(
      ([text]) => {
        const stack = getComputedStyle(document.body).fontFamily;
        return stack
          .split(",")
          .map((f) => f.trim())
          .some((family) => {
            try {
              return document.fonts.check(`64px ${family}`, text); // allow-literal: a measuring size for the coverage API, not a design decision
            } catch {
              return false;
            }
          });
      },
      [sample.text],
    );
    expect(covered, `${sample.id} has no loaded face that can render it`).toBe(true);

    // Width still guards the proportional scripts, where tofu and real glyphs
    // genuinely differ. An ideographic script is exempt because 1em is the
    // correct width for both, not because it is allowed to fail.
    //
    // The exemption is READ FROM THE PAGE, not matched against a name. It used
    // to be `/Japanese|Korean|Chinese/` over the script's English name, so it
    // stopped applying the moment that name became a translated message — and
    // the suite then called a correctly rendered Chinese line tofu.
    if (!sample.ideographic) {
      const tofu = await widthIn(page, sample.text, '"__nothing_at_all__"');
      expect(
        Math.abs(real - tofu),
        `${sample.id} rendered at exactly the fallback width — it is tofu`,
      ).toBeGreaterThan(1);
    }
  }
});

test("every script has a face of its own", async ({ page }) => {
  await page.goto(url(PAGE.typography));
  await page.waitForLoadState("networkidle");

  // The assertion that used to list ten missing families. It lists none now,
  // and it fails the moment a script is added to the table without a face —
  // which is the failure mode this replaces, not a weaker version of it.
  const unfaced = await page.evaluate(() => {
    const stack = getComputedStyle(document.body).fontFamily;
    const needed = {
      Arabic: "Noto Sans Arabic", // allow-literal: the family this script must resolve to — the assertion itself
      Hebrew: "Noto Sans Hebrew", // allow-literal: the family this script must resolve to — the assertion itself
      Devanagari: "Noto Sans Devanagari", // allow-literal: the family this script must resolve to — the assertion itself
      Thai: "Noto Sans Thai", // allow-literal: the family this script must resolve to — the assertion itself
      Ethiopic: "Noto Sans Ethiopic", // allow-literal: the family this script must resolve to — the assertion itself
      Georgian: "Noto Sans Georgian", // allow-literal: the family this script must resolve to — the assertion itself
      Armenian: "Noto Sans Armenian", // allow-literal: the family this script must resolve to — the assertion itself
      Japanese: "Noto Sans JP", // allow-literal: the family this script must resolve to — the assertion itself
      Korean: "Noto Sans KR", // allow-literal: the family this script must resolve to — the assertion itself
      "Simplified Chinese": "Noto Sans SC", // allow-literal: the family this script must resolve to — the assertion itself
    };
    return Object.entries(needed)
      .filter(([, family]) => !stack.includes(family))
      .map(([script]) => script);
  });

  expect(unfaced, "a script on the page has no family in the stack").toEqual([]);
});

// The rest of group A (`NOCTUA.md §7.2`), in every role and every style a
// default face is shipped in: each word is drawn by the design system's own
// face, never by the machine's.
//
// The default faces carry `latin` alone, so a Greek, Cyrillic or Vietnamese
// word used to fall through the stack to whatever the machine's fontconfig
// picks: another face, x-height and stroke beside the served one, and another
// again on the next machine. `document.fonts.check` cannot see that — a face
// whose range does not reach a character has nothing to load, so it answers
// `true` — and the tofu test above measures a machine face as a real glyph.
// Chrome names the face that drew a node and whether the page supplied it.
//
// The stressed Cyrillic word is the trap inside the fix: a combining mark is
// drawn with the face of the letter it sits on, so a Cyrillic face without the
// marks sends the whole cluster to the machine's face (WebKitGTK alike).
//
// And a Latin letter typed decomposed, as a Mac writes a file name, is drawn
// in the default face, which composes it into a letter it holds: `latin`
// declares the marks its files do not hold (`spec/fonts.toml`), and a mark the
// file lacks is drawn from the next face, never as tofu in the face declaring it.
const ALPHABETS = [
  ["greek", "Ελληνικά ἀρετή"],
  ["cyrillic", "Русский Ґґ Ӂ №"],
  ["stressed", "уда́р"],
  ["vietnamese", "Tiếng Việt ơư"],
  ["romanian", "Română șț"],
  ["decomposed", "ac\u0327a\u0303o Bjo\u0308rn A\u030Angstro\u0308m"],
  // Chromium draws a letter typed decomposed whole in the face that holds the
  // letter it composes into, so these are drawn in the extended Latin face,
  // where 0.4.3 drew them in a face of the machine's.
  ["vietnamese decomposed", "Việt ơư ạ ờ ự".normalize("NFD")],
];
const ROLES = [
  ["sans", "var(--noctua-font-sans)", "normal", "400", "Noto Sans"], // allow-literal: the family each role's faces declare — the assertion itself
  ["sans italic", "var(--noctua-font-sans)", "italic", "400", "Noto Sans"], // allow-literal: the family each role's faces declare — the assertion itself
  ["sans bold", "var(--noctua-font-sans)", "normal", "700", "Noto Sans"], // allow-literal: the family each role's faces declare — the assertion itself
  ["serif", "var(--noctua-font-serif)", "normal", "400", "Noto Serif"], // allow-literal: the family each role's faces declare — the assertion itself
  ["serif italic", "var(--noctua-font-serif)", "italic", "400", "Noto Serif"], // allow-literal: the family each role's faces declare — the assertion itself
  ["display", "var(--noctua-font-display)", "normal", "400", "Noto Sans Display"], // allow-literal: the family each role's faces declare — the assertion itself
  ["display italic", "var(--noctua-font-display)", "italic", "400", "Noto Sans Display"], // allow-literal: the family each role's faces declare — the assertion itself
  ["mono", "var(--noctua-font-mono)", "normal", "400", "Noctua Iosevka"], // allow-literal: the family each role's faces declare — the assertion itself
  ["mono bold", "var(--noctua-font-mono)", "normal", "700", "Noctua Iosevka"], // allow-literal: the family each role's faces declare — the assertion itself
  ["mono italic", "var(--noctua-font-mono)", "italic", "400", "Noctua Iosevka"], // allow-literal: the family each role's faces declare — the assertion itself
];

/**
 * Has `page` draw each default face as it comes, for a test that reads what a
 * line is drawn in. They are `optional`, so one that comes a tenth of a second
 * after the page first asks is never drawn in it, or only once a later layout
 * takes it: on a busy machine now and then a whole role was drawn in a face of
 * the machine's by a page that supplied its own, and a line's two pictures in
 * two faces.
 */
async function drawnAsTheyCome(page) {
  await page.route("**/fonts.css", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll("font-display: optional", "font-display: block") });
  });
}

test("Greek, Cyrillic and the rest of Latin are drawn in the design system's own faces", async ({
  page,
  context,
}) => {
  await drawnAsTheyCome(page);
  await page.goto(url(PAGE.typography));
  await page.evaluate(
    ([alphabets, roles]) => {
      const host = document.createElement("div");
      host.id = "nd-alphabets";
      roles.forEach(([, family, style, weight], r) => {
        const row = document.createElement("div");
        row.style.fontFamily = family;
        row.style.fontStyle = style;
        row.style.fontWeight = weight;
        alphabets.forEach(([, text], a) => {
          const span = document.createElement("span");
          span.id = `nd-alphabet-${r}-${a}`;
          span.textContent = text;
          row.append(span, " ");
        });
        host.append(row);
      });
      document.body.append(host);
    },
    [ALPHABETS, ROLES],
  );
  // A face fetched on demand is asked for when the text is laid out, so the
  // set is ready only once that layout has asked.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.evaluate(() => document.fonts.ready);

  const cdp = await context.newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const strays = [];
  for (const [r, [role, , , , family]] of ROLES.entries()) {
    for (const [a, [alphabet]] of ALPHABETS.entries()) {
      const { nodeId } = await cdp.send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: `#nd-alphabet-${r}-${a}`,
      });
      const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
      const drawn = fonts.map((font) => `${font.familyName}${font.isCustomFont ? "" : " (the machine's)"}`);
      if (drawn.length === 0 || drawn.some((name) => name !== family)) {
        strays.push(`${alphabet} in ${role}: ${drawn.join(", ")}`);
      }
    }
  }
  expect(strays, "a word was drawn in a face the page did not supply").toEqual([]);
});

// The 24 Vietnamese letters with a tone over a circumflex or a breve are drawn
// alike whatever language the page says it is in: each the face's own letter,
// whole.
//
// A face may hold other forms of a letter for one language (`locl`), and
// Iosevka's for Vietnamese take each of these apart into the letter and a tone
// placed beside the accent. Chromium places it, so its picture is another one;
// WebKitGTK 2.52.4 does not, and drew the tone into the accent in every page
// that says `lang="vi"`, where 0.4.3 drew the letter whole in a face of the
// machine's. Its extended Latin faces are cut without them
// (`assets/fonts/ATTRIBUTION.md`), so a page in Vietnamese is drawn as one in
// English is.
const TONED = "Ấấ Ầầ Ẩẩ Ắắ Ằằ Ẳẳ Ếế Ềề Ểể Ốố Ồồ Ổổ";

test("a Vietnamese letter with a tone over its accent is drawn whole on a page that says it is in Vietnamese", async ({ page }) => {
  const fetched = new Set();
  page.on("request", (request) => {
    const name = request.url().split("/").pop();
    if (name.endsWith("-LatinExt.woff2")) fetched.add(name);
  });
  await drawnAsTheyCome(page);
  await page.goto(url(PAGE.typography));
  await page.evaluate(
    async ([text, roles]) => {
      const host = document.createElement("div");
      host.id = "nd-toned";
      Object.assign(host.style, {
        position: "fixed",
        insetBlockStart: "0",
        insetInlineStart: "0",
        background: "var(--nc-color-surface)",
        zIndex: "var(--noctua-layer-tooltip)",
      });
      roles.forEach(([, fontFamily, fontStyle, fontWeight]) => {
        const row = document.createElement("div");
        Object.assign(row.style, { fontFamily, fontStyle, fontWeight, fontSize: "var(--noctua-size-h3)", paddingBlock: "var(--noctua-space-2)", whiteSpace: "nowrap" });
        row.textContent = text;
        host.append(row);
      });
      document.body.append(host);
      // Every face the rows are drawn in is here before the first picture.
      await Promise.all(
        [...host.children].map((row) => {
          const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(row);
          return document.fonts.load(`${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`, text);
        }),
      );
    },
    [TONED, ROLES],
  );
  const rows = page.locator("#nd-toned > div");
  const drawn = async (lang) => {
    await page.evaluate((lang) => {
      document.querySelector("#nd-toned").lang = lang;
      return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, lang);
    const pictures = [];
    for (const row of await rows.all()) pictures.push((await row.screenshot()).toString("base64"));
    return pictures;
  };
  const { y, height } = await page.locator("#nd-toned").boundingBox();
  expect(y + height, "a row is out of the window, so it is no picture").toBeLessThanOrEqual(page.viewportSize().height);
  const english = await drawn("en");
  const vietnamese = await drawn("vi");
  // Six Noto faces and three of Noctua Iosevka: the letters are in no other.
  expect(fetched.size, "the letters were not drawn in the extended Latin faces, so this asks nothing").toBe(9);
  expect(
    ROLES.filter((_, r) => english[r] !== vietnamese[r]).map(([role]) => role),
    "a letter is drawn in another form on a page in Vietnamese",
  ).toEqual([]);
});

// No default face's file holds a combining mark, as `latin` holds none
// (`spec/fonts.toml`).
//
// WebKitGTK draws a cluster in the face of its letter wherever that face's
// file holds every character of it, and draws a mark the face does not compose
// into one of its letters where the mark's own glyph stands, not where the face
// would place it on the letter. With the marks a decomposed letter takes cut
// into the default faces, WebKitGTK 2.52.4 drew a Vietnamese letter typed
// decomposed with its tone inside the circumflex or the horn, or as another
// tone: ế as ê, ờ as ở, ẫ as ã, each another word, at a zoom of 1 and of 1.75.
// 0.4.3's files hold no mark, and the cluster goes to a face that holds the
// whole letter. Chromium places the marks, so it cannot show the defect, and
// what it draws does not say whose the mark was: where the machine has no face
// for one, it draws it in the first face of the stack, which is this one. So
// each default face's own table of characters is read (`woff2.js`), and the
// extended Latin face, which holds the marks, shows that the read finds them.
test("no default face's file holds a combining mark", async ({ page }) => {
  await page.goto(url(ANY));
  const { files, other } = await page.evaluate(() => {
    const files = [];
    let other = null;
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of rules) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        const range = rule.style.getPropertyValue("unicode-range").toUpperCase();
        const src = /url\("?([^")]+)"?\)/.exec(rule.style.getPropertyValue("src"));
        if (!src) continue;
        const file = new URL(src[1], sheet.href).href;
        // The default faces are the ones cut to `latin`, the only range that
        // starts at the space.
        if (/^U\+0*20-0*7E\b/.test(range)) files.push(file);
        else if (file.endsWith("/NotoSans-LatinExt.woff2")) other = file;
      }
    }
    return { files, other };
  });
  // Six Noto faces and three of Noctua Iosevka.
  expect(files.length, "the default faces are not on the page").toBe(9);
  expect(other, "the extended Latin face is not on the page").not.toBeNull();
  const held = async (file) => {
    const response = await page.request.get(file);
    expect(response.ok(), `${file} is not served`).toBe(true);
    const characters = charactersOf(await response.body());
    const marks = [...characters].filter((code) => code >= 0x300 && code <= 0x36f);
    return { letter: characters.has("x".codePointAt(0)), marks: marks.map((code) => `${file.split("/").pop()} U+0${code.toString(16).toUpperCase()}`) };
  };
  expect((await held(other)).marks.length, "no mark is read of a face that holds them, so this asks nothing").toBeGreaterThan(0);
  const holding = [];
  for (const file of files) {
    const { letter, marks } = await held(file);
    expect(letter, `${file} holds no letter`).toBe(true);
    holding.push(...marks);
  }
  expect(holding, "a default face's file holds a combining mark, which WebKitGTK draws off its letter").toEqual([]);
});

// Each Greek face's file holds every character the face declares.
//
// A page fetches a face for a character in its range whatever the file holds.
// U+03E2-03EF, fourteen Coptic letters in the middle of the Greek block, are in
// none of the nine files, and declared with the rest of the block a Coptic word
// fetched the Greek face of its role, to be drawn in the machine's. The other
// alphabets are not asked: their blocks grow with Unicode, and the files are
// as whole as the faces they are cut from.
test("a Greek face declares no character its file does not hold", async ({ page }) => {
  await page.goto(url(ANY));
  const faces = await page.evaluate(() => {
    const faces = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of rules) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        const src = /url\("?([^")]+-Greek\.woff2)"?\)/.exec(rule.style.getPropertyValue("src"));
        if (src) faces.push({ file: new URL(src[1], sheet.href).href, range: rule.style.getPropertyValue("unicode-range") });
      }
    }
    return faces;
  });
  expect(faces.length, "the Greek faces are not on the page").toBe(9);
  const lacking = [];
  for (const { file, range } of faces) {
    const response = await page.request.get(file);
    expect(response.ok(), `${file} is not served`).toBe(true);
    const characters = charactersOf(await response.body());
    expect(characters.has("ω".codePointAt(0)), `${file} holds no Greek letter`).toBe(true);
    for (const part of range.split(",")) {
      const [first, last = first] = part.trim().slice(2).split("-").map((code) => Number.parseInt(code, 16));
      for (let code = first; code <= last; code += 1) {
        // A code point Unicode names no character is in no file.
        if (/\p{Cn}/u.test(String.fromCodePoint(code)) || characters.has(code)) continue;
        lacking.push(`${file.split("/").pop()} U+0${code.toString(16).toUpperCase()}`);
      }
    }
  }
  expect(lacking, "a character no Greek face draws, which a page fetches one for").toEqual([]);
});

test("the font files the scripts need are actually present", async ({ page }) => {
  // A silent tofu is the failure mode being guarded, and a missing font file is
  // how one appears. This fails loudly rather than letting the width test above
  // quietly compare two fallbacks.
  const failures = [];
  page.on("response", (response) => {
    if (response.url().endsWith(".woff2") && !response.ok()) {
      failures.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.goto(url(PAGE.typography));
  await page.waitForLoadState("networkidle");
  expect(failures, "a font file 404ed").toEqual([]);
});

test("with Iosevka selected, no component renders a line in two typefaces", async ({ page }) => {
  await page.goto(url(PAGE.typography));
  await page.evaluate(() => document.documentElement.setAttribute("data-noctua-font", "mono"));
  await page.waitForLoadState("networkidle");

  const rows = await page.locator("[data-nd-script]").evaluateAll((els) =>
    els.map((el) => ({
      name: el.dataset.ndScript,
      monospaceable: el.querySelector(".nd-script-sample").dataset.ndMonospaceable === "true",
    })),
  );

  // Four of the fourteen are covered by Iosevka. For the rest the WHOLE
  // component must move to the proportional face — a per-glyph fallback would
  // put two x-heights on one baseline, which reads as a rendering bug.
  expect(rows.filter((r) => r.monospaceable).length).toBe(4);
  expect(rows.length).toBe(14);
});

test("a CJK page fetches a handful of slices, not the whole family", async ({ page }) => {
  const fetched = [];
  page.on("response", async (response) => {
    const name = response.url().split("/").pop();
    if (!name?.endsWith(".woff2")) return;
    const length = Number(response.headers()["content-length"] ?? 0);
    fetched.push({ name, bytes: length });
  });

  await page.goto(url(PAGE.typography));
  await page.waitForLoadState("networkidle");

  const cjk = fetched.filter((f) => /NotoSans(JP|KR|SC)-/.test(f.name));
  const bytes = cjk.reduce((sum, f) => sum + f.bytes, 0);

  expect(cjk.length, "no CJK slice was fetched at all").toBeGreaterThan(0);

  // BYTES, not slice count. Three lines of CJK draw characters scattered right
  // across the ideograph block, so they legitimately touch dozens of the 134
  // slices — counting files makes that look like a failure when it is the
  // mechanism working. What matters is the weight: whole, the three families
  // were 13.6 MB every reader of this page waited for.
  expect(
    bytes,
    `fetched ${(bytes / 1_000_000).toFixed(1)} MB across ${cjk.length} slices, against 13.6 MB whole`,
  ).toBeLessThan(4_000_000);

  // And no monolithic file survived the change.
  const whole = fetched.filter((f) => /^NotoSans(JP|KR|SC)\.woff2$/.test(f.name));
  expect(whole, "an unsliced CJK family is still being served").toEqual([]);
});

test("a Latin page loads no non-Latin face", async ({ page }) => {
  const fonts = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".woff2")) fonts.push(request.url().split("/").pop());
  });
  // The spacing page is Latin only. Loading a CJK face for it would be tens of
  // megabytes nobody on that page needs.
  await page.goto(url(ANY));
  await page.waitForLoadState("networkidle");

  // AND A LETTER TYPED DECOMPOSED, in every role and style, as a Mac writes a
  // file name: the letter and its mark compose into one the default face
  // holds. The mark is in the range of the Greek, Cyrillic and extended Latin
  // faces: a default face tried after them fetched all three for it, and one
  // whose range did not declare the marks fetched the extended Latin face
  // while it loaded, as the serif and display faces still are here
  // (`spec/fonts.toml`). A mark the default face composes into none of its
  // letters still fetches all three, which a test below holds.
  await page.evaluate((roles) => {
    const host = document.createElement("div");
    for (const [, family, style, weight] of roles) {
      const row = document.createElement("p");
      row.style.fontFamily = family;
      row.style.fontStyle = style;
      row.style.fontWeight = weight;
      row.textContent = "Café São Paulo Björn Ångström".normalize("NFD");
      host.append(row);
    }
    document.body.append(host);
  }, ROLES);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.evaluate(() => document.fonts.ready);

  // Eleven script faces are declared and 14.5 MB sit in assets/fonts/. A Latin
  // page must fetch none of them — which is the whole point of pairing
  // `unicode-range` with `preload = false`, and is now actually testable
  // because the files exist to be wrongly fetched.
  // Including every one of the 134 slices: a slice with a wrong range would
  // be fetched here, and this is what catches it.
  const nonLatin = fonts.filter((f) =>
    /JP|KR|SC|TC|Arabic|Hebrew|Devanagari|Thai|Ethiopic|Georgian|Armenian|Mongolian|Greek|Cyrillic|LatinExt/i.test(f),
  );
  expect(nonLatin, `a Latin-only page fetched ${nonLatin.join(", ")}`).toEqual([]);
});

// --- The default payload ------------------------------------------------------

test("a first visit is drawn in the site's own faces", async ({ page, context }) => {
  // `font-display: optional` draws a face only if it is ready by the first
  // paint and never swaps it in afterwards, so the faces of the default payload
  // are preloaded by every page. A page that did not preload them was drawn in
  // the machine's own face for the life of the page on every first visit,
  // which every test is, in a fresh context, and nothing said so.
  //
  // ASKED OF CHROME, which names the face that drew a node and whether the
  // page supplied it. Not `document.fonts`: a face that loaded after the first
  // paint reports `loaded` there and still draws nothing under `optional`.
  await page.goto(url(ANY));
  await page.evaluate(() => document.fonts.ready);
  const cdp = await context.newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  for (const selector of ["h1.nd-title", "p.nd-lead"]) {
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    expect(nodeId, `${selector} is on the page`).toBeTruthy();
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    const drawn = fonts.map((font) => `${font.familyName}${font.isCustomFont ? "" : " (the machine's)"}`);
    expect(drawn, `${selector} was drawn in a face the page did not supply`).toEqual(["Noto Sans"]); // allow-literal: the family the default payload's file declares — the assertion itself
  }

  // AND EACH FACE IS FETCHED ONCE, by its preload. A preload at another URL
  // than its `@font-face` asks for is a second download that draws nothing.
  const fetched = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((entry) => entry.name.endsWith(".woff2"))
      .map((entry) => ({ name: new URL(entry.name).pathname, by: entry.initiatorType })),
  );
  const preloaded = await page.evaluate(() =>
    [...document.querySelectorAll('link[rel="preload"][as="font"]')].map(
      (link) => new URL(link.href).pathname,
    ),
  );
  expect(preloaded.length, "the page preloads no face").toBeGreaterThan(0);
  for (const face of preloaded) {
    expect(
      fetched.filter((entry) => entry.name === face),
      `${face} was not fetched once, by its preload`,
    ).toEqual([{ name: face, by: "link" }]);
  }
});

// --- 0.4.3, where a default face cannot be used -----------------------------
//
// A face answered 404, or an `optional` one that missed the first paint, is a
// face Chromium cannot use, and a family none of whose faces it can use it
// draws in the machine's face of the same name: 0.4.3's Noto Sans, Noto Serif
// and Noctua Iosevka were drawn so wherever the machine had them installed.
// A family with another face it can still use it draws in none of its own,
// so with the Greek, Cyrillic and extended Latin faces declared as more faces
// of each default family, such a page drew its Latin in the stack's next face
// (SF Mono for Noctua Iosevka, Georgia for Noto Serif, measured in Chromium
// 150), and a line with a letter typed decomposed fetched the alphabet faces
// of its role, which 0.4.3 never asked for. Each default family declares the
// faces 0.4.3 declared for it and no other (`spec/fonts.toml`).
//
// WEBKITGTK IS NOT HELD HERE, as the suite runs Chromium alone. It lays such a
// line out on the face of the stack's next family, and fetches it: in 0.4.3,
// Noto Sans Arabic for the sans and mono roles. So the alphabets are named
// after the other scripts, where 0.4.3's stacks went on to the machine's
// faces, which `crates/noctua-design-emit/src/fonts.rs` holds; named next to
// the default family, they laid inline code out 20 pixels tall where 0.4.3
// laid it out 34, measured by hand in WebKitGTK 2.52.4.
//
// WHAT IS HELD IS WHERE THE MACHINE HAS A FACE OF THE FAMILY'S NAME: with
// none, the stack's next face draws both sheets' lines alike, and the first
// family whose range holds a mark is the default family's other alphabets,
// which a line with a mark typed after its letter fetches as it looks for the
// mark, and draws nothing with. So a face fetched that 0.4.3's sheet did not fetch is one of those,
// of a family the machine has no face of; with the faces declared as more of
// the default family, it was one of a family 0.4.3 drew in the machine's.

/**
 * 0.4.3's `dist/fonts.css`, copied byte for byte from the sheet the tag
 * `v0.4.3` holds (`tests/browser/fonts-0.4.3.css`), whose sha256 is below.
 */
const FONTS_043 = readFileSync(new URL("./fonts-0.4.3.css", import.meta.url));
const FONTS_043_SHA256 = "e7ae3b45447b26e1c240c0d0f960b5f679dc8c92eb7da0df5d6d416bd6ee7e73";

/** The family of each default face's file, by the start of its name. */
const FAMILY_OF = [
  ["NotoSansDisplay", "Noto Sans Display"], // allow-literal: the family the file's faces are, which the assertion names
  ["NotoSans", "Noto Sans"], // allow-literal: as above
  ["NotoSerif", "Noto Serif"], // allow-literal: as above
  ["NoctuaIosevka", "Noctua Iosevka"], // allow-literal: as above
];

/** The nine default faces, by file. */
const DEFAULT_FACE = /^(NotoSans|NotoSerif|NotoSansDisplay)(-Italic)?\.woff2$|^NoctuaIosevka-(Regular|Bold|Italic)\.woff2$/;

/** How long a late default face is kept from the page, in milliseconds: well past the first paint. */
const LATE = 2000;

/** Latin, with a letter typed decomposed at its end, as a Mac writes a file name. */
const LATIN = `The quick brown fox jumps over the lazy dog 0123456789 — “quotes” … Ação Größe Øre ${"Café naïve ação".normalize("NFD")}`;

/**
 * Latin whose marks the default faces compose into none of their letters: a
 * word struck through and one underlined, a mark after each letter, four
 * letters no alphabet has whole, and four Vietnamese vowels with a circumflex
 * or a breve and a tone over it, typed decomposed, which Chromium draws in a
 * face of the machine's though the extended Latin face holds each whole.
 */
const UNCOMPOSED = `s\u0336t\u0336r\u0336i\u0336k\u0336e\u0336 u\u0332n\u0332d\u0332e\u0332r\u0332 x\u0303 n\u0308 q\u0301 v\u0300 ${"ấ ằ ể ỗ".normalize("NFD")}`;

/**
 * The page `ANY` is, its head as the site serves it and a line of `text` in
 * each of `roles` for its body, with `sheet` in place of `fonts.css`
 * where one is given, and every face missing, every default face late, or
 * every face served, each the head preloads come before the first paint.
 * What each line is drawn in, as Chrome names it, its box, and every face
 * fetched once the fetching has stopped.
 */
async function drawnAs(browser, sheet, fate, text = LATIN, roles = ROLES) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const served = readFileSync(new URL(`../../docs-site/dist/en/${ANY}index.html`, import.meta.url), "utf8");
  const head = served.slice(0, served.indexOf("</head>") + "</head>".length);
  const lines = roles.map(
    ([, family, style, weight], at) =>
      `<p><span id="nd-latin-${at}" style="font-family: ${family}; font-style: ${style}; font-weight: ${weight}; white-space: pre">${text}</span></p>`, // allow-literal: the family is the role's own variable, `ROLES`
  ).join("\n");
  await page.route(
    (address) => address.pathname === url(ANY),
    (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: `${head}\n<body>\n${lines}\n</body>\n</html>\n` }),
  );
  // SERVED IS DRAWN WITH. The faces the head preloads are `font-display:
  // optional`, and Chromium draws with such a face only where its file came
  // before the page's first paint. On a loaded machine the files of one
  // picture came after it and the other's did not: the mono lines of one were
  // drawn whole in the machine's face of the family's name, 43 glyphs, and the
  // other's in the web face and three of the machine's, so the two differed
  // with nothing changed. So where every face is served, the sheet, which
  // holds the first paint as every sheet the head links does, is held until
  // every file the head preloads has come, in both pictures alike.
  const preloaded = [...head.matchAll(/<link rel="preload" as="font"[^>]* href="[^"]*\/([^"/]+\.woff2)">/g)].map(([, name]) => name);
  if (preloaded.length === 0) throw new Error("the head preloads no face, so nothing holds the served faces to the first paint");
  const came =
    fate === "served"
      ? Promise.all(
          preloaded.map((name) =>
            page.waitForEvent("requestfinished", { predicate: (request) => request.url().endsWith(`/${name}`), timeout: 0 }),
          ),
        )
      : null;
  await page.route(
    (address) => address.pathname === "/fonts.css",
    async (route) => {
      await came;
      return sheet ? route.fulfill({ contentType: "text/css", body: sheet }) : route.fallback();
    },
  );
  const fetched = new Set();
  await page.route("**/*.woff2", async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    fetched.add(name);
    if (fate === "missing") return route.fulfill({ status: 404, body: "" });
    if (fate === "late" && DEFAULT_FACE.test(name)) await new Promise((resolve) => setTimeout(resolve, LATE));
    return route.fallback();
  });
  await page.goto(url(ANY));
  // A face drawn nothing with asks for the next one as it is laid out again,
  // so the fetching has stopped once a settled layout asks for no more.
  for (let seen = -1, tries = 0; seen !== fetched.size; tries += 1) {
    if (tries === 20) throw new Error("the page kept fetching faces");
    seen = fetched.size;
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  const cdp = await context.newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const drawn = [];
  for (const [at, [role]] of roles.entries()) {
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: `#nd-latin-${at}` });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    const box = await page.locator(`#nd-latin-${at}`).evaluate((span) => {
      const { width, height } = span.getBoundingClientRect();
      return [width, height];
    });
    drawn.push({
      role,
      box,
      faces: fonts
        .map((font) => `${font.familyName}${font.isCustomFont ? "" : " (the machine's)"}: ${font.glyphCount}`)
        .sort(),
    });
  }
  await context.close();
  return { drawn, fetched: [...fetched].sort() };
}

for (const [fate, said] of [
  ["missing", "answered 404"],
  ["late", "late for the first paint"],
]) {
  test(`with its default faces ${said}, a page draws its Latin as 0.4.3's sheet drew it, and fetches what it fetched`, async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    expect(createHash("sha256").update(FONTS_043).digest("hex"), "fonts-0.4.3.css is not 0.4.3's sheet").toBe(
      FONTS_043_SHA256,
    );
    // THE FIRST PAGE OF A FRESH BROWSER IS NOT MEASURED: there a face of the
    // machine's can be found or not, whichever sheet the page links.
    await drawnAs(browser, null, fate);
    const then = await drawnAs(browser, FONTS_043, fate);
    const now = await drawnAs(browser, null, fate);
    expect(then.fetched.length, "the page fetched no face").toBeGreaterThan(0);
    expect(now.drawn, "the faces each line is drawn in, and its box").toEqual(then.drawn);
    // The families 0.4.3 drew a line of in the machine's face of their name.
    const installed = new Set(
      then.drawn.flatMap(({ faces }) => faces.map((face) => /^(.*) \(the machine's\): /.exec(face)?.[1]).filter(Boolean)),
    );
    const more = now.fetched.filter((name) => !then.fetched.includes(name));
    const strays = more.filter((name) => {
      const family = FAMILY_OF.find(([start]) => name.startsWith(`${start}-`))?.[1];
      return !/-(Greek|Cyrillic|LatinExt)\.woff2$/.test(name) || !family || installed.has(family);
    });
    expect(strays, `fetched beyond 0.4.3's sheet, where the machine has ${[...installed].join(", ") || "none of the faces"}`).toEqual([]);
    expect(then.fetched.filter((name) => !now.fetched.includes(name)), "0.4.3's sheet fetched more").toEqual([]);
  });
}

test("a Latin line with a mark its default face composes into none of its letters is drawn as 0.4.3's sheet drew it, with its role's alphabets fetched", async ({
  browser,
}) => {
  // THE COST OF THE ALPHABETS' MARKS. Each holds the combining marks in its
  // range, so a stressed Cyrillic vowel and a Vietnamese letter typed
  // decomposed are drawn in ours, and Chromium, which draws a mark with the
  // face of its letter and shapes inside each face's range, looks for such a
  // mark in every face whose range holds it: the role's extended Latin,
  // Cyrillic and Greek faces for each style the line is drawn in, all of
  // them with every role and style on the page, none of which draws it. What
  // the line looks like is 0.4.3's (`spec/fonts.toml`, under `latin`).
  test.setTimeout(90_000);
  await drawnAs(browser, null, "served", UNCOMPOSED);
  const then = await drawnAs(browser, FONTS_043, "served", UNCOMPOSED);
  const now = await drawnAs(browser, null, "served", UNCOMPOSED);
  expect(now.drawn, "the faces each line is drawn in, and its box").toEqual(then.drawn);
  const alphabets = readFileSync(new URL("../../dist/fonts.css", import.meta.url), "utf8").match(
    /[\w-]+-(Greek|Cyrillic|LatinExt)\.woff2/g,
  );
  expect(alphabets.length, "the sheet declares the alphabets of nine default faces").toBe(27);
  expect(
    now.fetched.filter((name) => !then.fetched.includes(name)),
    "fetched beyond 0.4.3's sheet",
  ).toEqual([...new Set(alphabets)].sort());
  expect(then.fetched.filter((name) => !now.fetched.includes(name)), "0.4.3's sheet fetched more").toEqual([]);
});

test("a display line with a mark no face of the system draws fetches the sans role's alphabets as well as its own, and a line in another role its own alone", async ({
  browser,
}) => {
  // THE DISPLAY STACK GOES ON TO THE SANS ONE'S, whose alphabets hold the marks
  // too, so Chromium looks for the mark there as well: six faces for one line,
  // 664,580 bytes upright, where a line in any other role fetches three. The
  // READMEs of the faces say both, and said three for every role: the test
  // above draws every role on one page, which cannot tell the two apart.
  const own = {
    sans: ["NotoSans"],
    serif: ["NotoSerif"],
    display: ["NotoSansDisplay", "NotoSans"],
    "display italic": ["NotoSansDisplay-Italic", "NotoSans-Italic"],
    mono: ["NoctuaIosevka-Regular"],
  };
  for (const [role, faces] of Object.entries(own)) {
    const line = ROLES.filter(([name]) => name === role);
    expect(line.length, `${role} is a role`).toBe(1);
    const { fetched } = await drawnAs(browser, null, "served", UNCOMPOSED, line);
    expect(
      fetched.filter((name) => /-(Greek|Cyrillic|LatinExt)\.woff2$/.test(name)),
      `the alphabets a line in the ${role} role fetches`,
    ).toEqual(faces.flatMap((face) => ["Cyrillic", "Greek", "LatinExt"].map((part) => `${face}-${part}.woff2`)).sort());
  }
});
