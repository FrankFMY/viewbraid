import { initSync } from "../generated/wasm/viewbraid.js";

export { StreamCore } from "./core.js";
export type { PresenceProvider } from "./presence.js";
export { PresenceCore, PresenceHost } from "./presence.js";
export type * from "./protocol.js";
export type { StreamListener, StreamTransport, SubscriptionOptions, TypedDelivery } from "./subscription.js";
export { Subscription } from "./subscription.js";
export { ViewbraidError } from "./wire.js";
export const wasm_url = new URL("../generated/wasm/viewbraid_bg.wasm", import.meta.url);
let initialized = false;
let loading: Promise<void> | undefined;

export const init_viewbraid = (module: BufferSource | WebAssembly.Module): void => {
	// oxlint-disable-next-line node/no-sync -- Explicit Wasm instantiation from already-loaded bytes; no synchronous filesystem I/O.
	initSync({ module });
	initialized = true;
};

/** Share one in-flight load per module. The first caller owns the loader; a failure can be retried. */
export const load_viewbraid = (
	load: (url: URL) => BufferSource | WebAssembly.Module | PromiseLike<BufferSource | WebAssembly.Module>,
): Promise<void> => {
	if (initialized) return Promise.resolve();
	loading ??= Promise.resolve()
		.then(() => load(new URL(wasm_url.href)))
		.then(init_viewbraid)
		.finally(() => {
			loading = undefined;
		});
	return loading;
};
