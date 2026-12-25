// The plain component app with the text skeleton extension: bars in the place of text whose font is still
// loading. What it adds over plain-component.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { textSkeleton } from "@tv-ui/adapter-solidtv/text-skeleton";
import { Input, darkTheme } from "@tv-ui/component";

createRendererWith([textSkeleton(darkTheme)]).render(() => <Input label="Name" />);
