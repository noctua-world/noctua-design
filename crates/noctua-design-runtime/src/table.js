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
  // Every table read before any is written, so each is compared as it was
  // released, and the page's style is worked out once for all of them.
  const fresh = [...root.querySelectorAll("[data-nd-table]")].filter((element) => !element.dataset.ndEnhanced);
  let loaded = null;
  const now = () => (loaded ??= faces());
  const kept = fresh.map((element) => keptLeast(element, now));
  let fits = [];
  const read = () => {
    measure(fits);
    fits = [];
  };
  for (const [at, element] of fresh.entries()) {
    element.dataset.ndEnhanced = "table";
    // THE `fit` ONES BEFORE A TABLE THAT IS NOT ARE READ BEFORE IT IS WRITTEN,
    // as in 0.4.3. Otherwise its own read is the first layout of a page just put
    // in the document, which draws it with a second scrollbar (`enhance`).
    if (element.getAttribute("data-nd-layout") !== "fit") read();
    enhance(element, new AbortController(), kept[at]);
    const state = tables.get(element);
    if (state.fit) fits.push(state);
  }
  // A `fit` TABLE THAT SCROLLS NOTHING IS NO STOP ONCE THIS RETURNS, as one of
  // any other layout is not (`enhance`). Its verdict waits for its box to be
  // heard (`heardFit`), and what it is served with, `role="region"` and
  // `tabindex="0"`, may not: a page that draws a table and focuses the first
  // control in the same task focused the box, whose stop went a frame later
  // and took the focus to nowhere, and a dialog opened so held no focus. Nor
  // is a box in skipped content (`content-visibility: auto`) heard until a
  // reader is near it, so it stayed a stop with nothing to scroll. The boxes of
  // `fit` tables one after another are read together, once each is written: one
  // layout for all of them, where each read after its own writes worked the
  // page's style out again for each.
  read();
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
      const { least, faces: loaded, font, ratio, bars } = fit;
      gauged.set(element, { copy: element.cloneNode(true), least, faces: loaded, font, ratio, bars });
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
  // A TABLE THAT IS NOT `fit` IS READ IN ITS OWN TURN, BEFORE ITS TOTALS AND ITS
  // TOOLS ARE WRITTEN, as 0.4.3 read it. Where scrollbars take room, WebKitGTK
  // 2.52.4 lays a box out for the read with the scrollbar along its foot and no
  // height for it, so a table wider than its box is drawn with a second
  // scrollbar, down, over its last row, until something written after the read
  // lays it out again: its own total, its own tools as they are shown, or the
  // next table of the call. Read with the `fit` ones, after all of those, the
  // documentation's tables at widths from 300 to 900 pixels were drawn so in
  // 112 boxes of 1,242 at 96 dots an inch where 0.4.3 drew 12.
  if (!state.fit) {
    measure([state]);
    recount(state);
  }
  // THE DISCONNECT IS WRITTEN BESIDE THE OBSERVE, on the signal the listeners
  // take. A second registry of observers is a second list that stops agreeing
  // with the first. A `fit` table's box is heard with every other `fit` box
  // (`hearFit`), and taken off it on the same signal.
  const box = scroll ?? table;
  if (state.fit) hearFit(state, box);
  else {
    const watch = new ResizeObserver(() => measure([state]));
    watch.observe(box);
    signal.addEventListener("abort", () => watch.disconnect());
  }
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
  // NOTHING TO FILTER, AND A FOOT THAT COUNTS NOTHING STILL SAYS SO: a table
  // written with no `<tbody>` while it has no rows is counted here alone where
  // it is `fit`.
  if (!body) {
    recount(state);
    return;
  }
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
    // a change to them there, so a table with a total was laid out at its least
    // on every draw, unchanged or not. Every other table's is written each time,
    // as 0.4.2 wrote it.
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
 *
 * Every box read before any is written, so the page is laid out once for all
 * of them.
 */
function measure(states) {
  const looked = states.map((state) => [state, look(state)]);
  for (const [state, seen] of looked) write(state, seen);
}

/**
 * What a table's box holds. Null where it is what was measured last.
 */
function look(state) {
  const { scroll } = state;
  if (!scroll) return null;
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
  if (state.measured === seen) return null;
  // A `FIT` TABLE JUDGED TO FIT MAY STILL SCROLL HERE, AND IT IS THE ENGINE'S.
  // At a few widths WebKitGTK 2.52.4 draws its last column a layout unit past
  // its box, as it draws `auto`'s: a pixel sideways where scrollbars take no
  // room, and with overlay scrolling off a scrollbar and a pixel, with a
  // scrollbar down beside it, or a pixel from a box that already scrolled so,
  // while its room still holds its least. It is a stop then, as any box that
  // scrolls is. Clipped, a column a reader widened past the box could not be
  // scrolled to. Where what those scrollbars leave does not hold the least,
  // less than a scrollbar past it, `judge` stacks the table where its box is
  // next heard (AGENTS.md, Tables).
  const wide = scroll.scrollWidth > scroll.clientWidth + 1;
  // A `fit` box that scrolls down, under a `height`, is a way in as well: it
  // is a stop while it scrolls either way, and only then.
  const scrolls = wide || (state.fit !== undefined && scroll.scrollHeight > scroll.clientHeight + 1);
  return { seen, wide, scrolls };
}

/** Writes what `look` read: whether the box scrolls, and where the pins start. */
function write(state, looked) {
  if (looked === null) return;
  const { scroll, table } = state;
  const { seen, wide, scrolls } = looked;
  state.measured = seen;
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
 * drawn in, and the zoom of its window and the font and zoom its root says
 * (`hearPage`). The box's width comes with each resize, so a drawer that
 * animates or a sidebar that opens costs a comparison per frame and a write
 * when the answer changes. Nothing here walks the document, and a table drawn
 * again as it was takes what it measured (`gauged`).
 *
 * WHAT DOES NOT MOVE IT: a column a reader resizes, whose width is a
 * preference the table lays out between its least and its most, and an
 * attribute of the table's own a page changes while it is enhanced. A table
 * that changes its layout is drawn again. Nor a class, a style or another
 * attribute a page changes inside it while it is enhanced, which nothing
 * here hears: a page makes such a change while the table is released, where
 * it is no longer the copy its least was kept with. Nor a font changed
 * around it anywhere but on its root, nor a CSS `zoom` on an element around
 * it (`judge`).
 */
function wireFit(state, kept) {
  const { table, scroll, signal } = state;
  if (!scroll || table.getAttribute("data-nd-layout") !== "fit") return;
  const fit = kept ?? { least: null };
  state.fit = fit;
  // JUDGED WHERE ITS BOX IS HEARD, AND ONLY THERE: its observer tells the box
  // first before the frame is drawn, unrounded, so nothing is judged here. A
  // table drawn again as it was keeps its verdict until then. Judged here, on
  // the box's `clientWidth`, which is rounded, a box within half a pixel of
  // its least was judged the other way and back on every draw, a stacked
  // layout each time, in Chromium 150 and WebKitGTK 2.52.4 alike.
  //
  // What changes it measures again: at once where its box has been heard, and
  // where it has not, where it first is; with every other table a change in
  // the same turn reaches (`measureAgain`). What is around it, its page's
  // faces, zoom and root, is heard once for every table (`hearPage`).
  //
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
  // changes inside it, a `colspan`, a `wrap`, a density or rules among them,
  // is measured where the page makes the change while the table is released:
  // the table is not its copy then (`keptLeast`). Only what this file and a
  // reader change in place is heard.
  const watch = new MutationObserver(() => measureAgain(state));
  watch.observe(table, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["hidden", "open"],
  });
  signal.addEventListener("abort", () => watch.disconnect());
}

/** The `fit` tables whose least is measured again, at the end of this task. */
const stale = new Set();

/**
 * Measures a `fit` table's least again with every other a change reached in
 * the same task, as `heardFit` judges the boxes of one delivery: a font that
 * loads reaches every table, and a page that writes a row in each of its
 * tables reaches each of them. One by one, each table was laid out at its
 * least after the table before had written its verdict: 200 tables of the
 * docs example took 130 to 200 milliseconds in Chromium 150 to hear a cell
 * written in each of them, where `auto`'s took 19 to 35, and 170 to 240 to
 * hear a face load, where `auto`'s took 63 to 68; together, 61 to 71 and 87
 * to 114. Measured where the change is heard, all at once: a microtask after
 * it, before the frame is drawn. What reaches every table is heard once for
 * all of them (`hearPage`), or the first table's microtask runs before the
 * next has heard it.
 */
function measureAgain(state) {
  if (stale.size === 0) queueMicrotask(measureStale);
  stale.add(state);
}

/** Every stale table's least, laid out together, then judged, then measured. */
function measureStale() {
  const states = [...stale].filter(({ signal }) => !signal.aborted);
  stale.clear();
  for (const { fit } of states) fit.least = null;
  gaugeAll(states.filter(({ fit }) => fit.room !== undefined));
  for (const state of states) judge(state);
  measure(states);
}

/** Every `fit` table's box, and the table it holds, heard by one observer. */
const fitted = new Map();

/** The observer every `fit` table's box is heard by, made with the first. */
let hearing = null;

/** Hears a `fit` table's box with every other, until the table is released. */
function hearFit(state, box) {
  hearing ??= new ResizeObserver(heardFit);
  if (fitted.size === 0) hearPage();
  fitted.set(box, state);
  hearing.observe(box);
  state.signal.addEventListener("abort", () => {
    hearing.unobserve(box);
    if (fitted.get(box) === state) fitted.delete(box);
    if (fitted.size > 0) return;
    // AND NOT KEPT ONCE IT IS ABORTED. Chromium 150 held the last page of
    // tables whole through it, every one released and out of the document,
    // until another page brought a `fit` table.
    around.abort();
    around = null;
  });
}

/** What hears the page around the `fit` tables, while there is one. */
let around = null;

/**
 * Measures again every `fit` table whose least `moved`, all in one pass
 * (`measureAgain`).
 *
 * NOT ONE WITH NO LEAST, which has none to move: a table never drawn, in a
 * closed fold or a panel no one has opened, or one a change reached while it
 * was hidden. It is measured where its box is next heard, as it is shown. It
 * has no face, no font and no zoom of its own yet, so each looked moved: read
 * at every step of a window dragged by its edge and at every property a page
 * writes on its root, each table laid out the fold it is in, and 166 of them
 * held WebKitGTK 2.52.4 for 310 milliseconds at a step.
 */
function again(moved) {
  for (const state of fitted.values()) if (state.fit.least !== null && moved(state)) measureAgain(state);
}

/**
 * Measures every table drawn in other faces than its least was measured in, once the page's are ready.
 *
 * AND THE BOX OF ONE NO READER HAS BEEN NEAR, which has no least and is still
 * a stop or none: a table in skipped content (`content-visibility: auto`) is
 * reached by the Tab key though its box is not heard. A few pixels too wide in
 * the face it was enhanced in, it kept the stop it was served with once its own
 * face came and it fitted, and Tab went to the box and then nowhere, as the
 * stop was taken off under the reader. Its box alone is read, once for each
 * set of faces, and not where nothing draws it, in a closed fold or a hidden
 * panel, where no key reaches it (`again`).
 */
function settle() {
  document.fonts.ready.then(() => {
    const loaded = faces();
    const other = ({ fit }) => fit.faces !== loaded;
    again(other);
    // An engine that cannot say whether a box is drawn has every one read, as 0.4.3 read them.
    const drawn = ({ scroll }) => scroll.checkVisibility?.() !== false;
    const unheard = [...fitted.values()].filter((state) => state.fit.least === null && other(state) && drawn(state));
    measure(unheard);
    for (const { fit } of unheard) fit.faces = loaded;
  });
}

/**
 * What sets a `fit` table's least and is not in it, heard once for every
 * table, from the first enhanced to the last released: the faces its page
 * draws in, the zoom it is drawn at, and what its root says.
 *
 * ONCE FOR EVERY TABLE, SO ONE CHANGE IS ONE PASS. An engine calls each
 * listener of an event on its own and empties the microtasks after each, so
 * tables that each heard their page by a listener of their own were measured
 * one at a time wherever the answer was at hand, a layout of the page or two
 * for each (`measureAgain`): Noctua Central's page of commands, 166 tables,
 * was drawn next 4 to 9 seconds after a change of the screen's resolution,
 * and is in 0.6 to 0.9 heard once.
 *
 * THE FACES IT IS DRAWN IN, which a late font widens or narrows without the
 * box moving. Measured once the document's faces are ready: as a face starts
 * loading, the set's `ready` is a promise that waits for it, in Chromium 150
 * and in WebKitGTK 2.52.4 alike. NOT ON `loadingdone`, which WebKitGTK 2.52.4
 * never fires, for a `FontFace` loaded by a script or for a face a stylesheet
 * names: it fires `loading` alone, and a table that waited for the other kept
 * the least it measured in the face before, 544 pixels where the face that
 * came made it 593, and scrolled sideways in a box of 549. A face that was
 * loading before the first table was enhanced was told to none, so the set's
 * `status` is asked then; read for every table, it brought the page's style
 * up to date for each in WebKitGTK, 85 to 90 milliseconds of a draw of that
 * page. AND ONCE EVERY TABLE OF THAT TASK IS WRITTEN: asked by the first
 * before the others were, it styled the page they were still to be written
 * into, and WebKitGTK 2.52.4 took 1.6 to 3.6 seconds to enhance 166 tables
 * with a menu and a total put in the page in one go, where it takes 0.3.
 *
 * AND ONLY WHERE A FACE CAME OR WENT (`faces`). WebKitGTK 2.52.4 drops every
 * face at a zoom and takes each back from its memory as the page is next
 * laid out, and tells `loading` for each a frame later, its `ready` already
 * resolved, four times over on that page: every table was measured again at
 * each, in the faces it had just been measured in.
 *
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
 * change to either is a comparison of the font and the zoom said (`fontOf`),
 * so a page that writes other properties on its root lays nothing out.
 *
 * AND SO THE TEXT SIZE ITS ROOT'S `style` SETS: not compared, a table whose
 * least grew from 544 pixels to 680 with its root's text stayed a table in a
 * box of 600 and scrolled sideways, in Chromium 150 and WebKitGTK 2.52.4
 * alike. A font or a zoom said anywhere else is measured where the table is
 * drawn again (`judge` says why).
 */
function hearPage() {
  around = new AbortController();
  const { signal } = around;
  document.fonts?.addEventListener("loading", settle, { signal });
  queueMicrotask(() => {
    if (document.fonts?.status === "loading") settle();
  });
  addEventListener("resize", () => again(({ fit }) => fit.ratio !== devicePixelRatio), { signal });
  const said = new MutationObserver(() => again(({ table, fit }) => fit.font !== fontOf(table)));
  said.observe(document.documentElement, { attributeFilter: ["data-nd-page-zoom", "style"] });
  signal.addEventListener("abort", () => said.disconnect());
}

/**
 * Every `fit` box an engine tells in one delivery, judged together.
 *
 * ONE OBSERVER, SO A DELIVERY LAYS THE PAGE OUT ONCE FOR EVERY TABLE IN IT.
 * Each table heard by an observer of its own was laid out at its least after
 * the table before had written its verdict, and its box was read after its
 * own: a layout of the page for each, so a page of 200 `fit` tables was drawn
 * first in 1.1 to 1.5 seconds in Chromium 150 where `auto`'s took 0.3 to 0.4,
 * and turned them all in half a second where `auto` took 50 milliseconds, and
 * WebKitGTK 2.52.4 at a zoom of 1.75 took 2.3 seconds against 0.6. So every
 * box is read first, while nothing is written; every table whose least is
 * not known is set to it and read back together (`gaugeAll`); then every
 * verdict is written; and then every box is measured (`look`, `write`).
 * Chromium 150 draws them first in 0.5 to 0.8 seconds then, against `auto`'s
 * 0.24 to 0.38, and turns them all in 140 to 210 milliseconds, which is what
 * turning them by hand with no script takes (130 to 180); WebKitGTK at 1.75
 * draws them in 1.5 to 1.7 seconds against 0.74 to 0.88, and turns them in
 * 0.6 to 0.9 against 0.44 to 0.6 by hand. And with nothing read that a draw
 * does not need (`gaugeAll`, `hearPage`), where `auto` measures each table as
 * it is enhanced, they are drawn first in 0.26 to 0.34 seconds against 0.27
 * to 0.3 in Chromium, and in 0.85 to 1 against 0.8 to 0.9 in WebKitGTK at
 * 1.75. What is left is the layout at their least and the layout of a stack,
 * which `auto` does not draw.
 *
 * A VERDICT WRITTEN WHERE THE BOX'S SIZE IS HEARD CHANGES THAT SIZE: a `fit`
 * table stacked is taller than one drawn as a table, and its box with it. An
 * engine that sees a size change inside the delivery it was heard in, and
 * not delivered, says so on the window ("ResizeObserver loop completed with
 * undelivered notifications"), once at each turn in Chromium 150 and in
 * WebKitGTK 2.52.4 alike, and a page that counts its errors counts it. So
 * where `judge` writes, or the table was laid out at its least, the box stops
 * being heard for the rest of the frame and is heard again from the next,
 * which tells its size then as a new observation does (`option-list.js` does
 * the same). THAT COVERS THIS BOX ALONE. The verdict resizes every box around
 * the table as well, inside this delivery, and a page's own observer on one
 * of them is told so, at a turn of the verdict, in both engines: with one on
 * the page's body, five over seven turns in Chromium 150 and seven in
 * WebKitGTK 2.52.4, where an `auto` table told none; with one on a box the
 * page sizes around the table, none in Chromium and seven in WebKitGTK. SO IS
 * ANY OTHER OBSERVER WHOSE BOX IT RESIZES, another table's own among them:
 * where scrollbars take room, a turn that brings or takes the page's
 * scrollbar resizes every box across the page, and a page of a `fit` table
 * and a second table, `fit` or `auto`, with no observer of its own was told
 * so at each of four turns in Chromium 150 with its scrollbars drawn. Written
 * after the delivery, a verdict would be drawn a frame late at every turn, a
 * table that does not fit scrolling sideways for that frame, so this is said
 * (AGENTS.md, Tables) rather than paid for.
 */
function heardFit(entries) {
  const heard = new Map();
  for (const entry of entries) {
    const state = fitted.get(entry.target);
    if (state) heard.set(state, entry);
  }
  // What `judge` holds a `fit` table's least to, as the box is laid out,
  // unrounded: its room, the box less a scrollbar it shows, and the box, its
  // scrollbar in it.
  //
  // THE BOX LESS ITS OWN PADDING AND BORDERS, which a page may give it. The
  // room leaves them out, and held to the box with them in it a stacked table
  // was a table, stacked in its room and a table again on every frame, in
  // Chromium 150 at a pixel of border and 16 of padding a side with its
  // scrollbars drawn. `judge` holds a stacked table to this box only where
  // scrollbars take room, and says why. Read off the box's own style, which is
  // clean where the box is heard, and only off a box of some width: `judge`
  // takes a box of none for one that may not be drawn, and a box not drawn
  // keeps its padding in its style.
  for (const [{ fit }, entry] of heard) {
    fit.room = entry.contentBoxSize[0].inlineSize;
    fit.box = entry.borderBoxSize[0].inlineSize;
    if (fit.box > 0) fit.box -= edges(entry.target);
  }
  const laid = gaugeAll([...heard.keys()].filter(({ fit }) => fit.least === null));
  for (const [state, { target }] of heard) {
    if (!judge(state) && !laid.has(state)) continue;
    hearing.unobserve(target);
    requestAnimationFrame(() => {
      if (!state.signal.aborted) hearing.observe(target);
    });
  }
  measure([...heard.keys()]);
}

/**
 * The table's width at its least, as it is drawn as a table: its longest words
 * whole, its headings wrapped at theirs. Null while it is not drawn at all,
 * so a table in a closed panel is measured when it opens.
 */
function gauge(state) {
  gaugeAll([state]);
}

/**
 * Each table's least, laid out together: every one is set to its least before
 * any is read, so the page is laid out once for all of them (`heardFit`). Says
 * which it measured.
 *
 * WHAT IT IS MEASURED IN IS READ WHERE THE PAGE IS LAID OUT ALREADY, the font
 * before anything is written and the faces beside the least, which its own
 * layout may load. Read once the tables were taken off their least, both
 * worked the page's style out once more, 50 milliseconds of a draw of 166
 * tables in WebKitGTK 2.52.4.
 */
function gaugeAll(states) {
  const drawn = [];
  for (const state of states) {
    const { table, fit } = state;
    fit.least = null;
    // A table stacked again on a least measured again lost to its words, not
    // to a scrollbar it brought.
    fit.turned = null;
    if (table.getClientRects().length === 0) continue;
    // What it is measured in, which a table drawn again is compared with.
    fit.font = fontOf(table);
    fit.ratio = devicePixelRatio;
    drawn.push(state);
  }
  // None to measure is every frame of a drawer that animates, which reads nothing.
  if (drawn.length === 0) return new Set();
  const kept = drawn.map(({ table }) => {
    const was = {
      judged: table.getAttribute("data-nd-fit"),
      styled: table.hasAttribute("style"),
      before: table.style.getPropertyValue("inline-size"),
      priority: table.style.getPropertyPriority("inline-size"),
    };
    table.setAttribute("data-nd-fit", "table");
    table.style.setProperty("inline-size", "min-content", "important");
    return was;
  });
  // In layout pixels, as the box's observer tells its width, so a zoom or a
  // `scale()` around the table moves neither, and unrounded (`judge` says why).
  for (const { table, fit } of drawn) fit.least = Number.parseFloat(getComputedStyle(table).inlineSize);
  const loaded = faces();
  for (const { fit } of drawn) fit.faces = loaded;
  for (const [at, { table }] of drawn.entries()) {
    const { judged, styled, before, priority } = kept[at];
    if (before) table.style.setProperty("inline-size", before, priority);
    else table.style.removeProperty("inline-size");
    if (!styled) table.removeAttribute("style");
    // One not judged yet is left the table it was measured as, which `judge`
    // takes it for, and judges next. Taken back to neither, the cells of a
    // table that fits were styled twice more to stand as they stood, 50
    // milliseconds of a draw of 166 tables in WebKitGTK 2.52.4.
    if (judged !== null) table.setAttribute("data-nd-fit", judged);
  }
  return new Set(drawn);
}

/**
 * How much wider than its box a table may be and still be judged to fit it:
 * what its least is read to. Chromium 150 writes a computed length to six
 * figures, within a two-hundredth of a pixel of its layout under 10000.
 */
const READ = 0.005;

/**
 * A table while it fits the box, stacked while it does not, its least measured
 * first where it is not known. Nothing before the box is heard. Says whether
 * it wrote, or laid the table out at its least: either may resize the box
 * inside the delivery that heard it.
 */
function judge(state) {
  const { table, fit } = state;
  if (fit.room === undefined) return false;
  // NOT ON A BOX THAT IS NOT DRAWN. A panel that closes, a tab another is
  // chosen over (`Tabs` sets `hidden` on its panel), a drawer's page put away:
  // the observer tells a box of none, and judged on it a table a pixel or a
  // scrollbar wider than its least was stacked as it was hidden and, shown
  // again in the same box, stayed stacked short of the band below, in
  // Chromium 150 with its scrollbars drawn and in WebKitGTK 2.52.4 with
  // overlay scrolling off. So the verdict from before stands, and the box is
  // judged where it is next heard, drawn. Read at a box of none alone; a box
  // a page narrows to nothing with the table drawn in it is judged.
  if (fit.box === 0 && table.getClientRects().length === 0) return false;
  // NOTHING ELSE IS READ HERE BUT THE BOX AND THE VERDICT, on every frame of a
  // drawer that animates. Not the font it inherits, which its root's `style`
  // sets and is heard there (`hearPage`); one a media query of the page's
  // steps, a reader's own text size or a class around it changes is measured
  // where the table is drawn again, or where something else that sets its
  // least changes.
  //
  // NOR A CSS `zoom` ON AN ELEMENT AROUND IT, which WebKitGTK lays words out
  // at as at a page's zoom: under a `zoom` of 0.8 on the page's body the docs
  // example's least went from 544 pixels to 586 in 2.52.4, and the table
  // stayed a table in a box of 560 and scrolled 25 pixels sideways. Followed,
  // it was a rect and a style read on every delivery for a page that zooms
  // an element of its own, which Noctua Central does not: a page zooms its
  // window, or says its zoom on its root.
  // LAID OUT AT ITS LEAST, IT MAY RESIZE ITS BOX, though nothing it wrote
  // stays: in a box under a `height` in a panel and a page that scroll only
  // for its drawing as a table, the layout at its least took a scrollbar the
  // stack's had not yet shown into the box, 399 pixels wide to 389 in
  // Chromium 150 with its scrollbars drawn, inside the delivery, and the
  // window was told of an undelivered notification as a fresh table was
  // first judged.
  const laid = fit.least === null;
  if (laid) gauge(state);
  if (fit.least === null) return false;
  // UNROUNDED, BOTH OF THEM. Compared as whole pixels, the table's
  // `offsetWidth` against the box's `clientWidth`, a least of 609.15 pixels
  // was judged to fit a box of 608.6, both 609, in WebKitGTK 2.52.4 at a zoom
  // of 1.75, and the box scrolled a device pixel sideways with no tab stop.
  // The box is the one its observer last told (`heardFit`).
  // WebKitGTK at a zoom tells it up to a sixty-fourth of a pixel under its
  // layout, so there a box that close over the least may stack, and scroll
  // nothing.
  //
  // A TABLE ONCE ITS BOX HOLDS IT, STACKED UNTIL ITS BOX HOLDS IT AND WHAT ITS
  // DRAWING CAN TAKE. Where scrollbars take room, a table drawn in place of its
  // stack may make a box scroll down that did not, and the scrollbar narrows
  // the box it is judged in: a table taller than its stack, its headings
  // wrapped over lines at its least, was a table, was stacked in the room its
  // scrollbar left, and was a table again once the stack gave the room back,
  // on every frame, 39 turns in 40 in Chromium 150 and in WebKitGTK 2.52.4 with
  // overlay scrolling off. So a table stays one while its room, the box less a
  // scrollbar it shows, holds its least; and a stacked table is a table again
  // only once its box, its own scrollbar in it and its padding and borders
  // out of it (`heardFit`), holds its least and `BARS` scrollbars more
  // (`band`): the box's own and one around it, which is what drawing it takes
  // in a box under a `height` in a page that scrolls only while it is a
  // table. Then it still holds its least drawn as a table, and stacked again
  // it is stacked in a box narrower than that. A table that has not been
  // judged is judged as a table is.
  //
  // AND AS MANY AS A TURN ITS OWN DRAWING UNDOES SHOWS IT BRINGS. A box
  // under a `height` in a panel that scrolls only while it is a table, in a
  // page that does too, loses three to it: there a table two and a half
  // scrollbars over its least was a table, was stacked in what three left,
  // and was a table again once the stack gave them back, on every frame, 29
  // turns in 30 in Chromium 150 with its scrollbars drawn and in WebKitGTK
  // 2.52.4 with overlay scrolling off. Counted off the boxes around it on
  // every judgement, they were a style read of each, and an `overflow` that
  // lets a box scroll down is no sign that it does: the site's own example
  // frame is `auto` both ways, and every example's band would have taken a
  // scrollbar it does not need. So a stacked table turned into a table and
  // stacked again where its box is next heard, its room under the box it
  // turned in by more than its band, has shown what its drawing brings, and
  // its band takes that, kept while it is drawn again as it was (`gauged`):
  // stacked again once, it holds, but at the zooms `brought` says. Only as much
  // as its box and the boxes around it that may scroll down can show in
  // scrollbars: a test that narrowed a box from 1280 pixels to 320 in the
  // frame after a turn took 96 scrollbars from it, the page's move, and held a
  // table stacked 21 pixels over its least. One a page narrows in that frame by
  // no more than those widens the band so as well, the limit of it.
  //
  // WHERE SCROLLBARS TAKE NO ROOM, overlay or hidden, there is no band, and a
  // stacked table is held to its room, as a table is. The box less the
  // padding and borders its style says is not that room: WebKitGTK 2.52.4
  // lays a fractional border or padding out up to a layout unit wider than
  // its style says (a 1px border at a zoom of 1.25 says 0.8px a side and is
  // laid out at 0.8047), so in a box that close over its least a stacked
  // table held to it was a table, stacked in its room, and a table again, on
  // every frame, with overlay scrolling on: at a zoom of 0.75 under a border
  // of 1px or 2px, at 1.25 under one of 1px or 0.3px of padding, and at 1.75
  // under one of 3px. The band is two scrollbars wide, far over that.
  const stacked = table.getAttribute("data-nd-fit") === "stack";
  const over = stacked ? band(fit, state.scroll) : 0;
  const now = (over > 0 ? fit.least + over <= fit.box + READ : fit.least <= fit.room + READ) ? "table" : "stack";
  if (typeof fit.turned === "number" && !stacked && now === "stack") brought(fit, state.scroll, fit.turned - fit.room);
  fit.turned = stacked && now === "table" ? fit.box : null;
  // Only when it changes: a write is a style change, and the observer above
  // would see the table it lays out again.
  if (table.getAttribute("data-nd-fit") === now) return laid;
  table.setAttribute("data-nd-fit", now);
  return true;
}

/**
 * How many scrollbars a table's own drawing brings to the box it is judged
 * in, over what its stack brings, until it has shown it brings more (`judge`):
 * two. The box's own, down, under a `height`; and the one of the scroller
 * around it, a page or a panel, which scrolls only while it is drawn as a
 * table. And WebKitGTK 2.52.4 with overlay scrolling off gives a box that
 * scrolls sideways a scrollbar down as well, so a table that brings its page's
 * scrollbar and then stands a layout unit past its box, as WebKitGTK draws one
 * at a few widths, loses two.
 */
const BARS = 2;

/**
 * A stacked table turned into a table and stacked again where its box is next
 * heard, its room `lost` under the box it turned in: where that is more than
 * its band, and no more than the scrollbars its box and the boxes around it
 * can show, it is what its drawing brings, and its band takes it, in
 * scrollbars, so a zoom that resizes them resizes it. Anything else is a box a
 * page moved. The boxes around it are read only then, which is rare.
 *
 * AT SOME ZOOMS AS MANY AS CAN SHOW TAKE A HAIR MORE than that many read off a
 * box, since an engine lays each out in whole units of its own. In Chromium
 * 150 it is up to 0.0047 pixels at 67%, which the slack takes, and 0.009 to
 * 0.014 at 90%, 110% and 175%, which it does not: a table that brings them all
 * may be taken there for one whose box a page moved, and turn on every frame,
 * as in 0.4.3 (`[state.fit]` in the contract).
 */
function brought(fit, box, lost) {
  const width = bar(box);
  if (width <= 0 || lost <= band(fit, box)) return;
  if (lost <= (1 + scrollers(box)) * width + READ) fit.bars = lost / width;
}

/**
 * The element around one as it is drawn: the slot it is drawn in, or its
 * parent, or the host of the shadow root it is in. A closed shadow root tells
 * no script its slots, so no box in it is seen from what a slot of it holds.
 */
const outside = (at) => at.assignedSlot ?? at.parentElement ?? at.getRootNode().host ?? null;

/**
 * How many boxes around `box` may show a scrollbar down: each whose overflow
 * lets it scroll, and the page. More than do, never fewer.
 */
function scrollers(box) {
  let count = 0;
  for (let at = outside(box); at; at = outside(at)) {
    if (at === document.documentElement) return count + 1;
    const down = getComputedStyle(at).overflowY;
    if (down === "auto" || down === "scroll") count += 1;
  }
  return count;
}

/** How wide the scrollbar of a box is by what the box asks for, at the zoom and under the page's ask they were read at. */
let probed = { ratio: 0, page: null, widths: new Map() };

/**
 * How wide the scrollbar is of a box in the page that asks for `ask`, the
 * empty string for one that asks for nothing: read once for each zoom off a
 * box of its own, 0 where scrollbars take no room.
 *
 * AND ONCE FOR EACH ASK OF THE PAGE'S, on its root, which draws every box's
 * bar. One written once a table was judged left the band at the bar before:
 * where that took no room, a table up to the drawn bar over its least turned
 * on every frame in Chromium 150 and in WebKitGTK 2.52.4.
 */
function asked(ask) {
  const page = document.documentElement.getAttribute("data-nd-page-scrollbars");
  if (probed.ratio !== devicePixelRatio || probed.page !== page) probed = { ratio: devicePixelRatio, page, widths: new Map() };
  if (!probed.widths.has(ask)) {
    const probe = document.createElement("div");
    probe.style.cssText = "position: absolute; inset: 0; border: 0; padding: 0; overflow-y: scroll; visibility: hidden";
    if (ask) probe.setAttribute("data-nd-scrollbars", ask);
    const inside = document.createElement("div");
    inside.style.cssText = "margin: 0; border: 0; padding: 0";
    probe.append(inside);
    (document.body ?? document.documentElement).append(probe);
    probed.widths.set(ask, probe.getBoundingClientRect().width - inside.getBoundingClientRect().width);
    probe.remove();
  }
  return probed.widths.get(ask);
}

/**
 * The scrollbar a table's drawing may bring to its box: the widest of the
 * page's own and of each its box or a box around it asks for.
 *
 * THE ASK DRAWS A BAR THAT TAKES ROOM IN A PAGE WHOSE OWN TAKE NONE. Read off
 * the page alone the band was none there, and in a panel that asks for `drawn`
 * or `auto-hide` and scrolls only while it holds the table as one, a table up
 * to that bar over its least turned on every frame, 59 turns in 60 in Chromium
 * 150 and in WebKitGTK 2.52.4 with overlay scrollbars. And in a panel around a
 * slot the table is drawn in, which is no ancestor of it. A panel in a closed
 * shadow root is not seen (`outside`), so its host asks as the panel does.
 */
function bar(box) {
  let widest = asked("");
  for (let at = box; at; at = outside(at)) {
    const ask = at.getAttribute("data-nd-scrollbars");
    if (ask) widest = Math.max(widest, asked(ask));
  }
  return widest;
}

/**
 * What a stacked table's box must hold over its least to be a table again:
 * `BARS` scrollbars (`bar`), or what a turn showed it brings (`brought`), and
 * nothing where scrollbars take no room. Asked only where a stacked table is
 * judged.
 */
function band(fit, box) {
  return (fit.bars ?? BARS) * bar(box);
}

/** The longhands of a box's own padding and borders across it, in its writing mode. */
const EDGES = ["padding-inline-start", "padding-inline-end", "border-inline-start-width", "border-inline-end-width"];

/** What a box's own padding and borders take across it, unrounded. */
function edges(box) {
  const style = getComputedStyle(box);
  return EDGES.reduce((sum, name) => sum + Number.parseFloat(style.getPropertyValue(name)), 0);
}

/**
 * What a released table measured, and what it measured it in, if it comes back
 * as it went and the page draws it in what it was measured in, at that zoom.
 * `now` says the faces loaded, asked once for every table of a draw.
 */
function keptLeast(table, now) {
  const kept = gauged.get(table);
  if (!kept) return null;
  gauged.delete(table);
  if (!kept.copy.isEqualNode(table)) return null;
  if (kept.faces !== now() || kept.font !== fontOf(table) || kept.ratio !== devicePixelRatio) return null;
  const { least, faces: loaded, font, ratio, bars } = kept;
  return { least, faces: loaded, font, ratio, bars };
}

/** The faces the document was done with when they were last asked for. */
let had = new Set();

/**
 * The faces the document is done with, loaded or failed, which a late font
 * changes: the same set as was last answered, while they are the same ones.
 *
 * THE FACES, NOT HOW MANY. A page that takes a face off and loads another
 * under its name has as many loaded as before, and compared by their count
 * its tables kept the least they measured in the first. Held here while they
 * are loaded, since WebKitGTK makes the object a page reads a face by anew
 * once nothing holds it.
 *
 * AND ONE THAT FAILED, ONCE NONE LOADS, as each does on a page served without
 * the typefaces. WebKitGTK 2.52.4 lays words out in a stand-in while their
 * face loads, over 20 pixels narrower for the docs example, and in the next of
 * the family once it has failed: with the loaded ones compared alone, a table
 * first measured in the stand-in kept that least and scrolled sideways, where
 * 0.4.3 measured it again. The set says when, not the face: that engine says
 * `error` of one with `font-display: swap` for as long as it loads, and
 * `loaded` of the same object once it came, so taken at its word it was the
 * same face before and after, and the table kept the stand-in's least, up to
 * 43 pixels past its box.
 */
function faces() {
  const failed = (status) => status === "error" && document.fonts.status !== "loading";
  const now = new Set([...(document.fonts ?? [])].filter(({ status }) => status === "loaded" || failed(status)));
  if (now.size !== had.size || [...now].some((face) => !had.has(face))) had = now;
  return had;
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
