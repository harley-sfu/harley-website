"""Give the surfaces baked in Blender the drawn treatment, and write them where the page loads them.

    python3 tools/book/textures.py tools/book/out assets/models

Blender made the material (old leather rubbed pale at its edges, gold leaf worn through, stained vellum). Here it is laid in
like a marker drawing: the tones settle into a few flat washes with a streak to them, the gold gets a pen line round it,
the leather a stipple of pores. The normal map is passed through for the lamp to catch the tooling.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = sys.argv[1] if len(sys.argv) > 1 else "tools/book/out"
DEST = sys.argv[2] if len(sys.argv) > 2 else "assets/models"
INK = np.array([34, 23, 14], np.float32)


def noise(h, w, cell, lo, hi, seed):
    r = np.random.default_rng(seed)
    small = (r.random((max(2, h // cell + 2), max(2, w // cell + 2))) * 255).astype(np.uint8)
    return lo + (hi - lo) * np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC), np.float32) / 255


def streaks(h, w, long_, short, lo, hi, seed):
    r = np.random.default_rng(seed)
    small = (r.random((max(2, h // short + 2), max(2, w // long_ + 2))) * 255).astype(np.uint8)
    return lo + (hi - lo) * np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC), np.float32) / 255


def washes(img, levels, jitter, seed):
    """Settle a picture into a few flat tones, the boundary between two tones wandering like a brush edge."""
    lum = img @ np.array([0.3, 0.59, 0.11], np.float32)
    soft = ndi.gaussian_filter(lum, 2.0)
    lo, hi = np.percentile(soft, 2), np.percentile(soft, 98)
    t = np.clip((soft - lo) / max(1e-3, hi - lo), 0, 1) + noise(*lum.shape, 22, -jitter, jitter, seed)
    q = (np.floor(np.clip(t, 0, 0.999) * levels) + 0.5) / levels
    target = lo + q * (hi - lo)
    return img * (target / np.maximum(soft, 1e-3))[..., None]


def cover():
    a = np.asarray(Image.open(f"{SRC}/bake_cover.png").convert("RGB"), np.float32)
    h, w = a.shape[:2]
    tool = np.asarray(Image.open(f"{SRC}/tooling.png").convert("RGB").resize((w, h), Image.LANCZOS), np.float32) / 255
    gilt, blind = tool[..., 0], tool[..., 2]
    leather = ndi.gaussian_filter(a, (16, 16, 0))
    flat = leather.reshape(-1, 3).mean(0)
    out = washes(leather * 0.6 + flat * 0.4, 3, 0.06, 3) * streaks(h, w, 240, 7, 0.94, 1.04, 5)[..., None]
    # the gold as Blender wore it, kept crisp over the washes, with a pen line where it meets the leather
    gold = np.clip(gilt * 1.3, 0, 1)[..., None]
    out = out * (1 - gold) + a * gold
    out = out * (1 - 0.30 * blind)[..., None]
    gx, gy = np.gradient(ndi.gaussian_filter(gilt, 1.0))
    edge = np.clip(np.hypot(gx, gy) * 3.2 - 0.1, 0, 1) * 0.6
    pores = (noise(h, w, 3, 0, 1, 7) > 0.87) & (noise(h, w, 60, 0, 1, 8) > 0.4)
    k = np.maximum(edge, pores * (1 - gilt) * 0.22)[..., None]
    out = out * (1 - k) + INK * k
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize((1200, 1800), Image.LANCZOS).save(f"{DEST}/cover.webp", quality=86, method=6)
    Image.open(f"{SRC}/bake_cover_normal.png").convert("RGB").resize((1024, 1536), Image.LANCZOS).save(f"{DEST}/cover-normal.webp", quality=90, method=6)
    Image.fromarray((tool * 255).astype(np.uint8)).resize((800, 1200), Image.LANCZOS).save(f"{DEST}/cover-mask.webp", quality=88, method=6)


def vellum(name, seed):
    a = np.asarray(Image.open(f"{SRC}/bake_{name}.png").convert("RGB"), np.float32)
    h, w = a.shape[:2]
    soft = ndi.gaussian_filter(a, (10, 10, 0))                              # vellum keeps its soft stains: only the grain is drawn
    out = soft * noise(h, w, 4, 0.975, 1.0, seed + 1)[..., None]
    fox = (noise(h, w, 3, 0, 1, seed + 2) > 0.93) & (noise(h, w, 90, 0, 1, seed + 3) > 0.55)       # foxing
    out = np.where(fox[..., None], out * 0.86 + np.array([150, 110, 70], np.float32) * 0.14, out)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f"{DEST}/{name}.webp", quality=84, method=6)


if __name__ == "__main__":
    cover(); vellum("pastedown", 21); vellum("leaf", 31)
    print("textures written to", DEST)
