// @vitest-environment happy-dom
// The app in a phone held upright (./walk).
import { setWindow } from "./window";

setWindow(393, 852, true);
await import("./walk");
