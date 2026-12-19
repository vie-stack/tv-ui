import { afterEach, describe, expect, test, vi } from "vitest";
import { PHONE_UPLOAD_BYTES, touchRendererOptions } from "./touch-renderer";

describe("touchRendererOptions", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("a TV or a desktop keeps the renderer's defaults", () => {
    expect(touchRendererOptions(false)).toBeUndefined();
  });

  test("a phone uploads 512 KB of pictures a frame, a larger one in bands", () => {
    expect(PHONE_UPLOAD_BYTES).toBe(512 * 1024);
    expect(touchRendererOptions(true)).toEqual({ uploadByteBudget: PHONE_UPLOAD_BYTES, textInMemory: false });
  });

  test("a phone's WebKit draws text lines in memory", () => {
    vi.stubGlobal("GestureEvent", function GestureEvent() {});
    expect(touchRendererOptions(true)).toEqual({ uploadByteBudget: PHONE_UPLOAD_BYTES, textInMemory: true });
  });
});
