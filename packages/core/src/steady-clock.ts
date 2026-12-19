// The time of an endless move at a constant speed (a marquee), for a screen that shows 50 pictures a
// second under a browser that counts 60: its frames' times go 16.7, 16.7, 16.7, 16.7, 33.3 ms, while
// each picture stays on the screen for 20 ms. A move placed by those times steps 1, 1, 1, 1, 2 pixels,
// a shake ten times a second. Plain numbers: the adapter's frames give the times.

/** One tick of the browser's count, and one picture of the screen, in milliseconds. */
const TICK = 1000 / 60;
const PICTURE = 20;
/** The frames looked at: the pattern of five, three times over. */
const SEEN = 15;
/** How much of its distance to the frames' own times the clock makes up in a frame, and at most, in milliseconds: steps at most 4% longer or shorter. */
const PULL = 0.03;
const MOST = 0.8;
/** Even frames after which the screen is known for one of 50 pictures a second. */
const KNOWN = 75;

/**
 * A clock that is given each frame's time, in milliseconds, and returns the time to draw that frame
 * for. That is the frame's own time, which is right on every screen that shows its frames when they
 * say (60, 50 or 30 a second, some of them dropped). Once the frames keep to the pattern of a 50 Hz
 * screen counted at 60 Hz, three times over, it goes on by 20 ms a frame instead, through frames told
 * late and pictures lost, and makes up what it is off by little by little. A screen it has known for
 * 1.5 s it takes up again at the first long frame: such a screen counts 60 while nothing moves. It never
 * goes back. Asked twice for the same frame, it gives the same time.
 */
export function createSteadyClock(): (time: number) => number {
  // The last frames' gaps, and how far each was told from where the even clock put it: the newest first.
  const gaps: number[] = [];
  const off: number[] = [];
  let last = -Infinity;
  let out = 0;
  // Even frames so far; -1 while it keeps to the frames' own times.
  let even = -1;
  // How often it may still take up the even time at once (0: the screen is not known).
  let known = 0;
  /** How many of the last twelve gaps differ from the one five before them: none in the pattern, four after one late frame. */
  const unlike = () => {
    let count = 0;
    for (let i = 0; i < 12; i++) if (Math.abs(gaps[i]! - gaps[i + 5]!) > 6) count++;
    return count;
  };
  return (time) => {
    if (time === last) return out;
    const gap = time - last;
    last = time;
    gaps.unshift(gap);
    if (gaps.length > 17) gaps.pop();

    // A long frame after short ones: the pattern, on a screen known to have it.
    const again = known > 0 && even < 0 && gap > 1.7 * TICK && gap < 2.5 * TICK && gaps[1]! < 1.3 * TICK;
    if (again) {
      even = 0;
      off.length = 0;
    }
    if (even >= 0) {
      even++;
      out += PICTURE;
      // A stall, or a page that was hidden: on by the pictures that went by.
      if (gap > 3.5 * PICTURE) out += Math.max(0, Math.round((time - out) / PICTURE)) * PICTURE;
      off.unshift(time - out);
      if (off.length > 5) off.pop();
      // Over one round of the pattern, whose own ups and downs then cancel out.
      const behind = off.length < 5 ? 0 : off.reduce((a, b) => a + b) / 5;
      out += Math.max(-MOST, Math.min(MOST, behind * PULL));
      if (even === KNOWN) known = 3;
      // The frames come at 60 a second again, or far slower than 50, or in no pattern.
      if (behind > -12 && (known ? behind < 80 : behind < 25 && (gaps.length < 17 || unlike() < 5))) return out;
      if (known && even < 30) known--;
      even = -1;
      return out;
    }
    // Its own time, from wherever the even clock left it: 2 ms a frame nearer, so no step jumps.
    const apart = gap < 100 ? out + gap - time : 0;
    out = Math.max(out, Math.abs(apart) <= 2 ? time : time + apart - Math.sign(apart) * 2);
    // It starts in the middle of the pattern, two frames after the long one, where the frame's own
    // time is the average: nothing jumps.
    if (out === time && gaps.length >= SEEN && gaps.every((g, i) => i >= SEEN || Math.abs(g - (i % 5 === 2 ? 2 : 1) * TICK) < 5)) {
      even = 0;
      off.length = 0;
    }
    return out;
  };
}
