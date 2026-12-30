// Cards a windowed rail (or rows of cards a windowed grid) reuses as its window moves. A key that brings a card into view used to make
// it (a focusable, its artwork, its texts, a marquee) and drop the one that left: on a slow TV that
// was most of a key's work. Here each card made once stays made, in the place (the box) it was made
// for, until a place that comes into the window needs one: then the card farthest from the window is
// given that place's item and moved there, so a held key moves and rebinds cards instead of making
// them. Its nodes never leave the stage tree (a renderer may free a node taken out of it), and the
// rail holds no more cards than the most its window ever needed.
import { createEffect, createMemo, createRoot, createSignal, getOwner, onCleanup, runWithOwner, untrack, type Accessor, type Element } from "solid-js";
import type { RowWindow } from "@tv-ui/base";

/** A place of the window: one box of the row, with the item it holds. */
export interface RecycleSlot {
  /** The place's index in the row. Reactive. */
  index: Accessor<number>;
}

/** What a place shows: whether it holds a card, and the card's node. */
export interface Recycled {
  /** Whether a card is in this place (its stand-in shows otherwise). Reactive. */
  made: Accessor<boolean>;
  /** The card in this place, or nothing. Reactive: put it in the place's box. */
  node: Accessor<Element | undefined>;
}

interface Entry {
  node: Element;
  dispose: () => void;
}

/** Cards made in a while, the most the window needed, kept on top of it for focus given to far places. */
const SPARE = 2;

/**
 * Reuses the cards of a windowed row. `make(slot, autofocus)` makes a card for whatever place `slot()`
 * gives (it changes when the card moves): read the item and index through it. A card made for a place
 * that takes the focus (`window.enter`, focus given to a far card) is a new one, made with `autofocus`.
 * Call `slot` once per place, during its setup. With `reserve`, that many cards are held once the focus
 * rests (in the places after the window, else before it), so a held key finds them made.
 */
export function useRecycler<S extends RecycleSlot>(window: RowWindow, make: (slot: Accessor<S>, autofocus: boolean) => Element, reserve?: () => number): { slot(place: S): Recycled } {
  const owner = getOwner();
  const [places, setPlaces] = createSignal<ReadonlySet<S>>(new Set(), { ownedWrite: true });
  let ids = 0;
  // The most places the window needed at once.
  let most = 0;
  // The cards `reserve` asked for.
  let held = 0;
  // Which card (by id) each place holds. A place that leaves the window keeps its card until another
  // place needs one; the farthest from the window gives it up first.
  const assigned = createMemo<Map<S, number>>((prev) => {
    const all = places();
    const near = new Set<S>();
    let lo = Infinity;
    let hi = -Infinity;
    for (const place of all) {
      const r = place.index();
      if (!window.near(r)) continue;
      near.add(place);
      lo = Math.min(lo, r);
      hi = Math.max(hi, r);
    }
    const next = new Map<S, number>();
    for (const [place, id] of prev ?? []) if (all.has(place)) next.set(place, id);
    const away = (place: S) => {
      const r = place.index();
      return r < lo ? lo - r : r - hi;
    };
    // The places after the window come first, the nearest first; then those before it.
    const after = (place: S) => (place.index() > hi ? away(place) : all.size + away(place));
    const free = [...next.keys()].filter((place) => !near.has(place)).sort((a, b) => away(b) - away(a));
    for (const place of near) {
      if (next.has(place)) continue;
      const from = window.wants(place.index()) ? undefined : free.shift();
      const id = from ? next.get(from)! : ids++;
      if (from) next.delete(from);
      next.set(place, id);
    }
    if (reserve && near.size && window.resting()) {
      const spare = [...all].filter((place) => !next.has(place)).sort((a, b) => after(a) - after(b));
      const n = reserve();
      while (next.size < n && spare.length) next.set(spare.shift()!, ids++);
      held = Math.max(held, n);
    }
    most = Math.max(most, near.size);
    while (next.size > Math.max(most + SPARE, held) && free.length) next.delete(free.shift()!);
    return next;
  });
  // The place each card is in.
  const placeOf = createMemo(() => {
    const out = new Map<number, S>();
    for (const [place, id] of assigned()) out.set(id, place);
    return out;
  });
  const entries = new Map<number, Entry>();
  const entry = (id: number, first: S): Entry => {
    let e = entries.get(id);
    if (e) return e;
    e = runWithOwner(owner, () =>
      createRoot((dispose) => {
        // The card's place; the last one while it is being let go.
        const slot = createMemo<S>((prev) => placeOf().get(id) ?? prev ?? first);
        return { node: untrack(() => make(slot, window.takesFocus(first.index()))), dispose };
      }),
    );
    entries.set(id, e);
    return e;
  };
  // Cards no place holds any more (their place was removed, or they were let go) are disposed.
  createEffect(assigned, (map) => {
    const kept = new Set(map.values());
    for (const [id, e] of entries) {
      if (kept.has(id)) continue;
      entries.delete(id);
      e.dispose();
    }
  });
  onCleanup(() => {
    for (const e of entries.values()) e.dispose();
    entries.clear();
  });
  return {
    slot(place) {
      setPlaces((all) => new Set(all).add(place));
      onCleanup(() =>
        setPlaces((all) => {
          const next = new Set(all);
          next.delete(place);
          return next;
        }),
      );
      // A memo: a key changes the cards of a few places, and only those places' stand-ins and boxes
      // hear it, not every place of a long rail.
      const id = createMemo(() => assigned().get(place));
      return {
        made: () => id() !== undefined,
        node: () => {
          const at = id();
          return at === undefined ? undefined : entry(at, place).node;
        },
      };
    },
  };
}
