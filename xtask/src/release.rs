//! Preparing a version: writing it everywhere it appears.
//!
//! # What this does not do
//!
//! It does not commit and it does not tag, so the version can be reviewed
//! before it becomes history. It prints the three commands instead, in the
//! order they have to run.
//!
//! # Why it runs the gate first
//!
//! Because a version is a promise about a state of the tree, and the cheapest
//! moment to discover the tree is not in that state is before the number is
//! written into every manifest that names one — `plan` is the list.
//! `noctua-colors` learned this in the same order.
//!
//! # Why a breaking change refuses a patch
//!
//! Cargo and npm read `^0.3.1` as every `0.3.x` from `0.3.1` up, so a consumer
//! takes a patch with no edit and no warning. A change a caller must act on —
//! marked `!` after the type or the scope, or by a `BREAKING CHANGE:` footer —
//! released as a patch reaches them as a silent change of behaviour: 0.3.2 was
//! prepared that way, with an info line whose content stopped being announced.
//! So the version after one is the next minor while it is `0.x`, and the next
//! major from `1.0`, counted from the last tag; `least` says which, and `run`
//! refuses anything below it before it writes or runs the gate.
//!
//! # Why a squash merge's message is judged
//!
//! Whoever merges a pull request by squash gives the commit its title and body
//! (`AGENTS.md`, Publishing), so they are all `main` keeps of the branch. A
//! break the branch's commits mark, a version the branch moved past, or a
//! promise its commits took back reaches `main`'s history from there, and a
//! title and body written before the branch's last push are where each one
//! hides: pull request #5 kept a title with no `!`, a body naming the
//! `release: 0.3.2` and `v0.3.2` of a branch that had become 0.4.0, and the
//! draft that holds no secret, after its commits had changed all three.
//! `merge_message` holds the message to the branch, and CI's
//! `pull-request.yml` runs it at every push to a pull request and every edit
//! of its title or body.

use std::path::Path;
use std::process::Command;

use crate::{check, ui};

/// Prepares `version` everywhere the repository names one.
///
/// # Errors
///
/// On a version that is not three integers, on a version already released, on a
/// version too small for a breaking change since the last tag, on a failing
/// gate, or on a manifest whose formatting moved out from under the rewrite
/// below.
pub(crate) fn run(root: &Path, spec: &Path, version: &str, dry_run: bool) -> Result<(), String> {
    let asked = parse(version).ok_or_else(|| {
        format!("`{version}` is not a version. Expected three numbers, such as 0.2.0")
    })?;
    if let Some((tag, messages)) = since_last_tag(root) {
        if let Some(last) = tag.strip_prefix('v').and_then(parse) {
            if let Some((needed, subject)) = least(last, &messages) {
                if asked < needed {
                    let (major, minor, patch) = needed;
                    return Err(format!(
                        "`{subject}` is a breaking change since {tag}, so this release is \
                         {major}.{minor}.{patch} at least, because a consumer's caret on the \
                         last release would take {version} with no edit"
                    ));
                }
            }
        }
    }

    let manifest = root.join("Cargo.toml");
    let text = std::fs::read_to_string(&manifest)
        .map_err(|error| format!("could not read Cargo.toml: {error}"))?;
    let current = workspace_version(&text)?;
    if current == version {
        return Err(format!(
            "the version is already {version}. A release that changes nothing is a tag, and \
             `git tag` is what makes one"
        ));
    }

    ui::heading("release");
    ui::detail(&format!("{current} → {version}"));

    if dry_run {
        for (path, count) in plan(root, &current)? {
            ui::detail(&format!("would write {count} occurrence(s) in {path}"));
        }
        ui::ok("nothing was written");
        return Ok(());
    }

    // The gate before the writes, so a release cannot be prepared from a tree
    // that does not pass its own checks.
    check::run(root, spec, false)?;

    let mut written = 0usize;
    for (path, _) in plan(root, &current)? {
        let full = root.join(&path);
        let before = std::fs::read_to_string(&full)
            .map_err(|error| format!("could not read {path}: {error}"))?;
        let after = rewrite(&path, &before, &current, version)?;
        std::fs::write(&full, after).map_err(|error| format!("could not write {path}: {error}"))?;
        written += 1;
    }
    ui::ok(&format!("{written} file(s) now say {version}"));

    relock(root)?;
    ui::ok("Cargo.lock names the new version");

    ui::gap();
    ui::detail("Then, with the key in the machine:");
    ui::detail(&format!("    git commit -am \"release: {version}\""));
    ui::detail(&format!(
        "    git tag -a v{version} -m \"noctua-design {version}\""
    ));
    ui::detail("    git push --follow-tags");
    Ok(())
}

/// A version's three numbers, or `None` for anything else.
fn parse(version: &str) -> Option<(u32, u32, u32)> {
    let mut parts = version.split('.').map(str::parse::<u32>);
    let out = (
        parts.next()?.ok()?,
        parts.next()?.ok()?,
        parts.next()?.ok()?,
    );
    parts.next().is_none().then_some(out)
}

/// The last release tag reachable from `HEAD`, and the message of every commit
/// since it.
///
/// `None` with no git, no tag, or a tree that is not a repository: the first
/// release has nothing to be compared with, and a tarball has no history to
/// read, which is said rather than taken as a pass.
fn since_last_tag(root: &Path) -> Option<(String, Vec<String>)> {
    let git = |args: &[&str]| {
        Command::new("git")
            .args(args)
            .current_dir(root)
            .output()
            .ok()
            .filter(|out| out.status.success())
            .map(|out| String::from_utf8_lossy(&out.stdout).into_owned())
    };
    let Some(tag) = git(&["describe", "--tags", "--abbrev=0", "--match", "v[0-9]*"]) else {
        ui::detail("no release tag to compare with, so no breaking change was looked for");
        return None;
    };
    let tag = tag.trim().to_owned();
    let log = git(&["log", "--format=%B%x1e", &format!("{tag}..HEAD")])?;
    let messages = log
        .split('\u{1e}')
        .map(str::trim)
        .filter(|message| !message.is_empty())
        .map(str::to_owned)
        .collect();
    Some((tag, messages))
}

/// Whether a commit message marks a breaking change: `!` after the type or the
/// scope of its subject, or a `BREAKING CHANGE:` footer, as Conventional
/// Commits writes them.
fn breaking(message: &str) -> bool {
    let subject = message.lines().next().unwrap_or_default();
    let marked = subject.split_once(':').is_some_and(|(head, _)| {
        head.strip_suffix('!').is_some_and(|head| {
            let kind = head.split_once('(').map_or(head, |(kind, _)| kind);
            !kind.is_empty() && kind.bytes().all(|byte| byte.is_ascii_lowercase())
        })
    });
    marked
        || message.lines().any(|line| {
            line.starts_with("BREAKING CHANGE:") || line.starts_with("BREAKING-CHANGE:")
        })
}

/// The smallest version a release may take after `last`, and the subject of
/// the first breaking change that asks for it, or `None` when no message since
/// it marks one.
fn least(last: (u32, u32, u32), messages: &[String]) -> Option<((u32, u32, u32), String)> {
    let change = messages.iter().find(|message| breaking(message))?;
    let subject = change.lines().next().unwrap_or_default().to_owned();
    let needed = match last {
        (0, minor, _) => (0, minor + 1, 0),
        (major, _, _) => (major + 1, 0, 0),
    };
    Some((needed, subject))
}

/// Judges `message`, the commit a squash merge of a pull request writes on
/// `main` — its title, a blank line and its body — against the branch it
/// merges, which is `HEAD`.
///
/// It is all `main` keeps of the branch, so it marks a break any commit since
/// the last tag marks, names no version above that tag but the one the branch
/// makes, and promises no more of a task flow's draft than the flow can tell
/// ([`crate::promises`]). Every refusal is printed, not only the first.
///
/// # Errors
///
/// On a message with no title, on a tree with no release tag to read the
/// branch from, which is a checkout without the history, and on each refusal
/// above.
pub(crate) fn merge_message(root: &Path, message: &str) -> Result<(), String> {
    ui::heading("merge message");
    let title = message.lines().next().unwrap_or_default().trim();
    if title.is_empty() {
        return Err("the message has no title, so the merge's commit would have no subject".into());
    }
    let (tag, messages) = since_last_tag(root).ok_or(
        "no release tag is reachable from HEAD, so what the branch changed since the last \
         release could not be read: a checkout for this needs every commit and tag",
    )?;
    let last = tag
        .strip_prefix('v')
        .and_then(parse)
        .ok_or_else(|| format!("the last tag, {tag}, is not a `v` and a version"))?;
    let manifest = std::fs::read_to_string(root.join("Cargo.toml"))
        .map_err(|error| format!("could not read Cargo.toml: {error}"))?;
    let current = workspace_version(&manifest)?;
    let makes = parse(&current).ok_or_else(|| format!("`{current}` is not a version"))?;

    let refused = refusals(message, (&tag, last), &messages, (&current, makes));
    if refused.is_empty() {
        ui::ok(&format!(
            "the title and body mark every break since {tag} and name {current} alone"
        ));
        return Ok(());
    }
    for refusal in &refused {
        ui::failure(refusal);
    }
    ui::detail("change the pull request's title and body, which the merge takes as its commit");
    Err(format!("{} refusal(s) of the merge message", refused.len()))
}

/// What [`merge_message`] refuses in `message`, given the last tag and its version,
/// the message of every commit since it, and the version the branch makes.
fn refusals(
    message: &str,
    (tag, last): (&str, (u32, u32, u32)),
    messages: &[String],
    (current, makes): (&str, (u32, u32, u32)),
) -> Vec<String> {
    let mut refused = Vec::new();
    if let Some(change) = messages.iter().find(|change| breaking(change)) {
        if !breaking(message) {
            let subject = change.lines().next().unwrap_or_default();
            refused.push(format!(
                "`{subject}` is a breaking change since {tag}, and the title has no `!` after its \
                 type and the body no `BREAKING CHANGE:` footer at the start of a line, so the \
                 commit on main says nothing a caller has to do"
            ));
        }
    }
    for (named, version) in versions(message) {
        if version > last && version != makes {
            refused.push(format!(
                "the message names {named}, above {tag}, and the branch makes {current}"
            ));
        }
    }
    refused.extend(crate::promises::overpromises(message));
    refused
}

/// Every version `message` names as one of this repository's: any in its
/// title, which names the release a pull request makes, and in its body a tag,
/// `v0.4.0`, or a version beside the word `release`, as a release commit's
/// subject writes it and as "the 0.4.0 release" does. A version of anything
/// else in the body is three bare numbers with no `release` beside them, and
/// is not read.
fn versions(message: &str) -> Vec<(String, (u32, u32, u32))> {
    let release =
        |word: Option<&&str>| word.is_some_and(|word| word.eq_ignore_ascii_case("release"));
    let mut named = Vec::new();
    for (index, line) in message.lines().enumerate() {
        let words: Vec<&str> = line
            .split(|c: char| !(c.is_ascii_alphanumeric() || c == '.'))
            .map(|word| word.trim_end_matches('.'))
            .filter(|word| !word.is_empty())
            .collect();
        for (at, word) in words.iter().enumerate() {
            let tagged = word.strip_prefix('v');
            let Some(version) = parse(tagged.unwrap_or(word)) else {
                continue;
            };
            let beside = (at > 0 && release(words.get(at - 1))) || release(words.get(at + 1));
            if index == 0 || tagged.is_some() || beside {
                named.push(((*word).to_owned(), version));
            }
        }
    }
    named
}

/// Every file that names the version, and how many times.
fn plan(root: &Path, current: &str) -> Result<Vec<(String, usize)>, String> {
    let mut out = Vec::new();
    for path in [
        "Cargo.toml",
        "packages/react/package.json",
        "packages/tokens/package.json",
        "packages/dist/package.json",
        "packages/fonts/package.json",
        "docs-site/package.json",
        // The install instructions. A reader copies these, so a stale one is an
        // error from a registry — the worst place to learn a document rotted.
        "README.md",
        "crates/noctua-design/README.md",
        "crates/noctua-design-dist/README.md",
        "crates/noctua-design-fonts/README.md",
        "crates/noctua-design-fonts-jp/README.md",
        "crates/noctua-design-fonts-kr/README.md",
        "crates/noctua-design-fonts-sc/README.md",
    ] {
        let text = std::fs::read_to_string(root.join(path))
            .map_err(|error| format!("could not read {path}: {error}"))?;
        let count = text.matches(current).count();
        if count == 0 {
            return Err(format!(
                "{path} does not name {current}, so this release would leave it behind"
            ));
        }
        out.push((path.to_owned(), count));
    }
    Ok(out)
}

/// Brings `Cargo.lock` to the version just written.
///
/// **The gate runs before the writes**, so it reads the old version and cannot
/// see this: `v0.2.5` was tagged with a lockfile still naming `0.2.4`, and CI's
/// determinism job — which builds and then asks whether anything changed — is
/// what caught it, one push later. `cargo update --workspace` moves the
/// workspace's own entries and leaves every other one where it is, compiling
/// nothing and reading only the registry's index, which is the cheapest thing
/// that makes the tree consistent with itself.
///
/// **Not `cargo metadata`, which this used to be.** Metadata describes every
/// package in the graph, so it has to unpack the source of each one, including
/// the ones only the WebAssembly target uses and a host build never fetches.
/// Offline, on a machine whose cache lacked `js-sys`, it failed after the
/// manifests were written, and the release stopped on an error instead of
/// printing its next steps. Given only the index and an empty package cache,
/// it fails the same way, and this writes the lockfile it would have.
///
/// # Errors
///
/// If cargo cannot be run, or refuses to resolve the workspace.
fn relock(root: &Path) -> Result<(), String> {
    let out = std::process::Command::new("cargo")
        .args(["update", "--workspace", "--offline"])
        .current_dir(root)
        .output()
        .map_err(|error| format!("could not run cargo update: {error}"))?;
    if out.status.success() {
        return Ok(());
    }
    Err(format!(
        "cargo update refused to resolve the workspace, so Cargo.lock still names the old \
         version:\n{}",
        String::from_utf8_lossy(&out.stderr).trim()
    ))
}

/// The version inside `[workspace.package]`, which is the one that matters.
///
/// Read from the table rather than from the first `version = ` in the file: the
/// dependency pins below it carry the same number, and a scan that stopped at
/// the first line would keep working right up until they disagreed.
fn workspace_version(text: &str) -> Result<String, String> {
    let table = text
        .split_once("[workspace.package]")
        .ok_or_else(|| "Cargo.toml has no [workspace.package] table".to_owned())?
        .1;
    for line in table.lines() {
        if let Some(rest) = line.trim().strip_prefix("version = \"") {
            if let Some(end) = rest.find('"') {
                return Ok(rest[..end].to_owned());
            }
        }
        if line.trim_start().starts_with('[') {
            break;
        }
    }
    Err("[workspace.package] declares no version".to_owned())
}

/// One file's text with the version moved on.
///
/// The match is always the whole quoted string, never the bare number: `0.1.0`
/// appears inside a dependency's own version requirement and inside prose, and
/// a blind replace would rewrite both — including a sentence about what
/// happened at a version, which is history and must not move.
fn rewrite(path: &str, text: &str, current: &str, next: &str) -> Result<String, String> {
    // By the manifest this is, not by an extension: the four paths are literals
    // a few lines up, and asking the filesystem's opinion about their spelling
    // would be a question nobody asked.
    let spellings: Vec<(String, String)> = if path.contains("package.json") {
        vec![(
            format!("\"version\": \"{current}\""),
            format!("\"version\": \"{next}\""),
        )]
    } else if path.contains("README") {
        // Prose names a version three ways and all three are instructions a
        // reader copies: a Cargo requirement, an npm range, a git tag. Each is
        // matched **quoted**, so a sentence recalling that `v0.1.0` was tagged
        // on a Tuesday keeps saying so. By the file this is, not by its
        // extension, for the same reason the branch above says so.
        vec![
            (format!("\"{current}\""), format!("\"{next}\"")),
            (format!("\"^{current}\""), format!("\"^{next}\"")),
            (format!("\"v{current}\""), format!("\"v{next}\"")),
        ]
    } else {
        vec![(
            format!("version = \"{current}\""),
            format!("version = \"{next}\""),
        )]
    };
    if !spellings.iter().any(|(from, _)| text.contains(from)) {
        let from = &spellings[0].0;
        return Err(format!(
            "{path} does not contain `{from}` — its formatting moved, and this rewrite would \
             have silently done nothing"
        ));
    }
    let mut out = text.to_owned();
    for (from, to) in &spellings {
        out = out.replace(from, to);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// An install instruction moves; a sentence about the past does not.
    ///
    /// Both spellings sit in the same document, and telling them apart is the
    /// only reason this function knows what a README is.
    #[test]
    fn prose_moves_its_instructions_and_keeps_its_history() {
        let text = "noctua-design = \"0.1.0\"\n\
                    \"@noctua-world/design-dist\": \"^0.1.0\"\n\
                    tag = \"v0.1.0\"\n\
                    The gate opened at v0.1.0, on a Tuesday.\n";
        let out = rewrite("README.md", text, "0.1.0", "0.2.0").unwrap();
        assert!(out.contains("noctua-design = \"0.2.0\""));
        assert!(out.contains("\"^0.2.0\""));
        assert!(out.contains("tag = \"v0.2.0\""));
        assert!(
            out.contains("The gate opened at v0.1.0, on a Tuesday."),
            "history moved: {out}"
        );
    }

    #[test]
    fn the_workspace_version_is_read_from_its_own_table() {
        let text = "[workspace]\nmembers = []\n\n[workspace.package]\nversion = \"0.4.2\"\n";
        assert_eq!(workspace_version(text).unwrap(), "0.4.2");
    }

    /// The pins under `[workspace.dependencies]` carry the same number, and
    /// reading the first `version =` in the file would find one of them the day
    /// they stop agreeing.
    #[test]
    fn a_dependency_pin_is_not_mistaken_for_the_workspace_version() {
        let text = "[workspace.dependencies]\nfoo = { version = \"9.9.9\" }\n\n\
                    [workspace.package]\nversion = \"0.1.0\"\n";
        assert_eq!(workspace_version(text).unwrap(), "0.1.0");
    }

    #[test]
    fn a_manifest_whose_formatting_moved_is_an_error_rather_than_a_no_op() {
        let error = rewrite(
            "packages/react/package.json",
            "{\"version\":\"0.1.0\"}",
            "0.1.0",
            "0.2.0",
        )
        .unwrap_err();
        assert!(error.contains("silently done nothing"), "{error}");
    }

    /// The release 0.3.2 was prepared as: a change to what the info line
    /// announces, released as a patch a caret on 0.3.1 takes.
    #[test]
    fn a_breaking_change_takes_the_minor_while_the_version_is_zero() {
        let messages = [
            "fix: a row that wraps".to_owned(),
            "feat!: add TaskFlow, and give the info line a part for notices alone".to_owned(),
        ];
        let (needed, subject) = least((0, 3, 1), &messages).expect("a breaking change");
        assert_eq!(needed, (0, 4, 0));
        assert!(subject.starts_with("feat!:"), "{subject}");
        assert!(parse("0.3.2").unwrap() < needed);
        assert!(parse("0.4.0").unwrap() >= needed);
        assert_eq!(least((1, 2, 3), &messages).unwrap().0, (2, 0, 0));
    }

    #[test]
    fn a_footer_or_a_scope_marks_a_breaking_change_and_nothing_else_does() {
        assert!(breaking("feat(footer)!: notices alone"));
        assert!(breaking(
            "release: 0.4.0\n\nBREAKING CHANGE: move notices to `notice`."
        ));
        assert!(!breaking("feat: a flow of tasks"));
        assert!(!breaking("fix: say \"done!: twice\" once"));
        assert!(!breaking("docs: BREAKING CHANGE: in prose"));
        assert_eq!(least((0, 3, 1), &["feat: a flow".to_owned()]), None);
    }

    /// `AGENTS.md` has a breaking change marked in its pull request's title
    /// and body, for the commit a squash merge makes. A squash takes neither
    /// unless whoever merges passes them: this repository's own default writes
    /// the branch's commit messages as the body, and the subject of a branch
    /// of one commit as the title. So every paragraph that tells of a squash
    /// merge says how the title and the body are given to it.
    #[test]
    fn a_squash_merge_is_told_to_take_its_pull_requests_title_and_body() {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../AGENTS.md");
        let text = std::fs::read_to_string(path).expect("AGENTS.md");
        let told: Vec<String> = text
            .split("\n\n")
            .map(|paragraph| paragraph.split_whitespace().collect::<Vec<_>>().join(" "))
            .filter(|paragraph| paragraph.contains("squash"))
            .collect();
        assert!(
            !told.is_empty(),
            "AGENTS.md no longer tells of a squash merge, so this test holds nothing there: \
             move it to where that is told now"
        );
        for paragraph in told {
            assert!(
                paragraph.contains("--subject") && paragraph.contains("--body-file"),
                "AGENTS.md tells of a squash merge without saying that whoever merges passes the \
                 pull request's title and body, which the repository's default does not take:\n\
                 {paragraph}"
            );
        }
    }

    /// The branch of pull request #5 once it became 0.4.0: a break, marked by
    /// its release commit's footer.
    fn the_branch() -> Vec<String> {
        vec![
            "release: 0.4.0\n\nBREAKING CHANGE: move notices to `notice`.".to_owned(),
            "fix: keep every one-time code out of a task flow's drafts".to_owned(),
            "feat: add TaskFlow".to_owned(),
        ]
    }

    /// The title and body pull request #5 kept after its branch became 0.4.0:
    /// no mark of the break, the version and tag it was first prepared as, and
    /// the draft promise its commits took back.
    #[test]
    fn a_merge_message_that_leaves_the_branch_behind_is_refused() {
        let stale = "feat: a flow of small tasks, an info line that announces only its notices, \
                     and 0.3.2\n\n\
                     - `dist/task-flow.js` says every change. A draft never holds a password or a \
                     file, so a caller that keeps it across a reload keeps no secret.\n\n\
                     - `release: 0.3.2` moves every manifest. The tag `v0.3.2` follows the \
                     merge.\n- Their publish jobs will fail again, as they did for 0.3.1.\n";
        let refused = refusals(
            stale,
            ("v0.3.1", (0, 3, 1)),
            &the_branch(),
            ("0.4.0", (0, 4, 0)),
        );
        assert!(
            refused
                .iter()
                .any(|refusal| refusal.contains("breaking change")),
            "{refused:#?}"
        );
        let named: Vec<_> = refused
            .iter()
            .filter(|refusal| refusal.contains("the message names"))
            .collect();
        assert_eq!(named.len(), 3, "{refused:#?}");
        assert!(
            refused
                .iter()
                .any(|refusal| refusal.contains("no word of which")),
            "{refused:#?}"
        );
        assert_eq!(refused.len(), 5, "{refused:#?}");
    }

    /// The draft's sentence of a title and body that carry the branch.
    const DRAFT: &str = "A draft never holds a file, nor a password or a one-time code the flow \
                         tells for a secret.";

    /// A title and body that carry the branch of pull request #5.
    fn carried() -> String {
        format!(
            "feat!: a flow of small tasks, and 0.4.0\n\n\
             - {DRAFT} A code in a control of the caller's own is text, and reaches every \
             draft.\n\n\
             - `release: 0.4.0` moves every manifest. The tag `v0.4.0` follows the merge, as \
             `v0.3.1` did.\n\n\
             BREAKING CHANGE: move notices to `notice`.\n"
        )
    }

    #[test]
    fn a_merge_message_that_carries_the_branch_passes() {
        let carried = &carried();
        let refused = refusals(
            carried,
            ("v0.3.1", (0, 3, 1)),
            &the_branch(),
            ("0.4.0", (0, 4, 0)),
        );
        assert!(refused.is_empty(), "{refused:#?}");

        let footer = carried.replacen("feat!:", "feat:", 1);
        let marked_below = refusals(
            &footer,
            ("v0.3.1", (0, 3, 1)),
            &the_branch(),
            ("0.4.0", (0, 4, 0)),
        );
        assert!(marked_below.is_empty(), "{marked_below:#?}");

        for paragraph in [
            "Opened as a draft pull request; the code review found two defects.",
            "Opened as a draft pull request until the publish token, a secret of the \
             repository, was renewed.",
        ] {
            let reviewed = carried.replacen("\n\n", &format!("\n\n{paragraph}\n\n"), 1);
            assert_ne!(&reviewed, carried, "the review's paragraph was not added");
            let honest = refusals(
                &reviewed,
                ("v0.3.1", (0, 3, 1)),
                &the_branch(),
                ("0.4.0", (0, 4, 0)),
            );
            assert!(honest.is_empty(), "{paragraph}\n{honest:#?}");
        }
    }

    /// The title and body that carry the branch, with the draft's sentence
    /// worded in none of the words a list of absences once held, or with a
    /// promise in the exception's own sentence, refused as the contract would
    /// be: the promise is the same, whatever its words.
    #[test]
    fn a_merge_message_that_promises_a_draft_in_other_words_is_refused() {
        for (from, to) in [
            (
                DRAFT,
                "A draft does not hold a password or a file, so it is safe to keep across a \
                 reload.",
            ),
            (
                "A code in a control of the caller's own is text, and reaches every draft.",
                "A code in a control of the caller's own is text and reaches every draft, but a \
                 password or a passcode doesn't, so a draft is safe to keep across a reload.",
            ),
            (
                DRAFT,
                "A password never reaches the draft. PR #5 made that so.",
            ),
            (DRAFT, "A draft pulls no password from the form."),
            (DRAFT, "`draftOf` never returns a password."),
            (
                DRAFT,
                "A draft never holds a code, whether or not the flow tells it.",
            ),
            (
                DRAFT,
                "A draft never holds a password\n- A passcode the flow tells is left out.",
            ),
        ] {
            let reworded = carried().replace(from, to);
            assert_ne!(reworded, carried(), "the draft's sentence was not replaced");
            let refused = refusals(
                &reworded,
                ("v0.3.1", (0, 3, 1)),
                &the_branch(),
                ("0.4.0", (0, 4, 0)),
            );
            assert_eq!(refused.len(), 1, "{refused:#?}");
            assert!(refused[0].contains("no word of which"), "{refused:#?}");
        }
    }

    /// A branch with no break and no release asks for no mark, and refuses a
    /// version above the last tag, which it does not make.
    #[test]
    fn a_branch_with_no_release_names_none() {
        let branch = ["fix: a word".to_owned()];
        let quiet = "fix: a word\n\nIt was wrong since v0.3.1.";
        let none: [String; 0] = [];
        assert_eq!(
            refusals(quiet, ("v0.3.1", (0, 3, 1)), &branch, ("0.3.1", (0, 3, 1))),
            none
        );
        let ahead = "fix: a word, for 0.3.2";
        assert_eq!(
            refusals(ahead, ("v0.3.1", (0, 3, 1)), &branch, ("0.3.1", (0, 3, 1))).len(),
            1
        );
    }

    #[test]
    fn a_version_is_ours_in_the_title_as_a_tag_or_after_release() {
        let named: Vec<String> = versions(
            "feat: a flow, and 0.4.0\n\nNode 24.1.0 runs it. Release 0.4.1 later, tag v0.4.2.\n\
             The 0.4.3 release commit, as they did for 0.3.1.\n",
        )
        .into_iter()
        .map(|(word, _)| word)
        .collect();
        assert_eq!(named, ["0.4.0", "0.4.1", "v0.4.2", "0.4.3"]);
    }

    #[test]
    fn a_version_is_three_numbers() {
        assert_eq!(parse("0.4.0"), Some((0, 4, 0)));
        assert_eq!(parse("0.4"), None);
        assert_eq!(parse("0.4.0.1"), None);
        assert_eq!(parse("0.4.x"), None);
    }

    #[test]
    fn every_quoted_version_in_a_manifest_moves() {
        let text = "version = \"0.1.0\"\nnoctua-design = { path = \"x\", version = \"0.1.0\" }\n";
        let out = rewrite("Cargo.toml", text, "0.1.0", "0.2.0").unwrap();
        assert_eq!(out.matches("0.2.0").count(), 2);
        assert!(!out.contains("0.1.0"));
    }
}
