"""Launcher icons: Pip on cream circle, rounded transparent corners.

Do not punch near-white pixels in the interior. A previous knockout treated
eye sclera (and sneaker whites) as 'corner fill' and made them transparent;
on a dark Samsung wallpaper those holes read as black eyes.
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(r"C:\Users\flori\source\hopster")
SRC = ROOT / "store" / "icon-512.png"
RES = ROOT / "app" / "src" / "main" / "res"
ART = ROOT / "hopster-art"
WEB_ICONS = ROOT / "web" / "public" / "icons"

FUR = (232, 148, 78, 255)
INK = (22, 16, 14, 255)
SCLERA = (255, 255, 255, 255)

DENSITIES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def paint_pip_eyes(im: Image.Image) -> Image.Image:
    """Replace tiny/black-looking eyes with Pip-style white ovals + small pupils."""
    im = im.convert("RGBA")
    draw = ImageDraw.Draw(im)
    # Cover the old eye sockets with fur so leftover outlines cannot show through.
    draw.ellipse((214, 112, 348, 186), fill=FUR)
    # Two large ovals, looking right, sized so white survives 48dp.
    for cx, cy in ((240, 150), (304, 146)):
        rx, ry = 32, 38
        draw.ellipse((cx - rx - 6, cy - ry - 6, cx + rx + 6, cy + ry + 6), fill=INK)
        draw.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=SCLERA)
        pr = 12
        px, py = cx + 11, cy + 3
        draw.ellipse((px - pr, py - pr, px + pr, py + pr), fill=INK)
        hr = 5
        hx, hy = px - 5, py - 6
        draw.ellipse((hx - hr, hy - hr, hx + hr, hy + hr), fill=SCLERA)
    return im


def corner_fringe_alpha(im: Image.Image) -> Image.Image:
    """Only punch baked white/black in the four outer corners, never the face."""
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    reach = int(min(w, h) * 0.12)
    reach2 = reach * reach
    corners = ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1))
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if min((x - cx) * (x - cx) + (y - cy) * (y - cy) for cx, cy in corners) > reach2:
                continue
            lo, hi = min(r, g, b), max(r, g, b)
            if lo > 236 and hi - lo < 18:
                px[x, y] = (r, g, b, 0)
            elif hi < 18:
                px[x, y] = (r, g, b, 0)
    return im


def _apply_mask(src: Image.Image, mask: Image.Image) -> Image.Image:
    out = Image.new("RGBA", src.size, (0, 0, 0, 0))
    out.paste(src, (0, 0))
    out.putalpha(ImageChops.multiply(out.split()[-1], mask))
    return out


def rounded(im: Image.Image, size: int, radius_ratio: float = 0.22) -> Image.Image:
    src = corner_fringe_alpha(im).resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    rad = max(2, int(size * radius_ratio))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=rad, fill=255)
    return _apply_mask(src, mask)


def circled(im: Image.Image, size: int) -> Image.Image:
    src = corner_fringe_alpha(im).resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    return _apply_mask(src, mask)


def _eye_stats(im: Image.Image, label: str) -> None:
    px = im.load()
    w, h = im.size
    x0, y0, x1, y1 = int(w * 0.32), int(h * 0.18), int(w * 0.68), int(h * 0.42)
    white = black = trans = 0
    n = 0
    for y in range(y0, y1):
        for x in range(x0, x1):
            r, g, b, a = px[x, y]
            n += 1
            if a < 128:
                trans += 1
            elif min(r, g, b) > 230 and max(r, g, b) - min(r, g, b) < 20:
                white += 1
            elif max(r, g, b) < 40:
                black += 1
    print(f"eyes {label} {w}x{h} n={n} white={white} black={black} trans={trans}")


def main() -> None:
    src = paint_pip_eyes(Image.open(SRC))
    src.save(SRC, "PNG", optimize=True)
    (ART / "hopster-app-icon-512.png").write_bytes(SRC.read_bytes())
    WEB_ICONS.mkdir(parents=True, exist_ok=True)
    src.save(WEB_ICONS / "icon-512.png", "PNG", optimize=True)
    src.resize((192, 192), Image.Resampling.LANCZOS).save(
        WEB_ICONS / "icon-192.png", "PNG", optimize=True
    )

    full = rounded(src, 1024)
    dest = RES / "drawable" / "ic_launcher_full.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    full.save(dest, "PNG", optimize=True)
    print(
        "foreground",
        dest,
        full.size,
        "corner_alpha",
        full.getpixel((0, 0))[3],
        "mid",
        full.getpixel((512, 512))[:3],
    )
    _eye_stats(src, "source")
    _eye_stats(full, "full")

    for folder, px in DENSITIES.items():
        d = RES / folder
        d.mkdir(parents=True, exist_ok=True)
        icon = rounded(src, px)
        icon.save(d / "ic_launcher.png", "PNG", optimize=True)
        circled(src, px).save(d / "ic_launcher_round.png", "PNG", optimize=True)
        _eye_stats(icon, folder)


if __name__ == "__main__":
    main()
