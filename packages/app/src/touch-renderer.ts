// What @js-stack/renderer is given on a phone or a tablet by `startVieStack`, apart from the start so it
// is tested without the renderer's adapter.
import type { RendererOptions } from "@js-stack/renderer";
import { globalScope } from "@tv-ui/core";
import { isTouch } from "./stage";

/**
 * Bytes of pictures a phone or a tablet uploads in a frame (`uploadByteBudget`), a larger picture cut
 * across into bands that go up one a frame: a phone's browser copies each upload on its way to the GPU,
 * in the frame, so a whole card's picture (1.4 MB at its drawn size) made that frame late, the first
 * time a row was scrolled. 512 KB: a landscape card in 3 frames.
 */
export const PHONE_UPLOAD_BYTES = 512 * 1024;

/**
 * The renderer's options on a phone or a tablet: {@link PHONE_UPLOAD_BYTES}, and in WebKit (`GestureEvent`,
 * which only it has) text lines drawn in memory, since it reads a line drawn on the GPU back on the main
 * thread (about 4 ms a line on a phone, 0.1 ms in memory). Nothing on a TV or a desktop.
 */
export function touchRendererOptions(touch = isTouch()): Partial<RendererOptions> | undefined {
  return touch ? { uploadByteBudget: PHONE_UPLOAD_BYTES, textInMemory: "GestureEvent" in globalScope } : undefined;
}
