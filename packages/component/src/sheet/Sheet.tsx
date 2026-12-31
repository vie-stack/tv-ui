import { omit, untrack, type Element } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { type OmitProps, Sheet as BaseSheet, useViewport, type SheetProps as BaseSheetProps, type HostNode, type Padding } from "@tv-ui/base";
import { useTheme } from "../theme";
import { Panel, scrimColor, sheetScrimColor, type HeaderFade } from "../overlay";

export type { SheetPull } from "@tv-ui/base";

/** A side sheet's motion without the theme's `motion.sheet`: in slowing into place, out speeding off its edge. */
const SHEET_MOTION = {
  enter: { duration: 300, easing: [0.05, 0.7, 0.1, 1] },
  exit: { duration: 200, easing: [0.3, 0, 0.8, 0.15] },
  scrim: { duration: 200, easing: "ease-in-out" },
} as const;

export interface SheetProps extends OmitProps<BaseSheetProps, "children" | "scrim"> {
  title?: string;
  description?: string;
  /** Where the header's title and description sit. Default `"start"`. */
  titleAlign?: "start" | "center";
  /**
   * Content that scrolls fades out a little below the header, so nothing comes near the title: `headerFade()` from
   * `@tv-ui/component/dialog/header-fade`. Default none: it scrolls up to the header's edge. Read once.
   */
  headerFade?: HeaderFade;
  icon?: Element;
  children?: Element;
  /** Buttons along the bottom. */
  footer?: Element;
  footerAlign?: "start" | "center" | "end";
  /** A × button in the header. Default `true`. */
  closeButton?: boolean;
  closeLabel?: string;
  /** With a height, the body scrolls by Up and Down, the wheel and a drag. */
  bodyHeight?: number;
  bodyLabel?: string;
  /** Dims the app behind it. Default `true`. */
  scrim?: boolean;
  /**
   * Slides in and out with the theme's motion: `false` for none. Default `true`. From a side it comes
   * in on `motion.sheet.enter` and leaves on `motion.sheet.exit`, its scrim fading on `motion.sheet.scrim`
   * (without `motion.sheet`: 300 ms slowing into place, 200 ms speeding off, the scrim 200 ms
   * `"ease-in-out"`); docked at the bottom it slides as a
   * dialog moves, on `motion.duration` and `motion.easing`.
   */
  animated?: boolean;
}

/**
 * A styled sheet: a surface panel along one edge of the screen (the right by default), with a title,
 * a close button, a body and buttons, sliding in over a dimmed app. Settings, filters, details,
 * navigation. Back, a press outside or the close button closes it, and focus goes back. Its scrim is
 * the theme's `colors.sheetOverlay` (else `colors.overlay`, else black at 60%); docked at the bottom, a
 * dialog's.
 */
export function Sheet(props: SheetProps) {
  const theme = useTheme();
  // The panel's first focus: its body, else its footer, else its header.
  let first: (() => HostNode | null) | undefined;
  const viewport = useViewport();
  const rest = omit(props, "title", "description", "titleAlign", "headerFade", "icon", "children", "footer", "footerAlign", "closeButton", "closeLabel", "bodyHeight", "bodyLabel", "scrim", "animated", "padding");
  // With drag to close: docked at the bottom; the pill strip takes the place of the top padding, the
  // pill close above the title.
  const docked = untrack(() => !!props.drag && (props.drag.touch || props.drag.pointer));
  const side = () => (docked ? "bottom" : (props.side ?? "right"));
  const horizontal = () => side() === "left" || side() === "right";
  const size = () => props.size ?? (horizontal() ? 640 : 400);
  const sheet = () => theme.motion.sheet ?? SHEET_MOTION;
  const pad = () => (typeof props.padding === "number" ? props.padding : theme.spacing.lg);
  const padding = (): Padding =>
    props.padding !== undefined && typeof props.padding !== "number" ? props.padding : docked ? [0, pad(), pad(), pad()] : pad();
  return (
    <BaseSheet
      motion={props.animated === false ? undefined : docked ? { duration: theme.motion.duration, easing: theme.motion.easing } : sheet().enter}
      exitMotion={docked ? undefined : sheet().exit}
      scrimMotion={docked ? undefined : sheet().scrim}
      color={theme.colors.surface}
      border={{ width: borderWidth(theme), color: theme.colors.border }}
      padding={padding()}
      autofocus={() => first?.() ?? null}
      {...rest}
      size={size()}
      title={props.title}
      description={props.description}
      scrim={props.scrim === false ? false : docked ? scrimColor(theme) : sheetScrimColor(theme)}
    >
      <Panel
        autofocusRef={(f) => (first = f)}
        gutter={pad()}
        width={(horizontal() ? size() : viewport().width) - 2 * pad()}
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
    </BaseSheet>
  );
}
