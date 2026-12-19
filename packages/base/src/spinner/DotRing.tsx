import { For, type Element } from "solid-js";
import { ringPoints } from "@tv-ui/core";
import { Box, type BoxStyle } from "../host";
import { useRound } from "../theme";

export interface DotRingProps {
  /** Width and height of the ring. */
  size: number;
  count: number;
  /** Width and height of each dot. */
  dot: number;
  /** Look of each dot under its fill (a progress ring's track); none when unset. */
  track?: BoxStyle;
  /** Look of each dot's fill. */
  fill?: BoxStyle;
  /** Opacity of dot `i`'s fill, from 0 to 1. */
  alpha: (i: number) => number;
  /** Drawn in the middle of the ring (a percentage). */
  children?: Element;
}

/** `count` round dots on a ring, each a fill over an optional track: what a spinner and a progress ring draw. */
export function DotRing(props: DotRingProps) {
  const round = useRound();
  const points = () => ringPoints(props.count, props.size, props.dot);
  return (
    <Box width={props.size} height={props.size}>
      <For each={points()} keyed={false}>
        {(point, i) => (
          <Box x={point().x} y={point().y} width={props.dot} height={props.dot}>
            {props.track ? <Box style={props.track} radius={round(props.dot / 2)} width={props.dot} height={props.dot} /> : null}
            <Box style={props.fill} radius={round(props.dot / 2)} width={props.dot} height={props.dot} alpha={props.alpha(i)} />
          </Box>
        )}
      </For>
      {props.children ? (
        <Box width={props.size} height={props.size} direction="row" justify="center" align="center">
          {props.children}
        </Box>
      ) : null}
    </Box>
  );
}
