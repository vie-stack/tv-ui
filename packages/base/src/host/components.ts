import { createComponent, merge, untrack, type Component, type Element } from "solid-js";
import { HOVER_FILL_TINT, hoverFill, revealReach, type ThemeTokens } from "@tv-ui/core";
import { useProvidedTheme } from "../theme/Theme";
import { useHost } from "./context";
import { isEditingText } from "./dom";
import type {
  AnnounceOptions,
  BoxStyleSheet,
  FocusOptions,
  BoxProps,
  FocusableProps,
  FocusScopeProps,
  HostNode,
  HostAdapter,
  HostAdapterExtension,
  HostClipboard,
  HostLinks,
  HostLayout,
  HostImageProps,
  HostLiveTextureProps,
  HostBackdropProps,
  ListProps,
  OverlayProps,
  PointerOptions,
  TextFont,
  TextInputHandle,
  TextInputSession,
  TextProps,
  VirtualListProps,
} from "./types";

/** A rectangle, drawn by the active adapter. See {@link BoxProps}. */
export function Box(props: BoxProps): Element {
  return createComponent(useHost().Box, props);
}

/** One run of text, drawn by the active adapter. */
export function Text(props: TextProps): Element {
  return createComponent(useHost().Text, props);
}

/** How far a component's own hover tint moves a fill toward the theme's `foreground` or `background` (`hoverTint`): a Menu's items, a Switch's track, a Checkbox's box. */
export const HOVER_TINT = HOVER_FILL_TINT;

// The theme's hover look, set by the first `usePointer`: an app without a pointer (a TV with its
// remote alone) never shows it, so it carries none of this code.
let pointerLook: ((style: BoxStyleSheet, theme: ThemeTokens) => BoxStyleSheet) | undefined;

const themeHover = (style: BoxStyleSheet, theme: ThemeTokens): BoxStyleSheet => {
  // The theme's hover look, else the default: the fill alone changes (core's `hoverFill`), no ring.
  const look = (theme.focus.hover ?? hoverFill)(style, theme);
  return look ? { ...style, ...look } : style;
};

/**
 * The theme's hover look added to a style sheet, as a {@link Focusable} gets it, for a plain box that
 * takes a focusable's states through `forwardStates` (a styled Link's fill behind its text): the
 * sheet as it is until {@link usePointer} runs, so an app without a pointer carries none of the look.
 */
export const withHoverLook = (style: BoxStyleSheet, theme: ThemeTokens): BoxStyleSheet => (pointerLook && !style.$hover ? pointerLook(style, theme) : style);

/**
 * A box that takes focus and is pressed with Enter or a pointer click. Under a theme, once
 * {@link usePointer} runs, a style sheet without a `$hover` look gets the theme's, which the pointer
 * shows on the focusable under it while it does not hold the focus: by default the background changes
 * alone (core's `hoverFill`: the fill tinted {@link HOVER_TINT} toward `foreground`, a clear one or none
 * a faint `foreground`), with no ring or border, so nothing moves or resizes and hover never looks like
 * focus. A theme's own `focus.hover` gives another look: core's `hoverOutline` draws the hover ring
 * outside the control instead (`hoverRing`), and a control with its own border drawn inside its edge (a
 * Select's frame) then turns that border `mutedForeground` at the same width, so no border thickens or
 * doubles. The focused control shows its focus look alone.
 *
 * With the adapter's `touch` extension (`HostAdapter.pressLook`), a style sheet without an `$active`
 * look gets the finger's press look too: while a finger (or a pen) presses the control, never the mouse
 * or the remote, its fill is tinted `focus.pressTint` (core's `pressStyle`: 0.24 by default, twice the
 * hover's) toward `colors.pressed`, else the foreground (the background for a light fill), a clear fill
 * becoming a faint foreground. A focused control keeps its focus fill. Nothing scales or moves. Give a
 * sheet `$active: {}` to show no press look; a theme's `pressTint: 0` turns it off everywhere.
 */
export function Focusable(props: FocusableProps): Element {
  const theme = useProvidedTheme();
  const host = useHost();
  // Whether it has a style sheet is read once.
  if (!theme || !untrack(() => props.style)) return createComponent(host.Focusable, props);
  const press = host.pressLook;
  return createComponent(
    host.Focusable,
    merge(props, {
      get style() {
        let style = props.style;
        if (style && pointerLook && !style.$hover) style = pointerLook(style, theme);
        return style && press && !style.$active ? press(style, theme, props.alpha as number | undefined) : style;
      },
      // The room the keys' scroll keeps around it, for its ring.
      get reach() {
        return props.reach ?? revealReach(theme);
      },
    }),
  );
}

/** The adapter's focus group, laid out in one line. Exported from the kit as `List`. */
export function HostList(props: ListProps): Element {
  return createComponent(useHost().List, props);
}

/** The adapter's virtualised focus group. Exported from the kit as `VirtualList`. */
export function HostVirtualList<T>(props: VirtualListProps<T>): Element {
  return createComponent(useHost().VirtualList as (p: VirtualListProps<T>) => Element, props);
}

/**
 * Speaks `message` through the platform's screen reader, when one is on. Call it during
 * setup (it reads the adapter from context) and keep the function: `const say = useAnnounce()`.
 */
export function useAnnounce(): (message: string, options?: AnnounceOptions) => void {
  const host = useHost();
  return (message, options) => host.announce(message, options);
}

/** Moves focus to a node from a `ref`. Call during setup and keep the function, like {@link useAnnounce}. */
export function useFocus(): (node: HostNode, options?: FocusOptions) => void {
  const host = useHost();
  return (node, options) => host.focus(node, options);
}

/**
 * Turns on mouse and pointer input (an LG Magic Remote, a desktop mouse, touch) for the app:
 * hovering a component gives it the `$hover` state and leaves the focus where it is, a click
 * focuses it and presses it like Enter, and the wheel moves lists like the arrow keys. Call it once, inside the app, under the adapter's focus manager.
 * It also turns on the theme's hover look on every {@link Focusable} rendered after it (by default
 * its fill tinted), so call it before the screens render. A finger's press look comes with the
 * adapter's `touch` extension. Components keep working with the remote
 * alone when it is never called, and carry none of the hover look's code.
 */
export function usePointer(options: PointerOptions = {}): void {
  pointerLook = themeHover;
  useHost().usePointer(options);
}

/**
 * Measures text as the adapter draws it: returns `(text, font) => width`, in stage pixels. Call it
 * during setup and keep the function, like {@link useAnnounce}.
 */
export function useMeasureText(): (text: string, font: TextFont) => number {
  const host = useHost();
  return (text, font) => host.measureText(text, font);
}

/**
 * Opens the platform's text entry (on-screen keyboard, input method, paste) for a field: returns
 * `(session) => handle | null`. Call it during setup and keep the function; call the function from
 * the key or click that starts editing. See {@link HostAdapter.openTextInput}.
 */
export function useTextInput(): (session: TextInputSession) => TextInputHandle | null {
  const host = useHost();
  return (session) => host.openTextInput(session);
}

/**
 * Draws its children above the whole app, at stage coordinates (see {@link OverlayProps}). Nothing
 * when the adapter has no overlay.
 */
export function Overlay(props: OverlayProps): Element {
  const host = useHost();
  return host.Overlay ? createComponent(host.Overlay, props) : null;
}

/**
 * Where a node is on the stage: returns `(node) => layout | null` (null when the adapter cannot
 * tell). Call it during setup and keep the function, like {@link useAnnounce}.
 */
export function useBounds(): (node: HostNode) => HostLayout | null {
  const host = useHost();
  return (node) => host.bounds?.(node) ?? null;
}

/**
 * A box that holds focus for a layer (see {@link FocusScopeProps}). A plain {@link Box} when the
 * adapter has no focus scope: no keys, no trap.
 */
export function FocusScope(props: FocusScopeProps): Element {
  const host = useHost();
  return createComponent((host.FocusScope ?? host.Box) as Component<FocusScopeProps>, props);
}

/** The stage's size: returns `() => { width, height }` (1920x1080 when the adapter cannot tell). Call it during setup. */
export function useViewport(): () => { width: number; height: number } {
  const host = useHost();
  return () => host.viewport?.() ?? { width: 1920, height: 1080 };
}

/** The node that has focus now: returns `() => node | null`. Call it during setup and keep the function. */
export function useActiveNode(): () => HostNode | null {
  const host = useHost();
  return () => host.activeNode?.() ?? null;
}

/**
 * Returns whether the focus look shows: `false` while the pointer is in use under an adapter that
 * hides it then (`focusVisible`), else always `true`. A component that draws a focus look from its
 * own focus state (a border, a text color, a caret) draws it only while this is `true`; focus itself
 * and what the keys do never depend on it. Call it during setup.
 */
export function useFocusVisible(): () => boolean {
  const host = useHost();
  return () => host.focusVisible?.() ?? true;
}

/**
 * Returns `(node) => boolean`: whether giving the node focus lands on something focusable, without
 * moving focus. `true` when the adapter cannot tell. Call it during setup.
 */
export function useHasFocusable(): (node: HostNode) => boolean {
  const host = useHost();
  return (node) => host.hasFocusable?.(node) ?? true;
}

/**
 * Draws an image in a box (see {@link HostImageProps}). Nothing when the adapter has no images: check
 * with {@link useHasImages} to draw a fallback instead.
 */
export function HostImage(props: HostImageProps): Element {
  const host = useHost();
  return host.Image ? createComponent(host.Image, props) : null;
}

/** Whether the adapter draws images. Call it during setup. */
export function useHasImages(): boolean {
  return !!useHost().Image;
}

/**
 * Draws a {@link LiveSource}'s pixels in a box (see {@link HostLiveTextureProps}). Nothing when the
 * adapter has no live textures: check with {@link useHasLiveTexture}.
 */
export function HostLiveTexture(props: HostLiveTextureProps): Element {
  const host = useHost();
  return host.LiveTexture ? createComponent(host.LiveTexture, props) : null;
}

/**
 * Draws a box as a blur of what is behind it (see {@link HostBackdropProps}). Nothing when the adapter
 * has no backdrops: check with {@link useHasBackdrop}.
 */
export function HostBackdrop(props: HostBackdropProps): Element {
  const host = useHost();
  return host.Backdrop ? createComponent(host.Backdrop, props) : null;
}

/** Whether the adapter draws backdrops (its `backdrop` extension). Call it during setup. */
export function useHasBackdrop(): boolean {
  return !!useHost().Backdrop;
}

/** Whether the adapter draws live textures (its `liveTexture` extension). Call it during setup. */
export function useHasLiveTexture(): boolean {
  return !!useHost().LiveTexture;
}

/** The adapter's clipboard, or `null` when it has none. Call it during setup. */
export function useClipboard(): HostClipboard | null {
  return useHost().clipboard ?? null;
}

/** The adapter's links (the `links` extension's), or `null` when it has none. Call it during setup. */
export function useLinks(): HostLinks | null {
  return useHost().links ?? null;
}

/**
 * Holds a CSS cursor on the app's canvas over hover's cursor (e.g. `"ew-resize"` while dragging),
 * or releases it when called with `undefined`. Call it during setup and keep the function.
 */
export function useCursor(): (cursor?: string) => void {
  const host = useHost();
  return (cursor) => host.setCursor?.(cursor);
}

/**
 * Returns `() => boolean`: whether a platform text input (or DOM text field) is actively being
 * edited, so global shortcuts can avoid hijacking typing. Call it during setup.
 */
export function useIsEditingText(): () => boolean {
  const host = useHost();
  return () => (host.isEditingText ? host.isEditingText() : isEditingText());
}

/** `adapter` with `extensions` added, in order: `extendAdapter(solidtv, overlay, clipboard)`. */
export function extendAdapter(adapter: HostAdapter, ...extensions: HostAdapterExtension[]): HostAdapter {
  return extensions.reduce((a, extend) => extend(a), adapter);
}
