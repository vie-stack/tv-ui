// Live version of the example on docs/component/swipe-pad. The site's stage turns on touch for this page's preview.
import { createSignal } from "solid-js";
import { Box, Text, useTheme } from "@tv-ui/component";
import { SwipePad, type SwipeDirection } from "@tv-ui/component/swipe-pad";

export const usage = () => {
  const theme = useTheme();
  const [at, setAt] = createSignal({ x: 1, y: 1 }, { ownedWrite: true });
  const [filled, setFilled] = createSignal(false, { ownedWrite: true });
  const move = (way: SwipeDirection) =>
    setAt((p) => ({
      x: Math.max(0, Math.min(3, p.x + (way === "right" ? 1 : way === "left" ? -1 : 0))),
      y: Math.max(0, Math.min(3, p.y + (way === "down" ? 1 : way === "up" ? -1 : 0))),
    }));
  return (
    <Box direction="row" gap={64} align="center">
      <SwipePad width={900} height={560} label="Touch pad" autofocus onStep={move} onPress={() => setFilled((on) => !on)}>
        <Text fontSize={theme.typography.md.fontSize} lineHeight={theme.typography.md.lineHeight} color={theme.colors.secondaryForeground}>
          Swipe to move, tap to choose
        </Text>
      </SwipePad>
      <Box width={480} height={480} radius={theme.radius.lg} color={theme.colors.surface}>
        <Box
          x={at().x * 120 + 10}
          y={at().y * 120 + 10}
          width={100}
          height={100}
          radius={theme.radius.md}
          color={filled() ? theme.colors.foreground : theme.colors.mutedForeground}
        />
      </Box>
    </Box>
  );
};
