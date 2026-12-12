// Everything a `FooterLine` does once a script is running.
//
// IT SHIPS, for the reason `menu.js` gives: a component whose consumer cannot
// use it is a component that lies. A line cut at its end whose control hides
// until a pointer happens onto the line keeps the rest from every reader who
// has no reason to look for it.
//
// WHAT IT DOES:
//
// 1. IT SAYS WHETHER THE LINE IS CUT. While a box in the line that cuts what
//    it holds has more in it than it shows, the line carries
//    `data-nd-cut="true"`, and the stylesheet shows the control that expands
//    it. The boxes are the line's content and its notice, and every box inside
//    them whose overflow is `hidden` or `clip`: a caller that cuts its own
//    words inside the line has cut the line as much as the line has.
// 2. IT MEASURES AGAIN whenever the answer can change: the line changes size,
//    what it holds changes, it expands or collapses, a notice comes or goes,
//    or a face finishes loading and the words take another width.
//
// WHAT IT NEVER DOES:
//
// 1. It never expands or collapses the line. `expanded` is the caller's, and a
//    press on the control reaches the caller through `action`.
// 2. It never cuts anything. The stylesheet cuts, and ends the words of an
//    `info` line and of a notice in an ellipsis; this file reads what was cut.
// 3. It never measures a `prompt` line, which grows and scrolls rather than
//    cuts.
//
// WHAT IT DOES NOT SEE. A face swapped for one already loaded, with nothing in
// the line changed and no size changed, loads nothing and resizes nothing, so
// the line is measured again at its next change rather than at once.

/** The attribute this file writes, and the only one. */
const CUT = "data-nd-cut";

/**
 * The attributes whose change can change what fits. Not `data-nd-cut`, which
 * this file writes, and not a seat's, which only paint.
 */
const WATCHED = ["class", "style", "hidden", "data-nd-expanded", "data-nd-notice", "data-nd-kind"];

/** Every enhanced line's teardown, so a subtree can be released. */
const lines = new WeakMap();

/** Every enhanced line's measure, for the one listener a loaded face tells. */
const measures = new Set();

function measureAll() {
  for (const measure of measures) measure();
}

export function enhanceFooterLines(root = document) {
  for (const line of root.querySelectorAll(".nd-footer-line")) {
    if (line.dataset.ndEnhanced) continue;
    line.dataset.ndEnhanced = "footer-line";
    lines.set(line, enhance(line));
  }
}

/**
 * Takes the behaviour back off every line under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER. The observers go, and so does what this file wrote: a
 * `data-nd-cut` left behind would keep a control showing that nothing would
 * ever hide again.
 */
export function releaseFooterLines(root = document) {
  for (const line of root.querySelectorAll(".nd-footer-line")) {
    if (line.dataset.ndEnhanced !== "footer-line") continue;
    lines.get(line)?.();
    lines.delete(line);
    delete line.dataset.ndEnhanced;
  }
}

/** Whether `box` cuts what it holds and holds more than it shows. */
function cuts(box) {
  const style = getComputedStyle(box);
  const clips = (overflow) => overflow === "hidden" || overflow === "clip";
  return (
    (clips(style.overflowX) && box.scrollWidth > box.clientWidth) ||
    (clips(style.overflowY) && box.scrollHeight > box.clientHeight)
  );
}

/** Whether anything the line holds, or its notice, does not all show. */
function isCut(line) {
  if (line.getAttribute("data-nd-kind") === "prompt") return false;
  for (const part of line.querySelectorAll(":scope > .nd-footer-line-notice, :scope > .nd-footer-line-content")) {
    if (cuts(part)) return true;
    // A drawing's insides are no box, so the walk stays among the elements a
    // stylesheet lays out.
    for (const box of part.querySelectorAll("*")) {
      if (box instanceof HTMLElement && cuts(box)) return true;
    }
  }
  return false;
}

function enhance(line) {
  /** Writes the attribute when the answer changed, and only then. */
  const measure = () => {
    const cut = isCut(line);
    if (cut === (line.getAttribute(CUT) === "true")) return;
    if (cut) line.setAttribute(CUT, "true");
    else line.removeAttribute(CUT);
  };

  // THE LINE CHANGES SIZE with the window, and a part inside it with the
  // control and the notice beside it. Told after layout, so what is read is
  // what is drawn.
  const resized = new ResizeObserver(measure);
  resized.observe(line);
  for (const part of line.children) resized.observe(part);

  // WHAT IT HOLDS CHANGES, which on an info line is every movement of a
  // pointer, and the caller turns `expanded` and `notice` on the line itself.
  const changed = new MutationObserver(measure);
  changed.observe(line, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: WATCHED,
  });

  // A FACE THAT ARRIVES LATE draws the same words at another width, and no box
  // changes size for it: the line's width is the window's.
  if (measures.size === 0) document.fonts?.addEventListener("loadingdone", measureAll);
  measures.add(measure);

  measure();

  return () => {
    resized.disconnect();
    changed.disconnect();
    measures.delete(measure);
    if (measures.size === 0) document.fonts?.removeEventListener("loadingdone", measureAll);
    line.removeAttribute(CUT);
  };
}
