// The platform's own hint on a control whose name it only repeats, and the
// page that asks for none (`crates/noctua-design-runtime/src/titles.js`).
//
// WHAT IS BEING GUARDED. A control that shows an icon and no words writes its
// name into `title` as well as `aria-label`, and every engine draws a `title`
// as a hint of its own, in the platform's face and theme. A host that names its
// controls elsewhere asks `data-nd-page-titles="none"` and runs
// `enhanceTitles()`; then every such title is empty, whatever writes one
// again, and the name is where it was. Emptied, not taken off: an element with
// no `title` is given the hint of the nearest element around it that has one. A page that asks nothing keeps every title, as 0.4.3
// wrote them, and nothing watches it.

import { expect, test } from "@playwright/test";

import { showParts, url } from "./pages.js";

/**
 * Every page whose components write a title that repeats their name, or one
 * of another kind: each row of the README's list is on one of them.
 */
const SLUGS = [
  "button/", "code-block/", "disclosure/", "carousel/", "number-input/", "input/", "search/",
  "select/", "tables/", "tag/", "tag-picker/", "prompt/", "tree/", "info/", "color-picker/",
  "date-picker/", "file-input/", "tooltip/", "drawer/", "footer/", "inline-text/", "truncate/",
];

/** The titles on the page, each as the element that carries it and what it says. */
async function titles(page) {
  return page.evaluate(() => {
    window.__titled ??= new Map();
    let next = window.__titled.size;
    return [...document.querySelectorAll("[title]")].map((element) => {
      if (!window.__titled.has(element)) window.__titled.set(element, next++);
      return {
        at: window.__titled.get(element),
        title: element.getAttribute("title"),
        label: element.getAttribute("aria-label"),
      };
    });
  });
}

const said = (text) => (text ?? "").replace(/\s+/gu, " ").trim();
const repeats = (one) => one.label !== null && said(one.title) !== "" && said(one.title) === said(one.label);

async function served(page, slug) {
  await page.goto(url(slug));
  await showParts(page);
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Runs `enhanceTitles()`, after the ask where `ask` is set, and answers how
 * many observers it made: none is what a page that asks nothing costs.
 */
async function enhance(page, ask) {
  return page.evaluate(async (ask) => {
    if (ask) document.documentElement.setAttribute("data-nd-page-titles", "none");
    const { enhanceTitles } = await import("/assets/titles.js");
    const Real = window.MutationObserver;
    let made = 0;
    window.MutationObserver = class extends Real {
      constructor(callback) {
        super(callback);
        made += 1;
      }
    };
    try {
      enhanceTitles();
    } finally {
      window.MutationObserver = Real;
    }
    return made;
  }, ask);
}

for (const slug of SLUGS) {
  test(`${slug}: a page that asks nothing keeps every title, and nothing watches it`, async ({ page }) => {
    await served(page, slug);
    const before = await titles(page);
    expect(before.filter(repeats).length, "a page with no title that repeats a name proves nothing").toBeGreaterThan(0);
    expect(await enhance(page, false), "an observer on a page that asked nothing").toBe(0);
    await page.evaluate(async () => {
      // Written after, as a framework or a script here would.
      const late = document.createElement("button");
      late.id = "late";
      late.setAttribute("aria-label", "Late");
      late.setAttribute("title", "Late");
      document.body.append(late);
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(await titles(page), "a title went on a page that asked nothing").toEqual([
      ...before,
      { at: before.length, title: "Late", label: "Late" },
    ]);
  });

  test(`${slug}: a page that asks for none keeps no title that repeats a name, in either implementation`, async ({ page }) => {
    await served(page, slug);
    const before = await titles(page);
    expect(await enhance(page, true), "one observer, for the page that asked").toBe(1);
    const after = await titles(page);
    expect(after.filter(repeats), "a title that repeats its control's name").toEqual([]);
    // EACH ONE THAT DID IS EMPTY, AND EVERY OTHER TITLE STAYS: an `Abbr`'s
    // expansion, a `Truncate`'s full text, a marked day's words, an empty one.
    // They say what no name says.
    expect(after).toEqual(before.map((one) => (repeats(one) ? { ...one, title: "" } : one)));
    // And the names do not move.
    const names = await page.evaluate(() => [...document.querySelectorAll("[aria-label]")].map((one) => one.getAttribute("aria-label")));
    expect(names.length).toBeGreaterThan(0);
    expect(names).toEqual(expect.arrayContaining(before.filter(repeats).map((one) => one.label)));

    // REACT DRAWS EVERY EXAMPLE AGAIN, writing each title anew.
    await page.locator('[data-nd-action="impl"]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-nd-showing="react"]').length > 0, null, {
      timeout: 20000,
    });
    await page.waitForTimeout(200);
    expect((await titles(page)).filter(repeats), "a title React wrote again").toEqual([]);

    // AND A SCRIPT RENAMES A CONTROL, as a toggle's does.
    const renamed = await page.evaluate(async () => {
      const controls = [...document.querySelectorAll("main [aria-label]")].filter((one) => one.getAttribute("aria-label").trim()).slice(0, 3);
      for (const control of controls) control.setAttribute("title", control.getAttribute("aria-label"));
      await new Promise((resolve) => setTimeout(resolve, 0));
      return controls.filter((control) => control.getAttribute("title") !== "").length;
    });
    expect(renamed, "a title written again after the ask").toBe(0);
  });
}

test("the tree's toggle, renamed by its script, writes no title where a page asks for none", async ({ page }) => {
  await served(page, "tree/");
  await enhance(page, true);
  const toggle = page.locator(".nd-example-stage .nd-tree-toggle[aria-label]").first();
  const name = await toggle.getAttribute("aria-label");
  await toggle.click();
  await expect(toggle).not.toHaveAttribute("aria-label", name);
  await expect(toggle).toHaveAttribute("title", "");
});

test("an empty title stays where a page asks for none, as React draws a template a script clones", async ({ page }) => {
  // `Button { hide_label }` with an empty `label`, as `TagPicker`, `FileInput`
  // and `ColorPicker` put in the template their scripts clone. React draws a
  // template's children into the page, so there it is an element with an
  // empty `title`: no hint, and none of an element around it either.
  await served(page, "tag-picker/");
  await page.locator('[data-nd-action="impl"]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-nd-showing="react"]').length > 0, null, {
    timeout: 20000,
  });
  await page.waitForTimeout(200);
  const before = await page.evaluate(() => {
    window.__empty = [...document.querySelectorAll('[title=""]')];
    return window.__empty.length;
  });
  expect(before, "no empty title on the page proves nothing").toBeGreaterThan(0);
  await enhance(page, true);
  const kept = await page.evaluate(() => window.__empty.filter((one) => one.getAttribute("title") === "").length);
  expect(kept, "an empty title taken off").toBe(before);
});

test("an empty title beside an empty name, written again where a page asks for none, is written once and the page answers", async ({ page }) => {
  // AN EMPTY TITLE IS NOT THE NAME AGAIN, and the watcher writes none there.
  // An icon-only `Button` with an empty `label` writes `title=""` and
  // `aria-label=""`, and a framework drawing it again writes both again.
  // Counted as a name repeated, the empty `title` was emptied as it was
  // heard; a `title` written, even to the value it holds, is a write the
  // watcher hears, so it wrote it again for ever, and the page never left its
  // microtasks to draw, to run a timer or to answer.
  await served(page, "button/");
  await enhance(page, true);
  const answered = page
    .evaluate(async () => {
      const tick = (wait = 0) => new Promise((resolve) => setTimeout(resolve, wait));
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("title", "");
      button.setAttribute("aria-label", "");
      document.querySelector("main").append(button);
      await tick();
      let written = 0;
      new MutationObserver((records) => {
        written += records.length;
      }).observe(button, { attributes: true, attributeFilter: ["title"] });
      button.setAttribute("aria-label", "");
      button.setAttribute("title", "");
      await tick(100);
      return { written, title: button.getAttribute("title") };
    })
    .catch((error) => `the page was closed before it answered: ${error.message}`);
  let wait;
  const hung = new Promise((resolve) => {
    wait = setTimeout(() => resolve("the page never answered"), 10_000);
  });
  const seen = await Promise.race([answered, hung]);
  clearTimeout(wait);
  expect(seen, "the page's own write of the title, and no other").toEqual({ written: 1, title: "" });
});

test("an ask written later, on an element under a root that is watched, takes the titles under it off", async ({ page }) => {
  // THE ASK IS HEARD AS IT IS WRITTEN where `enhanceTitles()` already watches:
  // a page that asked on one part asks on another after, and the titles
  // under the second go as they went under the first. What no ask is around
  // keeps its titles.
  await served(page, "button/");
  const seen = await page.evaluate(async () => {
    const said = (text) => (text ?? "").replace(/\s+/gu, " ").trim();
    const repeating = (root) =>
      [...root.querySelectorAll("[title][aria-label]")].filter((one) => {
        const title = said(one.getAttribute("title"));
        return title !== "" && title === said(one.getAttribute("aria-label"));
      });
    const stages = [...document.querySelectorAll(".nd-example-stage")].filter((stage) => repeating(stage).length > 0);
    const [first, second] = stages;
    const elsewhere = () => repeating(document).filter((one) => !first.contains(one) && !second.contains(one)).length;
    first.setAttribute("data-nd-page-titles", "none");
    const { enhanceTitles } = await import("/assets/titles.js");
    enhanceTitles();
    const before = { stages: stages.length, first: repeating(first).length, second: repeating(second).length, elsewhere: elsewhere() };
    second.setAttribute("data-nd-page-titles", "none");
    await new Promise((resolve) => setTimeout(resolve, 0));
    return { before, after: { first: repeating(first).length, second: repeating(second).length, elsewhere: elsewhere() } };
  });
  expect(seen.before.stages, "two parts of the page with a title that repeats a name, or this proves nothing").toBeGreaterThanOrEqual(2);
  expect(seen.before.first, "under the ask said first").toBe(0);
  expect(seen.before.second, "under no ask yet, a title that repeats a name").toBeGreaterThan(0);
  expect(seen.before.elsewhere, "and elsewhere").toBeGreaterThan(0);
  expect(seen.after, "the ask said later took the titles under it off, and only those").toEqual({ first: 0, second: 0, elsewhere: seen.before.elsewhere });
});

test("a title that says the name with other spaces and line breaks is the name again, and one more word is not", async ({ page }) => {
  // A PAGE'S OWN MARKUP, A TEMPLATE STRING BROKEN ACROSS LINES: the title is
  // the name a reader hears, word for word, spaced otherwise, and the
  // platform drew it beside the name all the same. A title with a word the
  // name does not have says something, and stays.
  await served(page, "button/");
  await enhance(page, true);
  const seen = await page.evaluate(async () => {
    const make = (title) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "Close panel");
      button.setAttribute("title", title);
      document.body.append(button);
      return button;
    };
    const spaced = make("Close\n    panel ");
    const more = make("Close the panel");
    await new Promise((resolve) => setTimeout(resolve, 0));
    return { spaced: spaced.getAttribute("title"), more: more.getAttribute("title") };
  });
  expect(seen).toEqual({ spaced: "", more: "Close the panel" });
});

test("a run of text written beside a control in one task stops no watcher, and the control's repeated title is emptied", async ({ page }) => {
  // A FRAMEWORK WRITES TEXT AS WELL AS ELEMENTS. Dioxus and React put a run
  // of text straight into an element they draw, often in the task that puts
  // a control beside it, and a page that asks `none` once, at the document,
  // hears every one of them. The watcher passes over what is not an element:
  // read as one, the text threw, and nothing after it in that delivery was
  // heard, so the control kept a title that only says its name.
  await served(page, "button/");
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await enhance(page, true);
  const title = await page.evaluate(async () => {
    const main = document.querySelector("main");
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Close");
    button.setAttribute("title", "Close");
    main.append(document.createTextNode("Closed. "));
    main.append(button);
    await new Promise((resolve) => setTimeout(resolve, 0));
    return button.getAttribute("title");
  });
  expect({ title, errors }, "the title of the control written after the text, and what the page threw").toEqual({ title: "", errors: [] });
});

test("released, the titles watch no more, and what was emptied stays empty", async ({ page }) => {
  await served(page, "button/");
  await enhance(page, true);
  const seen = await page.evaluate(async () => {
    const { releaseTitles } = await import("/assets/titles.js");
    const button = document.querySelector('.nd-example-stage button.nd-button[data-nd-hide-label="true"]');
    const off = button.getAttribute("title");
    releaseTitles();
    const after = button.getAttribute("title");
    button.setAttribute("title", button.getAttribute("aria-label"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    return { off, after, again: button.getAttribute("title") === button.getAttribute("aria-label") };
  });
  expect(seen).toEqual({ off: "", after: "", again: true });
});

test("enhanced twice, the titles are watched once, and released once they watch no more", async ({ page }) => {
  // A ROUTER RUNS ITS ENHANCERS AGAIN over a root already watched. The second
  // call makes no second watcher: one made would take the first's place in
  // the map that release reads, and the first, never stopped, would go on
  // emptying a title written again after release, which the README says
  // release stops.
  await served(page, "button/");
  const made = [await enhance(page, true), await enhance(page, true)];
  expect(made, "the second call makes no watcher").toEqual([1, 0]);
  const again = await page.evaluate(async () => {
    const { releaseTitles } = await import("/assets/titles.js");
    const button = document.querySelector('.nd-example-stage button.nd-button[data-nd-hide-label="true"]');
    releaseTitles();
    button.setAttribute("title", button.getAttribute("aria-label"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    return button.getAttribute("title") === button.getAttribute("aria-label");
  });
  expect(again, "released once, a title written again stays").toBe(true);
});

test("a shadow root and a fragment are roots as a document is: an ask inside one empties the titles under it, and keeps them empty", async ({ page }) => {
  // AN APPLICATION DRAWS IN A SHADOW ROOT and calls every `enhanceX()` on it.
  // Neither root is an element, and asked what an element is asked, whether it
  // stands under the ask, this one threw, and every call after it was lost. A
  // page's ask outside does not reach into one, as the README says, so one
  // that asks nothing inside is left alone. It reaches an element enhanced as a
  // root, with no ask inside it.
  await served(page, "button/");
  const seen = await page.evaluate(async () => {
    const { enhanceTitles, releaseTitles } = await import("/assets/titles.js");
    document.documentElement.setAttribute("data-nd-page-titles", "none");
    const out = {};
    for (const [what, make] of Object.entries({
      "a shadow root": () => document.body.appendChild(document.createElement("div")).attachShadow({ mode: "open" }),
      "a fragment": () => document.createDocumentFragment(),
      "an element": () => document.body.appendChild(document.createElement("div")),
    })) {
      for (const ask of [true, false]) {
        const root = make();
        const holder = document.createElement("div");
        if (ask) holder.setAttribute("data-nd-page-titles", "none");
        const button = document.createElement("button");
        for (const name of ["title", "aria-label"]) button.setAttribute(name, "Close");
        holder.append(button);
        root.append(holder);
        const said = [];
        enhanceTitles(root);
        said.push(button.getAttribute("title"));
        button.setAttribute("title", "Close");
        await new Promise((resolve) => setTimeout(resolve, 0));
        said.push(button.getAttribute("title"));
        releaseTitles(root);
        button.setAttribute("title", "Close");
        await new Promise((resolve) => setTimeout(resolve, 0));
        said.push(button.getAttribute("title"));
        out[`${what}, ${ask ? "asking" : "asking nothing"}`] = said;
      }
    }
    return out;
  });
  const asking = ["", "", "Close"];
  const nothing = ["Close", "Close", "Close"];
  expect(seen, "a title once its root is enhanced, written again, and written once its root is released").toEqual({
    "a shadow root, asking": asking,
    "a shadow root, asking nothing": nothing,
    "a fragment, asking": asking,
    "a fragment, asking nothing": nothing,
    "an element, asking": asking,
    "an element, asking nothing": asking,
  });
});

test("a root released that nothing watched throws nothing, and one enhanced again after its release is watched again", async ({ page }) => {
  // A ROUTER RELEASES EVERY PAGE IT LEAVES AND ENHANCES THE ONE IT DRAWS,
  // whatever each asked. A page that asked nothing has no watcher to stop;
  // the next, which asks, is watched, and so is the one after it, though a
  // watcher of the same root was stopped between them.
  await served(page, "button/");
  const release = () =>
    page.evaluate(async () => {
      const { releaseTitles } = await import("/assets/titles.js");
      try {
        releaseTitles();
        return "";
      } catch (error) {
        return String(error);
      }
    });
  const made = [await enhance(page, false)];
  const threw = [await release()];
  made.push(await enhance(page, true));
  threw.push(await release());
  made.push(await enhance(page, true));
  const title = await page.evaluate(async () => {
    const button = document.querySelector('.nd-example-stage button.nd-button[data-nd-hide-label="true"]');
    button.setAttribute("title", button.getAttribute("aria-label"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    return button.getAttribute("title");
  });
  expect({ made, threw, title }, "the watchers each call made, what each release threw, and a title written again at the end").toEqual({
    made: [0, 1, 1],
    threw: ["", ""],
    title: "",
  });
});

test("a page that asks for none is told of no attribute but a title, a name and the ask", async ({ page }) => {
  // EVERY OTHER WRITE COSTS NOTHING. The watcher hears the whole page, and a
  // page that runs writes classes and styles on it all day: told of each, it
  // read all that the written element holds, at every frame of a transition.
  await served(page, "button/");
  const told = await page.evaluate(async () => {
    const Real = window.MutationObserver;
    let told = 0;
    window.MutationObserver = class extends Real {
      constructor(callback) {
        super((...args) => {
          told += 1;
          callback(...args);
        });
      }
    };
    document.documentElement.setAttribute("data-nd-page-titles", "none");
    const { enhanceTitles } = await import("/assets/titles.js");
    enhanceTitles();
    window.MutationObserver = Real;
    const after = async (write) => {
      told = 0;
      write(document.querySelector("main"));
      await new Promise((resolve) => setTimeout(resolve, 0));
      return told;
    };
    return {
      other: await after((main) => {
        main.classList.add("probe");
        main.style.setProperty("--probe", "1");
        main.setAttribute("data-probe", "");
      }),
      title: await after((main) => main.setAttribute("title", "")),
    };
  });
  expect(told, "the deliveries a class, a style and a data attribute made, and a title").toEqual({ other: 0, title: 1 });
});

test("a control whose title is emptied under the ask is given no hint of an element around it", async ({ page }) => {
  // EMPTIED, NOT TAKEN OFF. An element with no `title` is given the hint of
  // the nearest element around it that has one: an icon-only button in a row
  // that carries its full text as a `title` drew that row's words under a
  // resting pointer where the page asked for no hint, in WebKitGTK as a GTK
  // window. An empty `title` is the control's own, and says there is none.
  await served(page, "button/");
  await enhance(page, true);
  const seen = await page.evaluate(async () => {
    const button = document.querySelector('.nd-example-stage button.nd-button[data-nd-hide-label="true"]');
    const row = document.createElement("div");
    row.setAttribute("title", "Unread message from the team, sent at nine");
    const copy = button.cloneNode(true);
    copy.setAttribute("title", copy.getAttribute("aria-label"));
    row.append(copy);
    document.querySelector("main").append(row);
    await new Promise((resolve) => setTimeout(resolve, 0));
    // The `title` that applies to an element is its own where it has the
    // attribute, and the nearest one around it where it has none.
    return { title: copy.getAttribute("title"), applies: copy.closest("[title]")?.getAttribute("title") ?? null };
  });
  expect(seen, "the hint the platform draws on the control").toEqual({ title: "", applies: "" });
});

test("a control renamed by its title first and its name after has its title emptied once the name catches up", async ({ page }) => {
  // THE NAME IS HEARD AS WELL AS THE TITLE. A framework that writes `title`
  // before `aria-label`, or a script that sets the hint and then the name,
  // writes a title that is not yet the name: kept, as it says something
  // else. Once the name is written it repeats it, and is emptied.
  await served(page, "button/");
  await enhance(page, true);
  const seen = await page.evaluate(async () => {
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Open");
    button.setAttribute("title", "Open");
    document.querySelector("main").append(button);
    await tick();
    const first = button.getAttribute("title");
    button.setAttribute("title", "Close");
    await tick();
    const between = button.getAttribute("title");
    button.setAttribute("aria-label", "Close");
    await tick();
    return { first, between, after: button.getAttribute("title"), label: button.getAttribute("aria-label") };
  });
  expect(seen).toEqual({ first: "", between: "Close", after: "", label: "Close" });
});

/** The controls a screen reader is asked about, one of each kind the ask takes a title off. */
const READ = [
  ["button/", '.nd-example-stage button.nd-button[data-nd-hide-label="true"]'],
  ["code-block/", ".nd-example-stage .nd-codeblock-control[data-nd-copy]"],
  ["disclosure/", ".nd-example-stage summary.nd-disclosure-summary[aria-label]"],
];

for (const [slug, selector] of READ) {
  test(`${slug}: the name is unchanged for a screen reader, and the description is no longer the name again`, async ({ page, context }) => {
    // What Chromium's accessibility tree says of an icon-only control: before
    // the ask its `title` is its description, the name a second time; after it
    // there is no description, and the name is the same.
    const read = async () => {
      const cdp = await context.newCDPSession(page);
      const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
      const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
      expect(nodeId, `${selector} is on ${slug}`).toBeGreaterThan(0);
      const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
      const ax = nodes.find((node) => !node.ignored);
      await cdp.detach();
      return { name: ax.name?.value, description: ax.description?.value ?? null };
    };
    await served(page, slug);
    const asked = await read();
    expect(asked.name, "an icon-only control with no name").toBeTruthy();
    expect(asked.description, "0.4.3: the title is the description").toBe(asked.name);
    await enhance(page, true);
    expect(await read()).toEqual({ name: asked.name, description: null });
  });
}

for (const locale of ["en", "pt-BR"]) {
  test(`${locale}: the Button page tells the ask where a reader looks for why the hint is gone`, async ({ page }) => {
    // Told only in the READMEs, an ask is on no page of the site and has no
    // Portuguese, which is what `hyphens.spec.js` found of its own.
    await page.goto(url("button/", locale));
    await showParts(page);
    const told = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      code: [...document.querySelectorAll("main .nd-message code")].map((code) => code.textContent.trim()),
    }));
    expect(told.lang).toBe(locale);
    expect(told.code).toContain('data-nd-page-titles="none"');
  });
}
