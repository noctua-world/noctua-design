//! The browser behaviour this design system **ships**, and where each file is.
//!
//! # What is here
//!
//! | File | What it does |
//! |---|---|
//! | `anchor.js` | Puts a fixed panel under the control it belongs to, and closes it when that control scrolls away |
//! | `color.js` | sRGB, HSV, hex, HSL and OKLCH, and a parser for the notations a reader may type |
//! | `messages.js` | Filling a caller's sentence, and choosing its plural form |
//! | `color-picker.js` | `enhancePickers()` — everything a `ColorPicker` does once a script is running |
//! | `inputs.js` | `enhanceInputs()` — the same, for the six input controls |
//! | `error-summary.js` | `enhanceErrorSummaries()` — the focus, the jump to the control, and the list a client-side refusal makes |
//! | `carousel.js` | `enhanceCarousels()` — the controls, the dots, the count, and the four rules autoplay carries |
//! | `table.js` | `enhanceTables()` — sorting, filtering, resizing, pinning, grouping, export, and the aggregates a filter recounts |
//! | `info.js` | `enhanceInfos()` — the note beside a word or beside an assistant's mark, on a press and never on a hover |
//! | `menu.js` | `enhanceMenus()` — the list of actions a button opens, and every key a menu owes |
//! | `message-bar.js` | `enhanceMessageBars()` — revealing the control that takes a bar away, and taking it, and the seconds left until a bar's deadline |
//! | `date-picker.js` | `enhanceDatePickers()` — the month a reader presses days in, the arrows that walk it, and the panel it folds into |
//! | `dialog.js` | `enhanceDialogs()` — opening the platform's `<dialog>` from its trigger or from `shown`, the Escape a non-modal one is owed, the focus on a confirmation's decline, and the answer `nd-dialog-close` reports |
//! | `popover.js` | `enhancePopovers()` — the named surface a control opens, and every way out of it |
//! | `tooltip.js` | `enhanceTooltips()` — the hint a control gains on hover, on focus and under a held finger |
//! | `toast.js` | `enhanceToasts()` — the timer that pauses, and the live region a message arrives in |
//! | `panels.js` | Which single floating list on the page is open, whoever drew it |
//! | `roving.js` | `enhanceRoving()` — the one arrow walk a radio group, a toolbar and a tab list share |
//! | `select.js` | `enhanceSelects()` — the listbox, the filter and the type-ahead a `Select` gains |
//! | `tag-picker.js` | `enhanceTagPickers()` — the suggestions, and the tags a reader adds and takes back |
//! | `tree.js` | `enhanceTrees()` — the arrows, the type-ahead and the one tab stop a tree owes |
//! | `option-list.js` | `enhanceOptionLists()` — the active option, the keys that move it from the list or from the control that names the list, and the two events that say so |
//! | `prompt.js` | `enhancePrompts()` — the block cursor a `Prompt` draws over its own textarea, the growth that follows the text, and the event that says it was sent |
//! | `drawer.js` | `enhanceDrawers()` — `inert` on a collapsed `Drawer`, the focus given back when one shuts around it, and the event Escape says |
//! | `split.js` | `enhanceSplits()` — the keys and the drag that move the line between a `Split`'s two panes, and the event that says where it is |
//! | `key-capture.js` | `enhanceKeyCaptures()` — listening for a shortcut, recording it as a chord of physical keys, the labels the layout prints, and the event that says what was recorded |
//! | `log.js` | `enhanceLogs()` — keeping a `Log`'s newest line in view, stopping when the reader scrolls away or holds a selection, and the event that says which |
//! | `task-flow.js` | `enhanceTaskFlows()` — the draft, the finish and the go a `TaskFlow` says, and the focus on the new task's heading |
//! | `tabs.js` | `enhanceTabs()` — the panel that shows and the ones that stop being on the page |
//! | `date-input.js` | `enhanceDateInputs()` — the three boxes: stepping, paste, the locale's own order |
//! | `choice.js` | `enhanceChoices()` — a switch turns on, an item in a group becomes the chosen one, and a `change` says so |
//! | `search.js`, `search-match.js` | `enhanceSearches()` — the listbox, the hotkey, the recent queries, and the ranking behind them |
//! | `seats.js` | `seatHover()`, `seatFocus()`, `seatPress()`, `seatDrag()`, `seatOption()` — a second seat's state, written as the attributes every state rule is twinned with |
//!
//! # Why a crate holds JavaScript
//!
//! Because `xtask` already reads `crates/noctua-design-lineage/src/layout.js`
//! this way, and one arrangement for one job is worth more than a better second
//! one. What this crate adds over that precedent is the path itself: `xtask`
//! reads from these constants and `noctua-design-emit` writes them into the
//! generated header, so the two cannot spell a file differently.
//!
//! # Why any of it ships at all
//!
//! `NOCTUA.md §9.4`: a component whose consumer cannot use it is a component
//! that lies. `Lineage` was the first to ship its behaviour, for that reason
//! and in those words. `ColorPicker` is the second, and its case is stronger —
//! a colour picker that cannot pick a colour outside this repository's own
//! documentation site is not a colour picker.
//!
//! **The site-only controls are gone.** `Select`, `TagPicker`, `Tree`, `Tabs`
//! and `DateInput` were enhanced from `docs-site/assets/shell.js`, so a
//! consumer who installed the packages got their roles — `listbox`, `tree`,
//! `tablist` — and none of the keyboard those roles oblige. They are here now,
//! and the site imports them back. `Search` followed them on 2026-08-24, and the
//! reason it had been left behind — an index fetched from a path the site
//! decides — turned out to be false: `[prop.src]` writes `data-nd-src` and
//! always did. **Nothing a component owes is enhanced from the site any more.**

/// `anchor.js`, as written in generated headers and read by `xtask`.
pub const ANCHOR_SOURCE: &str = "crates/noctua-design-runtime/src/anchor.js";

/// `color.js`, likewise.
pub const COLOR_SOURCE: &str = "crates/noctua-design-runtime/src/color.js";

/// `color-picker.js`, likewise.
pub const PICKER_SOURCE: &str = "crates/noctua-design-runtime/src/color-picker.js";

/// `messages.js`, likewise.
pub const MESSAGES_SOURCE: &str = "crates/noctua-design-runtime/src/messages.js";

/// `inputs.js`, likewise.
pub const INPUTS_SOURCE: &str = "crates/noctua-design-runtime/src/inputs.js";

/// `carousel.js`, likewise.
pub const CAROUSEL_SOURCE: &str = "crates/noctua-design-runtime/src/carousel.js";

/// `error-summary.js`, likewise.
pub const SUMMARY_SOURCE: &str = "crates/noctua-design-runtime/src/error-summary.js";

/// `info.js`, likewise — the sixth caller of `anchor.js`.
pub const INFO_SOURCE: &str = "crates/noctua-design-runtime/src/info.js";

/// `menu.js`, likewise — the seventh caller, and the one that made
/// `Button { menu: true }` stop lying.
pub const MENU_SOURCE: &str = "crates/noctua-design-runtime/src/menu.js";

/// `table.js`, likewise — the largest of them, and the one a data grid is.
pub const TABLE_SOURCE: &str = "crates/noctua-design-runtime/src/table.js";

/// `message-bar.js`, likewise — the smallest of them, and the one that stops
/// `MessageBar { dismissible }` being a control that closes nothing.
pub const MESSAGE_BAR_SOURCE: &str = "crates/noctua-design-runtime/src/message-bar.js";

/// `date-picker.js`, likewise — the first date behaviour this crate ships.
pub const DATE_PICKER_SOURCE: &str = "crates/noctua-design-runtime/src/date-picker.js";

/// `dialog.js`, likewise — the one file here that opens a `<dialog>`, which is
/// the only way one opens at all.
pub const DIALOG_SOURCE: &str = "crates/noctua-design-runtime/src/dialog.js";

/// `popover.js`, likewise — the ninth caller of `anchor.js`.
pub const POPOVER_SOURCE: &str = "crates/noctua-design-runtime/src/popover.js";

/// `tooltip.js`, likewise — the tenth, and the one that writes the
/// `aria-describedby` a component cannot put on markup it was handed.
pub const TOOLTIP_SOURCE: &str = "crates/noctua-design-runtime/src/tooltip.js";

/// `toast.js`, likewise — the timer that pauses, and the live region rule that
/// a message has to be written into rather than arrive full.
pub const TOAST_SOURCE: &str = "crates/noctua-design-runtime/src/toast.js";

/// `panels.js`, likewise — the registry that keeps one floating list open.
pub const PANELS_SOURCE: &str = "crates/noctua-design-runtime/src/panels.js";

/// `roving.js`, likewise — the arrow walk a radio group, a toolbar and a tab
/// list all promise.
pub const ROVING_SOURCE: &str = "crates/noctua-design-runtime/src/roving.js";

/// `select.js`, likewise — the listbox a `Select` becomes.
pub const SELECT_SOURCE: &str = "crates/noctua-design-runtime/src/select.js";

/// `tag-picker.js`, likewise.
pub const TAG_PICKER_SOURCE: &str = "crates/noctua-design-runtime/src/tag-picker.js";

/// `tree.js`, likewise.
pub const TREE_SOURCE: &str = "crates/noctua-design-runtime/src/tree.js";

/// `option-list.js`: the listbox an `OptionList` is, driven from itself or
/// from the control that names it.
pub const OPTION_LIST_SOURCE: &str = "crates/noctua-design-runtime/src/option-list.js";

/// `prompt.js`: the block cursor a `Prompt` draws, and the one event it says.
pub const PROMPT_SOURCE: &str = "crates/noctua-design-runtime/src/prompt.js";

/// `drawer.js`: what a collapsed `Drawer` owes the keyboard, and the one
/// event it says.
pub const DRAWER_SOURCE: &str = "crates/noctua-design-runtime/src/drawer.js";

/// `split.js`: the line between a `Split`'s two panes, moved by the keyboard
/// and by a pointer.
pub const SPLIT_SOURCE: &str = "crates/noctua-design-runtime/src/split.js";

/// `key-capture.js`: the shortcut a `KeyCapture` listens for and records.
pub const KEY_CAPTURE_SOURCE: &str = "crates/noctua-design-runtime/src/key-capture.js";

/// `log.js`: the end a `Log` follows, and where it stops.
pub const LOG_SOURCE: &str = "crates/noctua-design-runtime/src/log.js";

/// `task-flow.js`: what a `TaskFlow` says, and the focus a new task takes.
pub const TASK_FLOW_SOURCE: &str = "crates/noctua-design-runtime/src/task-flow.js";

/// `tabs.js`, likewise.
pub const TABS_SOURCE: &str = "crates/noctua-design-runtime/src/tabs.js";

/// `choice.js`, likewise — what a `Switch` and a `Segmented` do when pressed.
pub const CHOICE_SOURCE: &str = "crates/noctua-design-runtime/src/choice.js";

/// `search.js`, likewise — the last enhancer the documentation site kept.
pub const SEARCH_SOURCE: &str = "crates/noctua-design-runtime/src/search.js";

/// `search-match.js`, likewise — the fuzzy core's rule, which touches no DOM at all.
pub const SEARCH_MATCH_SOURCE: &str = "crates/noctua-design-runtime/src/search-match.js";

/// `seats.js`, likewise — the one file here that belongs to no component and
/// to every one of them.
pub const SEATS_SOURCE: &str = "crates/noctua-design-runtime/src/seats.js";

/// `date-input.js`, likewise — the three boxes, not the month behind them.
pub const DATE_INPUT_SOURCE: &str = "crates/noctua-design-runtime/src/date-input.js";

/// Every file this crate carries, as `(path, contents)`.
///
/// `include_str!` rather than a read at build time: a file renamed out from
/// under the emitter is then a compile error naming the file, instead of an
/// `xtask` that runs and writes an empty artifact. The paths above are what
/// name it; these are what it says.
#[must_use]
pub fn sources() -> [(&'static str, &'static str); 34] {
    [
        (ANCHOR_SOURCE, include_str!("anchor.js")),
        (COLOR_SOURCE, include_str!("color.js")),
        (MESSAGES_SOURCE, include_str!("messages.js")),
        (PICKER_SOURCE, include_str!("color-picker.js")),
        (INPUTS_SOURCE, include_str!("inputs.js")),
        (CAROUSEL_SOURCE, include_str!("carousel.js")),
        (SUMMARY_SOURCE, include_str!("error-summary.js")),
        (TABLE_SOURCE, include_str!("table.js")),
        (INFO_SOURCE, include_str!("info.js")),
        (MENU_SOURCE, include_str!("menu.js")),
        (MESSAGE_BAR_SOURCE, include_str!("message-bar.js")),
        (DATE_PICKER_SOURCE, include_str!("date-picker.js")),
        (DIALOG_SOURCE, include_str!("dialog.js")),
        (POPOVER_SOURCE, include_str!("popover.js")),
        (TOOLTIP_SOURCE, include_str!("tooltip.js")),
        (TOAST_SOURCE, include_str!("toast.js")),
        (PANELS_SOURCE, include_str!("panels.js")),
        (ROVING_SOURCE, include_str!("roving.js")),
        (SELECT_SOURCE, include_str!("select.js")),
        (TAG_PICKER_SOURCE, include_str!("tag-picker.js")),
        (TREE_SOURCE, include_str!("tree.js")),
        (OPTION_LIST_SOURCE, include_str!("option-list.js")),
        (PROMPT_SOURCE, include_str!("prompt.js")),
        (DRAWER_SOURCE, include_str!("drawer.js")),
        (SPLIT_SOURCE, include_str!("split.js")),
        (KEY_CAPTURE_SOURCE, include_str!("key-capture.js")),
        (LOG_SOURCE, include_str!("log.js")),
        (TASK_FLOW_SOURCE, include_str!("task-flow.js")),
        (TABS_SOURCE, include_str!("tabs.js")),
        (DATE_INPUT_SOURCE, include_str!("date-input.js")),
        (CHOICE_SOURCE, include_str!("choice.js")),
        (SEARCH_SOURCE, include_str!("search.js")),
        (SEARCH_MATCH_SOURCE, include_str!("search-match.js")),
        (SEATS_SOURCE, include_str!("seats.js")),
    ]
}

/// One file's contents, by the path that names it.
///
/// # Panics
///
/// On a path this crate does not carry, which is a programming error rather
/// than a condition: the three constants above are the only legal arguments.
#[must_use]
pub fn source(path: &str) -> &'static str {
    sources()
        .into_iter()
        .find(|(name, _)| *name == path)
        .map_or_else(
            || panic!("this crate carries no `{path}`"),
            |(_, text)| text,
        )
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A file that failed to arrive would emit an empty artifact, and an empty
    /// `dist/color-picker.js` is a picker that silently does nothing.
    #[test]
    fn every_file_has_something_in_it() {
        for (path, text) in sources() {
            assert!(
                text.lines().count() > 10,
                "{path} is empty or nearly so: {} line(s)",
                text.lines().count()
            );
        }
    }

    /// Each one is a module, because each one is imported rather than run.
    #[test]
    fn every_file_exports_something() {
        for (path, text) in sources() {
            assert!(
                text.contains("export "),
                "{path} exports nothing, so nothing can import it"
            );
        }
    }

    #[test]
    fn a_path_this_crate_does_not_carry_is_a_panic() {
        assert!(std::panic::catch_unwind(|| source("nowhere.js")).is_err());
    }

    /// The paragraphs of `text` that promise a draft keeps no one-time code,
    /// each on one line, with the comment marks that open a line of TOML, of
    /// JavaScript or of a doc block taken off.
    fn promises_of_no_code(text: &str) -> Vec<String> {
        let mut paragraphs = vec![String::new()];
        for line in text.lines() {
            let line = line
                .trim_start_matches(['#', '/', '*', ' ', '\t'])
                .trim_end();
            match paragraphs.last_mut() {
                Some(last) if !line.is_empty() => {
                    last.push(' ');
                    last.push_str(line);
                }
                _ => paragraphs.push(String::new()),
            }
        }
        paragraphs
            .into_iter()
            .filter(|paragraph| {
                let paragraph = paragraph.to_lowercase();
                paragraph.contains("one-time code") && paragraph.contains("draft")
            })
            .collect()
    }

    /// `isSecret` tells a code by the control that holds it, so a code in a
    /// plain box of the caller's own with no token reaches every draft. A
    /// document that promises a draft keeps no one-time code and leaves that
    /// out tells a caller writing from it that any box is safe, and its code
    /// goes into whatever the caller keeps across a reload. `AGENTS.md` made
    /// that promise alone, while the contract and the header of
    /// `task-flow.js` stated the exception.
    #[test]
    fn every_promise_of_a_draft_with_no_code_names_the_code_it_cannot_tell() {
        let root = concat!(env!("CARGO_MANIFEST_DIR"), "/../..");
        for path in [
            "AGENTS.md",
            "spec/components/task_flow.toml",
            "crates/noctua-design-runtime/src/task-flow.js",
        ] {
            let text = std::fs::read_to_string(format!("{root}/{path}"))
                .unwrap_or_else(|error| panic!("could not read {path}: {error}"));
            let promises = promises_of_no_code(&text);
            assert!(
                !promises.is_empty(),
                "{path} no longer says a draft keeps no one-time code, so this test holds nothing \
                 there: move it to where that is said now"
            );
            for promise in promises {
                assert!(
                    promise
                        .to_lowercase()
                        .contains("a control of the caller's own"),
                    "{path} promises a draft keeps no one-time code without saying that a code \
                     in a control of the caller's own that `isSecret` cannot tell is text, and \
                     reaches every draft:\n{promise}"
                );
            }
        }
    }
}
