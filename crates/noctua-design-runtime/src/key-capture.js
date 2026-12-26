// Everything a `KeyCapture` does once a script is running.
//
// IT SHIPS, for the reason `menu.js` gives: a component whose consumer cannot
// use it is a component that lies. With the script blocked the control shows
// the shortcut in force and is disabled, and this file is what makes it a
// control.
//
// WHAT IT DOES:
//
// 1. A PRESS STARTS LISTENING, and the next key pressed is the shortcut, with
//    every modifier held at that moment. A modifier alone records nothing: the
//    control shows the modifiers held so far and waits for a key.
// 2. THE CHORD IS WRITTEN AS `nc_schema::keys` WRITES ONE: the modifiers in the
//    order Control, Alt, Shift, Super, then the key's `KeyboardEvent.code`,
//    joined by `+`. A code is a physical key, so neither Shift nor the layout
//    changes it. Whether the chord is allowed is never asked here.
// 3. ESCAPE, A SECOND PRESS AND THE FOCUS LEAVING all stop listening and keep
//    the shortcut in force. Escape is taken only while listening, so the rest
//    of the time it reaches what is around the control, a drawer among them.
// 4. EVERY OTHER KEY IS RECORDED, TAB AND ENTER AND SPACE AMONG THEM, because a
//    binding may hold any of them. Listening ends with the first key, so the
//    focus is held for one press at most and the next Tab leaves.
// 5. IT SAYS WHAT HAPPENED, POLITELY. `capture_label` when listening starts,
//    and the keys recorded when it ends, in a `role="status"` this file alone
//    writes. Stopping without a key says nothing: the reader who pressed
//    Escape knows what they pressed.
// 6. IT DRAWS A KEY BY THE LABEL ON IT. A key that prints a character is drawn
//    with the character the layout in use prints, where the engine can say
//    what that is (`navigator.keyboard.getLayoutMap()`). Where it cannot, a
//    captured key's own character is taken, when neither Alt nor Shift was held
//    to change it. Every other key keeps the label of its place on a US board,
//    the label `nc_schema::keys` gives it.
//
// WHAT IT NEVER DOES:
//
// 1. It never saves. A recorded chord goes into the hidden input and is said as
//    `nd-key-capture-change`, with the control's `name` and the chord as
//    `value`. What is in force afterwards is the caller's to render as `value`,
//    and a chord the caller refuses comes back as `refusal`.
// 2. It never touches what the markup drew. The keys of `value` are the
//    caller's, and a re-render would meet an element this file had rebuilt. What
//    it heard is drawn in `.nd-key-capture-taken`, which ships empty, and the
//    stylesheet shows one of the two. The one thing it changes in the caller's
//    keys is the text of a key cap, in place, for the layout.
// 3. It never holds the focus. See 4 above.
//
// NOT CLAIMED: a chord the engine or the system keeps for itself reaches no
// page, so a browser's own shortcuts cannot be recorded in a browser tab. In
// the interface's own window they can.

/** The modifiers, in the order a chord writes them, and the flag each is. */
const MODIFIERS = [
  ["Control", "ctrlKey"],
  ["Alt", "altKey"],
  ["Shift", "shiftKey"],
  ["Super", "metaKey"],
];

/** The keys that are modifiers, by the `key` an engine gives them. */
const MODIFIER_KEYS = new Set(["Control", "Alt", "AltGraph", "Shift", "Meta", "OS", "Super", "Hyper"]);

/** What `nc_schema::keys` prints for a key that is not a letter or a digit. */
const PRINTED = new Map([
  ["ArrowUp", "Up"],
  ["ArrowDown", "Down"],
  ["ArrowLeft", "Left"],
  ["ArrowRight", "Right"],
  ["Minus", "-"],
  ["Equal", "="],
  ["BracketLeft", "["],
  ["BracketRight", "]"],
  ["Backslash", "\\"],
  ["Semicolon", ";"],
  ["Quote", "'"],
  ["Backquote", "`"],
  ["Comma", ","],
  ["Period", "."],
  ["Slash", "/"],
]);

/** A Mac's own names for three keys. */
const MAC = new Map([
  ["Enter", "Return"],
  ["Backspace", "Delete"],
  ["Delete", "Forward Delete"],
]);

/** The keys that print a character, whose label a layout can change. */
const PRINTS = /^(Key[A-Z]|Digit[0-9]|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash)$/;

/** The label each printing key has on the layout in use, once it is known. */
const layout = new Map();

/** Whether the engine said what the layout is, which outranks a typed key. */
let layoutKnown = false;

/** Every enhanced control's teardown, so a subtree can be released. */
const captures = new Map();

/**
 * The label a keyboard prints on a key.
 *
 * `part` is one piece of a chord: a modifier's name or a `KeyboardEvent.code`.
 * `keyboard` is `linux`, `windows` or `mac`. The table is `nc_schema::keys`',
 * and the two bodies in `crates/noctua-design-emit/src/controls.rs` carry it
 * too, so a recorded chord is drawn as the markup draws one.
 */
export function keyLabel(part, keyboard = "linux") {
  const mac = keyboard === "mac";
  if (part === "Control") return mac ? part : "Ctrl";
  if (part === "Alt") return mac ? "Option" : part;
  if (part === "Super") return mac ? "Command" : keyboard === "windows" ? "Win" : part;
  if (mac && MAC.has(part)) return MAC.get(part);
  if (layout.has(part)) return layout.get(part);
  if (/^(Key[A-Z]|Digit[0-9])$/.test(part)) return part.slice(-1);
  return PRINTED.get(part) ?? part;
}

/** A key event as a chord, or `null` for a key that cannot end one. */
export function chordOf(event) {
  if (!event.code || MODIFIER_KEYS.has(event.key)) return null;
  return [...heldBy(event), event.code].join("+");
}

/** The modifiers an event says are held, in the order a chord writes them. */
function heldBy(event) {
  return MODIFIERS.filter(([, flag]) => event[flag]).map(([name]) => name);
}

/** One character as a key's label, or `null` for anything that is not one. */
function printable(key) {
  const characters = [...(key ?? "")];
  if (characters.length !== 1 || !/[\p{L}\p{N}\p{P}\p{S}]/u.test(key)) return null;
  return key.toUpperCase();
}

/**
 * Asks the engine what the layout prints on each key.
 *
 * Asked again whenever a control starts listening, because a reader may have
 * switched layouts since. An engine that cannot say, or will not in this
 * frame, leaves the labels as they are.
 */
function askLayout() {
  const asking = navigator.keyboard?.getLayoutMap?.();
  if (!asking) return;
  asking
    .then((map) => {
      for (const [code, key] of map) {
        const label = PRINTS.test(code) ? printable(key) : null;
        if (label) layout.set(code, label);
      }
      layoutKnown = true;
      for (const root of captures.keys()) relabel(root);
    })
    .catch(() => {});
}

/** Draws every key cap under `root` with the label it has now, in place. */
function relabel(root) {
  const keyboard = root.getAttribute("data-nd-keyboard") ?? "linux";
  for (const cap of root.querySelectorAll("kbd[data-nd-code]")) {
    const want = keyLabel(cap.getAttribute("data-nd-code"), keyboard);
    // THE TEXT NODE IS KEPT AND ITS DATA CHANGED, so a framework that drew it
    // still holds the node it drew.
    const text = cap.firstChild;
    if (text?.nodeType === Node.TEXT_NODE) {
      if (text.data !== want) text.data = want;
    } else if (!text) {
      cap.textContent = want;
    }
  }
}

/** A chord's keys as nodes, a `+` between each two, as the markup draws them. */
function capsOf(parts, keyboard) {
  const nodes = [];
  parts.forEach((part, at) => {
    if (at > 0) nodes.push(document.createTextNode("+"));
    const cap = document.createElement("kbd");
    cap.className = "nd-kbd";
    cap.setAttribute("data-nd-size", "small");
    cap.setAttribute("data-nd-code", part);
    cap.textContent = keyLabel(part, keyboard);
    nodes.push(cap);
  });
  return nodes;
}

export function enhanceKeyCaptures(root = document) {
  for (const capture of root.querySelectorAll("[data-nd-key-capture]")) {
    if (capture.dataset.ndEnhanced) continue;
    capture.dataset.ndEnhanced = "key-capture";
    captures.set(capture, enhance(capture));
  }
  askLayout();
}

/**
 * Takes the behaviour back off every control under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER. What goes with the listeners is everything this file
 * wrote: the control is disabled again, as the markup ships it, the remove
 * control is hidden, and what was heard is taken off the page.
 */
export function releaseKeyCaptures(root = document) {
  for (const capture of root.querySelectorAll("[data-nd-key-capture]")) {
    if (capture.dataset.ndEnhanced !== "key-capture") continue;
    captures.get(capture)?.();
    captures.delete(capture);
    delete capture.dataset.ndEnhanced;
  }
}

function enhance(capture) {
  const binding = new AbortController();
  const { signal } = binding;
  const control = capture.querySelector(":scope > .nd-key-capture-control");
  const taken = capture.querySelector(".nd-key-capture-taken");
  const input = capture.querySelector(':scope > input[type="hidden"]');
  const clear = capture.querySelector(":scope > .nd-key-capture-clear");
  const said = capture.querySelector(":scope > .nd-key-capture-said");

  let listening = false;
  /** The chord recorded here, until the caller writes a `value`. */
  let captured = null;
  /** The modifiers held while listening. */
  let held = [];
  /** The frame an announcement waits for, so a release can take it back. */
  let frame = 0;

  const keyboard = () => capture.getAttribute("data-nd-keyboard") ?? "linux";
  const refused = () => control.getAttribute("aria-disabled") === "true";
  const current = () => captured ?? capture.getAttribute("data-nd-value") ?? "";
  const partsOf = (chord) => chord.split("+").filter(Boolean);

  /** The words the caller gave for this, from the attribute that carries them. */
  const words = (name) => capture.getAttribute(name) ?? "";

  /**
   * Writes into the status this file owns.
   *
   * EMPTIED FIRST AND WRITTEN A FRAME LATER, so the same words twice are read
   * twice: a region whose text did not change has nothing new to say.
   */
  function say(text) {
    if (!said) return;
    cancelAnimationFrame(frame);
    said.textContent = "";
    frame = requestAnimationFrame(() => {
      said.textContent = text;
    });
  }

  /** What a chord is called aloud: its labels, or the empty sentence. */
  function spoken(chord) {
    const parts = partsOf(chord);
    return parts.length === 0 ? words("data-nd-empty-label") : parts.map((part) => keyLabel(part, keyboard())).join("+");
  }

  /** Makes the attributes, the second run of keys and the remove control agree. */
  function draw() {
    if (listening) capture.setAttribute("data-nd-listening", "true");
    else capture.removeAttribute("data-nd-listening");
    if (!listening && captured !== null) capture.setAttribute("data-nd-captured", "true");
    else capture.removeAttribute("data-nd-captured");

    if (listening) {
      const prompt = document.createElement("span");
      prompt.className = "nd-key-capture-prompt";
      prompt.textContent = words("data-nd-capture-label");
      const caps = capsOf(held, keyboard());
      if (caps.length > 0) caps.push(document.createTextNode("+"));
      taken.replaceChildren(...caps, prompt);
    } else if (captured !== null) {
      const parts = partsOf(captured);
      if (parts.length > 0) {
        taken.replaceChildren(...capsOf(parts, keyboard()));
      } else {
        const empty = document.createElement("span");
        empty.className = "nd-key-capture-empty";
        empty.textContent = words("data-nd-empty-label");
        taken.replaceChildren(empty);
      }
    } else {
      taken.replaceChildren();
    }
    if (clear) clear.hidden = refused() || current() === "";
  }

  function listen() {
    listening = true;
    held = [];
    askLayout();
    draw();
    say(words("data-nd-capture-label"));
  }

  function stop() {
    listening = false;
    held = [];
    draw();
    // NOTHING IS SAID. The reader who pressed Escape or left knows they did,
    // and the region is emptied so the next listen is read again.
    cancelAnimationFrame(frame);
    if (said) said.textContent = "";
  }

  /** Puts `chord` in force here and says so, to the reader and the caller. */
  function record(chord) {
    listening = false;
    held = [];
    captured = chord;
    if (input) input.value = chord;
    draw();
    say(spoken(chord));
    capture.dispatchEvent(
      new CustomEvent("nd-key-capture-change", {
        bubbles: true,
        detail: { name: capture.getAttribute("data-nd-key-capture"), value: chord },
      }),
    );
  }

  control.addEventListener("click", () => {
    if (refused()) return;
    if (listening) stop();
    else listen();
  }, { signal });

  control.addEventListener("keydown", (event) => {
    if (!listening) return;
    // A key an input method took is its own, and comes as 229. Not
    // `isComposing`, which WebKitGTK says of every key after a composition the
    // page left.
    if (event.keyCode === 229) return;
    // THE KEY PRESSES NOTHING. Enter presses a button on its way down and
    // Space on its way up, and a way down that was refused presses neither, so
    // the key that records a chord is not also a press that stops listening.
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    if (event.key === "Escape") {
      stop();
      return;
    }
    const chord = chordOf(event);
    if (chord === null) {
      held = heldBy(event);
      draw();
      return;
    }
    // A CHARACTER TYPED IS A LABEL ONLY WHERE THE LAYOUT IS UNKNOWN, and only
    // when no modifier that changes the character was held.
    if (!layoutKnown && PRINTS.test(event.code) && !event.altKey && !event.shiftKey) {
      const label = printable(event.key);
      if (label) layout.set(event.code, label);
    }
    record(chord);
  }, { signal });

  control.addEventListener("keyup", (event) => {
    if (listening && MODIFIER_KEYS.has(event.key)) {
      held = heldBy(event);
      draw();
    }
  }, { signal });

  control.addEventListener("blur", () => {
    if (listening) stop();
  }, { signal });

  clear?.addEventListener("click", () => {
    if (refused()) return;
    record("");
    // The remove control is hidden once there is nothing to remove, so the
    // keyboard goes back to the control it emptied rather than to the page.
    control.focus({ preventScroll: true });
  }, { signal });

  // A `value` THE CALLER WRITES IS WHAT IS IN FORCE, and what was recorded
  // here gives way to it. A keyboard named afterwards relabels every key.
  let lastValue = capture.getAttribute("data-nd-value");
  const observer = new MutationObserver(() => {
    if (capture.getAttribute("data-nd-value") !== lastValue) {
      lastValue = capture.getAttribute("data-nd-value");
      captured = null;
    }
    relabel(capture);
    draw();
  });
  observer.observe(capture, {
    attributes: true,
    attributeFilter: ["data-nd-value", "data-nd-keyboard", "data-nd-disabled"],
  });

  control.disabled = false;
  relabel(capture);
  draw();

  return () => {
    observer.disconnect();
    binding.abort();
    cancelAnimationFrame(frame);
    listening = false;
    captured = null;
    control.disabled = true;
    if (clear) clear.hidden = true;
    if (said) said.textContent = "";
    if (input) input.value = capture.getAttribute("data-nd-value") ?? "";
    taken.replaceChildren();
    capture.removeAttribute("data-nd-listening");
    capture.removeAttribute("data-nd-captured");
  };
}
