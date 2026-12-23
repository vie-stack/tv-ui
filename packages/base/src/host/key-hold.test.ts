import { describe, expect, it } from "vitest";
import { HELD_GAP, RELEASE_GAP, keyHeld, keyHoldEvent } from "./key-hold";

// A new event each time, as a browser gives.
const down = (time: number, extra: object = {}) => keyHoldEvent({ type: "keydown", key: "ArrowLeft", keyCode: 37, ...extra }, time);
const up = (time: number) => keyHoldEvent({ type: "keyup", key: "ArrowLeft", keyCode: 37 }, time);

describe("keyHeld", () => {
  it("is a repeat by its flag", () => {
    up(0);
    down(1000);
    expect(keyHeld()).toBe(false);
    down(1500, { repeat: true });
    expect(keyHeld()).toBe(true);
    up(1600);
    expect(keyHeld()).toBe(false);
  });

  it("is a repeat by its timing on a remote that sets no flag", () => {
    up(2000);
    down(3000);
    expect(keyHeld()).toBe(false);
    // Keydowns with no keyup between, close together.
    down(3000 + HELD_GAP - 50);
    expect(keyHeld()).toBe(true);
    // One that sends a keyup before each repeat.
    up(3300);
    down(3300 + RELEASE_GAP - 20);
    expect(keyHeld()).toBe(true);
    // A finger lets go and presses again more slowly: a new press.
    up(4000);
    down(4000 + 150);
    expect(keyHeld()).toBe(false);
    // Another key is a new press.
    keyHoldEvent({ type: "keydown", key: "ArrowUp", keyCode: 38 }, 4200);
    expect(keyHeld()).toBe(false);
  });

  it("leaves out a key the page made itself, and an event heard twice", () => {
    up(5000);
    down(6000);
    down(6010, { repeat: true, isTrusted: false });
    expect(keyHeld()).toBe(false);
    const e = { type: "keydown", key: "ArrowLeft", keyCode: 37 };
    keyHoldEvent(e, 7000);
    keyHoldEvent(e, 7000);
    expect(keyHeld()).toBe(false);
  });
});
