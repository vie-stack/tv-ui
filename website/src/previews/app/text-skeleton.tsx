// Live versions of the examples on the text skeleton page (docs/text-skeleton).
import { createSignal, onCleanup } from "solid-js";
import { Box, Button, Text, useTheme } from "@tv-ui/component";

/** How long the font of these texts is held back, so the bars can be seen: they show for a few frames in an app. */
const HOLD = 3000;

let families = 0;

/** A new font family each time, which the preview's stage loads when it hears of it ({@link HOLD} later). */
function useLateFont() {
  const next = () => `Late ${++families}`;
  const [family, setFamily] = createSignal(next());
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hold = (name: string) => {
    clearTimeout(timer);
    timer = setTimeout(() => globalThis.dispatchEvent?.(new CustomEvent("tv-ui:late-font", { detail: name })), HOLD);
  };
  hold(`Late ${families}`);
  onCleanup(() => clearTimeout(timer));
  const again = () => {
    const name = next();
    setFamily(name);
    hold(name);
  };
  return { family, again };
}

export const usage = () => {
  const theme = useTheme();
  const { family, again } = useLateFont();
  return (
    <Box direction="column" gap={theme.spacing.md} width={1100}>
      <Text fontFamily={family()} fontSize={theme.typography.lg.fontSize} lineHeight={theme.typography.lg.lineHeight} color={theme.colors.foreground}>
        The Northern Line
      </Text>
      <Text fontFamily={family()} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
        2026 · Drama · 2 h 4 min
      </Text>
      <Text
        fontFamily={family()}
        width={1100}
        maxLines={3}
        fontSize={theme.typography.md.fontSize}
        lineHeight={theme.typography.md.lineHeight}
        color={theme.colors.foreground}
      >
        A night driver on the last train north finds a passenger who has been riding since the line opened, and who knows the name of every station that was never built.
      </Text>
      <Button autofocus onPress={again}>
        Show again
      </Button>
    </Box>
  );
};
