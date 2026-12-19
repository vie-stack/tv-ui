// Live versions of the examples on docs/base/scroll-bar.
import { createSignal } from "solid-js";
import { Box, Button, List, Text, type HostNode } from "@tv-ui/base";
import { mixColor } from "@tv-ui/core";
import { ScrollBar } from "@tv-ui/base/scroll-bar";
import { useLook, usePalette } from "./look";

export const usage = () => {
  const p = usePalette();
  const look = useLook(p);
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  return (
    <Box width={900} height={560} clip>
      <List ref={setList} orientation="vertical" gap={8} autofocus>
        {Array.from({ length: 12 }, (_, i) => (
          <Button label={`Row ${i + 1}`} width={840} height={72} style={look}>
            <Text fontSize={30} color={p.text}>{`Row ${i + 1}`}</Text>
          </Button>
        ))}
      </List>
      <ScrollBar
        target={list}
        x={884}
        height={560}
        show="always"
        track={{ color: p.fill }}
        thumb={{ color: p.subtle }}
        thumbActive={{ color: mixColor(p.subtle, p.text, 0.5) }}
        thumbPressed={{ color: p.text }}
      />
    </Box>
  );
};
