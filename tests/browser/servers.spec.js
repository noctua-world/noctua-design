// The suite's two servers listen on the ports the environment names.
//
// `tests/servers.js` reads NOCTUA_SITE_PORT and NOCTUA_CONSUMER_PORT, and
// `playwright.config.js` starts both servers from what it read. Two suites on
// one machine are kept apart by nothing else, so a port written anywhere in
// the suite is a run that meets the other suite's server and tests its
// checkout without a word.
//
// So four things are held here, none of which needs a browser: what the ports
// resolve to, with the environment empty, set and set wrongly; what the config
// builds from them; that no origin and no server in the suite has its port
// written out; and that each server answers on the loopback address alone.

import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync, readdirSync } from "node:fs";
import { connect, createServer } from "node:net";
import { fileURLToPath, pathToFileURL } from "node:url";

import { expect, test } from "@playwright/test";

const root = fileURLToPath(new URL("../..", import.meta.url));
const SERVERS = new URL("../servers.js", import.meta.url).href;
const CONFIG = pathToFileURL(`${root}playwright.config.js`).href;

/**
 * Imports `module` in a Node of its own, whose environment is this one's
 * without either port and with `ports` added, and prints what `report` makes
 * of it. A process of its own because a module is evaluated once per process,
 * and this one's already read the environment the run was started with.
 */
function resolved(module, report, ports = {}) {
  const env = { ...process.env, ...ports };
  for (const name of ["NOCTUA_SITE_PORT", "NOCTUA_CONSUMER_PORT"]) {
    if (!(name in ports)) delete env[name];
  }
  const child = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `const m = await import(${JSON.stringify(module)}); console.log(JSON.stringify((${report})(m)));`,
    ],
    { cwd: root, env, encoding: "utf8" },
  );
  return {
    status: child.status,
    value: child.status === 0 ? JSON.parse(child.stdout) : null,
    error: child.stderr,
  };
}

const ORIGINS = "(m) => [m.SITE, m.CONSUMER]";

/** The origin a server on `port` is visited at. */
const at = (port) => `http://127.0.0.1:${port}`;

test("the servers take 8731 and 8732 when the environment names no port", () => {
  expect(resolved(SERVERS, ORIGINS).value).toEqual([at(8731), at(8732)]);
  // An empty variable is an unset one, as NOCTUA_SHARD's is.
  const empty = resolved(SERVERS, ORIGINS, { NOCTUA_SITE_PORT: "", NOCTUA_CONSUMER_PORT: "" });
  expect(empty.value).toEqual([at(8731), at(8732)]);
});

test("the servers take the ports the environment names, each on its own", () => {
  expect(
    resolved(SERVERS, ORIGINS, { NOCTUA_SITE_PORT: "8761", NOCTUA_CONSUMER_PORT: "8762" }).value,
  ).toEqual([at(8761), at(8762)]);
  expect(resolved(SERVERS, ORIGINS, { NOCTUA_SITE_PORT: "8761" }).value).toEqual([at(8761), at(8732)]);
  expect(resolved(SERVERS, ORIGINS, { NOCTUA_CONSUMER_PORT: "8762" }).value).toEqual([
    at(8731),
    at(8762),
  ]);
});

// FAIL CLOSED: a run on the default ports is the one the variable was set to
// prevent, so a value that is not a port stops the run rather than falling
// back to them.
for (const value of ["0", "65536", "08761", "8761x", ":8761", " 8761", "-1", "8761.0"]) {
  test(`NOCTUA_SITE_PORT="${value}" stops the run`, () => {
    const run = resolved(SERVERS, ORIGINS, { NOCTUA_SITE_PORT: value });
    expect(run.status, `"${value}" was taken as a port`).not.toBe(0);
    expect(run.error).toContain(`NOCTUA_SITE_PORT is "${value}", which is not a port`);
  });
}

test(`NOCTUA_CONSUMER_PORT="8762x" stops the run`, () => {
  const run = resolved(SERVERS, ORIGINS, { NOCTUA_CONSUMER_PORT: "8762x" });
  expect(run.status, `"8762x" was taken as a port`).not.toBe(0);
  expect(run.error).toContain(`NOCTUA_CONSUMER_PORT is "8762x", which is not a port`);
});

test("one port named for both servers stops the run", () => {
  const run = resolved(SERVERS, ORIGINS, { NOCTUA_SITE_PORT: "8761", NOCTUA_CONSUMER_PORT: "8761" });
  expect(run.status, "both servers were given 8761").not.toBe(0);
  expect(run.error).toContain("the two servers need a port each");
});

const SERVED =
  "({ default: c }) => [c.use.baseURL, ...c.webServer.flatMap((s) => [s.command, s.url])]";

/** What the config is expected to build for a site and a consumer port. */
const served = (site, consumer) => [
  at(site),
  `python3 -m http.server ${site} --bind 127.0.0.1 --directory docs-site/dist`,
  `${at(site)}/en/intro/`,
  `python3 -m http.server ${consumer} --bind 127.0.0.1 --directory .`,
  `${at(consumer)}/examples/consumer-web/index.html`,
];

test("the config serves and visits the ports the environment names", () => {
  expect(resolved(CONFIG, SERVED).value).toEqual(served(8731, 8732));
  expect(
    resolved(CONFIG, SERVED, { NOCTUA_SITE_PORT: "8761", NOCTUA_CONSUMER_PORT: "8762" }).value,
  ).toEqual(served(8761, 8762));
});

// An origin with its port written out, or a server started on a written port.
// Matched in comments as well as code, and in `tests/servers.js` too, which
// writes its defaults as numbers and builds every origin from them.
const WRITTEN_PORT = /(?:127\.0\.0\.1|localhost|\[::1\]|0\.0\.0\.0):[0-9]|http\.server\s+[0-9]/;

test("no origin and no server in the suite has its port written out", () => {
  const files = [
    "playwright.config.js",
    ...readdirSync(`${root}tests`, { recursive: true })
      .map((name) => `tests/${String(name).replaceAll("\\", "/")}`)
      .filter((name) => /\.[cm]?js$/.test(name)),
  ];
  expect(files, "the walk found none of the suite's specs").toContain("tests/browser/consumer.spec.js");
  const found = files.flatMap((name) =>
    readFileSync(`${root}${name}`, "utf8")
      .split("\n")
      .flatMap((line, index) => (WRITTEN_PORT.test(line) ? [`${name}:${index + 1}: ${line.trim()}`] : [])),
  );
  expect(found, "a port written out is one NOCTUA_SITE_PORT and NOCTUA_CONSUMER_PORT do not move").toEqual(
    [],
  );
});

/** A port nothing listens on, as the system hands one out. */
function freePort() {
  return new Promise((done, fail) => {
    const server = createServer();
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });
}

/** Whether anything takes a connection to `host` on `port`. */
function answers(host, port) {
  return new Promise((done) => {
    const socket = connect({ host, port });
    socket.setTimeout(2_000);
    socket.once("connect", () => {
      socket.destroy();
      done(true);
    });
    socket.once("error", () => done(false));
    socket.once("timeout", () => {
      socket.destroy();
      done(false);
    });
  });
}

// THE LOOPBACK ADDRESS ALONE. A server `python3 -m http.server` starts with no
// address listens on every interface, and served the site and the repository
// root, `.git` included, to the network for as long as the suite ran. Each
// command the config builds is started here, on ports the system hands out,
// and asked twice: at 127.0.0.1, which it must answer, and at 127.0.0.2, which
// is the same machine's loopback on Linux and Windows, and which a server
// listening on every interface answers too. macOS gives its loopback interface
// 127.0.0.1 alone, so there the second question has nothing to ask.
test("each server listens on the loopback address alone", async () => {
  test.setTimeout(60_000);
  const site = await freePort();
  let consumer = await freePort();
  while (consumer === site) consumer = await freePort();
  const commands = resolved(CONFIG, "({ default: c }) => c.webServer.map((s) => s.command)", {
    NOCTUA_SITE_PORT: String(site),
    NOCTUA_CONSUMER_PORT: String(consumer),
  }).value;
  expect(commands, "the config starts the two servers").toHaveLength(2);
  for (const [command, port] of [
    [commands[0], site],
    [commands[1], consumer],
  ]) {
    const [program, ...args] = command.split(" ");
    const child = spawn(program, args, { cwd: root, stdio: "ignore" });
    const exited = Promise.race([once(child, "exit"), once(child, "error")]);
    try {
      await expect.poll(() => answers("127.0.0.1", port), { message: `${command} answers`, timeout: 20_000 }).toBe(true);
      if (process.platform !== "darwin") {
        expect(await answers("127.0.0.2", port), `${command} answers past 127.0.0.1`).toBe(false);
      }
    } finally {
      child.kill();
      await exited;
    }
  }
});
