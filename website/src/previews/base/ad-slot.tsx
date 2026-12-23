// Live versions of the examples on docs/base/ad-slot. The site's stage turns on the `pagePlace` extension
// for this page's previews only. The slots use `testAdProvider`: a test ad drawn in the page with no
// network, laid over the canvas at the slot's place.
import { Box, Focusable, List, Text } from "@tv-ui/base";
import { AdSlot, testAdProvider } from "@tv-ui/base/ad-slot";
import { useLook, usePalette } from "./look";

const ads = testAdProvider();

/** A row in the preview's look. */
function Row(props: { title: string; autofocus?: boolean }) {
  const look = useLook();
  const p = usePalette();
  return (
    <Focusable label={props.title} width={880} height={96} style={look} autofocus={props.autofocus}>
      <Text fontSize={28} lineHeight={36} color={p.text}>
        {props.title}
      </Text>
    </Focusable>
  );
}

export const usage = () => {
  const p = usePalette();
  return (
    <Box width={1500} height={700}>
      <Box width={900} height={700} clip>
        <List orientation="vertical" gap={24} scroll="always">
          <Row title="Inbox" autofocus />
          <Row title="Updates" />
          <AdSlot
            provider={ads}
            width={880}
            height={110}
            test
            color={p.fill}
            fallback={
              <Text x={24} y={36} fontSize={28} lineHeight={36} color={p.subtle}>
                Advertisement
              </Text>
            }
          />
          <Row title="Downloads" />
          <Row title="Watchlist" />
          <Row title="History" />
          <Row title="Settings" />
        </List>
      </Box>
      <Text x={960} width={540} fontSize={24} lineHeight={32} color={p.subtle}>
        Down moves the list: the test ad stays on its slot while the list eases, cut at the list's box. The remote passes the slot by.
      </Text>
    </Box>
  );
};
