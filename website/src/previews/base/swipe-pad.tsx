// Live version of the example on docs/base/swipe-pad. The site's stage turns on touch for this page's preview.
import { createSignal } from "solid-js";
import { Box } from "@tv-ui/base";
import { SwipePad, type SwipeDirection } from "@tv-ui/base/swipe-pad";
import { useLook, usePalette } from "./look";

export const usage = () => {
  const look = useLook();
  const p = usePalette();
  const [point, setPoint] = createSignal<{ x: number; y: number } | null>(null, { ownedWrite: true });
  const [at, setAt] = createSignal({ x: 1, y: 1 }, { ownedWrite: true });
  const [filled, setFilled] = createSignal(false, { ownedWrite: true });
  const move = (way: SwipeDirection) =>
    setAt((p) => ({
      x: Math.max(0, Math.min(3, p.x + (way === "right" ? 1 : way === "left" ? -1 : 0))),
      y: Math.max(0, Math.min(3, p.y + (way === "down" ? 1 : way === "up" ? -1 : 0))),
    }));
  return (
    <Box direction="row" gap={64} align="center">
      <SwipePad width={900} height={560} label="Touch pad" autofocus style={look} onStep={move} onPress={() => setFilled((on) => !on)} onPoint={setPoint}>
        <Box x={(point()?.x ?? 0) - 40} y={(point()?.y ?? 0) - 40} width={80} height={80} radius={40} color={p.accent} alpha={point() ? 0.4 : 0} />
      </SwipePad>
      <Box width={480} height={480}>
        <Box x={at().x * 120 + 10} y={at().y * 120 + 10} width={100} height={100} radius={12} color={filled() ? p.accent : p.text} />
      </Box>
    </Box>
  );
};
