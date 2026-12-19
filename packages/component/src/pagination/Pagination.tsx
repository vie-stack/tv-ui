import { focusFill, focusFills, focusRing, noRing } from "@tv-ui/core";
import { omit } from "solid-js";
import {
  Box,
  Pagination as BasePagination,
  Text,
  useMeasureText,
  type BoxStyleSheet,
  type OmitProps,
  type PaginationButtonState,
  type PaginationControl,
  type PaginationProps as BasePaginationProps,
} from "@tv-ui/base";
import type { Color } from "@tv-ui/core";
import { useTheme } from "../theme";

export type { PaginationButtonState, PaginationControl, PaginationWords } from "@tv-ui/base";

export type PaginationVariant = "pages" | "compact" | "dots";
export type PaginationSize = "sm" | "md" | "lg";

export interface PaginationProps
  extends OmitProps<BasePaginationProps, "buttonStyle" | "buttonTransition" | "fontFamily" | "fontSize" | "textColor" | "currentTextColor" | "pages"> {
  /**
   * `"pages"` (default): numbered buttons. `"compact"`: Previous, `"3 / 10"`, Next. `"dots"`: a dot
   * per page, for a carousel or a hero's slides (every page is shown, so keep `total` small).
   */
  variant?: PaginationVariant;
  /** Default `"md"`. */
  size?: PaginationSize;
  /**
   * How a focused button shows focus: `"fill"` takes the theme's focus fill (`colors.focus`, its text
   * `colors.focusForeground`), `"ring"` draws the focus ring outside it. Default: the theme's
   * `focus.buttons`. The dots always show the ring.
   */
  focusStyle?: "fill" | "ring";
}

const CLEAR: Color = "#00000000";
// ASCII, so any font has them.
const GLYPHS: Record<PaginationControl, string> = { first: "|<", previous: "<", next: ">", last: ">|" };

/**
 * A styled pagination: round buttons in the type scale, the current page filled with `primary`,
 * the focused button in the theme's focus fill (ringed with `focusStyle="ring"`, and always as dots). The controls are arrows, announced with their words.
 */
export function Pagination(props: PaginationProps) {
  const theme = useTheme();
  const c = theme.colors;
  const measure = useMeasureText();
  const text = () => theme.typography[props.size ?? "md"];
  const side = () => text().lineHeight + 2 * theme.spacing.xs;
  const dots = () => props.variant === "dots";
  // A dot shows focus with the ring: a fill would read as the current page.
  const fills = () => !dots() && focusFills(theme, props.focusStyle);
  const motion = () => ({ duration: theme.motion.duration, easing: theme.motion.easing });
  // A row centers what it holds only with a width of its own: at least a square, wider for a long number.
  const buttonWidth = (s: PaginationButtonState) => {
    if (dots()) return side() * 0.9 + 2 * theme.spacing.xs;
    if (!s.page) return side();
    const number = measure(String(s.page), { fontFamily: theme.typography.fontFamily, fontSize: text().fontSize });
    return Math.max(side(), Math.ceil(number) + 2 * theme.spacing.sm);
  };
  const buttonStyle = (s: PaginationButtonState): BoxStyleSheet => ({
    direction: "row",
    justify: "center",
    align: "center",
    width: buttonWidth(s),
    height: dots() ? side() * 0.75 : side(),
    color: s.current && !dots() ? c.primary : CLEAR,
    radius: theme.radius.full,
    scale: 1,
    alpha: 1,
    border: noRing(theme),
    $focus: fills()
      ? { scale: theme.focus.scale, color: focusFill(theme).fill }
      : { scale: theme.focus.scale, border: focusRing(theme), color: s.current && !dots() ? c.primary : c.surface },
    $disabled: { alpha: s.page === 0 && !s.control ? 1 : 0.4 },
  });
  // The color is read where the Text draws it: focus and a theme that changes recolor the text, never make it again.
  const label = (content: string, color: () => Color) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={text().fontSize} lineHeight={text().lineHeight} color={color()}>
      {content}
    </Text>
  );
  const rest = omit(props, "variant", "size", "focusStyle");
  return (
    <BasePagination
      gap={dots() ? 0 : theme.spacing.xs}
      align="center"
      {...rest}
      pages={props.variant !== "compact"}
      siblings={dots() ? props.total : props.siblings}
      previousNext={dots() ? (props.previousNext ?? false) : props.previousNext}
      buttonStyle={buttonStyle}
      buttonTransition={{ scale: motion(), color: motion() }}
      renderPage={
        props.renderPage ??
        ((page, s) =>
          dots() ? (
            <Box
              width={s().current ? side() * 0.9 : side() * 0.3}
              height={side() * 0.3}
              radius={theme.radius.full}
              color={s().current ? c.primary : c.mutedForeground}
              transition={{ width: motion(), color: motion() }}
            />
          ) : (
            label(String(page), () => (s().focused && fills() ? focusFill(theme).ink : s().current ? c.primaryForeground : c.foreground))
          ))
      }
      renderControl={props.renderControl ?? ((control, s) => label(GLYPHS[control], () => (s().focused && fills() ? focusFill(theme).ink : c.foreground)))}
      renderEllipsis={props.renderEllipsis ?? (() => label("…", () => c.mutedForeground))}
      renderStatus={
        props.renderStatus ??
        ((page, total) => (
          <Box direction="row" padding={[0, theme.spacing.sm]}>{label(`${page} / ${total}`, () => c.mutedForeground)}</Box>
        ))
      }
    />
  );
}
