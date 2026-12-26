// Atomic inline tokens in a text field: a person after `@`, a document, a tag, drawn as chips in the
// text. Opt-in: `extensions={[tokens({ table })]}` on an Input, from `@tv-ui/base/input/tokens`.
// The editing model (one private-use character per token) is `@tv-ui/core/text-tokens`. The
// suggestions and the preview need an adapter with `Overlay` and `bounds` (`overlay` from
// `@tv-ui/adapter-solidtv`); without them, tokens still insert, draw and edit.
import { For, createEffect, createMemo, createSignal, untrack, type Element } from "solid-js";
import {
  deriveTokens,
  insertToken,
  isTokenChar,
  selectedToken,
  toSegments,
  tokenQuery,
  tokenSupport,
  type TextToken,
  type TokenPlace,
  type TokenRule,
  type TokenTable,
} from "@tv-ui/core/text-tokens";
import type { Color } from "@tv-ui/core";
import { Box, Focusable, Overlay, Text, useBounds, useFocus, useMeasureText, useHost, followDrift, type HostNode } from "../../host";
import type { TextFieldExtension } from "../createTextField";

export * from "@tv-ui/core/text-tokens";

/** How a chip, the suggestions and the preview look. The styled kit passes its theme's. */
export interface TokenLook {
  fontFamily?: string;
  /** The chip's label. Default: 0.6 of the field's line height. */
  fontSize?: number;
  /** Default `"#fafafaff"`. */
  textColor?: Color;
  /** The chip's fill. Default `"#3b82f633"`. */
  color?: Color;
  /** A selected chip's fill. Default `"#3b82f6ff"`. */
  selectedColor?: Color;
  /** Default 8. */
  radius?: number;
  /** Space either side of the label. Default 8. */
  padding?: number;
  /** The suggestions' and the preview's card. Default `"#262626ff"`. */
  menuColor?: Color;
  /** The suggestion the remote is on. Default `"#3b82f6ff"`. */
  activeColor?: Color;
  menuTextColor?: Color;
  border?: { width: number; color: Color };
}

/** What draws a chip: the props of {@link TokenChip}. */
export interface TokenChipProps {
  token: TextToken;
  width: number;
  height: number;
  /** The selection is this token: the remote is on it. */
  selected?: boolean;
  look?: TokenLook;
}

/** A chip: the token's label on a rounded fill. Used in the field and by {@link TokenText}. */
export function TokenChip(props: TokenChipProps): Element {
  const look = () => props.look ?? {};
  return (
    <Box
      width={props.width}
      height={props.height}
      radius={look().radius ?? 8}
      color={props.selected ? (look().selectedColor ?? "#3b82f6ff") : (look().color ?? "#3b82f633")}
      direction="row"
      justify="center"
      align="center"
    >
      <Text fontFamily={look().fontFamily} fontSize={look().fontSize ?? Math.round(props.height * 0.75)} color={look().textColor ?? "#fafafaff"}>
        {props.token.label}
      </Text>
    </Box>
  );
}

/** A trigger that offers tokens as it is typed: `@` and a name. */
export interface TokenTrigger {
  /** Default `"@"`. */
  char?: string;
  /** The tokens for what was typed after the trigger; a promise for a server's answer. The first `max` (default 6) are shown. */
  suggest(query: string): readonly TextToken[] | Promise<readonly TextToken[]>;
  max?: number;
  /** The query may hold single spaces (`@Ada Lo`). Default `false`. */
  spaces?: boolean;
}

export interface TokensOptions {
  /** Which token each character of the value stands for: share it with what saves, restores and shows the value. */
  table: TokenTable;
  /** Offers tokens after a trigger character; several triggers, several entries. */
  triggers?: readonly TokenTrigger[];
  /** Turns typed text into tokens: `#news` into a tag. */
  derive?: readonly TokenRule[];
  /** OK or Enter on a selected token, or a click or tap on a chip. */
  onActivate?: (token: TextToken, index: number) => void;
  /** What the preview shows for a token the pointer is on, or the remote has selected; `null` for none. */
  preview?: (token: TextToken) => string | Element | null | undefined;
  /** Draws a chip your own way. Default {@link TokenChip}. */
  render?: (props: TokenChipProps) => Element;
  look?: TokenLook;
}

/** The value index of a chip and its rectangle, in content coordinates. */
interface ChipBox extends TokenPlace {
  x: number;
  y: number;
  width: number;
}

/**
 * Atomic inline tokens. A token is one character of the value, so the caret steps over it, a
 * selection takes all of it or none, and Backspace deletes it whole; the field makes room for its
 * chip and draws it. The arrows select a token before they step past it: OK then activates it, and
 * its preview shows. A field that cannot hold tokens (see `tokenSupport`) is left as it is.
 */
export function tokens(options: TokensOptions): TextFieldExtension {
  return (field, props, place, view) => {
    const reason = untrack(() => tokenSupport(props));
    if (reason) {
      console.warn(`tv-ui: tokens: ${reason}`);
      return;
    }
    const { table } = options;
    const look = () => options.look ?? {};
    const measureText = useMeasureText();
    const bounds = useBounds();
    const host = useHost();
    const focus = useFocus();

    // Room for a chip: as many spaces as it is wide, so the text the field draws (with spaces in the
    // tokens' places) lines up with the caret and the selection, which measure the tokens as chips.
    const space = () => view.measure(" ") || 1;
    const chipFont = () => look().fontSize ?? Math.round(view.lineHeight() * 0.6);
    const spaces = (token: TextToken) => {
      const w = measureText(token.label, { fontFamily: look().fontFamily, fontSize: chipFont() }) + 2 * (look().padding ?? 8);
      return Math.max(1, Math.ceil(w / space()));
    };
    const measure = view.measure;
    view.measure = (text) => {
      let rest = "";
      let width = 0;
      for (const ch of text) {
        const token = isTokenChar(ch) ? table.tokenOf(ch) : undefined;
        if (token) width += spaces(token) * space();
        else rest += ch;
      }
      return measure(rest) + width;
    };
    const lines = field.lines;
    field.lines = () =>
      lines().map((line) => ({
        ...line,
        text: line.text.replace(/[-]/g, (ch) => {
          const token = table.tokenOf(ch);
          return token ? " ".repeat(spaces(token)) : "";
        }),
      }));

    // The chips, where the field drew room for them.
    const chips = createMemo<ChipBox[]>(() => {
      const out: ChipBox[] = [];
      lines().forEach((line, row) => {
        for (let d = 0; d < line.text.length; d++) {
          const token = isTokenChar(line.text[d]!) ? table.tokenOf(line.text[d]!) : undefined;
          if (token)
            out.push({ index: line.start + d, token, x: view.measure(line.text.slice(0, d)), y: row * view.lineHeight(), width: spaces(token) * space() });
        }
      });
      return out;
    });
    const selected = () => selectedToken(field.value(), field.selection(), table);
    const inset = () => Math.round(view.lineHeight() * 0.1);
    const Chip = options.render ?? TokenChip;
    field.layer = (
      <For each={chips()}>
        {(chip) => (
          <Box x={chip.x - field.scroll().x} y={chip.y - field.scroll().y + inset()}>
            <Chip
              token={chip.token}
              width={chip.width}
              height={view.lineHeight() - 2 * inset()}
              selected={selected()?.index === chip.index}
              look={{ ...look(), fontSize: chipFont() }}
            />
          </Box>
        )}
      </For>
    );
    const chipAt = (x: number, y: number) => {
      const s = field.scroll();
      return chips().find((c) => x + s.x >= c.x && x + s.x < c.x + c.width && y + s.y >= c.y && y + s.y < c.y + view.lineHeight());
    };

    // The field's node, to place the overlays and to give focus back.
    let node: HostNode | undefined;
    const ref = (field.focusable.ref ?? (props as { ref?: unknown }).ref) as ((n: HostNode) => void) | undefined;
    field.focusable.ref = (n: HostNode) => {
      node = n;
      ref?.(n);
    };
    const toStage = (x: number, y: number) => {
      const b = node ? bounds(node) : null;
      if (!b) return null;
      const o = place.origin?.() ?? { x: 0, y: 0 };
      const s = field.scroll();
      return { x: b.x + o.x + x - s.x, y: b.y + o.y + y - s.y };
    };

    // Suggestions after a trigger.
    const [suggestions, setSuggestions] = createSignal<{ items: readonly TextToken[]; from: number; to: number } | null>(null);
    const [active, setActive] = createSignal(0);
    let asked = 0;
    let dismissed = -1;
    createEffect(
      () => (field.editing() ? ([field.value(), field.selection()] as const) : null),
      (state) => {
        if (!state) return void setSuggestions(null);
        const [value, selection] = state;
        const caret = selection.focus;
        for (const trigger of options.triggers ?? []) {
          const q = selection.anchor === caret ? tokenQuery(value, caret, trigger.char ?? "@", { spaces: trigger.spaces }) : null;
          if (!q) continue;
          if (q.start === dismissed) return void setSuggestions(null);
          const ticket = ++asked;
          void Promise.resolve(trigger.suggest(q.query)).then((items) => {
            if (ticket !== asked) return;
            setActive(0);
            setSuggestions(items.length ? { items: items.slice(0, trigger.max ?? 6), from: q.start, to: q.end } : null);
          });
          return;
        }
        asked++;
        dismissed = -1;
        setSuggestions(null);
      },
    );
    function choose(token: TextToken) {
      const s = untrack(suggestions);
      if (!s) return;
      const out = insertToken(field.value(), s.from, s.to, token, table);
      setSuggestions(null);
      field.setValue(out.value);
      field.select({ anchor: out.caret, focus: out.caret });
      if (node) focus(node);
    }

    // Typed text into tokens.
    if (options.derive?.length) {
      createEffect(
        () => [field.value(), field.selection().focus] as const,
        ([value, caret]) => {
          const out = deriveTokens(value, caret, options.derive!, table);
          if (!out) return;
          field.setValue(out.value);
          if (field.editing()) field.select({ anchor: out.caret, focus: out.caret });
        },
      );
    }

    // Keys: the suggestions take the arrows, Enter, Tab and Escape while they show; the arrows select
    // a token before they step past it; OK activates a selected token.
    const onKeyDown = field.onKeyDown;
    field.onKeyDown = (e) => {
      const s = suggestions();
      if (s && field.editing()) {
        const n = s.items.length;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          setActive((i) => (i + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
          return true;
        }
        if (e.key === "Enter" || e.key === "Tab") {
          choose(s.items[active()]!);
          return true;
        }
        if (e.key === "Escape" || e.key === "Back") {
          dismissed = s.from;
          setSuggestions(null);
          return true;
        }
      }
      if (field.editing() && !e.shift && !e.ctrl && !e.alt && !e.meta && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        const { anchor, focus: at } = field.selection();
        const next = e.key === "ArrowRight" ? at : at - 1;
        if (anchor === at && isTokenChar(field.value()[next] ?? "") && table.tokenOf(field.value()[next]!)) {
          field.select({ anchor: at, focus: e.key === "ArrowRight" ? at + 1 : next });
          return true;
        }
      }
      const picked = selected();
      if (picked && options.onActivate && (e.key === "Enter" || e.key === " ") && field.editing()) {
        options.onActivate(picked.token, picked.index);
        return true;
      }
      return onKeyDown(e);
    };

    // A click or a tap on a chip selects its token and activates it.
    const onPointerDown = field.onPointerDown;
    field.onPointerDown = (e) => {
      const chip = e.clicks === 1 && !e.shift ? chipAt(e.x, e.y) : undefined;
      if (!chip) return onPointerDown(e);
      if (!field.editing()) field.startEditing({ anchor: chip.index, focus: chip.index + 1 });
      else field.select({ anchor: chip.index, focus: chip.index + 1 });
      options.onActivate?.(chip.token, chip.index);
      return true;
    };

    // Focus moving to a suggestion (a pointer over it) does not end editing.
    const onFocusChange = field.onFocusChange;
    field.onFocusChange = (focused) => {
      if (focused || !untrack(suggestions)) onFocusChange(focused);
    };

    // The preview: for the chip under the pointer, else for the selected token.
    const [hovered, setHovered] = createSignal<ChipBox | null>(null);
    const onHover = field.focusable.onHover;
    field.focusable.onHover = (e) => {
      onHover?.(e);
      const o = place.origin?.() ?? { x: 0, y: 0 };
      setHovered(e ? (chipAt(e.x - o.x, e.y - o.y) ?? null) : null);
    };
    const previewed = () => hovered() ?? (field.editing() ? chips().find((c) => c.index === selected()?.index) : undefined);
    const card = (children: Element, x: number, y: number, width: number, height: number, onPressOutside: () => void, holdScroll = false) => {
      // It goes along when the field moves (a page that scrolls, a resize).
      const drift = followDrift(host, node);
      return (
        <Overlay x={x + drift().x} y={y + drift().y} width={width} height={height} anchor={node} holdScroll={holdScroll} onPressOutside={onPressOutside}>
          <Box width={width} height={height} radius={look().radius ?? 8} color={look().menuColor ?? "#262626ff"} border={look().border}>
            {children}
          </Box>
        </Overlay>
      );
    };
    const fontSize = () => Math.round(view.lineHeight() * 0.6);
    const row = () => Math.round(view.lineHeight() * 1.2);
    const text = (label: string, color?: Color) => (
      <Text fontFamily={look().fontFamily} fontSize={fontSize()} color={color ?? look().menuTextColor ?? "#fafafaff"}>
        {label}
      </Text>
    );
    const width = (label: string) => measureText(label, { fontFamily: look().fontFamily, fontSize: fontSize() }) + 2 * (look().padding ?? 8) + 16;

    const preview = createMemo(() => {
      if (!options.preview) return null;
      const chip = previewed();
      const content = chip ? options.preview(chip.token) : null;
      const at = chip && content != null ? toStage(chip.x, chip.y) : null;
      if (!chip || content == null || !at) return null;
      const w = typeof content === "string" ? width(content) : 400;
      const h = typeof content === "string" ? row() : 200;
      return untrack(() =>
        card(
          <Box x={16} width={w - 16} height={h} direction="row" align="center">
            {typeof content === "string" ? text(content) : content}
          </Box>,
          Math.max(0, at.x + chip.width / 2 - w / 2),
          Math.max(0, at.y - h - 8),
          w,
          h,
          () => setHovered(null),
        ),
      );
    });

    const list = createMemo(() => {
      const s = suggestions();
      const c = s ? field.caret() : null;
      const at = c ? toStage(c.x, c.y + c.height) : null;
      if (!s || !at) return null;
      const w = Math.max(...s.items.map((t) => width(t.label)), 240);
      const pad = 8;
      const h = s.items.length * row() + 2 * pad;
      return untrack(() =>
        card(
          <Box x={pad} y={pad} width={w - 2 * pad} height={h - 2 * pad} direction="column">
            {s.items.map((token, i) => (
              <Focusable
                label={token.label}
                width={w - 2 * pad}
                height={row()}
                direction="row"
                align="center"
                padding={[0, 12]}
                radius={Math.max(0, (look().radius ?? 8) - 2)}
                // A style sheet, so the pointer's hover look (the theme's) reaches the row.
                style={{ color: active() === i ? (look().activeColor ?? "#3b82f6ff") : "#00000000" }}
                onFocusChange={(on) => on && setActive(i)}
                onKeyDown={(e) => field.onKeyDown(e)}
                onPress={() => choose(token)}
              >
                {text(token.label)}
              </Focusable>
            ))}
          </Box>,
          at.x,
          at.y + 4,
          w,
          h,
          () => setSuggestions(null),
          true,
        ),
      );
    });
    // The overlays live with the field.
    createEffect(
      () => [list(), preview()],
      () => {},
    );
    // A token character the table does not know (from a paste, the platform's keyboard) is dropped:
    // text from outside cannot forge a token. One it knows stays: copying between fields that share
    // the table keeps the tokens.
    createEffect(
      () => field.value(),
      (value) => {
        let caret = field.selection().focus;
        let out = "";
        for (let i = 0; i < value.length; i++) {
          if (isTokenChar(value[i]!) && !table.tokenOf(value[i]!)) {
            if (i < caret) caret--;
          } else out += value[i];
        }
        if (out === value) return;
        field.setValue(out);
        if (field.editing()) field.select({ anchor: caret, focus: caret });
      },
    );
  };
}

/** A value with tokens shown outside a field: a sent message, a saved note. */
export interface TokenTextProps {
  value: string;
  table: TokenTable;
  fontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
  textColor?: Color;
  look?: TokenLook;
  render?: (props: TokenChipProps) => Element;
}

/** Draws a value with its tokens as chips, on one line: text runs and chips in a row. */
export function TokenText(props: TokenTextProps): Element {
  const measureText = useMeasureText();
  const fontSize = () => props.fontSize ?? 30;
  const lineHeight = () => props.lineHeight ?? Math.round((fontSize() * 4) / 3);
  const chipFont = () => props.look?.fontSize ?? Math.round(lineHeight() * 0.6);
  const Chip = props.render ?? TokenChip;
  return (
    <Box direction="row" align="center" height={lineHeight()} gap={4}>
      {toSegments(props.value, props.table).map((segment) =>
        typeof segment === "string" ? (
          <Text fontFamily={props.fontFamily} fontSize={fontSize()} color={props.textColor}>
            {segment}
          </Text>
        ) : (
          <Chip
            token={segment}
            width={measureText(segment.label, { fontFamily: props.look?.fontFamily, fontSize: chipFont() }) + 2 * (props.look?.padding ?? 8)}
            height={lineHeight() - 2 * Math.round(lineHeight() * 0.1)}
            look={{ ...props.look, fontSize: chipFont() }}
          />
        ),
      )}
    </Box>
  );
}
