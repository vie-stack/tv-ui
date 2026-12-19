// The hero's opt-in slides (dots, thumbnails, swipes, the timer): only this app may hold them.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { HeroBanner } from "@tv-ui/block/hero";
import { heroSlides } from "@tv-ui/block/hero/slides";

createRenderer().render(() => <HeroBanner title="A" slides={heroSlides()} thumbnails={["a.jpg", "b.jpg"]} interval={8000} />);
