import { For, Show, children, createSignal, omit, type Element } from "solid-js";
import { avatarColors, avatarGroupCount, initials, type Color } from "@tv-ui/core";
import { Box, Text, type Border, type BoxProps, type OmitProps } from "../host";
import { Image, type ImageStatus } from "../image";
import { useRound } from "../theme";

export interface AvatarProps extends OmitProps<BoxProps, "children" | "width" | "height"> {
  /** The picture's address. While it loads, and when it fails, the initials (or `placeholder`) show. */
  src?: string;
  /** The person's or the thing's name: its initials show without a picture, and pick their colors. */
  name?: string;
  /** Width and height, in pixels. Default 96. */
  size?: number;
  /** How many initials. Default 2. */
  maxInitials?: number;
  /** Shown with no picture and no name: an icon of a person, a building. */
  placeholder?: Element;
  /** The initials' color. Default: from the name, to match the fill. */
  textColor?: Color;
  fontFamily?: string;
  /** Default 40% of `size`. */
  fontSize?: number;
  /** Colors from the name for a dark background (the default) or a light one. */
  scheme?: "dark" | "light";
  /** Called with the picture's status (`"empty"` without `src`). */
  onStatusChange?: (status: ImageStatus) => void;
}

/**
 * A round picture of a person or a thing, with fallbacks: its initials on a color picked from the
 * name (the same name always gets the same color), or a placeholder. `radius` makes it square-ish.
 * Not focusable: put it in a Button for a profile picker.
 */
export function Avatar(props: AvatarProps) {
  const [status, setStatus] = createSignal<ImageStatus>("loading");
  const placeholder = children(() => props.placeholder);
  const size = () => props.size ?? 96;
  const text = () => (props.name ? initials(props.name, props.maxInitials ?? 2) : "");
  const colors = () => avatarColors(props.name ?? "", props.scheme !== "light");
  // The status is the last picture's: an avatar given none shows its initials again.
  const showFallback = () => !props.src || status() !== "loaded";
  const rest = omit(props, "src", "name", "size", "maxInitials", "placeholder", "textColor", "fontFamily", "fontSize", "scheme", "onStatusChange", "color", "radius");
  const radius = () => props.radius ?? size() / 2;
  return (
    <Box
      {...rest}
      width={size()}
      height={size()}
      radius={radius()}
      color={props.color ?? (text() ? colors().background : "#00000000")}
    >
      <Show when={showFallback()}>
        <Box width={size()} height={size()} direction="row" justify="center" align="center">
          <Show when={text()} fallback={placeholder()}>
            <Text fontFamily={props.fontFamily} fontSize={props.fontSize ?? Math.round(size() * 0.4)} color={props.textColor ?? colors().foreground}>
              {text()}
            </Text>
          </Show>
        </Box>
      </Show>
      <Show when={props.src}>
        <Image
          src={props.src}
          width={size()}
          height={size()}
          radius={radius()}
          onStatusChange={(s) => {
            setStatus(s);
            props.onStatusChange?.(s);
          }}
        />
      </Show>
    </Box>
  );
}

/** One avatar of a group. */
export interface AvatarItem {
  name?: string;
  src?: string;
}

export interface AvatarGroupProps extends OmitProps<BoxProps, "children" | "width" | "height"> {
  items: readonly AvatarItem[];
  /** Shows at most this many; the rest become one `+n` avatar. Default: all. */
  limit?: number;
  /** Each avatar's size. Default 96. */
  size?: number;
  /** How far each avatar overlaps the one before, in pixels. Default a quarter of `size`. */
  overlap?: number;
  /** A ring around each avatar that separates it from the one behind. */
  ring?: Border;
  /** Draws one avatar of the group: the base Avatar by default. A styled kit passes its own. */
  renderAvatar?: (item: AvatarItem, size: number) => Element;
  /** Draws the `+n` avatar. Default: `+n` on a neutral circle. */
  renderMore?: (more: number, size: number) => Element;
  scheme?: "dark" | "light";
}

/** Avatars in a row, each overlapping the one before, the ones past `limit` counted in a `+n`. */
export function AvatarGroup(props: AvatarGroupProps) {
  const round = useRound();
  const size = () => props.size ?? 96;
  const overlap = () => props.overlap ?? Math.round(size() / 4);
  const count = () => avatarGroupCount(props.items.length, props.limit);
  const step = () => size() - overlap();
  const slots = () => count().shown + (count().more > 0 ? 1 : 0);
  const rest = omit(props, "items", "limit", "size", "overlap", "ring", "renderAvatar", "renderMore", "scheme");
  const ringWidth = () => props.ring?.width ?? 0;
  // The slot's place follows its index: an avatar added in front moves the others along.
  const slot = (i: () => number, child: Element) => (
    <Box
      x={i() * step() - ringWidth()}
      y={-ringWidth()}
      width={size() + 2 * ringWidth()}
      height={size() + 2 * ringWidth()}
      radius={(size() + 2 * ringWidth()) / 2}
      color={props.ring?.color ?? "#00000000"}
    >
      <Box x={ringWidth()} y={ringWidth()} width={size()} height={size()}>
        {child}
      </Box>
    </Box>
  );
  return (
    <Box {...rest} width={slots() > 0 ? (slots() - 1) * step() + size() : 0} height={size()}>
      <For each={props.items.slice(0, count().shown)}>
        {(item, i) => slot(i, props.renderAvatar ? props.renderAvatar(item, size()) : <Avatar name={item.name} src={item.src} size={size()} scheme={props.scheme} />)}
      </For>
      <Show when={count().more > 0}>
        {slot(
          () => count().shown,
          props.renderMore ? (
            props.renderMore(count().more, size())
          ) : (
            <Box width={size()} height={size()} radius={round(size() / 2)} color={props.scheme === "light" ? "#e5e5e5ff" : "#404040ff"} direction="row" justify="center" align="center">
              <Text fontSize={Math.round(size() * 0.36)} color={props.scheme === "light" ? "#171717ff" : "#fafafaff"}>{`+${count().more}`}</Text>
            </Box>
          ),
        )}
      </Show>
    </Box>
  );
}
