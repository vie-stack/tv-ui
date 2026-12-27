import { omit, onSettled } from "solid-js";
import type { Color } from "@tv-ui/core";
import { Box, HostBackdrop, useHasBackdrop, type BackdropFallback, type BoxProps, type OmitProps } from "../host";

export interface BackdropProps extends OmitProps<BoxProps, "children"> {
  /** The blur, in stage pixels: the Gaussian's standard deviation, as CSS `blur()` takes. Default 28. */
  blur?: number;
  /** Mixed over the blur; its alpha is how much (`withAlpha(surface, 0.65)`). Default transparent. */
  tint?: Color;
  /** Draws the blur (true, the default) or the box's `color`: turn it off where it costs too much (a TV). */
  enabled?: boolean;
  /**
   * Called with whether the blur is drawn, once it is known and each time it changes; `fallback` says
   * why it is not, when the adapter fell back for good (`"unsupported"`, `"slow"`). Without the
   * adapter's `backdrop` extension: `false` and `"unsupported"`, once.
   */
  onActive?: (active: boolean, fallback: BackdropFallback | null) => void;
}

/**
 * A box drawn as a blurred copy of what is drawn behind it, with `tint` mixed over it: a frosted panel
 * over the page. Put it behind the panel's content (a sibling drawn before it). Its `color` is what it
 * draws where the blur is not: turned off, a GPU that cannot draw into a texture or takes too long to,
 * an adapter without the `backdrop` extension. The blur is drawn again only when what is behind it
 * changes, or the box moves or changes size; what is drawn over it costs nothing.
 */
export function Backdrop(props: BackdropProps) {
  if (useHasBackdrop())
    return (
      <HostBackdrop
        {...props}
        blur={props.blur ?? 28}
        tint={props.tint ?? "#00000000"}
        width={props.width ?? props.style?.width}
        height={props.height ?? props.style?.height}
        radius={props.radius ?? props.style?.radius}
      />
    );
  onSettled(() => void props.onActive?.(false, "unsupported"));
  return <Box {...omit(props, "blur", "tint", "enabled", "onActive")} />;
}
