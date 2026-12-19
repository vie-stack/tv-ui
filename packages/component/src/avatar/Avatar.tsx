import { omit } from "solid-js";
import { roundRadius, borderWidth } from "@tv-ui/core";
import {
  Avatar as BaseAvatar,
  AvatarGroup as BaseAvatarGroup,
  Box,
  Text,
  type AvatarGroupProps as BaseAvatarGroupProps,
  type AvatarProps as BaseAvatarProps,
  type Color,
  type OmitProps,
} from "@tv-ui/base";
import { user } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import { useTheme } from "../theme";

export type { AvatarItem } from "@tv-ui/base";

/** `sm` 64, `md` 96, `lg` 144, `xl` 192 pixels. */
export type AvatarSize = "sm" | "md" | "lg" | "xl";

const SIZES: Record<AvatarSize, number> = { sm: 64, md: 96, lg: 144, xl: 192 };

/** An avatar size in pixels. */
export const avatarSize = (size: AvatarSize | number | undefined): number => (typeof size === "number" ? size : SIZES[size ?? "md"]);

// A color is a "#rrggbbaa" string, or its 0xrrggbbaa number where a build turns literals into numbers.
const isLight = (color: Color | number) => {
  const n = typeof color === "number" ? color >>> 8 : parseInt(color.slice(1, 7), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140;
};

export interface AvatarProps extends OmitProps<BaseAvatarProps, "size" | "scheme"> {
  /** `"sm"`, `"md"` (default), `"lg"`, `"xl"`, or pixels. */
  size?: AvatarSize | number;
}

/**
 * A round picture with the theme's look: initials in the theme's type face on a color from the name
 * (deeper on a dark theme, lighter on a light one), a person icon on `colors.muted` without a name,
 * and a 2 px `colors.border` outline.
 */
export function Avatar(props: AvatarProps) {
  const theme = useTheme();
  const size = () => avatarSize(props.size);
  const rest = omit(props, "size", "placeholder", "border", "color");
  return (
    <BaseAvatar
      fontFamily={theme.typography.fontFamily}
      {...rest}
      size={size()}
      scheme={isLight(theme.colors.background) ? "light" : "dark"}
      color={props.color ?? (props.name ? undefined : theme.colors.muted)}
      border={props.border ?? { width: borderWidth(theme), color: theme.colors.border }}
      placeholder={props.placeholder ?? <Icon icon={user} size={Math.round(size() * 0.5)} tone="muted" />}
    />
  );
}

export interface AvatarGroupProps extends OmitProps<BaseAvatarGroupProps, "size" | "scheme" | "renderAvatar" | "renderMore"> {
  /** Each avatar's size: `"sm"`, `"md"` (default), `"lg"`, `"xl"`, or pixels. */
  size?: AvatarSize | number;
}

/** Overlapping avatars, each ringed in the background color, with a `+n` on `colors.muted`. */
export function AvatarGroup(props: AvatarGroupProps) {
  const theme = useTheme();
  const size = () => avatarSize(props.size);
  const rest = omit(props, "size", "ring");
  return (
    <BaseAvatarGroup
      {...rest}
      size={size()}
      ring={props.ring ?? { width: 4, color: theme.colors.background }}
      renderAvatar={(item, s) => <Avatar name={item.name} src={item.src} size={s} border={{ width: 0, color: theme.colors.border }} />}
      renderMore={(more, s) => (
        <Box width={s} height={s} radius={roundRadius(theme, s / 2)} color={theme.colors.muted} direction="row" justify="center" align="center">
          <Text fontFamily={theme.typography.fontFamily} fontSize={Math.round(s * 0.36)} color={theme.colors.mutedForeground}>{`+${more}`}</Text>
        </Box>
      )}
    />
  );
}
