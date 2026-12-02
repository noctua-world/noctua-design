//! What a text may promise about a task flow's draft.
//!
//! `isSecret` in `task-flow.js` tells a secret by the control that holds it:
//! the box of an `Input` that draws a reveal control, every box of an
//! `OtpField`, an `autocomplete` naming a password or a one-time code, and a
//! control the flow once saw as `type="password"`. A code typed into a plain
//! box of the caller's own, with no token, is text, and reaches every
//! `nd-task-flow-draft`. A text that promises more tells a caller writing from
//! it that any box is safe, and the code goes into whatever the caller keeps
//! across a reload. It promises more in two ways:
//!
//! - **A secret named with no word of which.** "A draft holds no secret", "a
//!   password, a one-time code and a file are never in it", or "a draft does
//!   not hold a password, so it is safe to keep". A promise is worded in more
//!   ways than any list of words that keep something out can hold, so every
//!   sentence that names a secret ([`secrets`]) in a paragraph that speaks of
//!   a draft is read as one, whatever its words, and says the flow tells the
//!   secret, with "the flow can tell" or "the flow tells". The one sentence
//!   spared is the exception, told by its shape and not by its words: it names
//!   "a control of the caller's own", says the code there is text, or that a
//!   draft carries it or it reaches one, and of the names of a secret and the
//!   word `code`, in any sense, it holds one, a single `code`, so no other
//!   secret is there to be kept out beside it. It holds no word that keeps
//!   something out either ([`KEEPS_OUT`], with `n't` read as `not`). The
//!   exception written in a later sentence does not save a promise, since the
//!   claim a reader takes away is the one the paragraph opens with.
//! - **A paragraph of one-time codes that leaves out the caller's own box.**
//!   Every paragraph that speaks of a draft and a one-time code names "a
//!   control of the caller's own", the one place a code is not told.
//!
//! A code is read as a secret where it is a reader's ([`a_readers_code`]),
//! whether or not the flow tells it: of a kind a flow asks for, given, in a
//! control, beside another name of a secret, counted as a reader is given
//! codes ("a code", "no code"), or in a sentence that names an `OtpField`. The
//! word names a program's text and a number as often, and a code review, an
//! exit code and the code in `task-flow.js` are no secret, so a paragraph that
//! says them beside a draft, a pull request's or a flow's, promises nothing.
//!
//! A paragraph speaks of a draft where it names a task flow's
//! ([`about_a_draft`]): by the word "draft" or "drafts", not by a longer word
//! such as "drafted", and not as another thing's draft, a draft pull request,
//! a draft PR, a draft release or the colour picker's draft. A paragraph that
//! names one of those beside a task flow's draft speaks of the flow's still,
//! so "opened as a draft pull request" spares no promise beside it, and a
//! secret said of another thing's draft alone, the repository's secret that
//! publishes a draft release, promises nothing of a task flow.
//!
//! The tests below hold the tree's texts to both, a script by its comments,
//! and `cargo xtask check --merge-message` holds the message a squash merge
//! writes on `main`, which is no file of the tree.

/// The words that name a secret, each read as a whole word, alone or with an
/// `s` or `es`: what a promise keeps out, by every name a writer gives it. A
/// code is one only where it is a reader's ([`a_readers_code`]).
const SECRETS: [&str; 6] = [
    "secret",
    "password",
    "passphrase",
    "passcode",
    "credential",
    "otp",
];

/// The word that names a reader's code, a program's text and a number alike.
const CODE: &str = "code";

/// The kinds of code a flow asks a reader for, read as the word just before
/// [`CODE`]. A one-time code, a sign-in code and a log-in code are read by
/// the two words before it ([`KINDS_OF_TWO`]).
const KINDS: [&str; 14] = [
    "otp",
    "totp",
    "sms",
    "mfa",
    "2fa",
    "verification",
    "security",
    "authentication",
    "authenticator",
    "login",
    "recovery",
    "backup",
    "access",
    "confirmation",
];

/// The kinds of code of two words, as [`words`] splits them.
const KINDS_OF_TWO: [(&str, &str); 3] = [("one", "time"), ("sign", "in"), ("log", "in")];

/// Words after a code, up to four words on, that say a reader gave it.
const GIVEN: [&str; 10] = [
    "typed", "types", "type", "typing", "entered", "enters", "enter", "pasted", "pastes", "sent",
];

/// What holds a code a reader gave, up to three words after `in`, `into` or
/// `from` follows the code.
const CONTROLS: [&str; 5] = ["control", "box", "field", "input", "otpfield"];

/// The words that count a code, just before it: "a draft never holds a code"
/// and "no code reaches it" count codes, as a reader is given them, where a
/// program's text is counted by none, "the code in `task-flow.js`" or "its
/// code".
const COUNTED: [&str; 7] = ["a", "every", "each", "any", "no", "another", "one"];

/// The words after a counted code that make it part of another name, a code
/// point, a code review or a code block, none of them a reader's.
const COMPOUNDS: [&str; 16] = [
    "point", "unit", "review", "span", "block", "panel", "path", "base", "fence", "line",
    "comment", "change", "style", "owner", "sample", "snippet",
];

/// Words that say the flow tells the secret a sentence names.
const TOLD: [&str; 2] = ["the flow can tell", "the flow tells"];

/// Words that let a code in [`OWN`] through to a draft.
const THROUGH: [&str; 3] = ["is text", "carries", "reaches"];

/// Words that keep something out, each read as a whole word, which the
/// exception never holds: with one, the sentence that lets a code in [`OWN`]
/// through says something else stays out beside it.
const KEEPS_OUT: [&str; 8] = [
    "no", "not", "never", "nor", "nothing", "without", "cannot", "only",
];

/// The box whose code the flow cannot tell.
const OWN: &str = "a control of the caller's own";

/// The word that names a task flow's draft, alone or as `drafts`.
const DRAFT: &str = "draft";

/// Words just after [`DRAFT`] that make it another thing's draft: a draft pull
/// request, a draft PR and a draft release.
const DRAFT_OF: [&str; 3] = ["pull", "pr", "release"];

/// Words just before [`DRAFT`] that make it another thing's draft: the colour
/// picker's, as `ColorPicker` or as a picker.
const WHOSE_DRAFT: [&str; 2] = ["picker", "colorpicker"];

/// The paragraphs of `text`, each on one line, with the comment marks that
/// open a line of TOML, of JavaScript or of a doc block taken off, and the
/// typographic apostrophe a pull request's editor may write made plain.
fn paragraphs(text: &str) -> Vec<String> {
    let mut paragraphs: Vec<String> = Vec::new();
    let mut open = false;
    for line in text.lines() {
        let line = line
            .trim_start_matches(['#', '/', '*', ' ', '\t'])
            .trim_end()
            .replace('\u{2019}', "'");
        if line.is_empty() {
            open = false;
            continue;
        }
        match paragraphs.last_mut() {
            Some(last) if open => {
                last.push(' ');
                last.push_str(&line);
            }
            _ => paragraphs.push(line),
        }
        open = true;
    }
    paragraphs
}

/// The words of `sentence`, lowercased: its runs of letters, digits and
/// apostrophes, each with the apostrophes that close a quote taken off, a
/// `n't` read as a word of its own, `not`, and a closing `'s` dropped, so
/// "doesn't" says `not` and "password's" names a password.
fn words(sentence: &str) -> Vec<String> {
    let mut words = Vec::new();
    for run in sentence.split(|c: char| !(c.is_alphanumeric() || c == '\'' || c == '\u{2019}')) {
        let run = run.replace('\u{2019}', "'").to_lowercase();
        let run = run.trim_matches('\'');
        if let Some(stem) = run.strip_suffix("n't") {
            words.push(stem.to_owned());
            words.push("not".to_owned());
        } else {
            words.push(run.strip_suffix("'s").unwrap_or(run).to_owned());
        }
    }
    words.retain(|word| !word.is_empty());
    words
}

/// Whether `word` is one of `names`, alone or with an `s` or `es`.
fn is(word: &str, names: &[&str]) -> bool {
    [Some(word), word.strip_suffix('s'), word.strip_suffix("es")]
        .into_iter()
        .flatten()
        .any(|one| names.contains(&one))
}

/// Whether the code at `at` in `words` is a reader's: of a kind a flow asks
/// for ([`KINDS`]), given ([`GIVEN`]), in, into or from a control
/// ([`CONTROLS`]), within three words of another secret's name, or counted
/// ([`COUNTED`]) and no part of another name ([`COMPOUNDS`]). A code review,
/// an exit code and the code in a script are none of these.
fn a_readers_code(words: &[String], at: usize) -> bool {
    let word = |offset: isize| -> &str {
        at.checked_add_signed(offset)
            .and_then(|place| words.get(place))
            .map_or("", String::as_str)
    };
    let kind = KINDS.contains(&word(-1)) || KINDS_OF_TWO.contains(&(word(-2), word(-1)));
    let given = (1..=4).any(|offset| GIVEN.contains(&word(offset)));
    let held = matches!(word(1), "in" | "into" | "from")
        && (2..=4).any(|offset| is(word(offset), &CONTROLS));
    let beside = (-3..=3).any(|offset| offset != 0 && is(word(offset), &SECRETS));
    let counted = COUNTED.contains(&word(-1)) && !is(word(1), &COMPOUNDS);
    kind || given || held || beside || counted
}

/// The names of a secret `sentence` holds, as it words them: each of
/// [`SECRETS`], and each [`CODE`] that is a reader's, which is every code of a
/// sentence that names an `OtpField`.
fn secrets(sentence: &str) -> Vec<String> {
    let words = words(sentence);
    let otp_field = words.iter().any(|word| word == "otpfield");
    words
        .iter()
        .enumerate()
        .filter(|&(at, word)| {
            is(word, &SECRETS) || (is(word, &[CODE]) && (otp_field || a_readers_code(&words, at)))
        })
        .map(|(_, word)| word.clone())
        .collect()
}

/// Whether `sentence` is the exception and nothing beside it, by its shape: it
/// lets a code in [`OWN`] through to a draft, and of every name of a secret and
/// every [`CODE`], in whatever sense, it holds one, a single `code`, and no
/// word that keeps something out.
fn lets_through(sentence: &str) -> bool {
    let lower = sentence.to_lowercase().replace('\u{2019}', "'");
    let words = words(sentence);
    let named: Vec<&str> = words
        .iter()
        .map(String::as_str)
        .filter(|word| is(word, &SECRETS) || is(word, &[CODE]))
        .collect();
    lower.contains(OWN)
        && THROUGH.iter().any(|word| lower.contains(word))
        && named == [CODE]
        && !words.iter().any(|word| KEEPS_OUT.contains(&word.as_str()))
}

/// Whether `paragraph` speaks of a task flow's draft: it names a draft by the
/// word itself ([`DRAFT`]), not by a longer word such as "drafted", and one at
/// least of the drafts it names is no other thing's, a draft pull request's,
/// a draft release's or the colour picker's ([`DRAFT_OF`], [`WHOSE_DRAFT`]).
fn about_a_draft(paragraph: &str) -> bool {
    let words = words(paragraph);
    let word = |at: Option<usize>| at.and_then(|at| words.get(at)).map_or("", String::as_str);
    (0..words.len()).any(|at| {
        is(&words[at], &[DRAFT])
            && !is(word(at.checked_add(1)), &DRAFT_OF)
            && !is(word(at.checked_sub(1)), &WHOSE_DRAFT)
    })
}

/// Every sentence of `text` that may promise what a draft keeps out: each one
/// that names a secret in a paragraph that speaks of a task flow's draft
/// ([`about_a_draft`]), whatever words it keeps the secret out with, save the
/// exception ([`lets_through`]).
fn promises(text: &str) -> Vec<String> {
    paragraphs(text)
        .into_iter()
        .filter(|paragraph| about_a_draft(paragraph))
        .flat_map(|paragraph| {
            paragraph
                .split(". ")
                .filter(|sentence| !secrets(sentence).is_empty() && !lets_through(sentence))
                .map(str::to_owned)
                .collect::<Vec<_>>()
        })
        .collect()
}

/// Every way `text` promises more of a task flow's draft than the flow can
/// tell, each said with the words that promise it.
pub(crate) fn overpromises(text: &str) -> Vec<String> {
    let mut found: Vec<String> = promises(text)
        .into_iter()
        .filter(|sentence| {
            let sentence = sentence.to_lowercase();
            !TOLD.iter().any(|word| sentence.contains(word))
        })
        .map(|sentence| {
            let named = secrets(&sentence)
                .iter()
                .map(|word| format!("\"{word}\""))
                .collect::<Vec<_>>()
                .join(", ");
            format!(
                "a sentence of a paragraph about a task flow's draft, one that says draft or \
                 drafts other than of a pull request, a release or the colour picker, names a \
                 secret ({named}) with no word of which, and a code in {OWN} is in every draft. \
                 Say the secret is one the flow can tell, or tells, or say of a code in {OWN} \
                 only that it is text and reaches the draft, with no other secret beside it. A \
                 code is read as a secret where it is a reader's: of a kind a flow asks for, \
                 typed, entered, pasted or sent, in a control, box or field, beside another name \
                 of a secret, counted, as in \"a code\" or \"no code\" but not \"a code point\", \
                 or in a sentence that names an `OtpField`:\n    {sentence}"
            )
        })
        .collect();
    for paragraph in paragraphs(text) {
        let lower = paragraph.to_lowercase();
        if about_a_draft(&paragraph) && lower.contains("one-time code") && !lower.contains(OWN) {
            found.push(format!(
                "a paragraph speaks of a task flow's draft and a one-time code and never says that \
                 a code in {OWN} that the flow cannot tell is text, which every draft carries:\n    \
                 {paragraph}"
            ));
        }
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    /// No finding, as `assert_eq!` prints the findings it got instead.
    const NONE: [String; 0] = [];

    /// Every text of the tree that promises what a task flow's draft keeps
    /// out: the manual, the contract, the script that ships, and the site's
    /// own caller, which restores a draft.
    const TEXTS: [&str; 4] = [
        "AGENTS.md",
        "spec/components/task_flow.toml",
        "crates/noctua-design-runtime/src/task-flow.js",
        "docs-site/assets/shell.js",
    ];

    /// What a reader of `path` takes as prose: all of a Markdown file, all of
    /// a contract, whose comments, `guidance`, `summary` and every prop's
    /// `doc` reach a reader as written, and the comments of a script, whose
    /// code names its secrets as identifiers and promises nothing. A line of
    /// a script's code ends a paragraph.
    fn prose(path: &str, text: &str) -> String {
        if matches!(path.rsplit('.').next(), Some("md" | "toml")) {
            return text.to_owned();
        }
        text.lines()
            .map(|line| {
                let comment = ["//", "/*", "*"]
                    .iter()
                    .any(|open| line.trim_start().starts_with(open));
                if comment { line } else { "" }
            })
            .collect::<Vec<_>>()
            .join("\n")
    }

    /// `AGENTS.md` once promised that a draft never holds a one-time code,
    /// while the contract and the header of `task-flow.js` stated the
    /// exception. Then those two opened on the absolute promise, a draft that
    /// holds no secret, and gave the exception only in their last sentence.
    #[test]
    fn every_promise_of_a_draft_in_the_tree_says_which_secret_the_flow_tells() {
        let root = concat!(env!("CARGO_MANIFEST_DIR"), "/..");
        for path in TEXTS {
            let text = std::fs::read_to_string(format!("{root}/{path}"))
                .unwrap_or_else(|error| panic!("could not read {path}: {error}"));
            let text = prose(path, &text);
            assert!(
                !promises(&text).is_empty(),
                "{path} no longer promises what a draft keeps out, so this test holds nothing \
                 there: move it to where that is said now"
            );
            let found = overpromises(&text);
            assert!(
                found.is_empty(),
                "{path} promises more of a draft than the flow can tell:\n{}",
                found.join("\n")
            );
        }
    }

    /// The promises this repository wrote and took back, and the ones a list
    /// of words that keep something out let through: "does not hold" with
    /// "safe", "excluded", "drops", a secret named by another word, and a
    /// promise in the exception's own sentence, worded with a word of absence
    /// or with none, or with a secret's name an apostrophe hid. Each is
    /// refused alone, as a secret named with no word of which, whatever else
    /// is refused with it.
    #[test]
    fn a_promise_with_no_word_of_which_secret_is_refused() {
        for text in [
            "A DRAFT HOLDS NO SECRET. A code in a control of the caller's own is text.",
            "`draft` is the form's entries. A password, a one-time code and a file are never in \
             it, so what a caller keeps across a reload holds no secret. A code in a control of \
             the caller's own that is none of these is text.",
            "- A draft never holds a password or a file, so a caller that keeps it across a \
             reload keeps no secret.",
            "A draft never holds a password, a one-time code or a file, so what a caller keeps \
             across a reload holds none.",
            "A draft does not hold a password or a file, so it is safe to keep across a reload.",
            "Passwords are excluded from every draft, and so is a file.",
            "What a caller keeps across a reload is safe, since a draft drops every passcode.",
            "A draft never holds a code typed into an `OtpField`.",
            "A draft never holds the code an `OtpField` draws.",
            "A code in a control of the caller's own is text and reaches every draft, but a \
             password never does.",
            "A code in a control of the caller's own is text and reaches every draft, but a \
             draft holds none of the passwords.",
            "A code in a control of the caller's own is text and reaches every draft, while the \
             flow strips every password.",
            "A code in a control of the caller's own is text and reaches every draft; passwords \
             are excluded.",
            "A code in a control of the caller's own is text, and every draft carries it, though \
             passwords stay out.",
            "A code in a control of the caller's own is text and reaches every draft, but a \
             password doesn't.",
            "A code in a control of the caller\u{2019}s own is text and reaches every draft, but \
             a password isn\u{2019}t kept.",
            "A code in a control of the caller's own is text, and reaches every draft, while a \
             passcode or a credential the reader types elsewhere doesn't.",
            "A code in a control of the caller's own is text and reaches every draft, unlike \
             every other code.",
            "A code in a control of the caller's own is text and reaches every draft, and it \
             only can.",
            "A password's value is never in a draft.",
        ] {
            let found = overpromises(text);
            assert!(
                found
                    .iter()
                    .any(|finding| finding.contains("no word of which")),
                "passed:\n{text}\n{found:#?}"
            );
        }
    }

    #[test]
    fn a_paragraph_of_one_time_codes_names_the_callers_own_box() {
        let without = "A draft never holds a file, nor a one-time code the flow tells for a \
                       secret.";
        assert_eq!(overpromises(without).len(), 1);
        let with = format!("{without} A code in {OWN} that is none of these is text.");
        assert_eq!(overpromises(&with), NONE);
        let apostrophe = with.replace('\'', "\u{2019}");
        assert_eq!(overpromises(&apostrophe), NONE);
    }

    #[test]
    fn what_the_flow_tells_and_a_text_of_no_draft_pass() {
        let told = "// A DRAFT HOLDS NO SECRET THE FLOW CAN TELL. A file is left out of it, \
                    and so\n// is a password or a one-time code the flow tells for a secret, a \
                    code in\n// a control of the caller's own excepted.";
        assert_eq!(overpromises(told), NONE);
        assert_eq!(promises(told).len(), 2);
        let elsewhere = "A password is never shown in the clear.";
        assert_eq!(overpromises(elsewhere), NONE);
        assert_eq!(promises(elsewhere), NONE);
    }

    /// The exception promises nothing, so it needs no word of what the flow
    /// tells, and a sentence of a draft that names no secret is no promise.
    #[test]
    fn the_exception_alone_passes() {
        let exception = "A draft is the form's entries. A code in a control of the caller's own \
                         that is none of these is text, and every draft carries it.";
        assert_eq!(overpromises(exception), NONE);
        assert_eq!(promises(exception), NONE);
        let typed = "A code typed into a control of the caller\u{2019}s own with none of these \
                     is text like any other, and reaches every draft.";
        assert_eq!(promises(typed), NONE);
    }

    /// A code is a program's text and a number as often as a reader's, and a
    /// draft is a pull request's as often as a task flow's: a paragraph that
    /// says both names no secret, and promises nothing. A reader's code, in
    /// each form a promise gives it, is a secret still.
    #[test]
    fn a_code_that_is_no_readers_names_no_secret() {
        for text in [
            "Opened as a draft pull request; the code review found two defects.",
            "The draft event is sent by the code in task-flow.js.",
            "A draft is the form's entries as pairs. Its exit code is 0.",
            "A draft names its fields by a code point, and the code of a script is read for \
             its comments.",
            "A code review of the draft found nothing, and no code block was changed.",
        ] {
            assert_eq!(overpromises(text), NONE, "{text}");
            assert_eq!(promises(text), NONE, "{text}");
        }
        for (text, named) in [
            ("A draft keeps a one-time code.", "code"),
            ("A draft keeps the codes a reader typed.", "codes"),
            ("A draft keeps the code in its box.", "code"),
            ("A draft keeps a sign-in code.", "code"),
            ("A draft keeps an OTP.", "otp"),
            ("A draft never holds a code.", "code"),
            ("No code reaches a draft.", "code"),
        ] {
            assert_eq!(secrets(text), [named], "{text}");
            let found = overpromises(text);
            assert!(
                found
                    .iter()
                    .any(|finding| finding.contains("no word of which")),
                "{text}\n{found:#?}"
            );
        }
        assert_eq!(
            secrets("A draft holds the password and the code."),
            ["password", "code"]
        );
    }

    /// A draft pull request, a draft release and the colour picker's draft
    /// are no task flow's, and neither is a text a writer drafted: a paragraph
    /// that names one of them beside a secret promises nothing of a flow. A
    /// task flow's draft named beside one of them is the flow's still, and so
    /// is one named only as `drafts`.
    #[test]
    fn a_draft_that_is_another_things_is_no_task_flows() {
        for text in [
            "Opened as a draft pull request; the CI secret was rotated.",
            "Opened as a draft PR until the publish token, a secret of the repository, was \
             renewed.",
            "The release notes were drafted while the npm token, a secret of the repository, \
             was renewed.",
            "A draft release holds the archives, and publishing it reads a secret of the \
             repository.",
            "The colour picker's draft is a colour; a password box is not changed.",
            "Opened as a draft pull request; one-time code support lands later.",
        ] {
            assert!(!about_a_draft(text), "{text}");
            assert_eq!(overpromises(text), NONE, "{text}");
            assert_eq!(promises(text), NONE, "{text}");
        }
        for text in [
            "Opened as a draft pull request. A draft never holds a password.",
            "The picker's draft is a colour, and a task's draft never holds a password.",
            "Drafts never hold a password.",
            "`nd-task-flow-draft` never carries a password.",
        ] {
            assert!(about_a_draft(text), "{text}");
            let found = overpromises(text);
            assert!(
                found
                    .iter()
                    .any(|finding| finding.contains("no word of which")),
                "passed:\n{text}\n{found:#?}"
            );
        }
        let one_time = "Opened as a draft pull request. Drafts keep a one-time code the flow \
                        tells for a secret out.";
        assert!(
            overpromises(one_time)
                .iter()
                .any(|finding| finding.contains("one-time code")),
            "{one_time}"
        );
    }

    /// The code of a script names its secrets as identifiers, so a script is
    /// read for its comments, and a line of its code ends a paragraph. A
    /// contract is read whole: its `guidance` and every `doc` reach a reader
    /// as written, as the i18n message, the rustdoc and the `.d.ts` that ship.
    #[test]
    fn a_script_is_read_for_its_comments_and_a_contract_whole() {
        let script = "// A draft holds no secret the flow can tell.\n\
                      const draft = draftOf(form, secret);\n\
                      # A password box comes back empty.";
        assert_eq!(
            paragraphs(&prose("a.js", script)),
            ["A draft holds no secret the flow can tell."]
        );
        assert_eq!(paragraphs(&prose("a.md", script)).len(), 1);
        let contract = "guidance = \"\"\"\nA draft never holds a password.\n\"\"\"\n\n\
                        # A code in a control of the caller's own is text, and reaches every \
                        draft.";
        let read = paragraphs(&prose("a.toml", contract));
        assert_eq!(
            read,
            [
                "guidance = \"\"\" A draft never holds a password. \"\"\"",
                "A code in a control of the caller's own is text, and reaches every draft."
            ]
        );
        assert_eq!(overpromises(&prose("a.toml", contract)).len(), 1);
    }
}
