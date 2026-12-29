// The hint, and the two rules that keep it from becoming something else.
//
// WHAT IS BEING GUARDED. A tooltip is the one component in this system whose
// content some readers will never see, and that is only acceptable while two
// things hold:
//
// 1. IT IS NEVER THE CONTROL'S ONLY NAME. `aria-describedby` is a description,
//    and assistive technology may read it late, read it after the name, or skip
//    it on a reader's own setting. A control named by its tooltip is a control
//    with no name for anybody who has done that.
// 2. IT HOLDS NOTHING INTERACTIVE. The bubble is not a tab stop and closes when
//    the pointer leaves, so a link inside it is a link that cannot be reached.
//
// Both are asserted over every tooltip on the page rather than over one, because
// the failure is a caller's rather than the component's.
//
// The rest is the three ways in — hover with a wait, focus with none, a held
// touch — and Escape, which hides the bubble without moving the focus.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { PAGE, url, showParts } from "./pages.js";

const named = (page, name) => page.locator(`[data-nd-tooltip="${name}"]`);

async function tooltips(page) {
  await page.goto(url(PAGE.tooltip));
  await showParts(page);
}

test("with the script blocked the control is whole and the bubble is not there", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url(PAGE.tooltip));
  await showParts(page);
  // The control is the caller's own, so it is untouched. The hint is not.
  await expect(named(page, "tooltip-copy").locator("button")).toBeVisible();
  await expect(named(page, "tooltip-copy").locator(".nd-tooltip-bubble")).toBeHidden();
  await context.close();
});

test("it describes the control and never names it", async ({ page }) => {
  await tooltips(page);
  const wrong = await page.locator("[data-nd-tooltip]").evaluateAll((els) =>
    els
      .map((el) => {
        const bubble = el.querySelector(".nd-tooltip-bubble");
        const control = el.querySelector("a[href], button, input, select, textarea, [tabindex]");
        if (!bubble || !control) return `${el.dataset.ndTooltip}: no control`;
        // The two ways a hint could become the name, and both are refused.
        if ((control.getAttribute("aria-labelledby") ?? "").includes(bubble.id)) {
          return `${el.dataset.ndTooltip}: the hint is the accessible name`;
        }
        const own = control.getAttribute("aria-label") ?? control.textContent.trim();
        if (!own) return `${el.dataset.ndTooltip}: the control has no name of its own`;
        // A HINT THAT REPEATS THE NAME IS ITS DRAWING, which is what a rail of
        // icons uses one for. The name is still the control's own, and a
        // description there would say it twice, so the two halves of the rule
        // swap: no description, and a bubble no screen reader meets.
        const said = (text) => text.replace(/\s+/gu, " ").trim();
        if (said(bubble.textContent) === said(own)) {
          if (control.hasAttribute("aria-describedby")) {
            return `${el.dataset.ndTooltip}: described by its own name`;
          }
          if (bubble.getAttribute("aria-hidden") !== "true") {
            return `${el.dataset.ndTooltip}: a bubble that repeats the name is announced`;
          }
          return null;
        }
        if (control.getAttribute("aria-describedby") !== bubble.id) {
          return `${el.dataset.ndTooltip}: not described by its own bubble`;
        }
        if (bubble.hasAttribute("aria-hidden")) {
          return `${el.dataset.ndTooltip}: a description is hidden from the reader it is for`;
        }
        return null;
      })
      .filter(Boolean),
  );
  expect(wrong, "a tooltip is doing a name's job").toEqual([]);
});

test("a hint that repeats the name is shown to a pointer and said once", async ({ page }) => {
  await tooltips(page);
  // The sweep above would pass on a page with no such tooltip at all, so this
  // one is asked for by name.
  const root = named(page, "tooltip-name");
  const button = root.locator("button");
  const bubble = root.locator(".nd-tooltip-bubble");
  const name = await button.getAttribute("aria-label");
  expect(name, "the control lost its own name").toBeTruthy();
  expect(await button.getAttribute("aria-describedby")).toBeNull();
  expect(await bubble.getAttribute("aria-hidden")).toBe("true");

  // Drawn all the same: the name is what a reader who sees the icon is shown.
  await button.focus();
  await expect(bubble).toBeVisible();
  expect((await bubble.textContent()).trim()).toBe(name);
});

test("nothing inside a bubble can be reached", async ({ page }) => {
  await tooltips(page);
  const holding = await page.locator(".nd-tooltip-bubble").evaluateAll((els) =>
    els
      .filter(
        (el) => el.querySelectorAll("a[href], button, input, select, textarea, [tabindex]").length,
      )
      .map((el) => el.id),
  );
  // A control in a bubble that closes when the pointer leaves is a control
  // nothing can press. `Popover` is the component for a surface with controls.
  expect(holding, "a tooltip is holding something interactive").toEqual([]);

  // And the bubble itself is not in anybody's way.
  const events = await page
    .locator(".nd-tooltip-bubble")
    .first()
    .evaluate((el) => getComputedStyle(el).pointerEvents);
  expect(events).toBe("none");
});

test("a pointer opens it, and it is a tooltip", async ({ page }) => {
  await tooltips(page);
  const root = named(page, "tooltip-copy");
  const bubble = root.locator(".nd-tooltip-bubble");
  expect(await bubble.getAttribute("role")).toBe("tooltip");

  await root.locator("button").hover();
  await expect(bubble).toBeVisible();
  expect(await root.getAttribute("data-nd-shown")).toBe("");

  await page.locator("h1").hover();
  await expect(bubble).toBeHidden();
});

test("focus opens it with no wait at all", async ({ page }) => {
  await tooltips(page);
  // `long` is the slowest wait there is, so a bubble that is already visible
  // the moment focus lands is a bubble that did not wait.
  const root = named(page, "tooltip-export");
  await root.locator("button").focus();
  await expect(root.locator(".nd-tooltip-bubble")).toBeVisible();

  await page.locator("h1").click();
  await expect(root.locator(".nd-tooltip-bubble")).toBeHidden();
});

test("a held touch opens it and lifting the finger takes it away", async ({ page }) => {
  await tooltips(page);
  const root = named(page, "tooltip-copy");
  const bubble = root.locator(".nd-tooltip-bubble");
  const box = await root.locator("button").boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  // A screen with no hover gets nothing from `pointerenter`, so this is the
  // path that serves it.
  const touch = await root.locator("button").evaluate((el, at) => {
    const send = (kind) =>
      el.dispatchEvent(
        new PointerEvent(kind, {
          bubbles: true,
          pointerType: "touch",
          clientX: at.x,
          clientY: at.y,
        }),
      );
    send("pointerdown");
    return true;
  }, at);
  expect(touch).toBe(true);
  await expect(bubble).toBeVisible();

  await root.locator("button").evaluate((el) => {
    el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "touch" }));
  });
  await expect(bubble).toBeHidden();
});

test("Escape hides it and leaves the focus on the control", async ({ page }) => {
  await tooltips(page);
  const root = named(page, "tooltip-refresh");
  await root.locator("button").focus();
  await expect(root.locator(".nd-tooltip-bubble")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(root.locator(".nd-tooltip-bubble")).toBeHidden();
  // The reader was getting rid of the bubble, not of the control.
  const still = await page.evaluate(
    () => document.activeElement === document.querySelector('[data-nd-tooltip="tooltip-refresh"] button'),
  );
  expect(still, "Escape moved the focus off the control").toBe(true);
});

test("the bubble is anchored to its control and carries no shadow", async ({ page }) => {
  await tooltips(page);
  const root = named(page, "tooltip-copy");
  await root.locator("button").hover();
  // The wait `delay` names has to pass before there is a box to measure: a
  // hidden bubble answers `getBoundingClientRect` with zeroes.
  await expect(root.locator(".nd-tooltip-bubble")).toBeVisible();
  const shape = await root.evaluate((el) => {
    const control = el.querySelector("button").getBoundingClientRect();
    const bubble = el.querySelector(".nd-tooltip-bubble");
    const box = bubble.getBoundingClientRect();
    return {
      bottom: control.bottom,
      top: box.top,
      shadow: getComputedStyle(bubble).boxShadow,
      position: getComputedStyle(bubble).position,
    };
  });
  expect(shape.position).toBe("fixed");
  expect(Math.abs(shape.top - shape.bottom)).toBeLessThan(40);
  expect(shape.shadow, "a tooltip is drawing an elevated surface").toBe("none");
});

/**
 * 0.4.3's `dist/tooltip.js`, copied byte for byte from the release: the file
 * the tag `v0.4.3` holds, which is 0.4.2's too, and whose sha256 is below.
 */
const BYTES_043 = readFileSync(new URL("./tooltip-0.4.3.js", import.meta.url));
const SHA256_043 = "362b16d363739e431e69a9dfdb342bda15e0e93657a4f56f0cc4027b4cb6d039";
const SCRIPT_043 = BYTES_043.toString("utf8");

/** What a tooltip is about, as `dist/tooltip.js` finds it. */
const CONTROL = "a[href], button, input, select, textarea, summary, [tabindex]";

/**
 * A caller's own hint on a Tooltip's control, which no example on the page
 * writes: the example a copy is made from, the copy's name, and the `title`
 * its control is given. The first is named by its `aria-label` and its
 * `title` says more than that name; the second has a `title` and no
 * `aria-label`. 0.4.3 took neither off, and neither may this script.
 */
const OWN = [
  ["tooltip-name", "tooltip-own-named", "Close the page and keep its place"],
  ["tooltip-copy", "tooltip-own-bare", "Ctrl+C"],
];

test("a control whose name the bubble draws carries no platform hint, and is not described by its name", async ({
  page,
  context,
}) => {
  await tooltips(page);
  const cdp = await context.newCDPSession(page);
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const names = await page.locator("[data-nd-tooltip]").evaluateAll((els) => els.map((el) => el.dataset.ndTooltip));
  expect(names.length).toBeGreaterThan(3);
  let repeating = 0;
  for (const name of names) {
    const control = named(page, name).locator(CONTROL).first();
    const facts = await control.evaluate((el) => ({
      title: el.getAttribute("title"),
      label: el.getAttribute("aria-label"),
      hint: el.closest("[data-nd-tooltip]").querySelector(".nd-tooltip-bubble").textContent.replace(/\s+/gu, " ").trim(),
    }));
    // THE PLATFORM'S HINT IS NOT BESIDE THE BUBBLE: a title that is the
    // control's name again is what `Button { hide_label }` writes, and it opened
    // a second hint, in the platform's face, under the same resting pointer.
    if (facts.label !== null) expect(facts.title, `${name}: a title beside the bubble`).not.toBe(facts.label);
    const { nodeId } = await cdp.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: `[data-nd-tooltip="${name}"] :is(${CONTROL})`,
    });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    const ax = nodes.find((node) => !node.ignored);
    const description = ax.description?.value ?? null;
    // AND IT IS NOT READ TWICE. Chromium reads such a title as the control's
    // description, which is the name said again that the script is careful
    // never to write.
    if (facts.label !== null && facts.hint === facts.label) {
      repeating += 1;
      expect(description, `${name}: described by its own name`).toBeNull();
    } else if (facts.label !== null) {
      expect(description, `${name}: not described by its hint`).toBe(facts.hint);
    }
  }
  expect(repeating, "no tooltip on the page draws its control's name").toBeGreaterThan(0);
});

test("against 0.4.3's script, only the title its control repeated its name in is different, and release gives it back", async ({
  browser,
}) => {
  // THE SCRIPT EMPTIES ONE ATTRIBUTE, AND CHANGES NOTHING ELSE. Each tooltip
  // on the page is driven by this script on one side and by 0.4.3's on the
  // other, each page in its own context: every attribute either writes, the
  // bubble's box when focus opens it, and the markup once released.
  const drive = async (script) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    if (script) await page.route("**/assets/tooltip.js", (route) => route.fulfill({ contentType: "text/javascript", body: script }));
    await tooltips(page);
    const seen = await page.evaluate(async ({ CONTROL, OWN }) => {
      // Each copy is made from the markup the page was served with, put
      // beside its example and enhanced by the script under test.
      const served = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
      const { enhanceTooltips } = await import("/assets/tooltip.js");
      for (const [from, to, title] of OWN) {
        const tip = document.importNode(served.querySelector(`[data-nd-tooltip="${from}"]`), true);
        tip.dataset.ndTooltip = to;
        tip.querySelector(".nd-tooltip-bubble").id = `nd-tooltip-${to}`;
        tip.querySelector(CONTROL).setAttribute("title", title);
        document.querySelector(`[data-nd-tooltip="${from}"]`).after(tip);
        enhanceTooltips(tip.parentElement);
      }
      // The page at rest, its faces in, before any bubble is anchored, so
      // both sides are measured in a layout that has settled.
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const tips = [...document.querySelectorAll("[data-nd-tooltip]")];
      const out = [];
      for (const tip of tips) {
        const control = tip.querySelector(CONTROL);
        const attributes = (el) => Object.fromEntries([...el.attributes].map((a) => [a.name, a.value]));
        control.focus();
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const box = tip.querySelector(".nd-tooltip-bubble").getBoundingClientRect();
        out.push({
          name: tip.dataset.ndTooltip,
          root: attributes(tip),
          control: attributes(control),
          bubble: attributes(tip.querySelector(".nd-tooltip-bubble")),
          box: [box.x, box.y, box.width, box.height].map((n) => Math.round(n * 100) / 100),
        });
        control.blur();
      }
      const { releaseTooltips } = await import("/assets/tooltip.js");
      releaseTooltips();
      const released = tips.map((tip) => [tip.dataset.ndTooltip, tip.querySelector(CONTROL).getAttribute("title")]);
      return { out, released };
    }, { CONTROL, OWN });
    await context.close();
    return seen;
  };
  expect(createHash("sha256").update(BYTES_043).digest("hex"), "tooltip-0.4.3.js is not 0.4.3's script").toBe(SHA256_043);
  const now = await drive(null);
  const then = await drive(SCRIPT_043);
  expect(now.out.length).toBe(then.out.length);
  let repeated = 0;
  let own = 0;
  for (const [at, one] of now.out.entries()) {
    const old = then.out[at];
    expect(one.name).toBe(old.name);
    const { title, ...control } = old.control;
    const { title: kept, ...mine } = one.control;
    // The one difference: 0.4.3 left the title that repeated the name, which
    // this script empties.
    const repeats = title !== undefined && title === old.control["aria-label"];
    if (repeats) repeated += 1;
    else if (title !== undefined) own += 1;
    expect(kept, `${one.name}: the title`).toBe(repeats ? "" : title);
    expect(mine, `${one.name}: the control`).toEqual(control);
    expect(one.root, `${one.name}: the root`).toEqual(old.root);
    expect(one.bubble, `${one.name}: the bubble`).toEqual(old.bubble);
    expect(one.box, `${one.name}: the bubble's box`).toEqual(old.box);
  }
  expect(repeated, "no control on the page repeats its name in its title").toBeGreaterThan(1);
  // A TITLE OF THE CALLER'S OWN STAYS, enhanced and released: each copy's,
  // as 0.4.3 left it.
  expect(own, "no control on the page carries a title that is not its name").toBe(OWN.length);
  for (const [, to, title] of OWN) {
    expect(now.out.find((one) => one.name === to)?.control.title, `${to}: enhanced, its own title`).toBe(title);
    expect(Object.fromEntries(now.released)[to], `${to}: released, its own title`).toBe(title);
  }
  // RELEASED, the control has the title the page was served with.
  expect(now.released).toEqual(then.released);
});

test("with no script the control keeps its title, and where a page asks for none release gives none back", async ({
  browser,
  page,
}) => {
  // NO SCRIPT, NO BUBBLE: the platform's hint is the only one, as in 0.4.3.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const bare = await context.newPage();
  await bare.goto(url(PAGE.tooltip));
  await expect(named(bare, "tooltip-name").locator("button")).toHaveAttribute("title", "Close the page");
  await context.close();

  // UNDER THE ASK, `titles.js` keeps empty what release would give back.
  await tooltips(page);
  const titles = await page.evaluate(async () => {
    document.documentElement.setAttribute("data-nd-page-titles", "none");
    (await import("/assets/titles.js")).enhanceTitles();
    (await import("/assets/tooltip.js")).releaseTooltips();
    await new Promise((resolve) => setTimeout(resolve, 0));
    return document.querySelector('[data-nd-tooltip="tooltip-name"] button').getAttribute("title");
  });
  expect(titles, "a title given back where the page asked for none").toBe("");
});

test("a title that says the control's name with other spaces and line breaks is emptied, and given back as it was", async ({ page }) => {
  // A PAGE'S OWN CONTROL IN A TOOLTIP, its title a template string broken
  // across lines: the same words as its name, spaced otherwise, are the name
  // again, and the platform's hint opened beside the bubble. Release gives
  // back the title the page wrote, spaces and all.
  await tooltips(page);
  const seen = await page.evaluate(async () => {
    const { enhanceTooltips, releaseTooltips } = await import("/assets/tooltip.js");
    // Asked of what holds it, as both ask of the tooltips under a root.
    const root = document.querySelector('[data-nd-tooltip="tooltip-name"]').parentElement;
    releaseTooltips(root);
    const control = root.querySelector('[data-nd-tooltip="tooltip-name"] button');
    const spaced = `${control.getAttribute("aria-label").split(" ").join("\n   ")} `;
    control.setAttribute("title", spaced);
    enhanceTooltips(root);
    const taken = control.getAttribute("title");
    releaseTooltips(root);
    return { spaced, taken, released: control.getAttribute("title") };
  });
  expect(seen.spaced, "a name of one word proves nothing").toContain("\n");
  expect(seen.taken, "the title that says the name otherwise spaced stayed beside the bubble").toBe("");
  expect(seen.released, "release gave back another title").toBe(seen.spaced);
});

test("a title written on the control after it is enhanced stays through release", async ({ page }) => {
  // RELEASE GIVES BACK WHAT IT TOOK ONLY WHERE NOTHING WROTE A TITLE SINCE. A
  // page that renames a control as it runs, and writes the new name's title,
  // keeps that one once the Tooltip is released, and is not handed the old.
  await tooltips(page);
  const titles = await page.evaluate(async () => {
    const control = document.querySelector('[data-nd-tooltip="tooltip-name"] button');
    const taken = control.getAttribute("title");
    control.setAttribute("title", "Close the report");
    (await import("/assets/tooltip.js")).releaseTooltips();
    return { taken, released: control.getAttribute("title") };
  });
  expect(titles.taken, "the Tooltip emptied no title, so this asks nothing").toBe("");
  expect(titles.released, "release wrote the old title over the one the page wrote since").toBe("Close the report");
});

test("a title written on an enhanced control stays when its page enhances again, and is emptied once released and enhanced", async ({ page }) => {
  // CALLED TWICE IS NOT ENHANCED AGAIN. `enhanceTooltips()` passes over a
  // tooltip it holds, so a page that renames a toggle and only calls it again
  // keeps the platform's hint beside the bubble. The three READMEs say what
  // empties it, and this is that: the Tooltip released, then enhanced.
  await tooltips(page);
  const titles = await page.evaluate(async () => {
    const { enhanceTooltips, releaseTooltips } = await import("/assets/tooltip.js");
    const control = document.querySelector('[data-nd-tooltip="tooltip-name"] button');
    const taken = control.getAttribute("title");
    // The control renamed as a framework renames one, name and hint together.
    control.setAttribute("aria-label", "Close the report");
    control.setAttribute("title", "Close the report");
    enhanceTooltips();
    const held = control.getAttribute("title");
    releaseTooltips();
    enhanceTooltips();
    return { taken, held, again: control.getAttribute("title") };
  });
  expect(titles.taken, "the Tooltip emptied no title, so this asks nothing").toBe("");
  expect(titles.held, "a Tooltip already held is enhanced by a second call, which the READMEs say it is not").toBe("Close the report");
  expect(titles.again, "released and enhanced again, the title that repeats the new name stayed").toBe("");
});

test("a title given back once is not given back again on a control whose title a page empties after", async ({ page }) => {
  // RELEASED, A TOOLTIP KEEPS NOTHING OF ITS CONTROL. A page that empties the
  // title itself once the Tooltip is released, so its control has no hint, and
  // enhances it again finds it empty after the next release too, and is not
  // handed the title of the time before.
  await tooltips(page);
  const titles = await page.evaluate(async () => {
    const { enhanceTooltips, releaseTooltips } = await import("/assets/tooltip.js");
    const control = document.querySelector('[data-nd-tooltip="tooltip-name"] button');
    releaseTooltips();
    const first = control.getAttribute("title");
    control.setAttribute("title", "");
    enhanceTooltips();
    releaseTooltips();
    return { first, second: control.getAttribute("title") };
  });
  expect(titles.first, "the first release gave no title back, so this asks nothing").toBe("Close the page");
  expect(titles.second, "the second release gave back a title the page had emptied").toBe("");
});

test("a control whose title is emptied is given no hint of an element around it, and release gives its own back", async ({ page }) => {
  // EMPTIED, NOT TAKEN OFF. A control with no `title` is given the hint of
  // the nearest element around it that has one: a Tooltip's control in a row
  // that carries its full text as a `title` drew that row's words under a
  // resting pointer, beside the bubble, in WebKitGTK as a GTK window. An empty
  // `title` is the control's own, and says there is none. Asked of the page
  // as 0.4.3's markup is, with nothing asked.
  await tooltips(page);
  const seen = await page.evaluate(async () => {
    const { enhanceTooltips, releaseTooltips } = await import("/assets/tooltip.js");
    const tip = document.querySelector('[data-nd-tooltip="tooltip-name"]');
    const root = tip.parentElement;
    releaseTooltips(root);
    const control = tip.querySelector("button");
    const served = control.getAttribute("title");
    const row = document.createElement("div");
    row.setAttribute("title", "Unread message from the team, sent at nine");
    tip.before(row);
    row.append(tip);
    enhanceTooltips(root);
    // The `title` that applies to an element is its own where it has the
    // attribute, and the nearest one around it where it has none.
    const applies = () => control.closest("[title]")?.getAttribute("title") ?? null;
    const enhanced = { title: control.getAttribute("title"), applies: applies() };
    releaseTooltips(root);
    return { served, label: control.getAttribute("aria-label"), enhanced, released: control.getAttribute("title") };
  });
  expect(seen.served, "the control repeats its name in its title, so this asks nothing").toBe(seen.label);
  expect(seen.enhanced, "the hint the platform draws on the control, enhanced").toEqual({ title: "", applies: "" });
  expect(seen.released, "release gave back another title").toBe(seen.served);
});
