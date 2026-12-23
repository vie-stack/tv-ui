import { For, omit, type Element } from "solid-js";
import { x, type IconData } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import { alertLabel, withAlpha, type AlertVariant, focusRing, noRing, borderWidth } from "@tv-ui/core";
import {
  Alert as BaseAlert,
  AlertAction as BaseAlertAction,
  Box,
  List,
  Text,
  useMeasureText,
  type AlertActionProps as BaseAlertActionProps,
  type AlertProps as BaseAlertProps,
  type Color,
  type OmitProps,
  type ThemeTokens,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export type { AlertVariant } from "@tv-ui/core";
export type AlertSize = "sm" | "md" | "lg";

export interface AlertActionItem {
  label: string;
  onPress?: () => void;
  /** Closes the alert after `onPress`. */
  closes?: boolean;
}

export interface AlertProps extends OmitProps<BaseAlertProps, "children" | "color" | "style" | "direction" | "label"> {
  /** `info`, `success`, `warning` or `error` color the frame and the icon. Default `"default"`. */
  variant?: AlertVariant;
  /** A short heading. Not shown in a `banner` (still announced). */
  title?: string;
  /** The message: text, or any element. */
  children?: string | Element;
  /** Type and spacing from the theme's scale. Default `"md"`. */
  size?: AlertSize;
  /** One line across the screen: a tinted strip, no corners, no title. */
  banner?: boolean;
  /** The icon: a character drawn in a colored circle, any element, or `false` for none. Default: the variant's. */
  icon?: string | Element | false;
  /** Buttons after the message, in a focus list. */
  actions?: AlertActionItem[];
  /** A close button (×) at the end of the actions. Back on any action closes the alert either way. */
  closable?: boolean;
  /** Label of the close button. Default `"Close"`. */
  closeLabel?: string;
  /** Focuses the first action (or the close button) when the alert appears: for an alert the user must answer. */
  autofocus?: boolean;
  /** What is spoken when it appears. Default: the variant, the title and a text message (`"Warning: …"`). */
  label?: string;
  /** Default 960; 1600 for a banner. */
  width?: number;
}

// Characters every font has: the success dot is drawn twice as large.
const ICONS: Record<AlertVariant, string | undefined> = { default: undefined, info: "i", success: "•", warning: "!", error: "×" };

// Status colors for themes that set none: a set for dark backgrounds and a deeper one for light.
const STATUS = {
  dark: { info: "#3b82f6ff", success: "#22c55eff", warning: "#f59e0bff" },
  light: { info: "#2563ebff", success: "#16a34aff", warning: "#d97706ff" },
} as const;

/** Whether a `#rrggbbaa` background is light (its red, green and blue average past the middle). */
function isLight(color: Color): boolean {
  const hex = String(color).replace("#", "");
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16) || 0;
  return channel(0) + channel(2) + channel(4) > 3 * 128;
}

/**
 * The accent of a variant: the theme's `info`, `success` or `warning` color, or the kit's own for a
 * light or a dark background when the theme has none; `destructive` for `error`; none for `default`.
 */
export function alertColor(theme: ThemeTokens, variant: AlertVariant): Color | undefined {
  const c = theme.colors;
  if (variant === "default") return undefined;
  if (variant === "error") return c.destructive;
  return c[variant] ?? STATUS[isLight(c.background) ? "light" : "dark"][variant];
}

/** An alert's button, in the theme's small secondary look. */
function ActionButton(props: BaseAlertActionProps & { text: string; icon?: IconData; square?: boolean; size: AlertSize }) {
  const theme = useTheme();
  const measure = useMeasureText();
  const type = () => theme.typography[props.size === "lg" ? "md" : "sm"];
  const height = () => type().lineHeight + 2 * theme.spacing.xs;
  // Boxes do not size to their text: a button is as wide as its label plus its padding.
  const width = () => (props.square ? height() : Math.ceil(measure(props.text, { fontFamily: theme.typography.fontFamily, fontSize: type().fontSize })) + 2 * theme.spacing.sm);
  const rest = omit(props, "text", "icon", "square", "size");
  return (
    <BaseAlertAction
      style={{
        direction: "row",
        justify: "center",
        align: "center",
        height: height(),
        color: theme.colors.secondary,
        scale: 1,
        border: noRing(theme),
        radius: theme.radius.md,
        $focus: { scale: theme.focus.scale, border: focusRing(theme) },
      }}
      width={width()}
      transition={{ scale: { duration: theme.motion.duration, easing: theme.motion.easing } }}
      label={props.label ?? props.text}
      {...rest}
    >
      {props.icon ? (
        <Icon icon={props.icon} size={type().fontSize} color={theme.colors.secondaryForeground} strokeWidth={2.5} />
      ) : (
        <Text fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={theme.colors.secondaryForeground}>
          {props.text}
        </Text>
      )}
    </BaseAlertAction>
  );
}

/**
 * A styled alert: a framed message with an icon, a title, actions and a close button, colored by
 * its variant. It is spoken when it appears, Back on its actions closes it, and it can close by
 * itself after `duration`. `banner` makes it a full-width strip.
 */
export function Alert(props: AlertProps): Element {
  const theme = useTheme();
  const measure = useMeasureText();
  const c = theme.colors;
  const rest = omit(props, "variant", "title", "children", "size", "banner", "icon", "actions", "closable", "closeLabel", "autofocus", "label", "width");
  const variant = () => props.variant ?? "default";
  const size = () => props.size ?? "md";
  const accent = () => alertColor(theme, variant());
  const titleType = () => theme.typography[size()];
  const bodyType = () => theme.typography[size() === "lg" ? "md" : "sm"];
  const pad = () => (size() === "sm" ? theme.spacing.sm : size() === "md" ? theme.spacing.md : theme.spacing.lg);
  const width = () => props.width ?? (props.banner ? 1600 : 960);
  const iconSize = () => titleType().lineHeight;
  const glyph = () => (props.icon === undefined ? ICONS[variant()] : typeof props.icon === "string" ? props.icon : undefined);
  const hasIcon = () => props.icon !== false && (glyph() !== undefined || (props.icon !== undefined && typeof props.icon !== "string"));
  const actions = () => props.actions ?? [];
  const focusRow = () => actions().length > 0 || !!props.closable;
  // The close button sits after the actions; without actions, at the end of the row.
  const closeAtEnd = () => !!props.closable && (actions().length === 0 || !!props.banner);
  const square = () => bodyType().lineHeight + 2 * theme.spacing.xs;
  const actionsWidth = () =>
    actions().reduce((w, a) => w + measure(a.label, { fontFamily: theme.typography.fontFamily, fontSize: bodyType().fontSize }) + 2 * theme.spacing.sm + theme.spacing.sm, 0) +
    (props.closable ? square() + theme.spacing.sm : 0);
  const contentWidth = () =>
    Math.max(
      120,
      width() -
        2 * pad() -
        (hasIcon() ? iconSize() + pad() : 0) -
        (props.banner && focusRow() ? actionsWidth() + pad() : closeAtEnd() ? square() + pad() : 0),
    );
  const announcement = () => props.label ?? alertLabel(variant(), props.title, typeof props.children === "string" ? props.children : undefined);

  const icon = () =>
    hasIcon() ? (
      glyph() !== undefined ? (
        <Box width={iconSize()} height={iconSize()} radius={theme.radius.full} color={accent() ?? c.muted} direction="row" justify="center" align="center">
          <Text
            fontFamily={theme.typography.fontFamily}
            fontSize={glyph() === "•" ? 2 * bodyType().fontSize : bodyType().fontSize}
            lineHeight={glyph() === "•" ? iconSize() : bodyType().lineHeight}
            color={accent() ? c.background : c.foreground}
          >
            {glyph()}
          </Text>
        </Box>
      ) : (
        (props.icon as Element)
      )
    ) : null;

  const message = () =>
    typeof props.children === "string" ? (
      <Text fontFamily={theme.typography.fontFamily} fontSize={bodyType().fontSize} lineHeight={bodyType().lineHeight} width={contentWidth()} color={props.title && !props.banner ? c.mutedForeground : c.foreground}>
        {props.children}
      </Text>
    ) : (
      props.children
    );

  const buttons = (withClose: boolean, actionList = true) => (
    <List gap={theme.spacing.sm} autofocus={props.autofocus}>
      {actionList ? (
        // By place: new action objects (labels in another language) keep their buttons and the focus.
        <For each={actions()} keyed={false}>
          {(a) => <ActionButton text={a().label} size={size()} onPress={() => a().onPress?.()} closes={a().closes} />}
        </For>
      ) : null}
      {withClose ? <ActionButton text="×" icon={x} label={props.closeLabel ?? "Close"} square size={size()} closes /> : null}
    </List>
  );

  return (
    <BaseAlert
      {...rest}
      label={announcement()}
      assertive={props.assertive ?? variant() === "error"}
      width={width()}
      direction="row"
      align={props.banner ? "center" : "start"}
      gap={pad()}
      padding={props.banner ? [theme.spacing.sm, pad()] : pad()}
      color={props.banner ? (accent() ? withAlpha(accent()!, 0.16) : c.surface) : c.surface}
      radius={props.banner ? 0 : theme.radius.md}
      border={{ width: props.banner ? 0 : borderWidth(theme), color: accent() ?? c.border }}
    >
      {icon()}
      {props.banner ? (
        <>
          <Box grow={1} direction="row" align="center">
            {message()}
          </Box>
          {focusRow() ? buttons(!!props.closable) : null}
        </>
      ) : (
        <>
          <Box direction="column" gap={theme.spacing.xs} width={contentWidth()}>
            {props.title ? (
              <Text
                fontFamily={theme.typography.fontFamily}
                fontWeight={theme.typography.weight?.heading}
                fontSize={titleType().fontSize}
                lineHeight={titleType().lineHeight}
                color={c.foreground}
              >
                {props.title}
              </Text>
            ) : null}
            {message()}
            {actions().length > 0 ? <Box height={theme.spacing.xs} /> : null}
            {actions().length > 0 ? buttons(!!props.closable) : null}
          </Box>
          {closeAtEnd() ? buttons(true, false) : null}
        </>
      )}
    </BaseAlert>
  );
}
