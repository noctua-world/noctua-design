// The scrollbar an area asks to have drawn over what it scrolls.
//
// AN AREA ASKS, `data-nd-scrollbars="overlay"` on a box of the page's own that
// scrolls, and this file draws its bars: over what the box scrolls, taking no
// room from it, shown while it scrolls and gone a moment after, so a narrow
// pane or a list laid out in columns keeps every pixel of its width. The
// engine still scrolls the box, whatever moves it: a wheel, a finger, a key, a
// focus brought into view, a snap, a script. What is drawn here only follows,
// and a pointer can drag its thumb and press its track. `drawn` and `engine`
// are the other two asks, and `dist/theme.css` alone answers them.
//
// WHEN A BAR SHOWS, AND WHEN IT GOES:
//
// 1. While the box scrolls, along the axis that moved.
// 2. While a pointer is over the strip of the box's edge a bar is drawn in,
//    or over the bar.
// 3. While its thumb is dragged.
//
// It goes `IDLE` milliseconds after the last of them, faded out by the
// stylesheet over `--noctua-duration-slow`, which is none for a reader who
// asks for less motion. It comes back at once.
//
// A BOX MOVED IN THE DOCUMENT WHILE ITS BAR SHOWS keeps that bar as it stood
// until it goes. The engine puts such a box back at its start and says nothing
// of it, no `scroll` and no size, where a page takes it out and puts it back in
// one task, as a framework does that sorts a list; the next scroll, or a
// pointer over the box, draws its bars where it stands.
//
// WHAT IS DRAWN, AND WHERE. One element is put first in the box, `.nd-scrollbars`,
// `aria-hidden="true"` and with nothing in it that takes the focus: the bars
// are a picture of where the box is scrolled, and the box itself is what a
// reader's keyboard and screen reader reach. It is `position: sticky`, so the
// engine keeps it where the box shows its content, at its corner, however far
// the box is scrolled and in the frame it scrolls: nothing here moves it, and
// nothing lags behind a scroll the engine makes off the main thread. But for
// one engine, along one line: WebKitGTK lets it go with what the box holds
// where the box reads from the right and is scrolled along its line, so in such
// a box each frame reads where it stands, and where that is not where it is
// held it is moved back, a frame behind that scroll. It reads that off where
// the element is drawn, so such a box under a rotation, a mirror or a skew has
// its bars moved away from it, and is better left with the engine's; one that
// reads from the left has nothing read and nothing moved, however it is drawn.
// In it are the two bars,
// `.nd-scrollbar` with `data-nd-axis` `y` and `x`, each a track with one
// `.nd-scrollbar-thumb`, elements of names of their own (`bar`), placed against
// the box's edges by the stylesheet from four lengths written on the element
// as custom properties: the box's padding at its top, its start and its end,
// and the height it shows. The thumb's length and place are written as the box
// scrolls. AND NOTHING OF IT COUNTS IN WHAT THE BOX SCROLLS, wherever it
// stands: the stylesheet contains its layout, so a bar still placed for a
// taller box, or moved back along a longer line, holds nothing open, and a box
// whose words get shorter goes back within them as one with no bars does.
//
// WHAT IT ASKS OF THE BOX. It is a block container: a box laid out as flex or
// grid would place the element as one of its items, and a box in columns would
// put it in the first column, so such a box is left with the engine's bar, and
// is given bars only by a later call that finds it a block. Its lines run
// across and follow each other down: the bars are placed along its right and
// its foot, and a box in a vertical writing mode, Japanese set in columns, had
// them drawn outside it, where it scrolled with no bar seen. Not a box whose
// children are not drawn, a text field or a list box, which drew no element put
// in it and lost the engine's bar to it; nor one a reader edits, whose caret
// and typing reached the element as text of the box's own, so a word typed
// over a selection of everything was written in a thumb and a key pressed at
// the start took a track away. Not the page's root or its body, which a page
// scrolls by its window. And the element is the box's first child, which a
// page's own rules that count its children see: a rule for the first child, or
// for every child after the first, reaches the box's own first child one place
// later.
//
// A BOX THAT STOPS BEING ONE LETS ITS BARS GO, as if its ask were taken away,
// and has the engine's bar again until a later call finds it a block. Laid out
// as a grid by a query after its bars were drawn, the box gave the element its
// first cell, moved every child a cell on and drew the bar down it in its
// middle, with the engine's bar still away. What tells is a change of size, of
// the box, a child or the element, which is heard after the layout that makes
// it and before that layout is drawn. SO THE ENGINE'S BAR IS BACK IN IT AS
// WELL, and where that bar takes room, a child of the box that anything hears
// for its size, a list that fits among them, is given its new one too late to
// be told: turned to flex, or to a grid of columns, the box has the window say
// `ResizeObserver loop completed with undelivered notifications`, once a turn,
// in both engines. Put off to the next frame, as `option-list.js` puts off the
// scrollbar it frees, a box would be drawn that frame with no bar of either
// kind. A size is told in the box's own writing mode, so a box whose lines turn
// to run down changes none, and every frame the bars are drawn in asks too:
// such a box lets them go as it next scrolls or a pointer moves over it, and a
// layout that changes no size and draws no frame, a grid of one column as wide,
// keeps them. A box hidden by
// `display: none`, or taken out of the document as a page keeps a pane it does
// not show, keeps its bars, and one hidden or out of the document when it is
// given them is given them all the same, read as it is shown: a box that is
// shown laid out otherwise lets them go then. A box given `contenteditable`
// lets them go too, and one made editable by an element around it is the
// page's to release.
//
// THE ENGINE'S BAR GOES ONLY ONCE THIS ONE IS DRAWN: the stylesheet takes it
// away from a box that holds `.nd-scrollbars`, so with the script blocked, or
// before it runs, the box keeps the engine's bar, and where that bar takes room
// the box is given its room back once, when the element arrives. A framework
// that takes the element away gives the box its own bar back until the observer
// below puts it first again.
//
// NOTHING IS LAID OUT AS A BOX IS GIVEN ITS BARS: its style alone is read
// then, and where it stands only in the first frame they are drawn in (`draw`).
// WebKitGTK runs a module before the stylesheets in the page's head have
// loaded, and a size or a place read then gave every scroller the engine's
// bar for the life of the page.
//
// BUT A STYLE READ IS THE DOCUMENT'S: an engine brings every element's up to
// date to answer for one. So a page that draws itself region by region calls
// `enhanceScrollbars()` once, after the last of them, as in its next animation
// frame: called after each, it had the engine work out the styles of what the
// page was about to replace, 166 tables on their way out as a small region
// beside them was given its bars, for a third of a second and more in
// WebKitGTK 2.52.4. A call that finds no box to give bars to reads none.
//
// NO WORK ON A FRAME WHERE NOTHING MOVED. A scroll, a pointer moving over the
// box and a change of the box's size or of what it holds each ask for one
// frame, and that frame reads the box once: a length written again as it stood
// changes nothing in the engine. A box at rest costs nothing but its listeners.
// AND ONE FRAME FOR EVERY BOX THAT ASKED (`draw`), however many a page draws or
// resizes together: each is read before any is written, so the page is laid out
// once for all of them and not once for each.
//
// A LONG LIST GOES IN ONE CHILD OF THE BOX. Each child is heard for its size,
// since what a box holds has none of its own to hear, and WebKitGTK 2.52.4
// looks through all it hears at each one more: a box with 10,000 rows of its
// own took 75 milliseconds to be given its bars, one with 20,000 took 270 and
// one with 40,000 a second, and one with the 20,000 in one child lost no frame.

/** The ask, and the one value this file answers. */
const ASK = "data-nd-scrollbars";
const OVERLAY = "overlay";
const AREA = `[${ASK}="${OVERLAY}"]`;

/** How long a bar stays after the last thing that showed it, in milliseconds. */
const IDLE = 1000;

/** How much of the box a press on the track scrolls it by: a page, as a page key does. */
const PAGE = 0.875;

/**
 * Every enhanced area's teardown, so a subtree can be released: one register
 * for every copy of this file a page runs.
 *
 * A PAGE CAN RUN TWO: two bundles that each hold it, or one address with a
 * version in it and one with none. Each with a register of its own gave a box
 * bars of its own, and each put its own first in the box again as the other
 * did, without end: the page drew nothing and heard nothing from then on. A
 * box one copy gave its bars is passed over by every other, and any of them
 * releases it.
 */
const areas = (globalThis[Symbol.for("noctua-design/scrollbars")] ??= new WeakMap());

/** What reads and what writes each area that asked for the next frame, by its bars. */
const due = new Map();

/** That frame, while an area waits for it. */
let frame = 0;

/**
 * Draws the bars of every area that asked, each read before any is written.
 *
 * A FRAME OF ITS OWN FOR EACH read an area after the one before it had been
 * written, a layout of the page for each: 200 boxes given their bars together
 * held WebKitGTK 2.52.4 for 64 to 68 milliseconds, and read together for 40.
 */
function draw() {
  const asked = [...due.values()];
  due.clear();
  for (const [write, read] of asked.map(({ measure, write }) => [write, measure()])) write(read);
}

/** The boxes that draw what they hold themselves, and not their children. */
const FIELDS = "input, select, textarea";

/** The areas under `root`, and `root` itself where it is one. */
function asked(root, selector) {
  const found = [...root.querySelectorAll(selector)];
  if (root instanceof Element && root.matches(selector)) found.unshift(root);
  return found;
}

export function enhanceScrollbars(root = document) {
  for (const area of asked(root, AREA)) {
    if (areas.has(area)) continue;
    if (area === document.documentElement || area === document.body) continue;
    if (area.matches(FIELDS) || area.isContentEditable) continue;
    // Hidden is not refused: a box shown later is read as it is drawn.
    if (stops(getComputedStyle(area))) continue;
    areas.set(area, enhance(area));
  }
}

/**
 * Takes the bars back off every area under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER. The element goes with the listeners, the observers and
 * the timer, so the box draws the engine's bar again, as with no script.
 */
export function releaseScrollbars(root = document) {
  for (const area of asked(root, AREA)) {
    areas.get(area)?.();
    areas.delete(area);
  }
}

/** Whether a box lays its children out as blocks, in one column, its lines across. */
function block(style) {
  return (
    ["block", "flow-root", "inline-block", "list-item"].includes(style.display) &&
    style.columnCount === "auto" &&
    style.columnWidth === "auto" &&
    style.writingMode === "horizontal-tb"
  );
}

/**
 * Whether a box given bars no longer lays its children out so. Hidden is not
 * that, nor is out of the document, where a box has no style to read.
 */
function stops(style) {
  return style.display !== "" && style.display !== "none" && !block(style);
}

/** Whether a box scrolls along an axis its `overflow` names. */
function scrolls(value) {
  return value === "auto" || value === "scroll";
}

/**
 * A track and its thumb, NAMED AS NO PAGE NAMES AN ELEMENT OF ITS OWN. A rule
 * for every `div` in a box, `.pane div { padding: … }`, reached both where they
 * were `div`s, and outweighed the stylesheet's: the bar was drawn 32 pixels
 * wide and gave the box 16 to scroll, or stood over its words. A rule for every
 * element in it, `.pane *`, still does.
 */
function bar(axis) {
  const track = document.createElement("nd-scrollbar");
  track.className = "nd-scrollbar";
  track.dataset.ndAxis = axis;
  const thumb = document.createElement("nd-scrollbar-thumb");
  thumb.className = "nd-scrollbar-thumb";
  track.append(thumb);
  return { axis, track, thumb };
}

function enhance(area) {
  const binding = new AbortController();
  const { signal } = binding;

  const bars = document.createElement("div");
  bars.className = "nd-scrollbars";
  bars.setAttribute("aria-hidden", "true");
  const y = bar("y");
  const x = bar("x");
  bars.append(y.track, x.track);

  /**
   * What the bars are drawn from, with the frame asked for and the timer that
   * hides a bar nothing holds. Each of these is none until there is one:
   *
   * - `read`, what the last frame read, which a press on a bar is measured by;
   * - `pointer`, where a pointer is over the box, in the window's pixels;
   * - `drag`, the thumb a pointer drags;
   * - `press`, where the press a pointer holds began, `bars` or `off` them;
   * - `seen`, where the box was scrolled to at its last scroll event, or in the
   *   first frame its bars are drawn in: read as the box is given its bars, it
   *   laid the page out (see `write`).
   */
  const state = {
    /** Which axes moved since the last frame drew. */
    moved: { x: false, y: false },
    /** How far along the line the bars are moved back, where the engine lets them slip (`write`). */
    back: 0,
  };

  /** Everything a frame needs, read before anything is written. */
  function measure() {
    const style = getComputedStyle(area);
    const rtl = style.direction === "rtl";
    const box = area.getBoundingClientRect();
    const add = (...lengths) => lengths.reduce((sum, length) => sum + parseFloat(style[length]), 0);
    // THE BOX'S OWN SCALE, where a transform around it draws it larger or
    // smaller, over the width it is laid out at and not in whole pixels.
    // Over the whole pixels `offsetWidth` says, a box 320.5 wide had a scale of
    // its own, and in WebKitGTK 2.52.4 one that reads from the right, scrolled
    // 6,863 pixels along its line, had its bar moved back 6,874: out of sight.
    const scale = box.width / (style.boxSizing === "border-box"
      ? add("width")
      : add("width", "paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"));
    const read = {
      stops: stops(style),
      top: area.scrollTop,
      left: area.scrollLeft,
      height: area.clientHeight,
      width: area.clientWidth,
      tall: area.scrollHeight,
      wide: area.scrollWidth,
      // THE HEIGHT IT SHOWS AS IT IS LAID OUT, to the fraction of a pixel, so
      // the bar down it ends at its foot and the one along its foot stands
      // there. A box says its own rounded, up as well as down: placed by the 74
      // pixels a box of 73.6 says, both ran past the foot, where the box cuts
      // them. No number in a box the page does not draw, whose height is no
      // length, and which is read again as it is shown.
      foot: style.boxSizing === "border-box"
        ? add("height") - add("borderTopWidth", "borderBottomWidth")
        : add("height", "paddingTop", "paddingBottom"),
      padTop: style.paddingTop,
      padStart: rtl ? style.paddingRight : style.paddingLeft,
      padEnd: rtl ? style.paddingLeft : style.paddingRight,
      rtl,
      box,
      scale,
      // The bar's thickness and a thumb's least length, which the stylesheet says.
      thick: y.track.offsetWidth,
      least: parseFloat(getComputedStyle(y.thumb).minHeight),
    };
    // MORE THAN ONE PIXEL, since a box rounds what it holds and what it shows
    // apart: one 102.4 pixels tall with nothing to scroll said 103 and 102 in
    // WebKitGTK 2.52.4 at 120 dots an inch, and drew a bar its whole height.
    read.y = scrolls(style.overflowY) && read.tall - read.height > 1;
    read.x = scrolls(style.overflowX) && read.wide - read.width > 1;
    read.held = state.drag ? state.drag.axis : near(read, style);
    // HOW FAR ALONG THE LINE THE ELEMENT STANDS FROM WHERE IT IS HELD, moved
    // back as far as it was: the left of the box's content as the box shows it.
    // None where the engine holds it there; and a box the page does not draw
    // has no scale, so no number here. A BOX THAT READS FROM THE LEFT IS NOT
    // ASKED, but for what it was moved back while it read from the right:
    // every engine holds the element there, and what a rotation around the box
    // draws elsewhere was taken for a slip. Moved back by it, and by twice as
    // much at each scroll, the bars of a box turned upside down were thousands
    // of pixels from it after five, with the engine's own bar away.
    read.slip = rtl
      ? (box.left + (parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)) * scale - bars.getBoundingClientRect().left) / scale
      : -state.back;
    return read;
  }

  /** The bar a pointer is over, or over the strip of the edge it is drawn in. */
  function near(read, style) {
    const pointer = state.pointer;
    if (!pointer) return null;
    const { box, scale } = read;
    const across = pointer.x - (box.left + parseFloat(style.borderLeftWidth) * scale);
    const down = pointer.y - (box.top + parseFloat(style.borderTopWidth) * scale);
    const width = box.width - (parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)) * scale;
    const height = box.height - (parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth)) * scale;
    const thick = read.thick * scale;
    if (across < 0 || down < 0 || across > width || down > height) return null;
    if (read.y && (read.rtl ? across <= thick : across >= width - thick)) return "y";
    if (down >= height - thick) return "x";
    return null;
  }

  /** Draws the bars from what the frame read of the box. */
  function write(read) {
    // A box that stopped being a block across (see the header).
    if (read.stops) return letGo();
    // WHERE THE BOX STANDS IN THE FIRST FRAME is where a scroll is told from,
    // not where it stood as it was given its bars: nothing is read of a size
    // or a place before this frame, because that read is a layout. WebKitGTK
    // 2.52.4 runs a module before the stylesheets in the page's head have
    // loaded, and a layout then made every scroller's bar with no
    // `::-webkit-scrollbar` rule to read: each kept GTK's own for the life of
    // the page, the window's too, under a page that asked for the drawn one,
    // and a box that asked for these drew GTK's bar beside them. It draws its
    // first frame only once the sheets have come.
    state.seen ??= { top: read.top, left: read.left };
    state.read = read;

    // THE BOX: its padding and the height it shows, which place both bars.
    bars.style.setProperty("--nd-scrollport-top", read.padTop);
    bars.style.setProperty("--nd-scrollport-start", read.padStart);
    bars.style.setProperty("--nd-scrollport-end", read.padEnd);
    bars.style.setProperty("--nd-scrollport-block", `${read.foot}px`);
    const corner = read.y && read.x;
    bars.toggleAttribute("data-nd-corner", corner);

    // EACH BAR: shown while its axis moves or a pointer holds it, and kept a
    // while after. The wait starts again when either moves or is let go.
    let wake = false;
    for (const one of [y, x]) {
      const holding = read.held === one.axis;
      const moved = state.moved[one.axis];
      if (!read[one.axis]) show(one, false);
      else if (moved || holding) show(one, true);
      if (moved || (one.holding && !holding)) wake = true;
      one.holding = holding;
      if (one.shown) place(one, read, corner);
    }

    // WHERE THE ENGINE LETS THEM SLIP, THEY ARE MOVED BACK. WebKitGTK does not
    // hold a sticky element along the line of a box that reads from the right
    // and is scrolled along it: the bars go with what the box holds. They are
    // moved back by as far as they went, a frame after the scroll that moved
    // them, and in each frame by as far as they went since. Where the engine
    // holds them they are where they should be and nothing is written.
    if (Math.abs(read.slip) >= 0.5) {
      state.back += read.slip;
      bars.style.translate = `${state.back}px`;
    }
    state.moved.x = state.moved.y = false;
    if (wake) rest();
  }

  function show(one, shown) {
    one.shown = shown;
    one.track.toggleAttribute("data-nd-shown", shown);
  }

  /** Writes a thumb's length and place along its track. */
  function place(one, read, corner) {
    const vertical = one.axis === "y";
    const track = (vertical ? read.foot : read.width) - (corner ? read.thick : 0);
    const shown = vertical ? read.height : read.width;
    const whole = vertical ? read.tall : read.wide;
    // A TRACK SHORTER THAN THE THUMB'S LEAST, in a box that shows less than
    // it: the stylesheet keeps the thumb at its least, so it runs past the
    // track's end, where the track cuts it. Taken here to be the track's length,
    // it stands at the track's start however far the box is scrolled, and the
    // whole edge reads as the thumb; placed by its least, it stood before the
    // start by as far as the box was scrolled through.
    const length = Math.min(track, Math.max(read.least, (track * shown) / whole));
    const range = whole - shown;
    // Along the line, from the left: a box that reads from the right scrolls
    // from 0 at its right edge to minus its range at its left.
    const scrolled = vertical ? read.top : read.rtl ? read.left + range : read.left;
    const at = ((track - length) * Math.min(Math.max(scrolled, 0), range)) / range;
    one.length = length;
    one.thumb.style.setProperty(vertical ? "block-size" : "inline-size", `${length}px`);
    one.thumb.style.transform = vertical ? `translateY(${at}px)` : `translateX(${at}px)`;
  }

  /** Starts the wait after which a bar nothing holds goes. */
  function rest() {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      for (const one of [y, x]) if (!one.holding) show(one, false);
    }, IDLE);
  }

  function ask() {
    if (due.size === 0) frame = requestAnimationFrame(draw);
    due.set(bars, { measure, write });
  }

  // AN AXIS MOVED IF THE BOX STANDS ELSEWHERE ALONG IT THAN AT ITS LAST SCROLL
  // EVENT, not than where a frame last read it: a page that scrolls the box in
  // a frame of its own, asked for before one of the bars' in it, is drawn
  // before its scroll's event comes, and that frame read where it went. A
  // scroll told before the bars' first frame is told from the box's start,
  // where a box a page has just drawn stands.
  area.addEventListener("scroll", () => {
    const seen = state.seen ?? { top: 0, left: 0 };
    if (area.scrollTop !== seen.top) state.moved.y = true;
    if (area.scrollLeft !== seen.left) state.moved.x = true;
    state.seen = { top: area.scrollTop, left: area.scrollLeft };
    ask();
  }, { signal });

  // A PRESS THAT BEGAN OFF THE BARS GOES ON UNDER THEM. A reader who drags a
  // selection from what the box holds into the strip of its edge, where a bar
  // shows for the pointer there or for the scroll the drag makes past the
  // box's foot, reached the bar, and WebKitGTK 2.52.4 moved the selection's
  // end to the box's start, before the element the bars are in: from then on,
  // and once let go, it ran from the box's start to where the drag began, at
  // 96 and 168 dots an inch alike. Chromium 150 kept the selection. So while a
  // button is held that was pressed off the bars, on what the box holds or
  // outside the box, they take no pointer (`scrollbars.css`), as the engine's
  // own bar is never what a drag reaches, and they take it again once every
  // button is let go. A press that began on a bar keeps it: a thumb's drag
  // and a middle release the bar cancels are the bar's.
  function pressed(event) {
    if (event.buttons === 0) state.press = null;
    else if (event.type === "pointerdown") state.press = bars.contains(event.target) ? "bars" : "off";
    else state.press ??= "off";
    bars.toggleAttribute("data-nd-pressed", state.press === "off");
  }
  for (const type of ["pointerdown", "pointerup", "pointercancel"]) area.addEventListener(type, pressed, { signal });

  area.addEventListener("pointermove", (event) => {
    pressed(event);
    state.pointer = { x: event.clientX, y: event.clientY };
    ask();
  }, { signal });

  area.addEventListener("pointerleave", () => {
    state.pointer = null;
    ask();
  }, { signal });

  // A PRESS ON A BAR IS THE BAR'S. It takes no focus, starts no selection and
  // pastes nothing; the engine's own bar gives the box the focus, in Chromium
  // 150 and WebKitGTK 2.52.4 alike, and pastes nothing either. A press of the
  // primary button is cancelled as it starts (below), so the engine sends no
  // `mousedown` for it; one of another button sends one, which is cancelled.
  // The middle button's release is cancelled too: cancelled as it went down
  // alone, a middle press kept the focus and the selection in a field outside
  // the box, and as it came up Linux's paste of the primary selection, which
  // nothing else cancels, put that selection into the field, in Chromium 150
  // and WebKitGTK 2.52.4 alike. No other release is: on a cancelled release
  // of the back or the forward button Chromium 150 goes nowhere, where on its
  // own bar it goes back or forward.
  // The bars' own listeners go with the bars, and need no signal.
  bars.addEventListener("mousedown", (event) => event.preventDefault());
  bars.addEventListener("mouseup", (event) => {
    if (event.button === 1) event.preventDefault();
  });
  // NOR IS IT A CLICK. The engines send one all the same, and a second press
  // soon after a `dblclick`, where they send none for their own bar: scrolled
  // by its bar, a box in a link went where the link goes, one in a label turned
  // the label's checkbox, and a card that opens on a click opened.
  for (const type of ["click", "auxclick", "dblclick"]) {
    bars.addEventListener(type, (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
  }

  for (const one of [y, x]) {
    const vertical = one.axis === "y";
    // A TRACK THAT IS NOT SHOWN TAKES NO POINTER (`scrollbars.css`), so a
    // press reaches one only once a frame has read the box and shown it.
    one.track.addEventListener("pointerdown", (event) => {
      const read = state.read;
      // HELD BY THE TRACK PRESSED, whichever button and wherever on it, so it
      // hears this pointer until it is let go and no other track does, and the
      // release is on the bar though the pointer has left its strip. Let go
      // over the words, a press on the track was a click on what is around the
      // box, and a middle one pasted: neither reached the bar to be cancelled.
      one.track.setPointerCapture(event.pointerId);
      if (event.button !== 0) return;
      event.preventDefault();
      if (event.target === one.thumb) {
        // THE THUMB FOLLOWS THE POINTER: as far along the box as the pointer
        // moved along the track, in the share the thumb's travel is of it.
        const corner = read.x && read.y ? read.thick : 0;
        const track = (vertical ? read.foot : read.width) - corner;
        const range = vertical ? read.tall - read.height : read.wide - read.width;
        state.drag = {
          axis: one.axis,
          id: event.pointerId,
          from: vertical ? event.clientY : event.clientX,
          start: vertical ? area.scrollTop : area.scrollLeft,
          ratio: range / (Math.max(track - one.length, 1) * read.scale),
        };
        one.track.setAttribute("data-nd-dragging", "");
        ask();
        return;
      }
      // A PRESS ON THE TRACK SCROLLS A PAGE toward it.
      const thumb = one.thumb.getBoundingClientRect();
      const before = vertical ? event.clientY < thumb.top : event.clientX < thumb.left;
      const step = (before ? -1 : 1) * (vertical ? read.height : read.width) * PAGE;
      area.scrollBy(vertical ? { top: step } : { left: step });
    });

    one.track.addEventListener("pointermove", (event) => {
      const drag = state.drag;
      if (drag?.id !== event.pointerId) return;
      const moved = ((vertical ? event.clientY : event.clientX) - drag.from) * drag.ratio;
      // AT ONCE, AS THE ENGINE'S OWN THUMB GOES. A box that asks for
      // `scroll-behavior: smooth` glides to a place written, and each move
      // started the glide again: in Chromium 150 the thumb stood still until
      // the pointer did.
      area.scrollTo({ [vertical ? "top" : "left"]: drag.start + moved, behavior: "instant" });
    });

    const drop = (event) => {
      if (state.drag?.id !== event.pointerId) return;
      state.drag = null;
      one.track.removeAttribute("data-nd-dragging");
      ask();
    };
    // A DRAG ENDS AT ITS POINTER'S LAST EVENT, OR WHERE ITS CAPTURE IS TAKEN.
    // The engine lets the capture go right after `pointerup` or
    // `pointercancel` and says so with `lostpointercapture`, which alone also
    // ends a drag whose capture a page took away: Chromium 150 and WebKitGTK
    // 2.52.4 fire it at once after a mouse's `pointerup`, measured, WebKitGTK
    // with the button let go outside the window too. The two are heard as
    // well, so a drag ends at its pointer's last event in an engine slower to
    // say the capture went; a touch's cancel in WebKit was not measured.
    // Whichever comes second finds no drag.
    one.track.addEventListener("pointerup", drop);
    one.track.addEventListener("pointercancel", drop);
    one.track.addEventListener("lostpointercapture", drop);
  }

  /** Takes the bars off, as release does, so the box has the engine's bar again. */
  function letGo() {
    areas.get(area)();
    areas.delete(area);
  }

  // THE BOX AND WHAT IT HOLDS: a change of either's size moves a bar. And the
  // element's, whose size changes where the box stops being a block with its
  // lines across: told after that layout and before it is drawn, the bars go
  // (see the header).
  const sized = new ResizeObserver(() => {
    if (stops(getComputedStyle(area))) return letGo();
    ask();
  });
  sized.observe(area);
  sized.observe(bars);
  for (const child of area.children) sized.observe(child);

  // THE BOX TO ITS BORDERS AS WELL, by an observer of its own: one hears of a
  // box its content's size or its borders', never both. Padded otherwise, a box
  // whose size a page gives without its padding, as one with no `box-sizing` of
  // its own, keeps its content's, and its bars stood where the padding had been
  // and gave it as much to scroll.
  const edged = new ResizeObserver(ask);
  edged.observe(area, { box: "border-box" });

  // THE ELEMENT STAYS FIRST. A framework that writes the box's children may
  // take it away, or put a child of its own before it, and a sticky element
  // anywhere else stands where that child ends. What leaves the box is no
  // longer watched, so a box whose children come and go keeps none of them.
  const kept = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.removedNodes) if (node instanceof Element) sized.unobserve(node);
      for (const node of record.addedNodes) if (node instanceof Element) sized.observe(node);
    }
    if (area.firstChild !== bars) area.prepend(bars);
    ask();
  });

  // AN ASK THAT CHANGES IS AN ASK TAKEN BACK, and a box made editable is
  // one this file refuses.
  const turned = new MutationObserver(() => {
    if (area.getAttribute(ASK) === OVERLAY && !area.isContentEditable) return;
    letGo();
  });

  area.prepend(bars);
  kept.observe(area, { childList: true });
  turned.observe(area, { attributeFilter: [ASK, "contenteditable"] });
  ask();

  return () => {
    binding.abort();
    sized.disconnect();
    edged.disconnect();
    kept.disconnect();
    turned.disconnect();
    due.delete(bars);
    if (due.size === 0) cancelAnimationFrame(frame);
    clearTimeout(state.timer);
    bars.remove();
  };
}
