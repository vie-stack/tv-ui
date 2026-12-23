// Ad providers for AdSlot: what makes an ad's DOM element and asks its network to fill it. Plain DOM,
// read only once a slot is allowed to load an ad: nothing here runs at import.
import { globalScope } from "@tv-ui/core";

/** What an {@link AdProvider} is asked to make for one slot. */
export interface AdRequest {
  /** The slot's attributes (its slot id, a format), over the provider's own. */
  attributes: Readonly<Record<string, string>>;
  /** Whether the slot asks for a test ad (no real impression or click is counted). */
  test: boolean;
  /** The slot's size on the page, in CSS pixels, when the element is made. */
  width: number;
  height: number;
}

/**
 * A source of web display ads: the script it needs (loaded once for the page, before the first slot
 * fills), the element it fills, and how it fills it. {@link insProvider} is the one for networks that
 * fill an `<ins>` element after a shared script; {@link testAdProvider} draws a test ad with no network.
 */
export interface AdProvider {
  /** The network's script, loaded once for the whole page when the first slot is allowed to load an ad. None: no script. */
  script?: string;
  /** Attributes of that script's element (`crossorigin`, a nonce). */
  scriptAttributes?: Readonly<Record<string, string>>;
  /** Makes the slot's element. It is put in the page before {@link fill} is called. */
  create(request: AdRequest): HTMLElement;
  /**
   * Asks the network to fill `element`, once it is in the page and the script is loaded; calls
   * `done(true)` when an ad is in it, `done(false)` when none came (no fill). May return a function
   * that stops watching.
   */
  fill(element: HTMLElement, done: (filled: boolean) => void, request: AdRequest): (() => void) | void;
}

const scripts = new Map<string, Promise<void>>();

/**
 * Loads `src` once for the page: every later call (another slot, another provider with the same
 * script) gets the same promise, and a script already in the page is not added again. Rejects when
 * the script fails to load (a blocker, no network).
 */
export function loadAdScript(src: string, attributes: Readonly<Record<string, string>> = {}): Promise<void> {
  let loading = scripts.get(src);
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const doc = globalScope.document;
    if (!doc?.createElement) return reject(new Error("no document"));
    const existing = doc.querySelector?.(`script[src="${src}"]`);
    if (existing && (existing as HTMLElement).dataset?.tvUiLoaded) return resolve();
    const script = (existing as HTMLScriptElement | null) ?? doc.createElement("script");
    script.addEventListener("load", () => {
      if (script.dataset) script.dataset.tvUiLoaded = "1";
      resolve();
    });
    script.addEventListener("error", () => {
      scripts.delete(src);
      reject(new Error(`could not load ${src}`));
    });
    if (existing) return;
    script.async = true;
    for (const name in attributes) script.setAttribute(name, attributes[name]!);
    script.src = src;
    (doc.head ?? doc.body).appendChild(script);
  });
  scripts.set(src, loading);
  return loading;
}

/** Forgets the scripts {@link loadAdScript} loaded: for tests. */
export function forgetAdScripts(): void {
  scripts.clear();
}

/** Options of {@link insProvider}. */
export interface InsProviderOptions {
  /** The network's script address (with the publisher's client id where the network asks for it). */
  script: string;
  /** Attributes of the script's element. Default `{ crossorigin: "anonymous" }`. */
  scriptAttributes?: Readonly<Record<string, string>>;
  /** The class the network finds its slots by. */
  className: string;
  /** The name of the page's global queue each new slot pushes `{}` to, so the script fills it. */
  queue: string;
  /** Attributes every slot's element gets (the publisher's client id). A slot's own `attributes` come over them. */
  attributes?: Readonly<Record<string, string>>;
  /** Attributes a slot in test mode gets as well (the network's test flag). */
  testAttributes?: Readonly<Record<string, string>>;
  /** The attribute the network writes when it is done, and its value for an ad that filled. Default `"data-ad-status"`, `"filled"`. */
  statusAttribute?: string;
  filledValue?: string;
  /** How long to wait for the network before the slot counts as not filled, in ms. Default 8000. */
  timeout?: number;
}

/**
 * A provider for ad networks that load one script and fill each `<ins>` element of a class after a
 * `{}` is pushed to a global queue, and mark it with a status attribute. Nothing of a network is built
 * in: every address, class, queue and id comes from the app.
 */
export function insProvider(options: InsProviderOptions): AdProvider {
  const status = options.statusAttribute ?? "data-ad-status";
  return {
    script: options.script,
    scriptAttributes: options.scriptAttributes ?? { crossorigin: "anonymous" },
    create(request) {
      const ins = globalScope.document.createElement("ins");
      ins.className = options.className;
      ins.style.display = "block";
      ins.style.width = "100%";
      ins.style.height = "100%";
      const attributes = { ...options.attributes, ...(request.test ? options.testAttributes : undefined), ...request.attributes };
      for (const name in attributes) ins.setAttribute(name, attributes[name]!);
      return ins;
    },
    fill(element, done) {
      const g = globalScope as unknown as Record<string, unknown[] | undefined>;
      try {
        (g[options.queue] = g[options.queue] || []).push({});
      } catch {
        done(false);
        return;
      }
      const read = () => {
        const value = element.getAttribute(status);
        if (value) done(value === (options.filledValue ?? "filled"));
        return !!value;
      };
      if (read()) return;
      const Observer = (globalScope as { MutationObserver?: typeof MutationObserver }).MutationObserver;
      const observer = Observer ? new Observer(() => read() && stop()) : undefined;
      observer?.observe(element, { attributes: true, attributeFilter: [status] });
      const timer = setTimeout(() => {
        if (!read()) done(false);
        stop();
      }, options.timeout ?? 8000);
      const stop = () => {
        observer?.disconnect();
        clearTimeout(timer);
      };
      return stop;
    },
  };
}

/** Options of {@link testAdProvider}. */
export interface TestAdProviderOptions {
  /** Whether the test ad fills. Default `true`; `false` shows the slot's fallback, as a network with no ad would. */
  fills?: boolean;
  /** How long it takes to fill, in ms. Default 300. */
  delay?: number;
  /** The text on the test ad. Default `"Test ad"` and its size. */
  text?: string;
}

/**
 * A provider that loads no script and draws a test ad of its own in the page (a striped box with its
 * size): what docs, a development build and a screenshot show where no real ad should load.
 */
export function testAdProvider(options: TestAdProviderOptions = {}): AdProvider {
  return {
    create(request) {
      const doc = globalScope.document;
      const box = doc.createElement("div");
      const s = box.style;
      s.width = "100%";
      s.height = "100%";
      s.boxSizing = "border-box";
      s.display = "none";
      s.alignItems = "center";
      s.justifyContent = "center";
      s.font = "600 14px system-ui, sans-serif";
      s.color = "#1f2937";
      s.border = "1px solid #9ca3af";
      s.background = "repeating-linear-gradient(45deg, #fde68a, #fde68a 12px, #fcd34d 12px, #fcd34d 24px)";
      box.textContent = options.text ?? `Test ad ${Math.round(request.width)}×${Math.round(request.height)}`;
      box.setAttribute("data-test-ad", "");
      return box;
    },
    fill(element, done) {
      const timer = setTimeout(() => {
        if (options.fills === false) return done(false);
        element.style.display = "flex";
        done(true);
      }, options.delay ?? 300);
      return () => clearTimeout(timer);
    },
  };
}
