// Live versions of the examples on docs/component/keyboard.
import { For, createSignal } from "solid-js";
import {
  Box,
  Button,
  Input,
  Keyboard,
  List,
  Text,
  actionKey,
  chars,
  createKeyboardTarget,
  qwertyLayout,
  symbolsLayout,
  symbolsMoreLayout,
  useTheme,
  type KeyboardLayout,
} from "@tv-ui/component";
import {
  alphabetLayout,
  alphanumericGridLayout,
  emailLayout,
  germanLayout,
  numericLayout,
  phoneLayout,
  pinLayout,
  compactVietnameseLayouts,
  searchLayout,
  spanishLayout,
  urlLayout,
  vietnameseLayout,
} from "@tv-ui/component/keyboard/layouts";
import { withKeyIcons } from "@tv-ui/component/keyboard/icons";

function Caption(props: { children: string }) {
  const theme = useTheme();
  return (
    <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.children}
    </Text>
  );
}

/** An Input and a Keyboard bound to it, in a vertical list: Up from the top row reaches the field. */
function Bound(props: { label: string; placeholder?: string; layouts?: readonly KeyboardLayout[]; defaultValue?: string; masked?: boolean }) {
  const target = createKeyboardTarget();
  const [sent, setSent] = createSignal("");
  return (
    <List orientation="vertical" gap={24}>
      <Input
        label={props.label}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue}
        masked={props.masked}
        width={872}
        extensions={[target.input]}
        onSubmit={(value) => setSent(value)}
      />
      <Keyboard autofocus target={target} layouts={props.layouts} />
      <Caption>{sent() ? `Submitted: ${sent()}` : "Done submits the field."}</Caption>
    </List>
  );
}

export const usage = () => <Bound label="Name" placeholder="Type with the remote" />;

export const alphabet = () => <Bound label="Name" placeholder="A to Z" layouts={[alphabetLayout, symbolsLayout, symbolsMoreLayout]} />;

export const grid = () => {
  const target = createKeyboardTarget();
  return (
    <List orientation="vertical" gap={24}>
      <Input label="Search" placeholder="Titles, people, genres" width={1096} extensions={[target.input]} />
      <Keyboard autofocus target={target} variant="outline" size="lg" panel={false} layouts={[alphanumericGridLayout, symbolsLayout, symbolsMoreLayout]} />
    </List>
  );
};

export const symbols = () => {
  const target = createKeyboardTarget();
  return (
    <List orientation="vertical" gap={24}>
      <Input label="Password" width={872} masked extensions={[target.input]} />
      <Keyboard autofocus target={target} defaultLayout="123" />
    </List>
  );
};

export const numberPads = () => {
  const pads = [
    { name: "numericLayout", layout: numericLayout },
    { name: "pinLayout", layout: pinLayout },
    { name: "phoneLayout", layout: phoneLayout },
  ];
  return (
    <List gap={64} autofocus>
      <For each={pads}>
        {(pad) => {
          const [value, setValue] = createSignal("");
          return (
            <Box direction="column" gap={16} width={280}>
              <Caption>{pad.name}</Caption>
              <Keyboard layouts={[pad.layout]} value={value()} onValueChange={setValue} />
              <Caption>{pad.layout === pinLayout ? "•".repeat(value().length) || "Enter a PIN" : value() || "Type a number"}</Caption>
            </Box>
          );
        }}
      </For>
    </List>
  );
};

export const email = () => <Bound label="Email" placeholder="you@example.com" layouts={[emailLayout, symbolsLayout, symbolsMoreLayout]} />;

export const url = () => <Bound label="Web address" defaultValue="" placeholder="https://" layouts={[urlLayout, symbolsLayout, symbolsMoreLayout]} />;

export const search = () => {
  const titles = ["Northern Line", "Night Shift", "Ocean Deep", "Orbit", "Paper Moon", "Silent Hills", "Northbound"];
  const [query, setQuery] = createSignal("");
  const found = () => titles.filter((t) => t.toLowerCase().includes(query().toLowerCase())).slice(0, 6);
  return (
    <Box direction="row" gap={64}>
      <Keyboard autofocus layouts={[searchLayout]} value={query()} onValueChange={setQuery} />
      <Box direction="column" gap={16}>
        <Text fontSize={40}>{query() ? `“${query()}”` : "Search"}</Text>
        <For each={found()}>{(title) => <Caption>{title}</Caption>}</For>
      </Box>
    </Box>
  );
};

export const compact = () => {
  const [query, setQuery] = createSignal("");
  return (
    <Box direction="row" gap={64}>
      <Keyboard autofocus layouts={compactVietnameseLayouts.map(withKeyIcons)} value={query()} onValueChange={setQuery} />
      <Text fontSize={40}>{query() ? `“${query()}”` : "Tìm kiếm"}</Text>
    </Box>
  );
};

export const vietnamese = () => <Bound label="Tên phim" placeholder="Gõ chữ rồi chọn dấu" layouts={[vietnameseLayout, symbolsLayout, symbolsMoreLayout]} />;

export const locales = () => {
  const sets: Record<string, KeyboardLayout> = { English: qwertyLayout, Español: spanishLayout, Deutsch: germanLayout, "Tiếng Việt": vietnameseLayout };
  const [locale, setLocale] = createSignal("Español");
  const target = createKeyboardTarget();
  return (
    <List orientation="vertical" gap={24}>
      <List gap={16}>
        <For each={Object.keys(sets)}>{(name) => <Button size="sm" variant={locale() === name ? "primary" : "secondary"} label={name} onPress={() => setLocale(name)}>{name}</Button>}</For>
      </List>
      <Input label="Text" width={952} extensions={[target.input]} />
      <Keyboard autofocus size="sm" target={target} layouts={[sets[locale()]!, symbolsLayout, symbolsMoreLayout]} />
    </List>
  );
};

// A layout of your own is data: rows of keys. Here, a hex color keyboard.
const hexLayout: KeyboardLayout = {
  id: "hex",
  name: "Hex color",
  rows: [
    chars("0123", "0123"),
    chars("4567", "4567"),
    chars("89ab", "89AB"),
    chars("cdef", "CDEF"),
    [actionKey({ type: "backspace" }, 2), actionKey({ type: "enter" }, 2, "Apply", "Apply")],
  ],
};

export const custom = () => {
  const [hex, setHex] = createSignal("3b82f6");
  const [applied, setApplied] = createSignal("3b82f6");
  const valid = () => /^[0-9a-f]{6}$/i.test(applied());
  return (
    <Box direction="row" gap={64} align="center">
      <Keyboard autofocus layouts={[hexLayout]} value={hex()} onValueChange={(v) => setHex(v.slice(0, 6))} onSubmit={setApplied} />
      <Box direction="column" gap={16}>
        <Box width={240} height={160} radius={20} color={valid() ? (`#${applied()}ff` as `#${string}`) : "#00000000"} />
        <Text fontSize={40}>{`#${hex()}`}</Text>
        <Caption>Apply sets the color.</Caption>
      </Box>
    </Box>
  );
};

// Keys of different widths and rows of different lengths, to try Up and Down by the keys' centers.
const unevenLayout: KeyboardLayout = {
  id: "uneven",
  name: "Uneven rows",
  rows: [
    chars("abcdef"),
    chars("ghij"),
    [actionKey({ type: "shift" }, 1.5), ...chars("k"), actionKey({ type: "backspace" }, 2)],
    [actionKey({ type: "space" }, 4), ...chars("x")],
  ],
};

export const focus = () => {
  const theme = useTheme();
  return (
    <Box direction="row" gap={64} align="center">
      <Keyboard
        autofocus
        layouts={[unevenLayout]}
        renderKey={(key) => (
          <Box width={key.width} height={key.height}>
            <Box width={key.width} height={key.height} direction="row" justify="center" align="center">
              <Text fontSize={key.character ? 30 : 22} color={key.active ? theme.colors.primaryForeground : theme.colors.foreground}>
                {key.label}
              </Text>
            </Box>
            {/* A tick at the key's center: Up and Down go to the key under it, or else the nearest tick. */}
            <Box x={Math.round(key.width / 2) - 1} y={key.height - 14} width={2} height={10} color={theme.colors.ring} />
          </Box>
        )}
      />
      <Box direction="column" gap={12} width={560}>
        <Caption>Up and Down go to the key under the center, else the nearest.</Caption>
        <Caption>From Space, Up goes to k, wherever focus came from.</Caption>
        <Caption>Left and Right stay in the row.</Caption>
      </Box>
    </Box>
  );
};

export const sizes = () => (
  <List gap={48} autofocus align="end">
    <Keyboard size="sm" layouts={[pinLayout]} />
    <Keyboard layouts={[pinLayout]} />
    <Keyboard size="lg" layouts={[pinLayout]} />
  </List>
);

export const standalone = () => {
  const [value, setValue] = createSignal("");
  const [last, setLast] = createSignal("");
  return (
    <Box direction="column" gap={24}>
      <Text fontSize={40}>{value() || " "}</Text>
      <Keyboard autofocus value={value()} onValueChange={setValue} onKey={(key) => void setLast(key.spoken ?? (key.action.type === "char" ? key.action.text : key.action.type))} />
      <Caption>{last() ? `Last key: ${last()}` : "onKey hears every key."}</Caption>
    </Box>
  );
};
