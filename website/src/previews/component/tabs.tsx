// Live versions of the examples on docs/component/tabs.
import { createSignal } from "solid-js";
import { Button, List, Tabs, Text, useTheme, type TabItem } from "@tv-ui/component";
import { tabsIndicator } from "@tv-ui/component/tabs/indicator";

const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "shows", label: "Shows" },
  { value: "kids", label: "Kids", disabled: true },
  { value: "live", label: "Live TV" },
];

export const usage = () => <Tabs autofocus items={items} />;

export const variants = () => (
  <List orientation="vertical" gap={40}>
    <Tabs autofocus items={items.slice(0, 3)} variant="underline" />
    <Tabs items={items.slice(0, 3)} variant="pill" />
    <Tabs items={items.slice(0, 3)} variant="segmented" />
    <Tabs items={items.slice(0, 3)} variant="outline" />
    <Tabs items={items.slice(0, 3)} variant="chip" />
    <Tabs items={items.slice(0, 3)} variant="nav" />
  </List>
);

export const sizes = () => (
  <List orientation="vertical" gap={40}>
    <Tabs autofocus items={items.slice(0, 3)} variant="pill" size="sm" />
    <Tabs items={items.slice(0, 3)} variant="pill" size="md" />
    <Tabs items={items.slice(0, 3)} variant="pill" size="lg" />
  </List>
);

const withBadges: TabItem[] = [
  { value: "all", label: "All" },
  { value: "downloads", label: "Downloads", badge: 3 },
  { value: "new", label: "New", badge: "12" },
  { value: "rented", label: "Rented", disabled: true },
];

export const badges = () => (
  <List orientation="vertical" gap={40}>
    <Tabs autofocus variant="pill" items={withBadges} />
    <Tabs variant="segmented" items={withBadges} />
  </List>
);

export const panels = () => {
  const theme = useTheme();
  const [value, setValue] = createSignal("movies");
  return (
    <List orientation="vertical" gap={48}>
      <Tabs autofocus items={items} value={value()} onValueChange={setValue} />
      <List>
        {[1, 2, 3, 4].map((n) => (
          <Button variant="secondary" width={300} height={170}>{`${items.find((i) => i.value === value())!.label} ${n}`}</Button>
        ))}
      </List>
      <Text fontFamily={theme.typography.fontFamily} fontSize={24} color={theme.colors.mutedForeground}>
        Down goes to the row, Up comes back to the selected tab
      </Text>
    </List>
  );
};

export const automatic = () => {
  const theme = useTheme();
  const [value, setValue] = createSignal("home");
  return (
    <List orientation="vertical" gap={40}>
      <Tabs autofocus variant="segmented" items={items} activation="automatic" activationDelay={300} value={value()} onValueChange={setValue} />
      <Text fontFamily={theme.typography.fontFamily} fontSize={30} color={theme.colors.mutedForeground}>{`Showing ${value()}`}</Text>
    </List>
  );
};

export const scrolling = () => (
  <Tabs
    autofocus
    width={1600}
    maxTabWidth={260}
    items={["News", "Sports", "Documentaries and nature", "Comedy", "Drama", "Science fiction and fantasy", "Horror", "Music", "Travel", "Cooking"].map((label) => ({
      value: label,
      label,
    }))}
  />
);

export const prefixSuffix = () => (
  <Tabs
    autofocus
    items={items.slice(0, 3)}
    prefix={<Button variant="ghost">Back</Button>}
    suffix={<Button variant="secondary">Search</Button>}
  />
);

// The same bar twice: the default selection jumps to the new tab, `tabsIndicator()` slides it there,
// each label taking the selected ink as the fill covers half of it. Selection follows focus, so the
// arrows alone show the difference. The last bar scrolls its tabs (a `width` and `clip`): the indicator
// scrolls with them. "Slow motion" runs every slide over 2 seconds, to watch the labels' ink turn.
export const sliding = () => {
  const theme = useTheme();
  const [slow, setSlow] = createSignal(false);
  const caption = (text: string) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={24} color={theme.colors.mutedForeground}>
      {text}
    </Text>
  );
  // Read as each slide starts: the indicator reads its options reactively.
  const slide = () =>
    tabsIndicator({
      get motion() {
        return slow() ? { duration: 2000, easing: "ease-out" as const } : undefined;
      },
    });
  const bar = items.slice(0, 3).concat(items[4]!);
  const many = ["News", "Sports", "Documentaries", "Comedy", "Drama", "Science fiction", "Horror", "Music", "Travel"].map((label) => ({ value: label, label }));
  return (
    <List orientation="vertical" gap={24}>
      <Button autofocus variant="secondary" onPress={() => setSlow((s) => !s)}>
        {slow() ? "Slow motion: on" : "Slow motion: off"}
      </Button>
      {caption("Default: the selection jumps")}
      <Tabs variant="pill" activation="automatic" items={bar} />
      {caption("indicator={tabsIndicator()}: it slides")}
      <Tabs variant="pill" activation="automatic" items={bar} indicator={slide()} />
      <Tabs variant="segmented" activation="automatic" items={bar} indicator={slide()} />
      <Tabs variant="underline" activation="automatic" items={bar} indicator={slide()} />
      {caption("A bar that scrolls its tabs")}
      <Tabs variant="pill" activation="automatic" width={900} clip items={many} indicator={slide()} />
    </List>
  );
};
