// A minimal app with the styled Input alone on @tv-ui/adapter-viestack: none of the adapter's
// extensions (each an opt-in subpath) nor any opt-in kit module may end up in it.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }));
