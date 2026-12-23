// Live versions of the examples on docs/component/ad-slot. The site's stage turns on the `pagePlace`
// extension for this page's previews only. Every slot here uses `testAdProvider`: a test ad drawn in the
// page with no network, laid over the canvas at the slot's place, as a real ad would be.
import { createSignal } from "solid-js";
import { Box, Button, Dialog, List, Text, useTheme } from "@tv-ui/component";
import { AdSlot, testAdProvider, type AdStatus } from "@tv-ui/component/ad-slot";

const ads = testAdProvider();
const empty = testAdProvider({ fills: false });

/** A short hint beside the preview, in the theme's muted text, read where it draws. */
const Hint = (props: { children: string; x?: number; y?: number; width?: number }) => {
  const theme = useTheme();
  return (
    <Text x={props.x} y={props.y} width={props.width} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.children}
    </Text>
  );
};

/** A row of buttons, as a page's rail. */
const Row = (props: { name: string; autofocus?: boolean }) => (
  <List gap={16} height={96}>
    {[1, 2, 3, 4].map((i) => (
      <Button width={200} autofocus={props.autofocus && i === 1}>{`${props.name} ${i}`}</Button>
    ))}
  </List>
);

export const usage = () => (
  <Box width={1500} height={700}>
    <Box width={900} height={700} clip>
      <List orientation="vertical" gap={32} scroll="always">
        <Row name="Drama" autofocus />
        <Row name="Comedy" />
        <AdSlot provider={ads} width={880} height={110} test />
        <Row name="Action" />
        <Row name="Family" />
        <Row name="Crime" />
        <Row name="Music" />
      </List>
    </Box>
    <Hint x={960} width={540}>
      Down moves the page: the test ad between Comedy and Action stays on its place while the page eases, and is cut where the page's box ends. The remote passes it by.
    </Hint>
  </Box>
);

export const fallback = () => {
  const theme = useTheme();
  const [status, setStatus] = createSignal<AdStatus>("waiting");
  return (
    <Box width={1500} height={700}>
      <List orientation="vertical" gap={32}>
        <Button autofocus>Play</Button>
        <AdSlot
          provider={empty}
          width={880}
          height={110}
          onStatusChange={setStatus}
          fallback={
            <Box width={880} height={110} radius={theme.radius.md} color={theme.colors.secondary} direction="row" justify="center" align="center">
              <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>
                Go premium: no ads, every title
              </Text>
            </Box>
          }
        />
      </List>
      <Hint x={960} width={540}>
        {`This slot's network has no ad (fills: false), so its fallback stays: a house ad of the app's own, the same size, so nothing moves. Status: ${status()}.`}
      </Hint>
    </Box>
  );
};

export const sizes = () => (
  <Box width={1500} height={700}>
    <List orientation="vertical" gap={32}>
      <Button autofocus>Play</Button>
      <AdSlot provider={ads} sizes={[{ width: 640, height: 100 }, { minWidth: 1280, width: 880, height: 110 }]} />
    </List>
    <Hint x={960} width={540}>
      sizes picks the slot's size from the stage's width: a 640×100 banner on a phone's stage, an 880×110 one from 1280 on.
    </Hint>
  </Box>
);

export const underADialog = () => {
  const [open, setOpen] = createSignal(false);
  return (
    <Box width={1500} height={700}>
      <List orientation="vertical" gap={32}>
        <Button autofocus onPress={() => setOpen(true)}>
          Open a dialog
        </Button>
        <AdSlot provider={ads} width={880} height={110} />
      </List>
      <Dialog open={open()} onOpenChange={setOpen} title="Over the ad" footer={<Button onPress={() => setOpen(false)}>Close</Button>} description="The ad is a page element above the canvas: while a dialog is open over it, it hides, and comes back when the dialog closes.">
      </Dialog>
    </Box>
  );
};
