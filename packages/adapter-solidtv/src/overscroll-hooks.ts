// What the overscroll extension (./overscroll) gives drag-scroll and the wheel (./scroll), in a module
// of its own so neither pulls it in: an app without it carries one small object.
import type { ElementNode } from "@solidtv/solid";
import type { Orientation, OverscrollBounce, OverscrollDrag } from "@tv-ui/core";

/**
 * Set by overscroll while the pointer is on: a drag's part in bouncing a list past its ends (`drag`,
 * undefined when the list does not bounce for that pointer; `touch` for a finger or a pen), and the
 * wheel's (`wheel`, see core's `Overscroll.wheel`).
 */
export const overscrollHooks: {
  drag?: (d: OverscrollDrag<ElementNode>, touch: boolean) => OverscrollBounce | undefined;
  wheel?: (list: ElementNode, o: Orientation, delta: number, notch: boolean, atEnd: boolean) => boolean;
} = {};
