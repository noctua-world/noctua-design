//! What a `FooterLine` renders, read off the Dioxus half's own markup.
//!
//! A hover is not a notice (`NOCTUA.md §12.6`): what a pointer or a keyboard
//! is on changes with every movement, so the line's content is never a live
//! region, and a notice is the one part a screen reader is told about. The
//! browser suite asks the same of both halves in `tests/browser/footer.spec.js`
//! and `spec/components/footer_line.cases.toml`. These ask it of the Dioxus
//! half with no browser.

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

/// A live line with nothing to say keeps its status on the page, empty, and
/// what the pointer is on stays outside it.
#[test]
fn a_hover_is_never_in_a_live_region() {
    fn app() -> Element {
        rsx! {
            FooterLine { kind: FooterLineKind::Info, live: true,
                span { "Close the page" }
            }
        }
    }
    let html = render(app);
    let notice = tag(&html, "class=\"nd-footer-line-notice\"");
    assert!(notice.contains("role=\"status\""), "{notice}");
    let content = tag(&html, "class=\"nd-footer-line-content\"");
    assert!(
        !content.contains("role="),
        "the content is no live region: {content}"
    );
    assert_eq!(html.matches("role=").count(), 1, "one live region: {html}");
    let after = html.find(notice).expect("the notice") + notice.len();
    assert!(
        html[after..].starts_with("</div>"),
        "the status is empty until a notice: {html}"
    );
    assert!(
        !tag(&html, "class=\"nd-footer-line\"").contains("data-nd-notice"),
        "{html}"
    );
}

/// A notice is drawn in the status, after the info glyph, and the line says
/// it holds one, which is what puts the content away on a line of one line.
#[test]
fn a_notice_is_said_in_the_status_after_the_info_glyph() {
    fn app() -> Element {
        rsx! {
            FooterLine {
                kind: FooterLineKind::Info,
                live: true,
                notice: "The setting was saved.",
                span { "Close the page" }
            }
        }
    }
    let html = render(app);
    let line = tag(&html, "class=\"nd-footer-line\"");
    assert!(line.contains("data-nd-notice=\"true\""), "{line}");
    let notice = tag(&html, "class=\"nd-footer-line-notice\"");
    let from = html.find(notice).expect("the notice");
    let to = from
        + html[from..]
            .find("class=\"nd-footer-line-content\"")
            .expect("the content");
    let part = &html[from..to];
    assert!(part.contains("data-nd-icon=\"info\""), "{part}");
    assert!(part.contains("The setting was saved."), "{part}");
    assert!(!part.contains("Close the page"), "{part}");
    let content = &html[to..];
    assert!(content.contains("Close the page"), "{content}");
}

/// A notice on a line that is not live is drawn, and no part is a status.
#[test]
fn a_notice_without_live_is_drawn_and_not_announced() {
    fn app() -> Element {
        rsx! {
            FooterLine { kind: FooterLineKind::Info, notice: "Saved.", "Close the page" }
        }
    }
    let html = render(app);
    assert!(html.contains("class=\"nd-footer-line-notice\""), "{html}");
    assert!(!html.contains("role="), "{html}");
}

/// An empty notice is no notice: no part, no attribute, and the content stays.
#[test]
fn an_empty_notice_is_no_notice() {
    fn app() -> Element {
        rsx! {
            FooterLine { kind: FooterLineKind::Info, notice: "", "Close the page" }
        }
    }
    let html = render(app);
    assert!(!html.contains("nd-footer-line-notice"), "{html}");
    assert!(!html.contains("data-nd-notice"), "{html}");
}
