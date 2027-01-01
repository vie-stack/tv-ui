// Live versions of the examples on docs/block/nav-layout.
import { createSignal } from "solid-js";
import { Backdrop, Button, Icon, Text, ThemeProvider, useTheme, useViewport, type Color, type IconData } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";
import { film, house, search, settings, tv } from "@tv-ui/component/icons";
import { navDrawer } from "@tv-ui/block/nav-layout/drawer";
import { NavLayout, navPageWidth, type NavPosition } from "@tv-ui/block/nav-layout";
import { NavRailButton, navRail } from "@tv-ui/block/nav-layout/rail";
import { NavIconButton } from "@tv-ui/block/top-nav";
import { ContentRail } from "@tv-ui/block/rail";
import { posters } from "./data";

const sections = [
  { id: "home", label: "Home" },
  { id: "movies", label: "Movies" },
  { id: "series", label: "Series" },
  { id: "search", label: "Search" },
];

export const usage = () => {
  const theme = useTheme();
  const viewport = useViewport();
  const [active, setActive] = createSignal("home");
  const [position, setPosition] = createSignal<NavPosition>("top");
  const width = () => navPageWidth(position(), viewport().width);
  return (
    <NavLayout
      position={position()}
      items={sections}
      active={active()}
      onActivate={setActive}
      start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>OTT</Text>}
      end={<Button variant="ghost" size="sm">Profile</Button>}
    >
      <Button autofocus x={theme.spacing.xl} onPress={() => setPosition((p) => (p === "top" ? "left" : "top"))}>
        {position() === "top" ? "Move the menu to the left" : "Move the menu to the top"}
      </Button>
      <ContentRail title="Popular" items={posters} x={theme.spacing.xl} width={width() - 2 * theme.spacing.xl} />
    </NavLayout>
  );
};

/** A menu item's vector icon, in the color and size the rail gives it. */
const iconOf = (icon: IconData) => (p: { color: Color; size: number; strokeWidth?: number }) => <Icon icon={icon} color={p.color} size={p.size} strokeWidth={p.strokeWidth} />;

const railSections = [
  { id: "home", label: "Home", icon: iconOf(house) },
  { id: "movies", label: "Movies", icon: iconOf(film) },
  { id: "series", label: "Series", icon: iconOf(tv) },
  { id: "search", label: "Search", icon: iconOf(search) },
];

const rail = navRail();

export const railUsage = () => {
  const theme = useTheme();
  const viewport = useViewport();
  const [active, setActive] = createSignal("home");
  const width = () => navPageWidth("left", viewport().width);
  return (
    <NavLayout
      position="left"
      rail={rail}
      items={railSections}
      active={active()}
      onActivate={setActive}
      start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>O</Text>}
      end={<NavRailButton icon={iconOf(settings)} label="Settings" onPress={() => {}} />}
    >
      <ContentRail autofocus title="Popular" items={posters} x={theme.spacing.xl} width={width() - 2 * theme.spacing.xl} />
      <ContentRail title="New" items={posters} x={theme.spacing.xl} width={width() - 2 * theme.spacing.xl} />
    </NavLayout>
  );
};

const frosted = navRail({ backdrop: Backdrop });

export const railFrosted = () => {
  const theme = useTheme();
  const viewport = useViewport();
  const [active, setActive] = createSignal("home");
  const width = () => navPageWidth("left", viewport().width);
  return (
    <NavLayout
      position="left"
      rail={frosted}
      items={railSections}
      active={active()}
      onActivate={setActive}
      start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>O</Text>}
    >
      <ContentRail autofocus title="Popular" items={posters} x={theme.spacing.xl} width={width() - 2 * theme.spacing.xl} />
      <ContentRail title="New" items={posters} x={theme.spacing.xl} width={width() - 2 * theme.spacing.xl} />
    </NavLayout>
  );
};

const tabs = sections.filter((s) => s.id !== "search");

export const fixedBar = () => {
  const theme = useTheme();
  const viewport = useViewport();
  const [active, setActive] = createSignal("home");
  const width = () => viewport().width - 2 * theme.spacing.xl;
  return (
    <NavLayout
      items={tabs}
      active={active()}
      onActivate={setActive}
      endAt="edge"
      start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>OTT</Text>}
      end={[<NavIconButton icon={search} label="Search" />, <NavIconButton icon={settings} label="Settings" />]}
    >
      <ContentRail autofocus title="Popular" items={posters} x={theme.spacing.xl} width={width()} />
      <ContentRail title="New" items={posters} x={theme.spacing.xl} width={width()} />
      <ContentRail title="Top rated" items={posters} x={theme.spacing.xl} width={width()} />
    </NavLayout>
  );
};

// The default menu button: the kit's NavIconButton with the `menu` icon.
const drawer = navDrawer();

export const drawerUsage = () => {
  const theme = useTheme();
  // The preview's stage is 1920 wide: a theme whose side inset is a phone's makes it narrow, as a phone held upright is.
  const phone = liveTheme(() => ({ ...theme, spacing: { ...theme.spacing, lg: 80, narrow: theme.spacing.lg } }));
  const [active, setActive] = createSignal("home");
  return (
    <ThemeProvider theme={phone}>
      <NavLayout
        drawer={drawer}
        items={railSections.filter((s) => s.id !== "search")}
        active={active()}
        onActivate={setActive}
        start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>OTT</Text>}
        end={[<NavIconButton icon={search} label="Search" />, <NavIconButton icon={settings} label="Settings" />]}
      >
        <ContentRail autofocus title="Popular" items={posters} x={theme.spacing.lg} />
        <ContentRail title="New" items={posters} x={theme.spacing.lg} />
      </NavLayout>
    </ThemeProvider>
  );
};
