# @frankfmy/viewbraid

A realtime view can be connected and still be missing data. Viewbraid combines
revision checks, scoped streams, presence and stable list windows. This package
ships the Rust WebAssembly module, its generated loader and typed ESM bindings.
There are no runtime npm dependencies.

```sh
npm install https://github.com/FrankFMY/viewbraid/releases/download/v0.2.0/frankfmy-viewbraid-0.2.0.tgz
```

[Recover a missing update](https://github.com/FrankFMY/viewbraid#node-and-bun-explicit-cold-initialization) · [API guide](https://github.com/FrankFMY/viewbraid/blob/main/API.md) · [Build from source](https://github.com/FrankFMY/viewbraid#build-and-verify-from-a-clone)

```js
import { readFile } from "node:fs/promises";
import { load_viewbraid, StreamCore } from "@frankfmy/viewbraid";
await load_viewbraid(url => readFile(url));
const core = new StreamCore(
  { product: "catalog", tenant: "demo", resource: "items", channel: "changes" },
  { max_events: 4, max_buffer_bytes: 4096, max_payload_bytes: 1024 }
);
console.log(core.view().state); // dormant
core.dispose();
```

Node 24 and Bun 1.4.2 are the runtime baselines. In browsers, fetch `wasm_url`, check the response,
and call `init_viewbraid(await response.arrayBuffer())` before any native-backed constructor. Byte
loading is asynchronous; initialization itself is synchronous and idempotent. Concurrent `load_viewbraid` calls share one loader. After a load failure, retry with a new call.
`StreamCore.take(limit, now_ms)` consumes a bounded batch of deliveries. A cold import is
not initialization. Preserve the adjacent `dist` / `generated/wasm` layout when serving assets.

Exports: the root has initialization, stream/subscription/presence APIs and protocol types;
`/protocol` has generated types; `/lists` has ListCore, ListPlan, ListClient, ListHub and list types;
`/window` has RevisionedWindow; `/wasm` resolves the raw Wasm asset, not a JavaScript module.

Read [API](https://github.com/FrankFMY/viewbraid/blob/main/API.md), [core](https://github.com/FrankFMY/viewbraid/blob/main/CORE_CONTRACT.md), [lists](https://github.com/FrankFMY/viewbraid/blob/main/LISTS_CONTRACT.md),
[window](https://github.com/FrankFMY/viewbraid/blob/main/WINDOW_CONTRACT.md) and [build](https://github.com/FrankFMY/viewbraid/blob/main/BUILD.md) contracts. Hosts own current authority,
domain validation, clocks, total quotas, consistent provider snapshots and revocation delivery.
The loaded window retains complete host-admitted values outside the bounded native identity
projection: it has no implicit total loaded-row or value-byte cap and never silently truncates.
Dispose or stop owned handles. Cancellation cannot undo external storage or queries.

MIT OR Apache-2.0, at your option. Copyright 2026 Artem Prianishnikov (FrankFMY).
Full [MIT](https://github.com/FrankFMY/viewbraid/blob/main/LICENSE-MIT), [Apache](https://github.com/FrankFMY/viewbraid/blob/main/LICENSE-APACHE) and
[third-party notices](https://github.com/FrankFMY/viewbraid/blob/main/THIRD-PARTY-NOTICES.md) are included, with Unicode-3.0 and ts-rs notices.

## Author and contact

Created and maintained by [Artem Prianishnikov (Артем Прянишников / FrankFMY)](https://github.com/FrankFMY).

- Email: [Pryanishnikovartem@gmail.com](mailto:Pryanishnikovartem@gmail.com) · [frankfmy@proton.me](mailto:frankfmy@proton.me)
- Telegram: [@FrankFMY](https://t.me/FrankFMY)
- Website: [frankfmy.com](https://frankfmy.com)
- Profiles: [GitHub](https://github.com/FrankFMY) · [LinkedIn](https://www.linkedin.com/in/frankfmy/) · [X](https://x.com/FrankFMY) · [npm](https://www.npmjs.com/~frankfmy)
