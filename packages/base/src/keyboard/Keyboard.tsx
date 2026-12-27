import { For, createMemo, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import {
  caret,
  createWayBack,
  defaultKeyboardLayouts,
  findLayout,
  firstKey,
  isFocusableKey,
  keyboardEdit,
  keyboardGeometry,
  keyboardMove,
  keyboardNearest,
  keyboardWidth,
  keyLabel,
  keySpokenLabel,
  keyText,
  nextShiftState,
  type Color,
  type IconData,
  type KeyboardAction,
  type KeyboardDirection,
  type KeyboardKey,
  type KeyboardLayout,
  type KeyPosition,
  type KeyRect,
  type ShiftState,
  type TextEditState,
} from "@tv-ui/core";
import { Box, Focusable, Text, useAnnounce, useBounds, keyHeld, useFocus, useHost, type Border, type BoxProps, type BoxStyle, type HostKeyEvent, type HostNode, type OmitProps, useFocusVisible } from "../host";
import type { TextField, TextFieldExtension, TextFieldProps } from "../input/createTextField";

export type { KeyboardAction, KeyboardKey, KeyboardLayout, KeyPosition } from "@tv-ui/core";
// The default layouts and the helpers to write a layout of your own.
export { actionKey, bottomRow, chars, defaultKeyboardLayouts, layoutKey, qwertyLayout, symbolsLayout, symbolsMoreLayout } from "@tv-ui/core";

/** A field a {@link KeyboardTarget} is bound to: its state and its props. */
export interface KeyboardField {
  field: TextField;
  props: TextFieldProps;
}

/**
 * Binds a Keyboard to one Input or more. Give `input` to each Input's `extensions`, and the target
 * to the Keyboard's `target`: the keys then edit the Input that had focus last (the first one
 * until one has had focus).
 */
export interface KeyboardTarget {
  /** The extension to give each Input the keyboard types into: `extensions={[target.input]}`. */
  readonly input: TextFieldExtension;
  /** The field the keys edit now, if any. */
  field(): KeyboardField | undefined;
  /** Set by the Keyboard while one of its keys has focus: the field then shows its caret. */
  setActive(active: boolean): void;
}

/**
 * A target for a Keyboard: the Inputs it types into. Call it in a component (it holds signals), give
 * `target.input` to each Input's `extensions`, and `target` to the Keyboard. While a key has focus,
 * the bound field shows a steady caret where the keys type.
 */
export function createKeyboardTarget(): KeyboardTarget {
  const fields: KeyboardField[] = [];
  const [last, setLast] = createSignal<KeyboardField | undefined>(undefined, { equals: false, ownedWrite: true });
  const [active, setActive] = createSignal(false);
  const current = () => {
    const l = last();
    return l && fields.includes(l) ? l : fields[0];
  };
  return {
    input(field, props) {
      const bound: KeyboardField = { field, props };
      fields.push(bound);
      const onFocusChange = field.onFocusChange;
      field.onFocusChange = (focused) => {
        if (focused) setLast(bound);
        onFocusChange(focused);
      };
      const caretOn = field.caretOn;
      field.caretOn = () => caretOn() || (active() && current() === bound);
      onCleanup(() => {
        fields.splice(fields.indexOf(bound), 1);
        if (untrack(last) === bound) setLast(undefined);
      });
    },
    field: current,
    setActive,
  };
}

/** How the unstyled keys look. The styled kit passes its theme's. */
export interface KeyboardLook {
  /** Width of a key one unit wide. Default 64. */
  keyWidth?: number;
  /** Default 64. */
  keyHeight?: number;
  /** Between keys and rows. Default 8. */
  gap?: number;
  /** Default 8. */
  radius?: number;
  fontFamily?: string;
  /** A character key's text. Default 28. */
  fontSize?: number;
  /** The text of a key that names an action (Space, Delete, ?123). Default `fontSize * 0.75`. */
  actionFontSize?: number;
  /**
   * The text of a tone key (a `mark` key with `tone`: sắc, huyền, hỏi, ngã, nặng), whose label is its
   * mark alone on a dotted circle, as large as a letter key's. Default `fontSize`.
   */
  toneFontSize?: number;
  /** Default `"#fafafaff"`. */
  textColor?: Color;
  /** A character key's fill. Default `"#262626ff"`. */
  keyColor?: Color;
  /** The fill of a key that does something else (Space, Delete, Shift, a layout switch). Default `"#404040ff"`. */
  actionKeyColor?: Color;
  /** Done, and Shift or Caps lock while on. Default `"#fafafaff"`. */
  activeKeyColor?: Color;
  /** The text on `activeKeyColor`. Default `"#171717ff"`. */
  activeTextColor?: Color;
  /** The text and icon of the focused key, for a `focus` that changes its fill. Default: unchanged. */
  focusTextColor?: Color;
  /** An outline around every key while not focused. Default none. */
  border?: Border;
  /** The side of a key's icon (a key with `icon`). Default `fontSize`. */
  iconSize?: number;
  /** What focus changes on a key: the `$focus` state of its style sheet. Default: a 4 px blue border, no scale. */
  focus?: BoxStyle;
  /** Transitions of every key (`scale`, `color`). Default none. */
  transition?: BoxProps["transition"];
}

/** What a {@link KeyIconRenderer} gets: the side to draw at, the color (it changes with focus), the key's label. */
export interface KeyIconState {
  size: number;
  color: Color;
  label: string;
}

/**
 * Draws the `icon` of a key. `keyIcon` from `@tv-ui/base/keyboard/icons` draws it with the
 * [Icon](/base/icon) component; without one, a key with an icon shows its label.
 */
export type KeyIconRenderer = (icon: IconData, state: KeyIconState) => Element;

/** A layout that draws its keys' icons itself, as `withKeyIcons` makes one. */
export interface KeyboardLayoutWithIcons extends KeyboardLayout {
  keyIcon?: KeyIconRenderer;
}

/** What a Keyboard's owner may ask of it, from its `control` prop. */
export interface KeyboardControl {
  /**
   * Gives the focus to the key of the row nearest `y` (stage pixels, as the adapter's `bounds`
   * gives them): its last key when `side` is `"end"` (focus coming from the right), its first when
   * `"start"`. Returns `false`, doing nothing, when the adapter cannot tell where the keyboard is.
   */
  focusRow(y: number, side: "start" | "end"): boolean;
}

/** What `renderKey` gets for each key. */
export interface KeyboardKeyState {
  key: KeyboardKey;
  /** What the key shows now (upper case with Shift). */
  label: string;
  focused: boolean;
  /** Shift or Caps lock while on, and Done. */
  active: boolean;
  /** A key that types a character. */
  character: boolean;
  /** The key's size in pixels. */
  width: number;
  height: number;
}

export interface KeyboardProps extends OmitProps<BoxProps, "children" | "width" | "height"> {
  /**
   * The layouts the keyboard switches between with its layout keys (`?123`, `ABC`). Default:
   * QWERTY and two pages of numbers and symbols. The others (ABC order, number pad, email, web
   * address, search, Vietnamese, Spanish, German) come from `@tv-ui/base/keyboard/layouts`.
   */
  layouts?: readonly KeyboardLayout[];
  /** Controlled id of the layout shown. */
  layout?: string;
  /** Id of the layout shown first, when uncontrolled. Default: the first layout. */
  defaultLayout?: string;
  /** Called with the id of the layout a layout key switches to. */
  onLayoutChange?: (id: string) => void;
  /**
   * The Inputs it types into, from {@link createKeyboardTarget}. Without it, the keyboard edits a
   * value of its own: `value`, `defaultValue`, `onValueChange`.
   */
  target?: KeyboardTarget;
  /** Controlled value, without a `target`. */
  value?: string;
  /** Initial value when uncontrolled, without a `target`. */
  defaultValue?: string;
  /** Called with the new value on every edit, without a `target`. */
  onValueChange?: (value: string) => void;
  /** Called first for every key pressed (OK or a click). Return `true` to handle it yourself: the keyboard then does nothing with it. */
  onKey?: (key: KeyboardKey) => boolean | void;
  /** Called with the text a key types: a character, a run of text (`.com`), or a space. */
  onInput?: (text: string) => void;
  /**
   * Called with the value on Done (an `enter` key). A bound Input's own `onSubmit` is called too, and
   * its editing ends.
   */
  onSubmit?: (value: string) => void;
  /**
   * Called for every key the remote (or a hardware keyboard) sends while one of its keys has focus,
   * before the arrows move between keys. Return `true` to consume it: Back to leave the screen,
   * letters typed on a hardware keyboard.
   */
  onKeyDown?: (event: HostKeyEvent) => boolean | void;
  /** Left and Right go on from the other end of a row. Default `false`: they leave the keyboard. */
  wrap?: boolean;
  /** Gives focus to the first key on mount. */
  autofocus?: boolean;
  /** The keys ignore OK and the pointer, and are dimmed by the look's `$disabled`. */
  disabled?: boolean;
  look?: KeyboardLook;
  /** Draws a key's content (inside its box). Default: its label. */
  renderKey?: (state: KeyboardKeyState) => Element;
  /**
   * Draws the keys' icons (a key with `icon`), such as `keyIcon` from
   * `@tv-ui/base/keyboard/icons`. A layout made with `withKeyIcons` brings its own. Without
   * either, a key with an icon shows its label, and the app ships no icon code.
   */
  keyIcon?: KeyIconRenderer;
  /**
   * Called once, as the keyboard mounts, with what its owner may ask of it: `focusRow` gives the
   * focus to a key of the row at a height of the stage, so a Left from the results beside the
   * keyboard lands on the key at the same height. Read once.
   */
  control?: (control: KeyboardControl) => void;
}

const DIRECTIONS: Record<string, KeyboardDirection> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

/** Whether an action draws as an action key (not a character). */
const isCharacter = (a: KeyboardAction) => a.type === "char";

/**
 * An unstyled on-screen keyboard for the remote. The arrows move between keys by where they are on
 * screen: Up and Down go to the key of the next row whose center is nearest the focused key's
 * center, whatever their widths, and nothing is remembered per row; Left and Right stay in the row
 * (`wrap` to go round). A switch of layout (`?123`, `ABC`) keeps focus on the key nearest the same
 * place. OK types the focused key into the bound Input (`target`), or into the keyboard's own
 * value; Done submits. Layouts are data: pass your own in `layouts`. Look comes from `look`.
 */
export function Keyboard(props: KeyboardProps): Element {
  const focusNode = useFocus();
  const bounds = useBounds();
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const say = useAnnounce();
  const look = () => props.look ?? {};
  const metrics = () => ({ keyWidth: look().keyWidth ?? 64, keyHeight: look().keyHeight ?? 64, gap: look().gap ?? 8 });
  const layouts = () => (props.layouts?.length ? props.layouts : defaultKeyboardLayouts);

  const [ownLayout, setOwnLayout] = createSignal(untrack(() => props.defaultLayout));
  const layout = createMemo(() => findLayout(layouts(), props.layout ?? ownLayout())!);
  const iconRenderer = () => props.keyIcon ?? (layout() as KeyboardLayoutWithIcons).keyIcon;
  const width = createMemo(() => keyboardWidth(layouts(), metrics()));

  const [shift, setShift] = createSignal<ShiftState>({ shift: false, caps: false });
  const upper = () => shift().shift || shift().caps;

  // Standalone: the keyboard's own text and caret.
  let own: TextEditState = (() => {
    const v = untrack(() => props.value ?? props.defaultValue ?? "");
    return { value: v, selection: caret(v.length) };
  })();

  // The key with focus, if any: plain, so the geometry below reads it without tracking it.
  let focused: { at: KeyPosition; rect: KeyRect } | null = null;
  const [focusedAt, setFocusedAt] = createSignal<KeyPosition | null>(null);
  // The key that takes focus when a new layout renders: the one nearest the key that had it.
  let pending: KeyPosition | null = null;

  const geometry = createMemo(() => {
    const g = keyboardGeometry(layout(), metrics(), width());
    if (focused) {
      const before = focused.rect;
      pending = keyboardNearest(g, { x: before.x + before.width / 2, y: before.y + before.height / 2, width: before.width, height: before.height }, before.key.action) ?? firstKey(g);
    }
    return g;
  });
  // A new layout's keys replace the old ones, nodes and all.
  let nodes = new Map<string, HostNode>();
  let initial: KeyRect[] | undefined;
  const rects = createMemo(() => {
    nodes = new Map();
    const all = ([] as KeyRect[]).concat(...geometry().rows);
    initial ??= all;
    return all;
  });
  const id = (p: KeyPosition) => `${p.row}:${p.index}`;

  const setLayout = (next: string) => {
    if (props.layout === undefined) setOwnLayout(next);
    props.onLayoutChange?.(next);
    const shown = findLayout(layouts(), next);
    if (shown) say(shown.name);
  };

  /** The state the keys edit: the bound field's, or the keyboard's own. */
  const editState = (): { state: TextEditState; masked?: boolean } => {
    const bound = props.target?.field();
    if (bound) return { state: { value: bound.field.value(), selection: bound.field.selection() }, masked: bound.props.masked };
    const v = props.value;
    if (v !== undefined && v !== own.value) own = { value: v, selection: caret(v.length) };
    return { state: own };
  };

  /** Writes an edit to the bound field (as the smallest replacement, so it filters and formats it as typing does) or to the keyboard's own value. */
  const write = (from: TextEditState, next: TextEditState) => {
    const bound = props.target?.field();
    if (bound) {
      const { field } = bound;
      if (next.value === from.value) return field.select(next.selection);
      const a = from.value;
      const b = next.value;
      let p = 0;
      while (p < a.length && p < b.length && a[p] === b[p]) p++;
      let s = 0;
      while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
      const text = b.slice(p, b.length - s);
      field.select({ anchor: p, focus: a.length - s });
      field.insert(text);
      // The insert leaves the caret after the text; a mark puts it at the word's end instead. (The
      // field's value signal is read only after a flush, so this goes by the edit, not by it.)
      const after = p + text.length;
      if (next.selection.anchor !== after || next.selection.focus !== after) field.select(next.selection);
      return;
    }
    own = next;
    if (next.value !== from.value) props.onValueChange?.(next.value);
  };

  const press = (key: KeyboardKey) => {
    if (props.disabled) return;
    if (props.onKey?.(key) === true) return;
    const a = key.action;
    switch (a.type) {
      case "shift":
      case "caps": {
        const next = nextShiftState(shift(), a);
        setShift(next);
        say(keySpokenLabel(key, next));
        return;
      }
      case "layout":
        return setLayout(a.layout);
      case "enter": {
        const value = editState().state.value;
        const bound = props.target?.field();
        if (bound) {
          bound.props.onSubmit?.(value);
          bound.field.stopEditing();
        }
        props.onSubmit?.(value);
        return;
      }
      default: {
        const { state, masked } = editState();
        const next = keyboardEdit(state, a, upper(), { locale: layout().locale, masked });
        if (!next) return;
        const typed = a.type === "char" ? keyText(a, upper(), layout().locale) : a.type === "text" ? a.text : a.type === "space" ? " " : null;
        if (typed !== null) props.onInput?.(typed);
        write(state, next);
        setShift((s) => nextShiftState(s, a));
      }
    }
  };

  // The opposite arrow goes back to the key it came from.
  const host = useHost();
  const step = createWayBack<string>((key) => nodes.has(key));
  const onKeyDown = (rect: KeyRect) => (e: HostKeyEvent) => {
    if (props.onKeyDown?.(e) === true) return true;
    const direction = DIRECTIONS[e.key];
    // By what is drawn, the arrows find the keys themselves; only going round is the keyboard's own.
    if (!direction || (host.drawnArrows && !props.wrap)) return false;
    const to = step(direction, id(rect), () => {
      const next = keyboardMove(geometry(), rect, direction, { wrap: props.wrap && !keyHeld() });
      return next && id(next);
    });
    const node = to && nodes.get(to);
    if (!node) return false;
    focusNode(node);
    return true;
  };

  untrack(() => props.control)?.({
    focusRow(y, side) {
      const g = geometry();
      let first: KeyRect | undefined;
      for (const row of g.rows) if (!first) first = row.find((r) => nodes.has(id(r)));
      const at = first && bounds(nodes.get(id(first))!);
      if (!first || !at) return false;
      const top = at.y - first.y;
      let best: KeyRect[] | null = null;
      for (const row of g.rows) {
        const keys = row.filter((r) => isFocusableKey(r.key) && nodes.has(id(r)));
        if (!keys.length) continue;
        const d = Math.abs(top + keys[0]!.y + keys[0]!.height / 2 - y);
        if (!best || d < Math.abs(top + best[0]!.y + best[0]!.height / 2 - y)) best = keys;
      }
      if (!best) return false;
      focusNode(nodes.get(id(side === "end" ? best[best.length - 1]! : best[0]!))!);
      return true;
    },
  });

  const rest = omit(
    props,
    "layouts",
    "layout",
    "defaultLayout",
    "onLayoutChange",
    "target",
    "value",
    "defaultValue",
    "onValueChange",
    "onKey",
    "onInput",
    "onSubmit",
    "onKeyDown",
    "wrap",
    "autofocus",
    "disabled",
    "look",
    "renderKey",
    "keyIcon",
    "control",
  );

  const key = (rect: KeyRect) => {
    const a = rect.key.action;
    if (a.type === "spacer") return null;
    const isFocused = () => {
      const f = focusedAt();
      return !!f && f.row === rect.row && f.index === rect.index;
    };
    const active = () => (a.type === "shift" && shift().shift) || (a.type === "caps" && shift().caps) || a.type === "enter";
    const label = () => keyLabel(rect.key, upper(), layout().locale);
    const character = isCharacter(a);
    const fill = () => (active() ? (look().activeKeyColor ?? "#fafafaff") : character ? (look().keyColor ?? "#262626ff") : (look().actionKeyColor ?? "#404040ff"));
    const color = () => (active() ? (look().activeTextColor ?? "#171717ff") : (look().textColor ?? "#fafafaff"));
    const actionSize = () => look().actionFontSize ?? Math.round((look().fontSize ?? 28) * 0.75);
    const tone = a.type === "mark" && !!a.tone;
    const fontSize = () => (character ? (look().fontSize ?? 28) : tone ? (look().toneFontSize ?? look().fontSize ?? 28) : actionSize());
    // Read once, as the key is made: the first key on mount, or the key nearest the one that had focus.
    const autofocus = untrack(() => {
      const at = pending ?? (props.autofocus && rects() === initial ? firstKey(geometry()) : null);
      return !!at && at.row === rect.row && at.index === rect.index;
    });
    const focusStyle = () => look().focus ?? { border: { width: 4, color: "#3b82f6ff" } };
    const ink = () => (shown() && isFocused() && look().focusTextColor ? look().focusTextColor! : color());
    return (
      <Focusable
        x={rect.x}
        y={rect.y}
        width={rect.width}
        height={rect.height}
        direction="row"
        justify="center"
        align="center"
        style={{
          color: fill(),
          radius: look().radius ?? 8,
          scale: 1,
          alpha: 1,
          border: look().border ?? { width: 0, color: focusStyle().border?.color ?? "#3b82f6ff" },
          $focus: focusStyle(),
          $disabled: { alpha: 0.4 },
        }}
        transition={look().transition}
        disabled={props.disabled}
        autofocus={autofocus}
        label={keySpokenLabel(rect.key, shift(), layout().locale)}
        ref={(node: HostNode) => nodes.set(id(rect), node)}
        onPress={() => press(rect.key)}
        onKeyDown={onKeyDown(rect)}
        onFocusChange={(on) => {
          if (on) {
            focused = { at: { row: rect.row, index: rect.index }, rect };
            pending = null;
            setFocusedAt({ row: rect.row, index: rect.index });
            props.target?.setActive(true);
          } else if (focused?.rect === rect) {
            focused = null;
            setFocusedAt(null);
            props.target?.setActive(false);
          }
        }}
      >
        {props.renderKey ? (
          props.renderKey({ key: rect.key, label: label(), focused: shown() && isFocused(), active: active(), character, width: rect.width, height: rect.height })
        ) : rect.key.icon && iconRenderer() ? (
          iconRenderer()!(rect.key.icon, {
            get size() {
              return look().iconSize ?? look().fontSize ?? 28;
            },
            get color() {
              return ink();
            },
            get label() {
              return label();
            },
          })
        ) : (
          <Text fontFamily={look().fontFamily} fontSize={fontSize()} color={ink()}>
            {label()}
          </Text>
        )}
      </Focusable>
    );
  };

  return (
    <Box {...rest} width={geometry().width} height={geometry().height}>
      <For each={rects()}>{(rect) => key(rect)}</For>
    </Box>
  );
}

