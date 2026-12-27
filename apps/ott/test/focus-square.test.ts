// @vitest-environment happy-dom
// The app in a 4:3 window (./walk).
import { setWindow } from "./window";

setWindow(1024, 768);
await import("./walk");
