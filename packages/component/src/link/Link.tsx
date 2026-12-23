import { REVEAL_MARGIN, focusRing, noRing, type ThemeTokens } from "@tv-ui/core";
import { createMemo, omit, type Element } from "solid-js";
import { Box, Link as BaseLink, Text, useHost, useMeasureText, withHoverLook, type BoxStyleSheet, type LinkProps as BaseLinkProps, type OmitProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export { LinkProvider, useOpenLink, type LinkHandlers, type LinkMenuContext, type LinkMenuFeature, type LinkMenuParts, type LinkOpen, type LinkProviderProps, type LinkTarget } from "@tv-ui/base";

/** The type size: `sm`, `md` (the default) or `lg`. */
export type LinkSize = "sm" | "md" | "lg";

export interface LinkProps extends OmitProps<BaseLinkProps, "children"> {
  /** The link's text. Also announced (followed by ", link") and copied by "Copy link text", unless `label` or `text` is set. */
  children: string;
  size?: LinkSize;
  /** Draws the line under the text. Default `true`. */
  underline?: boolean;
}

/**
 * How far a link's hover fill reaches past its text on its left and right, in stage pixels: `spacing.xs`.
 * The link's own box is its text's, so its text lines up with the text around it; the fill and the focus
 * ring are drawn outside it.
 */
export const linkBleed = (theme: ThemeTokens): number => theme.spacing.xs;

/**
 * How much room a link needs past its text on its left and right for its focus ring to show whole: the
 * bleed ({@link linkBleed}), the ring's offset and its width. A parent that clips (a scroll box, a card)
 * and starts at the link's text leaves this much room, or puts the link this far in.
 */
export const linkReach = (theme: ThemeTokens): number => linkBleed(theme) + (theme.focus.ringOffset ?? 3) + theme.focus.ringWidth;

/**
 * A link with the theme's look: its text in `colors.foreground` over a line, at the type size. Its box
 * is its text's, with no padding, so its text starts where the text above and below it starts. Hover
 * (the shared hover look) and a finger's press fill a box {@link linkBleed} wider on each side, and focus
 * is the theme's outer ring around that box (never a scale): both reach outward past the text and move
 * nothing.
 */
export function Link(props: LinkProps): Element {
  const theme = useTheme();
  const host = useHost();
  const measure = useMeasureText();
  const type = () => theme.typography[props.size ?? "md"];
  const line = 2;
  const textWidth = () => Math.ceil(measure(props.children, { fontFamily: theme.typography.fontFamily, fontSize: type().fontSize }));
  const height = () => type().lineHeight + line * 2;
  // The box behind the text, wider than it: the hover fill, the press fill and the focus ring are its, from
  // the link's states (`forwardStates`). Made again only when a live theme switches.
  const bleed = createMemo((): BoxStyleSheet => {
    const base: BoxStyleSheet = { radius: theme.radius.sm, border: noRing(theme), $focus: { border: focusRing(theme) } };
    const style = withHoverLook(base, theme);
    return host.pressLook ? host.pressLook(style, theme) : style;
  });
  const rest = omit(props, "children", "size", "underline", "label", "text");
  return (
    <BaseLink
      width={textWidth()}
      height={height()}
      style={{
        // Base values for every key a state sets: leaving a state restores them from here. The link's own
        // box shows no hover, press or ring: the box behind its text does.
        scale: 1,
        alpha: 1,
        $hover: {},
        $active: {},
        $focus: { scale: theme.focus.scale },
        $disabled: { alpha: 0.4 },
      }}
      {...({ forwardStates: true } as object)}
      label={props.label ?? props.children}
      text={props.text ?? props.children}
      reach={linkReach(theme) + REVEAL_MARGIN}
      {...rest}
    >
      <Box x={-linkBleed(theme)} width={textWidth() + 2 * linkBleed(theme)} height={height()} style={bleed()} />
      <Text fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={theme.colors.foreground}>
        {props.children}
      </Text>
      {props.underline !== false ? <Box y={type().lineHeight} width={textWidth()} height={line} color={theme.colors.foreground} /> : undefined}
    </BaseLink>
  );
}
