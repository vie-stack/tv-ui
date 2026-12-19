// Opt-in: a card title that moves sideways while the card is focused or hovered, so a title cut
// with an ellipsis can be read in full. Its own module, so an app whose titles stay cut (the
// default) pays nothing for it.
import { Marquee, createMarqueeTrigger, type MarqueeOptions } from "@tv-ui/component";
import type { TitleMarquee } from "../Card";

/**
 * A {@link TitleMarquee} for `Card`, `ContentRail` and `CardGrid`: while a card is focused (with its
 * focus look showing) or hovered by the pointer, a title too long for the card rests for `delay`,
 * scrolls at `speed` pixels per second, rests for `pause` and goes round again (a copy follows `gap`
 * pixels behind; `loop: "reset"` shows the start again instead). A title that fits never moves; when
 * the card loses the focus and the pointer, its title is back at its start, cut with an ellipsis.
 * Under reduced motion titles never move.
 *
 * ```tsx
 * <ContentRail items={movies} variant="landscape" titleMarquee={titleMarquee()} />
 * ```
 */
export function titleMarquee(options: MarqueeOptions = {}): TitleMarquee {
  return (card) => {
    const trigger = createMarqueeTrigger(card);
    return {
      focusable: trigger.focusable,
      // The card's title type: the theme's `sm`, in the color the card gives (the foreground, its link color while hovered).
      Title: (props) => (
        <Marquee {...options} size="sm" width={props.width} color={props.color} active={trigger.active()}>
          {props.children}
        </Marquee>
      ),
    };
  };
}

export type { MarqueeOptions };
