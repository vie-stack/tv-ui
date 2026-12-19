import { merge } from "solid-js";
import { withAlpha } from "@tv-ui/core";
import { Backdrop as BaseBackdrop, type BackdropProps as BaseBackdropProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { BackdropFallback } from "@tv-ui/base";

export interface BackdropProps extends BaseBackdropProps {}

/**
 * A frosted box with the theme's look: `backdrop.blur` (28) and `backdrop.tint` (`surface` at 65%)
 * over what is behind it, and `surface` where the blur is not drawn. Needs the adapter's `backdrop`
 * extension for the blur.
 */
export function Backdrop(props: BackdropProps) {
  const theme = useTheme();
  // Getters in a merge made once: a theme that changes (`liveTheme`) recolors it in place.
  const merged = merge(
    {
      get color() {
        return theme.colors.surface;
      },
      get blur() {
        return theme.backdrop?.blur ?? 28;
      },
      get tint() {
        return theme.backdrop?.tint ?? withAlpha(theme.colors.surface, 0.65);
      },
    },
    props,
  );
  return <BaseBackdrop {...merged} />;
}
