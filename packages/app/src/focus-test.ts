// An app's own test of the focus: its pages opened with the starts' default extensions on a stage that draws
// nothing, and walked by the focus rules. For development only: import it in a test, never in the app.
//
//   const pages = { home: page(() => <App at="/home" />), settings: page(() => <App at="/settings" />) };
//   expect(focusFaults(await testFocus(pages))).toBe("");
import type { Element } from "solid-js";
import type { HostAdapterExtension } from "@tv-ui/base";
import type { FocusSetting } from "@tv-ui/base/focus-test";
import { mountHeadless, type Headless, type HeadlessOptions } from "@tv-ui/adapter-viestack/headless";
import { vieStackDefaults, type VieStackDefault } from "./viestack";

export * from "@tv-ui/base/focus-test";
export { mountHeadless, type Headless, type HeadlessOptions } from "@tv-ui/adapter-viestack/headless";

export interface FocusPageOptions extends Omit<HeadlessOptions, "width" | "height" | "extensions"> {
  /** The extensions your start adds to the defaults (its `add`). */
  add?: readonly HostAdapterExtension[];
  /** The defaults your start leaves out (its `off`). */
  off?: readonly VieStackDefault[];
  /** Runs once the page is mounted: opens its dialog, waits for its data. */
  open?: (stage: Headless, setting: FocusSetting) => unknown;
}

/**
 * A page for `testFocus`: `ui` mounted in the setting's size with every default extension of the starts, the focus
 * look shown from the start as on a TV. `ui` gets the setting, for its language or theme.
 */
export function page(ui: (setting: FocusSetting) => Element, options: FocusPageOptions = {}): (setting: FocusSetting) => Promise<Headless> {
  const { add = [], off = [], open, ...rest } = options;
  return async (setting) => {
    const stage = await mountHeadless(() => ui(setting), { ...rest, width: setting.width, height: setting.height, extensions: [...vieStackDefaults(off, false), ...add] });
    await open?.(stage, setting);
    await stage.settle();
    return stage;
  };
}
