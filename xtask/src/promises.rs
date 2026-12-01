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
//!   sentence that names a secret in a paragraph that speaks of a draft is
//!   read as one, whatever its words, and says the flow tells the secret, with
//!   "the flow can tell" or "the flow tells". The one sentence spared is the
//!   exception, and nothing beside it: a sentence that names "a control of the
//!   caller's own", says the code there is text, or that a draft carries it or
//!   it reaches one, and holds none of the words that keep something out
//!   ([`KEEPS_OUT`]). The exception written in a later sentence does not save
//!   a promise, since the claim a reader takes away is the one the paragraph
//!   opens with.
//! - **A paragraph of one-time codes that leaves out the caller's own box.**
//!   Every paragraph that speaks of a draft and a one-time code names "a
//!   control of the caller's own", the one place a code is not told.
//!
//! The tests below hold the tree's texts to both, a file of code by its
//! comments, and `cargo xtask check --merge-message` holds the message a
//! squash merge writes on `main`, which is no file of the tree.

/// The words that name a secret, each read as a whole word, alone or with an
/// `s`: what a promise keeps out, by every name a writer gives it.
const SECRETS: [&str; 7] = [
    "secret",
    "password",
    "passphrase",
    "passcode",
    "credential",
    "otp",
    "code",
];

/// Words that say the flow tells the secret a sentence names.
const TOLD: [&str; 2] = ["the flow can tell", "the flow tells"];

/// Words that let a code in [`OWN`] through to a draft.
const THROUGH: [&str; 3] = ["is text", "carries", "reaches"];

/// Words that keep something out, each read as a whole word, which the
/// exception never holds: with one, the sentence that lets a code in [`OWN`]
/// through keeps another secret out beside it.
const KEEPS_OUT: [&str; 6] = ["no", "not", "never", "nor", "nothing", "without"];

/// The box whose code the flow cannot tell.
const OWN: &str = "a control of the caller's own";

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
/// apostrophes.
fn words(sentence: &str) -> impl Iterator<Item = String> + '_ {
    sentence
        .split(|c: char| !(c.is_alphanumeric() || c == '\''))
        .filter(|word| !word.is_empty())
        .map(str::to_lowercase)
}

/// Whether `sentence` names a secret, by one of [`SECRETS`] or its plural.
fn names_a_secret(sentence: &str) -> bool {
    words(sentence).any(|word| {
        let one = word.strip_suffix('s').unwrap_or(&word);
        SECRETS.contains(&word.as_str()) || SECRETS.contains(&one)
    })
}

/// Whether `sentence` is the exception and nothing beside it: it lets a code
/// in [`OWN`] through to a draft, and keeps nothing out.
fn lets_through(sentence: &str) -> bool {
    let lower = sentence.to_lowercase();
    lower.contains(OWN)
        && THROUGH.iter().any(|word| lower.contains(word))
        && !words(sentence).any(|word| KEEPS_OUT.contains(&word.as_str()))
}

/// Every sentence of `text` that may promise what a draft keeps out: each one
/// that names a secret in a paragraph that speaks of a draft, whatever words
/// it keeps the secret out with, save the exception ([`lets_through`]).
fn promises(text: &str) -> Vec<String> {
    paragraphs(text)
        .into_iter()
        .filter(|paragraph| paragraph.to_lowercase().contains("draft"))
        .flat_map(|paragraph| {
            paragraph
                .split(". ")
                .filter(|sentence| names_a_secret(sentence) && !lets_through(sentence))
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
            format!(
                "a sentence of a paragraph about a draft names a secret with no word of which, \
                 and a code in {OWN} is in every draft. Say the secret is one the flow can tell, \
                 or tells, or say of a code in {OWN} only that it is text and reaches the \
                 draft:\n    {sentence}"
            )
        })
        .collect();
    for paragraph in paragraphs(text) {
        let lower = paragraph.to_lowercase();
        if lower.contains("draft") && lower.contains("one-time code") && !lower.contains(OWN) {
            found.push(format!(
                "a paragraph speaks of a draft and a one-time code and never says that a code in \
                 {OWN} that the flow cannot tell is text, which every draft carries:\n    \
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

    /// What a reader of `path` takes as prose: all of a Markdown file, and
    /// the comments of a file of code, whose code names its secrets as
    /// identifiers and promises nothing. A line of code ends a paragraph.
    fn prose(path: &str, text: &str) -> String {
        let opens: &[&str] = match path.rsplit('.').next() {
            Some("md") => return text.to_owned(),
            Some("toml") => &["#"],
            _ => &["//", "/*", "*"],
        };
        text.lines()
            .map(|line| {
                let line_opens = opens.iter().any(|open| line.trim_start().starts_with(open));
                if line_opens { line } else { "" }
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
    /// promise in the exception's own sentence. Each is refused alone, as a
    /// secret named with no word of which, whatever else is refused with it.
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
            "A code in a control of the caller's own is text and reaches every draft, but a \
             password never does.",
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
    }

    /// The code of a script names its secrets as identifiers, so the tree's
    /// texts are read for their comments, and a line of code ends a paragraph.
    #[test]
    fn a_file_of_code_is_read_for_its_comments() {
        let script = "// A draft holds no secret the flow can tell.\n\
                      const draft = draftOf(form, secret);\n\
                      # A password box comes back empty.";
        assert_eq!(
            paragraphs(&prose("a.js", script)),
            ["A draft holds no secret the flow can tell."]
        );
        assert_eq!(
            paragraphs(&prose("a.toml", script)),
            ["A password box comes back empty."]
        );
        assert_eq!(paragraphs(&prose("a.md", script)).len(), 1);
    }
}
