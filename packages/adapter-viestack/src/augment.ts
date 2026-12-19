// Declaration merging: with this adapter in the program, a `ref` on a kit component hands over the
// @js-stack/renderer Node. The kit's props stay as they are: the renderer's own node props are not
// passed through, but `textGroup`, which a card sets.
import type { Node } from "@js-stack/renderer";

declare module "@tv-ui/base" {
  interface HostNodeType {
    node: Node;
  }
  interface BoxPropsExtra {
    /**
     * The texts inside the box show together: none is drawn until each has its lines rastered (a
     * card's title and subtitle). Read once. The renderer's `textGroup`; another adapter ignores it.
     */
    textGroup?: boolean;
  }
}
