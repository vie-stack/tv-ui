// The hero's opt-in button (text with an icon, or a round icon): only this app may hold it.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { HeroBanner } from "@tv-ui/block/hero";
import { HeroButton } from "@tv-ui/block/hero/button";
import { play } from "@tv-ui/core/icons";

createRenderer().render(() => <HeroBanner title="A" actions={<HeroButton icon={play}>Watch now</HeroButton>} />);
