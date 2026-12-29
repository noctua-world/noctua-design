// How a test asks Chrome for scrollbars that take no room.
//
// NAMED ONCE, AND WITH ITS MODE. Chrome 150 draws overlay scrollbars at the
// feature's bare name. Chrome 158 reads a mode beside it, whose default follows
// the machine: under the bare name a headless Chrome on Linux drew bars 10 and
// 15 pixels wide, and the three tests that ask for none failed where they say
// so, on CI's Chrome and not on an older one. With the mode named both draw
// none, and a bar a page draws itself keeps its room in both.
//
// The suite's own scrollbars are hidden by `--hide-scrollbars`, which
// Playwright passes: a launch with this argument leaves that one out, or no
// bar is there at all.

/** The argument that has Chrome draw its scrollbars over the page. */
export const OVERLAY_SCROLLBARS = "--enable-features=OverlayScrollbar:mode/overlay";
