import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Text } from "../host";
import { Image } from "./Image";

const fallback = () => <Text>No picture</Text>;
const loading = () => <Text>Loading</Text>;

test("loading, then loaded: the image is drawn fitted, onLoad hears its size", async () => {
  const onLoad = vi.fn();
  const statuses: string[] = [];
  const { root, host } = await mount(() => (
    <Image src="poster.jpg" width={320} height={180} radius={12} color="#262626ff" placeholder={loading()} fallback={fallback()} onLoad={onLoad} onStatusChange={(s) => statuses.push(s)} />
  ));
  expect(root.get("color")).toBe("#262626ff");
  const [image] = host.images;
  expect(image!.props.src).toBe("poster.jpg");
  expect(image!.props.fit).toBe("cover");
  expect(image!.props.radius).toBe(12);
  expect(image!.props.width).toBe(320);
  expect(root.find((n) => n.text === "Loading")).toBeDefined();
  image!.load(1280, 720);
  expect(onLoad).toHaveBeenCalledWith({ width: 1280, height: 720 });
  expect(root.find((n) => n.text === "Loading")).toBeUndefined();
  expect(statuses).toEqual(["loading", "loaded"]);
});

test("an error or no source shows the fallback; onError hears it", async () => {
  const onError = vi.fn();
  const { root, host } = await mount(() => <Image src="missing.jpg" width={320} height={180} fallback={fallback()} onError={onError} />);
  expect(root.find((n) => n.text === "No picture")).toBeUndefined();
  host.images[0]!.fail("404");
  expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "404" }));
  expect(root.find((n) => n.text === "No picture")).toBeDefined();
  const { root: empty, host: h2 } = await mount(() => <Image width={320} height={180} fallback={fallback()} />);
  expect(h2.images).toHaveLength(0);
  expect(empty.find((n) => n.text === "No picture")).toBeDefined();
});

test("a new source starts loading again", async () => {
  const [src, setSrc] = createSignal("a.jpg");
  const { root, host } = await mount(() => <Image src={src()} width={100} height={100} placeholder={loading()} />);
  host.images[0]!.load();
  expect(root.find((n) => n.text === "Loading")).toBeUndefined();
  setSrc("b.jpg");
  flush();
  expect(host.images[0]!.props.src).toBe("b.jpg");
  expect(root.find((n) => n.text === "Loading")).toBeDefined();
});

test("the same source read again (a row given a new item with the same picture) keeps the picture loaded", async () => {
  // A list keyed by id keeps its row and hands it the new item: `src` is read again, the address the same.
  const [item, setItem] = createSignal({ id: "a", poster: "a.jpg" });
  const statuses: string[] = [];
  const { root, host } = await mount(() => (
    <Image src={item().poster} width={100} height={100} fadeIn={{ duration: 200 }} placeholder={loading()} onStatusChange={(s) => statuses.push(s)} />
  ));
  host.images[0]!.load();
  flush();
  expect(host.images[0]!.props.alpha).toBe(1);
  setItem({ id: "a", poster: "a.jpg" });
  flush();
  // An adapter tells a source's load once: had the Image started over, it would wait for good, all but transparent.
  expect(statuses).toEqual(["loading", "loaded"]);
  expect(host.images[0]!.props.alpha).toBe(1);
  expect(root.find((n) => n.text === "Loading")).toBeUndefined();
});

test("height from aspectRatio,or from the image's own proportions once it loads", async () => {
  const { root } = await mount(() => <Image src="a.jpg" width={320} aspectRatio={16 / 9} />);
  expect(root.get("height")).toBe(180);
  const { root: auto, host } = await mount(() => <Image src="a.jpg" width={300} />);
  expect(auto.get("height")).toBe(0);
  // The picture itself is 1 pixel high meanwhile: a renderer loads nothing of no size.
  expect(host.images[0]!.props.height).toBe(1);
  host.images[0]!.load(600, 900);
  expect(auto.get("height")).toBe(450);
  expect(host.images[0]!.props.height).toBe(450);
});

test("fadeIn: all but transparent until loaded (a renderer loads nothing of opacity 0), with the motion on alpha; tint and fit pass on", async () => {
  const { host } = await mount(() => <Image src="a.svg" svg width={100} height={100} fit="contain" tint="#ff0000ff" fadeIn={{ duration: 300 }} />);
  const image = host.images[0]!;
  expect(image.props.alpha).toBe(0.001);
  expect(image.props.transition).toEqual({ alpha: { duration: 300 } });
  expect(image.props.color).toBe("#ff0000ff");
  expect(image.props.fit).toBe("contain");
  expect(image.props.svg).toBe(true);
  image.load();
  expect(image.props.alpha).toBe(1);
});

test("an adapter without images: the fallback, at once", async () => {
  const host = createTestHost();
  delete (host as { Image?: unknown }).Image;
  const { root } = await mount(() => <Image src="a.jpg" width={100} height={100} fallback={fallback()} />, host);
  expect(host.images).toHaveLength(0);
  expect(root.find((n) => n.text === "No picture")).toBeDefined();
});
