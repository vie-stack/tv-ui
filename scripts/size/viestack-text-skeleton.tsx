// vs: plain-viestack
// The plain viestack app with the adapter's text skeleton extension (bars in the place of text not drawn yet): what the
// extension adds (@js-stack/renderer/text-skeleton, about 380 B gzip, is the renderer's and left out as it is).
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { textSkeleton } from "@tv-ui/adapter-viestack/text-skeleton";
import { Input, darkTheme } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [textSkeleton(darkTheme)] });
