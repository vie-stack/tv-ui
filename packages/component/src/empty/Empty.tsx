import { For, createMemo, omit, type Element } from "solid-js";
import { emptyLabel, borderWidth, type FontWeight } from "@tv-ui/core";
import { Box, Empty as BaseEmpty, Text, useMeasureText, type EmptyProps as BaseEmptyProps, type OmitProps } from "@tv-ui/base";
import { Button, type ButtonVariant } from "../button";
import { useTheme } from "../theme";

export type EmptySize = "sm" | "md" | "lg";
export type EmptyAppearance = "plain" | "outline" | "filled";

export interface EmptyAction {
  label: string;
  onPress?: () => void;
  /** Default: `primary` for the first action, `secondary` for the rest. */
  variant?: ButtonVariant;
}

export interface EmptyProps
  extends OmitProps<BaseEmptyProps, "media" | "title" | "description" | "actions" | "label" | "children" | "color" | "border" | "style"> {
  /** A character drawn in a muted circle ("?", "+", "!"), or any element. */
  icon?: string | Element;
  /** Media of your own (a poster, an avatar), without the circle. Wins over `icon`. */
  media?: Element;
  /** What is missing. */
  title?: string;
  /** Why, and what to do next. Wraps within the width. */
  description?: string;
  /** Buttons for what to do next (the first one primary), or an element of your own. */
  actions?: EmptyAction[] | Element;
  /** Anything after the actions: an input, a help line. */
  children?: Element;
  /** Type, icon and spacing from the theme's scale. Default `"md"`. */
  size?: EmptySize;
  /** `plain`: no frame. `outline`: a border. `filled`: the surface color. Default `"plain"`. */
  appearance?: EmptyAppearance;
  /** Default 960. */
  width?: number;
  /** What is spoken with `speak`. Default: the title and the description. */
  label?: string;
}

/**
 * A styled empty state: an icon in a muted circle, a title, a description in the muted color, and
 * buttons for what to do next, centered (or `align="start"`), optionally framed. It takes no focus;
 * its buttons do, and `autofocus` focuses the first.
 */
export function Empty(props: EmptyProps): Element {
  const theme = useTheme();
  const measure = useMeasureText();
  const c = theme.colors;
  const rest = omit(props, "icon", "media", "title", "description", "actions", "children", "size", "appearance", "width", "label");
  const size = () => props.size ?? "md";
  const titleType = () => theme.typography[size() === "sm" ? "md" : "lg"];
  const bodyType = () => theme.typography[size() === "lg" ? "md" : "sm"];
  const iconSize = () => (size() === "sm" ? 64 : size() === "md" ? 96 : 128);
  const framed = () => (props.appearance ?? "plain") !== "plain";
  const pad = () => (framed() ? (size() === "sm" ? theme.spacing.md : theme.spacing.xl) : 0);
  const width = () => props.width ?? 960;
  const textWidth = () => width() - 2 * pad();
  // The title in the theme's title weight, measured in it.
  const titleWeight = () => theme.typography.weight?.title;
  const font = (t: { fontSize: number }, fontWeight?: FontWeight) => ({ fontFamily: theme.typography.fontFamily, fontWeight, fontSize: t.fontSize });
  // A line that fits is drawn at its own width, so the column centers it; a longer one wraps.
  const fit = (text: string, t: { fontSize: number }, fontWeight?: FontWeight) => (measure(text, font(t, fontWeight)) > textWidth() ? textWidth() : undefined);

  // The icon sits in a box as high as the icon size, plus a little room before the title. Media of
  // your own is drawn as it is.
  const icon = () => (
    <Box direction="column" align={props.align === "start" ? "start" : "center"} width={textWidth()} height={iconSize() + theme.spacing.sm}>
      {typeof props.icon === "string" ? (
        <Box width={iconSize()} height={iconSize()} radius={theme.radius.full} color={c.muted} direction="row" justify="center" align="center">
          <Text fontFamily={theme.typography.fontFamily} fontSize={Math.round(iconSize() * 0.45)} color={c.mutedForeground}>
            {props.icon}
          </Text>
        </Box>
      ) : (
        props.icon
      )}
    </Box>
  );

  // Whether there are actions and whether they are a list, apart from the list itself: new action
  // objects (labels in another language) then keep their buttons and the focus.
  const hasActions = createMemo(() => !!props.actions);
  const isList = createMemo(() => Array.isArray(props.actions));
  const actions = () =>
    isList() ? (
      // By place: new action objects (labels in another language) keep their buttons and the focus.
      <For each={props.actions as EmptyAction[]} keyed={false}>
        {(a, i) => (
          <Button variant={a().variant ?? (i === 0 ? "primary" : "secondary")} size={size() === "lg" ? "md" : "sm"} onPress={() => a().onPress?.()}>
            {a().label}
          </Button>
        )}
      </For>
    ) : (
      props.actions
    );

  return (
    <BaseEmpty
      {...rest}
      label={props.label ?? emptyLabel(props.title, props.description)}
      width={width()}
      padding={pad()}
      gap={theme.spacing.sm}
      color={props.appearance === "filled" ? c.surface : "#00000000"}
      border={{ width: props.appearance === "outline" ? borderWidth(theme) : 0, color: c.border }}
      radius={theme.radius.lg}
      actionsGap={theme.spacing.sm}
      media={props.media ?? (props.icon === undefined ? undefined : icon())}
      title={
        props.title ? (
          <Text
            fontFamily={theme.typography.fontFamily}
            fontWeight={titleWeight()}
            fontSize={titleType().fontSize}
            lineHeight={titleType().lineHeight}
            width={fit(props.title, titleType(), titleWeight())}
            color={c.foreground}
          >
            {props.title}
          </Text>
        ) : undefined
      }
      description={
        props.description ? (
          <Text fontFamily={theme.typography.fontFamily} fontSize={bodyType().fontSize} lineHeight={bodyType().lineHeight} width={fit(props.description, bodyType())} color={c.mutedForeground}>
            {props.description}
          </Text>
        ) : undefined
      }
      actions={hasActions() ? <>{actions()}</> : undefined}
    >
      {props.children}
    </BaseEmpty>
  );
}
