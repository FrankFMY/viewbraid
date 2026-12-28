# Viewbraid

**Keep a live list honest when updates go missing, rows move or access changes.**

A user is editing a row at revision 41. An update arrives for 43, based on 42.
The view is missing the change that led to 42. Viewbraid signals that the stream
needs a new baseline. A separately managed list window lets the application decide
when to adopt a new order without moving an edit underneath the user.

[TypeScript API](API.md) · [Rust example](examples/stream.rs) · [Stream contract](CORE_CONTRACT.md) · [Build guide](BUILD.md)

![Revision 42 is missing. Request a new baseline before treating the view as current.](assets/recovery.png)

## What runs where

Rust owns the state machines. The ESM package ships the compiled WebAssembly and
typed bindings, so an application needs no Rust toolchain or runtime npm dependencies.

- `Stream`: causal snapshot/event delivery with scope, generation, revision and byte bounds.
- `Presence` and `PresenceHost`: prepare/store/commit observations with exact lost-ack retry.
- `ListPlan` and `ListWindow`: bounded page admission, diffs, stable slots and explicit order adoption.
- TypeScript `Subscription`, `ListHub` and `ListClient`: transport orchestration, permitted-query
  sharing, invalidation coalescing, and separate unsent draft custody.
- Optional `RevisionedWindow`: combines bounded native identity projections for a complete selection
  already loaded and authorized by its host, including selections larger than 500 rows.

This is not a server, database, authorization policy, query language, UI framework, or application
controller. It creates no sockets, timers or background services. There is no JavaScript replacement
for the Rust algorithms, and no fallback when Wasm is unavailable.

## Install

```sh
npm install https://github.com/FrankFMY/viewbraid/releases/download/v0.2.0/frankfmy-viewbraid-0.2.0.tgz
```

This installs `@frankfmy/viewbraid` from the [GitHub release](https://github.com/FrankFMY/viewbraid/releases/tag/v0.2.0). The pinned archive is ready to use; there is no build step in your application. To verify the download separately, compare its SHA-256 with `SHA256SUMS` on the release page.

You can also [build from source](#build-and-verify-from-a-clone). For a local install,
run `bun run pack` at the repository root after building, then install the generated
`.tgz` from your application. For Rust use a path dependency to the checkout; the
crate has `publish = false` and does not require a crates.io listing.

```toml
[dependencies]
viewbraid = { path = "../viewbraid" }
```

Run `node scripts/cargo.mjs run --locked --example stream` from the checkout to open a
synthetic scoped stream, accept one snapshot and drain the delivery.

## Node and Bun: explicit cold initialization

Use Node 24 or Bun 1.4.2 or newer. These are the tested baseline versions, not a guarantee about
every newer runtime. Save this as `example.mjs` after installation:

```js
import { readFile } from "node:fs/promises";
import { load_viewbraid, StreamCore } from "@frankfmy/viewbraid";

// Concurrent callers share this load. A failed read can be retried.
await load_viewbraid(url => readFile(url));
const scope = { product: "catalog", tenant: "demo", resource: "items", channel: "changes" };
const core = new StreamCore(scope, { max_events: 4, max_buffer_bytes: 4096, max_payload_bytes: 1024 });
try {
  // Synthetic local example. A real grant must come from current server authorization.
  const sync = core.open({ scope, actor_id: "reader", session_id: "session",
    permission_version: "1", expires_at_ms: 1000 }, 100);
  core.dispatch({ kind: "snapshot", snapshot: { scope, generation: sync.generation,
    epoch: "catalog-1", revision: "41", data: { count: 7 } } }, 100);
  console.log(core.take(1, 100)[0]?.data); // { count: 7 }

  // This change depends on revision 42, which this client never received.
  const { result } = core.dispatch({ kind: "event", event: {
    scope, generation: sync.generation, epoch: "catalog-1",
    previous: "42", revision: "43", data: { increment: 1 }
  } }, 101);
  if (result.kind === "receive" && result.received.kind === "resync") {
    console.log(result.received.reason, core.view().state); // gap syncing
    // In a real app, ask the server for an authorized snapshot using this request.
    const request = result.received.request;
    core.dispatch({ kind: "snapshot", snapshot: { scope, generation: request.generation,
      epoch: "catalog-1", revision: "43", data: { count: 11 } } }, 102);
    console.log(core.take(1, 102)[0]?.data, core.view().state); // { count: 11 } live
  }
} finally {
  core.dispose();
}
```

Run `node example.mjs` or `bun example.mjs`. A constructor that needs Wasm reports `not_ready`
before initialization. A successful import alone does not initialize the module. Initialize before
**every application construction path**, including lists, windows and presence; one initialization
per module instance is sufficient. No constructor fetches Wasm implicitly.

## Browser

Serve the installed `dist` and `generated/wasm` directories with their relative layout intact.
This minimal development page uses an import map; a bundler may instead copy the Wasm asset and
preserve the `wasm_url` reference. Serve Wasm as `application/wasm`.

```html
<script type="importmap">
{"imports": {
  "@frankfmy/viewbraid": "./node_modules/@frankfmy/viewbraid/dist/index.js",
  "@frankfmy/viewbraid/window": "./node_modules/@frankfmy/viewbraid/dist/window.js"
}}
</script>
<script type="module">
import { init_viewbraid, wasm_url } from "@frankfmy/viewbraid";
import { RevisionedWindow } from "@frankfmy/viewbraid/window";
const response = await fetch(wasm_url);
if (!response.ok) throw new Error(`Wasm fetch failed: ${response.status}`);
init_viewbraid(await response.arrayBuffer());
const window = new RevisionedWindow(
  { product: "catalog", tenant: "demo", resource: "items", channel: "list" }, "summary"
);
window.update({ epoch: "catalog-1", revision: "1" }, [
  { id: "item-1", revision: "1", value: { name: "Example" } }
]);
console.log(window.view().slots);
window.stop();
</script>
```

The local browser gate runs actual Chromium and WebKit. Browsers require WebAssembly,
TextEncoder/TextDecoder, structuredClone, AbortController and a secure context for randomUUID.
This does not qualify every browser, operating system, bundler or deployment policy.

## Exports and contracts

| Export | Contents |
| --- | --- |
| `@frankfmy/viewbraid` | `load_viewbraid`, `init_viewbraid`, `wasm_url`, `ViewbraidError`, `StreamCore`, `Subscription`, `PresenceCore`, `PresenceHost`, protocol types |
| `@frankfmy/viewbraid/protocol` | Rust-generated protocol types; runtime module is empty |
| `@frankfmy/viewbraid/lists` | `ListCore`, `ListPlan`, `ListClient`, `ListHub`, `default_list_config`, list types |
| `@frankfmy/viewbraid/window` | `RevisionedWindow` |
| `@frankfmy/viewbraid/wasm` | Raw `.wasm` asset, resolved as a URL/path; not a JavaScript module |

Read [API.md](API.md), the [core contract](CORE_CONTRACT.md), [lists contract](LISTS_CONTRACT.md),
[window contract](WINDOW_CONTRACT.md), and [build contract](BUILD.md). The installed package includes
the contracts, licenses and notices in `dist/`.

Hosts must authenticate every subscription/read, issue current grants, validate domain payloads,
keep consistent query revisions and snapshots, enforce total resource quotas, deliver revocations,
drive clocks/ticks, reconcile durable presence and dispose handles. Scope strings and locally
constructed grants are descriptors, never server permissions. Cancellation fences local delivery;
it cannot promise that an external operation rolled back.

The stream queue admits at most 1024 events and 4 MiB of payload JSON, with a 1 MiB per-payload
ceiling. A native list page admits at most 1000 rows and a 256 KiB frame. Defaults are smaller where
specified in the contracts. `RevisionedWindow` partitions identity projections into 250-row native
parts and never truncates the loaded selection. Its host owns the **total loaded rows and payload
bytes**; large values stay outside the native wire budget. It is not a way to send unlimited list
frames.

## Build and verify from a clone

Install Rust 1.94.0 with rustfmt, Clippy and the wasm32 target, Node 24, Bun 1.4.2, and the exact
wasm-bindgen CLI. The commands below run from this repository root:

```sh
git clone https://github.com/FrankFMY/viewbraid.git
cd viewbraid
rustup toolchain install 1.94.0 --profile minimal --component rustfmt --component clippy
rustup target add wasm32-unknown-unknown --toolchain 1.94.0
cargo +1.94.0 install wasm-bindgen-cli --version 0.2.105 --locked
bun install --frozen-lockfile
bun run test:native
bun run format:check
bun run check:native
bun run clippy
bun run build
bun run protocol:check
bun run lint
bun run check
bun run test
bun run pack
node scripts/cargo.mjs package --locked --allow-dirty
```

The toolchain file selects a local toolchain; no default/global toolchain switch is needed. The
wrapper uses one `target/` and remaps compiler paths. See [BUILD.md](BUILD.md) for packed-project
checks and the limits of reproducibility. Hosted workflows are not required for local verification.

## Continuous integration

[CI runs](https://github.com/FrankFMY/viewbraid/actions/workflows/ci.yml) run on
pull requests, pushes to `main`, and manual dispatch with Node 24.20.0, Bun 1.4.2,
the repository-pinned Rust 1.94.0 toolchain and wasm-bindgen 0.2.105.
They cover formatting, native check/Clippy/tests, genuine Wasm generation,
protocol freshness, binding types/lint/tests, dependency audit and
`test:consumers`: independent crate/Node/Bun/Chromium/WebKit parity and cold
constructors. Logs and consumer receipts are retained for seven days.
The workflow does not publish to npm or crates.io.

## Author and contact

Created and maintained by [Artem Prianishnikov (Артем Прянишников / FrankFMY)](https://github.com/FrankFMY).

- Email: [Pryanishnikovartem@gmail.com](mailto:Pryanishnikovartem@gmail.com) · [frankfmy@proton.me](mailto:frankfmy@proton.me)
- Telegram: [@FrankFMY](https://t.me/FrankFMY)
- Website: [frankfmy.com](https://frankfmy.com)
- Profiles: [GitHub](https://github.com/FrankFMY) · [LinkedIn](https://www.linkedin.com/in/frankfmy/) · [X](https://x.com/FrankFMY) · [npm](https://www.npmjs.com/~frankfmy)

## License
Licensed under **MIT OR Apache-2.0**, at your option. Copyright 2026 Artem Prianishnikov (FrankFMY).
See [LICENSE-MIT](LICENSE-MIT), [LICENSE-APACHE](LICENSE-APACHE), and
[third-party notices](THIRD-PARTY-NOTICES.md), including Unicode-3.0 and ts-rs notices.
