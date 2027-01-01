import { For, Repeat, createSignal } from "solid-js";
import { Focusable, List, Text, useTheme, type HostKeyEvent } from "@tv-ui/component";
import { isBack, rowStyle, textOf, useRowFocus } from "../shared/style";

export interface OnScreenKeyboardProps {
  /** A character key: append it to the query. */
  onInput: (char: string) => void;
  /** The Delete key, and Backspace on a hardware keyboard. */
  onDelete?: () => void;
  /** The Clear key. */
  onClear?: () => void;
  /** Back or Escape on any key. */
  onBack?: () => void;
  /** The characters, in order. Default `a`–`z` then `0`–`9`. */
  keys?: string;
  /** Keys per row. Default 6. */
  columns?: number;
  /** Size of a character key. Default 72. */
  keySize?: number;
  /** Typing on a hardware keyboard while a key has focus also types. Default `true`. */
  hardwareTyping?: boolean;
  autofocus?: boolean;
}

/** The keys a focused key of the keyboard handles besides OK: Back, and a hardware keyboard's letters and Backspace. */
export function typingKeys(props: Pick<OnScreenKeyboardProps, "onInput" | "onDelete" | "onBack" | "hardwareTyping">) {
  return (e: HostKeyEvent): boolean => {
    if (isBack(e.key) && props.onBack) {
      props.onBack();
      return true;
    }
    if (props.hardwareTyping === false || e.ctrl || e.meta || e.alt) return false;
    if (e.key === "Backspace") props.onDelete?.();
    else if (e.key.length === 1) props.onInput(e.key === " " ? " " : e.key.toLowerCase());
    else return false;
    return true;
  };
}

const DEFAULT_KEYS = "abcdefghijklmnopqrstuvwxyz0123456789";

/**
 * A grid of character keys with Space, Delete and Clear, for typing a search with the remote. The
 * arrows move in two dimensions (Up and Down keep the column); Enter types the focused key. A
 * hardware keyboard types too, while a key has focus.
 */
export function OnScreenKeyboard(props: OnScreenKeyboardProps) {
  const theme = useTheme();
  const size = () => props.keySize ?? 72;
  const gap = theme.spacing.xs;
  const columns = () => props.columns ?? 6;
  const chars = () => [...(props.keys ?? DEFAULT_KEYS)];
  // Rows and keys are kept by place: new `keys` (another layout, upper case) relabel the keys
  // already made, so the focused key keeps its node and the focus.
  const rowOf = (r: number) => chars().slice(r * columns(), (r + 1) * columns());
  const [column, setColumn] = createSignal(0);
  const text = textOf(theme, "md");
  const rowWidth = () => columns() * size() + (columns() - 1) * gap;
  const actionWidth = () => Math.floor((rowWidth() - 2 * gap) / 3);
  const keyDown = typingKeys(props);
  const key = (label: () => string, width: number, onPress: () => void, spoken = label, col?: number) => {
    const look = useRowFocus(theme);
    return (
    <Focusable
      style={rowStyle(theme, { width, height: size(), direction: "row", justify: "center", align: "center", radius: theme.radius.sm }, theme.colors.secondary)}
      label={spoken()}
      onPress={onPress}
      onKeyDown={keyDown}
      onFocusChange={(focused) => {
        look.focus(focused);
        if (focused && col !== undefined) setColumn(col);
      }}
    >
      <Text {...text} color={look.ink(text.color!)}>{label()}</Text>
    </Focusable>
    );
  };
  return (
    <List orientation="vertical" gap={gap} width={rowWidth()} autofocus={props.autofocus}>
      <Repeat count={Math.ceil(chars().length / columns())}>
        {(r) => (
          <List orientation="horizontal" gap={gap} height={size()} selected={Math.min(column(), rowOf(r).length - 1)} enter="place">
            <For each={rowOf(r)} keyed={false}>
              {(char, c) => key(() => char().toUpperCase(), size(), () => props.onInput(char()), char, c)}
            </For>
          </List>
        )}
      </Repeat>
      <List orientation="horizontal" gap={gap} height={size()}>
        {key(() => "Space", actionWidth(), () => props.onInput(" "))}
        {key(() => "Delete", actionWidth(), () => props.onDelete?.())}
        {key(() => "Clear", actionWidth(), () => props.onClear?.())}
      </List>
    </List>
  );
}
