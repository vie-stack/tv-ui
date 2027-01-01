import { focusFill, fieldFocus, fieldPadding, borderWidth } from "@tv-ui/core";
import { omit, type Element } from "solid-js";
import type { ThemeTokens } from "@tv-ui/core";
import { Box, Focusable, Select as BaseSelect, Text, useMeasureText, type Color, type OmitProps, type SelectLabelPress, type SelectLook, type SelectProps as BaseSelectProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { SelectEntry, SelectGroup, SelectItem, SelectItemState, SelectLabelPress, SelectLook, SelectOption, SelectSearch, SelectSearchProps } from "@tv-ui/base";
export { Chevron } from "@tv-ui/base";

export type SelectSize = "sm" | "md" | "lg";

export interface SelectProps<V = string> extends OmitProps<BaseSelectProps<V>, "style"> {
  /** Text above the field, also announced. */
  label?: string;
  /** Help text below the field. */
  description?: string;
  /** Marks the value invalid: a red frame, and the message (when it is a string) below in place of `description`. */
  error?: string | boolean;
  /** Field height and type size from the theme's scale. Default `"md"`. */
  size?: SelectSize;
}

/** The menu's look in `theme` at `size`: a surface card with the theme's border, the focused option in the theme's focus fill. */
export function selectLook(theme: ThemeTokens, size: SelectSize = "md"): SelectLook {
  const c = theme.colors;
  const type = theme.typography[size];
  return {
    fontFamily: theme.typography.fontFamily,
    fontSize: type.fontSize,
    textColor: c.foreground,
    mutedColor: c.mutedForeground,
    menuColor: c.surface,
    focusColor: focusFill(theme).fill,
    focusTextColor: focusFill(theme).ink,
    checkColor: c.ring,
    border: { width: borderWidth(theme), color: c.border },
    radius: theme.radius.md,
    padding: theme.spacing.xs,
    itemHeight: type.lineHeight + theme.spacing.sm,
    itemPadding: theme.spacing.sm,
    offset: theme.spacing.xs,
  };
}

/**
 * A styled select: a framed field with a label above and help or an error below, opening a menu
 * of options in the theme's look. The frame shows the focus ring while it has focus. A click or a tap
 * on the label opens or closes the menu, as one on the field does; the remote never stops on it.
 */
export function Select<V = string>(props: SelectProps<V>): Element {
  const theme = useTheme();
  const c = theme.colors;
  const size = () => props.size ?? "md";
  const type = () => theme.typography[size()];
  const small = () => theme.typography.sm;
  const width = () => props.width ?? 480;
  const invalid = () => !!props.error;
  const message = () => (typeof props.error === "string" ? props.error : props.description);
  // The color is read where the Text draws it: a theme that changes recolors the text, never makes it again.
  const text = (content: string, color: () => Color) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={small().fontSize} lineHeight={small().lineHeight} color={color()}>
      {content}
    </Text>
  );
  const rest = omit(props, "description", "error", "size", "look", "width", "x", "y", "labelPress");
  const measure = useMeasureText();
  // The label's press area: what its text needs, at most the field's width. Its text is laid out at the
  // field's width, so it is cut only where the field ends: a measure a little under what the screen
  // draws (a phone's browser may draw the same font a touch wider) never cuts a label that fits.
  const labelWidth = () => Math.min(width(), Math.ceil(measure(props.label ?? "", { fontFamily: theme.typography.fontFamily, fontSize: small().fontSize })));
  const height = () => type().lineHeight + 2 * fieldPadding(theme, type().lineHeight);
  // The label's line above the field, and the space between them.
  const above = () => small().lineHeight + theme.spacing.xs;
  let pressLabel: SelectLabelPress | undefined;
  const field = (
    <BaseSelect<V>
      {...rest}
      y={props.label ? above() : undefined}
      labelPress={(handlers) => {
        pressLabel = handlers;
        props.labelPress?.(handlers);
      }}
      width={width()}
      height={height()}
      look={{ ...selectLook(theme, size()), ...props.look }}
      style={{
        color: c.surface,
        radius: theme.radius.md,
        border: { width: borderWidth(theme), color: invalid() ? c.destructive : c.border },
        $focus: { border: fieldFocus(theme, invalid() ? c.destructive : c.ring) },
      }}
    />
  );
  return (
    <Box direction="column" gap={theme.spacing.xs} x={props.x} y={props.y} width={width()} alpha={props.disabled ? 0.4 : 1}>
      {props.label ? (
        // The label and the field in one box, the field first: focus given to the Select lands on it, and
        // the label takes the pointer's presses alone (a web page's label), the remote never stopping there.
        <Box width={width()} height={above() + height()}>
          {field}
          <Focusable
            width={labelWidth()}
            height={small().lineHeight}
            label={props.label}
            disabled={props.disabled}
            skipFocus
            onPointerDown={() => pressLabel?.onPointerDown()}
            onPress={() => pressLabel?.onPress()}
          >
            {/* A label longer than the field is cut at the field's width on one line, never drawn over what is beside it. */}
            <Text fontFamily={theme.typography.fontFamily} fontSize={small().fontSize} lineHeight={small().lineHeight} color={c.foreground} width={width()} maxLines={1}>
              {props.label}
            </Text>
          </Focusable>
        </Box>
      ) : (
        field
      )}
      {message() ? text(message()!, () => (invalid() ? c.destructive : c.mutedForeground)) : null}
    </Box>
  );
}
