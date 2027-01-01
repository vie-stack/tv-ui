import { createRoot, createSignal, flush, type Element } from "solid-js";
import { expect, test } from "vitest";
import { mount, TestNode } from "@tv-ui/adapter-test";
import {
  Alert,
  Avatar,
  Badge,
  Collapsible,
  Empty,
  NumberInput,
  OtpInput,
  Rating,
  Sidebar,
  Spinner,
  Stepper,
  TreeView,
  Image,
  Box,
  Button,
  Checkbox,
  Dialog,
  Input,
  List,
  Pagination,
  Progress,
  RadioGroup,
  Select,
  Skeleton,
  Slider,
  Switch,
  Tabs,
  Tag,
  Text,
  ThemeProvider,
  darkTheme,
  lightTheme,
  type ThemeTokens,
  useTheme,
} from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";
import { Card } from "./card";
import { ContentRail } from "./rail";
import { NavLayout } from "./nav-layout";
import { navDrawer } from "./nav-layout/drawer";
import { SettingsList } from "./settings-list";
import { TitleDetail } from "./title-detail";
import { RailSkeleton, HeroSkeleton, GridSkeleton } from "./skeleton";
import { CardGrid } from "./grid";
import { SearchPanel } from "./search";
import { HeroBanner } from "./hero";
import { ErrorState, EmptyState } from "./states";
import { focusMask } from "@tv-ui/component/list/focus-mask";

const items = [1, 2, 3].map((i) => ({ id: `m${i}`, title: `Movie ${i}`, image: `m${i}.png` }));

/** Most of the kit on one screen, with a dialog open over it. */
function Gallery(): Element {
  const theme = useTheme();
  return (
    <Box>
      <List orientation="vertical">
        <Button autofocus>Play</Button>
        <Button variant="secondary">Details</Button>
        <Tag>Drama</Tag>
        <Switch label="Show FPS" />
        <Checkbox label="Subtitles" />
        <RadioGroup value="dark" options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} />
        <Tabs value="info" items={[{ value: "info", label: "Info" }, { value: "cast", label: "Cast" }]} />
        <Input label="Search" />
        <Select label="Audio" value="en" items={[{ value: "en", label: "English" }, { value: "vi", label: "Vietnamese" }]} />
        <Slider label="Volume" value={4} min={0} max={10} />
        <Pagination total={5} page={2} />
        <Progress value={40} />
        <Badge>New</Badge>
        <Alert title="Offline" />
        <Skeleton width={200} height={40} />
        <Text>Plain text</Text>
        <Card item={items[0]!} />
        <ContentRail title="Popular" items={items} x={theme.spacing.xl} />
        <SettingsList x={theme.spacing.xl} items={[{ id: "a", label: "Autoplay", kind: "toggle", value: true, onChange: () => {} }]} />
        <TitleDetail title="A movie" description="About it" />
        <RailSkeleton />
        <HeroSkeleton />
        <OtpInput length={4} />
        <NumberInput label="Seats" value={2} />
        <Sidebar items={[{ value: "a", label: "Library" }, { value: "b", label: "Downloads" }]} />
        <TreeView items={[{ value: "a", label: "Root", items: [{ value: "b", label: "Leaf" }] }]} />
        <Rating value={3} />
        <Stepper steps={[{ label: "One" }, { label: "Two" }]} current={1} />
        <Avatar name="Ada Lovelace" />
        <Empty title="Nothing here" />
        <Spinner />
        <Collapsible title="More">
          <Text>Inside</Text>
        </Collapsible>
        <Image src="logo.png" width={240} height={31} alt="Logo" />
      </List>
      <Dialog open animated={false} title="Settings" description="Applied at once">
        <Button>Close</Button>
      </Dialog>
    </Box>
  );
}

/** The menu on the left, rails and a grid with fixed focus and a focus mask, search, a hero and the states. */
function Screens(): Element {
  const theme = useTheme();
  return (
    <NavLayout position="left" items={[{ id: "home", label: "Home" }, { id: "search", label: "Search" }]} active="home">
      <HeroBanner title="A movie" description="About it" />
      <ContentRail x={theme.spacing.xl} title="Fixed" items={items} fixedFocus focusMask={focusMask()} autofocus />
      <CardGrid x={theme.spacing.xl} items={items} columns={3} fixedFocus focusMask={focusMask()} />
      <SearchPanel query="" onQueryChange={() => {}} results={items} />
      <GridSkeleton />
      <EmptyState title="Nothing here" />
      <ErrorState title="Failed" />
    </NavLayout>
  );
}

/** The bar fixed at the top with its end at the edge (a search and a settings button), a wordmark, a drawer for a phone (tabs on this wide stage), and a rail. */
function TopScreens(): Element {
  return (
    <NavLayout items={[{ id: "home", label: "Home" }, { id: "films", label: "Films" }]} active="home" endAt="edge" drawer={navDrawer()} start={<Text>Brand</Text>} end={[<Button label="Search">S</Button>, <Button label="Settings">G</Button>]}>
      <ContentRail title="Rail" items={items} autofocus />
    </NavLayout>
  );
}

const COLOR = /^#[0-9a-f]{8}$/i;

/** Every color a node shows or a state would show, in tree order: what a theme switch must change. */
function colors(roots: TestNode[]): string[] {
  const out: string[] = [];
  const walk = (value: unknown, path: string, depth: number): void => {
    if (depth > 4 || value === null || value === undefined || value instanceof TestNode || typeof value === "function") return;
    if (typeof value === "string") {
      if (COLOR.test(value)) out.push(`${path}=${value.toLowerCase()}`);
      return;
    }
    if (Array.isArray(value)) return value.forEach((v, i) => walk(v, `${path}[${i}]`, depth + 1));
    if (typeof value === "object") for (const key of Object.keys(value).sort()) if (key !== "children") walk((value as Record<string, unknown>)[key], `${path}.${key}`, depth + 1);
  };
  const visit = (node: TestNode, at: string): void => {
    walk(node.props, `${at}:${node.kind}`, 0);
    node.children.forEach((child, i) => visit(child, `${at}/${i}`));
  };
  roots.forEach((root, i) => visit(root, `${i}`));
  return out;
}

/** Every node, in tree order. */
function nodes(roots: TestNode[]): TestNode[] {
  const out: TestNode[] = [];
  const visit = (node: TestNode) => (out.push(node), node.children.forEach(visit));
  roots.forEach(visit);
  return out;
}

/** The app's nodes and its overlays'. */
const all = (app: { roots: TestNode[]; host: { overlays: TestNode[] } }) => [...app.roots, ...app.host.overlays];

async function settle() {
  flush();
  await new Promise((r) => setTimeout(r, 30));
  flush();
}

const shown = async (theme: ThemeTokens, Ui: () => Element) => {
  const app = await mount(() => (
    <ThemeProvider theme={theme}>
      <Ui />
    </ThemeProvider>
  ));
  await settle();
  return app;
};

test.each([
  ["the controls, with a dialog open over them", Gallery],
  ["the menu on the left, fixed focus with focus masks, search, a hero and the states", Screens],
  ["the bar fixed at the top, its end at the edge, a drawer on a phone", TopScreens],
])("live theme: a switch recolors every node in place, as a fresh mount in the new theme draws it, and keeps the focus: %s", async (_, Ui) => {
  const fresh = await shown(lightTheme, Ui);
  const expected = colors(all(fresh));
  fresh.dispose();

  const [name, setName] = createSignal<"dark" | "light">("dark", { ownedWrite: true });
  const themes = { dark: darkTheme, light: lightTheme };
  const app = await mount(() => (
    <ThemeProvider theme={liveTheme(() => themes[name()])}>
      <Ui />
    </ThemeProvider>
  ));
  await settle();
  const before = nodes(all(app));
  const focused = app.host.focused();
  expect(focused === null).toBe(false);
  expect(colors(all(app))).not.toEqual(expected);

  setName("light");
  await settle();
  // The focus where it was.
  const after = nodes(all(app));
  expect(after.length).toBe(before.length);
  // Nothing that holds state is made again: no focusable, list, scope, overlay or picture. A leaf a helper
  // draws in a color (a Text, an icon, as on a focus change) may be: it draws in the same frame.
  const kept = (node: TestNode) =>
    node.kind === "text" || (node.kind === "box" && node.children.length === 0) || (node.kind === "image" && String(node.props.src).startsWith("data:"));
  expect(after.filter((node, i) => node !== before[i] && !kept(node)).map((node) => `${node.kind}:${node.props.label ?? node.text}`)).toEqual([]);
  expect(app.host.focused() === focused).toBe(true);
  { const got = colors(all(app)); console.log("DIFF", got.filter((g, i) => g !== expected[i]).join("\n")); }
  expect(colors(all(app))).toEqual(expected);

  setName("dark");
  await settle();
  const dark = await shown(darkTheme, Ui);
  expect(colors(all(app))).toEqual(colors(all(dark)));
  dark.dispose();
  app.dispose();
});

test("live theme: its parts are live objects of their own, the same on every read, and spread to the current values", () =>
  createRoot((dispose) => {
  const [name, setName] = createSignal<"dark" | "light">("dark", { ownedWrite: true });
  const theme = liveTheme(() => (name() === "dark" ? darkTheme : lightTheme));
  const c = theme.colors;
  expect(theme.colors).toBe(c);
  expect(c.background).toBe(darkTheme.colors.background);
  expect({ ...c }).toEqual(darkTheme.colors);
  expect("scrollBar" in theme).toBe("scrollBar" in darkTheme);
  setName("light");
  flush();
  expect(c.background).toBe(lightTheme.colors.background);
  expect(theme.typography.md.fontSize).toBe(lightTheme.typography.md.fontSize);
  expect(Object.keys(theme)).toEqual(Object.keys(lightTheme));
  dispose();
  }));
