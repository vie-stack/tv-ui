// The links extension: what a page does with a link, for the kit Focusables with an `href`, as under
// adapter-solidtv. A middle click opens it in a new tab (and the browser's scroll mode does not
// start), Ctrl/Cmd+click in a new tab and Shift+click in a new window, each through `window.open` in
// the event's own handler; a plain click still presses it. OK held on a link with a menu opens the
// menu; the right click reaches it too (the extension applies `rightClick`). The adapter's `links`
// opens, shares and tells the link under the pointer. Opt-in: `render(app, renderer, { extensions:
// [links] })`, from `@tv-ui/adapter-viestack/links`; `createLinks({ windows: false })` on a TV.
import { createSignal, onCleanup } from "solid-js";
import type { Node } from "@js-stack/renderer";
import { clickOpen, resolveHref, type LinkOpen, globalScope } from "@tv-ui/core";
import { domLinks, holdLinkKey, type FocusableProps, type HostAdapterExtension } from "@tv-ui/base";
import { call, hasPointerEvents, internalOf, metas } from "./kit";
import { rightClick } from "./right-click";

export interface LinksOptions {
  /** Whether the platform opens new tabs and windows. Default `true`; `false` on a TV (the menu then offers neither). */
  windows?: boolean;
}

const propsOf = (node: Node | null) => (node ? (metas.get(node)?.props as FocusableProps | undefined) : undefined);

/** The extension with `options`: `createLinks({ windows: false })` on a TV. */
export function createLinks(options: LinksOptions = {}): HostAdapterExtension {
  const windows = options.windows ?? true;
  return (base) => {
    const adapter = rightClick(base);
    const k = internalOf(adapter);
    const [hovered, setHovered] = createSignal<string | null>(null, { ownedWrite: true });
    const hover = (href: string | null) => {
      if (hovered() !== href) call(() => setHovered(href));
    };
    const host = domLinks(windows, hovered);
    const open = (href: string, how: Exclude<LinkOpen, "self">) => host.open(resolveHref(href, globalScope.location?.href), how);
    // The keys held with the press under way (a pointer event carries them; the core's point does not).
    let held: { how: Exclude<LinkOpen, "self">; href: string } | null = null;
    let pending: { how: Exclude<LinkOpen, "self">; href: string } | null = null;

    const linkAt = (x: number, y: number) => propsOf(k.pressableAt(x, y))?.href;
    const toStage = (e: MouseEvent): [number, number] => {
      const r = k.stage.canvas!.getBoundingClientRect();
      return [((e.clientX - r.left) * k.stage.width) / (r.width || k.stage.width), ((e.clientY - r.top) * k.stage.height) / (r.height || k.stage.height)];
    };

    const previous = k.hooks.pointer;
    k.hooks.pointer = (opts) => {
      previous?.(opts);
      const canvas = k.stage.canvas;
      if (!canvas || !windows) return;
      const ignored = (e: Event) => opts.ignoreTarget?.(e.target);
      // Heard before the core's own (the hook runs before it listens): the keys of a press.
      const onPointer = (e: PointerEvent) => {
        if (ignored(e)) return;
        const how = e.pointerType === "mouse" || !e.pointerType ? clickOpen({ button: e.button ?? 0, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey }) : null;
        const href = how && e.button === 0 ? linkAt(...toStage(e)) : undefined;
        held = how && href ? { how, href } : null;
      };
      // The middle button's press would start the browser's scroll mode over a link: not on one.
      // Released on another link, it opens neither.
      let middle: string | undefined;
      const onDown = (e: MouseEvent) => {
        middle = !ignored(e) && e.button === 1 ? linkAt(...toStage(e)) : undefined;
        if (middle) e.preventDefault();
      };
      const onAux = (e: MouseEvent) => {
        if (ignored(e) || e.button !== 1) return;
        const href = linkAt(...toStage(e));
        if (!href || href !== middle) return;
        e.preventDefault();
        open(href, "tab");
      };
      const events: [string, EventListener][] = [
        [hasPointerEvents() ? "pointerdown" : "mousedown", onPointer as EventListener],
        ["mousedown", onDown as EventListener],
        ["auxclick", onAux as EventListener],
      ];
      for (const [name, fn] of events) canvas.addEventListener(name, fn);
      onCleanup(() => {
        for (const [name, fn] of events) canvas.removeEventListener(name, fn);
        hover(null);
      });
    };

    k.addLayer({
      // Before the core's click (40): a press with Ctrl, Cmd or Shift on a link is this layer's.
      order: 30,
      down() {
        pending = held;
        held = null;
        return pending ? true : undefined;
      },
      up(at, canceled) {
        const p = pending;
        if (!p) return;
        pending = null;
        if (!canceled && linkAt(at.x, at.y) === p.href) open(p.href, p.how);
        return true;
      },
      move(p) {
        if (!p.buttons && p.type === "mouse") hover(linkAt(p.x, p.y) ?? null);
      },
      leave: () => hover(null),
    });
    k.addKeyLayer((e) => {
      if (e.isTrusted === false || /^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key ?? "")) return;
      hover(null);
      const node = k.focused();
      const props = propsOf(node);
      return holdLinkKey(e as KeyboardEvent, props && node ? { props, height: node._h } : null, document);
    });
    return { ...adapter, links: host };
  };
}

/** The extension, for a browser with tabs and windows. On a TV use `createLinks({ windows: false })`. */
export const links: HostAdapterExtension = /* @__PURE__ */ createLinks();
