// Live versions of the examples on docs/block/hero.
import { createSignal } from "solid-js";
import { Button } from "@tv-ui/component";
import { HeroBanner } from "@tv-ui/block/hero";
import { HeroButton } from "@tv-ui/block/hero/button";
import { HeroAside, HeroChip, HeroChips, HeroLogo, HeroRank } from "@tv-ui/block/hero/parts";
import { heroSlides } from "@tv-ui/block/hero/slides";
import { headphones, heart, info, mic, monitor, play, star, volume2, volumeX } from "@tv-ui/core/icons";
import { photo } from "./data";

export const usage = () => (
  <HeroBanner
    autofocus
    width={1600}
    height={760}
    contentWidth={860}
    eyebrow="New season"
    title="The Glass Orchard"
    meta={["2025", "TV-14", "3 seasons", "Drama"]}
    description="Three siblings inherit a failing orchard and a secret buried under its oldest tree."
    image={photo("hero-orchard", 1600, 760)}
    actions={
      <>
        <Button onPress={() => console.log("play")}>Play</Button>
        <Button variant="secondary">More info</Button>
      </>
    }
  />
);

// The title's art for the billboard: a made-up logo, an SVG drawn by the renderer as a picture.
const logo = (title: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="200" viewBox="0 0 640 200"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9fb4c8"/></linearGradient></defs><text x="0" y="96" font-family="Georgia, serif" font-size="88" font-weight="700" letter-spacing="4" fill="url(#g)">${title.split(" ").slice(0, 2).join(" ").toUpperCase()}</text><text x="6" y="160" font-family="Georgia, serif" font-size="48" letter-spacing="18" fill="#f5a524">${title.split(" ").slice(2).join(" ").toUpperCase() || "ORIGINAL"}</text></svg>`,
  )}`;

const featured = [
  { title: "The Glass Orchard", year: "2025", country: "Canada", runtime: "125 min", age: "16+", rating: "4.9", description: "Three siblings inherit a failing orchard and a secret buried under its oldest tree." },
  { title: "Harbor Lights Rising", year: "2024", country: "Norway", runtime: "112 min", age: "13+", rating: "4.6", description: "A lighthouse keeper's daughter follows a signal no ship should be sending." },
  { title: "Copper Sky", year: "2026", country: "Chile", runtime: "131 min", age: "18+", rating: "4.8", description: "Miners trapped under the desert hear a voice that knows their names." },
  { title: "Night Train North", year: "2023", country: "Japan", runtime: "98 min", age: "13+", rating: "4.5", description: "Strangers on the last train out of the city share one stop they all remember." },
  { title: "Salt and Cedar", year: "2025", country: "Vietnam", runtime: "119 min", age: "16+", rating: "4.7", description: "Two rival cooks open a restaurant on a cliff that is slowly falling into the sea." },
];

export const billboard = () => {
  const [index, setIndex] = createSignal(0);
  const [muted, setMuted] = createSignal(true);
  const [listed, setListed] = createSignal(false);
  const accent = "#f5a524ff";
  const item = () => featured[index()]!;
  return (
    <HeroBanner
      autofocus
      width={1600}
      height={900}
      contentWidth={760}
      accent={accent}
      title={item().title}
      image={photo(`billboard-${index()}`, 1600, 900)}
      rank={<HeroRank badge="TOP 10" color={accent}>{`#${index() + 1} in Drama today`}</HeroRank>}
      logo={<HeroLogo src={logo(item().title)} title={item().title} height={160} />}
      meta={[item().year, item().country, item().runtime, item().age]}
      chips={
        <HeroChips>
          <HeroChip icon={star} iconFill iconColor={accent}>
            {item().rating}
          </HeroChip>
          <HeroChip color={accent}>4K</HeroChip>
          <HeroChip icon={monitor}>HDR</HeroChip>
          <HeroChip icon={headphones}>5.1</HeroChip>
          <HeroChip>Multi-language</HeroChip>
          <HeroChip icon={mic}>Dubbed</HeroChip>
        </HeroChips>
      }
      description={item().description}
      descriptionLines={2}
      actions={
        <>
          <HeroButton icon={play} iconFill onPress={() => console.log("watch", item().title)}>
            Watch now
          </HeroButton>
          <HeroButton variant="secondary" icon={info}>
            Details
          </HeroButton>
          <HeroButton variant="secondary" icon={heart} iconFill={listed()} label={listed() ? "In my list" : "Add to my list"} onPress={() => setListed(!listed())} />
        </>
      }
      aside={
        <HeroAside ageRating={item().age}>
          <HeroButton variant="secondary" icon={muted() ? volumeX : volume2} label={muted() ? "Sound on" : "Sound off"} onPress={() => setMuted(!muted())} />
        </HeroAside>
      }
      slides={heroSlides()}
      thumbnails={featured.map((_, i) => photo(`billboard-${i}`, 320, 180))}
      index={index()}
      onIndexChange={setIndex}
      interval={8000}
    />
  );
};
