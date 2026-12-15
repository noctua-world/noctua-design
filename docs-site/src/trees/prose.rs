//! `Prose`, as trees.
//!
//! One entry per example in `examples::PROSE`, in the same order. The
//! caption is repeated here so the pairing is pinned to something a
//! reader can check: `every_example_has_a_tree` reads it against
//! the table's own, and a tree that slid a row apart fails there rather
//! than drawing the wrong picture.

use noctua_design_i18n::Key;

use crate::tree::{Each, Node, Value};
use crate::trees::Tree;

/// Every `Prose` example. 6 of them.
pub(crate) const EXAMPLES: &[Tree] = &[
    (
        r"Prose { … }",
        &[Node::Component {
            name: "Prose",
            props: &[],
            children: &[
                Node::Component {
                    name: "Heading",
                    props: &[("level", Value::Text("3")), ("size", Value::Text("h3"))],
                    children: &[Node::Text(Value::Message(Key::ExampleHeadingSection))],
                },
                Node::Component {
                    name: "Paragraph",
                    props: &[],
                    children: &[Node::Text(Value::Message(Key::ExampleListLong))],
                },
                Node::Component {
                    name: "Paragraph",
                    props: &[],
                    children: &[Node::Text(Value::Message(Key::ExampleListLong))],
                },
            ],
        }],
    ),
    (
        r"Prose { measure: ProseMeasure::Lead, … }",
        &[Node::Component {
            name: "Prose",
            props: &[("measure", Value::Text("lead"))],
            children: &[Node::Component {
                name: "Paragraph",
                props: &[("size", Value::Text("lead"))],
                children: &[Node::Text(Value::Message(Key::ExampleListLong))],
            }],
        }],
    ),
    (
        r"Prose { measure: ProseMeasure::None, … }",
        &[Node::Component {
            name: "Prose",
            props: &[("measure", Value::Text("none"))],
            children: &[Node::Component {
                name: "Paragraph",
                props: &[],
                children: &[Node::Text(Value::Message(Key::ExampleListLong))],
            }],
        }],
    ),
    (
        r"A whole reading column",
        &[Node::Component {
            name: "Prose",
            props: &[],
            children: &[
                Node::Component {
                    name: "Heading",
                    props: &[("level", Value::Text("3")), ("size", Value::Text("h3"))],
                    children: &[Node::Text(Value::Message(Key::ExampleHeadingSection))],
                },
                Node::Component {
                    name: "Paragraph",
                    props: &[],
                    children: &[Node::Text(Value::Message(Key::ExampleListLong))],
                },
                Node::Component {
                    name: "List",
                    props: &[("spacing", Value::Text("tight"))],
                    children: &[
                        Node::Component {
                            name: "ListItem",
                            props: &[],
                            children: &[Node::Text(Value::Message(Key::ExampleListOne))],
                        },
                        Node::Component {
                            name: "ListItem",
                            props: &[],
                            children: &[Node::Text(Value::Message(Key::ExampleListTwo))],
                        },
                    ],
                },
                Node::Component {
                    name: "Blockquote",
                    props: &[],
                    children: &[Node::Component {
                        name: "Paragraph",
                        props: &[],
                        children: &[Node::Text(Value::Message(Key::ExampleQuoteShort))],
                    }],
                },
            ],
        }],
    ),
    // THE CLOSED MARKDOWN SUBSET, EVERY CONSTRUCT OF IT, as the interface draws
    // a help page: headings, paragraphs, emphasis, strong, inline code, a link,
    // a nested list, a quotation, a block of code, a table and a break. It is
    // the fixture a change to any of them is looked at against.
    (
        r"Prose { flow: true, … } — every construct of the Markdown subset",
        &[Node::Component {
            name: "Prose",
            props: &[("flow", Value::Bool(true))],
            children: &[
                // `#` and `##` are this column's third and fourth levels: the
                // page around it owns the first two.
                Node::Component {
                    name: "Heading",
                    props: &[("level", Value::Text("3")), ("size", Value::Text("h3"))],
                    children: &[Node::Text(Value::Message(Key::ExampleProseFlowHeading))],
                },
                // A paragraph, and inline code.
                Node::Component {
                    name: "Paragraph",
                    props: &[],
                    children: &[
                        Node::Text(Value::Join(&[
                            Value::Message(Key::ExampleProseFlowPress),
                            Value::Text(" "),
                        ])),
                        Node::Component {
                            name: "Code",
                            props: &[("class", Value::Text("nd-identifier"))],
                            children: &[Node::Text(Value::Data("Leader h"))],
                        },
                        Node::Text(Value::Data(".")),
                    ],
                },
                // Emphasis and strong.
                Node::Component {
                    name: "Paragraph",
                    props: &[],
                    children: &[
                        Node::Text(Value::Join(&[
                            Value::Message(Key::ExampleProseFlowQuick),
                            Value::Text(" "),
                        ])),
                        Node::Component {
                            name: "Em",
                            props: &[],
                            children: &[Node::Text(Value::Message(Key::ExampleProseFlowQuickEm))],
                        },
                        Node::Text(Value::Join(&[
                            Value::Data(". "),
                            Value::Message(Key::ExampleProseFlowEscape),
                            Value::Text(" "),
                        ])),
                        Node::Component {
                            name: "Strong",
                            props: &[],
                            children: &[Node::Text(Value::Message(
                                Key::ExampleProseFlowEscapeStrong,
                            ))],
                        },
                        Node::Text(Value::Data(".")),
                    ],
                },
                // A link.
                Node::Component {
                    name: "Paragraph",
                    props: &[],
                    children: &[
                        Node::Text(Value::Join(&[
                            Value::Message(Key::ExampleProseFlowLinkLead),
                            Value::Text(" "),
                        ])),
                        Node::Component {
                            name: "Link",
                            props: &[("href", Value::Text("../key-capture/"))],
                            children: &[Node::Text(Value::Message(Key::ExampleProseFlowLink))],
                        },
                        Node::Text(Value::Data(".")),
                    ],
                },
                Node::Component {
                    name: "Heading",
                    props: &[("level", Value::Text("4")), ("size", Value::Text("h4"))],
                    children: &[Node::Text(Value::Message(Key::ExampleProseFlowMenu))],
                },
                // A list, with a list inside one of its items.
                Node::Component {
                    name: "List",
                    props: &[],
                    children: &[
                        Node::Component {
                            name: "ListItem",
                            props: &[],
                            children: &[
                                Node::Component {
                                    name: "Code",
                                    props: &[("class", Value::Text("nd-identifier"))],
                                    children: &[Node::Text(Value::Data("h"))],
                                },
                                Node::Text(Value::Join(&[
                                    Value::Text(" "),
                                    Value::Message(Key::ExampleProseFlowHelp),
                                ])),
                            ],
                        },
                        Node::Component {
                            name: "ListItem",
                            props: &[],
                            children: &[
                                Node::Component {
                                    name: "Code",
                                    props: &[("class", Value::Text("nd-identifier"))],
                                    children: &[Node::Text(Value::Data("d"))],
                                },
                                Node::Text(Value::Join(&[
                                    Value::Text(" "),
                                    Value::Message(Key::ExampleProseFlowDev),
                                ])),
                                Node::Component {
                                    name: "List",
                                    props: &[],
                                    children: &[
                                        Node::Component {
                                            name: "ListItem",
                                            props: &[],
                                            children: &[Node::Text(Value::Message(
                                                Key::ExampleProseFlowLogs,
                                            ))],
                                        },
                                        Node::Component {
                                            name: "ListItem",
                                            props: &[],
                                            children: &[Node::Text(Value::Message(
                                                Key::ExampleProseFlowRegistries,
                                            ))],
                                        },
                                    ],
                                },
                            ],
                        },
                        Node::Component {
                            name: "ListItem",
                            props: &[],
                            children: &[
                                Node::Component {
                                    name: "Code",
                                    props: &[("class", Value::Text("nd-identifier"))],
                                    children: &[Node::Text(Value::Data("q"))],
                                },
                                Node::Text(Value::Join(&[
                                    Value::Text(" "),
                                    Value::Message(Key::ExampleProseFlowClose),
                                ])),
                            ],
                        },
                    ],
                },
                // A quotation.
                Node::Component {
                    name: "Blockquote",
                    props: &[],
                    children: &[Node::Component {
                        name: "Paragraph",
                        props: &[],
                        children: &[Node::Text(Value::Message(Key::ExampleProseFlowQuote))],
                    }],
                },
                // A fenced block of code.
                Node::Component {
                    name: "CodeBlock",
                    props: &[
                        (
                            "code",
                            Value::Data(
                                "[leader]\nchord = \"Alt+Super+Space\"\nmenu = [\"h\", \"d\", \"q\"]",
                            ),
                        ),
                        ("language", Value::Text("toml")),
                    ],
                    children: &[],
                },
                // A table.
                Node::Component {
                    name: "Table",
                    props: &[
                        ("name", Value::Text("prose-keys")),
                        ("caption", Value::Message(Key::ExampleProseFlowCaption)),
                    ],
                    children: &[
                        Node::Component {
                            name: "TableColumn",
                            props: &[("name", Value::Text("key")), ("width", Value::Text("fit"))],
                            children: &[],
                        },
                        Node::Component {
                            name: "TableColumn",
                            props: &[("name", Value::Text("opens"))],
                            children: &[],
                        },
                        Node::Component {
                            name: "TableSection",
                            props: &[("kind", Value::Text("head"))],
                            children: &[Node::Component {
                                name: "TableRow",
                                props: &[],
                                children: &[
                                    Node::Component {
                                        name: "TableHeaderCell",
                                        props: &[("column", Value::Text("key"))],
                                        children: &[Node::Text(Value::Message(
                                            Key::ExampleProseFlowColKey,
                                        ))],
                                    },
                                    Node::Component {
                                        name: "TableHeaderCell",
                                        props: &[("column", Value::Text("opens"))],
                                        children: &[Node::Text(Value::Message(
                                            Key::ExampleProseFlowColOpens,
                                        ))],
                                    },
                                ],
                            }],
                        },
                        Node::Component {
                            name: "TableSection",
                            props: &[],
                            children: &[Node::Each {
                                over: Each::Rows(&[
                                    &[
                                        Value::Data("h"),
                                        Value::Message(Key::ExampleProseFlowHelpPage),
                                    ],
                                    &[
                                        Value::Data("d"),
                                        Value::Message(Key::ExampleProseFlowDevPages),
                                    ],
                                    &[
                                        Value::Data("q"),
                                        Value::Message(Key::ExampleProseFlowClosePage),
                                    ],
                                ]),
                                body: &[Node::Component {
                                    name: "TableRow",
                                    props: &[],
                                    children: &[
                                        Node::Component {
                                            name: "TableHeaderCell",
                                            props: &[
                                                ("scope", Value::Text("row")),
                                                ("column", Value::Text("key")),
                                                ("class", Value::Text("nd-identifier")),
                                            ],
                                            children: &[Node::Text(Value::Bound(0))],
                                        },
                                        Node::Component {
                                            name: "TableCell",
                                            props: &[("column", Value::Text("opens"))],
                                            children: &[Node::Text(Value::Bound(1))],
                                        },
                                    ],
                                }],
                            }],
                        },
                    ],
                },
                // A break, and the paragraph after it.
                Node::Component {
                    name: "Divider",
                    props: &[],
                    children: &[],
                },
                Node::Component {
                    name: "Paragraph",
                    props: &[],
                    children: &[Node::Text(Value::Message(Key::ExampleProseFlowEnd))],
                },
            ],
        }],
    ),
    // ROOM FOR WHAT IS WIDER THAN A LINE: a table of more columns than the
    // measure holds, a line of code longer than it, a short block that stays
    // at it, and a picture with a sentence under it. The column stands in a
    // box that takes the stage's width, because a wide column needs a width
    // of its own and a stage gives its children theirs.
    (
        r"Prose { wide: true, flow: true, … }",
        &[Node::Element {
            tag: "div",
            attributes: &[("class", Value::Text("nd-example-column"))],
            children: &[Node::Component {
                name: "Prose",
                props: &[("wide", Value::Bool(true)), ("flow", Value::Bool(true))],
                children: &[
                    Node::Component {
                        name: "Heading",
                        props: &[("level", Value::Text("3")), ("size", Value::Text("h3"))],
                        children: &[Node::Text(Value::Message(Key::ExampleProseWideHeading))],
                    },
                    Node::Component {
                        name: "Paragraph",
                        props: &[],
                        children: &[Node::Text(Value::Message(Key::ExampleProseWideLead))],
                    },
                    // Four columns that do not wrap: wider than the measure,
                    // and narrower than the stage of a wide window.
                    Node::Component {
                        name: "Table",
                        props: &[
                            ("name", Value::Text("prose-wide")),
                            ("caption", Value::Message(Key::ExampleProseWideCaption)),
                        ],
                        children: &[
                            Node::Component {
                                name: "TableColumn",
                                props: &[("name", Value::Text("action"))],
                                children: &[],
                            },
                            Node::Component {
                                name: "TableColumn",
                                props: &[("name", Value::Text("linux"))],
                                children: &[],
                            },
                            Node::Component {
                                name: "TableColumn",
                                props: &[("name", Value::Text("macos"))],
                                children: &[],
                            },
                            Node::Component {
                                name: "TableColumn",
                                props: &[("name", Value::Text("windows"))],
                                children: &[],
                            },
                            Node::Component {
                                name: "TableSection",
                                props: &[("kind", Value::Text("head"))],
                                children: &[Node::Component {
                                    name: "TableRow",
                                    props: &[],
                                    children: &[
                                        Node::Component {
                                            name: "TableHeaderCell",
                                            props: &[("column", Value::Text("action"))],
                                            children: &[Node::Text(Value::Message(
                                                Key::ExampleProseWideColAction,
                                            ))],
                                        },
                                        Node::Component {
                                            name: "TableHeaderCell",
                                            props: &[
                                                ("column", Value::Text("linux")),
                                                ("class", Value::Text("nd-identifier")),
                                            ],
                                            children: &[Node::Text(Value::Data("Linux"))],
                                        },
                                        Node::Component {
                                            name: "TableHeaderCell",
                                            props: &[
                                                ("column", Value::Text("macos")),
                                                ("class", Value::Text("nd-identifier")),
                                            ],
                                            children: &[Node::Text(Value::Data("macOS"))],
                                        },
                                        Node::Component {
                                            name: "TableHeaderCell",
                                            props: &[
                                                ("column", Value::Text("windows")),
                                                ("class", Value::Text("nd-identifier")),
                                            ],
                                            children: &[Node::Text(Value::Data("Windows"))],
                                        },
                                    ],
                                }],
                            },
                            Node::Component {
                                name: "TableSection",
                                props: &[],
                                children: &[Node::Each {
                                    over: Each::Rows(&[
                                        &[
                                            Value::Message(Key::ExampleProseWideOpen),
                                            Value::Data("Alt+Super+Space"),
                                            Value::Data("Option+Command+Space"),
                                            Value::Data("Ctrl+Alt+Space"),
                                        ],
                                        &[
                                            Value::Message(Key::ExampleProseWideHelp),
                                            Value::Data("Alt+Super+Space h"),
                                            Value::Data("Option+Command+Space h"),
                                            Value::Data("Ctrl+Alt+Space h"),
                                        ],
                                        &[
                                            Value::Message(Key::ExampleProseWideClose),
                                            Value::Data("Alt+Super+Space q"),
                                            Value::Data("Option+Command+Space q"),
                                            Value::Data("Ctrl+Alt+Space q"),
                                        ],
                                    ]),
                                    body: &[Node::Component {
                                        name: "TableRow",
                                        props: &[],
                                        children: &[
                                            Node::Component {
                                                name: "TableHeaderCell",
                                                props: &[
                                                    ("scope", Value::Text("row")),
                                                    ("column", Value::Text("action")),
                                                ],
                                                children: &[Node::Text(Value::Bound(0))],
                                            },
                                            Node::Component {
                                                name: "TableCell",
                                                props: &[
                                                    ("column", Value::Text("linux")),
                                                    ("wrap", Value::Text("nowrap")),
                                                    ("class", Value::Text("nd-identifier")),
                                                ],
                                                children: &[Node::Text(Value::Bound(1))],
                                            },
                                            Node::Component {
                                                name: "TableCell",
                                                props: &[
                                                    ("column", Value::Text("macos")),
                                                    ("wrap", Value::Text("nowrap")),
                                                    ("class", Value::Text("nd-identifier")),
                                                ],
                                                children: &[Node::Text(Value::Bound(2))],
                                            },
                                            Node::Component {
                                                name: "TableCell",
                                                props: &[
                                                    ("column", Value::Text("windows")),
                                                    ("wrap", Value::Text("nowrap")),
                                                    ("class", Value::Text("nd-identifier")),
                                                ],
                                                children: &[Node::Text(Value::Bound(3))],
                                            },
                                        ],
                                    }],
                                }],
                            },
                        ],
                    },
                    // A line longer than the measure: as wide as it, up to
                    // the column, and it scrolls only past the column.
                    Node::Component {
                        name: "CodeBlock",
                        props: &[
                            (
                                "code",
                                Value::Data(
                                    "noctua settings set leader.chord \"Alt+Super+Space\" --scope window --reason \"Super is taken\"",
                                ),
                            ),
                            ("language", Value::Text("sh")),
                        ],
                        children: &[],
                    },
                    Node::Component {
                        name: "Paragraph",
                        props: &[],
                        children: &[Node::Text(Value::Message(Key::ExampleProseWideShort))],
                    },
                    Node::Component {
                        name: "CodeBlock",
                        props: &[
                            ("code", Value::Data("[leader]\nchord = \"Alt+Super+Space\"")),
                            ("language", Value::Text("toml")),
                        ],
                        children: &[],
                    },
                    // A picture fills the column, and its caption keeps the
                    // measure.
                    Node::Component {
                        name: "Image",
                        props: &[
                            ("src", Value::Asset("assets/portraits/noctua.svg")),
                            ("alt", Value::Message(Key::ExampleImageMarkAlt)),
                            ("caption", Value::Message(Key::ExampleProseWidePicture)),
                            ("ratio", Value::Text("wide")),
                            ("fit", Value::Text("contain")),
                        ],
                        children: &[],
                    },
                ],
            }],
        }],
    ),
];
