"""Cut the three ChatGPT sheets into single images for Bloomodoro.

Usage: python split_sheets.py design/garden-art web/src/assets
Needs: pip install pillow numpy opencv-python
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)


def remove_checkerboard(rgb):
    """Make the fake light checkerboard transparent: flood from the borders
    through near-white, near-grey pixels only."""
    r, g, b = [rgb[..., i].astype(int) for i in range(3)]
    spread = np.max(rgb, axis=2).astype(int) - np.min(rgb, axis=2).astype(int)
    light_grey = (spread <= 8) & (np.min(rgb, axis=2) >= 228)

    candidates = light_grey.astype(np.uint8)
    count, labels = cv2.connectedComponents(candidates, connectivity=4)
    border = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    border.discard(0)
    background = np.isin(labels, list(border))

    # Closed-in gaps (inside a gate, between bench slats) never touch the
    # border. A patch that mixes both checker tones is background too.
    darkest = np.min(rgb, axis=2)
    for i in range(1, count):
        if i in border:
            continue
        patch = darkest[labels == i]
        if patch.size >= 60 and (patch >= 251).mean() > 0.2 and (patch <= 248).mean() > 0.1:
            background |= labels == i

    # Soften the halo: pixels next to the background that are still very light
    near = cv2.dilate(background.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=2).astype(bool)
    halo = near & (spread <= 22) & (np.min(rgb, axis=2) >= 205)
    background |= halo

    alpha = np.where(background, 0, 255).astype(np.uint8)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.7)
    return np.dstack([rgb, alpha])


def pieces(rgba, count, merge=25):
    """Find the `count` biggest drawings on the sheet, in reading order."""
    solid = (rgba[..., 3] > 20).astype(np.uint8)
    grown = cv2.dilate(solid, np.ones((merge, merge), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(grown, connectivity=8)
    biggest = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])[:count]
    found = []
    for i in biggest:
        x, y, w, h = stats[i, :4]
        mask = (labels == i) & solid.astype(bool)
        ys, xs = np.nonzero(mask)
        found.append({"mask": mask, "box": (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)})
    # reading order: rows by top edge (with tolerance), then left to right
    found.sort(key=lambda p: p["box"][0])
    rows = []
    for piece in sorted(found, key=lambda p: (p["box"][1] + p["box"][3]) / 2):
        mid = (piece["box"][1] + piece["box"][3]) / 2
        for row in rows:
            if abs(row[0] - mid) < rgba.shape[0] / 4:
                row[1].append(piece)
                break
        else:
            rows.append([mid, [piece]])
    ordered = []
    for _, row in sorted(rows, key=lambda r: r[0]):
        ordered += sorted(row, key=lambda p: p["box"][0])
    return ordered


def ground_center(piece):
    """Horizontal centre of the bottom 12% (the grassy mound)."""
    x0, y0, x1, y1 = piece["box"]
    band = piece["mask"][int(y1 - (y1 - y0) * 0.12) : y1, x0:x1]
    xs = np.nonzero(band)[1]
    return x0 + (xs.min() + xs.max()) / 2


def save_set(rgba, found, names, folder, max_height, canvas=None):
    """Put every piece on one shared canvas size, bottom-centred on its mound,
    so they all line up and keep their size relative to each other."""
    half_width = 0
    height = 0
    for piece in found:
        x0, y0, x1, y1 = piece["box"]
        center = ground_center(piece)
        half_width = max(half_width, center - x0, x1 - center)
        height = max(height, y1 - y0)
    pad = 6
    if canvas:
        # Use the size of an earlier set, so new pieces match the old ones
        canvas_w, canvas_h = canvas
        assert 2 * half_width <= canvas_w and height + pad <= canvas_h, "piece too big"
    else:
        canvas_w = int(2 * half_width) + 2 * pad
        canvas_h = int(height) + 2 * pad
    scale = min(1, max_height / canvas_h)

    for piece, name in zip(found, names):
        x0, y0, x1, y1 = piece["box"]
        only = rgba.copy()
        only[..., 3] = np.where(piece["mask"], rgba[..., 3], 0)
        crop = Image.fromarray(only[y0:y1, x0:x1])
        canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
        left = int(round(canvas_w / 2 - (ground_center(piece) - x0)))
        canvas.alpha_composite(crop, (left, canvas_h - pad - (y1 - y0)))
        if scale < 1:
            canvas = canvas.resize((round(canvas_w * scale), round(canvas_h * scale)), Image.LANCZOS)
        path = out / folder / f"{name}.webp"
        path.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(path, "WEBP", quality=84, method=6)
        print(path.relative_to(out), canvas.size, f"{path.stat().st_size // 1024} KB")
    return canvas_w, canvas_h


trees = np.array(Image.open(src / "trees-sheet.png").convert("RGBA"))
save_set(trees, pieces(trees, 8), [f"tree-{i}" for i in range(1, 9)], "trees", 420)

growth = np.array(Image.open(src / "growth-stages-sheet.png").convert("RGBA"))
save_set(growth, pieces(growth, 5), [f"stage-{i}" for i in range(1, 6)], "growth", 420)

rgb = np.array(Image.open(src / "structures-sheet.png").convert("RGB"))
structures = remove_checkerboard(rgb)
names = ["lantern", "bench", "pond", "bridge", "torii", "teahouse", "pagoda", "statue"]
garden_canvas = save_set(structures, pieces(structures, 8), names, "garden", 420)

# Rewards for tasks, recall and games: same canvas as the structures above
more = np.array(Image.open(src / "more-rewards-sheet.png").convert("RGBA"))
names = ["flowerbed", "windchime", "bunnies", "well", "owl", "basin", "swing", "treehouse"]
save_set(more, pieces(more, 8), names, "garden", 420, canvas=garden_canvas)


# ---------- Island ground ----------

def save_tight(rgba, found, names, folder, max_width):
    """Small decorations: each cropped tightly, at most max_width wide."""
    for piece, name in zip(found, names):
        x0, y0, x1, y1 = piece["box"]
        only = rgba.copy()
        only[..., 3] = np.where(piece["mask"], rgba[..., 3], 0)
        crop = Image.fromarray(only[y0:y1, x0:x1])
        if crop.width > max_width:
            crop = crop.resize((max_width, round(crop.height * max_width / crop.width)), Image.LANCZOS)
        path = out / folder / f"{name}.webp"
        path.parent.mkdir(parents=True, exist_ok=True)
        crop.save(path, "WEBP", quality=86, method=6)
        print(path.relative_to(out), crop.size, f"{path.stat().st_size // 1024} KB")


decor = np.array(Image.open(src / "decorations-sheet.png").convert("RGBA"))
names = ["tuft", "tall-grass", "white-flowers", "pink-flowers", "fern", "boulder",
         "stones", "stepping-stone", "stepping-stone-2", "petals", "bush", "pink-shrub"]
save_tight(decor, pieces(decor, 12, merge=15), names, "island", 170)

# The grass texture came out lime green; shift it to the warm yellow-olive of
# the reference island, keeping (and slightly boosting) the painted detail.
grass = np.array(Image.open(src / "grass-texture.png").convert("RGB")).astype(float)
middle = np.median(grass.reshape(-1, 3), 0)
recoloured = np.array([206.0, 198.0, 92.0]) + (grass - middle) * np.array([1.9, 1.7, 1.6])
darker = np.clip((middle[1] - grass[..., 1]) / 12, 0, 1)[..., None]
recoloured = recoloured * (1 - 0.25 * darker) + np.array([150.0, 150.0, 60.0]) * (0.25 * darker)
texture = Image.fromarray(np.clip(recoloured, 0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
(out / "island").mkdir(parents=True, exist_ok=True)
texture.save(out / "island" / "grass.webp", "WEBP", quality=82, method=6)
print("island/grass.webp", texture.size, f"{(out / 'island' / 'grass.webp').stat().st_size // 1024} KB")
