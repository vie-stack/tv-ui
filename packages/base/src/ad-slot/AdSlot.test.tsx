import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { createTestHost, mount, type TestHost, type TestNode } from "@tv-ui/adapter-test";
import { Box, type HostPagePlace } from "../host";
import { AdSlot, adSlotSize, adsAllowed, forgetAdScripts, insProvider, testAdProvider, type AdProvider, type AdStatus } from ".";

/** A small stand-in for the page's elements: what AdSlot and its providers touch. */
class FakeElement {
  style: Record<string, string> = {};
  attributes = new Map<string, string>();
  children: FakeElement[] = [];
  parentNode: FakeElement | null = null;
  dataset: Record<string, string> = {};
  listeners = new Map<string, (() => void)[]>();
  className = "";
  textContent = "";
  src = "";
  async = false;
  constructor(public tagName: string) {}
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  appendChild(child: FakeElement) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child: FakeElement) {
    this.children.splice(this.children.indexOf(child), 1);
    child.parentNode = null;
    return child;
  }
  addEventListener(type: string, fn: () => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  emit(type: string) {
    for (const fn of this.listeners.get(type) ?? []) fn();
  }
  all(test: (e: FakeElement) => boolean, out: FakeElement[] = []): FakeElement[] {
    if (test(this)) out.push(this);
    for (const c of this.children) c.all(test, out);
    return out;
  }
}

let doc: { head: FakeElement; body: FakeElement; createElement(tag: string): FakeElement; querySelector(s: string): FakeElement | null };
let host: TestHost;
let places: Map<unknown, (place: HostPagePlace | null) => void>;
const scripts = () => doc.head.all((e) => e.tagName === "script");
const frames = () => doc.body.all((e) => e.hasAttribute("data-tv-ui-ad"));
const at = (x: number, y: number, width = 728, height = 90, clip?: Partial<HostPagePlace["clip"]>): HostPagePlace => ({
  box: { x, y, width, height },
  clip: { x, y, width, height, ...clip },
});

beforeEach(() => {
  doc = {
    head: new FakeElement("head"),
    body: new FakeElement("body"),
    createElement: (tag) => new FakeElement(tag),
    querySelector: () => null,
  };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh) Chrome/120" });
  forgetAdScripts();
  host = createTestHost();
  places = new Map();
  host.pagePlace = (node, callback) => {
    places.set(node, callback);
    return () => places.delete(node);
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A provider that records what it is asked, and fills when told. */
const recording = (script = "https://ads.example/s.js") => {
  const done: ((filled: boolean) => void)[] = [];
  const provider: AdProvider = {
    script,
    create: (request) => Object.assign(new FakeElement("ins"), { request }) as unknown as HTMLElement,
    fill: (_el, report) => void done.push(report),
  };
  return { provider, done };
};
const slotNode = (root: TestNode) => root.find((n) => n.props.width === 728)!;
const settle = async () => {
  flush();
  await Promise.resolve();
  await Promise.resolve();
  flush();
};

test("the slot reserves its box, and its ad's frame follows the place the adapter reports, clipped to what shows", async () => {
  const { provider, done } = recording();
  const { root } = await mount(
    () => (
      <Box>
        <AdSlot provider={provider} width={728} height={90} fallback={<Box width={10} height={10} />} />
      </Box>
    ),
    host,
  );
  const node = slotNode(root);
  expect(node.props.height).toBe(90);
  // Nothing is made until the slot shows.
  places.get(node)!(null);
  expect(frames()[0]!.children[0]!.children).toHaveLength(0);
  expect(scripts()).toHaveLength(0);
  places.get(node)!(at(100, 200));
  await settle();
  const frame = frames()[0]!;
  expect(frame.style.position).toBe("fixed");
  expect([frame.style.left, frame.style.top, frame.style.width, frame.style.height]).toEqual(["100px", "200px", "728px", "90px"]);
  expect(scripts()).toHaveLength(1);
  scripts()[0]!.emit("load");
  await settle();
  done[0]!(true);
  // A scroll: the frame moves with it, cut at the top of the list that clips it.
  places.get(node)!(at(100, -40, 728, 90, { y: 0, height: 50 }));
  expect([frame.style.top, frame.style.height]).toEqual(["0px", "50px"]);
  const inner = frame.children[0]!;
  expect([inner.style.top, inner.style.height]).toEqual(["-40px", "90px"]);
  // Under a dialog, or scrolled off: hidden.
  places.get(node)!(null);
  expect(frame.style.display).toBe("none");
  places.get(node)!(at(100, 200));
  expect(frame.style.display).toBe("block");
});

test("the fallback shows until the ad fills, and again when none came; the frame hides then", async () => {
  const { provider, done } = recording();
  const statuses: AdStatus[] = [];
  const { root } = await mount(
    () => <AdSlot provider={provider} width={728} height={90} fallback={<Box width={11} height={11} />} onStatusChange={(s) => statuses.push(s)} />,
    host,
  );
  const fallback = () => root.find((n) => n.props.width === 11);
  places.get(root)!(at(0, 0));
  await settle();
  scripts()[0]!.emit("load");
  await settle();
  expect(fallback()).toBeTruthy();
  done[0]!(false);
  flush();
  expect(fallback()).toBeTruthy();
  expect(frames()[0]!.style.display).toBe("none");
  expect(statuses).toEqual(["waiting", "loading", "unfilled"]);
});

test("a filled ad takes the fallback away, and the slot's size does not change", async () => {
  const { provider, done } = recording();
  const { root } = await mount(() => <AdSlot provider={provider} width={728} height={90} fallback={<Box width={11} height={11} />} />, host);
  places.get(root)!(at(0, 0));
  await settle();
  scripts()[0]!.emit("load");
  await settle();
  done[0]!(true);
  flush();
  expect(root.find((n) => n.props.width === 11)).toBeFalsy();
  expect([root.props.width, root.props.height]).toEqual([728, 90]);
});

test("the provider's script loads once for the page, however many slots show, and again for none after it loaded", async () => {
  const { provider } = recording();
  const [three, setThree] = createSignal(true);
  const { root } = await mount(
    () => (
      <Box>
        <AdSlot provider={provider} width={728} height={90} />
        <AdSlot provider={provider} width={728} height={91} />
        {three() && <AdSlot provider={provider} width={728} height={92} />}
      </Box>
    ),
    host,
  );
  for (const n of root.children) places.get(n)!(at(0, 0));
  await settle();
  expect(scripts()).toHaveLength(1);
  expect(scripts()[0]!.src).toBe("https://ads.example/s.js");
  expect(scripts()[0]!.getAttribute("crossorigin")).toBeNull();
  setThree(false);
  flush();
  setThree(true);
  flush();
  for (const n of root.children) places.get(n)?.(at(0, 0));
  await settle();
  expect(scripts()).toHaveLength(1);
});

test("unmounted, the slot takes its ad's frame out of the page and stops following its place", async () => {
  const { provider } = recording();
  const [shown, setShown] = createSignal(true);
  await mount(() => <Box>{shown() && <AdSlot provider={provider} width={728} height={90} />}</Box>, host);
  const [node] = [...places.keys()];
  places.get(node)!(at(0, 0));
  await settle();
  expect(frames()).toHaveLength(1);
  setShown(false);
  flush();
  expect(frames()).toHaveLength(0);
  expect(places.size).toBe(0);
});

test("on a TV and in an app's own shell the slot draws nothing and loads no script; enabled overrides it", async () => {
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/87" });
  expect(adsAllowed()).toBe(false);
  const { provider } = recording();
  const statuses: AdStatus[] = [];
  const { root } = await mount(
    () => (
      <Box width={5}>
        <AdSlot provider={provider} width={728} height={90} onStatusChange={(s) => statuses.push(s)} />
      </Box>
    ),
    host,
  );
  expect(root.children).toHaveLength(0);
  expect(places.size).toBe(0);
  expect(statuses).toEqual(["off"]);
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh) Chrome/120" });
  vi.stubGlobal("__TAURI_INTERNALS__", {});
  expect(adsAllowed()).toBe(false);
  vi.stubGlobal("__TAURI_INTERNALS__", undefined);
  expect(adsAllowed()).toBe(true);
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel; wv) Chrome/120" });
  expect(adsAllowed()).toBe(false);
  const forced = await mount(() => <AdSlot provider={provider} width={728} height={90} enabled />, createTestHostWithPlace());
  expect(forced.root.props.width).toBe(728);
});

/** Another test host that follows places too. */
function createTestHostWithPlace() {
  const h = createTestHost();
  h.pagePlace = host.pagePlace;
  return h;
}

test("without consent no script loads and no ad is asked for; consent given loads it", async () => {
  const { provider } = recording();
  const [consent, setConsent] = createSignal(false);
  const { root } = await mount(() => <AdSlot provider={provider} width={728} height={90} consent={consent()} />, host);
  expect(places.size).toBe(0);
  setConsent(true);
  flush();
  places.get(root)!(at(0, 0));
  await settle();
  expect(scripts()).toHaveLength(1);
});

test("a blocked script leaves the fallback; without the adapter's pagePlace the fallback shows and nothing is put in the page", async () => {
  const { provider } = recording("https://ads.example/blocked.js");
  const statuses: AdStatus[] = [];
  const { root } = await mount(() => <AdSlot provider={provider} width={728} height={90} onStatusChange={(s) => statuses.push(s)} />, host);
  places.get(root)!(at(0, 0));
  await settle();
  scripts()[0]!.emit("error");
  await settle();
  expect(statuses.at(-1)).toBe("blocked");
  expect(frames()[0]!.style.display).toBe("none");

  const plain = createTestHost();
  const seen: AdStatus[] = [];
  await mount(() => <AdSlot provider={provider} width={728} height={90} fallback={<Box width={11} />} onStatusChange={(s) => seen.push(s)} />, plain);
  expect(seen.at(-1)).toBe("unsupported");
});

test("the size follows the stage's width through sizes, and a height through aspect", () => {
  const sizes = [{ width: 640, height: 100 }, { minWidth: 1200, width: 1456, height: 180 }];
  expect(adSlotSize({ sizes }, 960)).toEqual({ width: 640, height: 100 });
  expect(adSlotSize({ sizes }, 1920)).toEqual({ width: 1456, height: 180 });
  expect(adSlotSize({ width: 1200, aspect: 4 }, 1920)).toEqual({ width: 1200, height: 300 });
  expect(adSlotSize({}, 1920)).toEqual({ width: 1920, height: 250 });
});

test("insProvider makes the network's element with the slot's attributes over its own, and test ones in test mode, and reads its status", () => {
  vi.useFakeTimers();
  const provider = insProvider({
    script: "https://ads.example/s.js?client=c",
    className: "net-slot",
    queue: "netQueue",
    attributes: { "data-client": "c" },
    testAttributes: { "data-test": "on" },
  });
  const el = provider.create({ attributes: { "data-slot": "1" }, test: true, width: 728, height: 90 }) as unknown as FakeElement;
  expect(el.tagName).toBe("ins");
  expect(el.className).toBe("net-slot");
  expect(Object.fromEntries(el.attributes)).toEqual({ "data-client": "c", "data-test": "on", "data-slot": "1" });
  const filled: boolean[] = [];
  provider.fill(el as unknown as HTMLElement, (f) => filled.push(f), { attributes: {}, test: false, width: 1, height: 1 });
  expect((globalThis as unknown as { netQueue: unknown[] }).netQueue).toEqual([{}]);
  vi.advanceTimersByTime(8000);
  expect(filled).toEqual([false]);
  el.setAttribute("data-ad-status", "filled");
  provider.fill(el as unknown as HTMLElement, (f) => filled.push(f), { attributes: {}, test: false, width: 1, height: 1 });
  expect(filled).toEqual([false, true]);
});

test("testAdProvider fills with no script, or leaves the fallback with fills: false", () => {
  vi.useFakeTimers();
  const provider = testAdProvider();
  expect(provider.script).toBeUndefined();
  const el = provider.create({ attributes: {}, test: true, width: 728, height: 90 }) as unknown as FakeElement;
  expect(el.textContent).toBe("Test ad 728×90");
  const filled: boolean[] = [];
  provider.fill(el as unknown as HTMLElement, (f) => filled.push(f), { attributes: {}, test: true, width: 728, height: 90 });
  vi.advanceTimersByTime(300);
  expect(filled).toEqual([true]);
  testAdProvider({ fills: false }).fill(el as unknown as HTMLElement, (f) => filled.push(f), { attributes: {}, test: true, width: 728, height: 90 });
  vi.advanceTimersByTime(300);
  expect(filled).toEqual([true, false]);
});

test("covered hides the ad and shows it again where it is; stageInset is handed to the adapter, read as it changes", async () => {
  const { provider, done } = recording();
  const [covered, setCovered] = createSignal(false);
  const [top, setTop] = createSignal(100);
  let options: { inset?: { top?: number } } | undefined;
  host.pagePlace = (node, callback, o) => {
    places.set(node, callback);
    options = o;
    return () => places.delete(node);
  };
  const { root } = await mount(() => <AdSlot provider={provider} width={728} height={90} covered={covered()} stageInset={{ top: top() }} />, host);
  expect(options!.inset).toEqual({ top: 100 });
  setTop(40);
  flush();
  expect(options!.inset).toEqual({ top: 40 });
  places.get(root)!(at(0, 300));
  await settle();
  scripts()[0]!.emit("load");
  await settle();
  done[0]!(true);
  const frame = frames()[0]!;
  expect(frame.style.display).toBe("block");
  setCovered(true);
  flush();
  expect(frame.style.display).toBe("none");
  places.get(root)!(at(0, 200));
  expect(frame.style.display).toBe("none");
  setCovered(false);
  flush();
  expect([frame.style.display, frame.style.top]).toEqual(["block", "200px"]);
});

test("a slot covered when it first shows asks for no ad until it is uncovered", async () => {
  const { provider } = recording();
  const [covered, setCovered] = createSignal(true);
  const { root } = await mount(() => <AdSlot provider={provider} width={728} height={90} covered={covered()} />, host);
  places.get(root)!(at(0, 0));
  await settle();
  expect(scripts()).toHaveLength(0);
  setCovered(false);
  flush();
  await settle();
  expect(scripts()).toHaveLength(1);
});
