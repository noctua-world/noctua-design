// Which keys an input method has, asked of every script that answers keys.
//
// A KEY AN INPUT METHOD TOOK is reported with the code 229, by every engine,
// and is the input method's own. `isComposing` is not that: it says that a
// composition is open. WebKitGTK, the engine of Noctua's window on Linux, tells
// no `compositionend` for a composition the page left by moving the focus, and
// from then until another one ends, every key pressed anywhere on the page is
// marked `isComposing`, with its own code. A script that turned those away was
// deaf until the reader composed another letter.
//
// So each script is asked twice, with real keys marked as WebKitGTK marks them:
// the reader's key is answered, and the same key as an input method takes it is
// left alone. The prompt has cases of its own, in `prompt.spec.js`.

import { expect, test } from "@playwright/test";

import { PAGE, leftComposing, showParts, url } from "./pages.js";

async function open(page, name) {
  await page.goto(url(PAGE[name]));
  await showParts(page);
}

/** Whether the focused element's scripts took a key the input method had. */
const taken = (page, key) =>
  page.evaluate((name) => {
    const event = new KeyboardEvent("keydown", { key: name, keyCode: 229, bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(event);
    return event.defaultPrevented;
  }, key);

/**
 * Whether the engine may still write `data` in the focused box. WebKitGTK goes
 * on to write a key that was prevented, after a composition left with a dead
 * key, and `beforeinput` is the word it says first.
 */
const written = (page, data) =>
  page.evaluate((text) => {
    const event = new InputEvent("beforeinput", { data: text, inputType: "insertText", bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(event);
    return !event.defaultPrevented;
  }, data);

/** Collects the `detail` of every event of one type the page says. */
const listen = (page, type) =>
  page.evaluate((name) => {
    window.heard = [];
    document.addEventListener(name, (event) => window.heard.push(event.detail));
  }, type);

const heard = (page) => page.evaluate(() => window.heard);

test("an option list walks and chooses, from its control and from itself", async ({ page }) => {
  await open(page, "optionList");
  await listen(page, "nd-option-choose");
  await leftComposing(page);
  const active = (name) => page.locator(`[data-nd-option-list="${name}"] .nd-option-item[data-nd-active="true"]`);

  await page.locator("#example-option-list-box").focus();
  await page.keyboard.press("ArrowDown");
  await expect(active("driven")).toHaveAttribute("data-nd-value", "settings");
  expect(await taken(page, "ArrowDown")).toBe(false);
  expect(await taken(page, "Enter")).toBe(false);
  await expect(active("driven")).toHaveAttribute("data-nd-value", "settings");
  expect(await heard(page)).toEqual([]);
  await page.keyboard.press("Enter");
  expect(await heard(page)).toMatchObject([{ value: "settings" }]);

  await page.locator('[data-nd-option-list="walk"] .nd-option-list-items').focus();
  const from = await active("walk").getAttribute("data-nd-value");
  expect(await taken(page, "ArrowDown")).toBe(false);
  await expect(active("walk")).toHaveAttribute("data-nd-value", from);
  await page.keyboard.press("ArrowDown");
  await expect(active("walk")).not.toHaveAttribute("data-nd-value", from);
});

test("a drawer is dismissed", async ({ page }) => {
  await open(page, "drawer");
  await listen(page, "nd-drawer-dismiss");
  await leftComposing(page);
  const content = page.locator('[data-nd-drawer="overview-drawer"] .nd-drawer-panel > :not(.nd-drawer-rail)').first();
  await content.evaluate((one) => {
    one.tabIndex = -1;
    one.focus();
  });
  await taken(page, "Escape");
  expect(await heard(page)).toEqual([]);
  await page.keyboard.press("Escape");
  expect(await heard(page)).toMatchObject([{ name: "overview-drawer" }]);
});

test("a key capture records a chord", async ({ page }) => {
  await open(page, "keyCapture");
  await listen(page, "nd-key-capture-change");
  await leftComposing(page);
  const capture = page.locator('[data-nd-key-capture="example-key-capture-basic"]');
  await capture.locator(":scope > .nd-key-capture-control").focus();
  await page.keyboard.press("Enter");
  await expect(capture).toHaveAttribute("data-nd-listening", "true");
  expect(await taken(page, "k")).toBe(false);
  expect(await heard(page)).toEqual([]);
  await page.keyboard.press("Control+k");
  expect((await heard(page)).length, "the chord was not recorded").toBe(1);
});

test("the search opens on its keys, and the key that opened it is not typed", async ({ page }) => {
  await open(page, "search");
  await leftComposing(page);
  const dialog = page.locator("#nd-search-docs-dialog");
  const box = page.locator("#nd-search-docs");
  expect(await taken(page, "/")).toBe(false);
  await expect(dialog).toBeHidden();
  await page.keyboard.press("/");
  await expect(dialog).toBeVisible();
  await expect(box).toBeFocused();
  expect(await written(page, "/"), "the key that opened the search was typed into it").toBe(false);
  // The next one is the reader's.
  expect(await written(page, "/")).toBe(true);
  await page.keyboard.type("a/b");
  await expect(box).toHaveValue("a/b");
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeHidden();
  // Only that key is refused: another text put in first is the reader's.
  await page.keyboard.press("/");
  await expect(box).toBeFocused();
  expect(await written(page, "x"), "a text that is not the key that opened the search").toBe(true);
});

test("a tag picker adds a tag on its separator, and the separator is not typed", async ({ page }) => {
  await open(page, "tagPicker");
  const picker = page.locator('[data-nd-tag-picker="labels"]');
  const box = picker.locator(".nd-tag-picker-input");
  const tags = picker.locator(".nd-tag-label");
  await box.focus();
  // With no composition left the key alone is refused, and one pasted after it
  // is the reader's.
  await page.keyboard.type("first,");
  await expect(tags).toHaveText(["first"]);
  expect(await written(page, ","), "a separator pasted after one that was pressed").toBe(true);
  await page.keyboard.press("Backspace");
  await expect(tags).toHaveCount(0);

  await leftComposing(page);
  await page.keyboard.type("alpha");
  expect(await taken(page, ",")).toBe(false);
  await expect(tags).toHaveCount(0);
  await page.keyboard.press(",");
  await expect(tags).toHaveText(["alpha"]);
  expect(await written(page, ","), "the separator was typed into the box it emptied").toBe(false);
  expect(await written(page, ",")).toBe(true);
  await page.keyboard.type("beta");
  await page.keyboard.press("Enter");
  await expect(tags).toHaveText(["alpha", "beta"]);
  await expect(box).toHaveValue("");
  // Only the separator is refused: another text put in first is the reader's.
  await page.keyboard.type("gamma,");
  await expect(tags).toHaveText(["alpha", "beta", "gamma"]);
  expect(await written(page, "x"), "a text that is not the separator pressed").toBe(true);
});

test("a tree is walked", async ({ page }) => {
  await open(page, "tree");
  await leftComposing(page);
  const nodes = page.locator('[data-nd-tree="pages"] .nd-tree-item');
  await nodes.first().focus();
  expect(await taken(page, "End")).toBe(false);
  await expect(nodes.first()).toBeFocused();
  await page.keyboard.press("End");
  await expect(nodes.first()).not.toBeFocused();
});

test("a lineage is walked", async ({ page }) => {
  await open(page, "lineage");
  await leftComposing(page);
  const field = page.locator("[data-nd-lineage-field]").first();
  await field.focus();
  const at = () => page.evaluate(() => document.activeElement?.dataset?.ndId ?? null);
  // The focus brings the module in, so the first press waits until it answers.
  await expect(async () => {
    await page.keyboard.press("ArrowDown");
    expect(await at()).not.toBeNull();
  }).toPass();
  const from = await at();
  expect(await taken(page, "ArrowDown")).toBe(false);
  expect(await taken(page, "ArrowUp")).toBe(false);
  expect(await at()).toBe(from);
});
