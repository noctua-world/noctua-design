//! `cargo xtask check` — the single gate.
//!
//! CI runs exactly this and nothing else. Not a reimplementation of the step
//! list in YAML, which is precisely how the two drift until "passes locally,
//! fails in CI" becomes a normal sentence.
//!
//! # Two ways a gate can be quietly useless
//!
//! **A check that writes before it reads.** This one must never regenerate the
//! output before comparing against it: it would compare the output to itself
//! and report "in sync" immediately after a hand edit. [`crate::build`] keeps
//! the in-memory production separate from the write for this reason alone.
//!
//! **A check nothing calls.** Every gate below is invoked here, and the drift
//! check reports how many files it compared — a count of zero is a gate that
//! has silently stopped covering anything.

use std::path::{Path, PathBuf};
use std::process::Command;

use crate::{build, gates, references, ui};

/// Where in the target directory the example consumer builds: a directory of
/// its own, since the consumer is a workspace of its own. `examples/README.md`
/// gives the command that builds it there.
const CONSUMER_BUILDS_IN: &str = "examples";

/// The typefaces the packages carry, held to their sources byte for byte.
fn carried_faces(root: &Path, failures: &mut Vec<String>) -> Result<(), String> {
    let (copies, stale) = crate::faces::drifted(root)?;
    if stale.is_empty() {
        ui::ok(&format!(
            "{copies} face and licence copy(ies) match assets/fonts"
        ));
    } else {
        for problem in &stale {
            ui::failure(problem);
        }
        ui::detail("`cargo xtask build` copies them again, and deletes nothing");
        failures.push(format!("{} carried face(s) out of sync", stale.len()));
    }
    Ok(())
}

/// Runs every gate.
///
/// # Errors
///
/// A summary of what failed. Individual failures are printed as they are found,
/// so one run reports everything rather than stopping at the first.
pub(crate) fn run(root: &Path, spec_path: &Path, spec_only: bool) -> Result<(), String> {
    gate(
        spec_only,
        || specification(root, spec_path),
        |failures| workspace(root, failures),
        || crate::sweep::after_a_passing_check(root),
    )
}

/// The gate's stages in its order: `specification`, then `workspace` unless
/// the run is a `part` of the gate — `--spec-only` — then the [`verdict`],
/// which sweeps after a whole run that passed.
///
/// **One flag decides both what runs and whether the build directory is
/// swept**, here and nowhere else, so no run sweeps after writing down only a
/// part of the gate's builds.
///
/// # Errors
///
/// What `specification` could not read, or what the verdict returns.
fn gate(
    part: bool,
    specification: impl FnOnce() -> Result<Vec<String>, String>,
    workspace: impl FnOnce(&mut Vec<String>),
    sweep: impl FnOnce() -> Result<(), String>,
) -> Result<(), String> {
    let mut failures = specification()?;
    if !part {
        workspace(&mut failures);
    }
    verdict(&failures, part, sweep)
}

/// The gates `--spec-only` runs alone: the specification, the source gates,
/// the references, the generated output, the carried faces, the vendored
/// corpus and the consumer outside the workspace.
///
/// # Errors
///
/// Where something a gate reads cannot be read. A gate that fails is a
/// returned failure, so the remaining gates still run.
fn specification(root: &Path, spec_path: &Path) -> Result<Vec<String>, String> {
    let mut failures: Vec<String> = Vec::new();

    ui::heading("specification");
    let (spec, vendor, files) = build::artifacts(root, spec_path)?;

    ui::gap();
    ui::heading("source gates");
    let findings = gates::run(root, &spec, &vendor)?;
    if findings.is_empty() {
        ui::ok("no color, token, font or arbitrary-value literal in source");
    } else {
        for finding in &findings {
            ui::failure(&format!(
                "{}:{} — {}",
                finding.file, finding.line, finding.message
            ));
        }
        ui::detail(
            "if one of these is genuinely necessary, add `allow-literal: <reason>` \
             on the same line",
        );
        failures.push(format!("{} source-gate finding(s)", findings.len()));
    }

    ui::gap();
    if let Some(failure) = dangling_references(root)? {
        failures.push(failure);
    }

    ui::gap();
    ui::heading("generated output");
    let mut drifted = Vec::new();
    for file in &files {
        let path = root.join(&file.path);
        match std::fs::read_to_string(&path) {
            Ok(on_disk) if on_disk == file.contents => {}
            Ok(_) => drifted.push(format!("{} does not match the spec", file.path)),
            Err(_) => drifted.push(format!("{} is missing", file.path)),
        }
    }
    if drifted.is_empty() {
        ui::ok(&format!(
            "{} generated file(s) match the specification",
            files.len()
        ));
    } else {
        for problem in &drifted {
            ui::failure(problem);
        }
        ui::detail(
            "if you meant this, run `cargo xtask build`; if you did not, a generated \
             file was edited by hand",
        );
        failures.push(format!("{} generated file(s) out of sync", drifted.len()));
    }

    carried_faces(root, &mut failures)?;

    vendored_corpus(root, &mut failures);

    // The consumer outside the workspace, run rather than built: what it
    // asserts — that every root class it renders is painted by
    // `dist/components.css` — only happens when `main` does. `cargo test` in
    // this workspace can never reach it, because it is not a member.
    if let Err(error) = outside_consumer(root) {
        ui::failure(&error);
        failures.push("the external consumer".to_owned());
    }

    Ok(failures)
}

/// The gates over the whole workspace, which `--spec-only` does not run:
/// formatting, lints and tests, the Rust half's independence from Node, the
/// lockfile and the payload.
fn workspace(root: &Path, failures: &mut Vec<String>) {
    ui::gap();
    ui::heading("workspace");

    // Formatting, lints and tests. Each is reported separately so a failing
    // run says which one, and all three run even if an earlier one failed —
    // fixing one problem only to be shown the next is a miserable loop.
    for (label, args) in [
        ("formatting", vec!["fmt", "--all", "--check"]),
        (
            "lints",
            vec![
                "clippy",
                "--workspace",
                "--all-targets",
                "--",
                "-D",
                "warnings",
            ],
        ),
        ("tests", vec!["test", "--workspace", "--quiet"]),
    ] {
        match cargo(root, &args) {
            Ok(()) => ui::ok(label),
            Err(error) => {
                ui::failure(&format!("{label}:"));
                anstream::eprintln!("{error}");
                failures.push(label.to_owned());
            }
        }
    }

    // The claim that this repository's Rust half needs no Node is an
    // acceptance criterion, so it is verified rather than asserted. Running
    // with an emptied PATH entry for node would be fragile; instead the check
    // is structural: nothing in the Rust build may reference a Node artifact.
    ui::gap();
    ui::heading("independence");
    match rust_needs_no_node(root) {
        Ok(()) => ui::ok("the Rust half references no Node artifact"),
        Err(problem) => {
            ui::failure(&problem);
            failures.push("the Rust half depends on Node".to_owned());
        }
    }

    lockfile(root, failures);
    payload(root, failures);
}

/// Where the fuzzy core's corpus is vendored, from the repository root.
const CORPUS_DIRECTORY: &str = "assets/vendor/nc-fuzzy";

/// The one file vendored there, which the matcher's suite replays row by row.
const CORPUS_FILE: &str = "fuzzy-corpus.tsv";

/// Reports whether the vendored fuzzy corpus is still the copy that was recorded.
fn vendored_corpus(root: &Path, failures: &mut Vec<String>) {
    ui::gap();
    ui::heading("vendored corpus");
    let directory = root.join(CORPUS_DIRECTORY);
    let list = std::fs::read_to_string(directory.join("SHA256SUMS")).ok();
    let corpus = std::fs::read(directory.join(CORPUS_FILE)).ok();
    match corpus_is_as_recorded(list.as_deref(), corpus.as_deref()) {
        Ok(sum) => ui::ok(&format!(
            "{CORPUS_DIRECTORY}/{CORPUS_FILE} is the copy recorded ({})",
            &sum[..12]
        )),
        Err(problem) => {
            ui::failure(&problem);
            ui::detail(
                "the corpus is never edited here: change the rule in `nc-fuzzy`, then \
                 refresh the copy and its record together, as AGENTS.md says under \
                 \"The fuzzy matcher\"",
            );
            failures.push("the vendored fuzzy corpus drifted from its record".to_owned());
        }
    }
}

/// The corpus's checksum, when it is the one `SHA256SUMS` records for it.
///
/// **The record is read, never rewritten.** A gate that computed the list from
/// what it found would hold the file to itself: an edit to a row would pass,
/// and the matcher here would be held to a rule `noctua-central` does not
/// have. The copy is only ever replaced whole, with its record, from the
/// crate that owns it.
///
/// `list` and `corpus` are the two files' contents, `None` for one that is not
/// there, so the rule is tested without a directory.
///
/// # Errors
///
/// A sentence naming what differs: a missing file, a record that does not name
/// the corpus exactly once and nothing else, or a checksum that is not the
/// recorded one.
fn corpus_is_as_recorded(list: Option<&str>, corpus: Option<&[u8]>) -> Result<String, String> {
    let list =
        list.ok_or_else(|| format!("{CORPUS_DIRECTORY}/SHA256SUMS is missing or not text"))?;
    let corpus = corpus.ok_or_else(|| format!("{CORPUS_DIRECTORY}/{CORPUS_FILE} is missing"))?;
    let mut recorded = None;
    for line in list.lines().filter(|line| !line.trim().is_empty()) {
        // `sha256sum`'s own line: the sum, two spaces, the name.
        match line.split_once("  ") {
            Some((sum, CORPUS_FILE)) if recorded.is_none() => recorded = Some(sum),
            _ => {
                return Err(format!(
                    "{CORPUS_DIRECTORY}/SHA256SUMS holds a line that is not the one record of \
                     {CORPUS_FILE}: `{line}`"
                ));
            }
        }
    }
    let recorded = recorded
        .ok_or_else(|| format!("{CORPUS_DIRECTORY}/SHA256SUMS does not record {CORPUS_FILE}"))?;
    let actual = noctua_design_spec::sha256::hex(corpus);
    if actual == recorded {
        Ok(actual)
    } else {
        Err(format!(
            "{CORPUS_DIRECTORY}/{CORPUS_FILE} has checksum {actual}, and SHA256SUMS records \
             {recorded}"
        ))
    }
}

/// Reports whether the lockfile has kept up with the workspace.
fn lockfile(root: &Path, failures: &mut Vec<String>) {
    match lockfile_names_every_package(root) {
        Ok(count) => ui::ok(&format!("the lockfile names all {count} package(s)")),
        Err(problem) => {
            ui::failure(&problem);
            failures.push("the pnpm lockfile is behind the workspace".to_owned());
        }
    }
}

/// Every package in this workspace is an importer in `pnpm-lock.yaml`.
///
/// **Read rather than run**, so a Rust-only contributor still runs this gate:
/// the question is which names the file carries, and answering it does not need
/// the tool that wrote it.
///
/// `packages/dist` was added and this file was not, which nothing here could
/// have caught — no workflow ran `pnpm` at all — and the failure surfaced in the
/// publish job, after the tag was pushed, which is the worst place to learn it.
fn lockfile_names_every_package(root: &Path) -> Result<usize, String> {
    let path = root.join("pnpm-lock.yaml");
    let lock = std::fs::read_to_string(&path)
        .map_err(|error| format!("could not read pnpm-lock.yaml: {error}"))?;

    let packages = root.join("packages");
    let entries = std::fs::read_dir(&packages)
        .map_err(|error| format!("could not read packages/: {error}"))?;

    let mut found = 0;
    let mut missing = Vec::new();
    for entry in entries {
        let dir = entry
            .map_err(|error| format!("could not read a package: {error}"))?
            .path();
        if !dir.join("package.json").exists() {
            continue;
        }
        let Some(name) = dir.file_name().and_then(|name| name.to_str()) else {
            continue;
        };
        found += 1;
        // The importer key is the path from the root, exactly as pnpm writes it.
        if !lock.contains(&format!("\n  packages/{name}:")) {
            missing.push(format!("packages/{name}"));
        }
    }

    if missing.is_empty() {
        Ok(found)
    } else {
        Err(format!(
            "pnpm-lock.yaml does not name {} — run `pnpm install --lockfile-only` and commit it, \
             or the publish workflow's `--frozen-lockfile` fails after the tag is pushed",
            missing.join(", ")
        ))
    }
}

/// Every path and every name a document cites, checked against what is here.
///
/// The other gates read code; this one reads what the code is described BY, and
/// `references` says why that half needed a mechanism of its own.
///
/// # Errors
///
/// Only a filesystem failure. A dangling reference is reported and summarised,
/// like every other finding here.
fn dangling_references(root: &Path) -> Result<Option<String>, String> {
    ui::heading("references");
    let dangling = references::run(root)?;
    if dangling.is_empty() {
        ui::ok("every path and name a document cites exists");
        return Ok(None);
    }
    for finding in &dangling {
        ui::failure(&format!(
            "{}:{} — {}",
            finding.file, finding.line, finding.message
        ));
    }
    ui::detail("a renamed file leaves these behind; the rename is not done until they are");
    Ok(Some(format!("{} dangling reference(s)", dangling.len())))
}

/// The promise the icon set is arranged around, measured rather than argued.
///
/// `spec/icons.toml` ships every Lucide drawing, and what makes that acceptable
/// is that an application drawing one of them pays for one of them. That is a
/// claim about a linked binary and about a bundler's output; the bundler half
/// needs Node and lives in `tests/browser/bundle.spec.js`, and this is the half
/// the Rust build can make on its own. `NOCTUA.md §9.5`.
fn payload(root: &Path, failures: &mut Vec<String>) {
    ui::gap();
    ui::heading("payload");

    // THE NEEDLES AND THE EXPECTED MODULES COME OUT OF THE SPEC. Written into
    // these gates they would be copies of upstream geometry and of a file
    // listing, and the day a tag bump changed either the gate would stop
    // finding anything and go on reporting success. Upstream redrew `menu` from
    // three `<line>`s to three `<path>`s between the two tags this repository
    // has vendored, which is exactly that day.
    let drawings = match noctua_design_spec::icons::load(
        root.join("spec/icons.toml"),
        root.join("assets/icons"),
    ) {
        Ok((_, drawings)) => drawings,
        Err(error) => {
            ui::failure(&format!("{error:?}"));
            failures.push("the icon set does not load".to_owned());
            return;
        }
    };

    for (label, outcome) in [
        (
            "no aggregate of drawings is importable",
            no_icon_aggregate(root, &drawings),
        ),
        (
            "one icon in a release binary is one icon",
            one_icon_is_one_icon(root, ONE_ICON, &drawings),
        ),
    ] {
        match outcome {
            Ok(detail) => {
                ui::ok(label);
                ui::detail(&detail);
            }
            Err(problem) => {
                ui::failure(&problem);
                failures.push(label.to_owned());
            }
        }
    }
}

/// The example the payload gate builds and measures: its package, and its
/// name.
const ONE_ICON: (&str, &str) = ("noctua-design-icons", "one_icon");

/// The icon `examples/one_icon.rs` draws. Change one, change the other.
pub(crate) const DRAWN: &str = "menu";

/// Three it does not, from three corners of the set.
pub(crate) const ABSENT: [&str; 3] = ["dna", "vault", "flask-conical"];

/// The icon a binary names is in it, and the ones it does not name are not:
/// the binary of the example `example` of `package`, [`ONE_ICON`]'s, which
/// draws [`DRAWN`] and not one of [`ABSENT`].
///
/// # Why a binary and not a unit test
///
/// A unit test proves what a `const` evaluates to. It cannot prove what reaches
/// the linker, and that is the entire question: the previous shape put every
/// drawing in one `match` inside one reachable function, which no test would
/// have noticed and every consumer would have paid for.
///
/// So this builds the smallest real thing — an example that draws exactly one
/// icon — in release, and reads the bytes. The positive half matters as much as
/// the negative one: a needle nobody can find in a binary that genuinely
/// contains it means the search is broken, not that the payload is small.
pub(crate) fn one_icon_is_one_icon(
    root: &Path,
    (package, example): (&str, &str),
    drawings: &[noctua_design_spec::Icon],
) -> Result<String, String> {
    let body = |name: &str| {
        drawings
            .iter()
            .find(|icon| icon.name == name)
            .map(|icon| icon.body.clone())
            .ok_or_else(|| format!("this gate names `{name}`, which is not an icon"))
    };
    let drawn = body(DRAWN)?;

    let (binary, bytes) = release_example(root, package, example)?;
    let holds = |needle: &str| {
        bytes
            .windows(needle.len())
            .any(|window| window == needle.as_bytes())
    };

    if !holds(&drawn) {
        return Err(format!(
            "{} does not contain `{DRAWN}`, which is the icon it draws. The search \
             is wrong, so the absences prove nothing",
            binary.display()
        ));
    }
    for name in ABSENT {
        if holds(&body(name)?) {
            return Err(format!(
                "{} draws one icon and contains `{name}` as well. Something reached \
                 the whole set — `ALL`, `parse`, or a table that came back",
                binary.display()
            ));
        }
    }
    Ok(format!(
        "{} KB of binary for {} icon(s) in the system: `{DRAWN}` present, {} absent",
        bytes.len() / 1024,
        drawings.len(),
        ABSENT.join(", ")
    ))
}

/// Builds the example `example` of `package` in release, and returns the
/// binary cargo reports it wrote, with its bytes.
///
/// **Read where cargo says it wrote it**, not where a default `target/` would
/// have it: `CARGO_TARGET_DIR` and `build.target-dir` move the build, a target
/// named in `build.target` moves it under that target's name, and cargo names
/// the file by the target's convention, `.exe` on Windows. A binary an earlier
/// build left in `target/` would otherwise be measured in its place without a
/// word.
///
/// # Errors
///
/// Returns that cargo could not run, that the example did not build, that
/// cargo reported no binary of it, or that the binary could not be read.
pub(crate) fn release_example(
    root: &Path,
    package: &str,
    example: &str,
) -> Result<(PathBuf, Vec<u8>), String> {
    let output = cargo_command(
        root,
        &[
            "build",
            "--release",
            "--quiet",
            "--message-format=json-render-diagnostics",
            "-p",
            package,
            "--example",
            example,
        ],
        None,
    )
    .output()
    .map_err(|error| format!("could not run cargo to build the example `{example}`: {error}"))?;
    if !output.status.success() {
        return Err(format!(
            "the example `{example}` did not build:\n{}",
            String::from_utf8_lossy(&output.stderr)
        ));
    }

    let binary = String::from_utf8_lossy(&output.stdout)
        .lines()
        .filter_map(|line| serde_json::from_str::<serde_json::Value>(line).ok())
        .filter(|message| {
            message["reason"] == "compiler-artifact"
                && message["target"]["name"] == example
                && message["target"]["kind"]
                    .as_array()
                    .is_some_and(|kinds| kinds.iter().any(|kind| kind == "example"))
        })
        .find_map(|message| message["executable"].as_str().map(PathBuf::from))
        .ok_or_else(|| {
            format!("cargo built the example `{example}` and reported no binary of it")
        })?;
    let bytes = std::fs::read(&binary)
        .map_err(|error| format!("could not read {}: {error}", binary.display()))?;
    Ok((binary, bytes))
}

/// Nothing a consumer can import names more than one drawing.
///
/// The measurement above is the proof; this is what keeps the shape that makes
/// it true. A single module re-exporting every icon would pass every other gate
/// in this file and quietly undo the whole arrangement the first time somebody
/// imported it for convenience.
fn no_icon_aggregate(root: &Path, drawings: &[noctua_design_spec::Icon]) -> Result<String, String> {
    let shared = root.join("packages/tokens/icons.js");
    let text = std::fs::read_to_string(&shared)
        .map_err(|error| format!("could not read {}: {error}", shared.display()))?;
    // WHAT IT EXPORTS, not what it mentions: the file explains at length why
    // the `ICONS` table is gone, and a gate that read the explanation as the
    // offence would be a gate nobody could satisfy without deleting the reason.
    let exported: Vec<&str> = text
        .lines()
        .map(str::trim)
        .filter(|line| line.starts_with("export "))
        .collect();
    let only_the_weight = exported.len() == 1
        && exported[0].starts_with("export const ICON_STROKE_WIDTH = \"")
        && exported[0].ends_with("\";");
    if !only_the_weight {
        return Err(format!(
            "{} exports {exported:?}. It holds the stroke weight and nothing else; \
             a table here is a table every consumer of one icon imports",
            shared.display()
        ));
    }

    let directory = root.join("packages/tokens/icons");
    let entries = std::fs::read_dir(&directory)
        .map_err(|error| format!("could not read {}: {error}", directory.display()))?;
    let declared: std::collections::BTreeSet<&str> =
        drawings.iter().map(|icon| icon.name.as_str()).collect();
    let mut found: std::collections::BTreeSet<String> = std::collections::BTreeSet::new();

    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().is_none_or(|kind| kind != "js") {
            continue;
        }
        let Some(name) = path
            .file_stem()
            .map(|stem| stem.to_string_lossy().into_owned())
        else {
            continue;
        };
        found.insert(name);
        let text = std::fs::read_to_string(&path)
            .map_err(|error| format!("could not read {}: {error}", path.display()))?;
        if text.contains("icons/") {
            return Err(format!(
                "{} imports another icon. One module, one drawing: a module that \
                 reaches a second one is a bundle that carries a second one",
                path.display()
            ));
        }
        if text.matches("export const").count() != 1 {
            return Err(format!(
                "{} does not export exactly one drawing",
                path.display()
            ));
        }
    }

    // AND NOTHING STALE. `cargo xtask build` writes changed files and never
    // removes one nothing produces any more, so an icon deleted from the set
    // leaves its module behind — importable, unmentioned by the drift check,
    // and drawing something this system no longer has. The same hazard
    // `AGENTS.md` records for a deleted component, in a directory with 1,777
    // files where nobody would notice one.
    let stale: Vec<&String> = found
        .iter()
        .filter(|name| !declared.contains(name.as_str()))
        .collect();
    if !stale.is_empty() {
        return Err(format!(
            "{} holds {} module(s) no icon declares — {stale:?}. `build` never \
             removes a file, so these have to go by hand",
            directory.display(),
            stale.len()
        ));
    }
    if found.len() != declared.len() {
        return Err(format!(
            "{} holds {} module(s) for {} icon(s)",
            directory.display(),
            found.len(),
            declared.len()
        ));
    }
    if found.is_empty() {
        return Err(format!(
            "{} holds no modules, so this gate covered nothing",
            directory.display()
        ));
    }
    Ok(format!(
        "{} module(s), one drawing each, and none the spec does not declare",
        found.len()
    ))
}

/// The verdict on a run of the gate that found `failures`, and after a whole
/// one that passed, `sweep`: the build directory kept to what the run's
/// builds use (`xtask/src/sweep.rs`).
///
/// **After the verdict**, so a run that failed removes nothing a fix would
/// build again. **Never after a `part` of the gate** — `--spec-only` — which
/// would write down a part of its builds and remove the rest.
///
/// # Errors
///
/// Returns what failed, or that the run passed and why the build directory
/// was not swept.
fn verdict(
    failures: &[String],
    part: bool,
    sweep: impl FnOnce() -> Result<(), String>,
) -> Result<(), String> {
    ui::gap();
    if !failures.is_empty() {
        return Err(format!("check failed: {}", failures.join(", ")));
    }
    ui::heading("check passed");
    if !part {
        sweep()
            .map_err(|why| format!("check passed, and the build directory was not swept: {why}"))?;
    }
    Ok(())
}

/// The Rust half must build and test with no Node installed.
///
/// `NOCTUA.md §9.11` makes this a promise to Rust-only contributors, and a
/// promise nothing checks is a promise that lapses the first time someone adds
/// a build script that shells out to `npx`.
///
/// Checked structurally rather than by manipulating `PATH`: a subprocess with a
/// doctored environment would test the machine rather than the repository, and
/// would pass on a machine that simply has no Node.
fn rust_needs_no_node(root: &Path) -> Result<(), String> {
    for manifest in [
        "Cargo.toml",
        "xtask/Cargo.toml",
        "crates/noctua-design/Cargo.toml",
        "crates/noctua-design-spec/Cargo.toml",
        "crates/noctua-design-emit/Cargo.toml",
        "crates/noctua-design-tokens/Cargo.toml",
        "crates/noctua-design-icons/Cargo.toml",
        "crates/noctua-design-grammars/Cargo.toml",
        "crates/noctua-design-lineage/Cargo.toml",
    ] {
        let path = root.join(manifest);
        let Ok(text) = std::fs::read_to_string(&path) else {
            continue;
        };
        for offender in ["npm", "npx", "pnpm", "node_modules"] {
            if text.contains(offender) {
                return Err(format!(
                    "{manifest} mentions `{offender}`. The Rust half must build and test \
                     with no Node installed (NOCTUA.md §9.11)"
                ));
            }
        }
    }

    // A build script is the usual way this promise gets broken.
    for script in ["crates/noctua-design/build.rs", "xtask/build.rs"] {
        if root.join(script).exists() {
            return Err(format!(
                "{script} exists. A build script is how a Node dependency usually \
                 arrives; if this one is genuinely necessary, this check needs updating \
                 deliberately"
            ));
        }
    }
    Ok(())
}

/// Every cargo this tool starts: in `directory`, given `target` as its build
/// directory where one is given.
///
/// **Noted, so the sweep after a passing check can ask each again for what it
/// built** (`xtask/src/sweep.rs`). A cargo this tool starts any other way
/// builds units the sweep removes, and builds them again at every run.
pub(crate) fn cargo_command(directory: &Path, args: &[&str], target: Option<&Path>) -> Command {
    crate::sweep::note(directory, args, target);
    unnoted(directory, args, target)
}

/// The same cargo, not noted: the census's own, which asks a build again.
pub(crate) fn unnoted(directory: &Path, args: &[&str], target: Option<&Path>) -> Command {
    let mut command = Command::new(std::env::var("CARGO").unwrap_or_else(|_| "cargo".to_owned()));
    command.args(args).current_dir(directory);
    if let Some(target) = target {
        command.env("CARGO_TARGET_DIR", target);
    }
    command
}

/// Runs a cargo subcommand, returning its combined output on failure.
fn cargo(root: &Path, args: &[&str]) -> Result<(), String> {
    let output = cargo_command(root, args, None)
        .output()
        .map_err(|error| format!("could not run cargo {}: {error}", args.join(" ")))?;

    if output.status.success() {
        Ok(())
    } else {
        let mut combined = String::from_utf8_lossy(&output.stdout).into_owned();
        combined.push_str(&String::from_utf8_lossy(&output.stderr));
        Err(combined)
    }
}

/// Runs the example consumer, and reports what it said.
fn outside_consumer(root: &Path) -> Result<(), String> {
    let example = root.join("examples/consumer-rust");
    if !example.is_dir() {
        return Ok(());
    }
    ui::heading("the consumer outside this workspace");
    let line = consumer(
        &example,
        &crate::sweep::target_directory(root)?.join(CONSUMER_BUILDS_IN),
    )?;
    ui::ok(&line);
    ui::gap();
    Ok(())
}

/// Builds and runs the example consumer, and returns what it reported.
///
/// Its own target directory: the example is a separate workspace, and letting
/// it write into this one's `target/` makes two builds fight over one lock for
/// no benefit. Inside the directory cargo names, wherever `CARGO_TARGET_DIR`
/// moves it, so the sweep after a pass reaches its earlier generations.
///
/// **With a file left first in each directory it writes**
/// ([`CONSUMER_WRITES`]), which it must have removed: it reads back what it
/// wrote, and from a directory it did not empty it reads what earlier runs
/// wrote too.
fn consumer(dir: &std::path::Path, target: &std::path::Path) -> Result<String, String> {
    let writes: Vec<PathBuf> = CONSUMER_WRITES
        .iter()
        .map(|written| dir.join(written))
        .collect();
    emptied_first(&writes, || {
        let output = cargo_command(dir, &["run", "--quiet"], Some(target))
            .output()
            .map_err(|error| format!("could not run the example consumer: {error}"))?;
        if !output.status.success() {
            return Err(format!(
                "the example consumer failed:\n{}",
                String::from_utf8_lossy(&output.stderr)
            ));
        }
        let text = String::from_utf8_lossy(&output.stdout);
        Ok(text
            .lines()
            .rev()
            .find(|line| !line.trim().is_empty())
            .unwrap_or("it ran")
            .to_owned())
    })
}

/// What the example consumer writes, from its directory: the files the
/// package carries, and the faces beside them, as a consumer's `build.rs`
/// writes them. **Each is emptied before it is written.**
const CONSUMER_WRITES: [&str; 2] = ["target/static", "target/assets/fonts"];

/// The file left in each directory [`CONSUMER_WRITES`] names before the
/// consumer runs: a name no package carries, as a sheet a package stopped
/// carrying is.
const LEFT_BEFORE: &str = "left-by-an-earlier-run";

/// Runs `run`, which writes in each of `directories` and reads it back, with
/// a file no run writes left in each first, and answers what it reported, or
/// that a file left there survived it.
///
/// A step that reads back what it wrote from a directory it did not empty
/// reads what earlier runs wrote as well: the consumer's check that every
/// sheet `base.html` links is in the package passed on a sheet an earlier
/// package carried, and failed on a fresh checkout only.
///
/// # Errors
///
/// What `run` answered when it failed; that a file left could not be
/// written; and that one survived the run.
fn emptied_first(
    directories: &[PathBuf],
    run: impl FnOnce() -> Result<String, String>,
) -> Result<String, String> {
    for directory in directories {
        std::fs::create_dir_all(directory)
            .and_then(|()| std::fs::write(directory.join(LEFT_BEFORE), "an earlier run's\n"))
            .map_err(|error| {
                format!(
                    "could not leave a file in {} before the consumer ran: {error}",
                    directory.display()
                )
            })?;
    }
    let said = run()?;
    let kept: Vec<String> = directories
        .iter()
        .map(|directory| directory.join(LEFT_BEFORE))
        .filter(|left| left.exists())
        .map(|left| left.display().to_string())
        .collect();
    if kept.is_empty() {
        Ok(said)
    } else {
        Err(format!(
            "the example consumer kept {}, left there before it ran: it reads back what it \
             wrote from a directory it did not empty, so a file the package stopped carrying \
             would still be found there",
            kept.join(" and ")
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::{CORPUS_DIRECTORY, CORPUS_FILE, corpus_is_as_recorded};

    /// The record `sha256sum` writes for `corpus`.
    fn record(corpus: &[u8]) -> String {
        format!(
            "{}  {CORPUS_FILE}\n",
            noctua_design_spec::sha256::hex(corpus)
        )
    }

    /// Only a whole run of the gate that passed sweeps the build directory:
    /// not a part of it — `--spec-only` — which would write down a part of
    /// its builds and remove the rest, and not one that failed, which would
    /// remove what a fix builds again. And a sweep that refuses fails the run
    /// that passed.
    #[test]
    fn only_a_whole_gate_that_passed_sweeps() {
        let failed = ["tests".to_owned()];
        let cases: [(&[String], bool, bool); 4] = [
            (&[], false, true),
            (&[], true, false),
            (&failed, false, false),
            (&failed, true, false),
        ];
        for (failures, part, sweeps) in cases {
            let mut swept = false;
            let verdict = super::verdict(failures, part, || {
                swept = true;
                Ok(())
            });
            assert_eq!(
                (swept, verdict.is_ok()),
                (sweeps, failures.is_empty()),
                "a run that found {failures:?}, of a part of the gate: {part}"
            );
        }
        let refused = super::verdict(&[], false, || Err("a refusal".to_owned()));
        assert!(
            refused.is_err_and(|why| why.contains("a refusal")),
            "a sweep that refused passed the run"
        );
    }

    /// The flag that leaves the workspace's gates out of a run is the one
    /// that keeps the sweep from it: a part of the gate — `--spec-only` —
    /// runs the specification's gates alone and sweeps nothing, whatever they
    /// found, where it would otherwise write down only its own builds and
    /// remove the rest; a whole run runs both and sweeps where both passed;
    /// and gates that could not read what they check stop the run there.
    #[test]
    fn a_part_of_the_gate_runs_that_part_and_sweeps_nothing() {
        // A whole run or a part, the stage that fails ("unread": the
        // specification's could not read what it checks), the stages that
        // ran, and whether the run passed.
        let cases: [(bool, Option<&str>, &[&str], bool); 8] = [
            (false, None, &["specification", "workspace", "sweep"], true),
            (
                false,
                Some("specification"),
                &["specification", "workspace"],
                false,
            ),
            (
                false,
                Some("workspace"),
                &["specification", "workspace"],
                false,
            ),
            (false, Some("unread"), &["specification"], false),
            (true, None, &["specification"], true),
            (true, Some("specification"), &["specification"], false),
            (true, Some("workspace"), &["specification"], true),
            (true, Some("unread"), &["specification"], false),
        ];
        for (part, failing, expected, passes) in cases {
            let ran = std::cell::RefCell::new(Vec::new());
            let stage = |name: &'static str| {
                ran.borrow_mut().push(name);
                if failing == Some(name) {
                    vec![format!("{name} failed")]
                } else {
                    Vec::new()
                }
            };
            let verdict = super::gate(
                part,
                || {
                    let found = stage("specification");
                    if failing == Some("unread") {
                        Err("the spec could not be read".to_owned())
                    } else {
                        Ok(found)
                    }
                },
                |failures| failures.extend(stage("workspace")),
                || {
                    ran.borrow_mut().push("sweep");
                    Ok(())
                },
            );
            assert_eq!(
                (ran.take().as_slice(), verdict.is_ok()),
                (expected, passes),
                "a run of a part of the gate: {part}, where {failing:?} fails"
            );
        }
    }

    /// The consumer is held to empty each directory it writes before it
    /// writes it: a run that does passes, one that writes over what is there
    /// fails, naming what survived, and one that failed fails as it did.
    #[test]
    fn the_consumer_is_held_to_empty_what_it_writes_first() {
        let scratch = noctua_design_scratch::Scratch::new("check-consumer-writes");
        let writes = [
            scratch.path().join("static"),
            scratch.path().join("assets/fonts"),
        ];
        let written = |emptied: bool| {
            for directory in &writes {
                if emptied {
                    std::fs::remove_dir_all(directory).expect("a writable scratch");
                }
                std::fs::create_dir_all(directory).expect("a writable scratch");
                std::fs::write(directory.join("base.html"), "this run's").expect("written");
            }
            Ok("it ran".to_owned())
        };

        assert_eq!(
            super::emptied_first(&writes, || written(true)),
            Ok("it ran".to_owned()),
            "a consumer that empties what it writes was refused"
        );
        let kept = super::emptied_first(&writes, || written(false));
        assert!(
            kept.as_ref().is_err_and(|why| {
                writes.iter().all(|directory| {
                    why.contains(&directory.join(super::LEFT_BEFORE).display().to_string())
                })
            }),
            "a consumer that wrote over what an earlier run left passed: {kept:?}"
        );
        assert_eq!(
            super::emptied_first(&writes, || Err("the example consumer failed".to_owned())),
            Err("the example consumer failed".to_owned())
        );
    }

    /// The step runs the consumer under that hold, with a file left in each
    /// directory [`super::CONSUMER_WRITES`] names: a consumer that empties
    /// each before it writes it passes, with the last line it said, and one
    /// that writes over what is there fails, naming each file that survived.
    /// Each is a crate of its own, built and run by the step as it builds
    /// and runs the real one. A step that left no file first, or ran the
    /// consumer outside the hold, would pass the second.
    #[test]
    fn the_consumer_step_runs_the_consumer_under_that_hold() {
        let scratch = noctua_design_scratch::Scratch::new("check-consumer-step");
        let target = scratch.path().join("target");
        let a_consumer = |name: &str, emptied: bool| {
            let directory = scratch.path().join(name);
            let empties = if emptied {
                "let _ = std::fs::remove_dir_all(&out);\n        "
            } else {
                ""
            };
            let main = format!(
                "//! A consumer.\n\n\
                 fn main() {{\n    \
                     for written in {writes:?} {{\n        \
                         let out = std::path::Path::new(env!(\"CARGO_MANIFEST_DIR\")).join(written);\n        \
                         {empties}std::fs::create_dir_all(&out).expect(\"made\");\n        \
                         std::fs::write(out.join(\"base.html\"), \"this run's\").expect(\"written\");\n    \
                     }}\n    \
                     println!(\"an earlier line\\nthe consumer ran\\n\");\n\
                 }}\n",
                writes = super::CONSUMER_WRITES,
            );
            std::fs::create_dir_all(directory.join("src")).expect("a writable scratch");
            std::fs::write(
                directory.join("Cargo.toml"),
                format!(
                    "[workspace]\n\n[package]\nname = \"{name}\"\nversion = \"0.0.0\"\n\
                     edition = \"2024\"\n"
                ),
            )
            .expect("a writable scratch");
            std::fs::write(directory.join("src/main.rs"), main).expect("a writable scratch");
            directory
        };

        let empties = a_consumer("empties", true);
        assert_eq!(
            super::consumer(&empties, &target),
            Ok("the consumer ran".to_owned()),
            "a consumer that empties what it writes was refused"
        );
        let writes_over = a_consumer("writes-over", false);
        let kept = super::consumer(&writes_over, &target);
        assert!(
            kept.as_ref().is_err_and(|why| {
                super::CONSUMER_WRITES.iter().all(|written| {
                    why.contains(
                        &writes_over
                            .join(written)
                            .join(super::LEFT_BEFORE)
                            .display()
                            .to_string(),
                    )
                })
            }),
            "the step passed a consumer that wrote over what an earlier run left: {kept:?}"
        );
    }

    #[test]
    fn the_corpus_is_held_to_the_checksum_recorded_for_it() {
        let corpus = b"match\tab\tlab Ab\t4-5\n";
        let list = record(corpus);
        assert_eq!(
            corpus_is_as_recorded(Some(&list), Some(corpus)),
            Ok(noctua_design_spec::sha256::hex(corpus))
        );
        // One row edited, the record left as it was: the drift the gate is for.
        let edited = b"match\tab\tlab Ab\t1-2\n";
        let problem = corpus_is_as_recorded(Some(&list), Some(edited)).unwrap_err();
        assert!(problem.contains("has checksum"), "{problem}");
        assert!(
            problem.contains(&noctua_design_spec::sha256::hex(edited)),
            "{problem}"
        );
    }

    #[test]
    fn a_record_that_does_not_name_the_corpus_alone_is_refused() {
        let corpus = b"fold\ta\ta\n";
        let good = record(corpus);
        for (list, why) in [
            (String::new(), "does not record"),
            (
                good.replace(CORPUS_FILE, "another.tsv"),
                "not the one record",
            ),
            (format!("{good}{good}"), "not the one record"),
            (good.replace("  ", " "), "not the one record"),
        ] {
            let problem = corpus_is_as_recorded(Some(&list), Some(corpus)).unwrap_err();
            assert!(problem.contains(why), "{list:?}: {problem}");
        }
        for (list, found, why) in [
            (None, Some(&corpus[..]), "SHA256SUMS is missing"),
            (Some(good.as_str()), None, "fuzzy-corpus.tsv is missing"),
        ] {
            let problem = corpus_is_as_recorded(list, found).unwrap_err();
            assert!(problem.contains(why), "{problem}");
        }
    }

    #[test]
    fn the_vendored_corpus_is_the_one_recorded_beside_it() {
        // The gate's own two files, so `cargo test` alone says what `check` says.
        let directory = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join(CORPUS_DIRECTORY);
        let list = std::fs::read_to_string(directory.join("SHA256SUMS")).ok();
        let corpus = std::fs::read(directory.join(CORPUS_FILE)).ok();
        let held = corpus_is_as_recorded(list.as_deref(), corpus.as_deref());
        assert!(held.is_ok(), "{held:?}");
    }

    /// The function a line of Rust begins, where it begins one.
    fn function_begun(line: &str) -> Option<&str> {
        let mut rest = line.trim_start();
        for qualifier in [
            "pub(crate) ",
            "pub(super) ",
            "pub ",
            "const ",
            "async ",
            "unsafe ",
        ] {
            rest = rest.strip_prefix(qualifier).unwrap_or(rest);
        }
        rest.strip_prefix("fn ")?.split(['(', '<']).next()
    }

    /// Every cargo this tool starts goes through the door, which notes it for
    /// the sweep. Outside the tests, no source of this tool names cargo's
    /// program, or the variable cargo sets to it, but `unnoted`; and nothing
    /// calls `unnoted` but the door and the census, which asks again what the
    /// door noted. A step that started its cargo any other way would build
    /// what no record names, and the sweep after every passing check would
    /// remove it.
    #[test]
    fn every_cargo_this_tool_starts_goes_through_the_door() {
        // Each spelling, and the functions it may stand in, by file.
        let by_name: &[(&str, &str)] = &[("check.rs", "unnoted")];
        let rules: [(&str, &[(&str, &str)]); 3] = [
            (
                "unnoted",
                &[
                    ("check.rs", "unnoted"),
                    ("check.rs", "cargo_command"),
                    ("sweep.rs", "census"),
                    ("sweep.rs", "where_asked"),
                ],
            ),
            ("\"cargo\"", by_name),
            ("\"CARGO\"", by_name),
        ];
        let mut waiting = vec![std::path::PathBuf::from(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/src"
        ))];
        let mut read = 0_usize;
        let mut past = Vec::new();
        while let Some(next) = waiting.pop() {
            if next.is_dir() {
                waiting.extend(
                    std::fs::read_dir(&next)
                        .expect("the tool's sources")
                        .map(|entry| entry.expect("listed").path()),
                );
                continue;
            }
            if next.extension().is_none_or(|kind| kind != "rs") {
                continue;
            }
            let file = next
                .file_name()
                .and_then(std::ffi::OsStr::to_str)
                .expect("a source's name");
            let text = std::fs::read_to_string(&next).expect("a source");
            let code = text
                .split("\n#[cfg(test)]\nmod tests {")
                .next()
                .unwrap_or_default();
            let mut within = "";
            for (number, line) in code.lines().enumerate() {
                if line.trim_start().starts_with("//") {
                    continue;
                }
                if let Some(named) = function_begun(line) {
                    within = named;
                }
                for (spelled, allowed) in rules {
                    if line.contains(spelled) && !allowed.contains(&(file, within)) {
                        past.push(format!("{file}:{}: `{spelled}` in `{within}`", number + 1));
                    }
                }
            }
            read += 1;
        }
        assert!(read >= 10, "{read} source(s) read, which is not this tool");
        assert!(
            past.is_empty(),
            "a cargo started past the door builds what the sweep removes after every pass:\n{}",
            past.join("\n")
        );
    }

    /// Every directory a test in this repository writes in is a scratch of
    /// `crates/noctua-design-scratch`: no Rust source but that crate's names
    /// the system's temporary directory or cargo's own for tests. A directory
    /// made there any other way stays behind for every run that fails or is
    /// stopped, and one named by its process's id is never found again.
    #[test]
    fn every_directory_a_test_writes_in_is_a_scratch() {
        let root = std::path::Path::new(concat!(env!("CARGO_MANIFEST_DIR"), "/.."));
        let door = root.join("crates/noctua-design-scratch/src/lib.rs");
        // Spelled in two halves, so this test does not name them itself.
        let spellings = [concat!("temp", "_dir("), concat!("CARGO_TARGET", "_TMPDIR")];
        let mut waiting = vec![root.to_path_buf()];
        let mut read = 0_usize;
        let mut past = Vec::new();
        while let Some(next) = waiting.pop() {
            let name = next
                .file_name()
                .and_then(std::ffi::OsStr::to_str)
                .unwrap_or_default();
            if next.is_dir() {
                if !(name.starts_with('.') || name == "target" || name == "node_modules") {
                    waiting.extend(
                        std::fs::read_dir(&next)
                            .expect("the repository")
                            .map(|entry| entry.expect("listed").path()),
                    );
                }
                continue;
            }
            if next.extension().is_none_or(|kind| kind != "rs") || next == door {
                continue;
            }
            let text = std::fs::read_to_string(&next).expect("a source");
            for (number, line) in text.lines().enumerate() {
                for spelled in spellings {
                    if line.contains(spelled) {
                        past.push(format!(
                            "{}:{}: `{spelled}`",
                            next.strip_prefix(root).unwrap_or(&next).display(),
                            number + 1
                        ));
                    }
                }
            }
            read += 1;
        }
        assert!(
            read >= 50,
            "{read} source(s) read, which is not this repository"
        );
        assert!(
            past.is_empty(),
            "a directory made past `noctua_design_scratch::Scratch` outlives every run that fails \
             or is stopped:\n{}",
            past.join("\n")
        );
    }

    /// The command `examples/README.md` gives for the Rust consumer builds it
    /// where `check` does: in [`super::CONSUMER_BUILDS_IN`] in the target
    /// directory, wherever `CARGO_TARGET_DIR` puts that. A build anywhere else
    /// is in no directory a record names, and nothing would ever sweep it.
    #[cfg(unix)]
    #[test]
    fn the_readme_builds_the_consumer_where_the_gate_does() {
        let readme = std::fs::read_to_string(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../examples/README.md"
        ))
        .expect("the examples' README");
        let command = readme
            .lines()
            .find(|line| line.starts_with("cargo run --manifest-path examples/consumer-rust/"))
            .expect("the README gives the command that runs the Rust consumer");
        // A shell reads the command as a reader's does, and says what follows
        // `--target-dir` in it.
        let script = format!(
            "set -- {command}\n\
             while [ \"$#\" -gt 1 ] && [ \"$1\" != --target-dir ]; do shift; done\n\
             printf '%s' \"$2\""
        );
        let elsewhere = std::path::Path::new("/a target directory elsewhere");
        for (moved, expected) in [
            (Some(elsewhere), elsewhere.join(super::CONSUMER_BUILDS_IN)),
            (
                None,
                std::path::Path::new("target").join(super::CONSUMER_BUILDS_IN),
            ),
        ] {
            let mut shell = std::process::Command::new("sh");
            shell.arg("-c").arg(&script).env_remove("CARGO_TARGET_DIR");
            if let Some(moved) = moved {
                shell.env("CARGO_TARGET_DIR", moved);
            }
            let output = shell.output().expect("sh runs");
            assert!(output.status.success(), "sh could not read `{command}`");
            assert_eq!(
                std::path::Path::new(&*String::from_utf8_lossy(&output.stdout)),
                expected,
                "with CARGO_TARGET_DIR at {moved:?}, `{command}` builds the consumer where `check` \
                 does not, and nothing sweeps it"
            );
        }
    }
}
