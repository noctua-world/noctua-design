// Everything a `FooterLine` does once a script is running.
//
// IT SHIPS, for the reason `menu.js` gives: a component whose consumer cannot
// use it is a component that lies. A line cut at its end whose control hides
// until a pointer happens onto the line keeps the rest from every reader who
// has no reason to look for it.
//
// WHAT IT DOES:
//
// 1. IT SAYS WHETHER THE LINE IS CUT. While anything the line holds, or its
//    notice, reaches past where a box around it cuts, the line carries
//    `data-nd-cut="true"`, and the stylesheet shows the control that expands
//    it and cuts the part that gives way, with an ellipsis where its words are
//    text. The boxes are the line's content and its notice, the part that
//    gives way, and every box inside them whose overflow is `hidden` or
//    `clip`: a caller that cuts its own words inside the line has cut the line
//    as much as the line has. A part laid out as `display: contents` is none
//    of them, because it draws no box: what it holds is walked where it
//    stands.
// 2. IT NAMES THE PART OF AN INFO LINE THAT GIVES WAY, with
//    `data-nd-gives-way`: the last part the line lays out, where that is an
//    element. Words after an element are a run of their own that no rule can
//    narrow, so the element before them gave way in their place and was
//    squeezed to nothing, a label before a path or a file's name in a
//    sentence. So where words come last, no part is named, and the line is
//    cut at its own edge as 0.4.0 cut it. A part out of the flow, a name kept
//    for a screen reader alone, and a part not drawn are no part of the row,
//    and the part before them is the last. A part laid out as
//    `display: contents` draws no box to give way with, and none is named.
// 3. IT MEASURES AGAIN whenever the answer can change: the line changes size,
//    what it holds changes, its kind changes, it expands or collapses, a
//    notice comes or goes, or a face finishes loading and the words take
//    another width. A kind turned alone resizes no box this file watches, so
//    only the kind itself, heard, names the part an info line gives way with,
//    or takes the name off a modeline's.
// 4. IT LETS GO OF A LINE TAKEN OFF THE PAGE. A line measured while it is off
//    the page is released as `releaseFooterLines` would release it, and the
//    lines kept for a loaded face are held weakly, so a page a router drops
//    without releasing it first is not kept alive here.
//
// WHAT IS MEASURED IS WHERE THINGS ARE DRAWN, NOT WHAT A BOX COUNTS. A box's
// `scrollWidth` and `clientWidth` are whole pixels, each rounded on its own:
// WebKit at a scale of 1.25 counts a box that holds *Saved.* one pixel wider
// than it shows, and Chromium at 1.75 counts a box as full whose words it ends
// in an ellipsis a quarter of a pixel early. So the words are read where the
// layout put them, as rectangles in fractions of a pixel, and each is held to
// where the boxes around it stop drawing:
//
//   * Words count on both axes. A line of words under the first is cut.
//   * A box counts across the line only. A small `Button` is a pixel taller
//     than the line above and below, and that is its border, not a cut.
//   * Where a box ends its words in an ellipsis, they stop at its content
//     edge, which is where the ellipsis is drawn. Everywhere else they stop at
//     its padding edge, which is where a box cuts.
//
// AND IN ONE SPACE. A rectangle is where a box is drawn, scaled by a zoom or a
// `scale()` around the footer, and a border or a padding is a length in the
// box's own pixels. Taken off a rectangle as it is, a padding's own length in
// from where its box is drawn, the words of a line that fits stood past it
// under a zoom under 1 or in a panel that opens from 90%, and the line said it
// was cut and showed its control with nothing more to show, and went on
// saying so once the panel stood at its size, since a transform changes no
// size; under a zoom over 1, words that reached into the end padding, cut at
// the line's own size, were not. So a border and a padding are scaled as the
// line is, by its rectangle's width over the width the layout gave it, and a
// line is read at every zoom and scale as at its own size.
//
// AND THE PART THAT GIVES WAY IS MEASURED AS IT WILL CUT, BEFORE IT DOES. The
// named part of an info line, and a notice's words, cut only on a line this
// file has marked cut, because a box cut at the edges of its words cuts the
// ink a glyph draws past them, an italic f's hook or a mark above a letter,
// off a line that fits. The named part is narrowed to the room left only
// there too, because narrowed and not cut, the words of one that draws a box
// of its own, a key's chip, ran out past its border on a line with no script.
// And words alone are laid out as a line of text that ends in an ellipsis
// only there, because the ellipsis is drawn a padding's width before the edge
// the line cuts them at, and a line of text on every line cut words 0.4.0
// drew whole and set them apart from the page's own alignment for the row.
// And a notice's words end in one only there, because 0.4.0 ended them in
// none: a page that cuts them with an `overflow` of its own has them cut at
// their edge with no script, as it did. So for as long as this file reads a
// line, the line carries `data-nd-measuring`, and the stylesheet narrows the
// named part, lays out and ends words alone, and ends a notice's words, as it
// does on a cut line; and a child of the content or of the notice that ends
// its words in an ellipsis is measured across the line as it cuts once it
// does, whether it cuts yet or not. The line is cut where the
// ellipsis would be drawn, and the answer is the same before and after the
// stylesheet follows it, whether the line was cut before or not.
//
// WHAT IT NEVER DOES:
//
// 1. It never expands or collapses the line. `expanded` is the caller's, and a
//    press on the control reaches the caller through `action`.
// 2. It never cuts anything. The stylesheet cuts, and ends the words in an
//    ellipsis where it can; this file reads where it cuts, or will.
// 3. It never measures what a `prompt` line holds, which grows and scrolls
//    rather than cuts. Its notice is measured, as on any line.
//
// WHAT IT DOES NOT SEE. A face swapped for one already loaded, with nothing in
// the line changed and no size changed, loads nothing and resizes nothing, so
// the line is measured again at its next change rather than at once. A line
// under a `scale(0)` is drawn nowhere, and nothing it holds can be read: it
// keeps the answer it had, and one first read there says it is not cut until
// its next change, since a transform that ends changes no size. A line drawn
// turned or skewed is read through the upright rectangles round what it
// holds, which are not its edges. And within a sixty-fourth of a pixel of
// fitting the engines disagree: Chromium draws no ellipsis there and WebKit
// may, so a line WebKit ends that close to its edge is not counted as cut, and
// its control waits for a pointer.

/** The attribute this file writes on a line, and the only one it leaves there. */
const CUT = "data-nd-cut";

/**
 * The attribute this file writes on the part of an info line that gives way,
 * and the only one it leaves on what the caller put in the line. Not watched:
 * which part it is follows from what the line holds, which is.
 */
const GIVES = "data-nd-gives-way";

/**
 * The attribute the stylesheet narrows the part that gives way by, as it does
 * on a cut line, for as long as this file reads the line. Taken off in the
 * same task, so it is never drawn, and watched by nothing.
 */
const MEASURING = "data-nd-measuring";

/**
 * The attributes whose change can change what fits. Not `data-nd-cut`, which
 * this file writes, and not a seat's, which only paint.
 */
const WATCHED = ["class", "style", "hidden", "data-nd-expanded", "data-nd-notice", "data-nd-kind"];

/**
 * How far past an edge a word may stand and still count as inside it: a
 * sixty-fourth of a pixel, the finest step an engine lays text out in. A word
 * that ends on the edge is not cut, whatever the scale rounds it to.
 */
const EPSILON = 1 / 64;

/** Every enhanced line's teardown, so a subtree can be released. */
const lines = new WeakMap();

/**
 * Every enhanced line, for the one listener a loaded face tells. Held weakly,
 * so a line that is gone from the page and from its caller is gone from here.
 */
const held = new Set();

/** Each held line's measure. */
const measures = new WeakMap();

function measureAll() {
  for (const ref of held) {
    const line = ref.deref();
    if (line) measures.get(line)?.();
    else held.delete(ref);
  }
}

/** Whether the lines wait for the document's faces to be ready. */
let waiting = false;

/**
 * Measures every held line once the document's faces are ready again: told as
 * a face starts loading, and called where one is loading already as a line is
 * enhanced.
 *
 * AS A FACE STARTS LOADING, NOT AS IT ENDS. Once a face starts loading, the
 * set's `ready` is a promise that waits for it, in Chromium 150 and in
 * WebKitGTK 2.52.4 alike. `loadingdone` is not heard: WebKitGTK 2.52.4, the
 * engine Noctua Central's window runs in, never fires it, for a `FontFace`
 * loaded by a script or for a face a stylesheet names, and fires `loading`
 * alone. A line that waited for it kept the answer it read in the face before:
 * an info line whose words came 1080 pixels wide in a content box of 600 was
 * never said to be cut, at a zoom of 1 and of 1.75, so its words were cut at
 * its edge and the control that shows them did not show. A line enhanced
 * while a face loads heard none of its `loading`, so it waits for the set
 * then too. `table.js` and `option-list.js` hear faces the same way.
 */
function settle() {
  if (waiting) return;
  waiting = true;
  document.fonts.ready.then(() => {
    waiting = false;
    measureAll();
  });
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
  }
}

const clips = (overflow) => overflow === "hidden" || overflow === "clip";

const px = (value) => Number.parseFloat(value) || 0;

/** Nowhere: the edges of a part that cuts nothing yet. */
const EVERYWHERE = { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };

/**
 * How many of the page's pixels each of the line's own is drawn as: the zoom
 * and every `scale()` around the footer, which a rectangle counts and a length
 * the stylesheet gives does not. The line's rectangle over the width the
 * layout gave it, border to border, which no zoom or transform scales; 1 where
 * the layout gave it none, a line that is not drawn.
 */
function drawnScale(line) {
  const style = getComputedStyle(line);
  let width = px(style.width);
  if (!width) return 1;
  if (style.boxSizing !== "border-box") {
    width += px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth);
  }
  return line.getBoundingClientRect().width / width;
}

/**
 * Where `box` stops drawing what it holds, inside `outer`, the edges of the
 * boxes around it: its padding edge on each axis it cuts, and across the line
 * its content edge where it ends its words in an ellipsis. An engine ends only
 * a box of lines of text in one, never a row or a grid. A box that `givesWay`
 * is a part of the line the stylesheet cuts across once the line is cut, and
 * is measured so whether it cuts yet or not. Its border and its padding are
 * lengths in its own pixels, and are drawn `scale` times as long.
 */
function edgesOf(box, style, outer, scale, givesWay = false) {
  const across = clips(style.overflowX) || (givesWay && style.textOverflow === "ellipsis");
  const down = clips(style.overflowY);
  if (!across && !down) return outer;
  const at = box.getBoundingClientRect();
  const ends = across && style.textOverflow === "ellipsis" && !/flex|grid/.test(style.display);
  const inset = (side) => (px(style[`border${side}Width`]) + (ends ? px(style[`padding${side}`]) : 0)) * scale;
  return {
    left: across ? Math.max(outer.left, at.left + inset("Left")) : outer.left,
    right: across ? Math.min(outer.right, at.right - inset("Right")) : outer.right,
    top: down ? Math.max(outer.top, at.top + px(style.borderTopWidth) * scale) : outer.top,
    bottom: down ? Math.min(outer.bottom, at.bottom - px(style.borderBottomWidth) * scale) : outer.bottom,
  };
}

/**
 * Whether anything `part` holds reaches past where it, or a box in it, cuts,
 * on a line drawn `scale` times its own size.
 */
function overflows(part, style, scale) {
  const range = document.createRange();
  const across = (rect, edges) => rect.right > edges.right + EPSILON || rect.left < edges.left - EPSILON;
  const down = (rect, edges) => rect.bottom > edges.bottom + EPSILON || rect.top < edges.top - EPSILON;
  const walk = (parent, edges) => {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (!node.data.trim()) continue;
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (across(rect, edges) || down(rect, edges)) return true;
        }
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const own = getComputedStyle(node);
      if (own.display === "none") continue;
      // A PART WITH NO BOX OF ITS OWN IS NO EDGE. What `display: contents`
      // holds is laid out where it stands, and its own rectangle is nothing,
      // at the page's corner: read as a box that cuts, or as the part that
      // gives way, it cut everything a line that fits holds. So it is walked
      // through, and what it holds is held to the edges around it. Nor is it
      // named as the part that gives way (`givingPart`): last on the line, it
      // gives nothing way, and what it holds is cut at the line's edge.
      if (own.display === "contents") {
        if (walk(node, edges)) return true;
        continue;
      }
      // Out of the flow is out of the line: a name kept for a screen reader
      // alone is a box one pixel square that is not drawn.
      if (own.position === "absolute" || own.position === "fixed") continue;
      for (const rect of node.getClientRects()) {
        if (across(rect, edges)) return true;
      }
      // A drawing's insides are no box, so the walk stays among the elements a
      // stylesheet lays out. A child of the part itself may be the one that
      // gives way.
      if (node instanceof HTMLElement && walk(node, edgesOf(node, own, edges, scale, parent === part))) return true;
    }
    return false;
  };
  return walk(part, edgesOf(part, style, EVERYWHERE, scale));
}

/** Text a line lays out: anything but white space, which a row lays out as nothing. */
const words = (node) => /[^ \t\n\r\f]/.test(node.data);

/**
 * The part of an info line that gives way: the last part its content lays
 * out, where that is an element with a box. Null where words come last, where
 * the last part draws no box, and on any other kind of line.
 */
function givingPart(line) {
  if (line.getAttribute("data-nd-kind") !== "info") return null;
  const content = [...line.children].find((part) => part.classList.contains("nd-footer-line-content"));
  for (let node = content?.lastChild; node; node = node.previousSibling) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (words(node)) return null;
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const own = getComputedStyle(node);
    if (own.display === "none" || own.position === "absolute" || own.position === "fixed") continue;
    return own.display === "contents" ? null : node;
  }
  return null;
}

/**
 * Whether anything the line holds, or its notice, does not all show. Null for
 * a line laid out at a width and drawn at none, under a `scale(0)`, where
 * nothing can be read.
 */
function isCut(line) {
  const prompt = line.getAttribute("data-nd-kind") === "prompt";
  line.setAttribute(MEASURING, "");
  try {
    const scale = drawnScale(line);
    if (!scale) return null;
    for (const part of line.children) {
      const notice = part.classList.contains("nd-footer-line-notice");
      if (!notice && (prompt || !part.classList.contains("nd-footer-line-content"))) continue;
      const style = getComputedStyle(part);
      if (style.display === "none") continue;
      if (overflows(part, style, scale)) return true;
    }
    return false;
  } finally {
    line.removeAttribute(MEASURING);
  }
}

function enhance(line) {
  const ref = new WeakRef(line);

  /** The part this line named as the one that gives way, or null. */
  let giving = null;

  /** Names `part` as the one that gives way, and no other. */
  const name = (part) => {
    if (part === giving && (!part || part.hasAttribute(GIVES))) return;
    giving?.removeAttribute(GIVES);
    giving = part;
    giving?.setAttribute(GIVES, "");
  };

  /**
   * Writes the attributes when the answer changed, and only then. The part
   * that gives way first, because the stylesheet narrows it while the line is
   * read. A line drawn at no size keeps the answer it had.
   */
  const measure = () => {
    if (!line.isConnected) {
      release();
      return;
    }
    name(givingPart(line));
    const cut = isCut(line);
    if (cut === null || cut === (line.getAttribute(CUT) === "true")) return;
    if (cut) line.setAttribute(CUT, "true");
    else line.removeAttribute(CUT);
  };

  // THE LINE CHANGES SIZE with the window, and a part inside it with the
  // control and the notice beside it. Told after layout, so what is read is
  // what is drawn, and told once more when the line leaves the page.
  const resized = new ResizeObserver(measure);
  resized.observe(line);
  for (const part of line.children) resized.observe(part);

  // WHAT IT HOLDS CHANGES, which on an info line is every movement of a
  // pointer, and the caller turns `kind`, `expanded` and `notice` on the line
  // itself.
  const changed = new MutationObserver(measure);
  changed.observe(line, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: WATCHED,
  });

  // A FACE THAT ARRIVES LATE draws the same words at another width, and no box
  // changes size for it: the line's width is the window's (`settle`).
  if (held.size === 0) document.fonts?.addEventListener("loading", settle);
  held.add(ref);
  measures.set(line, measure);
  if (document.fonts?.status === "loading") settle();

  function release() {
    resized.disconnect();
    changed.disconnect();
    held.delete(ref);
    measures.delete(line);
    lines.delete(line);
    if (held.size === 0) document.fonts?.removeEventListener("loading", settle);
    line.removeAttribute(CUT);
    name(null);
    delete line.dataset.ndEnhanced;
  }

  measure();

  return release;
}
