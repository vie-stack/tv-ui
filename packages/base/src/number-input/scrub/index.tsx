// Opt-in pointer drag-to-scrub for NumberInput: `import { numberScrub } from "@tv-ui/base/number-input/scrub"`.
// Dragging horizontally on the label handle or on a non-editing field scrubs the numeric value
// continuously with an `ew-resize` cursor (Shift for fine control, Alt for coarse steps).
import { onCleanup, type Element } from "solid-js";
import { scrubNumber, type ScrubDeltaOptions } from "@tv-ui/core/number-scrub";
import { Focusable, useCursor, type HostKeyEvent, type HostPointerEvent, type HostPointerUpEvent } from "../../host";
import type { TextFieldExtension } from "../../input/createTextField";
import type { NumberScrubContext, NumberScrubFeature } from "../NumberInput";

/** Options for {@link numberScrub}. */
export interface NumberScrubOptions extends ScrubDeltaOptions {
  /** CSS cursor shown over the scrub target and while dragging. Default `"ew-resize"`. */
  cursor?: string;
  /** Horizontal stage pixels a press on the field must move before scrubbing instead of clicking to edit. Default `4`. */
  threshold?: number;
}

/**
 * Creates a {@link NumberScrubFeature} for `NumberInput`'s `scrub` prop:
 * `<NumberInput label="Opacity" scrub={numberScrub()} />`.
 */
export function numberScrub(options: NumberScrubOptions = {}): NumberScrubFeature {
  const cursor = options.cursor ?? "ew-resize";
  const threshold = options.threshold ?? 4;
  const sensitivity = Math.max(0.5, options.sensitivity ?? 4);

  return {
    handle(ctx: NumberScrubContext, content: Element): Element {
      const holdCursor = useCursor();
      let startX = 0;
      let startValue = 0;
      let lastShift = false;
      let lastAlt = false;
      let dragging = false;

      onCleanup(() => {
        if (dragging) holdCursor(undefined);
      });

      return (
        <Focusable
          // The mouse's alone: the field's own arrows step its value.
          skipFocus
          direction="row"
          align="center"
          cursor={ctx.disabled() || ctx.readOnly() ? undefined : cursor}
          disabled={ctx.disabled()}
          label={ctx.label?.() ? `Scrub ${ctx.label()}` : "Scrub value"}
          onKeyDown={(e: HostKeyEvent) => {
            if (ctx.disabled() || ctx.readOnly()) return false;
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false;
            const current = ctx.value() ?? ctx.range().min ?? 0;
            const dir = e.key === "ArrowRight" ? 1 : -1;
            const next = scrubNumber(current, dir * sensitivity, ctx.range(), { shift: e.shift, alt: e.alt }, options);
            ctx.setValue(next);
            return true;
          }}
          onPointerDown={(e: HostPointerEvent) => {
            if (ctx.disabled() || ctx.readOnly()) return false;
            startX = e.x;
            startValue = ctx.value() ?? ctx.range().min ?? 0;
            lastShift = !!e.shift;
            lastAlt = !!e.alt;
            dragging = true;
            holdCursor(cursor);
            return true;
          }}
          onPointerMove={(e: HostPointerEvent) => {
            if (!dragging) return false;
            const shift = !!e.shift;
            const alt = !!e.alt;
            // Re-anchor when Shift or Alt toggles mid-drag so the value never jumps backward/forward.
            if (shift !== lastShift || alt !== lastAlt) {
              startX = e.x;
              startValue = ctx.value() ?? startValue;
              lastShift = shift;
              lastAlt = alt;
            }
            const next = scrubNumber(startValue, e.x - startX, ctx.range(), { shift, alt }, options);
            ctx.setValue(next);
            return true;
          }}
          onPointerUp={(_e: HostPointerUpEvent) => {
            if (!dragging) return;
            dragging = false;
            holdCursor(undefined);
          }}
        >
          {content}
        </Focusable>
      );
    },

    extension(ctx: NumberScrubContext): TextFieldExtension {
      return (field) => {
        const holdCursor = useCursor();
        const ownDown = field.onPointerDown;
        const ownMove = field.onPointerMove;
        const ownUp = field.onPointerUp;
        let pending: {
          downEvent: HostPointerEvent;
          startX: number;
          startValue: number;
          lastShift: boolean;
          lastAlt: boolean;
          scrubbing: boolean;
        } | null = null;

        onCleanup(() => {
          if (pending?.scrubbing) holdCursor(undefined);
        });

        // Reactive cursor: `ew-resize` while idle, `text` while editing or read-only, none when disabled.
        Object.defineProperty(field.focusable, "cursor", {
          enumerable: true,
          configurable: true,
          get: () => (ctx.disabled() ? undefined : field.editing() || ctx.readOnly() ? "text" : cursor),
        });

        field.onPointerDown = (e: HostPointerEvent) => {
          if (field.editing() || ctx.disabled() || ctx.readOnly() || e.pointerType === "touch") {
            return ownDown(e);
          }
          pending = {
            downEvent: e,
            startX: e.x,
            startValue: ctx.value() ?? ctx.range().min ?? 0,
            lastShift: !!e.shift,
            lastAlt: !!e.alt,
            scrubbing: false,
          };
          return true;
        };

        field.onPointerMove = (e: HostPointerEvent) => {
          if (!pending) return ownMove(e);
          const shift = !!e.shift;
          const alt = !!e.alt;
          if (!pending.scrubbing) {
            if (Math.abs(e.x - pending.startX) < threshold) return true;
            pending.scrubbing = true;
            pending.lastShift = shift;
            pending.lastAlt = alt;
            holdCursor(cursor);
          } else if (shift !== pending.lastShift || alt !== pending.lastAlt) {
            pending.startX = e.x;
            pending.startValue = ctx.value() ?? pending.startValue;
            pending.lastShift = shift;
            pending.lastAlt = alt;
          }
          const next = scrubNumber(pending.startValue, e.x - pending.startX, ctx.range(), { shift, alt }, options);
          ctx.setValue(next);
          return true;
        };

        field.onPointerUp = (e: HostPointerUpEvent) => {
          if (!pending) return ownUp(e);
          const p = pending;
          pending = null;
          if (p.scrubbing) {
            holdCursor(undefined);
            return;
          }
          if (!e.canceled) {
            ownDown(p.downEvent);
            ownUp(e);
          }
        };
      };
    },
  };
}
