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
//      changes, and only when what it holds did change;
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
// WHAT IT NEVER DOES. It never changes `current` or `done`, never writes a
// value into a control, and never keeps anything: the flow's state is the
// caller's, and a caller that keeps what this says brings a half-finished
// flow back after a reload (`NOCTUA.md §10.10`).
//
// A DRAFT HOLDS NO SECRET. A password and a file are left out of it, so what a
// caller keeps across a reload is never one. `data` on a finish is the whole
// form, because the caller has to act on all of it once.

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

/**
 * The entries of `form` a caller may keep: every one but a password's and a
 * file's, as `[name, value]` pairs in the order the form holds them.
 */
export function draftOf(form) {
  const secret = new Set(
    [...form.elements]
      .filter((control) => control.type === "password" && control.name)
      .map((control) => control.name),
  );
  return [...new FormData(form)].filter(
    ([name, value]) => typeof value === "string" && !secret.has(name),
  );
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
  /** Whether the keyboard was last in this flow. */
  let inside = false;
  /** The task the observer last saw. */
  let seen = flow.getAttribute(CURRENT);

  const changed = (event) => {
    const form = task();
    if (!form || !form.contains(event.target)) return;
    const draft = draftOf(form);
    const text = JSON.stringify(draft);
    if (text === said) return;
    said = text;
    say("nd-task-flow-draft", { draft });
  };
  // BOTH, BECAUSE THE ENHANCED CONTROLS SAY ONE OR THE OTHER. A text box says
  // `input` on every key, and a switch or a picker this system enhances says
  // `change` once it has chosen. The comparison above keeps the pair a control
  // sends for one change from being said twice.
  flow.addEventListener("input", changed, { signal });
  flow.addEventListener("change", changed, { signal });

  flow.addEventListener("submit", (event) => {
    const form = task();
    if (event.target !== form) return;
    event.preventDefault();
    const draft = draftOf(form);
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

  flow.addEventListener("focusin", () => {
    inside = true;
  }, { signal });
  flow.addEventListener("focusout", (event) => {
    // A focus that leaves for another element outside has left. One that
    // goes nowhere may be a control taken off the page with its task, and
    // the reader is still here: the observer below decides from the page.
    if (event.relatedTarget instanceof Element && !flow.contains(event.relatedTarget)) {
      inside = false;
    }
  }, { signal });

  const observer = new MutationObserver(() => {
    const now = flow.getAttribute(CURRENT);
    if (now === seen) return;
    seen = now;
    said = null;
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
