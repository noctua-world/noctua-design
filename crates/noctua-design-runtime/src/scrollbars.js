// The bar that hides itself, in a box that asks for it.
//
// THE ENGINE DRAWS THE BAR AND MOVES IT: `data-nd-scrollbars="auto-hide"` is
// the bar `drawn` asks for, in every respect (`dist/theme.css`), its thumb not
// painted at rest. This file says when a box is not at rest. It makes no
// element, measures nothing and reads no style.
//
// A THUMB SHOWS while its box scrolls, whatever scrolls it, and while a pointer
// moves over the box, and goes `IDLE` milliseconds after the last of either. It
// shows while a pointer is on it or drags it by the sheet's own `:hover`, which
// an engine keeps on a pressed thumb its pointer has left, and WebKitGTK on one
// let go there, until the pointer next moves. It comes and goes at once: a fade
// takes a property the thumb inherits in transition, and that styles all the box
// holds at each frame, 80 to 98 milliseconds of one over 24,000 elements in
// WebKitGTK 2.52.4.
//
// ONE LISTENER OF EACH KIND, ON THE ROOT, hears every box in it, one drawn later
// among them. So a page calls `enhanceScrollbars()` once, and one that draws
// itself region by region pays nothing for a region. The root wears a mark
// while it is heard, and the sheet hides a thumb under that mark alone: with no
// script, or before it runs, the bar is the drawn one.

/** The mark on a root that is heard, and the one on a box whose thumb shows. */
const HEARD = "data-nd-bars-heard";
const SHOWN = "data-nd-bar-shown";

/** How long a thumb stays after the last thing that showed it, in milliseconds. */
const IDLE = 1000;

/** The wait of each box whose thumb shows. */
const waits = new WeakMap();

function show(box) {
  box.toggleAttribute(SHOWN, true);
  clearTimeout(waits.get(box));
  waits.set(box, setTimeout(() => box.removeAttribute(SHOWN), IDLE));
}

/**
 * Shows the thumb of the box that scrolled, or of every box that asks around a
 * pointer that moved, one around a slot among them, which is no ancestor of
 * what the slot holds. A window's scroll is told of the document, and its bar
 * is drawn by the body's rules where the root asks for the drawn bar and the
 * body asks as well.
 */
function hear(event) {
  const { type, target } = event;
  // A form answers `body` or `matches` with a control of that name, and a
  // window, where a path ends, with an element of that `id`: so a document is
  // known by its kind, and an ask is read as an attribute.
  const scrolled = target.nodeType === Node.DOCUMENT_NODE ? target.body : target;
  for (const box of type === "scroll" ? [scrolled] : event.composedPath()) {
    if (box.dataset?.ndScrollbars === "auto-hide") show(box);
  }
}

/** The element that wears a root's mark: a document's own, or a shadow root's host. */
const wearer = (root) => root.documentElement ?? (root instanceof ShadowRoot ? root.host : root);

/** Hides the bar of every box in `root` that asks, now and later. Called again, it does nothing more. */
export function enhanceScrollbars(root = document) {
  for (const type of ["scroll", "pointermove"]) root.addEventListener(type, hear, true);
  wearer(root).toggleAttribute?.(HEARD, true);
}

/** Stops hearing `root`: its boxes have the drawn bar. */
export function releaseScrollbars(root = document) {
  for (const type of ["scroll", "pointermove"]) root.removeEventListener(type, hear, true);
  wearer(root).toggleAttribute?.(HEARD, false);
}
