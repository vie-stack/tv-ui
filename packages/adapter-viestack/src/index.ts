// Public API of @tv-ui/adapter-viestack: tv-ui on @js-stack/renderer. The opt-in extensions are
// subpaths, with adapter-solidtv's names: `@tv-ui/adapter-viestack/overlay`, `/scroll`, ….
import "./augment";

export { viestack, render, metaOf, kitChildren } from "./adapter";
export type { Stage, StagePointer, VieStackAdapter, VieStackOptions } from "./adapter";
