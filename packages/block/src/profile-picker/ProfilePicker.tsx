import { sideInset } from "@tv-ui/core";
import { For, Show, createMemo, createSignal } from "solid-js";
import { PressShade } from "../shared/press-shade";
import { Box, Focusable, List, Text, linkHoverColor, pictureHover, useTheme, useViewport, type Color } from "@tv-ui/component";
import { imageProps, motionOf, textOf, tileStyle } from "../shared/style";

export interface Profile {
  id: string | number;
  name: string;
  /** Avatar image URL. Without one the avatar shows the name's initial on `color`. */
  image?: string;
  /** Avatar fill. Default `colors.secondary`. */
  color?: Color;
  /** A small line under the name: "Kids". */
  note?: string;
}

export interface ProfilePickerProps {
  profiles: readonly Profile[];
  onSelect: (profile: Profile) => void;
  /** Heading. Default "Who's watching?". */
  title?: string;
  /** Shows an Add tile after the profiles. */
  onAdd?: () => void;
  /** Text of the Add tile. Default "Add profile". */
  addLabel?: string;
  /** The id of the profile that takes focus first (the last one used). */
  selected?: Profile["id"];
  /** Avatar size. Default 200. On a stage too narrow for the row (a phone's), the avatars shrink and the gaps narrow so it fits. */
  avatarSize?: number;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
  /** Default: The stage's height (`useViewport`): 1080 on a TV. */
  height?: number;
}

/** A name's initials: "Sam Rivera" is "SR", "kai" is "K". */
export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/**
 * The "Who's watching?" screen: a centered heading over a row of round avatars with names, and an
 * optional Add tile. Left and Right move between profiles; Enter picks one.
 */
export function ProfilePicker(props: ProfilePickerProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const count = () => props.profiles.length + (props.onAdd ? 1 : 0);
  const room = () => (props.width ?? viewport().width) - 2 * sideInset(theme, viewport().width);
  // The row at the wanted size and gap; on a narrow stage, the small gap and the avatar that fits.
  const wide = () => count() * ((props.avatarSize ?? 200) + 2 * theme.spacing.md) + (count() - 1) * theme.spacing.lg <= room();
  const gap = () => (wide() ? theme.spacing.lg : theme.spacing.sm);
  const size = () => (wide() ? (props.avatarSize ?? 200) : Math.max(48, Math.floor((room() - (count() - 1) * gap()) / count() - 2 * theme.spacing.md)));
  const selected = () => Math.max(0, props.profiles.findIndex((p) => p.id === props.selected));
  // The focusable is the whole tile, so a click or a tap on the name picks the profile too, and the
  // mouse over the name hovers it; the ring and the hover look stay on the avatar.
  const tileHeight = (note?: string) => size() + theme.spacing.sm + textOf(theme, "md").lineHeight! + (note ? theme.spacing.sm + textOf(theme, "sm").lineHeight! : 0);
  const ring = createMemo(() => tileStyle(theme, { radius: theme.radius.full, $hover: pictureHover(theme), $active: {} }));
  const tile = (name: string, onPress: () => void, avatar: () => { color: Color; text: string; image?: string }, note?: string) => {
    const [hovered, setHovered] = createSignal(false, { ownedWrite: true });
    return (
      <Focusable
        style={{ scale: 1, alpha: 1, $focus: { scale: theme.focus.scale }, $hover: {}, $active: {}, $disabled: { alpha: 0.4 } }}
        {...({ forwardStates: true } as object)}
        transition={{ scale: motionOf(theme) }}
        direction="column"
        align="center"
        gap={theme.spacing.sm}
        width={size() + 2 * theme.spacing.md}
        height={tileHeight(note)}
        label={note ? `${name}, ${note}` : name}
        onPress={onPress}
        onHover={(event) => setHovered(!!event)}
      >
        {/* `forwardStates`: the press shade inside it darkens the avatar (@solidtv/solid forwards one level a box). */}
        <Box width={size()} height={size()} style={ring()} {...({ forwardStates: true } as object)}>
          <Box width={size()} height={size()} radius={theme.radius.full} color={avatar().color} direction="row" justify="center" align="center">
            <Text {...textOf(theme, "display")}>{avatar().text}</Text>
          </Box>
          <Show when={avatar().image}>
            <Box width={size()} height={size()} radius={theme.radius.full} color="#ffffffff" {...imageProps(() => avatar().image)} />
          </Show>
          <PressShade width={size()} height={size()} radius={theme.radius.full} />
        </Box>
        <Text {...textOf(theme, "md", () => (hovered() ? linkHoverColor(theme) : theme.colors.foreground))}>{name}</Text>
        <Show when={note}>
          <Text {...textOf(theme, "sm", () => theme.colors.mutedForeground)}>{note}</Text>
        </Show>
      </Focusable>
    );
  };
  return (
    <Box width={props.width ?? viewport().width} height={props.height ?? viewport().height} direction="column" justify="center" align="center" gap={theme.spacing.xl}>
      <Text {...textOf(theme, "display", undefined, "title")}>{props.title ?? "Who's watching?"}</Text>
      <List orientation="horizontal" gap={gap()} width={count() * (size() + 2 * theme.spacing.md) + (count() - 1) * gap()} height={Math.max(tileHeight(), ...props.profiles.map((p) => tileHeight(p.note)))} selected={selected()} autofocus>
        <For each={props.profiles}>
          {(profile) =>
            tile(
              profile.name,
              () => props.onSelect(profile),
              () => ({ color: profile.color ?? theme.colors.secondary, text: initials(profile.name), image: profile.image }),
              profile.note,
            )
          }
        </For>
        <Show when={props.onAdd}>{tile(props.addLabel ?? "Add profile", () => props.onAdd?.(), () => ({ color: theme.colors.muted, text: "+" }))}</Show>
      </List>
    </Box>
  );
}
