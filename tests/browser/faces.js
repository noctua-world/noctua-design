// How an engine tells a page that a face has loaded, for a test that holds one
// back.
//
// Chromium fires `loading` and then `loadingdone` on `document.fonts`.
// WebKitGTK 2.52.4, the engine Noctua Central's window runs in, fires `loading`
// alone, for a `FontFace` a script loads and for a face a stylesheet names,
// read by hand there with a face held back by its server. A script that
// measures again on `loadingdone` passes in Chromium and keeps what it
// measured in the face before in that window. So a test of a face that arrives
// late runs once as each engine tells it, and the suite, which runs Chromium
// alone, is told as WebKitGTK tells it by a script added before the page's own:
// every `loadingdone` a listener asks for is never fired.

/** Each engine's way of telling, as a script to add to the page first; Chromium's adds none. */
export const TOLD = {
  "as Chromium tells it": null,
  "as WebKitGTK tells it, with no loadingdone": () => {
    // The set's own prototype: Chromium has no `FontFaceSet` on the window.
    const set = Object.getPrototypeOf(document.fonts);
    const add = set.addEventListener;
    set.addEventListener = function (type, listener, options) {
      if (type === "loadingdone") return undefined;
      return add.call(this, type, listener, options);
    };
    Object.defineProperty(set, "onloadingdone", { configurable: true, get: () => null, set() {} });
  },
};
