// A theme that can change while the app runs (a Settings choice between dark and light): one object
// that every component keeps from `useTheme()` at setup, whose tokens read the current theme each time.
// Opt-in: an app that never switches its theme ships none of it.
import { microtask, type ThemeTokens } from "@tv-ui/core";
import { themeSwitch } from "../../host/theme-switch";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * A theme that follows `current`: give it to the `ThemeProvider` (or `AppFrame`'s, `nav.Frame`'s `theme`)
 * once, and switch the theme by changing what `current` returns (a signal). Nothing is made again: a
 * token a component reads where it draws (a prop, a style sheet, a getter) reads the new theme, so a
 * switch recolors every node in place, keeps the focus, the scroll, an open dialog and its focus, and
 * shows no blank frame. The new colors land at once, also where a color has a transition (`themeSwitch`).
 *
 * Each read goes to `current()`, at every depth: `theme.colors` is itself live, so a component may keep
 * `const c = theme.colors` and read `c.primary` later. A token copied out at setup (`const muted =
 * theme.colors.mutedForeground`) keeps the value it had: kit code reads tokens where it draws.
 * Read once: `current` itself (read again on every token read, so keep it cheap: a signal).
 *
 * Any object of tokens works the same way: an app's own look beside the kit's
 * (`liveTheme(() => looks[name()])`) is typed as what `current` returns.
 */
export function liveTheme<T extends object = ThemeTokens>(current: () => T): T {
  // One proxy per path, so `theme.colors` is the same object on every read.
  const made = new Map<string, object>();
  let last: T | undefined;
  const at = (path: readonly string[]): unknown => {
    const now = current();
    if (last && now !== last && !themeSwitch.on) {
      themeSwitch.on = true;
      // The update that reads the new theme also writes it to the nodes, before any microtask.
      microtask(() => (themeSwitch.on = false));
    }
    last = now;
    let value: unknown = now;
    for (const key of path) value = isRecord(value) ? value[key] : undefined;
    return value;
  };
  const live = (path: readonly string[]): object => {
    const id = path.join("\u0000");
    const known = made.get(id);
    if (known) return known;
    const proxy = new Proxy({}, {
      get: (_, key) => {
        if (typeof key !== "string") return undefined;
        const value = at(path);
        const own = isRecord(value) ? value[key] : undefined;
        return isRecord(own) ? live([...path, key]) : own;
      },
      has: (_, key) => {
        const value = at(path);
        return isRecord(value) && key in value;
      },
      ownKeys: () => {
        const value = at(path);
        return isRecord(value) ? Object.keys(value) : [];
      },
      getOwnPropertyDescriptor: (_, key) => {
        const value = at(path);
        if (!isRecord(value) || typeof key !== "string" || !(key in value)) return undefined;
        const own = value[key];
        return { configurable: true, enumerable: true, writable: false, value: isRecord(own) ? live([...path, key]) : own };
      },
    });
    made.set(id, proxy);
    return proxy;
  };
  return live([]) as T;
}
