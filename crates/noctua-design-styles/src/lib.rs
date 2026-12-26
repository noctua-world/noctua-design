//! The component rules this design system **ships**, and where each file is.
//!
//! # Why a crate holds CSS
//!
//! Because `noctua-design-runtime` already holds the JavaScript this way, and
//! one arrangement for one job is worth more than a better second one. What it
//! buys here is [`sources`]: **that array is the cascade**, so the order two
//! rules resolve in is one reviewable list rather than an accident of how a
//! directory happened to be read.
//!
//! Every file is a band of `docs-site/assets/shell.css` as it was written
//! there, in the order it was written. Nothing was reformatted when it moved,
//! and nothing should be: a rule whose specificity ties with another is decided
//! by which comes first, so a reordering has to be argued for, not made.
//!
//! # What a consumer's page inherits
//!
//! `base.css` reaches past this system's own components, and deliberately:
//!
//! - `[hidden] { display: none !important }`, the one `!important` here.
//! - a `:focus-visible` ring, which is every component's focus ring, and the
//!   same ring on `[data-nd-seat-focus]`, which is a second seat's.
//! - a control's corners on whatever has the focus, as in 0.4.0, so the ring
//!   of a link or a button that draws no box is rounded, a page's own
//!   included, but on a region and on a segment of a joined group.
//! - the same ring drawn inside a region, a list of choices, a log, a grid and
//!   a tree, whatever their markup. A tab's panel is left out: its ring stands
//!   off its box, as in 0.4.0, where nothing it holds covers it.
//! - a selection drawn in the palette, from 0.4.4: a wash of the accent under
//!   the page's ink, and on a solid fill the fill's own ink, in the
//!   `noctua-defaults` layer below.
//!
//! All five are low specificity and a consumer's own rules beat them: the
//! corners and the ring inside a region ask for what they leave out and for
//! the roles in `:where()`, so they weigh what the state alone does, and a
//! page's own `:focus-visible`, linked after, still shapes and places the
//! ring, as in 0.4.0. They are
//! written down because they are the price of the components looking right, and
//! a consumer should meet them here rather than discover them.
//!
//! **No reset ships.** A component sets the margins it spaces a block with,
//! and the zeros 0.4.0 shipped. The margins a browser gives a paragraph, a
//! heading or a list it leaves to the page, as 0.4.0 did: a zero written for
//! them takes a page's own spacing away, every layered utility of the page's
//! if it is written outside any layer, and the utilities in a layer the page
//! names before the system's sheets if it is written in one
//! (`tests/browser/margins.spec.js`). So a page with no reset of its own draws
//! those blocks with the browser's margins. The `noctua-defaults` cascade layer
//! `base.css` names first holds only the cut `dist/footer-line.js` asks for,
//! the least rows of a footer line with an expanded notice that script has
//! enhanced, and a selection's colours, which every rule of the page's
//! beats, in a layer named after the system's sheets or in none. A control that draws no box of its own has no corners at
//! rest, and takes a control's with the focus, outside any layer, as in 0.4.0,
//! so its ring is rounded under a page's layered reset. The sizes are written
//! for `box-sizing: border-box`. The site's shell sets it on everything, and a
//! component declares it only where it measured a need, so a page that leaves
//! it unset draws some boxes larger by their padding and border.
//!
//! `base.css` also declares the `--nd-*` custom properties that shipped
//! rules read, and `--nd-veil-selection`, which is internal and no API: a
//! page draws a selection of its own with a `::selection` rule of its own.
//! That makes the others a public name after being an internal one;
//! moving them into `spec/tokens.toml` as `--noctua-*` is the tidier answer and
//! it is a rename, not a move, so it is not done here.
//!
//! # What is NOT here
//!
//! The documentation site's own chrome — its header, drawer, sidebar, page
//! shape, example frames and variant grids — stays in
//! `docs-site/assets/shell.css`, which the site links **after** this, so the
//! documentation can override a component and never the reverse.

/// The directory these files live in, as written into the generated header.
pub const SOURCE_DIR: &str = "crates/noctua-design-styles/src/";

/// Every stylesheet this crate carries, as `(path, contents)`.
///
/// The list is long because the system has fifty families of rules, and one
/// entry per family is the shortest honest way to write which order they load
/// in. Splitting it would hide the cascade in two places.
///
/// **The order of this array is the cascade.** It is the order the rules were
/// written in `shell.css`, band for band, because that is the only order they
/// have ever been proved in.
#[must_use]
#[allow(
    clippy::too_many_lines,
    reason = "one line per stylesheet, and the order is the point"
)]
pub fn sources() -> [(&'static str, &'static str); 61] {
    [
        (
            "crates/noctua-design-styles/src/base.css",
            include_str!("base.css"),
        ),
        (
            "crates/noctua-design-styles/src/icon-glyph.css",
            include_str!("icon-glyph.css"),
        ),
        (
            "crates/noctua-design-styles/src/toolbar-group.css",
            include_str!("toolbar-group.css"),
        ),
        (
            "crates/noctua-design-styles/src/switch.css",
            include_str!("switch.css"),
        ),
        (
            "crates/noctua-design-styles/src/checkbox.css",
            include_str!("checkbox.css"),
        ),
        (
            "crates/noctua-design-styles/src/select.css",
            include_str!("select.css"),
        ),
        (
            "crates/noctua-design-styles/src/date-input.css",
            include_str!("date-input.css"),
        ),
        (
            "crates/noctua-design-styles/src/date-picker.css",
            include_str!("date-picker.css"),
        ),
        (
            "crates/noctua-design-styles/src/segmented.css",
            include_str!("segmented.css"),
        ),
        (
            "crates/noctua-design-styles/src/surfaces.css",
            include_str!("surfaces.css"),
        ),
        (
            "crates/noctua-design-styles/src/visually-hidden.css",
            include_str!("visually-hidden.css"),
        ),
        (
            "crates/noctua-design-styles/src/heading.css",
            include_str!("heading.css"),
        ),
        (
            "crates/noctua-design-styles/src/button.css",
            include_str!("button.css"),
        ),
        (
            "crates/noctua-design-styles/src/button-group.css",
            include_str!("button-group.css"),
        ),
        (
            "crates/noctua-design-styles/src/swatch.css",
            include_str!("swatch.css"),
        ),
        (
            "crates/noctua-design-styles/src/tag.css",
            include_str!("tag.css"),
        ),
        (
            "crates/noctua-design-styles/src/badge.css",
            include_str!("badge.css"),
        ),
        (
            "crates/noctua-design-styles/src/avatar.css",
            include_str!("avatar.css"),
        ),
        (
            "crates/noctua-design-styles/src/avatar-group.css",
            include_str!("avatar-group.css"),
        ),
        (
            "crates/noctua-design-styles/src/tag-picker.css",
            include_str!("tag-picker.css"),
        ),
        (
            "crates/noctua-design-styles/src/tree.css",
            include_str!("tree.css"),
        ),
        (
            "crates/noctua-design-styles/src/text.css",
            include_str!("text.css"),
        ),
        (
            "crates/noctua-design-styles/src/code-block.css",
            include_str!("code-block.css"),
        ),
        (
            "crates/noctua-design-styles/src/pagination.css",
            include_str!("pagination.css"),
        ),
        (
            "crates/noctua-design-styles/src/info.css",
            include_str!("info.css"),
        ),
        (
            "crates/noctua-design-styles/src/menu.css",
            include_str!("menu.css"),
        ),
        (
            "crates/noctua-design-styles/src/ai-label.css",
            include_str!("ai-label.css"),
        ),
        (
            "crates/noctua-design-styles/src/progress.css",
            include_str!("progress.css"),
        ),
        (
            "crates/noctua-design-styles/src/table.css",
            include_str!("table.css"),
        ),
        (
            "crates/noctua-design-styles/src/search.css",
            include_str!("search.css"),
        ),
        (
            "crates/noctua-design-styles/src/disclosure.css",
            include_str!("disclosure.css"),
        ),
        (
            "crates/noctua-design-styles/src/lineage.css",
            include_str!("lineage.css"),
        ),
        (
            "crates/noctua-design-styles/src/color-picker.css",
            include_str!("color-picker.css"),
        ),
        (
            "crates/noctua-design-styles/src/field.css",
            include_str!("field.css"),
        ),
        (
            "crates/noctua-design-styles/src/textarea.css",
            include_str!("textarea.css"),
        ),
        (
            "crates/noctua-design-styles/src/number-input.css",
            include_str!("number-input.css"),
        ),
        (
            "crates/noctua-design-styles/src/file-input.css",
            include_str!("file-input.css"),
        ),
        (
            "crates/noctua-design-styles/src/time-input.css",
            include_str!("time-input.css"),
        ),
        (
            "crates/noctua-design-styles/src/carousel.css",
            include_str!("carousel.css"),
        ),
        (
            "crates/noctua-design-styles/src/error-summary.css",
            include_str!("error-summary.css"),
        ),
        (
            "crates/noctua-design-styles/src/divider.css",
            include_str!("divider.css"),
        ),
        (
            "crates/noctua-design-styles/src/label.css",
            include_str!("label.css"),
        ),
        (
            "crates/noctua-design-styles/src/image.css",
            include_str!("image.css"),
        ),
        (
            "crates/noctua-design-styles/src/message-bar.css",
            include_str!("message-bar.css"),
        ),
        (
            "crates/noctua-design-styles/src/rating.css",
            include_str!("rating.css"),
        ),
        (
            "crates/noctua-design-styles/src/otp-field.css",
            include_str!("otp-field.css"),
        ),
        (
            "crates/noctua-design-styles/src/dialog.css",
            include_str!("dialog.css"),
        ),
        (
            "crates/noctua-design-styles/src/popover.css",
            include_str!("popover.css"),
        ),
        (
            "crates/noctua-design-styles/src/tooltip.css",
            include_str!("tooltip.css"),
        ),
        (
            "crates/noctua-design-styles/src/toast.css",
            include_str!("toast.css"),
        ),
        (
            "crates/noctua-design-styles/src/match-text.css",
            include_str!("match-text.css"),
        ),
        (
            "crates/noctua-design-styles/src/option-list.css",
            include_str!("option-list.css"),
        ),
        (
            "crates/noctua-design-styles/src/footer.css",
            include_str!("footer.css"),
        ),
        (
            "crates/noctua-design-styles/src/prompt.css",
            include_str!("prompt.css"),
        ),
        (
            "crates/noctua-design-styles/src/drawer.css",
            include_str!("drawer.css"),
        ),
        (
            "crates/noctua-design-styles/src/drawer-share.css",
            include_str!("drawer-share.css"),
        ),
        (
            "crates/noctua-design-styles/src/split.css",
            include_str!("split.css"),
        ),
        (
            "crates/noctua-design-styles/src/key-capture.css",
            include_str!("key-capture.css"),
        ),
        (
            "crates/noctua-design-styles/src/log.css",
            include_str!("log.css"),
        ),
        (
            "crates/noctua-design-styles/src/task-flow.css",
            include_str!("task-flow.css"),
        ),
        (
            "crates/noctua-design-styles/src/scrollbars.css",
            include_str!("scrollbars.css"),
        ),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    /// How many stylesheets ship is [`sources`]'s length, which the compiler
    /// holds to the list. A count written beside it is a second copy nothing
    /// holds: `COUNT` said 59 while the list carried 61, and nothing read it.
    #[test]
    fn no_count_of_the_stylesheets_is_written_by_hand() {
        let written: Vec<&str> = include_str!("lib.rs")
            .lines()
            .map(str::trim_start)
            .filter(|line| line.starts_with("pub const") && line.contains(": usize"))
            .collect();
        assert!(
            written.is_empty(),
            "a count beside sources(), which its length already says: {written:?}"
        );
    }

    /// A file added to `src/` and left out of [`sources`] ships nowhere and
    /// reports nothing. `include_str!` catches a rename; only this catches an
    /// arrival.
    #[test]
    fn every_stylesheet_in_this_crate_is_carried() {
        let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src");
        let mut on_disk: Vec<String> = std::fs::read_dir(&dir)
            .expect("the crate has a src directory")
            .filter_map(Result::ok)
            .map(|entry| entry.file_name().to_string_lossy().into_owned())
            .filter(|name| {
                std::path::Path::new(name)
                    .extension()
                    .is_some_and(|e| e == "css")
            })
            .collect();
        on_disk.sort();
        let mut carried: Vec<String> = sources()
            .iter()
            .map(|(path, _)| {
                path.rsplit('/')
                    .next()
                    .expect("a path has a last segment")
                    .to_owned()
            })
            .collect();
        carried.sort();
        assert_eq!(on_disk, carried, "src/ and sources() disagree");
    }

    /// An empty file is a band that was lost on its way here.
    /// The share a drawer is given is one rule for each whole percentage, one
    /// to a hundred, each handing over its own number and nothing else.
    ///
    /// `Drawer` took no size, so an interface could not draw the share of the
    /// window its state keeps for the drawer. A rule missing from the run is a
    /// share drawn as no share at all, and one with the wrong number is a
    /// drawer of another size, with nothing on the page to say so.
    #[test]
    fn a_drawers_share_is_a_rule_for_each_whole_percentage() {
        let text = include_str!("drawer-share.css");
        let rules: Vec<&str> = text
            .lines()
            .filter(|line| line.starts_with(".nd-drawer"))
            .collect();
        let expected: Vec<String> = (1..=100)
            .map(|share| {
                format!(".nd-drawer[data-nd-share=\"{share}\"] {{ --nd-drawer-share: {share}; }}")
            })
            .collect();
        assert_eq!(rules, expected);
        // And nothing else in the file is a rule.
        assert_eq!(text.matches('{').count(), 100);
        // The property they set is the one the drawer's own rules read.
        let drawer = include_str!("drawer.css");
        assert!(drawer.contains("var(--nd-drawer-share)"));
        assert!(drawer.contains("--nd-drawer-share: var(--noctua-shell-drawer-share-max);"));
    }

    /// The bars drawn over a box are nothing a selection takes, under each name
    /// an engine reads: `WebKitGTK` reads the prefixed one alone, and the
    /// browser suite runs Chromium, which reads either.
    #[test]
    fn a_selection_takes_no_overlay_bar_in_any_engine() {
        let sheet = include_str!("scrollbars.css");
        let head = "[data-nd-scrollbars=\"overlay\"] > .nd-scrollbars {";
        let (_, rule) = sheet.split_once(head).expect("the element's own rule");
        let (rule, _) = rule.split_once('}').expect("the rule closes");
        for name in ["-webkit-user-select", "user-select"] {
            let declared = format!("{name}: none;");
            assert!(
                rule.lines().any(|line| line.trim() == declared),
                "`.nd-scrollbars` does not say `{declared}`, so a selection \
                 through the box copies its bars"
            );
        }
    }

    #[test]
    fn no_stylesheet_is_empty() {
        for (path, text) in sources() {
            assert!(text.trim().len() > 40, "{path} carries nothing");
        }
    }

    /// Balanced braces are the cheapest proof that a band arrived whole. The
    /// count is per file so the failure names the file rather than the sheet.
    #[test]
    fn every_stylesheet_closes_what_it_opens() {
        for (path, text) in sources() {
            let opened = text.matches('{').count();
            let closed = text.matches('}').count();
            assert_eq!(
                opened, closed,
                "{path} opens {opened} blocks and closes {closed}"
            );
        }
    }

    // Whether a shipped rule names a class only the documentation site draws is
    // asked where it can be asked properly, over selectors rather than over the
    // text: `noctua_design_emit::styles`, which reads both stylesheets and the
    // set of classes the components can actually emit.
}
