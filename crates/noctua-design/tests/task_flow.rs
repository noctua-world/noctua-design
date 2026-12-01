//! What a `TaskFlow` renders, read off the Dioxus half's own markup.
//!
//! The conformance cases in `spec/components/task_flow.cases.toml` hold both
//! halves to the same answer in a browser. These hold the Dioxus half to it
//! with no browser and no Node, so a Rust-only contributor who changes how the
//! flow reads `current` or `done` hears about it from `cargo test`.

use dioxus::prelude::*;
use noctua_design::components::*;

fn render(app: fn() -> Element) -> String {
    let mut dom = VirtualDom::new(app);
    dom.rebuild_in_place();
    dioxus_ssr::render(&dom)
}

/// The opening tag of the first element carrying `marker`, so an assertion
/// reads one element's attributes rather than the whole document's.
fn tag<'a>(html: &'a str, marker: &str) -> &'a str {
    let at = html
        .find(marker)
        .unwrap_or_else(|| panic!("no `{marker}` in {html}"));
    let start = html[..at].rfind('<').expect("an opening tag");
    let end = at + html[at..].find('>').expect("a closing angle");
    &html[start..=end]
}

/// The text inside the first element carrying `marker`, up to its next tag.
fn text_of<'a>(html: &'a str, marker: &str) -> &'a str {
    let open = tag(html, marker);
    let at = html.find(open).expect("the tag is in the document") + open.len();
    let end = at + html[at..].find('<').expect("an element after the text");
    &html[at..end]
}

fn partway() -> Element {
    rsx! {
        TaskFlow {
            name: "signup",
            tasks: "Name\nLanguage\nEmail",
            current: "2",
            done: "1",
            list_label: "Tasks",
            progress_label: "Task {{current}} of {{total}}",
            done_label: "done",
            pending_label: "not started",
            continue_label: "Continue",
            back_label: "Back",
            "Fields"
        }
    }
}

/// The three states of a task, each on its own row, by attribute.
#[test]
fn the_list_says_which_task_is_done_current_and_still_to_come() {
    let html = render(partway);
    let root = tag(&html, "class=\"nd-task-flow\"");
    assert!(root.contains("data-nd-task-flow=\"signup\""), "{root}");
    assert!(root.contains("data-nd-current=\"2\""), "{root}");
    assert!(root.contains("data-nd-done=\"1\""), "{root}");

    let first = tag(&html, "data-nd-task=\"1\"");
    assert!(
        !first.contains("disabled"),
        "a done task can be gone back to: {first}"
    );
    assert!(!first.contains("aria-current"), "{first}");
    let second = tag(&html, "data-nd-task=\"2\"");
    assert!(second.contains("aria-current=\"step\""), "{second}");
    assert!(!second.contains("disabled"), "{second}");
    let third = tag(&html, "data-nd-task=\"3\"");
    assert!(
        third.contains("disabled"),
        "a task still to come is no tab stop: {third}"
    );

    assert_eq!(
        html.matches("class=\"nd-task-flow-item\" data-nd-state=\"done\"")
            .count(),
        1,
        "{html}"
    );
    assert_eq!(
        html.matches("class=\"nd-task-flow-mark\" data-nd-state=\"current\"")
            .count(),
        1,
        "{html}"
    );
}

/// The heading is the current task's name and the progress fills its two
/// numbers, which is the sentence that describes the heading.
#[test]
fn the_heading_names_the_current_task_and_the_progress_describes_it() {
    let html = render(partway);
    assert_eq!(text_of(&html, "class=\"nd-task-flow-heading\""), "Language");
    let heading = tag(&html, "class=\"nd-task-flow-heading\"");
    assert!(heading.contains("tabindex=\"-1\""), "{heading}");
    assert!(
        heading.contains("aria-describedby=\"nd-task-flow-signup-progress\""),
        "{heading}"
    );
    assert_eq!(
        text_of(&html, "id=\"nd-task-flow-signup-progress\""),
        "Task 2 of 3"
    );
}

/// A done task says `done_label`, one still to come `pending_label`, and the
/// current one nothing, since `aria-current` says it. The run is on every task,
/// so a caller that patches the page changes its text and inserts nothing.
#[test]
fn each_task_says_its_state_in_words() {
    let html = render(partway);
    let words: Vec<&str> = html
        .match_indices("class=\"nd-visually-hidden\">")
        .map(|(at, open)| {
            let from = at + open.len();
            &html[from..from + html[from..].find('<').expect("a closing tag")]
        })
        .collect();
    assert_eq!(words, ["done", "", "not started"], "{html}");
    assert!(
        tag(&html, "class=\"nd-task-flow-item\" data-nd-state=\"done\"")
            .contains("data-nd-done=\"true\""),
        "the tick is shown by the done task's attribute: {html}"
    );
    assert_eq!(html.matches("data-nd-done=\"true\"").count(), 1, "{html}");
}

/// A number is ASCII digits and nothing else, blank lines name no task, and
/// `done` is written back sorted, each number once.
#[test]
fn current_and_done_are_read_as_both_halves_read_them() {
    fn app() -> Element {
        rsx! {
            TaskFlow {
                name: "signup",
                tasks: "\nName\n\n  Language  \nEmail\n",
                current: "+2",
                done: "3, 1,1,x,+2,7",
                list_label: "Tasks",
                progress_label: "{{current}}/{{total}}",
                done_label: "done",
                continue_label: "Continue",
                back_label: "Back",
            }
        }
    }
    let html = render(app);
    let root = tag(&html, "class=\"nd-task-flow\"");
    assert!(root.contains("data-nd-current=\"1\""), "{root}");
    assert!(root.contains("data-nd-done=\"1,3\""), "{root}");
    assert_eq!(
        html.matches("class=\"nd-task-flow-go\"").count(),
        3,
        "{html}"
    );
    assert_eq!(text_of(&html, "class=\"nd-task-flow-name\""), "Name");
    assert_eq!(
        text_of(&html, "class=\"nd-task-flow-progress-text\""),
        "1/3"
    );
}

/// A number outside the list is the first task, not a heading with no name.
#[test]
fn a_number_outside_the_list_is_the_first_task() {
    fn outside() -> Element {
        rsx! {
            TaskFlow {
                name: "signup",
                tasks: "Name\nLanguage",
                current: "9",
                list_label: "Tasks",
                progress_label: "{{current}}/{{total}}",
                done_label: "done",
                continue_label: "Continue",
                back_label: "Back",
            }
        }
    }
    let html = render(outside);
    assert!(
        tag(&html, "class=\"nd-task-flow\"").contains("data-nd-current=\"1\""),
        "{html}"
    );
}

/// The back control's wrapper is always on the page, and hidden on the first
/// task, so moving on shows it by an attribute. `back_label` is required,
/// because a narrow box puts the list away and leaves the back control as the
/// only way back: a flow without one does not compile.
#[test]
fn the_back_control_is_hidden_on_the_first_task_alone() {
    fn first() -> Element {
        rsx! {
            TaskFlow {
                name: "signup",
                tasks: "Name\nLanguage",
                list_label: "Tasks",
                progress_label: "{{current}}/{{total}}",
                done_label: "done",
                continue_label: "Continue",
                back_label: "Back",
            }
        }
    }
    let html = render(first);
    assert!(
        tag(&html, "class=\"nd-task-flow-back\"").contains("hidden"),
        "{html}"
    );

    let html = render(partway);
    assert!(
        !tag(&html, "class=\"nd-task-flow-back\"").contains("hidden"),
        "{html}"
    );
    assert!(
        html.contains("type=\"submit\""),
        "the continue control submits: {html}"
    );
}

/// Only ASCII whitespace is trimmed, as the React half trims it. Rust's own
/// `trim` takes U+0085 and leaves U+FEFF, so `2` followed by U+0085 was task 2
/// here and task 1 in React, and a line of U+0085 alone was no task here and
/// one in React.
#[test]
fn only_ascii_whitespace_is_trimmed() {
    fn next_line() -> Element {
        rsx! {
            TaskFlow {
                name: "signup",
                tasks: "Name\n\u{85}\nEmail",
                current: "2\u{85}",
                list_label: "Tasks",
                progress_label: "{{current}}/{{total}}",
                done_label: "done",
                continue_label: "Continue",
                back_label: "Back",
            }
        }
    }

    fn byte_order_mark() -> Element {
        rsx! {
            TaskFlow {
                name: "signup",
                tasks: "Name\nEmail",
                current: "\u{feff}2",
                list_label: "Tasks",
                progress_label: "{{current}}/{{total}}",
                done_label: "done",
                continue_label: "Continue",
                back_label: "Back",
            }
        }
    }
    let html = render(next_line);
    assert!(
        tag(&html, "class=\"nd-task-flow\"").contains("data-nd-current=\"1\""),
        "{html}"
    );
    assert_eq!(
        html.matches("class=\"nd-task-flow-go\"").count(),
        3,
        "{html}"
    );
    assert!(
        tag(&render(byte_order_mark), "class=\"nd-task-flow\"").contains("data-nd-current=\"1\""),
    );
}
