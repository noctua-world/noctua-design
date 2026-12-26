// The platform's own hint, emptied on a control whose name it only repeats,
// where a page asks.
//
// WHAT THE COMPONENTS WRITE. A control that shows an icon and no words writes
// its name twice: into `aria-label`, which names it, and into `title`, which
// every engine draws as a hint of its own under a resting pointer. Both halves
// write it on the same controls, `Button { hide_label }` first among them, and
// the scripts of this directory write it on the controls they make or rename
// (a carousel's dots, a tree's toggles, a table's resize handles). Every one
// of those titles is its control's `aria-label`, word for word. The README's
// "A control's name, drawn by the platform" lists every one, and
// `every_title_the_components_write_is_in_the_readmes_list` fails where it
// leaves one out.
//
// WHAT THE PLATFORM DRAWS WITH IT, measured. WebKitGTK 2.52.4 draws a GTK
// tooltip window in the toolkit's own face and size (`Sans 10` where nothing
// sets `gtk-font-name`) and theme, the same logical size at a page zoom of 1
// and of 1.75; WKWebView and WebView2 draw their own. None of it is the
// page's face or its tokens. And both engines measured read the title as the
// control's DESCRIPTION when the name came from `aria-label`: Chromium's tree
// and WebKitGTK's AT-SPI both give such a control the description it is
// named, so a screen reader may say the name twice.
//
// SO A PAGE THAT NAMES ITS CONTROLS ELSEWHERE ASKS FOR NONE.
// `data-nd-page-titles="none"`, on an element around the components, and
// `enhanceTitles()`: every element under it whose `title` is its own
// `aria-label` has that `title` emptied, now and whenever one is written
// again — by a framework drawing a label again, or by a script here renaming
// a toggle. The name stays where it was. A page that says nothing keeps every
// title, as before this file existed, and nothing watches it.
//
// EMPTIED, NOT TAKEN OFF. An element with no `title` is given the hint of the
// nearest element around it that has one. A control whose own was taken off,
// inside a row that carries its full text as a `title`, drew the row's words
// under a resting pointer: WebKitGTK 2.52.4 opened a GTK tooltip of them, at
// 96 dots an inch 303 pixels wide where the control's own name was 119, a
// hint about another element on the control. Emptied, it opens none, at 96
// and at 168 dots an inch. An empty `title` is no hint, and lets none of an
// element around it reach the control.
//
// WHAT IT LEAVES. A title that says something the name does not: an `Abbr`'s
// expansion and a `Truncate`'s full text, which their caller wrote, and the
// words of a `DatePicker`'s marked or refused day, which `date-picker.js`
// writes on a cell no `aria-label` names. And the empty `title` an icon-only
// `Button` with an empty `label` writes in the templates the scripts clone,
// which says that no hint of an element around it reaches it. A host that
// wants no platform hint at all leaves `Abbr`'s and `Truncate`'s `title` unset.
//
// NO OTHER VALUE IS OFFERED. A value that drew this system's own bubble for
// every title it empties would be new behaviour on every icon-only control
// (a wait, a held touch, a description, a layer), so `none` is the only one,
// and any other value is a page that asks nothing.

/** The ask, on an element around the components. */
const ASK = '[data-nd-page-titles="none"]';

/** One run of text as a reader hears it: no space at either end, one between words, and nothing where none is written. */
const said = (text) => (text ?? "").replace(/\s+/gu, " ").trim();

/**
 * Whether `element`'s `title` is only its name again.
 *
 * `tooltip.js` asks the same of the control its bubble draws the name of, on
 * every page, so the two cannot disagree about which titles the system wrote.
 */
export function repeatsLabel(element) {
  const title = said(element.getAttribute("title"));
  // An empty `title` is not the name again, though the name be empty too: it
  // is no hint, and says that none of an element around it reaches this one.
  // And it is what `quiet` writes, so this is what ends the watcher below:
  // counted as the name, an empty `title` beside an empty `aria-label` was
  // emptied as it was heard, which is a write the watcher hears, and the page
  // wrote it again for ever, never leaving its microtasks to draw or answer.
  return title !== "" && title === said(element.getAttribute("aria-label"));
}

/** Empties the `title` of an element under the ask that only repeats its name (see the header). */
function quiet(element) {
  if (repeatsLabel(element) && element.closest(ASK)) element.setAttribute("title", "");
}

/** Quiets `node`, where it is an element and not a shadow root or a fragment, and every element in it. */
function sweep(node) {
  if (node.nodeType === Node.ELEMENT_NODE) quiet(node);
  for (const one of node.querySelectorAll?.("[title][aria-label]") ?? []) quiet(one);
}

/** Each watched root's observer, so it can be released. */
const watched = new WeakMap();

/**
 * Empties the repeated titles under every ask in `root`, and keeps them empty.
 *
 * A root with no ask in it or around it is left alone and costs nothing: no
 * observer is made. Say the ask before calling this. A shadow root is a root
 * of its own, whose ask is one written inside it: `closest` stops at its edge.
 */
export function enhanceTitles(root = document) {
  if (watched.has(root)) return;
  const top = root === document ? document.documentElement : root;
  if (!top.closest?.(ASK) && !top.querySelector(ASK)) return;
  sweep(top);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") sweep(record.target);
      else for (const node of record.addedNodes) sweep(node);
    }
  });
  observer.observe(top, {
    subtree: true,
    childList: true,
    attributeFilter: ["title", "aria-label", "data-nd-page-titles"],
  });
  watched.set(root, observer);
}

/** Stops watching `root`. A title already emptied stays empty. */
export function releaseTitles(root = document) {
  watched.get(root)?.disconnect();
  watched.delete(root);
}
