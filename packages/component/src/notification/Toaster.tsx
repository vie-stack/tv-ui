import { roundRadius, focusRing, noRing, borderWidth } from "@tv-ui/core";
import { createSignal, omit, type Element } from "solid-js";
import { x } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import {
  type OmitProps,
  Box,
  Button as PlainButton,
  Focusable,
  FocusScope,
  Text,
  Toaster as BaseToaster,
  type Toast,
  type ToastControl,
  type ToasterProps as BaseToasterProps,
  type ToastType,
  type HostLayout,
} from "@tv-ui/base";
import type { Color, ThemeTokens } from "@tv-ui/core";
import { useTheme } from "../theme";
import { Button } from "../button";

export { createToaster, type Toast, type ToastAction, type ToastControl, type ToastOptions, type ToastPlacement, type ToastType, type ToasterOptions, type ToasterStore, type ToastDismissReason } from "@tv-ui/base";

/** A notification type's color: the theme's status colors, else blue, green and amber; errors are `destructive`. */
export function toastColor(theme: ThemeTokens, type: ToastType): Color | undefined {
  const c = theme.colors;
  switch (type) {
    case "info":
      return c.info ?? "#3b82f6ff";
    case "success":
      return c.success ?? "#22c55eff";
    case "warning":
      return c.warning ?? "#f59e0bff";
    case "error":
      return c.destructive;
    default:
      return undefined;
  }
}

/** One notification in the theme's look: a card with a status bar, a title, a message, a progress bar, an action and a close button. */
export function ToastCard(props: { toast: Toast; control: ToastControl; width: number }) {
  const theme = useTheme();
  const type = theme.typography;
  const accent = () => toastColor(theme, props.toast.type);
  const pad = theme.spacing.md;
  const closeSize = type.md.lineHeight;
  const buttons = () => (props.toast.dismissible !== false ? closeSize + theme.spacing.sm : 0);
  const textWidth = () => props.width - 2 * pad - (accent() ? 8 + theme.spacing.sm : 0) - buttons();
  // The card's height follows the text column as measured: a row is not fitted again on its own
  // once its text is measured.
  const [textHeight, setTextHeight] = createSignal(0);
  const text = (): Element => (
    <Box direction="column" gap={4} width={textWidth()} onLayout={(l: HostLayout) => setTextHeight(l.height)}>
      {props.toast.content ?? (
        <>
          {props.toast.title && (
            <Text fontFamily={type.fontFamily} fontSize={type.md.fontSize} lineHeight={type.md.lineHeight} color={theme.colors.surfaceForeground} width={textWidth()}>
              {props.toast.title}
            </Text>
          )}
          {props.toast.message && (
            <Text
              fontFamily={type.fontFamily}
              fontSize={type.sm.fontSize}
              lineHeight={type.sm.lineHeight}
              color={props.toast.title ? theme.colors.mutedForeground : theme.colors.surfaceForeground}
              width={textWidth()}
            >
              {props.toast.message}
            </Text>
          )}
        </>
      )}
      {props.toast.progress !== undefined && (
        <Box width={textWidth()} height={6} radius={roundRadius(theme, 3)} color={theme.colors.muted}>
          <Box
            width={Math.round(textWidth() * Math.max(0, Math.min(1, props.toast.progress)))}
            height={6}
            radius={roundRadius(theme, 3)}
            color={accent() ?? theme.colors.primary}
            transition={{ width: { duration: theme.motion.duration } }}
          />
        </Box>
      )}
      {props.toast.action && (
        <Box direction="row" y={theme.spacing.xs}>
          <Button size="sm" variant="secondary" onPress={props.control.act}>
            {props.toast.action.label}
          </Button>
        </Box>
      )}
    </Box>
  );
  return (
    <Box
      direction="row"
      align="start"
      gap={theme.spacing.sm}
      width={props.width}
      height={Math.max(textHeight(), closeSize) + 2 * pad}
      padding={pad}
      color={theme.colors.surface}
      radius={theme.radius.lg}
      border={{ width: borderWidth(theme), color: theme.colors.border }}
      alpha={props.control.shown() ? 1 : 0}
      transition={{ alpha: { duration: theme.motion.duration, easing: theme.motion.easing } }}
    >
      {accent() && <Box width={8} height={type.md.lineHeight} radius={roundRadius(theme, 4)} color={accent()} />}
      {props.toast.onPress ? (
        <Focusable
          label={[props.toast.title, props.toast.message].filter(Boolean).join(", ")}
          onPress={() => props.toast.onPress?.()}
          radius={theme.radius.sm}
          style={{ border: noRing(theme), $focus: { border: focusRing(theme) } }}
        >
          {text()}
        </Focusable>
      ) : (
        text()
      )}
      {props.toast.dismissible !== false && (
        <FocusScope direction="row">
          <PlainButton
            label="Dismiss"
            width={closeSize}
            height={closeSize}
            onPress={props.control.dismiss}
            style={{
              direction: "row",
              justify: "center",
              align: "center",
              radius: theme.radius.full,
              color: "#00000000",
              border: noRing(theme),
              $focus: { color: theme.colors.muted, border: focusRing(theme) },
            }}
          >
            <Icon icon={x} size={type.md.fontSize} color={theme.colors.mutedForeground} strokeWidth={2.5} />
          </PlainButton>
        </FocusScope>
      )}
    </Box>
  );
}

export interface ToasterProps extends OmitProps<BaseToasterProps, "render"> {
  /** Draws a toast your own way. Default {@link ToastCard}. */
  render?: BaseToasterProps["render"];
}

/**
 * The styled notifications: cards in a stack at a corner (the top right by default), each with a
 * status color, a title, a message, an optional progress bar and action, and a close button. Put
 * one in the app and show toasts from anywhere through its `toaster`.
 */
export function Toaster(props: ToasterProps) {
  const theme = useTheme();
  const rest = omit(props, "render");
  const width = () => props.width ?? 560;
  return (
    <BaseToaster
      gap={theme.spacing.sm}
      margin={theme.spacing.xl}
      motion={{ duration: theme.motion.duration, easing: theme.motion.easing }}
      {...rest}
      width={width()}
      render={props.render ?? ((toast, control) => <ToastCard toast={toast} control={control} width={width()} />)}
    />
  );
}
