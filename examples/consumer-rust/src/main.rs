//! A consumer of the Dioxus package, from outside the workspace.
//!
//! # What it proves
//!
//! That the package is usable by someone who is not this repository: it depends
//! on the crate by path from its own workspace, renders components, and then
//! asks the question that matters — **is every class it just rendered actually
//! styled by the stylesheet the packages ship?**
//!
//! That question is the one the whole `dist/components.css` layer exists to
//! answer, and it is the one nothing inside the repository could ask honestly,
//! because inside the repository the documentation site's own stylesheet is on
//! every page.
//!
//! It asks it of `noctua-design-dist`, the package that carries those files to
//! a registry — so what is checked here is the copy a consumer installs, not
//! the directory this repository builds.
//!
//! # Why it renders to a string rather than to a browser
//!
//! Because what a browser would add here is paint, and paint is what
//! `tests/browser/consumer.spec.js` checks by opening the sibling
//! `consumer-web/` example. This half is the compile and the markup: that the
//! crate builds outside the workspace at all, that `rsx!` accepts the props,
//! and that the classes and the stylesheet agree.

use dioxus::prelude::*;
use noctua_design::components::{Badge, Button, ButtonVariant, Heading, Paragraph, Switch, Tag};

fn main() {
    let markup = dioxus_ssr::render_element(rsx! {
        div {
            Heading { "A consumer outside the workspace" }
            Paragraph { "Six components, rendered by a project that has only the crate." }
            Button { label: "Save" }
            Button { label: "Cancel", variant: ButtonVariant::Outline }
            Switch { name: "mail", label: "Send me mail", on: "on", off: "off" }
            Tag { label: "overdue", tone: "overdue" }
            Badge { label: "3 unread messages", count: "3" }
        }
    });

    println!("{markup}\n");

    // The stylesheet, from the package — written out exactly as a consumer's
    // `build.rs` would write it, and read back from where it landed. Reading
    // `../../dist/components.css` would have been shorter and would have proved
    // something no consumer can do.
    //
    // Emptied first, as the faces' directory is below: `write_to` writes what
    // the package carries and removes nothing, so a sheet an earlier run wrote
    // would still be found here after the package stopped carrying it, and
    // the check that every sheet `base.html` links is in the package would
    // pass on a package that ships a broken link. `cargo xtask check` leaves
    // a file in each directory before it runs this, and fails if it survives.
    let out = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("target/static");
    let _ = std::fs::remove_dir_all(&out);
    noctua_design_dist::write_to(&out).expect("write the shipped files out");
    let sheet = std::fs::read_to_string(out.join("components.css"))
        .expect("components.css — the stylesheet a consumer links");

    // Every sheet `base.html` names has to be beside it.
    //
    // `dist/` linked `tokens/css/ramp.css` and a `theme-<palette>.css` for a
    // day without shipping either: inside the repository the documentation
    // site copies them from `packages/tokens/vendor/`, so nothing noticed,
    // while a consumer who installed the package had the first three sheets
    // 404 and a page with **no palette at all**. Reading the list rather than
    // naming the files is the point — a sheet added to `base.html` tomorrow is
    // covered by this the day it is added.
    let base = std::fs::read_to_string(out.join("base.html")).expect("base.html — the link list");
    let mut linked = 0usize;
    for line in base.lines().filter(|line| line.contains("<link")) {
        let href = line
            .split("href=\"")
            .nth(1)
            .and_then(|rest| rest.split('"').next())
            .expect("a link with no href");
        assert!(
            out.join(href).exists(),
            "base.html links {href} and the package does not carry it"
        );
        linked += 1;
    }
    assert!(
        linked > 0,
        "base.html linked nothing, so this proves nothing"
    );

    // Every face the stylesheet asks for is one the crates of faces wrote,
    // where the stylesheet asks for it.
    //
    // `fonts.css` names each face by a URL relative to itself,
    // `../assets/fonts/<file>`, and the package that carries the sheet carried
    // none of them: a consumer had every `@font-face`, each request was
    // answered 404, and the page was drawn in the system's fonts. The crates
    // write flat into one directory, `SERVED` beside the directory that holds
    // the sheets, and the URLs are resolved here as a browser resolves them.
    let served = out
        .parent()
        .expect("the static directory has a parent")
        .join(noctua_design_fonts::SERVED);
    // Emptied first: a face an earlier run wrote would still be found on disk
    // after the crate that carried it stopped carrying it.
    let _ = std::fs::remove_dir_all(&served);
    noctua_design_fonts::write_to(&served).expect("write the faces out");
    noctua_design_fonts_jp::write_to(&served).expect("write the Japanese slices out");
    noctua_design_fonts_kr::write_to(&served).expect("write the Korean slices out");
    noctua_design_fonts_sc::write_to(&served).expect("write the Chinese slices out");
    let faces = std::fs::read_to_string(out.join("fonts.css")).expect("fonts.css");
    let preload = std::fs::read_to_string(out.join("preload.html")).expect("preload.html");
    let mut asked = 0usize;
    for (text, opens) in [(&faces, "url(\""), (&preload, "href=\"")] {
        for reference in text.split(opens).skip(1) {
            let url = reference.split('"').next().expect("a closed reference");
            let face = std::fs::read(out.join(url))
                .unwrap_or_else(|_| panic!("the stylesheet asks for {url} and no crate wrote it"));
            assert!(
                face.starts_with(b"wOF2"),
                "{url} is served and is not a WOFF2 face"
            );
            asked += 1;
        }
    }
    assert!(
        asked > 100,
        "only {asked} faces were asked for, so this proves little"
    );
    let carried = noctua_design_fonts::FILES.len()
        + noctua_design_fonts_jp::FILES.len()
        + noctua_design_fonts_kr::FILES.len()
        + noctua_design_fonts_sc::FILES.len();
    // And each licence travelled with its faces, as the Open Font License asks.
    for (name, text) in noctua_design_fonts::LICENCES
        .iter()
        .chain(noctua_design_fonts_jp::LICENCES)
        .chain(noctua_design_fonts_kr::LICENCES)
        .chain(noctua_design_fonts_sc::LICENCES)
    {
        assert!(!text.trim().is_empty(), "{name} is carried empty");
        assert!(served.join(name).is_file(), "{name} was not written out");
    }

    // The Tailwind bridge is in the package, and every semantic colour it maps
    // a utility onto is one `scope.css`, written out beside it, declares.
    //
    // An application that composes its layout with Tailwind installs this
    // package and has nothing else, so the mapping is owed here. Inside the
    // repository it also sits under `packages/tokens/vendor/`, where every
    // test would find it whether or not it shipped.
    //
    // Read from the package's own list, which says what it carries whatever
    // is on disk.
    let (_, bridge) = noctua_design_dist::FILES
        .iter()
        .find(|(name, _)| *name == "tailwind/bridge.css")
        .expect("tailwind/bridge.css — the mapping a Tailwind consumer imports");
    let scope = std::fs::read_to_string(out.join("scope.css")).expect("scope.css");
    let mut mapped = 0usize;
    for reference in bridge.split("var(--nc-color-").skip(1) {
        let name = reference.split(')').next().expect("a closed reference");
        assert!(
            scope.contains(&format!("--nc-color-{name}:")),
            "the bridge maps a utility onto --nc-color-{name}, which scope.css does not declare"
        );
        mapped += 1;
    }
    assert!(
        mapped > 0,
        "the bridge maps nothing, so this proves nothing"
    );

    // And every size, radius and type utility it maps points at a token
    // `tokens.css` or `fonts.css`, written out beside it, declares. The bridge
    // once mapped colours alone, so `gap-4` and `min-w-0` emitted no rule and
    // an application's layout was drawn with no gap at all.
    let tokens = std::fs::read_to_string(out.join("tokens.css")).expect("tokens.css");
    let faces = std::fs::read_to_string(out.join("fonts.css")).expect("fonts.css");
    let mut sized = 0usize;
    for reference in bridge.split("var(--noctua-").skip(1) {
        let name = reference.split(')').next().expect("a closed reference");
        let declaration = format!("--noctua-{name}:");
        assert!(
            tokens.contains(&declaration) || faces.contains(&declaration),
            "the bridge maps a utility onto --noctua-{name}, which no shipped sheet declares"
        );
        sized += 1;
    }
    for utility in [
        "--spacing-0: var(--noctua-space-0);",
        "--spacing-4: var(--noctua-space-4);",
        "--radius-control: var(--noctua-radius-control);",
        "--text-body: var(--noctua-size-body);",
        "--font-ui: var(--noctua-font-ui);",
        "--spacing-shell-line: var(--noctua-shell-line);",
        "--spacing-target-min: var(--noctua-target-min);",
    ] {
        assert!(
            bridge.contains(utility),
            "the bridge in the package lacks `{utility}`"
        );
    }

    // The page's colour is data, for a host that paints its window before its
    // page has a first frame: the crate's table and the palette's file in the
    // package say one thing, and a light page is white. It was a literal in
    // `theme.css` and nowhere a native host could read it.
    {
        use noctua_design::model::{Backdrop, Mode, Palette};
        assert_eq!(
            Palette::DEFAULT.page(Mode::Light, Backdrop::Plain),
            Some([255, 255, 255]),
            "a light page is paper"
        );
        assert_eq!(Palette::DEFAULT.page(Mode::System, Backdrop::Plain), None);
        for palette in Palette::ALL {
            let name = format!("palettes/{}.json", palette.as_str());
            let (_, file) = noctua_design_dist::FILES
                .iter()
                .find(|(file, _)| *file == name)
                .unwrap_or_else(|| panic!("{name} — the palette's values"));
            for (mode, key) in [(Mode::Light, "\"light\": {"), (Mode::Dark, "\"dark\": {")] {
                let row = file
                    .split("\"page\": {")
                    .nth(1)
                    .and_then(|page| page.split(key).nth(1))
                    .and_then(|row| row.split('}').next())
                    .unwrap_or_else(|| panic!("{name} names no page colour"));
                for backdrop in Backdrop::ALL {
                    let [r, g, b] = palette.page(mode, backdrop).expect("an appearance");
                    let pair = format!("\"{}\": \"#{r:02x}{g:02x}{b:02x}\"", backdrop.as_str());
                    assert!(
                        row.contains(&pair),
                        "{name} and the crate disagree on {pair}: {row}"
                    );
                }
            }
        }
    }

    // Every ROOT class this markup carries has to be painted by the sheet.
    //
    // Root classes rather than every class, because some are deliberately
    // unstyled: `.nd-button-label` is a plain span the button's own rules lay
    // out, and a design system that had a rule for every span it renders would
    // be one nobody could override. What a consumer is owed is that the thing
    // they placed on the page is drawn.
    let mut painted = 0usize;
    for root in [
        "nd-heading",
        "nd-paragraph",
        "nd-button",
        "nd-switch",
        "nd-tag",
        "nd-badge",
    ] {
        assert!(
            markup.contains(&format!("class=\"{root}")),
            "this example stopped rendering {root}"
        );
        assert!(
            sheet.contains(&format!(".{root}")),
            "components.css has no rule for .{root}, so a consumer gets it unstyled"
        );
        painted += 1;
    }

    // And the sheet is the whole layer rather than a stub of one.
    let rendered = classes(&markup);
    let styled = rendered
        .iter()
        .filter(|class| sheet.contains(&format!(".{class}")))
        .count();
    assert!(
        styled * 2 > rendered.len(),
        "only {styled} of {} rendered classes are styled",
        rendered.len()
    );
    println!(
        "{linked} sheet(s) linked and present, {asked} face request(s) answered by {carried} \
         carried face(s), {mapped} colour(s) and {sized} design token(s) bridged to Tailwind, \
         {painted} component(s) rendered, every root class painted, \
         {styled} of {} classes styled by the shipped components.css.",
        rendered.len()
    );
}

/// Every `nd-` class in a rendered fragment.
fn classes(markup: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut rest = markup;
    while let Some(at) = rest.find("class=\"") {
        rest = &rest[at + 7..];
        let Some(end) = rest.find('"') else { break };
        for token in rest[..end].split_whitespace() {
            if token.starts_with("nd-") && !out.iter().any(|seen| seen == token) {
                out.push(token.to_owned());
            }
        }
        rest = &rest[end..];
    }
    out
}
