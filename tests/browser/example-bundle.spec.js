// The React example's bundle is what its last build wrote, and nothing older.
//
// esbuild names a shared chunk by a hash of what is in it
// (`--chunk-names=[name]-[hash]`) and never removes a file from the directory
// it writes. So every build that changed a chunk left the old one beside the
// new, `docs-site/assets/react/` only ever grew — a checkout held thirteen
// `.js` files where its last build wrote five — and the site build copied all
// of them. `build:example` empties the directory before esbuild writes it;
// this holds the script to that. The site's half, which copies only what the
// metafile names, is a Rust test in `docs-site/src/main.rs`.
//
// The script is run as written in `docs-site/package.json`, by `sh` with the
// package's binaries on the path, which is how pnpm runs it — but in a scratch
// directory of its own rather than through pnpm, which checks the workspace's
// install first and would rebuild the reader's own bundle besides. It runs in
// the browser suite because the Rust half of this repository must build with
// no Node installed (`NOCTUA.md §9.11`), as `bundle.spec.js` says of itself.

import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "../../docs-site");

test("the example bundle holds what its last build wrote, and no chunk of an earlier one", () => {
  const { scripts } = JSON.parse(readFileSync(join(site, "package.json"), "utf8"));
  const scratch = mkdtempSync(join(tmpdir(), "noctua-example-bundle-"));
  try {
    // `docs-site` as the script sees it: its sources and its dependencies,
    // linked, so esbuild reads what the real build reads and writes here.
    symlinkSync(join(site, "js"), join(scratch, "js"));
    symlinkSync(join(site, "node_modules"), join(scratch, "node_modules"));
    // What an earlier build left: a chunk of a hash this build does not make.
    const react = join(scratch, "assets/react");
    mkdirSync(react, { recursive: true });
    writeFileSync(join(react, "chunk-EARLIER0.js"), "export const earlier = 1;\n");

    execFileSync("sh", ["-c", scripts["build:example"]], {
      cwd: scratch,
      env: {
        ...process.env,
        PATH: `${join(site, "node_modules/.bin")}${delimiter}${process.env.PATH}`,
      },
      stdio: "pipe",
    });

    const meta = JSON.parse(readFileSync(join(react, "meta.json"), "utf8"));
    const wrote = Object.keys(meta.outputs).map((path) => basename(path));
    // The positive half first: a build that wrote nothing would leave a
    // directory that holds no stale chunk and proves nothing.
    expect(wrote, "the build wrote no entry").toContain("example-react.js");
    expect(
      readdirSync(react).sort(),
      "the directory holds files the last build did not write",
    ).toEqual([...wrote, "meta.json"].sort());
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
