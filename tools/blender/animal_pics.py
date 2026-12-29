"""Stage 5b3b (docs/design/GARDEN_FARM_TASKS.md, T5b3b.3), widened by stage 7c2a (T7c2a.1): the six animals' pictures,
four slots of 256 rows stacked (Blender's rows go bottom up): the animal's own colouring (slot 0, rows 0 to 255), a coat
(slot 1: stage 7c2's New Year coat for the sheep; the own colouring again for the others), its merchant's rare look (slot
2, rows 512 to 767: half-way up, as before, so a page from before 7c2 still finds it there) and a spare (the own again),
the same bands in the same places in each. Each slot's bands sit between a gutter of GUTTER rows (the band's edge row
repeated), so no slot's colours bleed into the next, whatever the filtering. A part's UVs (its rect) are in slot 0; a
slot's are the same moved up by a quarter a slot (+0.25 in v in Blender; glTF flips v, so the game moves it by -0.25 a
slot: the merchant's look -0.5, as before).

Only for the animals: the goods' and the paddock room's pictures keep their own bands() (256 x 256).
"""

import random

import numpy as np

from crop_kit import make_image, paint_band, rgb

HALF = 256
GUTTER = 8
# (each kind's rare look: its ware's id (farm_ware_kinds, tools/farm-economy.mjs LOOKS))
LOOKS = {"chicken": "speckled_hen", "duck": "blue_duck", "sheep": "black_sheep", "cow": "ginger_cow", "pig": "spotted_pig", "alpaca": "chocolate_alpaca"}


def _half(colours, spots):
    img = np.zeros((HALF, 256, 4), np.float32)
    n = len(colours)
    inner = HALF - 2 * GUTTER
    edges = [GUTTER + round(inner * i / n) for i in range(n + 1)]
    for i, (lo, hi) in enumerate(colours):
        paint_band(img, 0, edges[i], 256, edges[i + 1] - edges[i], rgb(lo), rgb(hi), 80 + i, mottle=0.05, streaks=0.1, power=0.9)
    # (spots: (band, colour, how many, seed, smallest and biggest radius in pixels): soft round patches on that band,
    # wrapping round the lathe's seam (a cow's patches, a hen's speckles, a pig's spots))
    for band, colour, count, seed, rmin, rmax in spots or []:
        rng = random.Random(seed)
        y0, y1 = edges[band], edges[band + 1]
        yy, xx = np.mgrid[0:HALF, 0:256]
        c = np.append(rgb(colour), np.float32(1.0)).astype(np.float32)
        inside = ((yy >= y0) & (yy < y1))[..., None]
        for _ in range(count):
            cx, cy = rng.uniform(0, 256), rng.uniform(y0 + 6, y1 - 6)  # (in the old bands()'s order: the cow's patches where they were)
            r = rng.uniform(rmin, rmax)
            for dx in (-256, 0, 256):
                d = np.sqrt(((xx - cx - dx) / r) ** 2 + ((yy - cy) / (r * 0.7)) ** 2)
                m = np.clip((1.15 - d) * 4, 0, 1)[..., None] * inside
                img[...] = img * (1 - m) + c[None, None, :] * m
    img[:GUTTER] = img[GUTTER]
    img[HALF - GUTTER:] = img[HALF - GUTTER - 1]
    rects = [(0.0, edges[i] / (2 * HALF), 1.0, edges[i + 1] / (2 * HALF)) for i in range(n)]
    return img, rects


SLOTS = 4  # (own, coat, the merchant's look, spare)


def look_bands(name, colours, rare, spots=None, rare_spots=None, coat=None, coat_spots=None):
    """The animal's picture (256 x 1024): `colours` its own bands (bottom to top, (lo, hi) each), `rare` its merchant look's
    and `coat` its coat's (the same parts, in the same order; none: its own again); spots each slot's patches. The rects:
    each band's (0, v0, 1, v1) in slot 0."""
    assert len(colours) == len(rare) and (coat is None or len(coat) == len(colours))
    own, rects = _half(colours, spots)
    look, _ = _half(rare, rare_spots)
    dressed = _half(coat, coat_spots)[0] if coat else own
    rects = [(u0, v0 * 2 / SLOTS, u1, v1 * 2 / SLOTS) for (u0, v0, u1, v1) in rects]
    return make_image(name, np.concatenate([own, dressed, look, own], 0)), rects
