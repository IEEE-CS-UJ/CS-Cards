"""Makes the transparent logo and the icons. Usage: python tools/make_art.py path/to/logo.webp"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "img"
OUT.mkdir(parents=True, exist_ok=True)
GOLD = (248, 161, 26)

def logo(src):
    im = Image.open(src).convert("RGBA")
    bg = Image.new("RGBA", im.size, "white")
    rgb = np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)
    a = np.clip((255 - rgb[..., 2]) / (255 - GOLD[2] - 8), 0, 1)
    a[a < .04] = 0
    out = np.zeros((*a.shape, 4), np.uint8)
    out[..., :3] = GOLD
    out[..., 3] = (a * 255).astype(np.uint8)
    im = Image.fromarray(out)
    return im.crop(im.getchannel("A").getbbox())

L = logo(sys.argv[1])
L.resize((round(L.width * 900 / L.height), 900), Image.LANCZOS).save(OUT / "logo.webp", quality=90, method=6)

# The mark without the wordmark, which is unreadable this small
mark = L.crop((0, 0, L.width, round(L.height * .845)))
mark.resize((713, round(713 * mark.height / mark.width)), Image.LANCZOS).save(OUT / "mark.webp", quality=90, method=6)
for name, size in (("icon-180.png", 180), ("icon-64.png", 64)):
    ic = Image.new("RGB", (size, size), "black")
    m = mark.copy(); m.thumbnail((round(size * .82),) * 2, Image.LANCZOS)
    ic.paste(m, ((size - m.width) // 2, (size - m.height) // 2), m)
    ic.save(OUT / name)
