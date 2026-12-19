// Live versions of the examples on docs/component/backdrop.
import { Backdrop, Box, Button, Text, useTheme } from "@tv-ui/component";
import { createLoop } from "@tv-ui/base";

export const usage = () => {
  const theme = useTheme();
  const c = theme.colors;
  const at = createLoop(() => ({ period: 8000 }));
  const tiles = [c.primary, c.destructive, c.secondary, c.mutedForeground, c.primary, c.destructive];
  return (
    <Box width={1200} height={480}>
      <Box direction="row" gap={40} y={80} x={-360 + 720 * Math.abs(at() * 2 - 1)}>
        {tiles.map((color) => (
          <Box width={200} height={320} radius={theme.radius.lg} color={color} />
        ))}
      </Box>
      <Box x={60} y={40}>
        <Backdrop width={440} height={400} radius={theme.radius.lg} />
        <Box direction="column" gap={24} x={40} y={40}>
          <Text fontSize={36}>Menu</Text>
          <Button autofocus>Home</Button>
          <Button>Settings</Button>
        </Box>
      </Box>
    </Box>
  );
};
