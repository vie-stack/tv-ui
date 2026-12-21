// What the pull to refresh extension (./pull-to-refresh) tells overscroll (./overscroll), in a module of
// its own so neither pulls the other in: an app without them carries one small object.

/**
 * Set by pull to refresh while the pointer is on: follows a move (a `mousemove` or a `touchmove`, the
 * same event again does nothing more) and says whether a pull has it. Overscroll asks it first, so a
 * pull takes the top of a page whichever of the two hears the event first.
 */
export const pullHooks: { take?: (e: MouseEvent | TouchEvent) => boolean } = {};
