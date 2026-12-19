// The Picture Viewer block (`@tv-ui/block/picture-viewer`): pictures one at a time and the keys; a swipe,
// a pinch and a pan with the adapter's gestures extension (measured on its own, in gestures). Only this
// app may hold it.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { PictureViewer } from "@tv-ui/block/picture-viewer";

createRenderer().render(() => <PictureViewer pictures={[{ src: "a.jpg", width: 1280, height: 720 }]} onClose={() => {}} />);
