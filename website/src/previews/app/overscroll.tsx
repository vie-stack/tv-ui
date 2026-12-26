// Live versions of the examples on the Overscroll page (docs/overscroll). The site's stage turns on
// drag scrolling, touch and the `overscroll` extension for this page's previews only: drag a list (the
// mouse or a finger) past its start or end, or scroll a trackpad or a mouse wheel past it, and let go.
import { createSignal } from "solid-js";
import { Box, Button, List, Switch, Text, useTheme, type HostNode } from "@tv-ui/component";
import { ScrollBar } from "@tv-ui/component/scroll-bar";

const settings = ["Autoplay", "Subtitles", "Audio description", "Data saver", "Parental lock", "Notifications", "Previews", "Dark mode", "Captions", "Downloads"];

/** A short hint under or beside a list, in the theme's muted text, read where it draws. */
const Hint = (props: { children: string; x?: number; y?: number; width?: number }) => {
  const theme = useTheme();
  return (
    <Text x={props.x} y={props.y} width={props.width} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.children}
    </Text>
  );
};

export const usage = () => {
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const [row, setRow] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  return (
    <Box width={1500} height={800}>
      <Box width={1500} height={120} clip>
        <List ref={setRow} gap={16}>
          {Array.from({ length: 14 }, (_, i) => (
            <Button>{`Episode ${i + 1}`}</Button>
          ))}
        </List>
        <ScrollBar target={row} orientation="horizontal" y={104} width={1500} show="scroll" />
      </Box>
      <Box y={160} width={900} height={560} clip>
        <List ref={setList} orientation="vertical" gap={8} autofocus>
          {settings.map((label) => (
            <Switch label={label} width={840} justify="space-between" />
          ))}
        </List>
        <ScrollBar target={list} x={884} height={560} show="scroll" />
      </Box>
      <Hint x={960} y={160} width={540}>
        Drag a list past its start or end, with the mouse or a finger, or scroll a trackpad or a mouse wheel past it: empty room shows there, and it springs back when you let go. A fling into an end bounces.
      </Hint>
    </Box>
  );
};

export const perList = () => {
  const [on, setOn] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const [off, setOff] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const column = (ref: (n: HostNode) => void, bounce: boolean, autofocus?: boolean) => (
    <List ref={(n) => ref(n)} orientation="vertical" gap={8} overscroll={bounce} autofocus={autofocus}>
      {settings.map((label) => (
        <Button width={620}>{label}</Button>
      ))}
    </List>
  );
  return (
    <Box width={1400} height={680}>
      <Box width={660} height={560} clip>
        {column(setOn, true, true)}
        <ScrollBar target={on} x={644} height={560} show="scroll" />
      </Box>
      <Box x={740} width={660} height={560} clip>
        {column(setOff, false)}
        <ScrollBar target={off} x={644} height={560} show="scroll" />
      </Box>
      <Hint y={600} width={660}>
        overscroll: bounces past its ends
      </Hint>
      <Hint x={740} y={600} width={660}>
        {"overscroll={false}: stops at its ends"}
      </Hint>
    </Box>
  );
};
