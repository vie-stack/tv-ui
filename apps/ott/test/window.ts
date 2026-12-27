// The window the app loads in, set before anything of it is imported.
import { vi } from "vitest";

export function setWindow(width: number, height: number, touch = false): void {
  Object.assign(window, { innerWidth: width, innerHeight: height });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: touch && /coarse/.test(query), addEventListener() {}, removeEventListener() {} }));
}
