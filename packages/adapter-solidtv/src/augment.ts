// Declaration merging: with this adapter in the program, every kit box and text also accepts
// @solidtv/solid's own node props (shaders, effects, flex options the kit does not share, key
// handlers…), which this adapter passes straight through. They are not portable: another adapter
// ignores them, or its types reject them.
import type { ElementNode, NodeProps, TextProps as SolidTextProps } from "@solidtv/solid";
import type { BoxStyle, OmitProps } from "@tv-ui/base";

type KitBoxKeys = keyof BoxStyle | "style" | "states" | "transition" | "ref" | "children" | "onLayout";
type KitTextKeys = "x" | "y" | "width" | "maxLines" | "truncate" | "fontFamily" | "fontWeight" | "fontSize" | "lineHeight" | "color" | "alpha" | "ref" | "children";

declare module "@tv-ui/base" {
  /** A `ref` on a kit component hands over the @solidtv/solid ElementNode. */
  interface HostNodeType {
    node: ElementNode;
  }
  interface BoxPropsExtra extends OmitProps<NodeProps, KitBoxKeys> {}
  interface TextPropsExtra extends OmitProps<SolidTextProps, KitTextKeys> {}
}
