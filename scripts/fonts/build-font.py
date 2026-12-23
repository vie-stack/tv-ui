"""Builds a face of the kit's app font (Geist) from the font's official release: a woff and three MSDF atlases.

The kit's text is Geist 400 (`Geist-Regular.ttf`); an app that draws its titles semibold, or its
labels medium, loads `Geist-SemiBold` (600) or `Geist-Medium` (500) too (`weights` of `@tv-ui/app`'s
starts). This script cuts one of the font's static faces (from the release's `Geist/ttf/`, SIL Open
Font License, `OFL.txt` beside it) and writes, under the face's own name (`Geist-Regular` below,
`Geist-SemiBold`, `Geist-Medium`), into each folder given:

- `Geist-Regular.woff`: every character below, the Vietnamese letters included (they add about 2 KB),
  and every other Latin letter the font has, its punctuation and currency signs (`WOFF_EXTRA`), for
  Canvas2D text (@js-stack/renderer, @solidtv/renderer's fallback): about 20 KB;
- `Geist-Regular.json` / `.png`: the MSDF atlas @solidtv/renderer's WebGL text draws with by
  default: printable ASCII, the punctuation the kit draws (`– — ‘ ’ “ ” • … € ™ → × · © ® °`), and the
  dotted circle (U+25CC) with the five tone marks (U+0301, U+0300, U+0309, U+0303, U+0323) the
  Vietnamese keyboard's tone keys show;
- `Geist-Regular-latin.json` / `.png`: that and Latin-1 (é ñ ü ß ¿, the keyboard layouts' letters);
- `Geist-Regular-vi.json` / `.png`: the Vietnamese pack, Latin-1 and the Vietnamese letters (ă â đ ê
  ô ơ ư, Ĩ ĩ Ũ ũ, upper and lower case, and every precomposed toned letter, U+1EA0 to U+1EF9).
  Each atlas is larger than the one before (Latin-1 about doubles the first, Vietnamese adds as much
  again), so an app loads the larger ones only when its languages need them;
- `Geist-LICENSE.txt`: the release's `OFL.txt`.

Geist has the dotted circle and anchors each mark on it in its mark-to-base lookups, so a browser's
shaping puts a mark centered above the circle (or the dot below it). An MSDF layout places no mark
by anchors, so in each atlas a mark's `xoffset` and `yoffset` are set to where those anchors put it
after a dotted circle, and its `xadvance` is 0. The font's metrics are added to each atlas as
`lightningMetrics`, which @solidtv/renderer reads. An atlas keeps the kerning pairs of at least
`KERN` pixels at its size (0.04 em): the many smaller ones would make its data three times larger
for no visible change. Its texture is saved without the alpha channel, which msdf-bmfont-xml fills
with 255 (the shader reads the three color channels).

Needs fontTools, zopfli and Pillow (`pip install fonttools zopfli pillow`) and npx (msdf-bmfont-xml).
Usage: python3 scripts/fonts/build-font.py <Geist-Regular.ttf> packages/app/fonts website/public/fonts=vi
(a folder followed by `=` and atlases, `basic`, `latin` or `vi`, takes only those, with the woff).
Run it once per face: `Geist-Regular.ttf`, `Geist-Medium.ttf`, `Geist-SemiBold.ttf`.
"""

import json
import os
import shutil
import subprocess
import sys
import tempfile

from fontTools import subset
from fontTools.ttLib import TTFont, sfnt
from PIL import Image

# Packed with zopfli: zlib alone makes a woff a few hundred bytes larger.
try:
    import zopfli  # noqa: F401

    sfnt.USE_ZOPFLI = True
except ImportError:
    print("zopfli is not installed: the woffs are packed with zlib, a little larger")

CIRCLE = 0x25CC
MARKS = [0x0301, 0x0300, 0x0309, 0x0303, 0x0323]
FAMILY = "Geist"
# The atlas's settings: the glyphs drawn at 48 px with a distance range of 4.
SIZE = 48
RANGE = 4
# The least kerning an atlas keeps, in pixels at SIZE.
KERN = 2

BASIC = list(range(0x20, 0x7F)) + [ord(c) for c in "–—‘’“”•…€™→×·©®°"] + [CIRCLE] + MARKS
# Latin-1's letters and symbols, but the soft hyphen, which draws nothing.
LATIN = BASIC + [c for c in range(0xA1, 0x100) if c != 0xAD and c not in BASIC]
VIETNAMESE = [0x102, 0x103, 0x110, 0x111, 0x128, 0x129, 0x168, 0x169, 0x1A0, 0x1A1, 0x1AF, 0x1B0] + list(range(0x1EA0, 0x1EFA))
# The woff holds every Latin letter the font has (Latin Extended A, B and Additional, a title in
# Polish or Turkish), the general punctuation, the currency signs and the combining marks: about
# 4 KB more than the Vietnamese atlas's characters, and still smaller than the kit's earlier font.
WOFF_EXTRA = list(range(0x100, 0x250)) + list(range(0x1E00, 0x1F00)) + list(range(0x2000, 0x2070)) + list(range(0x20A0, 0x20C1)) + list(range(0x300, 0x370))
# The face's files are named after its TTF (`Geist-SemiBold.ttf`: `Geist-SemiBold.woff`, `Geist-SemiBold-vi.json`):
# set by main from the source.
ATLASES = {}
WOFF = "Geist-Regular"


def name_files(source):
    """Names the woff and the atlases after the face's TTF."""
    global WOFF, ATLASES
    WOFF = os.path.splitext(os.path.basename(source))[0]
    ATLASES = {WOFF: BASIC, f"{WOFF}-latin": LATIN, f"{WOFF}-vi": LATIN + VIETNAMESE}


def lookups(font, kind):
    """Each subtable of the GPOS lookups of `kind` (4: mark to base), extensions unwrapped."""
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            if lookup.LookupType == 9:
                if sub.ExtensionLookupType == kind:
                    yield sub.ExtSubTable
            elif lookup.LookupType == kind:
                yield sub


def mark_shift(font, mark, base, advance):
    """How far the anchors move `mark` from where it draws after `base`, in font units (y up)."""
    for sub in lookups(font, 4):
        if mark in sub.MarkCoverage.glyphs and base in sub.BaseCoverage.glyphs:
            m = sub.MarkArray.MarkRecord[sub.MarkCoverage.glyphs.index(mark)]
            b = sub.BaseArray.BaseRecord[sub.BaseCoverage.glyphs.index(base)].BaseAnchor[m.Class]
            return b.XCoordinate - m.MarkAnchor.XCoordinate - advance, b.YCoordinate - m.MarkAnchor.YCoordinate
    sys.exit(f"no anchor for {mark} on {base}")


def cut(source, codes, extra=()):
    """The font cut to `codes` and those of `extra` it has, its layout tables kept (kerning, marks on their bases)."""
    font = TTFont(source)
    cmap = font.getBestCmap()
    missing = [f"U+{c:04X}" for c in codes if c not in cmap]
    if missing:
        sys.exit(f"{source} has no {', '.join(missing)}")
    options = subset.Options()
    options.layout_features = ["kern", "mark", "mkmk", "ccmp", "locl"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.hinting = False
    options.desubroutinize = True
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=list(codes) + [c for c in extra if c in cmap])
    cutter.subset(font)
    return font


def atlas(font, codes, tmp, name):
    """The MSDF atlas of `codes`, made by msdf-bmfont-xml, with the font's metrics and the marks placed."""
    ttf = os.path.join(tmp, f"{name}.ttf")
    font.flavor = None
    font.save(ttf)
    chars = os.path.join(tmp, f"{name}.txt")
    with open(chars, "w", encoding="utf-8") as f:
        f.write("".join(chr(c) for c in codes))
    out = os.path.join(tmp, name)
    os.makedirs(out)
    subprocess.run(
        ["npx", "-y", "msdf-bmfont-xml@2.8.0", "-f", "json", "-o", os.path.join(out, name), "-i", chars,
         "-s", str(SIZE), "-r", str(RANGE), "-t", "msdf", "-m", "1024,1024", "--pot", "--smart-size", ttf],
        check=True, stdout=subprocess.DEVNULL, cwd=out,
    )
    data = [n for n in os.listdir(out) if n.endswith(".json")]
    with open(os.path.join(out, data[0]), encoding="utf-8") as f:
        result = json.load(f)
    if len(result["pages"]) != 1:
        sys.exit(f"{name}: the atlas takes {len(result['pages'])} pages; the renderer reads one")
    hhea, os2 = font["hhea"], font["OS/2"]
    result["lightningMetrics"] = {
        "ascender": hhea.ascent,
        "descender": hhea.descent,
        "lineGap": hhea.lineGap,
        "unitsPerEm": font["head"].unitsPerEm,
        "capHeight": os2.sCapHeight,
        "xHeight": os2.sxHeight,
    }
    result["kernings"] = [k for k in result.get("kernings", []) if abs(k["amount"]) >= KERN]
    cmap = font.getBestCmap()
    circle = cmap[CIRCLE]
    advance = font["hmtx"][circle][0]
    scale = SIZE / font["head"].unitsPerEm
    for c in result["chars"]:
        if c["id"] in MARKS:
            dx, dy = mark_shift(font, cmap[c["id"]], circle, advance)
            c["xoffset"] = round(c["xoffset"] + dx * scale, 2)
            c["yoffset"] = round(c["yoffset"] - dy * scale, 2)
            c["xadvance"] = 0
    result["pages"] = [f"{name}.png"]
    png = os.path.join(out, [n for n in os.listdir(out) if n.endswith(".png")][0])
    Image.open(png).convert("RGB").save(png, optimize=True)
    return result, png


def main(source, targets):
    name_files(source)
    # A folder, or a folder and the atlases it takes: `website/public/fonts=vi`.
    folders = {}
    for target in targets:
        folder, _, only = target.partition("=")
        folders[folder] = [f"{WOFF}-{a}" if a != "basic" else WOFF for a in only.split(",")] if only else list(ATLASES)
    with tempfile.TemporaryDirectory() as tmp:
        font = cut(source, ATLASES[f"{WOFF}-vi"], WOFF_EXTRA)
        font.flavor = "woff"
        woff = os.path.join(tmp, f"{WOFF}.woff")
        font.save(woff)
        for folder in folders:
            shutil.copyfile(woff, os.path.join(folder, f"{WOFF}.woff"))
        for name, codes in ATLASES.items():
            if not any(name in names for names in folders.values()):
                continue
            data, png = atlas(cut(source, codes), codes, tmp, name)
            for folder in (f for f, names in folders.items() if name in names):
                shutil.copyfile(png, os.path.join(folder, f"{name}.png"))
                with open(os.path.join(folder, f"{name}.json"), "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
            print(f"{name}: {len(codes)} characters, {len(data['kernings'])} kerning pairs")
        license = os.path.join(os.path.dirname(source), "OFL.txt")
        for folder in folders:
            shutil.copyfile(license, os.path.join(folder, f"{FAMILY}-LICENSE.txt"))


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
