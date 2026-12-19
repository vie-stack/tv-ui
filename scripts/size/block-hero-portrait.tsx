// The hero's opt-in portrait backdrop for a phone held upright: only this app may hold it.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { HeroBanner } from "@tv-ui/block/hero";
import { heroPortrait, heroPortraitHeight } from "@tv-ui/block/hero/portrait";

createRenderer().render(() => <HeroBanner title="A" image="a.jpg" portraitImage="p.jpg" portrait={heroPortrait()} width={960} height={heroPortraitHeight(960, 1800)} />);
