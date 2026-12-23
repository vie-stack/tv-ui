// A web display ad at a chosen place in the layout: import { AdSlot, insProvider, testAdProvider } from
// "@tv-ui/base/ad-slot", with the adapter's `pagePlace` extension. Opt-in: no package index re-exports it,
// so an app without ads holds none of it.
export * from "./AdSlot";
export * from "./providers";
export * from "./allowed";
