from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(r"C:\Users\flori\source\hopster")
STORE = ROOT / "store"
ART = ROOT / "hopster-art"
FONT = ROOT / "web" / "src" / "fonts" / "Fredoka.ttf"
SRC_ICON = Path(
    r"C:\Users\flori\.grok\sessions\C%3A%5CWINDOWS%5Csystem32\01a0427e-bc14-7491-8c66-a42b830492ca\images\1.jpg"
)
SRC_BANNER = Path(
    r"C:\Users\flori\.grok\sessions\C%3A%5CWINDOWS%5Csystem32\01a0427e-bc14-7491-8c66-a42b830492ca\images\2.jpg"
)
SHOTS = ROOT / "dist" / "screens"

STORE.mkdir(exist_ok=True)


def to_rgb(im: Image.Image) -> Image.Image:
    if im.mode == "RGBA":
        bg = Image.new("RGB", im.size, (20, 38, 28))
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert("RGB")


def make_icon() -> None:
    im = Image.open(SRC_ICON).convert("RGB")
    im = im.resize((512, 512), Image.Resampling.LANCZOS)
    out = STORE / "icon-512.png"
    im.save(out, "PNG", optimize=True)
    (ART / "hopster-app-icon-512.png").write_bytes(out.read_bytes())
    print("icon", out, out.stat().st_size)


def make_feature() -> None:
    im = to_rgb(Image.open(SRC_BANNER))
    target_w, target_h = 1024, 500
    scale = max(target_w / im.width, target_h / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target_w) // 2
    top = max(0, (nh - target_h) // 2 - 40)
    im = im.crop((left, top, left + target_w, top + target_h))

    overlay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    font = ImageFont.truetype(str(FONT), 92)
    text = "Hopster"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = (target_w - tw) // 2
    y = target_h - th - 58
    # soft plate
    pad = 22
    plate = [x - pad, y - 10, x + tw + pad, y + th + 18]
    draw.rounded_rectangle(plate, radius=28, fill=(20, 38, 28, 150))
    draw.text((x, y), text, font=font, fill=(255, 246, 230, 255))
    out_im = Image.alpha_composite(im.convert("RGBA"), overlay).convert("RGB")
    dest = STORE / "feature-graphic-1024x500.png"
    out_im.save(dest, "PNG", optimize=True)
    (ART / "hopster-feature.png").write_bytes(dest.read_bytes())
    print("feature", dest, dest.stat().st_size, out_im.size)


def fit_phone(src: Path, dest: Path) -> None:
    im = to_rgb(Image.open(src))
    tw, th = 1080, 1920
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - tw) // 2
    top = (nh - th) // 2
    im = im.crop((left, top, left + tw, top + th))
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "JPEG", quality=90, optimize=True)
    print("shot", dest, im.size)


if __name__ == "__main__":
    make_icon()
    make_feature()
    mapping = {
        "home_1_2_0_mobile.png": "phone-01-home.jpg",
        "shop_1_2_0_mobile.png": "phone-02-shop.jpg",
        "settings_1_2_0_mobile.png": "phone-03-settings.jpg",
        "climb_1_1_0.webp": "phone-04-climb.jpg",
        "pause_1_1_0.webp": "phone-05-pause.jpg",
    }
    out_dir = STORE / "screenshots"
    for src_name, dest_name in mapping.items():
        src = SHOTS / src_name
        if src.exists():
            fit_phone(src, out_dir / dest_name)
