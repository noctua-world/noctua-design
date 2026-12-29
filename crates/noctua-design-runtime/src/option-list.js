// Everything an `OptionList` does once a script is running.
//
// IT SHIPS, because the markup writes `role="listbox"` and a listbox owes a
// keyboard (`NOCTUA.md §9.4`).
//
// THE FOCUS NEVER ENTERS THE LIST'S OPTIONS. One element holds it the whole
// time, and which option the keyboard is on is `data-nd-active` on the option
// and `aria-activedescendant` on the element with the focus. That element is
// one of two:
//
//   * THE LIST ITSELF, where it is a tab stop (`focusable`, the default). The
//     arrows, Home and End, the page keys, Enter, Space and a typed letter are
//     all its own.
//   * A CONTROL THAT NAMES THE LIST IN `aria-controls`: a prompt or a search
//     box a reader goes on typing in while the list is filtered. The arrows,
//     the page keys and Enter are heard on that control and answered here, so
//     a control gains the walk by naming the list and writes none of it. Home,
//     End, Space and letters stay the control's, because there they move the
//     caret and type.
//
// IT MOVES AND IT SAYS. IT CHOOSES NOTHING.
//
// Two events leave the list's root, both bubbling, each with
// `detail: { name, value }`:
//
//   nd-option-active   the keyboard or a pointer moved to another option
//   nd-option-choose   Enter, Space or a press asked for the active option
//
// What `selected` is afterwards is the caller's to render. A list of commands
// runs one and has no chosen row; a list of settings pages has one its caller
// already keeps. A script that kept a second copy of that answer would be a
// second answer.
//
// THE CALLER MAY MOVE IT TOO, AND THE NEWEST MOVE WINS. An interface that is a
// view of state kept elsewhere renders `OptionItem { active: true }` itself.
// This file watches the list, takes an option that gained the attribute from
// outside as the active one, and takes the attribute off the one it had. It
// reads its own writes back off the observer before returning, so it never
// answers itself.
//
// WHAT IT NEVER DOES:
//
// 1. It never wraps. A reader holding the Down arrow stops at the last option,
//    which is how they learn the list has ended.
// 2. It never skips a disabled option. A refused option is reached, announced
//    and not chosen.
// 3. It never takes the focus. A press on an option of a list that is not a
//    tab stop leaves the focus in the control the reader was typing in.
// 4. It never filters. The caller holds the matcher's answer and renders the
//    options it found, with `hits` on each (`NOCTUA.md §12.4`).
// 5. It never moves the page further than the active option needs. A move
//    scrolls the box that holds the option, and the page only where the
//    option would otherwise leave the window, each the least way. An option
//    already active when the list is enhanced is left where the page put it.
// 6. It never answers a key an input method is using, or a key with Shift or
//    Alt held on a control that names the list.
//
// AND, WHERE A LIST ASKS, IT MEASURES ONE THING: HOW WIDE A COLUMN HAS TO BE.
// A list in `columns` is as many columns as the width holds, and a column the
// stylesheet sizes alone is a fixed floor, so a name longer than the floor
// wraps while fewer, wider columns would hold it on one line. A list that
// carries `data-nd-fit="true"` when it is enhanced (`fit`) has its widest
// option, laid out on one line, written on its root as `--nd-option-column`,
// and the stylesheet takes the larger of it and the floor. It is measured again
// when the options change, a name renamed where it stands among them, when the
// list's size, layout, `fit` or class changes, when the list changes size, and
// when a face finishes loading. Words an option draws in a shadow root are
// counted as they are drawn when it measures, but a change inside a shadow
// root is heard only where it changes the list's size: no observer hears into
// one.
//
// A LIST THAT DOES NOT ASK IS ENHANCED AS 0.4.0 ENHANCED IT. Measured
// whether it asked or not, a list in `columns` made for 0.4.0 changed under
// each way of measuring tried: a copy connected for the read changed what its
// options hold, a read stopped a reader's scroll anchoring, a read clamped a
// scroll offset. So without `fit` nothing here
// measures it, observes its size or its root, listens for faces, or writes an
// attribute or a style of a measure's, and its observer hears what 0.4.0's
// heard. `fit` is read once, as the list is enhanced: a list given it later is
// measured from its next enhancement, and one that loses it has its column
// taken off at once.
//
// EACH MEASURE LAYS THE WHOLE LIST OUT TWICE MORE, as one column for the read
// and back as it was, so a change to the options of a list that fits costs
// layouts that grow with the list, where 0.4.0 measured nothing: in Chromium,
// a list of a thousand options filtered by `hidden` at each keystroke spent
// between two and three times what 0.4.0 spent. So a list that fits is a short
// one, a menu of shortcuts, and the contract says so.
//
// WHAT A MEASURE DOES NOT HOLD. Only the list's block size is held through a
// read (below). A list that scrolls itself runs over along its columns, and a
// read puts it back at its start that way, since on one line it has nothing
// to scroll there. A box that takes its width from the list is as wide as the
// engine sizes a list in columns, whatever column is written, and takes the
// list's width on one line for the moment of a read.
//
// THE LIST IS MEASURED WHERE IT STANDS, AND NOTHING IS ADDED TO THE PAGE. A
// copy of it connected for the read was a copy of all its options hold: a
// radio checked in the copy took the check from the page's own, an element of
// the page's own was connected again, and the words an element draws in a
// shadow root, which no copy carries, were not counted, so their option
// wrapped in a column too narrow for it.
//
// AND IN LAYOUTS OF ITS OWN, SO THE PAGE KEEPS ITS PLACE. An engine that
// anchors its scrolling, as Chromium does, keeps the rows a reader sees where
// they were when options above them change, and does not through a layout
// that also changed the size of a box around those rows. So the change heard
// is laid out before the list is laid out as one column for the read, and the
// list is laid back out as it was before the read returns. Read in the layout
// that laid the change out, or leaving its way back to the layout of the next
// change made in the same task, the measure moved the rows on screen by every
// row removed, added or hidden above them.
//
// AND HELD AT ITS SIZE THROUGH THE READ, SO A READER STAYS WHERE THEY SCROLLED
// TO. A list whose names wrap where it is drawn is shorter as one column on
// one line, so for the moment of the read what scrolls it, the window or a
// box, had less to scroll: it took back the room a reader had scrolled into,
// and did not give it back once the list stood at its size again. A reader at
// the end of a page or of a drawer was moved up by every line the wrapped
// names took, at any change heard, a name written again as it was among them.
// And a list drawn in columns is taller in one, so what scrolls it had more to
// scroll, and where scrollbars take room it drew one, beside which a column
// fewer fitted (`held`). So the list keeps the block size it was laid out at,
// its least and its most, a `min-block-size` and a `max-block-size` written
// over the page's own, which are given back as they were, what it holds past
// that is clipped by it, its width on one line by its root, and no `style` is
// left on a list the page gave none. It is written through the object
// model, as the column is: a style written as an attribute is one a page's
// policy may refuse, as Noctua's own window does, and a hold refused there
// held nothing. And it is the list that is held, not its root: the root's
// last child is the note, whose margins a page with no reset leaves to the
// browser, and a root held at a size no longer lets them pass through its
// edge, which moved what follows it by as much.
//
// AND A SCROLLBAR A MOMENT BROUGHT DOES NOT KEEP IT IN FEWER COLUMNS. Where
// scrollbars take room, a list beside one in fewer columns than its room holds
// without it, in which what scrolls it would have nothing to scroll, is laid
// out in those columns for one layout, which drops the scrollbar, and given
// back its style in the same task (`freeOfBar`). The box that scrolls it, and
// the end of a transition around the list, are heard while the list stands
// beside its scrollbar that way, and it is read for either only once the box
// has no more to scroll than the list would save (`scrollsStill`). EACH LIST IS
// READ BY ITSELF: several in one box stay beside a scrollbar that no one of
// them could free alone. And only what the list saves is counted: beside words
// that take fewer lines without the scrollbar it may stay too, as 0.4.3 left
// it. Only where the room the scrollbar gives back reaches the list
// (`reaches`): a list in a wrapper of a width of its own, a column at its cap
// or a fixed box is read as 0.4.3 read it, and stays beside the scrollbar.
//
// A WIDTH WRITTEN WHERE A SIZE IS HEARD CHANGES THAT SIZE. A list enhanced
// while it was not drawn is measured when its size is first heard, and the
// column written there makes it shorter in the same frame. An engine that
// sees a size change inside the delivery it was heard in, and not delivered,
// says so on the window ("ResizeObserver loop completed with undelivered
// notifications") although the columns come out right, and a page that counts
// its errors counts it. So where it writes there, the list stops being heard
// for the rest of the frame and is heard again from the next, which tells its
// size then as a new observation does. Written a frame later instead, the
// first frame drew every name longer than the floor on two lines.
//
// AND A SCROLLBAR IS NOT TAKEN AWAY WHERE A SIZE IS HEARD. That widens all the
// box holds, and no list can stop hearing what else is heard there: a second
// list beside it, or a paragraph the page watches itself. So a list told of a
// size its scrollbar could go at is freed in the next frame, before that one is
// laid out, and stands one frame more in the columns it stood in (`freeOfBar`).

/** Every enhanced list, by its root. */
const lists = new Map();

/** Those of them that fit their columns, for the one listener a face tells. */
const fitting = new Set();

/** The root every list hangs from. */
const LIST = "[data-nd-option-list]";

/** How long a run of keystrokes counts as one word, in milliseconds. */
const TYPING = 700;

/** The width of a column, as this file writes it for the stylesheet. */
const COLUMN = "--nd-option-column";

/** The attribute the stylesheet lays a list out on one line by, for the moment it is read. */
const MEASURING = "data-nd-measuring";

/** What holds a list at its size for the moment it is read: its least and its most. */
const HOLDS = ["min-block-size", "max-block-size"];

/**
 * What its root is given for that moment, so a list wider on one line than its
 * room gives what is around it nothing more to scroll across.
 *
 * ALONG ITS LINE ALONE, SO IT STAYS THE BOX THAT SCROLLS where a page makes it
 * one, by a class of its own with an `overflow` and a height: `clip` beside an
 * `overflow-y` that scrolls is `hidden`. Clipped both ways it was none for the
 * read, and a glide its reader had begun, by a key, a wheel or the page, ended
 * where it was at each name written, in Chromium 150 and WebKitGTK 2.52.4,
 * where 0.4.3 let it reach its end. And one its page holds shorter than the
 * list took what runs past it from the box around, whose reader was put back
 * to its start.
 *
 * WRITTEN HERE, AND NOT BY A RULE THAT FINDS THE ROOT BY THE LIST IT HOLDS. A
 * `:has()` of the attribute above had Chromium 150 style everything the root
 * holds twice at each read, and a keystroke that filters a list of a thousand
 * options took 111 to 113 milliseconds where 0.4.3 took 65 to 67.
 */
const CLIPPED = { "overflow-x": "clip" };

export function enhanceOptionLists(root = document) {
  for (const root_ of root.querySelectorAll(LIST)) {
    if (lists.has(root_)) continue;
    const state = buildList(root_);
    if (state) lists.set(root_, state);
  }
}

/**
 * Takes the behaviour back off every enhanced list under `root`.
 *
 * The state is held in a strong `Map` and holds an observer, so a list nothing
 * released is a list, its options and its observer kept for the life of the
 * page.
 */
export function releaseOptionLists(root = document) {
  for (const element of root.querySelectorAll(LIST)) {
    const state = lists.get(element);
    if (!state) continue;
    state.binding.abort();
    state.observer.disconnect();
    if (state.fits) {
      fitting.delete(state);
      if (fitting.size === 0) document.fonts?.removeEventListener("loading", settle);
      state.resized.disconnect();
      state.watched.disconnect();
      element.style.removeProperty(COLUMN);
    }
    lists.delete(element);
  }
}

function buildList(root_) {
  const list = root_.querySelector(":scope > .nd-option-list-items");
  if (!list) return null;
  const binding = new AbortController();
  const signal = binding.signal;
  const state = {
    binding,
    signal,
    root: root_,
    list,
    name: root_.dataset.ndOptionList,
    id: list.id,
    active: null,
    numbered: 0,
    typed: "",
    typedAt: 0,
    observer: null,
    // Whether the list asked for its columns to be measured, read once, here.
    fits: root_.dataset.ndFit === "true",
    resized: null,
    // The box that scrolls it, while that one is heard (`hear`), and from then
    // on `saves`, how much shorter it is, or could be, in the columns its room
    // holds with no scrollbar (`freeOfBar`).
    scroller: null,
    watched: null,
  };

  // IT READS PRINTABLE KEYS, AND SAYS SO: `search.js` leaves `/` alone on
  // anything carrying this, as it does for a tree.
  list.dataset.ndTypeahead = "";

  list.addEventListener("keydown", (event) => onListKey(state, event), { signal });
  list.addEventListener("focus", () => onListFocus(state), { signal });
  list.addEventListener("mousedown", (event) => {
    // A press on a list that is no tab stop must not blur the control the
    // reader is typing in. The click still arrives.
    if (!list.hasAttribute("tabindex")) event.preventDefault();
  }, { signal });
  list.addEventListener("click", (event) => {
    const option = event.target.closest?.(".nd-option-item");
    if (!option || !list.contains(option)) return;
    setActive(state, option);
    choose(state);
  }, { signal });

  // A NAME RENAMED WHERE IT STANDS IS HEARD TOO, on a list that fits its
  // columns. Dioxus and React write a text that changed into the text the
  // option already holds, which says nothing to a list heard only for its
  // children, and its column stayed as wide as the old name while the new one
  // wrapped in it. A list that does not fit is heard as 0.4.0 heard it.
  state.observer = new MutationObserver(() => {
    adopt(state, true);
    if (state.fits) measureColumns(state);
  });
  const heard = {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-nd-active", "hidden"],
  };
  if (state.fits) heard.characterData = true;
  state.observer.observe(list, heard);

  // THE PAGE IS WHERE ITS READER LEFT IT. An option the caller rendered as
  // active is the active one from the start, and it is not brought into view:
  // a list enhanced as a page loads would otherwise scroll the page to itself.
  adopt(state, false);

  if (state.fits) fitColumns(state);

  root_.dataset.ndEnhanced = "true";
  return state;
}

/**
 * Measures a list that asked for it, now and at every change that can widen
 * its widest option. A list that did not ask gets none of it (above).
 *
 * THE LIST CHANGES SIZE when it is shown, and its options take another width
 * with its own `size` or `layout`. Told after layout, and only the root's own
 * attributes: the measure's attribute and the width it writes are this
 * file's, and are not heard, and the list stands back at its size before any
 * size is told. Where a size heard here is answered with a width, the list is
 * not heard again until the next frame (above), and not then if it was released
 * in between: heard again, a released list was kept by its observer and had its
 * column written back. `fit` is heard as well, so a list that stops asking has
 * its column taken off.
 *
 * A FACE THAT ARRIVES LATE draws every name at another width, and no box
 * changes size for it: a list is as wide as what holds it. Heard once for
 * every list that fits, from the first enhanced to the last released
 * (`settle`).
 */
function fitColumns(state) {
  const { root: root_ } = state;
  state.resized = new ResizeObserver((entries) => {
    // ITS BOX ALONE CHANGED SIZE, and has more to scroll still than the list
    // would save in more columns: what the list was read at stands, and nothing
    // is laid out. Each list beside a scrollbar was read again at every frame
    // its box slid, one after the other, four layouts for each: a panel of
    // eight opened over 200 milliseconds in WebKitGTK 2.52.4 drew 13 to 16 of
    // 18 frames, and one of sixteen 7 or 8, where 0.4.3 drew them all.
    if (entries.every(({ target }) => target !== root_ && scrollsStill(state, target))) return;
    if (!measureColumns(state, true)) return;
    state.resized.unobserve(root_);
    requestAnimationFrame(() => {
      if (lists.get(root_) === state) state.resized.observe(root_);
    });
  });
  state.resized.observe(root_);
  // AND A SLIDE THAT ENDS WITH NO SIZE CHANGED IN IT, while the box that
  // scrolls the list is heard (`freeOfBar`). A drawer whose share is a ceiling
  // reaches it a frame or more before its slide ends, and until then is still
  // a share of what it holds: the last size heard was one that did not free
  // the list.
  document.addEventListener("transitionend", (event) => {
    if (!state.scroller || !event.target.contains(root_) || scrollsStill(state, state.scroller)) return;
    measureColumns(state);
  }, { signal: state.signal });
  state.watched = new MutationObserver(() => measureColumns(state));
  state.watched.observe(root_, {
    attributes: true,
    attributeFilter: ["data-nd-layout", "data-nd-size", "data-nd-fit", "class"],
  });
  // The one listener again: a set of faces that has it hears it once.
  document.fonts?.addEventListener("loading", settle);
  if (document.fonts?.status === "loading") settle();
  fitting.add(state);
  measureColumns(state);
}

/**
 * Measures every list that fits and was last measured in other faces than the
 * document has, or at another zoom, once they are ready again: told as a face
 * starts loading, and called where one is loading already as a list is
 * enhanced.
 *
 * AS A FACE STARTS LOADING, NOT AS IT ENDS. Once a face starts loading, the
 * set's `ready` is a promise that waits for it, in Chromium 150 and in
 * WebKitGTK 2.52.4 alike. `loadingdone` is not heard: WebKitGTK 2.52.4, the
 * engine Noctua Central's window runs in, never fires it, for a `FontFace`
 * loaded by a script or for a face a stylesheet names, and fires `loading`
 * alone. A list that waited for it kept the column it measured in the face
 * before: a menu whose names came in a face narrower than the one before kept
 * a column of 381.55 pixels at a zoom of 1.75 where the face that came made it
 * 363.88, and drew one column where its names fit in two; one whose names came
 * wider kept 391.41 where they needed 667, and wrapped them. A list enhanced
 * while a face loads heard none of its `loading`, so it asks the set's
 * `status`, and waits for it then too.
 *
 * AND ONLY IN OTHER FACES (`faces`) OR AT ANOTHER ZOOM. WebKitGTK 2.52.4 tells
 * `loading` for each face a page draws after each zoom, with `ready` already
 * resolved and every face the list was measured in still there, and each time
 * every list was laid out on one line and back. But the first of them is all
 * that tells a list in a box that keeps its size that the zoom changed, at
 * which WebKitGTK lays its words out: a menu in Russian needed a column of
 * 322.69 pixels at 96 dots an inch and of 313.98 at 168, and kept in the
 * narrower of the two it wrapped its widest name. So the zoom a list was
 * measured at is compared as the faces are. `table.js` hears faces the same
 * way, and the zoom by the window's `resize`.
 *
 * A PAGE THAT DRAWS NO FACE A STYLESHEET NAMES SAYS NO `loading` AT A ZOOM,
 * its words in faces of the reader's own or of a script's, or its files all
 * failed. There a list in a box that keeps its size keeps the column of the
 * zoom before until its next read, as 0.4.3 left it, and the contract promises
 * no more: a menu that needed 358.13 pixels at 120 dots an inch kept them at
 * 168, where it needs 348.30, and drew one column where two fit.
 */
function settle() {
  document.fonts.ready.then(() => {
    const loaded = faces();
    for (const state of fitting) if (state.faces !== loaded || state.ratio !== devicePixelRatio) measureColumns(state);
  });
}

/** The faces the document was done with when they were last asked for. */
let had = new Set();

/**
 * The faces the document is done with, loaded or failed, which a late face
 * changes: the same set as was last answered, while they are the same ones.
 * `table.js` keeps the same and says why the faces and not how many, and why
 * one that failed, once none loads: a list measured in WebKitGTK 2.52.4's
 * stand-in for a face that then failed kept a column of 237.31 pixels where
 * the next of the family made it 227.45, and one measured in the stand-in for
 * a face that came kept 382.84 where the names in it need 403.05.
 */
function faces() {
  const failed = (status) => status === "error" && document.fonts.status !== "loading";
  const now = new Set([...(document.fonts ?? [])].filter(({ status }) => status === "loaded" || failed(status)));
  if (now.size !== had.size || [...now].some((face) => !had.has(face))) had = now;
  return had;
}

/**
 * Writes how wide a column has to be for its widest option to stay on one
 * line, on a list in `columns` that fits, and takes it off a list in rows or
 * one that stopped asking. Says whether it wrote anything. Called only for a
 * list that asked when it was enhanced, `told` where a size is being heard.
 *
 * READ FROM THE LAYOUT, NOT ADDED UP. For the moment of one read the list is
 * one column as wide as its widest option (`option-list.css`), so the key, the
 * name, a detail, a tick, the padding, the bar's room and whatever an option
 * draws in a shadow root are all counted by the engine that draws them. It is
 * laid out alone for that read, between a layout of what changed before it and
 * one of the list as it was after it, held at the block size it had, and
 * stands at its own size again before a frame is drawn or an observer is
 * told, so the page keeps its place and a reader where they scrolled to
 * (above).
 *
 * Rounded up to the engine's own step, a sixty-fourth of a pixel, so a column
 * is never a fraction too narrow: read as the few decimals an engine writes a
 * width in, it may be one step wider. A list that is not drawn has no width,
 * and keeps the one it had.
 *
 * AND IN THE LIST'S OWN PIXELS, which are what the width is written in. A
 * box's rectangle is where it is drawn, scaled by every transform and zoom
 * around it, so a list measured in a popover that opens from 60% wrote a
 * column 60% as wide, and kept it once the popover stood at its size: a
 * transform changes no size, so nothing measured it again, and its widest
 * names wrapped. Measured where it opens from nothing, it wrote nothing. The
 * width the layout gave the list is the one no transform or zoom scales.
 */
function measureColumns(state, told = false) {
  const { root: root_, list } = state;
  if (root_.dataset.ndLayout !== "columns" || root_.dataset.ndFit !== "true") {
    if (!root_.style.getPropertyValue(COLUMN)) return false;
    root_.style.removeProperty(COLUMN);
    return true;
  }
  const style = getComputedStyle(list);
  // Held at the block size it was laid out at through the read. Reading that
  // size lays out what changed before anything is written for the read, so
  // the page keeps its place for it.
  const width = laidOutWith(list, held(style), () => laidOut(style));
  // The faces and the zoom it was last read in (`settle`), a list that is not
  // drawn too: it has no width to write and its own size tells it as it is
  // shown. Left with no faces, it looked read in others at every wait, and
  // each list enhanced while a face loads starts one: 80 in a closed panel
  // held WebKitGTK 2.52.4 for 355 to 370 milliseconds as the page's faces
  // came, where 0.4.3 took 35 to 37.
  state.faces = faces();
  state.ratio = devicePixelRatio;
  if (!width) return false;
  const value = `${Math.ceil(width * 64) / 64}px`;
  const wrote = root_.style.getPropertyValue(COLUMN) !== value;
  root_.style.setProperty(COLUMN, value);
  freeOfBar(state, style, told);
  return wrote;
}

/**
 * Lays a list out, for one layout, in the columns its room holds with no
 * scrollbar beside it, where the box that scrolls it shows one and those
 * columns would leave that box nothing to scroll, so the box drops the
 * scrollbar. In the next frame where a size is being heard, `told`.
 *
 * A SCROLLBAR THAT TAKES ROOM CAN KEEP A LIST IN COLUMNS THAT NEED IT. Where
 * the room holds a column more without the scrollbar than beside it, two
 * layouts keep themselves: more columns, shorter, and nothing to scroll; or
 * fewer, taller, beside the scrollbar they need. An engine keeps the one it
 * had, so a scrollbar brought for a moment, by a narrower window made wide
 * again, a drawer given a smaller share and its own again or shut and opened,
 * left the list in one column with names scrolled out of view, where two
 * fitted with none: in a drawer in WebKitGTK 2.52.4 with overlay scrolling off
 * at 96, 100, 120, 144 and 168 dots an inch, and in Chromium 150 with its
 * scrollbars drawn in a drawer given its share again and where the page
 * scrolls the list. So the list is counted against its room and the
 * scrollbar together, read in the columns that holds, held at its size, and
 * where what that read saves is as much as the box has to scroll, it is laid
 * out in them for one layout: the box has nothing to scroll there and drops
 * its scrollbar, and the list, given back its own style, is laid out in the
 * room the scrollbar leaves, which holds them.
 *
 * READ, NOT LAID OUT, WHERE IT WOULD SCROLL STILL. Laid out in more columns
 * that still scroll, a list kept its scrollbar, was laid out there again at
 * every frame, and in WebKitGTK the box took back the place a reader had
 * scrolled to. And read to the pixel the box says its heights in, with none
 * to spare: a pixel more asked kept a page that two columns filled to a pixel
 * of the window in one column. Those are whole pixels, and what the list saves
 * is not, so one whose columns would leave the box fewer than two to spare may
 * stay beside its scrollbar, as in 0.4.3 and as
 * `spec/components/option_list.toml` says: with what it saves rounded up,
 * WebKitGTK 2.52.4 laid a list out in more columns, and put it back, at every
 * change in boxes up to a pixel and a half too short for them.
 *
 * NOR READ WHERE ITS LENGTH SAYS IT WOULD. More columns are narrower, so its
 * options stand no shorter in them, and `more` columns share out all it holds:
 * it stands in them at least its height over `more`, and saves the rest at
 * most. Where its box has more to scroll than that, nothing is read, and a
 * change costs what it cost 0.4.3. Read all the same, a list of a thousand
 * options in a box of 400 pixels was laid out four times more for each key that
 * filtered it, and the key took Chromium 150 101 to 112 milliseconds where
 * 0.4.3 took 59 to 61.
 *
 * IN ONE LAYOUT, AND NOTHING LEFT WRITTEN. A list held in those columns
 * until the scrollbar went was drawn past its room, under a scrollbar a drawer
 * still sliding kept, for one to three frames in WebKitGTK; held at no size
 * instead, it was drawn back at that size by WebKitGTK, one option to a
 * column. Laid out in the columns and back within the task, it is never drawn
 * otherwise than the engine lays it out, and there is nothing to let go.
 *
 * NOTHING ELSE MOVES. Where scrollbars take no room, where the box shows none
 * or where the list is in as many columns either way, nothing more is read or
 * laid out; where it would scroll in more columns too, it is read held at its
 * size at most; and the list is drawn as 0.4.3 drew it. A box that keeps
 * its scrollbar's room whatever it holds, `overflow: scroll` or a
 * `scrollbar-gutter` that stays, is read as having no scrollbar to give back:
 * nothing a list there does takes it away, so a list freed there was always
 * put back, its reader where they were, two layouts more at every change.
 * And a list the room the scrollbar gives back does not reach (`reaches`) is
 * left alone, which is counted against a room it would never get.
 */
function freeOfBar(state, style, told) {
  const { root: root_, list } = state;
  const scroller = scrollerOf(root_);
  const { overflowY, scrollbarGutter = "auto" } = getComputedStyle(scroller);
  const bar = overflowY === "scroll" || scrollbarGutter !== "auto" ? 0 : barOf(scroller);
  const column = Number.parseFloat(style.columnWidth);
  const gap = Number.parseFloat(style.columnGap);
  const room = Number.parseFloat(style.width);
  const count = (width) => Math.floor((width + gap) / (column + gap));
  const more = count(room + bar);
  const columns = { "column-count": String(more) };
  const fewer = more > count(room) && reaches(root_, scroller);
  if (fewer) {
    const tall = Number.parseFloat(style.blockSize);
    state.saves = tall - tall / more;
    // AND ITS BOX HOLDS ON TO NO ROW FOR IT. An engine that anchors its
    // scrolling keeps a row a reader sees in place from one layout to the next,
    // and these columns stand the rows elsewhere: after this read Chromium 150
    // held on to none of them, and the next option gone above a reader moved
    // the rows they saw by up to its height, where 0.4.3 moved them by none.
    // Told to hold on to nothing until the list is laid out as it was, it takes
    // a row again at the next change.
    if (!scrollsStill(state, scroller)) {
      state.saves =
        tall - written(scroller, { "overflow-anchor": "none" }, () => laidOutWith(list, { ...held(style), ...columns }, () => lowest(list, style)));
    }
  }
  const kept = fewer && scrollsStill(state, scroller);
  // THE BOX THAT SCROLLS IT IS HEARD while the list stands beside its
  // scrollbar in fewer columns than its room holds without it: a drawer given
  // a larger share changes that box's height and not the list's size, and a
  // list heard for its own size alone stayed in one column there. WHATEVER
  // KEEPS IT THERE, the read above or a layout below that did not free it. A
  // drawer that slides open as tall as a share of what it holds is shorter
  // with the list in more columns, so its scrollbar stays through that layout
  // until it has grown; let go there, it opened to its height with nothing to
  // read the list again, in one column beside its scrollbar where two fit.
  hear(state, fewer && scroller !== document.scrollingElement ? scroller : null);
  if (kept || !fewer) return;
  // NOT WHILE A SIZE IS HEARD. The box is wider without its scrollbar, and so
  // is all it holds: whatever else is heard there, a second list or a paragraph
  // the page watches itself, was one more size WebKitGTK 2.52.4 said it did not
  // deliver, "ResizeObserver loop completed with undelivered notifications" on
  // the window, at 20 of 24 widths a box of two lists was made wider to, where
  // 0.4.3 said none. So the list is read again in the next frame, before it is
  // laid out, and freed there, if it is still to be.
  if (told) {
    requestAnimationFrame(() => {
      if (lists.get(root_) === state) measureColumns(state);
    });
    return;
  }
  const { scrollTop: top, scrollLeft: left } = scroller;
  laidOutWith(list, columns, () => getComputedStyle(root_).width);
  // FREED WHERE THE ENGINE LAYS IT OUT FREED, and nothing here says whether it
  // did: given back its own style, the list stands in the columns its room
  // holds as the engine counts them, the box has nothing to scroll, and its
  // root, at another width, tells the list of it. Where less came back than the
  // scrollbar took, a list its page caps itself for one, which `reaches` does
  // not read, the box had nothing to scroll for that layout, and the reader is
  // put back where they were, across too, where the box was a scrollbar wider
  // for it. AT ONCE, whatever the page asks: under its `scroll-behavior:
  // smooth` a place written is one the box glides to, and a change on the way
  // there took the way for the place. AND ONLY WHERE THAT LAYOUT MOVED THEM,
  // since a place written ends a glide, the place the box is at too. A box that
  // scrolls whatever the list saves, as around a wrapper with a `min-height` or
  // a height of its own, holds its reader through that layout: put back there
  // all the same, a glide down 158 pixels of a page with a header and a `main`
  // at least as tall as the window ended at 98 in Chromium 150, at a name
  // written on the way, where 0.4.3 let it reach its end.
  if (scroller.scrollTop !== top || scroller.scrollLeft !== left) scroller.scrollTo({ top, left, behavior: "instant" });
}

/** Whether a box has more to scroll than the list saves in the columns its room holds with no scrollbar (`freeOfBar`). */
function scrollsStill({ saves }, box) {
  return saves < box.scrollHeight - box.clientHeight;
}

/**
 * Whether the room a scrollbar gives back when it goes reaches the list: the
 * root, and every box between it and the box that scrolls it, laid out across
 * the whole of what holds it, and none of them at a cap of its own.
 *
 * WHERE IT DOES NOT, A LIST LAID OUT IN MORE COLUMNS WAS LAID OUT THERE AT
 * EVERY FRAME. A list inside a wrapper of a width of its own, a centred column
 * at its `max-inline-size`, a fixed box over a page that scrolls: the box
 * dropped its scrollbar for the layout, took back the place a reader had
 * scrolled to, and drew the list in fewer columns again beside it, as wide as
 * before, so its next read freed it again. Chromium 150 with its scrollbars
 * drawn read such a list three times a frame, and nobody could scroll the box.
 * So the list is freed only where the room reaches it, which is what the room
 * it is counted against assumes, and one freed where less came back than that
 * (a cap the scrollbar's width reaches, a width of its own as wide as the
 * room) is put back where its reader was and not freed again until its next
 * read.
 *
 * In the whole pixels the box says the room inside it in, to a pixel, and the
 * page's are the root's. A box that centres itself with `auto` margins at a
 * width of its own is laid out across the whole of what holds it, since an
 * engine says what those margins come to, and is freed and put back that way.
 *
 * THE ROOT'S OWN MARGIN AND BORDER ARE NOT ROOM. The room the root says is
 * inside it is the window's, less the page's scrollbar, whatever margin or
 * border a page gives the root itself, so those are taken out of it: left
 * in, as they were where the page scrolls the list, a root with a pixel of
 * each on either side was read as a room four pixels from reaching the list,
 * and the menu stayed in one column beside the page's scrollbar where two fit
 * with none. That is so of a page in standards mode, which `<!doctype html>`
 * asks for. In quirks mode the body scrolls the page and says the window's
 * room, so there a margin or a border on either reads as a room that does not
 * reach the list, and the list is left alone.
 *
 * A LIST IN A SHADOW ROOT THAT NO BOX IN IT SCROLLS is left alone too. Nothing
 * there has a parent past the root's own, so the box taken to scroll it is
 * the page (`scrollerOf`) and the walk up to it ends before it: the room is
 * not known to reach the list, which stays beside the scrollbar, as in 0.4.3.
 * Walked past that end, it asked for the style of nothing and threw.
 */
function reaches(root_, top) {
  const sides = (style, side) => Number.parseFloat(style[`${side}Left`]) + Number.parseFloat(style[`${side}Right`]);
  let taken = 0;
  for (let box = root_; box !== top; box = box.parentElement) {
    if (!box) return false;
    const style = getComputedStyle(box);
    const cap = style.maxWidth.endsWith("px") ? Number.parseFloat(style.maxWidth) : Number.POSITIVE_INFINITY;
    if (Number.parseFloat(style.width) >= cap - 0.5) return false;
    taken += sides(style, "margin") + (box === root_ ? laidOut(style) : sides(style, "border") + sides(style, "padding"));
  }
  const style = getComputedStyle(top);
  const outside = top === document.documentElement ? sides(style, "margin") + sides(style, "border") : 0;
  return Math.abs(top.clientWidth - outside - sides(style, "padding") - taken) < 1;
}

/**
 * How far down a list's options reach, as it is laid out now, in its own pixels.
 *
 * A WIDTH WRITTEN IN FEWER DECIMALS IS NO SCALE. An engine says a used width
 * in six digits and lays a box out in 64ths of a pixel, so a list 731.71875
 * pixels wide said it was 731.719: read as a scale, it put its options a
 * hair lower than they reach, and a list two columns of which left its box
 * exactly nothing to scroll was read as saving a hair less than the box
 * scrolled, and kept in one column beside its scrollbar. A box drawn under a
 * zoom or a transform is drawn more than a 64th of a pixel from its width. Drawn
 * at no size, as in a popover that opens from nothing, a list says no number
 * here, which `freeOfBar` reads as nothing to keep it by: it is laid out in
 * more columns, and what scrolls it says whether they hold it.
 */
function lowest(list, style) {
  const box = list.getBoundingClientRect();
  const width = laidOut(style);
  const scale = Math.abs(box.width - width) < 1 / 64 ? 1 : box.width / width;
  let bottom = 0;
  for (const part of list.children) {
    if (part.getClientRects().length > 0) bottom = Math.max(bottom, part.getBoundingClientRect().bottom - box.top);
  }
  return bottom / scale;
}

/**
 * Hears `scroller` for `state`'s list, the box that scrolls it, or nothing
 * (`freeOfBar`), from the next frame: a box first observed inside a delivery is
 * told at once, at a depth above the list's, and an engine says that one was
 * not delivered.
 */
function hear(state, scroller) {
  if (state.scroller === scroller) return;
  if (state.scroller) state.resized.unobserve(state.scroller);
  state.scroller = scroller;
  if (!scroller) return;
  requestAnimationFrame(() => {
    if (lists.get(state.root) === state && state.scroller === scroller) state.resized.observe(scroller);
  });
}

/**
 * The box whose scrolling a list's room is laid out in: the nearest that
 * scrolls down, or the page. A list whose own root scrolls, by a class its page
 * gives it, is scrolled by that, which no scrollbar's room reaches (`reaches`),
 * so it stays beside the scrollbar, as in 0.4.3: counted against the scrollbar
 * of a box around it, it was laid out in more columns at every change, where
 * its root had less to scroll and took back the place a reader had scrolled to,
 * 234 pixels down to 9 in WebKitGTK 2.52.4. A wrapper that clips,
 * `overflow: hidden` or `overflow-x: hidden`, whose `overflow-y` an engine
 * computes as `auto`, is taken for it though it scrolls nothing, so the list
 * stays beside the scrollbar of the box around it, as in 0.4.3 and as
 * `spec/components/option_list.toml` says; one that clips with `clip` is
 * passed over.
 *
 * THE BODY IS THE PAGE, whose window its `overflow` is given to. One that
 * scrolls itself, under a root with an `overflow` of its own, is taken for the
 * page all the same, so the list stays beside the body's scrollbar, as in 0.4.3
 * and as the contract says.
 */
function scrollerOf(root_) {
  for (let box = root_; box; box = box.parentElement) {
    if (box === document.body) break;
    const { overflowY } = getComputedStyle(box);
    if (overflowY !== "visible" && overflowY !== "clip") return box;
  }
  return document.scrollingElement ?? document.documentElement;
}

/**
 * The room a scrollbar beside what a box scrolls takes from it, none or less
 * where scrollbars take none. A box says the room inside it in whole pixels,
 * rounded, so its scrollbar is read half a pixel short: read in full, a box a
 * fraction too narrow for a column more without its scrollbar counted one, and
 * its list was freed and put back at every change, two layouts more each
 * time. Read short, a list whose room holds a column more without the
 * scrollbar by less than half a pixel stays beside it, which
 * `spec/components/option_list.toml` says it may.
 *
 * The page's is read in the whole pixels `innerWidth` and the root's
 * `clientWidth` say, up to a pixel short where it is drawn a fraction wide: in
 * WebKitGTK 2.52.4 at 168 dots an inch, a page scrollbar of nearly 12 pixels
 * was read as 11 at a window 1292 device pixels wide, and a list there, whose
 * room held two columns without it by less than a pixel, stayed in one beside
 * it, as `spec/components/option_list.toml` says it may.
 *
 * IN ITS OWN PIXELS. A rectangle is where a box is drawn, scaled by every zoom
 * and transform around it, and the room inside it is in its own pixels: read
 * as the one less the other, the box of a list under a zoom of 1.25 or a
 * transform of scale(1.05) had a scrollbar a quarter or a twentieth of its
 * width where scrollbars take none, and its list was freed and put back at
 * every change, two layouts more each time. So a box drawn at another size
 * than its whole pixels say it is is read in those.
 */
function barOf(box) {
  if (box === document.scrollingElement) return innerWidth - document.documentElement.clientWidth;
  const style = getComputedStyle(box);
  const borders = Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.borderRightWidth);
  const { width } = box.getBoundingClientRect();
  const own = Math.abs(width - box.offsetWidth) < 1 ? width : box.offsetWidth;
  return own - borders - box.clientWidth - 0.5;
}

/**
 * The block size `style` says a list was laid out at, as its least and its
 * most, so a read neither grows nor shrinks what scrolls it.
 *
 * HELD AT ITS LEAST ALONE, A LIST GREW FOR THE READ. One column is taller than
 * the columns a list is drawn in, so the box that scrolled it had more to
 * scroll for the moment of the read, and where scrollbars take room that box
 * drew one: the list was laid out again beside it, where a column fewer fit,
 * and so it went on scrolling. In WebKitGTK 2.52.4 at a zoom of 1.04, a menu
 * of seven in a drawer 166 pixels tall was drawn in one column 280 tall
 * beside a scrollbar of 20, where two columns 160 tall fit with none, and the
 * window said "ResizeObserver loop completed with undelivered notifications".
 * So the list is held at its most as well, what it holds past that is clipped
 * (`option-list.css`), and its root clips it along the line (`CLIPPED`).
 */
function held(style) {
  return Object.fromEntries(HOLDS.map((name) => [name, style.blockSize]));
}

/**
 * Lays `list` out for one read, `then`, as the stylesheet lays out a list it
 * measures, one column on one line (`option-list.css`), inside a root that
 * clips it along that line, with `set` written over the page's own, and lays
 * it out as it was again before returning what `then` read.
 */
function laidOutWith(list, set, then) {
  const read = written(list.parentElement, CLIPPED, () =>
    written(list, set, () => {
      list.setAttribute(MEASURING, "");
      const read = then();
      list.removeAttribute(MEASURING);
      return read;
    }),
  );
  // And the list as it was, so no change made after this one is laid out
  // with the way back from the read: the column a measure writes next is
  // one, and laid out with it, a column written wider moved a reader at the
  // top of a box by two rows, 51 pixels, in Chromium 150, where 0.4.3 moved
  // them by none. After the other reads the next statement lays it out too.
  list.getBoundingClientRect();
  return read;
}

/**
 * Writes `set` over a page's own style on a box while `then` reads, gives it
 * back as it was and returns what `then` read.
 *
 * Written through the object model, which a policy that refuses inline style
 * still lets a script write, and with no `style` left on a box the page gave
 * none.
 */
function written(box, set, then) {
  const bare = box.getAttribute("style") === null;
  const own = Object.keys(set).map((name) => [name, box.style.getPropertyValue(name), box.style.getPropertyPriority(name)]);
  for (const [name, value] of Object.entries(set)) box.style.setProperty(name, value);
  const read = then();
  for (const [name, value, priority] of own) box.style.setProperty(name, value, priority);
  // A style emptied that way is left as an empty attribute, which is read
  // before it is taken off: an engine writes it out only when it is read.
  if (bare && box.getAttribute("style") === "") box.removeAttribute("style");
  return read;
}

/**
 * The width the layout gave a box, border to border, in its own pixels: the
 * used width an engine reports for a box it draws, with its padding and border
 * where the width leaves them out. Nothing for a box it does not draw, whose
 * width it reports as `auto`.
 */
function laidOut(style) {
  const width = Number.parseFloat(style.width);
  if (!width) return 0;
  if (style.boxSizing === "border-box") return width;
  const sides = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"];
  return sides.reduce((sum, side) => sum + (Number.parseFloat(style[side]) || 0), width);
}

/** Every option a reader can see, in the order they see them. */
function options(state) {
  return [...state.list.querySelectorAll(".nd-option-item")].filter(
    (option) => !option.closest("[hidden]"),
  );
}

/**
 * Gives an id to every option that has none.
 *
 * A counter that only rises, never the option's index: a filtered list is
 * rendered again on every keystroke, and an index handed to the option now in
 * third place is an id two elements have held within one frame of each other.
 */
function number(state) {
  for (const option of state.list.querySelectorAll(".nd-option-item:not([id])")) {
    option.id = `${state.id}-option-${state.numbered}`;
    state.numbered += 1;
  }
}

/** Every control that names this list, wherever it is on the page. */
function controllers(state) {
  return document.querySelectorAll(`[aria-controls~="${CSS.escape(state.id)}"]`);
}

/** Says which option is active, on the list and on whatever names it. */
function point(state) {
  const id = state.active?.id ?? "";
  for (const holder of [state.list, ...controllers(state)]) {
    if (id) holder.setAttribute("aria-activedescendant", id);
    else holder.removeAttribute("aria-activedescendant");
  }
}

/**
 * Takes the list as it now is: what the page shipped, or what a caller just
 * rendered, which `show` says, and brings an option that became active into
 * view.
 *
 * AN OPTION THAT GAINED THE ATTRIBUTE FROM OUTSIDE IS THE ACTIVE ONE. Where two
 * carry it, one of them is the one this file last wrote and the other is the
 * caller's newer answer.
 */
function adopt(state, show) {
  number(state);
  const marked = options(state).filter((option) => option.dataset.ndActive === "true");
  const next = marked.find((option) => option !== state.active) ?? marked[0] ?? null;
  for (const option of state.list.querySelectorAll("[data-nd-active]")) {
    if (option !== next) option.removeAttribute("data-nd-active");
  }
  const moved = next !== state.active;
  state.active = next;
  point(state);
  if (moved && show) reveal(next);
  // Its own writes, read back so the observer does not report them to itself.
  state.observer.takeRecords();
}

/**
 * Brings an option that the keyboard or the caller moved to into view, the
 * least way: the box that scrolls it, and every box around that one, the page
 * included, each only as far as the option needs.
 *
 * THE PAGE MOVES WHEN THE OPTION WOULD LEAVE THE WINDOW. The active option is
 * the only sign of where the keyboard is, since the focus stays on the list or
 * the control that names it, so a walk that left it below the window would
 * leave the reader with nothing to read. An option the window already shows
 * moves nothing. A move is the only time it is called: the option active when
 * the list is enhanced is left where the page put it, or a list on a page as it
 * loaded would scroll the page to itself.
 */
function reveal(option) {
  option?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function say(state, type, option) {
  state.root.dispatchEvent(
    new CustomEvent(type, {
      bubbles: true,
      detail: { name: state.name, value: option?.dataset.ndValue ?? null },
    }),
  );
}

function setActive(state, option) {
  if (option === state.active) return;
  for (const other of state.list.querySelectorAll("[data-nd-active]")) {
    if (other !== option) other.removeAttribute("data-nd-active");
  }
  if (option) option.dataset.ndActive = "true";
  state.active = option ?? null;
  point(state);
  reveal(option);
  state.observer.takeRecords();
  say(state, "nd-option-active", option);
}

/** Asks for the active option. `false` when there is none to ask for. */
function choose(state) {
  const option = state.active;
  if (!option || !state.list.contains(option)) return false;
  // Reached, announced, and not chosen.
  if (option.getAttribute("aria-disabled") !== "true") say(state, "nd-option-choose", option);
  return true;
}

/** One step along the list, stopping at the ends. */
function step(state, delta) {
  const all = options(state);
  if (all.length === 0) return;
  const at = all.indexOf(state.active);
  const next = at < 0 ? (delta > 0 ? 0 : all.length - 1) : at + delta;
  setActive(state, all[Math.min(all.length - 1, Math.max(0, next))]);
}

function edge(state, last) {
  const all = options(state);
  if (all.length > 0) setActive(state, all[last ? all.length - 1 : 0]);
}

/** How many options fit in what scrolls them, which is what a page means. */
function pageSize(state) {
  const first = options(state)[0];
  if (!first) return 1;
  const height = first.getBoundingClientRect().height || 1;
  let box = state.list;
  while (box.parentElement && box.scrollHeight <= box.clientHeight) box = box.parentElement;
  return Math.max(1, Math.floor(box.clientHeight / height) - 1);
}

/**
 * The option beside the active one, in the next column that way.
 *
 * BY WHERE THE OPTIONS ARE, never by counting. How many columns there are is
 * the width's to decide and how many options are in each is the browser's, so
 * the only honest answer to *what is to the right of this* is the nearest
 * column that starts further right and, in it, the option whose middle is
 * nearest this one's.
 */
function across(state, direction) {
  const from = state.active;
  if (!from) {
    step(state, direction);
    return;
  }
  const here = from.getBoundingClientRect();
  const middle = (box) => box.top + box.height / 2;
  const beyond = options(state)
    .map((option) => ({ option, box: option.getBoundingClientRect() }))
    .filter(({ box }) => (direction > 0 ? box.left > here.left + 1 : box.left < here.left - 1));
  if (beyond.length === 0) return;
  const column = beyond.reduce(
    (best, { box }) => (direction > 0 ? Math.min(best, box.left) : Math.max(best, box.left)),
    direction > 0 ? Infinity : -Infinity,
  );
  let nearest = null;
  for (const one of beyond) {
    if (Math.abs(one.box.left - column) > 1) continue;
    const gap = Math.abs(middle(one.box) - middle(here));
    if (!nearest || gap < nearest.gap) nearest = { option: one.option, gap };
  }
  if (nearest) setActive(state, nearest.option);
}

/** The words an option is found by when a reader types its first letters. */
function spelt(option) {
  return (option.querySelector(".nd-option-item-label")?.textContent ?? "").trim().toLowerCase();
}

/**
 * Jumps to the next option whose name starts with what was typed.
 *
 * One letter looks from the option after the active one, so pressing it again
 * walks every option that starts with it. A second letter within the pause
 * makes a word, which looks from the active option itself.
 */
function typeAhead(state, event) {
  if (event.timeStamp - state.typedAt > TYPING) state.typed = "";
  state.typed += event.key.toLowerCase();
  state.typedAt = event.timeStamp;
  const all = options(state);
  const at = all.indexOf(state.active);
  const from = state.typed.length === 1 ? at + 1 : Math.max(at, 0);
  for (let turn = 0; turn < all.length; turn += 1) {
    const option = all[(from + turn) % all.length];
    if (spelt(option).startsWith(state.typed)) {
      setActive(state, option);
      return;
    }
  }
}

/** A tab stop with nothing active says where it is: the answer, or the top. */
function onListFocus(state) {
  if (state.active && state.list.contains(state.active)) return;
  const all = options(state);
  const start = all.find((option) => option.getAttribute("aria-selected") === "true") ?? all[0];
  if (start) setActive(state, start);
}

/** The keys both holders of the focus share. `true` when one was answered. */
function walk(state, event) {
  switch (event.key) {
    case "ArrowDown":
      step(state, 1);
      return true;
    case "ArrowUp":
      step(state, -1);
      return true;
    case "PageDown":
      step(state, pageSize(state));
      return true;
    case "PageUp":
      step(state, -pageSize(state));
      return true;
    case "Enter":
      return choose(state);
    default:
      return false;
  }
}

/**
 * Whether an input method has the key: 229 is what an engine reports for a key
 * the input method took, the Enter that commits a composition included, which
 * WebKit sends after `compositionend`. NOT `isComposing`, which says that a
 * composition is open: WebKitGTK says it of every key pressed on the page after
 * a composition the page left by moving the focus, until another one ends.
 */
function composing(event) {
  return event.keyCode === 229;
}

function onListKey(state, event) {
  if (event.defaultPrevented || composing(event) || event.target !== state.list) return;
  let answered = walk(state, event);
  if (!answered) {
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
    const columns = state.root.dataset.ndLayout === "columns";
    if (event.key === "Home" || event.key === "End") {
      edge(state, event.key === "End");
      answered = true;
    } else if (columns && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
      across(state, event.key === "ArrowRight" ? 1 : -1);
      answered = true;
    } else if (event.key === " " && plain) {
      // Answered even with nothing to choose, or the page scrolls instead.
      choose(state);
      answered = true;
    } else if (plain && [...event.key].length === 1) {
      typeAhead(state, event);
      answered = true;
    }
  }
  if (answered) event.preventDefault();
}

// THE CONTROL THAT NAMES A LIST, HEARD ON THE DOCUMENT.
//
// One listener for every list, and no list binds to a control: the control may
// arrive after the list, be rendered again, or name another list on the next
// keystroke, and a listener bound to an element is a listener on the element
// that was there. `aria-controls` is read when the key is pressed.
//
// A KEY WITH A MODIFIER IS ANOTHER KEY, and it stays the control's. Shift with
// Enter breaks a prompt's line and Shift with an arrow selects, Alt is the
// system's, and Control or Command with Enter or an arrow is a shortcut. Home
// and End belong to the caret there, so the list takes the pair only with
// Control or Command.
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || composing(event) || event.shiftKey || event.altKey) return;
  const named = event.target?.getAttribute?.("aria-controls");
  if (!named) return;
  const ids = named.split(/\s+/);
  for (const state of lists.values()) {
    if (!ids.includes(state.id) || state.list.contains(event.target)) continue;
    let answered = false;
    if (event.ctrlKey || event.metaKey) {
      if (event.key === "Home" || event.key === "End") {
        edge(state, event.key === "End");
        answered = true;
      }
    } else {
      answered = walk(state, event);
    }
    if (answered) event.preventDefault();
    return;
  }
});
