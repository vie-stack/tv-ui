// vs: app-frame
// @tv-ui/app's languages (`@tv-ui/app/i18n`) in the app's frame: what switching the language in place
// costs. No other app may hold it.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { AppFrame } from "@tv-ui/app/frame";
import { createI18n } from "@tv-ui/app/i18n";
import { Button } from "@tv-ui/component";

const i18n = createI18n({ fallback: "en", messages: { play: "Play" }, languages: { vi: { play: "Phát" } } });

createRenderer().render(() => (
  <AppFrame onBack={() => false}>
    <Button>{i18n.t("play")}</Button>
  </AppFrame>
));
