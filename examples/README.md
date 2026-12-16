# Two consumers, from outside the workspace

Both live outside the cargo workspace on purpose. A sibling project is not a
member of this one, and an example that compiled only because the workspace
resolved something for it would prove nothing about what an installed consumer
gets.

| | What it proves |
|---|---|
| `consumer-rust/` | The Dioxus crate builds and renders for a project that has only the crate — and every component's root class is painted by `dist/components.css`. Every face `dist/fonts.css` asks for is one the crates of faces wrote where it asks, every token the Tailwind bridge names is one a shipped sheet declares, and the page's colour in the theme crate is the one in the palette's file |
| `consumer-web/` | The stylesheets and the behaviour modules work in a plain HTML page: nine `<link>`s, two `import`s, and no build step of any kind |

```sh
cargo run --manifest-path examples/consumer-rust/Cargo.toml --target-dir "${CARGO_TARGET_DIR:-target}/examples"
xdg-open examples/consumer-web/index.html  # or let the browser suite open it
```

The first, from the repository root, builds into `examples/` in the target directory, `target/` or
wherever `CARGO_TARGET_DIR` puts it, which is where `cargo xtask check` builds and runs it. Where a
cargo configuration's `build.target-dir` moves the target directory instead, write that directory
in place of `target`. A `cargo run` inside `examples/consumer-rust` would start a build directory
of its own there, which nothing sweeps.

`tests/browser/consumer.spec.js` opens the web one and measures it, because
whether a page is *styled* is a question only a rendering engine answers.
