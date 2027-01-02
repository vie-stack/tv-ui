// The links extension: what a page does with a link, for the kit Focusables with an `href` (a Link, a
// card that is a link). A middle click opens it in a new tab (and the browser's scroll mode does not
// start), Ctrl/Cmd+click in a new tab and Shift+click in a new window, each through `window.open` in
// the click's own handler, so a popup blocker lets it through; a plain click still presses it. OK held
// on a link with a menu opens the menu; the right click reaches it too (the extension applies
// `rightClick`). The adapter's `links` (`HostLinks`) opens, shares and tells the link under the
// pointer, for the link chip. Opt-in: `createRendererWith([links], …)`, from
// `@tv-ui/adapter-solidtv/links`; `createLinks({ windows: false })` on a TV, which has no tabs.
import { createSignal, runWithOwner } from "solid-js";
import { activeElement, type ElementNode } from "@solidtv/solid";
import { clickOpen, resolveHref, globalScope } from "@tv-ui/core";
import { domLinks, holdLinkKey, type HostAdapterExtension } from "@tv-ui/base";
import { focusableAt, pointerExtension } from "./pointer-extension";
import { pressTarget } from "./press";
import { rightClick } from "./right-click";

export interface LinksOptions {
  /** Whether the platform opens new tabs and windows. Default `true`; `false` on a TV (the menu then offers neither). */
  windows?: boolean;
}

/** The extension with `options`: `createLinks({ windows: false })` on a TV. */
export function createLinks(options: LinksOptions = {}): HostAdapterExtension {
  const windows = options.windows ?? true;
  return (adapter) => {
    const [hovered, setHovered] = createSignal<string | null>(null, { ownedWrite: true });
    const hover = (href: string | null) => {
      if (hovered() !== href) runWithOwner(null, () => setHovered(href));
    };
    const host = domLinks(windows, hovered);
    const listen = pointerExtension((root, pointer) => {
      const clip = pointer.respectClipping ?? false;
      const linkAt = (e: MouseEvent) => focusableAt(root, e.clientX, e.clientY, clip, "href");
      const open = (href: string, how: "tab" | "window") => host.open(resolveHref(href, globalScope.location?.href), how);
      const ignored = (e: Event) => pointer.ignoreTarget?.(e.target);
      // The middle button's press would start the browser's scroll mode over a link: not on one.
      // The link a press went down on: released on another, it opens neither.
      let pressed: string | undefined;
      const onDown = (e: MouseEvent) => {
        pressed = ignored(e) ? undefined : linkAt(e)?.props.href;
        if (pressed && e.button === 1 && windows) e.preventDefault();
      };
      const onAux = (e: MouseEvent) => {
        if (ignored(e) || e.button !== 1 || !windows) return;
        const hit = linkAt(e);
        if (!hit || hit.props.href !== pressed) return;
        e.preventDefault();
        open(hit.props.href!, "tab");
      };
      // Ahead of the pointer's click (capture): a click with Ctrl, Cmd or Shift on a link opens it and presses nothing.
      const onClick = (e: MouseEvent) => {
        if (ignored(e)) return;
        const how = windows ? clickOpen({ button: e.button ?? 0, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey }) : null;
        if (!how) return;
        const hit = linkAt(e);
        if (!hit || hit.props.href !== pressed) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        open(hit.props.href!, how);
      };
      const onMove = (e: MouseEvent) => {
        if (ignored(e)) return hover(null);
        if (e.buttons) return;
        hover(linkAt(e)?.props.href ?? null);
      };
      const onOut = (e: MouseEvent) => {
        if (!e.relatedTarget) hover(null);
      };
      const onKey = (e: KeyboardEvent) => {
        if (ignored(e) || e.isTrusted === false || /^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) return;
        hover(null);
        const node = activeElement() as ElementNode | undefined;
        const props = node ? pressTarget(node)?.props : undefined;
        if (!holdLinkKey(e, props && node ? { props, height: node.height ?? 0 } : null, window)) return;
        // Kept from the focus manager (on the document): the release presses it.
        e.preventDefault();
        e.stopPropagation();
      };
      const capture = { capture: true };
      const listeners: [string, EventListener, AddEventListenerOptions][] = [
        ["mousedown", onDown as EventListener, capture],
        ["auxclick", onAux as EventListener, capture],
        ["click", onClick as EventListener, capture],
        ["mousemove", onMove as EventListener, { capture: true, passive: true }],
        ["mouseout", onOut as EventListener, capture],
        ["keydown", onKey as EventListener, capture],
      ];
      for (const [type, fn, o] of listeners) window.addEventListener(type, fn, o);
      return () => {
        for (const [type, fn, o] of listeners) window.removeEventListener(type, fn, o);
        hover(null);
      };
    }, true);
    return { ...listen(rightClick(adapter)), links: host };
  };
}

/** The extension, for a browser with tabs and windows. On a TV use `createLinks({ windows: false })`. */
export const links: HostAdapterExtension = /* @__PURE__ */ createLinks();
