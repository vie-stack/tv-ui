# Preview fonts (public/fonts)

The live previews draw text with @solidtv/renderer, which needs the theme's font (Geist 400, the docs site's own font) as an MSDF atlas in WebGL and as a web font in its Canvas2D fallback. The same font is the app font of `@tv-ui/app` (`packages/app/fonts`), built by the same script.

- Source: Geist's official release (v1.10.0, the `geist-font-v1.10.0.zip` archive), its static `Geist/ttf/Geist-Regular.ttf`, and for the opt-in weights `Geist-Medium.ttf` (500) and `Geist-SemiBold.ttf` (600), each cut the same way into files of its own name (`Geist-SemiBold.woff`, `Geist-SemiBold-vi.json`); the previews load all three faces (the themes' titles are semibold, the theme page shows every weight). License: SIL Open Font License 1.1, `Geist-LICENSE.txt` (the release's `OFL.txt`), beside the fonts here and in `packages/app/fonts`.
- `Geist-Regular.woff`: the font cut to printable ASCII, Latin-1, `– — ‘ ’ “ ” • … € ™ → × · © ® °`, every Vietnamese letter (ă â đ ê ô ơ ư, Ĩ ĩ Ũ ũ, both cases, and every precomposed toned letter, U+1EA0 to U+1EF9), the dotted circle (U+25CC) and the five tone marks (U+0301, U+0300, U+0309, U+0303, U+0323), and every other Latin letter, punctuation mark, currency sign and combining mark the font has (U+0100 to U+024F, U+1E00 to U+1EFF, U+2000 to U+206F, U+20A0 to U+20C0, U+0300 to U+036F), its kerning and its mark anchors kept: 20 KB.
- `Geist-Regular-vi.json` / `.png`: its MSDF atlas with all of those characters, the Vietnamese pack of the app font (the previews show Vietnamese pages and every keyboard layout). Made with [msdf-bmfont-xml](https://github.com/soimy/msdf-bmfont-xml) 2.8.0 at 48 px with a distance range of 4 (`-s 48 -r 4 -t msdf -m 1024,1024 --pot --smart-size`); the font's metrics (hhea ascender 1005, descender -295, lineGap 0, unitsPerEm 1000, OS/2 capHeight 710, xHeight 530) are added as `lightningMetrics`, which the renderer reads; the kerning pairs of at least 2 pixels at 48 px are kept; the texture is saved without its alpha channel (all 255; the shader reads the three color channels).
- The tone keys' marks: Geist has the dotted circle and anchors the marks on it, so a browser's shaping (@js-stack/renderer's Canvas2D text, @solidtv/renderer's fallback) puts each mark over it. An MSDF layout places no mark by anchors, so the atlas sets each mark's `xoffset`/`yoffset` to where those anchors put it after the circle, and its `xadvance` to 0. `packages/app/src/fonts.test.ts` checks both folders' atlases.

A text that uses a character outside the atlas draws nothing for it: add the character to `scripts/fonts/build-font.py` and rebuild every folder at once, from the release's TTF (needs `pip install fonttools zopfli pillow` and npx):

```sh
python3 scripts/fonts/build-font.py <release>/Geist/ttf/Geist-Regular.ttf packages/app/fonts website/public/fonts=vi
python3 scripts/fonts/build-font.py <release>/Geist/ttf/Geist-Medium.ttf packages/app/fonts website/public/fonts=vi
python3 scripts/fonts/build-font.py <release>/Geist/ttf/Geist-SemiBold.ttf packages/app/fonts website/public/fonts=vi
```

The script reads the license from `OFL.txt` beside the TTF: copy the release's `OFL.txt` into `Geist/ttf/` first.

`packages/app/fonts` gets the woff and all three atlases of the app font (`Geist-Regular`: ASCII, the punctuation and the tone keys' circle and marks; `Geist-Regular-latin`: and Latin-1; `Geist-Regular-vi`: and the Vietnamese letters), of which `startSolidTV` loads one, from the app's languages; `website/public/fonts=vi` only the woff and the Vietnamese pack.
