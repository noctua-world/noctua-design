// Several pieces of data as small tasks, one at a time (`NOCTUA.md §10.10`).
//
// WHAT THE CASES CANNOT SAY. `spec/components/task_flow.cases.toml` holds the
// markup for each state, and that a press turns nothing by itself. Asked here,
// with the page playing the caller as `enhanceTaskFlowHosts` in
// `docs-site/assets/shell.js` does: what the events carry, that the keyboard
// alone walks a flow and the focus lands on each new task's heading once, that
// a narrow box puts the list away for a progress sentence by a query on the
// flow's own width, that a flow kept by its caller comes back after a reload
// with its drafts and without a password, that a letter being composed is in no
// draft, that each way a secret is told keeps one out of a draft alone, that a press outside takes the reader out
// only once the focus has left, the accessibility tree, a second seat's hover
// and focus drawn as the first's, and the page with the script blocked.

import { expect, test } from "@playwright/test";

import { LOCALES, PAGE, showParts, url } from "./pages.js";
import { differing } from "./pixels.js";

async function open(page, locale = "en") {
  await page.goto(url(PAGE.taskFlow, locale));
  await showParts(page);
}

const flow = (page, name) => page.locator(`[data-nd-task-flow="${name}"]`).first();
const heading = (page, name) => flow(page, name).locator(".nd-task-flow-heading");
const task = (page, name, number) => flow(page, name).locator(`.nd-task-flow-go[data-nd-task="${number}"]`);
const field = (page, name, suffix) => page.locator(`#nd-input-${name}-${suffix}`);
const go = (page, name) => flow(page, name).locator(".nd-task-flow-actions > .nd-button[type=submit]");

/** The overview's flow: three tasks, kept by the page. */
const HERO = "overview-task-flow";

/** Every event a flow says from now on, in order. */
async function listen(page) {
  await page.evaluate(() => {
    window.heard = [];
    for (const type of ["nd-task-flow-draft", "nd-task-flow-finish", "nd-task-flow-go"]) {
      document.addEventListener(type, (event) => {
        const { data, ...rest } = event.detail;
        window.heard.push({ type, ...rest, data: data ? [...data] : undefined });
      });
    }
  });
  return () => page.evaluate(() => window.heard);
}

/** Where the keyboard is: a short description of the focused element. */
const focused = (page) =>
  page.evaluate(() => {
    const one = document.activeElement;
    if (!one || one === document.body) return "body";
    if (one.matches(".nd-task-flow-heading")) return `heading:${one.textContent}`;
    if (one.matches(".nd-task-flow-go")) return `task:${one.getAttribute("data-nd-task")}`;
    if (one.matches("input")) return `input:${one.name}`;
    if (one.closest(".nd-task-flow-back")) return "back";
    if (one.matches(".nd-button[type=submit]")) return "continue";
    return one.tagName.toLowerCase();
  });

test("the keyboard alone walks the flow, and each new task's heading takes the focus", async ({ page }) => {
  await open(page);
  const heard = await listen(page);
  const name = field(page, HERO, "name");
  await name.focus();
  await page.keyboard.type("Ada");
  await page.keyboard.press("Enter");

  // ENTER FINISHED THE TASK, THE CALLER MOVED ON, AND THE FOCUS FOLLOWED.
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "2");
  await expect.poll(() => focused(page)).toBe("heading:Email");
  const finished = (await heard()).filter((one) => one.type === "nd-task-flow-finish");
  expect(finished).toHaveLength(1);
  expect(finished[0].name).toBe(HERO);
  expect(finished[0].task).toBe(1);
  expect(finished[0].draft).toEqual([[`${HERO}-name`, "Ada"]]);
  expect(finished[0].data).toEqual([[`${HERO}-name`, "Ada"]]);
  const drafts = (await heard()).filter((one) => one.type === "nd-task-flow-draft");
  expect(drafts.at(-1).draft, "each key said the draft").toEqual([[`${HERO}-name`, "Ada"]]);

  // TAB WALKS THE TASK, ITS TWO CONTROLS, THEN THE DONE AND CURRENT TASKS. The
  // third is still to come, so it is no stop and the next Tab leaves the flow.
  const walk = [];
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press("Tab");
    walk.push(await focused(page));
  }
  expect(walk.slice(0, 5)).toEqual([`input:${HERO}-email`, "continue", "back", "task:1", "task:2"]);
  expect(await flow(page, HERO).evaluate((one) => one.contains(document.activeElement))).toBe(false);

  // ENTER ON A DONE TASK GOES BACK TO IT, with the draft the caller kept.
  await task(page, HERO, 1).focus();
  await page.keyboard.press("Enter");
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "1");
  await expect.poll(() => focused(page)).toBe("heading:Name");
  await expect(name).toHaveValue("Ada");
  const went = (await heard()).filter((one) => one.type === "nd-task-flow-go");
  expect(went.at(-1)).toMatchObject({ name: HERO, task: 1 });

  // SPACE ON THE CURRENT TASK TAKES THE FOCUS TO ITS HEADING, and says nothing.
  const before = (await heard()).length;
  await task(page, HERO, 1).focus();
  await page.keyboard.press("Space");
  await expect.poll(() => focused(page)).toBe("heading:Name");
  expect((await heard()).length, "a press on the current task said something").toBe(before);
});

test("the back control goes back one task, and is not on the first", async ({ page }) => {
  await open(page);
  const back = flow(page, HERO).locator(".nd-task-flow-back");
  await expect(back).toBeHidden();
  await field(page, HERO, "name").fill("Ada");
  await go(page, HERO).click();
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "2");
  await expect(back).toBeVisible();
  await back.locator("button").click();
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "1");
  await expect.poll(() => focused(page)).toBe("heading:Name");
});

test("the step is said once, by the focus, and no region repeats it", async ({ page }) => {
  await open(page);
  await page.evaluate((name) => {
    window.landed = 0;
    document
      .querySelector(`[data-nd-task-flow="${name}"] .nd-task-flow-heading`)
      .addEventListener("focus", () => {
        window.landed += 1;
      });
  }, HERO);
  await field(page, HERO, "name").fill("Ada");
  await go(page, HERO).click();
  await expect.poll(() => focused(page)).toBe("heading:Email");
  expect(await page.evaluate(() => window.landed), "the heading took the focus more than once").toBe(1);
  // A live region would say the step a second time, beside the focus.
  expect(
    await flow(page, HERO).locator('[aria-live], [role="status"], [role="alert"], [role="log"]').count(),
  ).toBe(0);

  // A CHANGE THE READER DID NOT MAKE IN THE FLOW MOVES NOTHING. The keyboard is
  // elsewhere on the page, and the caller moves the flow on.
  await page.locator("main h1").first().evaluate((one) => {
    one.tabIndex = -1;
    one.focus();
  });
  await flow(page, HERO).evaluate((one) => one.setAttribute("data-nd-current", "3"));
  await page.waitForTimeout(50);
  expect(await focused(page), "a change made elsewhere took the keyboard").toBe("h1");
});

test("a press on text elsewhere takes the reader out of the flow, so a change moves nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await open(page);
  await field(page, HERO, "name").focus();
  await page.keyboard.type("Ada");

  // A PARAGRAPH FAR BELOW, which takes no focus: the press sends the focus to
  // `<body>` with no element to name, as a control that went with its task
  // does.
  await page.evaluate(() => {
    const takes = "a, button, input, select, textarea, [tabindex]";
    const far = [...document.querySelectorAll("main p")]
      .filter((one) => !one.closest("[data-nd-task-flow]") && !one.querySelector(takes) && !one.closest(takes))
      .filter((one) => one.checkVisibility() && one.textContent.trim() !== "")
      .at(-1);
    far.setAttribute("data-probe-far", "");
  });
  // HELD DOWN, so the change comes before the press's `click`: the focus left
  // as the button went down, and that is when the reader left.
  const far = page.locator("[data-probe-far]");
  await far.scrollIntoViewIfNeeded();
  const box = await far.boundingBox();
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  await page.mouse.down();
  expect(await focused(page)).toBe("body");
  const before = await page.evaluate(() => window.scrollY);
  expect(before, "the paragraph is not far from the flow").toBeGreaterThan(500);

  // The caller moves the flow on, as another seat or a command would.
  await flow(page, HERO).evaluate((one) => one.setAttribute("data-nd-current", "2"));
  await page.waitForTimeout(50);
  expect(await focused(page), "a change made elsewhere took the focus").toBe("body");
  expect(await page.evaluate(() => window.scrollY), "a change made elsewhere scrolled the page").toBe(before);
  await page.mouse.up();
});

/** A page that a finger reaches, and the touches CDP sends it. */
async function touchPage(browser) {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 400, height: 700 } });
  const page = await context.newPage();
  await open(page);
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: Math.round(x), y: Math.round(y), id: 1 }],
    });
  // Every press and every click from now on, by where it landed.
  await page.evaluate((name) => {
    window.pressed = [];
    const flowOf = () => document.querySelector(`[data-nd-task-flow="${name}"]`);
    for (const type of ["pointerdown", "click"]) {
      document.addEventListener(
        type,
        (event) => window.pressed.push(`${type}:${flowOf().contains(event.target) ? "in" : event.target.tagName}`),
        { capture: true },
      );
    }
  }, HERO);
  return { context, page, touch, pressed: () => page.evaluate(() => window.pressed) };
}

/** A paragraph outside the flow, in the window and taking no focus: where a finger lands on it. */
const textOutside = (page) =>
  page.evaluate((name) => {
    const flow = document.querySelector(`[data-nd-task-flow="${name}"]`);
    const takes = "a, button, input, select, textarea, label, [tabindex]";
    for (const one of document.querySelectorAll("main p")) {
      if (flow.contains(one) || one.closest(takes) || one.querySelector(takes)) continue;
      const box = one.getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight || box.width === 0) continue;
      const x = box.left + 4;
      const y = box.top + box.height / 2;
      if (one.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null;
  }, HERO);

test("a finger panning the page from text elsewhere leaves the reader in the flow", async ({ browser }) => {
  const { context, page, touch, pressed } = await touchPage(browser);
  // A CALLER THAT TAKES THE OLD TASK'S CONTROLS OFF THE PAGE, as the desktop's
  // patcher does, before the page's own caller draws the next task: the
  // keyboard is then on `<body>`, and only where the reader was says it goes
  // to the new heading.
  await page.evaluate(() => {
    document.addEventListener(
      "nd-task-flow-finish",
      (event) => {
        const stage = event.target.closest(".nd-example-tasks");
        stage.querySelector(`[data-nd-example-task="${event.detail.task}"]`)?.remove();
      },
      { capture: true },
    );
  });
  await field(page, HERO, "name").tap();
  await page.keyboard.type("Ada");
  expect(await focused(page)).toBe(`input:${HERO}-name`);

  // A PAN, from a paragraph outside the flow: the finger goes down there and
  // moves up the page, which scrolls it and moves no focus.
  const from = await textOutside(page);
  expect(from, "no paragraph outside the flow is in the window").not.toBeNull();
  const before = await page.evaluate(() => window.scrollY);
  await touch("touchStart", from.x, from.y);
  for (let step = 1; step <= 6; step += 1) await touch("touchMove", from.x, from.y - step * 30);
  await touch("touchEnd", 0, 0);
  await expect.poll(() => page.evaluate(() => window.scrollY), { message: "the finger did not pan" }).not.toBe(before);
  expect(await pressed(), "the pan's press was not heard outside the flow").toContain("pointerdown:P");
  expect(await pressed(), "a pan made a click").not.toContain("click:P");
  expect(await focused(page), "a pan moved the focus").toBe(`input:${HERO}-name`);

  // ENTER FINISHES THE TASK, its controls go, and the keyboard is the flow's.
  await page.keyboard.press("Enter");
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "2");
  await expect.poll(() => focused(page), { message: "a pan took the reader out of the flow" }).toBe("heading:Email");
  await context.close();
});

test("a finger tapping text elsewhere takes the reader out of the flow, so a change moves nothing", async ({
  browser,
}) => {
  const { context, page, touch, pressed } = await touchPage(browser);
  await field(page, HERO, "name").tap();
  await page.keyboard.type("Ada");

  // A TAP: the focus leaves once the finger lifts, after the press was said,
  // and only the tap's `click` comes after that.
  const at = await textOutside(page);
  expect(at, "no paragraph outside the flow is in the window").not.toBeNull();
  await touch("touchStart", at.x, at.y);
  // A finger rests a moment, and the press's own task runs before it lifts.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
  await touch("touchEnd", 0, 0);
  await expect.poll(() => focused(page), { message: "a tap on text kept the focus" }).toBe("body");
  expect(await pressed()).toEqual(expect.arrayContaining(["pointerdown:P", "click:P"]));
  const before = await page.evaluate(() => window.scrollY);

  await flow(page, HERO).evaluate((one) => one.setAttribute("data-nd-current", "2"));
  await page.waitForTimeout(50);
  expect(await focused(page), "a change made elsewhere took the focus").toBe("body");
  expect(await page.evaluate(() => window.scrollY), "a change made elsewhere scrolled the page").toBe(before);
  await context.close();
});

test("a draft holds no password, and a finish carries the whole form", async ({ page }) => {
  await open(page);
  const heard = await listen(page);
  await field(page, HERO, "name").fill("Ada");
  await go(page, HERO).click();
  await field(page, HERO, "email").fill("ada@example.com");
  await go(page, HERO).click();
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "3");
  await field(page, HERO, "password").fill("correct horse battery staple");
  await go(page, HERO).click();

  const all = await heard();
  const last = all.filter((one) => one.type === "nd-task-flow-finish").at(-1);
  expect(last.task).toBe(3);
  expect(last.draft, "a password reached a draft").toEqual([]);
  expect(last.data).toEqual([[`${HERO}-password`, "correct horse battery staple"]]);
  for (const one of all.filter((said) => said.type === "nd-task-flow-draft")) {
    expect(JSON.stringify(one.draft)).not.toContain("correct horse");
  }
  // And so the caller kept none: the page's storage holds no password.
  const kept = await page.evaluate(() => JSON.stringify({ ...sessionStorage }));
  expect(kept).not.toContain("correct horse");
});

test("a letter an input method is composing is in no draft until it is finished, or left", async ({ page }) => {
  await open(page);
  const heard = await listen(page);
  const name = field(page, HERO, "name");
  const drafts = async () =>
    (await heard()).filter((one) => one.type === "nd-task-flow-draft").map((one) => one.draft[0][1]);
  await name.focus();
  await page.keyboard.type("ca");
  expect(await drafts()).toEqual(["c", "ca"]);

  // AS CHROMIUM TELLS IT, by its own input method: two edits, and the end.
  const session = await page.context().newCDPSession(page);
  await session.send("Input.imeSetComposition", { text: "\u306B", selectionStart: 1, selectionEnd: 1 });
  await expect(name).toHaveValue("ca\u306B");
  expect(await drafts(), "a letter being composed was said").toEqual(["c", "ca"]);
  await session.send("Input.insertText", { text: "\u65E5" });
  await expect(name).toHaveValue("ca\u65E5");
  expect(await drafts()).toEqual(["c", "ca", "ca\u65E5"]);

  // AS WEBKITGTK TELLS A DEAD KEY AND ITS LETTER: the mark taken away, an end
  // told then, the letter written as an edit of the composition, and an end
  // told again.
  const tell = (steps) =>
    name.evaluate((el, all) => {
      for (const [type, value] of all) {
        el.value = value;
        el.dispatchEvent(
          type === "input"
            ? new InputEvent("input", { bubbles: true, isComposing: true })
            : type === "change"
              ? new Event("change", { bubbles: true })
              : new CompositionEvent(type, { bubbles: true }),
        );
      }
    }, steps);
  await tell([["compositionstart", "ca\u65E5"], ["input", "ca\u65E5\u00B4"], ["input", "ca\u65E5"], ["compositionend", "ca\u65E5"]]);
  expect(await drafts(), "the mark was said").toEqual(["c", "ca", "ca\u65E5"]);
  await tell([["input", "ca\u65E5\u00E9"], ["compositionend", "ca\u65E5\u00E9"]]);
  expect(await drafts()).toEqual(["c", "ca", "ca\u65E5", "ca\u65E5\u00E9"]);

  // ONE THE KEYBOARD LEAVES HAS NO END THERE. The control says that it changed
  // as the focus goes, and what was left in it is what it holds.
  await tell([["compositionstart", "ca"], ["input", "ca\u00B4"]]);
  expect((await drafts()).length).toBe(4);
  await tell([["change", "ca\u00B4"]]);
  expect((await drafts()).slice(4)).toEqual(["ca\u00B4"]);
});

test("a password the reader revealed stays out of every draft", async ({ page }) => {
  await open(page);
  const heard = await listen(page);
  await field(page, HERO, "name").fill("Ada");
  await go(page, HERO).click();
  await field(page, HERO, "email").fill("ada@example.com");
  await go(page, HERO).click();
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "3");

  // THE INPUT'S OWN REVEAL CONTROL turns the box into `type="text"`, and the
  // reader goes on typing in it.
  const box = field(page, HERO, "password");
  await box.focus();
  await page.keyboard.type("correct horse");
  const reveal = flow(page, HERO).locator("[data-nd-input-reveal]");
  await expect(reveal).toBeVisible();
  await reveal.click();
  await expect(box).toHaveAttribute("type", "text");
  await expect(box).toBeFocused();
  await page.keyboard.type(" battery staple");
  await go(page, HERO).click();

  const all = await heard();
  const drafts = all.filter((one) => one.type === "nd-task-flow-draft" && one.task === 3);
  expect(drafts.length, "no draft was said for the password task").toBeGreaterThan(0);
  for (const one of drafts) {
    expect(JSON.stringify(one.draft), "a revealed password reached a draft").not.toMatch(/horse|staple/);
  }
  const last = all.filter((one) => one.type === "nd-task-flow-finish").at(-1);
  expect(last.draft, "a revealed password reached the finish's draft").toEqual([]);
  expect(last.data).toEqual([[`${HERO}-password`, "correct horse battery staple"]]);
  const kept = await page.evaluate(() => JSON.stringify({ ...sessionStorage }));
  expect(kept, "the caller kept a revealed password").not.toMatch(/horse|staple/);

  // A BOX SEEN AS A PASSWORD ONCE STAYS ONE, by its name, when it carries no
  // other marker and a script of the caller's own reveals it.
  const remembered = await page.evaluate(async () => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    const { draftOf } = await import(new URL("task-flow.js", tag.src).href);
    const form = document.createElement("form");
    form.innerHTML = '<input type="password" name="pin" value="1234"><input name="note" value="hi">';
    const secret = new Set();
    const hidden = draftOf(form, secret);
    form.querySelector("[name=pin]").type = "text";
    return { hidden, after: draftOf(form, secret), fresh: draftOf(form) };
  });
  expect(remembered.hidden).toEqual([["note", "hi"]]);
  expect(remembered.after, "a password revealed by the caller's own script reached a draft").toEqual([
    ["note", "hi"],
  ]);
  expect(remembered.fresh).toEqual([["pin", "1234"], ["note", "hi"]]);
});

// EACH WAY A SECRET IS TOLD, ALONE. The examples' password box is
// `type="password"` when the flow first looks and names `new-password`, so it
// answers to three of the four at once, and a test of it holds none of them.
// Each case below draws into the shown task a field the server drew, as a
// caller drawing its task's controls would, that only one of them tells.

/**
 * Draws into the task `name` shows now the field around `selector` as the
 * server drew it on the page at `from`, enabled, with every `rename[0]` in it
 * spelt `rename[1]` and its controls' `autocomplete` set to `fill` (`null`
 * takes it away), and gives it the system's behaviour.
 */
async function drawField(page, name, { from, selector, rename = ["", ""], fill }) {
  await page.evaluate(
    async ({ name, from, selector, rename, fill }) => {
      const served = new DOMParser().parseFromString(await (await fetch(from)).text(), "text/html");
      const markup = served.querySelector(selector).closest(".nd-field").outerHTML;
      const holder = document.createElement("template");
      holder.innerHTML = rename[0] ? markup.replaceAll(rename[0], rename[1]) : markup;
      const field = holder.content.firstElementChild;
      for (const one of [field, ...field.querySelectorAll("[disabled]")]) one.removeAttribute("disabled");
      field.setAttribute("data-nd-disabled", "false");
      for (const control of field.querySelectorAll("input")) {
        if (fill === null) control.removeAttribute("autocomplete");
        else if (fill !== undefined) control.setAttribute("autocomplete", fill);
      }
      const shown = document.querySelector(`[data-nd-task-flow="${name}"] [data-nd-example-task]:not([hidden])`);
      shown.append(field);
      const tag = document.querySelector('script[type="module"][src*="shell.js"]');
      const { enhanceInputs } = await import(new URL("inputs.js", tag.src).href);
      enhanceInputs(shown);
    },
    { name, from, selector, rename, fill },
  );
}

/** Every draft the flow said, a finish's included, and what the page kept, as text. */
const everythingKept = async (page, heard) =>
  JSON.stringify({
    drafts: (await heard()).map((one) => one.draft),
    kept: await page.evaluate(() => ({ ...sessionStorage })),
  });

test("every box of a one-time code stays out of every draft, with the platform's offer off", async ({ page }) => {
  await open(page);
  const heard = await listen(page);
  // `OtpField { autocomplete: false }`, as an authenticator app's code asks:
  // boxes of `type="text"` with no `autocomplete` and no reveal control.
  await drawField(page, HERO, { from: url(PAGE.otpField), selector: '[data-nd-otp-field="otp-off"]' });
  const boxes = page.locator('input[name="otp-off"]');
  await expect(boxes).toHaveCount(4);
  for (const box of await boxes.all()) {
    await expect(box).toHaveAttribute("type", "text");
    expect(await box.getAttribute("autocomplete")).toBeNull();
  }
  await field(page, HERO, "name").fill("Ada");
  await boxes.first().focus();
  await page.keyboard.type("5678");
  await expect(boxes.last()).toHaveValue("8");
  await go(page, HERO).click();

  const said = await heard();
  expect(said.filter((one) => one.type === "nd-task-flow-draft").length).toBeGreaterThan(0);
  expect(await everythingKept(page, heard), "a one-time code reached a draft").not.toContain("otp-off");
  const last = said.filter((one) => one.type === "nd-task-flow-finish").at(-1);
  expect(last.draft).toEqual([[`${HERO}-name`, "Ada"]]);
  expect(last.data.filter(([key]) => key === "otp-off")).toEqual([
    ["otp-off", "5"],
    ["otp-off", "6"],
    ["otp-off", "7"],
    ["otp-off", "8"],
  ]);
});

test("a revealable box the flow never saw as a password stays out of every draft", async ({ page }) => {
  await open(page);
  const heard = await listen(page);
  // THE EXAMPLES' PASSWORD INPUT AS THE SERVER DREW IT, named afresh and
  // naming no secret fill, drawn while the flow is on another task.
  await drawField(page, HERO, {
    from: url(PAGE.taskFlow),
    selector: `#nd-input-${HERO}-password`,
    rename: [`${HERO}-password`, `${HERO}-pin`],
    fill: null,
  });
  const box = field(page, HERO, "pin");
  await expect(box).toHaveAttribute("type", "password");
  // REVEALED BEFORE THE FLOW SAW IT, as WebKit's press does, giving the
  // reveal control no focus: the box is `type="text"` when it takes the focus.
  await flow(page, HERO).locator(`[data-nd-input="${HERO}-pin"] [data-nd-input-reveal]`).evaluate((one) => one.click());
  await expect(box).toHaveAttribute("type", "text");
  await expect(box).toBeFocused();
  await page.keyboard.type("4321");
  await field(page, HERO, "name").fill("Ada");

  expect(await everythingKept(page, heard), "a revealed box reached a draft").not.toContain("4321");
  const drafts = (await heard()).filter((one) => one.type === "nd-task-flow-draft");
  expect(drafts.at(-1).draft).toEqual([[`${HERO}-name`, "Ada"]]);
});

for (const fill of ["one-time-code", "current-password"]) {
  test(`a text box whose autocomplete is ${fill} stays out of every draft`, async ({ page }) => {
    await open(page);
    const heard = await listen(page);
    // THE EXAMPLES' NAME INPUT, a plain text box with no reveal control,
    // named afresh and naming a secret fill.
    await drawField(page, HERO, {
      from: url(PAGE.taskFlow),
      selector: `#nd-input-${HERO}-name`,
      rename: [`${HERO}-name`, `${HERO}-code`],
      fill,
    });
    const box = field(page, HERO, "code");
    await expect(box).toHaveAttribute("type", "text");
    await box.focus();
    await page.keyboard.type("918273");
    await field(page, HERO, "name").fill("Ada");

    expect(await everythingKept(page, heard), `a box filled as ${fill} reached a draft`).not.toContain("918273");
    const drafts = (await heard()).filter((one) => one.type === "nd-task-flow-draft");
    expect(drafts.at(-1).draft).toEqual([[`${HERO}-name`, "Ada"]]);
  });
}

test("a flow its caller kept comes back after a reload, where the reader left it", async ({ page }) => {
  await open(page);
  await field(page, HERO, "name").fill("Ada");
  await go(page, HERO).click();
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "2");
  await field(page, HERO, "email").fill("ada@example.com");

  await page.reload();
  await showParts(page);
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-current", "2");
  await expect(flow(page, HERO)).toHaveAttribute("data-nd-done", "1");
  await expect(heading(page, HERO)).toHaveText("Email");
  await expect(field(page, HERO, "email")).toHaveValue("ada@example.com");
  await expect(task(page, HERO, 1)).toBeEnabled();
  await expect(task(page, HERO, 1).locator(".nd-icon-glyph")).toBeVisible();
  await expect(task(page, HERO, 2)).toHaveAttribute("aria-current", "step");
  await expect(task(page, HERO, 3)).toBeDisabled();
  // A page that opens takes no keyboard: the flow came back, the reader did not
  // act in it.
  expect(await focused(page)).toBe("body");

  // And the task before it kept its draft too.
  await task(page, HERO, 1).click();
  await expect(field(page, HERO, "name")).toHaveValue("Ada");
});

for (const width of [320, 1280]) {
  test(`a narrow box puts the list away for the progress, never stacking two columns, at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of LOCALES) {
      await open(page, locale);
      for (const name of [HERO, "example-task-flow-narrow"]) {
        const one = flow(page, name);
        await one.scrollIntoViewIfNeeded();
        const parts = await one.evaluate((root) => {
          const at = (selector) => {
            const el = root.querySelector(selector);
            const box = el.getBoundingClientRect();
            return { shown: el.checkVisibility(), left: box.left, right: box.right, top: box.top, bottom: box.bottom };
          };
          return {
            width: root.getBoundingClientRect().width,
            over: root.scrollWidth - root.clientWidth,
            list: at(".nd-task-flow-list"),
            task: at(".nd-task-flow-task"),
            progress: at(".nd-task-flow-progress"),
            marks: root.querySelectorAll(".nd-task-flow-mark").length,
            said: root.querySelector(".nd-task-flow-progress-text").textContent,
          };
        });
        const where = `${name}, ${locale}, ${width}px`;
        expect(parts.over, `${where}: the flow scrolls sideways`).toBeLessThanOrEqual(0);
        // THE BREAKPOINT IS THE FLOW'S OWN BOX: `sm`, 30rem of it.
        const rem = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
        if (parts.width >= 30 * rem) {
          expect(parts.list.shown, `${where}: a wide flow put its list away`).toBe(true);
          expect(parts.progress.shown, `${where}: a wide flow shows the progress`).toBe(false);
          expect(parts.list.left, `${where}: the list is not beside the task`).toBeGreaterThanOrEqual(parts.task.right);
          expect(parts.list.top).toBeCloseTo(parts.task.top, 0);
        } else {
          expect(parts.list.shown, `${where}: a narrow flow kept its list`).toBe(false);
          expect(parts.progress.shown, `${where}: a narrow flow shows no progress`).toBe(true);
          expect(parts.progress.bottom, `${where}: the progress is not above the task`).toBeLessThanOrEqual(
            parts.task.top + 0.5,
          );
          expect(parts.marks).toBe(3);
          expect(parts.said, `${where}: the progress says no numbers`).toMatch(/1.*3|2.*3/);
        }
      }
      // AND THE QUERY IS THE FLOW'S, NOT THE WINDOW'S: the narrow example
      // collapses on a wide window too.
      if (width === 1280) {
        await expect(flow(page, "example-task-flow-narrow").locator(".nd-task-flow-list")).toBeHidden();
        await expect(flow(page, HERO).locator(".nd-task-flow-list")).toBeVisible();
      }
    }
  });
}

test("a narrow flow keeps a way back to a done task", async ({ page }) => {
  // THE LIST IS PUT AWAY BELOW `sm`, so the back control is the only way back,
  // and every flow draws one. The basic example sets the required props alone.
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  const name = "example-task-flow-basic";
  await field(page, name, "name").fill("Ada");
  await go(page, name).click();
  await expect(flow(page, name)).toHaveAttribute("data-nd-current", "2");
  await expect(flow(page, name).locator(".nd-task-flow-list")).toBeHidden();
  const back = flow(page, name).locator(".nd-task-flow-back > .nd-button");
  await expect(back, "a narrow flow on its second task has no way back").toBeVisible();
  await expect(back).toBeEnabled();
  await back.click();
  await expect(flow(page, name)).toHaveAttribute("data-nd-current", "1");
  await expect(field(page, name, "name")).toHaveValue("Ada");
});

test("a narrow flow with every task done reaches each of them again, across a reload too", async ({ page }) => {
  // THE BACK CONTROL REACHES ONLY THE TASK BEFORE, and the list is put away,
  // so a done task after the current one is reached by what the caller makes
  // current next. Walked back to the first task, a flow that stayed put on
  // Continue kept the other two out of reach for good.
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const name = "example-task-flow-basic";
  const one = flow(page, name);
  const at = async (number) => {
    await expect(one).toHaveAttribute("data-nd-current", String(number));
  };
  await field(page, name, "name").fill("Ada");
  await go(page, name).click();
  await at(2);
  await field(page, name, "email").fill("ada@example.com");
  await go(page, name).click();
  await at(3);
  await field(page, name, "password").fill("correct horse battery staple");
  await go(page, name).click();
  await expect(one).toHaveAttribute("data-nd-done", "1,2,3");
  await expect(one.locator(".nd-task-flow-list")).toBeHidden();

  // Wherever the reader stands, Continue goes on to the next task in order.
  const back = one.locator(".nd-task-flow-back > .nd-button");
  while ((await one.getAttribute("data-nd-current")) !== "1") await back.click();
  await expect(back).toBeHidden();
  const walked = [];
  for (let step = 0; step < 3; step += 1) {
    await go(page, name).click();
    await expect
      .poll(async () => one.getAttribute("data-nd-current"), { message: "Continue left a done flow where it was" })
      .not.toBe(walked.at(-1) ?? "1");
    walked.push(await one.getAttribute("data-nd-current"));
  }
  expect(walked, "a done task after the current one is out of reach").toEqual(["2", "3", "1"]);

  // AND A RELOAD DOES NOT TRAP IT: the state comes back on the first task.
  await page.reload();
  await showParts(page);
  await at(1);
  await expect(one).toHaveAttribute("data-nd-done", "1,2,3");
  await go(page, name).click();
  await at(2);
});

test("an example walked in React says its own step", async ({ page }) => {
  await open(page);
  const name = "example-task-flow-basic";
  const frame = page.locator(`[data-nd-frame]:has([data-nd-task-flow="${name}"])`).last();
  await frame.locator('[data-nd-action="frame-impl"]').first().click();
  const slot = frame.locator("[data-nd-react-slot]");
  const react = slot.locator(`[data-nd-task-flow="${name}"]`);
  await expect(react).toHaveCount(1, { timeout: 20000 });

  // THE HIDDEN DIOXUS HALF KEEPS THE SAME IDS, so the React heading's
  // description is the first progress sentence in the document with its id.
  await slot.locator(`input[name="${name}-name"]`).fill("Ada");
  await slot.locator(`input[name="${name}-name"]`).press("Enter");
  await expect(react).toHaveAttribute("data-nd-current", "2");
  const title = react.locator(".nd-task-flow-heading");
  await expect(title).toHaveText("Email");
  await expect(title, "the React heading is described by a stale step").toHaveAccessibleDescription("Task 2 of 3");

  // And the Dioxus half, switched back to, is where the reader left the flow.
  await frame.locator('[data-nd-action="frame-impl"]').first().click();
  await expect(slot.locator("[data-nd-task-flow]")).toHaveCount(0);
  await expect(flow(page, name)).toHaveAttribute("data-nd-current", "2");
  await expect(heading(page, name)).toHaveText("Email");
  await task(page, name, 1).click();
  await expect(field(page, name, "name")).toHaveValue("Ada");
});

test("the accessibility tree names the list, the step and the heading", async ({ page }) => {
  await open(page);
  const name = "example-task-flow-partway";
  const nav = flow(page, name).locator("nav");
  await expect(nav).toHaveAccessibleName("Tasks");
  expect((await nav.ariaSnapshot()).trim()).toBe(
    [
      '- navigation "Tasks":',
      "  - list:",
      "    - listitem:",
      '      - button "1 Name done"',
      "    - listitem:",
      '      - button "2 Email"',
      "    - listitem:",
      '      - button "3 Password not started" [disabled]',
    ].join("\n"),
  );
  await expect(task(page, name, 2)).toHaveAttribute("aria-current", "step");
  const title = heading(page, name);
  await expect(title).toHaveRole("heading");
  await expect(title).toHaveAccessibleName("Email");
  await expect(title).toHaveAccessibleDescription("Task 2 of 3");
  // The marks are a drawing of what the sentence says, and are not read.
  expect(
    await flow(page, name).locator(".nd-task-flow-marks").evaluate((one) => one.getAttribute("aria-hidden")),
  ).toBe("true");
});

test("a second seat's hover and focus on a task are drawn as the first's", async ({ page }) => {
  await open(page);
  await page.mouse.move(0, 0);
  const name = "example-task-flow-partway";
  const done = task(page, name, 1);
  const list = flow(page, name).locator("nav");
  await list.scrollIntoViewIfNeeded();
  const seat = (state, on) =>
    done.evaluate(
      async (element, [which, placed]) => {
        const tag = document.querySelector('script[type="module"][src*="shell.js"]');
        const seats = await import(new URL("seats.js", tag.src).href);
        seats[which]("2", placed ? element : null);
      },
      [state, on],
    );

  const rest = await list.screenshot();
  await done.hover();
  const hovered = await list.screenshot();
  await page.mouse.move(0, 0);
  await seat("seatHover", true);
  await expect(done).toHaveAttribute("data-nd-seat-hover", "2");
  const seated = await list.screenshot();
  await seat("seatHover", false);
  expect(await differing(page, hovered, rest), "a hover on a done task draws nothing").toBeGreaterThan(0);
  expect(await differing(page, hovered, seated), "a second seat's hover is not drawn as the pointer's").toBe(0);

  await done.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const ringed = await list.screenshot();
  await page.evaluate(() => document.activeElement?.blur());
  await seat("seatFocus", true);
  await expect(done).toHaveAttribute("data-nd-seat-focus", "2");
  const seatRinged = await list.screenshot();
  await seat("seatFocus", false);
  expect(await differing(page, ringed, rest), "the keyboard on a done task draws nothing").toBeGreaterThan(0);
  expect(await differing(page, ringed, seatRinged), "a second seat's focus is not drawn as the keyboard's").toBe(0);
});

test("with the script blocked the task is a form that posts, and the list is drawn", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url(PAGE.taskFlow));
  const one = flow(page, "example-task-flow-partway");
  await expect(one.locator("form.nd-task-flow-task")).toHaveAttribute("method", "post");
  await expect(one.locator(".nd-task-flow-heading")).toHaveText("Email");
  await expect(task(page, "example-task-flow-partway", 2)).toHaveAttribute("aria-current", "step");
  await expect(task(page, "example-task-flow-partway", 1).locator(".nd-icon-glyph")).toBeVisible();
  await expect(task(page, "example-task-flow-partway", 2).locator(".nd-icon-glyph")).toBeHidden();
  await context.close();
});

test("a released flow says nothing and moves no focus", async ({ page }) => {
  await open(page);
  const heard = await listen(page);
  await page.evaluate(async () => {
    const tag = document.querySelector('script[type="module"][src*="shell.js"]');
    const module = await import(new URL("task-flow.js", tag.src).href);
    module.releaseTaskFlows(document);
  });
  const name = "example-task-flow-partway";
  await task(page, name, 1).click();
  await field(page, name, "email").focus();
  await flow(page, name).evaluate((one) => one.setAttribute("data-nd-current", "3"));
  await page.waitForTimeout(50);
  expect(await heard()).toEqual([]);
  expect(await focused(page)).toBe(`input:${name}-email`);
});
