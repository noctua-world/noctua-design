// Everything a `Prompt` does once a script is running.
//
// IT SHIPS, because the prompt's cursor is a block and no engine draws a caret
// as one (`NOCTUA.md §12.7`, §9.4). Without this file the prompt is a
// `<textarea>` with the engine's own caret, and it works.
//
// THE TEXT IS THE ENGINE'S. A real `<textarea>` holds what is typed, and with
// it the selection, the input method's composition, the clipboard, undo, the
// spelling marks and the name a screen reader reads. Nothing here writes to it.
// This file reads it and draws ONE THING: the block.
//
// HOW THE BLOCK IS PLACED. A second box, the mirror, lies over the textarea
// with the same type, the same padding, the same wrapping and the same width,
// and it holds the same text. Everything in it is invisible but one `<span>`
// around the cluster the caret stands before. Two boxes that lay out one text
// by one set of rules put each character in one place, so the span is where
// the caret is on every line, and in a paragraph written in either direction.
// No position is written there: the layout places the block.
//
//   * The cluster is a whole grapheme: a letter with its combining marks, an
//     emoji joined by zero-width joiners. `Intl.Segmenter` finds it, and where
//     an engine has none a smaller rule does: marks, variation selectors and
//     joiners stay with what they follow.
//   * At the end of a line the caret stands before no character, so the block
//     is one `ch` wide and takes no room in the line: a block that took room
//     could wrap a full line that the textarea does not wrap.
//   * The mirror's text ends in a zero-width space, so a last line that is
//     empty is a line in the mirror as it is in the textarea.
//
// WHERE A LINE TURNS, ONE OFFSET IS TWO PLACES. Where the text wraps with no
// line break, the end of the upper line and the start of the lower one are the
// same offset, and the engine decides which it draws by how the caret got
// there: End, a vertical arrow kept at a line's end, or a press past the end
// of a line leaves it at the end of the upper line, and everything else at the
// start of the lower one. A textarea does not say which, so this file keeps
// what moved the caret last and asks the mirror whether the characters on
// either side of the caret are on two lines. It is the one thing measured to
// place the block, and the answer is still drawn by the layout: a block at the
// end of the upper line is an empty `<span>` after the character there, which
// takes no room and offers the line nowhere new to turn.
//
//   * A press is at the end of the upper line when it was nearer that line.
//     It is read by the draw that sees the caret land, and not before: the
//     engine moves the caret after the focus a press brings, and on a touch
//     screen after the finger has lifted, so a draw before then is of the
//     offset the caret had. A press that lands where the caret already was is
//     read by the click that ends it.
//   * An arrow goes one line up or down from where the block was, so of the
//     two lines the offset could be on, it is the one next to the old line.
//   * A key this file does not name, a value written from outside and every
//     edit leave the caret at the start of the lower line, as the engine does.
//     Command with the left or right arrow is taken as Home or End, which is
//     what it is in a line written from the left.
//
// AND ONE LENGTH IS WRITTEN. Spaces at the end of a line hang past its edge
// and the engine keeps its caret at the edge, so a block that the layout put
// beyond the edge of the text is moved back to it. It is the only pixel this
// file writes, and it is measured again whenever the mirror changes size.
//
// WHAT THE BLOCK DOES NOT FOLLOW: THE CARET BETWEEN TWO RUNS OF ONE LINE. In a
// line that holds text written in both directions, an offset at the boundary
// of two runs is two places on the line, and the engine draws its caret at the
// end of the run it came from. The block covers the next character in the
// text, which is drawn at the far end of the other run. A paragraph written in
// one direction, and every line of a prompt whose lines are each in one
// direction, are drawn where the caret is.
//
// THE MIRROR IS ALSO HOW THE PROMPT GROWS. The two boxes share one grid cell,
// so the cell is as tall as the mirror's text and the textarea fills it. The
// stylesheet stops both at `--noctua-shell-prompt-max` lines. Past that the
// textarea scrolls, and its scroll position is copied to the mirror.
//
// WHAT IT SAYS. One event leaves the prompt's root, bubbling, with
// `detail: { name, value }`:
//
//   nd-prompt-send   Enter was pressed, or the send control
//
// IT SENDS NOTHING AND CLEARS NOTHING. What a prompt's text does depends on
// what the application is showing, and the text afterwards is the caller's to
// set. A value the caller writes is drawn like one that was typed.
//
// WHAT IT NEVER DOES:
//
// 1. It never acts on a key an input method is using. Enter that confirms a
//    composition confirms it and sends nothing.
// 2. It never draws the block over a selection or a composition. The
//    engine's own highlight and the input method's own underline are what a
//    reader sees there, and the native caret returns while composing.
// 3. It never takes Shift+Enter, which breaks the line.
// 4. It never answers the arrows. It notes which key moved the caret, and
//    the engine moves it. A prompt that names a list in `aria-controls` gets
//    its walk from `option-list.js`, and Enter there is still this file's:
//    the prompt says `nd-prompt-send` and the caller knows which option is
//    active. Shift+Enter is still the line break there.

/** Every enhanced prompt, by its root. */
const prompts = new Map();

/** The root every prompt hangs from. */
const PROMPT = "[data-nd-prompt]";

/** What keeps the mirror's last line a line, and takes no room. */
const LAST = "\u200B";

const segmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** A code point that stays with the one before it: a mark, a selector, a joiner. */
const STAYS = /^(?:\p{M}|[\u200D\uFE00-\uFE0F]|[\u{1F3FB}-\u{1F3FF}])$/u;

/**
 * The blocks of the scripts written from the right. A letter in them is what
 * UAX #9 calls R or AL, and every other letter is L. Ranges, and not script
 * names, because an engine that does not know a script's name refuses the
 * whole pattern, and with it this module.
 */
const RIGHT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u;

/** A letter, which is what decides a paragraph's direction. */
const LETTER = /\p{L}/u;

export function enhancePrompts(root = document) {
  for (const root_ of root.querySelectorAll(PROMPT)) {
    if (prompts.has(root_)) continue;
    const state = buildPrompt(root_);
    if (state) prompts.set(root_, state);
  }
}

/**
 * Takes the behaviour back off every enhanced prompt under `root`.
 *
 * The textarea gets its own `value` back, the mirror is emptied, and the
 * engine's caret returns with the attribute the stylesheet hid it by.
 *
 * FOR A PROMPT THE PAGE TAKES AWAY. What is known of a composition the page
 * left goes with it, so in WebKitGTK one released and enhanced again before
 * another letter is composed may break the line for the Enter that sent, or
 * lose its caret where its value was written meanwhile, as in 0.4.3. Nothing
 * asks for that: `enhancePrompts` passes over a prompt it holds.
 */
export function releasePrompts(root = document) {
  for (const element of root.querySelectorAll(PROMPT)) {
    const state = prompts.get(element);
    if (!state) continue;
    state.binding.abort();
    state.observer.disconnect();
    state.sizes.disconnect();
    state.unwatch();
    state.mirror.replaceChildren();
    for (const name of ["ndEnhanced", "ndSelecting", "ndComposing"]) delete element.dataset[name];
    prompts.delete(element);
  }
}

function buildPrompt(root_) {
  const input = root_.querySelector(".nd-prompt-input");
  const mirror = root_.querySelector(".nd-prompt-mirror");
  if (!input || !mirror) return null;
  const binding = new AbortController();
  const signal = binding.signal;
  const state = {
    binding,
    root: root_,
    input,
    mirror,
    name: root_.dataset.ndPrompt,
    // What the mirror holds: the text before the block, the block, the rest.
    before: new Text(),
    cursor: document.createElement("span"),
    rest: new Text(),
    // What the mirror was last drawn from. `null` is "never".
    value: null,
    start: -1,
    // Whether the block was drawn at the end of the line above a turn, and
    // the top of the line it was drawn on, from the top of the text.
    after: false,
    line: null,
    // What moved the caret last, as `turned` reads it, and the height of a
    // press whose caret has not been drawn yet.
    cause: null,
    press: null,
    composing: false,
    // Whether one began and the engine has not said that it ended, which it
    // never says of one the page left.
    open: false,
    // Whether the last key sent the prompt with a composition open by the
    // engine's account, which breaks the line all the same.
    sent: false,
    observer: null,
    sizes: null,
    unwatch: () => {},
  };
  state.cursor.className = "nd-prompt-cursor";

  const redraw = () => draw(state);
  // `input` is the text changing, and an edit leaves the caret where the
  // engine puts it after one. The rest are the caret moving with the text as
  // it was: a key, a press, a drag, and the focus arriving.
  root_.addEventListener("input", () => {
    state.cause = null;
    draw(state);
  }, { signal });
  for (const type of ["keyup", "pointerup", "select", "focusin"]) {
    root_.addEventListener(type, redraw, { signal });
  }
  input.addEventListener("pointerdown", (event) => {
    state.cause = "press";
    state.press = event.clientY;
  }, { signal });
  // THE CLICK ENDS A PRESS, wherever the button came up, and by then the
  // engine has put the caret where the press landed. A press the draws before
  // it did not see land is read here, and spent. One cancelled, as a touch
  // that became a scroll is, put the caret nowhere.
  window.addEventListener("click", () => {
    if (state.press !== null) draw(state, true);
  }, { signal, capture: true });
  input.addEventListener("pointercancel", () => {
    state.press = null;
  }, { signal });
  input.addEventListener("scroll", () => follow(state), { signal, passive: true });

  // A COMPOSITION ENDS AS THE KEYBOARD LEAVES IT, TOO. WebKitGTK tells no
  // `compositionend` for one the page left by moving the focus, and the prompt
  // waited for it for ever. Nor does it tell a start of the next one, which
  // goes on with the one left: its first word is an update.
  for (const type of ["compositionstart", "compositionupdate"]) {
    root_.addEventListener(type, () => {
      state.composing = true;
      state.open = true;
      root_.dataset.ndComposing = "";
    }, { signal });
  }
  for (const type of ["compositionend", "focusout"]) {
    root_.addEventListener(type, () => {
      state.composing = false;
      if (type === "compositionend") state.open = false;
      delete root_.dataset.ndComposing;
      draw(state);
    }, { signal });
  }

  input.addEventListener("keydown", (event) => onKey(state, event), { signal });
  // THE ENTER THAT SENT BREAKS NO LINE. After a composition the page left,
  // WebKitGTK goes on to break the line though the key was prevented.
  input.addEventListener("beforeinput", (event) => {
    if (state.sent && event.inputType === "insertLineBreak") event.preventDefault();
  }, { signal });
  root_.addEventListener("click", (event) => {
    if (event.target.closest?.(".nd-prompt-send")) send(state);
  }, { signal });

  // A form's reset writes the value with no event on the control, and the
  // value is not there yet when the form says so.
  input.form?.addEventListener("reset", () => queueMicrotask(redraw), { signal });

  // A caller that renders the text as the textarea's content changes a child,
  // and one that sets the property changes nothing an observer can see. Both
  // are heard: the first here, the second by `watch`.
  state.observer = new MutationObserver(redraw);
  state.observer.observe(input, { childList: true, characterData: true, subtree: true });
  // A new width moves where the lines end, and the edge a block is held to.
  state.sizes = new ResizeObserver(() => hold(state));
  state.sizes.observe(mirror);
  state.unwatch = watch(state);

  root_.dataset.ndEnhanced = "true";
  draw(state);
  return state;
}

/**
 * Hears a value written from outside, and gives back the way to stop.
 *
 * Setting `.value` fires no event, so a prompt whose caller clears it after a
 * send would keep the block where the text used to end. The property is
 * wrapped ON THIS ELEMENT, over whatever was there: the prototype's accessor,
 * or an accessor a framework put on the element first, which is still called.
 */
function watch(state) {
  const { input } = state;
  const own = Object.getOwnPropertyDescriptor(input, "value");
  const base = own ?? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value");
  if (!base?.get || !base?.set) return () => {};
  Object.defineProperty(input, "value", {
    configurable: true,
    enumerable: base.enumerable,
    get() {
      return base.get.call(this);
    },
    set(next) {
      base.set.call(this, next);
      state.cause = null;
      draw(state);
    },
  });
  return () => {
    if (own) Object.defineProperty(input, "value", own);
    else delete input.value;
  };
}

/**
 * The cluster the caret stands before, as `[from, to)` in UTF-16 units.
 *
 * `from` may be before `at`: a caret a script put inside a cluster is drawn
 * as the whole cluster, never as half a letter.
 */
function cluster(text, at) {
  if (at >= text.length) return [text.length, text.length];
  if (segmenter) {
    const found = segmenter.segment(text).containing(at);
    return [found.index, found.index + found.segment.length];
  }
  // The smaller rule. It is not the whole of the standard: it keeps marks,
  // selectors, skin tones and joined sequences whole, and no more.
  let from = 0;
  let to = 0;
  let joined = false;
  for (const point of text) {
    if (!(to > from && (joined || STAYS.test(point)))) {
      if (to > at) break;
      from = to;
    }
    to += point.length;
    joined = point === "\u200D";
  }
  return [from, to];
}

/** Keeps the mirror's lines where the textarea has scrolled its own to. */
function follow(state) {
  if (state.mirror.scrollTop !== state.input.scrollTop) state.mirror.scrollTop = state.input.scrollTop;
}

/**
 * Draws the mirror from the textarea as it now is.
 *
 * A SELECTION IS SAID, NOT DRAWN: the attribute hides the block, and the
 * engine's highlight is what shows. The mirror is still drawn, because it is
 * also what sizes the prompt.
 *
 * NOTHING IS DRAWN AGAIN THAT DID NOT CHANGE. Several events report one
 * keystroke, and drawing restarts the blink: restarted on each of them, the
 * block would never be seen to blink while a reader typed, and on none, it
 * would blink out in the middle of a word.
 *
 * `ended` is the click that ends a press, which spends the press even where
 * the offset did not move.
 */
function draw(state, ended = false) {
  const { input, root } = state;
  // THE CARET WEBKITGTK LOSES. A composition the page left is still open there,
  // and where the value was written since, the next letter composed goes to the
  // text that went: it is lost, and the caret with it, so every key after it
  // would type nothing. One under way is the input method's, and is left alone:
  // an engine may count no range in the document for a caret in a text field.
  const left = state.open && !state.composing;
  if (left && document.activeElement === input && document.getSelection().rangeCount === 0) {
    input.setSelectionRange(state.start, state.start);
  }
  const value = input.value;
  const start = input.selectionStart ?? value.length;
  const end = input.selectionEnd ?? start;

  // A press can put the caret at the other end of the offset it was at, so a
  // press is drawn again where the offset did not move. It is spent only by a
  // draw that sees the caret land: the focus a press brings is heard before
  // the engine moves the caret, and a draw then is of where it was.
  const moved = value !== state.value || start !== state.start;
  if (moved || state.press !== null) {
    const was = state.line;
    state.value = value;
    state.start = start;
    place(state, value, start, false);
    const after = start === end && turned(state, value, start, moved, was);
    if (after) place(state, value, start, true);
    state.after = after;
    if (moved || ended) state.press = null;
    state.line = lineOf(state);
    for (const turn of state.cursor.getAnimations()) turn.currentTime = 0;
    hold(state);
  }
  follow(state);
  // SAID ONCE THE BLOCK HAS MOVED: WebKitGTK leaves one that is hidden and
  // moved in one layout drawn where it was, beside the selection.
  if (start === end) delete root.dataset.ndSelecting;
  else root.dataset.ndSelecting = "";
}

/**
 * Writes the mirror: the text, with the block before the caret's cluster, or
 * with `after`, at the end of the line above a turn.
 *
 * ONE BLOCK, MOVED, AND NEVER ONE MADE ANEW. WebKitGTK with compositing off,
 * as an application's window may run it, does not paint again the place of a
 * visible box taken out of a hidden one, so a new block for every place left
 * the last one drawn wherever the caret had been. The three are put together
 * again only where a script has split, wrapped or taken out one of them, as a
 * highlighter, a translator or `normalize()` does to the text of a whole page.
 */
function place(state, value, start, after) {
  const { mirror, before, cursor, rest } = state;
  if (mirror.firstChild !== before || before.nextSibling !== cursor || cursor.nextSibling !== rest || rest.nextSibling) {
    mirror.replaceChildren(before, cursor, rest);
  }
  const [from, to] = after ? [start, start] : cluster(value, start);
  const under = value.slice(from, to);
  // Before no character: the block takes no room, and the line break it stands
  // before stays where it was.
  const none = under === "" || under === "\n";
  if (none) {
    cursor.dataset.ndAt = "end";
    orient(cursor, value, from);
  } else {
    delete cursor.dataset.ndAt;
  }
  // EMPTY AT THE END OF A LINE THAT TURNS, AND NOT A ZERO-WIDTH SPACE: a
  // character here is somewhere the line may turn, and the engine turns it
  // before a space that hangs, which puts the block on the line below. An empty
  // box stays with what it follows and still has the height of the text.
  cursor.textContent = after ? "" : none ? LAST : under;
  before.data = value.slice(0, from);
  rest.data = value.slice(none ? from : to) + LAST;
}

/**
 * Points a block that stands before no character the way its paragraph runs.
 *
 * Such a block takes no room by giving back with a margin the room its padding
 * paints, and both are on its inline end, which the box's `direction` says.
 * Each paragraph of the text takes its own direction, from its first letter,
 * and the element's is the first paragraph's: under a line from the right, a
 * line from the left would have its block drawn back over its last letter. A
 * paragraph with no letter in it runs from the left, as UAX #9 has it and as
 * the engine lays it out.
 */
function orient(cursor, value, at) {
  const from = value.lastIndexOf("\n", at - 1) + 1;
  let way = "ltr";
  for (const point of value.slice(from)) {
    if (point === "\n") break;
    if (LETTER.test(point)) {
      way = RIGHT.test(point) ? "rtl" : "ltr";
      break;
    }
  }
  cursor.style.direction = way;
}

/**
 * Whether the caret is at the end of the line above a turn, and not at the
 * start of the line below it. See the head of this file.
 *
 * Asked of the mirror as `place` just drew it, with the block before the
 * caret's cluster: the character before the block and the block itself are
 * on two lines only where the text turned between them. `was` is the top of
 * the line the block was on before, from the top of the text.
 */
function turned(state, value, start, moved, was) {
  if (start === 0 || start >= value.length || value[start - 1] === "\n") return false;
  const { mirror, before, cursor } = state;
  if (before.length === 0) return false;
  const range = document.createRange();
  range.setStart(before, cluster(value, before.length - 1)[0]);
  range.setEnd(before, before.length);
  const above = range.getBoundingClientRect();
  const below = cursor.getClientRects()[0];
  if (!below || above.height === 0) return false;
  const half = (below.bottom - below.top) / 2;
  if (below.top - above.top < half) return false;
  switch (state.cause) {
    case "end":
      return true;
    case "press":
      return state.press !== null && state.press < (above.top + above.bottom + below.top + below.bottom) / 4;
    case "up":
    case "down": {
      // An arrow the list took moved nothing, and the block stays where it is.
      if (!moved) return state.after;
      if (was === null) return false;
      const origin = mirror.getBoundingClientRect().top - mirror.scrollTop;
      return state.cause === "down" ? above.top - origin > was + half : below.top - origin >= was - half;
    }
    default:
      return false;
  }
}

/** The top of the block's line, from the top of the mirror's text. */
function lineOf(state) {
  const { mirror, cursor } = state;
  const box = cursor.getClientRects()[0];
  if (!box) return null;
  return box.top - mirror.getBoundingClientRect().top + mirror.scrollTop;
}

/**
 * Keeps the block at the edge of the text where the engine keeps its caret.
 *
 * Spaces at the end of a line hang past the edge, and so does a block drawn on
 * one, while the engine's caret stops at the edge. The edge is the content
 * box's on either side, so a line written from the right is held at its left.
 */
function hold(state) {
  const { mirror, cursor } = state;
  cursor.style.removeProperty("left");
  const box = cursor.getClientRects()[0];
  if (!box) return;
  const frame = mirror.getBoundingClientRect();
  const style = getComputedStyle(mirror);
  const left = frame.left + mirror.clientLeft + Number.parseFloat(style.paddingLeft);
  const right = frame.left + mirror.clientLeft + mirror.clientWidth - Number.parseFloat(style.paddingRight);
  const by = box.left > right ? right - box.left : box.right < left ? left - box.right : 0;
  // A shift, and not a transform: an inline box takes no transform, and the
  // stylesheet positions the block relatively for this alone.
  if (by !== 0) cursor.style.left = `${by}px`;
}

/** Says the prompt was sent. A prompt nobody can type in sends nothing. */
function send(state) {
  const { input } = state;
  if (input.disabled || input.readOnly) return;
  state.root.dispatchEvent(
    new CustomEvent("nd-prompt-send", {
      bubbles: true,
      detail: { name: state.name, value: input.value },
    }),
  );
}

/**
 * What a key does to a caret at a turn, in the words `turned` reads: `end`
 * for the end of the line, `up` and `down` for the arrows, and `null` for a
 * key that leaves it at the start of the line below. A key that selects hides
 * the block, so it says nothing either.
 */
function heading(event) {
  if (event.shiftKey || event.altKey) return null;
  if (event.metaKey) return event.key === "ArrowRight" ? "end" : null;
  if (event.ctrlKey) return null;
  if (event.key === "End") return "end";
  if (event.key === "ArrowUp") return "up";
  if (event.key === "ArrowDown") return "down";
  return null;
}

function onKey(state, event) {
  state.cause = heading(event);
  state.sent = false;
  if (event.key !== "Enter" || event.defaultPrevented) return;
  // THE INPUT METHOD'S ENTER. 229 is what an engine reports for a key the
  // input method took, and the flag covers a composition under way in one that
  // reports the key. NOT `isComposing`, which WebKitGTK says of every key
  // pressed after a composition the page left, until another one ends.
  if (event.keyCode === 229 || state.composing) return;
  // Shift breaks the line, and a chord with another modifier is somebody's
  // shortcut.
  if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  state.sent = event.isComposing;
  send(state);
}

// THE CARET, HEARD ON THE DOCUMENT. `selectionchange` is the one event that
// reports every way a caret moves, and it is the document's. One listener for
// every prompt, and it asks which prompt, if any, holds the focus.
document.addEventListener("selectionchange", () => {
  const input = document.activeElement;
  if (!input?.classList?.contains("nd-prompt-input")) return;
  const state = prompts.get(input.closest(PROMPT));
  if (state) draw(state);
});
