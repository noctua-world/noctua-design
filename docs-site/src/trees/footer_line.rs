//! `FooterLine`, as trees.
//!
//! One entry per example in `examples::FOOTER_LINE`, in the same order. The
//! caption is repeated here so the pairing is pinned to something a
//! reader can check: `every_example_has_a_tree` reads it against
//! the table's own, and a tree that slid a row apart fails there rather
//! than drawing the wrong picture.

use noctua_design_i18n::Key;

use crate::tree::{Node, Value};
use crate::trees::Tree;

/// What the page turns an expandable line with: the stage it is in, and the
/// control's two names. See `enhanceLineExpanders` in
/// `docs-site/assets/shell.js`, which plays the caller's part.
pub(super) const EXPAND: &[(&str, Value)] = &[
    ("class", Value::Text("nd-example-expand")),
    (
        "data-nd-expand-label",
        Value::Message(Key::ExampleFooterExpand),
    ),
    (
        "data-nd-collapse-label",
        Value::Message(Key::ExampleFooterCollapse),
    ),
];

/// What a pointer is on, as an info line shows it: its glyph and what it says.
const HOVER: Node = Node::Element {
    tag: "span",
    attributes: &[("class", Value::Text("nd-example-run"))],
    children: &[
        Node::Component {
            name: "Icon",
            props: &[
                ("icon", Value::Text("mouse-pointer")),
                ("size", Value::Text("small")),
            ],
            children: &[],
        },
        Node::Element {
            tag: "span",
            attributes: &[],
            children: &[Node::Text(Value::Message(Key::ExampleFooterHover))],
        },
    ],
};

/// What the keyboard is on, as an info line shows it.
const SELECTION: Node = Node::Element {
    tag: "span",
    attributes: &[("class", Value::Text("nd-example-run"))],
    children: &[
        Node::Component {
            name: "Icon",
            props: &[
                ("icon", Value::Text("keyboard")),
                ("size", Value::Text("small")),
            ],
            children: &[],
        },
        Node::Element {
            tag: "span",
            attributes: &[],
            children: &[Node::Text(Value::Message(Key::ExampleFooterSelection))],
        },
    ],
};

/// Every `FooterLine` example. 5 of them.
pub(crate) const EXAMPLES: &[Tree] = &[
    (
        r"FooterLine { kind: FooterLineKind::Modeline } / FooterLine { kind: FooterLineKind::Info } / FooterLine { kind: FooterLineKind::Prompt }",
        &[Node::Component {
            name: "Footer",
            props: &[("label", Value::Message(Key::ExampleFooterLabel))],
            children: &[
                Node::Component {
                    name: "FooterLine",
                    props: &[("kind", Value::Text("modeline"))],
                    children: &[Node::Element {
                        tag: "span",
                        attributes: &[],
                        children: &[Node::Text(Value::Message(Key::ExampleFooterModeline))],
                    }],
                },
                Node::Component {
                    name: "FooterLine",
                    props: &[("kind", Value::Text("info"))],
                    children: &[Node::Element {
                        tag: "span",
                        attributes: &[],
                        children: &[Node::Text(Value::Message(Key::ExampleFooterInfo))],
                    }],
                },
                Node::Component {
                    name: "FooterLine",
                    props: &[("kind", Value::Text("prompt"))],
                    children: &[Node::Element {
                        tag: "span",
                        attributes: &[],
                        children: &[Node::Text(Value::Message(Key::ExampleFooterPrompt))],
                    }],
                },
            ],
        }],
    ),
    (
        r#"FooterLine { kind: FooterLineKind::Info, expandable: true, expand_label: "…", collapse_label: "…", action: "…" }"#,
        &[Node::Element {
            tag: "div",
            attributes: EXPAND,
            children: &[Node::Component {
                name: "Footer",
                props: &[("label", Value::Message(Key::ExampleFooterLabel))],
                children: &[Node::Component {
                    name: "FooterLine",
                    props: &[
                        ("kind", Value::Text("info")),
                        ("expandable", Value::Bool(true)),
                        ("expand_label", Value::Message(Key::ExampleFooterExpand)),
                        ("collapse_label", Value::Message(Key::ExampleFooterCollapse)),
                        ("action", Value::Text("example-footer-expand")),
                    ],
                    children: &[
                        Node::Component {
                            name: "Icon",
                            props: &[
                                ("icon", Value::Text("info")),
                                ("size", Value::Text("small")),
                            ],
                            children: &[],
                        },
                        Node::Element {
                            tag: "span",
                            attributes: &[("class", Value::Text("nd-example-run"))],
                            children: &[
                                Node::Component {
                                    name: "Icon",
                                    props: &[
                                        ("icon", Value::Text("mouse-pointer")),
                                        ("size", Value::Text("small")),
                                    ],
                                    children: &[],
                                },
                                Node::Element {
                                    tag: "span",
                                    attributes: &[],
                                    children: &[Node::Text(Value::Message(
                                        Key::ExampleFooterHover,
                                    ))],
                                },
                            ],
                        },
                        Node::Element {
                            tag: "span",
                            attributes: &[("class", Value::Text("nd-example-run"))],
                            children: &[
                                Node::Component {
                                    name: "Icon",
                                    props: &[
                                        ("icon", Value::Text("keyboard")),
                                        ("size", Value::Text("small")),
                                    ],
                                    children: &[],
                                },
                                Node::Element {
                                    tag: "span",
                                    attributes: &[],
                                    children: &[Node::Text(Value::Message(
                                        Key::ExampleFooterSelection,
                                    ))],
                                },
                            ],
                        },
                    ],
                }],
            }],
        }],
    ),
    (
        r"FooterLine { kind: FooterLineKind::Info, expandable: true, expanded: true, … }",
        &[Node::Element {
            tag: "div",
            attributes: EXPAND,
            children: &[Node::Component {
                name: "Footer",
                props: &[("label", Value::Message(Key::ExampleFooterLabel))],
                children: &[Node::Component {
                    name: "FooterLine",
                    props: &[
                        ("kind", Value::Text("info")),
                        ("expandable", Value::Bool(true)),
                        ("expand_label", Value::Message(Key::ExampleFooterExpand)),
                        ("collapse_label", Value::Message(Key::ExampleFooterCollapse)),
                        ("expanded", Value::Bool(true)),
                        ("action", Value::Text("example-footer-collapse")),
                    ],
                    children: &[
                        Node::Component {
                            name: "Icon",
                            props: &[
                                ("icon", Value::Text("info")),
                                ("size", Value::Text("small")),
                            ],
                            children: &[],
                        },
                        Node::Element {
                            tag: "span",
                            attributes: &[("class", Value::Text("nd-example-run"))],
                            children: &[
                                Node::Component {
                                    name: "Icon",
                                    props: &[
                                        ("icon", Value::Text("mouse-pointer")),
                                        ("size", Value::Text("small")),
                                    ],
                                    children: &[],
                                },
                                Node::Element {
                                    tag: "span",
                                    attributes: &[],
                                    children: &[Node::Text(Value::Message(
                                        Key::ExampleFooterHover,
                                    ))],
                                },
                            ],
                        },
                        Node::Element {
                            tag: "span",
                            attributes: &[("class", Value::Text("nd-example-run"))],
                            children: &[
                                Node::Component {
                                    name: "Icon",
                                    props: &[
                                        ("icon", Value::Text("keyboard")),
                                        ("size", Value::Text("small")),
                                    ],
                                    children: &[],
                                },
                                Node::Element {
                                    tag: "span",
                                    attributes: &[],
                                    children: &[Node::Text(Value::Message(
                                        Key::ExampleFooterSelection,
                                    ))],
                                },
                            ],
                        },
                    ],
                }],
            }],
        }],
    ),
    (
        r#"FooterLine { kind: FooterLineKind::Info, live: true, notice: "…" }"#,
        // THE NOTICE TAKES THE LINE. What the pointer is on is still in the
        // line, put away until the notice is gone, and never announced.
        &[Node::Component {
            name: "Footer",
            props: &[("label", Value::Message(Key::ExampleFooterLabel))],
            children: &[Node::Component {
                name: "FooterLine",
                props: &[
                    ("kind", Value::Text("info")),
                    ("live", Value::Bool(true)),
                    ("notice", Value::Message(Key::ExampleFooterNotice)),
                ],
                children: &[
                    Node::Component {
                        name: "Icon",
                        props: &[
                            ("icon", Value::Text("info")),
                            ("size", Value::Text("small")),
                        ],
                        children: &[],
                    },
                    HOVER,
                ],
            }],
        }],
    ),
    (
        r#"FooterLine { kind: FooterLineKind::Info, live: true, notice: "…", expandable: true, expanded: true, … }"#,
        // EXPANDED, THE NOTICE KEEPS THE FIRST LINE and the content stands
        // under it. The notice brings the info glyph, so the content leaves
        // its own out.
        &[Node::Element {
            tag: "div",
            attributes: EXPAND,
            children: &[Node::Component {
                name: "Footer",
                props: &[("label", Value::Message(Key::ExampleFooterLabel))],
                children: &[Node::Component {
                    name: "FooterLine",
                    props: &[
                        ("kind", Value::Text("info")),
                        ("live", Value::Bool(true)),
                        ("notice", Value::Message(Key::ExampleFooterNotice)),
                        ("expandable", Value::Bool(true)),
                        ("expand_label", Value::Message(Key::ExampleFooterExpand)),
                        ("collapse_label", Value::Message(Key::ExampleFooterCollapse)),
                        ("expanded", Value::Bool(true)),
                        ("action", Value::Text("example-footer-notice")),
                    ],
                    children: &[HOVER, SELECTION],
                }],
            }],
        }],
    ),
];
