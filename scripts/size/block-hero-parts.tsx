// The hero's opt-in parts (the rank line, the logo, the chips, the aside): only this app may hold them.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { HeroBanner } from "@tv-ui/block/hero";
import { HeroAside, HeroChip, HeroChips, HeroLogo, HeroRank } from "@tv-ui/block/hero/parts";
import { star } from "@tv-ui/core/icons";

createRenderer().render(() => (
  <HeroBanner
    title="A"
    rank={<HeroRank badge="TOP 10">#1</HeroRank>}
    logo={<HeroLogo src="a.png" title="A" />}
    chips={
      <HeroChips>
        <HeroChip icon={star}>4.9</HeroChip>
      </HeroChips>
    }
    aside={<HeroAside ageRating="18+" />}
  />
));
