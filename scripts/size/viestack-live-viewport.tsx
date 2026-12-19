// vs: plain-viestack
// Plain styled Input on @tv-ui/adapter-viestack with the opt-in liveViewport extension.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { liveViewport } from "@tv-ui/adapter-viestack/live-viewport";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer(), { extensions: [liveViewport] });
