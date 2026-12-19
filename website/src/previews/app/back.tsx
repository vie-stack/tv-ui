// Live version of the exit question on the Back page (docs/back): what Back on the first screen of a
// TV's app opens. Cancel has the focus; Right goes to Exit.
import { createSignal } from "solid-js";
import { Box, Button, Text, useTheme } from "@tv-ui/component";
import { ExitConfirm } from "@tv-ui/app/exit-confirm";

export const exitConfirm = () => {
  const theme = useTheme();
  const [open, setOpen] = createSignal(true);
  const [result, setResult] = createSignal("Back on the first screen opens it");
  return (
    <Box direction="column" gap={24}>
      <Button autofocus onPress={() => setOpen(true)}>
        Back on Home
      </Button>
      <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
        {result()}
      </Text>
      <ExitConfirm
        open={open()}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setResult("Cancelled: the app stays open");
        }}
        onExit={() => setResult("Exit: the app would leave here")}
      />
    </Box>
  );
};
