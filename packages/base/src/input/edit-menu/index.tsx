// The edit menu a text field shows over itself, shared by the right-click menu (../context-menu) and
// the touch selection menu (../touch-menu): its items, the commands they run, and an unstyled view
// drawn in the adapter's overlay. Opt-in: nothing here is in an app that does not import it.
import { createComponent, createMemo, createRenderEffect, createSignal, untrack, type Accessor, type Element } from "solid-js";
import { EDIT_COMMAND_LABELS, editCommands, type EditCommand } from "@tv-ui/core/edit-commands";
import { Box, Focusable, HostList, Overlay, Text, useBounds, useClipboard, useFocus, useMeasureText, type HostKeyEvent, type HostNode, useFocusVisible, useHost, followDrift } from "../../host";
import { selectionRange, type Color, microtask } from "@tv-ui/core";
import type { TextField, TextFieldPlace, TextFieldProps } from "../createTextField";

export type { EditCommand } from "@tv-ui/core/edit-commands";

/** One entry of an edit menu: a built-in command's, or one of the app's own. */
export interface EditMenuItem {
  /** A built-in command's name (`"copy"`), or an id of your own. */
  id: string;
  label: string;
  /** Called when it is chosen; the menu has closed by then. */
  onSelect(): void;
}

/** How the unstyled menu looks. The styled kit passes its theme's. */
export interface EditMenuLook {
  fontFamily?: string;
  /** Default 26. */
  fontSize?: number;
  /** Default `"#fafafaff"`. */
  textColor?: Color;
  /** The menu's fill. Default `"#262626ff"`. */
  color?: Color;
  /** The focused item's fill. Default `"#3b82f6ff"`. */
  focusColor?: Color;
  /** The focused item's text. Default: `textColor`. */
  focusTextColor?: Color;
  /** The fill of an item under the pointer (a row shows hover with a fill, not a ring). Default: the theme's hover look. */
  hoverColor?: Color;
  border?: { width: number; color: Color };
  /** Default 12. */
  radius?: number;
  /** Space around the items. Default 8. */
  padding?: number;
  /** An item's height. Default `fontSize * 2`. */
  itemHeight?: number;
  /** Space either side of an item's label. Default 20. */
  itemPadding?: number;
}

/** What draws a menu: the props of {@link EditMenu}. An option of the menus, to draw your own. */
export interface EditMenuProps {
  items: readonly EditMenuItem[];
  /** The point it opens at, on the stage: its top-left, or with `placement: "above"` the middle of its bottom edge. */
  x: number;
  y: number;
  placement?: "below" | "above";
  /** Vertical (a right click's menu) or horizontal (a touch menu's bar). Default `"vertical"`. */
  orientation?: "vertical" | "horizontal";
  /** Moves remote focus to its first item when it opens. */
  autofocus?: boolean;
  /** The field it belongs to: the overlay goes on top of that field's app. */
  anchor?: HostNode;
  look?: EditMenuLook;
  /** Escape or Back on an item (`"key"`), or a press outside the menu (`"outside"`). */
  onClose(reason: "key" | "outside"): void;
}

/**
 * An edit menu in the adapter's overlay: a column (or a row) of items the remote moves through with
 * the arrows and chooses with OK, the pointer with a click or a tap. Back and Escape close it, and
 * so does a press anywhere else. Nothing is drawn when the adapter has no overlay.
 */
export function EditMenu(props: EditMenuProps): Element {
  const measureText = useMeasureText();
  const focus = useFocus();
  const look = () => props.look ?? {};
  const fontSize = () => look().fontSize ?? 26;
  const pad = () => look().padding ?? 8;
  const itemPad = () => look().itemPadding ?? 20;
  const itemHeight = () => look().itemHeight ?? fontSize() * 2;
  const vertical = () => props.orientation !== "horizontal";
  const labelWidth = (label: string) =>
    Math.ceil(
      measureText(label, {
        fontFamily: look().fontFamily,
        fontSize: fontSize(),
      }),
    ) +
    2 * itemPad();
  const widths = () => props.items.map((i) => labelWidth(i.label));
  const itemWidth = () => Math.max(0, ...widths());
  const width = () => 2 * pad() + (vertical() ? itemWidth() : widths().reduce((a, b) => a + b, 0));
  const height = () => 2 * pad() + (vertical() ? props.items.length * itemHeight() : itemHeight());
  const x = () => Math.max(0, props.placement === "above" ? props.x - width() / 2 : props.x);
  const y = () => Math.max(0, props.placement === "above" ? props.y - height() : props.y);
  const [focused, setFocused] = createSignal(-1);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const onKeyDown = (e: HostKeyEvent) => {
    if (e.key !== "Escape" && e.key !== "Back") return false;
    props.onClose("key");
    return true;
  };
  return (
    <Overlay x={x()} y={y()} width={width()} height={height()} anchor={props.anchor} holdScroll={vertical()} onPressOutside={() => props.onClose("outside")}>
      <Box width={width()} height={height()} color={look().color ?? "#262626ff"} radius={look().radius ?? 12} border={look().border}>
        <HostList orientation={props.orientation ?? "vertical"} x={pad()} y={pad()} width={width() - 2 * pad()} height={height() - 2 * pad()} gap={0}>
          {props.items.map((item, i) => (
            <Focusable
              label={item.label}
              ref={(node: HostNode) => {
                if (i === 0 && props.autofocus) microtask(() => focus(node));
              }}
              width={vertical() ? itemWidth() : widths()[i]}
              height={itemHeight()}
              direction="row"
              align="center"
              padding={[0, itemPad()]}
              radius={Math.max(0, (look().radius ?? 12) - pad() / 2)}
              // A style sheet, so the pointer's hover look (the theme's) reaches the item.
              style={(() => {
                const color = shown() && focused() === i ? (look().focusColor ?? "#3b82f6ff") : "#00000000";
                const hover = look().hoverColor;
                return hover ? { color, $hover: { color: hover } } : { color };
              })()}
              onFocusChange={(on) => setFocused((f) => (on ? i : f === i ? -1 : f))}
              onKeyDown={onKeyDown}
              onPress={item.onSelect}
            >
              <Text
                fontFamily={look().fontFamily}
                fontSize={fontSize()}
                color={shown() && focused() === i ? (look().focusTextColor ?? look().textColor ?? "#fafafaff") : (look().textColor ?? "#fafafaff")}
              >
                {item.label}
              </Text>
            </Focusable>
          ))}
        </HostList>
      </Box>
    </Overlay>
  );
}

/** Options both menus share. */
export interface EditMenuOptions {
  /** `false` turns the menu off; an accessor turns it on and off at runtime. Default `true`. */
  enabled?: boolean | Accessor<boolean>;
  /** Items of your own, shown before the built-in commands. */
  items?: (context: EditMenuContext) => EditMenuItem[];
  /** The built-in commands' labels, to translate them. Default: English. */
  labels?: Partial<Record<EditCommand, string>>;
  look?: EditMenuLook;
  /** Draws the menu your own way, with the same items, place and close handling. Default {@link EditMenu}. */
  render?: (props: EditMenuProps) => Element;
}

/** What the app's items (and a menu of its own) get. */
export interface EditMenuContext {
  field: TextField;
  /** The value index under the pointer (a right click's), or at the selection's start. */
  index: number;
  /** Whether that index is inside the selection, which then stayed. */
  inSelection: boolean;
  /** The built-in commands that apply now, in menu order. */
  commands: EditCommand[];
  /** Runs a built-in command, as its item would. */
  run(command: EditCommand): void;
  /** Closes the menu; `refocus` gives the remote's focus back to the field. Default `true`. */
  close(refocus?: boolean): void;
}

// The menus' own clipboard, for an adapter without a platform one (or one that refuses).
let kitClipboard = "";

/**
 * The menu's open state and its commands, for a field: what both menus are made of. While it is
 * open the field keeps editing though its items have the focus.
 */
export function createEditMenu(field: TextField, props: TextFieldProps, place: TextFieldPlace, options: EditMenuOptions) {
  const focus = useFocus();
  const bounds = useBounds();
  const host = useHost();
  const clipboard = useClipboard();
  const [state, setState] = createSignal<{
    x: number;
    y: number;
    placement: "below" | "above";
    index: number;
    inSelection: boolean;
  } | null>(null);

  // The field's focusable: where the menu goes, and what gets the focus back.
  let node: HostNode | undefined;
  const ref = (field.focusable.ref ?? (props as { ref?: unknown }).ref) as ((n: HostNode) => void) | undefined;
  field.focusable.ref = (n: HostNode) => {
    node = n;
    ref?.(n);
  };

  // Focus moving to the menu does not end editing; when the menu closes, editing ends unless focus
  // came back to the field.
  let focusedNow = false;
  const onFocusChange = field.onFocusChange;
  field.onFocusChange = (focused) => {
    focusedNow = focused;
    if (focused || !state()) onFocusChange(focused);
  };

  const enabled = () => {
    const on = options.enabled ?? true;
    return typeof on === "function" ? on() : on;
  };
  const commands = () =>
    editCommands({
      value: field.value(),
      selection: field.selection(),
      readOnly: props.readOnly,
      masked: props.masked,
    });

  function close(refocus = true) {
    if (!state()) return;
    setState(null);
    if (refocus && node) focus(node);
    else if (!focusedNow) onFocusChange(false);
  }

  function run(command: EditCommand) {
    close();
    if (command === "selectAll") return field.select();
    if (command === "paste") {
      const fallback = () => kitClipboard && field.insert(kitClipboard);
      if (!clipboard) return void fallback();
      void clipboard.read().then((data) => (data && (data.text || data.files.length) ? field.insert(data.text, data) : fallback()));
      return;
    }
    const [start, end] = selectionRange(field.selection());
    if (start === end || props.masked || (command === "cut" && props.readOnly)) return;
    kitClipboard = field.value().slice(start, end);
    if (clipboard) void clipboard.writeText(kitClipboard);
    if (command === "cut") field.insert("");
  }

  /** The text area's point (x, y) on the stage, or null when the adapter cannot place it. */
  function toStage(x: number, y: number): { x: number; y: number } | null {
    const b = node ? bounds(node) : null;
    if (!b) return null;
    const o = place.origin?.() ?? { x: 0, y: 0 };
    const s = field.scroll();
    return { x: b.x + o.x + x - s.x, y: b.y + o.y + y - s.y };
  }

  /** Opens at a text-area point. False when there is nothing to show, or no place for it. */
  function open(x: number, y: number, placement: "below" | "above", index: number, inSelection: boolean): boolean {
    if (!enabled() || props.disabled) return false;
    const at = toStage(x, y);
    if (!at) return false;
    setState({ ...at, placement, index, inSelection });
    if (!untrack(items).length) {
      setState(null);
      return false;
    }
    return true;
  }

  const context = (): EditMenuContext => {
    const s = state();
    return {
      field,
      index: s?.index ?? 0,
      inSelection: !!s?.inSelection,
      commands: commands(),
      run,
      close,
    };
  };
  const items = (): EditMenuItem[] => {
    const labels = { ...EDIT_COMMAND_LABELS, ...options.labels };
    const own = options.items?.(context()) ?? [];
    return [
      ...own.map((item) => ({
        ...item,
        onSelect: () => (close(), item.onSelect()),
      })),
      ...commands().map((c) => ({
        id: c,
        label: labels[c],
        onSelect: () => run(c),
      })),
    ];
  };

  /** Draws the menu while it is open (and `visible`), in the adapter's overlay. Call it once. */
  function draw(
    orientation: "vertical" | "horizontal",
    autofocus: boolean,
    visible: Accessor<boolean> = () => true,
    onPressOutside: () => void = () => close(false),
  ) {
    // Made here, outside the field's view: the overlay puts itself on top of the app.
    const menu = createMemo(() => {
      const s = state();
      if (!s || !visible()) return null;
      return untrack(() => {
        // It goes along when the field moves (a page that scrolls, a resize).
        const drift = followDrift(host, node);
        return createComponent(options.render ?? EditMenu, {
          items: items(),
          get x() {
            return s.x + drift().x;
          },
          get y() {
            return s.y + drift().y;
          },
          placement: s.placement,
          orientation,
          autofocus,
          anchor: node,
          look: options.look,
          onClose: (reason) => (reason === "key" ? close() : onPressOutside()),
        });
      });
    });
    createRenderEffect(menu, () => {});
  }

  return { state, open, close, run, commands, context, draw, toStage, enabled };
}
