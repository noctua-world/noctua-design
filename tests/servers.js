// The two servers the browser suite runs against, and the ports they listen on.
//
// `playwright.config.js` starts both: the built site, `docs-site/dist/`, and
// the repository root, for `examples/consumer-web/` and the `dist/` it links.
// Every spec that names an origin takes it from here, and no origin or server
// in the suite has its port written out, which `servers.spec.js` holds.
//
// FROM THE ENVIRONMENT, so two suites on one machine — two checkouts, or one
// and a copy made to review it — can run at once: NOCTUA_SITE_PORT for the
// site and NOCTUA_CONSUMER_PORT for the consumer, 8731 and 8732 when unset.
//
// A PAIR FOR EACH SUITE, NOT A PORT. Both servers are started with
// `reuseExistingServer`, so a suite that finds a server already listening on
// its port does not start its own: it runs against the one it found, which is
// another checkout's site if another suite started it, and says nothing.
//
// FAIL CLOSED. A value that is not a port — a typo, `0`, `65536`, `:8761` —
// stops the run rather than falling back to the default, which would be a run
// on the very ports the variable was set to keep it off. So does one port
// named for both servers, where the second would find the first and test it.

function port(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value === "") return fallback;
  if (!/^[1-9][0-9]{0,4}$/.test(value) || Number(value) > 65535) {
    throw new Error(`${name} is "${value}", which is not a port such as ${fallback}`);
  }
  return Number(value);
}

/** The port the built site is served on. */
export const SITE_PORT = port("NOCTUA_SITE_PORT", 8731);

/** The port the repository root is served on, for the consumer example. */
export const CONSUMER_PORT = port("NOCTUA_CONSUMER_PORT", 8732);

if (SITE_PORT === CONSUMER_PORT) {
  throw new Error(
    `NOCTUA_SITE_PORT and NOCTUA_CONSUMER_PORT are both ${SITE_PORT}; the two servers need a port each`,
  );
}

// THE LOOPBACK ADDRESS ALONE. `python3 -m http.server` listens on every
// interface unless it is given one, so while the suite ran it served the built
// site, and the whole repository root with `.git` in it, to anything that could
// reach the machine. Both servers are bound to the one address every origin
// below names, which is all the suite visits.

/** The address both servers listen on, and every origin names. */
export const HOST = "127.0.0.1";

/** The built site's origin, which is also every test's `baseURL`. */
export const SITE = `http://${HOST}:${SITE_PORT}`;

/** The repository root's origin. */
export const CONSUMER = `http://${HOST}:${CONSUMER_PORT}`;
