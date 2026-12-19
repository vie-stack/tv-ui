// vs: plain-component
// The plain Input under a live theme: what `liveTheme()` adds to an app that switches its theme while it runs.
import { createSignal } from "solid-js";
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Input, ThemeProvider, darkTheme, lightTheme } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";

const [light] = createSignal(false);

createRenderer().render(() => (
  <ThemeProvider theme={liveTheme(() => (light() ? lightTheme : darkTheme))}>
    <Input label="Name" />
  </ThemeProvider>
));
