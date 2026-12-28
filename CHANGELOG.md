# Changelog

## 0.2.0 · Viewbraid

- Use `viewbraid` in Rust and `@frankfmy/viewbraid` in TypeScript. Initialization is
  `init_viewbraid` and typed errors use `ViewbraidError`. The wire format is unchanged.
- Drain an explicit batch via `StreamCore.take(limit, now_ms)` without unpacking a tagged response.
- Use `load_viewbraid` to share an asynchronous load and retry after a failed fetch.
- Verify package and native archive versions against the same manifest.

## 0.1.1

- Prepare public npm distribution with explicit registry and access metadata.
- Document exact registry-version checks while preserving older GitHub archive installation.
- Keep the Rust crate nonpublishable and development workspace private.
- No runtime, declaration, dependency implementation or public API changes.

## 0.1.0

Initial standalone source and artifact format:

- Rust stream, presence and bounded list state machines with generated TypeScript protocol and
  genuine Wasm bindings.
- Explicit initialization and disposal; injectable transport, presence storage and list providers.
- Stable loaded windows spanning native partitions, with current values, deferred order, retained
  interaction custody, global duplicate checks and failure preflight.
- Local locked build, lint/type/native checks, packed consumers and retained dual-license notices.

No npm or Rust registry publication, hosted-run status, production certification or speed claim
is implied by this entry.
