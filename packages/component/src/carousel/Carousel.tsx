import { roundRadius, focusRing, noRing, ringReach } from "@tv-ui/core";
import { Show, omit, type Element } from "solid-js";
import {
  Box,
  Carousel as BaseCarousel,
  CarouselContent,
  CarouselItem as BaseCarouselItem,
  CarouselNext,
  CarouselPagination,
  CarouselPrevious,
  Focusable,
  useCarousel,
  type CarouselItemProps as BaseCarouselItemProps,
  type CarouselProps as BaseCarouselProps,
  type Motion,
  type OmitProps,
  useFocusVisible,
} from "@tv-ui/base";
import type { CarouselAlign } from "@tv-ui/core";
import { chevronDown, chevronLeft, chevronRight, chevronUp, pause, play } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import { useTheme } from "../theme";

export interface CarouselProps extends OmitProps<BaseCarouselProps, "width" | "height"> {
  /** The viewport's size. */
  width: number;
  height: number;
  /** One item's size along the axis. Default: the viewport's divided by `perView`. */
  itemSize?: number;
  /** With no `itemSize`: how many items are in view at once. Default 1. */
  perView?: number;
  /** Space between items. Default `spacing.md`. */
  gap?: number;
  /** Where the selected item sits: `start` (the default) or `center`. */
  align?: CarouselAlign;
  /** Previous and next buttons over the viewport's ends, for the pointer. Default `true`. */
  controls?: boolean;
  /** A dot per item under the viewport (beside it when vertical). Default `true`. */
  pagination?: boolean;
  /** How the track slides. Default the theme's motion, longer; `false` jumps. */
  motion?: Motion | false;
  children?: Element;
}

const BUTTON = 64;
const DOT = 12;

/**
 * A carousel with the theme's look: items with `radius.lg` corners, a focus ring on the selected
 * item while the carousel has focus, round previous and next buttons over the ends, a dot per item
 * (the selected one a wide `colors.primary` pill), and a play/pause button with `autoplay`.
 */
export function Carousel(props: CarouselProps) {
  const theme = useTheme();
  const vertical = () => props.orientation === "vertical";
  const pages = () => props.pagination !== false && props.count > 1;
  const playButton = () => !!props.autoplay && props.count > 1;
  // The row (or column) of dots, and the play button before it.
  const strip = () => DOT + 2 * theme.spacing.sm;
  const rest = omit(
    props,
    "width",
    "height",
    "itemSize",
    "perView",
    "gap",
    "align",
    "controls",
    "pagination",
    "motion",
    "children",
  );
  const outerWidth = () => props.width + (vertical() && (pages() || playButton()) ? theme.spacing.md + strip() * 2 : 0);
  const outerHeight = () => props.height + (!vertical() && (pages() || playButton()) ? theme.spacing.md + strip() * 2 : 0);
  return (
    <BaseCarousel {...rest} width={outerWidth()} height={outerHeight()}>
      <CarouselContent
        width={props.width}
        height={props.height}
        itemSize={props.itemSize}
        perView={props.perView}
        gap={props.gap ?? theme.spacing.md}
        align={props.align}
        motion={props.motion === false ? false : (props.motion ?? { duration: theme.motion.duration * 2, easing: theme.motion.easing })}
        radius={theme.radius.lg}
      >
        {props.children}
      </CarouselContent>
      <Show when={props.controls !== false && props.count > 1}>
        <Control step={-1} viewport={[props.width, props.height]} />
        <Control step={1} viewport={[props.width, props.height]} />
      </Show>
      <Show when={pages() || playButton()}>
        <Strip viewport={[props.width, props.height]} dots={pages()} play={playButton()} size={strip()} />
      </Show>
    </BaseCarousel>
  );
}

function Control(props: { step: -1 | 1; viewport: [number, number] }) {
  const theme = useTheme();
  const c = useCarousel();
  const vertical = () => c.orientation() === "vertical";
  const inset = theme.spacing.md;
  const w = () => props.viewport[0];
  const h = () => props.viewport[1];
  const x = () => (vertical() ? (w() - BUTTON) / 2 : props.step < 0 ? inset : w() - inset - BUTTON);
  const y = () => (vertical() ? (props.step < 0 ? inset : h() - inset - BUTTON) : (h() - BUTTON) / 2);
  const icon = () => (vertical() ? (props.step < 0 ? chevronUp : chevronDown) : props.step < 0 ? chevronLeft : chevronRight);
  const Part = props.step < 0 ? CarouselPrevious : CarouselNext;
  return (
    <Part
      x={x()}
      y={y()}
      width={BUTTON}
      height={BUTTON}
      style={{
        direction: "row",
        justify: "center",
        align: "center",
        radius: theme.radius.full,
        color: theme.colors.surface,
        alpha: 0.85,
        scale: 1,
        border: noRing(theme),
        $focus: { alpha: 1, scale: theme.focus.scale, border: focusRing(theme) },
        $disabled: { alpha: 0 },
      }}
      transition={{ scale: { duration: theme.motion.duration }, alpha: { duration: theme.motion.duration } }}
    >
      <Icon icon={icon()} size={36} color={theme.colors.surfaceForeground} strokeWidth={2.5} />
    </Part>
  );
}

function Strip(props: { viewport: [number, number]; dots: boolean; play: boolean; size: number }) {
  const theme = useTheme();
  const c = useCarousel();
  const vertical = () => c.orientation() === "vertical";
  const gap = theme.spacing.sm;
  const wide = DOT * 3;
  const dotsLength = () => (props.dots ? wide + (c.count() - 1) * (DOT + gap) : 0);
  const playSize = () => (props.play ? props.size : 0);
  const length = () => playSize() + (props.play && props.dots ? gap * 2 : 0) + dotsLength();
  const start = () => ((vertical() ? props.viewport[1] : props.viewport[0]) - length()) / 2;
  const across = () => (vertical() ? props.viewport[0] : props.viewport[1]) + theme.spacing.md;
  return (
    <Box
      x={vertical() ? across() : start()}
      y={vertical() ? start() : across()}
      direction={vertical() ? "column" : "row"}
      align="center"
      gap={gap * 2}
    >
      <Show when={props.play}>
        <Focusable
          label={c.playing() ? "Pause" : "Play"}
          skipFocus
          width={props.size}
          height={props.size}
          onPress={() => c.setPlaying(!c.playing())}
          onKeyDown={(e) => {
            if (!e.key.startsWith("Arrow")) return false;
            c.focusViewport();
            return true;
          }}
          style={{
            direction: "row",
            justify: "center",
            align: "center",
            radius: theme.radius.full,
            scale: 1,
            border: noRing(theme),
            $focus: { scale: theme.focus.scale, border: { width: 2, color: theme.colors.ring } },
          }}
        >
          <Icon icon={c.playing() ? pause : play} size={props.size - 8} color={theme.colors.mutedForeground} />
        </Focusable>
      </Show>
      <Show when={props.dots}>
        <CarouselPagination
          gap={gap}
          align="center"
          markerLabel={(i) => `Go to item ${i + 1}`}
          markerSize={(_, selected) => (vertical() ? { width: DOT, height: selected ? wide : DOT } : { width: selected ? wide : DOT, height: DOT })}
        >
          {(_, selected) => (
            <Box
              width={vertical() ? DOT : selected() ? wide : DOT}
              height={vertical() ? (selected() ? wide : DOT) : DOT}
              radius={roundRadius(theme, DOT / 2)}
              color={selected() ? theme.colors.primary : theme.colors.mutedForeground}
              alpha={selected() ? 1 : 0.5}
              transition={{ width: { duration: theme.motion.duration }, height: { duration: theme.motion.duration } }}
            />
          )}
        </CarouselPagination>
      </Show>
    </Box>
  );
}

export interface CarouselItemProps extends BaseCarouselItemProps {
  /** The item's place in the carousel: its focus ring shows while it is selected and the carousel has focus. */
  index: number;
}

/**
 * One item of a {@link Carousel}: `radius.lg` corners, `colors.muted` behind its content, and the
 * focus ring while it is the selected item of a focused carousel.
 */
export function CarouselItem(props: CarouselItemProps) {
  const theme = useTheme();
  const c = useCarousel();
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const ring = () => shown() && c.focused() && c.selected() === props.index;
  const rest = omit(props, "index");
  return (
    <BaseCarouselItem radius={theme.radius.lg} color={theme.colors.muted} clip {...rest}>
      {props.children}
      {/* The ring. The carousel's viewport clips its slides, so an outer ring is drawn around a box inset by its reach: it ends at the slide's edge. */}
      <Box
        x={ringReach(theme)}
        y={ringReach(theme)}
        width={(props.width ?? c.itemSize().width) - 2 * ringReach(theme)}
        height={(props.height ?? c.itemSize().height) - 2 * ringReach(theme)}
        radius={Math.max(0, theme.radius.lg - ringReach(theme))}
        border={ring() ? focusRing(theme) : noRing(theme)}
      />
    </BaseCarouselItem>
  );
}
