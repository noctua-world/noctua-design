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
//!   sentence that names a secret ([`secrets`]) in a block that is judged
//!   ([`judged_blocks`]) is read as one, whatever its words, and says of each
//!   secret it names that the flow tells it, where the name stands
//!   ([`told`]): the name and then "the flow tells" or "the flow can tell",
//!   with nothing between but the rest of a list of such names and `that` or
//!   `which` at most, or those words and then the name, with `for` or `as`
//!   and an article between at most, or an article at most and then the list
//!   it stands in, where that list ends its clause ([`ends_its_clause`]): at a
//!   mark or the sentence's end, or at by, from, apart or through and two
//!   words at most before one. After "the flow can tell" the first name ends
//!   its clause as well, and no every, any, each, all, whatever or whichever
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
//!   secret. A refusal names each of these rules and the words each reads
//!   ([`spoken`]), so a writer it refuses can tell which one did. A code span
//!   that holds a mark the flow tells a secret by and nothing else, with
//!   `autocomplete=` before it at most, `type="password"`, `current-password`,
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
//! - **A part of one-time codes that leaves out the caller's own box.** Where
//!   the judged blocks of a part speak of an OTP or a code of a kind a flow
//!   asks for, a one-time code, a one time code or a verification code among
//!   them ([`of_a_kind`]), the kind read by the word or two just before code
//!   in the code's own sentence ([`names_a_kind_of_code`]), so a heading
//!   "## Security" over "Code review of the draft." names none, the part names
//!   "a control of the caller's own", the one place a code is not told, in any
//!   of its blocks, judged or not ([`Part`]): the lines that lead to a list, a
//!   paragraph that ends in a colon, and each list item with every paragraph
//!   indented under it are parts of their own ([`Block::part`]), and a heading
//!   or a bold label indented under no item goes with the first block it
//!   heads. To this rule a bold label is neither a lead nor the lines above a
//!   list, though it ends in a colon or stands on the line just above an item,
//!   so `**Changes:**` goes with the first item under it as `**Changes**`
//!   does, a blank line between them or none, and a heading or a label
//!   indented under an item, the heading an underlined one since a `#` heading
//!   ends every list, is that item's, as a paragraph is, and the first item
//!   nested under it is a part of its own. So the first item under a heading
//!   names that control for the heading where the heading is judged for a
//!   later item that names the draft and nothing stands between them but
//!   subheadings and bold labels, each the first block the one above it heads,
//!   as the item is, which go with the heading as well, and a paragraph
//!   indented under a parent item names it for that item, and the first item
//!   nested under the parent item does not, being a part of its own; under a
//!   lead or the lines just above a list, the heading goes with that block,
//!   and the first item is a part of its own. That paragraph is judged with
//!   the parent item for a nested item that names the draft where the nested
//!   list is read with it: where it stands on the line just above that list,
//!   whatever it says, or is a lead, a bold label or an underlined heading
//!   past blank lines. Past a blank line any other paragraph is not judged for
//!   it, the nested list being read with the parent item. A
//!   `#` heading is read with no bold label and with no heading of as many `#`
//!   or more, so a `#` subheading under a bold label, or under a sibling
//!   subheading or a deeper one, is not the first block the one above it
//!   heads: the heading went with the first block between them, and the
//!   subheading is a part of its own with the first item under it, so a
//!   control named there does not count for the heading, though nothing but
//!   subheadings and bold labels stand between them. The refusal quotes the
//!   judged blocks alone.
//!
//! A sentence ends at a full stop, a question mark or an exclamation mark
//! before a space, at a line that opens a list item or a table row, between
//! two blocks ([`blocks`]), a heading and what it heads among them, and at a
//! `<br>`, and any other line break in it is a space ([`sentences`]). A list
//! of the names of a secret ends at a word that is no name, article, kind of
//! code, `or`, `and` or `nor` ([`listed`]), and at a comma before a word that
//! opens a clause of its own, such as `and`, `as`, `but`, `nor` or `whether`
//! ([`in_the_list`]), so the flow told of one secret, or in a list item, a
//! row, an aside or another predicate, tells none of the rest.
//!
//! A code is read as a secret where it is a reader's ([`a_readers_code`]),
//! whether or not the flow tells it: of a kind a flow asks for, with typed,
//! types, type, typing, entered, enters, enter, pasted, pastes or sent
//! ([`GIVEN`]) within four words after it, "type" the noun among them, with
//! in, into or from just after it and control, box, field or input
//! ([`CONTROLS`]) within three words after that, within three words of another
//! name of a secret, counted by a, every, each, any, no, another or one
//! ([`COUNTED`]) just before it, as a reader is given codes ("a code", "no
//! code", "a code of 6 digits"), or in a sentence that names an `OtpField`.
//! The word names a program's text and a number as often, and a code that is
//! none of these is no secret: a code review or a code reviewer, a code point
//! or a code fix, counted and followed by a word of [`COMPOUNDS`], an exit
//! code and the code of a script, each with no word that gives it after it,
//! and a code placed in a file ([`in_a_file`]), in, of or from ([`PLACED`]),
//! an article at most, and a name whose parts stand with no space between,
//! its last after a full stop and one of [`EXTENSIONS`], such as
//! `task-flow.js`, whatever word follows it: no word gives, holds or counts a
//! code placed in a file, which is a reader's only by its kind, by another
//! name of a secret beside it or by an `OtpField` in its sentence, so "the
//! code in `shell.js` sent each change twice" names no secret. A counted
//! code is the status a program exits with only as exit, exits, exited or
//! exiting ([`EXITS`]), `with` at most, the count, the code, `of` and a number
//! in digits, "exits with a code of 1" ([`an_exit_status`]); "exits with a
//! code other than 0" and "fails with a code of 1" are a reader's codes.
//!
//! The blocks of a part are judged where, with what the part is read with
//! ([`read_with`]), it says "draft" or "drafts" ([`about_a_draft`]), as a word
//! of its own or as a word of an identifier, which is cut where its case turns
//! ([`names`]): `draftOf`, `onDraft` and `TaskFlowDraft` name a draft, and
//! "drafted" does not; and each block the part is read with is judged as well,
//! a heading, a bold label, a lead, the lines above a list or a parent item,
//! without the rest of its own part, so a sibling of the item a heading went
//! with is not. Such a block is judged though it says no draft itself, so a
//! sentence it holds is refused for what is under it, as "## Password box" is
//! over an item that names the draft. Every such draft is read as
//! a task flow's but five, each written as one name on one line, with nothing
//! but spaces, a hyphen or Markdown marks between its words
//! ([`anothers_draft`]): a draft pull request, a draft PR, a draft release, the
//! picker's draft, `ColorPicker`'s too, and the flag `--draft`. A pull request
//! opened as a draft or that stays one, a draft of the release notes, and a
//! draft that pulls or releases something are read as a flow's, so a text that
//! means another thing's draft writes it one of those five ways. A part that
//! names one of the five beside a flow's draft speaks of the flow's still, and
//! so does one where a neighbour of a draft stands across a full stop, a colon,
//! a dash or a line break from it, as under a heading that ends in "draft".
//!
//! The text is read as Markdown blocks ([`blocks`]), and each block with what
//! it is read with ([`Block::parent`]). A heading, of `#` or underlined, and
//! a bold label alone in its paragraph, whatever line ends it, the line just
//! above a list item among them, are read with the first block under
//! them, a paragraph, a list or a table, across the blank lines between and
//! as a sentence of their own, and with no other, so the paragraph that "## The
//! draft" heads speaks of a draft and a later paragraph of the section is read
//! alone. A `#` heading opens a section where it stands, with a blank line
//! above it or none, so the paragraph above it is read apart from it, and is
//! read with the nearest heading of fewer `#` that the block above it is or is
//! read with, where it ends that block's paragraph, or stands under a heading
//! or a bold label with blank lines between or none, so a subsection's heading
//! chains to its section's and two of one level do not. Past a blank line
//! under a paragraph or a list item, a lead among them, though not a bold
//! label, a `#` heading is read with no heading, so a subsection's heading
//! after a paragraph of its section, a blank line between them, is read with
//! no heading of its section, as a later paragraph of the section is read
//! alone; past a blank line under a bold label, with a colon or not, it is
//! read as it is with none between, since a label heads as a heading does, so
//! where `**Changes:**` or `**Changes**` is read with a section's heading, a
//! subsection's heading under it is read with that heading too, and under a
//! label read with no heading it is read with no heading.
//! A paragraph whose last line ends in a colon, with the marks of emphasis
//! and of code after it at most, a lead such as "What a draft keeps out:", is
//! read with the block under it in the same way ([`leads`]), as it is with no
//! blank line between, but where that one is a `#` heading or a rule, since a
//! line above a heading is no heading of what is under it. A list item is read
//! with what its list is read with, the lead, the heading or the bold label
//! above the list, or the lines just above its first item, and an item nested
//! in another with that one, or with the block indented under that one that
//! its list follows, the lines just above its first item, whatever they say,
//! or a lead, a bold label or an underlined heading past blank lines; a
//! paragraph indented
//! past an item's marker, after a blank line, is that item's, so
//! "- **The draft**" heads one, and with the item they make one part. No item
//! is read with a sibling, whether the list's items stand apart by blank lines
//! or not, so a list of changes that names a flow's draft in one item and a
//! secret in another promises nothing. A table is no block of its own: its
//! rows, the lines that open with `|`, are lines of the paragraph they stand
//! in, the lines just above and below them with no blank line between among
//! them, so every row of a table is read with every other, each a sentence of
//! its own, and the same changes written as a table's rows are refused where
//! the list passes. A paragraph that is not indented and
//! opens no item ends every list, and goes on with the list's last block only
//! where that block's last line leads into it; a `#` heading or a rule ends
//! every list too. An item opens at `-`, `+`, `*` or a number and `.` or `)`,
//! and then a space, a tab or the line's end ([`opens_a_list_item`]), and is
//! nested where its marker stands two columns or more past the open item's.
//!
//! The gate reads prose by its marks and its words, so it reads these forms
//! and no others, and a promise written in another passes unread: a part
//! that speaks of a draft without the word, by "it" or by what a caller keeps,
//! a sibling item's "it" among them; a paragraph of a section past the one its
//! heading is read with and what that one leads into; a line that leads in
//! with a full stop or a dash; a block quote, a code block and an HTML block,
//! read as paragraphs of prose with their marks as text; a name of a secret
//! that [`SECRETS`] does not list, a PIN or a token; and a count that
//! [`EVERY`] does not list, "wherever it is typed". Told words other than
//! [`TOLD`], "the task flow tells" among them, say it of no secret.
//!
//! The tests below hold the tree's texts to both, a script by every comment
//! it holds, each read as the Markdown under its mark, and `cargo xtask check
//! --merge-message` holds the message a squash merge writes on `main`, which
//! is no file of the tree.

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
/// [`CODE`] in its sentence ([`sentences`]). A one-time code, a sign-in code
/// and a log-in code are read by the two words before it ([`KINDS_OF_TWO`]).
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
/// `from` follows the code. A code in an `OtpField` is a reader's by the
/// sentence that names one ([`secret_places`]).
const CONTROLS: [&str; 4] = ["control", "box", "field", "input"];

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
const EVERY: [&str; 6] = ["every", "any", "each", "all", "whatever", "whichever"];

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

/// `words` as prose lists them, a comma between two and `last` before the
/// last, so a refusal names each word a rule reads ([`overpromises`]).
fn spoken(words: &[&str], last: &str) -> String {
    match words.split_last() {
        Some((only, [])) => (*only).to_owned(),
        Some((final_word, rest)) => format!("{} {last} {final_word}", rest.join(", ")),
        None => String::new(),
    }
}

/// A word of a text and what stands between it and the word before.
struct Word {
    /// The text between this word and the one before, or the text's start.
    gap: String,
    /// The word, lowercased.
    word: String,
}

/// What a block is to the blocks around it ([`blocks`]).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Kind {
    /// A heading, which heads the block under it: one of so many `#`, one
    /// underlined with `=` as one and with `-` as two, or a bold label alone in
    /// its paragraph, whatever line ends it, as [`LABEL`] ([`Reader::label`]).
    Heading(usize),
    /// A list item, its marker so many columns in ([`columns`]).
    Item(usize),
    /// A paragraph, or the lines of one that lead to a list.
    Text,
}

/// The level of a bold label read as a heading ([`Kind::Heading`]): below
/// every heading of `#`, however many `#` it has, so no such heading is read
/// with one.
const LABEL: usize = usize::MAX;

/// A Markdown block as it is read ([`blocks`]).
#[derive(Clone, Debug, PartialEq, Eq)]
struct Block {
    /// Its lines, with the marks [`blocks`] takes off, and a line break
    /// between two, so no two words on either side of one are read as one
    /// name ([`joined`]): a heading that ends in "draft" names no pull request
    /// on the line after it.
    text: String,
    /// What it is.
    kind: Kind,
    /// The block it is read with, if any: the heading over it, the lead or
    /// the lines that lead into it, or the item it is indented under. A list
    /// item is read with what its list is read with, the lead, the heading or
    /// the bold label above the list, or the lines just above its first item,
    /// and an item nested in another with that one, or with the block indented
    /// under that one that its list follows, the lines just above its first
    /// item, whatever they say, or a lead, a bold label or an underlined
    /// heading past blank lines.
    parent: Option<usize>,
    /// The item it is a part of: an item itself, and every block indented
    /// under one but a nested item.
    item: Option<usize>,
    /// The first block of the part it is judged in ([`judged_blocks`]): an
    /// item with every block indented under it but a nested item, a heading
    /// or a bold label among them, a heading indented under no item with the
    /// first block it heads, and any other block alone.
    part: usize,
}

/// The blocks of `text` in order, each with what it is read with
/// ([`Block::parent`]) and the part it is judged in ([`Block::part`]). A line
/// has the comment marks that open a line of TOML or of JavaScript, and a
/// heading's, taken off, and the typographic apostrophe and the hyphens a pull
/// request's editor may write made plain; a line of spaces, `#` or `/` alone is
/// blank.
///
/// A paragraph ends at a blank line, a `#` heading, a rule, a list item, and a
/// line of `=` or of `-` under it, which makes it a heading. A table's row, a
/// line that opens with `|`, is a line of the paragraph it stands in, so every
/// row of a table is read with every other, and each ends a sentence
/// ([`sentences`]). A `#` heading is
/// read with no block above it but the nearest heading of fewer `#` that the
/// block above it is, or is read with, where it ends that block's paragraph,
/// or stands under a heading or a bold label with blank lines between or none,
/// so a section's headings chain into its subsections and two headings of one
/// level do not. A paragraph or a list
/// after a heading, past blank lines or not, is read with it; one after a
/// paragraph whose last line leads into what follows ([`leads`]), past blank
/// lines, is read with that one; and a bold label ([`bold`]) that is the only
/// line of its paragraph, whatever line ends it, heads what follows as a
/// heading does, the line under a heading or a rule and the line just above a
/// list item among them, as it is after a blank line ([`Reader::label`]).
///
/// A list item is read with what its list is read with: the lead, the heading
/// or the bold label above the list, past blank lines, or the lines just above
/// its first item, and an item nested in another, its marker two columns or
/// more past that one's, with that one, or with the block indented under that
/// one that its list follows, the lines just above its first item, whatever
/// they say, or a lead, a bold label or an underlined heading past blank
/// lines. An item is never read with a sibling: each item
/// of a list, its items standing apart by blank lines or not, is read only
/// with what the list is read with. A paragraph indented past an open item's
/// marker after a blank line is that item's, the deepest such, and is read
/// with it, or with the lead, the bold label or the underlined heading of
/// that item it follows. A line
/// that is not indented and opens no item ends every list, and is read with
/// the list's last block only where that block's last line leads into it; a
/// `#` heading and a rule end every list as well, and a rule is read with
/// nothing and leads into nothing.
fn blocks(text: &str) -> Vec<Block> {
    let mut reader = Reader::default();
    let mut written_last = "";
    for written in text.lines() {
        let line = written
            .trim_start_matches(['#', '/', ' ', '\t'])
            .trim_end()
            .replace('\u{2019}', "'")
            .replace(['\u{2010}', '\u{2011}'], "-");
        if line.is_empty() {
            reader.end(written_last);
            continue;
        }
        let previous = std::mem::replace(&mut written_last, written);
        let above = reader.above();
        if let Some(level) = hashes(written) {
            reader.label(previous);
            reader.heading(&line, level, above);
        } else if reader.underlined(&line) {
            // The paragraph above is a heading now, and the line is no text.
        } else if a_rule(&line) {
            reader.label(previous);
            reader.rule();
        } else if opens_a_list_item(&line) {
            reader.label(previous);
            reader.item(&line, columns(written), above);
        } else {
            reader.text(&line, columns(written), above);
        }
    }
    reader.blocks
}

/// What [`blocks`] knows of a text as it reads it, a line at a time.
#[derive(Default)]
struct Reader {
    /// The blocks read so far.
    blocks: Vec<Block>,
    /// Whether each heading went with the first block it heads already
    /// ([`Block::part`]).
    taken: Vec<bool>,
    /// The lists still open, the outermost first.
    lists: Vec<List>,
    /// The block the open paragraph's lines go to, until a blank line.
    current: Option<usize>,
    /// The block that heads or leads into the first block past the blank
    /// lines after it, and whether it leads ([`leads`]).
    pending: Option<(usize, bool)>,
}

/// A list still open ([`Reader`]).
struct List {
    /// The column its items' markers stand at ([`columns`]).
    indent: usize,
    /// What its items are read with.
    head: Option<usize>,
    /// Its latest item.
    item: usize,
}

/// The block a line's block may be read with ([`Reader::above`]).
#[derive(Clone, Copy)]
struct Above {
    /// The block: the one whose paragraph the line goes on, or the one that
    /// heads or leads into it past blank lines.
    at: Option<usize>,
    /// Whether the line opens a paragraph after a blank line.
    fresh: bool,
    /// Whether that block leads into the line ([`leads`]).
    leads: bool,
}

impl Reader {
    /// The block the next line may be read with: the open paragraph's, or
    /// the one that heads or leads into it past blank lines, which only that
    /// line may be.
    fn above(&mut self) -> Above {
        if let Some(at) = self.current {
            return Above {
                at: Some(at),
                fresh: false,
                leads: false,
            };
        }
        let pending = self.pending.take();
        Above {
            at: pending.map(|(at, _)| at),
            fresh: true,
            leads: pending.is_some_and(|(_, leads)| leads),
        }
    }

    /// Whether the block at `at` is a heading.
    fn is_heading(&self, at: usize) -> bool {
        matches!(self.blocks[at].kind, Kind::Heading(_))
    }

    /// `above`, the block the next block of the item `under` follows
    /// ([`Reader::above`]), where it is that item or a block indented under
    /// it: the open paragraph on the line just above, whatever it says, or a
    /// lead, a bold label or an underlined heading past blank lines; and
    /// `under` otherwise.
    fn within(&self, above: Option<usize>, under: usize) -> Option<usize> {
        above
            .filter(|&at| self.blocks[at].item == Some(under))
            .or(Some(under))
    }

    /// Adds a block, in the part of the item it is indented under, or in the
    /// part of the heading indented under no item that it is the first block
    /// under, or in a part of its own ([`Block::part`]).
    fn push(
        &mut self,
        (text, kind): (&str, Kind),
        parent: Option<usize>,
        item: Option<usize>,
    ) -> usize {
        let at = self.blocks.len();
        let an_item = matches!(kind, Kind::Item(_));
        let heading = parent.filter(|&place| {
            self.is_heading(place) && self.blocks[place].item.is_none() && !self.taken[place]
        });
        let part = match (item.filter(|_| !an_item), heading) {
            (Some(item), _) => self.blocks[item].part,
            (None, Some(heading)) => {
                self.taken[heading] = true;
                self.blocks[heading].part
            }
            (None, None) => at,
        };
        self.blocks.push(Block {
            text: text.to_owned(),
            kind,
            parent,
            item: if an_item { Some(at) } else { item },
            part,
        });
        self.taken.push(false);
        at
    }

    /// Reads the open paragraph as a bold label where a line ends it, a blank
    /// line, a `#` heading, a rule or a list item, and `last`, its last line
    /// as a writer wrote it, is its only line and a bold label ([`bold`]): it
    /// is a heading then ([`LABEL`]), whatever ended the block above it.
    fn label(&mut self, last: &str) {
        let Some(at) = self.current else {
            return;
        };
        let block = &self.blocks[at];
        if block.kind == Kind::Text && !block.text.contains('\n') && bold(last) {
            self.blocks[at].kind = Kind::Heading(LABEL);
        }
    }

    /// Ends the open paragraph at a blank line, whose last line as a writer
    /// wrote it is `last`: a bold label that is the paragraph's only line is a
    /// heading ([`Reader::label`]), and a heading or a paragraph that leads
    /// heads or leads into the next block.
    fn end(&mut self, last: &str) {
        self.label(last);
        let Some(at) = self.current.take() else {
            return;
        };
        let leads = leads(last);
        self.pending = (self.is_heading(at) || leads).then_some((at, leads));
    }

    /// Reads a `#` heading of `level`, read with the nearest heading of fewer
    /// `#` that the block above it is or is read with, where it ends that
    /// block's paragraph, or stands under a heading or a bold label with blank
    /// lines between or none, a label read as a heading below every `#` one
    /// ([`LABEL`]).
    fn heading(&mut self, line: &str, level: usize, above: Above) {
        self.lists.clear();
        let mut place = above.at.filter(|&at| !above.fresh || self.is_heading(at));
        while let Some(at) = place {
            if matches!(self.blocks[at].kind, Kind::Heading(of) if of < level) {
                break;
            }
            place = self.blocks[at].parent;
        }
        let at = self.push((line, Kind::Heading(level)), place, None);
        self.current = Some(at);
    }

    /// Whether `line` underlines the open paragraph, which is a heading then.
    fn underlined(&mut self, line: &str) -> bool {
        let Some(at) = self
            .current
            .filter(|&at| self.blocks[at].kind == Kind::Text)
        else {
            return false;
        };
        let Some(level) = underlines(line) else {
            return false;
        };
        self.blocks[at].kind = Kind::Heading(level);
        true
    }

    /// Reads a rule, which ends every list and heads and leads into nothing.
    fn rule(&mut self) {
        self.lists.clear();
        self.pending = None;
        self.current = None;
    }

    /// Reads a list item whose marker stands `indent` columns in: the next of
    /// its list, read with what the list is read with; the first of a list
    /// nested in the open item, read as an item nested in another is, with
    /// that one, or with the block indented under that one that its list
    /// follows, the lines just above its first item, whatever they say, or a
    /// lead, a bold label or an underlined heading past blank lines
    /// ([`Reader::within`]); or the first of a list, read with the lead, the
    /// heading or the bold label above the list, past blank lines, or the
    /// lines just above its first item.
    fn item(&mut self, line: &str, indent: usize, above: Above) {
        while self.lists.len() > 1 && self.lists.last().is_some_and(|list| list.indent > indent) {
            self.lists.pop();
        }
        let at = self.blocks.len();
        let top = self
            .lists
            .last()
            .map(|list| (list.indent, list.head, list.item));
        let parent = match top {
            Some((of, head, _)) if indent < of + 2 => {
                if let Some(list) = self.lists.last_mut() {
                    list.item = at;
                }
                head
            }
            Some((_, _, nested)) => {
                let head = self.within(above.at, nested);
                self.lists.push(List {
                    indent,
                    head,
                    item: at,
                });
                head
            }
            None => {
                self.lists.push(List {
                    indent,
                    head: above.at,
                    item: at,
                });
                above.at
            }
        };
        self.push((line, Kind::Item(indent)), parent, None);
        self.current = Some(at);
    }

    /// Reads a line of text, `indent` columns in: the next line of the open
    /// paragraph, or the first of a paragraph under a heading in its own run of
    /// lines, or past blank lines, the first of a paragraph indented under an
    /// open item, or of one that ends every list.
    fn text(&mut self, line: &str, indent: usize, above: Above) {
        if let Some(at) = self.current.filter(|&at| !self.is_heading(at)) {
            let text = &mut self.blocks[at].text;
            text.push('\n');
            text.push_str(line);
            return;
        }
        let (parent, item) = if above.fresh {
            let open = !self.lists.is_empty();
            while self.lists.last().is_some_and(|list| list.indent >= indent) {
                self.lists.pop();
            }
            match self.lists.last() {
                Some(list) => {
                    let under = list.item;
                    (self.within(above.at, under), Some(under))
                }
                None if open => (above.at.filter(|_| above.leads), None),
                None => (above.at, None),
            }
        } else {
            (above.at, above.at.and_then(|at| self.blocks[at].item))
        };
        let at = self.push((line, Kind::Text), parent, item);
        self.current = Some(at);
    }
}

/// What `blocks` reads for the part that starts at `part` ([`Block::part`]):
/// every block its blocks are read with ([`Block::parent`]), from the first,
/// and then its own, a blank line between two, so each is a sentence of its
/// own ([`sentences`]).
fn read_with(blocks: &[Block], part: usize) -> String {
    let own: Vec<usize> = (part..blocks.len())
        .filter(|&at| blocks[at].part == part)
        .collect();
    let mut with: Vec<usize> = Vec::new();
    for &at in &own {
        let mut place = blocks[at].parent;
        while let Some(one) = place {
            if blocks[one].part != part && !with.contains(&one) {
                with.push(one);
            }
            place = blocks[one].parent;
        }
    }
    with.sort_unstable();
    with.iter()
        .chain(&own)
        .map(|&at| blocks[at].text.as_str())
        .collect::<Vec<_>>()
        .join("\n\n")
}

/// Whether each block of `blocks` is judged: every block of a part that,
/// with what it is read with ([`read_with`]), speaks of a task flow's draft
/// ([`about_a_draft`]), and every block that part is read with, a heading, a
/// bold label, a lead, the lines above a list or a parent item, the block
/// indented under a parent item that a nested list is read with among them,
/// but not the rest of that block's own part, so a sibling of the item that
/// took a heading's part, or a paragraph indented under a parent item that no
/// nested list is read with, is judged by what it is read with alone.
fn judged_blocks(blocks: &[Block]) -> Vec<bool> {
    let mut judged = vec![false; blocks.len()];
    for part in (0..blocks.len()).filter(|&at| blocks[at].part == at) {
        if !about_a_draft(&read_with(blocks, part)) {
            continue;
        }
        for at in (part..blocks.len()).filter(|&at| blocks[at].part == part) {
            judged[at] = true;
            let mut place = blocks[at].parent;
            while let Some(one) = place {
                judged[one] = true;
                place = blocks[one].parent;
            }
        }
    }
    judged
}

/// A part of a text that holds a judged block ([`judged_parts`]).
struct Part {
    /// Its judged blocks ([`judged_blocks`]), a blank line between two: what
    /// a promise is read in, and what a refusal quotes.
    judged: String,
    /// Every block of it, judged or not, a blank line between two: where it
    /// names a control of the caller's own ([`OWN`]), so the first item a
    /// heading judged for a later one heads, and a paragraph indented under a
    /// parent item judged for a nested one, name it for the part.
    whole: String,
}

/// Each part of `blocks` that holds a judged block ([`judged_blocks`]), in
/// order.
fn judged_parts(blocks: &[Block]) -> Vec<Part> {
    let judged = judged_blocks(blocks);
    let text = |part: usize, only_judged: bool| {
        (part..blocks.len())
            .filter(|&at| blocks[at].part == part && (judged[at] || !only_judged))
            .map(|at| blocks[at].text.as_str())
            .collect::<Vec<_>>()
            .join("\n\n")
    };
    (0..blocks.len())
        .filter(|&at| blocks[at].part == at)
        .map(|part| Part {
            judged: text(part, true),
            whole: text(part, false),
        })
        .filter(|part| !part.judged.is_empty())
        .collect()
}

/// The columns `written` is indented by, a tab to the next multiple of four.
fn columns(written: &str) -> usize {
    written
        .chars()
        .take_while(|&c| c == ' ' || c == '\t')
        .fold(0, |column, c| {
            if c == '\t' {
                column / 4 * 4 + 4
            } else {
                column + 1
            }
        })
}

/// The number of `#` of the heading `written` is, a line as a writer wrote
/// it, if it is one: one or more `#` and then a space or nothing. "#5" is no
/// heading.
fn hashes(written: &str) -> Option<usize> {
    let line = written.trim_start_matches(['/', ' ', '\t']).trim_end();
    let marks = line.len() - line.trim_start_matches('#').len();
    (marks > 0 && line[marks..].chars().next().is_none_or(|c| c == ' ')).then_some(marks)
}

/// The level of the heading that `line` underlines the paragraph above it as,
/// if it does: all `=`, one, or all `-`, two.
fn underlines(line: &str) -> Option<usize> {
    if line.chars().all(|c| c == '=') {
        Some(1)
    } else if line.chars().all(|c| c == '-') {
        Some(2)
    } else {
        None
    }
}

/// Whether `line` is a rule: three or more of one of `-`, `*`, `_` or `=`,
/// with spaces at most between them.
fn a_rule(line: &str) -> bool {
    ['-', '*', '_', '=']
        .iter()
        .any(|&mark| line.matches(mark).count() >= 3 && line.chars().all(|c| c == mark || c == ' '))
}

/// Whether `written`, a paragraph's last line as a writer wrote it, leads into
/// what follows: it ends in a colon, with the Markdown marks of emphasis and
/// of code after it at most ([`MARKS`]), "What a draft keeps out:".
fn leads(written: &str) -> bool {
    written.trim_end().trim_end_matches(MARKS).ends_with(':')
}

/// Whether `written`, a line as a writer wrote it, is a bold label: it opens
/// and ends with `**` or `__`, a colon after it at most. Alone in its
/// paragraph it heads the block under it ([`blocks`]); after another line it
/// is emphasis.
fn bold(written: &str) -> bool {
    let line = written.trim_start_matches(['/', ' ', '\t']).trim_end();
    let label = line.trim_end_matches(':');
    ["**", "__"]
        .iter()
        .any(|mark| label.starts_with(mark) && label.ends_with(mark))
}

/// Whether `line` opens a list item ([`opens_a_list_item`]) or a table row.
fn opens_an_item(line: &str) -> bool {
    line.starts_with('|') || opens_a_list_item(line)
}

/// Whether `line` opens a list item, with `-`, `+`, `*`, or a number and `.`
/// or `)`, and then a space, a tab or the line's end, as Markdown reads each.
/// A `-` alone opens one only where it opens a paragraph ([`blocks`]),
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
/// stands between two blocks of what is read ([`read_with`], [`judged_parts`]).
/// Any other line break is read as a space, so a sentence wrapped across
/// lines is one.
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
/// parenthesis, a link or a line break, which [`blocks`] keeps, joins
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
/// of a pull request, a PR or a release just after it, a draft just after
/// the picker, with or without its possessive, or "draft" as a command's flag,
/// just after `--`, as `gh pr create --draft` writes it.
fn anothers_draft(names: &[Word], at: usize) -> bool {
    if names[at].word == DRAFT && names[at].gap.ends_with("--") {
        return true;
    }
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

/// Whether a sentence of `paragraph` ([`sentences`]) names an OTP or a code
/// of a kind a flow asks for ([`of_a_kind`]). The kind is read in the code's
/// own sentence, so it ends where the sentence does, at a full stop or
/// between two blocks of a part: "## Security" over "Code review of the
/// draft." and "after a login. Code that reads it" name no kind.
fn names_a_kind_of_code(paragraph: &str) -> bool {
    sentences(paragraph).iter().any(|sentence| {
        let words = tokens(sentence);
        (0..words.len()).any(|at| {
            is(&words[at].word, &["otp"]) || (is(&words[at].word, &[CODE]) && of_a_kind(&words, at))
        })
    })
}

/// Every sentence of `text` that may promise what a draft keeps out: each one
/// that names a secret in a block that is judged, since its part speaks of a
/// task flow's draft with what it is read with, or a part that does is read
/// with it ([`judged_blocks`]), whatever words it keeps the secret out with,
/// save the exception ([`lets_through`]), each once.
fn promises(text: &str) -> Vec<String> {
    let mut promises: Vec<String> = Vec::new();
    for sentence in judged_parts(&blocks(text))
        .iter()
        .flat_map(|part| sentences(&part.judged))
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

/// `paragraph` on one line: a line break is a space, and a blank line, between
/// two blocks of a part ([`judged_parts`]), is a sentence's end, a full stop
/// where the text before closes with no mark of its own.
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
                 with no word of which, and a code in {OWN} is in every draft. Where the draft \
                 meant is a pull request's or a release's, write \"draft pull request\", \"draft \
                 PR\" or \"draft release\" as one name on one line, or the flag `--draft`: a \
                 pull request that stays a draft or is opened as one is read as a flow's, as is \
                 every draft but those and the picker's. A paragraph is about a flow's draft \
                 where it says draft or drafts, as a word or in an identifier such as \
                 `draftOf`, or where what it is read with says so: a heading or a bold label \
                 over it, a line above it that ends in a colon, the lines just above the list \
                 it is an item of, or the item it is nested or indented in, and never a sibling \
                 item. A heading, a bold label, a line that ends in a colon, the lines above a \
                 list and a parent item are judged too wherever a block they head or lead into \
                 is about a flow's draft, though they say no draft themselves, so a sentence of \
                 theirs is refused for what is under them. Of each secret named, say where it \
                 stands that it is a secret the flow can tell, or tells, as in \"no secret the \
                 flow can tell\", \"a password or a one-time code the flow tells\" or \"the flow \
                 tells for a secret\", name it by a \
                 code span that holds `type=\"password\"`, `current-password`, `new-password` \
                 or `one-time-code` and nothing else, with `autocomplete=` before it at most, \
                 or say of a code in {OWN} only that it is text and reaches the draft, with no \
                 other secret beside it. Only the rest of a list of secrets, joined by commas, \
                 \"or\", \"and\" or \"nor\", may stand between a name and \"the flow tells\", \
                 so \"a password the flow tells or a passcode\" says it of the password alone. \
                 The told words after a name, as in \"a secret the flow can tell\", say it \
                 however the sentence goes on. Before a name, \"the flow tells\" or \"the flow \
                 can tell\" says it of a list of names, and \"the flow can tell\" of any name, \
                 only where the name ends its clause: at a mark such as a comma, at the \
                 sentence's end, or at by, from, apart or through and two words at most before \
                 one, so \"the flow tells a password or a passcode by its box\" says it of both \
                 and \"by the box that draws it\", \"by its own box\" or \"apart from plain \
                 text\" of the password alone, and \"the flow can tell a secret by what a \
                 reveal does not change\" or \"when it sees one\" of none. Any of {every} \
                 between those words and a name, or after the name in its own phrase, says it \
                 of none, as in \"the flow tells every secret\", \"the flow tells a secret in \
                 any box\" or \"the flow tells secrets of all kinds\": that phrase goes on past \
                 a comma, a parenthesis or a dash before a word that opens an aside, {asides}, \
                 or before such a count, as in \"the flow tells a secret, in any box,\", and \
                 ends at any other mark, at by, from or apart, or, and or nor. A code is read \
                 as a secret where it is a reader's: of a kind a flow asks for, with {given} \
                 within four words after it, with in, into or from just after it and {controls} \
                 within three words after that, within three words of another name of a \
                 secret, counted by {counted} just before it, as in \"a code\", \"no code\" or \
                 \"a code of 6 digits\" but not \"a code point\", or in a sentence that names \
                 an `OtpField`. A counted code is spared as an exit status only as {exits}, \
                 with at most, the count, code, of and a number in digits, as in \"exits with \
                 a code of 1\", and a word that gives a code after it makes an exit code a \
                 reader's too:\n    {sentence}",
                every = spoken(&EVERY, "or"),
                asides = spoken(&ASIDES, "or"),
                given = spoken(&GIVEN, "or"),
                controls = spoken(&CONTROLS, "or"),
                counted = spoken(&COUNTED, "or"),
                exits = spoken(&EXITS, "or"),
            ))
        })
        .collect();
    for part in judged_parts(&blocks(text)) {
        if names_a_kind_of_code(&part.judged) && !plain(&part.whole).to_lowercase().contains(OWN) {
            found.push(format!(
                "a paragraph about a task flow's draft, with what it is read with, speaks of a \
                 one-time code, an OTP or another code of a kind a flow asks for, and its part \
                 never says that a code in {OWN} that the flow cannot tell is text, which every \
                 draft carries. Each list item, with every paragraph indented under it, the \
                 lines that lead to a list, and a paragraph that ends in a colon are parts of \
                 their own, and a heading or a bold label indented under no item goes with the \
                 first block it heads, a label being neither a lead nor the lines above a list, \
                 though it ends in a colon or stands on the line just above an item. A heading \
                 or a label indented under an item is that item's, as a paragraph is, and the \
                 first item nested under it is a part of its own. A heading, a bold label, a \
                 line that ends in a colon, the lines above a list and a parent item are judged \
                 too wherever a block they head or lead into is about a flow's draft, though \
                 they say no draft themselves, so what they say is refused for what is under \
                 them. A code of a kind is read in the judged blocks of a part, by the word or \
                 two just before code in the code's own sentence, and {OWN} in any of its \
                 blocks, judged or not. The refusal quotes the judged blocks, so a heading or a \
                 bold label stands without the first block it heads where that block is not \
                 judged itself, being about no draft and heading or leading into no block that \
                 is:\n    {}",
                plain(&part.judged).trim()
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

    /// What is read of each block of `text` ([`blocks`]).
    fn texts(text: &str) -> Vec<String> {
        blocks(text).into_iter().map(|block| block.text).collect()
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
    /// `doc` reach a reader as written, and every comment of a script,
    /// wherever it starts: a whole line, the end of a line of code, and each
    /// line of a block. Each comment is read as the Markdown its writer wrote
    /// under its mark: the `#` of a contract's comment, outside a string of
    /// many lines, so it is no heading ([`blocks`]), the `//` of a script's,
    /// with any `/` after it, the `/*` of a block, with the second `*` of a
    /// `/**`, and the `*` that opens a line inside a block before a space or
    /// the line's end, each taken off with one space after it at most, and
    /// the indentation after that kept, so a list item, a bold label and a
    /// paragraph indented under an item are what they are in Markdown. A line
    /// inside a block that opens with no such `*` is read whole, with its
    /// indentation. The script's code names its secrets as identifiers and
    /// promises nothing, so a line of code ends a paragraph, and a comment at
    /// its end opens one. A string or a template holds no comment.
    fn prose(path: &str, text: &str) -> String {
        /// `comment` with one space or tab after its mark taken off at most.
        fn unmarked(comment: &str) -> &str {
            comment.strip_prefix([' ', '\t']).unwrap_or(comment)
        }
        match path.rsplit('.').next() {
            Some("md") => return text.to_owned(),
            Some("toml") => {
                let mut string = false;
                let mut lines: Vec<&str> = Vec::new();
                for line in text.lines() {
                    let comment = line.trim_start().strip_prefix('#').map(unmarked);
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
            // A line inside a block: its `*` before a space or the line's
            // end is the block's mark, not a list item's.
            let mut rest = if block {
                line.trim_start()
                    .strip_prefix('*')
                    .filter(|after| after.is_empty() || after.starts_with([' ', '\t']))
                    .map_or(line, unmarked)
            } else {
                line
            };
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
                    comment.push_str(unmarked(after.trim_start_matches('/')));
                    break;
                } else if let Some(after) = rest.strip_prefix("/*") {
                    block = true;
                    let opener = if after.starts_with("*/") {
                        after
                    } else {
                        after.strip_prefix('*').unwrap_or(after)
                    };
                    rest = unmarked(opener);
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
            let comment = comment.trim_end();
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
            "Any of every, any, each, all, whatever or whichever between those words and a \
             name, or after the name in its own phrase, says it of none",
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
        let paragraph = "A draft is the form's entries.\" It is said\nagain! Is it? In \
                         `dist/task-flow.js` 0.4.0 it is<br/>said once.\n- an item\n* another\n\
                         12. a third\n| a row |";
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
            "The draft event fires once; its exit code is 1.",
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
            (
                "The flow's code checks the box's type before it writes a draft.",
                "code",
            ),
            (
                "`cargo xtask check --merge-message -` exits with a code other than 0 when it \
                 refuses a promise of a task flow's draft.",
                "code",
            ),
            (
                "The check fails with a code of 1 when a text promises more of a draft than the \
                 flow can tell.",
                "code",
            ),
            (
                "The gate's exit code, sent back to the runner, refuses a promise of a task \
                 flow's draft.",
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
    /// drafted: a paragraph that names one of them beside a
    /// secret promises nothing of a flow. A task flow's draft named beside one
    /// of them is the flow's still, and so is one named only as `drafts` or in
    /// an identifier, `nd-task-flow-draft` among them, one whose neighbour
    /// stands across a full stop, a colon, a parenthesis, a dash or a line
    /// break, under a heading or a bold label included, one that pulls or
    /// releases something, and a pull request opened as a draft, as
    /// `AGENTS.md` says. A heading or a bold label alone that ends in draft is
    /// read with the paragraph under it, past a blank line, and its sentence
    /// is one promise. An item is read with every paragraph indented under it,
    /// an item nested in it and the heading, the bold label, the lead or the
    /// lines above its list, its item opened by a tab or by a marker alone as
    /// well, a heading goes on with the paragraph it heads to the list that
    /// paragraph ends in, and a subsection with the section its heading ends a
    /// paragraph of.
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
            "Notes on the draft:\n- What it keeps out\n\n  No password is ever kept in it.",
            "The draft\n- What it keeps out\n\n  No password is ever kept in it.",
            "**The draft**\n\n- What it keeps out\n\n  No password is ever kept in it.",
            "## The draft\n\n- What it keeps out\n\n  No password is ever kept in it.",
            "## The draft\n\nIntro.\n- What it keeps out\n\n  No password is ever kept in it.",
            "## The draft\n\nIntro.\n### What it keeps out\n\nNo password is ever kept in it.",
        ] {
            assert!(about_a_draft(text), "{text}");
            let found = overpromises(text);
            let refused = found
                .iter()
                .any(|finding| finding.contains("no word of which"));
            assert!(refused, "passed:\n{text}\n{found:#?}");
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

    /// The flag `--draft`, as `gh pr create --draft` writes it, is a pull
    /// request's draft and no task flow's, and a text that names it beside a
    /// secret promises nothing of a flow; a flow's draft beside it is the
    /// flow's still, and so is `nd-task-flow-draft`, whose draft follows one
    /// hyphen.
    #[test]
    fn the_flag_draft_is_no_flows() {
        for text in [
            "Opened with `gh pr create --draft` until the npm token secret is set.",
            "`gh pr create --draft --fill` ran before the CI secret was rotated.",
        ] {
            assert!(!about_a_draft(text), "{text}");
            assert_eq!(overpromises(text), NONE, "{text}");
        }
        for text in [
            "`nd-task-flow-draft` never carries a password.",
            "Opened with `--draft`; the flow's draft never holds a password.",
        ] {
            assert_eq!(overpromises(text).len(), 1, "{text}");
        }
    }

    /// How many findings of `text` are a sentence's, and how many a
    /// paragraph's of one-time codes ([`overpromises`]).
    fn judged(text: &str) -> (usize, usize) {
        let found = overpromises(text);
        let paragraphs = found
            .iter()
            .filter(|finding| finding.starts_with("a paragraph about"))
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
                0,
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

    /// A `#` heading opens a section where it stands, with a blank line above
    /// it or none, as Markdown reads it, so the paragraph above it is read
    /// apart from it and from what it heads: a pull request's body with no
    /// blank line around its headings is read by section. A subsection's
    /// heading that ends a paragraph of its section, or stands under its
    /// section's heading or under a bold label read with that heading, a blank
    /// line between them or none, is read with the section's heading, and a
    /// heading of the same level or above is not. Past a blank line under a
    /// paragraph or a list item, a lead among them, though not a bold label, a
    /// `#` heading is read with no heading, so a subsection's heading after a
    /// paragraph of its section is read alone, as a later paragraph of the
    /// section is, and so is one under a bold label after such a paragraph,
    /// which is read alone as well; each account says so
    /// ([`each_account_says_what_a_heading_is_read_with`]). A
    /// bold label on the line under a heading, of `#` or underlined, or under
    /// a rule, is alone in its paragraph, so it heads the paragraph under it as
    /// it does with a blank line above it.
    #[test]
    fn a_heading_opens_a_section_where_it_stands() {
        let past =
            "## The draft\n\nIntro.\n\n### What it keeps out\n\nNo password is ever kept in it.";
        for apart in [
            "## Summary\nReads a loose list whole, so a task flow's draft is judged as \
             written.\n## Test plan\nTyped a password into the example and reloaded.",
            "## Summary\n\nReads a loose list whole, so a task flow's draft is judged as \
             written.\n## Test plan\n\nTyped a password into the example and reloaded.",
            "## The draft\nIt restores entries.\n## Test plan\nTyped a password and reloaded.",
            "# The draft\n\nIntro.\n# Notes\n\nThe CI secret was rotated.",
            "The CI secret was rotated.\n## The draft\n\nIt holds the form's entries.",
            "What a draft keeps out:\n\nIntro.\n## Notes\n\nThe CI secret was rotated.",
            past,
            "## The draft\n\n- Intro.\n\n### What it keeps out\n\nNo password is ever kept in it.",
            "## The draft\n\nWhat it holds:\n\n### What it keeps out\n\nNo password is ever kept \
             in it.",
            "## The draft\n\n**Changes:**\n\n## Test plan\n\nTyped a password into the example \
             and reloaded.",
            "## The draft\n\nIntro.\n\n**Changes:**\n\n### Test plan\n\nTyped a password into the \
             example and reloaded.",
        ] {
            assert_eq!(overpromises(apart), NONE, "{apart}");
        }
        let read = blocks(past);
        assert_eq!(
            read.iter()
                .map(|block| (block.kind, block.parent))
                .collect::<Vec<_>>(),
            [
                (Kind::Heading(2), None),
                (Kind::Text, Some(0)),
                (Kind::Heading(3), None),
                (Kind::Text, Some(2)),
            ],
            "{past}"
        );
        for chained in [
            "## The draft\n\nIntro.\n### What it keeps out\n\nNo password is ever kept in it.",
            "# The draft\nIntro.\n## What it keeps out\nNo password is ever kept in it.",
            "## The draft\n\n### What it keeps out\n\nNo password is ever kept in it.",
            "## Notes\n**The draft**\n\nNo password is ever kept in it.",
            "## Notes\n\n**The draft**\n\nNo password is ever kept in it.",
            "Notes\n-----\n**The draft**\n\nNo password is ever kept in it.",
            "Notes\n=====\n__The draft:__\n\nNo password is ever kept in it.",
            "Intro.\n\n---\n**The draft**\n\nNo password is ever kept in it.",
            "## The draft\n### Test plan\nTyped a password into the example and reloaded.",
            "## The draft\n\n**Changes:**\n\n### Test plan\n\nTyped a password into the example \
             and reloaded.",
            "## The draft\n\n**Notes**\n\n### Test plan\n\nTyped a password into the example and \
             reloaded.",
            "## The draft\n\n**Changes:**\n### Test plan\n\nTyped a password into the example and \
             reloaded.",
            "## The draft\n\nWhat it holds:\n\n**Changes:**\n\n### Test plan\n\nTyped a password \
             into the example and reloaded.",
        ] {
            assert_eq!(judged(chained), (1, 0), "{chained}");
        }
        let under = blocks("## The draft\n\n**Changes:**\n\n### Test plan\n\nTyped and reloaded.");
        assert_eq!(
            under
                .iter()
                .map(|block| (block.kind, block.parent))
                .collect::<Vec<_>>(),
            [
                (Kind::Heading(2), None),
                (Kind::Heading(LABEL), Some(0)),
                (Kind::Heading(3), Some(0)),
                (Kind::Text, Some(2)),
            ]
        );
        let label = blocks("## Notes\n**The draft**\n\nNo password is ever kept in it.");
        assert_eq!(
            label.iter().map(|block| block.kind).collect::<Vec<_>>(),
            [Kind::Heading(2), Kind::Heading(LABEL), Kind::Text]
        );
        assert_eq!(label[2].parent, Some(1));
    }

    /// Each account, and each item's documentation here, that says which
    /// heading above a `#` heading it chains to says where, the bold label and
    /// the blank lines or none among it, so none reads narrower than
    /// [`Reader::heading`] does: a heading on the line under another is read
    /// with it as one past a blank line is. Each account says that past a
    /// blank line under a paragraph or a list item, a lead among them, a `#`
    /// heading is read with no heading, and that a bold label, which is a
    /// paragraph and may end in a colon, is not such a paragraph, so a writer
    /// who follows it is not refused for a subsection under a label
    /// ([`a_heading_opens_a_section_where_it_stands`]).
    #[test]
    fn each_account_says_what_a_heading_is_read_with() {
        let items = items();
        let accounts = accounts();
        for (name, plain) in accounts
            .iter()
            .map(|(name, plain)| (*name, plain))
            .chain([("the items' documentation", &items)])
        {
            let chains: Vec<String> = sentences(plain)
                .into_iter()
                .filter(|sentence| sentence.contains("the nearest heading of fewer `#`"))
                .collect();
            assert!(
                !chains.is_empty()
                    && chains.iter().all(|sentence| {
                        sentence.contains("where it ends")
                            && sentence.contains(", or stands under")
                            && sentence.contains("or a bold label with blank lines between or none")
                    }),
                "{name} says a `#` heading is read with the nearest heading of fewer `#` without \
                 saying where, a bold label and the blank lines or none among it: {chains:#?}"
            );
        }
        for (name, plain) in &accounts {
            assert!(
                plain.contains(
                    "Past a blank line under a paragraph or a list item, a lead among them, though \
                     not a bold label, a `#` heading is read with no heading, so a subsection's \
                     heading after a paragraph of its section, a blank line between them, is read \
                     with no heading of its section, as a later paragraph of the section is read \
                     alone; past a blank line under a bold label, with a colon or not, it is read \
                     as it is with none between, since a label heads as a heading does, so where \
                     `**Changes:**` or `**Changes**` is read with a section's heading, a \
                     subsection's heading under it is read with that heading too, and under a \
                     label read with no heading it is read with no heading."
                ),
                "{name} does not say that a `#` heading past a blank line under a paragraph is \
                 read with no heading, and under a bold label with the section's heading"
            );
        }
    }

    /// A list item is read with what its list is read with, the lead, the
    /// heading or the bold label above the list, or the lines just above its
    /// first item, and an item nested in another with that one, or with the
    /// block indented under that one that its list follows, the lines just
    /// above its first item, whatever they say, or a lead, a bold label or an
    /// underlined heading past blank lines, so a paragraph on the line just
    /// above a nested list is judged with the parent item for an item of that
    /// list that names the draft
    /// ([`a_part_of_one_time_codes_names_the_callers_own_box_in_any_of_its_blocks`]).
    /// Each account and the items' documentation say what a list item and a
    /// nested item are read with at least once, in every sentence that holds
    /// the words "read with what its list is read with", "read with what the
    /// list is read with", "an item nested in another" or "the item it is
    /// nested in", so one of those sentences that reads a list item with no
    /// bold label or without the lines just above its first item, or a nested
    /// item with a lead and a label alone, fails the test. The
    /// module's documentation and the items' name every block
    /// [`judged_blocks`] judges with a part, a heading, a bold label, a lead,
    /// the lines above a list or a parent item, in every sentence that says
    /// by those words which blocks a part is read with, and each account and
    /// the items' documentation say at least once what is refused for what is
    /// under it, and name all five, the last after "or" or "and", in every
    /// sentence that names any of them where it says so, by any article or
    /// none and one or more: every such sentence that holds the word heading,
    /// label or lead, or the words line above or parent item, in the singular
    /// or the plural, "just" before "above" or not, a verb "lead" among them.
    /// So one that says a part is read with a heading, a lead and a parent
    /// item alone, or that the heading, the lead and the parent item alone are
    /// refused for what is under them, fails it as well. The items'
    /// documentation is read without this test's own ([`items_but`]), which
    /// holds the words each check finds a sentence by.
    #[test]
    fn each_account_says_what_a_nested_item_is_read_with() {
        let listed = "the lead, the heading or the bold label above the list";
        let first = "or the lines just above its first item";
        let nested = "with that one, or with the block indented under that one that its list \
                      follows, the lines just above its first item, whatever they say, or a lead, \
                      a bold label or an underlined heading past blank lines";
        let kinds = [
            "a heading",
            "a bold label",
            "a lead",
            "the lines above a list",
            "a parent item",
        ];
        let five = spoken(&kinds, "or");
        let all = spoken(&kinds, "and");
        let nouns = ["heading", "label", "lead", "line above", "parent item"];
        let names_a_kind = |sentence: &str| {
            let words: Vec<&str> = sentence
                .split(|c: char| !c.is_alphanumeric())
                .filter(|word| !word.is_empty() && *word != "just")
                .map(|word| word.strip_suffix('s').unwrap_or(word))
                .collect();
            let words = format!(" {} ", words.join(" "));
            nouns
                .iter()
                .any(|noun| words.contains(&format!(" {noun} ")))
        };
        let items = items_but("each_account_says_what_a_nested_item_is_read_with");
        let accounts = accounts();
        for (name, plain) in accounts
            .iter()
            .map(|(name, plain)| (*name, plain))
            .chain([("the items' documentation", &items)])
        {
            let saying = |phrases: &[&str]| -> Vec<String> {
                sentences(plain)
                    .into_iter()
                    .filter(|sentence| {
                        let sentence = sentence.to_lowercase();
                        phrases.iter().any(|phrase| sentence.contains(phrase))
                    })
                    .collect()
            };
            let lists = saying(&[
                "read with what its list is read with",
                "read with what the list is read with",
                "an item nested in another",
                "the item it is nested in",
            ]);
            assert!(
                !lists.is_empty()
                    && lists.iter().all(|sentence| {
                        sentence.contains(listed)
                            && sentence.contains(first)
                            && sentence.contains(nested)
                    }),
                "{name} does not say that a list item is read with the bold label above its \
                 list and the lines just above its first item, and a nested item with the lines \
                 just above its list whatever they say: {lists:#?}"
            );
            let judges = saying(&["part is read with"]);
            assert!(
                (name == "AGENTS.md" || !judges.is_empty())
                    && judges.iter().all(|sentence| sentence.contains(&five)),
                "{name} does not name every block a part is read with that is judged, the lines \
                 above a list among them: {judges:#?}"
            );
            let refused = saying(&["refused for what is under"]);
            assert!(
                !refused.is_empty()
                    && refused.iter().all(|sentence| {
                        let sentence = sentence.to_lowercase();
                        !names_a_kind(&sentence)
                            || sentence.contains(&five)
                            || sentence.contains(&all)
                    }),
                "{name} names fewer blocks than a part is read with where it says which are \
                 refused for what is under them, the bold label and the lines above a list among \
                 them: {refused:#?}"
            );
        }
    }

    /// A paragraph indented under an item past a blank line is read with
    /// the lead, the bold label or the underlined heading of that item it
    /// follows, and with the item where it follows none of them, so where a
    /// nested item that names the draft stands on the line just under that
    /// paragraph, the lead, the label or the heading is judged with the
    /// paragraph and the item, and a sentence of theirs that the rules refuse
    /// is refused once, while the same text with a blank line above the
    /// nested item passes. The items'
    /// documentation but this test's own ([`items_but`]) names the three in
    /// every sentence that holds the words "indented past an open item's
    /// marker" or "or a block indented under it", as [`blocks`] and
    /// [`Reader::within`] do, and no account and no item's documentation holds
    /// "lead or" followed by "a label", "a bold label", "the label" or "the
    /// bold label".
    #[test]
    fn each_doc_says_what_a_block_under_an_item_is_read_with() {
        let item = "- **Reveal.** `Input` draws a reveal control.\n\n  ";
        let secret = "Its password box keeps its token";
        let nested = "\n  - `TaskFlow` leaves it out of the draft.";
        for (above, parent, refused) in [
            (format!("{secret}:\n\n"), 1, 1),
            (format!("**{secret}.**\n\n"), 1, 1),
            (format!("{secret}.\n  ---------\n\n"), 1, 1),
            (format!("{secret}.\n\n"), 0, 0),
        ] {
            let text = format!("{item}{above}  It is drawn twice.{nested}");
            let found = overpromises(&text);
            assert!(
                blocks(&text)[2].parent == Some(parent)
                    && found.len() == refused
                    && found.iter().all(|finding| finding.contains(secret)),
                "{text}\n{found:#?}"
            );
            let apart = format!("{item}{above}  It is drawn twice.\n{nested}");
            assert_eq!(overpromises(&apart), NONE, "{apart}");
        }
        let others = items_but("each_doc_says_what_a_block_under_an_item_is_read_with");
        let says: Vec<String> = sentences(&others)
            .into_iter()
            .filter(|sentence| {
                sentence.contains("indented past an open item's marker")
                    || sentence.contains("or a block indented under it")
            })
            .collect();
        assert!(
            says.len() >= 2
                && says.iter().all(|sentence| {
                    let said = format!(" {} ", words(sentence).join(" "));
                    let names = |name: &str| said.contains(&format!(" {name} "));
                    (names("a lead") || names("the lead"))
                        && names("bold label")
                        && names("underlined heading")
                }),
            "the items' documentation does not say that a block of an item is read with the lead, \
             the bold label or the underlined heading of that item it follows: {says:#?}"
        );
        for (name, plain) in accounts()
            .iter()
            .chain([&("the items' documentation", items())])
        {
            let plain = plain.to_lowercase();
            for pair in ["lead or a", "lead or the"]
                .map(|or| ["label", "bold label"].map(|label| format!("{or} {label}")))
                .concat()
            {
                assert!(!plain.contains(&pair), "{name} holds \"{pair}\"");
            }
        }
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
    /// list in Markdown, so an item after a blank line is read with what the
    /// list is read with, as the same list with no blank line is, numbered or
    /// not and past a paragraph indented under an item: the lead, the heading
    /// or the bold label above the list, or the lines just above its first
    /// item, and an item nested in another with that one, or with the block
    /// indented under that one that its list follows, the lines just above its
    /// first item, whatever they say, or a lead, a bold label or an underlined
    /// heading past blank lines. Each item is a part of its own to the rule of
    /// one-time codes still. A paragraph that opens no item, a rule and a `#`
    /// heading end the list.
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
                "## The draft\n\n- It holds the form's entries.\n\n  More on them.\n\n- It never \
                 holds a password.",
                "## The draft\n\n- It holds the form's entries.\n- It never holds a password.",
            ),
            (
                "**The draft**\n\n- It holds the form's entries.\n\n- It never holds a password.",
                "**The draft**\n\n- It holds the form's entries.\n- It never holds a password.",
            ),
            (
                "The draft\n- It holds the form's entries.\n\n- It never holds a password.",
                "The draft\n- It holds the form's entries.\n- It never holds a password.",
            ),
            (
                "- **The draft**\n\n  - It holds the form's entries.\n\n  - It never holds a \
                 password.",
                "- **The draft**\n  - It holds the form's entries.\n  - It never holds a password.",
            ),
            (
                "- Notes\n\n  The draft\n  - It holds the form's entries.\n\n  - It never holds a \
                 password.",
                "- Notes\n\n  The draft\n  - It holds the form's entries.\n  - It never holds a \
                 password.",
            ),
            (
                "- Notes\n\n  What a draft keeps out:\n\n  - a password the flow tells\n\n  - every \
                 passcode",
                "- Notes\n\n  What a draft keeps out:\n\n  - a password the flow tells\n  - every \
                 passcode",
            ),
            (
                "- Notes\n\n  **The draft**\n\n  - It holds the form's entries.\n\n  - It never \
                 holds a password.",
                "- Notes\n\n  **The draft**\n\n  - It holds the form's entries.\n  - It never \
                 holds a password.",
            ),
            (
                "- Notes\n\n  The draft\n  ---------\n\n  - It holds the form's entries.\n\n  - It \
                 never holds a password.",
                "- Notes\n\n  The draft\n  ---------\n\n  - It holds the form's entries.\n  - It \
                 never holds a password.",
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

    /// No item is read with a sibling, in a loose list or a tight one, since
    /// Markdown makes each a block of its own: a list of changes whose one
    /// item names the flow's draft and another a secret passes, as a pull
    /// request's body and this repository's commit messages write one, and a
    /// sibling that speaks of a draft by "it" is not read, as `AGENTS.md`
    /// says, nor a paragraph indented under a sibling. A heading, a bold
    /// label, a lead, the lines above a list or a parent item that names a
    /// draft is read with each item under it still.
    #[test]
    fn an_item_is_never_read_with_a_sibling() {
        for loose in [
            "## Notes\n\n- `Input` names the password box.\n\n- `TaskFlow` restores the draft.",
            "- The draft\n- Other\n\n  More.\n\n  No password is ever kept in it.",
            "- The draft\n\n- Other\n\n  No password is ever kept in it.",
            "- `TaskFlow` says `nd-task-flow-draft` after the control's own `input` event, so a \
             caller reads the value the reader typed.\n\n- `Input`'s reveal control is named by \
             `reveal_label` in both locales, so a screen reader says which password it shows.",
            "- `TaskFlow` restores the draft.\n\n- `OtpField` asks for a one-time code.",
            "- `ColorPicker` applies its draft on Enter.\n\n- `Input`'s reveal control names the \
             password it shows.",
            "Gate pins, in xtask/src/promises.rs:\n\n- `a_draft_that_is_another_things_is_no_\
             task_flows`: two more forms.\n\n- `the_marks_the_flow_tells_are_the_ones_is_secret_\
             reads_named_each`:\n  new.",
            "- The draft holds the form's entries.\n\n- It never holds a password.",
            "1. The draft holds the form's entries.\n\n   More on it.\n\n2. A password box \
             is named.",
            "- **The draft**\n\n  - It holds the form's entries.\n\n- Its reveal names the \
             password.",
        ] {
            let tight = loose.replace("\n\n", "\n");
            assert_eq!(overpromises(loose), NONE, "{loose}");
            assert_eq!(overpromises(&tight), NONE, "{tight}");
        }
        let content = "- **Changes**\n\n  `Input` names the password box.\n\n  - `TaskFlow` \
                       restores the draft.";
        assert_eq!(overpromises(content), NONE, "{content}");
        for under in [
            "What the draft keeps out:\n\n- `TaskFlow` restores entries.\n\n- A password.",
            "## The draft\n\n- `TaskFlow` restores entries.\n\n- A password.",
            "**The draft**\n\n- `TaskFlow` restores entries.\n\n- A password.",
            "The draft\n- `TaskFlow` restores entries.\n\n- A password.",
            "- **The draft**\n  - `TaskFlow` restores entries.\n  - A password.",
            "- `TaskFlow` restores entries.\n- A password.\n\n  The draft holds it.",
        ] {
            assert_eq!(judged(under), (1, 0), "{under}");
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

    /// Each account a writer reads names the words each rule reads, every one
    /// and in the file's order: this module's documentation, `AGENTS.md` and
    /// the refusal, so no account names fewer words than a rule reads or
    /// others, and a writer the refusal stops finds the rule that did. Each
    /// says that a code span names a mark with `autocomplete=` before it at
    /// most, and that a heading, a bold label, a lead, the lines above a list
    /// or a parent item is refused for what is under it, all five named
    /// ([`names_the_judged_blocks`]), the refusal naming a lead as a line that
    /// ends in a colon, as the refusal of a heading over an item that names
    /// the draft says, and the refusal says how to write another thing's
    /// draft before any rule of which secret. The module's documentation and
    /// `AGENTS.md` give the example of a code placed in a file that a word
    /// which gives a code follows, and it names no secret.
    #[test]
    fn each_account_names_the_words_each_rule_reads() {
        let root = concat!(env!("CARGO_MANIFEST_DIR"), "/..");
        let agents = std::fs::read_to_string(format!("{root}/AGENTS.md"))
            .unwrap_or_else(|error| panic!("could not read AGENTS.md: {error}"));
        let module = include_str!("promises.rs")
            .lines()
            .filter_map(|line| line.strip_prefix("//!"))
            .collect::<Vec<_>>()
            .join("\n");
        let refusal = overpromises("A draft holds no secret.").concat();
        let placed = "the code in `shell.js` sent each change twice";
        let rules: [(&str, &[&str]); 6] = [
            ("a word that gives a code", &GIVEN),
            ("a count", &EVERY),
            ("an aside", &ASIDES),
            ("a control that holds a code", &CONTROLS),
            ("a count of codes", &COUNTED),
            ("an exit status", &EXITS),
        ];
        for (name, text, lead) in [
            ("the module's documentation", module, "a lead"),
            ("AGENTS.md", agents, "a lead"),
            (
                "the refusal",
                refusal.clone(),
                "a line that ends in a colon",
            ),
        ] {
            let plain = text
                .split_whitespace()
                .collect::<Vec<_>>()
                .join(" ")
                .to_lowercase();
            for (rule, words) in rules {
                let list = spoken(words, "or");
                assert!(
                    plain.contains(&list),
                    "{name} does not name the words of {rule} as \"{list}\""
                );
            }
            let span = sentences(&plain)
                .into_iter()
                .find(|sentence| sentence.contains("code span that holds"))
                .unwrap_or_else(|| panic!("{name} says nothing of a code span that holds a mark"));
            assert!(
                span.contains("`autocomplete=` before it at most"),
                "{name} does not say a code span may hold `autocomplete=` before a mark: {span}"
            );
            assert!(
                plain.contains("is refused for what is under")
                    && names_the_judged_blocks(&plain, lead),
                "{name} does not say a heading, a bold label, {lead}, the lines above a list or a \
                 parent item is judged for the block under it that speaks of a draft"
            );
            assert!(
                name == "the refusal" || plain.contains(&format!("\"{placed}\" names no secret")),
                "{name} does not say that no word gives a code placed in a file, as \"{placed}\""
            );
        }
        assert_eq!(secrets(placed), NONE, "{placed}");
        let heading = overpromises(
            "## Password box\n\n- `Input`'s reveal is named in both locales.\n- `TaskFlow` \
             restores the draft on a reload.",
        );
        assert!(
            heading.len() == 1
                && heading[0].ends_with("\n    Password box")
                && heading[0].contains("is refused for what is under them"),
            "{heading:#?}"
        );
        let another =
            refusal.find("write \"draft pull request\", \"draft PR\" or \"draft release\"");
        let rules = refusal.find("Of each secret named");
        assert!(
            another.is_some_and(|another| rules.is_some_and(|rules| another < rules)),
            "the refusal does not say how to write another thing's draft before its \
             rules:\n{refusal}"
        );
    }

    /// The refusal of a part of one-time codes says, as the other refusal
    /// does, that a heading, a bold label, a lead, the lines above a list or a
    /// parent item is refused for what is under it, all five named, a lead as
    /// a line that ends in a colon ([`names_the_judged_blocks`]): each of
    /// them, judged for a later item that names the draft, told words in it
    /// so no other rule refuses it, is refused once, by that refusal, and the
    /// refusal says why. It quotes the part's judged blocks: a heading or a
    /// bold label alone where the first block it heads is an item that is not
    /// judged, and a heading with that block where the block is judged for
    /// leading into the item, a lead, the lines just above a list, a parent
    /// item, a bold label or a subheading, though neither says draft. The
    /// refusal says which, that a heading or a bold label indented under no
    /// item goes with the first block it heads, a label though it ends in a
    /// colon or stands on the line just above an item, and that one indented
    /// under an item is that item's.
    #[test]
    fn a_part_of_one_time_codes_says_a_heading_is_refused_for_what_is_under_it() {
        let items = [
            "`Input`'s reveal is named in both locales.",
            "`TaskFlow` restores the draft.",
        ];
        for (text, quoted) in [
            (
                format!(
                    "## One-time codes the flow tells\n\nWhat changes:\n\n- {}\n- {}",
                    items[0], items[1]
                ),
                "One-time codes the flow tells. What changes:",
            ),
            (
                format!(
                    "## One-time codes the flow tells\n\nWhat changes\n- {}\n- {}",
                    items[0], items[1]
                ),
                "One-time codes the flow tells. What changes",
            ),
            (
                format!(
                    "## One-time codes the flow tells\n\n- Changes:\n  - {}\n  - {}",
                    items[0], items[1]
                ),
                "One-time codes the flow tells. - Changes:",
            ),
            (
                format!(
                    "## One-time codes the flow tells\n\n**Changes**\n\n- {}\n- {}",
                    items[0], items[1]
                ),
                "One-time codes the flow tells. **Changes**",
            ),
            (
                format!(
                    "## Changes\n\n### One-time codes the flow tells\n\n- {}\n- {}",
                    items[0], items[1]
                ),
                "Changes. One-time codes the flow tells",
            ),
            (
                format!(
                    "## One-time codes the flow tells\n\n- {}\n- {}",
                    items[0], items[1]
                ),
                "One-time codes the flow tells",
            ),
            (
                format!(
                    "**One-time codes the flow tells**\n\n- {}\n- {}",
                    items[0], items[1]
                ),
                "**One-time codes the flow tells**",
            ),
            (
                format!(
                    "One-time codes the flow tells\n- {}\n- {}",
                    items[0], items[1]
                ),
                "One-time codes the flow tells",
            ),
            (
                format!(
                    "Changes to one-time codes the flow tells:\n\n- {}\n- {}",
                    items[0], items[1]
                ),
                "Changes to one-time codes the flow tells:",
            ),
            (
                format!(
                    "- Verification codes the flow tells:\n  - {}\n  - {}",
                    items[0], items[1]
                ),
                "- Verification codes the flow tells:",
            ),
        ] {
            let found = overpromises(&text);
            assert!(
                found.len() == 1
                    && found[0].starts_with("a paragraph about")
                    && found[0].ends_with(&format!("\n    {quoted}"))
                    && found[0].contains("is refused for what is under them")
                    && names_the_judged_blocks(&found[0], "a line that ends in a colon")
                    && found[0].contains(
                        "a heading or a bold label stands without the first block it heads \
                         where that block is not judged itself, being about no draft and \
                         heading or leading into no block that is"
                    )
                    && found[0].contains(
                        "and a heading or a bold label indented under no item goes with the \
                         first block it heads, a label being neither a lead nor the lines above \
                         a list, though it ends in a colon or stands on the line just above an \
                         item. A heading or a label indented under an item is that item's, as a \
                         paragraph is, and the first item nested under it is a part of its own."
                    ),
                "{text}\n{found:#?}"
            );
        }
    }

    /// A part of one-time codes names a control of the caller's own in any of
    /// its blocks, judged or not, as `AGENTS.md` says: a heading or a bold
    /// label judged for a later item that names the flow's draft names it in
    /// the first item it heads, a bold label on the line just above the list
    /// as well, and a parent item judged for a nested one in the paragraph
    /// indented under it, a blank line between that paragraph and the nested
    /// list or none. In these texts the first item a heading or a label heads
    /// is not judged, nor is the paragraph under the parent item past a blank
    /// line, which is no lead, while the one on the line just above the nested
    /// list is, the nested list being read with it. With that sentence gone,
    /// each is refused once, by the rule of
    /// one-time codes, so each is judged. A bold label or an underlined heading
    /// indented under an item, with a blank line under it or none, is that
    /// item's, as a paragraph is, so the first item nested under it is a part
    /// of its own, and a control named there counts for neither. So is the
    /// first item nested under a parent item, with a blank line above it or
    /// none, and a control named there does not count for the parent item, as
    /// each account says. A paragraph indented under a parent item that a
    /// nested item naming the draft is read with is judged with the parent
    /// item: one on the line just above the nested list, whatever it says, or
    /// a lead, a bold label or an underlined heading past blank lines, so a
    /// secret it names with no word of which is refused once; past a blank
    /// line any other paragraph is not, and the same text passes. Each account
    /// says so, and neither says that paragraph is never judged.
    #[test]
    fn a_part_of_one_time_codes_names_the_callers_own_box_in_any_of_its_blocks() {
        let own = "A code in a control of the caller's own is text.";
        let draft = "`TaskFlow` restores the draft.";
        for text in [
            format!("## One-time codes the flow tells\n\n- {own}\n- {draft}"),
            format!("**One-time codes the flow tells**\n\n- {own}\n- {draft}"),
            format!("**One-time codes the flow tells**\n- {own}\n- {draft}"),
            format!("## Changes\n**One-time codes the flow tells**\n1. {own}\n2. {draft}"),
            format!(
                "- Verification codes the flow tells:\n\n  {own}\n\n  - `Input`'s reveal is \
                 named.\n  - {draft}"
            ),
            format!(
                "- Verification codes the flow tells:\n\n  {own}\n  - `Input`'s reveal is \
                 named.\n  - {draft}"
            ),
        ] {
            assert_eq!(overpromises(&text), NONE, "{text}");
            let without = text.replace(own, "Its box is named in both locales.");
            assert_eq!(judged(&without), (0, 1), "{without}");
        }
        for label in [
            "**Changes**\n\n",
            "**Changes**\n",
            "Changes\n  -------\n\n",
            "Changes\n  -------\n",
        ] {
            let text =
                format!("- Verification codes the flow tells:\n\n  {label}  - {own}\n  - {draft}");
            assert_eq!(judged(&text), (0, 1), "{text}");
        }
        for text in [
            format!("- Verification codes the flow tells:\n  - {own}\n  - {draft}"),
            format!("- Verification codes the flow tells:\n\n  - {own}\n\n  - {draft}"),
        ] {
            assert_eq!(judged(&text), (0, 1), "{text}");
            let read = blocks(&text);
            assert_eq!(
                read.iter().map(|block| block.part).collect::<Vec<_>>(),
                [0, 1, 2],
                "{text}"
            );
        }
        let item = "- **Reveal.** `Input` draws a reveal control.\n\n  ";
        let secret = "Its password box keeps its token";
        let nested = "  - `TaskFlow` leaves it out of the draft.";
        for (above, parent, refused) in [
            (format!("{secret}.\n"), 1, 1),
            (format!("{secret}:\n\n"), 1, 1),
            (format!("**{secret}.**\n\n"), 1, 1),
            (format!("{secret}.\n  ---------\n\n"), 1, 1),
            (format!("{secret}.\n\n"), 0, 0),
        ] {
            let text = format!("{item}{above}{nested}");
            let found = overpromises(&text);
            assert!(
                blocks(&text)[2].parent == Some(parent)
                    && found.len() == refused
                    && found.iter().all(|finding| finding.contains(secret)),
                "{text}\n{found:#?}"
            );
        }
        for ((name, plain), judged) in accounts().into_iter().zip([
            "judged with the parent item for a nested item that names the draft",
            "held to these rules with the parent item for a nested item held to them",
        ]) {
            assert!(
                plain.contains(
                    "a paragraph indented under a parent item names it for that item, and the \
                     first item nested under the parent item does not, being a part of its own;"
                ) && plain.contains(&format!(
                    "That paragraph is {judged} where the nested list is read with it: where it \
                     stands on the line just above that list, whatever it says, or is a lead, a \
                     bold label or an underlined heading past blank lines. Past a blank line any \
                     other paragraph is not"
                )) && !plain.contains("neither block is judged"),
                "{name} does not say that a paragraph indented under a parent item names a \
                 control of the caller's own for it, and is judged with it where the nested \
                 list is read with it, while the first item nested under it does not"
            );
        }
        let refusal = overpromises("The draft keeps no verification code the flow tells.").concat();
        assert!(
            refusal.contains(&format!("{OWN} in any of its blocks, judged or not")),
            "the refusal does not say a part names {OWN} in any of its blocks:\n{refusal}"
        );
    }

    /// This module's documentation and `AGENTS.md`, each on one line.
    fn accounts() -> [(&'static str, String); 2] {
        let root = concat!(env!("CARGO_MANIFEST_DIR"), "/..");
        let agents = std::fs::read_to_string(format!("{root}/AGENTS.md"))
            .unwrap_or_else(|error| panic!("could not read AGENTS.md: {error}"));
        let module = include_str!("promises.rs")
            .lines()
            .filter_map(|line| line.strip_prefix("//!"))
            .collect::<Vec<_>>()
            .join("\n");
        [
            ("the module's documentation", module),
            ("AGENTS.md", agents),
        ]
        .map(|(name, text)| (name, text.split_whitespace().collect::<Vec<_>>().join(" ")))
    }

    /// The documentation of this module's items, its tests' among them, on
    /// one line.
    fn items() -> String {
        include_str!("promises.rs")
            .lines()
            .filter_map(|line| line.trim_start().strip_prefix("///"))
            .collect::<Vec<_>>()
            .join(" ")
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ")
    }

    /// Whether `text` names the five blocks [`judged_blocks`] judges with a
    /// part, in one list whose last comes after "or" or "and", by `lead` for
    /// the block that leads into what is under it: "a lead" in an account and
    /// "a line that ends in a colon" in a refusal.
    fn names_the_judged_blocks(text: &str, lead: &str) -> bool {
        let blocks = [
            "a heading",
            "a bold label",
            lead,
            "the lines above a list",
            "a parent item",
        ];
        let text = text
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ")
            .to_lowercase();
        ["or", "and"]
            .iter()
            .any(|last| text.contains(&spoken(&blocks, last)))
    }

    /// The documentation of this module's items, as [`items`] holds it, but
    /// the test `name`'s own: a test that holds the items' documentation to
    /// what its own says would find its own there, and be held to it.
    fn items_but(name: &str) -> String {
        let own = format!("fn {name}(");
        let mut docs = Vec::new();
        let mut block = Vec::new();
        let mut left_out = false;
        for line in include_str!("promises.rs").lines().map(str::trim_start) {
            if let Some(doc) = line.strip_prefix("///") {
                block.push(doc);
            } else if !line.starts_with("#[") {
                if line.contains(&own) {
                    left_out = !block.is_empty();
                    block.clear();
                } else {
                    docs.append(&mut block);
                }
            }
        }
        docs.append(&mut block);
        assert!(
            left_out,
            "no test named {name} has documentation to leave out"
        );
        docs.join(" ")
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ")
    }

    /// The first item under a heading names a control of the caller's own for
    /// the heading where nothing stands between them but subheadings and bold
    /// labels, each the first block the one above it heads, as the item is,
    /// which go with the heading as well: a subheading of more `#` than the
    /// one above it, an underlined one, and a bold label, with a colon or not,
    /// one after another, with a blank line under it or none. A `#` heading is
    /// read with no bold label and with no heading of as many `#` or more, so
    /// a `#` subheading under a bold label, or under a sibling subheading or a
    /// deeper one, is a part of its own with
    /// the first item under it, and the heading, which went with the first
    /// block between them, is refused once, by the rule of one-time codes. A
    /// lead or the lines just above a list are the heading's first block, so
    /// the heading goes with that block and the first item is a part of its
    /// own: a control named there counts for that item alone, the heading,
    /// judged for a later item that names the draft, is refused once, and the
    /// control named in the lead counts for the heading. Each account that
    /// says what the first item names says so, and names the subheadings that
    /// go with no heading above them.
    #[test]
    fn the_first_item_names_the_callers_own_box_for_a_heading_with_no_lead_between() {
        let own = "A code in a control of the caller's own is text.";
        let draft = "`TaskFlow` restores the draft.";
        let heading = "## One-time codes the flow tells";
        for between in [
            "",
            "**Changes**\n\n",
            "**Changes:**\n\n",
            "### Changes\n\n",
            "Changes\n-------\n\n",
            "### Changes\n\n#### Inputs\n\n",
            "### Changes\n\n**Inputs**\n\n",
            "**Changes**\n\n**Inputs**\n\n",
            "**Changes**\n\nInputs\n------\n\n",
            "**Changes**\n",
            "**Changes:**\n",
            "__What changes.__\n",
            "### Changes\n**Inputs**\n",
            "**Changes**\n\n**Inputs:**\n",
        ] {
            let text = format!("{heading}\n\n{between}- {own}\n- {draft}");
            assert_eq!(overpromises(&text), NONE, "{text}");
        }
        for between in [
            "**Changes**\n\n### Inputs\n\n",
            "### Changes\n\n**Inputs**\n\n#### Fields\n\n",
            "### Changes\n\n### Inputs\n\n",
            "#### Changes\n\n### Inputs\n\n",
            "### Changes\n\n#### Inputs\n\n### Fields\n\n",
            "**Changes**\n\n######## Inputs\n\n",
        ] {
            let text = format!("{heading}\n\n{between}- {own}\n- {draft}");
            assert_eq!(judged(&text), (0, 1), "{text}");
        }
        for (over, lead) in [
            (heading, "What changes:\n\n"),
            ("**One-time codes the flow tells**", "What changes:\n\n"),
            (heading, "What changes\n"),
        ] {
            let text = format!("{over}\n\n{lead}- {own}\n- {draft}");
            assert_eq!(judged(&text), (0, 1), "{text}");
            let named = text.replacen("What changes", &format!("{own} What changes"), 1);
            assert_eq!(overpromises(&named), NONE, "{named}");
        }
        for (name, plain) in accounts() {
            let says: Vec<String> = sentences(&plain)
                .into_iter()
                .filter(|sentence| sentence.contains("names that control for"))
                .collect();
            assert!(
                !says.is_empty()
                    && says.iter().all(|sentence| {
                        sentence.contains(
                            "nothing stands between them but subheadings and bold labels, each \
                             the first block the one above it heads, as the item is,",
                        ) && sentence.contains(
                            "under a lead or the lines just above a list, the heading goes with \
                             that block, and the first item is a part of its own",
                        )
                    }),
                "{name} does not say that the first item under a heading names a control of \
                 the caller's own for it only with no lead between them: {says:#?}"
            );
            assert!(
                plain.contains(
                    "A `#` heading is read with no bold label and with no heading of as many \
                     `#` or more, so a `#` subheading under a bold label, or under a sibling \
                     subheading or a deeper one, is not the first block the one above it \
                     heads: the heading went with the first block between them, and the \
                     subheading is a part of its own with the first item under it",
                ) && !plain.contains("nothing stands between them but a subheading or a bold"),
                "{name} does not say that a `#` subheading under a bold label or a sibling \
                 makes a part of its own with the first item under it"
            );
        }
    }

    /// A bold line alone in its paragraph is a bold label whatever line ends
    /// that paragraph, a blank line, a `#` heading, a rule or a list item, so
    /// a label on the line just above a list heads the list as it does with a
    /// blank line between, and goes with the heading above it and the first
    /// item under it: a control of the caller's own named in that item counts
    /// for the heading, with a label on the line under the heading as well,
    /// in any list. To this rule a label that ends in a colon is a label and
    /// no lead. A bold line under another line of its paragraph is emphasis,
    /// and a `#` heading on the line under a label is a part of its own still.
    /// A label or an underlined heading indented under an item is that item's,
    /// and the first item nested under it is a part of its own. Each account
    /// says which bold line is a label, and that a heading or a label goes with
    /// the first block it heads where it is indented under no item, a label
    /// though it ends in a colon or stands on the line just above an item, and
    /// that one indented under an item is that item's.
    #[test]
    fn a_bold_label_on_the_line_just_above_a_list_heads_it() {
        let own = "A code in a control of the caller's own is text.";
        let draft = "`TaskFlow` restores the draft.";
        let heading = "## One-time codes the flow tells";
        for text in [
            format!("{heading}\n**What changes.**\n- {own}\n- {draft}"),
            format!("{heading}\n\n**Changes**\n* {own}\n* {draft}"),
            format!("{heading}\n\n**Changes:**\n1. {own}\n2. {draft}"),
            format!("**What changes for one-time codes the flow tells.**\n- {own}\n- {draft}"),
        ] {
            assert_eq!(overpromises(&text), NONE, "{text}");
        }
        let text = format!("{heading}\n\n**Changes**\n### Inputs\n\n- {own}\n- {draft}");
        assert_eq!(judged(&text), (0, 1), "{text}");
        for (text, kinds, parts) in [
            (
                "**Changes**\n- One.\n- Two.",
                vec![Kind::Heading(LABEL), Kind::Item(0), Kind::Item(0)],
                vec![0, 0, 2],
            ),
            (
                "**Changes:**\n\n- One.\n- Two.",
                vec![Kind::Heading(LABEL), Kind::Item(0), Kind::Item(0)],
                vec![0, 0, 2],
            ),
            (
                "**Changes**\n## Notes\nText.",
                vec![Kind::Heading(LABEL), Kind::Heading(2), Kind::Text],
                vec![0, 1, 1],
            ),
            (
                "**Changes**\n* * *\nText.",
                vec![Kind::Heading(LABEL), Kind::Text],
                vec![0, 1],
            ),
            (
                "Intro.\n**Changes**\n- One.",
                vec![Kind::Text, Kind::Item(0)],
                vec![0, 1],
            ),
            (
                "- Item.\n\n  **Changes**\n  - One.\n  - Two.",
                vec![
                    Kind::Item(0),
                    Kind::Heading(LABEL),
                    Kind::Item(2),
                    Kind::Item(2),
                ],
                vec![0, 0, 2, 3],
            ),
            (
                "- Item.\n\n  Changes\n  -------\n\n  - One.\n  - Two.",
                vec![
                    Kind::Item(0),
                    Kind::Heading(2),
                    Kind::Item(2),
                    Kind::Item(2),
                ],
                vec![0, 0, 2, 3],
            ),
        ] {
            let read = blocks(text);
            assert_eq!(
                read.iter().map(|block| block.kind).collect::<Vec<_>>(),
                kinds,
                "{text}"
            );
            assert_eq!(
                read.iter().map(|block| block.part).collect::<Vec<_>>(),
                parts,
                "{text}"
            );
        }
        for (name, plain) in accounts() {
            for says in [
                "alone in its paragraph, whatever line ends it, the line",
                "the line just above a list item among them",
                "and a heading or a bold label indented under no item goes with the first block \
                 it heads.",
                "To this rule a bold label is neither a lead nor the lines above a list, though \
                 it ends in a colon or stands on the line just above an item, so `**Changes:**` \
                 goes with the first item under it as `**Changes**` does, a blank line between \
                 them or none, and a heading or a label indented under an item, the heading an \
                 underlined one since a `#` heading ends every list, is that item's, as a \
                 paragraph is, and the first item nested under it is a part of its own.",
            ] {
                assert!(
                    plain.contains(says),
                    "{name} does not say which bold line is a label, and that a heading or a label \
                     goes with the first block it heads only where it is indented under no item: \
                     \"{says}\""
                );
            }
            assert!(
                !plain.contains("a heading goes with the first block it heads"),
                "{name} says that every heading goes with the first block it heads, though one \
                 indented under an item is that item's"
            );
        }
    }

    /// The kind of a code is read by the word or two just before it in the
    /// code's own sentence, so a kind that ends a heading, a bold label or a
    /// sentence names none with a code that opens the block or the sentence
    /// after it, though the two blocks are one part: "Security" over "Code
    /// review of the draft" is a code review, with a blank line between them
    /// or none, under a heading of `#` or an underlined one, and "after a
    /// login. Code that reads it" names no login code. A kind wrapped across
    /// two lines of its sentence is read still, and so is one in the heading's
    /// or the item's own sentence. Each account and the refusal say where a
    /// kind is read.
    #[test]
    fn a_kind_of_code_is_read_in_the_codes_own_sentence() {
        for text in [
            "**Security**\n- Code review of `TaskFlow`'s draft found nothing.",
            "**Backup**\n- Code `TaskFlow` restores from the draft is fine.\n- Other.",
            "**Security**\n\n- Code review of `TaskFlow`'s draft found nothing.",
            "## Security\n\nCode review of `TaskFlow`'s draft.",
            "Security\n--------\nCode review of `TaskFlow`'s draft.",
            "The draft comes back after a login. Code that reads it lives in `shell.js`.",
        ] {
            assert_eq!(overpromises(text), NONE, "{text}");
        }
        for text in [
            "The draft keeps no one-time\ncode the flow tells.",
            "## Security codes the flow tells\n\n`TaskFlow` restores the draft.",
            "**Backup**\n- A backup code the flow tells stays out of `TaskFlow`'s draft.",
        ] {
            assert_eq!(judged(text), (0, 1), "{text}");
        }
        let says = "the word or two just before code in the code's own sentence";
        for (name, plain) in accounts() {
            assert!(
                plain.contains(&format!("the kind read by {says}")),
                "{name} does not say that the kind of a code is read in the code's own sentence"
            );
        }
        let refusal = overpromises("The draft keeps no verification code the flow tells.").concat();
        assert!(
            refusal.contains(&format!(
                "A code of a kind is read in the judged blocks of a part, by {says}"
            )),
            "the refusal does not say that the kind of a code is read in the code's own \
             sentence:\n{refusal}"
        );
    }

    /// A table is no block of its own: its rows, the lines that open with
    /// `|`, are lines of the paragraph they stand in, the lines just above and
    /// below them with no blank line between among them, and a blank line puts
    /// a paragraph apart from it. So every row of a table is read with every
    /// other, each a sentence of its own, and a table of changes that names the
    /// flow's draft in one row and a password box in another is refused, where
    /// the same changes as a list pass. Each account says so, and names no
    /// table row among the blocks the gate knows.
    #[test]
    fn every_row_of_a_table_is_read_with_every_other() {
        let rows = "| Change | Where |\n|---|---|\n| `TaskFlow` restores the draft | \
                    `task-flow.js` |\n| `Input` names its password box | `input.toml` |";
        assert_eq!(texts(rows), [rows]);
        let around = format!("Changes in this release\n{rows}\nNothing else.");
        assert_eq!(texts(&around), [around.as_str()]);
        let apart = format!("Changes in this release\n\n{rows}");
        assert_eq!(texts(&apart), ["Changes in this release", rows]);
        assert_eq!(
            sentences(rows),
            [
                "| Change | Where |",
                "|---|---|",
                "| `TaskFlow` restores the draft | `task-flow.js` |",
                "| `Input` names its password box | `input.toml` |",
            ]
        );
        assert_eq!(judged(rows), (1, 0), "{rows}");
        let list = "- `TaskFlow` restores the draft.\n- `Input` names its password box.";
        assert_eq!(overpromises(list), NONE, "{list}");
        for (name, plain) in accounts() {
            assert!(
                plain.contains("every row of a table is read with every other"),
                "{name} does not say that every row of a table is read with every other"
            );
            assert!(
                !plain.contains("a table row, a line that opens with `|`;"),
                "{name} names a table row among the blocks the gate knows"
            );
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
        assert_eq!(
            texts(&prose("a.md", script)).last().map(String::as_str),
            Some("A password box comes back empty.")
        );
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

    /// A comment is read as the Markdown its writer wrote under its mark,
    /// which is taken off with one space after it at most, the indentation
    /// after that kept: a list item that opens with `*` in a `//` comment is
    /// an item, as its twin of `-` is, a bold label heads the paragraph under
    /// it, a paragraph indented under an item is the item's, and a paragraph
    /// of a contract's comment that is not indented ends the list above it. A
    /// paragraph is the item's only where it stands past the item's marker, so
    /// one at the list's own column, in a block whose lines keep their
    /// indentation, ends the list as well.
    #[test]
    fn a_comment_is_read_as_the_markdown_under_its_mark() {
        let starred = "// WHAT A DRAFT LEAVES OUT:\n//\n//   * a file\n//   * a password the flow \
                       tells\n//   * a passcode";
        for script in [
            starred.to_owned(),
            starred.replace('*', "-"),
            starred
                .replace("//", " *")
                .replace(" * WHAT", "/**\n * WHAT")
                + "\n */",
        ] {
            let found = overpromises(&prose("a.js", &script));
            assert_eq!(found.len(), 1, "{script}\n{found:#?}");
            assert!(found[0].ends_with("* a passcode") || found[0].ends_with("- a passcode"));
        }
        for script in [
            "// **The draft**\n//\n// It never holds a password.",
            "/**\n * **The draft**\n *\n * It never holds a password.\n */",
            "// - The draft is sent on every change.\n//\n//   It never holds a password.",
            "/**\n * - The draft is sent on every change.\n *\n *   It never holds a \
             password.\n */",
            "/*\n   - The draft is sent on every change.\n\n     It never holds a password.\n*/",
        ] {
            let found = overpromises(&prose("a.js", script));
            assert_eq!(found.len(), 1, "{script}\n{found:#?}");
        }
        let contract = "# - `nd-task-flow-draft` whenever a control changes.\n# - \
                        `nd-task-flow-go` when a done task is pressed.\n#\n# THE STEP IS SAID \
                        ONCE, BY THE FOCUS.\n#\n# `Input` draws a reveal control for a password \
                        box.";
        assert_eq!(overpromises(&prose("a.toml", contract)), NONE);
        let under = "# - `nd-task-flow-draft` whenever a control changes.\n#\n#   It never holds a \
                     password.";
        assert_eq!(overpromises(&prose("a.toml", under)).len(), 1);
        let column = "/*\n   - The draft is sent on every change.\n\n   A password box comes back \
                      empty.\n*/";
        assert_eq!(overpromises(&prose("a.js", column)), NONE);
        for (path, comment) in [
            ("a.toml", "# - item\n#\n#   under it\n# after it"),
            ("a.js", "// - item\n//\n//   under it\n// after it"),
            (
                "a.js",
                "/**\n * - item\n *\n *   under it\n * after it\n */",
            ),
        ] {
            assert_eq!(
                prose(path, comment).trim(),
                "- item\n\n  under it\nafter it",
                "{comment}"
            );
        }
    }
}
