import { createMemo } from "solid-js";
import { Box, pressShade, useHost, useTheme } from "@tv-ui/component";

/**
 * The shade a picture takes over itself while a finger presses it (`pressShade`: clear at rest, black at
 * `focus.pressTint` pressed), so it darkens in a dark and a light theme alike. Put it last in a
 * focusable with `forwardStates`, over the picture. Made only with the adapter's `touch` extension
 * (`HostAdapter.pressLook`): a TV or a desktop without a touch screen gets no node.
 */
export function PressShade(props: {
  width: number;
  height: number;
  radius?: number;
}) {
  if (!useHost().pressLook) return null;
  const theme = useTheme();
  const sheet = createMemo(() => pressShade(theme));
  return (
    <Box
      width={props.width}
      height={props.height}
      radius={props.radius}
      style={sheet()}
    />
  );
}
