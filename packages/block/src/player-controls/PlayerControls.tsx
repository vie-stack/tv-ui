import { Show, type Element } from "solid-js";
import { sideInset, withAlpha, padStart } from "@tv-ui/core";
import { Box, Button, Focusable, List, Text, useTheme, useViewport, type FocusableProps, type HostKeyEvent, focusRing, noRing } from "@tv-ui/component";
import { isBack, lineOf, motionOf, textOf } from "../shared/style";

/** What a timeline extension gets: the timeline's width, the length, and the way to seek. */
export interface TimelineContext {
  /** The timeline's width, in stage pixels. */
  width: () => number;
  /** Length, in seconds. */
  duration: () => number;
  /** Seeks to a time, in seconds; clamped to `0…duration`. */
  seek: (position: number) => void;
  /** Reports input, as `onActivity` does for keys. */
  activity: () => void;
}

/** Adds props to the timeline's Focusable (pointer handlers, chiefly). See `pointerSeek`. */
export type TimelineExtension = (timeline: TimelineContext) => Partial<FocusableProps>;

export interface PlayerControlsProps {
  title: string;
  /** A second line: "S1 · E3 · The Long Road". */
  subtitle?: string;
  playing: boolean;
  /** Current time, in seconds. */
  position: number;
  /** Length, in seconds. */
  duration: number;
  /** Enter on Play/Pause, or on the timeline. */
  onPlayPause?: () => void;
  /** Asks to jump to a time, in seconds (already clamped to `0…duration`). */
  onSeek?: (position: number) => void;
  /** Back (or Escape) on any control: leave the player. */
  onBack?: () => void;
  /** Any key on any control: restart an auto-hide timer. */
  onActivity?: () => void;
  /** Seconds the skip buttons and Left/Right on the timeline move. Default 10. */
  step?: number;
  /**
   * Opt-in additions to the timeline, each from its own module so an app pays only for those it uses:
   * `pointerSeek()` from `@tv-ui/block/player-controls/pointer-seek` seeks by clicking or dragging it.
   */
  timelineExtensions?: readonly TimelineExtension[];
  /** More buttons after the transport ones: Subtitles, Audio, Next episode. */
  actions?: Element;
  /** Hides the overlay (it stays mounted, so focus is kept). Default `true`. */
  visible?: boolean;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
  /** Default: The stage's height (`useViewport`): 1080 on a TV. */
  height?: number;
}

/** `seconds` as `m:ss`, or `h:mm:ss` from an hour. */
export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = padStart(String(s % 60), 2, "0");
  return h > 0 ? `${h}:${padStart(String(m), 2, "0")}:${ss}` : `${m}:${ss}`;
}

/**
 * The overlay over a playing video: title at the top; a timeline, elapsed and remaining time, and
 * transport buttons at the bottom. The video itself is the app's. On the timeline, Left and Right
 * seek by `step` and Enter plays or pauses; Down goes to the buttons. Back calls `onBack` from any
 * control.
 */
export function PlayerControls(props: PlayerControlsProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width;
  const height = () => props.height ?? viewport().height;
  // The screen's side inset: less on a phone held upright (`sideInset`).
  const inset = () => sideInset(theme, viewport().width);
  const step = () => props.step ?? 10;
  const barWidth = () => width() - 2 * inset();
  const fraction = () => (props.duration > 0 ? Math.max(0, Math.min(1, props.position / props.duration)) : 0);
  const seek = (to: number) => props.onSeek?.(Math.max(0, Math.min(props.duration, to)));
  // Every control hears Back; the timeline also takes Left and Right.
  const keys = (e: HostKeyEvent): boolean => {
    props.onActivity?.();
    if (isBack(e.key) && props.onBack) {
      props.onBack();
      return true;
    }
    return false;
  };
  const timelineKeys = (e: HostKeyEvent): boolean => {
    if (keys(e)) return true;
    if (e.key === "ArrowLeft") seek(props.position - step());
    else if (e.key === "ArrowRight") seek(props.position + step());
    else return false;
    return true;
  };
  const scrim = withAlpha(theme.colors.background, 0.7);
  const muted = () => theme.colors.mutedForeground;
  const track = 8;
  const thumb = 24;
  const trackY = theme.spacing.xs + (thumb - track) / 2;
  const timelineHeight = thumb + 2 * theme.spacing.xs + lineOf(theme, "sm");
  const top = theme.spacing.lg * 2 + lineOf(theme, "lg") + lineOf(theme, "sm") + theme.spacing.xs;
  const bottom = 2 * theme.spacing.lg + timelineHeight + theme.spacing.md + lineOf(theme, "md") + 2 * theme.spacing.xs;
  // What timeline extensions (such as pointerSeek) add to the timeline: pointer handlers, chiefly.
  const timelineExtra = () =>
    Object.assign({}, ...(props.timelineExtensions ?? []).map((extend) => extend({ width: barWidth, duration: () => props.duration, seek, activity: () => props.onActivity?.() })));
  return (
    <Box width={width()} height={height()} alpha={props.visible === false ? 0 : 1} transition={{ alpha: motionOf(theme) }}>
      <Box width={width()} height={top} color={scrim} />
      <Box x={inset()} y={theme.spacing.lg} direction="column" gap={theme.spacing.xs}>
        <Text {...textOf(theme, "lg", undefined, "title")}>{props.title}</Text>
        <Show when={props.subtitle}>
          <Text {...textOf(theme, "sm", muted)}>{props.subtitle}</Text>
        </Show>
      </Box>
      <Box y={height() - bottom} width={width()} height={bottom} color={scrim} />
      <List orientation="vertical" x={inset()} y={height() - bottom + theme.spacing.lg} width={barWidth()} gap={theme.spacing.md} selected={1} scroll="none" autofocus>
        <Focusable
          height={timelineHeight}
          width={barWidth()}
          style={{ radius: theme.radius.sm, border: noRing(theme), $focus: { border: focusRing(theme) } }}
          label={`Timeline, ${formatTime(props.position)} of ${formatTime(props.duration)}`}
          onKeyDown={timelineKeys}
          onPress={() => props.onPlayPause?.()}
          {...timelineExtra()}
        >
          <Box x={0} y={trackY} width={barWidth()} height={track} radius={theme.radius.full} color={withAlpha(theme.colors.foreground, 0.3)} />
          <Box x={0} y={trackY} width={Math.round(barWidth() * fraction())} height={track} radius={theme.radius.full} color={theme.colors.ring} />
          <Box x={Math.round(barWidth() * fraction()) - thumb / 2} y={theme.spacing.xs} width={thumb} height={thumb} radius={theme.radius.full} color={theme.colors.foreground} />
          {/* Elapsed and remaining time under the track. */}
          <Box x={0} y={thumb + 2 * theme.spacing.xs} width={barWidth()} direction="row" justify="space-between">
            <Text {...textOf(theme, "sm", muted)}>{formatTime(props.position)}</Text>
            <Text {...textOf(theme, "sm", muted)}>{`-${formatTime(props.duration - props.position)}`}</Text>
          </Box>
        </Focusable>
        <List orientation="horizontal" align="center" height={lineOf(theme, "md") + 2 * theme.spacing.xs} selected={1} scroll="none">
          <Button variant="secondary" label={`Back ${step()} seconds`} onKeyDown={keys} onPress={() => seek(props.position - step())}>
            {`-${step()}s`}
          </Button>
          <Button width={160} label={props.playing ? "Pause" : "Play"} onKeyDown={keys} onPress={() => props.onPlayPause?.()}>
            {props.playing ? "Pause" : "Play"}
          </Button>
          <Button variant="secondary" label={`Forward ${step()} seconds`} onKeyDown={keys} onPress={() => seek(props.position + step())}>
            {`+${step()}s`}
          </Button>
          {props.actions}
        </List>
      </List>
    </Box>
  );
}
