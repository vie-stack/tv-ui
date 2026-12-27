// @vitest-environment happy-dom
// The app in a TV (./walk).
import { setWindow } from "./window";

setWindow(1920, 1080);
await import("./walk");
