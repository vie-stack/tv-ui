// Opt-in: SearchPanel's keyboard with the Keyboard's layouts (Vietnamese among them). Its own module,
// so an app that keeps the default keyboard ships none of the Keyboard.
import { untrack } from "solid-js";
import { keyboardWidth } from "@tv-ui/core";
import { Keyboard, useTheme, type KeyboardControl, type KeyboardLayout } from "@tv-ui/component";
import { typingKeys } from "../../keyboard/OnScreenKeyboard";
import type { SearchKeyboard } from "../SearchPanel";

/**
 * A keyboard for `SearchPanel` that types with `layouts`, as the Keyboard does: the first one
 * shows, and its layout keys (`?123`, `ABC`) switch between them. Keys are the panel's size; the
 * keyboard is as wide as the layouts' widest row, and the results take the rest. Back and a
 * hardware keyboard work as on the default keyboard. Left from the first column of the results (or
 * the first chip) lands on the keyboard's key at the same height, the last of its row.
 *
 * ```tsx
 * <SearchPanel keyboard={searchKeyboard([vietnameseLayout, symbolsLayout, symbolsMoreLayout])} … />
 * ```
 */
export function searchKeyboard(layouts: readonly KeyboardLayout[]): SearchKeyboard {
  return (panel, keySize) => {
    const theme = useTheme();
    const look = { keyWidth: keySize, keyHeight: keySize, gap: theme.spacing.xs };
    const keys = typingKeys({
      onInput: (c) => panel.onQueryChange(panel.query + c),
      onDelete: () => panel.onQueryChange(panel.query.slice(0, -1)),
      onBack: () => panel.onBack?.(),
    });
    let control: KeyboardControl | undefined;
    return {
      width: keyboardWidth(layouts, look),
      enter: (y) => control?.focusRow(y, "end") ?? false,
      view: (
        <Keyboard
          layouts={layouts}
          panel={false}
          look={look}
          value={panel.query}
          onValueChange={panel.onQueryChange}
          onKeyDown={keys}
          autofocus={untrack(() => panel.autofocus ?? true)}
          control={(c) => (control = c)}
        />
      ),
    };
  };
}
