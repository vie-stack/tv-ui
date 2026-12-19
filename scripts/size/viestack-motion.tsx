// vs: plain-viestack
// The plain viestack app with the adapter's motion extension (frames and reduced motion): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { motion } from "@tv-ui/adapter-viestack/motion";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [motion] });
