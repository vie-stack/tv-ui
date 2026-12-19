// vs: app-router
// @tv-ui/app's Back button (`@tv-ui/app/back-button`) on a screen with no menu bar, over the screen
// stack: what the button costs an app that uses it. No other app may hold it.
import { createRouter } from "@solidjs/router";
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { BackButton } from "@tv-ui/app/back-button";
import { createNavigation } from "@tv-ui/app/router";
import { Box, Button } from "@tv-ui/component";

const nav = createNavigation({ match: (path) => Router.match(path) });
const Title = () => (
  <Box width={1920} height={1080}>
    <Button onPress={() => nav.push("/")}>Play</Button>
    <BackButton nav={nav} />
  </Box>
);
const Router = createRouter({ base: nav.root, routes: [{ path: "/", component: Title }] });

createRenderer().render(() => <Router>{(props) => <nav.Frame>{props.children}</nav.Frame>}</Router>);
