// A home screen of the kit's blocks, drawn by @js-stack/renderer: a top nav, a hero with slides,
// two rails of cards, and a dialog (it grows in and fades out; on a touch or mouse screen a pill
// drags it down to close); with `#search`, the search panel (a keyboard and a grid of
// results); with `#grid`, a long grid of cards that makes only the rows near the view; with `#live`,
// live canvases and a video on a stage that follows the window with no reload. Arrows, Enter
// and Escape (or a remote's Back) drive it; the mouse hovers, clicks, turns the wheel and drags the
// scroll bars and the lists, a finger taps and swipes. @tv-ui/app starts it with the defaults every
// app gets (the stage covering the window, the font, the pointer, the browser setup, the frame and
// the default extensions), and adds the adapter's other extensions. `?fps=1` shows the FPS counter.
import { createSignal } from "solid-js";
import { stage } from "@tv-ui/app";
import { AppFrame } from "@tv-ui/app/frame";
import { FpsMeter, fpsFromUrl } from "@tv-ui/app/fps";
import { startVieStack } from "@tv-ui/app/viestack";
import { image } from "@tv-ui/adapter-viestack/image";
import { clipboard } from "@tv-ui/adapter-viestack/clipboard";
import { motion } from "@tv-ui/adapter-viestack/motion";
import { liveTexture } from "@tv-ui/adapter-viestack/live-texture";
import { liveViewport } from "@tv-ui/adapter-viestack/live-viewport";
import { rightClick } from "@tv-ui/adapter-viestack/right-click";
import { Box, Button, Dialog, Icon, List, Text, darkTheme, useScrollBar, useTheme, type HostNode } from "@tv-ui/component";
import { scrollBar } from "@tv-ui/component/scroll-bar";
import { dragToClose } from "@tv-ui/component/dialog/drag";
import { CardGrid } from "@tv-ui/block/grid";
import { TopNav } from "@tv-ui/block/top-nav";
import { HeroBanner } from "@tv-ui/block/hero";
import { HeroButton } from "@tv-ui/block/hero/button";
import { HeroAside, HeroChip, HeroChips, HeroRank } from "@tv-ui/block/hero/parts";
import { heroSlides } from "@tv-ui/block/hero/slides";
import { info, play, search, star } from "@tv-ui/component/icons";
import { ContentRail } from "@tv-ui/block/rail";
import { titleMarquee } from "@tv-ui/block/card/marquee";
import { SearchPanel } from "@tv-ui/block/search";
import { Live } from "./live";

const photo = (seed: string, w: number, h: number) => `https://picsum.photos/seed/tvui-${seed}/${w}/${h}`;
const titles = ["Glass Orchard", "Northern Line", "Harbor Lights", "Quiet Field", "Paper Moons", "Salt and Cedar", "Night Train", "Low Tide", "Copper Sky", "Long Winter"];
const items = (from: number) => titles.map((title, i) => ({ id: `${from}-${i}`, title, subtitle: `${2020 + ((i + from) % 6)}`, image: photo(`${from}-${i}`, 240, 360) }));

// Titles too long for a landscape card: they move while the card is focused or hovered.
const episodes = ["The Hunger Games: Sunrise on the Reaping", "Salt and Cedar: The Complete Second Season", "Night Train", "Harbor Lights: Episode Four, The Storm", "Copper Sky"].map((title, i) => ({
  id: `episode-${i}`,
  title,
  subtitle: `S1 · E${i + 1}`,
  image: photo(`episode-${i}`, 400, 225),
}));

const inset = 64;

function Home() {
  const theme = useTheme();
  const [open, setOpen] = createSignal(false);
  const [slide, setSlide] = createSignal(0);
  const bar = useScrollBar();
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  return (
    <Box width={stage.width} height={stage.height} color={theme.colors.background}>
      <List ref={setPage} orientation="vertical" width={stage.width} gap={theme.spacing.sm} padding={[0, 0, theme.spacing.xl, 0]} scroll="edge">
        <TopNav
          items={[
            { id: "home", label: "Home" },
            { id: "movies", label: "Movies" },
            { id: "series", label: "Series" },
          ]}
          active="home"
          start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>vie-stack</Text>}
          end={<Icon icon={search} size={36} color={theme.colors.ring} />}
        />
        <HeroBanner
          autofocus
          title={titles[slide()]!}
          rank={<HeroRank badge="TOP 10">{`#${slide() + 1} in Drama today`}</HeroRank>}
          meta={["2026", "Drama", "1h 52m"]}
          chips={
            <HeroChips>
              <HeroChip icon={star} iconFill>
                4.8
              </HeroChip>
              <HeroChip color={theme.colors.ring}>4K</HeroChip>
              <HeroChip>Multi-language</HeroChip>
            </HeroChips>
          }
          description="Three siblings inherit a failing orchard, and a secret buried under its oldest tree."
          descriptionLines={2}
          image={photo(`hero-${slide()}`, 1920, 760)}
          height={760}
          actions={
            <>
              <HeroButton icon={play} iconFill label={`Play ${titles[slide()]}`}>
                Play
              </HeroButton>
              <HeroButton variant="secondary" icon={info} onPress={() => setOpen(true)}>
                More info
              </HeroButton>
            </>
          }
          aside={<HeroAside ageRating="16+" />}
          slides={heroSlides()}
          thumbnails={[0, 1, 2, 3, 4].map((i) => photo(`hero-${i}`, 320, 180))}
          index={slide()}
          onIndexChange={setSlide}
          interval={8000}
        />
        <ContentRail x={inset} width={stage.width - inset} title="Trending now" items={items(1)} />
        <ContentRail x={inset} width={stage.width - inset} title="Because you watched" items={items(2)} />
        <ContentRail x={inset} width={stage.width - inset} title="Watch again" items={items(4)} />
        <ContentRail x={inset} width={stage.width - inset} title="Continue watching" variant="landscape" items={episodes} titleMarquee={titleMarquee()} />
      </List>
      {bar()?.({ target: page, orientation: "vertical", x: 0, y: 0, width: stage.width, height: stage.height })}
      <Dialog open={open()} onOpenChange={setOpen} title="The Glass Orchard" description="Drawn by @js-stack/renderer." width={640} drag={dragToClose()}>
        <Button onPress={() => setOpen(false)}>Close</Button>
      </Dialog>
    </Box>
  );
}

function Search() {
  const theme = useTheme();
  const [query, setQuery] = createSignal("");
  const results = () => items(3).filter((item) => item.title.toLowerCase().includes(query().toLowerCase()));
  return (
    <Box width={stage.width} height={stage.height} color={theme.colors.background}>
      <Box x={inset} y={inset}>
        <SearchPanel query={query()} onQueryChange={setQuery} results={results()} height={stage.height - 2 * inset} />
      </Box>
    </Box>
  );
}

function Grid() {
  const theme = useTheme();
  const bar = useScrollBar();
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const many = Array.from({ length: 30 }, (_, i) => items(10 + i)).flat();
  return (
    <Box width={stage.width} height={stage.height} color={theme.colors.background}>
      <List ref={setPage} orientation="vertical" width={stage.width} padding={[inset, 0, inset, 0]} scroll="edge">
        <CardGrid autofocus flat x={inset} items={many} width={stage.width - 2 * inset} cardWidth={240} />
      </List>
      {bar()?.({ target: page, orientation: "vertical", x: 0, y: 0, width: stage.width, height: stage.height })}
    </Box>
  );
}

// The page's, the grid's and the rails' bars: the wheel, a drag and a swipe scroll them (rails draw none).
const bars = scrollBar({ drag: true });
const screen = () => (location.hash === "#search" ? <Search /> : location.hash === "#grid" ? <Grid /> : location.hash === "#live" ? <Live /> : <Home />);
const { render } = await startVieStack({
  theme: darkTheme,
  add: [image, clipboard, motion, rightClick, liveTexture, liveViewport],
  browser: { reloadOnResize: location.hash !== "#live" },
});
render(() => (
  <AppFrame theme={darkTheme} scrollBar={bars}>
    {screen()}
    <FpsMeter enabled={fpsFromUrl()} graph />
  </AppFrame>
));
