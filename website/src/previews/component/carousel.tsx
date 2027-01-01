// Live versions of the examples on docs/component/carousel.
import { For, createSignal } from "solid-js";
import { Box, Button, Carousel, CarouselItem, Image, List, Text, useTheme } from "@tv-ui/component";
import { img, titles } from "../assets";

function Caption(props: { children: string }) {
  const theme = useTheme();
  return (
    <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.children}
    </Text>
  );
}

/** A wide slide: the title's picture. */
function Slide(props: { index: number; width: number; height: number }) {
  return (
    <CarouselItem index={props.index}>
      <Image src={img(`${titles[props.index]!.id}-wide.jpg`)} alt={titles[props.index]!.title} width={props.width} height={props.height} />
    </CarouselItem>
  );
}

export const usage = () => {
  const [picked, setPicked] = createSignal("Press OK to play");
  return (
    <Box direction="column" gap={24} width={1120}>
      <Carousel
        count={titles.length}
        width={1120}
        height={630}
        label="Featured"
        itemLabel={(i) => titles[i]!.title}
        onPress={(i) => setPicked(`Playing ${titles[i]!.title}`)}
        autofocus
      >
        <For each={titles}>{(_, i) => <Slide index={i()} width={1120} height={630} />}</For>
      </Carousel>
      <Caption>{picked()}</Caption>
    </Box>
  );
};

export const multiple = () => (
  <Carousel count={titles.length * 2} width={1600} height={480} perView={5} label="Continue watching" autofocus>
    <For each={[...titles, ...titles]}>
      {(t, i) => (
        <CarouselItem index={i()}>
          <Image src={img(`${t.id}-tall.jpg`)} width={(1600 - 4 * 24) / 5} height={480} />
        </CarouselItem>
      )}
    </For>
  </Carousel>
);

export const centered = () => (
  <Carousel count={titles.length} width={1600} height={450} itemSize={800} align="center" loop defaultSelected={1} label="Trailers" autofocus>
    <For each={titles}>{(_, i) => <Slide index={i()} width={800} height={450} />}</For>
  </Carousel>
);

export const autoplay = () => (
  <Box direction="column" gap={72}>
    <Carousel count={titles.length} width={960} height={540} autoplay={3000} loop label="Highlights" itemLabel={(i) => titles[i]!.title}>
      <For each={titles}>{(_, i) => <Slide index={i()} width={960} height={540} />}</For>
    </Carousel>
    <Box direction="row" align="center" gap={24}>
      <Button autofocus>Focus me, then Up</Button>
      <Caption>It moves on every 3 s, and stops while it has focus.</Caption>
    </Box>
  </Box>
);

export const vertical = () => (
  <Carousel count={titles.length} width={960} height={540} orientation="vertical" label="News" itemLabel={(i) => titles[i]!.title} autofocus>
    <For each={titles}>{(_, i) => <Slide index={i()} width={960} height={540} />}</For>
  </Carousel>
);

export const minimal = () => (
  <List orientation="vertical" gap={40} autofocus>
    <Carousel count={titles.length} width={1120} height={315} perView={2} controls={false} pagination={false} label="Spotlight">
      <For each={titles}>
        {(t, i) => (
          <CarouselItem index={i()}>
            <Image src={img(`${t.id}-wide.jpg`)} width={548} height={315} />
          </CarouselItem>
        )}
      </For>
    </Carousel>
    <Button>Below the carousel</Button>
  </List>
);
