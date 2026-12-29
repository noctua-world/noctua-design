# noctua-design-fonts

Typefaces of the [Noctua design system](https://github.com/noctua-world/noctua-design),
embedded, with one call that writes them out.

Every face that ships whole: Noto Sans, Noto Serif and Noto Sans Display, Noctua Iosevka,
each with its Greek, Cyrillic and extended Latin faces beside it, the two Symbols Nerd Font
faces, and Noto Sans for Arabic, Hebrew, Devanagari, Thai, Ethiopic, Georgian, Armenian and
Mongolian. About 6 MB, most of it the extended alphabets and the symbols.

```toml
[build-dependencies]
noctua-design-dist = "0.4.4"
noctua-design-fonts = "0.4.4"
```

```rust
// build.rs
fn main() -> std::io::Result<()> {
    noctua_design_dist::write_to("static/dist")?;
    noctua_design_fonts::write_to("static/assets/fonts")
}
```

## Where the faces go

`dist/fonts.css`, from `noctua-design-dist`, declares every face and asks for each
at `../assets/fonts/<file>`: in `assets/fonts/`, beside the directory that holds <!-- allow-reference: a URL relative to wherever the consumer put the sheet, not a path in this repository -->
`dist/`. So a page that links `static/dist/fonts.css` needs this crate's files at
`static/assets/fonts/`. Every crate of faces writes flat, by the names the
stylesheet uses, so they all write into that one directory.

A host that serves from memory needs no directory: `FILES` is every face as
`(name, bytes)`, and `SERVED` is the path a page asks for them under.

A face that is not there costs nothing but itself: the stylesheet's stacks fall
back to the system's fonts, and a face is fetched only when a page draws a
character in its range.

Three things a page written for 0.4.3 may see change. A line with a mark typed
after its letter that Chromium draws in none of this system's faces, as x̃, a
word struck through, or a Vietnamese ấ or ằ typed decomposed, the way a Mac
writes a file name, makes Chromium fetch the role's Greek, Cyrillic and extended
Latin faces of the line's style, 334,304 bytes for Noto Sans, and in the display
role, whose stack goes on to the sans one's, the sans role's three as well,
664,580 bytes for the six. With every role and style on a page that is all 27,
2,580,764 bytes, which 0.4.3 never asked for. Chromium draws a letter typed so
whole in the face that holds the letter it composes into: a Vietnamese ạ or ờ in
the extended Latin face, where 0.4.3 drew it in a face of the machine's, so the
line may be wider or narrower than 0.4.3 drew it. A vowel with a circumflex or a
breve and a tone over it, as ấ or ằ, and a mark that composes into no letter, as
x̃ or a word struck through, are drawn in none of those faces but in a face of
the machine's, as 0.4.3 drew them. A line with any letter typed decomposed, as
Café with its accent typed after the e, makes WebKitGTK fetch the extended Latin
face of the line's role and style, 193,948 bytes for Noto Sans, and draw nothing
with it: with every role and style on a page that is all nine, 1,446,608 bytes.
Where such a line is italic, or in the mono role, WebKitGTK fetches the role's
upright default faces as well, those the page has not loaded, and draws nothing
with them either: 52,740 bytes for Noto Sans in italic, 17,528 for Noctua
Iosevka in regular or in bold and 35,056 in italic. And where a default face
cannot be used, a preloaded `optional` face that missed the first paint or a
file answered 404, on a machine with no face of that family's name, the same
line makes Chromium fetch the role's three alphabet faces of its style, 334,304
bytes for Noto Sans, the display role's line the sans role's three as well where
that face cannot be used either, and draw nothing with them: with every role and
style on a page that is 15 faces, 1,034,972 bytes, where the five preloaded
faces are late, and all 27 where every default face is answered 404. Chromium
draws each of these lines as 0.4.3 drew it but the letters it now draws in the
extended Latin face. WebKitGTK draws the words of each as 0.4.3 drew them, in a
line that may be a pixel or two shorter where its `line-height` is `normal`. And
in the serif and display roles, where the default face is not served and the
extended Latin one is, on a machine with no face of that family's name,
WebKitGTK fetches the latter for any Latin line and lays the line out on it, so
the line may be taller or shorter than 0.4.3's, and its words higher or lower in
it.

## The other faces

The faces are split across crates because a registry refuses a package over
10 MB and together they are 19 MB.

| Crate | Faces |
|---|---|
| `noctua-design-fonts` | the Latin faces and their Greek, Cyrillic and extended Latin, the code face, the symbols and eight other scripts |
| `noctua-design-fonts-jp` | Noto Sans JP |
| `noctua-design-fonts-kr` | Noto Sans KR |
| `noctua-design-fonts-sc` | Noto Sans SC |

On npm, `@noctua-world/design-fonts` holds all of them.

## Licence

The library is MIT OR Apache-2.0, at your option. The Noto faces and Noctua Iosevka are under the SIL Open Font License 1.1. Symbols Nerd
Font ships under the MIT license, and the icon sets it gathers keep their own: among
them CC BY 4.0, Apache 2.0, the OFL and the Unlicense. `ATTRIBUTION.md`, written out with
the faces, says where each set's terms are.

`LICENCES` holds each text, and `write_to` writes them beside the faces, because
the Open Font License requires its text to travel with the fonts.

**Generated** from `spec/fonts.toml` in that repository, and committed there.
Nothing in `src/` or `fonts/` is written by hand.
