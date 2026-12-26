//! `@font-face` declarations and the font-stack variables.
//!
//! Generated rather than hand-written because two of the three things that can
//! go wrong here are **silent in a browser**, and both are derivable from the
//! face's declared axes:
//!
//! **`font-weight: 100 900` on every variable face.** Without it the browser
//! renders the file's *default instance*. For Noto JP, KR, SC and Hebrew that
//! default is Thin (100), so the text comes out hairline and a fake bold is
//! fabricated on top of it. Nothing errors; it looks like a design choice.
//!
//! **`font-stretch` only where a `wdth` axis exists.** Declaring a width range
//! a face does not have makes the browser synthesize one, which is worse than
//! not asking.
//!
//! `NOCTUA.md §7.6`. A test asserts both derivations, because a test is the
//! only thing that will ever notice.
//!
//! **A combining mark is drawn with the face of the letter under it, and the
//! two engines find that face differently.** `WebKit` takes the base letter's
//! face and draws the whole cluster in it only where that face's *file* holds
//! the mark; Chromium shapes inside each face's `unicode-range`, so the mark
//! has to be in the *range* as well. Measured in `WebKitGTK` 2.52.4 and Chromium
//! 150 with a stressed Cyrillic vowel: with U+0301 in neither, both drew the
//! cluster in the machine's face; in the file alone, `WebKitGTK` drew it in
//! ours and Chromium did not. So the Greek, Cyrillic and extended Latin faces
//! carry the combining marks in their cut and in their range alike.
//!
//! **And the default faces carry none in their cut, and declare them all in
//! `latin`.** `WebKit` draws a mark its face does not compose into one of its
//! letters where the mark's glyph stands, not where the face's anchors place it
//! on the letter. Measured in `WebKitGTK` 2.52.4 with the marks a decomposed
//! Latin letter takes cut into the default faces: a Vietnamese letter typed
//! decomposed, ế as e with U+0302 and U+0301, was drawn in our face with its
//! tone inside the circumflex, and ờ as ở, another word, where without them the
//! whole letter is drawn in a face that holds it, as 0.4.3 drew it. Chromium
//! fetches the next face whose range holds a mark no face loading holds, so
//! the default face declares them, and its family comes before the family of
//! the faces that hold them in every stack (`spec/fonts.toml`).
//!
//! **A default family's other alphabets are a family of their own**, its name
//! and `Alphabets`. Chromium draws a family none of whose faces it can use, a
//! file answered 404 or an `optional` face that missed the first paint, in the
//! machine's face of the same name, and a family with a face it can still use
//! in none of its own. Declared as more faces of the default family, the
//! Greek, Cyrillic and extended Latin faces made a page whose default faces
//! were late or missing draw its Latin in the stack's next face, SF Mono for
//! Noctua Iosevka and Georgia for Noto Serif, where 0.4.3 drew the machine's
//! Noctua Iosevka and Noto Serif (Chromium 150).
//!
//! **And a stack names them where 0.4.3's went on to the machine's faces**:
//! after the families of the other scripts, none of whose ranges meets theirs,
//! and before the first family the sheet declares no face of. `WebKitGTK`
//! 2.52.4 lays a line whose default face it cannot use out on the face of the
//! next family in the stack, and fetches that face whether or not its range
//! holds the line: Noto Sans Arabic for the sans and mono roles of 0.4.3.
//! Named right after the default family, the alphabets were that family:
//! where Noctua Iosevka's faces missed the first paint, an inline code box 34
//! pixels tall in 0.4.3 was 20, a three-line `pre` of 102 was 60, and the page
//! fetched the extended Latin face where 0.4.3 fetched Noto Sans Arabic. The
//! serif and display stacks name no other script, so there the alphabets
//! follow the default family, whose faces are `swap` (`spec/fonts.toml`).
//!
//! **Chromium does not draw every letter typed decomposed in ours.** It draws
//! one whole in the face that holds the letter it composes into: Café's é in
//! the default face, ạ and ờ in the extended Latin one. A vowel with a
//! circumflex or a breve and a tone over it, ấ ầ ẩ ẫ, ắ ằ ẳ ẵ, ế ề ể ễ and
//! ố ồ ổ ỗ, it draws in a face of the machine's, as 0.4.3 did, and a line
//! holding one fetches the role's extended Latin, Cyrillic and Greek faces,
//! none of which draws it; a stressed Cyrillic vowel fetches the extended
//! Latin one. Measured in Chromium 150 on a page whose default faces had
//! loaded, each of 134 Vietnamese letters typed decomposed: 32, those and
//! their capitals, in the machine's face, where 0.4.3 drew 94 there. Typed
//! composed, as a Vietnamese keyboard types them, all 134 are drawn in ours.
//!
//! The same holds for every mark the default face composes into none of its
//! letters, Vietnamese or not: a word struck through or underlined with
//! U+0336 or U+0332, x̃, n̈, q́. Chromium draws it as 0.4.3 did, the mark in a
//! face of the machine's, and a Latin line holding one fetches the role's
//! extended Latin, Cyrillic and Greek faces of the line's style, none of which
//! draws it: on a page with every role and style, all 27 of them, 2.6 MB
//! (`tests/browser/scripts.spec.js`).

use std::fmt::Write as _;

use noctua_design_spec::{Fonts, Spec};

use crate::{CommentStyle, EmittedFile, header};

/// Where the faces are served from, relative to the stylesheet.
const ASSETS: &str = "../assets/fonts";

/// Emits `dist/fonts.css`.
#[must_use]
/// # Panics
///
/// If a manifest is passed for a family the spec does not declare as sliced.
/// The build loads manifests *from* those declarations, so the two cannot
/// disagree unless a caller assembles them by hand.
pub fn emit(
    spec: &Spec,
    fonts: &Fonts,
    sliced: &[noctua_design_spec::Manifest],
) -> Vec<EmittedFile> {
    let prefix = &spec.meta.prefix;
    let mut out = header(CommentStyle::Block);

    writeln!(
        out,
        "\n/* The font layer: one @font-face per file, and one variable per role.\n\
        \x20\n\
        \x20  Never name a family directly in a component. Use var(--{prefix}-font-*),\n\
        \x20  or the interface-font setting cannot reach it and the fallback chain is\n\
        \x20  lost. A source gate enforces this.\n\
        \x20\n\
        \x20  THE ROLES ARE FOR THE PAGE TO READ, NOT FOR IT TO REDEFINE.\n\
        \x20  No component sets a family: a design system does not restyle the page it\n\
        \x20  is installed into, so components inherit whatever the host set. That\n\
        \x20  makes `--{prefix}-font-ui` and `--{prefix}-font-display` the handles a\n\
        \x20  consumer *reads* — `body {{ font-family: var(--{prefix}-font-ui); }}` is\n\
        \x20  the one line that adopts this typography. Redefining one changes nothing\n\
        \x20  on its own, because nothing here reads it back.\n\
        \x20\n\
        \x20  `--{prefix}-font-mono` is the exception and is read by the components\n\
        \x20  that draw code, because a code block that inherited a proportional face\n\
        \x20  would stop being one. */\n"
    )
    .expect("write");

    for face in &fonts.face {
        writeln!(out, "@font-face {{").expect("write");
        writeln!(out, "  font-family: \"{}\";", face.family).expect("write");
        writeln!(
            out,
            "  src: url(\"{ASSETS}/{}\") format(\"woff2\");",
            face.file
        )
        .expect("write");
        writeln!(out, "  font-style: {};", face.style).expect("write");

        // Trap 1. A variable face gets the full range; a static one gets its
        // single declared weight.
        if face.is_variable_weight() {
            writeln!(out, "  font-weight: 100 900;").expect("write");
        } else {
            let weight = face.weight.unwrap_or(400);
            writeln!(out, "  font-weight: {weight};").expect("write");
        }

        // Trap 2. Only a face that actually carries `wdth`.
        if face.is_variable_width() {
            writeln!(out, "  font-stretch: 62.5% 100%;").expect("write");
        }

        writeln!(out, "  font-display: {};", face.display).expect("write");
        if let Some(range) = fonts.range.get(&face.range) {
            writeln!(out, "  unicode-range: {range};").expect("write");
        }
        writeln!(out, "}}\n").expect("write");
    }

    // The sliced families. One `@font-face` per slice, each with the range the
    // subsetting computed from the file itself.
    //
    // Emitted after the whole faces so that a codepoint covered by both — the
    // unified ideographs, which Japanese and Chinese share — resolves through
    // the stack's order rather than through where a rule happened to land.
    for manifest in sliced {
        let declaration = fonts
            .sliced
            .iter()
            .find(|s| s.family == manifest.family)
            .expect("a manifest is only loaded for a declared family");

        writeln!(
            out,
            "/* {} — {} slices. {} */",
            manifest.family,
            manifest.slices.len(),
            declaration.reason
        )
        .expect("write");

        for slice in &manifest.slices {
            writeln!(out, "@font-face {{").expect("write");
            writeln!(out, "  font-family: \"{}\";", manifest.family).expect("write");
            writeln!(
                out,
                "  src: url(\"{ASSETS}/{}\") format(\"woff2\");",
                slice.file
            )
            .expect("write");
            writeln!(out, "  font-style: normal;").expect("write");
            if declaration.axes.iter().any(|a| a == "wght") {
                writeln!(out, "  font-weight: 100 900;").expect("write");
            } else {
                writeln!(out, "  font-weight: 400;").expect("write");
            }
            writeln!(out, "  font-display: {};", declaration.display).expect("write");
            // Never absent. A slice with no range is fetched on every page,
            // which is the one thing slicing exists to prevent.
            writeln!(out, "  unicode-range: {};", slice.range).expect("write");
            writeln!(out, "}}\n").expect("write");
        }
    }

    writeln!(
        out,
        "/* The stacks. Every fallback named here ships with some major operating\n\
        \x20  system, so the interface is fully usable before our faces load and if\n\
        \x20  they never arrive at all.\n\
        \x20\n\
        \x20  \"Symbols Nerd Font\" is always last and is safe there: it holds no\n\
        \x20  letters, so it can only ever supply an icon glyph nothing before it\n\
        \x20  had. */"
    )
    .expect("write");
    writeln!(out, ":root {{").expect("write");
    for (role, stack) in &fonts.stack {
        writeln!(out, "  --{prefix}-font-{role}: {stack};").expect("write");
    }
    writeln!(out, "}}").expect("write");

    vec![EmittedFile::new("dist/fonts.css", out)]
}

/// The `<link rel="preload">` tags the default payload needs.
///
/// Emitted as a fragment rather than injected into a page, so a page — the
/// documentation site's, or a consumer's — includes a file rather than
/// reconstructing the list, and the list has exactly one source.
#[must_use]
pub fn preload_fragment(fonts: &Fonts) -> EmittedFile {
    let mut out = String::from(
        "<!-- Generated by noctua-design — do not edit.\n\
        \x20    Source: spec/fonts.toml\n\
        \x20    Regenerate: cargo xtask build\n\n\
        \x20    Every face in the default payload, not just the regular. `font-display:\n\
        \x20    optional` uses a face only if it is ready by the first paint and never\n\
        \x20    swaps afterwards, so a face that is not preloaded essentially never\n\
        \x20    renders — and preloading only the regular leaves bold and italic\n\
        \x20    falling back inconsistently from one reload to the next, which reads\n\
        \x20    as the typeface flickering. -->\n",
    );
    for face in fonts.face.iter().filter(|f| f.preload) {
        writeln!(
            out,
            "<link rel=\"preload\" as=\"font\" type=\"font/woff2\" crossorigin \
             href=\"{ASSETS}/{}\">",
            face.file
        )
        .expect("write");
    }
    EmittedFile::new("dist/preload.html", out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn shipped() -> (Spec, Fonts) {
        let root = concat!(env!("CARGO_MANIFEST_DIR"), "/../..");
        (
            noctua_design_spec::load(format!("{root}/spec/tokens.toml")).expect("tokens"),
            noctua_design_spec::load_fonts(format!("{root}/spec/fonts.toml")).expect("fonts"),
        )
    }

    /// Every sliced family's manifest, read from beside its slices.
    fn manifests() -> Vec<noctua_design_spec::Manifest> {
        let root = std::path::PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."));
        let fonts = noctua_design_spec::load_fonts(root.join("spec/fonts.toml")).expect("fonts");
        fonts
            .sliced
            .iter()
            .map(|family| family.load(&root.join("assets/fonts")).expect("manifest"))
            .collect()
    }

    fn css() -> String {
        let (spec, fonts) = shipped();
        emit(&spec, &fonts, &manifests()).remove(0).contents
    }

    /// One block per face, so a face's declarations can be read together.
    fn blocks(css: &str) -> Vec<&str> {
        css.split("@font-face {").skip(1).collect()
    }

    /// **Trap 1.** Every variable face declares the full weight range.
    ///
    /// Without it the browser renders the default instance, which for four of
    /// the Noto families is Thin. This is the single most expensive silent
    /// mistake available in this file.
    #[test]
    fn every_variable_face_declares_the_full_weight_range() {
        let (_, fonts) = shipped();
        let css = css();
        let blocks = blocks(&css);
        // The whole faces come first, then the slices — so zipping against
        // `fonts.face` reads exactly the blocks this test is about.
        let slices: usize = manifests().iter().map(|m| m.slices.len()).sum();
        assert_eq!(
            blocks.len(),
            fonts.face.len() + slices,
            "one block per face and per slice"
        );

        for (face, block) in fonts.face.iter().zip(&blocks) {
            if face.is_variable_weight() {
                assert!(
                    block.contains("font-weight: 100 900;"),
                    "{} varies weight but does not declare the range — it will render \
                     at its default instance",
                    face.file
                );
            } else {
                assert!(
                    !block.contains("font-weight: 100 900;"),
                    "{} is static; a range would claim weights it does not have",
                    face.file
                );
            }
        }
    }

    /// **Trap 2.** `font-stretch` for exactly the faces with a `wdth` axis.
    ///
    /// Declared on a face without one, the browser synthesizes a width. Absent
    /// from one that has it, the axis is unreachable.
    #[test]
    fn font_stretch_is_declared_for_exactly_the_faces_with_a_width_axis() {
        let (_, fonts) = shipped();
        let css = css();
        for (face, block) in fonts.face.iter().zip(blocks(&css)) {
            assert_eq!(
                block.contains("font-stretch:"),
                face.is_variable_width(),
                "{} declares axes {:?}, so font-stretch should be {}",
                face.file,
                face.axes,
                if face.is_variable_width() {
                    "present"
                } else {
                    "absent"
                }
            );
        }
    }

    /// Every face must carry a range, or load-on-demand is not happening and
    /// the browser fetches everything.
    #[test]
    fn every_face_carries_a_unicode_range() {
        let css = css();
        for block in blocks(&css) {
            assert!(
                block.contains("unicode-range:"),
                "a face has no range: {block}"
            );
        }
    }

    /// Every file named must exist. A `src` pointing at nothing is a 404 the
    /// browser reports and the build does not.
    #[test]
    fn every_face_file_exists() {
        let (_, fonts) = shipped();
        let assets = concat!(env!("CARGO_MANIFEST_DIR"), "/../../assets/fonts");
        for face in &fonts.face {
            let path = std::path::Path::new(assets).join(&face.file);
            assert!(path.exists(), "{} does not exist", face.file);
        }
        // And every slice. A manifest listing a file that is not there is the
        // easy way to lose a range: the CSS declares it, the browser 404s, and
        // the codepoints in that range render as tofu.
        for manifest in manifests() {
            for slice in &manifest.slices {
                let path = std::path::Path::new(assets).join(&slice.file);
                assert!(path.exists(), "{} does not exist", slice.file);
            }
        }
    }

    /// A slice with no range is fetched on every page, which is the one thing
    /// slicing exists to prevent.
    #[test]
    fn every_slice_declares_a_range() {
        for manifest in manifests() {
            assert!(!manifest.slices.is_empty(), "{} has none", manifest.family);
            for slice in &manifest.slices {
                assert!(
                    slice.range.starts_with("U+"),
                    "{} has no unicode-range",
                    slice.file
                );
                assert!(slice.bytes > 0, "{} is empty", slice.file);
            }
        }
    }

    /// No two slices of one family may claim the same codepoint.
    ///
    /// They are cut on codepoint order, so an overlap would mean the cutting
    /// went wrong — and two files answering one codepoint is two downloads for
    /// one glyph.
    #[test]
    fn a_family_slices_without_overlapping_itself() {
        for manifest in manifests() {
            let mut seen: Vec<(u32, u32)> = Vec::new();
            for slice in &manifest.slices {
                for part in slice.range.split(',') {
                    let part = part.trim().trim_start_matches("U+");
                    let (lo, hi) = part.split_once('-').unwrap_or((part, part));
                    let lo = u32::from_str_radix(lo, 16).expect("hex");
                    let hi = u32::from_str_radix(hi, 16).expect("hex");
                    for (a, b) in &seen {
                        assert!(
                            hi < *a || lo > *b,
                            "{} overlaps an earlier slice of {}",
                            slice.file,
                            manifest.family
                        );
                    }
                    seen.push((lo, hi));
                }
            }
        }
    }

    /// The default payload's budget, so it cannot drift.
    ///
    /// `assets/fonts/ATTRIBUTION.md`, "The default payload". The number is the
    /// budget, not the current size: a build that comes in under it passes,
    /// and one that creeps over it fails and says by how much.
    #[test]
    fn the_default_payload_stays_within_its_budget() {
        const BUDGET: u64 = 200 * 1024;
        let (_, fonts) = shipped();
        let assets = concat!(env!("CARGO_MANIFEST_DIR"), "/../../assets/fonts");

        let mut total = 0;
        for face in fonts.face.iter().filter(|f| f.preload) {
            let path = std::path::Path::new(assets).join(&face.file);
            total += std::fs::metadata(&path)
                .unwrap_or_else(|e| panic!("{}: {e}", face.file))
                .len();
        }

        assert!(
            total <= BUDGET,
            "the preloaded payload is {} KB against a budget of {} KB",
            total / 1024,
            BUDGET / 1024
        );
        assert!(
            total > 0,
            "nothing is preloaded, so the budget proves nothing"
        );
    }

    /// No CJK face may be in the default payload. Group B is 15.15 MiB.
    #[test]
    fn no_cjk_face_is_preloaded() {
        let (_, fonts) = shipped();
        for face in fonts.face.iter().filter(|f| f.preload) {
            for cjk in ["JP", "KR", "SC", "TC"] {
                assert!(
                    !face.file.contains(cjk),
                    "{} is a CJK face and must never be in the default payload",
                    face.file
                );
            }
        }
    }

    /// The preload fragment lists every preloaded face and nothing else.
    #[test]
    fn the_fragment_lists_exactly_the_default_payload() {
        let (_, fonts) = shipped();
        let fragment = preload_fragment(&fonts).contents;
        for face in &fonts.face {
            assert_eq!(
                fragment.contains(&face.file),
                face.preload,
                "{} is preload={} but the fragment disagrees",
                face.file,
                face.preload
            );
        }
    }

    /// A stack variable per role, and no component may bypass them.
    #[test]
    fn every_stack_becomes_a_variable() {
        let (_, fonts) = shipped();
        let css = css();
        for role in fonts.stack.keys() {
            assert!(
                css.contains(&format!("--noctua-font-{role}:")),
                "the {role} stack is missing"
            );
        }
    }

    /// The icon face is last in the text stacks, where it can only ever supply
    /// a glyph nothing before it had.
    #[test]
    fn the_symbols_face_is_last_in_every_text_stack() {
        let (_, fonts) = shipped();
        for (role, stack) in &fonts.stack {
            if !stack.contains("Symbols Nerd Font") {
                continue;
            }
            // Split into families properly rather than on a substring:
            // "Symbols Nerd Font Mono" contains "Symbols Nerd Font", so a
            // substring split silently leaves `Mono"` behind and the assertion
            // measures the wrong thing.
            let families: Vec<String> = stack
                .split(',')
                .map(|f| f.trim().trim_matches('"').to_owned())
                .filter(|f| !f.is_empty())
                .collect();
            let symbols = families
                .iter()
                .position(|f| f.starts_with("Symbols Nerd Font"))
                .expect("the stack contains the symbols family");
            let after: Vec<&String> = families[symbols + 1..].iter().collect();

            assert!(
                after.iter().all(|f| {
                    ["sans-serif", "serif", "monospace", "cursive", "system-ui"]
                        .contains(&f.as_str())
                }),
                "in the {role} stack, {after:?} follow the symbols face; only a \
                 generic may, or the symbols face could win a codepoint a text font \
                 should have rendered"
            );
        }
    }

    /// The ranges of group A past `latin`: one per alphabet, each a face of
    /// its own beside every default face (`spec/fonts.toml`).
    const ALPHABETS: [&str; 3] = ["greek", "cyrillic", "latin-ext"];

    /// The family a default family's other alphabets are declared as.
    fn alphabets_of(family: &str) -> String {
        format!("{family} Alphabets")
    }

    /// A `unicode-range` as its intervals.
    fn intervals(range: &str) -> Vec<(u32, u32)> {
        range
            .split(',')
            .map(|part| {
                let part = part.trim().trim_start_matches("U+");
                let (lo, hi) = part.split_once('-').unwrap_or((part, part));
                (
                    u32::from_str_radix(lo, 16).expect("hex"),
                    u32::from_str_radix(hi, 16).expect("hex"),
                )
            })
            .collect()
    }

    /// Every default face has a face for each other alphabet of group A.
    ///
    /// Group A is Latin, Greek and Cyrillic (`NOCTUA.md §7.2`), and a default
    /// face carries `latin` alone. A style with no Greek face of its own draws
    /// a Greek word in whatever the machine's fontconfig picks, beside the
    /// served Latin on the same line, and in another face on the next machine.
    /// Each is fetched on demand: `swap`, and never preloaded, in the family
    /// of the default family's other alphabets.
    ///
    /// AND ITS FILE IS THAT FACE'S OWN, named as its default file is: with the
    /// upright and the italic file of an alphabet changed over, every Greek
    /// word in body text was drawn italic and every italic one upright, and
    /// nothing else here or in the browser said so, both being of one family.
    #[test]
    fn every_default_face_has_a_face_for_each_other_alphabet() {
        let (_, fonts) = shipped();
        let defaults: Vec<_> = fonts.face.iter().filter(|f| f.range == "latin").collect();
        assert!(!defaults.is_empty(), "no face is cut to `latin`");
        for face in defaults {
            for alphabet in ALPHABETS {
                let other = fonts
                    .face
                    .iter()
                    .find(|other| {
                        other.range == alphabet
                            && other.family == alphabets_of(&face.family)
                            && other.style == face.style
                            && other.axes == face.axes
                            && other.weight == face.weight
                    })
                    .unwrap_or_else(|| {
                        panic!(
                            "{} ({} {}) has no `{alphabet}` face: that alphabet is drawn in \
                             the machine's face",
                            face.file, face.family, face.style
                        )
                    });
                assert!(
                    other.display == "swap" && !other.preload,
                    "{} is fetched on demand, so `swap` and not preloaded",
                    other.file
                );
                let suffix = match alphabet {
                    "greek" => "-Greek.woff2",
                    "cyrillic" => "-Cyrillic.woff2",
                    _ => "-LatinExt.woff2",
                };
                assert_eq!(
                    other.file,
                    face.file.replace(".woff2", suffix),
                    "the `{alphabet}` face beside {} is another face's file",
                    face.file
                );
            }
        }
    }

    /// A default family declares its default faces and no other.
    ///
    /// Chromium draws a family none of whose faces it can use, a file
    /// answered 404 or an `optional` face that missed the first paint, in the
    /// machine's face of the same name, and a family with a face it can still
    /// use in none of its own. With the Greek, Cyrillic and extended Latin
    /// faces declared as more faces of the default family, a page whose
    /// default faces were late or missing drew its Latin in the stack's next
    /// face, where 0.4.3 drew the machine's face of the family's name
    /// (`spec/fonts.toml`, and `tests/browser/scripts.spec.js` against 0.4.3's
    /// sheet).
    #[test]
    fn a_default_family_declares_its_default_faces_alone() {
        let (_, fonts) = shipped();
        let defaults: std::collections::BTreeSet<&str> = fonts
            .face
            .iter()
            .filter(|face| face.range == "latin")
            .map(|face| face.family.as_str())
            .collect();
        assert!(!defaults.is_empty(), "no face is cut to `latin`");
        for face in &fonts.face {
            assert!(
                face.range == "latin" || !defaults.contains(face.family.as_str()),
                "{} is a `{}` face of {}, a default family: where its default face \
                 cannot be used, Chromium draws past the family instead of in the \
                 machine's face of its name",
                face.file,
                face.range,
                face.family
            );
        }
    }

    /// Every stack that names a default family names its other alphabets after
    /// it: past every other family of this sheet's the stack names after it,
    /// and right before the first family the sheet declares no face of.
    ///
    /// Before the default family, they would be asked for the combining marks
    /// the two share, and Chromium starts fetching every face it tries whose
    /// range holds a character of the text that nothing loading holds, so a
    /// Latin line with one mark typed after its letter, which the default face
    /// draws whole, would fetch all three (`spec/fonts.toml`, and
    /// `tests/browser/scripts.spec.js` from the outside). After a face of the
    /// machine's, that face would draw the alphabet first: Georgia and
    /// Liberation Serif hold Greek and Cyrillic. And between the two, only the
    /// families of the other scripts, none of whose ranges meets theirs, so the
    /// family after the default one is the family 0.4.3 named there: `WebKitGTK`
    /// 2.52.4 lays a line whose default face it cannot use out on that family's
    /// face, and with the alphabets next after Noctua Iosevka an inline code box
    /// 34 pixels tall in 0.4.3 was 20 where its faces missed the first paint
    /// (`spec/fonts.toml`).
    #[test]
    fn every_default_family_is_followed_by_its_alphabets_where_its_stack_reaches_the_machine() {
        let (_, fonts) = shipped();
        let defaults: std::collections::BTreeSet<&str> = fonts
            .face
            .iter()
            .filter(|face| face.range == "latin")
            .map(|face| face.family.as_str())
            .collect();
        assert!(!defaults.is_empty(), "no face is cut to `latin`");
        // Every family this sheet declares a face of, a sliced one included,
        // with the ranges of its faces, read off the sheet it emits.
        let css = css();
        let mut declared: std::collections::BTreeMap<String, Vec<(u32, u32)>> =
            std::collections::BTreeMap::new();
        for block in blocks(&css) {
            let family = block
                .split("font-family: \"")
                .nth(1)
                .and_then(|rest| rest.split('"').next())
                .expect("a face names its family");
            let range = block
                .split("unicode-range: ")
                .nth(1)
                .and_then(|rest| rest.split(';').next())
                .expect("a face declares its range");
            declared
                .entry(family.to_owned())
                .or_default()
                .extend(intervals(range));
        }
        let meets = |a: &[(u32, u32)], b: &[(u32, u32)]| {
            a.iter()
                .any(|(lo, hi)| b.iter().any(|(from, to)| lo.max(from) <= hi.min(to)))
        };
        let mut named = std::collections::BTreeSet::new();
        for (role, stack) in &fonts.stack {
            let families: Vec<&str> = stack
                .split(',')
                .map(|f| f.trim().trim_matches('"'))
                .filter(|f| !f.is_empty())
                .collect();
            for (at, family) in families.iter().enumerate() {
                if let Some(base) = family.strip_suffix(" Alphabets") {
                    assert!(
                        families[..at].contains(&base),
                        "in the {role} stack, {family} does not follow {base}"
                    );
                }
                if !defaults.contains(family) {
                    continue;
                }
                named.insert(*family);
                let alphabets = alphabets_of(family);
                let ranges = declared
                    .get(&alphabets)
                    .unwrap_or_else(|| panic!("{alphabets} declares no face"));
                let after = at
                    + 1
                    + families
                        .iter()
                        .skip(at + 1)
                        .position(|other| *other == alphabets)
                        .unwrap_or_else(|| {
                            panic!(
                                "in the {role} stack, {family} is not followed by its other \
                                 alphabets"
                            )
                        });
                for between in &families[at + 1..after] {
                    let theirs = declared.get(*between).unwrap_or_else(|| {
                        panic!(
                            "in the {role} stack, {alphabets} comes after {between}, a face of \
                             the machine's, which would draw the alphabet first"
                        )
                    });
                    assert!(
                        !defaults.contains(between) && !meets(theirs, ranges),
                        "in the {role} stack, {between} stands between {family} and its other \
                         alphabets, and its range meets theirs"
                    );
                }
                if let Some(next) = families.get(after + 1) {
                    assert!(
                        !declared.contains_key(*next),
                        "in the {role} stack, {alphabets} comes before {next}, a family of this \
                         sheet's, so the family after {family} is not the one 0.4.3 named there, \
                         and WebKitGTK lays a line {family} cannot be used for out on the \
                         alphabets' face"
                    );
                }
            }
        }
        assert_eq!(
            named, defaults,
            "a default family is in no stack, so its faces draw nothing"
        );
    }

    /// The block of combining marks, which `latin` and every other alphabet of
    /// group A declare, and no default file holds (`spec/fonts.toml`).
    const COMBINING_MARKS: (u32, u32) = (0x0300, 0x036F);

    /// No other alphabet's range meets `latin`, but in the combining marks.
    ///
    /// Each is the block its file was cut to (`assets/fonts/ATTRIBUTION.md`),
    /// so a Latin page draws nothing in one and fetches none of them, which
    /// `tests/browser/scripts.spec.js` measures from the outside. The marks
    /// are the one block they share, and the default family is named before
    /// its other alphabets in every stack so that it is tried first for them.
    #[test]
    fn no_other_alphabet_meets_latin() {
        let (_, fonts) = shipped();
        let latin = intervals(&fonts.range["latin"]);
        for alphabet in ALPHABETS {
            let range = fonts
                .range
                .get(alphabet)
                .unwrap_or_else(|| panic!("`{alphabet}` is not a declared range"));
            for (lo, hi) in intervals(range) {
                for (a, b) in &latin {
                    let (from, to) = ((*a).max(lo), (*b).min(hi));
                    assert!(
                        from > to || (from >= COMBINING_MARKS.0 && to <= COMBINING_MARKS.1),
                        "`{alphabet}` claims U+{from:04X}-{to:04X}, which `latin` holds"
                    );
                }
            }
        }
    }

    /// `latin` declares the whole block of combining marks, which no default
    /// file holds.
    ///
    /// Chromium starts fetching a face for a mark that no face loading holds:
    /// without the marks in `latin`, a Latin line with one mark typed after its
    /// letter fetched the extended Latin face of its role on a page's first
    /// paint, while its default face was still loading, and drew nothing with
    /// it (`spec/fonts.toml`; `tests/browser/scripts.spec.js` holds the files
    /// to holding none).
    #[test]
    fn latin_declares_the_combining_marks() {
        let (_, fonts) = shipped();
        let latin = intervals(&fonts.range["latin"]);
        assert!(
            latin
                .iter()
                .any(|(a, b)| *a <= COMBINING_MARKS.0 && *b >= COMBINING_MARKS.1),
            "`latin` does not declare U+{:04X}-{:04X} whole",
            COMBINING_MARKS.0,
            COMBINING_MARKS.1
        );
    }

    /// `latin` is the repertoire the default files were cut to, and the
    /// combining marks, and nothing else.
    ///
    /// The default files are 0.4.3's, cut with the `R` of
    /// `assets/fonts/ATTRIBUTION.md`, "The default payload". A range narrower
    /// than that leaves what it drops to the machine's face: with U+2010-2027
    /// gone, every dash, curly quote and ellipsis was drawn in the machine's
    /// sans, serif and mono beside the served Latin, and nothing else here
    /// noticed. A range wider promises glyphs no default file has.
    #[test]
    fn latin_is_the_repertoire_the_default_files_were_cut_to_and_the_marks() {
        let (_, fonts) = shipped();
        let mut wanted = cut_to("R");
        wanted.push(COMBINING_MARKS);
        wanted.sort_unstable();
        let mut latin = intervals(&fonts.range["latin"]);
        latin.sort_unstable();
        assert_eq!(
            latin, wanted,
            "`latin` is not the default files' repertoire and the combining marks"
        );
    }

    /// Each other alphabet's range is what its files were cut to, and nothing
    /// else.
    ///
    /// The Greek, Cyrillic and extended Latin files are cut with the three
    /// ranges `assets/fonts/ATTRIBUTION.md` names, "The rest of group A". A
    /// block one of them loses here is a block its files hold and no page asks
    /// them for: with U+0250-02FF gone from `latin-ext`, half the letters of a
    /// phonetic word were drawn in the machine's face beside the served Latin,
    /// and nothing else noticed.
    #[test]
    fn each_other_alphabet_is_what_its_files_were_cut_to() {
        let (_, fonts) = shipped();
        for (alphabet, name) in ALPHABETS.iter().zip(["GREEK", "CYRILLIC", "LATINEXT"]) {
            assert_eq!(
                intervals(&fonts.range[*alphabet]),
                cut_to(name),
                "`{alphabet}` is not the range its files were cut to"
            );
        }
    }

    /// The range `assets/fonts/ATTRIBUTION.md` names `name`, which its recipe
    /// cuts files to.
    fn cut_to(name: &str) -> Vec<(u32, u32)> {
        let path = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../assets/fonts/ATTRIBUTION.md"
        );
        let attribution = std::fs::read_to_string(path).expect("ATTRIBUTION.md");
        let cut: Vec<_> = attribution
            .lines()
            .filter_map(|line| {
                line.strip_prefix(name)?
                    .strip_prefix("=\"")?
                    .strip_suffix('"')
            })
            .collect();
        assert_eq!(cut.len(), 1, "ATTRIBUTION.md names `{name}` once");
        intervals(cut[0])
    }

    #[test]
    fn braces_balance() {
        let css = css();
        assert_eq!(css.matches('{').count(), css.matches('}').count());
    }
}
