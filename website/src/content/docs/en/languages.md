---
title: Languages and themes at runtime
description: Switch the app's language or its dark and light theme while it runs, in place - createI18n from @tv-ui/app/i18n and liveTheme - so the focus, the scroll, an open dialog and text being typed all stay.
group: Guide
order: 1.65
---

A language setting or a dark and light switch changes the app while it runs. In a tv-ui app it changes it **in place**: every text and every color is redrawn where it is, and nothing is made again. The focus, every list's scroll, an open dialog or menu and the text being typed in a field all stay where they are, with no blank frame.

The rule for every app: **never draw the app again to switch a language or a theme.** A `<Show when={lang()} keyed>` (or a `key` on the root, or a remount) around the app makes every node again, so the focus, the scroll, the dialogs and the fields all start over. Use the reactive theme and `t()` below instead.

## The language: `createI18n`

`createI18n` from `@tv-ui/app/i18n` (opt-in) keeps the language in a signal. `t(key)` reads it, so a string given to a component where it draws (a prop, a child) changes when the language does.

```tsx
import { createI18n } from "@tv-ui/app/i18n";
import { Button } from "@tv-ui/component";

const en = { play: "Play", episodes: "{{count}} episodes" };

export const i18n = createI18n<"en" | "vi", keyof typeof en>({
  fallback: "en",
  messages: en,
  // Another language: its strings, or a loader so it is downloaded only when chosen.
  languages: { vi: () => import("./vi") },
  lang: localStorage.getItem("lang") === "vi" ? "vi" : "en",
});
export const { t } = i18n;

function Actions(props: { count: number }) {
  return (
    <>
      <Button>{t("play")}</Button>
      <Button variant="secondary">
        {t("episodes", { count: props.count })}
      </Button>
    </>
  );
}

// A setting: the language's strings load first, then every text changes in place.
const choose = (lang: "en" | "vi") => i18n.setLang(lang);
```

| Name | Type | Description |
| --- | --- | --- |
| `createI18n` | `(options) => I18n` | The app's languages. |
| `options.fallback` | `string` | The fallback language's code. |
| `options.messages` | `Record<Key, string>` | The fallback's strings: every key. |
| `options.languages` | `{ [lang]: strings \| () => Promise<strings> }` | The other languages. A loader may return a module whose `default` is the strings. A key a language leaves out shows the fallback's string. |
| `options.lang` | `string` | The language at the start (a stored setting). Default the fallback. |
| `i18n.lang` | `() => string` | The language shown now (a signal). |
| `i18n.setLang` | `(lang) => Promise<void>` | Loads the language's strings if they are not in yet, then shows it. |
| `i18n.ready` | `() => Promise<void>` | Resolves once the starting language has its strings: await it before the first frame. |
| `i18n.t` | `(key, values?) => string` | The string in the language shown now, `{{name}}` filled from `values`. |

Read `t()` where the text is drawn. A string copied into a `const` at setup (`const label = t("play")`) keeps the language it had; write `() => t("play")` or put the call in the JSX.

## Chinese, Japanese and Thai: `lineBreaks`

These languages write no space between words, and a renderer breaks a line only at a space, so a whole sentence stays on one line and is cut. The opt-in `lineBreaks` extension wraps it: Chinese and Japanese between characters (never with a closing mark or a small kana at the start of a line), Thai, Lao, Khmer and Burmese between words, which the browser's own dictionary finds (`Intl.Segmenter`; without it, between characters). It works out the lines when the text, the font or the width changes, never per frame, and leaves every other text as it was.

```tsx
import { lineBreaks } from "@tv-ui/adapter-viestack/line-breaks";

const { render } = await startVieStack({ theme, add: [lineBreaks] });
```

Under `@tv-ui/adapter-solidtv` it is `@tv-ui/adapter-solidtv/line-breaks`, in `startSolidTV`'s `add`. In both, put it after `truncate` when you list the extensions yourself.

The default font has none of these letters. @js-stack/renderer draws them in a font of the device; under `@tv-ui/adapter-solidtv` load a font that holds them.

## The theme: `liveTheme`

`liveTheme` from `@tv-ui/component/theme/live` (opt-in) is the theme half: give the `ThemeProvider`, or `AppFrame`'s `theme`, one live theme, and a switch recolors every node in place. See [Theme](/components/theme#switching-the-theme-while-the-app-runs).

```tsx
<AppFrame theme={liveTheme(() => (dark() ? darkTheme : lightTheme))}>
  <Screens />
</AppFrame>;
```

## What an app's own code keeps live

- **Text:** `t()` in a prop or a child, or a function that calls it. Never a string computed once at setup.
- **Colors:** a token read where it is drawn (`color={theme.colors.primary}`), never copied into a `const` at setup.
- **Pictures the app draws itself** (a canvas, a texture made from text): draw them in an effect that reads `t()` and the theme, so a switch draws them again.
- **An app's own look tokens** beside the kit's: the same `liveTheme` Proxy works for any object of tokens.

Both adapters pass the same spec: a switch of the language and the theme keeps a scrolled list's place and focus, an open dialog and the text being typed in it, and makes no row again.

## Cost

Opt-in: an app with one language ships none of `@tv-ui/app/i18n`, and one with one theme none of `liveTheme`. The size check's `app-i18n` and `theme-live` apps measure each.
