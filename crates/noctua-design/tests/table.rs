//! What a `Table` asks for, read off the Dioxus half's own markup, and what a
//! caller of the release before this one wrote, compiled against this one.
//!
//! A patch reaches every caller of the release before it with no edit and no
//! warning (`AGENTS.md`, "Publishing"), so a caller's code of 0.4.2 has to
//! compile against it unchanged. `fit` came as a fourth `TableLayout` first,
//! and a 0.4.2 caller that named every layout in a `match`, or bound
//! `TableLayout::ALL` as three, stopped compiling. These hold that code, and
//! that `fit` is asked for with a prop of its own and written as the one value
//! the sheet and the script read.

use dioxus::prelude::*;
use noctua_design::components::*;

fn render(app: fn() -> Element) -> String {
    let mut dom = VirtualDom::new(app);
    dom.rebuild_in_place();
    dioxus_ssr::render(&dom)
}

/// The opening tag of the first element carrying `marker`.
fn tag<'a>(html: &'a str, marker: &str) -> &'a str {
    let at = html
        .find(marker)
        .unwrap_or_else(|| panic!("no `{marker}` in {html}"));
    let start = html[..at].rfind('<').expect("an opening tag");
    let end = at + html[at..].find('>').expect("a closing angle");
    &html[start..=end]
}

/// A settings page of 0.4.2 that names each layout, as a caller writes it.
/// A variant added to `TableLayout` is `E0004` here, and an `ALL` of another
/// length is `E0308`, at a patch that asked nothing of this code.
const fn named(layout: TableLayout) -> &'static str {
    match layout {
        TableLayout::Auto => "by the box",
        TableLayout::Scroll => "sideways",
        TableLayout::Stack => "stacked",
    }
}

#[test]
fn a_caller_of_0_4_2_that_names_every_layout_still_compiles() {
    let all: [TableLayout; 3] = TableLayout::ALL;
    let names = all.map(named);
    assert_eq!(names, ["by the box", "sideways", "stacked"]);
    assert_eq!(
        all.map(TableLayout::as_str),
        ["auto", "scroll", "stack"],
        "the values 0.4.2 wrote"
    );
}

/// `fit` writes `data-nd-layout="fit"` in place of the layout, whatever
/// `layout` says, and a table that does not ask writes its layout as 0.4.2 did.
#[test]
fn fit_is_written_in_place_of_the_layout() {
    fn asked() -> Element {
        rsx! {
            Table { name: "invoices", caption: "Invoices", layout: TableLayout::Stack, fit: true }
        }
    }
    fn not_asked() -> Element {
        rsx! {
            Table { name: "invoices", caption: "Invoices", layout: TableLayout::Stack }
        }
    }
    fn by_default() -> Element {
        rsx! {
            Table { name: "invoices", caption: "Invoices" }
        }
    }
    let table = |app| {
        let html = render(app);
        tag(&html, "data-nd-table=\"invoices\"").to_owned()
    };
    let asked = table(asked);
    assert!(asked.contains("data-nd-layout=\"fit\""), "{asked}");
    assert_eq!(asked.matches("data-nd-layout=").count(), 1, "{asked}");
    let not_asked = table(not_asked);
    assert!(
        not_asked.contains("data-nd-layout=\"stack\""),
        "{not_asked}"
    );
    let by_default = table(by_default);
    assert!(
        by_default.contains("data-nd-layout=\"auto\""),
        "{by_default}"
    );
}
