// Live versions of the examples on docs/base/tabs.
import { createSignal } from "solid-js";
import { Box, Button, List, Tabs, Text, type TabItem } from "@tv-ui/base";
import { tabsIndicator } from "@tv-ui/base/tabs/indicator";
import { useLook, usePalette, type Palette } from "./look";

const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "shows", label: "Shows" },
  { value: "kids", label: "Kids", disabled: true },
  { value: "live", label: "Live TV" },
];

// One look for every example: the selected tab ($pressed) filled, the focused one ringed.
const tab = (p: Palette) =>
  ({
    ...useLook(p),
    justify: "start",
    height: 64,
    padding: [0, 28],
    color: "#00000000",
    $pressed: { color: p.accent },
  }) as const;

export const usage = () => {
  const p = usePalette();
  return <Tabs autofocus items={items} gap={8} tabStyle={tab(p)} textColor={p.text} selectedTextColor={p.onAccent} />;
};

export const panels = () => {
  const p = usePalette();
  const [value, setValue] = createSignal("home");
  return (
    <List orientation="vertical" gap={40}>
      <Tabs autofocus items={items} value={value()} onValueChange={setValue} gap={8} tabStyle={tab(p)} textColor={p.text} selectedTextColor={p.onAccent} />
      <List gap={24}>
        {[1, 2, 3].map((n) => (
          <Button label={`${value()} ${n}`} width={320} height={180} style={useLook(p)}>
            <Text fontSize={30} color={p.text}>{`${value()} ${n}`}</Text>
          </Button>
        ))}
      </List>
    </List>
  );
};

export const automatic = () => {
  const p = usePalette();
  const [value, setValue] = createSignal("home");
  return (
    <List orientation="vertical" gap={40}>
      <Tabs
        autofocus
        items={items}
        activation="automatic"
        activationDelay={300}
        value={value()}
        onValueChange={setValue}
        gap={8}
        tabStyle={tab(p)}
        textColor={p.text}
        selectedTextColor={p.onAccent}
      />
      <Text fontSize={30} color={p.subtle}>{`Showing: ${value()}`}</Text>
    </List>
  );
};

export const custom = () => {
  const p = usePalette();
  return (
    <Tabs
      autofocus
      items={[
        { value: "inbox", label: "Inbox", badge: 4 },
        { value: "sent", label: "Sent" },
        { value: "drafts", label: "Drafts", badge: 1 },
      ]}
      gap={8}
      tabStyle={(s) => ({
        ...useLook(p),
        justify: "start",
        height: 72,
        padding: [0, 24],
        gap: 12,
        color: s.selected ? p.text : p.fill,
      })}
      tab={(item, state) => (
        <>
          <Text fontSize={30} color={state().selected ? p.stage : p.text}>
            {item.label}
          </Text>
          {item.badge !== undefined && (
            <Box width={40} height={40} radius={20} color="#dc2626ff" direction="row" justify="center" align="center">
              <Text fontSize={24} color={p.onAccent}>
                {String(item.badge)}
              </Text>
            </Box>
          )}
        </>
      )}
    />
  );
};

export const prefixSuffix = () => {
  const p = usePalette();
  return (
    <Tabs
      autofocus
      items={items.slice(0, 3)}
      gap={8}
      tabStyle={tab(p)}
      textColor={p.text}
      selectedTextColor={p.onAccent}
      prefix={
        <Button label="Back" width={64} height={64} style={useLook(p)}>
          <Text fontSize={30} color={p.text}>
            &lt;
          </Text>
        </Button>
      }
      suffix={
        <Button label="Search" width={140} height={64} style={useLook(p)}>
          <Text fontSize={30} color={p.text}>
            Search
          </Text>
        </Button>
      }
    />
  );
};

export const vertical = () => {
  const p = usePalette();
  return (
    <Tabs
      autofocus
      orientation="vertical"
      items={items}
      gap={8}
      tabStyle={{ ...tab(p), width: 320, justify: "start" }}
      textColor={p.text}
      selectedTextColor={p.onAccent}
    />
  );
};

// The selected look drawn once by the indicator, sliding from tab to tab; the tabs keep only their
// focus look. Above it, the same bar with each tab's own selected fill, which jumps.
export const indicator = () => {
  const p = usePalette();
  const plain = { ...tab(p), $pressed: {} };
  return (
    <List orientation="vertical" gap={40}>
      <Tabs autofocus items={items} activation="automatic" gap={8} tabStyle={tab(p)} textColor={p.text} selectedTextColor={p.onAccent} />
      <Tabs
        items={items}
        activation="automatic"
        gap={8}
        tabStyle={plain}
        textColor={p.text}
        selectedTextColor={p.onAccent}
        indicator={tabsIndicator({ color: p.accent, radius: 12 })}
      />
    </List>
  );
};
