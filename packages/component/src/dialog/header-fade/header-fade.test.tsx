import { describe, expect, it } from "vitest";
import { fadeCover } from ".";

describe("fadeCover", () => {
  it("covers all at the edge, nothing at the end, and is flat at both", () => {
    expect([fadeCover(0), fadeCover(0.5), fadeCover(1)]).toEqual([1, 0.5, 0]);
    expect(1 - fadeCover(0.05)).toBeLessThan(0.002);
    expect(fadeCover(0.95)).toBeLessThan(0.002);
    for (let t = 0; t < 1; t += 0.05) expect(fadeCover(t + 0.05)).toBeLessThan(fadeCover(t));
  });
});
