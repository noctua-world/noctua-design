# noctua-design — Agent Guidelines

> ## Everything you write to disk is in English.
>
> Code, comments, identifiers, documentation, CLI help, error messages, test names, commit
> messages, the docs site — all of it, always, **whatever language the developer writes to you
> in.** You may *reply* in that language; you may not *produce artifacts* in it.
>
> **UI strings are the one exception.** They are i18n resources and exist in **both** English and
> Brazilian Portuguese, in `spec/i18n/en.toml` and `spec/i18n/pt-BR.toml`. The keys and the code
> around them are English; the values exist in both, and a key missing from either locale fails
> the build (`NOCTUA.md §9.6`).

This file is the operating manual for working inside `noctua-design`: the guard, the map, the
commands, the invariants, and the rules every component, stylesheet and page of the
documentation site obeys, with the traps behind them. Every agent working here reads it at the
start of the session, with `NOCTUA.md` §0–§5 and the sections its §0.2 names for this repository
(§7, §8, §9, §19). `NOCTUA.md §9` states what the rest of the project relies on; this file holds
how it is carried out here.

## Before anything else: are you in the right place?

This repository lives inside **`noctua-workspace`**, and agents must be started at
the workspace root — not here. From inside this repository the other repositories
are invisible, so an agent cannot read the shared color contract, edit a
design-system component, or consult the master technical reference.

Run this **once, at the start of the session, before any other work.** Do not
re-run it per task.

```sh
d=$PWD; found=
while :; do
  [ -f "$d/.noctua-workspace" ] && { found=$d; break; }
  [ "$d" = / ] && break
  d=$(dirname "$d")
done
if [ -z "$found" ]; then
  echo "NOCTUA_WS=outside"
elif [ "$found" = "$PWD" ]; then
  echo "NOCTUA_WS=root"
else
  case $PWD in
    "$found"/repos/*) echo "NOCTUA_WS=inside-repo:$found" ;;
    *)                echo "NOCTUA_WS=inside-workspace:$found" ;;
  esac
fi
```

- **`root`** → proceed silently. Print nothing.
- **`inside-repo:…`** → print **ALARM A** below verbatim, stop, and ask whether to
  continue or abort. Touch nothing until answered.
- **`outside`** → print **ALARM B** below verbatim, and stop the same way.
- **`inside-workspace:…`** → not an alarm. Print the one-line correction, then
  continue, resolving paths against the workspace root.

**ALARM A — wrong starting directory:**

```
🚨🚨🚨 STOP — WRONG DIRECTORY 🚨🚨🚨

⛔ THIS AGENT WAS NOT STARTED FROM THE NOCTUA WORKSPACE. ⛔

YOU ARE INSIDE A SINGLE REPOSITORY. FROM HERE I CANNOT SEE THE OTHER
NOCTUA REPOSITORIES, SO I WILL NOT BE ABLE TO READ THE SHARED COLOR
TOKENS, EDIT A DESIGN-SYSTEM COMPONENT, OR CHECK THE MASTER TECHNICAL
REFERENCE. I WILL GUESS, AND MY GUESSES WILL BE WRONG. 🙈

✅ WHAT TO DO: STOP WHAT YOU ARE DOING, CLOSE THIS AGENT, AND REOPEN IT AT:

    THE WORKSPACE ROOT — THE DIRECTORY HOLDING `.noctua-workspace`,
    WHICH THE PROBE ABOVE JUST FOUND AND NAMED

❓ DO YOU WANT ME TO CONTINUE ANYWAY, OR ABORT THE CURRENT WORK?
   I WILL NOT TOUCH ANYTHING UNTIL YOU ANSWER. 🛑
```

**ALARM B — repository outside the workspace:**

```
🚨🚨🚨 STOP — REPOSITORY IN THE WRONG PLACE 🚨🚨🚨

⛔ THIS REPOSITORY IS NOT INSIDE THE NOCTUA WORKSPACE. ⛔

I SEARCHED EVERY PARENT DIRECTORY AND FOUND NO `.noctua-workspace`
MARKER. THIS CLONE IS SOMEWHERE IT SHOULD NOT BE, SO NOTHING SHARED —
COLOR TOKENS, THE DESIGN SYSTEM, THE MASTER TECHNICAL REFERENCE — IS
REACHABLE FROM HERE. 🙈

✅ WHAT TO DO: STOP, AND RE-CLONE THIS REPOSITORY INSIDE:

    THE `repos/` DIRECTORY OF YOUR NOCTUA WORKSPACE — THE ONE
    DIRECTORY THAT HOLDS THE `.noctua-workspace` MARKER

   THEN REOPEN THE AGENT AT THE WORKSPACE ROOT, NOT INSIDE THE REPOSITORY.

❓ DO YOU WANT ME TO CONTINUE ANYWAY, OR ABORT THE CURRENT WORK?
   I WILL NOT TOUCH ANYTHING UNTIL YOU ANSWER. 🛑
```

**The correction (not an alarm):**

```
⚠️ Started in a workspace subdirectory, not at the workspace root.
   Working from <path> instead. Everything is reachable, so continuing.
```

These texts are authored once, in `NOCTUA.md §3.6`, and copied here verbatim
**because the case they fire in is the one where `NOCTUA.md` is unreachable**. If
one changes, change it there and propagate.

## Local notes

An **`AGENTS.local.md`** may exist beside this file: the developer's private, machine-specific
notes. **Look for one.** It is gitignored and never committed (`NOCTUA.md §3.4`).

## What this is

**The shared design system**: tokens and components, shipped as **two packages that stay
behaviourally identical** — a Dioxus crate (`crates/noctua-design`) and a React package
(`packages/react`) — plus a documentation site, which is the repository's primary artifact.

- **It is the only place a Noctua component lives.** `noctua-central` never writes a one-off
  component: one that is missing or inadequate is fixed here, properly, complete under
  `NOCTUA.md §9.12`, and every consumer gets the fix (`NOCTUA.md §9.2`).
- **The Dioxus package must never regress**, because every Noctua Central app is Dioxus. The React
  package exists for consumers outside Noctua, and must never diverge.
- **It never defines a colour.** Not a hex, not an `oklch()`, not "just this one shade". Colours
  come from `noctua-colors`, vendored into `packages/tokens/vendor/`, and a missing colour is a
  one-line change *there*, discussed first (`NOCTUA.md §8.8`). A source gate enforces this.

Where the project stands is `NOCTUA-PLAN.md`; it is not restated here. The documentation site's
own scope, build and gaps are in `docs-site/README.md` — read it before adding a page.

## Repository map

```
spec/                     the only files a developer edits
  tokens.toml             every non-colour token (Leg 1 of the parity mechanism)
  theme.toml              the theme model: every setting, and whether it scopes
  fonts.toml              the font layer (NOCTUA.md §7.4)
  syntax.toml, grammars/  the code blocks' syntax themes and grammars
  icons.toml              the icon sources, and the icons with an opinion
  i18n/                   every UI message, in en.toml and pt-BR.toml
  lineage/cases.toml      the blessed layouts both Lineage engines answer to
  components/             <name>.toml, the contract (Leg 2), and <name>.cases.toml, the
                          cases both implementations are driven through (Leg 3)
crates/
  noctua-design/          the Dioxus package. src/theme.rs is GENERATED
  noctua-design-styles/   the component rules. HAND-WRITTEN CSS; sources() is the cascade
  noctua-design-runtime/  the behaviour this system ships. HAND-WRITTEN JS
  noctua-design-lineage/  the Lineage engine: layout.rs, and layout.js beside it, the same
                          algorithm again. HAND-WRITTEN
  noctua-design-emit/     the emitters. HAND-WRITTEN
  noctua-design-spec/     the contract reader and the prose register
  noctua-design-scratch/  the directory every test writes in, taken away however it ends
  noctua-design-dist/     dist/ COPIED, so crates.io can carry it. GENERATED
  noctua-design-fonts/    the faces that ship whole, COPIED from assets/fonts/, and
  noctua-design-fonts-*/  one crate for each sliced family. GENERATED
  noctua-design-{tokens,theme,i18n,icons,grammars}/   GENERATED, COMMITTED
packages/
  react/                  the React package. src/theme.js is GENERATED
  tokens/                 GENERATED JavaScript and type declarations, COMMITTED
    icons/<name>.js       one module per icon, so one icon costs one
    vendor/               the colour tokens, vendored from noctua-colors
  dist/                   dist/ COPIED again, so npm can carry it. GENERATED
  fonts/                  every face, COPIED again, so npm can carry them. GENERATED
dist/                     GENERATED, COMMITTED: the CSS layers, components.css, every shipped
                          behaviour module, the manifests, and tokens/css/ — the colour sheets
                          base.html links, without which a consumer's page has no palette
docs-site/                the documentation site. src/ and assets/ are written; dist/ is build
                          output and gitignored. Read its README.md
tests/browser/            the browser suite (Playwright): geometry, paint, focus, accessibility
tests/conformance/        the shared case runner (Leg 3)
examples/                 two consumers that live outside the workspace
assets/fonts/             subset by hand from noctua-fonts, with ATTRIBUTION.md and the licences
assets/icons/<source>/    vendored drawings, the upstream licence, SHA256SUMS
assets/vendor/            three.js, the owl model and the fuzzy core's corpus, each with
                          ATTRIBUTION.md
xtask/                    the verbs
.TEMP/                    staging area. Copy OUT of it; never modify it
```

**Generated directories are committed**, as `noctua-colors` commits `system/`, so every consumer
works with no build step; `cargo xtask check` fails if one drifts from `spec/`.

**`build` writes changed files and never deletes stale ones.** Removing a component means deleting
its generated `.rs`, `.js` and `.d.ts` by hand as well as its `spec/components/<name>.toml`: the
drift check has nothing to say about a file nothing produces any more.

## Commands

```bash
cargo xtask build     # compile spec/ into tokens, icons, props types and dist/
cargo xtask build --sweep   # the build directory, kept to what this tool's builds use
cargo xtask check     # THE gate: spec, source gates, drift, fmt, clippy, tests, independence,
                      #   references, payload. ui::heading in xtask/src/check.rs is the live list
cargo xtask check --merge-message -   # …or judge only a pull request's title and body (Publishing)
cargo xtask dev       # build, serve on :8080, rebuild on any change under spec/ or docs-site/
cargo xtask docs      # pre-render the site into docs-site/dist/, one build per locale
cargo xtask docs --verify   # …and run the browser suite against it
cargo xtask release   # prepare a version
```

**One verb per intent, and the surface does not grow**: new capability goes behind an existing
verb or it does not ship. `cargo xtask check` is exactly what CI runs — the same command, not a
reimplementation in YAML, which is how the two would drift apart — and `cargo xtask docs --verify`
is exactly what its `browser` job runs, on Linux, split into parts by `NOCTUA_SHARD`. `just <verb>`
is a one-word alias for each, and never the only path.

**A passing `cargo xtask check` sweeps the build directory** (`xtask/src/sweep.rs`). Cargo removes
nothing it built: a change to a feature, a profile, a dependency's version or the compiler gives a
unit a directory of its own beside the one it had, and an incremental session is kept per unit
beside it, so a build directory grows without bound (the measurement is in the module's header).
Every cargo this tool starts goes through one door (`check::cargo_command`), which notes it; after
the verdict each one that builds is asked again, in its own directory and build directory, with
`--message-format=json` and nothing else changed, every unit cargo reports is placed in the
directory it is — an uplifted binary or example by the unit whose output it is a link or a copy
of — a link by the length and the time it shares with that output, which an earlier version's output
of the same bytes, compiled at another time, does not share, and a copy by its bytes; the files of
one report in the one unit they are all of, and both units where no file of the report tells them
apart — and what nothing places is a refusal rather than a guess. Cargo's two directories are read
apart, as `cargo metadata` names them for each cargo: its units are in the build directory, which
`build.build-dir` moves, and what it uplifts is in the target directory. What the gate's builds use
is written down in the workspace's build directory, filed by verb and by workspace so two checkouts
sharing one keep each other's units, with this tool's own build as the `xtask` alias runs it (a test
fails where the two differ), and what `docs` builds apart, so the site's binary `check` does not run
survives it — without this tool's build, which `dev` would otherwise compile inside every rebuild of
the site. Then every profile of the build directories those builds used — a build directory's own,
and a target's under it — each under cargo's own locks, loses every unit no record of this compiler
names, every unit whose fingerprint names another compiler, every incremental directory of no unit
kept or left, and the layout cargo wrote before units had directories of their own; and a record of
a checkout no longer there keeps nothing and goes, while one that names no checkout — another tool's
sharing the directory — keeps what it names. **A unit started since this checkout's gate last wrote
its record is left for the next sweep** (or since the run began, where that is earlier): cargo holds
none of those locks while it runs what it built, and a test run beside the sweep — this checkout's,
or another checkout's gate sharing the directory — may be about to run it; an earlier cargo's
layout is left whole where it started a unit of it since, as it keeps every unit's files in the
same few directories. The sweep opens those locks for writing, as cargo does; where cargo takes
none — a file system that keeps no locks, and on Linux an NFS mount, where it tries none — the
sweep goes on without them as one more cargo there would. **That is all such a run
is kept**: cargo writes nothing for a unit it finds fresh, so a unit started before that line which
the run reuses and no record names — a hand-run `cargo test` of a shape the gate does not ask,
another checkout's gate that has not passed since it built — goes from under it, and the run fails
with cargo's `could not execute process` until it is run again. A file saved while a run ran that
does not build yet makes a cargo the census asks again refuse: then the verb that passed says so,
writes nothing down, removes nothing, and still passes. `--spec-only` writes nothing down and sweeps
nothing. `cargo xtask build --sweep` is the sweep alone, drawing the gate's line and so refusing
where no `check` has written its record, and keeping what the last records name and what this tool's
own build uses now, which no record names once a version, a dependency or a profile has moved it. A
build this tool did not make in a directory it sweeps — an editor's `cargo check` sharing it, a
hand-run `cargo build`, another project's sharing a `CARGO_TARGET_DIR` and writing no record — is
removed by the first sweep after a gate that passed since it was built, so such a tool is given a
build directory of its own: its own target directory — anywhere, inside the target directory too
(rust-analyzer's `cargo.targetDir = true`), which the sweep never enters — and, where
`build.build-dir` is set, which moves the build directory away from every target directory, its own
`build.build-dir` as well (`CARGO_BUILD_BUILD_DIR` in its environment). Every cargo a step adds goes
through the door, or the sweep removes its units and the next run builds them again; a test fails on
a cargo this tool starts any other way. `examples/consumer-rust` builds into `examples/` inside the
target directory, wherever `CARGO_TARGET_DIR` moves it, and the record names the build directory it
used, so the sweep reaches it. What a step reads of a build — the example the payload gate
measures — it takes where cargo reports it wrote it, never from a path under the default target
directory: a binary an earlier build left there is not this build's, and a test fails where the
read does not follow a target directory `CARGO_TARGET_DIR` or `build.target-dir` moves. **xtask's
`rust-version` is the cargo whose build directory the census reads**, 1.100, the first to give each
unit a directory of its own; under a lower floor an earlier cargo runs the whole gate and fails it
in a census that places nothing, and a test fails on that floor.

**The React example's bundle is one build's output, too.** esbuild names a shared chunk by a hash
of what is in it and never removes a file from the directory it writes, so the bundle's directory
used to keep every chunk every build had written, and the site shipped them all.
`pnpm --filter @noctua-world/docs-site run build:example` empties the directory before esbuild
writes it, and `cargo xtask docs` copies only the files the metafile esbuild writes beside them
(`--metafile`) names — a bundle that metafile does not account for is treated as absent, and the
implementation switch asks the same question, so it is offered exactly where the bundle is shipped.
`tests/browser/example-bundle.spec.js` holds the script to the first, and tests in
`docs-site/src/main.rs` hold the site build to the second and the switch to the copy's answer.
Every other directory a verb generates is bounded already: `docs-site/dist/` is removed before
each site build, Playwright empties `test-results/` before each run, and `examples/consumer-rust`
empties each directory it writes before it writes it (Publishing).

**Every directory a test writes in is a scratch of `crates/noctua-design-scratch`**: one path for
each name a test gives it, removed when its test ends — passed, failed or panicked — and what a run
stopped by a signal left removed by the next scratch of that name and by the first scratch of every
later process, each under the lock a running test's scratch holds, so neither removes one in use.
Its locks stay, empty, one for each name. A test fails on a `temp_dir()` or a `CARGO_TARGET_TMPDIR`
in any other Rust source. The browser suite's two scratches, in `bundle.spec.js` and
`example-bundle.spec.js`, are `mkdtemp` directories removed in a `finally`: a worker killed on a
timeout leaves its one behind, because Node has no lock to tell a running suite's from it.

**Retry a flaky browser spec by rerunning its part of `browser`, never the Linux `check` job.** The
site's deploy hangs off `check` and nothing else, and rerunning a job reruns its dependents: on
`main` that redeploys Pages, and a second rerun fails on a duplicate `github-pages` artifact.

**Two suites on one machine need two pairs of ports.** The suite serves the built site on
`NOCTUA_SITE_PORT` and the repository root, for `examples/consumer-web/`, on
`NOCTUA_CONSUMER_PORT`: 8731 and 8732 when unset, and `cargo xtask docs --verify` hands both to it
unchanged. Each server is reused when something already listens on its port, so a second
checkout's suite on the first one's pair runs against the first one's site and says nothing: give
every checkout that runs the suite beside another a pair of its own, such as
`NOCTUA_SITE_PORT=8761 NOCTUA_CONSUMER_PORT=8762 cargo xtask docs --verify`. A value that is not a
port, or one port for both, stops the run. `tests/servers.js` is the one place the ports are read,
and `tests/browser/servers.spec.js` fails on an origin or a server anywhere in the suite with its
port written out. Both servers listen on 127.0.0.1 alone (`--bind`), since `python3 -m http.server`
given no address serves the repository root, `.git` with it, on every interface while the suite
runs; the same spec starts each and fails where it answers past the loopback address.

> ⚠️ **`cargo xtask dev` runs the code it started with.** It is a long-running
> `target/debug/xtask`, so editing an emitter does not change the emitter it uses. It watches
> `crates/` and `xtask/src` and **stops rebuilding**, loudly, rather than rebuilding wrongly;
> restart it to pick up the change. If something "changes back on its own", an older binary
> without that guard is still running and reverting it: `pgrep -af "target/debug/xtask"`.

## Invariants

Breaking any of these is a defect, not a tradeoff. Each is enforced by a gate or a test, because
a convention nothing enforces is a convention that decays. Code cites them by number: keep the
numbers.

1. **No colour is defined here.** Every colour comes from a `--nc-*` token in the vendored
   `noctua-colors` output. A hex, an `oklch()` or a named colour in this repository's source fails
   `check`.
2. **No token literal.** No raw `px`, `rem` or `ms` in component source. Spacing, radii, type
   sizes, durations and easings come from the token layer, so a change to the scale reaches every
   component.
3. **No font family named directly.** Use `var(--noctua-font-*)`. A component that hardcodes
   `"Noto Sans"` cannot honour the interface-font setting and will not fall back correctly
   (`NOCTUA.md §7.4`).
4. **No arbitrary value.** `p-[13px]` is a token literal wearing a different hat.
5. **No colour token inside a custom property.** `--x: … var(--nc-…)` freezes to the palette of
   the element it is declared on, so anything reading it inside a `ThemeScope` paints the page's
   colours. Write the colour at the point of use.
6. **No colour read back out of the DOM.** `getComputedStyle(…).color` returns whatever the
   engine chose to serialise, so comparing two of those strings proves nothing about the pixels.
   Paint into a 1×1 canvas and read `getImageData`. Reading a *length* that way is fine.
7. **No translated sentence built from fragments.** Word order, gender and agreement differ
   between languages. One sentence is one key, with a `{placeholder}` where a value goes
   (`NOCTUA.md §9.9`, rule 1).
8. **Generated files are never hand-edited.** Change `spec/` and rebuild.
9. **The Rust side builds and tests with no Node installed.** `check` proves it rather than
   assuming it, so a Rust-only contributor never installs a JavaScript toolchain.
10. **Both implementations change together.** A component is four things — the contract, the
    Dioxus implementation, the React implementation and the shared cases — and editing one
    implementation alone is a compile error or a failing conformance case, by design
    (`NOCTUA.md §9.3`).
11. **No sentence reaches a reader untranslated.** The pseudo-locale brackets every message, and
    `every_sentence_on_every_page_is_translated` renders each page in `qps` and asserts every text
    run carries a bracket. Anything deliberately untranslated — a token name, a component name, a
    language's own name — is marked `.nd-identifier` and skipped: the page saying *this is a name,
    not a sentence*.
12. **Every component has worked examples.** `every_component_has_examples` fails the build for a
    component with none, and `the_examples_reach_every_prop` for a prop no example sets. A page
    that documents a component nobody has shown in use documents its prop table.
13. **A prop that does nothing is a defect, not a stub.** It is accepted, documented and dropped,
    and neither the compiler nor a review sees it. Check that a prop reaches the markup before
    shipping it, and check it *under the other props*: a value inert under another prop's default
    is the same defect one step further away.
14. **Every path and every name a document cites exists.** A stale reference is worse than a
    missing one: a missing one asks the reader to look, a stale one answers, wrongly.
    `xtask/src/references.rs` reads every backtick and every link target in this repository's
    documents and comments; a path must resolve, and a name with two underscores must be
    something the code declares. **A rename is not finished until this passes.**

**The escape hatch.** Every gate honours `// allow-literal: <reason>` on the same line, with a real
reason, so an exception lands in front of a reviewer instead of quietly disabling a gate. A marker
on the line above does not count, because `rustfmt` is free to move a comment away from the
literal it excuses. Where a file needs several, keep them in **one block per file, at the top**,
so the exceptions are read once rather than met scattered: `ColorPicker`'s hue track and
saturation field display the whole of sRGB so a reader can point at part of it, declare no
palette colour, and are the worked case (see "Component rules").

## Design rules that are not preferences

`NOCTUA.md §9.7` and §9.8 bind every component and every page; read them. What they come to here:

- **Very clean**: simple, objective, nothing decorative.
- **Mobile friendly from the first commit, and every window size**, down to a very small one: a
  component adapts rather than overflowing.
- **Text and components sit directly on the background. No cards**, and no shadow anywhere.
  `--nc-color-surface-raised` is for the rare case that genuinely needs separation, and reaching
  for it is a decision to justify.
- **Generous spacing, one scale.** Siblings share spacing, padding, radius and **height** — a row
  of controls that disagrees on any of the four reads as broken. Height is the one that goes
  unnoticed, because nothing declares it (see "The platform's silent failures").
- **Large default title and body sizes, and a narrow default measure** whatever the screen:
  `--noctua-measure` caps prose in `ch`. The page may be wide; the *line* may not.
- **No layout shift, no flickering.**
- **Every input and every seat.** Keyboard, pointer, touch and touchpad all work, and every
  interactive state is styled through the native pseudo-class **and** the seat attribute beside
  it, so a second seat's hover or focus can be shown. "Every state rule has its seat twin", under
  "Styling", is how.

## Where the area-specific traps live

A trap that binds one area is in the header of the module that owns it, so it loads when you open
the file rather than every session. **Read the header of the file you are about to change.** Each
of these carries measured rules, not description:

| If you are touching | Read the header of |
|---|---|
| a contract, a prop, either generated body | `crates/noctua-design-emit/src/props.rs`, `controls.rs` |
| a component that hosts an `AILabel`, or the mark itself | `crates/noctua-design-emit/src/controls.rs` (`graft`), `crates/noctua-design-spec/src/component.rs` (`AI_PROPS`) |
| a variant grid or a specimen | `crates/noctua-design-emit/src/specimens.rs` |
| an icon, a source, the payload rules | `crates/noctua-design-emit/src/icons.rs` |
| a glyph's size, or its box and its lines' weight at a WebKit zoom a page says | `crates/noctua-design-styles/src/icon-glyph.css` |
| a `tone` | `crates/noctua-design-emit/src/tones.rs` |
| glass, the backdrop, any appearance setting | `crates/noctua-design-emit/src/appearance.rs` |
| the Tailwind bridge, or the name of a utility | `crates/noctua-design-emit/src/tailwind.rs` |
| a font face or the preload set | `crates/noctua-design-emit/src/fonts.rs` |
| which package carries a face, or a face's licence | `crates/noctua-design-emit/src/faces.rs` |
| which page a component is on, a title, the search index | `crates/noctua-design-emit/src/docs.rs` |
| shipped behaviour — which file does what | `crates/noctua-design-runtime/src/lib.rs` |
| an enhanced form control, or anything locale-shaped | `crates/noctua-design-runtime/src/inputs.js` |
| a table | `crates/noctua-design-runtime/src/table.js` |
| a menu | `crates/noctua-design-runtime/src/menu.js` |
| a switch, a segmented choice — anything that answers a click by choosing | `crates/noctua-design-runtime/src/choice.js` |
| a second seat's hover, focus, press or drag | `crates/noctua-design-runtime/src/seats.js` |
| a `title` a control carries, and the page that asks for none | `crates/noctua-design-runtime/src/titles.js` |
| how a list filtered by typing matches, ranks or marks | `crates/noctua-design-runtime/src/search-match.js`, and "The fuzzy matcher" below |
| a list walked by the keyboard, its active option, or the control that drives one | `crates/noctua-design-runtime/src/option-list.js` |
| the prompt, its block cursor, or anything drawn over a text control | `crates/noctua-design-runtime/src/prompt.js` |
| a drawer: what a collapsed one owes the keyboard, and what Escape says | `crates/noctua-design-runtime/src/drawer.js` |
| a split: the line between two panes, its keys and its drag | `crates/noctua-design-runtime/src/split.js` |
| a control that records a shortcut: the keys it takes, the order a chord is written in, a key's label | `crates/noctua-design-runtime/src/key-capture.js` |
| a log: the end it follows, and what stops it | `crates/noctua-design-runtime/src/log.js` |
| a footer line: when it is cut, and what measures it again | `crates/noctua-design-runtime/src/footer-line.js` |
| a scroller's bars: the drawn bar a page or a box asks for, and the one that hides itself | `crates/noctua-design-emit/src/appearance.rs` (`drawn`, `auto_hide`), `crates/noctua-design-runtime/src/scrollbars.js` |
| a message's countdown: the deadline it draws to, how it is frozen, and when the time left is said | `crates/noctua-design-runtime/src/message-bar.js` |
| a dialog that asks for an answer: where the focus starts, what Escape answers, and `shown` | `crates/noctua-design-runtime/src/dialog.js` |
| a flow of tasks: what it says, and where the focus goes when its task changes | `crates/noctua-design-runtime/src/task-flow.js` |
| what both implementations must *do* | `spec/components/<name>.cases.toml`, and `crates/noctua-design-spec/src/conformance.rs` for the vocabulary a step may use |
| `Lineage`, or anything in three dimensions | `crates/noctua-design-lineage/src/lib.rs` |
| reader-facing prose, or the Portuguese | `crates/noctua-design-spec/src/prose.rs` |
| a source gate | `xtask/src/gates.rs` |
| a path or a name cited in prose | `xtask/src/references.rs` |
| a cargo a step starts, or what the build directory keeps | `xtask/src/sweep.rs` |
| a frame, a scope, the rail, a fold | `docs-site/assets/shell.js` |
| the router, or any enhancer that must release | `docs-site/assets/navigate.js` |
| a component's own rules | `crates/noctua-design-styles/src/` — one file per family, and `sources()` is the cascade |
| the shell's layout, paint order, or a radius | `docs-site/assets/shell.css` |
| the page shape or the URL scheme | `docs-site/src/pages.rs` |
| the site's scope, build, or its open gaps | `docs-site/README.md` |
| a browser test that asks something of every page | `tests/browser/pages.js` (`walker`) |

## How a component is built

A component is four things that change together — its contract, the Dioxus implementation, the
React implementation and its cases — and this section is how the four are kept one
(`NOCTUA.md §9.3`).

**The contract** is `spec/components/<name>.toml`, the only place a prop is declared. Three of the
four parts are generated from it, so a prop that one implementation has and the other lacks
cannot be expressed. It declares the element and the root class, every prop with its type, values,
default, attribute and doc, the accessibility facts, any `[state]` the markup carries, and the
keyboard contract — declared rather than described, because the conformance suite cannot assert
a hope. `crates/noctua-design-spec/src/component.rs` is the full shape:

```toml
guidance = "When to use it, and what to use instead."

[meta]
name    = "Button"
element = "button"          # the DOM element, not negotiable
class   = "nd-button"       # the root class every rule hangs from
summary = "Let users carry out an action with one press."

[prop.variant]
type      = "enum"
values    = ["solid", "outline", "subtle", "transparent", "link", "nav"]
default   = "solid"
attribute = "data-nd-variant"
doc       = "How much of the page's attention the control asks for."

[a11y]
needs_name = true
notes      = "Facts about roles and attributes."

[keyboard]
Enter = "Activates the control."
Space = "Activates the control. The button form only."
```

**The cases** are `spec/components/<name>.cases.toml`: given props and a sequence of interactions,
what the DOM holds afterwards.

```toml
[[case]]
name   = "Space activates the button form"
note   = "Why this case exists. A case nobody wrote a reason for is one nobody dares change."
props  = { label = "Save", action = "case" }
steps  = ["focus", "key:Space"]
expect = { focus = "root", attrs = { "aria-disabled" = "false" }, absent = ["aria-pressed"] }
```

A contract that declares a `[keyboard]` or a `[state]` owes a cases file, and `cargo xtask check`
refuses one without it; a component that declares neither owes nothing, because there is nothing
to drive. `ls spec/components/*.cases.toml | wc -l` counts them. **The vocabulary is deliberately
small** — `focus`, `click`, `key:`, `type:`, `blur`, and expectations over attributes, absence,
presence, visibility, text, focus and a control's value — because a case language that can express
anything becomes a second test framework, and the cases stop reading as a specification. What a case cannot say is a browser test in
`tests/browser/`. `crates/noctua-design-spec/src/conformance.rs` holds the vocabulary.

**How both halves are run.** `cargo xtask docs` writes `docs-site/dist/conformance/index.html`: one
section per case, the Dioxus half server-rendered and the React half mounted from the same tree by
the same bundle the site's implementation switch uses. It is in no index and no search; it is
apparatus. `tests/conformance/cases.spec.js` drives **one case per page load**, because the
behaviours are delegated and several are document-wide, and on a page holding every case one
case's key press is another case's handler's business.

**Each half answers to the file, and then the two are diffed.** Two implementations that agree
with each other and disagree with the specification is the failure that actually happens, and a
diff between them cannot see it; the diff is the second question, and it catches what nobody
thought to write down. **It canonicalises two things and nothing else**: a boolean attribute's
value (`disabled=""` against `disabled="true"` is one state spelt by two serialisers) and a
`style` attribute's declarations (`--x:1` against `--x: 1;`).

**And a person looks.** The site renders every example in Dioxus and swaps it to React in place,
from the header or from the example's own frame: automated tests catch what they were told to
look for, and a person looking at two renderings of the same button catches what nobody thought to
assert.

**Neither implementation may do what the other cannot.** Dioxus receives `children` as an opaque
node with no length, so React does not count its children either. `dioxus-html` has no `<search>`
element, so `Search` renders `<div role="search">` in both. A component that needs to see its
whole structure — a graph, a block of code — takes it as a text prop and parses it, because a
Dioxus component cannot look inside its own children.

**A script hook is a prop.** `Button.action`, `Segmented.name`, `Disclosure.name` and
`Search.name` are the only way markup gets an attribute a script can find. There is no
arbitrary-attribute escape hatch, because an escape hatch on one component is one on all of them.

**A prop many components share is grafted, not written** (`NOCTUA.md §9.12.1`). `[meta] ai` in a
contract adds the props that forward an `AILabel`, with one doc each and **one** message key for
that doc — `component.ai.prop.*`, not one per host. A hand-written body marks where the mark goes
with a `// @ai` line, and the emitter fills it. The hosts are never listed by hand:
`grep -l '^ai *= ' spec/components/*.toml` answers.

**Behaviour ships when a component is nothing without it** (`NOCTUA.md §9.4`). Every component's
behaviour lives in `crates/noctua-design-runtime/`, is copied into `dist/` by an emitter exactly as
the stylesheets are, and is imported back by `docs-site/assets/shell.js` rather than kept twice. A
component whose markup writes a role that promises a keyboard — `listbox`, `tree`, `tablist` —
ships that keyboard: `Select`, `TagPicker`, `Tree`, `Tabs`, `DateInput`, `Search` and the rest.
What they share ships with them: `anchor.js` places a floating panel against its control,
`panels.js` decides which floating list is open, and `roving.js` is the one arrow walk for a radio
group, a toolbar and a tab list. `seats.js` belongs to no component and to all of them: it writes
a second seat's state as the attributes every state rule is twinned with (see "Styling"). Every
module exports an `enhanceX(root)` and a `releaseX(root)`, because a behaviour that cannot be
taken back off leaks once per route. `Search` reads its index
from the path its consumer gives it (`[prop.src]` writes `data-nd-src`), and it matches by the
fuzzy core's rule (`NOCTUA.md §12.4`): a row's label is a name and its keywords are a tag, every
query word must match one of the two, and only the characters matched on the label are marked,
each in the tone of the word that matched it.

### The fuzzy matcher

**`dist/search-match.js` is the second implementation of one rule, and the first is not here.**
`noctua-central`'s `nc-fuzzy` crate is the matcher the daemon filters with, and every list the
interface filters by typing goes through this file. It is a port, section by section — `fold`,
`query`, `score`, `align`, `rank` — with the crate's names in this language's case, so the two are
compared side by side. It has no dependency and touches no DOM.

**The two are held to one case file, never to each other.**
`assets/vendor/nc-fuzzy/fuzzy-corpus.tsv` is the rule as rows, copied from the crate.
`tests/browser/fuzzy-corpus.spec.js` replays every row through the module that ships and fails
naming the line of each row that differs; it opens no browser, and `cargo xtask docs --verify`
runs it with the rest of that directory. `cargo xtask check` holds the copy to
`assets/vendor/nc-fuzzy/SHA256SUMS` and fails on any other byte, without Node.

**The corpus is never edited here, and the matcher never changes alone.** A change to the rule is
made in `nc-fuzzy`, with its rows. Then, from the repository root, with `noctua-central` beside
this repository:

```sh
git -C ../noctua-central show dev:crates/nc-fuzzy/tests/fuzzy-corpus.tsv \
  > assets/vendor/nc-fuzzy/fuzzy-corpus.tsv
( cd assets/vendor/nc-fuzzy && sha256sum fuzzy-corpus.tsv > SHA256SUMS )
```

Record the commit in `assets/vendor/nc-fuzzy/ATTRIBUTION.md`, run `cargo xtask docs --verify`,
and change the section of `search-match.js` named like the module that changed until every row
passes. The copy, its record and the matcher land in one commit.

**The mirror gate is `noctua-central`'s, and neither gate reads the other repository.** Its own
`cargo xtask check` pins its corpus by its SHA-256 (`FUZZY_CORPUS_SHA256`), so a row changed there
fails there until the pin is written again, with a sentence saying to refresh this copy. That pin
is the line `SHA256SUMS` holds here once the copy is refreshed. CI clones each repository alone, so
nothing compares the two lines, and this procedure is what keeps the two files one.

**A position is a code point, never a UTF-16 unit.** Every index the matcher returns counts what
spreading a string counts, so a surface slices `[...text]` and never `text.slice()`. A `Hit` is one
query word's field, `positions` and `ranges()`; `Match.claims(field)` is that field's matched
characters as runs that do not overlap, each naming the first word that claimed it, which is what
a list reads to tone the first word, the second and every later one differently.

**One element draws a match, and three places write it.** `<mark class="nd-match" role="none"
data-nd-word>`, with `1` for the first word of the query, `2` for the second and `3` for the third
and every later one, is styled once, in `crates/noctua-design-styles/src/match-text.css`: a tint and a solid line,
a dashed line, a dotted line, always in the page's own ink. The line's style is the signal, because
the palette cannot keep two colours apart for every reader (`NOCTUA.md §8.8.6`), and the ink is the
page's because the match colour on its own tint is not readable text. `MatchText` writes the
element from its `hits` prop, in both packages, `OptionItem` renders a `MatchText` for its name and
for its second line, and `dist/search.js` writes it over a result's label from `Match.claims`. A
list that marks a match any other way is a second drawing of one thing. **The runs are a drawing
and not a part of the name**: `role="none"` keeps a `<mark>` from being a `mark` to assistive
technology, so the name is one text there, and `Mark` is for a phrase in prose.

**`hits` is the corpus's grammar for one field**: a slot for each word of the query, joined by `|`,
each holding indices and inclusive ranges joined by commas, and an empty slot for a word that
matched another field. The two bodies of `MatchText` parse it to one sentence, written above them
in `crates/noctua-design-emit/src/controls.rs`, and `spec/components/match_text.cases.toml` holds
both to it: a piece outside the grammar is skipped, never guessed at. A position is a code point,
and a caller that must not split a base letter from its combining mark widens the range before it
passes it. Neither body knows what a grapheme is.

## Styling

How the styling is built and how it reaches a consumer (`NOCTUA.md §9.4`, §9.11.1).

**No Tailwind here.** A component is a semantic class — `.nd-button`, `.nd-heading` — declared as
`[meta] class` in its contract and styled by hand-written CSS over the tokens. Nothing scans a
source file for class names, so a consumer has no `@source` path to configure. The gate against a
Tailwind arbitrary value stays, because such a class could still appear in a hand-written rule and
bypass the token layer.

**What `dist/` carries**: the token layer, the faces, the appearance layer, the scoped semantic
contract and `components.css`, plus every behaviour module and the palette and theme data they
read. `ls dist/` is the inventory, and `cargo xtask build` writes it. It also carries
`dist/tailwind/bridge.css`, the one file an application that composes its own layout with Tailwind
imports: this system writes no Tailwind class, and such an application finds the mapping in the
package it installed. **The bridge has two halves and two authors.** The first is the vendored
mapping of Tailwind's colour utilities onto the `--nc-*` tokens, copied byte for byte as the colour
sheets are. The second is generated here, from `spec/tokens.toml` and `spec/fonts.toml`, by
`crates/noctua-design-emit/src/tailwind.rs`: the spacing scale, the radii, the type sizes, line
heights, weights, letter spacing and font roles, the shell's lengths, the smallest target, the
measure, the easings and the breakpoints, each as the Tailwind v4 theme variable its utilities
read. **A step of the scale is a name and the bare `--spacing` is set to `initial`**, so `gap-4` is
the token and `gap-5`, which is no step, emits nothing: a multiplier would make every number a
utility, which is the token literal of invariant 2 under another name. Leaving it undeclared was
not enough: `@import "tailwindcss"` brings Tailwind's own `theme.css` and its multiplier, and
`gap-5` was a utility again under the import every README showed. `initial` takes out that one
variable. Tailwind's default type sizes, radii and palette are still there under the full import,
and `tailwindcss/utilities.css` is the import that brings none of them, which the READMEs say.
**What Tailwind has no theme variable for is a named `@utility` after the block**: a duration, a
layer, a border width and its sides, and the focus ring (`duration-fast`, `z-dialog`,
`border-b-hairline`, `outline-focus`), because the bare number Tailwind offers for each is a
literal, and a `duration-150` does not collapse under `prefers-reduced-motion` as the token does.
**A utility that sets a line's width sets its style beside it**
(`var(--tw-border-style, solid)`, `var(--tw-outline-style, solid)`), as Tailwind's own do: a width
alone computed `outline-style: none`, and `outline-focus` drew no ring.
Tests hold every token the bridge names to the sheets `dist/` declares them in, and **every token
those sheets declare to a utility or to an entry in `EXCUSED`**, with its reason, so a token added
to the spec and not to the bridge fails the build, in a group nobody listed as much as in one
somebody did.

**The component rules are hand-written and copied, never generated.**
`crates/noctua-design-styles/src/` holds one stylesheet per family, and **`sources()` there is the
order they load in, which is the cascade**: two rules that tie on specificity are decided by which
comes first, so a reordering has to be argued for. The emitter concatenates them into
`dist/components.css` with a generated header, as `runtime.rs` copies the behaviour modules, and
the sheet is linked **last** of the base set, after `theme.css`.

**A rule belongs to the documentation site only if its selector names a class no component can
emit.** Every other rule is a component rule and lives in `crates/noctua-design-styles/src/`, so a
consumer outside this repository gets styled components, not merely themed ones.
`docs-site/assets/shell.css` keeps the site's own chrome and nothing else, and it is linked after
`dist/components.css`, so documentation can override a component and never the reverse.

**Two token namespaces.** This repository emits `--noctua-*`; `noctua-colors` emits `--nc-*`. A
shared prefix would make "which repository owns this name" unanswerable and let a design token
shadow a colour token, so the spec rejects `nc` as a prefix.

**A window is measured in the shell tokens, and a target has a floor.** `[shell]` in
`spec/tokens.toml` holds what an application window is built from: `--noctua-shell-line`, the
height of one footer line, `--noctua-shell-rail`, the width of an icon rail,
`--noctua-shell-prompt-max`, a count of lines with no unit, `--noctua-shell-prompt-share`, the
most of the window's height a prompt grows to whatever its count, and `--noctua-shell-drawer-max`,
a percentage of the window. The line and the rail are the small `Button`'s height and the icon-only
`Button`'s width, so a control in either fills it, and two tests hold them to the spacing scale
and to the rules that draw those two boxes. `--noctua-target-min` is the smallest box a pointer is
asked to hit (WCAG 2.5.8), in `px` because the criterion is: a component that draws a smaller
control gives it a target of at least this size.

**`--nd-*` is public surface, not a token.** These are the properties the component rules read —
a veil ratio, a tint, the height a fixed panel hangs from — declared in `base.css`, because a
`var()` naming a property nothing declares is dropped with no error.
`grep -- '--nd-' crates/noctua-design-styles/src/base.css` is the list. A consumer may set them,
and nothing checks or versions them. Promoting one to `--noctua-*` renames public surface, so it
is a change of its own, never made under cover of another.

**No component sets the page's typeface.** A design system does not restyle the page it is
installed into, so `--noctua-font-ui` and `--noctua-font-display` are handles the *page* reads —
`body { font-family: var(--noctua-font-ui); }` — and `dist/fonts.css` and the README say so. A
component names a face only where its content needs that one, as code needs the mono face, and
always through `var(--noctua-font-*)` (invariant 3).

**No component leans on the page's reset for what it spaces, and none takes away what a page
spaces.** A paragraph, a heading, a list, a figure and a quotation come with margins of their
own, and the site's shell takes them away on bare tags. A component sets the margins it spaces a
part with, and the zeros 0.4.0 shipped, so such a part is drawn the same on a page with no reset.
**What 0.4.0 left to the page stays the page's**: the margins a browser gives a component's
paragraph, heading or list, a choice's hint or a list's note, which a page with no reset of its own
draws with the browser's, as it did with 0.4.0. **A zero for one of those is a change a caller
must act on.** Written outside any layer it beats every rule of a page's in a layer, whatever its
weight, so it undoes `mt-4` or `space-y-4` wherever the page's utilities are layered, as
Tailwind's are; written in a layer it ranks over every layer a page names before the system's
sheets, as an entry stylesheet with `@import "tailwindcss"` linked before `components.css` names
them. Either took from a page made for 0.4.0 the spacing it gave a paragraph or a heading, so it
ships in a release marked breaking, with what a caller does (see "Publishing"), and never in a
patch. `margins.spec.js` holds both halves: each part is measured with the site's reset taken away
and again under a consumer's, on every page, on the conformance page, which loads no stylesheet of
the site's, and for every part either half or a script can build, read off the generated sources,
on its own, and only the sides `LEFT_TO_THE_PAGE` names by class may differ; and each part is drawn
under a rule in a layer of the page's spacing every side, named after the system's sheets and
named before them, and the sides that stay at zero are the ones 0.4.0 shipped so, which
`UNLAYERED` holds by part and side, with a paragraph's and a heading's `mt-4` and `mb-6` under
Tailwind's four layers named first.
**`@layer noctua-defaults` holds three things.** Two are rules that reach only a line
`dist/footer-line.js` has enhanced: the cut a `FooterLine` makes across the part of the page's
that gives way, which only that script, new in 0.4.1, asks for; and, from 0.4.3, the least rows of
a `FooterLine` with an expanded notice, which no release before declared. The third, from 0.4.4,
is a selection's colours (see "A selection is drawn in the palette"). Written in the layer, the
part's own overflow and the page's beat the cut, a page's own rows on the line beat the system's
(see "The window's footer"), and a page's own `::selection` beats the system's, in a layer the
page names after the system's sheets or in none. `base.css` names the layer before any rule; a
page that names its own layers first ranks the layer over them, so its layered selection loses to
the system's where a rule of the system's reaches, and where it loads the script its layered
overflow on that part loses to the cut, and its layered rows on an expanded notice line to the
system's, which the three READMEs say where a page imports Tailwind. 0.4.2
told a page that does not load the script that it may link
its sheets in either order, and it still may: declared on every line, the rows beat such a page's
`max-content` rows in Tailwind's `utilities`, its layers named first, and stood the content of a
line six lines tall 84 pixels down it where 0.4.2 drew it at 32. The corners a control that draws no box of its own rounds its ring with are not in the
layer: they are set with the focus, outside any layer, as in 0.4.0 (see "A ring follows the shape
of what it marks"). No check of this repository can see a consumer's page, so a release that
changes what is in the layer says so in its notes. **One rule stands in a layer with no name**, the
least length of a scrollbar's thumb, in `dist/theme.css` (see "A scroller's bar is the engine's"):
that sheet is linked before `components.css`, and naming `noctua-defaults` there would rank it
under a layer a page names between the two, where 0.4.3 ranked it over.
**A layer goes round a media query, never inside one**, and no `@keyframes`, `@font-face` or
`@property` stands in one either. WebKit answers a query again by turning its rules on or off, and
where a query of any sheet holds one of those it builds every style of the page again and drops
every face it draws with, each time any query of any sheet changes its answer. One `@layer` in
`(prefers-contrast: more)`, with a reader who does not ask for it, made a page of 20,900 elements
take 470 to 540 milliseconds of its thread to cross a breakpoint where it takes 50 to 80, and 1,380
to 1,500 to move between 96 and 144 dots an inch where it takes 965 to 1,020, with every face asked
for again (WebKitGTK 2.52.4); one of the other three that nothing uses does the same. Chromium
shows nothing of it. `gates::queries_hold_rules` refuses, in every stylesheet and in what ships, an
at-rule in a media query that is not a condition of its own.
**`box-sizing` is the one thing still left to the page**: the shell sets `border-box` on
everything, and a component declares it only where it measured a need.

**A selection is drawn in the palette, in every engine that reads `color-mix()` and on every
desktop.** Until 0.4.4 no sheet
named a `::selection`, so each engine drew its own: Chromium a saturated blue with every word on it
turned white, and WebKitGTK the GTK theme's, which stood 1.05:1 from a solid accent button under
Adwaita and left the muted line at 3.49:1 under Adwaita's dark theme. `base.css` draws a wash of the
accent, a `color-mix()` with `transparent` at `--nd-veil-selection` (32%, and 40% under
`prefers-contrast: more`), under the page's ink. The nine sheets that draw words on a solid fill
keep the fill's own ink there, and darken the fill in light mode and lighten it in dark with the
page's ink at the same share; the neutral tone, whose fill is the page's ink, with the surface at
half of it, which moves that fill toward its ink. A `DatePicker`'s chosen days, filled with the
accent's own border colour, keep the 32% under `more` too: at 40% the numeral fell to 4.26:1 to
4.49:1 in dark mode in 26 of the 39 palettes, and at 32% it reads 4.56:1 or better in all. **Name
the ink in every `::selection` rule**: one that names only a background leaves each word in the ink
it had, and the muted line read 4.04:1 on a wash. **A box with its own fill and ink inside a fill is
left out of the fill's rule**, as an AI slot in a button or a line and the note a tag's AI mark
opens are, or it is drawn in an ink that was never solved against it. **Where no palette resolves
the wash is `--nc-gray-14`**, the neutral ramp's, which `ramp.css` declares on the root, and the
words keep their own ink: around the one part of a page that names a palette the accent is no
colour, and mixed from it with nothing in its place the ground was none either, so every word there
was drawn as not selected, in both engines, where 0.4.3 left the engine's own. **Where an engine
carries a selection down, the wash is written where colours change and carried from there**:
Chromium 134 and later draw an element in its parent's selection where no rule of the element's
gives a colour, so a page's rule on a box reached everything in it under 0.4.3, and a wash on every
element was each element's own, which took the box's paragraphs and bold words from the page's
colours. There the wash is on the root, every scope that names its palette or its mode (a bare
`data-noctua-scope` resolves its parent's colours again, so it takes its parent's selection, a
page's box's as in 0.4.3) and what a fill's rule leaves out, **and no rule reaches any other
element**, so a page's selection that names it, or a box around it, is drawn there as 0.4.3 drew it,
one in a layer named first too. **One a page writes on its root alone meets a rule here**: in a
layer named first it loses to the root's own, and so on every word, and outside any layer it stops
at a body that names the page's palette, as the READMEs' own page does, which is a scope. **A page's
box still stops at what a rule here matches itself**, such a scope, what a fill's rule leaves out
(an AI slot in a solid button or an alert line, a note in a solid or pressed tag) and the words of a
solid fill: a rule that matches an element beats what it would inherit, so a page's `.x::selection`
that reached a solid `Button`'s and `Tag`'s words under 0.4.3 leaves them in the fill's own
selection (measured in Chromium 150: the page's red on the box's words, an `Info`'s note and an
`AILabel` outside a fill, the fill's own on the button, the tag and a badge's mark). **So what a
fill leaves out is named inside that fill alone**: an AI slot or a note anywhere else is drawn on
the page's ground, and a rule on every one of them took a page's box from an `Info`'s note and every
`AILabel` a paragraph holds, which 0.4.3 drew in it, and one on the note of every tag took it from a
soft tag's note, 62 levels off in Chromium 151. No rule can give a fill its own ink and yield to a
page's box, so the READMEs name it, and a selection on the root alone, as the first of four things a
page written for 0.4.3 may see change, with the cure, `.x ::selection` beside `.x::selection`, which
outside a layer beats every rule here. WebKit carries nothing down and draws an element no rule
matches in the platform's colours, so there every element has the wash, but the elements inside a
shadow root, which no rule of a page's sheet matches: under Adwaita, WebKitGTK 2.52.4 drew one's
words in the theme's 194, 218, 247 beside the page's 202, 220, 242, and in the page's once that root
linked these sheets or wrote a rule of its own, as the READMEs say. Which engine carries it down
is asked of `:host-context()`, which only Chromium has, together with `::scroll-marker`, which
Chromium parses from 135: Chromium up to 133 has `:host-context()` and carries nothing down, and
asked of that alone it would be left with the engine's own colours on every word (`base.css` says
why the two). Chromium 134 carries a selection down and parses no `::scroll-marker`, so it has the
wash on every element, and a page's box stops there at its own words, as the READMEs say. **Every
`::selection` rule stands under `@supports (color: color-mix(in oklab, red, red))`**, which Chromium
answers from 111, Safari from 16.2 and Firefox from 113: an older engine keeps a mix that holds a
`var()` as it reads the sheet and finds no colour in it as it draws, so the ground was transparent,
and the rule took the engine's own highlight away, so no word looked selected, where 0.4.3 had that
highlight and a page has it there again.
**And a box that has no other rule for its ground shares no list with one named by
`:has()`**: Firefox before 121 drops the whole of such a list, and a neutral solid tag's words,
listed with a pressed tag's, looked not selected there. **`--nd-veil-selection` is internal**, no
API: a
page draws a selection of its own with a `::selection` rule of its own.
`tests/browser/selection.spec.js` holds the wash, its ink and how far it stands in every palette,
mode and surface; every fill site in every palette, every tone and the neutral tone in every
palette, at rest and under `more`; the cascade on either side of the layer, in an engine that
carries a selection down and in one that does not; words around the one part of a page that names a
palette, in both of those engines and on a light and a dark page; a page's selection on its root
alone, where it is drawn and where it stops; a page's rule on a box reaching what it holds, an
`Info`'s note and an `AILabel` among it, but a solid fill, and reaching the fill too once it names
what the box holds; forced colours; and 0.4.3's pixels until something is selected. **The suite runs
Chromium alone, so WebKitGTK is measured by hand**, off the X window, since a WebKit snapshot leaves
a selection out: under Adwaita, Adwaita:dark, HighContrast and HighContrastInverse, at a zoom of 1
and 1.75, it drew these rules within two levels of Chromium. A change to them is measured there
again.

**Every duration is a pair.** `spec/tokens.toml` declares each duration with its reduced-motion
collapse, and the emitter writes the value at `:root` and the collapse inside
`@media (prefers-reduced-motion: reduce)`, so forgetting the preference is impossible rather than
silent. Not every collapse is `0ms`: a colour or opacity change at zero reads as a glitch, while a
*movement* at zero is what a motion-sensitive reader asked for.

**A token that does not exist fails silently.** `var(--noctua-space-40)` is valid CSS with no such
token: the declaration is invalid at computed-value time and dropped with no error, and a grid
just becomes one column that looks deliberate. `gates::unknown_token` collects every `--name:`
declared anywhere and reports any `var()` outside that set.

**Media queries are minimum-width.** A media query cannot read a custom property, so the token
gate cannot reach a prelude; `gates::media_prelude` rejects `max-width` outright and requires
every `min-width` to equal a breakpoint declared in `spec/tokens.toml`, or, in a media query, its
twin in pixels (below) in a component stylesheet, the only sheet where `gates::zoom_twin` holds
such a query to its block in `rem`; anywhere else, the documentation site's own sheets included,
a query at `480px` is refused as 0.4.1 refused it, and a container query in pixels is refused
everywhere. Write the narrow case unconditionally and override it upward. **A width is asked one
way**, `(min-width: <breakpoint>)`, in lower case with one space after the colon and none elsewhere
in the brackets, in a media query and in a container query: the two rules above and
`gates::zoom_twin` read that spelling and no other, so a range (`width >= 30rem`), another case or
other spacing passed them unread, an undeclared width or a maximum included, and in a component
stylesheet left a block in `rem` with no twin, switching at the zoom times its breakpoint on a page
that asks for breakpoints in pixels. `gates::media_prelude` refuses any other spelling of a width,
naming this one.
**A prelude is written whole on its line**, up to its `{`. `gates::query_line` reads it with every
comment on the line taken out, and refuses one that does not reach its `{` there: a condition
carried onto the next line can stand behind a comment as easily, and a line that begins inside a
comment is read by no other gate. Cut off at its first `/*`, as the gate once read it,
`@media /* sm */ (width >= 30rem)` asked nothing and passed every rule above.

**A breakpoint is where it was under a zoom only where a page asks.** WebKit reads a `rem` in a
media query at the zoom it draws the page at, and the window's width and a pixel at none: in
WebKitGTK 2.52, under a zoom of 1.75, a media query at `30rem` switched at 840 of the page's pixels
and one at `480px` at 480, and under 0.75 at 360 and 480. Chromium reads the `rem` at the reader's
own font size, so a query restated in pixels for every page would stop following it. **And a page
that says its zoom keeps 0.4.1's queries**: 0.4.1 told a page WebKit zooms to say so,
`data-nd-page-zoom`, for its glyphs, and there the page's own media queries in `rem` switched with
the components' at the zoom times their width. Moved to pixels under that attribute, the components'
would have switched apart from the page's own until it rewrote them, a change a caller of 0.4.1 had
to act on: in WebKitGTK 2.52.4 at 96 dpi, under 1.75, a `.nd-panel` took its place at 480 of the
page's pixels and the page's own query at `30rem` at 840, where with 0.4.1's sheet both did at 840,
and under 0.75 at 480 and 360, where both did at 360. So the twins are asked for, by an attribute of
their own, `data-nd-page-breakpoints="px"` on an element around the components, and a page that asks
nothing, its zoom said or not, switches where 0.4.1 did. **So each rule in a media query in `rem` is
written twice**, in a component stylesheet: in the query as 0.4.1 wrote it, each selector ending in
`:where(:not([data-nd-page-breakpoints="px"] *))`, or writing it directly before the pseudo-element
it names (`.x:where(…)::after`, never `.x::after:where(…)`: a pseudo-class after a pseudo-element
matches nothing, in Chromium and in WebKit), so a page that asks nothing reads 0.4.1's queries, its
reader's font size included, and a page that asks never does; and directly after that block its
twin, the same at-rules with the breakpoint in pixels, sixteen to the `rem` (`480px`, `768px`), and
the same rules in the same order with `:where([data-nd-page-breakpoints="px"] *)` in place,
declaring the same. Both weigh nothing, so neither moves a rule in the cascade, and the twin stands
where its block does. `gates::zoom_twin` refuses a block without its whole twin directly after it, a
selector that does not write the suffix there, and a query in pixels that is no twin. **A container
query is written once, as 0.4.1 wrote it, for every page.** WebKit zooms a container's width as it
zooms a `rem`: in WebKitGTK 2.52.4, under a zoom of 1.75, said or set by the screen's resolution at
168 dpi, a container sized by what holds it switched at 480 of the page's pixels at `30rem`, and at
`480px` between 270 and 280, the breakpoint over the zoom; under 0.75 at 480 and 640. Every
component sizes its container so (`inline-size: 100%`, or a block's own width), so a twin in pixels
would move every component's container breakpoint for a page that asks. `gates::media_prelude`
refuses a container query in pixels, and `gates::zoom_twin` a rule in a container query that writes
either suffix. **A width query is written flat, with its rules inside it**: the gate does not read a
nested block whole, so `gates::zoom_twin` refuses a media or a container width query nested in a
rule, whose own declarations stand in no rule the gate reads, so that neither a media query's suffix
and twin nor a container query's refusal of either suffix holds there (`.x { @media (min-width:
30rem) { … } }` switched at 840 under 1.75), and a rule of a media width query that nests a block or
is nested in a rule, whose nested declarations are held to no twin. **What it costs a page that
asks**: its media breakpoints are at sixteen pixels to the `rem`, whatever font size a reader sets,
while its container breakpoints stay at the reader's font size; its own media queries in `rem`, the
bridge's `sm:` and `md:` among them, still switch at the zoom times their width, so it writes them
in pixels where they switch with the components; and the attribute is read on any element around a
component; a component in a shadow root, where an attribute outside it is not around it to a
selector, reads the block in `rem`, as on a page that asks nothing. **What the attribute does not
fix**: a container a page gives a length of its own in `width` or `inline-size`, in any unit, a
`calc()`, `min()`, `max()` or `clamp()` of lengths alone included, which WebKitGTK 2.52 reads
unzoomed while it still reads the `rem` at the zoom, switches at the zoom times its breakpoint, at
840 under 1.75 and 360 under 0.75, as in 0.4.1, said or not, and a query in pixels there at its
breakpoint under any zoom. Not so `auto`, a percentage, alone or in a `calc()` or a `min()`, a
`min-width`, a `max-width`, a flex basis or a grid track: under each, read in WebKitGTK 2.52.4 at
1.75, at 0.75 and at 168 dpi, a query at `30rem` switched at 480 and one at `480px` at 480 over the
zoom. A twin in pixels would have been right for a length of its own and wrong for every container
sized by what holds it, so the consumer READMEs tell a page to write such a container's queries in
pixels, or to give its length to a box around it and the container `inline-size: 100%`.
`breakpoints.spec.js` holds a page that says nothing, and a page that says its zoom and asks
nothing, to 0.4.1's bands (`tests/browser/breakpoints-0.4.1.css`), every longhand of every part a
width query reaches, switching at 30 and 48 times a reader's font size of 12, 16 and 20 pixels; a
page that asks to switching its media queries at 480 and 768 at each of them; and its containers to
a page's that says nothing, every longhand at every width. The suite runs no WebKit. Read by hand in
WebKitGTK 2.52.4 at 96 dpi, under 1.75 and 0.75, a page that asks switched a `.nd-panel` at 480 of
its pixels and a date picker's second month at 768, and a page that says its zoom and asks nothing
switched them with its own query at `30rem` as with 0.4.1's sheet, at 840 and 1344 under 1.75 and at
360 and 576 under 0.75; and a component's container, sized as the components size them, switched at
480 at 0.75, at 1.75 and at 168 dpi, as on a page that says nothing and with 0.4.1's sheet. No
container query reads either attribute.

**Every state rule has its seat twin.** The engine keeps `:hover`, `:focus-visible` and `:active`
for one pointer and one keyboard, so every other seat's state arrives as an attribute and is
styled exactly like the pseudo-class (`NOCTUA.md §9.7`, §12.18):

| Attribute | Stands for | Stamped on |
|---|---|---|
| `data-nd-seat-hover` | `:hover` | the element, every ancestor, and the control of a `<label>` among them |
| `data-nd-seat-focus` | `:focus-visible`, and `:focus` | the element alone |
| `data-nd-seat-active` | `:active` | the element, every ancestor, and the control of a `<label>` among them |
| `data-nd-seat-drag` | what that seat is dragging | the element alone |
| `data-nd-seat-option` | `data-nd-active="true"`, the option a list's keyboard is on | the element alone |

The value is the ids of the seats in that state there, separated by spaces and sorted, and a rule
asks only whether the attribute is present. In a component stylesheet a state pseudo-class is
written in its twin form — `:is(:hover, [data-nd-seat-hover])`,
`:is(:focus-visible, [data-nd-seat-focus])`, `:is(:focus, [data-nd-seat-focus])`,
`:is(:active, [data-nd-seat-active])`, and
`:is(:focus-within, [data-nd-seat-focus], :has([data-nd-seat-focus]))` for the one that reaches
an ancestor. An attribute selector weighs what a pseudo-class weighs and `:is()` weighs what its
heaviest argument does, so the twin moves no rule in the cascade. **A rule inside
`@media (hover: hover)` stays bare and has a sibling**: the same selector on the attribute, with
the same declarations, outside that block, because the attribute is itself the proof of a pointer
that hovers. **The siblings stand directly after the block, in the order of its rules**, and the
bare rules are the last rules in the block: a rule of the same weight between a state and its
sibling, or siblings in another order, lets the seat win a tie in the cascade that the pointer
loses. No seat attribute is written inside that block in any form, and a rule asks only whether
the attribute is present, never for a seat by its id. **Only `:hover` is written behind the hover
query**: no other attribute proves a pointer that hovers, so the sibling of a `:focus-visible` or
an `:active` there would draw a seat where the window's own keyboard or pointer is not drawn.
**And a selector asks for at most one bare state at a time**: a sibling swaps every bare state at
once, so beside `.a:hover:focus-visible` it matches neither mixed case — one seat's hover on what
another's keyboard has focused — which the twin form matches. Write the other states in the twin
form, outside the block, or split the rule. Two bare states in two selectors of one `:has(` or
`:is(` list are alternatives and pass: each matches alone, in the rule and in its sibling.
`gates::seat_twin` holds the rule from both sides: it refuses a state pseudo-class written any
other way, a seat attribute inside `@media (hover: hover)`, any state but `:hover` there, two bare
states asked for together, a sibling that is not where its native rule puts it, and a seat attribute
outside the twin form with no native rule before it.
`data-nd-seat-drag` stands for no pseudo-class and owes no native rule.

**A mark a caller writes has a twin as a state does.** A list walked by the keyboard moves a mark
and never the focus, so where the system's own keyboard is in one is `data-nd-active="true"` on
the option, which `OptionItem`'s `active` writes. It is one attribute on one option, so a second
seat's place in the same list is `data-nd-seat-option` (`seatOption`), and a rule writes the two
together and no other way: `:is([data-nd-active="true"], [data-nd-seat-option])`. `seat_twin`
refuses the mark with a value outside that form, in any case or quoting, and the seat's attribute
outside it. There is no sibling form, because a mark stands behind no hover query. A valueless
`[data-nd-active]` is a script's own toggle on a list it alone walks (`Select`, `Search`,
`DateInput`): no caller writes it and no seat can be put there, so the gate reads only the mark
written with its value. It draws and announces nothing: `aria-activedescendant` is the system's
own seat's. `tests/browser/option-list.spec.js` holds the two to one picture, and
`tests/browser/forced-colors.spec.js` holds the seat's row apart from its neighbours there.

**A state drawn in colour is drawn again under forced colours.** There the system paints every
fill as the window and every border, a transparent one included, in the text colour, so a state
told by a fill or by a border kept transparent until it arrives is drawn like no state at all.
Such a component names the state again inside `@media (forced-colors: active)`, in the system
colours forced colours keep (`Canvas`, `CanvasText`, `Highlight`): they are the platform's and
no colour of this system's, and they are written nowhere else. `tests/browser/forced-colors.spec.js`
asks it of a list's active option, a split's line and a rail's chosen tab, in pixels. Every test
under forced colours calls `forceColours` (`tests/browser/pages.js`) after each navigation, because
the emulation can miss the page it loads (see "The platform's silent failures").

**A ring follows the shape of what it marks, and the focus rounds what 0.4.0 rounded.** An
outline takes the corners of the box it is drawn round. `base.css` gives whatever has the focus a
control's corners, at the weight of the state alone, as 0.4.0 did, so a control that draws no box
of its own has a rounded ring: a link, a bare button, a switch's row, a menu's item, a split's
handle, a `Lineage` piece, whose card is what a reader sees, the rest `CORNERS_FOCUSED` in
`focus.spec.js` names, and every link and button of a page's own. Written for fifteen of the
system's controls alone, every other one, and every one of a page's, had a square ring where 0.4.0
drew a rounded one, and a page had to give each its corners itself. **It leaves two things as they
are**: a region, a list of choices, a tab's panel, a log, a grid and a tree, which rounded were a
frame round the page, and a segment inside a joined group, which rounded stood apart from its
neighbours where they meet. A component's own rule that sets corners, heavier or later, decides
them, as 0.4.0's did, a carousel dot's pill or a tree row's corners among them. Any other rule that
asks for the focus sets no radius (`gates::focus_corners` refuses one): the corners 0.4.0 set with
the focus carry `allow-literal:` for the gate on the line that sets them, with its reason, and a
marker anywhere else in the rule excuses nothing.
Declared at rest, those corners rounded a page's fill on the control, the pane a glass dot draws
and a pointer's fill under a footer line's control; written in `@layer noctua-defaults` so a page's
own could win, they lost to a reset a page keeps in a layer, and Tailwind's preflight, which squares
every button and input in `@layer base`, squared the ring of a switch, a dot or a stepper. Set with
the focus, outside any layer, they round the ring under such a reset and nothing at rest. The
corners 0.4.0 shipped at rest outside any layer on such a control (a close button, a search field)
stay there, which `CORNERS_UNLAYERED` in `focus.spec.js` holds by rule, and moving one into the
layer is a change of its own. **A region is marked inside itself.** A
region, a list of choices, a log, a grid and a tree are as wide as what holds them, so `base.css`
draws their ring inside their box for each of those roles, square as they are, and in the accent,
which stands at 3:1 against the page in both modes where `--nc-color-ring` does not on a light
page. **That rule weighs what the state alone weighs**, the roles asked in `:where()`: in 0.4.0 a
region of no component took its ring from the rule for the focus alone, so a page's own
`:focus-visible`, linked after the system's sheets, placed the ring of a list of choices or of a
region of its own, and the roles asked in `:is()` outweighed it. A component's own rule for its
region is a class and a state, as the log's and a tab panel's were in 0.4.0, and still decides its
ring over such a page rule. **An outline inside a box is painted under every placed box it holds**
(positioned, or lifted by a transform, an opacity, a z-index or any other property that makes a
stacking context), so a fill such a box takes to the edge hides the ring there. **And one engine
paints some boxes over it that the other paints under it**: a video, a canvas and a box that
scrolls what it holds in WebKitGTK, a meter and a player in Chromium. A `CodeBlock`'s surface draws
its ring as a box over its code, because numbered lines are placed boxes and a marked line's fill
lay over a ring of the code's own, and its fade keeps the ring's edges while the code has the
focus. **That box takes no pointer**, `pointer-events: none`: it lies over the whole of the code,
and one that took the pointer took a press on the code, which left the code without the focus.
**A list of choices draws its ring over what it holds only where it asks, `ring` (`over`).**
WebKit paints what a box lays out in columns over an outline inside that box: in WebKitGTK 2.52 the
active option's fill and bar and a hovered option's fill hid the ring of a focused `OptionList` in
columns, at every zoom read, where Chromium draws it whole. And the opacity that dims a refused
option lifts it, so both engines painted its fill and bar over the ring of a focused list along
every side it stood at, in rows and in columns: at half strength, 1.8:1 against a light page where
the ring stands at 3:1. **What draws the ring whole changes what 0.4.1 drew around the list**, its
place in paint, what a pointer hits and what a box inside it is placed against, so it is the
list's to ask for: `data-nd-ring="over"`, written only when it asks, and every rule that draws the
ring whole asks for that attribute. A list that does not ask is drawn by 0.4.1's rules, its ring
cut as in 0.4.1. `focus.spec.js` holds such a list, in columns, in groups in columns and in rows,
its options at its edges refused and marked, with a page's boxes, place, padding and `::after`
around it and as a list that scrolls itself with a border, to 0.4.1's bands
(`tests/browser/option-list-0.4.1.css`, copied byte for byte from the tagged sheet): pixel for
pixel, what a pointer hits, every box, what a badge is placed against and where each part stands in
paint, in both directions, three modes and two zooms; and it asks that no other band reaches it.
**A list in columns that asks draws its ring as a box over its options while it has the focus.**
While it has the focus the listbox is placed and its `::after`, laid over it with no z-index and
taking no pointer, draws the list's own outline, `outline: inherit`; the list keeps that outline
with no width, and the box draws it at the width of the rule for the focus, so the ring is drawn
once and a page's colour, style and offset for the list's ring reach the box. **The list's colour is
never the carrier**: a list drawn in a transparent colour hid what a page puts in it in that colour
— its own row, a border in `currentColor`, a column rule with no colour of its own — while it had
the focus. Drawn twice, the ring's soft edges at a fractional zoom were darker; drawn once, Chromium
draws the pixels it drew without the box, with a page's colour, style and offset for the ring and
its `outline: none` as without it, which `focus.spec.js` holds at a zoom of 1 and 1.5, with what a
page puts in the list in the list's colour drawn as at rest. A page's width for the list's ring is
not the box's: it draws the list's own outline again, under the box's. Not under forced colours,
where Chromium's ring is its own and the box drew it again in another colour. **What the place costs
while the list has the focus**, the limits of `over`, at the weight of the state alone and outside
any layer, and nothing cheaper lays a box over WebKit's columns where the list stands — the columns
are painted over the list's own outline whatever else the list is given, an `overflow` or an
`isolation` included, a box laid where the list stands is placed against the list, and whatever
makes the list what a box is placed against (a place, a transform, a containment) paints it with the
placed boxes: the list is painted with them, so a box of the page's placed before it with no
z-index, a header that sticks or an overlay, is drawn under it and loses its clicks to it, while one
placed after it is drawn over its ring as without the box, which `focus.spec.js` holds, a page's
layered place for the listbox loses, a box placed inside it is placed against it, a list that
scrolls itself draws the ring where it stood before it scrolled, one the page gives a border draws
it inside the border, and a page's own `::after` on the listbox is the box's. A page's own region
laid out in columns is cut in WebKit as the list was.
**A list that asks lays a refused option under its ring while it has the focus**, in rows, and in
columns under forced colours, where no box draws the ring. While a list that asks and holds one has
the focus, the list is `isolation: isolate` and what it holds directly that is or holds a refused
option, the option or its group, is `z-index: -1`, under the rest of what the list draws and so
under its ring. The list still draws its own outline, so a page's ring for it, a list that scrolls
itself and one the page gives a border are drawn as without this, and in rows a press reaches the
option as before; the group is laid down whole, so a fill a page gives a group is still drawn under
its option, where an option laid down alone was hidden under it. A box over the list, as columns
draw, would have drawn the ring where a list that scrolls itself stood before it scrolled. **A list
in columns is laid down only under forced colours**: WebKit hit-tests nothing laid under what a box
lays out in columns, so in WebKitGTK 2.52 a press on a refused option laid down, and on every option
of a group laid down, enabled ones too, landed on the list and chose nothing, with no hover. Outside
forced colours the box over a list in columns already draws the ring over a refused option, and
under them no box is drawn, Chromium hit-tests what is laid down and WebKitGTK forces no colours.
`focus.spec.js` holds a focused list in columns, flat and in groups, to laying nothing down outside
forced colours, which is what WebKit's pointer needs and Chromium's hit-testing cannot show. A list
in rows that asks and holds no refused option is drawn as one that does not ask. What it costs, the
limits of `over` in rows, and in columns under forced colours, only while a list that holds a
refused option has the focus and at the weight of the state alone: the list is painted with the
placed boxes, so a box of the page's placed before it with no z-index, a header that sticks, is
drawn under it and loses its clicks to it; a z-index a page gives a box inside the list orders it
inside the list; a box placed inside what is laid down, the option or its group, is placed against
it; and drawn as a picture of its own, a pixel of the refused option may be a level off in a
channel where the list scrolls itself or a page fills what holds it, or an edge's smoothing a
device pixel over at a fractional zoom. `focus.spec.js` holds the ring over a
refused option that is active, a second seat's or hovered, in rows, a list that scrolls itself,
groups a page fills and columns, and its words drawn as without the rule.
**A box whose edges what a page puts in it may stand at is marked outside itself**, as 0.4.0
marked it, square and in the accent: a `Table`, whose header and frozen columns stick to the edges
of the box that scrolls, a `Carousel`'s track, whose slides a page places for a caption or dims
with an opacity, and a tab's panel. **A `TabPanel` is the box 0.4.0 drew**, its ring its own
outline off its box at 0.4.0's offset and weight, a class and a state, and the focus places and
lifts nothing; any `role="tabpanel"` is left out of the roles `base.css` marks inside, and keeps
its own corners as a region does. **No script reads what a panel holds to draw its ring**: which
boxes an engine paints over an outline inside a box is not something a script can read whole, and
every box a reading missed was a ring hidden beside it. What holds a panel and cuts what stands
past its edges, as a window's drawer does, gives the panel that room or draws a ring of its own. A
ring inside a region lies over the outermost ring's width of what the region holds while it has
the focus. `tests/browser/focus.spec.js` asks every element that can take the focus, on every
page, whether a corner changes, which only its own may, on all four corners and never on a region
or a joined segment, and whether every stop the rule for the focus reaches at its weight is
rounded by it; a page's own link and button whether they are rounded with the focus and its region
whether it is not; and with a page's layered reset whether a corner of the system's stands at rest
and whether the ring 0.4.0 rounded with the focus is square; whether one that draws no box round a
rounded box as large as itself has a rounded ring; whether a glass dot's pane is square at rest;
and it reads each region's ring in pixels, in both modes and under forced colours, and off the box
a table's, beside its header and once it has stuck, a carousel's track's over placed and dimmed
slides, and a tab panel's, still, scrolled to its end, and holding a block of code or a table
whose header sticks, and a page's own panel's beside a fill at its edge; it holds a panel the box
in the flow 0.4.0 drew, under a page's own header and moving nothing it holds, at rest and with
the keyboard's or a seat's focus; it presses through the box a block of code's ring is drawn as,
with the keyboard's focus and a seat's, to the code, which keeps the focus; it reads a list in
columns' ring over its options placed as WebKit paints them, at all four sides and over options
marked at the top, the start, the end and the foot, with the keyboard's focus and a seat's, in both
modes and directions, at a zoom of 1 and of 1.5 said, a pointer reaching the option through the
box, and with its options in the flow the same pixels as with the box's rules taken out, under
forced colours too; and it holds a page's
rule for whatever has the focus placing the ring of a list of choices and of a region of its own,
and not a log's or a panel's.

**Two places take no twin at all, and the gate refuses both.** `:focus-within` is never written
inside `:has(`, twinned or bare: `:has()` does not nest, so an engine drops the
`:has([data-nd-seat-focus])` branch and a seat's focus stops reaching the ancestor; restructure
the rule so `:focus-within` stands outside. And a negated state is written in the twin form,
`:not(:is(:hover, [data-nd-seat-hover]))`, never bare with a sibling: an element a second seat
hovers still matches `:not(:hover)`.

**The gate reads text, so what it cannot read whole is refused.**
The hover query is written exactly `@media (hover: hover)`: a state rule or a seat attribute behind
any other question about hovering or the pointer (`(hover)`, `(any-hover: hover)`,
`(pointer: fine)`, `(hover: hover) and (pointer: fine)`) is refused, and a second condition is a
second `@media` around the first. A state pseudo-class and a seat attribute are written lower-case
with no blank space inside the brackets; `:HOVER` and `[ data-nd-seat-hover]` mean the same to an
engine and are refused. No selector and no at-rule prelude in a component stylesheet holds a CSS
escape (`:h\6fver` is `:hover`). A state is written in a rule's selector, never in an at-rule's
prelude (`@scope (.a:hover)`). And a state rule is flat: it nests no block and is nested in no
rule, because the gate does not read what a nested block declares.

**The pictures are the other half.** `tests/browser/seats.spec.js` reads the state selectors out
of the built `components.css`, puts the pointer and then the keyboard on the elements each is
about, on every page the site builds — read off `docs-site/dist/en/`, not off the hand-written
list in `tests/browser/pages.js` — and requires the same pixels from the seat
attribute. A panel that is shut is opened for the comparison by the spec itself. A selector is
known there by its whole text: an element is taken for it only if the whole selector, tail
included, draws on something with that element in the state, and it counts as compared only if it
matched while the pointer or the keyboard was there. One test holds what the sweeps reached to
`UNSEEN`, the selectors no example renders, listed there by name: a state rule for something no
example shows is added to that list or given an example, and the test fails until one is done. A
state the probe cannot place — inside `:not(` or `:is(`, or two brackets deep — is reached by no
sweep and fails the same way.
**It is a sample**: two elements a page for each selector, the first the selector draws on, so a
defect only a later element shows is not photographed. There is no sweep for `:active`, so the
first rule on it fails there too and brings its sweep with it.
**And a photograph that cannot fail is named as one.** The same test takes each reached selector
out of its rule with its element in the state and asks whether a pixel changed, which is what the
two pictures would show with the twin deleted. The selector alone, and not the rule: where a rule
lists the element at rest beside the element in the state (`.x, .x:hover`, the second written for
its weight), the first still draws every declaration. A selector blind on its sample is given a
longer one in `DEEPER` — the attached button group's focus rule, which lifts a button and shows
on the third — or, where no element shows it at all, a line with its reason in `BLIND`, which the
test holds exactly as it holds `UNSEEN`: twelve selectors today, six of them the hover half of such
a rule on a glass button or a glass switch, one the focus rule of a log's lines, which puts back
what the region's rule would draw, and three the focus rules of a table's box, a tab's panel and a
carousel's track, which stand the ring off the box as the rule for the bare state draws it: no
swept example shows the difference.
`seat_twin` alone holds those twins.
**The page's clock is stopped before anything is photographed.** An example that keeps time — a
toast counting its seconds down — differs from itself between the two pictures, so the spec takes
back every timer and frame callback a page has waiting once it is prepared and refuses the rest;
an example may count, and no page is left out of the sweep for it.

**Nothing writes the attributes by hand**: `dist/seats.js` stamps them where the pseudo-class
would match — `seatHover`, `seatFocus`, `seatPress`, `seatDrag`, `seatOption` and `clearSeat`, or an `nd-seat`
event for a host with no script of its own — and how a system delivers a second seat is the
host's to know (`NOCTUA.md §5.12`). A seat id is a string or a number with no space in it, and
anything else is refused.

**Two things are outside the rule, and they are the whole list.** The documentation site's own
chrome in `docs-site/assets/shell.css` is not held to it. And `::-webkit-scrollbar-thumb:hover`
in `dist/theme.css` has no twin, nor does the same hover where a page or a box asks for the drawn
bar and a reader for more contrast, nor the one a hidden thumb shows under, because a scrollbar
thumb is a part the engine draws and no element is there to carry an attribute; a test beside the
gate fails on any other state rule in a shipped sheet that is not `components.css`.

**The source gates do not walk the compiler crates.** They are about component and styling
source: a component hardcoding `13px` sits between two steps for ever, while a compiler that
formats `0.25rem` into CSS must contain the string `0.25rem`. The exclusion is a claim, and a test
asserts that component source is still covered. `xtask/src/gates.rs` is the list of gates.

**Generated Rust passes through `rustfmt` during the build.** The generated crates are workspace
members, so `cargo fmt --all` formats them; running `rustfmt` in the emitter is what stops `check`
reporting a file both out of sync and badly formatted, with no edit that fixes both.

## The scope model, and the rule everything here descends from

A theme applies to a page, to one component, or to a component inside that one
(`NOCTUA.md §9.11.2`). Every rule below follows from one fact.

**A `var()` resolves where it is DECLARED, not where it is read.** The colour system emits its
whole semantic contract once, at `:where(:root)`, each name an indirection onto a ramp token. Give
a subtree `data-palette="amber-vivid"` and it gets amber's `--nc-neutral-*`, but
`--nc-color-surface` still holds the **root's** value: a themed component painted from the
contract silently shows the page's colours, and every token still resolves to something, so
nothing looks broken.

`dist/scope.css` is the fix: the same contract, transcribed from the vendored output and
re-emitted under `:where(:root), [data-noctua-scope], [data-palette]:not(:root),
[data-theme]:not(:root)`. It carries no palette and no mode, because every declaration is an
indirection that resolves against whichever element matched. It **replaces** the vendored
`contexts.css` in the base link set; linking both doubles the cost for nothing.

**A colour token inside a custom property freezes, and that is a gate.** *Any* custom property
whose value contains `var(--nc-…)` freezes to the palette of its declaring element, and
`frozen_color_indirection` fails the build on one; `dist/scope.css` is the one legitimate case,
and it is generated. The mistake's usual shape is a border:
`:root { --nd-edge: 1px solid var(--nc-color-border) }` is readable and paints every border inside
every scope in the **page's** colour. Name the colour where you use it; the repetition is the
point. It is also why the glass tokens are dimensionless numbers and the `color-mix()` is written
at the point of use.

**A scope re-reads the ink as well as the contract.** Re-declaring the `--nc-color-*` names does
nothing for the properties that consume them: `body { color: var(--nc-color-fg) }` resolves at
`<body>` and every descendant inherits the computed value, so a themed subtree paints its own
surface with the page's ink. One zero-specificity rule at the end of `scope.css` fixes it, and
`readability.spec.js` measures it.

**A scope paints its own background, and that rule is generated.** Re-resolving the contract
changes what a subtree's colours mean and paints nothing, so a scope that sets ink and leaves the
surface transparent is a light island on a dark page. `dist/theme.css` paints
`:root, [data-noctua-scope]`, so consumers get it and the site keeps no copy. **Never the
`background` shorthand**: it resets `background-image`, so a frame asking for a pattern gets the
colour and nothing else. The backdrop is `--noctua-backdrop`, declared on the same selector list;
it moves one variable, so no measured contrast pair moves with it.

**The page's colour is also data, for a host with no stylesheet to ask.** A native window is
painted before its page has a first frame, and the light page is paper, a literal no palette step
holds. `Palette::page(mode, backdrop)` in the theme crate answers in sRGB bytes, and every
`dist/palettes/<name>.json` carries the same table as `page.light` and `page.dark`, a hex for each
backdrop. Both are written by `appearance::page_colour`, from the constants and the table the
backdrop's own rules are written from, so a rule and its datum cannot differ;
`tests/browser/page-colour.spec.js` holds the table to the pixels a page paints, and
`examples/consumer-rust` holds the crate to the file. A backdrop added to `spec/theme.toml` with no
rule in that table fails the build.

**Every theme attribute goes on ONE element.** A theme file's forced-mode rule is compound on one
element (`[data-palette="blue-vivid"][data-theme="dark"]`); split the palette onto a wrapper and the
mode onto a child and it matches nothing, so `scope_attributes` always emits the palette when it
emits anything. **`system` is the absence of `data-theme`, never a value of it**: the cascade
resolves the system preference before anything paints, and no stylesheet understands the word.

**Taking a scope OFF removes every attribute, from the published list.** `scopeAttributeNames`
(JavaScript) and `SCOPE_ATTRIBUTES` (Rust) publish it, beside `scopeAttributes`. Removing a subset
is worse than removing none: `scope.css` matches `[data-palette]:not(:root)`, so a leftover
`data-palette` keeps the whole contract resolving there, now against the system preference, and
the subtree can no longer be un-themed. A teardown uses the published list, never a hand-written
one.

**A scopable setting needs an unscoped default** wherever a property that can be invalid reads its
tokens. Scopability means a bare attribute selector — `[data-noctua-glass="subtle"]`, not
`:root[…]` — so until something stamps the attribute no block matches and the tokens are
undefined. `backdrop-filter: blur(var(--undefined))` is invalid at computed-value time, which
resolves to `none`: every frosted surface renders flat on a first visit, and nothing reports it.
The default is declared at `:where(:root)`, at zero specificity, so an explicit value still wins;
`appearance.rs` carries the worked case.

**Base link order is load-bearing, and fails silently.** In system mode the default palette's
`:root:not([data-theme="light"]):not(.light)` and a theme sheet's
`[data-palette="x"]:not(…):not(…)` both have specificity (0,3,0), so only source order separates
them, and the default is linked first. `base.html` is the order.

**Nothing a page is painted with moves.** There is no ambient animation, by
decision, and the emitter's test fails on any `animation:` or `@keyframes` in the appearance
sheet, so whoever animates a background next answers the reduced-motion question deliberately.
The question is real: an infinite animation cannot reuse `[motion.duration]`, whose durations
collapse under reduced motion, and `animation-duration: 0ms` on an infinite animation is not "no
motion" — it completes and restarts every frame, and engines disagree about what renders.

**A ceiling is per pixel, so a sparse pattern needs its own.** `[effect.alpha] pattern = 4` is the
most any background pixel may move toward the text colour, right for `mesh`, `checks` and
`diagonals`, which cover most of their tile. `dots` covers about a fortieth of its own, so it has
`[effect.alpha] dots = 10`. The measurement that permits it is what holds it: every pattern, on
every backdrop, in both modes, against the darkest ink a heading paints, at 4.5:1.

## Component rules

What each component, or family of components, must do, and why. They derive from `NOCTUA.md`
§9.4, §9.7 and §9.8; the module headers in "Where the area-specific traps live" carry the measured
traps.

### Forms

**One component draws the question above every control: `Field`** — the label, the hint, the
sentence that went wrong, and the `<fieldset>`/`<legend>` a *set* of controls needs. **Two
components arriving independently at one arrangement is the criterion for extracting it into a
shared component**, and `Field` is that extraction. Its `error_slot` renders the error paragraph
even when there is no error, empty, so the browser's own complaint has somewhere to go when a
script has hidden the real control.

`Field` cannot write `aria-describedby` on its own child, so it derives `{control}-hint` and
`{control}-error` and each control computes the same two strings. That is a convention, and
conventions decay, so the browser suite asserts that *every describedby points at something, on
every page, in every locale*. **A group describes itself**: with `kind = "group"`, `Field` is the
`<fieldset>` and points `aria-describedby` at its own hint. `Checkbox` and `Radio` do not use
`Field`: their label sits in the row beside the box and is the box's own name.

**A wrong answer is marked once, and the same way everywhere**: a rule down the leading edge of the
**whole question** — the words, the hint, the sentence and the controls — plus the control's own
outline and the sentence itself. The rule is `--noctua-border-rule`, a third step beside
`hairline` and `strong`, thick enough to be noticed, because being noticed is its whole job. **The
question itself does not change colour**: a label coloured like the complaint reads as part of it.
The one mark answers a script's refusal and a server-rendered `error` alike.

**A refusal is said twice, in the two places a reader will be.** `ErrorSummary` and
`ErrorSummaryItem` list everything wrong at the top of the form, *beside* the field sentences:
the field says what is wrong where the answer is, and the summary says it where the reader is
after a submit. **It takes the focus, and that is the whole component**: `tabindex="-1"` on the box
and `role="alert"` on the content inside it, because focus alone is silent where a script could not
move it, and an alert alone leaves a reader at the bottom of a form being told about the top. It
is **not a landmark**: `role="region"` would put *there is a problem* in every landmark list for the
rest of the visit. Every entry is a real `<a href>` to a real id, so it works with the script
blocked. `dist/error-summary.js` decides where the focus **lands** — the first visible control in
the same field, never further. With `collect`, it catches the browser's own refusal, writes the
browser's `validationMessage` into the empty paragraph `Field.error_slot` leaves, and builds the
list from the fields: **no word of language is invented**, a sentence the caller wrote is never
overwritten, and the platform's bubble is refused because the same sentence is about to appear
where the reader looks. The controls that take a `required` keep that paragraph for themselves.
**It is never rendered empty**: a box saying *there is a problem* above a form with none teaches
readers to ignore it.

### Notes and menus

**A note opens on a press, never on a hover.** A bubble that appears only under a pointer does not
exist on a telephone or for a keyboard. `Info` is the small `i` beside a word: a real `<button>`
with `aria-expanded`; Escape closes it and returns the focus, and a click outside closes it. It is
`role="note"`, not a dialog: nothing behind it is inert and focus is not trapped. It calls
`anchor.js` and hangs from its *leading* edge, so the anchor writes both distances and the
stylesheet picks. **A note opened inside a `Dialog` covers the dialog's own text, and that is the
behaviour** (decided on 2026-08-26): every note is a `position: fixed` panel anchored to the
control that opened it, and teaching `anchor.js` about the surface would change its other callers
to solve a problem the reader does not have.

**A component may not announce what nothing can deliver.** `Menu` and `MenuItem` are *a button
that opens something living elsewhere in the document* — `Disclosure` is `<details>`, whose panel
is its own child — and `Button { menu }` names its `Menu` with `controls`. `dist/menu.js` carries
the keyboard a menu owes: a roving `tabindex` that wraps, Home and End, a printable key that jumps
and a run of them that spells a word, and Escape or a chosen item returning the focus to the
button. **A menu item is `aria-disabled`, never `disabled`**, because an item that leaves the arrow
walk is an action a reader concludes does not exist; and **`aria-expanded="false"` is true on a
menu button**, because a control that opens something opens it whether or not it is open now, so
the attribute's absence would be the false statement.

**A list walked by the keyboard moves a mark, never the focus.** `OptionList`, `OptionGroup` and
`OptionItem` are a `role="listbox"`, and the focus stays on one element: the list, or a control
that names the list in `aria-controls` and goes on being typed in. The active option is
`data-nd-active` on the option and `aria-activedescendant` on whatever holds the focus, and
`dist/option-list.js` answers the keys from either. The list's `name` is its listbox's id, for
`Menu`'s reason: the caller writes it on one component and `controls` on the other. A key with
Shift or Alt held, a key an input method took (`keyCode` 229), and Enter or an arrow with Control
or Command are the control's and never the list's. **It moves the page only as far as the active option
needs**: a move scrolls the box that holds the option and, where the option would otherwise leave
the window, the page, each the least way, because with the focus held elsewhere the active option
is the only sign of where the keyboard is. An option already active when the list is enhanced is
left where the page put it, so a page opens at its top. **It chooses nothing**: it says
`nd-option-active` and `nd-option-choose`, each with the list's name and the option's value, and
what is `selected` afterwards is the caller's to render. **And the caller may move the mark
itself**: an interface that is a view renders `OptionItem { active }`, and the script takes the
option that gained the attribute last as the active one. Where the keyboard is and what was chosen
are drawn apart, a bar and a fill against a tick, and the fill is the neutral raised surface so the
marked letters in the row stay legible on it. The empty sentence is shown by the stylesheet alone,
from `:has()`, so a list a framework re-renders says it with no script noticing. **A column
is as wide as its widest option where the list asks for it, and only there**: `fit` writes
`data-nd-fit="true"`, and on such a list in `columns`, `dist/option-list.js` lays the list out on one
line, where it stands, for the moment of one read, writes the widest option's width as
`--nd-option-column` on the list's root, and the stylesheet takes the larger of it and the floor,
`--noctua-space-64`, declared on that list. **A list that does not ask is 0.4.0's list**: its column is
the floor and a longer name wraps in it, as in 0.4.0, and the script enhances it exactly as 0.4.0's
did, with no observer of its size or its root, no listener for faces, no attribute or style of a
measure's, and its options heard as 0.4.0 heard them. Measuring every list in `columns` changed, at
each way it was tried, what a page made for 0.4.0 saw, so measuring is asked for: a patch keeps
0.4.0's markup doing what it did. `fit` is read once, as the list is enhanced, so a list given it
later is measured from its next enhancement, and one that loses it has its column taken off at once.
On a list that fits, it measures again as the options, the list's `size`, `layout`, `fit` or classes,
its width or a face change, and as a name is renamed where it stands, which Dioxus and React do by
writing the text an option holds and which a list heard only for its children never heard. **A face
is heard as it starts loading** (`loading`) and measured once the page's faces are `ready`, as a
`fit` table's is: WebKitGTK 2.52.4 never fires `loadingdone`, so a list that waited for it kept the
column it measured in the face before, and a list enhanced while a face loads, which heard none of
its `loading`, waits for the set too. One listener hears them for every list that fits, and a list
is measured again only where the faces loaded, or failed once none loads, or the zoom of the window,
are not those it was measured in, since WebKitGTK tells `loading` for each face a page draws at
every change of its
resolution, with none that came. That `loading` is all that tells a list in a box of one size of the
zoom: a menu in Russian needed a column of 322.69 pixels at 96 dots an inch and 313.98 at 168, and
kept in the narrower it wrapped its widest name at 96. A page that draws no face a stylesheet names
says no `loading` at a zoom, its words in faces of the reader's own or of a script's, or its files
all failed, so there the list keeps the column of the zoom before until its next read, as 0.4.3 left
it: the contract says so, and promises no more. A list that is not drawn is asked once for
each of them as well: asked at every wait, 80 of them enhanced in a closed panel while a face loaded
held WebKitGTK for 355 to 370 milliseconds as it came, where 0.4.3 took 35 to 37;
`option-list.spec.js` tells a page of a face as each engine tells it (`tests/browser/faces.js`), and
holds a list with no face arriving late to 0.4.2's script (`tests/browser/option-list-0.4.2.js`).
Words an
option draws in a shadow root are counted as they are drawn at a measure, but a change inside a
shadow root is heard only where it changes the list's size, since no observer hears into one.
**Each measure lays the whole list out twice more**, as one column for the read and back as it was,
so a list that fits is a short list, a menu of shortcuts, as the contract says: a list of a thousand
options filtered at each keystroke spent between two and three times what 0.4.0 did, which measured
nothing. **What a measure does not hold**: only the list's block size is held through a read. A list
that scrolls itself, an `overflow` and a block size of the page's on the listbox, runs over along its
columns, and each read puts it back at its start that way, since on one line it has nothing to scroll
there. A box that takes its width from the list, a float, an inline block or a `fit-content` box, is
as wide as the engine sizes a list in columns whatever column is written, and takes the list's width
on one line for the moment of a read; WebKitGTK at a fractional zoom sizes it a fraction narrower than
the widest name, which wraps there with `fit` as without it. **The list is measured where it stands, and nothing is added
to the page**: a copy of it connected for the read was a copy of all its options hold, so a radio
checked in the copy took the check from the page's own, an element of the page's own was connected
again, and words drawn in a shadow root, which no copy carries, were not counted. **And in layouts
of its own**: an engine that anchors its scrolling, as Chromium does, keeps the rows a reader sees in
place as options above them change, but not through a layout that also changed the size of a box
around them. So the change heard is laid out before the list is laid out as one column, and the list
is laid back out as it was before the read returns; read in the layout of the change, or leaving its
way back to the layout of the next change made in the same task, the measure moved the rows on screen
by every row removed, added or hidden above them. **And held at its size through the read**: a list
whose names wrap where it is drawn is shorter as one column on one line, so for the read what scrolls
it, the window or a drawer, had less to scroll, took back the room a reader had scrolled into, and did
not give it back; a reader at the end was moved up by every wrapped line at any change heard, a name
written again as it was among them. And a list drawn in columns is taller as one, so for the read what
scrolls it had more to scroll, and where scrollbars take room it drew one, beside which a column fewer
fitted, and the list stayed there: in WebKitGTK 2.52.4 at a zoom of 1.04 the leader menu of a drawer
166 pixels tall was drawn in one column 280 tall beside a scrollbar where two 160 tall fitted with
none. So the list keeps the block size it was laid out at, its least and its most, a `min-block-size`
and a `max-block-size` written over the page's own, which are given back as they were, with no `style`
left on a list the page gave none, and what the list holds past that is clipped by the list, and its
width on one line by its root, on which the script writes the clip for the read: a rule that found the
root by the list it holds, `:has()`, had Chromium 150 style every part of every option twice at each
read, 8,008 elements for a list of a thousand where 0.4.3 styled two, and a keystroke that filters it
took 111 to 113 milliseconds where 0.4.3 took 65 to 67, as it takes now. **The root is clipped along
its line alone**: the component puts a caller's own `class` there, so a page may make it the box that
scrolls the list, and clipped both ways it was no box that scrolls for the read, which ended a
reader's glide at each name written, in Chromium 150 and WebKitGTK 2.52.4; and a root a page holds
shorter than the list took what runs past it from the box around for the read, whose reader was back
at its start. 0.4.3 did neither. With nothing clipped down the list, a root that scrolls and has
nothing to drew its scrollbar for the read and kept a list of two columns in one, at seven widths of
twelve in WebKitGTK at 96 dpi. **And the list clips with `hidden`, not `clip`**: a list read in no
columns is a box that keeps its children's margins in only if its `overflow` makes it one, and
`clip` does not. On a page with no reset the first group's label has a browser's margin, which ran
out over the list for the read and made what scrolls it taller, so a box with less than that to
spare drew its scrollbar and the list in one column as it was made wider, at 16 frames of 30 in
WebKitGTK at 96 dpi. A `display: flow-root` holds it too, and makes the options' boxes again at each
key of a filter.
`option-list.spec.js` reads what scrolls the list down and across inside a read, and holds the menu in
a drawer and in the page, where scrollbars take no room, to 0.4.3's band and script
(`tests/browser/option-list-0.4.3.css`, `tests/browser/option-list-0.4.3.js`). It is written through the object model, as the column is: a style written as
an attribute is one a page's policy may refuse, as Noctua's own window's `style-src 'self'` does, and a
hold refused there held nothing. And the list is held, not its root, whose last child is the note: on a
page with no reset its margins are the browser's, and a root held at a size stops them passing through
its edge, which moved what follows by as much. **And a scrollbar a moment brought does not keep it in
fewer columns**: where scrollbars take room and the room holds a column more without one, two layouts
keep themselves, more columns with nothing to scroll and fewer beside the scrollbar they need, and an
engine keeps the one it had, so a narrower window made wide again, a drawer given a smaller share and
its own again, or shut and opened, left the leader menu in one column beside a scrollbar where two
fitted with none: in a drawer in WebKitGTK 2.52.4 with overlay scrolling off at 96, 100, 120, 144 and
168 dpi, and in Chromium 150 with its scrollbars drawn in a drawer given its share again and where
the page scrolls the menu. So the list is counted against its room and the scrollbar together, read
held at its size in the columns that holds, and where what the read saves is as much as the box has
to scroll, laid out in them for one layout and given back its style in the same task: the box drops
its scrollbar there, and the list stands in them in the room it leaves. Nothing is held past the
task: a hold kept until the scrollbar went drew the list past its room for one to three frames while
a drawer slid in WebKitGTK, and a list held at no size was drawn back by WebKitGTK one option to a
column. A list that would scroll in more columns too is read and not laid out: laid out there, it
kept its scrollbar, was laid out again at every frame, and in WebKitGTK the box took back the place a
reader had scrolled to. The read asks no pixel to spare: one asked kept a page that two columns
filled to a pixel of the window in one column. What a box has to scroll is said in whole pixels, and
what the list saves is a fraction of one, so a list whose columns would leave its box fewer than two
pixels to spare may stay beside its scrollbar, as in 0.4.3, which the contract and the READMEs say:
with up to 1.2 to spare in WebKitGTK 2.52.4 at 100 to 168 dpi, in boxes stepped a quarter of a pixel,
and in Chromium 150 only in a box within a pixel of its columns' height. What it saves rounded up drew
most of those in their columns, and had WebKitGTK lay out 15 lists of 36 in more columns and put them
back, at each change, in boxes up to a pixel and a half too short for them, which 0.4.3 read once.
`option-list.spec.js` holds a list a fraction of a pixel tall whose box has a pixel to spare. **Nor is
it read where its length says it would scroll**: `more` columns share out what stands at least as tall
as the list does now, so it saves in them at most its height less its height over `more`, and where its
box has more to scroll than that nothing is read. Read all the same, twice at each key that filters it,
a list of a thousand options in a box of 400 pixels was laid out nine times for a key where 0.4.3 laid
it out five, and the key took Chromium 150 101 to 112 milliseconds where it takes 60 to 62, and 59 to
61 in 0.4.3.
`option-list.spec.js` counts the engine's layouts beside 0.4.3's. **And the box that scrolls the
list holds on to no row for that read** (`overflow-anchor: none`, written for it and given back):
Chromium 150 keeps a row a
reader sees in place from one layout to the next, and after a layout in more columns, where the rows
stand elsewhere, it held on to none, so the next option removed, hidden or added above a reader moved
the rows they saw by up to its height, at each change, where 0.4.3 moved them by none. And the read
is taken to a hair: what the options reach was scaled by the
list's drawn width over the one an engine says in six digits, so a list 731.71875 pixels wide said
731.719 and read its options a hair lower than they reach, and a box exactly as tall as the list in
two columns kept it in one beside the scrollbar. A width within a 64th of a pixel of the drawn one
is no scale. The box that scrolls the list is heard while the list
stands beside its scrollbar that way, from the next frame, since a drawer given a larger share
changes that box and not the list, and let go once the list is laid out in more; the page is not
heard. **A scrollbar is never taken away inside the delivery that told of a size** (`told`): the box is
wider without it, and all it holds, so whatever else was heard there, a second list or a paragraph a
page watches itself, was a size WebKitGTK 2.52.4 said it did not deliver, at 20 of 24 widths a box of
two lists was made wider to, where 0.4.3 said none. The list is read again in the next frame and freed
there, one frame after the size that let it. Heard whatever keeps the list there,
**and the end of a transition around it as well**: a
drawer that opens is, until its slide ends, a share of what it holds, so it is shorter with the list
in two columns and its scrollbar stays through the layout in them. Let go before that layout, the
menu stood in one column, scrolled, in a drawer shut and opened, at five widths of 136 walked in
WebKitGTK 2.52.4 at 96 dpi and at three at 168; heard for the box's size alone, still at the three,
where the drawer was at its share a frame before its slide ended. It is none at either now, and no
loop message is said as the drawer shuts and opens. **For either the list is read only once the box
has no more to scroll than the list would save** (`scrollsStill`), against what the last read found
or its length says at most: read at every frame its box slid, each list beside the scrollbar was
laid out four times at each,
and a panel of eight that opened over 200 milliseconds in WebKitGTK 2.52.4 drew 13 to 16 of its 18
frames and one of sixteen 7 or 8, where 0.4.3 drew them all, as it does now. **Each list is read by
itself**: several in one box stay beside a scrollbar that no one of them could free alone, as in
0.4.3, which the contract and the READMEs say. **And only what the list saves is counted**: beside a
paragraph in the box that takes a line fewer without the scrollbar, the box has more to scroll than
the list saves, and the list stays beside a scrollbar the two would not need, as in 0.4.3, which
they say too. A box's scrollbar is read off the whole pixels it says the room inside it in, half a
pixel short: read in full, a box a fraction too narrow for two columns counted them, and its list
was laid out in them again at every frame; the page's is its
whole pixels. A box that keeps its scrollbar's room,
`overflow: scroll` or a `scrollbar-gutter` that stays, is left alone: laid out in more columns there,
the list scrolled nothing for the layout and the box took back a reader's place. Not heard: a box
whose `overflow` alone changes, what else the box that scrolls the list holds growing or shrinking,
a slide that is no CSS transition and ends at a size its box had already,
a page whose height alone changes and, where the page scrolls the list, the window's height alone,
which are drawn in the columns their room holds at the next read: the box is heard for its own size
alone, since hearing what else it holds or the window would be an observer for each of its children
and a read at each resize, and a test holds the list beside its scrollbar through both until a name
written again frees it. `option-list.spec.js` walks the menu in a drawer and in the page
with the scrollbars Chromium draws, at a scale of 1 and 1.75, a box a fraction too narrow and one
with borders among them, and asks that nothing is read again and again once the menu stands; and it
holds both, where scrollbars take no room, hidden or Chromium's overlay scrollbars, to 0.4.3's band
and script. It holds the box let go with the free as well, no loop message with something heard beside
the list, and a slide that ends with no size changed in it. **And a reader's glide goes on**: a
list that would scroll in more columns too is read held at its size, and one the room does not reach
is left alone, so a name written while the box glides to its end leaves the glide its way, as in
0.4.3; with either laid out in more columns and put back, the glide stopped where it was. **And only
a list the room reaches is freed**: one in a wrapper of a width of its own, a
centred column at its cap or a fixed box over a page that scrolls was laid out in more columns all
the same, the box dropped its scrollbar for that layout and took back the reader's place, and the
list stood beside the scrollbar again as wide as before, so the next frame freed it again: three
reads a frame in Chromium 150 and in WebKitGTK 2.52.4, and a box nobody could scroll, where 0.4.3
read it once. So the list is freed only where it and every box up to the one that scrolls it take the
whole width of what holds them at no cap they stand at (`reaches`), and a free the room reached
short of a column (a cap the scrollbar's width reaches, or a box centred at a width of its own,
whose `auto` margins an engine reports as what they come to) puts the reader back where they were
and is no free: across too, where the box was a scrollbar wider for that layout, and at once
(`behavior: "instant"`), since under a page's `scroll-behavior: smooth` a place written is glided to
and a change on the way took the way for the place. **A glide of the reader's ends there all the
same**, where 0.4.3 let it go on, and in a list its page caps itself, whose cap `reaches` does not
read. With a name written 60 milliseconds into it, one of 272 pixels stopped at 13 in a box and at
102 in the window in Chromium 150, at 7 layouts a change in place of 3, and one of 240 at 93 in
WebKitGTK 2.52.4 at 96 dpi with overlay scrolling off. Under a cap that is so in a box no more than a
scrollbar wider than the cap; a centred box, or a list capped itself, less than a scrollbar short of
a column more has it in a box of any width that holds it. **The place is written back only where
that layout moved it**, since a place written ends a glide, the one the box is at too: a box that
scrolls whatever the list saves, around a wrapper with a `min-height` or a height of its own, a list
with one, or something positioned that reaches as far, holds its reader through it. Written back
there all the same, a glide down 158 pixels of a page with a header and a `main` at least as tall as
the window ended at 98 in Chromium 150, and one of 100 pixels in a box around a wrapper of a set
height at 80 in WebKitGTK 2.52.4, where 0.4.3 let each reach its end, as each does now, at the same
7 layouts a change. One whose reader is further down than the box scrolls with the list in more
columns still ends there, which the contract and the READMEs say. A box given `overflow-y: scroll`,
or `html` where the page scrolls, keeps its scrollbar's room and has none of it, which the READMEs
say. The page's room is the root's, less the root's own margin and border, which the
width a root says it holds takes in, in standards mode: left in, a root with a pixel of each on
either side kept the menu in one column beside the page's scrollbar where two fit with none. In
quirks mode the body scrolls the page and says the window's room, so either on the root or the body
keeps the list beside the scrollbar.
**The box that scrolls the list is the nearest whose `overflow-y` is neither `visible` nor `clip`**
(`scrollerOf`), so a wrapper between that clips, `overflow: hidden` or `overflow-x: hidden`, whose
`overflow-y` computes to `auto`, is taken for it though it scrolls nothing, and the list stays
beside the outer scrollbar as 0.4.3 left it: the contract and the READMEs say so, and `clip` is the
clip that is passed over. The body is never taken for it, since its `overflow` is the window's, so a
body that scrolls itself, under a root whose own is not `visible`, keeps the list beside its
scrollbar as well, which they say too. **Nor is a body's `overflow-y: scroll` read as a scrollbar
that stays** where the window takes it, since the root's own computes to `visible` still: a menu
that would fit the window in two columns is laid out in them at each change there and put back, its
reader in place but a glide of theirs over. So it was at 10 window widths of 160 in Chromium 150 and
at 11 of 90 in WebKitGTK 2.52.4 at 96 dpi with overlay scrolling off, where a glide to 120 pixels
down stopped at 84 to 99 and went all the way with 0.4.3's script. On `html` it is read, which the
contract and the READMEs say. **The list's own root is the first box asked**, so a list whose root
scrolls, or clips with `hidden`, stays beside the scrollbars, as in 0.4.3, which they say as well:
counted against the scrollbar of a box around it, it was laid out in more columns at every change,
and its root had less to scroll for that layout and took back the place its reader had scrolled to.
A name written again put a reader 234 pixels down at 9, and ended a glide, in WebKitGTK 2.52.4 at 96
dpi, and an option removed moved one up in Chromium 150.
**Whether it was freed nothing asks**: given its own style back, the list stands in the columns its
room holds as the engine counts them, and its own new size, told in that frame, has it read again and
its box let go; a list that was not freed has its reader put back and no size to be told. Counted
instead from the room the root took back, in the few decimals an engine writes a width in, a bottom
drawer whose room held two columns of a Russian menu to WebKitGTK 2.52.4's own step at 168 dots an
inch read a few thousandths of a pixel short of them; and a list whose items its page caps, which
`reaches` does not read, was freed again at every frame, and its reader could not scroll. At that one
width the count still finds a column more than the list stands in, so each later change there lays it
out twice more for nothing. `option-list.spec.js` holds six such boxes, that list among them, to
0.4.3's script beside the engine's bar and the drawn one.
**A width written where a size is heard is not heard on**: the column it writes from a
size it heard changes that size, and an engine says a change left unheard in that delivery on the
window (`ResizeObserver loop completed with undelivered notifications`), so where it writes there
it stops hearing the list until the next frame, which tells the size then. Written a frame later
instead, the first frame a list is drawn in wrapped every name longer than the floor. **And it
reads the width the layout gave the list, not its rectangle**: a rectangle is where a box is drawn,
scaled by every transform and zoom around it, and the width is written in the list's own pixels.
Read off the rectangle in a popover that opens from 60%, the column was written 60% as wide and
kept once the popover stood at its size, since a transform changes no size and nothing measured it
again; read where it opens from nothing, none was written. So it reads the computed `width` and adds
the padding and border where `box-sizing` leaves them out. An engine writes that width to a few
decimals, so the column rounded up to a sixty-fourth may be one sixty-fourth wider than the
rectangle was.

### Rails

**A rail is a `Toolbar` or a `Tabs` drawn one rail wide, never a third component.**
`Toolbar { density: rail }` is the controls rail of `NOCTUA.md §12.11` and `Tabs { appearance: rail }`
its tabs rail: each keeps its role, its one tab stop and its arrow walk, and is
`--noctua-shell-rail` wide, the width of a footer's corner. Both bodies write
`aria-orientation="vertical"` for a rail whatever `orientation` says, because `dist/roving.js`
picks the arrows from that attribute. A rail of controls holds two icon-only controls to a row, so
`dist/roving.js` walks it with all four arrows, in the order the controls are written, and a
control that shows words takes a whole row. A rail tab draws its `icon` and keeps its `label` as
its name without drawing it. A tab with no icon keeps its words.

**A rail's names are drawn by `Tooltip`, and said once.** An icon-only control has a name nobody
sees, and a `Tooltip` whose `text` is that same name is how a rail shows it. `dist/tooltip.js`
writes no `aria-describedby` where the hint is the control's `aria-label` or all of its text, and
hides that bubble from assistive technology: described by its own name a control is read out
twice, and a bubble in the accessibility tree would be a child a `role="tablist"` may not have.
It also empties the control's `title` where that is its `aria-label` again, as
`Button { hide_label }` writes it, and on release gives it back where it is still empty or gone:
left on, WebKitGTK drew it as a GTK window beside the bubble under the same resting pointer, and
Chromium and WebKitGTK read it as that same description. Emptied, never taken off, because an
element with no `title` is given the hint of the nearest element around it that has one, and an
empty one lets no hint around it through. `tests/browser/tooltip.spec.js` holds it against 0.4.3's script, a byte copy in
`tests/browser/tooltip-0.4.3.js`. Every ring in a rail is drawn inside its control, as in a footer.

**Half a rail is the smallest target only at the default root size.** `--noctua-shell-rail` is in
`rem` and `--noctua-target-min` in `px`, so under a root below sixteen pixels a control in a rail
of two is narrower than WCAG 2.5.8 asks. The rail keeps the corner's width, which
`NOCTUA.md §12.11` requires exactly.

### The window's footer

**A footer is lines told apart by shade, and nothing draws a border.** `Footer`, `FooterLine` and
`FooterCorner` are the stacked lines at the bottom of an application window
(`NOCTUA.md §12.3`): a `modeline`, an `info` line and a `prompt` line, each
`--noctua-shell-line` tall, on the colour system's `modeline` and `infoline` surfaces and the
page's own, with a corner on the `corner` surface at each end. A corner is `--noctua-shell-rail`
wide and stands in the footer's own padding for its whole height, so nothing counts lines and a
line that grows takes its corners with it. **A line is one line**: what does not fit is cut at the
line's end, and only an `expanded` line or a `prompt` line grows. Every ring inside a footer is
drawn inside its control, because the lines touch and each paints over what the one above it
hangs out.

**A cut says it is one, and the row stays the row it was.** An engine ends only a box of lines of
text with an ellipsis, never a row of boxes, so a one-line `info` line keeps the row 0.4.0 laid out
and puts the ellipsis where its words are laid out as text. Words alone, with no element around
them, are laid out as one line of text on a cut line, and end in one there, at the line's start
and the middle of its height. Otherwise the last part the line lays out gives way
before the others, where it is an element, and where it lays its words out as text, at any depth
of inline elements, they end in one. **Words after an element give nothing way**: they are a run
of their own that no rule can narrow, and the element before them, picked by `:last-child`, which
skips text, gave way in their place and was squeezed to nothing, a label before a path or a file's
name in a sentence. So `dist/footer-line.js` names the part, `data-nd-gives-way`, only where
nothing but white space comes after it, and where words come last it names none and the line is
cut at its own edge as 0.4.0 cut it. A part out of the flow or not drawn, a name kept for a screen
reader alone, is no part of the row, and the one before it is the last. A control or a glyph never
gives way, a part laid out as a row or a grid is cut with none, and what comes before the part is
cut as it always was. A last part laid out as `display: contents` draws no box, so it gives
nothing way and the script walks through it: its
rectangle is nothing at the page's corner, and read as an edge it marked a line that fits as cut.
A notice's words end in one on a line of any kind. Both boxes cut with `clip`, so neither is one a
focus or a search scrolls sideways. **A part that cuts itself keeps its own cut**: cut across the
line only, a box keeps no rounded corners in Chromium, and an `Avatar` last on a cut line drew its
initials and its picture square. So the part's cut is written in `@layer noctua-defaults`,
and the part's own `overflow`, or the page's in a layer or in none, wins over it. A `modeline` is a row of controls, so what gives way there is
the caller's to cut. **A line that fits cuts nothing.** A glyph draws past its advance, an italic
f's hook, a J's tail, a mark above or below a letter, and a box cut at the edges of its own words
cut that ink off a line with nothing to cut. So the part that gives way and a notice's words cut
only where `dist/footer-line.js` has written `data-nd-cut`, and across the line only. **A notice's
words end in an ellipsis only there too**, and while the script reads the line: 0.4.0 wrote none on
them, and written on every line it ended the words of a page that cuts them with an `overflow` of
its own in an ellipsis with no script, where 0.4.0 cut them at their edge. `footer.spec.js` holds
that line, with no script, to 0.4.0's rules (`tests/browser/footer-0.4.0.css`). **The part is
narrowed to the room left only there too**: narrowed and not cut, the words of one that draws a
box of its own, a `Kbd`'s chip or a `Code`'s veil, ran out past its border on a page with no
script. The script reads a line with `data-nd-measuring` on it, which narrows the part as a
cut does, and measures it where the ellipsis would be drawn whether it cuts yet or not, so its
answer does not move once it does, and is the same whichever width the line came from. A line that
fits, and every line where no script runs, draws them as 0.4.0 did, every part whole and cut
at the line's own edge, and so it draws words alone: **a line of text only where the line is cut
or read**, and everywhere else a part of 0.4.0's row as wide as its words. A line of text on every
line drew 0.4.0's markup another way: its ellipsis, at the content edge, cut words that reached
into the end padding, which 0.4.0 drew whole; it took the page's `text-align-last` and dropped the
page's own `justify-content` and `align-items` for the row; and it drew words taller than the line
from their top. Cut, they start at the line's start with `text-align: start` and
`text-align-last: auto`, where the ellipsis can end them whatever the page aligns its text or its
last line to, words taller than the line and no wider included, and stand at the middle of its height
with `align-content: unsafe center`, as the row's parts do, because a block's plain `center` is a
safe one in Chromium. On this site the cut example's runs are one last part,
`nd-example-runs`, inline on a line of one line (`shell.css`).

**The caller turns every state, and the footer's one script only measures.** `expanded` and
`shown` are props, and the control that expands a line reaches the caller through `action`. Its
one chevron is turned by the stylesheet from `aria-expanded`, so the glyph is drawn from the
attribute that says the state. On this site the page is the caller and turns a line in an example
marked `nd-example-expand`, which carries the control's two names (`shell.js`). That control is a
bare `<button>` because it says `aria-expanded="false"`, which `Button` never writes. It is hidden
only behind `@media (hover: hover)`, and a pointer on the line or the focus inside it shows it,
so a touch screen and a keyboard both reach it. **And a cut line shows it, where the page runs
the script**: `dist/footer-line.js` writes `data-nd-cut` while what the line holds, or its notice,
does not all show, counting a box of the caller's own inside the line that cuts its words, and
measures again as the line resizes, changes or loads a face. **A face is heard as it starts
loading** and every line measured once the page's faces are `ready`, as an option list's is:
WebKitGTK 2.52.4 never fires `loadingdone`, which a line waited for, so a line whose words came
wider in a face that arrived late was never said to be cut. `footer.spec.js` tells a page of a face
as each engine tells it, and holds every line with no face arriving late to 0.4.2's script
(`tests/browser/footer-line-0.4.2.js`). A consumer imports
`enhanceFooterLines` and `releaseFooterLines` from it, and with no script the control shows as it
did before. **It reads where the words are drawn, in fractions of a pixel**, and never compares
`scrollWidth` with `clientWidth`: each is rounded on its own, and WebKit at a scale of 1.25 counts
a box that holds *Saved.* a pixel wider than it shows. Words count on both axes and a box across
the line only, so a small `Button`, a pixel taller than the line above and below, is no cut. **And
it holds them to edges drawn in the same space**: a rectangle is scaled by a zoom or a `scale()`
around the footer, and a border or a padding is a length in the box's own pixels, so the script
scales those by the line's rectangle over the width the layout gave it. Taken off as they were, a
line that fits was cut under a zoom under 1 or in a panel that opens from 90%, and stayed cut once
the panel stood at its size, since a transform changes no size. A line under `scale(0)` is read
nowhere and keeps the answer it had. A `prompt` line's notice is measured and what it holds is
not, because it grows. A line found off the page is let go, and the lines kept for a loaded face
are held weakly.

**A hover is never announced, and a notice is.** What a pointer or a keyboard is on changes with
every movement and is not a notice, so a line's content is never a live region. A notice is
`notice`, a part of its own before the content, after the info glyph the line draws for it. With
`live` that part is a polite `role="status"` on the page while it is empty, so a notice written into
it later is announced. **A notice takes the line** (`NOCTUA.md §12.6`): on a line of one line the
content is put away by `data-nd-notice` until the notice is gone, and an expanded line shows the
notice first and the content under it, which then leaves out an info glyph of its own.
`tests/browser/footer.spec.js` reads both from the engine's own accessibility tree. Words alone are
put away too on a line the script cuts or reads: the rule that lays them out as a line of text
there weighs more than the one that puts the content away, so it leaves a line with a notice out,
and matched there it drew them beside the notice and cut the line on them. **An expanded notice
is laid out as 0.4.0 laid it out**: a flex row whose glyph is centred against all its words, so
beside the middle one once they wrap. A grid that held the glyph on the first line changed how
0.4.0's markup is drawn with nothing asking for it, and a page's own rules for the row stopped
placing what they placed, in a patch release. `footer.spec.js` holds the notice's boxes and its
computed styles to 0.4.0's rules (`tests/browser/footer-0.4.0.css`), with a page's own rules on
the notice, its glyph and its words, and holds a glyph a WebKit zoom is said around to its box and
its place at a zoom of 1. **An expanded notice over content that holds nothing draws no empty row
only where the line asks, `snug`.** The content keeps a floor of one line under an expanded
notice, so where it held nothing 0.4.0 and 0.4.1 drew an empty row under the notice. Put away on
every line, that content took with it what a page draws on it, a placeholder in `:empty::before`,
an `::after` of its own or a border, and no rule tells content that draws nothing from content a
page draws on, so it is the line's to ask: `data-nd-snug="true"`, written only when it asks. There
content that holds no element and no text, `:empty` (a comment, as Dioxus writes for no children,
and an empty text node leave it so), loses its floor and nothing else, at the floor's own weight
and after it: what a page draws on it takes the room it draws, and a page's own floor for it beats
the rule where it beat the floor. What draws only in the room the floor gave it, a page's
background on that content, draws nothing there: the limit of `snug`. Content that holds anything,
white space or an empty element included, keeps its floor, and a line that does not ask is laid
out by 0.4.1's rules, the empty row included. `footer.spec.js` holds both to 0.4.1's bands
(`tests/browser/footer-0.4.1.css`) in each locale at a scale of 1 and 1.75: in both directions, and
left to right with a page's placeholder, `::after`, border and floor on the content. **What an
expanded line holds starts under its notice whatever their heights**: each row of its grid is at
least as tall as what it holds (`grid-auto-rows: minmax(min-content, auto)`). The notice and the
content each declare a floor of one line, and a row of `auto` kept only that floor where the page
made the line shorter than both, one that shrinks in a footer of a bounded height and scrolls
itself, so the content was drawn over the notice's words. A line as tall as what it holds, or
taller, is laid out as 0.4.2 laid it out, and `footer.spec.js` holds it to 0.4.2's bands
(`tests/browser/footer-0.4.2.css`), and a short line's every box but the content's. The rows are
declared in `@layer noctua-defaults`, because no release before declared them, so a page's own
`grid-auto-rows` on the line was the rows it drew and still is, in a layer of the page's own or in
none: declared at the weight of the line's other rules, they beat a page's `max-content` rows in
a line it made taller, stretched the rows to fill it and stood the content 64 pixels lower than
0.4.2 drew it in Chromium 150; declared at no weight, `:where()`, but in no layer, they did the
same to those rows in a layer of the page's, as Tailwind's `auto-rows-max` is. A page that says
the rows itself keeps them, and with them the overlap where it makes the line shorter than both;
`footer.spec.js` holds such a page's line to 0.4.2's bands too, its rows in no layer and in a
layer named after the system's sheets. **The rows are declared only on a line the script has
enhanced**, as the cut is: a page that names its layers before it links the system's sheets ranks
`noctua-defaults` over its own, so there its layered rows lose to the system's, the layer's limit
(see "Styling"), and 0.4.2 told only a page that loads the script to link its layers after the
sheets. A line no script enhanced is laid out as 0.4.2 laid it out, the overlap included, and
`footer.spec.js` holds it so with the page's rows in a layer named before the sheets.

**A folded footer opens in the flow.** `visibility="auto"` folds it to a strip along its own edge,
and a pointer on the strip, the focus inside it or `shown` opens it. It stays in the tab order
while folded, and it takes its height from what is above it: a footer that opened over the page
could cover the control the keyboard is on (WCAG 2.4.11). The strip is where the footer is, so a
pointer at the window's edge under an open drawer is the caller's to see, and `shown` is how it
says so. The footer is a `<footer>` with `role="group"`, since the element is a landmark only
where no section is around it and the role would otherwise depend on where it is mounted.

### The prompt

**The text is the engine's, and this system draws one thing over it: the block.** `Prompt` is a
real `<textarea>`, so the selection, an input method's composition, the clipboard, undo and the
name a screen reader reads are the platform's (`NOCTUA.md §12.7`). Its caret is transparent, and a
second box, the mirror, lies over it holding the same text with everything invisible but one
`<span>` around the cluster the caret stands before. `dist/prompt.js` keeps the two in step and
its header is the technique. The layout places the block: two boxes that lay one text out by one
set of rules put each character in one place.

**Every property that places a character is declared for the two boxes together**, in one rule
of `crates/noctua-design-styles/src/prompt.css`. A property given to one alone is a cursor that
drifts off its letter, in the one script nobody on the team reads. Three of them fail silently:
both boxes keep the scrollbar's room from the first line (`scrollbar-gutter: stable`), or the
ninth line narrows one of them and every line turns in a different place; each paragraph of both
takes its own direction from its own text (`dir="auto"` and `unicode-bidi: plaintext`, which the
engine gives a textarea and not a `<div>`); and the block at the end of a line takes no room in
it, or the mirror turns a full line the textarea does not. A block before no character is pointed
the way its own paragraph runs, because its room is given back on its inline end.

**The mirror is also how the prompt grows.** The two share a grid cell, so the cell is as tall as
the mirror's text, up to `--noctua-shell-prompt-max` lines and never past
`--noctua-shell-prompt-share` of the window, and then the textarea scrolls and the mirror follows
it.

**Two places on a line are one offset, and the script says which.** Where a line turns with no
break in it, the end of the upper line and the start of the lower are one offset, and the engine
draws its caret at the end only when End, a vertical arrow or a press put it there. The script
keeps what moved the caret last and asks the mirror whether the characters on either side are on
two lines. A press is read by the draw that sees the caret land, never earlier: the engine moves
the caret after the focus a press brings, and on a touch screen after the finger lifts, so a press
into a prompt without the focus is drawn where it landed and not where the caret was. Spaces that
hang past the edge hold the block at the edge, where the engine keeps its caret. The turn and the
edge are all it measures. **What the block does not follow** is the caret at the
boundary of two runs written in opposite directions inside one line: it covers the next character
in the text, which the engine draws at the far end of the other run. `dist/prompt.js` has the
detail.

**The block gives way to what the engine draws better.** A selection and a composition hide it,
and while an input method composes the engine's own caret is back, because the candidate window
stands against it. Under forced colours the engine forces a colour onto the caret, so the block
is hidden there and the engine's caret is the one cursor. Enter that confirms a composition sends
nothing. The block is filled and blinking with the focus in the text, an outline without it, with
the focus on the send control, or in a read-only prompt, and absent in a disabled one. It blinks on `--noctua-duration-blink`, and under `prefers-reduced-motion` the stylesheet
says `animation: none`: a repeating animation has no zero-length form.

**The block is one element, moved, and never one made anew.** WebKitGTK with compositing off, as
Noctua's window runs it on Linux, does not paint again the place of a visible box taken out of a
hidden one, nor of one hidden and moved in the same layout: a new block for every place left a
filled one wherever the caret had been, and one beside every selection. The script moves the one
block, starts its blink again through `getAnimations()`, and says `data-nd-selecting` once it has
moved. It puts the block and the two texts around it together again only where another script has
split, wrapped or taken out one of them, as a highlighter or `normalize()` does to the text of a
whole page. Nothing the suite runs paints so: `tests/browser/prompt.spec.js` holds the element and
the order, and the pictures were taken in WebKitGTK, at 96 and 168 dots an inch.

**It sends nothing itself.** Enter and the send control say `nd-prompt-send`, with the prompt's
name and text, and the text afterwards is the caller's to set. A value the caller writes is drawn
like one that was typed, because the script wraps the element's `value`. A prompt that names a
list in `controls` gets its arrow walk from `dist/option-list.js` and keeps Enter: one key is one
event, and the caller knows which option is active. Shift with Enter still breaks the line there.
The option the keyboard is on is `active_option`, an id, and not `OptionItem`'s `active`, a flag
on the option itself. **It stays a `textbox` there**: HTML allows a
`<textarea>` no other role, and a `combobox` is one line.

**Its caret is tested from pixels, with the engine's scrollbars on.** `tests/browser/prompt.spec.js`
takes the block away, gives the engine's caret its colour back and reads where it was drawn. A
second layout of the text would be the technique agreeing with itself. The runner hides every
scrollbar by default, so that file leaves them on.

### The drawer

**A drawer is in the flow of its window, and never over the work.** `Drawer` is the region below a
footer, or a panel at a side (`NOCTUA.md §12.11`, §12.14): a `role="region"` that takes its room
from what is beside it, so nothing it opens can cover the control the keyboard is on (WCAG 2.4.11).
It is not modal. Nothing behind it is inert and Tab leaves it. `DrawerRail` is the column down a
side of it, `--noctua-shell-rail` wide, on the footer corners' own shade, holding a `Toolbar` or a
`Tabs` drawn as a rail. A drawer at the bottom is on the page's own surface, as the footer's last
line is, and one at a side is on the subtle surface, which is all that tells it from the work.

**It opens to a share of the room it divides with the work, so the box around it needs a size.**
A drawer is as large as its content, up to its cap, and with `share` it is that share exactly,
held to the same cap. The cap is one share written twice in `spec/tokens.toml`, and the spec
refuses two that differ or one at a half or more: `--noctua-shell-drawer-max`, a percentage, and
`--noctua-shell-drawer-share-max`, the same number with no unit. The element around the drawer
needs a size of its own on that axis: a window has, and a box as tall as its content has not.
Every example therefore stands in `.nd-example-window`, the site's stand-in for a window.

**Below a footer the room is what the footer leaves, and a flex factor is the one thing that can
say so.** A percentage is of the whole window, and no stylesheet subtracts a sibling's height, so a
drawer capped at a percentage stood 96 pixels tall under a work area of 48 in a window 240 tall,
against "always shorter than the workspace area" (`NOCTUA.md §12.11`). A flex container hands out
what its rigid parts leave, in the ratio of the factors asked for. So a drawer at the bottom asks
for no size and for a factor, its share over what is left of a hundred, against the work's one,
and its content is its ceiling (`max-block-size: max-content`), which `share` takes away. **That is
a contract with the window**: a column laid out by flex, with a height of its own, in which the
work is the one other part that grows, and grows from nothing (`flex: 1 1 0`). The work's own
padding and border are rigid, as the footer is, so the room is the window less all of them. A
drawer at a side has nothing rigid in its row, so there the cap is the percentage and a share is a
percentage of the row.

**A window that does not keep the contract gets less, and never nothing.** Two were measured, 240
tall with forty lines in the drawer. A block box with a height of its own reads no
factor, and with the content as its only ceiling the drawer stood 800 tall, out of the window. So
the drawer also asks for a size, `block-size` at its share as a percentage, which a flex column
never reads (`flex-basis: 0` is the size asked for there) and every other box does: in a block box
it is a share of the whole box, footer included. A flex column whose work starts from its content
(`flex: 1 1 auto`) had nothing left to hand out, and the drawer stood 0 tall while open, in the tab
order, the focus on a button with no pixel drawn. So an open drawer at the bottom has a floor,
`--noctua-target-min`, and a share that comes to less is the floor. **The contract is the
reader's, so it is on the page**: the guidance, the accessibility notes and the `side` and `share`
docs of `spec/components/drawer.toml` say it in both locales, and `README.md` says it for a
consumer who never opens the site. `tests/browser/drawer.spec.js` holds both windows.

**A grid is a window no drawer can size itself in, and the reader's text says so.** A percentage
in a grid item is of the item's own row, never of the grid. In the usual shell rows
(`minmax(0, 1fr) auto auto`) the drawer's row is as tall as the drawer's content, so the
percentage is a share of its own content: four lines stood 56 tall in a row of 139, the rest
scrolled away. Without the percentage the drawer filled its row, and a full one took the row to the
whole window, 238 of 240, and left the work none. No rule written on the drawer tells a grid from a block box, so no rule
serves both, and the block box is the one served. The text once promised "that share of the whole
box" for any box that is no flex column. It now names the block box, and says a grid gives the
share of the drawer's own row. The same spec holds that, with the floor, in a grid window of its
own, so a rule that changes what a grid gets has to change what the reader is told.

**A share is drawn by a rule for each whole percentage, with no `style` and no script.**
`share` is `data-nd-share`, and `crates/noctua-design-styles/src/drawer-share.css` holds one rule
for each value from 1 to 100, handing the number to the drawer's own rules as `--nd-drawer-share`.
A stylesheet cannot read a number out of an attribute in every engine, a page served under
`style-src 'self'` has every `style` attribute refused, and a share a script drew would change the
drawer's height after its first frame. Both bodies write the attribute only for a whole number
from 1 to 100, as that number, because its presence is what takes the content's ceiling away. A
test beside `sources()` holds the file to exactly those hundred rules.

**`ceiling` makes the share the most a drawer takes, and is written only when it is on.** An
interface that keeps a share for a drawer a reader resizes may open a short list in it. At the
share the list stood over empty room, and with no share it grew to the cap, past the share the
reader chose. `ceiling` is `data-nd-ceiling`, and with it the content is the ceiling again, under
the share: in the flex column the rest goes back to the work, and at a side the drawer is as wide
as its content, up to the share of its row. A block box reads no ceiling of content on a height,
in Chromium or in WebKit, with `share` or without it: a drawer there with no share stands at the
cap whatever is in it, and one with a ceiling at its share. The docs say so rather than promise
it. A drawer that does not ask for a ceiling is the markup it was, and a share without one is the
exact height it was. **And weighs what it did**: shut, a drawer at a side with a share is told to be
nothing, and one with a ceiling is not, so that it slides; the exception is asked in `:where()`, so
the rule weighs what 0.4.0's did and a page's own rule of that weight, linked after the sheets,
still wins. `tests/browser/drawer.spec.js` holds the three windows, and the page's rule.

**It slides by a grid track, and the hiding is the stylesheet's.** No engine moves a box between
nothing and the size of its content, so the root is a grid of one track and `.nd-drawer-panel` is
the one thing in it, with a floor of nothing on both axes. A drawer at its share slides by its
flex factor, which `collapsed` takes to nothing in the same transition. The rails and the content each scroll
what does not fit, which is what keeps them inside a drawer partway shut. `collapsed` takes the
track to nothing and sets `visibility: hidden`, at the end of the slide on the way shut and at the
start on the way open, so a collapsed drawer is out of the tab order and the accessibility tree
with no script.

**The control that turns it names it.** `id` is the drawer's id, for that control's `controls`,
and the control says in `aria-expanded` whether the drawer is open. `Button` writes the attribute
only when it is true, so on this site the page writes it on every example's toggle, open or shut.

**The caller turns it, and `dist/drawer.js` does three things.** It writes `inert` the moment
`collapsed` is written, for the time the drawer is still drawn. It gives the focus back to where
it came in from when a drawer collapses around it, and leaves a reader who had left alone. And
Escape with the focus inside says `nd-drawer-dismiss` with the drawer's `name`, after any surface
open inside the drawer has had the key, and never for an Escape an input method is using. It never opens, shuts or takes the focus in: what Escape
closes is the caller's to decide, and so is where the keyboard goes when a drawer opens.

**A drawer and a rail stand at the side they name, wherever they are written.** `side` is `order`
in the row. The keyboard follows the order they are written in, so the `start` is written before
what it stands beside and the `end` after it.

### The split

**One number divides the box, and it is written in three places.** `Split` holds a `SplitPane`, a
`SplitHandle` and a `SplitPane`, in the order they stand. `value` is the share of the box the
`start` pane takes: `data-nd-value` on the root is the caller's prop and what `dist/split.js`
reads, `--nd-split-value` on the same element is what the stylesheet grows each pane by, and
`aria-valuenow` on the handle is what a screen reader is told. The script makes the second and the
third say what the first says, held between `min` and `max`, whenever the caller writes `value`,
`min` or `max`, so a value the caller writes back is drawn and announced.

**The handle is a line until a script makes it a control.** The markup writes `role="separator"`
with a name and no more. `dist/split.js` adds the `tabindex` and the three `aria-value` attributes
together with what keeps them: the window splitter's keys from the ARIA practices, with a slider's
reading where the practices name no distance, and a drag that follows a pointer or a finger. The
cursor and the answer to a pointer are written against `[tabindex]`, so a line nothing moves does
not offer to be moved. The arrows move the line the way they point, so the script mirrors them
where the page reads from the right. It moves the line itself, because a drag has to follow the
pointer in the frame it moves in, and says `nd-split-resize` with the name, the value and whether
a pointer still holds the line. It keeps nothing.

**What a narrow box does is asked of the split's own box.** The root is a query container and
`.nd-split-track` inside it is what the query lays out, because an element that establishes a
container is not its own. The narrow layout is written first and the wide one restores it inside
`@container`, at the weight of the rules it restores: each selector there names
`[data-nd-collapse]` and `[data-nd-side]` where a narrow rule names a value of them. A stacked or
hidden pane takes its handle with it, and a handle that is not drawn is not a tab stop. Stacked
panes are each as tall as what is in them, so the track scrolls them where the box has a height
of its own: a window would otherwise cut the second one off out of every reader's reach.

**A pane the line takes to nothing is put away.** With a `min` of 0 or a `max` of 100 the line can
collapse a pane, as the window splitter's Enter does, and a pane drawn as nothing still holds
whatever the keyboard could reach in it. Side by side, the stylesheet makes it
`visibility: hidden`, read off the handle's `aria-valuenow`, which is the share the script drew
held between the limits, so `data-nd-value` written past a limit hides nothing it does not draw.

### The key capture

**It records a chord and judges nothing.** `KeyCapture` is a `<button>` that listens once
pressed: the next key, with the modifiers held, is the shortcut, written as `nc_schema::keys`
writes a chord, the modifiers in the order Control, Alt, Shift, Super and the key's
`KeyboardEvent.code`. A modifier alone records nothing. Whether the chord is in the vocabulary
or collides is the caller's to ask, and a refusal comes back as `refusal`, the caller's sentence
in a `role="status"` that is on the page from the start. `dist/key-capture.js` says
`nd-key-capture-change` and keeps nothing.

**No key holds the focus for more than one press.** While it listens every key is recorded, Tab,
Enter and Space among them, because a binding may hold any of them, and listening ends with the
first. Escape, a second press and the focus leaving stop it with the shortcut kept, and Escape is
kept from what is around the control only while it listens.

**A key is drawn by the label on it, from one table written three times.** The modifiers take
the names the `keyboard` prop's keyboard prints and every other key its US board's label, the
table `nc_schema::keys` holds. Both bodies in `crates/noctua-design-emit/src/controls.rs` and the
script carry it, and the cases hold the three to one answer. The script relabels a key that
prints a character for the layout in use where the engine can say what it prints, and otherwise
takes a captured key's own character when neither Alt nor Shift changed it. The caller's keys and
the keys the script heard are two runs, and the script writes only the second.

### The log

**Every line is in the document, and the caller bounds how many.** `Log` is a `role="log"`
region of `LogLine`s, oldest first, and nothing is virtualised, so finding in the page, selecting,
copying and a screen reader's own reading reach every line. It is as tall as the box around it
and scrolls what does not fit, so that box needs a height of its own, as a drawer's does.

**It follows its end until the reader leaves it.** With `follow`, `dist/log.js` brings each line
added into view. A reader who scrolls away from the end stops it, and so does a selection held
inside the log when a line arrives, so the text being read or copied does not move. Back at the end
it follows again, and the resume control takes the reader there. That control stands outside the
region, because a control inside a `role="log"` would be read as a line. The script says
`nd-log-follow` each time following changes, and never adds, removes or rewrites a line.

**In WebKitGTK a change of the page's zoom may stop it too, as in 0.4.3.** The engine scrolls the
region itself then, away from its end, and the script takes that `scroll` for the reader's: 2.52.4
stopped a log on screen after 350 of 630 changes of zoom and resolution, and the resume control
takes the reader back. Three repairs were measured and none is kept. The window's `resize` is told
after that scroll as well as before it, so a log taken to its end there still stopped after 79 of
the 630, and a listener on the window lays out every log nobody draws: over ten steps of a window
dragged, 20 of 1,000 lines each in closed folds cost Chromium 150 210 layouts and 1.1 seconds, where
the page alone takes 10 and 3 milliseconds. Taking a scroll told at a new `devicePixelRatio` for the
engine's stopped it after none, and would take back the reader's first scroll wherever the ratio had
changed and nothing was laid out, as a screen of another density may change it. Asking for a new
width of the region as well misses a window that keeps its size between two screens. A scroll does
not say who made it. `log.spec.js` holds that a log nobody draws costs a resize nothing.

**A line is inline parts a space apart**, so a selection copies one line of text a line and
nothing a stylesheet draws. Its level is a word in a box tinted with its tone, in the page's own
ink, and its source is a name, marked `nd-identifier`.

### The alert line

**A line is a `MessageBar` drawn as one row along a window's bottom edge, never a fourth
component.** `MessageBar { presentation: line }` is the interface's alert line
(`NOCTUA.md §12.17`): a row filled with its tone, in the tone's own ink, `--noctua-shell-line`
tall at least, with a footer line's type. **It is in the flow and the window places it last**, so
it covers neither the footer above it nor the control the keyboard is on there (WCAG 2.4.11); the
section's "fixed" is the window's layout, not `position: fixed`. A line wraps rather than cuts,
because what an alert says is what a reader has to act on. Every ring in it is drawn inside its
control and in the line's ink, because the ring colour is not a pair measured against a fill of
the tone.

**The caller keeps the clock, and the bar draws the same instant.** `deadline` is milliseconds
since the epoch, and `dist/message-bar.js` works out the whole seconds left from `Date.now()` on
every tick, so a throttled tab wakes to the right number and a deadline the caller writes again is
followed at once. It never acts at the deadline. It reads time only through `Date.now()` and the
page's timers, so a test freezes it by installing a clock (`page.clock`), and no prop exists for
a test. The number is a `role="timer"` with `aria-live="off"` written out, because an implicit
value inside an atomic `role="alert"` is the one assistive technology honours least. A visually
hidden polite region beside it is written when the count starts, at every ten seconds left and at
five, and emptied at the next second drawn and when the count stops, so the line holds one count
for a reader who goes back over it or copies it. Without `countdown_label` the seconds are `Intl`'s, in the document's language.

**What a reader does about it is the bar's own control**, `action_label` and `action`, drawn in
the message's ink and last among its words, so a narrow window wraps it onto a row of its own.
A `Button` in `children` would paint its own ink on a fill nobody measured it against. On this
site the page writes each example's deadline ahead of now (`shell.js`), because a tree with no
code in it can only carry an instant long past.

### The confirmation

**A confirmation is a `Dialog` that demands an answer, never a fifth surface.**
`Dialog { alert }` is the WAI-ARIA alert dialog the interface asks a person to confirm an
irreversible command on (`NOCTUA.md §11.1`): `role="alertdialog"` on the `<dialog>`, described
by what is asked, who asks (`requester`) and whether the answer can be taken back
(`irreversible_label`, a warning glyph and words, which also paint the confirm control in the
danger tone), in that order. A press on its backdrop is not an answer.

**The answers are the platform's, and the script reports them.** `confirm_label` and
`decline_label` are `Button`s that submit a `<form method="dialog">`, so the platform closes the
surface with the answer as its `returnValue`, and `dist/dialog.js` says `nd-dialog-close` with
the dialog's name and the answer: `confirm`, `decline`, or nothing. Escape and the close control
are `decline` where there is a decline control, because a reader who leaves a confirmation has
declined it. **The focus starts on the decline control**, the least destructive answer, and the
script writes it as `autofocus` so the platform's own focusing steps put it there: React's
`autoFocus` is a `focus()` on mount rather than an attribute, so the two bodies could not write it
alike.

**A program opens it, through `shown`.** A confirmation opens because the program asked, so
`trigger_label` is optional and `shown` is the caller's: the script opens or closes the surface
whenever it is written and never writes it back. A dialog with neither is a surface a reader
cannot reach.

**The description is the scroller's first line, and below `sm` the surface scrolls as one.** The
head and the answers stay put from the `sm` step up, and what is between them scrolls. Below it
a head and two answers that wrap onto two rows can be taller than the interface's smallest
window (320 by 240, `NOCTUA.md §12.19`), so the surface scrolls as one, which a surface with no
radius may, and the answers stick to its foot. The platform scrolls a surface to the control it
focuses, and with the answers at the end of what scrolls a confirmation opened on them with the
question above its top edge. The gap above the surface is the smaller of sixteen steps and a share of the window.

### The task flow

**Several pieces of data that achieve one goal are entered as small tasks, and `TaskFlow` is the one
component that does it** (`NOCTUA.md §10.10`): a flow that hand-rolls its own stepper is a defect
there. The task on the left is a real `<form>`, its name an `<h2>`, then the caller's controls and a
continue control that submits them, so the platform checks `required` and the rest and Enter in a
control finishes the task. The numbered list on the right is an `<ol>` of buttons in a named
`<nav>`: a done task goes back to it, the current one is `aria-current="step"` and takes the focus
to its heading, and one still to come is `disabled`. Below the `sm` step of the flow's own box the
list is put away and the progress sentence with one mark per task stands above the task, by a
container query, so two columns are never stacked. The back control is then the only way to the
task before, which is why `back_label` is required: every flow can be narrow, in a window of 320 by
240 (`NOCTUA.md §12.19`) or a narrow column on a wide one. A done task after the current one is
reached by the task the caller makes current when this one is finished, so a caller with every task
done goes on to the next in order rather than staying put, as this site's does.

**The state is the caller's, and the flow stores nothing.** `tasks` is the names, one per line,
because the root draws them twice and a Dioxus component cannot look inside its children. `current`
and `done` say where the reader is, and the children are the current task's controls, drawn with
the values the caller kept. `dist/task-flow.js` says every change and makes none:
`nd-task-flow-draft` whenever a control changes, a letter an input method is composing once it is
finished or left, `nd-task-flow-finish` with the whole `FormData` in place of the post, and
`nd-task-flow-go` for a done task or the back control. A draft never holds a file, nor a password
or a one-time code the flow tells for a secret, so what a caller keeps across a reload holds none. **The flow tells a secret by what a reveal does not change, and by the
component that draws it.** `Input`'s reveal control turns its box into `type="text"`, and an
`OtpField` with `autocomplete` off draws boxes of `type="text"` with no token. A secret the flow
tells is therefore the box of an `Input` that draws a reveal control, every box of an `OtpField`,
an `autocomplete` that holds `current-password`, `new-password` or `one-time-code`, or a control
the flow once saw as `type="password"`, by its name, as `isSecret` in `dist/task-flow.js` reads
them. **A code in a control of the caller's own that is none of these is text**, and every draft
carries it. A flow therefore asks for a one-time code the flow tells, with an `OtpField` or with a
control whose `autocomplete` names `one-time-code`. Each way the flow tells a secret has a test of
its own, since the examples' box of a password the flow tells answers to three. On this site the
page is the caller, in session storage (`enhanceTaskFlowHosts` in `docs-site/assets/shell.js`), so
a reload brings an example back where the reader left it. Both halves of an example switched to
React are drawn from that one state, because the hidden Dioxus half keeps the same ids, and the
React heading is described by whichever progress sentence comes first in the document.

**`xtask/src/promises.rs` holds the texts that say what a task flow's draft keeps to what the flow
can tell, and it reads them by their marks and their words, so it reads the forms this section names
and no others: a promise written in another passes unread.** It reads this file, the contract whole,
every comment of `task-flow.js` and of the site's caller to it, wherever the comment starts, and a
pull request's title and body (Publishing), and no other file, so the site's pages, a README and the
Rust and React sources say nothing of what a draft keeps. A comment is read as the Markdown its
writer wrote under its mark: the `#` of a contract's comment, the `//` of a script's with any `/`
after it, the `/*` or `/**` of a block, and the `*` that opens a line of a block before a space, a
tab or the line's end are taken off with one space or tab after them at most, and the indentation
after that is kept, so a `*` item, a bold label and a paragraph indented under an item are what they
are in Markdown; a line of a block that opens with no such `*` is read with its own indentation. A
paragraph is about a task flow's draft where it, or a block it is read with (below), says draft or
drafts, as a word of its own or as a word of an identifier cut where its case turns, such as
`draftOf`, `onDraft` or `nd-task-flow-draft`, and not inside a longer word such as drafted; one that
speaks of a draft without the word, by it or by what a caller keeps, is not read, a sibling item's
it among them. Every such draft is read as a flow's but five, each written as one name on one line,
with nothing but spaces, a hyphen or Markdown marks between its words: a draft pull request, a draft
PR, a draft release, the picker's draft, `ColorPicker`'s included, and the flag `--draft`. A pull
request opened as a draft or that stays one, a draft of the release notes and a draft that pulls or
releases something are therefore read as a flow's, and so is a draft whose neighbour stands across a
full stop, a colon, a dash or a line break from it, a heading or a bold label that ends in draft
above a line that opens with PR among them, so a text that means another thing's draft writes it one
of those five ways, or in a paragraph of its own, which a refusal says before its other rules. A
paragraph that names one of the five beside a flow's draft is about the flow's still.

**It knows these Markdown blocks and no others**: a paragraph, which a blank line, a `#` heading, a
rule or a list item ends, a line of spaces, `#` or `/` alone being blank; a heading, one or more `#`
and then a space or nothing, or a paragraph above a line all `=` or all `-`; a bold label, a line
that opens and ends with `**` or `__`, a colon after it at most, alone in its paragraph, whatever
line ends it, the line under a heading or a rule and the line just above a list item among them; a
list item, which opens at `-`, `+`, `*` or a number and `.` or `)`, and then a space, a tab or the
line's end, and is nested in the item above where its marker stands two columns or more past that
one's; and a rule, three or more of one of `-`, `*`, `_` or `=` and spaces. A block quote, a code
block, an HTML block and a table are read as paragraphs of
prose, their marks as text, so no heading or list inside a block quote is one, every row of a table
is read with every other, each a sentence of its own (below), and a line that opens with another
mark, such as `•`, opens no item. A table's rows, the lines that open with `|`, are lines of the
paragraph they stand in, the lines just above and below them with no blank line between among
them, so a text that means its rows apart writes them as a list. Each block is read with the blocks
below and with no other. A heading and a bold label are read with the first
block under them, a paragraph, a list or a table, across the blank lines between and as a sentence
of their own, so the paragraph under "## The draft" is about a flow's draft; they head that one
block and what it is read with in turn, and no other, so a later paragraph of the section is read
alone. A `#` heading opens a section where it stands, with a blank line above it or none, so the
paragraph above it is read apart from it; where it ends a paragraph, or stands under another heading
or a bold label with blank lines between or none, it is read with the nearest heading of fewer `#`
that block is or is read with, so a subsection chains to its section and two headings of one level
do not, and a contract's comment is no heading. Past a blank line under a paragraph or a list item,
a lead among them, though not a bold label, a `#` heading is read with no heading, so a subsection's
heading after a paragraph of its section, a blank line between them, is read with no heading of its
section, as a later paragraph of the section is read alone; past a blank line under a bold label,
with a colon or not, it is read as it is with none between, since a label heads as a heading does,
so where `**Changes:**` or `**Changes**` is read with a section's heading, a subsection's heading
under it is read with that heading too, and under a label read with no heading it is read with no
heading. A paragraph
whose last line ends in a colon, with emphasis or code marks after it at most, a lead
such as "What a draft keeps out:", is read with the block under it the same way, as it is with no
blank line between, but where that one is a `#` heading or a rule, since a line above a heading is
no heading of what is under it; a line that leads in with a full stop or a dash, "as follows." among
them, leads into nothing. A list item is read with what its list is read with, the lead, the heading
or the bold label above the list, or the lines just above its first item, and an item nested in
another with that one, or with the block indented under that one that its list follows, the lines
just above its first item, whatever they say, or a lead, a bold label or an underlined heading past
blank lines; a paragraph
indented past an open item's marker after a blank line is that item's, so "- **The draft**" heads
what is indented under it. **No item is read with a sibling**, whether the list's items stand apart
by blank lines or not, because Markdown makes each a block of its own: a list of changes whose one
item names a flow's draft promises nothing in the others, and a list whose heading, bold label,
lead, lines above or parent item names a draft is about one in every item. A paragraph not indented
that opens no item ends every list, and goes on with the list's last block only where that block's
last line ends in a colon; a rule or a `#` heading ends every list too. A heading, a bold label, a
lead, the lines above a list and a parent item are held to the rules below wherever a block they
head or lead into is about a flow's draft, though they say no draft themselves, so a sentence of
theirs is refused for what is under them.

**In a paragraph that is about a task flow's, every sentence that names a secret says it is one the
flow tells**, whatever words keep it out, because a promise of no secret at all is what a reader
takes away, whatever exception a later sentence gives. The names of a secret read are secret,
password, passphrase, passcode, credential and OTP, each alone or with s or es, and a code where it
is a reader's, below; no other name is read, a PIN, a key or a token among them. A sentence ends at
a full stop, a question mark or an exclamation mark before a space or the paragraph's end, an
abbreviation's as well and a list item's number not, at a line that opens a list item or a table
row, before and after a `#` heading, between two blocks, and at a `<br>`; no semicolon, colon or
dash ends one, and any other line break in it is a space, so a heading is one sentence wherever it
stands. It says so of each name of a secret it holds, where the name stands, in these words and no
others, whole and in this order: the name and then "the flow tells" or "the flow can tell", with
nothing between but the rest of a list of such names, their articles and the kind of a code, joined
by commas, or, and or nor, and that or which at most; or those words and then the name, for or as
and an article between at most; or those words, an article at most, and then the list the name
stands in, as their object, where the list ends its clause, at a mark such as a comma or the
sentence's end, or at by, from, apart or through and two words at most before such a mark: "no
secret the flow can tell", "a password or a one-time code the flow tells", "the flow tells for a
secret", "the flow tells a password or a passcode by its box". "The task flow tells", "the flow will
tell" and "`isSecret` reads" say it of no secret. After "the flow can tell" the first name ends its
clause as well, as a name with for or as before it need not, since a name that opens a clause there
says the flow is sure of what the clause says. Every, any, each, all, whatever or whichever between
the told words and the name says it of none, and so does one of them after the name in its own
phrase, since the flow tells no such thing of every secret; no other word is read as such a count,
so "wherever it is typed" after a name is not read. That phrase goes on past an aside set off by a
comma, a parenthesis or a dash that opens with in, into, inside, of, on, at, through, throughout,
across or within, or with such a count, and ends at an aside that opens with any other word, at any
other mark, at by, from or apart, and at or, and or nor, so "the flow tells every password", "the
flow tells a password in any box", "the flow tells a password, in any box," and "the flow tells
passwords of all kinds" say it of no password, "the flow tells a password by each of its marks" of
the password, and "every password the flow tells" of each, while "the flow tells a password and a
passcode, each by its own box" says it of the password alone. A list, and after "the flow can tell"
a name, whose phrase after by, from, apart or through runs past two words is read as the subject of
a clause of its own, as "from a reader stays out" is, so "the flow tells a password and a passcode
by its own box" says it of the password alone, and "the flow can tell a secret by what a reveal does
not change" of none, though a reader may take either as honest: the told words after the name say it
however the sentence goes on, and a refusal names each of these rules. A list ends at any other
word, and at a comma before and, as, but, nor, while, though, although, whereas, yet, whether,
unlike or except, and no list follows for or as, so "a password the flow tells or a passcode" says
it of the password alone, "a password and no passcode the flow tells" of the passcode alone, "the
flow tells a password by its box and holds no passcode" and "the flow tells a password and the
passcode stays out" of the password alone, and "a code the flow tells for a secret, a password or a
file" of no password. "Whether or not the flow tells it", "one the flow tells" and "the flow tells
the rest" say it of none. A code span that holds a mark the flow tells a secret by and nothing else,
with `autocomplete=` before it at most, `type="password"`, `current-password`, `new-password` or
`one-time-code`, names a secret it tells, and `confirm-new-password` names none; a test holds that
list to the tokens `isSecret` reads, and every sentence that lists more than one mark to every
token. Such a paragraph that names a one-time code, an OTP or another code of a kind a flow asks
for, of the kinds the file lists, the kind read by the word or two just before code in the code's
own sentence, so a heading "## Security" over "Code review of the flow." names none, names a control
of the caller's own as well, the one place a code is not told, and names it in the same part, in a
block held to these rules or in one that is not: the lines that lead to a list, a paragraph that
ends in a colon, and each list item with every paragraph indented under it are parts of their own,
and a heading or a bold label indented under no item goes with the first block it heads. To this
rule a bold label is neither a lead nor the lines above a list, though it ends in a colon or stands
on the line just above an item, so `**Changes:**` goes with the first item under it as `**Changes**`
does, a blank line between them or none, and a heading or a label indented under an item, the
heading an underlined one since a `#` heading ends every list, is that item's, as a paragraph is,
and the first item nested under it is a part of its own. So the first item under a heading names
that control for a heading held to these rules for a later item where nothing stands between them
but subheadings and bold labels, each the first block the one above it heads, as the item is, which
go with the heading as well, and a paragraph indented under a parent item names it for that item,
and the first item nested under the parent item does not, being a part of its own; under a lead or
the lines just above a list, the heading goes with that block, and the first item is a part of its
own. That paragraph is held to these rules with the parent item for a nested item held to them
where the nested list is read with it: where it stands on the line just above that list, whatever it
says, or is a lead, a bold label or an underlined heading past blank lines. Past a blank line any
other paragraph is not held to them for it, the nested list being read with the parent item. A `#`
heading is read with no bold label and with no heading of as many `#` or
more, so a `#` subheading under a bold label, or under a sibling subheading or a deeper one, is not
the first block the one above it heads: the heading went with the first block between them, and the
subheading is a part of its own with the first item under it, so a control named there does not
count for the heading, though nothing but subheadings and bold labels stand between them.

A code is read as a secret where it is a reader's, whether or not the flow tells it: one of a kind a
flow asks for, such as one-time, OTP or verification; one with typed, types, type, typing, entered,
enters, enter, pasted, pastes or sent within four words after it, the noun type among them, so "the
flow's code checks the box's type" names one; one with in, into or from just after it and control,
box, field or input within three words after that; one within three words of another name of a
secret; one counted by a, every, each, any, no, another or one just before it, as a reader is given
codes, "a code" or "no code"; and any in a sentence that names an `OtpField`. A code that is none of
these is no secret: a code review or a code reviewer, a code point or a code fix, counted and
followed by one of the words the file lists, an exit code and the code of a script, though a word
that gives a code after any of them makes it a reader's, as in "an exit code, sent back", and a code
placed in a file, in, of or from, an article at most, and a name whose parts stand with no space
between, its last after a full stop and one of the extensions the file lists, such as `shell.js`,
whatever word follows it: no word gives, holds or counts a code placed in a file, which is a
reader's only by its kind, by another name of a secret beside it or by an `OtpField` in its
sentence, so "the code in `shell.js` sent each change twice" names no secret. A counted code is the
status a program exits with only as exit, exits, exited or exiting, with at most, the count, code,
of and a number in digits, "exits with a code of 1", and any other wording of an exit status, "exits
with a code other than 0" or "fails with a code of 1", is read as a reader's code, as a code of 6
digits, of 4 to 8 characters or of 6 from an app is. Only the exception is spared, and by its shape:
a sentence that names a control of the caller's own, holds "is text", "carries" or "reaches", holds
the word code once and no other name the file lists, and holds none of the words that keep something
out, "no", "not" or "n't", and "never" among them.

**Every state is an attribute or a text on an element that stays.** A task is a button whatever its
state, its tick is drawn on every task and shown on a done one, the word a screen reader hears after
its name is on every task, and the back control's wrapper is `hidden` on the first task. A caller
that patches the page rather than rendering it again, as the desktop does, changes attributes and
text and inserts nothing, and no element the keyboard is on is replaced.

**The step is said once, by the focus.** When `current` changes while the keyboard is in the flow,
or was lost from it with the old task, the script moves the focus to the new heading, which the
progress sentence describes. No live region says it again, and a change made while the reader is
elsewhere moves nothing. **A press says where the reader is as well as the focus**: a press on a
paragraph outside the flow sends the focus to `<body>` with no `relatedTarget`, which is also what a
control taken off the page with its task leaves, so the script tells the two apart by the press. A
press outside counts only once the focus has left, a mouse's as it goes down and a finger's at the
tap's `click`, because a finger panning the page from a paragraph moves no focus and the keyboard is
still in the flow. `tests/browser/task-flow.spec.js` holds the keyboard walk, the narrow box, the
reload, the tree, a second seat, a pan and a tap, each way a secret is told and an example walked in
React.

### The reading column

**A help page drawn from Markdown is a `Prose { flow }`, and no Markdown component exists.** The
interface's closed subset maps onto the catalogue construct by construct: `Heading`, `Paragraph`,
`Em`, `Strong`, `Code`, `Link`, `List` in `ListItem`, `Blockquote`, `CodeBlock`, the `Table` family
and `Divider`. What a column of blocks nobody spaced by hand lacked is the rhythm, so `flow`
replaces the column's one gap with margins: a paragraph's room between blocks, a section's above a
first or second level heading and a heading's above a deeper one, a gap's under any heading,
nothing above the first block, and at least a paragraph's room around a break. The last example
on `/prose/` is every construct of the subset, and `tests/browser/prose.spec.js` holds it to that.

**`wide` lets what is wider than a line take the column, and is written only when it is on.** The
measure is a line's, and a help page's table of many columns scrolled sideways in its own box
beside empty room. `Prose { wide }` writes `data-nd-wide`, and under the `default` or `lead`
measure the blocks directly inside it that are a `Table`, a `CodeBlock` or an `Image` leave the
measure. A table's frame takes the column, and its `width` decides what fills it: its query
container cannot be sized by what it holds. A picture fills the column and its caption keeps the
measure. A block of code is as wide as its longest line, from the measure up to the column, so a
short one stands where it stood. Every other block keeps the measure, a block of code inside a
list item or a quotation among them, and under `none` nothing moves. **A wide column needs a
width of its own.** A block of code that may pass the measure asks for its longest line as its
narrowest, as it does outside a `Prose`, so in a box sized to what it holds the column grows to
that line: the site stretches its example's `.nd-example-column`, and in the React half the slot
around it, for that reason. The body is written in `controls.rs` for that one attribute, so a
column that does not ask is the markup 0.4.0 wrote, which `spec/components/prose.cases.toml`
holds in both halves.
`tests/browser/prose.spec.js` holds every block at 1000 and 1460 pixels, under the lead measure,
under `none`, with the attribute taken away, and in the React half where the Dioxus half puts it.

**A fragment of `Code` is its words, with no room beside them.** It was a chip, a fill with a step
of the scale at each side, and the fill is the code's veil, there so a background pattern does not
run behind a monospaced face. It stands at 1.06:1 against a light page and 1.04:1 against a dark
one, so what a reader saw of the chip was its padding, a space before and after the fragment that
the sentence does not have. A chip that shows is a box drawn round words, which `NOCTUA.md §9.7`
does not draw, and the face already says the words are code. So the padding went and the veil
stayed, and `tests/browser/code.spec.js` measures every fragment on every page against its words.

### Tones, bars, carousels, spectra

**A tone is a name, not a list of four.** The vendored palette declares hundreds of semantic
families — `danger` and `success`, and also `overdue`, `shipped`, `degraded`, `canary`,
`chargeback` — each with a foreground, a background, a border and a readable ink, and a component
offering a fixed handful would lose distinctions the colour system already draws. `dist/tones.css`
is generated from the vendor's own list, one block per family declaring `--nd-tone`,
`--nd-tone-bg`, `--nd-tone-border` and `--nd-tone-on`, so a component writes **one** rule and every
name works, including families added later. Where a component takes any family, `tone` is a `text`
prop checked against the generated `tones::ALL` at build time: a name no family declares fails the
build instead of quietly resolving to nothing. **No tone is the absence of the attribute**, never a
name for it, because the palette's own `default` family is an info blue.

**`Tag`'s tinted and outlined variants paint in the page's ink** and say their family through the
field and the hairline, as `AILabel` does; `tags.spec.js` measures every non-solid pill from
pixels. A solid fill and a pressed toggle are excluded there for the reason `ai-label.spec.js`
gives — `on-<family>` over `<family>` is the palette's own pair — and a refused tag because
WCAG 1.4.3 exempts an inactive control.

**A bar is two components, because a level is not a task.** `Meter` is a measurement in a range
known before anybody looked — a disk, a quota, a budget — and it can go down; `Progress` is a task
that starts at nothing, only advances, and finishes. Screen readers announce the two differently,
and the wrong one announces a disk as *loading*. Both are the real elements, so **neither has a
runtime**, and `Meter`'s colour comes from `low`/`high`/`optimum`, so the platform decides where
trouble starts. The number is always written out beside the bar. The indeterminate sweep is drawn
by the stylesheet, because `appearance: none` takes the browser's own animation away, and it stops
under `prefers-reduced-motion` because the stylesheet says so.

**A carousel is a scroll container, and autoplay is a contract.** `Carousel` puts content off
screen deliberately, which every other rule here refuses, so everything in it makes that honest:
the slides are a real list in a real `overflow` box with `scroll-snap`, and the runtime calls
`scrollTo`, so dragging, flicking, the trackpad, the scrollbar, Home and End and a reader's
reduced-motion setting all keep working. **Autoplay's four rules are enforced by the runtime**: it
refuses to start without a named pause control (WCAG 2.2.2, made a condition of starting); it never
starts under `prefers-reduced-motion`; it pauses under a pointer, under focus and in a hidden tab;
and it stops for good on the first manual interaction.

**A spectrum defines no colour.** `ColorPicker`'s hue track displays the whole of sRGB so a reader
can point at part of it, and its saturation field's axes end at white and at black because that is
where HSV's axes end. None of it is the palette, none of it follows a palette change, and what
comes out is the consumer's data. The lines marked `allow-literal` in
`crates/noctua-design-styles/src/color-picker.css`, and one block of test fixtures per spec, are
the whole of it — `grep -c allow-literal` counts them — and every other surface, border and ring in
the component is an `--nc-*` token.

### Tables

**A column is a thing, and that is what makes a table a grid.** Width, alignment and sortability
belong to the column, not to each heading cell: re-deriving a column from cell positions sorts
`10` before `9`, and sorts the wrong column under a heading that spans two. `TableColumn` is one
real `<colgroup>` per column, declared before any row, carrying `width`, `sortable`, `sort_as`,
`filterable`, `resizable`, `hideable`, `hidden` and `pinned`; several columns may pin. **The
comparator is declared, never sniffed.** Every table part restates its ARIA role in the markup, so
a layout change cannot strip the semantics.

**It is a table until something can be driven, and the switch is derived.** `role="table"` leaves
the arrow keys to a screen reader's own table navigation, which is better than anything a script
offers. Declare a sortable, filterable or resizable column, or a row that can be chosen or opened,
and the same markup becomes `role="grid"` with **one** tab stop and a roving `tabindex`. There is
no prop for it, so it can be neither set on a table with nothing to drive nor forgotten on one
that has. **One tab stop means one**: a widget inside a cell leaves the tab order and is reached by
entering the cell — `F2` always, `Enter` where `Enter` does not already choose, `Escape` back out —
and inside a cell the arrow keys belong to what is in it.

**A search is one box behind a magnifying glass**, not a box in every filterable heading. A column
may declare `low`/`high` and three tones, so **a status comes from the value**, recomputed when a
search hides a row. A `<tfoot>` may hold a subtotal, a tax line and a total, each at its own
weight, each recounting from the rows that are showing, and each keeping the shape the server
rendered: a currency total must not come back as a bare `6820`. Several `<tbody>` groups fold
independently; `more_src` fetches the next rows as `<tr>` markup, never JSON, because a schema
invented for it goes stale the first time a cell gains a `Tag`; and the export menu writes a CSV
file, a JSON file, the clipboard and the printer from one reading of what is showing.

**The narrow layout is a container query on the scroller**, never a media query on the window, so
a table in a narrow column stacks on a wide screen. `dist/table.js` adds three-state sorting,
filtering that hides rather than removes, a foot that recounts from the rows still showing,
resizing by pointer *and* by Alt with the arrows, column visibility, several pinned columns, and a
copy that writes tab-separated text and never reads the clipboard. Every sentence it says is the
caller's, with named holes; every number it writes is `Intl`'s, in the document's own locale.

**`fit` stacks while the columns at their least do not fit the box, at any width, and is asked
for.** `auto` turns at a box of `30rem`, so a table of many columns scrolled sideways in a box that
held its stack and one of three stacked in a box that held it whole. **It is a prop of its own,
`fit`, not a fourth `layout`**: `TableLayout` is an exhaustive enum, and a fourth variant and an
`ALL` of four broke a 0.4.2 caller's `match` over the layouts and its `[TableLayout; 3]` at a patch
(`crates/noctua-design/tests/table.rs` holds that code). The markup is one value either way: `fit`
writes `data-nd-layout="fit"` in place of `layout`'s, which a page of HTML writes by hand, and the
sheet and the script read nothing else. `dist/table.js` lays a `fit`
table out at its least, `inline-size: min-content`, and writes `data-nd-fit`, `table` while that
fits the box and `stack` while it does not: the least as its computed `inline-size` says it, the box
as its observer last told its content box, less a scrollbar, both in layout pixels, so a
zoom or a `scale()` around it moves neither. It is judged there and nowhere else: the observer tells
the box first before the frame is drawn, so a table is not judged as it is enhanced, and a change it
hears before then is measured where the box is first told. **A stacked table is a table again only
past a band**: it stays a table while its room, the box less a scrollbar it shows, holds its
least, and once stacked it is a table again only when its box, its own scrollbar in it and any
padding and borders a page gives it out of it, holds its least and two scrollbars more: the room
leaves them out, and held to the box with them in it a stacked table was a table, stacked in its
room and a table again on every frame (in Chromium 150 at a pixel of border and 16 of padding a
side with its scrollbars drawn), so they are read off the box's style where it is heard. **Where no
scrollbar takes room, a stacked table is held to its room**, as a table is, since there is no band
there to take what the box's style says from what it lays out: WebKitGTK 2.52.4 lays a fractional
border or padding out up to a layout unit wider than its style says (a 1px border at a zoom of 1.25
says 0.8px a side and is laid out at 0.8047), and held to the box less what its style says, a
stacked table in a box that close over its least in its room was a table, stacked in its room and a
table again on every frame, with overlay scrolling on: at a zoom of 0.75 under a border of 1px or
2px, at 1.25 under one of 1px or 0.3px of padding, and at 1.75 under one of 3px.
`table-fit.spec.js` asks it in Chromium 150, which lays a border out no wider than its style says,
with the box's style told to say each border half a layout unit under it. Where scrollbars take room a table drawn in place of its stack may
make its box scroll down (under a `height`) or the scroller around it (a page or a panel that
scrolls only while it is a table), and judged on the room alone such a table was a table, was
stacked in what its scrollbar left, and was a table again once the stack gave the room back, on
every frame (39 turns in 40, in Chromium 150 and in WebKitGTK 2.52.4 with overlay scrolling off).
Two is what its drawing takes under a `height` in a page that scrolls only for it, the box's own
and one around it: with one, such a table still turned on every frame in Chromium 150 and in
WebKitGTK 2.52.4 at a zoom of 1; with two, nothing turns in Chromium 150 with its scrollbars drawn
or in WebKitGTK 2.52.4 with overlay scrolling off at a zoom of 1 and 1.75, and the band costs
exactly two scrollbars: 20 pixels where Chromium 150 draws them 10 wide, 42 in WebKitGTK at a zoom
of 1 and 24 at 1.75. **Two is not what every drawing can take**: under a `height` in a panel that
scrolls only while it is a table, in a page that does too, three scrollbars take the box's room,
and a table two and a half scrollbars over its least was a table, stacked in what three left and a
table again on every frame, 29 turns in 30 in Chromium 150 with its scrollbars drawn and in
WebKitGTK 2.52.4 with overlay scrolling off. Counted off the boxes around the table, the
scrollbars were a style read of each, and an `overflow` that lets a box scroll down is no sign that
it does (the site's example frame is `auto` both ways, and every example's band would have taken a
scrollbar it does not need). So **a turn back to a table that its own drawing undoes widens the
band by what it showed the drawing brings**: a stacked table turned into a table and stacked again
where its box is next heard, its room under the box it turned in by more than its band, has shown
what its drawing takes, its band takes that, kept while it is drawn again as it was, and it
settles stacked, at most three turns from a wider box or a narrower one. **Not at every zoom, a
limit 0.4.3 has too**: where a zoom draws a scrollbar a fraction of a pixel wide, as many as can show
may take more room than that many read off a box, by more than the 0.005 pixels a width is read to,
and a table that brings all of them, in a page that scrolls itself, is taken for one whose box a page
moved and turns on every frame, at some widths between two and three scrollbars over its least.
Measured at 17 of those widths: Chromium 150 with its scrollbars drawn at a zoom of 90%, 110% and
175%, where they take 0.009 to 0.014 pixels more, and not at 50%, 67% (0.0047), 75%, 80%, 100%, 125%
or 150%; WebKitGTK 2.52.4 with overlay scrolling off at 120, 124, 125, 150 and 200 dots an inch, and
not at 96, 100, 110, 144, 168, 175 or 192; and under the drawn bar in Chromium at 110%, and in
WebKitGTK at 110, 150, 175 and 200, and at 100, 124 and 125 at the three widths asked there. With a
sixteenth of a pixel in place of the 0.005 it settled at every one of them. Only as many scrollbars as
its own box and the boxes around it that may scroll down can show are taken: a test that narrowed a
box from 1280 pixels to 320 in the frame after a turn took 96 scrollbars from it, the page's move
and not the drawing's, and held a table stacked 21 pixels over its least. A box a page narrows in
the frame after such a turn by no more than those widens the band so as well, the limit of it. The
scrollbar is read once at each `devicePixelRatio` and for each ask of the page's root
(`data-nd-page-scrollbars`: one written once a table was judged left the band at the bar before, and
over a bar that took no room a table turned on every frame), off a box of its own laid out in the
page's body where a stacked table is first judged, and is none under overlay or hidden scrollbars,
WebKitGTK's default and the runner's, where there is no band. **And once for each ask on the table's box or a
box around it** (`data-nd-scrollbars`), off a box that asks the same, the widest of them the band's,
and one around a slot the table is drawn in is around it, though no ancestor of it:
a box that asks for the drawn bar draws one that takes room over a page whose own take none, and
held to the page's alone a table up to that bar over its least, in a panel that asks and scrolls
only while it is a table, turned on every frame, 59 turns in 60 in Chromium 150 and in WebKitGTK
2.52.4 with overlay scrolling on. A closed shadow root tells no script its slots, so a panel in one
is not seen from a table slotted into it, and the READMEs have the root's host make the same ask. A
table not yet judged is judged as a table is, so a table that
brings a scrollbar from its first draw turns once. Nothing else is learned from a box that moves: a
box a page narrows for a frame and gives back leaves the table to that box. `table-fit.spec.js`
holds the band's edges and the settling in a browser that draws its scrollbars, under a `height`, in
a page that scrolls, and both, and the settling a scrollbar later under a `height` in a panel in a
page, the table in the page's tree, in a shadow root in the panel and in a slot in it, where the
page itself is the one that scrolls, at a browser zoom of 67% too, which is what holds the slack, and
in boxes that ask for the drawn bar over a page whose own take no room,
and the settling over overlay scrollbars in a box that asks for the drawn one, its own, one
around it and both, the table in its tree, in a shadow root in it or in a slot of it. It holds the
band to the width
the scrollbar has at each zoom, and many stacked tables in a box that slides to one read of it for
each ask. **And both unrounded**: compared as whole pixels, the table's `offsetWidth`
against the box's `clientWidth`, a least of 609.15 was judged to fit a box of 608.6, both 609, in
WebKitGTK 2.52.4 at a zoom of 1.75, and the box scrolled a device pixel sideways with no tab stop. A
box within 0.005 pixels of the least may be judged either way, since Chromium 150 writes a computed
length to six figures; and WebKitGTK at a zoom tells a box's width up to a sixty-fourth of a pixel
under its layout, so there a box less than that wider than the least may stack (one as wide as the
least did, at 1.75). What the judgement cannot see is the engine's: at a few widths WebKitGTK 2.52.4
draws a table's last column a layout unit past a table exactly as wide as its box, a Japanese
table's 0.75 pixels over its least at a zoom of 1, as the same table under `auto` does at the same
widths. Where scrollbars take no room, WebKitGTK's default, the box scrolls a pixel sideways.
**Where they take room it scrolls a scrollbar and a pixel**, with overlay scrolling off: where the
box ends just under a half pixel and the column just past it, the two round a pixel apart, that
pixel brings a scrollbar along the box's foot and that one a scrollbar down beside it, and the table
is not laid out again in what they leave. The docs example in a box of 607.47 at a zoom of 1 (its
least 544.34) scrolls 22 pixels sideways and 21 down, its last column and its last row under the
scrollbars until a reader scrolls them, and stays a table, since its room still holds its least; at
1.75, the zoom said (540.49), 13 and 12 in a box of 598.55. **Less than a scrollbar past its least
it is stacked instead**, though its box holds its least: what the two scrollbars leave of its room
does not, so it is stacked where its box is next heard, and stays stacked until its box holds the
band; drawn fresh there, it is laid out as a table first, as any table not yet judged is. The docs
example is stacked so in a box of 544.48 at a zoom of 1 and of 540.85 at 1.75. **Reached from a box
at which it already scrolled a scrollbar and a pixel**, a box at another such width scrolls only a
pixel, with at most the scrollbar along its foot, and the table stays one, less than a scrollbar
past its least or more (the docs example from a box of 569.48 at a zoom of 1, at 544.48 and at
589.48). Swept a sixty-fourth of a pixel apart, each width reached from a box of 1280, every width
from the least to 90 past it at which the docs example scrolled a pixel with overlay scrolling on
was stacked with it off where it was less than a scrollbar past (five at a zoom of 1, four at 1.75),
and scrolled a scrollbar and a pixel where it was not (110 at a zoom of 1, and 128 at 1.75). Swept
at boxes 45/64 of a pixel apart from the least to 90 past it, up to four of the 125 or so widths at
which each docs table was judged a table drew its last column past its box at a zoom of 1 and up
to seven at 1.75 (none of the one under a `height`, whose box scrolls down already), and `auto`
at as many or more; none on the device-pixel grid, and none in Chromium 150 with its scrollbars
drawn. It is said rather than mended: clipping such a box would have to tell the
engine's pixel from a column a reader widened past the box, which must scroll, and the suite runs
Chromium, which does not draw it. **The least
is laid out only when what sets it changes**: at
enhancement, as rows, words or `hidden` change inside it (a `MutationObserver`), and as a fold in a cell opens or closes: a `Disclosure` is `<details>`, whose
`open` is all a reader's click changes, and not heard, a table judged a table scrolled sideways once
a fold holding a fragment of code was opened, and one drawn with it open stayed stacked once it was
closed, in WebKitGTK 2.52.4 and Chromium 150; and as a face loads, once the face set is `ready`
again, where a face came or went: WebKitGTK 2.52.4 fires `loading` and never `loadingdone`, so a
table that waited for that kept the least it measured in the face before, and it fires `loading` for
each face a page draws at every change of its resolution, taken from its memory, `ready` already
resolved, so the faces loaded are compared, not counted, since one taken off and another loaded
under its name leave as many, and with them the ones that failed, once none loads: WebKitGTK lays
words out in a stand-in while their face loads, and on a page served without the typefaces a table
measured in it kept a least over 20 pixels short of the one it has in the next of the family, and
scrolled sideways where 0.4.3 measured it again, and it says `error` of a face with `font-display:
swap` for as long as that one loads, so a failure is the set's to say and not the face's; and as the
zoom changes, a window's `resize` at another
`devicePixelRatio`,
since WebKitGTK lays words out at the zoom it draws them at (the docs example's least was 544 at a
zoom of 1 and 555 at 0.75 in 2.52.4) and its `resolution` query does not move with it; and as its
page says another zoom on its root (`data-nd-page-zoom` and `--nd-page-zoom`), which sizes every
glyph whose attribute is `1em`, a `Tag`'s, an icon in a `Button` and a choice control's among them,
and resizes no box: Noctua Central says it a round trip after WebKitGTK's own `resize`, so a table
of `Tag`s with a check, measured at that `resize`, stayed a table in boxes up to six pixels narrower
than its least at 1.75 and scrolled sideways, in WebKitGTK 2.52.4 and Chromium 150 alike; and as its
root's `style` sets another text size, with which a table's least grew from 544 to 680 and, not
compared, it stayed a table in a box of 600 and scrolled sideways. The root's attribute and its
`style` are heard (a `MutationObserver`), and the font the table inherits, read as longhands since
Chromium 150 writes the computed `font` shorthand as nothing on a page that asks for tabular
figures, the zoom said, and whether it is said, are compared, so a page that writes other properties
on its root lays nothing out. **Nothing but the box is read where the box is heard**, its sizes and
its own padding and borders (and, at a box of none alone, whether the table is drawn, below), on every frame
of a drawer that animates, so a font changed anywhere else, by a media query of the page's that
steps it, a reader's own text size or a class around the table, and a zoom said on another element,
are measured where the table is drawn again or something else that sets its least changes: compared
where the box was heard, they were a style read on every frame for a case Noctua Central does not
meet. Nor a CSS `zoom` on an element around it, which WebKitGTK lays words out at as at a page's
zoom (under a `zoom` of 0.8 on the page's body the docs example's least went from 544 to 586 in
2.52.4, and the table stayed a table in a box of 560 and scrolled 25 pixels sideways): followed, it
was a rect and a style read on every delivery, for a page that zooms an element of its own, which
Noctua Central does not. That is a limit: a page zooms its window or says its zoom on its root, and
a table under a CSS `zoom` that changes keeps the least it measured until something else that sets
it changes. **A table that
is not drawn lays nothing out**: enhanced or changed under a `display: none`, a closed panel, a
drawer's page that is not shown or a tab that is not chosen, it is measured once it is shown, where
its box is first heard, and nothing around it has it read before, a `resize`, a write on the root or
a face told (`again`): asked, 166 tables in closed folds held WebKitGTK 2.52.4 for 310 milliseconds
at each step of a window's resize, where 0.4.3 took 2. Read there, its least is not a number, which
fits no box and is never measured again: a table enhanced so stayed stacked in a box of 1280 once it
was shown. **But the Tab key reaches a table in skipped content** (`content-visibility: auto`),
whose box is heard only once a reader is near it: what makes it a stop or none is the one read
`enhanceTables` makes, and one a few pixels too wide in the face it was enhanced in kept the stop it
was served with once its own face had come and it fitted, so Tab went to a box with nothing to
scroll and then nowhere, as the stop was taken off under the reader. So once the faces are ready the
boxes of the tables not yet measured, and drawn by `checkVisibility`, are read again together, once
for each set of faces, and no table is laid out at its least for it; `table-fit.spec.js` holds the
stop, that count and that a closed fold's are read by nothing. **And one hidden once judged keeps
its verdict**: its observer tells a box of none, and judged on it a table a pixel or a scrollbar
wider than its least was stacked as it was hidden and, shown again in the same
box, stayed stacked short of the band, in Chromium 150 with its scrollbars drawn and in WebKitGTK
2.52.4 with overlay scrolling off; a `Tabs` panel is hidden so. A box of none is judged only where
the table is drawn in it, which is read there and nowhere else, so a box a page narrows to nothing
stacks it; `table-fit.spec.js` holds both in a browser that draws its scrollbars. The box's
width comes with each resize, from the one `ResizeObserver` every `fit` table's box is heard by, so
a drawer that animates is a comparison per frame and a write only where the answer changes, and
nothing walks the document. **One observer, so a delivery lays the page out once for every table
in it**: every box is read, every table whose least is not known is laid out at it and read back
together, every verdict is written, and then every box is measured; and a change that reaches many
tables in one task, a face that loads or a cell a page writes in each, measures them together in a
microtask, before the frame is drawn. Each heard by an observer of its own, a table was laid out at
its least after the one before had written its verdict, a layout of the page for each: 200 tables of
the docs example were drawn first in 1.1 to 1.5 seconds in Chromium 150 against `auto`'s 0.3 to 0.4,
and in 2.3 against 0.6 in WebKitGTK 2.52.4 at a zoom of 1.75. Together, Chromium 150 draws them
first in 0.5 to 0.8 seconds against `auto`'s 0.24 to 0.38 and turns them all in 140 to 210
milliseconds, what turning them by hand with no script takes (130 to 180); WebKitGTK 2.52.4 at 1.75
draws them in 1.5 to 1.7 against 0.74 to 0.88, and turns them in 0.6 to 0.9 against 0.44 to 0.6 by
hand. What is left is the layout at their least and the layout of a stack, which `auto` does not
draw. **A draw reads nothing it does not need**: the boxes of `fit` tables one after another are
measured together once each is enhanced, before any one's verdict, and not each after its own
writes, the faces' `status` is asked once and not for each table, and once no table of that task is
left to write, the font and the faces a least was measured in are read before the tables are taken
off it, each of which worked the page's style out again, and a table not judged yet is left the
table it was measured as. Asked by the first table before the others were written, that `status` had
WebKitGTK 2.52.4 take 1.6 to 3.6 seconds to enhance 166 tables with a menu and a total put in the
page in one go, where it takes 0.3. So the 200 are drawn first in 0.26 to 0.34 seconds in Chromium
150, and in 0.85 to 1 in WebKitGTK at 1.75, and a draw of Noctua Central's page of commands takes
0.39 to 0.44 seconds to be drawn, where it took 0.53 to 0.63. **A table that is not `fit` is
measured in its own turn, before its totals are written again and its tools are shown, and the `fit`
ones before it are measured before it is written**, each as in 0.4.3: where scrollbars take room,
WebKitGTK 2.52.4 lays a box out for the read with the scrollbar along its foot and no height for it,
so a table wider than its box is drawn with a second scrollbar, down, over its last row, until
something written after the read lays it out again, its own total, its own tools or the next table
of the call. Measured together with the `fit` ones, once all of those were written, the
documentation's tables at widths from 300 to 900 pixels, in each of the three layouts, were drawn so
in 112 boxes of 1,242 at 96 dots an inch, and in 469, 420 and 257 at 120, 144 and 168, where 0.4.3
drew 12, 424, 332 and 172 so and these are 12, 423, 332 and 172. So `auto` and `scroll` cost what
they did in 0.4.3: 166 of the documentation's tables put in a page in one go take WebKitGTK 2.52.4
1.9 seconds to enhance, and 1.3 as `fit`, where 0.4.3 took 1.9 for either. `table.spec.js` holds the
order. **What is around the tables is heard once for all of them**,
from the first enhanced to the last released (`hearPage`): the faces, the window's `resize` and the
root. An engine empties the microtasks after each listener it calls, so tables that each heard them
by a listener of their own were measured one at a time at every one: Noctua Central's page of
commands, 166 tables, opened first in a fresh window at 96 dots an inch, was drawn after 4.3 to 4.6
seconds and answered a key 1 to 2 seconds late, and moved to 144 and back it was drawn next after
3.8 to 4 and answered one 1 to 1.1 late; heard once, 0.9 and 0.6 to 0.9 seconds, and a key within
0.02 and 0.16 (WebKitGTK 2.52.4, debug builds, three windows of each). `table-fit.spec.js` holds the
order of that work: every table set to its least before any is taken off it, as it is first drawn,
as a cell is written in each, as a face comes and as the window is zoomed, and every verdict written
before any box is measured; and that no table is laid out at its least where a page is told of faces
it was measured in, as WebKitGTK tells them, that a draw is three layouts however many tables it
holds, and that the page is let go with the last. Where it writes, the box is not heard
again until the next frame, since the verdict changes the box's height inside the delivery that
heard it, and the window would hear an undelivered notification; and so it is where the table is
laid out at its least there, which may resize the box too (a fresh table under a `height` in a
panel and a page that scroll only for its drawing as a table took a scrollbar into its box, 399
pixels wide to 389, in Chromium 150 with its scrollbars drawn). **That covers its own box alone**:
the verdict resizes every box around the table inside that delivery, so a page's own observer on
one of them is told so (`ResizeObserver loop completed with undelivered notifications` on the
window) at a turn of the verdict, at most once a turn, in Chromium 150 and WebKitGTK 2.52.4 alike:
with one on the page's body, five over seven turns in Chromium and seven in WebKitGTK, and on a box
the page sizes around the table, none in Chromium and seven in WebKitGTK. **So is any other
observer whose box the verdict resizes, another table's among them**: where scrollbars take
room, a turn that brings or takes the page's scrollbar resizes every box across the page, and a
page of a `fit` table and a second table, `fit` or `auto`, with no observer of its own was told so
at each of four turns in Chromium 150 with its scrollbars drawn, and at none with them hidden. An
`auto` table alone tells none, as in 0.4.2. Written after the delivery, the verdict would be drawn a frame late at every
turn, a table that does not fit scrolling sideways for that frame, so the limit is said rather than
paid for, and `table-fit.spec.js` holds it to at most one a turn, none while the verdict holds and
none around `auto`, with a page's observer and with a second table's. **A table drawn again as it was keeps
what it measured**: a page that draws a region again releases and enhances every table in it, so
`releaseTables` keeps a copy of a `fit` table, and `enhanceTables` takes its least back where the
table is the copy (`isEqualNode`), drawn in the faces and the font that least was measured in, at
the zoom its page said then and at its zoom, and lays out only one that changed. It keeps its
verdict as well, until its box is first told (judged as it was enhanced, on the box's `clientWidth`,
which is rounded, a box within half a pixel of its least was judged the other way and back on every
draw). **What another component writes inside it is in the copy**, and an `Info`'s marker,
shown as it is enhanced, sets the least, so it comes back as it went only where the page releases it
before what it holds and enhances it after (`releaseTables` first, `enhanceTables` last): released
and enhanced in the same order as an `Info` or a `Tooltip` it holds, either first, a table was laid
out at its least on every draw, and enhanced before an `Info` it is measured again as the marker
shows.
**While it is a table its least is its longest words**: a column's heading wraps at its words in
place of `nowrap`, and nothing in a cell breaks inside a word (`break-word` on each cell and what it
holds, a fragment of code's `anywhere` included), since `anywhere` takes a column's least to a
letter and a table of columns a letter wide fits every box and stacks in none. **A column's heading
holds a run of a language written with no spaces whole** (`keep-all`), since such a run breaks
between any two characters on its own, and a table of Japanese columns fitted every box down to 369
pixels with a heading of six characters on six lines. **A value breaks where its language breaks**,
as under `auto`: held whole, a Japanese sentence in a value took a table's least to 888 pixels in
Chromium 150 and 1086 in WebKitGTK 2.52.4, against 647 in both broken as Japanese breaks, the
sentence on four lines in a box of 700; and WebKitGTK's `keep-all` breaks after neither 、 nor 。, nor
at a hyphen or a dash between letters (`INV-0044` is 71 pixels there and 37 in Chromium), so a least
of held values was the engine's. A heading of words joined by a hyphen is held whole in WebKitGTK,
as `nowrap` held it in 0.4.2. It wraps so at every width while the table is one: a heading of
several words over a column narrower than they are, as one of `fit` width under short values is, is
drawn on several lines in a box of 1280 where `auto` draws it on one. A row's heading is a value and
keeps its `wrap`. A pinned column is `sticky` while it is a table, as `auto` gives it back in its
query: a heading with a resize handle is `relative`, to place the handle, at a weight over the
pin's, and its pin read as an offset that stood it over the next heading. **Stacked, a value breaks
where it must** (`anywhere`, and `nowrap` wraps, and a `truncate` value keeps its cut), so one with
no break in it, a path or a hash, stands in the box under its column's `label`. **Its box is a stop
while it scrolls either way**, down under a `height` as well as sideways, and only then. With no
script `fit` is `auto`, its selectors beside `auto`'s at their weight. What does not move it: a
column a reader resizes, whose width is a preference laid out between the least and the most, and an
attribute of the table's own changed while it is enhanced; a table that changes its layout is drawn
again. **Nor a class, a style or another attribute a page changes inside it while it is enhanced**, a
`colspan`, a `wrap`, a density or rules among them, which the observer does not hear (it hears only
what the script and a reader change in place, and the pins write `class` and `style` on every
resize) and the copy a
draw compares with already holds: a value a page's class drew at eight times its size, added in
place, left a table 938 pixels at its least judged a table in a box of 800, and drawn again it
kept that. So a page makes
such a change while the table is released, between `releaseTables` and `enhanceTables`, where the
table is not its copy and is measured again; the three READMEs say so beside `releaseX`, and
`table.toml` above `fit`. `table-fit.spec.js` holds each, and every table on the page, one of them
in Japanese, laid
out as `auto`, `scroll` and `stack` to 0.4.2's band (`tests/browser/table-0.4.2.css`), every
longhand of every part but a colour, and driven as 0.4.2's script drove it
(`tests/browser/table-0.4.2.js`): a table that does not ask for `fit` is measured on its box's
widths alone, as in 0.4.2, so its pinned columns are painted again where 0.4.2 painted them.

**No prop value names a domain.** `TableRow.emphasis` is `subtle` or `strong` — **weights, not
meanings** — answering *where does this section end* and *which line is the answer*: a subtotal
and a total in a ledger, a regional count above a fleet-wide one, a baseline above the run it is
compared to. Values named `subtotal` and `total` would put accounting inside a component that has
nothing to do with accounting.

**Table layout rules, each a mechanism that fails silently:**

- **Nothing is ever hidden two ways.** A column hidden by `visibility: collapse` on its
  `<colgroup>` *and* by `hidden` on its cells makes automatic table layout take the next column
  with it.
- **A declared column width is a preference.** It must not switch the table to
  `table-layout: fixed`, where every column that declared no width takes an equal share and one
  drag resets all the others. The dragged column grows, and the rest share what is left.
- **The heading row matches the leading cells a row draws.** A row draws its own leading cells for
  a choice control or an expander; the runtime inserts the matching `<th>`, and a browser test
  walks every table checking that each heading starts where its own cell starts.
- **A stacked layout never sets `display: block` on the `<table>`**: its `<caption>`, a
  `display: table-caption` box, then has no table to caption and shrinks to its own `min-content`.
- **A variant stage disables three things before a specimen can size itself**: `container-type`
  (which is `contain: inline-size`, so the scroller's intrinsic width is zero), the scroller's
  overflow, and the table's own `inline-size: 100%`. Any one left in place turns every `width`
  variant into an empty box.
- **The un-stacking container query restores alignment** as well as `display`, `padding` and
  `position`. The stacked layout flattens every cell to `text-align: start`, and a `numeric` column
  left flattened is invisible in review: the words move to the end and the values under them do
  not.
- **A `colspan` is one child and several columns.** The runtime and its test count columns, never
  children; counting children reads a two-level heading as a head one cell short, and every word
  lands one column right of what it names.
- **A spanning heading has to be true.** A top level that describes none of the columns under it
  teaches a reader to ignore top levels.

### Specimens and variant grids

**A specimen is the component, not a bare element with one attribute.** Everything here is painted
by compound selectors — `.nd-button[data-nd-variant="solid"][data-nd-tone="danger"]` — so a
specimen carrying only the prop under test matches no rule and draws the browser's own grey
control. A specimen carries every enum prop at its default, then the one under test; bools are
excluded, because `aria-pressed="false"` is meaningful and would state the opposite of the
contract. **A void element cannot hold its own picture**: an `<input>` closes itself and the figure
lands beside it, so a rule written for a part inside the component's root misses on a form
control. A replaced `<meter>` never renders fallback content. **A rule enforced in one of three
call sites is not a rule.**

**No two values of one prop may draw the same picture**, asked of every component page. The
fingerprint reads the platform's own `::-webkit-*` parts, because `<meter>`, `<progress>` and a
range `<input>` are painted there and nowhere else. `variants = false` is how a prop says its
values cannot be told apart in a still picture (a comparator, a band, a scope, a computed total),
and a prop may carry its own `specimen` where the component's cannot show it: `align` needs a
value short enough to have room to move, `wrap` one long enough to break.

## Icons

How the icon set is built, and why its shape is what it is (`NOCTUA.md §9.5`).

- **The drawings are vendored by hand** at a pinned tag under `assets/icons/<source>/`, beside the
  upstream licence and a `SHA256SUMS` recorded when they were fetched. The build reads them from
  there — no network, no Node — normalises them (the `viewBox` taken off the wrapper, no `id`,
  `class` or `style`, `fill` and `stroke` only where the value is `currentColor` or `none`), and
  emits the constants, the modules, the manifest and `assets/icons/ATTRIBUTION.md`.
  `cargo xtask check` verifies every drawing against its checksum.
- **A source may be swept.** `spec/icons.toml` declares a `[source.*]` with `sweep = true`, and
  every drawing in its directory becomes an icon named after its file. An `[icon.<name>]` table is
  only for what a filename cannot say: a deliberate rename, a hand-written `doc`, or
  `paint = "fill"`. **A table claims its file**, so `close` ← `x.svg` produces `close` and no `x`.
  In a source that is not swept, a drawing nothing declares fails the build.
- **An icon carries upstream's name unless this system renamed it on purpose**, and every rename
  records its reason in the spec.
- **The weight is `spec/icons.toml`'s `stroke_width`.** Both `Icon` bodies write it as an
  attribute, and `icon-glyph.css` names it twice, in the rule for a WebKit zoom a page says, which
  is keyed on that attribute. `the_weight_at_a_zoom_a_page_says_is_the_spec_s` holds the sheet to
  the spec, so a weight changed in one place alone fails `check`.
- **`Icon` takes a drawing.** In Rust it is an associated `const`, `IconDrawing::CHEVRON_DOWN`; in
  JavaScript it is one module per icon,
  `import { chevronDown } from "@noctua-world/design-tokens/icons/chevron-down.js"`. A typo is a
  compile error, and an import path that names no icon fails before a type checker is consulted.
- **The payload claim is measured.** `cargo xtask check` builds
  `crates/noctua-design-icons/examples/one_icon.rs` in release and reads the binary: the icon it
  draws is in it, and three it does not draw are not. `tests/browser/bundle.spec.js` does the same
  on a real esbuild bundle and caps its size. A third gate refuses any importable aggregate of
  drawings: the measurements prove the property, and that gate keeps the shape that makes it true.
  **Do not add a barrel module or a re-export of the whole set.**
- **`dist/icons.json` is the catalogue, and no page fetches it**; a browser test asserts so. It is
  what an icon picker or a tool reads at run time: lazy, cacheable, outside every bundle. In Rust
  the equivalent is `ALL` and `IconDrawing::parse`, behind the `catalogue` Cargo feature, which
  only the documentation site enables.
- **A script never carries a drawing.** It clones a `<template>` the component rendered, or the
  component renders both drawings and the state picks one.

## Theme and language

The details behind `NOCTUA.md §9.6`: the bootstrap, the message catalogue, and how the site
resolves a reader's language.

**The bootstrap** is emitted by `crates/noctua-design-emit/src/theme.rs` and carries all five of
the section's lessons. Lesson 3 is a test to write, not a hope: wherever a writer and a reader
share a storage key, assert that they agree on its name.

**A sentence a reader sees is a message even when it lives in a contract.** A contract carries
prose that becomes the doc comment in both languages — its guidance, each prop's `doc`, the
keyboard contract, the accessibility notes — and the site renders the same strings in every
locale. So `component::derived_messages` derives them into the catalogue, and the cross-locale
check demands a translation for each. English is written once, in the contract, where it is also
the doc comment; Portuguese is written once, in `spec/i18n/pt-BR.toml`.

**The pseudo-locale is a test, not a screenshot.** `qps` brackets and lengthens every message, so a
page rendered in it shows unbracketed text exactly where something bypassed the catalogue
(invariant 11).

**The site is built once per locale**, one directory each, at `<locale>/<slug>/index.html`, so every
asset path is one constant and no page is half-translated. The header's language control navigates
between the pre-built pages and offers the locales and **Automatic**, the default, which follows
`navigator.languages`. Anything a *script* writes takes its wording from a `data-` attribute, never
from a string in the script.

**A URL that names its language is a shared link, and it wins.** Automatic redirects only when the
reader followed a link inside the site, or when the document is a door (`/` and `/<locale>/`, which
exist only to send a reader somewhere). The test is a fresh `navigate` **and** a same-origin
referrer: a reload sets the referrer to the page itself, so the referrer alone would bounce a
reader out of the language they chose, and `back_forward` sets it to wherever they came from, so
Back would send them forward again.

**The resolver never builds a URL.** The destinations are written into the inline script at build
time, one per locale, and it picks from that table, so neither a stored value nor a
`navigator.languages` entry is ever concatenated into a path. Unrecognised input resolves to the
default, and an automatic match against nothing means *stay where you are*: both directions fail
closed (`NOCTUA.md §2.4`).

**A locale nobody is offered is not a reader's.** Automatic resolution applies only where the
document's locale is one the language menu offers. `qps` is not: it exists to break layouts
during review, is absent from the menu and from every link, and is reached only by typing it. It
is a routed locale like the other two, browsable link by link, and a row in the width sweep, which
is where a layout that fits only because English is short shows up.

**A word wider than its box breaks at a hyphen only where a page asks.** A heading, an option's
name and its detail keep `overflow-wrap: anywhere`: at a width of their own it breaks a word only
where the word is wider than the line, exactly where `break-word` does, and it alone keeps their
least width at a letter, which a box sized by what it holds reads (`break-word` there stood a
heading of the `Heading` page's variants 7 pixels past its stage at 320, in pt-BR). A page that
asks, `data-nd-page-hyphens="auto"` on an element around the components, has the three
`hyphens: auto`, so the engine breaks such a word at a hyphen in the element's `lang`, and the
`Code` in them `hyphens: manual`, since a hyphen drawn in code is a character the code does not
have. Only that `Code`: the rule is gated on the three inside the ask, not on the ask alone, which
drew every `Code` under it `manual`, a page's own prose included, where the page's own `hyphens`
reached it with no ask. It is asked for because the engine then also hyphenates a word at the end
of a line that it carried whole before, wherever it has a dictionary for the language. Neither the
Chromium the suite runs nor WebKitGTK 2.52.4 with no `hyphen` dictionary installed has one, and
both draw every part as without the ask, so nothing here shows where a word breaks:
`hyphens.spec.js` holds what each part is given, asked on the root and around one example, that
every other `Code` under the ask inherits the page's own `hyphens`, and that no part's least width
moves. The ask is told in the three READMEs and, in both languages, in the docs of `Heading`'s
`children`, `OptionItem`'s `label` and `Code`'s `children`.

**A scroller's bar is the engine's unless a page or the box asks.** `dist/theme.css` gives every
scroller the thin bar in the page's colours, as 0.4.3 did, and `scrollbars.spec.js` holds a page
that asks nothing to what 0.4.3's rules draw (`tests/browser/theme-0.4.3.css`). WebKitGTK draws that
bar in
the screen's pixels and reads no `thin`: at 96, 120, 144 and 168 dots an inch it took 21, 17, 14 and
12 of the page's pixels with overlay scrolling off, and its overlay thumb was 3 device pixels at all
four. An engine draws `::-webkit-scrollbar` only where both standard properties are `auto`, so
`data-nd-page-scrollbars="drawn"` on the root, or `data-nd-scrollbars="drawn"` on one scroller, sets
exactly that, behind `@supports selector(::-webkit-scrollbar)`, and the theme's bar is
`--noctua-space-2` in the page's pixels: 8 at every scale in Chromium 150 and at those four
resolutions in WebKitGTK 2.52.4, its thumb as wide, 8, 10, 12 and 14 of the screen's. WebKitGTK
rounds a bar down to a whole one of those, so a screen that is not at one of the four exactly gets a
little less: 7.3 where the page is zoomed by 1.4976, as an X server asked for 144 dots an inch says
of itself. **Its thumb is never shorter than `--noctua-space-8`**, set with the physical
`min-height` and `min-width`, of which an engine reads the one along the bar. Left to the engine,
the thumb of a box whose content is many times its size was as long as the engine's own bar is
thick: 21 of the screen's pixels in WebKitGTK 2.52.4 at every zoom, so 21, 16.8, 14 and 12 of the
page's at 96, 120, 144 and 168 dots an inch, overlay scrolling on and off alike, and 17 of the
page's in Chromium 150. With the rule it was 32 at all four in WebKitGTK and in Chromium at a scale
of 1 and 1.75; `scrollbars.spec.js` holds it in Chromium. A track shorter than the least draws no
thumb, as each engine does under its own. **A page's own length for its thumb wins.** A page written
for 0.4.3 may set both standard properties to `auto` and give `::-webkit-scrollbar-thumb` a least of
its own, asking nothing: a rule of the system's for each axis's thumb outweighed that one and, with
nothing to read, computed to `auto`, so a thumb of 60 pixels fell to 17 in Chromium 150 and to 21
and 12 in WebKitGTK 2.52.4 at 96 and 168 dots an inch. So the least is one rule in a layer, whose
value where nothing asks is `revert-layer`: a page that asks nothing draws the length it gives its
thumb wherever it writes it, and under the ask a page's own wins but in a layer named before the
system's sheets. `scrollbars.spec.js` holds each case. The ask sets a length the thumb's plain rule
reads, `--nd-scrollbar-least`, and names itself in no thumb's rule: a rule for a part of any
element's bar is tried on every element an engine styles, and with the ask on both thumbs' and the
corner's, each climbing to the root for it, a page of 166 tables that asks nothing took WebKitGTK
2.52.4 124 milliseconds to lay out at another width where 0.4.3 took 116. It takes 119 now, the
corner's rule a selector for each ask, and a test in `appearance.rs` holds both.
`data-nd-scrollbars="engine"` gives one box the thin bar back. **Where no palette resolves the drawn
thumb is mixed from `currentcolor`**, the ink of the scroller's own words: around the one part of a
page that names a palette the system's ink is no colour, and mixed from it with nothing in its place
the thumb was none either, so a bar asked for there was an empty strip in both engines, the window's
too, where the page had the engine's own until it asked. Not the grey a selection falls to there:
the words' ink follows a light page and a dark one, and at the thumb's share the grey stands 1.3:1
from white where it stands 1.8:1. **The ask names that ink** (`--nd-scrollbar-ink`) and 0.4.3's own
two rules for the thumb read it where the token resolves to nothing: where nothing asks there is
none, so a page that asks nothing has the thumb 0.4.3 gave it, and a scope inside a box that asks
keeps its own ink. `scrollbars.spec.js` holds it on both, at rest, under a pointer and under more
contrast, that nothing is drawn where nothing asks, and that where a palette resolves a box that
asks nothing, both standard properties `auto` by the page's own style, has 0.4.3's thumb at rest and
under a pointer. **A `Prompt`'s two boxes keep the
thin bar under every ask** (`prompt.css`, at no weight and after `theme.css`): WebKitGTK 2.52.4
reserves a box that scrolls nothing at its own bar's width and one that scrolls at the drawn bar's,
so under `drawn` the textarea's room grew by 13 pixels at 96 dots an inch and 4 at 168 once its text
ran past its height, the mirror's did not, and at 168 the two broke a line apart at 163 words and
drew the caret a line off. With the rule the two rooms were 21 and 21, 12 and 12, and 0 and 0 with
overlay scrolling on, and no line broke apart; `prompt.spec.js` holds both boxes at the thin bar
under the page's ask and a box's. **A list box and a frame keep it too**, with no weight in
`theme.css`: WebKitGTK 2.52.4 reads the rules of the bar of a `<select>` with a `size` or `multiple`
once, as it lays the box out, so after a page went dark a drawn thumb stood in the light theme's
ink, 1.04 to 1 on its ground, and one hidden at rest came back for no mark. And it draws a frame's
bar by the rules of the frame's element where the page in it draws none, and tells its scrolls to
that page alone, so one that asked for `auto-hide` never showed its thumb; Chromium draws a frame's
bar by its own page. `scrollbars.spec.js` holds both at the thin bar under every ask. **And
WebKitGTK reads an ask only as it makes a scroller's bar**: `drawn` or `engine` written on the root
or on a box already laid out, neither changed its bar (21 stayed 21 at 96 dots an inch, 12 at 168)
until the box was laid out again from `display: none`, and taking the page's ask off left the drawn
8; Chromium draws the bar afresh at once. So the READMEs say to write the asks in the markup a page
serves. **And beside a window's bar that takes room WebKitGTK 2.52.4 with its compositing on draws a
page that reads from the right as far left of where it answers the pointer as that bar is wide**: 8
beside the drawn one at 96 and 168 dots an inch, and 21 and 12 beside its own with overlay scrolling
off, on a page with no sheet of ours too. It draws none so beside an overlay bar or with its
compositing off, nor a box that scrolls inside such a page. Nothing a stylesheet says mends it, so
the READMEs have such a page scroll in a box or ask on its boxes. **And with its compositing off it
paints no page under a window's bar that takes room**: the strip was white under a red page and 30,
30, 30 under a dark one beside the drawn bar, at 96 and 168 dots an inch, and white beside its own
under 0.4.3's sheets, a dark page's too. A ground on the track mends it and is not written here: the
ground under a window is the page's to say, and `--noctua-backdrop` on the track covered the one a
page wrote on its root, which Chromium 150 draws there. The READMEs give a page the rule. **And in a
flex or a grid layout, however far out, a `Table`'s and a `Carousel`'s own root among them, it gives
a box the room of a bar along its foot only once all around the box is laid out**: a box as tall as
what it holds then lies past its container by the bar, or scrolls down by it. Under the ask, in a
window 820 pixels wide, all 13 code blocks that scrolled on the site's own page had the whole bar
cut off by their surface, and tables and carousels drew a second bar down their side; beside GTK's
own bar where it takes room it is so in 0.4.3 too. So a `CodeBlock` keeps the drawn bar's room under
the asks, out of its foot's padding (`code-block.css`), which `scrollbars.spec.js` holds to the
height of one with no bar, and the READMEs give a page `overflow-x: scroll` for the others, which
leaves the room under a table that fits. Under forced colours the drawn thumb was the window's white
on the window's white, a fill the system forces, so there the asks set `scrollbar-width: thin` and
the engine draws its own bar.

**`data-nd-scrollbars="auto-hide"` is the drawn bar with its thumb hidden at rest**: one more
selector in each of `drawn`'s rules, and one rule that hides. The engine draws the bar and moves it,
and `dist/scrollbars.js` says when a box is not at rest and nothing else: no element, no observer,
no style or layout read. It writes two marks, and the sheet hides a thumb under the first alone:
`data-nd-bars-heard` on the root it hears, a shadow root's host for a shadow root, and
`data-nd-bar-shown` on a box whose thumb shows. So the bar is the drawn one with no script; one call
for the document hears a box drawn after it, which is hidden from its first paint, and a page that
draws itself region by region calls nothing for a region. **A pointer is over every box on its
event's path** (`composedPath`), not over the ancestors of its target alone: what a slot holds
stands in the page's own tree, and the box that scrolls it in the shadow root around the slot. Each
is asked and marked by `Element.prototype`'s own methods, since a form answers `matches` or
`dataset` with a control of that name. **Where the root asks for the drawn bar and the body asks
too**, a window's bar is drawn by the body's rules and its scroll is told of the document, so the
script takes that scroll for the body's. A body that asks alone has the engine's bar along its
window, as where nothing asks, since the root's `thin` is the window's. **A mark changes a
registered property of the box, `--nd-bar-rests`, that nothing reads**: WebKitGTK 2.52.4 reads a
bar's rules again only where the box's own style changes, and a mark that changed none repainted
nothing. **It is not inherited**: over a box of 22,000 elements in one child a mark took 0.02
milliseconds of styling there, 7 where 25,000 were its own children, and 72 with it inherited. **And
it is not written where an engine carries a selection down**, asked as `base.css` asks it: a box
with a `::selection` of its own hands it to its children there, so Chromium 150 styles each of them
again at any change of the box's own style, and it paints the thumb without the property. `base.css`
gives each palette and each theme a selection, and a page may give any box one: written there, a
mark on a box that names a palette, with 4,000 rows of its own, styled the 8,000 elements it held,
and it styles the box alone. Nor may a rule tell every element to take its parent's selection, with
which any box was such a box. A fade needs a property the thumb inherits in transition, which styles
the whole box at each frame, so the bar comes and goes at once. **The thumb is hidden by
`visibility`, not by its fill**: a page's own thumb, its borders among them, is hidden whatever it
weighs, and `opacity: 0` hides none in Chromium 150. It shows under `:hover`, which both engines
keep on a pressed thumb the pointer has left, so a drag needs no `:active`. WebKitGTK 2.52.4 keeps
it on one let go with the pointer off it as well, until the pointer next moves, so that thumb stays
till then. And the second mark goes with a box a page copies, where no wait takes it off. Both are
told in the READMEs and mended nowhere. **The whole of the selector left of the part is one
`:where()`**: after a state on a scrollbar's part both engines read an `:is()`, a `:where()` or a
`:host()` on an ancestor as another state of the bar, and the rule never matches. **And `:host()` is
a selector of its own in the list**: within an `:is()` WebKitGTK does not read it again as the
host's mark changes. It never hides under `(prefers-contrast: more)`, nor where the engine draws its
own bar, under forced colours, in Firefox, and in a list box and a frame, which have the thin one.
What only WebKitGTK shows was measured by hand and is written in `scrollbars.spec.js`, which holds
the rest. The asks are told in the three READMEs, which `gates.rs` holds for every ask and value the
shipped sheets read, and for the limits of the drawn bar and of the one that hides itself.

## The documentation site

The rules of `docs-site/`, from `NOCTUA.md §9.10`. Its scope, build and open gaps are
`docs-site/README.md`.

**Every interactive thing on the site is a component from the catalogue, and there is one of
each.** A boolean is a `Switch` — `role="switch"` — never a `Segmented` of "Off" and "On": a radio
group asking a yes-or-no question tells a screen reader the wrong thing about what pressing it
means. A page that needs a control never gets a `<button>` with a class on it, nor a second
component for a control that exists: `Button { hide_label }` is the icon button.

**What a component owes its consumer ships from `dist/`, and `shell.js` imports it back.** What
stays in `docs-site/assets/shell.js` is the site's own furniture — the sidebar's own drawer, the
settings panel, the example frames with their viewport rig and implementation switch, the icon
gallery — and it ships nowhere. A countdown that a message owes every reader is the component's; a
control that raises the same message again is the page's (`spec/components/toast.toml` records the
split). The same line runs through a `Drawer`: `inert` and the focus it gives back are the
component's, and the control that turns an example's drawer is the page's, because the caller of a
component on this site is the page.

**The header is one line at 320px.** It holds the controls that are not settings — the drawer,
the repository, the language, the implementation switch — and the one theme menu behind a palette
icon, which holds at least the mode (light, dark or system), the accent, the saturation and the
interface-font toggle (`NOCTUA.md §7.7`). They are icons rather than words, and every one has an
accessible name. **It sticks to the top of the window, and the window is told so**: the root's
`scroll-padding-block-start` is the header's height, so a fragment's target, a control the focus
moves to and an option a list's keyboard walked to all stop below it, and a section's own scroll
margin is only the breath above its heading.

**Every page is also audited in a 320 by 240 window**, the desktop interface's smallest
(`NOCTUA.md §12.19`). There the interface's own components, and the window stand-ins their
examples sit in, are asked one more thing: whether a box that does not scroll cuts what they hold
off downward. Elsewhere on the site that is a technique (a stacked table's heading row, a scene's
ties), so the question is theirs alone. `tests/browser/touch.spec.js` holds every control they
draw, a focusable separator and region included, to `--noctua-target-min`.

**No page may scroll sideways at 320px, and the components bend to that budget.** `Segmented`
makes an icon-only item square, which is right everywhere except the header, where square items
push the row past 320px; so the header's bar states the exception — narrower, never shorter,
because the height keeps every control in the row on one centre line. **And not in a wider face
either**: a reader whose preload lost the race to the first paint is drawn in what the machine
falls back to, so `responsive.spec.js` walks every page at 320px in DejaVu Sans, and asks as
well that no row in the main column push what it holds past its own end, which a frame cuts off
rather than scrolls.

**One theme menu, and nothing duplicates it.** The example frame opens the *same component* to
theme its own stage, on the same floating surface. `position: fixed` is what escapes the frame's
`overflow: clip`, and the frame's bar carries the stacking rank while the menu is open, because a
panel inside a `sticky` bar paints at the bar's layer whatever it asks for. That panel is opaque
where the header's is glass: what would read through it is the examples it has just re-themed. It
offers exactly the settings `spec/theme.toml` marks `scope = true` — every one but `syntax` —
because a control offered where it does nothing is a control that lies.

**The sidebar's foundation block is translated; the component block never is.** Identifiers stay
English (`NOCTUA.md §2.1`), and a sidebar row is how a reader finds the thing they will type, so
`Heading` is `Heading` in every locale. A page generated from `spec/components/` is titled with the
component's name; a page grouping several is titled with the name at its head (`Tree`, `Search`,
`Avatar`, `Table`, `Lineage`) or, where its members share no name, with an English label
(`Inline text`), never with a translated word that names no component anywhere. Two types carry
the two cases, so the rule is checked rather than remembered. **A page's URL does not move when its
title does**: `/avatars/` and `/tables/` are links a reader may have kept. A rule, never a heading,
separates the introduction, the foundations and the components, because a heading among the
components would be a category.

**The sidebar's first entry is the front door.** There is no landing page: an overview of the
other pages is the sidebar written twice. `<locale>/index.html` is a redirect — a door, not a room
— and it opens onto `site::first`, the top of the sidebar, so the two cannot disagree.

**Pages are static files, and a second one is adopted rather than loaded.** Following a link within
one locale replaces `<main>` in place, so the sidebar a reader is navigating by stays at the
offset they left it. Every destination is an `<a href>` the build wrote, to a file that exists, so
with the script blocked every link navigates. The router copies what differs outside `<main>` —
the title, the description, the language menu's links and the sidebar's current row — from the
fetched document, so there is no second renderer to disagree with the first. **A link that crosses
locales is a full load**, because a document in another language has a different `lang`, a
different `dir` and a different word in every control. The router rests on the release contract
every runtime file carries, and on the language being resolved exactly once, in `<head>`.

**Every page has one shape.** There is one `DocPage`: a head with the title, a one-line lead and
**one complete, working example**, then an index of the page, then **When to use it · Examples ·
Every variant · Reference**, always in that order, so a reader who learns where the props table
is on one page knows where it is on the next. The head example comes before the explanation, and
it is keyed by page rather than by component, because a page holding six parts opens with the six
working together.

**The apparatus may not outweigh what it frames.** The contract folds into four sections, each
saying how much is behind it, and a collection page folds one section per part. A fold takes a
**real heading inside its `<summary>`**: closed, the title is all that is left of a section, and a
section with no heading vanishes from the outline a screen reader navigates by. A count in a
fold's label goes **inside** the translated message, never joined to its end.

**The examples and the variants are two different things, and a page needs both.** The variant
grid is derived from the contract — every value of every enum prop — so none is forgotten and none
disagrees with the component, but it cannot show a component in use: `Prose` means nothing without
a heading and two paragraphs inside it, and a component with no enum prop has no grid at all. The
worked examples are written, in `docs-site/src/examples.rs`, rendering the real component with the
call that produced it as its caption, and invariant 12 fails the build for a component or a prop
none of them reaches.

**`ThemeScope` has a component page, written rather than derived.** It is the one component with
no contract, because its props *are* the scopable settings and a second list could only disagree
with the theme model. It sits in the component block, and it is the only page carrying a rendered
scope, so the browser suite measures the whole theme layer against it: removing the page removes
that coverage.

**Documentation says what a thing is and what it does**, and nothing else — not what it is like,
not what it used to be, not why the taste behind it is right. A component summary opens on a verb
and names what a reader can do with it; a prop doc names the prop, then the values, then the
default or the constraint; an accessibility note states facts about roles and attributes. ARIA
roles, WCAG numbers, attribute names and what works with the script blocked stay, because that is
what the thing does. `crates/noctua-design-spec/src/prose.rs` enforces it under
`cargo xtask check`, over every contract field and both catalogues: it refuses an em dash, a
semicolon, a sentence over twenty-five words, capitals used as emphasis, a list of banned
constructions per language, and anything over the ceiling for its kind.

**Every scene is measured, and also looked at.** A component that draws its own layout gets a
geometric audit: `tests/browser/lineage-audit.spec.js` walks every scene on the `Lineage` page at
four widths in two locales and fails on nine geometric claims — overlap, air, a loose connection
end, a label over a face, clipped content, anything beyond the pan's reach, type below twelve
pixels, a portrait below sixteen, a label further than ninety pixels from its own line — naming the
scene and the two things involved. Every rule is proven by restoring the defect it names and
watching it fail. The audit is necessary, not sufficient: a person still looks at every example,
because what no rule measures — a name ellipsised by a card three pixels too short — is a claim
nobody wrote down.

### The example frame

**One abstraction hosts every example** — the mount point, the implementation swap, the viewport
controls and the reset — and a 3D example is a frame whose content is a scene of real elements, the
answer `NOCTUA.md §4` gave in choosing `CSS3DRenderer` over rasterising content to a texture.
**The frame belongs to the site**, not to the packages, so it has no contract; it has its own page,
`/example-frame/`, in the component block beside `ThemeScope`'s, because a reader who wants to
know what the controls beside an example do has nowhere else to look.

**One frame per example, on every page.** A frame is a viewport, and the question it answers —
*does this survive a narrow column* — is about one example; asked of thirty at once it is answered
for none. Every example and every variant grid has its own frame, with its own width, appearance
and implementation controls, and **the implementation switch appears only on a frame that can
honour it**.

**The controls are a rail on the trailing edge, and their axis changes with the width.**
`.nd-frame` is a two-column grid with a vertical `Toolbar` in the second column, **never folded
behind another control**: pressing a control to reveal a control is worse than the control. Below
the `sm` step the grid collapses and the rail lies down into a row, so a 320px stage keeps its full
width. **The markup therefore cannot name the axis**: `aria-orientation` decides which arrows walk
a toolbar, so the markup ships the ARIA default, true at the narrow width, and the script upgrades
it where the stylesheet stands the rail up.

**There is no code panel.** Each example carries its call as its `<figcaption>`, always visible: a
reader who has to open a disclosure to see the line they came to copy copies the wrong thing.

**Every demonstration on the site is in a frame, and the frame is built from components.** The
typography specimens and the icon gallery are examples in frames like everything else, and the
frame's controls are a `Toolbar` of catalogue components — one tab stop, with arrow-key navigation,
placed by a component's contract rather than by a stylesheet rule.

**The frame's appearance toggle is scoped to the frame.** It stamps a theme scope on the stage at
run time, so `dist/scope.css` re-resolves the contract there and every example under it obeys while
the page does not move. The stage **paints** the contract's surface as well as resolving it, and
only while it is scoped, so a frame at rest still lets the page's pattern read through. With the
script blocked there is no toggle and no scope, which is correct. It is a toggle, not a cycle,
carrying both glyphs and both names, because a control that does not show its own state cannot be
used, and it un-stamps from the published list (see "The scope model, and the rule everything here
descends from").

## The scene doctrine

`Lineage` draws its own layout, which makes it the one component where the design system is also a
drawing program. These rules bind it and **any future component that places its own boxes**;
`NOCTUA.md §9.15` states them in brief. Beneath all of them: **no length in a scene is a fraction of
something the fit can shrink without bound** — tuning fractions against the scenes being looked at
only moves the defect to the next scene, which picks a different cell.

1. **Type is never smaller than readable.** The two pitches are fixed token lengths: `scene.cell`
   across, and the taller `scene.row` down, because the air between two rows holds the brackets,
   their labels and the stems into each card. The fit may compress the across-pitch to **0.85** of
   it and no further; the down-pitch never compresses. Text, portraits, paddings and line weights
   are real lengths that layout never scales — only the `size` prop multiplies them, by a factor
   whose floor keeps the smallest text at twelve pixels. A scene that cannot fit **pans** instead
   of shrinking: the platform's own scrolling with no script, the camera with one. The camera's
   zoom magnifies the finished picture — a `scale3d` at rest, the camera's distance once engaged —
   and the pitches never see it.
2. **The camera mounts on an act, never on a glance.** A press, a key or focus mounts it; a pointer
   passing over the page does not, because hovering an example must change nothing. It *engages* —
   clips the field and takes over placement — only at its first movement, and folds the reader's
   scroll position into the pan then, so the picture under the pointer does not move by a pixel.
   Until then a scripted page and a scriptless one are the same page.
3. **A filter marks and never moves — except `isolate`, which removes.** `highlight` dims the
   non-answers in place, for a reader who must not lose their place, and its layout is the
   unfiltered one. `isolate` lays out the answering subgraph fresh: each removed connected group
   becomes one dashed ring carrying the count of people it stands for, and every bond that crossed
   the cut is re-aimed at the ring, keeping its kind, so the ring stands where those people stood.
4. **A connection's label sits just above its own line**, over nothing — or just below, where its
   free stretch is shorter than a cell, because a short stretch has a union mark and two card
   edges crowding the air above it. Never on the line; the audit's distance rule makes the pairing
   mandatory.
5. **The two layout engines are held to the blessed cases, never to each other.** `layout.js` is a
   hand transcription of `layout.rs`, and comparing the twins passes whenever both are wrong the
   same way. Both run every case in `spec/lineage/cases.toml`, and a disagreement names which half
   moved.
6. **A pass that moves pieces must not feed back.** The failure is a ratchet: centring jumps a
   figure onto its own union mark while separation resolves overlaps rightward only, and the loop
   between them walks a family across the scene a little further each build. So centring counts
   partners as kin only across rows, separation restores the row's mean, and the pass that seats a
   leaf partner beside its union moves only figures that are nobody's kin.
7. **The contract names every behaviour-carrying word.** A value that places, sizes or restyles
   anything — a `kind` that ranks two figures together, a synthesised id suffix, an attribute
   vocabulary two layers key on — is written in the component's own spec, or it does not exist.
   No unwritten word may resize geometry, and a specimen never fakes differences with attributes no
   scene emits: its stand-ins carry `sample-` names and a comment saying so.
8. **A line never passes through a card that is not its destination.** It outranks the crossing
   count: `seat_marks` puts every union mark between its partners, `flank_marks` pulls the nearest
   partner on each side flush against it, whoever stood between slides outside, and crossings are
   recounted afterwards. The audit enforces it geometrically: a run that penetrates a card deeply
   while both its ends are outside it fails the build, and every legitimate stem has one end inside
   its own card, at the centre it is drawn to.

## Publishing

How a release reaches GitHub, crates.io and npm. `noctua-central` depends on this repository by
path, with the git-tag form in a comment above (`NOCTUA.md §9.14`).

**A tag publishes everything.** `git push --follow-tags` is the whole release.
`.github/workflows/release.yml` packs `dist/`, the fonts and the vendored colour CSS into a GitHub
Release with attestations, and every published name carries this repository as a trusted
publisher — crates.io against `release-crate.yml`, npm against `release-npm.yml`, both matched by
filename — so no token is stored anywhere. **Renaming either workflow file silently breaks
publishing**, and the error does not mention the filename. Both are idempotent: a run that dies
halfway is repeated with `workflow_dispatch` for the existing tag, because "already published" is
the one failure each tolerates. `cargo xtask release` prepares the version.

**A breaking change takes the minor while the version is 0.x, and the major after.** Cargo and npm
read a caret on `0.3.1` as every `0.3.x` from it up, so a change a caller must act on, released as
a patch, reaches every consumer with no edit and no warning. **A value added to an enum prop is
one**: the generated enums are exhaustive and their `ALL` is an array of their length, so a caller
that matched every value or bound `ALL` stops compiling, and so does a TypeScript switch over the
union that ends in `never`. A patch asks for something new with a prop of its own, as `Table.fit`
does. A change a caller must act on is marked `!` after its type, or by a `BREAKING CHANGE:` footer
saying what a caller does about it, in its commit and in its pull request's title and body.
**Whoever merges by squash gives the commit that title and body**, because this repository's own
default writes the branch's commit messages as the body, and the subject of a branch of one commit
as the title: the body is read with
`gh pr view <number> --json body --jq .body` and piped into
`gh pr merge <number> --squash --subject "<its title> (#<number>)" --body-file -`, or both are
pasted into the merge dialog. A break seen only once its commit was pushed is marked by a later
commit of the same pull request, the release commit at the latest, rather than by rewriting a
pushed branch, since a squash commit made so keeps none of the branch's own messages; the pull
request's title and body are changed to carry it at the next push, its version and tag with them.
`cargo xtask release` reads every message since the last tag and refuses a version below the one a
marked change asks for. **CI judges the title and body before a merge takes them**:
`.github/workflows/pull-request.yml` runs `cargo xtask check --merge-message` at every push to a
pull request and every edit of its title or body, and refuses a title and body that leave out a
break a commit since the last tag marks, that name a version above that tag other than the one the
branch makes (any in the title, a tag such as `v0.4.0`, or one beside the word `release`), or that
hold a promise of a task flow's draft `xtask/src/promises.rs` refuses (The task flow says which
blocks, sentences and words it reads, and that it reads no others). Whoever merges judges the text
they pass the same way, with
`gh pr view <number> --json title,body --jq '.title + "\n\n" + .body' | cargo xtask check --merge-message -`.

**What is published**: `noctua-design` and the crates it depends on — `noctua-design-tokens`,
`noctua-design-icons`, `noctua-design-grammars`, `noctua-design-theme` and `noctua-design-lineage`
— `noctua-design-dist`, and the crates of faces, `noctua-design-fonts` and one
`noctua-design-fonts-<family>` for each sliced family; on npm, `@noctua-world/design-tokens`,
`@noctua-world/design-dist`, `@noctua-world/design-fonts` and `@noctua-world/design-react`. **The compiler is never published**: `noctua-design-emit`, `-spec`,
`-styles`, `-runtime`, `-i18n` and `xtask` stay `publish = false`, because a consumer inherits what
the system *is*, never what builds it, which is also why the published support crates carry no
dependencies at all. `-scratch` stays `publish = false` too: only tests reach it.
`grep -L '^publish = false' crates/*/Cargo.toml` lists what publishes.

**`dist/` ships as its own package**, because neither Cargo nor npm packages a file above the
package directory, and `dist/` sits at the repository root, where a consumer copying it wants it.
`crates/noctua-design-emit/src/dist.rs` copies it into `crates/noctua-design-dist/` and
`packages/dist/` byte for byte, and the drift check proves the three agree; never hand-edit a
copy. A component crate does not depend on the assets crate: writing files is the application's
decision, and a component that wrote one would be making it for them.

**The typefaces ship as packages of their own, and the split is a measurement.**
`dist/fonts.css` asks for every face at `../assets/fonts/<file>`, and `assets/fonts/` is above
every package as `dist/` is, so a registry consumer had every `@font-face` and no face. The faces
are already compressed and come to more than crates.io lets one crate hold, with `dist/` or
without it (`du -sb assets/fonts`, against the 10 MB a crate may be), so the cut follows the one
line `spec/fonts.toml` already draws: every `[[face]]` in `noctua-design-fonts`, and each
`[[sliced]]` family in a crate named by the last word of its family. npm has no such ceiling, so
`@noctua-world/design-fonts` holds them all and lists them by set in `fonts.json`.
`crates/noctua-design-emit/src/faces.rs` decides which face goes where and writes each crate's
library; a face is bytes and an emitted file is text, so `cargo xtask build` copies the bytes and
`cargo xtask check` holds every copy to its source and fails on a stale one, which a build never
deletes. Git stores a blob once however many paths name it, so the copies cost a checkout and no
history. **The path is the contract**: every crate writes flat, by the names the stylesheet uses,
into `assets/fonts/` beside the directory that holds `dist/`, and `examples/consumer-rust`
resolves every `url()` the shipped sheet writes against what the crates wrote. **A licence travels
with its faces**, as the Open Font License requires: each package carries the text for every
family in it and `ATTRIBUTION.md`, and a test fails on a licence in `assets/fonts/` that no
package carries. **A new sliced family is a new crate, made by hand**: its `Cargo.toml` and
`README.md` beside the others', its name in `release-crate.yml` and in `xtask/src/release.rs`,
and a trusted publisher on crates.io before the tag. The build fails, naming the directory, until
the manifest is there.

**By hand, the order matters**: a crate cannot be published before the crates it depends on are on
the index.

```bash
cargo publish -p noctua-design-tokens     # then icons, grammars, theme, lineage
cargo publish -p noctua-design            # after its dependencies are on the index
cargo publish -p noctua-design-dist       # independent of the rest
cargo publish -p noctua-design-fonts      # then -jp, -kr, -sc: independent too
pnpm --filter @noctua-world/design-tokens publish   # then design-dist, design-fonts, design-react
```

**Pack with `pnpm`, upload with `npm`.** `pnpm` rewrites `workspace:*` to the real version and
`npm` does not, so a package packed by `npm` ships a dependency nobody can resolve. A relative path
given to `npm publish` needs a leading dot-slash: without it, `packed/x.tgz` is read as the GitHub
shorthand for a repository.

**What stops a release before it starts is checked on every push**: `pnpm-lock.yaml` must name
every package in the workspace (`cargo xtask check` and CI's `pnpm install --frozen-lockfile`), and
every install script pnpm runs must be approved under `allowBuilds` in `pnpm-workspace.yaml`,
because pnpm treats an unapproved one as an error.

**Registry behaviour worth knowing.** crates.io rate-limits *new* crate names to roughly one per
ten minutes; a `429` there is a queue, not a refusal, and the crate is sometimes created anyway, so
read the registry before retrying. An npm account with `two-factor auth: auth-and-writes` and a
security key refuses `--otp` codes, so a manual publish runs in a real terminal, where npm can open
the browser. **npm has no 0.2.2, 0.2.3 or 0.2.4**, which exist only on crates.io; do not publish
npm releases to fill the gap.

**A package is proven only from outside it.** `examples/consumer-rust` reads `base.html` and asserts
every sheet it links is beside it: inside this repository the site copies the colour sheets from
`packages/tokens/vendor/`, so every test here would pass while a consumer's page had no palette at
all. Anything the packages owe is checked from a project that has only the packages. **It empties
each directory it writes before it writes it**: a sheet an earlier package carried would still be
beside `base.html`, and the gate would pass a package whose link a fresh checkout finds broken.
`check` leaves a file in each first, and fails where one survives the run.

## The platform's silent failures

How browsers behave, each of which has cost real debugging time here, and none of which logs
anything.

- **A `title` is drawn by the platform, never by the page.** Every engine draws one under a
  resting pointer as a hint of its own, in the toolkit's face and theme — WebKitGTK as a GTK window
  in its own face, one size under any page zoom — and Chromium and WebKitGTK read a `title` beside
  an `aria-label` as the description, so the name is said twice. Every icon-only control here
  writes its name into both. A page that names its controls elsewhere asks
  `data-nd-page-titles="none"` and runs `dist/titles.js`, which empties, under the ask, every
  `title` that is its element's own `aria-label`, and keeps it empty as a framework or a script
  writes it again; a `title` that says something else stays, and a page that asks nothing keeps
  every one. **Emptied, never taken off:** an element with no `title` is given the hint of the
  nearest element around it that has one, so a control whose `title` was removed inside a row
  titled with its full text drew the row's words, in WebKitGTK as a GTK window. The README lists every `title` the components write, and
  `every_title_the_components_write_is_in_the_readmes_list` fails on one it leaves out;
  `tests/browser/titles.spec.js` holds the ask.
- **An unregistered custom property reads back as its own source text.**
  `getPropertyValue("--nd-pitch")` answers `var(--noctua-scene-tilt)`, a string a script cannot
  compute with. Declare an `@property` for every custom property a script and the stylesheet
  share.
- **A syntax error anywhere in a `transform` list drops the whole declaration.**
  `translate3d(…) none` is not a list with a no-op in it: `none` is a value for the whole property.
  Assert that a computed `transform` exists at all.
- **`100cqw` inside a container's own declarations answers for the container above it.** An
  element that establishes a query container is not its own.
- **A rule inside `@media` or `@container` adds nothing to its specificity.** A rule that undoes a
  narrow-screen default has to win on order alone, so one extra `:not()` on the default makes the
  wide rule never apply, which looks like a query that does not match. Every restore pair is
  written at the specificity of the rule it restores.
- **Any child of a `display: table` box that is not a table part is wrapped in an anonymous table
  cell.** A `<caption>` given `display: block` becomes a cell one column wide, drawn under the
  heading row because a header group is laid out first — a stray cell rather than an obviously
  broken caption.
- **`[hidden] { display: none }` is a user-agent rule, so any author rule outranks it.**
  `[hidden] { display: none !important }` is the only `!important` in the stylesheet.
- **A `required` control the script has hidden makes the form silently unsubmittable.** The browser
  must focus an invalid control to anchor its bubble and cannot focus `display: none`, so an
  enhanced control puts the browser's own `validationMessage` on the element the reader sees.
- **`form.reset()` fires one event on the form and none on the controls inside it**, so an enhanced
  control keeps showing a value its native element no longer holds. And a script-created
  `<option>` has `defaultSelected === false`, so a reset deselects it and **leaves it in the list
  for ever**.
- **A rule written for a prop's default value is a rule on everything.** A
  `[data-nd-tone="neutral"]` rule added to make neutral "do something" repaints every figure on the
  site, including the ones whose shape deliberately removed it. The default is the resting state.
- **`overscroll-behavior: contain` on an axis the box does not scroll stops the page scrolling over
  it.** Name the axis.
- **With `box-sizing: border-box`, a box cannot be shorter than its own padding.** Blank space that
  has to be scrolled through is **content**, not padding; otherwise most of the travel is
  unreachable, and it still looks plausible in a screenshot.
- **Half of what a no-script page shows is a control some enhanced page hides**, and every sweep
  runs with a script. Ask again with the script blocked, as `material.spec.js` does.
- **`ch` is not a character.** It is the advance of `0`, so a fourteen-character word can be wider
  than `14ch`.
- **A flex item is never narrower than its longest word.** Its automatic minimum is its
  min-content width, so a row of words beside a marker pushes the marker past the row's end
  instead of wrapping, the day the words are drawn in a wider face or a longer language. Let the
  words break (`overflow-wrap: anywhere` lowers that minimum as well) or let the row wrap. **And
  grow words from their own width, not from zero**: `flex: 1 1 0` beside an item that grows too
  gets half of what that item leaves rather than its own width first, so a `Meter`'s name broke
  at every width beside a reading mostly empty. `side-by-side.js` measures that line.
- **A control whose height is not declared is its font size, line height and padding added up**,
  so two controls side by side agree only by accident, and a screenshot of either one cannot show
  it. Declare the height on the row, and measure the row rather than the control.
- **WebKit does not zoom a font size declared on an SVG element.** WebKitGTK zooms a page by the
  screen's dots per inch over 96, Noctua Central's window included where a person scales their
  text, and there a `<span>` and an `<svg>` given one `font-size` differ by that factor,
  `inherit`, `unset` and `revert` alike (Safari is the same engine, and was not measured). An SVG
  that declares none inherits a zoomed one, and `rem` and `px` are zoomed. Chromium zooms them
  all, so nothing the suite runs shows it: every glyph on every page was drawn at 1/1.75 of its
  text at a zoom of 1.75. **And it zooms the stroke width on the outermost SVG**, which the shapes
  inside draw in the drawing's own units, so every line was 1.75 times its weight there and a
  `Checkbox`'s tick a wedge. No stylesheet can read the zoom, so a page WebKit zooms says it, with
  `data-nd-page-zoom` and `--nd-page-zoom`; a glyph's box is then `1em` times it, and its stroke
  width, and the tick's, its weight over it (`icon-glyph.css`, `checkbox.css`). A component that
  gives a glyph a weight of its own says it over the zoom beside its rule, at that rule's weight
  and after it, so a page's own rule that beat it still does. Nothing reads `--nd-page-zoom`
  without `data-nd-page-zoom`, so a page that says neither is 0.4.0's, and every rule reads
  `var(--nd-page-zoom, 1)`, so the attribute with no zoom reaching it, as under a policy that
  refuses the inline style carrying it, keeps every glyph's box and weight: a bare `var()` is
  `unset` there, a box of `auto` and a line of 1. The attribute moves no breakpoint, so a page's
  own media queries in `rem` switch with the components' as in 0.4.1. A page that asks,
  `data-nd-page-breakpoints="px"`, has every component media breakpoint's twin in pixels ("A
  breakpoint is where it was under a zoom only where a page asks"), no container breakpoint, which
  WebKit reads at the zoom it reads the container's width at, and no breakpoint of the page's own:
  the bridge's and the `--noctua-breakpoint-*` tokens stay in `rem`, so the three consumer READMEs
  tell a page that asks to write its own media queries in pixels, and a page under a zoom its
  container queries in `rem` for a container sized by what holds it and in pixels for one it gives
  a length of its own, a `calc()` of lengths alone included, where one in `rem` switches at the
  zoom times its breakpoint; and that a component in a shadow root is not reached. Not `--nd-zoom`, a `Lineage` camera's, and not a CSS `zoom` on an element, under which
  WebKit still draws a glyph unzoomed and its lines heavier. `icon.spec.js` plays both rules in Chromium on
  every page, said, unsaid and said with no zoom, that last also under WebKit's rule at 1.75 and
  at 0.75, since in Chromium a glyph's `1em` is its step and a margin read off the step, which
  WebKit zooms, cannot be told from one read off the `em`, which it does not; `choices.spec.js`
  plays the tick's, said on each element around it; and each asks that a page's own weight outside
  a cascade layer that won in 0.4.0 still wins where the zoom is said. **Play a zoom under 1 as
  well as one over it**: WebKit's unzoomed `em` is under the step over a zoom of 1 and over it
  under 1, so a rule that reads the smaller of the two reads the `em` at 1.75 alone. A glyph's
  margin once read so with the attribute alone, and stood the glyph 2.67 pixels off its place in
  WebKitGTK 2.52 at 0.75, the zoom an X11 screen of 72 dots an inch gets, while every play at 1.75
  passed. **The play is not exact**: Chromium holds a font size over 1.75 as a float, so `1em`
  times the zoom is a hair over the step, and a margin read off it by subtraction fell a
  sixty-fourth of a pixel short, which the walk, holding a move to 0.01, calls a move. WebKit,
  which keeps the unzoomed size, is exact. **So place a glyph without reading its box**: a glyph
  a row centres stays centred whatever zoom, font size or width a page gives it, where each of
  them moved a margin read off the box.
- **WebKit draws an opaque `::selection` background translucent, and leaves the selection out
  of a snapshot.** A solid step is then one colour in Chromium and another in WebKitGTK, so a
  selection is written as a mix with `transparent`, which both draw alike; and a picture of a
  WebKitGTK selection is read off the window, not off `get_snapshot()`.
- **Chromium works out a `::selection` rule for every element it restyles**, selected or not, and
  passes one by at once only where the selector names the box it is for outside `:is()` and
  `:where()` (measured, not read in its source). Written as
  `:is(BOX, BOX *)::selection`, the fills' twenty rules took a walk of focus over the Lineage page
  from 11 seconds to 21, against a budget of 30; as a list of selectors, `BOX::selection` and
  `BOX *::selection`, to 12 to 16. `selection.spec.js` holds the form, since a clock on a loaded
  machine is too loud a test.
- **WebKit paints a selection slower the more pieces of text it covers, and slower still under a
  `::selection` rule**, a limit 0.4.4 brings. Dragged in WebKitGTK 2.52.4 at 96 dpi over 1,501
  pieces, highlighted code set smaller than the design sets it, a frame took the page's main thread
  59 to 68 ms, against 29 to 33 in 0.4.3; over a window full of a `CodeBlock` at its own size, each
  word a token of its own, some 570 pieces, 16 to 22 against 8 to 16; and over prose 4 against 3. In
  one window that swapped its rules, the 1,501 took 48 to 74 with the system's, 37 to 38 with one
  plain rule in their place and 24 to 30 with none. That the engine works the style out for each
  piece at each paint is read off those numbers, not in its source.
- **A `::selection` rule that matches every element takes a box's selection from what it holds
  in Chromium**, which since 134 draws an element in its parent's selection where no rule of the
  element's gives a colour: a page's `.x::selection` reached x's paragraphs and bold words under
  0.4.3 and stopped at x's own words once a sheet wrote a wash on every element. WebKit carries
  nothing down, and there an element no rule matches is drawn in the platform's colours. The two
  are told apart by `@supports selector(:host-context(*)) and selector(::scroll-marker)`, and only
  the second is given the wash on every element. **Nor may a rule say `inherit` in one**: in
  Chromium 134 and later that is what no rule at all draws, but a page's selection in a layer named
  before the system's loses to it on every word, and any change of a box's own style has the engine
  style each of its children again; in WebKit and in Chromium before 134, which has
  `:host-context()` too, it is the element's own ground, and that Chromium draws a transparent one as
  no selection. `selection.spec.js` holds the condition, since the suite has no Chromium that old.
- **`isComposing` does not say an input method has the key.** It says a composition is open, and
  WebKitGTK tells no `compositionend` for one the page left by moving the focus: every key pressed
  anywhere on the page after it is marked `isComposing`, until another composition ends, and that
  one starts with a `compositionupdate`. A handler that turned those away left the page deaf to its
  own keys. A key an input method took is `keyCode` 229, in every engine, and that is all a handler
  asks; one that must know a composition is open in its own field ends it at `focusout` as well.
  Where the composition left was a dead key's, `preventDefault` on such a key does not keep it from
  being typed either: a handler that answers a key that writes, a prompt's Enter, a tag's comma or
  the search's `/`, refuses its `beforeinput` too. Nor from what its Enter does in a field: the
  engine presses the form's default button and submits it, in the task of the key and with no event
  a handler can tell from a reader's press, so an Enter that picks an option or a tag in a form
  submits it too, as in 0.4.3, which the READMEs say, with the `form=""` that takes a field out of
  its form. And a value written since loses the next letter composed, and the caret with it:
  `dist/prompt.js` puts its caret back, and a field of the caller's own gets it back when the focus
  leaves and returns.
- **`currentColor` mixed into a `::selection`'s `color` reads two ways.** WebKit takes the
  element's own ink, and Chromium the ink of the parent's highlight, which is black where no
  ancestor names one. In a `::selection`'s background, it is the selection's own `color` in
  both. Name the colour instead.
- **Forced colours emulated before a navigation can miss the page it loads.** Chromium then
  matches `(forced-colors: active)` and forces no colour, in 4 to 9 of 20 loads at eight
  workers, so a test passes on what the media query alone changes, or fails on a prompt's caret
  left transparent. Asked again once the page is there, the forcing holds. `forceColours` in
  `tests/browser/pages.js` asks again and reads that the engine forces.

## Two rules about proving something

**Geometry is asserted, not eyeballed — and not eyeballed once.** A control that overlaps its
neighbour, a name wider than its box, or a row that hit-tests to something else is a failing test,
not a matter of taste. Check across locales, because `qps` exists to make a fixed column overflow
and only finds it if something asks; and check the combination — a panel open inside a nested
frame, at 768px, in `pt-BR` — that a single wide English screenshot cannot show.

**A declaration that loses on specificity is indistinguishable from one that works** if what you
measure would have passed regardless. Assert the geometry — where a control's centre line is,
which pixel a corner paints — never the property.

**How a test here goes vacuous is `NOCTUA.md §19.5`.** Read it before adding a guard, and confirm
every new one by restoring the defect it was written for, in the artefact that actually ships, and
watching it fail. Under heavy machine load the browser suite can fail a spec that passes alone:
run that spec by itself before calling it a regression.

**A question asked of every page is one test per page, never a loop inside one test.** The budget
is per test, so a loop over the site loses margin with every page added and every process the
machine runs, and then fails as a timeout on whichever page the clock ran out on. `walker` in
`tests/browser/pages.js` declares one test per page (and per locale or width, when the walk has
those), keeps a floor over the whole site by running that walk's pages in order and counting after
the last, and adds a test that fails when what was generated is not the page list times the axes,
or is missing a page of `PAGE`. Raising a timeout is not the fix.

## No other design system is named as a source

`gates.rs::cited_sources` refuses it, and it is the one gate that reads the raw line rather than
the line with comments stripped, because comments are where such citations get written. Nothing
here was taken from another design system, so naming one claims a relationship that does not
exist. **Keep the fact, drop the name**: a WCAG number, a hit-target size or an accessibility
technique is a fact and stays. Vendored work is different: the attributions under `assets/` and
`packages/tokens/` are obligations.

## Maintaining this file

Update it on your own initiative whenever something here becomes wrong or incomplete, in the same
change as the code, never as a follow-up (`NOCTUA.md §0.5`). Nobody will ask.

**What goes where.** `NOCTUA.md §9` holds what the rest of the project relies on. This file holds
the design system's own rules and the rules that bind every file here. A trap that binds one module
lives in that module's header, named in "Where the area-specific traps live", because a header is
read by whoever opens the file.

**Record the command, not the value.** A count written here rots silently, and an agent that
trusts a stale number errs with confidence; a hand-written list of files, components or controls
rots the same way. If a gate or a generated file can answer, name that instead.

**A finished piece of work leaves a rule, never an account of itself:**

| What you have | Where it goes |
|---|---|
| a rule that still binds | this file, or the header of the module that owns the area |
| evidence for an assertion | the comment beside that assertion |
| the story of the change | its commit message, and nowhere else |

**A commit message names no agent**: no `Co-Authored-By` naming one, no session link, no mention in
the body, whatever an agent's own defaults say. The author is the person who asked for the work
(`NOCTUA.md §2.6`).
