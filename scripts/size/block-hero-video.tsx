// The hero's opt-in video (the backdrop faded out over a trailer) and its mute button: only this app may hold them.
import { createSignal } from "solid-js";
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { HeroBanner } from "@tv-ui/block/hero";
import { HeroMuteButton, heroVideo } from "@tv-ui/block/hero/video";

const [shown] = createSignal(false);
createRenderer().render(() => <HeroBanner title="A" image="a.jpg" video={heroVideo({ shown, compact: true })} aside={<HeroMuteButton muted label="Sound on" />} />);
