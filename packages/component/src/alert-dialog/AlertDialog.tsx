import { createSignal, omit, untrack, type Accessor, type Element, type Setter } from "solid-js";
import { borderWidth, controlHeight } from "@tv-ui/core";
import { type OmitProps, useViewport, AlertDialog as BaseAlertDialog, useOverlay, type AlertDialogProps as BaseAlertDialogProps, type CloseReason, type HostNode, type Padding } from "@tv-ui/base";
import { ThemeProvider, useTheme } from "../theme";
import { Button } from "../button";
import { Panel, scrimColor, type HeaderFade } from "../overlay";

export interface AlertDialogProps extends OmitProps<BaseAlertDialogProps, "children" | "scrim" | "title"> {
  title: string;
  description?: string;
  /** Where the header's title and description sit. Default `"center"`: each line centered, a long description too. */
  titleAlign?: "start" | "center";
  /**
   * Content that scrolls fades out a little below the header, so nothing comes near the title: `headerFade()` from
   * `@tv-ui/component/dialog/header-fade`. Default none: it scrolls up to the header's edge. Read once.
   */
  headerFade?: HeaderFade;
  /** Before the title: an icon, a status mark. */
  icon?: Element;
  /** More content under the description. */
  children?: Element;
  /** The main action's text. Default `"OK"`. */
  confirmLabel?: string;
  /** The cancel button's text; `false` for none (a notice with one button). Default `"Cancel"`. */
  cancelLabel?: string | false;
  /** `"danger"` paints the main action in the destructive color (delete, sign out everywhere). */
  variant?: "default" | "danger";
  /**
   * The main action. It closes the dialog unless it returns `false`; a promise keeps the dialog open,
   * its buttons disabled, until it settles, then closes unless it resolved `false`.
   */
  onConfirm?: () => boolean | void | Promise<boolean | void>;
  /** Cancel, Back, Escape, the × button or a press outside. */
  onCancel?: () => void;
  /** The main action takes the focus in place of Cancel. Default `false`: Cancel does, the safe choice. */
  focusConfirm?: boolean;
  /** Default 720. */
  width?: number;
  /** A × button in the header. Default `false`. */
  closeButton?: boolean;
  /** Its enter and exit: `false` for none. Default: the theme's motion. */
  animated?: boolean;
}

function Actions(props: {
  /** The footer's width: the buttons share it, each as wide as the other. */
  width: number;
  confirmLabel: string;
  cancelLabel: string | false;
  variant: "default" | "danger";
  focusConfirm: boolean;
  onConfirm?: AlertDialogProps["onConfirm"];
  onCancel?: () => void;
  busy: Accessor<boolean>;
  setBusy: Setter<boolean>;
}) {
  const overlay = useOverlay();
  const theme = useTheme();
  const { busy, setBusy } = props;
  // Two buttons side by side as wide as the panel, or one across it; tall, with the ring for focus (a
  // fill would hide which is Cancel and which the action).
  const count = () => (props.cancelLabel === false ? 1 : 2);
  const width = () => Math.floor((props.width - (count() - 1) * theme.spacing.sm) / count());
  // A finger's size on a phone held upright (`controlHeight`), as a button.
  const height = () => controlHeight(theme, theme.typography.md.lineHeight + 2 * theme.spacing.sm);
  const confirm = () => {
    const result = props.onConfirm?.();
    if (result instanceof Promise) {
      setBusy(true);
      result.then(
        (r) => {
          setBusy(false);
          if (r !== false) overlay.close();
        },
        () => setBusy(false),
      );
      return;
    }
    if (result !== false) overlay.close();
  };
  const cancel = (
    <Button
      variant="secondary"
      focusStyle="ring"
      width={width()}
      height={height()}
      disabled={busy()}
      onPress={() => (props.onCancel?.(), overlay.close())}
    >
      {props.cancelLabel || ""}
    </Button>
  );
  // The main action stands out the same in every theme: the page's own text color as its fill (white
  // on a dark theme, near-black on a light one) and the background's as its text, whatever the brand's
  // `primary` is. A danger action keeps the destructive fill.
  const inverse = { ...theme, colors: { ...theme.colors, primary: theme.colors.foreground, primaryForeground: theme.colors.background } };
  // A function, so the Button is made inside the provider and reads its theme.
  const ok = () => (
    <Button
      variant={props.variant === "danger" ? "danger" : "primary"}
      focusStyle="ring"
      width={width()}
      height={height()}
      disabled={busy()}
      autofocus={props.focusConfirm}
      onPress={confirm}
    >
      {busy() ? `${props.confirmLabel}…` : props.confirmLabel}
    </Button>
  );
  return (
    <>
      {props.cancelLabel !== false && cancel}
      {props.variant === "danger" ? ok() : <ThemeProvider theme={inverse}>{ok()}</ThemeProvider>}
    </>
  );
}

/**
 * A styled alert dialog: a question that needs an answer before anything else, its title and
 * description centered, with Cancel (the secondary fill) and the main action (the primary fill) side
 * by side below, as wide as the panel together (the main action in the theme's foreground color, white
 * on a dark theme), each showing focus with the ring. Cancel has the focus (the safe choice); a press outside does nothing;
 * Back cancels. The title and description are spoken at once. With `variant="danger"` the action is
 * red. An async `onConfirm` keeps it open, its buttons disabled, until the work is done.
 */
export function AlertDialog(props: AlertDialogProps) {
  const theme = useTheme();
  // The panel's first focus: its body, else its footer, else its header.
  let first: (() => HostNode | null) | undefined;
  const rest = omit(
    props,
    "title",
    "description",
    "titleAlign",
    "headerFade",
    "icon",
    "children",
    "confirmLabel",
    "cancelLabel",
    "variant",
    "onConfirm",
    "onCancel",
    "focusConfirm",
    "width",
    "closeButton",
    "animated",
    "padding",
  );
  // With drag to close: docked at the bottom on a touch screen; the pill strip takes the place of the
  // top padding, the pill close above the title.
  const docked = untrack(() => !!props.drag?.touch);
  const handle = untrack(() => docked || !!props.drag?.pointer);
  const viewport = useViewport();
  // Docked, it spans the stage like a phone's bottom sheet.
  const width = () => (docked ? viewport().width : (props.width ?? 720));
  const pad = () => (typeof props.padding === "number" ? props.padding : theme.spacing.lg);
  const padding = (): Padding =>
    props.padding !== undefined && typeof props.padding !== "number" ? props.padding : handle ? [0, pad(), pad(), pad()] : pad();
  // Busy while an async onConfirm runs: Back, the × and a press outside wait for it.
  const [busy, setBusy] = createSignal(false);
  const onBeforeClose = (reason: CloseReason) => (busy() && reason !== "close" ? false : props.onBeforeClose?.(reason));
  const onClose = (reason: CloseReason) => {
    if (reason === "back" || reason === "outside" || reason === "dismiss") props.onCancel?.();
    props.onClose?.(reason);
  };
  return (
    <BaseAlertDialog
      motion={props.animated === false ? undefined : { duration: theme.motion.duration, easing: theme.motion.easing }}
      entrance="scale"
      color={theme.colors.surface}
      radius={theme.radius.lg}
      border={{ width: borderWidth(theme), color: theme.colors.border }}
      padding={padding()}
      autofocus={() => first?.() ?? null}
      {...rest}
      onBeforeClose={onBeforeClose}
      onClose={onClose}
      width={width()}
      title={props.title}
      description={props.description}
      scrim={scrimColor(theme)}
    >
      <Panel
        autofocusRef={(f) => (first = f)}
        gutter={pad()}
        width={width() - 2 * pad()}
        title={props.title}
        description={props.description}
        titleAlign={props.titleAlign ?? "center"}
        headerFade={props.headerFade}
        icon={props.icon}
        closeButton={props.closeButton ?? false}
        footerAlign="center"
        footerGap={theme.spacing.lg}
        footer={
          <Actions
            width={width() - 2 * pad()}
            confirmLabel={props.confirmLabel ?? "OK"}
            cancelLabel={props.cancelLabel ?? "Cancel"}
            variant={props.variant ?? "default"}
            focusConfirm={!!props.focusConfirm}
            onConfirm={props.onConfirm}
            onCancel={props.onCancel}
            busy={busy}
            setBusy={setBusy}
          />
        }
      >
        {props.children}
      </Panel>
    </BaseAlertDialog>
  );
}

