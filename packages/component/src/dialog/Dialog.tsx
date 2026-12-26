import { omit, untrack, type Element } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { type OmitProps, useViewport, Dialog as BaseDialog, type DialogProps as BaseDialogProps, type HostNode, type Padding } from "@tv-ui/base";
import { useTheme } from "../theme";
import { Panel, scrimColor, type HeaderFade } from "../overlay";

export type DialogSize = "sm" | "md" | "lg";

const WIDTHS: Record<DialogSize, number> = { sm: 640, md: 880, lg: 1200 };

export interface DialogProps extends OmitProps<BaseDialogProps, "children" | "scrim"> {
  title?: string;
  description?: string;
  /** Where the header's title and description sit. Default `"start"`. */
  titleAlign?: "start" | "center";
  /**
   * Content that scrolls fades out a little below the header, so nothing comes near the title: `headerFade()` from
   * `@tv-ui/component/dialog/header-fade`. Default none: it scrolls up to the header's edge. Read once.
   */
  headerFade?: HeaderFade;
  /** Before the title: an icon, a status mark. */
  icon?: Element;
  /** The body. */
  children?: Element;
  /** Buttons along the bottom, at the end (Cancel, then the main action). */
  footer?: Element;
  /** Where the footer's buttons sit. Default `"end"`. */
  footerAlign?: "start" | "center" | "end";
  /** A × button in the header. Default `true`. */
  closeButton?: boolean;
  /** The label the close button announces. Default `"Close"`. */
  closeLabel?: string;
  /** The panel's width from the theme's scale: 640, 880 or 1200. Default `"md"`. `width` wins. */
  size?: DialogSize;
  /** With a height, the body scrolls by Up and Down, the wheel and a drag (long terms, release notes). */
  bodyHeight?: number;
  /** What the scrolling body announces. Default: the title. */
  bodyLabel?: string;
  /** Dims the app behind it. Default `true`. */
  scrim?: boolean;
  /** Its enter and exit (and, with `resize`, a change of its height): `false` for none. Default: the theme's motion. */
  animated?: boolean;
}

/**
 * A styled dialog: a surface panel centered over a dimmed app, with a title, a description, a close
 * button, a body and a row of buttons. The remote moves between them with the arrows (Up and Down
 * between the header, the body and the buttons); Back, a press outside or the close button closes
 * it, and focus goes back to what opened it. It fades in and out with the theme's motion; with
 * `resize={dialogResize()}` (from `@tv-ui/component/dialog/resize`) it eases to a new height when its
 * content changes while it is open.
 */
export function Dialog(props: DialogProps) {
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
    "footer",
    "footerAlign",
    "closeButton",
    "closeLabel",
    "size",
    "bodyHeight",
    "bodyLabel",
    "scrim",
    "animated",
    "padding",
  );
  // With drag to close: docked at the bottom on a touch screen; the pill strip takes the place of the
  // top padding, the pill close above the title.
  const docked = untrack(() => !!props.drag?.touch);
  const handle = untrack(() => docked || !!props.drag?.pointer);
  const viewport = useViewport();
  // Docked, it spans the stage like a phone's bottom sheet.
  const width = () => (docked ? viewport().width : (props.width ?? WIDTHS[props.size ?? "md"]));
  const pad = () => (typeof props.padding === "number" ? props.padding : theme.spacing.lg);
  const padding = (): Padding =>
    props.padding !== undefined && typeof props.padding !== "number" ? props.padding : handle ? [0, pad(), pad(), pad()] : pad();
  return (
    <BaseDialog
      motion={props.animated === false ? undefined : { duration: theme.motion.duration, easing: theme.motion.easing }}
      entrance="scale"
      color={theme.colors.surface}
      radius={theme.radius.lg}
      border={{ width: borderWidth(theme), color: theme.colors.border }}
      padding={padding()}
      autofocus={() => first?.() ?? null}
      {...rest}
      width={width()}
      title={props.title}
      description={props.description}
      scrim={props.scrim === false ? false : scrimColor(theme)}
    >
      <Panel
        autofocusRef={(f) => (first = f)}
        gutter={pad()}
        width={width() - 2 * pad()}
        title={props.title}
        description={props.description}
        titleAlign={props.titleAlign}
        headerFade={props.headerFade}
        icon={props.icon}
        closeButton={props.closeButton ?? true}
        closeLabel={props.closeLabel}
        footer={props.footer}
        footerAlign={props.footerAlign}
        bodyHeight={props.bodyHeight}
        bodyLabel={props.bodyLabel}
      >
        {props.children}
      </Panel>
    </BaseDialog>
  );
}
