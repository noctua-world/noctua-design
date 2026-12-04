//! What a text may promise about a task flow's draft.
//!
//! `isSecret` in `task-flow.js` tells a secret by the control that holds it:
//! the box of an `Input` that draws a reveal control, every box of an
//! `OtpField`, an `autocomplete` that holds `current-password`, `new-password`
//! or `one-time-code`, and a control the flow once saw as `type="password"`
//! ([`MARKS_TOLD`]). A code typed into a plain box of the caller's own, with
//! no token, is text, and reaches every `nd-task-flow-draft`. A text that
//! promises more tells a caller writing from it that any box is safe, and the
//! code goes into whatever the caller keeps across a reload. It promises more
//! in two ways:
//!
//! - **A secret named with no word of which.** "A draft holds no secret", "a
//!   password, a one-time code and a file are never in it", or "a draft does
//!   not hold a password, so it is safe to keep". A promise is worded in more
//!   ways than any list of words that keep something out can hold, so every
//!   sentence that names a secret ([`secrets`]) in a paragraph that speaks of
//!   a draft is read as one, whatever its words, and says of each secret it
//!   names that the flow tells it, where the name stands ([`told`]): the name
//!   and then "the flow tells" or "the flow can tell", with nothing between
//!   but the rest of a list of such names and `that` or `which` at most, or
//!   those words and then the name, with `for` or `as` and an article between
//!   at most, or an article at most and then the list it stands in, where
//!   that list ends its clause ([`ends_its_clause`]): at a mark or the
//!   sentence's end, or at by, from, apart or through and two words at most
//!   before one. After "the flow can tell" the first name ends its clause as
//!   well, and no `every`, `any`, `each`, `all`, `whatever` or `whichever`
//!   ([`EVERY`]) stands between the told words and the name, nor after the
//!   name in its own phrase, since the flow tells no such thing of every
//!   secret: that phrase goes on past an aside set off by a comma, a
//!   parenthesis or a dash that opens with in, into, inside, of, on, at,
//!   through, throughout, across or within ([`ASIDES`]) or with such a count,
//!   and ends at an aside that opens with any other word, at any other mark,
//!   at by, from or apart, after which a count says how the flow tells it,
//!   and at or, and or nor. "No secret the flow can tell", "a password or a
//!   one-time code the flow tells", "the flow tells for a secret" and "the
//!   flow tells a password or a passcode by its box" say it; "a password the
//!   flow tells or a passcode", "the flow tells a password and the passcode
//!   never reaches a draft", "the flow tells a password and the passcode from
//!   a reader stays out" and "the flow tells a password and a passcode by its
//!   own box" say it of the password alone,
//!   and "whether or not the flow tells it", "one the flow tells", "the flow
//!   tells the rest", "the flow can tell a secret never reaches a draft", "the
//!   flow can tell a password when it sees one", "the flow tells every
//!   secret", "the flow tells a secret in any box", "the flow tells a secret,
//!   in any box," and "the flow tells secrets of all kinds" say it of no
//!   secret. A refusal names each of these rules, so a writer it refuses can
//!   tell which one did. A code span that holds a mark the flow tells a
//!   secret by and nothing else, `type="password"`, `current-password`,
//!   `new-password` or `one-time-code`, names one it tells ([`by_its_mark`]).
//!   The one sentence spared is the exception, told by its shape and not by
//!   its words: it names "a control of the caller's own", says the code there
//!   is text, or that a draft carries it or it reaches one, and of the names
//!   of a secret and the word `code`, in any sense, it holds one, a single
//!   `code`, so no other secret is there to be kept out beside it. It holds no
//!   word that keeps something out either ([`KEEPS_OUT`], with `n't` read as
//!   `not`). The exception written in a later sentence does not save a
//!   promise, since the claim a reader takes away is the one the paragraph
//!   opens with.
//! - **A paragraph of one-time codes that leaves out the caller's own box.**
//!   Every paragraph that speaks of a draft and of an OTP or a code of a kind
//!   a flow asks for, a one-time code, a one time code or a verification code
//!   among them ([`of_a_kind`]), names "a control of the caller's own", the
//!   one place a code is not told. It names it in the same Markdown block
//!   ([`Paragraph::parts`]): the lines that lead to a list, a paragraph that
//!   ends in a colon, and each list item with the paragraphs indented under
//!   it are blocks of their own, and a heading goes with the block under it.
//!
//! A sentence ends at a full stop, a question mark or an exclamation mark
//! before a space, at a line that opens a list item or a table row, before
//! and after a `#` heading, and at a `<br>`, and any other line break in it
//! is a space ([`sentences`]). A list of the names of a secret ends at a word
//! that is no name, article, kind of code, `or`, `and` or `nor` ([`listed`]),
//! and at a comma before a word that opens a clause of its own, such as
//! `and`, `as`, `but`, `nor` or `whether` ([`in_the_list`]), so the flow told
//! of one secret, or in a list item, a row, an aside or another predicate,
//! tells none of the rest.
//!
//! A code is read as a secret where it is a reader's ([`a_readers_code`]),
//! whether or not the flow tells it: of a kind a flow asks for, given, in a
//! control, beside another name of a secret, counted as a reader is given
//! codes ("a code", "no code", "a code of 6 digits"), or in a sentence that
//! names an `OtpField`. The word names a program's text and a number as often,
//! and a code review or a code reviewer, a code fix, an exit code, the code a
//! program exits with, "exits with a code of 1" ([`an_exit_status`]), and the
//! code in `task-flow.js` are no secret, so a paragraph that says them beside
//! a draft, a pull request's or a flow's, promises nothing.
//!
//! A paragraph speaks of a draft where it says "draft" or "drafts"
//! ([`about_a_draft`]), as a word of its own or as a word of an identifier,
//! which is cut where its case turns ([`names`]): `draftOf`, `onDraft` and
//! `TaskFlowDraft` name a draft, and "drafted" does not. Every such draft is
//! read as a task flow's but four, each written as one name on one line, with
//! nothing but spaces, a hyphen or Markdown marks between its words
//! ([`anothers_draft`]): a draft pull request, a draft PR, a draft release,
//! and the picker's draft, `ColorPicker`'s too. A pull request opened as a
//! draft, a draft of the release notes, and a draft that pulls or releases
//! something are read as a flow's, so a text that means another thing's draft
//! writes it one of those four ways. A paragraph that names one of the four
//! beside a flow's draft speaks of the flow's still, and so does one where a
//! neighbour of a draft stands across a full stop, a colon, a dash or a line
//! break from it, as under a heading that ends in "draft". A heading, of `#`
//! or underlined, and a bold label alone in its paragraph are read with the
//! block under them as well, a paragraph, a list or a table, and with no
//! other, across the blank lines between and as a sentence of their own
//! ([`heads`]), so the paragraph that "## The draft" heads speaks of a draft
//! and a later paragraph of the section is read alone; a `#` heading that
//! ends a paragraph heads the next, with the heading that paragraph is read
//! with, so headings chain. A paragraph whose last line ends in a colon, with
//! the marks of emphasis and of code after it at most, a lead such as "What a
//! draft keeps out:", is read with the block under it in the same way
//! ([`leads`]), as it is with no blank line between, but where that one opens
//! a section of its own, a `#` heading or a rule ([`opens_a_section`]), since
//! a line above a heading is no heading of what is under it. A
//! paragraph that ends in a list is read whole with a paragraph indented
//! under it, which Markdown makes the last item's ([`paragraphs`]), and with
//! a paragraph that opens a list item, as a list whose items stand apart by
//! blank lines writes the next, so "- **The draft**" heads one, under an item
//! nested in it as well, and so do a sibling item and the line that leads to
//! the list, on the safe side; one that is not indented and opens no item
//! goes on with the list only where the list's last line leads into it, and a
//! rule or a `#` heading ends the list. An item opens at `-`, `+`, `*` or a
//! number and `.` or `)`, and then a space, a tab or the line's end
//! ([`opens_a_list_item`]). A paragraph read whole with the one under it is
//! read only there, once, and alone where nothing is under it.
//!
//! The gate reads prose by its marks and its words, so it reads these forms
//! and no others, and a promise written in another passes unread: a
//! paragraph that speaks of a draft without the word, by "it" or by what a
//! caller keeps; a paragraph of a section past the one its heading is read
//! with and what that one leads into; a line that leads in with a full stop
//! or a dash; a block quote, a code block and an HTML block, read as
//! paragraphs of prose with their marks as text; a name of a secret that
//! [`SECRETS`] does not list, a PIN or a token; and a count that [`EVERY`]
//! does not list, "wherever it is typed". Told words other than [`TOLD`],
//! "the task flow tells" among them, say it of no secret.
//!
//! The tests below hold the tree's texts to both, a script by every comment
//! it holds, and `cargo xtask check --merge-message` holds the message a
//! squash merge writes on `main`, which is no file of the tree.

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
/// point, a code review, a code reviewer or a code fix, none of them a
/// reader's.
const COMPOUNDS: [&str; 26] = [
    "point",
    "unit",
    "review",
    "reviewer",
    "span",
    "block",
    "panel",
    "path",
    "base",
    "fence",
    "line",
    "comment",
    "change",
    "style",
    "owner",
    "sample",
    "snippet",
    "fix",
    "freeze",
    "search",
    "smell",
    "quality",
    "coverage",
    "editor",
    "generator",
    "generation",
];

/// The words a program's exit status follows, "exits with a code of 1"
/// ([`an_exit_status`]).
const EXITS: [&str; 4] = ["exit", "exits", "exited", "exiting"];

/// The words that measure a code by its length, "a code of 6 digits", which no
/// exit status is ([`an_exit_status`]).
const MEASURES: [&str; 6] = ["digit", "character", "letter", "number", "figure", "symbol"];

/// The words after a code that place it in a file, "the code in `shell.js`"
/// ([`in_a_file`]).
const PLACED: [&str; 3] = ["in", "of", "from"];

/// The extensions of a file whose code a text names.
const EXTENSIONS: [&str; 14] = [
    "js", "mjs", "ts", "jsx", "tsx", "rs", "toml", "md", "css", "html", "json", "yml", "yaml", "sh",
];

/// The words that say the flow tells a secret, a run of whole words
/// ([`told`]).
const TELLS: &[&str] = &["the", "flow", "tells"];

/// The words that say the flow can tell a secret, a run of whole words, after
/// which a name may open a clause of its own, "the flow can tell a secret
/// never reaches a draft" ([`told`]).
const CAN_TELL: &[&str] = &["the", "flow", "can", "tell"];

/// The words that say the flow tells a secret, or can tell one ([`told`]).
const TOLD: [&[&str]; 2] = [TELLS, CAN_TELL];

/// The marks the flow tells a secret by, as `isSecret` in `task-flow.js` reads
/// them, each as the words of a code span that holds it alone ([`by_its_mark`]):
/// `type="password"`, and the `autocomplete` tokens `current-password`,
/// `new-password` and `one-time-code`, with `autocomplete=` before them or
/// without.
const MARKS_TOLD: [&[&str]; 4] = [
    &["type", "password"],
    &["current", "password"],
    &["new", "password"],
    &["one", "time", "code"],
];

/// The words that may stand between a secret and [`TOLD`] after it: "a
/// password that the flow tells".
const RELATIVE: [&str; 2] = ["that", "which"];

/// The words that may stand between [`TOLD`] and a secret after it, before an
/// article: "the flow tells for a secret".
const TOLD_AS: [&str; 2] = ["for", "as"];

/// The words that go on telling the list after [`TOLD`] where it ends, "the
/// flow tells a password or a passcode by its box" ([`ends_its_clause`]).
const TOLD_HOW: [&str; 4] = ["by", "from", "apart", "through"];

/// How many words may follow a word of [`TOLD_HOW`] before the clause ends,
/// "by its box": any more, "from a reader stays out", and the list is the
/// subject of a clause of its own ([`ends_its_clause`]).
const TOLD_HOW_REACH: usize = 2;

/// The words of [`TOLD_HOW`] that end a secret's own phrase after its name,
/// since a count after one says how the flow tells it, "by each of its marks",
/// and not which secret ([`told`]). `through` is none of them: "through any
/// control" says which control holds the secret, as "in any box" does.
const COUNTED_HOW: [&str; 3] = ["by", "from", "apart"];

/// The words that open an aside after a secret's name, set off by a comma, a
/// parenthesis or a dash, which goes on with the name's own phrase ([`told`]):
/// "the flow tells a secret, in any box, so a draft holds none".
const ASIDES: [&str; 10] = [
    "in",
    "into",
    "inside",
    "of",
    "on",
    "at",
    "through",
    "throughout",
    "across",
    "within",
];

/// The marks that set off an aside, each alone with the spaces around it
/// ([`ASIDES`]).
const ASIDE_MARKS: [&str; 6] = [",", "(", "-", "--", "\u{2013}", "\u{2014}"];

/// The articles that may stand between [`TOLD`] and a secret after it, or
/// between a code and the file it is placed in.
const ARTICLES: [&str; 6] = ["a", "an", "the", "any", "every", "each"];

/// The words that count every secret of a kind, the articles `any`, `every`
/// and `each` of [`ARTICLES`] among them: after [`TOLD`] they say the flow
/// tells each one, a code in a control of the caller's own among them, which
/// it does not, so a name after one is told by none ([`told`]), "the flow
/// tells every secret", and nor is a name with one after it in its own
/// phrase, "the flow tells a secret in any box", "the flow tells secrets of
/// all kinds".
const EVERY: [&str; 6] = ["any", "every", "each", "all", "whatever", "whichever"];

/// The words that join the names of a secret into one list, which [`TOLD`]
/// after the last of them tells ([`listed`]).
const LISTED: [&str; 3] = ["or", "and", "nor"];

/// The words that open a clause of their own after a comma, where a list of
/// the names of a secret ends ([`in_the_list`]).
const CLAUSE_WORDS: [&str; 12] = [
    "and", "as", "but", "nor", "while", "though", "although", "whereas", "yet", "whether",
    "unlike", "except",
];

/// The marks that close a sentence's last word: a quote, a bracket, a code
/// span or emphasis.
const CLOSERS: [char; 7] = ['"', '\'', ')', ']', '`', '*', '_'];

/// The Markdown marks of emphasis and of code, which join the words of one
/// name as a space does ([`joined`]).
const MARKS: [char; 3] = ['`', '*', '_'];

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

/// The words just after a draft that make it another thing's, each matched
/// whole and only after "draft" itself: a draft pull request, a draft PR and a
/// draft release. A draft that pulls or releases something is a flow's still,
/// and so are draft releases, on the safe side.
const DRAFT_OF: [&[&str]; 5] = [
    &["pull", "request"],
    &["pull", "requests"],
    &["pr"],
    &["prs"],
    &["release"],
];

/// The word just before a draft that makes it another thing's: the colour
/// picker's, as a picker or as `ColorPicker`, whose identifier [`names`] cuts.
const WHOSE_DRAFT: &str = "picker";

/// A word of a text and what stands between it and the word before.
struct Word {
    /// The text between this word and the one before, or the text's start.
    gap: String,
    /// The word, lowercased.
    word: String,
}

/// A paragraph as it is read ([`paragraphs`]).
#[derive(Clone, Debug, PartialEq, Eq)]
struct Paragraph {
    /// What is read: the heading, the list or the lead it is read with, if
    /// any, a blank line, and its own lines, with a blank line on either side
    /// of a `#` heading among them, so the heading is a sentence of its own
    /// ([`sentences`]).
    text: String,
    /// Where its own lines start in [`Paragraph::text`].
    own: usize,
    /// Where the `#` heading that ends it starts in [`Paragraph::text`], where
    /// the next paragraph is read with that heading as well, and its length
    /// otherwise: the text the rule of one-time codes judges here, since it
    /// judges the heading with the paragraph the heading heads ([`overpromises`]).
    cut: usize,
    /// Where the rule of one-time codes cuts [`Paragraph::text`] before
    /// [`Paragraph::cut`], each piece judged on its own ([`overpromises`]),
    /// since Markdown makes each a block of its own and a control of the
    /// caller's own named in one is in no other: after a paragraph that leads
    /// into the one under it ([`leads`]), and before each list item and each
    /// `#` heading with a line above it that is no heading, the paragraph's
    /// own or one it is read with. A heading goes with the block under it, so
    /// a list read whole with the paragraph indented under it is cut before
    /// its last item, and that item goes on with the paragraph.
    parts: Vec<usize>,
}

/// The paragraphs of `text`, each with its lines kept, with the comment marks
/// that open a line of TOML or of JavaScript, and a heading's, taken off, and
/// the typographic apostrophe and the hyphens a pull request's editor may
/// write made plain. A line break stays, so no two words on either side of
/// one are read as one name ([`joined`]): a heading or a bold label that ends
/// in "draft" names no pull request on the line after it. A `#` heading inside
/// a paragraph stands between blank lines, so it is a sentence of its own
/// ([`sentences`]) wherever it stands. A paragraph that ends in a heading
/// ([`heads`]) heads the next one, across the blank lines between, and the
/// next is read with that heading before it and a blank line between, so the
/// paragraph "## The draft" heads speaks of a draft, and the heading is a
/// sentence of its own there. A `#` heading that ends a longer paragraph takes
/// with it the heading that paragraph is read with, so headings chain. A
/// paragraph whose last line leads into what follows ([`leads`]), "What a
/// draft keeps out:", is read whole with the next one, as a heading is, but
/// where that one opens a section of its own ([`opens_a_section`]). A
/// paragraph that ends in a list, an item ([`opens_a_list_item`]) with no
/// heading after it, is read whole with the next one where that one's first
/// line is indented, which makes it the last item's in Markdown: the item's
/// parents, its siblings and the lines that lead to the list go with it, on
/// the safe side, so "- **The draft**" over an indented paragraph heads it,
/// and so does an item nested under it. It is read whole with the next one as
/// well where that one opens a list item and no section ([`opens_a_section`]),
/// the next item of a list whose items stand apart by blank lines, which is
/// one list in Markdown; where that one is not indented and opens no item, the
/// list goes with it only where its last line leads into it. A paragraph read
/// whole with the next is read only there, once; with nothing under it, it is
/// read alone. The rule of one-time codes judges each block of what is read
/// on its own ([`Paragraph::parts`]).
fn paragraphs(text: &str) -> Vec<Paragraph> {
    let mut paragraphs: Vec<Paragraph> = Vec::new();
    let mut open = false;
    let mut own = 0;
    let mut last = "";
    let mut last_at = 0;
    let mut listed = false;
    // Whether the open paragraph holds a line besides the headings it is read
    // with and its own `#` headings, which a list item or a `#` heading after
    // it is a block apart from ([`Paragraph::parts`]).
    let mut content = false;
    let mut carried: Option<Carried> = None;
    for written in text.lines() {
        let line = written
            .trim_start_matches(['#', '/', ' ', '\t'])
            .trim_end()
            .replace('\u{2019}', "'")
            .replace(['\u{2010}', '\u{2011}'], "-");
        if line.is_empty() {
            if open {
                carried = match heads(last, own == 1) {
                    Some(Heading::Whole) => Some(Carried::Whole),
                    Some(Heading::Last) => Some(Carried::Last(last_at)),
                    None if listed => Some(Carried::List { leads: leads(last) }),
                    None => leads(last).then_some(Carried::Lead),
                };
            }
            open = false;
            continue;
        }
        let heading = heads(written, false) == Some(Heading::Last);
        match paragraphs.last_mut() {
            Some(paragraph) if open => {
                let apart = heading || heads(last, false) == Some(Heading::Last);
                paragraph.text.push_str(if apart { "\n\n" } else { "\n" });
                last_at = paragraph.text.len();
                paragraph.text.push_str(&line);
                paragraph.cut = paragraph.text.len();
                own += 1;
            }
            _ => {
                let indented = written.starts_with([' ', '\t']);
                let sibling = opens_a_list_item(&line) && !opens_a_section(written);
                let carried = match carried.take() {
                    Some(Carried::List { leads }) if !indented && !sibling => {
                        leads.then_some(Carried::Lead)
                    }
                    carried => carried,
                }
                .filter(|carried| *carried != Carried::Lead || !opens_a_section(written));
                let (before, mut parts) = match carried {
                    Some(Carried::Whole | Carried::Lead | Carried::List { .. }) => {
                        paragraphs.pop().map_or((None, Vec::new()), |paragraph| {
                            (Some(paragraph.text), paragraph.parts)
                        })
                    }
                    Some(Carried::Last(at)) => (
                        paragraphs.last_mut().map(|paragraph| {
                            paragraph.cut = at;
                            format!(
                                "{}{}",
                                &paragraph.text[..paragraph.own],
                                &paragraph.text[at..]
                            )
                        }),
                        Vec::new(),
                    ),
                    None => (None, Vec::new()),
                };
                let mut text = before.map_or_else(String::new, |before| format!("{before}\n\n"));
                last_at = text.len();
                listed = matches!(carried, Some(Carried::List { .. }));
                content = listed;
                if carried == Some(Carried::Lead) {
                    parts.push(last_at);
                }
                text.push_str(&line);
                paragraphs.push(Paragraph {
                    own: last_at,
                    cut: text.len(),
                    text,
                    parts,
                });
                own = 1;
            }
        }
        let item = if heads(written, false).is_some() && !(own == 1 && line == "-") {
            listed = false;
            false
        } else {
            opens_a_list_item(&line)
        };
        listed |= item;
        if content && (item || heading) {
            if let Some(paragraph) = paragraphs.last_mut() {
                paragraph.parts.push(last_at);
            }
        }
        content |= !heading;
        last = written;
        open = true;
    }
    paragraphs
}

/// What of a paragraph the next one is read with ([`paragraphs`]).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Carried {
    /// All of it: a heading or a bold label alone, or an underlined heading.
    Whole,
    /// All of it, where its last line leads into the next ([`leads`]), which
    /// the rule of one-time codes judges apart from it ([`Paragraph::parts`]).
    Lead,
    /// All of it, where it ends in a list, which an indented paragraph goes
    /// on, and a paragraph that opens a list item, the next of a list whose
    /// items stand apart by blank lines, and one that is not indented and opens
    /// no item as well where the list's last line leads into it, as
    /// [`Carried::Lead`].
    List {
        /// Whether the list's last line leads into the next ([`leads`]).
        leads: bool,
    },
    /// The `#` heading that starts at this place in it and ends it, with the
    /// heading it is read with.
    Last(usize),
}

/// Whether `written`, a paragraph's last line as a writer wrote it, leads into
/// what follows: it ends in a colon, with the Markdown marks of emphasis and
/// of code after it at most ([`MARKS`]), "What a draft keeps out:".
fn leads(written: &str) -> bool {
    written.trim_end().trim_end_matches(MARKS).ends_with(':')
}

/// Whether `written`, a paragraph's first line as a writer wrote it, opens a
/// section of its own, which no line above it leads into ([`leads`]): a `#`
/// heading, or a rule, three or more of one of `-`, `*`, `_` or `=` with
/// spaces at most between them. A line of text above a heading is no heading
/// of what is under it, with a blank line between them or without.
fn opens_a_section(written: &str) -> bool {
    let line = written.trim_start_matches(['/', ' ', '\t']).trim_end();
    let rule = ['-', '*', '_', '='].iter().any(|&mark| {
        line.matches(mark).count() >= 3 && line.chars().all(|c| c == mark || c == ' ')
    });
    rule || heads(written, false) == Some(Heading::Last)
}

/// How much of a paragraph heads the one under it ([`heads`]).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Heading {
    /// The whole paragraph: a heading or a bold label alone, or the text
    /// above the line that underlines it.
    Whole,
    /// Its last line: a `#` heading that ends a longer paragraph.
    Last,
}

/// What of a paragraph whose last line is `written`, as a writer wrote it,
/// heads the paragraph under it, where `alone` says that line is the whole
/// paragraph: a heading of `#` and then a space or nothing, the line of `=`
/// or of `-` under a heading's text, and a bold label alone, a line that opens
/// and ends with `**` or `__`, a colon after it at most. A bold line after
/// another line is emphasis, and "#5" is no heading. A rule alone, `---` or
/// `***`, is read as one and heads with no word.
fn heads(written: &str, alone: bool) -> Option<Heading> {
    let line = written.trim_start_matches(['/', ' ', '\t']).trim_end();
    let marks = line.len() - line.trim_start_matches('#').len();
    let hash = marks > 0 && line[marks..].chars().next().is_none_or(|c| c == ' ');
    let underline = ['=', '-']
        .iter()
        .any(|&mark| line.chars().all(|c| c == mark));
    let label = line.trim_end_matches(':');
    let bold = ["**", "__"]
        .iter()
        .any(|mark| label.starts_with(mark) && label.ends_with(mark));
    if underline || (alone && (hash || bold)) {
        Some(Heading::Whole)
    } else if hash {
        Some(Heading::Last)
    } else {
        None
    }
}

/// Whether `line` opens a list item ([`opens_a_list_item`]) or a table row.
fn opens_an_item(line: &str) -> bool {
    line.starts_with('|') || opens_a_list_item(line)
}

/// Whether `line` opens a list item, with `-`, `+`, `*`, or a number and `.`
/// or `)`, and then a space, a tab or the line's end, as Markdown reads each.
/// A `-` alone opens one only where it opens a paragraph ([`paragraphs`]),
/// since under a line of text it underlines a heading.
fn opens_a_list_item(line: &str) -> bool {
    let spaced = |rest: Option<&str>| {
        rest.is_some_and(|rest| rest.is_empty() || rest.starts_with([' ', '\t', '\n']))
    };
    let number = line.trim_start_matches(|c: char| c.is_ascii_digit());
    spaced(line.strip_prefix(['-', '+', '*']))
        || (number.len() < line.len() && spaced(number.strip_prefix(['.', ')'])))
}

/// The length of the `<br>` that `text` opens with, in any case and with or
/// without its `/`.
fn a_break_at(text: &str) -> Option<usize> {
    let rest = text.strip_prefix('<')?;
    let rest = rest
        .get(..2)
        .filter(|tag| tag.eq_ignore_ascii_case("br"))
        .and_then(|_| rest.get(2..))?;
    let rest = rest.trim_start_matches(' ');
    let rest = rest.strip_prefix('/').unwrap_or(rest);
    let rest = rest.strip_prefix('>')?;
    Some(text.len() - rest.len())
}

/// The sentences of `paragraph`: each ends at a full stop, a question mark or
/// an exclamation mark with the marks that close beside it ([`CLOSERS`]) and
/// a space after, but the full stop of a list item's number, at a line that
/// opens a list item or a table row, at a `<br>`, and at a blank line, which
/// stands after what a paragraph is read with and on either side of a `#`
/// heading inside it ([`paragraphs`]). Any other line break is read as a
/// space, so a sentence wrapped across lines is one.
fn sentences(paragraph: &str) -> Vec<String> {
    fn end(sentences: &mut Vec<String>, sentence: &mut String) {
        let done = std::mem::take(sentence);
        if !done.trim().is_empty() {
            sentences.push(done.trim().to_owned());
        }
    }
    let mut sentences = Vec::new();
    let mut sentence = String::new();
    let mut rest = paragraph;
    while let Some(letter) = rest.chars().next() {
        if let Some(length) = a_break_at(rest) {
            end(&mut sentences, &mut sentence);
            rest = &rest[length..];
            continue;
        }
        rest = &rest[letter.len_utf8()..];
        if letter == '\n' {
            if rest.starts_with('\n') || opens_an_item(rest) {
                end(&mut sentences, &mut sentence);
            } else {
                sentence.push(' ');
            }
            continue;
        }
        sentence.push(letter);
        if matches!(letter, '.' | '!' | '?') {
            let closed = rest.trim_start_matches(CLOSERS);
            sentence.push_str(&rest[..rest.len() - closed.len()]);
            rest = closed;
            let numbered = sentence
                .strip_suffix('.')
                .is_some_and(|number| number.trim().parse::<u32>().is_ok());
            if !numbered && (rest.is_empty() || rest.starts_with(char::is_whitespace)) {
                end(&mut sentences, &mut sentence);
            }
        }
    }
    end(&mut sentences, &mut sentence);
    sentences
}

/// The words of `text`, lowercased, each with the text before it: its runs of
/// letters, digits and apostrophes, each with the apostrophes that close a
/// quote taken off, a `n't` read as a word of its own, `not`, and a closing
/// `'s` dropped, so "doesn't" says `not` and "password's" names a password.
/// A possessive left alone after a backtick or a quote, as in
/// "`ColorPicker`'s", belongs to the word before, and is dropped with it.
fn tokens(text: &str) -> Vec<Word> {
    fn take(tokens: &mut Vec<Word>, gap: &mut String, run: &str) {
        let lower = run.to_lowercase();
        let bare = lower.trim_matches('\'');
        if bare.is_empty() || (bare == "s" && lower.starts_with('\'')) {
            gap.push_str(run);
            return;
        }
        let (word, not) = match bare.strip_suffix("n't") {
            Some(stem) => (stem, true),
            None => (bare.strip_suffix("'s").unwrap_or(bare), false),
        };
        for word in [word, if not { "not" } else { "" }] {
            if !word.is_empty() {
                tokens.push(Word {
                    gap: std::mem::take(gap),
                    word: word.to_owned(),
                });
            }
        }
    }
    let mut tokens = Vec::new();
    let mut gap = String::new();
    let mut run = String::new();
    for letter in text.replace('\u{2019}', "'").chars().chain([' ']) {
        if letter.is_alphanumeric() || letter == '\'' {
            run.push(letter);
            continue;
        }
        if !run.is_empty() {
            take(&mut tokens, &mut gap, &std::mem::take(&mut run));
        }
        gap.push(letter);
    }
    tokens
}

/// The words of `sentence`, as [`tokens`] reads them.
fn words(sentence: &str) -> Vec<String> {
    tokens(sentence)
        .into_iter()
        .map(|token| token.word)
        .collect()
}

/// The words of `text` as an identifier is read: its runs of letters and
/// digits, lowercased, each run cut where its case turns, so `draftOf` is
/// `draft` and `of`, and `TaskFlowDraft` is `task`, `flow` and `draft`, each
/// with the text before it, which is nothing between the parts of one run.
/// An `s` after an apostrophe, a possessive, is part of the text before the
/// next word.
fn names(text: &str) -> Vec<Word> {
    let mut names = Vec::new();
    let mut gap = String::new();
    let mut run = String::new();
    for letter in text.replace('\u{2019}', "'").chars().chain([' ']) {
        if letter.is_alphanumeric() {
            run.push(letter);
            continue;
        }
        let whole = std::mem::take(&mut run);
        if whole.eq_ignore_ascii_case("s") && gap.ends_with('\'') {
            gap.push_str(&whole);
        } else if !whole.is_empty() {
            for part in parts(&whole) {
                names.push(Word {
                    gap: std::mem::take(&mut gap),
                    word: part.to_lowercase(),
                });
            }
        }
        gap.push(letter);
    }
    names
}

/// The parts of the identifier `run`, cut before a capital that follows a
/// small letter or a digit, and before one that opens a word after a run of
/// capitals: `TaskFlowDraft` and `HTMLDraft`. A word in capitals alone,
/// `DRAFT`, is one part, and so is one with a plural `s`, `PRs`.
fn parts(run: &str) -> Vec<&str> {
    let letters: Vec<(usize, char)> = run.char_indices().collect();
    let mut parts = Vec::new();
    let mut start = 0;
    for at in 1..letters.len() {
        let (place, letter) = letters[at];
        let before = letters[at - 1].1;
        let plural = at + 2 == letters.len() && letters[at + 1].1 == 's';
        let opens = !plural
            && letters
                .get(at + 1)
                .is_some_and(|&(_, next)| next.is_lowercase());
        if letter.is_uppercase()
            && (before.is_lowercase() || before.is_numeric() || (before.is_uppercase() && opens))
        {
            parts.push(&run[start..place]);
            start = place;
        }
    }
    parts.push(&run[start..]);
    parts
}

/// Whether `gap` joins the words on either side into one name: nothing, a
/// hyphen alone, or spaces and the Markdown marks of emphasis and of code
/// ([`MARKS`]) on one line. A full stop, a comma, a colon, a dash, a
/// parenthesis, a link or a line break, which [`paragraphs`] keeps, joins
/// none.
fn joined(gap: &str) -> bool {
    gap == "-"
        || gap
            .chars()
            .all(|c| (c.is_whitespace() && c != '\n') || MARKS.contains(&c))
}

/// Whether `word` is one of `names`, alone or with an `s` or `es`.
fn is(word: &str, names: &[&str]) -> bool {
    [Some(word), word.strip_suffix('s'), word.strip_suffix("es")]
        .into_iter()
        .flatten()
        .any(|one| names.contains(&one))
}

/// Whether the code at `at` in `words` is of a kind a flow asks for, by the
/// word before it ([`KINDS`]) or the two ([`KINDS_OF_TWO`]).
fn of_a_kind(words: &[Word], at: usize) -> bool {
    let back = |by: usize| {
        at.checked_sub(by)
            .map_or("", |place| words[place].word.as_str())
    };
    KINDS.contains(&back(1)) || KINDS_OF_TWO.contains(&(back(2), back(1)))
}

/// Whether the code at `at` in `words` is placed in a file: a word of
/// [`PLACED`] after it, an article at most, and then a name whose parts stand
/// with no space between and whose last part is one of [`EXTENSIONS`] after a
/// full stop, "the code in `shell.js`".
fn in_a_file(words: &[Word], at: usize) -> bool {
    if !words
        .get(at + 1)
        .is_some_and(|word| PLACED.contains(&word.word.as_str()))
    {
        return false;
    }
    let mut start = at + 2;
    if words
        .get(start)
        .is_some_and(|word| ARTICLES.contains(&word.word.as_str()))
    {
        start += 1;
    }
    let mut last = start;
    while words
        .get(last + 1)
        .is_some_and(|next| !next.gap.contains(char::is_whitespace))
    {
        last += 1;
    }
    last > start && words[last].gap == "." && EXTENSIONS.contains(&words[last].word.as_str())
}

/// Whether the counted code at `at` in `words` is what a program exits with,
/// each word joined to the next ([`joined`]): a word of [`EXITS`], `with` at
/// most, the word that counts the code, the code, `of` and a number in
/// digits, "exits with a code of 1", and no word of [`MEASURES`] in the three
/// words after the number. A code of 6 digits, a code of 4 to 8 characters and
/// a code of 6 from an app are a reader's, whatever comes before them.
fn an_exit_status(words: &[Word], at: usize) -> bool {
    let word = |offset: isize| -> &str {
        at.checked_add_signed(offset)
            .and_then(|place| words.get(place))
            .map_or("", |word| word.word.as_str())
    };
    let joined_to = |offset: isize| {
        at.checked_add_signed(offset)
            .and_then(|place| words.get(place))
            .is_some_and(|word| joined(&word.gap))
    };
    let number = !word(2).is_empty() && word(2).chars().all(|c| c.is_ascii_digit());
    let after = word(1) == "of" && joined_to(1) && number && joined_to(2);
    let exits = joined_to(0)
        && joined_to(-1)
        && (EXITS.contains(&word(-2))
            || (word(-2) == "with" && joined_to(-2) && EXITS.contains(&word(-3))));
    after && exits && !(3..=5).any(|offset| is(word(offset), &MEASURES))
}

/// Whether the code at `at` in `words` is a reader's: of a kind a flow asks
/// for ([`of_a_kind`]), given ([`GIVEN`]), in, into or from a control
/// ([`CONTROLS`]), within three words of another secret's name, or counted
/// ([`COUNTED`]) and no part of another name ([`COMPOUNDS`]) nor an exit
/// status, "exits with a code of 1" ([`an_exit_status`]). A code placed in a
/// file ([`in_a_file`]) is neither given, held nor counted. A code review, an
/// exit code and the code in a script are none of these.
fn a_readers_code(words: &[Word], at: usize) -> bool {
    let word = |offset: isize| -> &str {
        at.checked_add_signed(offset)
            .and_then(|place| words.get(place))
            .map_or("", |word| word.word.as_str())
    };
    let placed = in_a_file(words, at);
    let given = !placed && (1..=4).any(|offset| GIVEN.contains(&word(offset)));
    let held = !placed
        && matches!(word(1), "in" | "into" | "from")
        && (2..=4).any(|offset| is(word(offset), &CONTROLS));
    let beside = (-3..=3).any(|offset| offset != 0 && is(word(offset), &SECRETS));
    let counted = !placed
        && COUNTED.contains(&word(-1))
        && !is(word(1), &COMPOUNDS)
        && !an_exit_status(words, at);
    of_a_kind(words, at) || given || held || beside || counted
}

/// Where `words` name a secret: each of [`SECRETS`], and each [`CODE`] that
/// is a reader's, which is every code of a text that names an `OtpField`.
fn secret_places(words: &[Word]) -> Vec<usize> {
    let otp_field = words.iter().any(|word| word.word == "otpfield");
    (0..words.len())
        .filter(|&at| {
            let word = &words[at].word;
            is(word, &SECRETS) || (is(word, &[CODE]) && (otp_field || a_readers_code(words, at)))
        })
        .collect()
}

/// The names of a secret `sentence` holds, as it words them ([`secret_places`]).
fn secrets(sentence: &str) -> Vec<String> {
    let words = tokens(sentence);
    secret_places(&words)
        .into_iter()
        .map(|at| words[at].word.clone())
        .collect()
}

/// The length of the run of [`TOLD`] that starts at `at` in `words`, its
/// words joined ([`joined`]), if one does.
fn told_at(words: &[Word], at: usize) -> Option<usize> {
    TOLD.iter()
        .find(|run| {
            run.iter().enumerate().all(|(offset, said)| {
                words
                    .get(at + offset)
                    .is_some_and(|word| word.word == *said && (offset == 0 || joined(&word.gap)))
            })
        })
        .map(|run| run.len())
}

/// Whether the word at `at` in `words` may stand in a list of the names of a
/// secret beside one: another name of a secret, an article, `or`, `and` or
/// `nor` ([`LISTED`]), or a word of the kind of the code after it
/// ([`of_a_kind`]), "one-time".
fn listed(words: &[Word], at: usize) -> bool {
    let word = words[at].word.as_str();
    let code = |place: usize| {
        words
            .get(place)
            .is_some_and(|word| is(&word.word, &[CODE]) && of_a_kind(words, place))
    };
    is(word, &SECRETS)
        || is(word, &[CODE])
        || ARTICLES.contains(&word)
        || LISTED.contains(&word)
        || (KINDS.contains(&word) && code(at + 1))
        || KINDS_OF_TWO.iter().any(|&(first, second)| {
            (word == first && code(at + 2)) || (word == second && code(at + 1))
        })
}

/// Whether the gap before the word at `at` in `words` keeps it in the list
/// of the word before: one name ([`joined`]), or a comma, but a comma before a
/// word that opens a clause of its own ([`CLAUSE_WORDS`]).
fn in_the_list(words: &[Word], at: usize) -> bool {
    let word = &words[at];
    joined(&word.gap) || (word.gap.trim() == "," && !CLAUSE_WORDS.contains(&word.word.as_str()))
}

/// Whether the list of the names of a secret that the word at `at` in `words`
/// stands in ends its clause, as the object of [`TOLD`] does: the list runs on
/// from `at` while each word may stand in it ([`listed`], [`in_the_list`]),
/// and after its last word comes no word or a mark that joins no name
/// ([`joined`]), such as a comma, a semicolon or a full stop, or a word that
/// goes on telling it ([`TOLD_HOW`]) and a phrase that ends the clause there,
/// at most two words ([`TOLD_HOW_REACH`]) before such a mark or the sentence's
/// end, "by its box". A list followed by any other word, or by a longer
/// phrase, is the subject of a clause of its own, "the flow tells a passcode
/// and every secret stays out of a draft", "the flow tells a password and
/// every passcode from a reader is kept out".
fn ends_its_clause(words: &[Word], at: usize) -> bool {
    let mut end = at;
    while words.get(end + 1).is_some() && listed(words, end + 1) && in_the_list(words, end + 1) {
        end += 1;
    }
    let ends = |place: usize| words.get(place).is_none_or(|next| !joined(&next.gap));
    ends(end + 1)
        || (TOLD_HOW.contains(&words[end + 1].word.as_str())
            && (end + 2..=end + 2 + TOLD_HOW_REACH).any(ends))
}

/// Whether `words` say the flow tells the secret at `at`, of it and of no
/// other: [`TOLD`] after it, with nothing between but the rest of the list it
/// stands in ([`listed`], [`in_the_list`]) and `that` or `which` at most
/// ([`RELATIVE`]), "a password or a one-time code the flow tells", "no
/// secret that the flow can tell"; or [`TOLD`] just before it, with `for` or
/// `as` ([`TOLD_AS`]) and an article between at most, "the flow tells for a
/// secret", or with an article at most and then the list it stands in, as
/// the object of those words, where that list ends its clause
/// ([`ends_its_clause`]), "the flow tells a password or a passcode by its
/// box". After [`CAN_TELL`] the first name of the list ends its clause as
/// well, since "the flow can tell a secret never reaches a draft" says the
/// flow is sure of the clause after it, and no word that counts every secret
/// of a kind ([`EVERY`]) stands between the told words and the name, nor
/// after the name in its own phrase, "the flow tells a secret in any box" or
/// "the flow tells secrets of all kinds", since the flow tells no such thing
/// of every secret. That phrase goes on past an aside set off by a comma, a
/// parenthesis or a dash ([`ASIDE_MARKS`]) that opens with a word of
/// [`ASIDES`] or one that counts, "the flow tells a secret, in any box,", and
/// ends at any other mark, at by, from or apart ([`COUNTED_HOW`]), after which
/// a count says how the flow tells it, "by each of its marks", and at a word
/// of [`LISTED`].
/// A secret after a told one, "a password the flow tells or a passcode", one
/// listed after `for` or `as`, "a code the flow tells for a secret, a
/// password or a file", one in another predicate, "the flow tells a password
/// and a draft holds no passcode", one in a list that is the subject of
/// another, "the flow tells a password and the passcode never reaches a
/// draft", one beside a word of no list, "a password and no passcode the flow
/// tells", and one counted whole, "the flow tells every secret", are told by
/// none, and nor is a secret of "whether or not the flow tells it".
fn told(words: &[Word], at: usize) -> bool {
    let told_from = |place: usize| {
        words.get(place).is_some_and(|word| joined(&word.gap)) && told_at(words, place).is_some()
    };
    let mut next = at + 1;
    let after = loop {
        let Some(word) = words.get(next) else {
            break false;
        };
        if told_from(next) {
            break true;
        }
        if RELATIVE.contains(&word.word.as_str())
            && (joined(&word.gap) || word.gap.trim() == ",")
            && told_from(next + 1)
        {
            break true;
        }
        if !(listed(words, next) && in_the_list(words, next)) {
            break false;
        }
        next += 1;
    };
    let joined_among = |place: usize, among: &[&str]| {
        words
            .get(place)
            .is_some_and(|word| among.contains(&word.word.as_str()) && joined(&word.gap))
    };
    let counted_after = (at + 1..words.len())
        .take_while(|&place| {
            let word = words[place].word.as_str();
            let aside = ASIDE_MARKS.contains(&words[place].gap.trim())
                && (ASIDES.contains(&word) || EVERY.contains(&word));
            (joined(&words[place].gap) || aside)
                && !COUNTED_HOW.contains(&word)
                && !LISTED.contains(&word)
        })
        .any(|place| EVERY.contains(&words[place].word.as_str()));
    let before = !counted_after
        && (0..at).any(|start| {
            told_at(words, start).is_some_and(|length| {
                let every =
                    (start + length..=at).any(|place| EVERY.contains(&words[place].word.as_str()));
                let mut place = start + length;
                let as_what = joined_among(place, &TOLD_AS);
                if as_what {
                    place += 1;
                }
                if joined_among(place, &ARTICLES) {
                    place += 1;
                }
                let object = !as_what
                    && place < at
                    && joined(&words[place].gap)
                    && !LISTED.contains(&words[place].word.as_str())
                    && (place..=at).all(|next| listed(words, next))
                    && (place + 1..=at).all(|next| in_the_list(words, next))
                    && ends_its_clause(words, at);
                let first = place == at
                    && joined(&words[at].gap)
                    && (as_what || length != CAN_TELL.len() || ends_its_clause(words, at));
                !every && (first || object)
            })
        });
    after || before
}

/// Whether the secret at `at` in `words` is named by a mark the flow tells a
/// secret by: a code span that holds one of [`MARKS_TOLD`] and nothing else,
/// `autocomplete=` before it at most, "a control whose `autocomplete` holds
/// `one-time-code`". A span opens and closes at a backtick in the text
/// between two words ([`Word::gap`]).
fn by_its_mark(words: &[Word], at: usize) -> bool {
    let ticks = |place: usize| words[place].gap.matches('`').count();
    if (0..=at).map(ticks).sum::<usize>() % 2 == 0 {
        return false;
    }
    let mut start = at;
    while ticks(start) == 0 && start > 0 {
        start -= 1;
    }
    let mut end = at + 1;
    while end < words.len() && ticks(end) == 0 {
        end += 1;
    }
    let span: Vec<&str> = words[start..end]
        .iter()
        .map(|word| word.word.as_str())
        .collect();
    let span = span.strip_prefix(&["autocomplete"]).unwrap_or(&span);
    MARKS_TOLD.contains(&span)
}

/// The names of a secret `sentence` holds where it never says the flow tells
/// that one ([`told`]), nor names it by its mark ([`by_its_mark`]).
fn untold(sentence: &str) -> Vec<String> {
    let words = tokens(sentence);
    secret_places(&words)
        .into_iter()
        .filter(|&at| !told(&words, at) && !by_its_mark(&words, at))
        .map(|at| words[at].word.clone())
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

/// Whether the draft at `at` in `names` is another thing's ([`DRAFT_OF`],
/// [`WHOSE_DRAFT`]): "draft" written as one name ([`joined`]) with the words
/// of a pull request, a PR or a release just after it, or a draft just after
/// the picker, with or without its possessive.
fn anothers_draft(names: &[Word], at: usize) -> bool {
    let after = |offset: usize| {
        names
            .get(at + offset)
            .filter(|name| joined(&name.gap))
            .map(|name| name.word.as_str())
    };
    let of = names[at].word == DRAFT
        && DRAFT_OF.iter().any(|of| {
            of.iter()
                .enumerate()
                .all(|(offset, word)| after(offset + 1) == Some(*word))
        });
    let whose = at.checked_sub(1).is_some_and(|before| {
        names[before].word == WHOSE_DRAFT && joined(&names[at].gap.replacen("'s", "", 1))
    });
    of || whose
}

/// Whether `paragraph` speaks of a task flow's draft: it names a draft by the
/// word itself ([`DRAFT`]), alone or as a word of an identifier ([`names`]),
/// not by a longer word such as "drafted", and one at least of the drafts it
/// names is no other thing's ([`anothers_draft`]).
fn about_a_draft(paragraph: &str) -> bool {
    let names = names(paragraph);
    (0..names.len()).any(|at| is(&names[at].word, &[DRAFT]) && !anothers_draft(&names, at))
}

/// Whether `paragraph` names an OTP or a code of a kind a flow asks for
/// ([`of_a_kind`]).
fn names_a_kind_of_code(paragraph: &str) -> bool {
    let words = tokens(paragraph);
    (0..words.len()).any(|at| {
        is(&words[at].word, &["otp"]) || (is(&words[at].word, &[CODE]) && of_a_kind(&words, at))
    })
}

/// Every sentence of `text` that may promise what a draft keeps out: each one
/// that names a secret in a paragraph that speaks of a task flow's draft
/// ([`about_a_draft`]), whatever words it keeps the secret out with, save the
/// exception ([`lets_through`]), each once, though a `#` heading that ends a
/// longer paragraph is read with it and with the one it heads
/// ([`paragraphs`]): the heading is a sentence of its own in both, whatever
/// the line above it ends with, so its words are the same there.
fn promises(text: &str) -> Vec<String> {
    let mut promises: Vec<String> = Vec::new();
    for sentence in paragraphs(text)
        .into_iter()
        .filter(|paragraph| about_a_draft(&paragraph.text))
        .flat_map(|paragraph| sentences(&paragraph.text))
    {
        if !secrets(&sentence).is_empty()
            && !lets_through(&sentence)
            && !promises.contains(&sentence)
        {
            promises.push(sentence);
        }
    }
    promises
}

/// `paragraph` on one line: a line break is a space, and a blank line, under
/// what it is read with or beside a `#` heading in it ([`paragraphs`]), is a
/// sentence's end, a full stop where the text before closes with no mark of
/// its own.
fn plain(paragraph: &str) -> String {
    let mut plain = String::new();
    for part in paragraph.split("\n\n") {
        if !plain.is_empty() {
            let closed = plain.trim_end_matches(CLOSERS);
            plain.push_str(if closed.ends_with(['.', '!', '?', ':']) {
                " "
            } else {
                ". "
            });
        }
        plain.push_str(&part.replace('\n', " "));
    }
    plain
}

/// Every way `text` promises more of a task flow's draft than the flow can
/// tell, each said with the words that promise it.
pub(crate) fn overpromises(text: &str) -> Vec<String> {
    let mut found: Vec<String> = promises(text)
        .into_iter()
        .filter_map(|sentence| {
            let untold = untold(&sentence);
            if untold.is_empty() {
                return None;
            }
            let named = untold
                .iter()
                .map(|word| format!("\"{word}\""))
                .collect::<Vec<_>>()
                .join(", ");
            Some(format!(
                "a sentence of a paragraph about a task flow's draft names a secret ({named}) \
                 with no word of which, and a code in {OWN} is in every draft. A paragraph is \
                 about one where it says draft or drafts, as a word or in an identifier such as \
                 `draftOf`, anywhere but in \"draft pull request\", \"draft PR\", \"draft \
                 release\" or \"picker's draft\" written as one name on one line, so a pull \
                 request opened as a draft is read as one. Of each secret named, say where it \
                 stands that it is a secret the flow can tell, or tells, as in \"no secret the \
                 flow can tell\", \"a password or a one-time code the flow tells\" or \"the flow \
                 tells for a secret\", or say of a code in {OWN} only that it is text and \
                 reaches the draft, with no other secret beside it. Only the rest of a list of \
                 secrets, joined by commas, \"or\", \"and\" or \"nor\", may stand between a \
                 name and \"the flow tells\", so \"a password the flow tells or a passcode\" \
                 says it of the password alone. The told words after a name, as in \"a secret \
                 the flow can tell\", say it however the sentence goes on. Before a name, \
                 \"the flow tells\" or \"the flow can tell\" says it of a list of names, and \
                 \"the flow can tell\" of any name, only where the name ends its clause: at a \
                 mark such as a comma, at the sentence's end, or at by, from, apart or through \
                 and two words at most before one, so \"the flow tells a password or a \
                 passcode by its box\" says it of both and \"by the box that draws it\", \"by \
                 its own box\" or \"apart from plain text\" of the password alone, and \"the \
                 flow can tell a secret by what a reveal does not change\" or \"when it sees \
                 one\" of none. Every, any or each between those words and a name, or every, \
                 any, each, all, whatever or whichever after the name in its own phrase, says \
                 it of none, as in \"the flow tells every secret\", \"the flow tells a secret \
                 in any box\" or \"the flow tells secrets of all kinds\": that phrase goes on \
                 past a comma, a parenthesis or a dash before a word that opens an aside, such \
                 as in, of, on, at, through, across or within, or before such a count, as in \
                 \"the flow tells a secret, in any box,\", and ends at any other mark, at by, \
                 from or apart, or, and or nor. A code is read as a secret where it is a \
                 reader's: of a kind a flow asks for, typed, entered, pasted or sent, in a \
                 control, box or field, beside another name of a secret, counted, as in \"a \
                 code\", \"no code\" or \"a code of 6 digits\" but not \"a code point\" or \
                 \"exits with a code of 1\", or in a sentence that names an `OtpField`:\n    \
                 {sentence}"
            ))
        })
        .collect();
    for paragraph in paragraphs(text) {
        if !about_a_draft(&paragraph.text) {
            continue;
        }
        let mut start = 0;
        for end in paragraph.parts.iter().copied().chain([paragraph.cut]) {
            let part = &paragraph.text[start..end];
            start = end;
            let plain = plain(part);
            if names_a_kind_of_code(part) && !plain.to_lowercase().contains(OWN) {
                found.push(format!(
                    "a paragraph speaks of a task flow's draft and of a one-time code, an OTP \
                     or another code of a kind a flow asks for, and never says that a code in \
                     {OWN} that the flow cannot tell is text, which every draft carries. Each \
                     list item, with the paragraph indented under it, the lines that lead to a \
                     list, and a line that ends in a colon are judged apart from the rest, and \
                     a heading with what it heads:\n    {}",
                    plain.trim()
                ));
            }
        }
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    /// No finding, as `assert_eq!` prints the findings it got instead.
    const NONE: [String; 0] = [];

    /// What is read of each paragraph of `text` ([`paragraphs`]).
    fn texts(text: &str) -> Vec<String> {
        paragraphs(text)
            .into_iter()
            .map(|paragraph| paragraph.text)
            .collect()
    }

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
    /// `doc` reach a reader as written, and every comment of a script, with
    /// its marks taken off, wherever it starts: a whole line, the end of a
    /// line of code, and each line of a block, with the `*` that opens one or
    /// without. A contract's comment has its `#` taken off as well, outside a
    /// string of many lines, so it is no heading ([`heads`]). The script's
    /// code names its secrets as identifiers and promises nothing, so a line
    /// of code ends a paragraph, and a comment at its end opens one. A string
    /// or a template holds no comment.
    fn prose(path: &str, text: &str) -> String {
        match path.rsplit('.').next() {
            Some("md") => return text.to_owned(),
            Some("toml") => {
                let mut string = false;
                let mut lines: Vec<&str> = Vec::new();
                for line in text.lines() {
                    let comment = line.trim_start().strip_prefix('#');
                    lines.push(comment.filter(|_| !string).unwrap_or(line));
                    string ^= line.matches("\"\"\"").count() % 2 == 1;
                }
                return lines.join("\n");
            }
            _ => {}
        }
        let mut lines: Vec<String> = Vec::new();
        let (mut block, mut template) = (false, false);
        for line in text.lines() {
            let mut comment = String::new();
            let mut code = false;
            let mut quote = None;
            let mut rest = line;
            while let Some(letter) = rest.chars().next() {
                let step = letter.len_utf8();
                if block {
                    if let Some(after) = rest.strip_prefix("*/") {
                        block = false;
                        comment.push(' ');
                        rest = after;
                    } else {
                        comment.push(letter);
                        rest = &rest[step..];
                    }
                } else if template || quote.is_some() {
                    let close = if template { '`' } else { quote.unwrap_or('"') };
                    rest = &rest[step..];
                    if letter == '\\' {
                        rest = rest
                            .get(rest.chars().next().map_or(0, char::len_utf8)..)
                            .unwrap_or("");
                    } else if letter == close {
                        template = false;
                        quote = None;
                    }
                    code = true;
                } else if let Some(after) = rest.strip_prefix("//") {
                    comment.push_str(after);
                    break;
                } else if let Some(after) = rest.strip_prefix("/*") {
                    block = true;
                    rest = after;
                } else {
                    if letter == '`' {
                        template = true;
                    } else if letter == '"' || letter == '\'' {
                        quote = Some(letter);
                    }
                    code |= !letter.is_whitespace();
                    rest = &rest[step..];
                }
            }
            let comment = comment.trim_start().trim_start_matches(['*', '/']).trim();
            if code {
                lines.push(String::new());
            }
            lines.push(comment.to_owned());
        }
        lines.join("\n")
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
    /// or with none, or with a secret's name an apostrophe hid. Then the ones
    /// a sentence read to its full stop let through: a list item, a table
    /// row, a `<br>`, an exclamation and an aside that tell another secret,
    /// and "the flow tells" said of no secret, after a semicolon, in a clause
    /// of its own, or hedged. Then the ones a clause read whole let through: a
    /// secret after a told one, in another predicate, or beside a word of no
    /// list, and a code span that holds no mark of the flow's alone, or a mark
    /// among other words, `confirm-new-password`. Then the ones an object of
    /// the told words let through where it was the subject of a clause of its
    /// own, and a heading that told the first sentence under it. Then the ones
    /// the clause's end let through: the first name after "the flow can tell"
    /// that opens a clause of its own, a list whose phrase after by, from or
    /// through goes on into another clause, and a name after every, any or
    /// each, which the flow tells of no such thing. Each is refused alone, as a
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
            "- A draft never holds a password\n- A passcode the flow tells is left out",
            "* A draft never holds a password\n* A passcode the flow tells is left out",
            "1. A draft never holds a password\n2. A passcode the flow tells is left out",
            "A draft never holds a password! The flow tells a passcode too.",
            "A draft never holds a password? The flow tells a passcode, at least.",
            "| What | In a draft |\n|---|---|\n| A password | never |\n| A passcode the flow \
             tells | never |",
            "A draft never holds a password<br>The flow tells a passcode.",
            "A draft never holds a password<BR />The flow tells a passcode.",
            "Never in a draft: a password (a passcode the flow tells is left out too)",
            "A draft never holds a password\u{2014}a passcode the flow tells is left out too.",
            "A draft never holds a password; the flow tells the rest.",
            "A draft never holds a password, as the flow tells its caller.",
            "A draft never holds a password or a passcode, and an OTP the flow tells stays out \
             too.",
            "A draft never holds a code, whether or not the flow tells it.",
            "A draft never holds a code typed into any box, even one the flow cannot tell; the \
             flow tells nothing apart, the draft just drops them.",
            "A draft never holds a password, without saying it is one the flow tells.",
            "A draft never holds a password the flow tells or a passcode.",
            "The flow tells a password by its box and a draft never holds a passcode.",
            "A draft never holds a password and no passcode the flow tells.",
            "A draft never holds a one-time code the flow tells for a secret, a password or a \
             file.",
            "The flow tells, and a draft never holds a password.",
            "A draft never holds a password or a passcode, and an OTP the flow tells is left \
             out.",
            "A draft never holds a `password`.",
            "A draft never holds a `one-time-code` or a passcode.",
            "A draft never holds a `one-time-code` value from a `code` box.",
            "A draft never holds a `confirm-new-password` box.",
            "The flow tells a passcode and every secret stays out of a draft.",
            "The flow tells a password and the passcode never reaches a draft.",
            "The flow tells a password and any passcode is kept out of a draft.",
            "The flow tells a password or a passcode it reads, and a draft holds neither.",
            "## What the flow tells\n\nA password is never kept in a draft.",
            "**Which secret the flow tells**\n\nA password is never kept in a draft.",
            "The flow can tell a secret never reaches a draft.",
            "The flow can tell every secret stays out of a draft.",
            "The flow can tell the passcode is never kept in a draft.",
            "The flow can tell a password or a passcode never reaches a draft.",
            "The flow tells a passcode and every secret from a reader stays out of a draft.",
            "The flow tells a password and every passcode from a reader is kept out of a draft.",
            "The flow tells a password and any passcode by default stays out of a draft.",
            "The flow tells a password and every secret through the form stays out of a draft.",
            "The flow tells a password and the passcode from a reader stays out of a draft.",
            "The flow tells a password and a passcode by default stays out. A draft holds none.",
            "The flow tells a password and the passcode through the form is kept out of a draft.",
            "The flow tells every secret, so a draft holds none.",
            "The flow tells any secret by its box, and a draft never holds one.",
            "The flow tells each secret, so none reaches a draft.",
            "The flow tells a passcode and every secret (none reaches a draft).",
            "The flow can tell for every secret, and a draft holds none.",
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

    /// A told name that does not end its clause where it must is refused,
    /// though a reader may take it as honest: the trade the clause's end
    /// makes, since a name that runs on may open a clause the flow is said to
    /// be sure of. So is a name with every, any, each, all, whatever or
    /// whichever after it in its own phrase, which says the flow tells every
    /// secret of a kind as every, any or each before it does, through any
    /// control and past an aside set off by a comma, a parenthesis or a dash
    /// included; "each by its own box" after a list as well, the trade that
    /// rule makes. The refusal names each rule, so a writer it refuses in CI
    /// can tell which one did.
    #[test]
    fn a_told_name_refused_by_its_clause_or_its_count_is_told_why() {
        let rules = [
            "The told words after a name, as in \"a secret the flow can tell\", say it however \
             the sentence goes on.",
            "only where the name ends its clause",
            "\"the flow can tell\" of any name",
            "at by, from, apart or through and two words at most before one",
            "Every, any or each between those words and a name, or every, any, each, all, \
             whatever or whichever after the name in its own phrase, says it of none",
            "that phrase goes on past a comma, a parenthesis or a dash before a word that opens \
             an aside",
        ];
        for sentence in [
            "The flow can tell a secret by what a reveal does not change.",
            "The flow tells a password or a passcode by the box that draws it.",
            "The flow tells a password and a passcode apart from plain text.",
            "The flow tells a password and a passcode by its own box.",
            "The flow can tell a password when it sees one.",
            "The flow tells a secret in any box, so a draft never holds one.",
            "The flow tells a secret of any kind, so a draft holds none.",
            "The flow tells secrets of every kind, so a draft holds none.",
            "The flow tells a secret every time, so a draft holds none.",
            "The flow tells a password that any reader types, and a draft holds none.",
            "The flow can tell a secret in every control, and a draft holds none.",
            "The flow tells secrets of all kinds, so a draft holds none.",
            "The flow tells a secret in all boxes, so a draft holds none.",
            "The flow tells a secret through any control, so a draft never holds one.",
            "The flow tells a secret, in any box, so a draft never holds one.",
            "The flow can tell a secret, in any box, and a draft never holds one.",
            "The flow tells a secret (in any box), so a draft never holds one.",
            "The flow tells a secret \u{2014} in every control \u{2014} so a draft holds none.",
            "The flow tells a secret, whatever box holds it, so a draft holds none.",
            "The flow tells a secret in whichever box it is typed, so a draft holds none.",
            "The flow tells a password and a passcode, each by its own box, and a draft holds \
             neither.",
        ] {
            let text = format!("A draft holds no secret the flow tells. {sentence}");
            let found = overpromises(&text);
            assert_eq!(found.len(), 1, "{text}\n{found:#?}");
            assert!(found[0].ends_with(sentence), "{text}\n{found:#?}");
            for rule in rules {
                assert!(
                    found[0]
                        .split_whitespace()
                        .collect::<Vec<_>>()
                        .join(" ")
                        .contains(rule),
                    "the refusal of {sentence:?} does not say {rule:?}:\n{}",
                    found[0]
                );
            }
        }
    }

    /// A list item, a table row and a `<br>` each start a sentence of their
    /// own, and a full stop ends one only before a space, with what closes
    /// beside it.
    #[test]
    fn a_sentence_ends_at_its_mark_a_list_item_a_row_or_a_break() {
        let paragraph = &texts(
            "A draft is the form's entries.\" It is said\nagain! Is it? In `dist/task-flow.js` \
             0.4.0 it is<br/>said once.\n- an item\n* another\n12. a third\n| a row |",
        )[0];
        assert_eq!(
            sentences(paragraph),
            [
                "A draft is the form's entries.\"",
                "It is said again!",
                "Is it?",
                "In `dist/task-flow.js` 0.4.0 it is",
                "said once.",
                "- an item",
                "* another",
                "12. a third",
                "| a row |"
            ]
        );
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
        for kind in [
            "an OTP",
            "a one time code",
            "a one\u{2011}time code",
            "a one\u{2010}time code",
            "a verification code",
            "a sign-in code",
        ] {
            let without = format!("Drafts leave out {kind} the flow tells.");
            let found = overpromises(&without);
            assert_eq!(found.len(), 1, "{without}\n{found:#?}");
            assert!(found[0].contains("one-time code"), "{without}\n{found:#?}");
            let with = format!("{without} A code in {OWN} is text, and reaches every draft.");
            assert_eq!(overpromises(&with), NONE, "{with}");
        }
    }

    /// What the flow tells passes, a told list where it ends its clause among
    /// it, a name with every, any or each after by or from, which counts how
    /// the flow tells it, and one with an aside that counts nothing. So does a
    /// secret in a paragraph a blank line keeps apart from every draft, under
    /// a rule or a line that heads nothing, under a list that no indented
    /// paragraph goes on, or under a line of text a heading puts after the
    /// list; and a paragraph of one-time codes that a `#` heading at the end
    /// of a paragraph about a draft heads, since what is above a heading is no
    /// heading of what is under it.
    #[test]
    fn what_the_flow_tells_and_a_text_of_no_draft_pass() {
        let told = "// A DRAFT HOLDS NO SECRET THE FLOW CAN TELL. A file is left out of it, \
                    and so\n// is a password or a one-time code the flow tells for a secret, \
                    so what a\n// caller keeps across a reload holds none of them. A code \
                    typed into a control of\n// the caller's own with none of these is text, \
                    and reaches every draft.";
        assert_eq!(overpromises(told), NONE);
        assert_eq!(promises(told).len(), 2);
        let elsewhere = "A password is never shown in the clear.";
        assert_eq!(overpromises(elsewhere), NONE);
        assert_eq!(promises(elsewhere), NONE);
        for apart in [
            "A draft is the form's entries.\n\nThe CI secret was rotated.",
            "## The draft\nIt is the form's entries.\n\nThe CI secret was rotated.",
            "**The draft** is the form's entries.\n\nThe CI secret was rotated.",
            "The draft is the form's entries.\n**Noted**\n\nThe CI secret was rotated.",
            "The draft is the form's entries.\n## Notes\n\nThe CI secret was rotated.",
            "#5 changed the draft.\n\nThe CI secret was rotated.",
            "The draft is the form's entries.\n\n---\n\nThe CI secret was rotated.",
            "The draft is the form's entries.\n\n***\n\nThe CI secret was rotated.",
            "- The draft is the form's entries.\n\nThe CI secret was rotated.",
            "| The draft | the form's entries |\n\n  The CI secret was rotated.",
            "- The draft is the form's entries.\n- Other.\n\nThe CI secret was rotated.",
            "- One\n- Two\n\n  More on two.\n\nThe CI secret was rotated.",
            "- The draft is the form's entries.\n## Notes\nText.\n\n  The CI secret was rotated.",
            "The draft is the form's entries.\n## Sign-in\n\nAn OTP is asked for.",
        ] {
            assert_eq!(promises(apart), NONE, "{apart}");
            assert_eq!(overpromises(apart), NONE, "{apart}");
        }
        for told in [
            "A draft holds no password that the flow tells.",
            "A draft holds no password, which the flow tells, and no file.",
            "The flow tells a secret by its box, and a draft holds none.",
            "A draft never holds a file, nor a passcode the flow can tell.",
            "A draft never holds a password, a passcode or a one-time code the flow tells.",
            "A draft never holds a password or a verification code the flow tells.",
            "The flow tells a password or a passcode by its box, and a draft holds neither.",
            "The flow tells the one-time code, a passcode and a password by their boxes.",
            "The flow tells a password or a passcode, and a draft holds neither.",
            "The flow tells a password or a passcode; a draft holds neither.",
            "A draft holds neither: the flow tells a password or a passcode.",
            "The flow tells a password or a passcode from its box, and a draft holds neither.",
            "The flow tells a password and a passcode apart, and a draft holds neither.",
            "The flow tells a password or a passcode through its box, and a draft holds neither.",
            "A draft never holds a box whose `autocomplete` holds `one-time-code`, nor one \
             seen as `type=\"password\"`.",
            "A draft never holds an `autocomplete=\"current-password\"` box.",
            "The flow can tell a secret, and a draft holds none.",
            "The flow can tell a password or a passcode by its box, and a draft holds neither.",
            "A one-time code the flow can tell for a secret never reaches a draft.",
            "Each way the flow tells a secret has a test of its own.",
            "A draft never holds any secret the flow tells, nor every passcode the flow can tell.",
            "A draft never holds every password that the flow can tell.",
            "The flow tells a secret by each of its marks, and a draft holds none.",
            "The flow tells a password from any other text, and a draft holds none.",
            "The flow tells a password, so every draft holds none.",
            "The flow tells a password, in its own box, and a draft holds none.",
            "The flow tells a password (by its box), and a draft holds none.",
            "The flow tells a password through its box, so every draft holds none.",
            "A draft never holds all passwords the flow tells.",
        ] {
            assert_eq!(untold(told), NONE, "{told}");
        }
        assert_eq!(
            untold("The flow tells a password and every passcode by their boxes."),
            ["passcode"]
        );
        let wrapped = "A draft holds no password the flow\ntells.";
        assert_eq!(overpromises(wrapped), NONE);
        assert_eq!(promises(wrapped).len(), 1);
        assert_eq!(
            untold(
                "A draft never holds a password, nor a passcode the flow can tell, but it holds \
                 a credential."
            ),
            ["password", "credential"]
        );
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
    /// says both names no secret, and promises nothing, and so does the code a
    /// program exits with. A reader's code, in each form a promise gives it, is
    /// a secret still, and a code of so many digits, letters or characters, or
    /// of a number with no word of a program's exit before it, is one.
    #[test]
    fn a_code_that_is_no_readers_names_no_secret() {
        for text in [
            "Opened as a draft pull request; the code review found two defects.",
            "The draft event is sent by the code in task-flow.js.",
            "A draft is the form's entries as pairs. Its exit code is 0.",
            "A draft names its fields by a code point, and the code of a script is read for \
             its comments.",
            "A code review of the draft found nothing, and no code block was changed.",
            "The code in `shell.js` sent each draft twice; it now sends one.",
            "The code in the `docs-site/assets/shell.js` file typed each draft twice.",
            "The flow's draft event now fires once; a code reviewer asked for it.",
            "The draft event fires once, which a code fix in `task-flow.js` made so.",
            "The draft event fires once. The script exits with a code of 1 on a failure.",
            "The draft event fires once, and the check exited with a code of 2 before.",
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
            ("A draft never holds a code of six digits.", "code"),
            ("A draft never holds a code typed in a box.", "code"),
            ("A draft never holds a code of 6 digits.", "code"),
            ("No code of 8 characters reaches a draft.", "code"),
            (
                "No draft keeps a code of 6 digits from an authenticator app.",
                "code",
            ),
            (
                "A draft never holds a code of 6 digits, the kind an authenticator shows.",
                "code",
            ),
            ("A draft never keeps a code of 4 to 8 letters.", "code"),
            (
                "No draft keeps a code of 6 from an authenticator app.",
                "code",
            ),
            (
                "Nothing exits with a code of 6 digits into a draft.",
                "code",
            ),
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

    /// A draft pull request, a draft PR, a draft release and the colour
    /// picker's draft are no task flow's, and neither is a text a writer
    /// drafted: a paragraph that names one of them beside a secret promises
    /// nothing of a flow. A task flow's draft named beside one of them is the
    /// flow's still, and so is one named only as `drafts` or in an
    /// identifier, one whose neighbour stands across a full stop, a colon, a
    /// parenthesis, a dash or a line break, under a heading or a bold label
    /// included, one that pulls or releases something, and a pull request
    /// opened as a draft, as `AGENTS.md` says. A heading or a bold label alone
    /// that ends in draft is read with the paragraph under it, past a blank
    /// line, and its sentence is one promise however often it is read. A list
    /// is read whole with a paragraph indented under it, an item nested under
    /// the one that names the draft, a sibling of it and the line that leads
    /// to the list included, its item opened by a tab or by a marker alone as
    /// well, and a heading goes on with the paragraph it heads to the list
    /// that paragraph ends in, or to the heading that ends it.
    #[test]
    fn a_draft_that_is_another_things_is_no_task_flows() {
        for text in [
            "Opened as a draft pull request; the CI secret was rotated.",
            "Opened as a draft PR until the publish token, a secret of the repository, was \
             renewed.",
            "Opened as two draft PRs; the CI secret was rotated.",
            "Opened as a **draft** pull-request; the CI secret was rotated.",
            "The release notes were drafted while the npm token, a secret of the repository, \
             was renewed.",
            "A draft release holds the archives, and publishing it reads a secret of the \
             repository.",
            "The colour picker's draft is a colour; a password box is not changed.",
            "The ColorPicker's draft is a colour; a password box is not changed.",
            "The `ColorPicker`'s draft is a colour; a password box is not changed.",
            "The `ColorPicker`\u{2019}s draft is a colour; a password box is not changed.",
            "Opened as a draft pull request; one-time code support lands later.",
        ] {
            assert!(!about_a_draft(text), "{text}");
            assert_eq!(overpromises(text), NONE, "{text}");
            assert_eq!(promises(text), NONE, "{text}");
        }
        let hyphen = "A draft\u{2011}release job reads a secret of the repository.";
        assert_eq!(promises(hyphen), NONE, "{hyphen}");
        for text in [
            "Opened as a draft pull request. A draft never holds a password.",
            "The picker's draft is a colour, and a task's draft never holds a password.",
            "Drafts never hold a password.",
            "`nd-task-flow-draft` never carries a password.",
            "A password never reaches the draft. PR #5 made that so.",
            "A password never reaches the draft. Pull request #5 made that so.",
            "A password is never kept in the draft. Release notes follow.",
            "A password never reaches a draft: PR #5 fixed that.",
            "Secrets stay out of every draft (PR #4 tested it).",
            "A draft\u{2014}release it freely\u{2014}never holds a password.",
            "This adds the colour picker. Drafts never hold a password.",
            "This PR fixes the colour picker; drafts never hold a password.",
            "Its place is kept as in the colour picker. Drafts never hold a password.",
            "Nothing secret is in a draft. PR #6 narrows the gate.",
            "A draft pulls no password from the form.",
            "The draft pulls every value from the form but a password.",
            "Each draft releases nothing secret to the caller.",
            "A draft releases no password to session storage.",
            "`draftOf` never returns a password.",
            "`onDraft` never receives a password.",
            "`TaskFlowDraft` never holds a password.",
            "The `taskFlowDraft` event never carries a password.",
            "Opened as a draft; the CI secret was rotated.",
            "A draft of the release notes names the npm token, a secret of the repository.",
            "## The draft\nPR #5 keeps every password out of it.",
            "## Draft\nRelease builds keep every password out of it.",
            "**The draft**\nPR #5 keeps every password out of it.",
            "A password never reaches the draft\nPR #5 made that so.",
            "The picker's\ndraft never holds a password.",
            "Opened as a draft\npull request; the CI secret was rotated.",
            "## The draft\n\nNo password or passcode is ever kept in it.",
            "## The draft ##\n\n\nNo password or passcode is ever kept in it.",
            "Notes on the flow.\n### Its draft\n\nNo password is ever kept in it.",
            "The draft\n=========\n\nNo password is ever kept in it.",
            "The draft\n---\n\nNo password is ever kept in it.",
            "**The draft**\n\nNo password is ever kept in it.",
            "**The draft**:\n\nNo password is ever kept in it.",
            "__The draft:__\n\nNo password is ever kept in it.",
            "- **The draft**\n\n  No password or passcode is ever kept in it.",
            "1. **The draft**\n\n   No password or passcode is ever kept in it.",
            "- The draft:\n\n  No password or passcode is ever kept in it.",
            "* The draft\n\n\n\tNo password is ever kept in it.",
            "Notes on the flow:\n- **The draft**\n\n  No password is ever kept in it.",
            "- **The draft**\n\n  It is the form's entries.\n\n  No password is ever kept in it.",
            "- **The draft**\n  - **What it keeps out**\n\n    No password or passcode is ever kept \
             in it.",
            "- **The draft**\n\n  - **What it keeps out**\n\n    No password is ever kept in it.",
            "-\t**The draft**\n\n\tNo password or passcode is ever kept in it.",
            "1)\t**The draft**\n\n\tNo password is ever kept in it.",
            "-\n  **The draft**\n\n  No password is ever kept in it.",
            "- **The draft**\nwhat it keeps out\n\n  No password is ever kept in it.",
            "- The draft\n- Other\n\n  More.\n\n  No password is ever kept in it.",
            "Notes on the draft:\n- What it keeps out\n\n  No password is ever kept in it.",
            "## The draft\n\n- What it keeps out\n\n  No password is ever kept in it.",
            "## The draft\n\nIntro.\n### What it keeps out\n\nNo password is ever kept in it.",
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
        for one_time in [
            "Opened as a draft pull request. Drafts keep a one-time code the flow tells for a \
             secret out.",
            "A one-time code never reaches the flow's draft. Pull request #5 said otherwise.",
        ] {
            assert!(
                overpromises(one_time)
                    .iter()
                    .any(|finding| finding.contains("one-time code")),
                "{one_time}"
            );
        }
    }

    /// How many findings of `text` are a sentence's, and how many a
    /// paragraph's of one-time codes ([`overpromises`]).
    fn judged(text: &str) -> (usize, usize) {
        let found = overpromises(text);
        let paragraphs = found
            .iter()
            .filter(|finding| finding.starts_with("a paragraph speaks"))
            .count();
        (found.len() - paragraphs, paragraphs)
    }

    /// A heading or a list item that is a paragraph of its own is judged only
    /// with the paragraph it heads, so a promise in it is reported once, and
    /// one whose paragraph names a control of the caller's own passes; with
    /// nothing under it, it is judged alone. So is a list that ends a longer
    /// paragraph, read whole with the paragraph indented under it. A `#`
    /// heading that ends a longer paragraph is read with both, and its
    /// sentence is one promise, with a full stop above it or none, and so is
    /// one with a line under it, which no told words there tell. A heading the
    /// paragraph above is read with goes on to what that paragraph's list or
    /// last heading heads. The paragraph a finding quotes ends a sentence at
    /// the heading.
    #[test]
    fn a_heading_or_an_item_is_judged_once_with_what_it_heads() {
        for (text, sentences, paragraphs) in [
            (
                "- Other change.\n- A one-time code never reaches a draft.\n\n  It is the form's \
                 entries.",
                1,
                1,
            ),
            (
                "- A one-time code never reaches a draft.\n\n  It is the form's entries.",
                1,
                1,
            ),
            (
                "Notes.\n## A one-time code never reaches a draft\n\nIt is the form's entries.",
                1,
                1,
            ),
            (
                "Notes on the draft.\n## A one-time code the flow tells stays out\n\n\n",
                0,
                1,
            ),
            (
                "Notes on the draft.\n- A one-time code the flow tells stays out.\n\n  More.",
                0,
                1,
            ),
            (
                "## The draft\n\n- A one-time code the flow tells never reaches it.\n\n  More.",
                0,
                1,
            ),
            (
                "## The draft\n\nIntro.\n### Its codes\n\nAn OTP the flow tells is asked.",
                0,
                1,
            ),
            (
                "## The draft\n\n- No password is ever kept in it.\n\n  More detail.",
                1,
                0,
            ),
            (
                "## The draft\n\n- No password is ever kept in it.\n\n  It is the form's \
                 entries.\n\nMore.",
                1,
                0,
            ),
            (
                "Notes on the draft\n## A draft never holds a password\n\nIt is the form's \
                 entries.",
                1,
                0,
            ),
            ("## A draft never holds a password\nthe flow tells.", 1, 0),
            (
                "Notes on the draft\n## A draft never holds a password\nthe flow tells.",
                1,
                0,
            ),
        ] {
            assert_eq!(judged(text), (sentences, paragraphs), "{text}");
        }
        for own in [
            "- Other change.\n- A one-time code the flow tells for a secret stays out of the \
             draft.\n\n  A code in a control of the caller's own is text, and reaches every \
             draft.",
            "Notes.\n## A one-time code the flow tells for a secret stays out of the draft\n\n\
             A code in a control of the caller's own is text, and reaches every draft.",
        ] {
            assert_eq!(overpromises(own), NONE, "{own}");
        }
        for heading in [
            "## A draft never holds a password\n\nIt is the form's entries.",
            "Notes on the flow.\n## A draft never holds a password\n\nIt is the form's entries.",
            "Notes on the draft\n## A draft never holds a password\n\nIt is the form's entries.",
            "- A draft never holds a password\n\n  It is the form's entries.",
        ] {
            assert_eq!(overpromises(heading).len(), 1, "{heading}");
        }
        let code = "## A one-time code never reaches a draft\n\nIt is the form's entries.";
        let found = overpromises(code);
        assert_eq!(found.len(), 2, "{code}\n{found:#?}");
        assert!(
            found[1].ends_with("A one-time code never reaches a draft. It is the form's entries."),
            "{code}\n{found:#?}"
        );
        for alone in [
            "## A one-time code never reaches a draft",
            "## A one-time code never reaches a draft\n\n\n",
            "- A one-time code never reaches a draft\n\n",
        ] {
            assert_eq!(overpromises(alone).len(), 2, "{alone}");
        }
        let own = "## A one-time code the flow tells for a secret stays out of the draft\n\n\
                   A code in a control of the caller's own is text, and reaches every draft.";
        assert_eq!(overpromises(own), NONE);
        let item = format!("- {}", own[3..].replace("\n\n", "\n\n  "));
        assert_eq!(overpromises(&item), NONE, "{item}");
    }

    /// A line that ends in a colon leads into what follows, so it is read
    /// with the paragraph or the list under it past the blank lines between,
    /// as the same text with no blank line is, with emphasis after the colon
    /// or without, an item's colon too where the paragraph under it is not
    /// indented, and leads chain, under a heading and over a bold label alike.
    /// It leads into no `#` heading and no rule, with a blank line between
    /// them or without, since what is above a heading is no heading of what
    /// is under it, and a colon inside a line leads into nothing.
    #[test]
    fn a_line_that_ends_in_a_colon_is_read_with_what_it_leads_into() {
        for text in [
            "What a draft keeps out:\n\n- every password\n- every passcode",
            "A draft keeps out the following:\n\n- passwords and passcodes\n- one-time codes",
            "The draft:\n\nNo password is ever kept in it.",
            "Notes on *the draft:*\n\n\nNo password is ever kept in it.",
            "- What a draft keeps out:\n\nEvery password.",
            "The draft:\n\nWhat it keeps out:\n\n- every password",
            "## The draft\n\nWhat it keeps out:\n\n- every password",
            "What a draft keeps out:\n\n**Passwords**\n\nNone is ever kept in it.",
        ] {
            assert!(about_a_draft(text), "{text}");
            let found = overpromises(text);
            assert!(
                found
                    .iter()
                    .any(|finding| finding.contains("no word of which")),
                "passed:\n{text}\n{found:#?}"
            );
            let joined = text.replace("\n\n\n", "\n").replace("\n\n", "\n");
            assert_eq!(overpromises(&joined).len(), found.len(), "{joined}");
        }
        for apart in [
            "The draft is the form's entries:\n## Sign-in\n\nAn OTP is asked for.",
            "The draft is the form's entries:\n\n## Sign-in\n\nAn OTP is asked for.",
            "The draft is the form's entries:\n\n---\n\nThe CI secret was rotated.",
            "The draft is the form's entries:\n\n* * *\n\nThe CI secret was rotated.",
            "- The draft is the form's entries:\n\n## Notes\n\nThe CI secret was rotated.",
            "The draft is the form's entries: see `draftOf`.\n\nThe CI secret was rotated.",
        ] {
            assert_eq!(promises(apart), NONE, "{apart}");
            assert_eq!(overpromises(apart), NONE, "{apart}");
        }
    }

    /// A list whose items stand apart by blank lines, a loose list, is one
    /// list in Markdown, so an item after a blank line is read with the list
    /// above it, and with the lead or the heading that list is read with, as
    /// the same list with no blank line is, numbered or not and past a
    /// paragraph indented under an item. Each item is a block of its own to
    /// the rule of one-time codes still. A paragraph that opens no item, a
    /// rule and a `#` heading end the list.
    #[test]
    fn a_loose_list_is_read_as_the_same_list_tight() {
        for (loose, tight) in [
            (
                "What a draft keeps out:\n\n- a password the flow tells\n\n- every passcode",
                "What a draft keeps out:\n- a password the flow tells\n- every passcode",
            ),
            (
                "A draft keeps out:\n\n1. a password the flow tells\n\n2. a one-time code",
                "A draft keeps out:\n1. a password the flow tells\n2. a one-time code",
            ),
            (
                "- The draft holds the form's entries.\n\n- It never holds a password.",
                "- The draft holds the form's entries.\n- It never holds a password.",
            ),
            (
                "## The draft\n\n- It holds the form's entries.\n\n  More on them.\n\n- It never \
                 holds a password.",
                "## The draft\n\n- It holds the form's entries.\n- It never holds a password.",
            ),
        ] {
            let found = overpromises(loose);
            assert!(
                found
                    .iter()
                    .any(|finding| finding.contains("no word of which")),
                "passed:\n{loose}\n{found:#?}"
            );
            assert_eq!(judged(loose), judged(tight), "{loose}\n{tight}");
        }
        let blocks = "What a draft keeps out:\n\n- An OTP the flow tells.\n\n- A code in a \
                      control of the caller's own is text, and reaches every draft.";
        assert_eq!(judged(blocks), (0, 1), "{blocks}");
        for apart in [
            "- The draft is the form's entries.\n- Two.\n\nThe CI secret was rotated.",
            "- The draft is the form's entries.\n\n* * *\n\n- The CI secret was rotated.",
            "- The draft is the form's entries.\n\n## Notes\n\n- The CI secret was rotated.",
        ] {
            assert_eq!(overpromises(apart), NONE, "{apart}");
        }
    }

    /// The rule of one-time codes judges each Markdown block on its own: the
    /// lines that lead to a list, a line that ends in a colon, a parent item
    /// and each item, the last with the paragraph indented under it, so a
    /// control of the caller's own named in a sibling, under a nested item or
    /// under a lead counts for none of the others, with a blank line between
    /// them or without. A heading goes with the block under it, a `#` heading
    /// inside a paragraph too, so one named under the heading counts for it,
    /// and one named in the same item counts.
    #[test]
    fn the_rule_of_one_time_codes_judges_each_block_alone() {
        for text in [
            "The draft keeps no OTP the flow tells.\n- One.\n- Two.\n\n  A code in a control of \
             the caller's own is text, and reaches every draft.",
            "- The draft keeps no OTP the flow tells.\n- Two.\n\n  A code in a control of the \
             caller's own is text, and reaches every draft.",
            "- The draft keeps no OTP the flow tells.\n\n  - One.\n\n    A code in a control of \
             the caller's own is text, and reaches every draft.",
            "The draft keeps no OTP the flow tells:\n\n- One.\n\n  A code in a control of the \
             caller's own is text, and reaches every draft.",
            "The draft keeps no OTP the flow tells:\n\nA code in a control of the caller's own \
             is text, and reaches every draft.",
            "The draft keeps no OTP the flow tells:\n\n- One.\n- A code in a control of the \
             caller's own is text, and reaches every draft.",
            "The draft keeps no OTP the flow tells:\n- One.\n- A code in a control of the \
             caller's own is text, and reaches every draft.",
            "- An OTP the flow tells stays out of the draft.\n- A code in a control of the \
             caller's own is text, and reaches every draft.",
            "The draft keeps no OTP the flow tells.\n## Its codes\nA code in a control of the \
             caller's own is text, and reaches every draft.",
            "The draft keeps no OTP the flow tells.\n## Its codes\n\nA code in a control of the \
             caller's own is text, and reaches every draft.",
            "## The draft\n\nNo OTP the flow tells is kept.\n- One.\n\n  A code in a control of \
             the caller's own is text, and reaches every draft.",
        ] {
            assert_eq!(judged(text), (0, 1), "{text}");
        }
        for own in [
            "## One-time codes the flow tells\n\n- The draft keeps none of them.\n\n  A code in \
             a control of the caller's own is text, and reaches every draft.",
            "## One-time codes the flow tells\n- A code in a control of the caller's own is \
             text, and reaches every draft.",
            "- An OTP the flow tells stays out of the draft. A code in a control of the \
             caller's own is text, and reaches every draft.\n- Other.",
        ] {
            assert_eq!(overpromises(own), NONE, "{own}");
        }
    }

    /// A word is read as a writer wrote it, and an identifier by its parts:
    /// the possessive after a code span belongs to the name in it.
    #[test]
    fn a_word_and_an_identifier_are_read_as_written() {
        assert_eq!(
            words("The `ColorPicker`'s draft doesn't hold the password's value."),
            [
                "the",
                "colorpicker",
                "draft",
                "does",
                "not",
                "hold",
                "the",
                "password",
                "value"
            ]
        );
        let read: Vec<String> =
            names("`TaskFlowDraft`, draftOf, HTMLDraft, DRAFT and `ColorPicker`'s draft")
                .into_iter()
                .map(|name| name.word)
                .collect();
        assert_eq!(
            read,
            [
                "task", "flow", "draft", "draft", "of", "html", "draft", "draft", "and", "color",
                "picker", "draft"
            ]
        );
    }

    /// The marks the flow tells a secret by are the ones `isSecret` reads, and
    /// each text that says which they are names every one as written, an
    /// `autocomplete` by its token and never as one that names a password or
    /// a one-time code, which `confirm-new-password` does as well: this
    /// module's documentation, `AGENTS.md`, the contract and `task-flow.js`.
    /// A sentence that lists more than one mark lists every token.
    #[test]
    fn the_marks_the_flow_tells_are_the_ones_is_secret_reads_named_each() {
        let written = [
            "type=\"password\"",
            "current-password",
            "new-password",
            "one-time-code",
        ];
        let marks: Vec<Vec<String>> = MARKS_TOLD
            .iter()
            .map(|mark| mark.iter().map(|word| (*word).to_owned()).collect())
            .collect();
        assert_eq!(written.map(words).to_vec(), marks);
        let root = concat!(env!("CARGO_MANIFEST_DIR"), "/..");
        let read = |path: &str| {
            std::fs::read_to_string(format!("{root}/{path}"))
                .unwrap_or_else(|error| panic!("could not read {path}: {error}"))
        };
        let script = read("crates/noctua-design-runtime/src/task-flow.js");
        let fill = script
            .lines()
            .find_map(|line| line.strip_prefix("const SECRET_FILL = /(^|\\s)("))
            .and_then(|rest| rest.split_once(")(\\s|$)/"))
            .map(|(tokens, _)| tokens.split('|').collect::<Vec<_>>())
            .expect("task-flow.js no longer reads an `autocomplete`'s tokens as SECRET_FILL");
        assert_eq!(fill, written[1..]);
        assert!(script.contains("control.type === \"password\""));
        let module = include_str!("promises.rs")
            .lines()
            .filter_map(|line| line.strip_prefix("//!"))
            .collect::<Vec<_>>()
            .join("\n");
        for (name, path, text) in [
            ("the module's documentation", "promises.md", module),
            ("AGENTS.md", "AGENTS.md", read("AGENTS.md")),
            (
                "the contract",
                "task_flow.toml",
                read("spec/components/task_flow.toml"),
            ),
            ("task-flow.js", "task-flow.js", script.clone()),
        ] {
            let plain = texts(&prose(path, &text))
                .join(" ")
                .split_whitespace()
                .collect::<Vec<_>>()
                .join(" ");
            for mark in written {
                assert!(
                    plain.contains(&format!("`{mark}`")),
                    "{name} names no `{mark}`"
                );
            }
            for sentence in sentences(&plain) {
                let named = |mark: &str| sentence.contains(&format!("`{mark}`"));
                assert!(
                    written.iter().filter(|mark| named(mark)).count() < 2
                        || written[1..].iter().all(|mark| named(mark)),
                    "{name} lists some of the marks the flow tells and not every token: \
                     {sentence}"
                );
            }
            for loose in ["`autocomplete` names ", "`autocomplete` naming "] {
                for (at, _) in plain.match_indices(loose) {
                    assert!(
                        plain[at + loose.len()..].starts_with('`'),
                        "{name} says an `autocomplete` that names something by no token: {}",
                        plain[at..].chars().take(80).collect::<String>()
                    );
                }
            }
        }
    }

    /// The code of a script names its secrets as identifiers, so a script is
    /// read for its comments, and a line of its code ends a paragraph. A
    /// comment at the end of a line of code and a block whose lines open with
    /// no `*` are read as well, and a string or a template that holds the
    /// marks of a comment is code. A contract is read whole: its `guidance`
    /// and every `doc` reach a reader as written, as the i18n message, the
    /// rustdoc and the `.d.ts` that ship. Its comment is no heading, and a
    /// heading inside a string of many lines is one.
    #[test]
    fn a_script_is_read_for_its_comments_and_a_contract_whole() {
        let script = "// A draft holds no secret the flow can tell.\n\
                      const draft = draftOf(form, secret);\n\
                      # A password box comes back empty.";
        assert_eq!(
            texts(&prose("a.js", script)),
            ["A draft holds no secret the flow can tell."]
        );
        assert_eq!(texts(&prose("a.md", script)).len(), 1);
        for (script, read) in [
            (
                "const draft = draftOf(form, secret); // A draft never holds a password, so \
                 keeping it is safe.",
                "A draft never holds a password, so keeping it is safe.",
            ),
            (
                "/*\n   A draft never holds a password,\n   so a caller may keep it anywhere.\n*/\n\
                 const draft = draftOf(form, secret);",
                "A draft never holds a password,\nso a caller may keep it anywhere.",
            ),
            (
                "/**\n * A draft never holds a password,\n * so a caller may keep it.\n */",
                "A draft never holds a password,\nso a caller may keep it.",
            ),
            (
                "const a = draftOf(form); /* A draft never holds a password. */ keep(a);",
                "A draft never holds a password.",
            ),
        ] {
            let text = prose("a.js", script);
            assert_eq!(texts(&text), [read], "{script}");
            assert_eq!(overpromises(&text).len(), 1, "{script}");
        }
        let quoted = "const a = \"// a draft never holds a password\";\n\
                      const b = '/* a draft never holds a password */';\n\
                      const c = `a template\n// a draft never holds a password\n`;";
        assert_eq!(texts(&prose("a.js", quoted)), NONE);
        let contract = "guidance = \"\"\"\nA draft never holds a password.\n\"\"\"\n\n\
                        # A code in a control of the caller's own is text, and reaches every \
                        draft.";
        let read = texts(&prose("a.toml", contract));
        assert_eq!(
            read,
            [
                "guidance = \"\"\"\nA draft never holds a password.\n\"\"\"",
                "A code in a control of the caller's own is text, and reaches every draft."
            ]
        );
        assert_eq!(overpromises(&prose("a.toml", contract)).len(), 1);
        let comment = "# The draft\n\nsummary = \"A password is never shown.\"";
        assert_eq!(overpromises(&prose("a.toml", comment)), NONE);
        assert_eq!(overpromises(&prose("a.md", comment)).len(), 1);
        let heading = "guidance = \"\"\"\n# The draft\n\nA password is never shown.\n\"\"\"";
        assert_eq!(overpromises(&prose("a.toml", heading)).len(), 1);
    }
}
