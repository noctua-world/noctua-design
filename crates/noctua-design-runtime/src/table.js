// Everything a `Table` does once a script is running.
//
// IT SHIPS, for `ColorPicker`'s reason: a component whose consumer cannot use
// it is a component that lies. A data grid that only sorts inside this
// repository's own documentation site is not a data grid.
//
// WHAT IT NEVER DOES, AND THESE ARE THE WHOLE DESIGN:
//
//  1. It never takes the arrow keys from a table nobody can drive. A reading
//     table stays `role="table"` and the screen reader keeps its own table
//     navigation, which is better than anything here. The grid appears only
//     when a column is sortable, filterable or resizable, or a row can be
//     chosen or opened — a derivation, so it cannot be set wrongly or
//     forgotten.
//  2. It never invents a word. Every sentence it announces is the caller's,
//     with named holes; every number it writes is `Intl`'s, in the document's
//     own locale.
//  3. It never removes a row. Filtering hides; clearing a filter is the table
//     exactly as it was, and every total recounts from what is left.
//  4. It never reads the clipboard. `copy` writes, and a failure says nothing
//     rather than claiming a copy that did not happen.
//  5. It never guesses which column a cell is in. The `<colgroup>` declarations
//     say, and a cell may name its own column where a span made the position
//     ambiguous.
//
// FIVE THINGS THAT LOOK LIKE A LAYOUT BUG AND ARE NOT ONE:
//
//  a. NEVER HIDE ONE THING TWO WAYS. A column hidden by `visibility: collapse`
//     on its `<colgroup>` AND by `hidden` on its cells makes automatic table
//     layout take the next column away as well.
//  b. A `<col>` WIDTH MUST NOT SWITCH THE TABLE TO `table-layout: fixed`. Under
//     fixed layout every column with no declared width takes an equal share, so
//     one resize resets all the others and the values print through each other.
//     A width is a preference, not a decree.
//  c. THE NARROW LAYOUT IS A CONTAINER QUERY, NOT A MEDIA QUERY. A props table
//     inside a narrow example frame must stack on a wide window, which is the
//     case a media query cannot see. The corollary: a table left to shrink to
//     its content inside a flex column becomes a box under the breakpoint and
//     stacks itself, taking its heading row and every sort control with it. A
//     table in a stack takes the width. `fit` is measured instead: the
//     table at its least against its box, by `wireFit`, which is a table while
//     it fits and stacked while it does not, at any width.
//  d. THE UN-STACKING QUERY MUST RESTORE ALIGNMENT. The stacked rule is one
//     class and two attributes deep, so it outranks `[data-nd-align]` at every
//     width — invisible, because a heading is a flex column that ends its own
//     items and the words move without the values.
//  e. A ROW DRAWS ITS OWN LEADING CELLS AND THE HEADING ROW DOES NOT. A choice
//     control and an expand control are cells the row added, and the `<col>`
//     declarations know nothing about them, so a table with either wants a
//     leading `TableColumn` declared for it. The runtime inserts what a caller
//     did not, because the failure is silent and looks like a broken width
//     rather than like a missing declaration.

import { fill, plural, say } from "./messages.js";

/** How long after the last keystroke a filter is applied. */
const SETTLE = 160;

/** How much of the table's width one resize step is. */
const STEP = 2;

/** The Shift multiplier on a resize, which both contracts call ten steps. */
// IT WAS 5, UNDER TWO SENTENCES SAYING TEN. Named rather than written into the
// handler, the way `color-picker.js` names the same idea, so the number and the
// sentence have one place to disagree instead of three.
const COARSE = 10;

/** Per-table state, so nothing is recomputed on every keystroke. */
const tables = new WeakMap();

/**
 * What a `fit` table measured at its least, kept from its release to its next
 * enhancement, with a copy of the table as it was released.
 *
 * A PAGE THAT DRAWS A REGION AGAIN RELEASES AND ENHANCES IT WHOLE, unchanged
 * tables and all, on every draw. Measured again, each `fit` table was laid out
 * at its least on each of them. So a table that comes back as it went, in the
 * same faces, takes what it measured, and only one that changed is laid out:
 * comparing a copy is a walk of the markup and lays nothing out.
 *
 * WHAT ANOTHER COMPONENT WRITES INSIDE IT IS IN THE COPY, and an `Info`'s
 * marker, shown as it is enhanced, sets the least. So a table comes back as it
 * went only where the page releases it before what it holds and enhances it
 * after (`releaseTables` first, `enhanceTables` last). Released and enhanced
 * in the same order as an `Info` or a `Tooltip` it holds, either first, a
 * table was laid out at its least on every draw, in Chromium 150 and WebKitGTK
 * 2.52.4 alike; and enhanced before an `Info`, it is measured again as the
 * marker shows.
 */
const gauged = new WeakMap();

/** One collator per language, because building one per comparison is slow. */
const collators = new Map();

function collatorFor(language) {
  const key = language || "und";
  if (!collators.has(key)) {
    // `numeric` so `item 10` follows `item 9`, and `base` so case and accent do
    // not split a column into two orders.
    collators.set(key, new Intl.Collator(language || undefined, { numeric: true, sensitivity: "base" }));
  }
  return collators.get(key);
}

/** The document's language, which is where every locale decision comes from. */
function language() {
  return document.documentElement.lang || undefined;
}

/** A number, or null — so a threshold nobody declared is not zero. */
function number(text) {
  if (text === null || text === undefined || text === "") return null;
  const value = Number.parseFloat(String(text).replace(/[^\d.,-]/g, "").replace(",", "."));
  return Number.isNaN(value) ? null : value;
}

/** Every attribute read the same way, from the table. */
function reader(table) {
  return (name) => table.getAttribute(`data-nd-${name}`) || null;
}

export function enhanceTables(root = document) {
  for (const element of root.querySelectorAll("[data-nd-table]")) {
    if (element.dataset.ndEnhanced) continue;
    // Read before anything is written, so the table is compared as it was released.
    const kept = keptLeast(element);
    element.dataset.ndEnhanced = "table";
    enhance(element, new AbortController(), kept);
  }
}

/**
 * Takes the behaviour back off every table under `root`.
 *
 * A BEHAVIOUR THAT CANNOT BE RELEASED IS A DEFECT FOR EVERY CONSUMER WITH A
 * CLIENT-SIDE ROUTER, and this file has the loudest example in the system.
 * `wireMore` puts an `IntersectionObserver` on the holder at the foot of the
 * table, and that observer FETCHES MORE ROWS when the holder scrolls into view.
 * A table taken out of the document keeps the observer, so a page nobody is
 * looking at can still ask a server for data. That is network traffic no reader
 * asked for, charged to a subtree that no longer exists.
 *
 * The `ResizeObserver` beside it is quieter and just as permanent: an
 * observation keeps its target alive whether or not the target is in the
 * document.
 */
export function releaseTables(root = document) {
  for (const element of root.querySelectorAll("[data-nd-table]")) {
    if (element.dataset.ndEnhanced !== "table") continue;
    const state = tables.get(element);
    state?.binding?.abort();
    tables.delete(element);
    delete element.dataset.ndEnhanced;
    // What the grid quieted goes back to what it was, because a router that
    // reuses this markup would otherwise leave a table nobody can Tab into.
    for (const widget of element.querySelectorAll("[data-nd-grid-tabindex]")) {
      const before = widget.getAttribute("data-nd-grid-tabindex");
      widget.removeAttribute("data-nd-grid-tabindex");
      if (before === "") widget.removeAttribute("tabindex");
      else widget.setAttribute("tabindex", before);
    }
    // With what the least was measured in, not what the page holds now: a face
    // that arrived since, or a font the page changed, is one it was not.
    const fit = state?.fit;
    if (fit && fit.least !== null) {
      const { least, faces: loaded, font, ratio, zoom, brings } = fit;
      gauged.set(element, { copy: element.cloneNode(true), least, faces: loaded, font, ratio, zoom, brings });
    }
  }
}

function enhance(table, binding, kept = null) {
  const signal = binding.signal;
  const at = reader(table);
  const frame = table.closest(".nd-table-frame");
  const scroll = table.closest(".nd-table-scroll");
  const status = frame?.querySelector("[data-nd-table-status]") ?? null;
  const summary = frame?.querySelector("[data-nd-table-summary]") ?? null;
  const tools = frame?.querySelector("[data-nd-table-tools]") ?? null;
  const template = frame?.querySelector("[data-nd-table-column-template]") ?? null;

  const columns = [...table.querySelectorAll(":scope > .nd-table-column")].map((group, index) => ({
    element: group,
    box: group.querySelector("col"),
    name: group.getAttribute("data-nd-column") ?? String(index),
    index,
    sortable: group.getAttribute("data-nd-sortable") === "true",
    sortAs: group.getAttribute("data-nd-sort-as") ?? "text",
    filterable: group.getAttribute("data-nd-filterable") === "true",
    resizable: group.getAttribute("data-nd-resizable") === "true",
    hideable: group.getAttribute("data-nd-hideable") === "true",
    hidden: group.getAttribute("data-nd-hidden") === "true",
    pinned: group.getAttribute("data-nd-pinned") === "true",
    low: number(group.getAttribute("data-nd-low")),
    high: number(group.getAttribute("data-nd-high")),
    toneBelow: group.getAttribute("data-nd-tone-below"),
    toneWithin: group.getAttribute("data-nd-tone-within"),
    toneAbove: group.getAttribute("data-nd-tone-above"),
    width: null,
  }));

  // A ROW DRAWS ITS OWN LEADING CELLS, AND A `<colgroup>` COUNTS POSITIONS.
  //
  // The choice control and the expand control are cells the component added,
  // and the declarations know nothing about them — so every declared width
  // lands one column to the left, and a `fit` column meant for a code squeezes
  // the one beside it into a letter per line. A caller who declares a leading
  // `TableColumn` for the control gets exactly the right count and nothing
  // happens here; a caller who did not gets the missing groups inserted, which
  // is the difference between a table that is merely undeclared and one that is
  // visibly wrong.
  // COUNTED IN COLUMNS, NOT IN CELLS. A cell with a `colspan` is one child and
  // several columns, and counting children is how a two-level heading — one
  // cell spanning two columns beside one spanning two rows — was read as a row
  // two columns short and given a blank heading it did not need, which pushed
  // every word one column right of the values it named.
  const across = (row) =>
    [...row.children].reduce((total, cell) => total + (cell.colSpan || 1), 0);

  const widest = [...table.querySelectorAll("tbody .nd-table-row")]
    .filter((row) => !row.hasAttribute("data-nd-detail-for"))
    .reduce((most, row) => Math.max(most, across(row)), 0);
  for (let missing = widest - columns.length; missing > 0; missing -= 1) {
    const group = document.createElement("colgroup");
    group.className = "nd-table-column nd-table-column-lead";
    group.append(document.createElement("col"));
    table.prepend(group);
  }

  // AND A HEADING FOR IT, or every value sits one column right of the words
  // that name it. A row draws its own choice control and its own expand
  // control; the heading row draws neither unless the caller remembered, and
  // forgetting is silent — measured on the expanding example, where BUILD sat
  // over the chevrons and RESULT over nothing at all.
  const headRow = table.querySelector("thead .nd-table-row");
  if (headRow) {
    for (let missing = widest - across(headRow); missing > 0; missing -= 1) {
      const blank = document.createElement("th");
      blank.className = "nd-table-header-cell nd-table-lead";
      // No `scope`: it names nothing, and a heading that claims a column it
      // does not describe is worse than a blank one.
      blank.setAttribute("role", "columnheader");
      headRow.prepend(blank);
    }
  }

  const state = {
    table,
    frame,
    scroll,
    status,
    summary,
    columns,
    at,
    sorted: null,
    direction: null,
    // CARRIED ON THE STATE, because every `wire*` function below already takes
    // it. A parallel argument threaded through nine call sites is nine places
    // for one of them to be forgotten.
    binding,
    signal,
  };
  tables.set(table, state);

  // THE GRID IS DERIVED. A caller cannot ask for it and cannot forget it: it is
  // true exactly when something in the table can be driven.
  const chooses = table.querySelector(".nd-table-select") !== null;
  const opens = table.querySelector("[data-nd-expandable='true']") !== null;
  const interactive =
    chooses || opens || columns.some((one) => one.sortable || one.filterable || one.resizable);
  state.interactive = interactive;
  table.toggleAttribute("data-nd-interactive", interactive);
  if (interactive) table.setAttribute("role", "grid");

  // THE ORDER THE DOCUMENT HAD, REMEMBERED BEFORE ANYTHING MOVES. Asking a row
  // for its position after a sort gets the position the sort gave it, which is
  // how "clear the sort" came to mean "leave it as it is".
  for (const [index, row] of [...table.querySelectorAll("tbody .nd-table-row")].entries()) {
    row.dataset.ndOrder = String(index);
  }

  wireColumns(state);
  wireHeadings(state);
  wireDetails(state);
  wireGroups(state);
  wireSelection(state);
  wireSearch(state, tools);
  wireCopy(state, tools);
  wireExport(state, tools);
  wireColumnsMenu(state, tools, template);
  wireMore(state, frame);
  if (interactive) wireGrid(state);

  // The stripe is painted from the start, not only after something moves:
  // a table nobody has touched is still a table with rows in it.
  // The stripe is painted from the start, not only after something moves:
  // a table nobody has touched is still a table with rows in it.
  paintZebra(state);
  paintStatus(state);
  // Once, so the empty row is hidden before a reader has searched for
  // anything — it is *nothing matched*, and there are rows.
  applyFilters(state, false);
  wireFit(state, kept);
  measure(state);
  recount(state);
  // THE DISCONNECT IS WRITTEN BESIDE THE OBSERVE, on the signal the listeners
  // take. A second registry of observers is a second list that stops agreeing
  // with the first.
  //
  // A VERDICT WRITTEN WHERE THE BOX'S SIZE IS HEARD CHANGES THAT SIZE: a `fit`
  // table stacked is taller than one drawn as a table, and its box with it. An
  // engine that sees a size change inside the delivery it was heard in, and
  // not delivered, says so on the window ("ResizeObserver loop completed with
  // undelivered notifications"), once at each turn in Chromium 150 and in
  // WebKitGTK 2.52.4 alike, and a page that counts its errors counts it. So
  // where `judge` writes, the box stops being heard for the rest of the frame
  // and is heard again from the next, which tells its size then as a new
  // observation does (`option-list.js` does the same). THAT COVERS THIS BOX
  // ALONE. The verdict resizes every box around the table as well, inside
  // this delivery, and a page's own observer on one of them is told so, at a
  // turn of the verdict, in both engines: with one on the page's body, five
  // over seven turns in Chromium 150 and seven in WebKitGTK 2.52.4, where an
  // `auto` table told none; with one on a box the page sizes around the
  // table, none in Chromium and seven in WebKitGTK. Written after the
  // delivery, a verdict would be drawn a frame late at every turn, a table
  // that does not fit scrolling sideways for that frame, so this is said
  // (AGENTS.md, Tables) rather than paid for.
  const box = scroll ?? table;
  const watch = new ResizeObserver((entries) => {
    const { fit } = state;
    const trial = fit?.trial;
    if (fit) {
      // What `judge` holds a `fit` table's least to: the box's content box,
      // less a scrollbar, as it is laid out, unrounded.
      fit.room = entries[entries.length - 1].contentBoxSize[0].inlineSize;
      fit.trial = undefined;
      // WHAT A TABLE'S OWN DRAWING TAKES FROM ITS BOX, learned as a page
      // shows it. A table taller than its stack, judged on the room its stack
      // leaves, may bring a scrollbar, the box's own under a `height` or a
      // page's: it is narrower than its least in what that leaves, it is
      // stacked, and the stack gives the room back. So a table judged here
      // is a trial; a stack judged at the delivery after, in a box narrower
      // than the trial's, is what the trial lost; and the delivery after that,
      // back in the room the trial was judged on, says the table took it, and
      // its stack is held to it (`brings`, in `judge`). A box a page
      // narrowed between is no such room, so its narrowing is not taken for
      // a scrollbar: taken so, a box narrowed from 282 to 171 the frame after
      // a table was judged held it stacked up to 115 pixels past its least.
      // NOR IS A NARROWING THE PAGE GIVES BACK, WHERE IT IS WIDER THAN
      // SCROLLBARS ARE: a box given 40 pixels over its least, 60 under and 40
      // over on three frames, as a pointer that drags a window's edge gives
      // it, was taken for one, and the table stayed stacked in it until its
      // least was measured again, in Chromium 150 with its scrollbars hidden
      // and in WebKitGTK 2.52.4 with its own overlay ones, where no scrollbar
      // takes room. So what it lost is taken only where scrollbars take room,
      // and up to two of them (`scrollbars`). A box a page narrows by no more
      // and gives back the frame after is still taken for them, and holds the
      // table stacked that far past its least until its least is measured
      // again. Each is judged here, where a write is heard again at the next
      // frame.
      if (
        trial?.lost !== undefined &&
        Math.abs(fit.room - trial.room) <= READ &&
        scrollbars(trial.lost, scroll)
      ) {
        fit.brings = Math.max(fit.brings, trial.lost);
      }
    }
    if (fit && judge(state)) {
      if (table.getAttribute("data-nd-fit") === "table") fit.trial = { room: fit.room };
      else if (trial && trial.lost === undefined && fit.room < trial.room) {
        fit.trial = { room: trial.room, lost: trial.room - fit.room };
      }
      watch.unobserve(box);
      requestAnimationFrame(() => {
        if (!signal.aborted) watch.observe(box);
      });
    }
    measure(state);
  });
  watch.observe(box);
  signal.addEventListener("abort", () => watch.disconnect());
  if (tools && tools.querySelector("details, button")) tools.hidden = false;
}

// --- Columns -----------------------------------------------------------------

/** The cells of one column, in every band, from the declarations. */
function cellsOf(state, column) {
  const wanted = [];
  for (const row of state.table.querySelectorAll(".nd-table-row")) {
    if (row.hasAttribute("data-nd-detail-for")) continue;
    const named = row.querySelector(`[data-nd-column="${CSS.escape(column.name)}"]`);
    // The declaration first, the position second — a cell that named its column
    // is a cell whose position a span may have moved.
    wanted.push(named ?? row.children[dataIndex(state, row, column.index)] ?? null);
  }
  return wanted.filter(Boolean);
}

/**
 * Where a column's cell sits in a row, counting the cells the row drew itself.
 *
 * A choice cell and an expand control are cells the component added, and the
 * declarations know nothing about them — so the offset is measured rather than
 * assumed.
 */
function dataIndex(state, row, index) {
  let offset = 0;
  for (const cell of row.children) {
    if (cell.classList.contains("nd-table-select") || cell.classList.contains("nd-table-expand")) {
      offset += 1;
      continue;
    }
    break;
  }
  return offset + index;
}

function wireColumns(state) {
  for (const column of state.columns) {
    // `fit` IS *AS NARROW AS THE CONTENT ALLOWS*, and a `<colgroup>` cannot say
    // so: `white-space` is not one of the four properties that apply to a
    // column. Measured — a `fit` column squeezed *3 Mar* and *R$ 4.900,00* onto
    // two lines each, which is narrower than the content allows and not what
    // the word means.
    if (column.element.getAttribute("data-nd-width") === "fit") {
      const heading = headingOf(state, column);
      for (const cell of [heading, ...cellsOf(state, column)]) {
        // The generated body always writes `data-nd-wrap`, so its presence
        // says nothing; only a caller asking for `truncate` is a decision this
        // must not overrule.
        if (cell && cell.getAttribute("data-nd-wrap") !== "truncate") {
          cell.setAttribute("data-nd-wrap", "nowrap");
        }
      }
    }
    if (column.hidden) paintColumn(state, column, false);
    if (column.pinned) column.element.setAttribute("data-nd-pinned", "true");
  }
  paintPins(state);
}

/** Shows or hides a column: the declaration, the heading and every cell. */
function paintColumn(state, column, shown) {
  column.hidden = !shown;
  column.element.setAttribute("data-nd-hidden", String(!shown));
  const heading = headingOf(state, column);
  if (heading) heading.hidden = !shown;
  for (const cell of cellsOf(state, column)) cell.hidden = !shown;
  paintPins(state);
}

/**
 * How far in each pinned column starts.
 *
 * Measured rather than declared, because a pinned column's width is whatever
 * its content or a reader's resize made it — and written as a custom property
 * so the stylesheet keeps every other decision about a frozen column.
 */
function paintPins(state) {
  let offset = 0;
  for (const column of state.columns) {
    if (!column.pinned || column.hidden) continue;
    const heading = headingOf(state, column);
    const width = heading?.getBoundingClientRect().width ?? 0;
    const at = `${Math.round(offset)}px`;
    for (const cell of [heading, ...cellsOf(state, column)]) {
      if (!cell) continue;
      cell.classList.add("nd-table-pinned");
      // ONLY WHEN IT MOVED. Writing the same value back is a style change the
      // `ResizeObserver` above sees, which measures, which writes — a loop that
      // costs a core and leaves the page permanently unstable. Rounded for the
      // same reason: a third of a pixel of drift is not a move.
      if (cell.style.getPropertyValue("--nd-table-pin") !== at) {
        cell.style.setProperty("--nd-table-pin", at);
      }
    }
    offset += width;
  }
  const total = `${Math.round(offset)}px`;
  if (state.table.style.getPropertyValue("--nd-table-pins") !== total) {
    state.table.style.setProperty("--nd-table-pins", total);
  }
}

function headingOf(state, column) {
  return (
    state.table.querySelector(
      `thead .nd-table-header-cell[data-nd-column="${CSS.escape(column.name)}"]`,
    ) ?? null
  );
}

// --- The heading, and everything drawn into it -------------------------------

function wireHeadings(state) {
  for (const column of state.columns) {
    const heading = headingOf(state, column);
    if (!heading) continue;
    const words = heading.querySelector("[data-nd-table-heading]");
    // The column's name, read BEFORE anything is added to the heading, so a
    // sentence about the column says what is on the screen.
    column.words = words?.textContent.trim() ?? column.name;
    const holder = heading.querySelector(".nd-table-heading");
    if (!holder) continue;

    if (column.sortable) drawSort(state, column, heading, holder, words);
    if (column.resizable) drawResize(state, column, heading, holder);
    if (heading.getAttribute("aria-sort") !== "none" && heading.getAttribute("aria-sort")) {
      state.sorted = column;
      state.direction = heading.getAttribute("aria-sort");
      state.table.setAttribute("data-nd-sorted", column.name);
    }
  }
}

function drawSort(state, column, heading, holder, words) {
  // THE ATTRIBUTE ARRIVES WITH THE CONTROL. The server writes `aria-sort` only
  // where the caller stated a direction, because a component cannot see its
  // column's declaration. Here the column is known to be sortable, so an
  // unsorted one gains its `none` at the moment it gains something to press.
  if (!heading.hasAttribute("aria-sort")) heading.setAttribute("aria-sort", "none");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "nd-table-sort";
  button.dataset.ndTableSort = column.name;
  // The words move INTO the button: a heading beside a button is two things to
  // read, and the words are what a reader presses.
  if (words) button.append(words);
  const glyph = document.createElement("span");
  glyph.className = "nd-table-sort-glyph";
  glyph.setAttribute("aria-hidden", "true");
  button.append(glyph);
  holder.prepend(button);
  button.addEventListener("click", () => sortBy(state, column), { signal: state.signal });
}

function drawResize(state, column, heading, holder) {
  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "nd-table-resize";
  handle.dataset.ndTableResize = column.name;
  const name = fill(state.at("resize-label"), { column: column.words });
  if (name) {
    handle.setAttribute("aria-label", name);
    handle.title = name;
  }
  heading.append(handle);

  const width = () =>
    column.width ?? (heading.getBoundingClientRect().width / tableWidth(state)) * 100;

  const resize = (percent) => {
    const next = Math.min(90, Math.max(4, percent));
    // ONE COLUMN'S PREFERENCE, and the rest share what is left. Under
    // automatic table layout that is all a width is, which is why nothing here
    // has to take space from a neighbour and nothing can end up narrower than
    // its own content.
    column.width = next;
    if (column.box) column.box.style.width = `${next.toFixed(3)}%`;
    paintPins(state);
    say(
      state.status,
      fill(state.at("resized-label"), {
        column: column.words,
        width: new Intl.NumberFormat(language(), { style: "percent", maximumFractionDigits: 0 }).format(
          next / 100,
        ),
      }),
    );
  };

  handle.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: -STEP, ArrowRight: STEP }[event.key];
    // ALT, not the bare arrows: the bare arrows belong to the grid, and a
    // handle that swallows them is a handle a reader cannot walk past.
    if (by === undefined || !event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    resize(width() + by * (event.shiftKey ? COARSE : 1));
  }, { signal: state.signal });

  handle.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    const from = event.clientX;
    const start = width();
    const move = (moment) => {
      const moved = ((moment.clientX - from) / tableWidth(state)) * 100;
      resize(start + (document.documentElement.dir === "rtl" ? -moved : moved));
    };
    const done = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", done);
    };
    handle.addEventListener("pointermove", move, { signal: state.signal });
    handle.addEventListener("pointerup", done, { signal: state.signal });
  });
}

function tableWidth(state) {
  return state.table.getBoundingClientRect().width || 1;
}

// --- Sorting -----------------------------------------------------------------

/** A row and the detail row that belongs to it, so a sort keeps them together. */
function groupsOf(body) {
  const groups = [];
  for (const row of body.children) {
    if (row.hasAttribute("data-nd-detail-for") && groups.length > 0) {
      groups.at(-1).push(row);
      continue;
    }
    groups.push([row]);
  }
  return groups;
}

function valueOf(state, row, column) {
  const named = row.querySelector(`[data-nd-column="${CSS.escape(column.name)}"]`);
  const cell = named ?? row.children[dataIndex(state, row, column.index)];
  if (!cell) return "";
  return cell.getAttribute("data-nd-sort-value") ?? cell.textContent.trim();
}

/** Two values, compared the way the column said to compare them. */
function comparator(column) {
  if (column.sortAs === "number") {
    return (a, b) => {
      const left = Number.parseFloat(String(a).replace(/[^\d.,-]/g, "").replace(",", "."));
      const right = Number.parseFloat(String(b).replace(/[^\d.,-]/g, "").replace(",", "."));
      if (Number.isNaN(left) && Number.isNaN(right)) return 0;
      if (Number.isNaN(left)) return 1;
      if (Number.isNaN(right)) return -1;
      return left - right;
    };
  }
  if (column.sortAs === "date") {
    return (a, b) => {
      const left = Date.parse(a);
      const right = Date.parse(b);
      if (Number.isNaN(left) && Number.isNaN(right)) return 0;
      if (Number.isNaN(left)) return 1;
      if (Number.isNaN(right)) return -1;
      return left - right;
    };
  }
  const collator = collatorFor(language());
  return (a, b) => collator.compare(a, b);
}

function sortBy(state, column) {
  const body = state.table.querySelector("tbody");
  if (!body) return;
  // THREE STATES, NOT TWO. A reader who sorted a long table by accident has no
  // other way back to the order it arrived in.
  const next =
    state.sorted !== column ? "ascending" : state.direction === "ascending" ? "descending" : null;

  // ONLY THE HEADINGS THAT CARRY ONE. `aria-sort` describes a column a reader
  // can sort by, so a heading without it is one nobody can — including every
  // `scope="row"` heading naming a record. Writing `none` over the whole head
  // put the attribute on all of them.
  for (const heading of state.table.querySelectorAll("thead .nd-table-header-cell[aria-sort]")) {
    heading.setAttribute("aria-sort", "none");
  }

  const groups = groupsOf(body);
  if (next === null) {
    // Back to the order the document had, from the position each group was
    // rendered in rather than from a copy of the rows.
    groups.sort((a, b) => order(a[0]) - order(b[0]));
    state.sorted = null;
    state.direction = null;
    state.table.removeAttribute("data-nd-sorted");
    say(state.status, fill(state.at("sort-cleared-label"), { column: column.words }));
  } else {
    const compare = comparator(column);
    const sign = next === "ascending" ? 1 : -1;
    groups.sort(
      (a, b) => sign * compare(valueOf(state, a[0], column), valueOf(state, b[0], column)),
    );
    const heading = headingOf(state, column);
    if (heading) heading.setAttribute("aria-sort", next);
    state.sorted = column;
    state.direction = next;
    state.table.setAttribute("data-nd-sorted", column.name);
    say(
      state.status,
      fill(state.at(next === "ascending" ? "sort-ascending-label" : "sort-descending-label"), {
        column: column.words,
      }),
    );
  }

  // One reattachment, not one per row: a fragment is the difference between a
  // sort a reader sees happen and a sort they see flicker.
  const fragment = document.createDocumentFragment();
  for (const group of groups) for (const row of group) fragment.append(row);
  body.append(fragment);
  paintZebra(state);
}

/** The position a row was rendered in, stamped before anything moved. */
function order(row) {
  return Number(row.dataset.ndOrder ?? 0);
}

// --- Filtering, the empty row, the totals and the count ----------------------

function applyFilters(state, announce) {
  const body = state.table.querySelector("tbody");
  if (!body) return;
  const query = state.query ?? "";
  const searched = state.columns.filter((one) => one.filterable);
  let visible = 0;
  let total = 0;

  for (const group of groupsOf(body)) {
    const row = group[0];
    if (row.getAttribute("data-nd-empty") === "true") continue;
    total += 1;
    // ANY searched column, not every one: a reader typing a client's name
    // means *show me the rows where that appears*, wherever it appears.
    const shown =
      query === "" ||
      searched.some((column) =>
        valueOf(state, row, column).toLocaleLowerCase(language()).includes(query),
      );
    for (const one of group) {
      // The detail row stays closed when its own row comes back — a filter is
      // not a reason to open something the reader had shut.
      if (one !== row && one.hidden) continue;
      one.hidden = !shown;
    }
    if (shown) visible += 1;
  }

  state.table.toggleAttribute("data-nd-filtered", query !== "");
  const empty = body.querySelector("[data-nd-empty='true']");
  if (empty) empty.hidden = visible > 0;
  paintZebra(state);
  paintStatus(state);
  recount(state);
  if (announce) {
    say(state.status, fill(state.at("filtered-label"), { count: visible, total }));
  }
}

/**
 * The tone a value earns, written onto every cell of a banded column.
 *
 * A CELL'S OWN TONE ALWAYS WINS. The server has the last word, and a rule that
 * overrode it would be one a caller could not switch off for a single row — so
 * the script marks what it wrote and only ever revises that.
 */
function paintStatus(state) {
  for (const column of state.columns) {
    if (!column.toneBelow && !column.toneWithin && !column.toneAbove) continue;
    for (const cell of cellsOf(state, column)) {
      if (cell.dataset.ndToned === undefined && cell.hasAttribute("data-nd-tone")) continue;
      const reading = number(cell.getAttribute("data-nd-sort-value") ?? cell.textContent);
      const tone =
        reading === null
          ? null
          : column.low !== null && reading < column.low
            ? column.toneBelow
            : column.high !== null && reading > column.high
              ? column.toneAbove
              : column.toneWithin;
      if (tone) {
        cell.setAttribute("data-nd-tone", tone);
        cell.dataset.ndToned = "";
      } else {
        cell.removeAttribute("data-nd-tone");
        delete cell.dataset.ndToned;
      }
    }
  }
}

/**
 * The stripe, counted over the rows a reader can see.
 *
 * `:nth-child(even)` counts rows the filter hid and the detail rows nobody
 * opened, so the stripe alternates in twos and threes the moment anything is
 * hidden. Counting here is the only way it stays a stripe.
 */
function paintZebra(state) {
  let index = 0;
  for (const row of state.table.querySelectorAll("tbody .nd-table-row")) {
    if (row.hidden || row.hasAttribute("data-nd-detail-for")) continue;
    row.setAttribute("data-nd-stripe", index % 2 === 0 ? "even" : "odd");
    index += 1;
  }
}

/** Every total in the foot, and the line that says how much is showing. */
function recount(state) {
  // A GROUP'S HEADING AND A SUMMARY ROW ARE NOT RECORDS. Counting them is how
  // a group of two rows came to report three.
  const rows = [...state.table.querySelectorAll("tbody .nd-table-row")].filter(
    (row) =>
      !row.hasAttribute("data-nd-detail-for") &&
      !row.classList.contains("nd-table-group") &&
      (row.getAttribute("data-nd-emphasis") ?? "none") === "none" &&
      row.getAttribute("data-nd-empty") !== "true",
  );
  const visible = rows.filter((row) => !row.hidden);

  for (const cell of state.table.querySelectorAll("[data-nd-aggregate]")) {
    const kind = cell.getAttribute("data-nd-aggregate");
    if (!kind || kind === "none") continue;
    const column =
      state.columns.find((one) => one.name === cell.getAttribute("data-nd-column")) ??
      // THROUGH `dataIndex`, like every other lookup in this file. Counting the
      // raw children skips the leading cells a row drew itself, so a foot cell
      // with no declared column resolved one column to the left in any table
      // with a choice control in it.
      state.columns[
        [...cell.parentElement.children].indexOf(cell) -
          (dataIndex(state, cell.parentElement, 0) - 0)
      ];
    if (!column) continue;
    // A SECTION'S OWN AGGREGATE COUNTS ITS OWN GROUP. Several `<tbody>`
    // elements are HTML's own row grouping, and a per-group figure that summed
    // the whole table would be the table's figure written once per group.
    const band =
      cell.getAttribute("data-nd-aggregate-over") === "section"
        ? visible.filter((row) => row.closest("tbody") === cell.closest("tbody"))
        : visible;
    const numbers = band.map((row) => number(valueOf(state, row, column))).filter((one) => one !== null);
    const answer = aggregate(kind, numbers);
    if (answer === null) continue;
    const value = cell.querySelector(".nd-table-value") ?? cell;
    // THE SHAPE THE SERVER RENDERED IS KEPT, AND ONLY THE NUMBER IS REPLACED.
    //
    // A currency column's total written as a bare `6.820` reads as a different
    // kind of thing from the `R$ 4.900,00` above it. The cell already carries
    // the caller's own formatting — a symbol, a suffix, a number of decimals —
    // so the run of digits is found and swapped and everything around it
    // survives. No prop for a currency, and no words invented here.
    const shape = value.dataset.ndShape ?? value.textContent;
    value.dataset.ndShape = shape;
    const found = shape.match(/\d[\d.,\s]*/);
    const digits = found?.[0].trimEnd() ?? "";
    const tail = digits.match(/([.,])(\d+)$/);
    const places = tail ? tail[2].length : 0;
    // AND ITS SEPARATORS, not the document's. A column written `R$ 4.900,00`
    // whose total came back `R$ 6,820.00` is a total in a different notation
    // from the numbers it is under — the shape is the caller's, all of it.
    const written = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    })
      .format(answer)
      .split(",")
      .join("\u0000")
      .split(".")
      .join(tail?.[1] ?? ".")
      .split("\u0000")
      .join(digits.replace(/[\d]/g, "").replace(/[\s]/g, "").replace(tail?.[1] ?? "", "") || ",");
    const next = found ? shape.replace(found[0].trimEnd(), written) : written;
    // A `fit` TABLE'S TOTAL IS WRITTEN ONLY WHERE IT READS OTHERWISE. Its
    // contents are watched (`wireFit`), and a total written again as it was is
    // a change to them there: enhancement counts the foot twice, so a table with
    // a total was laid out at its least on every draw, unchanged or not. Every
    // other table's is written each time, as 0.4.2 wrote it.
    const same = value.childNodes.length === 1 && value.firstChild.nodeType === Node.TEXT_NODE && value.firstChild.data === next;
    if (state.fit === undefined || !same) value.textContent = next;
  }

  if (!state.summary) return;
  const sentence = state.at("summary-label");
  const hidden = visible.length === rows.length;
  state.summary.hidden = hidden || !sentence;
  if (!hidden && sentence) {
    state.summary.textContent = fill(sentence, { visible: visible.length, total: rows.length });
  }
}

function aggregate(kind, numbers) {
  if (kind === "count") return numbers.length;
  // A SUM OF NOTHING IS ZERO, and saying so matters more than it sounds: a
  // filter that leaves no rows used to leave the previous total standing under
  // an empty table, which is the exact failure `aggregate` exists to prevent.
  // A minimum of nothing is not a number, so those keep the cell as it was.
  if (kind === "sum") return numbers.reduce((total, one) => total + one, 0);
  if (numbers.length === 0) return null;
  if (kind === "average") return numbers.reduce((total, one) => total + one, 0) / numbers.length;
  if (kind === "min") return Math.min(...numbers);
  if (kind === "max") return Math.max(...numbers);
  return null;
}

// --- The detail row ----------------------------------------------------------

function wireDetails(state) {
  for (const detail of state.table.querySelectorAll("[data-nd-detail-for]")) detail.hidden = true;
  state.table.addEventListener("click", (event) => {
    const button = event.target.closest?.(".nd-table-expand-button");
    if (!button) return;
    const detail = document.getElementById(button.getAttribute("aria-controls") ?? "");
    if (!detail) return;
    const open = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(open));
    detail.hidden = !open;
    paintZebra(state);
  }, { signal: state.signal });
  for (const button of state.table.querySelectorAll(".nd-table-expand-button")) {
    button.setAttribute("aria-expanded", "false");
  }
}

// --- The search ------------------------------------------------------------

/**
 * One box, behind a magnifying glass, over every searched column.
 *
 * The version before this drew a box into every filterable heading: a heading
 * row twice as tall, and a row of controls a reader had to visit one at a time
 * to narrow a table by two things at once.
 *
 * AND ONE BOX RATHER THAN TWO. The glass and the field used to be siblings and
 * this function hid one of them, which is why an open search was two borders,
 * two radii and two magnifiers with a gap down the middle. The field is the box
 * now and the glass is the control at its leading edge, so opening changes what
 * is INSIDE the box and never how many boxes there are.
 */
function wireSearch(state, tools) {
  const holder = tools?.querySelector("[data-nd-table-search]");
  const open = holder?.querySelector(".nd-table-search-open");
  const field = holder?.querySelector(".nd-table-search-field");
  const box = holder?.querySelector("[data-nd-table-search-input]");
  const clear = holder?.querySelector("[data-nd-table-search-clear]");
  if (!holder || !open || !field || !box) return;
  // Asked for and refused: a search over no column narrows nothing.
  if (!state.columns.some((column) => column.filterable)) {
    holder.remove();
    return;
  }

  // A CONTROL THAT EMPTIES AN EMPTY BOX DOES NOTHING, and a reader learns to
  // distrust the row it is in. `Search`'s own rule, reached the other way: it
  // marks the root and the stylesheet hides the control, and this hides the
  // control. One fact in one place either way, and here the control already
  // ships `hidden`, so the script has nothing to add but the change.
  const mark = () => {
    if (clear) clear.hidden = box.value.length === 0;
  };

  /** Takes what is in the box now, with no pause. */
  const take = () => {
    state.query = box.value.trim().toLocaleLowerCase(language());
    applyFilters(state, true);
  };

  const show = (wanted) => {
    box.hidden = !wanted;
    open.setAttribute("aria-expanded", String(wanted));
    holder.toggleAttribute("data-nd-open", wanted);
    if (wanted) box.focus();
    mark();
  };

  const shut = () => {
    // Closing clears: a glass that hides a box still narrowing the table is a
    // table missing rows for a reason nothing on the screen gives.
    box.value = "";
    take();
    show(false);
  };

  open.addEventListener("click", () => {
    if (box.hidden) show(true);
    else shut();
  }, { signal: state.signal });

  // A POINTER'S WAY TO EMPTY THE BOX. Escape is the keyboard's, and it was the
  // only one: `type="search"` draws a clear control in Blink and none in
  // Gecko, so half the readers had one and it was the engine's rather than
  // ours. Emptying leaves the box open and focused, because a reader emptying
  // a search is usually about to type another one.
  clear?.addEventListener("click", () => {
    box.value = "";
    take();
    mark();
    box.focus();
  }, { signal: state.signal });

  let pending = null;
  box.addEventListener("input", () => {
    // The clear control follows the keystroke and the filter follows the
    // pause. Waiting the pause out to draw it means a control that appears
    // a beat after the letter that made it necessary.
    mark();
    clearTimeout(pending);
    // One sentence per pause, not one per keystroke: a live region that speaks
    // through typing is a live region a reader turns off.
    pending = setTimeout(take, SETTLE);
  }, { signal: state.signal });

  box.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    clearTimeout(pending);
    shut();
    open.focus();
  }, { signal: state.signal });

  // The pause the filter waits out, dropped with the box that armed it.
  state.signal.addEventListener("abort", () => clearTimeout(pending));
}

// --- Groups that fold -------------------------------------------------------

/**
 * A `<tbody>` that folds behind its own heading row.
 *
 * SEVERAL AT ONCE, AND NONE OF THEM AN ACCORDION. Closing one is never opening
 * another: a reader comparing two groups should not have to keep re-opening the
 * first.
 */
function wireGroups(state) {
  for (const band of state.table.querySelectorAll("tbody[data-nd-collapsible='true']")) {
    const heading = band.querySelector(".nd-table-group-cell");
    const label = heading?.querySelector(".nd-table-group-label");
    if (!heading || !label) continue;
    const rows = [...band.children].filter((row) => !row.classList.contains("nd-table-group"));

    // The words move INTO a real button — a `<th>` with a handler is not
    // focusable, announces nothing actionable and answers no key.
    // ACROSS THE WHOLE TABLE. A lone cell in a row takes one column, not the
    // width — measured: the group's name sat in the first column with the rest
    // of the row blank beside it.
    const wide = Math.max(
      1,
      ...[...state.table.querySelectorAll("tbody .nd-table-row")]
        .filter((row) => !row.classList.contains("nd-table-group"))
        .map((row) => row.children.length),
    );
    heading.colSpan = wide;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "nd-table-group-button";
    button.setAttribute("aria-expanded", "true");
    if (band.id) button.setAttribute("aria-controls", band.id);
    button.append(label);
    const glyph = document.createElement("span");
    glyph.className = "nd-table-group-glyph";
    glyph.setAttribute("aria-hidden", "true");
    button.append(glyph);
    heading.prepend(button);

    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      for (const row of rows) row.hidden = !open;
      paintZebra(state);
      recount(state);
    }, { signal: state.signal });
  }
}

// --- Selection ---------------------------------------------------------------

function boxesOf(table) {
  return [...table.querySelectorAll("tbody .nd-table-select input")];
}

function wireSelection(state) {
  const all = state.table.querySelector(".nd-table-select-all input");
  // READ AT THE MOMENT, NOT AT WIRING. Rows arrive from `more_src` after this
  // runs, and a select-all holding a stale list is a control that stops
  // covering the table it belongs to.
  const boxes = boxesOf(state.table);
  if (boxes.length === 0 && !all) return;
  let anchor = null;

  // A CHANGE, NOT AN ARRIVAL. `paint` ends by saying how many rows are chosen,
  // and it runs once at wiring time to draw what the markup already says — so
  // a table with a pre-selected row announced "1 person chosen." to a reader
  // who had done nothing. The contract says the label is what is announced
  // when the chosen rows CHANGE, and the first pass changes nothing.
  const paint = (announce = true) => {
    for (const box of boxes) {
      const row = box.closest(".nd-table-row");
      if (row) row.setAttribute("data-nd-selected", String(box.checked));
    }
    if (all) {
      const chosen = boxes.filter((box) => box.checked).length;
      // The third state the platform has and nothing hand-built remembers.
      all.indeterminate = chosen > 0 && chosen < boxes.length;
      all.checked = chosen === boxes.length && chosen > 0;
    }
    if (!announce) return;
    say(state.status, plural(state.at("selected-label"), boxes.filter((box) => box.checked).length));
  };
  state.paintSelection = paint;

  all?.addEventListener("change", () => {
    for (const box of boxes) {
      if (box.disabled) continue;
      box.checked = all.checked;
    }
    paint();
  }, { signal: state.signal });

  for (const box of boxes) {
    box.addEventListener("click", (event) => {
      // SHIFT EXTENDS. Every table of records a reader has ever used does this,
      // and a table that does not makes them click forty times.
      if (event.shiftKey && anchor !== null) {
        const from = boxes.indexOf(anchor);
        const to = boxes.indexOf(box);
        for (let index = Math.min(from, to); index <= Math.max(from, to); index += 1) {
          if (!boxes[index].disabled) boxes[index].checked = box.checked;
        }
      }
      anchor = box;
      paint();
    }, { signal: state.signal });
    box.addEventListener("change", () => paint(), { signal: state.signal });
  }

  // The select-all box submits nothing: it is a control over the others, and a
  // form that posted it would post a row that does not exist.
  all?.removeAttribute("name");
  // Draws what the markup already says, and says nothing about it.
  paint(false);
}

// --- Copying -----------------------------------------------------------------

/**
 * What is showing, as rows of strings: one reading, four destinations.
 *
 * The chosen rows when there are any, the visible ones when there are not; the
 * columns a reader left visible; the group heading rows and the detail rows
 * left out, because neither is a record.
 */
function table(state) {
  const wanted = [...state.table.querySelectorAll("tbody .nd-table-row")].filter(
    (row) =>
      !row.hidden &&
      !row.classList.contains("nd-table-group") &&
      !row.hasAttribute("data-nd-detail-for") &&
      row.getAttribute("data-nd-empty") !== "true",
  );
  const chosen = wanted.filter((row) => row.getAttribute("data-nd-selected") === "true");
  const rows = chosen.length > 0 ? chosen : wanted;
  const shown = state.columns.filter((column) => !column.hidden);
  state.keys = shown.map((column) => column.name);
  return {
    columns: shown.map((column) => column.words ?? column.name),
    rows: rows.map((row) => shown.map((column) => valueOf(state, row, column).replace(/\s+/g, " "))),
    count: rows.length,
  };
}

/** The same, tab-separated — which is what a spreadsheet pastes as cells. */
function asText(state) {
  const { columns, rows, count } = table(state);
  return { text: [columns.join("\t"), ...rows.map((row) => row.join("\t"))].join("\n"), count };
}

function wireCopy(state, tools) {
  const button = tools?.querySelector(".nd-table-copy");
  if (!button || state.at("copy") !== "true") return;
  button.hidden = false;
  button.addEventListener("click", () => copy(state), { signal: state.signal });
  state.copy = () => copy(state);
}

function copy(state) {
  const { text, count } = asText(state);
  // WRITTEN, NEVER READ — and a failure says nothing rather than claiming a
  // copy that did not happen. `CodeBlock` set that rule.
  navigator.clipboard
    ?.writeText(text)
    .then(() => say(state.status, plural(state.at("copied-label"), count)))
    .catch(() => {});
}

// --- The columns menu --------------------------------------------------------

/**
 * A file, saved, which is the first download this repository has ever written.
 *
 * The same rule the clipboard keeps: a failure says nothing rather than
 * claiming a file that was never written. The object URL is revoked on the next
 * task, because a page that leaks one per export leaks one per export.
 */
function save(name, kind, text) {
  try {
    const blob = new Blob([text], { type: `${kind};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  } catch {
    return false;
  }
}

/** A field, quoted the way a spreadsheet expects one. */
function csvField(value) {
  return /["\n,]/.test(value) ? `"${value.split('"').join('""')}"` : value;
}

/** What is showing, as the four shapes a reader can take away. */
function wireExport(state, tools) {
  const menu = tools?.querySelector("[data-nd-table-export]");
  if (!menu) return;
  for (const item of menu.querySelectorAll("[data-nd-table-export-as]")) {
    item.addEventListener("click", () => {
      const as = item.getAttribute("data-nd-table-export-as");
      menu.removeAttribute("open");
      if (as === "print") {
        print();
        return;
      }
      if (as === "clipboard") {
        copy(state);
        return;
      }
      const { rows, columns, count } = table(state);
      const file = `${state.at("table") ?? "table"}.${as}`;
      const written =
        as === "csv"
          ? save(
              file,
              "text/csv",
              [columns.map(csvField).join(","), ...rows.map((row) => row.map(csvField).join(","))].join("\r\n"),
            )
          : save(
              file,
              "application/json",
              JSON.stringify(
                rows.map((row) => Object.fromEntries(row.map((value, at) => [state.keys[at], value]))),
                null,
                2,
              ),
            );
      // Nothing at all when it failed, which is the clipboard's rule.
      if (written) say(state.status, plural(state.at("exported-label"), count));
    }, { signal: state.signal });
  }
}

function wireColumnsMenu(state, tools, template) {
  const menu = tools?.querySelector("[data-nd-table-columns]");
  const list = menu?.querySelector("[data-nd-table-columns-list]");
  if (!menu || !list || !template) return;
  const hideable = state.columns.filter((column) => column.hideable);
  if (hideable.length === 0) {
    // Asked for and refused: a menu of nothing is a control that does nothing.
    menu.remove();
    return;
  }
  for (const column of hideable) {
    const row = template.content.firstElementChild.cloneNode(true);
    const box = row.querySelector("[data-nd-table-column-toggle]");
    const name = row.querySelector("[data-nd-table-column-name]");
    box.checked = !column.hidden;
    box.value = column.name;
    if (name) name.textContent = column.words ?? column.name;
    box.addEventListener("change", () => {
      paintColumn(state, column, box.checked);
      recount(state);
      say(
        state.status,
        fill(state.at(box.checked ? "column-shown-label" : "column-hidden-label"), {
          column: column.words ?? column.name,
        }),
      );
    }, { signal: state.signal });
    list.append(row);
  }
}

// --- More rows -------------------------------------------------------------

/**
 * The next rows, fetched as markup rather than as data.
 *
 * `<tr>` MARKUP, NOT JSON. Every component in this family renders its own row,
 * and a schema invented here would be a second description of a table the
 * server already knows how to draw — one that would go stale the first time a
 * cell gained a `Tag`.
 *
 * The button is real and is always there. The observer presses it when it
 * arrives on screen, which is the convenience; without the button a keyboard
 * never reaches the end of the table and the page's footer runs away.
 */
function wireMore(state, frame) {
  const holder = frame?.querySelector("[data-nd-table-more]");
  const button = holder?.querySelector("button");
  const body = state.table.querySelector("tbody:last-of-type");
  if (!holder || !button || !body) return;
  let next = state.at("more-src");
  if (!next) {
    holder.remove();
    return;
  }
  holder.hidden = false;
  let fetching = false;

  async function more() {
    if (fetching || !next) return;
    fetching = true;
    button.disabled = true;
    try {
      // Against `import.meta.url` rather than the page: `dist/` is where this
      // file lives and a consumer may have put the whole directory anywhere.
      const response = await fetch(new URL(next, document.baseURI));
      if (!response.ok) throw new Error(String(response.status));
      const markup = await response.text();
      // Parsed inside a `<template>`, because a `<tr>` handed to `innerHTML` on
      // anything that is not a table is a start tag the parser throws away.
      // Named `parsed`, not `holder`: shadowing the container this function
      // hides at the end is how a table that ran out of rows kept its button.
      const parsed = document.createElement("template");
      parsed.innerHTML = `<table><tbody>${markup}</tbody></table>`;
      const rows = [...(parsed.content.querySelector("tbody")?.children ?? [])];
      // The response says where the rows after these are; no attribute means
      // there are no more, which is how the button knows to go.
      next = rows[0]?.getAttribute("data-nd-more-src") ?? null;
      for (const row of rows) row.removeAttribute("data-nd-more-src");
      const arriving = document.createDocumentFragment();
      for (const [index, row] of rows.entries()) {
        row.dataset.ndOrder = String(body.children.length + index);
        arriving.append(row);
      }
      const added = rows.length;
      body.append(arriving);
      applyFilters(state, false);
      paintZebra(state);
      paintStatus(state);
      recount(state);
      const total = state.at("total") ?? String(body.children.length);
      say(state.status, fill(state.at("more-status-label"), { count: added, total }));
    } catch {
      // A fetch that failed says nothing rather than claiming rows that never
      // arrived — the same rule the clipboard keeps.
    } finally {
      fetching = false;
      button.disabled = false;
      if (!next) holder.hidden = true;
    }
  }

  button.addEventListener("click", more, { signal: state.signal });
  // AND THIS ONE FETCHES. An observer left running on a detached holder asks a
  // server for rows nobody will ever see, once per intersection, for as long as
  // the tab is open.
  const watch = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) more();
  });
  watch.observe(holder);
  state.signal.addEventListener("abort", () => watch.disconnect());
}

// --- The grid ----------------------------------------------------------------

/** Every cell a reader can walk, row by row, skipping what is hidden. */
/** The control that chooses the row a cell is in, if the row has one. */
function chooserIn(cell) {
  return cell.closest(".nd-table-row")?.querySelector(".nd-table-select input") ?? null;
}

function gridOf(table) {
  return [...table.querySelectorAll(".nd-table-row")]
    .filter((row) => !row.hidden)
    .map((row) => [...row.children].filter((cell) => !cell.hidden));
}

/// Everything inside a cell that a browser would stop on by itself.
const CELL_WIDGET = "button, a[href], input, select, textarea, summary, [tabindex]";

/** The widgets a reader can operate in this cell, in the order they are drawn. */
function widgetsIn(cell) {
  return [...cell.querySelectorAll(CELL_WIDGET)].filter(
    (widget) => !widget.disabled && widget.getAttribute("aria-hidden") !== "true",
  );
}

function wireGrid(state) {
  const { table } = state;

  // ONE TAB STOP MEANS ONE, so the widgets inside cells lose theirs.
  //
  // A grid promises a reader that Tab skips it in a press and the arrows walk
  // it. A row-select box and an expand control are focusable on their own, so
  // before this a hundred-row table was two hundred and one stops — the
  // promise the `role` makes and the keyboard did not keep. They are reached
  // now by entering the cell: Enter, or F2 where Enter already means choose.
  //
  // The old value is kept rather than assumed: a cell may hold something that
  // deliberately sat at `-1` already, and releasing has to put back what was
  // there rather than what is usual.
  const quiet = () => {
    for (const cell of table.querySelectorAll("td, th")) {
      if (cell.closest(".nd-table") !== table) continue;
      for (const widget of widgetsIn(cell)) {
        if (widget.hasAttribute("data-nd-grid-tabindex")) continue;
        widget.setAttribute("data-nd-grid-tabindex", widget.getAttribute("tabindex") ?? "");
        widget.setAttribute("tabindex", "-1");
      }
    }
  };
  const place = (cell) => {
    for (const other of table.querySelectorAll("[tabindex='0']")) {
      if (other.closest(".nd-table") === table && other.matches("td, th")) {
        other.setAttribute("tabindex", "-1");
      }
    }
    cell.setAttribute("tabindex", "0");
  };

  const paint = () => {
    const cells = gridOf(table);
    for (const row of cells) for (const cell of row) cell.setAttribute("tabindex", "-1");
    // ONE TAB STOP. A grid of four hundred cells is one press to skip, not
    // four hundred — and the stop is wherever the reader last was.
    const first = cells.find((row) => row.length > 0)?.[0];
    if (first) first.setAttribute("tabindex", "0");
    // Rows arrive later — a filter clears, a row expands — and a widget that
    // appeared after this ran would be a stop nobody asked for.
    quiet();
  };
  paint();

  table.addEventListener("focusin", (event) => {
    const cell = event.target.closest?.("td, th");
    if (cell && cell.closest(".nd-table") === table) place(cell);
    quiet();
  }, { signal: state.signal });

  table.addEventListener("keydown", (event) => {
    if (event.key === "c" && (event.metaKey || event.ctrlKey) && state.copy) {
      // Only when nothing is selected in the document: a reader who highlighted
      // one number wants that number, not the whole table.
      if ((getSelection()?.toString() ?? "") === "") {
        event.preventDefault();
        state.copy();
      }
      return;
    }
    if (event.key === "a" && (event.metaKey || event.ctrlKey)) {
      const all = table.querySelector(".nd-table-select-all input");
      if (all) {
        event.preventDefault();
        all.checked = true;
        all.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return;
    }
    const cell = event.target.closest?.("td, th");
    if (!cell || cell.closest(".nd-table") !== table) return;
    if (event.altKey) return;

    // INSIDE A CELL, THE WIDGET OWNS THE KEYS.
    //
    // A reader who entered a cell is typing in a field or walking a menu, and
    // a grid that answered their arrows would be steering the table from under
    // them. Escape is the way out and puts the focus back on the cell it came
    // from, which is what makes entering safe to try.
    const inside = event.target !== cell;
    if (inside) {
      if (event.key === "Escape") {
        event.preventDefault();
        place(cell);
        cell.focus();
      }
      return;
    }

    // ENTER AS WELL AS SPACE. The contract has always named both, and only
    // Space was read — so a reader who pressed the key the rest of the page
    // answers got nothing, on the one control where choosing is the point.
    if ((event.key === " " || event.key === "Enter") && event.target === cell) {
      const box = chooserIn(cell);
      if (box && !box.disabled) {
        event.preventDefault();
        box.checked = !box.checked;
        box.dispatchEvent(new Event("change", { bubbles: true }));
        return;
      }
    }

    // AND THIS IS THE WAY IN. `F2` always, `Enter` when the cell has no chooser
    // — the branch above answers Enter there, and a key that did two things
    // depending on the column would be a key a reader cannot learn.
    if (event.key === "F2" || event.key === "Enter") {
      const [first] = widgetsIn(cell);
      if (first) {
        event.preventDefault();
        first.focus();
        return;
      }
    }

    const cells = gridOf(table);
    const row = cells.findIndex((one) => one.includes(cell));
    if (row < 0) return;
    const column = cells[row].indexOf(cell);
    const rows = cells.length;
    const screen = Math.max(1, Math.floor((state.scroll?.clientHeight ?? 400) / (cell.getBoundingClientRect().height || 40)));

    const step = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      PageUp: [-screen, 0],
      PageDown: [screen, 0],
    }[event.key];

    let wanted = null;
    if (step) {
      const nextRow = Math.min(rows - 1, Math.max(0, row + step[0]));
      const nextColumn = Math.min(cells[nextRow].length - 1, Math.max(0, column + step[1]));
      wanted = cells[nextRow][nextColumn];
    } else if (event.key === "Home") {
      wanted = event.ctrlKey || event.metaKey ? cells[0][0] : cells[row][0];
    } else if (event.key === "End") {
      wanted = (event.ctrlKey || event.metaKey ? cells.at(-1) : cells[row]).at(-1);
    }
    if (!wanted) return;
    // SHIFT EXTENDS, AND IT NEVER DID. `shiftKey` was read in the resize handle
    // and in a pointer click and nowhere else, so the one row of the contract
    // about choosing several rows from the keyboard reached no code at all.
    // Only up and down extend: a sideways move stays in the row it is in.
    if (step && step[0] !== 0 && event.shiftKey) {
      for (const box of [chooserIn(cell), chooserIn(wanted)]) {
        // A CHECKBOX ONLY. `select: one` draws a radio, and a range of radios
        // is a contradiction rather than a selection.
        if (!box || box.type !== "checkbox" || box.disabled || box.checked) continue;
        box.checked = true;
        box.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    event.preventDefault();
    place(wanted);
    wanted.focus();
  }, { signal: state.signal });
}

// --- Measurement -------------------------------------------------------------

/**
 * Whether the box scrolls, and therefore whether it is a way in for a keyboard.
 *
 * SUBTRACTION ONLY. The tab stop and the region role are rendered, and this
 * takes them away from a table that fits — an enhancement may remove a way in
 * and must never be the thing that adds one.
 */
function measure(state) {
  const { scroll, table } = state;
  if (!scroll) return;
  // The same measurement twice is not a change, and acting on it is what makes
  // an observer that watches what it writes never settle.
  //
  // A TABLE THAT DOES NOT ASK FOR `fit` IS MEASURED ON ITS WIDTHS ALONE, as
  // 0.4.2 measured it. Keyed on its heights as well, a box that grew taller
  // or shorter at the same width painted its pinned columns again, where 0.4.2
  // left them: a page that turned its tables `compact` had its second pinned
  // column start at 103 pixels in place of 0.4.2's 111. `fit`'s box is a stop
  // while it scrolls down as well, so only `fit` hears its heights.
  const seen =
    state.fit === undefined
      ? `${scroll.scrollWidth}x${scroll.clientWidth}`
      : `${scroll.scrollWidth}x${scroll.clientWidth}x${scroll.scrollHeight}x${scroll.clientHeight}`;
  if (state.measured === seen) return;
  state.measured = seen;
  const wide = scroll.scrollWidth > scroll.clientWidth + 1;
  // A `fit` box that scrolls down, under a `height`, is a way in as well: it
  // is a stop while it scrolls either way, and only then.
  const scrolls = wide || (state.fit !== undefined && scroll.scrollHeight > scroll.clientHeight + 1);
  table.toggleAttribute("data-nd-scrollable", wide);
  if (scrolls) {
    scroll.setAttribute("role", "region");
    scroll.setAttribute("tabindex", "0");
  } else {
    scroll.removeAttribute("role");
    scroll.removeAttribute("tabindex");
  }
  paintPins(state);
}

// --- Fit ---------------------------------------------------------------------

/**
 * `fit`: a table while its columns, at their least, fit the box, and stacked
 * while they do not.
 *
 * THE LEAST IS MEASURED ONCE AND THE BOX AS OFTEN AS IT MOVES. The table at
 * its least is laid out by `gauge`, which is the work, and only when what sets
 * it changes: its rows, cells, words and what hides them, the faces they are
 * drawn in, the zoom its page says (`wireZoom`), and the font they inherit and
 * the zoom they are drawn at, compared where the box is heard (in `judge`).
 * The box's width comes with each resize, so a drawer that animates or a
 * sidebar that opens costs a comparison per frame and a write when the answer
 * changes. Nothing here walks the document, and a table drawn again as it was
 * takes what it measured (`gauged`).
 *
 * WHAT DOES NOT MOVE IT: a column a reader resizes, whose width is a
 * preference the table lays out between its least and its most, and an
 * attribute of the table's own a page changes while it is enhanced. A table
 * that changes its layout is drawn again. Nor a class, a style or another
 * attribute a page changes inside it while it is enhanced, which nothing
 * here hears: a page makes such a change while the table is released, where
 * it is no longer the copy its least was kept with.
 */
function wireFit(state, kept) {
  const { table, scroll, signal } = state;
  if (!scroll || table.getAttribute("data-nd-layout") !== "fit") return;
  state.fit = kept ?? { least: null, brings: 0 };
  // A TABLE DRAWN AGAIN AS IT WAS KEEPS ITS VERDICT AS WELL, and is judged
  // where its box first tells its width, before the frame is drawn, unrounded
  // and in what it was measured in. Judged here, on the box's `clientWidth`,
  // which is rounded, a box within half a pixel of its least was judged the
  // other way and back on every draw, a stacked layout each time, in Chromium
  // 150 and WebKitGTK 2.52.4 alike.
  if (!kept) judge(state);
  const again = () => {
    judge(state, true);
    measure(state);
  };
  // WHAT IS IN IT. Rows that come, go or move, words that change, and what a
  // filter or a hidden column hides. Not `class` or `style`, which the pins
  // write on every resize, and not what this file writes on the table itself.
  //
  // AND WHAT A FOLD IN A CELL SHOWS: a `Disclosure` is `<details>`, which a
  // reader opens and closes, and its `open` is all that changes. Not heard, a
  // table judged a table scrolled sideways once a fold holding a fragment of
  // code was opened, and one drawn with it open stayed stacked once it was
  // closed, in WebKitGTK 2.52.4 and Chromium 150 alike; and drawn again, it
  // kept that least, as its copy had the fold as it was.
  //
  // WHAT IT DOES NOT HEAR, a class, a style or another attribute a page
  // changes inside it, is measured where the page makes the change while the
  // table is released: the table is not its copy then (`keptLeast`).
  const watch = new MutationObserver(again);
  watch.observe(table, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["hidden", "open", "colspan", "data-nd-wrap", "data-nd-density", "data-nd-rules"],
  });
  signal.addEventListener("abort", () => watch.disconnect());
  wireZoom(state, again);
  // AND THE FACES IT IS DRAWN IN, which a late font widens or narrows without
  // the box moving. Measured once the document's faces are ready: as a face
  // starts loading, the set's `ready` is a promise that waits for it, in
  // Chromium 150 and in WebKitGTK 2.52.4 alike. NOT ON `loadingdone`, which
  // WebKitGTK 2.52.4 never fires, for a `FontFace` loaded by a script or for
  // a face a stylesheet names: it fires `loading` alone, and a table that
  // waited for the other kept the least it measured in the face before, 544
  // pixels where the face that came made it 593, and scrolled sideways in a
  // box of 549.
  const fonts = document.fonts;
  if (!fonts) return;
  let waiting = false;
  const settle = () => {
    if (waiting) return;
    waiting = true;
    fonts.ready.then(() => {
      waiting = false;
      if (!signal.aborted) again();
    });
  };
  if (fonts.status === "loading") settle();
  fonts.addEventListener("loading", settle, { signal });
}

/**
 * AND THE ZOOM IT IS DRAWN AT, where an engine lays its words out at it.
 * WebKitGTK does: the docs example's least was 544 pixels at a zoom of 1, 555
 * at 0.75 and 541 at 1.75 in WebKitGTK 2.52.4, where Chromium 150's is 544 at
 * every scale, so a page zoomed again with a table near its least scrolled it
 * sideways or stacked one that fit. There a zoom is a `devicePixelRatio` of
 * its own and a `resize` of the window, read by hand, and its `resolution`
 * media query does not move with it, so a window's `resize` that finds another
 * ratio than the least was measured at measures it again. A `resize` at the
 * same ratio is a comparison.
 *
 * AND THE ZOOM ITS PAGE SAYS, on its root, which sizes the glyphs it holds
 * (`fontOf`). Saying it resizes no box and changes nothing in the table, and
 * a page that knows its zoom from its host says it after the engine's own
 * `resize`: Noctua Central a round trip of its web process later. So the
 * least measured at that `resize` stayed, and a table of `Tag`s with a check
 * stayed a table in boxes up to six pixels narrower than its least at 1.75
 * and scrolled sideways, in WebKitGTK 2.52.4 and Chromium 150 alike. The
 * root's attribute and its `style`, which carries the zoom, are heard, and a
 * change to either is a comparison, so a page that writes other properties
 * on its root lays nothing out. Said on another element around the table, a
 * change is compared where its box is next heard or it is drawn again.
 */
function wireZoom(state, again) {
  const { table, fit, signal } = state;
  addEventListener(
    "resize",
    () => {
      if (fit.least !== null && fit.ratio !== devicePixelRatio) again();
    },
    { signal },
  );
  const said = new MutationObserver(() => {
    if (fit.least !== null && fit.font !== fontOf(table)) again();
  });
  said.observe(document.documentElement, { attributes: true, attributeFilter: ["data-nd-page-zoom", "style"] });
  signal.addEventListener("abort", () => said.disconnect());
}

/**
 * The table's width at its least, as it is drawn as a table: its longest words
 * whole, its headings wrapped at theirs. Null while it is not drawn at all,
 * so a table in a closed panel is measured when it opens.
 */
function gauge(state) {
  const { table, fit } = state;
  // What its drawing brings is learned again with it: what moves its least
  // moves its heights, and what it brought before may be nothing now, or a
  // scrollbar its stack brings as well, which its room already leaves out.
  fit.brings = 0;
  fit.trial = undefined;
  if (!table.isConnected || table.getClientRects().length === 0) {
    fit.least = null;
    return;
  }
  const judged = table.getAttribute("data-nd-fit");
  const styled = table.hasAttribute("style");
  const before = table.style.getPropertyValue("inline-size");
  const priority = table.style.getPropertyPriority("inline-size");
  table.setAttribute("data-nd-fit", "table");
  table.style.setProperty("inline-size", "min-content", "important");
  // In layout pixels, as the box's observer tells its width, so a zoom or a
  // `scale()` around the table moves neither, and unrounded (`judge` says why).
  fit.least = Number.parseFloat(getComputedStyle(table).inlineSize);
  // And the zoom it was laid out at, read from the same layout.
  fit.zoom = table.getBoundingClientRect().width / fit.least;
  if (before) table.style.setProperty("inline-size", before, priority);
  else table.style.removeProperty("inline-size");
  if (!styled) table.removeAttribute("style");
  if (judged === null) table.removeAttribute("data-nd-fit");
  else table.setAttribute("data-nd-fit", judged);
  // And what it was measured in, which a table drawn again is compared with.
  fit.faces = faces();
  fit.font = fontOf(table);
  fit.ratio = devicePixelRatio;
}

/**
 * How much wider than its box a table may be and still be judged to fit it:
 * what its least is read to. Chromium 150 writes a computed length to six
 * figures, within a two-hundredth of a pixel of its layout under 10000.
 */
const READ = 0.005;

/**
 * A table while it fits the box, stacked while it does not, its least measured
 * first where `again` says what sets it changed. Says whether it wrote.
 */
function judge(state, again = false) {
  const { table, scroll, fit } = state;
  // AND THE FONT IT INHERITS, which a page's root text size, a media query of
  // the page's that steps it, or a reader's own text size changes with no face
  // loading and nothing inside the table changing. Such a change resizes the
  // box, whose observer calls this, so it is compared here, a style read that
  // lays nothing out, and the least laid out again only where it differs. Not
  // compared, a table whose least grew from 544 pixels to 680 with its root's
  // text stayed a table in a box of 600 and scrolled sideways, in Chromium 150
  // and in WebKitGTK 2.52.4 alike, and widening the box did not repair it. The
  // zoom its page says is read with it (`fontOf`), and heard on the root as
  // well, where saying it resizes no box (`wireZoom`).
  //
  // AND THE ZOOM IT IS DRAWN AT, which a CSS `zoom` on an element around it
  // changes with no font, no ratio and nothing inside it changing. WebKitGTK
  // lays words out at that zoom as at a page's: under a `zoom` of 0.8 on the
  // page's body the docs example's least went from 544 pixels to 586 in
  // 2.52.4, where Chromium 150's moved 0.2, and not compared, the table stayed
  // a table in a box of 560 and scrolled 25 pixels sideways. Such a zoom
  // resizes a box as tall as the table, by a fraction of a pixel in Chromium,
  // and its observer calls this, so it is compared here as well, read from
  // the layout the observer was told from (`zoomOf`). One that resizes no box,
  // a box of a fixed width and height, is compared the next time the box is
  // heard or the table is drawn again.
  if (
    again ||
    fit.least === null ||
    fit.font !== fontOf(table) ||
    Math.abs(zoomOf(table) / fit.zoom - 1) > ZOOMED
  ) {
    gauge(state);
  }
  if (fit.least === null) return false;
  // UNROUNDED, BOTH OF THEM. Compared as whole pixels, the table's
  // `offsetWidth` against the box's `clientWidth`, a least of 609.15 pixels
  // was judged to fit a box of 608.6, both 609, in WebKitGTK 2.52.4 at a zoom
  // of 1.75, and the box scrolled a device pixel sideways with no tab stop.
  // The box is the one its observer last told; at a first enhancement, before
  // it has told one, its `clientWidth`, and it tells one before the frame is
  // drawn (a table drawn again as it was waits for that one, `wireFit`).
  // WebKitGTK at a zoom tells it up to a sixty-fourth of a pixel under its
  // layout, so there a box that close over the least may stack, and scroll
  // nothing.
  //
  // A SCROLLBAR THE STACK BRINGS IS NOT ROOM. Where scrollbars take room, a
  // table stacked in a box that then scrolls down, under a `height` or in a
  // page only the stack makes scroll, is judged on what that scrollbar leaves
  // of the box, so it is a table again only once the box is the scrollbar's
  // width wider than its least (10 pixels in Chromium 150, 21 in WebKitGTK
  // 2.52.4 with overlay scrolling off), as `auto` is at `30rem`. Judged on the
  // room it would have without it, it would be laid out as a table to learn
  // whether the scrollbar stays, a layout of the page per judgement there.
  //
  // NOR IS ONE THE TABLE BRINGS. A table taller than its stack, whose headings
  // wrap over lines at its least, in a box that scrolls down only while it is
  // drawn as a table, under a `height` or in a page, brings the scrollbar
  // itself: judged on the room its stack leaves, it was a table, its
  // scrollbar left less than its least, it was stacked, the stack dropped the
  // scrollbar and it was a table again, on every frame and with nothing said,
  // 39 changes in 40 frames in Chromium 150 and in WebKitGTK 2.52.4 with
  // overlay scrolling off, at a zoom of 1 and 1.75 alike. So what it lost
  // drawn as a table (`brings`, learned where its box is heard) holds its
  // stack: it is a table once its box is that scrollbar's width wider than
  // its least, from either side, which is where it fits drawn with it. What
  // it lost is what it lost in a box it did not fit, and WebKitGTK 2.52.4
  // with overlay scrolling off gives a box that scrolls sideways a scrollbar
  // down as well: there a table that makes only its page scroll loses two,
  // and from a narrower box it is a table once its box is two scrollbars
  // wider than its least (42 pixels at a zoom of 1, 24 at 1.75), from a
  // wider one down to one. It is said rather than told apart: a box under a
  // `height` shows the same scrollbar down for its own reason, which a table
  // must learn.
  const room = fit.room ?? scroll.clientWidth;
  const held = table.getAttribute("data-nd-fit") === "table" ? 0 : fit.brings;
  const now = fit.least + held <= room + READ ? "table" : "stack";
  // Only when it changes: a write is a style change, and the observer above
  // would see the table it lays out again.
  if (table.getAttribute("data-nd-fit") === now) return false;
  table.setAttribute("data-nd-fit", now);
  return true;
}

/**
 * Whether what a `fit` table lost, drawn as a table, can be scrollbars its
 * drawing brought: none where scrollbars take no room, overlay or hidden, and
 * up to two where they do.
 *
 * TWO, as WebKitGTK 2.52.4 with overlay scrolling off gives a box that scrolls
 * sideways a scrollbar down as well (`judge`), each read to a whole pixel. The
 * scrollbar is read off a box of its own inside the table's, so it is drawn at
 * that box's zoom and under the page's scrollbar styles; that box is laid out
 * only where a table lost room drawn as a table and had it back a frame later.
 */
function scrollbars(lost, scroll) {
  const probe = document.createElement("div");
  probe.style.cssText = "position: absolute; inset: 0; border: 0; padding: 0; overflow-y: scroll; visibility: hidden";
  scroll.append(probe);
  const bar = probe.offsetWidth - probe.clientWidth;
  probe.remove();
  return bar > 0 && lost <= 2 * (bar + 1);
}

/**
 * What a released table measured, and what it measured it in, if it comes back
 * as it went and the page draws it in what it was measured in, at that zoom.
 */
function keptLeast(table) {
  const kept = gauged.get(table);
  if (!kept) return null;
  gauged.delete(table);
  if (!kept.copy.isEqualNode(table)) return null;
  if (kept.faces !== faces() || kept.font !== fontOf(table) || kept.ratio !== devicePixelRatio) return null;
  // Its zoom is compared where its box next tells its width (`judge`), where
  // reading it lays nothing out. And the scrollbar it brings is the same
  // table's, so a draw does not draw it as a table to learn it again.
  const { least, faces: loaded, font, ratio, zoom, brings } = kept;
  return { least, faces: loaded, font, ratio, zoom, brings };
}

/** How many faces the document has loaded, which a late font changes. */
function faces() {
  let loaded = 0;
  for (const face of document.fonts ?? []) if (face.status === "loaded") loaded += 1;
  return loaded;
}

/**
 * The longhands that set how wide the table's words are drawn.
 *
 * LONGHANDS, NOT `font`. Chromium 150 writes the computed shorthand as nothing
 * while any longhand it cannot say in it is set, `font-variant-numeric:
 * tabular-nums` on the page included, and a table read that way read the same
 * font at every text size.
 */
const FONT = [
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "font-stretch",
  "font-size-adjust",
  "font-variant-caps",
  "font-variant-numeric",
  "font-variant-ligatures",
  "font-variant-east-asian",
  "font-feature-settings",
  "font-variation-settings",
  "font-kerning",
  "letter-spacing",
  "word-spacing",
];

/**
 * What the table's words are drawn in, which the page around it may change,
 * and the zoom its page says, which sizes its glyphs.
 *
 * THE ZOOM SAID IS A GLYPH'S SIZE. Under `[data-nd-page-zoom]` a glyph whose
 * attribute is `1em` is `1em` times `--nd-page-zoom` (`icon-glyph.css`), so a
 * `Tag` with a glyph, a `Button` with an icon or a choice control in a cell
 * sets a wider least once the page says its zoom, with no font changing.
 * Both are read: the zoom alone sizes nothing, and the attribute alone is a
 * zoom of 1.
 */
function fontOf(table) {
  const style = getComputedStyle(table);
  const said = table.closest("[data-nd-page-zoom]") === null ? "unsaid" : style.getPropertyValue("--nd-page-zoom");
  return `${FONT.map((name) => style.getPropertyValue(name)).join(" ")} ${said}`;
}

/**
 * How far the zoom a table is drawn at may move, as a part of it, before its
 * least is measured again: far over what two reads of one zoom differ by, five
 * millionths in Chromium 150, which writes a computed length to six figures,
 * and a ten-millionth in WebKitGTK 2.52.4, over boxes from 300 pixels to 1300
 * under a `zoom` of 0.8, 1 and 1.5, and in WebKitGTK under a page zoom of
 * 0.75 and 1.75 as well; and far under a step of any zoom a page gives.
 */
const ZOOMED = 1e-4;

/**
 * The zoom a table is drawn at, every `zoom` around it multiplied: its width as
 * drawn over its width laid out. Read so because WebKitGTK 2.52.4 has no
 * `currentCSSZoom`, and so a transform around the table moves it as well,
 * which measures a table under a `scale()` that changes again, needlessly,
 * where its box is next heard. Not a number while the table is not drawn,
 * which moves nothing.
 */
function zoomOf(table) {
  return table.getBoundingClientRect().width / Number.parseFloat(getComputedStyle(table).inlineSize);
}
