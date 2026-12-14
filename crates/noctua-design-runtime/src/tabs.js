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
// read, keeps 0.4.0's outline alone, off its box. A page can make a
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
//
// AND WHETHER THE BOX IS DRAWN AT ALL, as `data-nd-covered`, read whenever the
// keyboard or a seat gives a still panel the focus. The box is placed against
// the panel, so a panel in the flow is placed while it draws it, and a placed
// box is painted with the placed boxes, in the order of the page: over a
// header of the page's own placed before it with no z-index, which a panel
// scrolled under a header that sticks then hid and took the clicks of. 0.4.0's
// panel stayed under it. So the box is drawn only where it is the one way the
// ring shows: where a box the panel holds is painted over the band the ring
// is drawn in, as a block of code or a table's header that sticks is, taken
// to its edge, and where placing the panel moves nothing it holds. A box placed
// against something outside the panel would be placed against the panel
// instead, and one fixed to the window would be held under the page by the
// panel's stacking context, so a panel holding either keeps its outline, unless
// the box is no larger than a pixel, as a line written for a screen reader
// alone is, which shows nothing wherever it stands. Any other panel keeps
// 0.4.0's place in the paint. Its outline is drawn inside it where the panel
// was read whole and nothing it holds covers the band or would move, as
// `"false"`; any other, which a box it holds may cover there, has the attribute
// taken off and keeps 0.4.0's outline, off its box, which nothing it holds
// covers: inside it, a block of code at the panel's edge hid the ring there.
// Read again at the next focus, not while it lasts.
//
// A BOX IS LIFTED BY EVERY PROPERTY THAT MAKES IT A STACKING CONTEXT, in
// either engine (`lifted()`), and one missed there is a ring hidden: read as
// `"false"`, a panel holding a fill at its edge that `content-visibility`,
// `transform-style`, `backface-visibility`, `view-transition-name`, a
// reflection, a mask's border or an `offset-path` lifted drew its outline
// inside itself, under the fill, where 0.4.0 drew it off the box, whole. And
// an engine paints some boxes over that outline for a reason their style does
// not give (`apart()`): a video, a canvas and a box that scrolls what it holds,
// in WebKitGTK, and a meter and a player's controls, in Chromium. They are
// read as covering the band in both engines, as a property only one engine
// lifts by is, so the box is drawn over them and the ring stays inside the
// panel, where nothing that holds the panel cuts it. A box with a tree of its
// own, a shadow root, is a box the reading does not enter, so it may hold a
// box that covers the band or one that placing the panel would move: the
// reading stops there, and the panel keeps 0.4.0's outline, off its box.
//
// AND IT READS SO MANY OF THE BOXES A PANEL HOLDS AND NO MORE, `READ`, because
// a focus is the keyboard's way into the panel, the Tab from the strip, and a
// seat's. Read whole at each focus, a table of two thousand rows held that Tab
// for a tenth of a second and one of ten thousand for half a second, where
// 0.4.0 read nothing. A panel holding more keeps 0.4.0's place in the paint and
// its outline off its box, since a box left unread may be one that placing
// the panel would move, or one that covers the band inside it.
//
// AND WHETHER THE PAGE LEFT IT IN THE FLOW, as `data-nd-in-flow`, read at the
// same moment with the stylesheet's own place for it taken away. The stylesheet
// places only such a panel, so one the page places, in a layer of its own or
// in none, whatever order its layers are named in, stays where the page put it.

import { roving } from "./roving.js";

/** The attribute that says whether a panel scrolls. */
const SCROLLS = "data-nd-scrolls";

/** How far out over a panel's border the box that draws its ring stands. */
const RING_INSET = "--nd-tab-panel-ring-inset";

/**
 * The attribute that says, on a still panel read whole, whether a box it holds
 * is painted over its ring: `"true"`, where the ring is drawn over it, and
 * `"false"`. Taken off where the panel was not read whole.
 */
const COVERED = "data-nd-covered";

/** The attribute that says the page left a covered panel in the flow. */
const IN_FLOW = "data-nd-in-flow";

/** The attribute a seat's focus arrives as (`seats.js`). */
const SEAT_FOCUS = "data-nd-seat-focus";

/** What a property is where an engine does not know it. */
const own = (style, property) => style[property] ?? "none";

/**
 * The properties `will-change` names that lift a box, as an engine writes
 * them without a `-webkit-` before them: each one whose value other than its
 * first makes a stacking context, read in pixels over an outline drawn inside
 * a box that holds it, in Chromium 150 or WebKitGTK 2.52 (`z-index` and
 * `mask-border` in WebKitGTK alone, `offset`, `offset-position` and
 * `mask-box-image-source` in Chromium alone). Named whole: `scroll-position`
 * lifts nothing, nor `transform-origin`, `perspective-origin`,
 * `mask-position` or `offset-rotate`, and read as `position` and the rest
 * within them, a panel holding one was placed to draw a box it did not need.
 */
const PROMISED = new Set([
  "backdrop-filter", // allow-literal: a name `will-change` writes, read by the script, not a glass of its own
  "box-reflect",
  "clip-path",
  "contain",
  "filter",
  "isolation",
  "mask",
  "mask-border",
  "mask-box-image",
  "mask-box-image-source",
  "mask-image",
  "mix-blend-mode",
  "offset",
  "offset-path",
  "offset-position",
  "opacity",
  "perspective",
  "position",
  "rotate",
  "scale",
  "transform",
  "transform-style",
  "translate",
  "view-transition-name",
  "z-index",
]);

/**
 * Whether the box `style` describes is painted after an outline of a box that
 * holds it: a placed box, or one a stacking context of its own lifts, which an
 * engine paints with the placed boxes. A z-index lifts only an item of a flex
 * or a grid box, among boxes that are not placed. Each property was read in
 * pixels, in Chromium 150 and WebKitGTK 2.52, as a fill it lifts painted over
 * that outline; `container-type`, `contain: size` or `style`, `zoom` and an
 * `overflow` lift nothing. `will-change` is read whole, its names in any case.
 */
function lifted(style, parent) {
  return (
    style.position !== "static" ||
    [
      "transform",
      "translate",
      "rotate",
      "scale",
      "filter",
      "backdropFilter",
      "clipPath",
      "maskImage",
      "maskBorderSource",
      "webkitMaskBoxImageSource",
      "webkitBoxReflect",
      "perspective",
      "offsetPath",
      "viewTransitionName",
    ].some((property) => own(style, property) !== "none") ||
    Number.parseFloat(style.opacity) < 1 ||
    own(style, "mixBlendMode") !== "normal" ||
    style.isolation === "isolate" ||
    style.transformStyle === "preserve-3d" ||
    style.backfaceVisibility === "hidden" ||
    ["auto", "hidden"].includes(style.contentVisibility) ||
    /paint|layout|strict|content/.test(style.contain) ||
    style.willChange
      .toLowerCase()
      .split(",")
      .some((name) => PROMISED.has(name.trim().replace(/^-webkit-/, ""))) ||
    (style.zIndex !== "auto" && /flex|grid/.test(getComputedStyle(parent).display))
  );
}

/** The boxes an engine draws itself, which one paints over an outline of a box that holds them. */
const DRAWN = new Set(["VIDEO", "AUDIO", "CANVAS", "METER"]);

/**
 * Whether an engine paints the box `style` describes over an outline of a box
 * that holds it for a reason its style does not give, read in pixels at the
 * edge of a box with an outline inside it: a video, and a canvas WebGL draws,
 * over it in WebKitGTK 2.52 and under it in Chromium 150; a meter and a
 * player's controls over it in Chromium; and a box that scrolls what it holds,
 * one whose overflow a reader scrolls and that holds more than it shows, over
 * it in WebKitGTK. What such a box holds is clipped to it, so only its own
 * edges are asked. An iframe, an image, an embed, a canvas with no context, a
 * control of a form that holds no more than it shows, a box whose overflow is
 * hidden and one that scrolls but holds no more than it shows were painted
 * under it in both. No script can ask a canvas what draws it, so every canvas
 * is read as one WebGL draws: the box is drawn where the outline showed.
 */
function apart(element, style) {
  return (
    DRAWN.has(element.tagName) ||
    ([style.overflowX, style.overflowY].some((overflow) => overflow === "auto" || overflow === "scroll") &&
      (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight))
  );
}

/**
 * Whether `element` has a tree of its own the reading does not enter: a placed
 * box at its edge inside a shadow root was painted over an outline of a box
 * that holds it, in both engines. A root a script can see says so, and a custom
 * element may hold one that is closed. A closed root on one of HTML's own
 * elements no script can see, and a box placed at the edge inside one still
 * hides the ring.
 */
const rooted = (element) =>
  element.shadowRoot !== null || (element instanceof HTMLElement && element.localName.includes("-"));

/**
 * How many of the boxes a still panel holds a focus reads, at most. Read, a
 * box costs a focus six microseconds in WebKitGTK and nine in Chromium, so
 * this many is three or four milliseconds, under a quarter of a frame.
 */
const READ = 500;

/**
 * Whether `element` or anything it holds is drawn larger than a pixel. A box
 * no larger, as a line written for a screen reader alone is, shows nothing
 * wherever it is placed. Every box it reads after `element` is one `spend`
 * must allow, and one it refuses ends the reading.
 */
function shows(element, spend) {
  const large = (one) => [...one.getClientRects()].some((rect) => rect.width > 1 && rect.height > 1);
  if (large(element)) return true;
  for (const one of element.getElementsByTagName("*")) {
    if (!spend() || large(one)) return true;
  }
  return false;
}

/**
 * Whether `panel` holds a box painted over the band its ring is drawn in, as
 * deep into it as `depth`, and whether placing the panel would move a box it
 * holds that shows. What a lifted box holds is painted with it, so it is read
 * as lifted too, and a box an engine paints over the band all the same
 * (`apart()`) covers it as a lifted one does. Null where the panel holds more
 * than `READ` boxes, which says neither. The reading stops at the first box
 * that would move, and at a box with a tree of its own, which may hold one, so
 * there what covers the band is not known.
 */
function holds(panel, depth) {
  const edge = panel.getBoundingClientRect();
  const over = (rect) =>
    rect.width > 0 &&
    rect.height > 0 &&
    rect.right > edge.left &&
    rect.left < edge.right &&
    rect.bottom > edge.top &&
    rect.top < edge.bottom &&
    (rect.left < edge.left + depth ||
      rect.right > edge.right - depth ||
      rect.top < edge.top + depth ||
      rect.bottom > edge.bottom - depth);
  let covered = false;
  let left = READ;
  const spend = () => (left -= 1) >= 0;
  const walk = (parent, late) => {
    for (const child of parent.children) {
      if (!spend()) return true;
      const style = getComputedStyle(child);
      if (style.display === "none") continue;
      const outside =
        style.position === "fixed" ||
        (style.position === "absolute" && child instanceof HTMLElement && !panel.contains(child.offsetParent));
      if ((outside && shows(child, spend)) || rooted(child)) return true;
      const painted = late || lifted(style, parent);
      if ((painted || apart(child, style)) && [...child.getClientRects()].some(over)) covered = true;
      if (walk(child, painted)) return true;
    }
    return false;
  };
  const moves = walk(panel, false);
  return left < 0 ? null : { covered, moves };
}

/**
 * Writes whether `panel` is a box that scrolls: one whose overflow is neither
 * `visible` nor `clip` on either axis, which a script, a focus or a search can
 * scroll even where a reader cannot. And how far out the box that draws its
 * ring stands, the width of its border on each side, on a panel that has one.
 * And on a still panel that has the keyboard's focus or a seat's, whether the
 * box is drawn, the outline is drawn inside the panel, or neither, and whether
 * the page left the panel in the flow. Each only when the answer changed.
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
  if (panel.style.getPropertyValue(RING_INSET) !== inset) {
    if (inset) panel.style.setProperty(RING_INSET, inset);
    else panel.style.removeProperty(RING_INSET);
  }
  if (!still) {
    panel.removeAttribute(COVERED);
    panel.removeAttribute(IN_FLOW);
    return;
  }
  if (!(panel.matches(":focus") || panel.hasAttribute(SEAT_FOCUS))) return;
  // The stylesheet's own place for the panel, and the box, are taken away
  // while it is read, so what is read is the page's: where it put the panel,
  // and what it placed against what. The ring is the panel's outline, the
  // system's or the page's, read where it stands inside the panel, and the
  // band it is drawn in reaches as far into the panel as the outline is wide
  // or as its offset takes it, the deeper.
  panel.setAttribute(COVERED, "false");
  const depth = Math.max(Number.parseFloat(style.outlineWidth) || 0, -(Number.parseFloat(style.outlineOffset) || 0));
  const read = holds(panel, depth);
  // Read whole, holding nothing that placing the panel would move and no tree
  // the reading does not enter, the answer is the box or the outline inside
  // the panel. Any other panel keeps 0.4.0's ring off its box, which nothing
  // it holds covers.
  const known = read !== null && !read.moves;
  const drawn = known && read.covered;
  const flows = drawn && style.position === "static";
  if (flows !== panel.hasAttribute(IN_FLOW)) panel.toggleAttribute(IN_FLOW, flows);
  if (known) panel.setAttribute(COVERED, String(drawn));
  else panel.removeAttribute(COVERED);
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
      panel?.removeAttribute(COVERED);
      panel?.removeAttribute(IN_FLOW);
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

