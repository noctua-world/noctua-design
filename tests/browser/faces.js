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
// every `loadingdone` a listener asks for is never fired, and a face says
// `error` for as long as it loads. WebKitGTK 2.52.4 says so of one whose
// `font-display` is `swap`, as the faces of the other alphabets are, and
// `loaded` of the same object once it came, with the set's own `status` at
// `loading` until then; of any other it says `loading`, as Chromium does. A
// script that took the face's word for a failure had the same faces before one
// came and after it, and measured nothing again.

/** Each engine's way of telling, as a script to add to the page first; Chromium's adds none. */
export const TOLD = {
  "as Chromium tells it": null,
  "as WebKitGTK tells it, with no loadingdone and a loading face in error": () => {
    // The set's own prototype: Chromium has no `FontFaceSet` on the window.
    const set = Object.getPrototypeOf(document.fonts);
    const add = set.addEventListener;
    set.addEventListener = function (type, listener, options) {
      if (type === "loadingdone") return undefined;
      return add.call(this, type, listener, options);
    };
    Object.defineProperty(set, "onloadingdone", { configurable: true, get: () => null, set() {} });
    const { get } = Object.getOwnPropertyDescriptor(FontFace.prototype, "status");
    Object.defineProperty(FontFace.prototype, "status", {
      configurable: true,
      get() {
        const status = get.call(this);
        return status === "loading" ? "error" : status;
      },
    });
  },
};

/**
 * A script to add to the page first that tells the page's `loading` listeners
 * of a face only when the test says so, as WebKitGTK 2.52.4 tells them of one
 * it takes from its memory: once the face has loaded, `ready` resolved
 * already. It drops every face at a change of the resolution and takes back
 * each the page draws as it next lays it out, and tells one `loading` for each
 * a frame later, so a page that draws four hears four of no face it had not.
 *
 * BY AN EVENT THE ENGINE DISPATCHES, a message on a port, since an engine
 * empties the microtasks after each listener it calls and a script's own
 * `dispatchEvent` after none: a page that measures a table for each listener
 * was measured one table at a time in WebKitGTK and all at once there.
 *
 * `ndTell(times)` tells them, and waits until the page has been drawn since.
 */
export const TOLD_ONCE_LOADED = () => {
  const set = Object.getPrototypeOf(document.fonts);
  const { addEventListener: add, removeEventListener: remove } = set;
  const { port1: heard, port2: tell } = new MessageChannel();
  heard.start();
  set.addEventListener = function (type, ...rest) {
    return type === "loading" ? heard.addEventListener("message", ...rest) : add.call(this, type, ...rest);
  };
  set.removeEventListener = function (type, ...rest) {
    return type === "loading" ? heard.removeEventListener("message", ...rest) : remove.call(this, type, ...rest);
  };
  window.ndTell = async (times) => {
    for (let at = 0; at < times; at += 1) {
      tell.postMessage(null);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
  };
};

/**
 * How many listeners a page has for what is told once to the whole page: a
 * face that starts loading, on its set of faces, and a `resize` of its window.
 * As the engine counts them, so one taken off by a signal is taken off here.
 */
export async function pageListeners(page) {
  const cdp = await page.context().newCDPSession(page);
  const count = async (expression, type) => {
    const { result } = await cdp.send("Runtime.evaluate", { expression });
    const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
    return listeners.filter((one) => one.type === type).length;
  };
  const counted = { loading: await count("document.fonts", "loading"), resize: await count("window", "resize") };
  await cdp.detach();
  return counted;
}
