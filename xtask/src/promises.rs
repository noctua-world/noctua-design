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
//! - **A promise with no word of which secret.** "A draft holds no secret", or
//!   "a password, a one-time code and a file are never in it". Every sentence
//!   that keeps a secret, a password or a one-time code out of a draft says
//!   the flow tells it, with "the flow can tell" or "the flow tells". The
//!   exception written in a later sentence does not save it, since the claim a
//!   reader takes away is the one the paragraph opens with.
//! - **A paragraph of one-time codes that leaves out the caller's own box.**
//!   Every paragraph that speaks of a draft and a one-time code names "a
//!   control of the caller's own", the one place a code is not told.
//!
//! The tests below hold the tree's texts to both, and
//! `cargo xtask check --merge-message` holds the message a squash merge
//! writes on `main`, which is no file of the tree.

/// Words that keep something out of a draft.
const ABSENCE: [&str; 10] = [
    "never",
    "no secret",
    "no password",
    "no one-time code",
    "left out",
    "kept out",
    "stays out",
    "stay out",
    "holds none",
    "keeps none",
];

/// What a promise keeps out.
const SECRETS: [&str; 3] = ["secret", "password", "one-time code"];

/// Words that say the flow tells what it keeps out.
const TOLD: [&str; 2] = ["the flow can tell", "the flow tells"];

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

/// Whether `sentence` keeps a secret, a password or a one-time code out.
fn keeps_out(sentence: &str) -> bool {
    let sentence = sentence.to_lowercase();
    ABSENCE.iter().any(|word| sentence.contains(word))
        && SECRETS.iter().any(|word| sentence.contains(word))
}

/// Every sentence of `text` that keeps a secret, a password or a one-time code
/// out of a draft: a sentence that keeps one out, in a paragraph that speaks of
/// a draft.
fn promises(text: &str) -> Vec<String> {
    paragraphs(text)
        .into_iter()
        .filter(|paragraph| paragraph.to_lowercase().contains("draft"))
        .flat_map(|paragraph| {
            paragraph
                .split(". ")
                .filter(|sentence| keeps_out(sentence))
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
                "a sentence keeps a secret out of a draft with no word of which, and a code in \
                 {OWN} is in every draft. Say the secret is one the flow can tell, or tells:\n    \
                 {sentence}"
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

    /// The promises this repository wrote and took back, each refused alone.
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
        ] {
            assert!(!overpromises(text).is_empty(), "passed:\n{text}");
        }
    }

    #[test]
    fn a_paragraph_of_one_time_codes_names_the_callers_own_box() {
        let without = "A draft never holds a file, nor a one-time code the flow tells for a \
                       secret. A flow asks for a one-time code with an `OtpField`.";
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
}
