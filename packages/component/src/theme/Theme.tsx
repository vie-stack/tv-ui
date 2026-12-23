import { useTheme as useBaseTheme, type ThemeTokens } from "@tv-ui/base";

export { ThemeProvider, type Color, type ThemeTokens, type TextStyleToken, type Easing, type EasingName } from "@tv-ui/base";
export { focusRing, noRing, hoverRing, hoverColor, hoverWidth, linkHoverColor, hoverFill, hoverOutline, pictureHover, pressShade, pressStyle, pressFill, PRESS_FILL_TINT, HOVER_FILL_TINT, imageRing, noImageRing, imageRingReach, IMAGE_RING_OVERLAP, focusFill, focusFills, ringReach, skeletonColor, type HoverLook, type HoverStyle, type RingBorder } from "@tv-ui/core";

// Sizes for a 1920x1080 stage viewed from about three metres.
const shared: Omit<ThemeTokens, "colors"> = {
  radius: { sm: 8, md: 12, lg: 20, full: 999 },
  spacing: { xs: 8, sm: 16, md: 24, lg: 40, xl: 64 },
  typography: {
    fontFamily: "Geist",
    sm: { fontSize: 24, lineHeight: 32 },
    md: { fontSize: 30, lineHeight: 40 },
    lg: { fontSize: 40, lineHeight: 52 },
    // Titles and headings semibold: drawn so once the app loads Geist SemiBold (`weights: [600]`), else regular.
    weight: { title: 600, heading: 600 },
  },
  // No scale on focus: the ring (outside the control, 3 pixels from its edge; around a picture, no gap) or, on button-like
  // controls, the focus fill shows it. An app that wants focused controls to grow sets `scale` above 1.
  focus: { ringWidth: 4, ring: "outer", ringOffset: 3, buttons: "fill", scale: 1 },
  motion: { duration: 200, easing: "ease-out" },
};

// The fills step away from the background in a fixed order, one step each, in both themes:
// background, surface, muted, secondary. So a fill always differs from the one it sits on (a muted
// track on a surface panel, a background badge on a secondary track), and mutedForeground reads at
// 4.5:1 or more on all four. Theme.test.tsx checks both.

/** The default theme: light text on a near-black stage. */
export const darkTheme: ThemeTokens = {
  ...shared,
  colors: {
    background: "#0a0a0aff",
    foreground: "#fafafaff",
    surface: "#171717ff",
    surfaceForeground: "#fafafaff",
    primary: "#fafafaff",
    primaryForeground: "#171717ff",
    secondary: "#333333ff",
    secondaryForeground: "#fafafaff",
    muted: "#262626ff",
    mutedForeground: "#a3a3a3ff",
    destructive: "#dc2626ff",
    destructiveForeground: "#fafafaff",
    border: "#404040ff",
    ring: "#3b82f6ff",
    focus: "#2563ebff",
    focusForeground: "#ffffffff",
  },
};

export const lightTheme: ThemeTokens = {
  ...shared,
  colors: {
    background: "#ffffffff",
    foreground: "#0a0a0aff",
    surface: "#f5f5f5ff",
    surfaceForeground: "#0a0a0aff",
    primary: "#171717ff",
    primaryForeground: "#fafafaff",
    secondary: "#d9d9d9ff",
    secondaryForeground: "#171717ff",
    muted: "#e5e5e5ff",
    mutedForeground: "#5c5c5cff",
    destructive: "#dc2626ff",
    destructiveForeground: "#fafafaff",
    border: "#d4d4d4ff",
    ring: "#2563ebff",
    focus: "#1d4ed8ff",
    focusForeground: "#ffffffff",
  },
};

/** The nearest provided theme, else `darkTheme`. */
export const useTheme = (): ThemeTokens => useBaseTheme(darkTheme);
