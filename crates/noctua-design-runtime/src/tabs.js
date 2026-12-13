// Everything a `Tabs` does once a script is running.
//
// IT SHIPS, for the reason `menu.js` gives: a component whose consumer cannot
// use it is a component that lies.
//
// WHAT THE MARKUP CLAIMS AND WHAT THIS ADDS.
//
// `tabs.toml` argues it in full. With no script every panel is on the page and
// each tab is a link down to the one it names, so nothing claims a role that
// nothing can honour — `Tree`'s rule, applied to a second component. This is
// what earns the roles: it can hide a panel and show another one.
//
// The arrow walk is NOT here. `roving.js` serves a toolbar, a radio group and a
// tab list, because the walk is the same walk and a third copy of Home, End and
// an orientation is a third place to get them wrong.
//
// AND IT SAYS WHETHER A PANEL SCROLLS, as `data-nd-scrolls`. A panel's outline
// is drawn again by a box over what the panel holds (`otp-field.css`), because
// an outline inside it is painted under a block of code or a sticky header
// taken to its edge. That box is placed against the panel, and a box placed
// inside a box that scrolls scrolls with what it holds: on a panel that
// scrolls the ring went with its content, its top first and then the whole of
// it. So the stylesheet draws the box only on a panel read as still,
// `"false"`, and every other panel, one that scrolls or one no script has
// read, keeps its outline alone, which stays on its box. A page can make a
// panel scroll at any time, so a panel is read when it is shown, when the
// keyboard gives it the focus or a seat does (`data-nd-seat-focus`), and when
// it scrolls: each comes before its ring is drawn, or before it moves.
//
// AND HOW WIDE ITS BORDER IS, as `--nd-tab-panel-ring-inset`. The box is placed
// against the panel, which stands it inside the panel's border, and the
// panel's outline is drawn from the outside of its border: on a panel a page
// had bordered, the box drew a second ring inside the border, beside the
// panel's own. So a panel with a border is given how far out the box stands,
// side by side, read at the same moments, and a panel with none is given
// nothing, which the stylesheet reads as standing where it is placed.

import { roving } from "./roving.js";

/** The attribute that says whether a panel scrolls. */
const SCROLLS = "data-nd-scrolls";

/** How far out over a panel's border the box that draws its ring stands. */
const RING_INSET = "--nd-tab-panel-ring-inset";

/** The attribute a seat's focus arrives as (`seats.js`). */
const SEAT_FOCUS = "data-nd-seat-focus";

/**
 * Writes whether `panel` is a box that scrolls: one whose overflow is neither
 * `visible` nor `clip` on either axis, which a script, a focus or a search can
 * scroll even where a reader cannot. And how far out the box that draws its
 * ring stands, the width of its border on each side, on a panel that has one.
 * Each only when the answer changed.
 */
function readPanel(panel) {
  const style = getComputedStyle(panel);
  const still = [style.overflowX, style.overflowY].every((overflow) => overflow === "visible" || overflow === "clip");
  const value = String(!still);
  if (panel.getAttribute(SCROLLS) !== value) panel.setAttribute(SCROLLS, value);
  // A computed border width is a length in pixels, and none where the border
  // has no style.
  const widths = ["Top", "Right", "Bottom", "Left"].map((side) => Number.parseFloat(style[`border${side}Width`]) || 0);
  const inset = widths.some((width) => width > 0) ? widths.map((width) => `${-width}px`).join(" ") : "";
  if (panel.style.getPropertyValue(RING_INSET) === inset) return;
  if (inset) panel.style.setProperty(RING_INSET, inset);
  else panel.style.removeProperty(RING_INSET);
}

// WHAT THE MARKUP CLAIMS AND WHAT THIS ADDS.
//
// `tabs.toml` argues it in full. With no script every panel is on the page and
// each tab is a link down to the one it names, so nothing claims a role that
// nothing can honour — `Tree`'s rule, applied to a second component. This is
// what earns the roles: it can hide a panel and show another one.
//
// The arrow walk is NOT here. `stops()` and `roving()` above serve a toolbar, a
// radio group and now a tab list, because the walk is the same walk and a third
// copy of Home, End and an orientation is a third place to get them wrong.

/** Every enhanced strip's teardown, so a subtree can be released. */
const tabStrips = new WeakMap();

/**
 * Takes the roles and the walk back off every strip under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER. The roles go back with the listeners, because a strip
 * still claiming `role="tablist"` with nothing answering its arrow keys is the
 * exact defect this file refuses everywhere else: a promise the markup makes
 * and nothing keeps.
 */
export function releaseTabs(root = document) {
  for (const strip of root.querySelectorAll("[data-nd-tabs]")) {
    if (strip.dataset.ndEnhanced !== "tabs") continue;
    tabStrips.get(strip)?.abort();
    tabStrips.delete(strip);
    strip.removeAttribute("role");
    for (const tab of strip.querySelectorAll(".nd-tab")) {
      tab.removeAttribute("role");
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      panel?.removeAttribute("role");
      panel?.removeAttribute(SCROLLS);
      panel?.style.removeProperty(RING_INSET);
    }
    delete strip.dataset.ndEnhanced;
  }
}

export function enhanceTabs(root = document) {
  for (const strip of root.querySelectorAll("[data-nd-tabs]")) {
    if (strip.dataset.ndEnhanced) continue;
    const tabs = [...strip.querySelectorAll(".nd-tab")];
    if (tabs.length === 0) continue;
    strip.dataset.ndEnhanced = "tabs";
    const binding = new AbortController();
    tabStrips.set(strip, binding);
    const signal = binding.signal;

    // THE PANELS ARE SIBLINGS OF THE STRIP, NEVER CHILDREN: a tab list may hold
    // tabs and nothing else. Each is found by the id its own tab already points
    // at, so nothing here needs to know where a caller put them.
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));

    const show = (at) => {
      tabs.forEach((tab, index) => {
        const on = index === at;
        tab.setAttribute("aria-selected", String(on));
        tab.dataset.ndSelected = String(on);
        tab.tabIndex = on ? 0 : -1;
        const panel = panels[index];
        if (!panel) return;
        panel.hidden = !on;
        // A panel whose content has no stop of its own is one a keyboard could
        // not reach at all, so the panel itself is the stop.
        panel.tabIndex = 0;
        readPanel(panel);
      });
    };

    // A PANEL IS READ AGAIN BEFORE ITS RING IS DRAWN, OR MOVES: the focus the
    // keyboard gives it, the one a seat gives it, which is written and never
    // dispatched, and a scroll, which a panel made to scroll after it took the
    // focus does first.
    const seated = new MutationObserver((records) => {
      for (const record of records) {
        if (record.target.hasAttribute(SEAT_FOCUS)) readPanel(record.target);
      }
    });
    signal.addEventListener("abort", () => seated.disconnect());
    for (const panel of panels) {
      if (!panel) continue;
      panel.addEventListener("focus", () => readPanel(panel), { signal });
      panel.addEventListener("scroll", () => readPanel(panel), { signal, passive: true });
      seated.observe(panel, { attributes: true, attributeFilter: [SEAT_FOCUS] });
    }

    strip.setAttribute("role", "tablist");
    tabs.forEach((tab, index) => {
      tab.setAttribute("role", "tab");
      panels[index]?.setAttribute("role", "tabpanel");
      const choose = (event) => {
        // The `href` is what a page with no script uses. With one, jumping is
        // wrong: the panel arrives exactly where it already was.
        event.preventDefault();
        if (tab.getAttribute("aria-disabled") === "true") return;
        show(index);
        roving(strip);
      };
      tab.addEventListener("click", choose, { signal });
      tab.addEventListener("keydown", (event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        choose(event);
      }, { signal });
    });

    const chosen = tabs.findIndex((tab) => tab.dataset.ndSelected === "true");
    show(chosen === -1 ? 0 : chosen);
  }
}

