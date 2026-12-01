//! `TaskFlow`, as trees.
//!
//! One entry per example in `examples::TASK_FLOW`, in the same order. The
//! caption is repeated here so the pairing is pinned to something a
//! reader can check: `every_example_has_a_tree` reads it against
//! the table's own, and a tree that slid a row apart fails there rather
//! than drawing the wrong picture.
//!
//! # The page is the caller
//!
//! A flow keeps nothing, so every example stands in `nd-example-tasks`, which
//! `enhanceTaskFlowHosts` in `docs-site/assets/shell.js` reads as a caller
//! would: it keeps the task, the done tasks and each task's draft in the
//! tab's session storage, and draws the flow again when it moves. The stage
//! carries the three sentences that drawing needs. The children hold every
//! task's controls, and the page shows the current task's and takes the
//! others out of the form.

use noctua_design_i18n::Key;

use crate::tree::{Node, Value};
use crate::trees::Tree;

/// The three tasks every example walks, one name per line.
pub(super) const TASKS: Value = Value::Template(
    "{name}\n{email}\n{password}",
    &[
        ("name", Value::Message(Key::ExampleTaskFlowName)),
        ("email", Value::Message(Key::ExampleTaskFlowEmail)),
        ("password", Value::Message(Key::ExampleTaskFlowPassword)),
    ],
);

/// What the page draws a moved flow with: the three sentences of the flow's
/// own props that a state fills in.
macro_rules! stage {
    ($class:literal) => {
        &[
            ("class", Value::Text($class)),
            (
                "data-nd-progress-label",
                Value::Message(Key::ExampleTaskFlowProgress),
            ),
            (
                "data-nd-done-label",
                Value::Message(Key::ExampleTaskFlowDone),
            ),
            (
                "data-nd-pending-label",
                Value::Message(Key::ExampleTaskFlowPending),
            ),
        ]
    };
}
pub(super) use stage;

/// The controls of the three tasks, for the flow named `$flow`, with the task
/// numbered `$shown` on the page and the other two hidden and out of the form.
///
/// Each field takes the flow's name before its own, because an `Input`'s id is
/// its name and a page holds several flows.
macro_rules! tasks {
    ($flow:literal, 1) => {
        &[
            tasks!(@shown $flow, "1", "-name", "text", "nickname", Key::ExampleTaskFlowDisplayName),
            tasks!(@hidden $flow, "2", "-email", "email", "email", Key::ExampleTaskFlowAddress),
            tasks!(@hidden $flow, "3", "-password", "password", "new-password",
                Key::ExampleTaskFlowNewPassword, REVEAL),
        ]
    };
    ($flow:literal, 2) => {
        &[
            tasks!(@hidden $flow, "1", "-name", "text", "nickname", Key::ExampleTaskFlowDisplayName),
            tasks!(@shown $flow, "2", "-email", "email", "email", Key::ExampleTaskFlowAddress),
            tasks!(@hidden $flow, "3", "-password", "password", "new-password",
                Key::ExampleTaskFlowNewPassword, REVEAL),
        ]
    };
    (@shown $flow:literal, $number:literal, $suffix:literal, $kind:literal, $fill:literal,
        $label:expr $(, $reveal:ident)?) => {
        tasks!(@task $flow, $suffix, $kind, $fill, $label, &[
            ("class", Value::Text("nd-example-task")),
            ("data-nd-example-task", Value::Text($number)),
        ] $(, $reveal)?)
    };
    (@hidden $flow:literal, $number:literal, $suffix:literal, $kind:literal, $fill:literal,
        $label:expr $(, $reveal:ident)?) => {
        tasks!(@task $flow, $suffix, $kind, $fill, $label, &[
            ("class", Value::Text("nd-example-task")),
            ("data-nd-example-task", Value::Text($number)),
            ("hidden", Value::Bool(true)),
            ("disabled", Value::Bool(true)),
        ] $(, $reveal)?)
    };
    (@task $flow:literal, $suffix:literal, $kind:literal, $fill:literal, $label:expr,
        $attributes:expr) => {
        tasks!(@input $flow, $suffix, $kind, $fill, $label, $attributes, [])
    };
    // A PASSWORD CAN BE SHOWN, as `Input` asks of every password, so the
    // examples hold the flow to a box that stops being `type="password"`.
    (@task $flow:literal, $suffix:literal, $kind:literal, $fill:literal, $label:expr,
        $attributes:expr, REVEAL) => {
        tasks!(@input $flow, $suffix, $kind, $fill, $label, $attributes, [
            ("reveal_label", Value::Message(Key::ExampleInputReveal)),
            ("conceal_label", Value::Message(Key::ExampleInputConceal)),
        ])
    };
    (@input $flow:literal, $suffix:literal, $kind:literal, $fill:literal, $label:expr,
        $attributes:expr, [$($extra:expr,)*]) => {
        Node::Element {
            tag: "fieldset",
            attributes: $attributes,
            children: &[Node::Component {
                name: "Input",
                props: &[
                    ("name", Value::Text(concat!($flow, $suffix))),
                    ("label", Value::Message($label)),
                    ("kind", Value::Text($kind)),
                    ("autocomplete", Value::Text($fill)),
                    $($extra,)*
                ],
                children: &[],
            }],
        }
    };
}
pub(super) use tasks;

/// Every `TaskFlow` example. 4 of them.
pub(crate) const EXAMPLES: &[Tree] = &[
    (
        r#"TaskFlow { name: "…", tasks: "…", list_label: "…", progress_label: "…", done_label: "…", continue_label: "…", back_label: "…", … }"#,
        &[Node::Element {
            tag: "div",
            attributes: stage!("nd-example-tasks"),
            children: &[Node::Component {
                name: "TaskFlow",
                props: &[
                    ("name", Value::Text("example-task-flow-basic")),
                    ("tasks", TASKS),
                    ("list_label", Value::Message(Key::ExampleTaskFlowList)),
                    (
                        "progress_label",
                        Value::Message(Key::ExampleTaskFlowProgress),
                    ),
                    ("done_label", Value::Message(Key::ExampleTaskFlowDone)),
                    (
                        "continue_label",
                        Value::Message(Key::ExampleTaskFlowContinue),
                    ),
                    ("back_label", Value::Message(Key::ExampleTaskFlowBack)),
                ],
                children: tasks!("example-task-flow-basic", 1),
            }],
        }],
    ),
    (
        r#"TaskFlow { current: "2", done: "1", pending_label: "…", back_label: "…", … }"#,
        &[Node::Element {
            tag: "div",
            attributes: stage!("nd-example-tasks"),
            children: &[Node::Component {
                name: "TaskFlow",
                props: &[
                    ("name", Value::Text("example-task-flow-partway")),
                    ("tasks", TASKS),
                    ("current", Value::Text("2")),
                    ("done", Value::Text("1")),
                    ("list_label", Value::Message(Key::ExampleTaskFlowList)),
                    (
                        "progress_label",
                        Value::Message(Key::ExampleTaskFlowProgress),
                    ),
                    ("done_label", Value::Message(Key::ExampleTaskFlowDone)),
                    ("pending_label", Value::Message(Key::ExampleTaskFlowPending)),
                    (
                        "continue_label",
                        Value::Message(Key::ExampleTaskFlowContinue),
                    ),
                    ("back_label", Value::Message(Key::ExampleTaskFlowBack)),
                ],
                children: tasks!("example-task-flow-partway", 2),
            }],
        }],
    ),
    (
        r"TaskFlow { … } in a narrow box",
        &[Node::Element {
            tag: "div",
            attributes: stage!("nd-example-tasks nd-example-narrow"),
            children: &[Node::Component {
                name: "TaskFlow",
                props: &[
                    ("name", Value::Text("example-task-flow-narrow")),
                    ("tasks", TASKS),
                    ("current", Value::Text("2")),
                    ("done", Value::Text("1")),
                    ("list_label", Value::Message(Key::ExampleTaskFlowList)),
                    (
                        "progress_label",
                        Value::Message(Key::ExampleTaskFlowProgress),
                    ),
                    ("done_label", Value::Message(Key::ExampleTaskFlowDone)),
                    ("pending_label", Value::Message(Key::ExampleTaskFlowPending)),
                    (
                        "continue_label",
                        Value::Message(Key::ExampleTaskFlowContinue),
                    ),
                    ("back_label", Value::Message(Key::ExampleTaskFlowBack)),
                ],
                children: tasks!("example-task-flow-narrow", 2),
            }],
        }],
    ),
    (
        r#"TaskFlow { current: "2", done: "1", Input { error: "…", … } }"#,
        // THE CALLER REFUSED THE ANSWER. Whether a task is done is the
        // caller's to decide, so this flow stays on its task and the field
        // says why. No page keeps it, because it is a picture of one state.
        &[Node::Component {
            name: "TaskFlow",
            props: &[
                ("name", Value::Text("example-task-flow-refused")),
                ("tasks", TASKS),
                ("current", Value::Text("2")),
                ("done", Value::Text("1")),
                ("list_label", Value::Message(Key::ExampleTaskFlowList)),
                (
                    "progress_label",
                    Value::Message(Key::ExampleTaskFlowProgress),
                ),
                ("done_label", Value::Message(Key::ExampleTaskFlowDone)),
                (
                    "continue_label",
                    Value::Message(Key::ExampleTaskFlowContinue),
                ),
                ("back_label", Value::Message(Key::ExampleTaskFlowBack)),
            ],
            children: &[Node::Component {
                name: "Input",
                props: &[
                    ("name", Value::Text("example-task-flow-refused-email")),
                    ("label", Value::Message(Key::ExampleTaskFlowAddress)),
                    ("kind", Value::Text("email")),
                    ("autocomplete", Value::Text("email")),
                    ("value", Value::Data("ada.example.com")),
                    ("error", Value::Message(Key::ExampleTaskFlowRefusal)),
                ],
                children: &[],
            }],
        }],
    ),
];
