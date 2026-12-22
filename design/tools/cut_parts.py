"""Cut the moving parts out of some garden pictures, so they can move on the island.

For each picture this makes two files in web/src/assets/garden/parts/:
  <name>-base.webp   the picture with the moving part taken out
  <name>-<part>.webp the moving part on its own (same canvas size, so the
                     two pictures stack back together exactly)

The island draws the base, then the part on top, and the CSS turns the part
around the point it hangs from (the pivot in web/src/forest/rewardMotion.js).

Shapes are lists of (x %, y %) points going round the part. Run it again
after changing a shape:  python design/tools/cut_parts.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "web" / "src" / "assets" / "garden"
OUT = ART / "parts"

PARTS = {
    # The owl, cut off just above its feet, so it can rock on its perch
    "owl": ("body", [(24, 8), (68, 8), (68, 53), (24, 53)]),
    # The glass bell and its paper strip, hanging from the end of the beam
    "windchime": (
        "chime",
        [(61.3, 20.3), (64, 20.3), (64, 27), (76, 27), (76, 49), (73.5, 53),
         (73.5, 78.2), (59, 78.2), (59, 53), (50, 49), (50, 27), (61.3, 27)],
    ),
    # Both ropes and the seat, hanging from the top beam
    "swing": (
        "seat",
        [(36.0, 25.5), (40.8, 25.5), (40.8, 54), (42.5, 57), (42.5, 60.5), (58.5, 59),
         (60.0, 54), (60.0, 25.5), (64.4, 25.5), (64.4, 54), (66.8, 58.5), (68.9, 60),
         (68.9, 70.5), (60, 71.5), (45, 74), (33.5, 74), (32.6, 70), (32.6, 62),
         (34.3, 61), (34.3, 56), (36.0, 54)],
    ),
    # The little lantern hanging by the teahouse door
    "teahouse": ("lantern", [(79, 44.6), (89, 44.6), (89, 63.5), (79, 63.5)]),
}

# The seat hides part of the swing's right leg. Once the seat is cut out
# there's a gap in the leg, so it's filled with the leg's own wood from
# just below the seat (the grain runs up and down, so repeating it works).
# (left %, right %, top %, bottom %) of the gap, then the rows to copy from.
LEG_PATCHES = {"swing": [((63.0, 69.6, 25.5, 74.5), (74.5, 78.5))]}


def to_pixels(shape, width, height):
    return [(x / 100 * width, y / 100 * height) for x, y in shape]


def patch(picture, gap, source_rows):
    """Fill see-through pixels inside `gap` with copies of `source_rows`."""
    width, height = picture.size
    left, right, top, bottom = (round(v / 100 * n) for v, n in zip(gap, (width, width, height, height)))
    src_top, src_bottom = (round(v / 100 * height) for v in source_rows)
    pixels = picture.load()
    band = src_bottom - src_top
    for y in range(top, bottom):
        source_y = src_top + (y - top) % band
        for x in range(left, right):
            if pixels[x, y][3] < 250 and pixels[x, source_y][3] > 0:
                pixels[x, y] = pixels[x, source_y]


def main():
    OUT.mkdir(exist_ok=True)
    for name, (part_name, shape) in PARTS.items():
        picture = Image.open(ART / f"{name}.webp").convert("RGBA")
        mask = Image.new("L", picture.size, 0)
        ImageDraw.Draw(mask).polygon(to_pixels(shape, *picture.size), fill=255)

        part = Image.new("RGBA", picture.size)
        part.paste(picture, (0, 0), mask)

        base = picture.copy()
        base.putalpha(Image.composite(Image.new("L", picture.size, 0), picture.getchannel("A"), mask))
        for gap, rows in LEG_PATCHES.get(name, []):
            patch(base, gap, rows)

        for suffix, image in (("base", base), (part_name, part)):
            path = OUT / f"{name}-{suffix}.webp"
            image.save(path, "WEBP", quality=86, method=6)
            print(path.relative_to(ROOT), f"{path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
