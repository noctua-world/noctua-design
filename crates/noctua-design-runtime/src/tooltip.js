// Everything a `Tooltip` does once a script is running.
//
// IT SHIPS, for `ColorPicker`'s reason: a component whose consumer cannot use
// it is a component that lies.
//
// THE ANCHORING IS NOT WRITTEN HERE. `anchor.js` is the tenth caller's
// positioning as well as the first's.
//
// WHY THE DESCRIPTION IS WIRED HERE AND NOT IN THE MARKUP.
//
// The control is the caller's own children, and a component cannot put an
// attribute on markup it was handed. So the `aria-describedby` is written on
// the first focusable descendant once, at enhancement, and a control that
// already carries one is left alone rather than overwritten.
//
// THREE WAYS IN, ONE PER READER. `tooltip.toml` argues it in full:
//
// 1. A pointer resting on the control, after the wait its `delay` names. The
//    wait is the guard against a pointer crossing a toolbar and lighting six
//    bubbles on the way past.
// 2. Focus arriving, with no wait. A reader who tabbed onto the control has
//    already chosen it. This is also what serves a screen reader on a touch
//    screen, where focus follows the reader's swipe.
// 3. A touch held on the control, for a sighted reader on a screen with no
//    hover at all. Lifting the finger takes it away, so the control's own
//    action costs nothing.
//
// WHAT IT NEVER DOES:
//
// 1. It never moves focus. Nothing in the bubble is focusable and the bubble is
//    never a tab stop, so there is nowhere for focus to go.
// 2. It never writes a `title` of its own. The one its control carries where
//    that `title` is the control's `aria-label` again, as
//    `Button { hide_label }` writes it, is emptied as the bubble is made the
//    control's hint and given back on release (`repeatsLabel` in `titles.js`
//    says which `title` that is). Emptied and not taken off, because a
//    control with no `title` is given the hint of the nearest element around
//    it that has one, which then opened beside the bubble: a row's full text
//    on a close button (`titles.js` says what was measured). One written on
//    the control after that, as a framework writes it again where it renames
//    a toggle, stays until the tooltip is released and enhanced again:
//    nothing here watches it, `enhanceTooltips` passes over a tooltip it
//    holds, and a page whose controls are renamed as it runs asks
//    `data-nd-page-titles="none"`, which `titles.js` keeps empty. The
//    platform's own bubble cannot be styled, cannot be reached from a
//    keyboard, and opened beside this one under the same resting pointer, in
//    WebKitGTK as a GTK window in the toolkit's face; and Chromium and
//    WebKitGTK read such a `title` as the control's description, the name
//    said twice that the rule below keeps out.
// 3. It never names the control. `aria-describedby` is a description, and
//    assistive technology may read it late or skip it on a reader's setting.
//
// A HINT THAT REPEATS THE NAME IS DRAWN AND NOT ANNOUNCED.
//
// A control that shows an icon and no words has a name nobody sees, and a
// tooltip holding that same name is how a rail shows it. Described by its own
// name, the control would be read out twice. So where the bubble's text is the
// control's `aria-label`, or all of its text, no description is written and the
// bubble is `aria-hidden`: the name is already the control's, and the bubble is
// its drawing. That also keeps a bubble out of a `role="tablist"`, which may
// hold tabs and nothing else.

import { keepAnchored, releaseAnchor } from "./anchor.js";
import { repeatsLabel } from "./titles.js";

/** How much room a bubble wants below the control before it flips above. */
const ROOM = 120;

/** What a tooltip is about, in the order a browser would reach it. */
const CONTROL = "a[href], button, input, select, textarea, summary, [tabindex]";

/** Every enhanced tooltip's teardown, so a subtree can be released. */
const tooltips = new WeakMap();

/** The `title` each control carried before its bubble became its hint. */
const titles = new WeakMap();

export function enhanceTooltips(root = document) {
  for (const element of root.querySelectorAll("[data-nd-tooltip]")) {
    if (element.dataset.ndEnhanced) continue;
    element.dataset.ndEnhanced = "tooltip";
    const binding = new AbortController();
    tooltips.set(element, binding);
    enhance(element, binding.signal);
  }
}

/**
 * Takes the behaviour back off every tooltip under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER. A bubble open at that moment stays in `anchor.js`, which
 * measures it on every scroll frame for ever, and the wait a resting pointer
 * armed still fires into a control nobody can see.
 */
export function releaseTooltips(root = document) {
  for (const element of root.querySelectorAll("[data-nd-tooltip]")) {
    if (element.dataset.ndEnhanced !== "tooltip") continue;
    const bubble = element.querySelector(".nd-tooltip-bubble");
    if (bubble) {
      releaseAnchor(bubble);
      bubble.hidden = true;
    }
    element.removeAttribute("data-nd-shown");
    // THE DESCRIPTION IS TAKEN BACK ONLY IF THIS FILE WROTE IT. A control that
    // arrived with an `aria-describedby` of its own keeps it, which is the same
    // rule `enhance` applies in the other direction.
    const control = element.querySelector(CONTROL);
    if (bubble && control?.getAttribute("aria-describedby") === bubble.id) {
      control.removeAttribute("aria-describedby");
    }
    // And what was written on the bubble for a hint that repeats a name.
    bubble?.removeAttribute("aria-hidden");
    // The title is given back, unless something wrote one since: the empty
    // one is the one `enhance` wrote.
    if (titles.has(control)) {
      if (!control.getAttribute("title")) control.setAttribute("title", titles.get(control));
      titles.delete(control);
    }
    tooltips.get(element)?.abort();
    tooltips.delete(element);
    delete element.dataset.ndEnhanced;
  }
}

/**
 * The wait this tooltip's `delay` names, in milliseconds.
 *
 * Read off the stylesheet rather than written here, because the durations are
 * tokens and a number in this file would be a second copy of one. It comes back
 * shortened under `prefers-reduced-motion`, which is what the reader asked for.
 */
function waitFor(root) {
  const declared = getComputedStyle(root).getPropertyValue("--nd-tooltip-wait");
  const ms = Number.parseFloat(declared);
  return Number.isFinite(ms) ? ms : 0;
}

/** One run of text as a reader hears it: no space at either end, one between words. */
const said = (text) => (text ?? "").replace(/\s+/gu, " ").trim();

/**
 * Whether the hint says nothing but the control's own name.
 *
 * The name is the `aria-label` where there is one, and the control's text
 * otherwise. Nothing here computes a name as a browser does: a control named
 * some third way gets a description, which is what it got before this was
 * asked.
 */
function repeatsName(bubble, control) {
  const hint = said(bubble.textContent);
  if (hint === "") return false;
  const label = control.getAttribute("aria-label");
  return hint === said(label === null ? control.textContent : label);
}

function enhance(root, signal) {
  const bubble = root.querySelector(".nd-tooltip-bubble");
  const control = root.querySelector(CONTROL);
  if (!bubble || !control || !bubble.id) return;

  // See the header: a hint that only repeats the control's name is its
  // drawing, and a description would say the name a second time.
  if (repeatsName(bubble, control)) {
    bubble.setAttribute("aria-hidden", "true");
  } else if (!control.hasAttribute("aria-describedby")) {
    // A control that already has a description keeps it. Two hints about one
    // control is a caller saying something this file cannot arbitrate.
    control.setAttribute("aria-describedby", bubble.id);
  }

  // THE BUBBLE IS THE HINT, so the platform's is emptied: see the header.
  if (repeatsLabel(control)) {
    titles.set(control, control.getAttribute("title"));
    control.setAttribute("title", "");
  }

  /** Whether Escape has refused it until the reader leaves and comes back. */
  let refused = false;
  let waiting = null;

  function show() {
    clearTimeout(waiting);
    if (!bubble.hidden) return;
    bubble.hidden = false;
    root.setAttribute("data-nd-shown", "");
    keepAnchored(bubble, control, { room: ROOM }, hide);
  }

  function hide() {
    clearTimeout(waiting);
    if (bubble.hidden) return;
    releaseAnchor(bubble);
    bubble.hidden = true;
    root.removeAttribute("data-nd-shown");
  }

  /** Opens it now, or after the wait a resting pointer owes. */
  function open(after) {
    if (refused) return;
    clearTimeout(waiting);
    if (after > 0) waiting = setTimeout(show, after);
    else show();
  }

  /** Leaving forgets the refusal, so Escape holds for one visit and no more. */
  function leave() {
    refused = false;
    hide();
  }

  control.addEventListener("pointerenter", (event) => {
    // A COARSE POINTER FIRES THIS ON A TAP, which would make a tooltip open on
    // every press and stay there until the reader touched something else. The
    // held-press path below is the touch answer instead.
    if (event.pointerType === "touch") return;
    open(waitFor(root));
  }, { signal });
  control.addEventListener("pointerleave", leave, { signal });

  control.addEventListener("pointerdown", (event) => {
    // HELD ON A TOUCH SCREEN, and gone the moment the reader has acted with a
    // pointer that can hover. Both are the same sentence about the same press.
    if (event.pointerType === "touch") open(0);
    else hide();
  }, { signal });
  for (const done of ["pointerup", "pointercancel"]) {
    control.addEventListener(done, (event) => {
      if (event.pointerType === "touch") hide();
    }, { signal });
  }

  // `focusin` rather than `focus`, so a control the caller wrapped in something
  // reaches this from whatever inside it actually took the focus.
  root.addEventListener("focusin", () => open(0), { signal });
  root.addEventListener("focusout", (event) => {
    if (root.contains(event.relatedTarget)) return;
    leave();
  }, { signal });

  // The pending wait goes with the listeners that arm it, or a bubble opens
  // over a control whose subtree has already gone.
  signal.addEventListener("abort", () => clearTimeout(waiting));

  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || bubble.hidden) return;
    // Stopped, so a tooltip inside a dialog takes the key rather than closing
    // the surface around it. Focus stays where it is, because the reader was
    // getting rid of the bubble and not of the control.
    event.stopPropagation();
    refused = true;
    hide();
  }, { signal });
}
