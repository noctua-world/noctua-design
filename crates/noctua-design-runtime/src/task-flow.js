// Everything a `TaskFlow` does once a script is running.
//
// IT SHIPS, for the reason `menu.js` gives: a component whose consumer cannot
// use it is a component that lies.
//
// WHAT THE MARKUP ALREADY DOES. The task on the left is a real `<form>`, so
// Enter in one of its controls submits it, the platform checks `required` and
// the rest before anything is said, and with the script blocked the controls
// are posted to the page's own address. A task in the list is a real
// `<button>`, `disabled` while it is still to come.
//
// WHAT THIS FILE DOES:
//
// 1. IT SAYS EVERY CHANGE, from the flow's root, bubbling, each with the flow's
//    `name` and the number of the task it is about:
//    - `nd-task-flow-draft` with `draft` whenever a control of the task
//      changes, and only when what it holds did change. A letter an input
//      method is composing is said once it is finished, or left unfinished;
//    - `nd-task-flow-finish` with `draft` and `data`, the whole `FormData`,
//      when the task is submitted, in place of the post;
//    - `nd-task-flow-go` when a done task in the list or the back control is
//      pressed.
// 2. IT SAYS THE STEP ONCE, BY THE FOCUS. When `data-nd-current` changes
//    while the keyboard is in the flow, or was lost from it when the old task
//    went, the focus moves to the new task's heading. A screen reader reads
//    the task's name there, described by the progress sentence. A change made
//    while the reader is somewhere else on the page moves nothing.
// 3. A press on the current task in the list takes the focus to its heading.
//
// WHERE THE READER IS. The focus entering the flow, or a press inside it, puts
// the reader in it. The focus moving to an element outside, or a press
// anywhere outside, focusable or not, that takes the focus out of the flow,
// takes them out. A press outside that moves no focus, such as a finger
// panning the page, keeps them in, since the keyboard is still here. A focus
// that goes to `<body>` with no press keeps them in, because that is a control
// taken off the page with its task, or a window put behind another.
//
// WHAT IT NEVER DOES. It never changes `current` or `done`, never writes a
// value into a control, and never keeps anything: the flow's state is the
// caller's, and a caller that keeps what this says brings a half-finished
// flow back after a reload (`NOCTUA.md §10.10`).
//
// A DRAFT HOLDS NO SECRET THE FLOW CAN TELL. A file is left out of it, and so
// is a password or a one-time code the flow tells for a secret, so what a
// caller keeps across a reload holds none of them. The flow tells a secret by
// what a reveal does not change, because `Input`'s reveal control turns its box
// into `type="text"` while the reader reads it, and by the component that draws
// it, because an `OtpField` with `autocomplete` off draws plain text boxes. A
// secret the flow tells is therefore the box of an `Input` that draws a reveal
// control, every box of an `OtpField`, an `autocomplete` that holds
// `current-password`, `new-password` or `one-time-code`, or any control seen
// as `type="password"` in this flow, remembered by its name. A code typed into
// a control of the caller's own with none of these is text like any other, and
// reaches every draft. `data` on a finish is the whole form, because the
// caller has to act on all of it once.

/** The attribute `current` becomes, which is all the observer reads. */
const CURRENT = "data-nd-current";

/** Every enhanced flow's teardown, so a subtree can be released. */
const flows = new WeakMap();

export function enhanceTaskFlows(root = document) {
  for (const flow of root.querySelectorAll("[data-nd-task-flow]")) {
    if (flow.dataset.ndEnhanced) continue;
    flow.dataset.ndEnhanced = "task-flow";
    flows.set(flow, enhance(flow));
  }
}

/**
 * Takes the behaviour back off every flow under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER. The observer goes with the listeners.
 */
export function releaseTaskFlows(root = document) {
  for (const flow of root.querySelectorAll("[data-nd-task-flow]")) {
    if (flow.dataset.ndEnhanced !== "task-flow") continue;
    flows.get(flow)?.();
    flows.delete(flow);
    delete flow.dataset.ndEnhanced;
  }
}

/** The `autocomplete` tokens that name a secret. */
const SECRET_FILL = /(^|\s)(current-password|new-password|one-time-code)(\s|$)/i;

/**
 * Whether `control` holds a secret, now or once a reader reveals it: a
 * password box, the box of an `Input` that draws a reveal control, a box of an
 * `OtpField`, or one whose `autocomplete` holds `current-password`,
 * `new-password` or `one-time-code`.
 */
export function isSecret(control) {
  if (!(control instanceof Element)) return false;
  if (control.type === "password") return true;
  if (SECRET_FILL.test(control.getAttribute("autocomplete") ?? "")) return true;
  // EVERY BOX OF AN `OtpField`, whatever its `autocomplete`. Off, which an
  // authenticator app's code asks for, the boxes are `type="text"` with no
  // token at all, and the field's root is the one mark both halves write.
  if (control.closest("[data-nd-otp-field]") !== null) return true;
  const input = control.closest("[data-nd-input]");
  return input !== null && input.querySelector("[data-nd-input-reveal]") !== null;
}

/**
 * The entries of `form` a caller may keep: every one but a secret's and a
 * file's, as `[name, value]` pairs in the order the form holds them.
 *
 * `secret` holds the names already known to be secret, and every secret
 * control of `form` is added to it, so a control seen as a password once stays
 * one after a reveal no marker announced.
 */
export function draftOf(form, secret = new Set()) {
  remember(form, secret);
  return [...new FormData(form)].filter(
    ([name, value]) => typeof value === "string" && !secret.has(name),
  );
}

/** Adds the name of every secret control of `form` to `secret`. */
function remember(form, secret) {
  for (const control of form.elements) {
    if (control.name && isSecret(control)) secret.add(control.name);
  }
}

function enhance(flow) {
  const binding = new AbortController();
  const { signal } = binding;

  const name = () => flow.getAttribute("data-nd-task-flow");
  const current = () => Number(flow.getAttribute(CURRENT)) || 1;
  /** The flow's own form, not one a caller nested inside a control. */
  const task = () => flow.querySelector(":scope > .nd-task-flow-body > .nd-task-flow-task");
  const heading = () => task()?.querySelector(":scope > .nd-task-flow-heading");

  const say = (type, detail) =>
    flow.dispatchEvent(
      new CustomEvent(type, { bubbles: true, detail: { name: name(), task: current(), ...detail } }),
    );

  /** What the last draft said, so a change that changes nothing is not said. */
  let said = null;
  /** Whether the reader was last in this flow, by the focus or by a press. */
  let inside = false;
  /** The task the observer last saw. */
  let seen = flow.getAttribute(CURRENT);
  /** The name of every control this flow has seen holding a secret. */
  const secret = new Set();
  /** Learns the secret controls of the task drawn now, before a reveal can hide one. */
  const learn = () => {
    const form = task();
    if (form) remember(form, secret);
  };
  learn();

  const changed = (event) => {
    const form = task();
    if (!form || !form.contains(event.target)) return;
    const draft = draftOf(form, secret);
    const text = JSON.stringify(draft);
    if (text === said) return;
    said = text;
    say("nd-task-flow-draft", { draft });
  };
  // BOTH, BECAUSE THE ENHANCED CONTROLS SAY ONE OR THE OTHER. A text box says
  // `input` on every key, and a switch or a picker this system enhances says
  // `change` once it has chosen. The comparison above keeps the pair a control
  // sends for one change from being said twice.
  //
  // NOT A LETTER HALF COMPOSED, which a caller would keep, and draw again under
  // the input method: a draft waits for `compositionend`, which comes after the
  // last edit and, in WebKitGTK, is told an edit too early as well. A
  // composition the keyboard leaves open ends there with no word of it, and the
  // `change` told as it leaves says what it left.
  flow.addEventListener("input", (event) => {
    if (!event.isComposing) changed(event);
  }, { signal });
  flow.addEventListener("compositionend", changed, { signal });
  flow.addEventListener("change", changed, { signal });

  flow.addEventListener("submit", (event) => {
    const form = task();
    if (event.target !== form) return;
    event.preventDefault();
    const draft = draftOf(form, secret);
    said = JSON.stringify(draft);
    say("nd-task-flow-finish", { draft, data: new FormData(form) });
  }, { signal });

  flow.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const back = target.closest(".nd-task-flow-back > .nd-button");
    if (back && flow.contains(back)) {
      if (current() > 1) say("nd-task-flow-go", { task: current() - 1 });
      return;
    }
    const go = target.closest(".nd-task-flow-go");
    if (!go || !flow.contains(go) || go.disabled) return;
    const asked = Number(go.getAttribute("data-nd-task"));
    if (asked === current()) {
      heading()?.focus();
      return;
    }
    say("nd-task-flow-go", { task: asked });
  }, { signal });

  // A PRESS SAYS WHERE THE READER IS, focusable or not. A press on a paragraph
  // elsewhere sends the focus to `<body>` with no element to name, as a
  // control that went with its task does, and a focus already on `<body>`
  // sends no `focusout` at all. A press inside keeps the reader here whatever
  // it focuses, since WebKit on macOS gives a pressed button no focus.
  //
  // A PRESS OUTSIDE TAKES THE READER OUT ONLY ONCE THE FOCUS HAS LEFT. A finger
  // that pans the page from a paragraph elsewhere moves no focus, and the
  // keyboard is still in the flow when the old task goes. A mouse's press
  // moves the focus as it goes down, while it is still down, and a finger's
  // once it has lifted, which only a tap's `click` follows. A pan makes no
  // `click`. Not a timer after the press: Chrome holds timers back while it
  // answers input, and a change made 7 ms after a press came first.
  const outside = (event) => !(event.target instanceof Node && flow.contains(event.target));
  /** Whether a press outside the flow is down. */
  let pressing = false;
  document.addEventListener("pointerdown", (event) => {
    pressing = outside(event);
    if (!pressing) inside = true;
  }, { capture: true, signal });
  for (const type of ["pointerup", "pointercancel"]) {
    document.addEventListener(type, () => {
      pressing = false;
    }, { capture: true, signal });
  }
  document.addEventListener("click", (event) => {
    if (outside(event) && !flow.contains(document.activeElement)) inside = false;
  }, { capture: true, signal });

  flow.addEventListener("focusin", () => {
    inside = true;
    learn();
  }, { signal });
  flow.addEventListener("focusout", (event) => {
    // A focus that leaves for another element outside has left, and so has
    // one a press outside sends nowhere. One that goes nowhere by itself may
    // be a control taken off the page with its task, and the reader is still
    // here: the observer decides.
    const to = event.relatedTarget;
    if (to instanceof Element ? !flow.contains(to) : pressing) inside = false;
  }, { signal });

  const observer = new MutationObserver(() => {
    const now = flow.getAttribute(CURRENT);
    if (now === seen) return;
    seen = now;
    said = null;
    learn();
    // THE FOCUS IS STILL WHERE IT WAS. An observer runs once the caller has
    // drawn the new task, so a focus on a control that stayed is in the flow,
    // and one on a control that went is on `<body>`.
    const active = document.activeElement;
    const lost = !active || active === document.body;
    if (flow.contains(active) || (lost && inside)) heading()?.focus();
  });
  observer.observe(flow, { attributes: true, attributeFilter: [CURRENT] });

  return () => {
    observer.disconnect();
    binding.abort();
  };
}
