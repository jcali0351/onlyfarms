"""Draw the link-preview card (img/card.jpg, 1200x630) and the touch icon (img/apple-touch-icon.png).
Usage: python tools/make_card.py   (needs Pillow; uses a slab font from Windows if present)"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIELD, PINE, CREAM, GOLD = (47, 93, 58), (27, 58, 42), (244, 235, 212), (200, 150, 46)

def font(names, size):
    for n in names:
        for d in (r"C:\Windows\Fonts", "/usr/share/fonts/truetype/dejavu", "/Library/Fonts"):
            p = os.path.join(d, n)
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def mark(size):
    """The barn-gable mark from img/mark.svg, drawn at size x size."""
    s = size / 48
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=7 * s, fill=FIELD)
    d.line([(0, 37.5 * s), (size, 37.5 * s)], fill=GOLD, width=max(1, round(2 * s)))
    d.polygon([(9 * s, 37.5 * s), (9 * s, 21 * s), (24 * s, 10.5 * s), (39 * s, 21 * s), (39 * s, 37.5 * s)], fill=CREAM)
    d.rectangle([18.5 * s, 27 * s, 29.5 * s, 37.5 * s], fill=FIELD)
    w = max(1, round(1.8 * s))
    d.line([(18.5 * s, 27 * s), (29.5 * s, 37.5 * s)], fill=CREAM, width=w)
    d.line([(29.5 * s, 27 * s), (18.5 * s, 37.5 * s)], fill=CREAM, width=w)
    d.rectangle([21.5 * s, 18 * s, 26.5 * s, 22.5 * s], fill=FIELD)
    return im

def card():
    bg = Image.open(os.path.join(ROOT, "img/photos/tractor-ploughing-at-autumn-sunset.webp")).convert("RGB")
    W, H = 1200, 630
    r = max(W / bg.width, H / bg.height)
    bg = bg.resize((round(bg.width * r), round(bg.height * r)), Image.LANCZOS)
    x, y = (bg.width - W) // 2, (bg.height - H) // 2
    bg = bg.crop((x, y, x + W, y + H))
    shade = Image.new("RGBA", (W, H))
    sd = ImageDraw.Draw(shade)
    for i in range(W):
        a = int(235 - 150 * (i / W))
        sd.line([(i, 0), (i, H)], fill=(20, 38, 28, a))
    img = Image.alpha_composite(bg.convert("RGBA"), shade)
    img.alpha_composite(mark(150), (80, 120))
    d = ImageDraw.Draw(img)
    slab = ["ROCKB.TTF", "rockb.ttf", "georgiab.ttf", "DejaVuSerif-Bold.ttf"]
    d.text((80, 300), "ONLY FARMS", font=font(slab, 118), fill=(255, 255, 255))
    d.text((84, 440), "The Open Database for American Agriculture", font=font(slab, 42), fill=CREAM)
    d.rectangle([84, 512, 264, 518], fill=GOLD)
    d.text((84, 536), "Land · Equipment · Livestock · Services", font=font(["segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"], 30), fill=(230, 222, 200))
    img.convert("RGB").save(os.path.join(ROOT, "img/card.jpg"), quality=86, optimize=True, progressive=True)
    mark(180).save(os.path.join(ROOT, "img/apple-touch-icon.png"))
    print("card and icon written")

card()
