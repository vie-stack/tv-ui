// Live versions of the examples on docs/block/picture-viewer.
import { createSignal } from "solid-js";
import { PictureViewer, type ViewerPicture } from "@tv-ui/block/picture-viewer";
import { img } from "../assets";

const pictures: ViewerPicture[] = [
  { src: img("aurora-wide.jpg"), width: 960, height: 540, label: "Aurora" },
  { src: img("desert-wide.jpg"), width: 960, height: 540, label: "Dune Sea" },
  { src: img("panorama.jpg"), width: 1800, height: 600, label: "Panorama" },
  { src: img("ocean-tall.jpg"), width: 400, height: 600, label: "Deep Blue" },
  { src: img("forest-wide.jpg"), width: 960, height: 540, label: "Highlands" },
];

export const usage = () => {
  const [index, setIndex] = createSignal(0);
  return (
    <PictureViewer
      autofocus
      width={1600}
      height={900}
      pictures={pictures}
      index={index()}
      onIndexChange={setIndex}
      counter={(n, total) => `Picture ${n} of ${total}`}
      onClose={() => console.log("close")}
    />
  );
};
