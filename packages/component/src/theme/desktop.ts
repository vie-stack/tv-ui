// Compact desktop density theme presets: 1:1 desktop CSS typography, spacing, radii and focus ring
// sizes paired with the kit's WCAG-checked dark and light color palettes. Opt-in export alongside
// `darkTheme` and `lightTheme`; unused themes tree-shake out completely.
import type { ThemeTokens } from "@tv-ui/base";
import { darkTheme, lightTheme } from "./Theme";

// An editor keeps a lighter scrim and an even sheet: black at 70% behind a dialog and a sheet (in place of
// the styled overlays' 80% and 60%), and a sheet sliding 250 ms ease-out both ways, its scrim with it.
const scrims = { overlay: "#000000b3", sheetOverlay: "#000000b3" } as const;
const slide = { duration: 250, easing: "ease-out" } as const;

const compact: Omit<ThemeTokens, "colors"> = {
  // Hairline frames: fields, menus, panels and outlines draw 1-pixel borders, and a focused field
  // only turns its border the ring color (no thicker border, no second ring).
  borderWidth: 1,
  radius: { sm: 4, md: 6, lg: 10, full: 999 },
  spacing: { xs: 4, sm: 8, md: 12, lg: 20, xl: 32 },
  typography: {
    fontFamily: "Geist",
    sm: { fontSize: 12, lineHeight: 16 },
    md: { fontSize: 14, lineHeight: 20 },
    lg: { fontSize: 18, lineHeight: 24 },
    weight: { title: 600, heading: 600 },
  },
  // No scale on focus (owner rule 3); outer ring for content, focus fill for buttons (owner rule 12).
  focus: { ringWidth: 2, ring: "outer", ringOffset: 2, buttons: "fill", scale: 1 },
  motion: { duration: 150, easing: "ease-out", sheet: { enter: slide, exit: slide } },
};

/** Compact dark theme for desktop editor and studio applications (1:1 CSS pixel density). */
export const desktopDarkTheme: ThemeTokens = {
  ...compact,
  // A thin caret in the text's own color, as on a desktop.
  caret: { width: 1, color: darkTheme.colors.foreground },
  colors: { ...darkTheme.colors, ...scrims },
};

/** Compact light theme for desktop editor and studio applications (1:1 CSS pixel density). */
export const desktopLightTheme: ThemeTokens = {
  ...compact,
  caret: { width: 1, color: lightTheme.colors.foreground },
  colors: { ...lightTheme.colors, ...scrims },
};
