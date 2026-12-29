# noctua-design-dist

What [`noctua-design`](https://github.com/noctua-world/noctua-design) ships to a
page: the stylesheets, the behaviour modules, the palettes and the theme data
they read — embedded, with one call that writes them out.

```toml
[build-dependencies]
noctua-design-dist = "0.4.4"
```

```rust
// build.rs
fn main() -> std::io::Result<()> {
    noctua_design_dist::write_to("static/dist")
}
```

`FILES` is the same set, as `(name, contents)`, if you would rather place them
yourself.

## What to do with them

**Copy the `<link>`s from `static/dist/base.html`** into your `<head>`. That file
is the list, generated, in the one order that works:

```html
<link rel="stylesheet" href="static/dist/tokens/css/ramp.css" />
<link rel="stylesheet" href="static/dist/scope.css" />
<link rel="stylesheet" href="static/dist/tokens/css/theme-blue-balanced.css"
      id="noctua-base-palette" />
<link rel="stylesheet" href="static/dist/tokens.css" />
<link rel="stylesheet" href="static/dist/tones.css" />
<link rel="stylesheet" href="static/dist/syntax.css" />
<link rel="stylesheet" href="static/dist/fonts.css" />
<link rel="stylesheet" href="static/dist/theme.css" />
<link rel="stylesheet" href="static/dist/components.css" />
<!-- then paste the contents of static/dist/bootstrap.html here -->
```

**Two things fail silently if you skip them.** The order is load-bearing —
`components.css` comes last so your own stylesheet, linked after it, still wins.
(The three things the system writes in a cascade layer, `noctua-defaults`, are
the cut a footer line makes once `footer-line.js` runs, the least rows it gives
a footer line with an expanded notice and a selection's colours, below, which a
rule of yours on the part it cuts, on that line or on `::selection` beats, in a
layer named after these links or in none; and, in a layer with no name, the
least length of the drawn scrollbar's thumb. The
margins a browser gives a component's paragraph, heading or list are your
page's, as in 0.4.0.) And `bootstrap.html` has to run inline in `<head>`: it stamps the theme
attributes before the first paint, and without it the page has **no palette at
all**, because this system's default palette is scope-anchored. (A page with no
theme switcher can write `<body data-palette="blue-balanced" data-theme="dark">`
instead.)

**A selection is drawn in the palette**, from 0.4.4, on every desktop and in
every engine that reads `color-mix()` (Chromium 111, Safari 16.2 and Firefox 113
on; an older one is given no rule and draws its own highlight, as in 0.4.3): a
wash of the accent under the page's ink, heavier where a reader
asks for more contrast, and on a solid fill the fill's own ink on the fill made
darker in light mode and lighter in dark. In light mode the wash stands only
1.34–1.50:1 from the surface it is drawn on, under the 3:1 WCAG 1.4.11 asks of a
mark, and that is a deliberate trade: the words on it read 8.5:1 or better on
the page's own surfaces. Where no palette applies, as around the one part of a
page that names one, the wash is a neutral grey and the words keep their own
ink, where 0.4.3 left the engine's own highlight. In WebKit, and in Chromium
before 134, it does not reach the elements inside a shadow root, whose words
keep the platform's selection, as in 0.4.3, until that root links these sheets
or writes a `::selection` rule of its own. A `::selection` rule of yours beats
it, outside any layer or in one named after these links; name its `color` as
well as its background, because the system names both and the cascade takes each
on its own. One written on a box reaches what the box holds in Chromium 135 and
later, which carry a selection down, as they did in 0.4.3, but for what draws
its own there: a scope inside it (`data-palette`, `data-theme`), what a fill
holds on a ground of its own (the `AILabel` a solid `Button` or an alert line
holds, the note a solid or pressed `Tag` holds), and the words of a solid fill,
which keep the fill's ink (a solid `Button`, `Tag` or `AILabel`, a pressed
`Tag`, a `Badge`'s mark, an alert line, the active option of a `Select` or a
`DateInput`, the chosen one of a `TagPicker` and a `Log`'s resume control), and
the days chosen in a `DatePicker` where a reader asks for more contrast. The
root is such a box, and a body that names the page's palette, as the one above
does, is a scope inside it: a selection written on the root alone,
`:root::selection`, reaches no word of that page, and in a layer named before
these links it reaches no word of any page. WebKit draws it on the box's own
words alone, as it always has, and so does Chromium before 135, as it did before
134. So name `.x ::selection` as well as `.x::selection`: the two reach
everything the box holds, in every engine. **Four things a page written for
0.4.3 may see change:** a selection of its own written on a box alone,
`.x::selection`, no longer reaches a solid fill the box holds, or what that fill
holds, or a scope inside the box, in Chromium 135 and later, nor any element
the box holds in Chromium 134, where 0.4.3 drew it there too, until it names
`.x ::selection` as well, and one written on the root alone may so reach no
word at all, as above, until it names `:root ::selection`;
a part it draws on a ground of its own, as a code theme's dark block on a light
page, and gives no `::selection`, has its selected words drawn in the page's ink
on the wash laid over that ground, where 0.4.3 drew the engine's own colours,
and they may not read there (1.6:1 for a light page's ink on a dark block in
Chromium 150 and WebKitGTK 2.52.4), until it names `.part::selection` and `.part
::selection`, its `color` and its background; a `::selection` of its own that
names its background alone has every word it covers drawn in the page's ink,
where 0.4.3 left a link, and in places a muted word, in its own colour, until it
names its `color` too; and a selection it draws in a cascade layer named before
these links, as Tailwind's `selection:` utilities are where the entry stylesheet
is linked first, which 0.4.3 allowed a page that loads no `footer-line.js`, is
drawn as the system's on what draws its own above, a solid fill's words among
it, in Chromium 135 and later, and on every word in WebKit and in Chromium
before 135, until that stylesheet is linked after them.

**A page WebKit zooms says so.** WebKit does not zoom a font size declared on
an SVG, and it zooms the stroke width on one while the lines inside draw it in
the drawing's own units. So where it zooms a page, as WebKitGTK does by the
screen's resolution over 96, every icon is drawn at its size over that zoom,
and its lines that zoom times as heavy. A page that knows the zoom writes
`<html data-nd-page-zoom style="--nd-page-zoom: 1.25">`, with its own zoom. An
icon's box is then `1em` times it, and the stroke width of an icon and of a
`Checkbox`'s tick is its weight over it, which WebKit zooms back to the weight.
Only there: elsewhere a declared font size and a stroke width are zoomed, and
an icon said to be zoomed is drawn that much larger and its lines that much
lighter. A page that says nothing draws every icon as 0.4.0 did, and the
attribute with no zoom reaching it, as where a policy refuses that inline style,
is a zoom of 1. This is for a page's zoom only, not a CSS `zoom` on an element,
under which WebKit draws an icon as 0.4.0 did.

The attribute moves no breakpoint. WebKit reads a `rem` in a media query at the
zoom, so under 1.75 a media query at `30rem` switches at 840 of the page's
pixels. Said or not, a component's media queries switch where 0.4.1's did, at
the reader's font size and in WebKit at the zoom times their width, with your
own in `rem`, as in 0.4.1. To have them switch at their width under the zoom,
ask for it on the root, `data-nd-page-breakpoints="px"`: there a component's
media queries switch at `480px` and `768px`, sixteen pixels to the `rem`,
whatever font size a reader sets. Container queries do not move, asked or not:
WebKit zooms a container's width as it zooms a `rem`, so a component's, in
`rem`, switch at their width under any zoom, for a container sized by what
holds it, as each component's is. Give one a length of your own in `width` or
`inline-size`, in any unit, a `calc()` of lengths alone included, and
WebKitGTK 2.52 reads it unzoomed, so a query in `rem` switches at the zoom
times its breakpoint, as in 0.4.1. Your own breakpoints do not move: those of
`dist/tailwind/bridge.css` and the `--noctua-breakpoint-*` tokens stay in
`rem`, and a media query at one of them still switches at the zoom. Where you
ask, write your own media queries in pixels, sixteen to the `rem`, where they
have to switch with the components. Under a zoom, write your container queries
by how the container is sized: in `rem` for one sized by what holds it
(`auto`, a percentage, alone or in a `calc()`, a flex or grid track, a
`min-width` or a `max-width`), where one in pixels switches at its breakpoint
over the zoom; in pixels for one you give a length of its own, where one in
pixels switches at its breakpoint under any zoom and one in `rem` at the zoom
times it. Or, to keep such a query in `rem`, give that length to a box around
the container and make the container `inline-size: 100%`. A component in a
shadow root is not reached by the ask outside it, and its media queries switch
in `rem`.

**A word wider than its line breaks at a hyphen where you ask.** A heading, an
option's name and its detail break such a word at the last letter that fits.
With `data-nd-page-hyphens="auto"` on an element around the components they are
`hyphens: auto`, so the engine breaks it at a hyphen in the element's `lang`,
where it has a dictionary for that language, and a fragment of `Code` in them
never hyphenates. The engine then also hyphenates a word at the end of a line
that it carries whole without the ask, so ask only where that is wanted. No box
is wider or narrower at its least for it.

**A page that names its controls elsewhere asks for no platform hint.** A
control that shows an icon and no words writes its name into `title` as well as
`aria-label`. Every engine draws a `title` under a resting pointer in the
platform's own face and theme, and Chromium and WebKitGTK read it as the
control's description. With `data-nd-page-titles="none"` on an element around
the components and `enhanceTitles()` from `dist/titles.js` run once, after the
ask, every element under it whose `title` is its own `aria-label` has that
`title` emptied, now and whenever one is written again; the name stays. Emptied,
not taken off, because an element with no `title` is given the hint of the
nearest element around it that has one. An `Abbr`'s and a `Truncate`'s `title`,
and a marked or refused day's, say something else and stay. A page that asks
nothing keeps every `title`, and nothing watches it. `none` is the one value
offered. A `Tooltip` around such a control empties its `title`, asked or not, as
it is enhanced, and gives it back on release. A `title` written on the control
after that stays until the `Tooltip` is released and enhanced again, since
`enhanceTooltips()` passes over one it holds, so a page that renames its
controls as it runs asks for `none` as well. The repository's README lists every
`title` the components write.

**A scrollbar at one size at every zoom, or one that hides itself, where you
ask.** WebKitGTK draws its own scrollbar in the screen's pixels and reads no
`thin`, so where it zooms a page its bar is smaller against the text the larger
the zoom: with overlay scrolling off, 12 of the page's pixels at 168 dots an
inch where it is 21 at 96. With `data-nd-page-scrollbars="drawn"` on the root
every scroller draws the theme's bar, `--noctua-space-2` wide in the page's
pixels, in the page's ink, or in that of its own words where no palette applies,
in Chromium and in WebKit, its thumb no shorter than `--noctua-space-8` but
where a rule of the page's for its own thumb says so, outside a cascade layer
named before these links; it takes its room where an overlay bar took none, so
ask only where that is wanted. Under forced colours the engine draws its own bar
again, in the system's colours. Firefox draws the thin bar, and so does a
`Prompt`'s field under every ask, as in 0.4.3, so its lines break where the copy
that draws its caret breaks them. So do a `<select>` with a `size` or
`multiple`, whose drawn thumb WebKitGTK would leave in the ink of the theme it
was first laid out in, and a frame: the page in it asks on its own root. The
page's ask does not reach into a shadow root: a scroller in one, where that root
links these sheets, asks for itself. WebKitGTK reads an ask as it makes a
scroller's bar, and keeps it: write each in the markup the page serves, since
one written, changed or taken off later reaches there only a box laid out after
it, where Chromium draws the bar afresh. On a page that reads from the right,
WebKitGTK 2.52.4 with its compositing on draws a window that scrolls beside a
bar that takes room as far left of where it answers the pointer as that bar is
wide, 8 pixels beside the drawn one: scroll such a page in a box, or ask on its
boxes. With its compositing off, `WEBKIT_DISABLE_COMPOSITING_MODE=1`, it paints
no page under the bar of a window that scrolls where that bar takes room, so the
strip there is white or dark grey, beside its own bar in 0.4.3 too:
`body::-webkit-scrollbar-track { background: var(--noctua-backdrop) }` gives it
the page's colour. And inside a flex or a grid layout it gives a box as tall as
what it holds the room of a bar along its foot only once all around it is laid
out, so as that bar comes a `Table` or a `Carousel`, each a flex layout of its
own, may draw a second one down its side wherever it stands, and a box of the
page's own lies past what holds it, until something lays the page out again:
`overflow-x: scroll` on the box that scrolls, `.nd-table-scroll` or
`.nd-carousel-track`, keeps the room always and ends that, as a `CodeBlock` does
itself under the ask. Nor may anything lay the page out before its stylesheets
have loaded: WebKitGTK runs a module before the stylesheets in the page's head
have loaded, and a size or a place a module reads then, as
`enhanceOptionLists()` reads for a list that fits, gives every scroller the
engine's bar for the life of the page. So a page that asks for the drawn bar
puts a classic script, external or written inline and neither `async` nor
`defer`, after its sheets and before its modules, which then run only once the
sheets have loaded, or has its modules wait for each sheet's `load`. One
scroller asks for itself and wins over the page: `data-nd-scrollbars="drawn"`,
`data-nd-scrollbars="engine"` for the thin bar, or
`data-nd-scrollbars="auto-hide"` for the drawn bar in the same room, its thumb
shown while the box scrolls or a pointer moves over it, and gone a second after,
and shown for as long as a pointer is on it or drags it, though in WebKitGTK one
let go with the pointer off it stays until the pointer moves again. That ask is
a box's: on the root it is the drawn bar, whose thumb never hides.
`enhanceScrollbars()` in `dist/scrollbars.js`, called once, hears every box of
the document, one drawn later too, and reads nothing laid out; before it runs,
after `releaseScrollbars()`, for a reader who asks for more contrast and under
forced colours the thumb always shows. A page that copies a box takes
`data-nd-bar-shown`, the mark of a thumb that shows, off the copy, whose thumb
would not hide with it. Where a box in a closed shadow root asks for `drawn` or
`auto-hide` and scrolls a `fit` `Table` that stands in a slot of it, the root's
host makes the same ask: no script sees that box from the table, which may
otherwise turn between a table and a stack on every frame.

**The typefaces are crates of their own.** `dist/fonts.css` asks for each at
`../assets/fonts/<file>`, beside the directory you wrote, and <!-- allow-reference: a URL relative to wherever the consumer put the sheet, not a path in this repository -->
`noctua-design-fonts` is those files with their licences:
`noctua_design_fonts::write_to("static/assets/fonts")`. The three CJK families
are `noctua-design-fonts-jp`, `-kr` and `-sc`, because a registry refuses a crate
over 10 MB and the faces together are 19 MB. Without them the page uses the
system font and nothing breaks.

Each behaviour module is an ES module a page imports directly, exporting
`enhanceX(root)` and `releaseX(root)`:

```html
<script type="module">
  import { enhanceTabs } from "/static/dist/tabs.js";
  enhanceTabs();
</script>
```

Import the two or three your markup needs; nothing pulls in the rest. A `fit`
table drawn again as it was keeps the least it measured where it is released
before what it holds and enhanced after it: call `releaseTables` before the
other releases and `enhanceTables` after the other enhancements. It measures
itself again as rows, words, `hidden` or a `Disclosure`'s `open` change inside
it; a class, a style or another attribute inside it, and a font around it set
anywhere but in the root's `style`, are measured where you change them between
`releaseTables` and `enhanceTables`. A CSS `zoom` around it is not followed.

An `OptionList` in `columns` with `fit` is drawn in the columns its room holds
where a scrollbar takes room, whatever brought the scrollbar, in a box that
scrolls it with `overflow: auto`. A box given `overflow: scroll` or a
`scrollbar-gutter` that stays keeps it in the columns beside its scrollbar. A
box whose `overflow` alone you change, what else the box that scrolls it holds
growing or shrinking, a page whose height alone changes and, where the page
scrolls the list, the window's height alone are followed at the list's next
change. Each list is read by itself: several in one box stay beside a scrollbar
that no one of them could free alone, as in 0.4.3. Only what the list saves is
counted: where words beside it in the box take fewer lines without the
scrollbar, the list may stay beside it, as in 0.4.3. It is laid out in more
columns only where it, and every box between it and the box that scrolls it,
takes the whole width of what holds it at no cap of its own: a list in a wrapper
of a width of its own, in a column at its `max-inline-size` or in a fixed box
over a page that scrolls stays beside the scrollbar, as in 0.4.3, and so does
one whose own root you give a class with an `overflow` other than `visible` or
`clip`. Where a column more would leave the box that scrolls it nothing to
scroll and the scrollbar's width would make room for it, but the list gets less
of that width, each change lays the list out in more columns and puts it back
beside the scrollbar: its reader stays where they were, but a glide of theirs
ends there, which went on in 0.4.3. It is so in a wrapper that would stand at
its `max-inline-size` with the scrollbar gone, in one centred by `auto` margins
at a width of its own, and where you cap the list itself. A box may scroll still
though the list saves as much height as the box has to scroll, as around a
wrapper with a `min-block-size` or a height of its own: each change does the
same there, but a glide ends only where its reader is further down than the box
scrolls with the list in more columns. Write `overflow-y: scroll` on the box
that scrolls it, or on `html` where the page does, and the list is left alone,
beside a scrollbar that always shows. The box taken to scroll it is the nearest
around it whose `overflow-y` is neither `visible` nor `clip`: a wrapper that
clips what it holds with `overflow: hidden`, or with `overflow-x: hidden`, which
turns its `overflow-y` to `auto`, is taken for that box, so the list stays
beside the scrollbar of the box around the wrapper, as in 0.4.3. Clip such a
wrapper with `overflow: clip` or `overflow-x: clip` instead. The body is never
taken for it, since its `overflow` is the window's: a body that scrolls itself,
as under a root with an `overflow` of its own, keeps the list beside its
scrollbar, as in 0.4.3. Scroll such a page in a box inside the body instead. To
keep the window's scrollbar at all times, write `overflow-y: scroll` on `html`
and not on the body: on the body it is not read as one that stays, and at some
widths each change then lays the list out in more columns and puts it back,
which ends a glide of the reader's. The box is looked for no further than a
shadow root the list is in, so a list in a shadow root that no box in it scrolls
stays beside the scrollbar, as in 0.4.3. The room a scrollbar takes is read in
whole pixels, so a list whose room holds a column more without the scrollbar by
less than a pixel may stay beside it. What the box has to scroll is read so too,
and a list whose columns would leave it fewer than two pixels to spare may stay
beside its scrollbar, as in 0.4.3.

In WebKitGTK a letter left half composed, a dead key with the focus moved away
before the letter after it, has the engine do what each later key does though a
script prevented it, until another letter is composed. So there the Enter that
picks an option of an `OptionList`, or a tag of a `TagPicker`, also submits the
form its field is in, or breaks the line of a text area, as that Enter did in
0.4.3, where it picked nothing. A field with `form=""` written on it is in no
form, and submits none. A `Prompt` breaks no line there for the Enter that sent,
and keeps its caret where the page wrote its text meanwhile. One released and
enhanced again before that other letter knows nothing of the first: it may break
the line, or lose its caret and what is typed next, as in 0.4.3. So release a
prompt only as the page takes it away: `enhancePrompts()` passes over one it
holds.

## With Tailwind

Nothing here needs Tailwind, and an application built on this system may use it.
`dist/tailwind/bridge.css` maps Tailwind v4's utilities onto the tokens: every
colour utility onto its `--nc-*` token, and the spacing scale, the radii, the type
sizes, line heights, weights, letter spacing and font roles, the shell's lengths,
the smallest target, the measure, the easings and the breakpoints onto their
`--noctua-*` tokens. It declares no colour and no length of its own. Link the sheets from
`base.html` as above, then import the bridge after Tailwind in the entry
stylesheet:

```css
@import "tailwindcss";
@import "./static/dist/tailwind/bridge.css";
```

**With `footer-line.js`, or a selection of your own, link the entry stylesheet
after the system's sheets.** `@import "tailwindcss"` names Tailwind's cascade
layers, and a layer ranks by where it is first named. Named before
`components.css`, they rank under `noctua-defaults`: the cut a footer line makes
across the part of yours that gives way beats an overflow utility on that part,
and the least rows the system gives a footer line with an expanded notice, new
in 0.4.3, beat an `auto-rows-*` utility on that line. Both reach only a line the
script has enhanced. The selection the system draws, new in 0.4.4, beats a
`selection:` utility on a solid fill, and on every word in WebKit and in
Chromium before 135, so a page of 0.4.3's that linked the entry stylesheet first
and draws its selection with one moves that link after the system's sheets to
have it there too, an edit 0.4.4 may ask of it, as it may ask a selection that
names its background alone to name its `color` too. A bundler that injects the
entry stylesheet decides where it lands. Nothing else of the system's is in a
layer but the least length of the drawn scrollbar's thumb, new in 0.4.4, which
beats a length a utility gives the thumb of a bar the page asked for, and no
other. So a page that does not load that script and draws no selection and no
such thumb of its own may link its sheets in either order, as with 0.4.0, and
Tailwind's preflight, in its `base` layer, takes the browser's margins off a
component's paragraph, heading and list as it did.

`bg-surface`, `text-fg` and `border-border` then follow the palette, the mode and
a theme scope exactly as the components do, and `gap-4`, `p-inset`, `min-w-0`,
`h-shell-line`, `rounded-control`, `text-body`, `leading-body`, `font-semibold`
and `font-ui` are the design tokens by name.

**A step of the spacing scale is a name, and a number between two steps is no
utility.** The bridge declares `--spacing-4` and sets the bare `--spacing` to
`initial`, so `gap-4` is `var(--noctua-space-4)` and `gap-5` emits nothing,
under either import. That takes out Tailwind's multiplier and nothing else:
`@import "tailwindcss"` still brings Tailwind's own type sizes, radii and
palette (`text-sm`, `rounded-md`). Import `tailwindcss/utilities.css` in its
place where the tokens are meant to be the whole vocabulary.

**A duration, a layer and a border width are utilities by the token's name.**
Tailwind has no theme variable for them, and its own are bare numbers
(`duration-150`, `z-10`, `border-2`), which no token stands behind. The bridge
adds `duration-fast`, `z-dialog`, `border-hairline` with its sides
(`border-b-hairline`), `outline-focus` and `outline-offset-focus`, and maps
`ease-out`, `ease-in-out` and `ease-linear`. A `border-hairline` and an
`outline-focus` each draw their line with no other class: the style comes with
the width. A `duration-fast` follows `prefers-reduced-motion`, as the token
does. The breakpoints are written as
lengths, and the scene tokens have no utility.

## The components themselves

This crate is only what a page links. The Dioxus components are
[`noctua-design`](https://crates.io/crates/noctua-design); the React ones are
`@noctua-world/design-react`, and `@noctua-world/design-dist` is this crate's
twin on npm — the same files, byte for byte.

## Licence

MIT OR Apache-2.0, at your option. Four sets of vendored files carry their own
terms, named in `LICENSE` in the repository: the typefaces (SIL OFL 1.1, and MIT
for the symbols), the icon drawings (ISC and MIT), three.js (MIT), and a
photographed owl that is CC BY-NC 4.0 and reaches the documentation site rather
than this crate.
