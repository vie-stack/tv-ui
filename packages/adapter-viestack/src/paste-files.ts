// The paste-files extension: a paste into a field also hands its files over (an image copied from a
// page, a file from the desktop), as the DOM's File objects in `onPaste`'s second argument, as under
// adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [pasteFiles] })`, from
// `@tv-ui/adapter-viestack/paste-files`. Without it, `onPaste` gets the text alone.
export { pasteFiles } from "@tv-ui/base";
