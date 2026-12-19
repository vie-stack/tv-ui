// The app's language as a signal, and `t()` that reads it: a language switch changes every text in
// place, as a live theme changes every color (`liveTheme`), so nothing is made again and the focus,
// the scroll, an open dialog and text being typed all stay. Opt-in: an app with one language ships
// none of it. Renderer-agnostic: it is a signal and plain strings.
import { createSignal } from "solid-js";

/** One language's strings, by key. */
export type Messages<K extends string> = Readonly<Record<K, string>>;

/** Another language: its strings, or a function that loads them (a dynamic `import()`, its module's `default` too). */
export type MessagesSource<K extends string> =
  | Partial<Messages<K>>
  | (() => Promise<Partial<Messages<K>> | { default: Partial<Messages<K>> }>);

export interface I18nOptions<L extends string, K extends string> {
  /** The fallback language's code: every key has a string in it. */
  fallback: L;
  /** The fallback language's strings, every key. */
  messages: Messages<K>;
  /** The other languages. A key one of them leaves out shows the fallback's string. */
  languages?: { readonly [lang in L]?: MessagesSource<K> };
  /** The language at the start (a stored setting). Default the fallback. Await {@link I18n.ready} before the first frame so it shows no fallback text first. */
  lang?: L;
}

export interface I18n<L extends string, K extends string> {
  /** The language shown now (a signal). */
  lang(): L;
  /**
   * Switches the language: its strings load first when they are a loader, then every `t()` read where
   * it draws changes in place. Resolves once it shows.
   */
  setLang(next: L): Promise<void>;
  /** Resolves once the language at the start has its strings. */
  ready(): Promise<void>;
  /** The string for `key` in the language shown now, `{{name}}` filled from `values`. Read it where it draws (a prop, a getter), never into a `const` at setup. */
  t(key: K, values?: Readonly<Record<string, string | number>>): string;
}

const fill = (template: string, values?: Readonly<Record<string, string | number>>): string =>
  values ? template.replace(/\{\{(\w+)\}\}/g, (match, name: string) => (name in values ? String(values[name]) : match)) : template;

/**
 * The app's languages: `lang()` and `t()` read signals, so give the strings to the kit where it draws
 * (`label={t("save")}`, `title={t("settings")}`) and a {@link I18n.setLang} redraws them in place.
 * Never draw the app again on a switch (a `<Show keyed>` around it): that makes every node again and
 * loses the focus, the scroll, an open dialog and text being typed.
 */
export function createI18n<L extends string, K extends string>(options: I18nOptions<L, K>): I18n<L, K> {
  const first = options.lang ?? options.fallback;
  // A signal holds a value that is never a function; these never are, as the casts tell it.
  type Code = Exclude<L, Function>;
  type Loaded = Exclude<Partial<Record<L, Partial<Messages<K>>>>, Function>;
  const [lang, setShown] = createSignal(first as Code, { ownedWrite: true });
  // The loaded strings of each language, a signal so a `t()` read before they came in reads them after.
  const [loaded, setLoaded] = createSignal({ [options.fallback]: options.messages } as Loaded, { ownedWrite: true });
  const loading = new Map<L, Promise<void>>();
  const load = (code: L): Promise<void> => {
    if (loaded()[code]) return Promise.resolve();
    const known = loading.get(code);
    if (known) return known;
    const source = options.languages?.[code];
    const done = (async () => {
      const got = typeof source === "function" ? await source() : (source ?? {});
      const strings = ("default" in got && typeof got.default === "object" ? got.default : got) as Partial<Messages<K>>;
      setLoaded((all) => ({ ...all, [code]: strings }) as Loaded);
    })();
    loading.set(code, done);
    return done;
  };
  const start = load(first);
  return {
    lang,
    async setLang(next) {
      await load(next);
      setShown(() => next as Code);
    },
    ready: () => start,
    t(key, values) {
      const strings = loaded();
      return fill(strings[lang()]?.[key] ?? options.messages[key], values);
    },
  };
}
