import { createSignal } from "solid-js";
import { useTheme } from "@tv-ui/component";
import { HeroBanner } from "@tv-ui/block/hero";
import { HeroButton } from "@tv-ui/block/hero/button";
import { HeroAside, HeroChip, HeroChips, HeroRank } from "@tv-ui/block/hero/parts";
import { heroSlides } from "@tv-ui/block/hero/slides";
import { captions, heart, info, play } from "@tv-ui/core/icons";
import { ContinueWatchingRail } from "@tv-ui/block/continue-watching";
import { ContentRail } from "@tv-ui/block/rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { factsOf, featured, genres, history, type HistoryItem, type Title } from "../data";
import { paths, push, watchPath } from "../router";
import { Shell } from "./Shell";
import { inset, stage } from "../layout";

const open = (t: Title) => push(paths.title(t.id));
const resume = (h: HistoryItem) => push(watchPath(h.titleId, h.episodeId));
// The billboard turns through the first five featured titles.
const top = featured.slice(0, 5);

export function Home() {
  const [index, setIndex] = createSignal(0);
  const hero = () => top[index()]!;
  // The banner's accent (the badge, the current dot and thumbnail) is the theme's ring: so is the 4K chip.
  const accent = useTheme().colors.ring;
  return (
    <Shell section="home">
      <HeroBanner
        autofocus
        title={hero().title}
        rank={<HeroRank badge="TOP 10">{`#${index() + 1} in ${hero().genres[0]} today`}</HeroRank>}
        meta={[...factsOf(hero()), hero().genres.join(", ")]}
        chips={
          <HeroChips>
            <HeroChip color={accent}>4K</HeroChip>
            <HeroChip icon={captions}>Subtitles</HeroChip>
          </HeroChips>
        }
        description={hero().description}
        descriptionLines={2}
        image={hero().backdrop}
        height={760}
        actions={
          <>
            <HeroButton icon={play} iconFill label={`Play ${hero().title}`} onPress={() => push(watchPath(hero().id))}>
              Play
            </HeroButton>
            <HeroButton variant="secondary" icon={info} onPress={() => open(hero())}>
              More info
            </HeroButton>
            <HeroButton variant="secondary" icon={heart} label="Add to my list" />
          </>
        }
        aside={<HeroAside ageRating={hero().rating} />}
        slides={heroSlides()}
        thumbnails={top.map((t) => t.backdrop)}
        index={index()}
        onIndexChange={setIndex}
        interval={8000}
      />
      <ContinueWatchingRail focusMask={focusMask()} x={inset} width={stage.width - inset} items={history} onSelect={resume} />
      <ContentRail focusMask={focusMask()} x={inset} width={stage.width - inset} title="Trending now" items={featured.slice(1, 13)} onSelect={open} />
      {genres.slice(0, 4).map((genre) => (
        <ContentRail focusMask={focusMask()} x={inset} width={stage.width - inset} title={genre} items={featured.filter((t) => t.genres.includes(genre))} onSelect={open} />
      ))}
    </Shell>
  );
}
