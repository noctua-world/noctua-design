// Everything a `Drawer` does once a script is running.
//
// IT SHIPS, for the reason `menu.js` gives: a component whose consumer cannot
// use it is a component that lies.
//
// WHAT THE MARKUP AND THE STYLESHEET ALREADY DO. A collapsed drawer is taken to
// nothing along its edge and hidden, which takes it out of the tab order and
// out of the accessibility tree with no script at all. What is left for a
// script is the three things a stylesheet cannot do.
//
// 1. `inert`, WHILE IT SLIDES. The stylesheet hides a collapsing drawer at the
//    end of its slide, or it would slide shut empty. For that long its controls
//    could still take the focus, so `inert` is written the moment `collapsed`
//    is, and taken off the moment it is not.
// 2. THE FOCUS, WHEN THE DRAWER SHUTS AROUND IT. A control that stops being
//    focusable drops the focus on `<body>`, and the next Tab starts again from
//    the top of the window. So the element the focus came in from is
//    remembered, and a drawer that collapses while the focus is inside gives it
//    back there.
// 3. ESCAPE. With the focus inside, Escape says `nd-drawer-dismiss`.
//
// WHAT IT NEVER DOES:
//
// 1. It never opens or shuts the drawer. `collapsed` is the caller's, and this
//    file reads the attribute it becomes. What Escape closes is the caller's to
//    decide as well: the page in focus, one step back inside it, or all of it
//    (`NOCTUA.md §12.11`).
// 2. It never moves the focus in. Opening a region is not a reason to take the
//    keyboard from what the reader was typing in, and the caller that opened
//    the drawer knows whether it did so for the keyboard.
// 3. It never holds the focus in. A drawer is not modal: nothing behind it is
//    inert, and Tab leaves it.

/** The attribute `collapsed` becomes, which is all this file reads. */
const COLLAPSED = "data-nd-collapsed";

/** Every enhanced drawer's teardown, so a subtree can be released. */
const drawers = new WeakMap();

export function enhanceDrawers(root = document) {
  for (const drawer of root.querySelectorAll("[data-nd-drawer]")) {
    if (drawer.dataset.ndEnhanced) continue;
    drawer.dataset.ndEnhanced = "drawer";
    drawers.set(drawer, enhance(drawer));
  }
}

/**
 * Takes the behaviour back off every drawer under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER. The observer goes with the listeners, and so does the
 * `inert` this file wrote: a drawer left `inert` with nothing reading
 * `collapsed` any more would stay unreachable after a caller opened it.
 */
export function releaseDrawers(root = document) {
  for (const drawer of root.querySelectorAll("[data-nd-drawer]")) {
    if (drawer.dataset.ndEnhanced !== "drawer") continue;
    drawers.get(drawer)?.();
    drawers.delete(drawer);
    delete drawer.dataset.ndEnhanced;
  }
}

function enhance(drawer) {
  const binding = new AbortController();
  const { signal } = binding;

  /** Where the focus was before it came in, if it came from anywhere. */
  let from = null;

  drawer.addEventListener("focusin", (event) => {
    // A move from one control in the drawer to the next is not an arrival, and
    // must not replace the place to go back to with a place inside. Every
    // arrival writes it again, so it is never left over from an earlier visit:
    // a focus that came from nowhere, as a pointer's does, leaves nowhere to
    // go back to.
    if (drawer.contains(event.relatedTarget)) return;
    from = event.relatedTarget;
  }, { signal });

  drawer.addEventListener("keydown", (event) => {
    // An input method's Escape cancels its composition and is not the
    // reader's: 229, which an engine reports for a key the method took. Not
    // `isComposing`, which WebKitGTK says of every key after a composition the
    // page left.
    if (event.key !== "Escape" || event.defaultPrevented || event.keyCode === 229) {
      return;
    }
    // A surface open inside the drawer answers first and stops the key, as
    // every surface in this directory does, so reaching here means nothing
    // inside wanted it. Stopped here for the same reason: a `Dialog` around a
    // drawer does not shut on the key that closed a page in it.
    event.stopPropagation();
    drawer.dispatchEvent(
      new CustomEvent("nd-drawer-dismiss", {
        bubbles: true,
        detail: { name: drawer.getAttribute("data-nd-drawer") },
      }),
    );
  }, { signal });

  /** Makes `inert`, and the focus, agree with `collapsed`. */
  function sync() {
    const collapsed = drawer.getAttribute(COLLAPSED) === "true";
    // THE FOCUS IS STILL WHERE IT WAS. An observer is told before anything is
    // drawn again, so a control in a drawer that has just been collapsed still
    // holds the focus here, and that is how this knows the reader is inside. A
    // reader who has left keeps the focus where they put it.
    if (collapsed && drawer.contains(document.activeElement)) {
      const back = from;
      from = null;
      // BEFORE `inert`, so the focus moves once, from the control it is on to
      // the one it came from, and never by way of `<body>`. With nowhere to go
      // back to, the focus is the caller's to place.
      if (back?.isConnected) back.focus({ preventScroll: true });
    }
    drawer.inert = collapsed;
  }

  const observer = new MutationObserver(sync);
  observer.observe(drawer, { attributes: true, attributeFilter: [COLLAPSED] });
  sync();

  return () => {
    observer.disconnect();
    binding.abort();
    drawer.inert = false;
  };
}
