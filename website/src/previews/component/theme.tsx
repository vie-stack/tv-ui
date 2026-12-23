// Live versions of the examples on docs/component/theme.
import type { Element } from "solid-js";
import { Box, Button, Focusable, List, Text, ThemeProvider, darkTheme, focusRing, lightTheme, noRing, useTheme, type ThemeTokens } from "@tv-ui/component";

const brand: ThemeTokens = {
  ...darkTheme,
  colors: { ...darkTheme.colors, primary: "#e50914ff", ring: "#ffffffff" },
};

// The same Button under the preview's theme, lightTheme and a brand theme.
export const usage = () => (
  <List autofocus>
    <Button>Play</Button>
    <ThemeProvider theme={lightTheme}>
      <Button>Play</Button>
    </ThemeProvider>
    <ThemeProvider theme={brand}>
      <Button>Play</Button>
    </ThemeProvider>
  </List>
);

function Panel(props: { children: Element }) {
  const theme = useTheme();
  return (
    <Box color={theme.colors.surface} radius={theme.radius.lg} padding={theme.spacing.lg} direction="row">
      {props.children}
    </Box>
  );
}

export const panel = () => (
  <Panel>
    <List autofocus>
      <Button>Play</Button>
      <Button variant="secondary">Add to list</Button>
    </List>
  </Panel>
);

const inner: ThemeTokens = { ...darkTheme, focus: { ...darkTheme.focus, ring: "inner", buttons: "ring" } };

// A tile shows focus with the outer ring; a button with the focus fill. Below: the same under a
// theme with `ring: "inner"` and `buttons: "ring"`.
function Tile(props: { label: string }) {
  const theme = useTheme();
  return (
    <Focusable
      label={props.label}
      width={200}
      height={120}
      style={{ color: theme.colors.secondary, radius: theme.radius.md, border: noRing(theme), $focus: { border: focusRing(theme) } }}
    />
  );
}

export const focus = () => (
  <List orientation="vertical" gap={48} autofocus>
    <List gap={32}>
      <Tile label="Poster" />
      <Button>Play</Button>
      <Tile label="Poster 2" />
    </List>
    <ThemeProvider theme={inner}>
      <List gap={32}>
        <Tile label="Poster, inner ring" />
        <Button>Play</Button>
        <Tile label="Poster 2, inner ring" />
      </List>
    </ThemeProvider>
  </List>
);

// The font's faces, drawn by the library: each weight the kit ships (the docs load all three), then
// the theme's title weight over body text, as a dialog's title and its description.
export const weights = () => {
  const theme = useTheme();
  const type = theme.typography;
  const sample = "Sonic the Hedgehog 4 · Tiếng Việt";
  return (
    <Box direction="column" gap={theme.spacing.md}>
      {([400, 500, 600] as const).map((weight) => (
        <Box direction="row" gap={theme.spacing.lg} align="center">
          <Text fontFamily={type.fontFamily} fontSize={type.sm.fontSize} lineHeight={type.sm.lineHeight} color={theme.colors.mutedForeground} width={80}>
            {String(weight)}
          </Text>
          <Text fontFamily={type.fontFamily} fontWeight={weight} fontSize={type.lg.fontSize} lineHeight={type.lg.lineHeight} color={theme.colors.foreground}>
            {sample}
          </Text>
        </Box>
      ))}
      <Box direction="column" align="start" gap={theme.spacing.xs} color={theme.colors.surface} radius={theme.radius.lg} padding={theme.spacing.lg} width={900}>
        <Text fontFamily={type.fontFamily} fontWeight={type.weight?.title} fontSize={type.lg.fontSize} lineHeight={type.lg.lineHeight} color={theme.colors.surfaceForeground}>
          Sonic the Hedgehog 4
        </Text>
        <Text fontFamily={type.fontFamily} fontSize={type.sm.fontSize} lineHeight={type.sm.lineHeight} color={theme.colors.mutedForeground} width={820}>
          A title in the theme's title weight, 600, over its description in the regular face.
        </Text>
      </Box>
    </Box>
  );
};
