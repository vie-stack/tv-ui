// vs: plain-viestack
// Plain styled Input on @tv-ui/adapter-viestack with a LiveTexture and its opt-in extension
// (@js-stack/renderer/dynamic-texture itself is external here: about 1.5 KB gzip more).
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { liveTexture } from "@tv-ui/adapter-viestack/live-texture";
import { Input, LiveTexture, createLiveSource } from "@tv-ui/component";

const preview = createLiveSource(document.createElement("canvas"));
render(
  () => (
    <>
      <LiveTexture source={preview} width={640} height={360} />
      <Input label="Name" onValueChange={() => preview.update()} />
    </>
  ),
  createRenderer(),
  { extensions: [liveTexture] },
);
