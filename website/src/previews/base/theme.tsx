// Live version of the example on docs/base/theme.
import { focusRing, noRing } from "@tv-ui/component";
import { Box, List, ThemeProvider, useTheme, type ThemeTokens } from "@tv-ui/base";

const myTheme: ThemeTokens = {
  colors: {
    background: "#000000ff", foreground: "#ffffffff",
    surface: "#111111ff", surfaceForeground: "#ffffffff",
    primary: "#e50914ff", primaryForeground: "#ffffffff",
    secondary: "#222222ff", secondaryForeground: "#ffffffff",
    muted: "#222222ff", mutedForeground: "#999999ff",
    destructive: "#dc2626ff", destructiveForeground: "#ffffffff",
    border: "#333333ff", ring: "#ffffffff",
  },
  radius: { sm: 6, md: 10, lg: 16, full: 999 },
  spacing: { xs: 8, sm: 16, md: 24, lg: 40, xl: 64 },
  typography: {
    fontFamily: "Geist",
    sm: { fontSize: 24, lineHeight: 32 },
    md: { fontSize: 30, lineHeight: 40 },
    lg: { fontSize: 40, lineHeight: 52 },
  },
  focus: { ringWidth: 4, scale: 1 },
  motion: { duration: 200, easing: "ease-out" },
};

// The docs' Tile, plus a focus look from the same tokens so the arrow keys show something.
function Tile() {
  const theme = useTheme();
  return (
    <Box
      width={300}
      height={170}
      color={theme.colors.surface}
      radius={theme.radius.lg}
      style={{ border: noRing(theme), $focus: { border: focusRing(theme) } }}
    />
  );
}

export const usage = () => (
  <ThemeProvider theme={myTheme}>
    <List gap={myTheme.spacing.md} autofocus>
      <Tile />
      <Tile />
      <Tile />
    </List>
  </ThemeProvider>
);
