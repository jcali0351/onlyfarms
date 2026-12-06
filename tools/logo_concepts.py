"""Four logo concepts for Only Farms (for choosing; none is installed). Drawn from scratch with Pillow.
  img/brand/concepts/concept-1-seal.png, -2-modern.png, -3-wheel.png, -4-sunrise.png and concepts-sheet.png"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "img/brand/concepts"; OUT.mkdir(parents=True, exist_ok=True)
F = "C:/Windows/Fonts/"
def font(name, size, var=None):
    f = ImageFont.truetype(F + name, size)
    if var:
        try: f.set_variation_by_name(var)
        except Exception: pass
    return f
PINE, FIELD, LEAF, GOLD, GOLD2, CREAM, PAPER, INK, SOIL, RED = (27, 58, 42), (47, 93, 58), (86, 150, 72), (200, 150, 46), (224, 176, 74), (244, 235, 212), (250, 247, 240), (42, 36, 32), (92, 58, 33), (165, 38, 30)
SS = 2
def canvas(w=1600, h=560): return Image.new("RGBA", (w * SS, h * SS), PAPER + (255,))
def done(im, name):
    im = im.resize((im.width // SS, im.height // SS), Image.LANCZOS); im.save(OUT / name); return im
def P(pts, ox, oy, k): return [(ox + x * k, oy + y * k) for x, y in pts]

def tractor(d, ox, oy, k, body, wheel, hub):
    """A generic side-view tractor, facing left; (ox, oy) is where the rear wheel meets the ground; k = scale."""
    d.polygon(P([(-210, -118), (-60, -118), (-60, -62), (-210, -62), (-224, -80), (-224, -104)], ox, oy, k), fill=body)          # hood
    d.rectangle(P([(-160, -158), (-148, -118)], ox, oy, k), fill=body)                                                          # exhaust
    d.polygon(P([(-60, -62), (-60, -190), (40, -190), (58, -62)], ox, oy, k), fill=body)                                        # cab
    d.polygon(P([(-46, -178), (26, -178), (38, -110), (-46, -110)], ox, oy, k), fill=hub)                                       # window
    d.rectangle(P([(-72, -200), (52, -188)], ox, oy, k), fill=body)                                                             # roof
    for cx, cy, r in ((0, -70, 70), (-180, -40, 40)):
        d.ellipse(P([(cx - r, cy - r), (cx + r, cy + r)], ox, oy, k), fill=wheel)
        d.ellipse(P([(cx - r * .5, cy - r * .5), (cx + r * .5, cy + r * .5)], ox, oy, k), fill=hub)
        d.ellipse(P([(cx - r * .18, cy - r * .18), (cx + r * .18, cy + r * .18)], ox, oy, k), fill=wheel)

def arc_text(im, text, cx, cy, r, f, fill, start, spread, inside=False):
    """Letters set along a circle, centred on angle `start` (degrees, 0 = top), over `spread` degrees."""
    n = len(text); step = spread / max(1, n - 1)
    for i, ch in enumerate(text):
        a = start - spread / 2 + i * step if not inside else start + spread / 2 - i * step
        g = Image.new("RGBA", (int(f.size * 1.6), int(f.size * 1.6)), (0, 0, 0, 0))
        ImageDraw.Draw(g).text((g.width / 2, g.height / 2), ch, font=f, fill=fill, anchor="mm")
        g = g.rotate(-a if not inside else 180 - a, resample=Image.BICUBIC)
        x = cx + r * math.sin(math.radians(a)); y = cy - r * math.cos(math.radians(a))
        im.alpha_composite(g, (int(x - g.width / 2), int(y - g.height / 2)))

# ---------------------------------------------------------------- 1. heritage seal
im = canvas(); d = ImageDraw.Draw(im)
cx, cy, R = 300 * SS, 280 * SS, 250 * SS
d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=PINE)
d.ellipse([cx - R + 14 * SS, cy - R + 14 * SS, cx + R - 14 * SS, cy + R - 14 * SS], outline=GOLD2, width=4 * SS)
r2 = R - 70 * SS
d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=CREAM, outline=GOLD2, width=5 * SS)
inner = Image.new("RGBA", im.size, (0, 0, 0, 0)); di = ImageDraw.Draw(inner)
for i in range(18):                                             # sun rays
    a = math.radians(-90 + (i - 8.5) * 10)
    di.polygon([(cx, cy + 20 * SS), (cx + math.cos(a - .045) * 400 * SS, cy + 20 * SS + math.sin(a - .045) * 400 * SS), (cx + math.cos(a + .045) * 400 * SS, cy + 20 * SS + math.sin(a + .045) * 400 * SS)], fill=GOLD2 + (110,))
di.ellipse([cx - 70 * SS, cy - 50 * SS, cx + 70 * SS, cy + 90 * SS], fill=GOLD2)
di.rectangle([cx - r2, cy + 20 * SS, cx + r2, cy + r2], fill=FIELD)
for i in range(-8, 9):                                          # rows
    di.line([(cx + i * 6 * SS, cy + 22 * SS), (cx + i * 60 * SS, cy + r2)], fill=LEAF, width=6 * SS)
tractor(di, cx + 70 * SS, cy + 64 * SS, 0.62 * SS, PINE, PINE, CREAM)
mask = Image.new("L", im.size, 0); ImageDraw.Draw(mask).ellipse([cx - r2 + 4 * SS, cy - r2 + 4 * SS, cx + r2 - 4 * SS, cy + r2 - 4 * SS], fill=255)
im.paste(inner, (0, 0), Image.composite(inner.getchannel("A"), Image.new("L", im.size, 0), mask))
arc_text(im, "ONLY FARMS", cx, cy, R - 40 * SS, font("georgiab.ttf", 46 * SS), CREAM, 0, 120)
arc_text(im, "OPEN DATABASE", cx, cy, R - 40 * SS, font("georgiab.ttf", 22 * SS), GOLD2, 180, 84, inside=True)
d = ImageDraw.Draw(im)
for a in (-75, 75):                                             # stars between the lines of text
    x = cx + (R - 40 * SS) * math.sin(math.radians(a)); y = cy - (R - 40 * SS) * math.cos(math.radians(a))
    d.regular_polygon((x, y, 10 * SS), 5, fill=GOLD2)
d.text((620 * SS, 210 * SS), "Only Farms", font=font("georgiab.ttf", 130 * SS), fill=PINE, anchor="lm")
d.text((626 * SS, 330 * SS), "THE OPEN DATABASE FOR AMERICAN AGRICULTURE", font=font("bahnschrift.ttf", 30 * SS, "SemiBold"), fill=SOIL, anchor="lm")
d.line([(626 * SS, 290 * SS), (1520 * SS, 290 * SS)], fill=GOLD, width=4 * SS)
c1 = done(im, "concept-1-seal.png")

# ---------------------------------------------------------------- 2. modern mark
im = canvas(); d = ImageDraw.Draw(im)
x0, y0, s = 120 * SS, 100 * SS, 360 * SS
d.rounded_rectangle([x0, y0, x0 + s, y0 + s], radius=70 * SS, fill=FIELD)
d.ellipse([x0 + 190 * SS, y0 + 60 * SS, x0 + 290 * SS, y0 + 160 * SS], fill=GOLD2)
# barn outline
bx, by = x0 + 70 * SS, y0 + 120 * SS
d.line([(bx, by + 110 * SS), (bx, by + 40 * SS), (bx + 80 * SS, by - 20 * SS), (bx + 160 * SS, by + 40 * SS), (bx + 160 * SS, by + 110 * SS)], fill=PAPER, width=16 * SS, joint="curve")
d.rectangle([bx + 55 * SS, by + 55 * SS, bx + 105 * SS, by + 110 * SS], outline=PAPER, width=12 * SS)
# rows below as chevrons
for i in range(3):
    yy = y0 + 255 * SS + i * 28 * SS
    d.line([(x0 + 40 * SS, yy + 18 * SS), (x0 + s / 2, yy), (x0 + s - 40 * SS, yy + 18 * SS)], fill=GOLD2 if i == 0 else LEAF, width=12 * SS, joint="curve")
fw = font("bahnschrift.ttf", 190 * SS, "Bold")
d.text((560 * SS, 300 * SS), "only", font=fw, fill=PINE, anchor="ls")
w = d.textlength("only", font=fw)
d.text((560 * SS + w + 30 * SS, 300 * SS), "farms", font=fw, fill=GOLD, anchor="ls")
d.text((566 * SS, 380 * SS), "the open database for american agriculture", font=font("bahnschrift.ttf", 34 * SS, "Light"), fill=FIELD, anchor="ls")
c2 = done(im, "concept-2-modern.png")

# ---------------------------------------------------------------- 3. wheel and wheat
im = canvas(); d = ImageDraw.Draw(im)
cx, cy, R = 300 * SS, 280 * SS, 230 * SS
for i in range(28):                                             # tyre lugs
    a = math.radians(i * 360 / 28)
    p = [(cx + math.cos(a + o) * rr, cy + math.sin(a + o) * rr) for o, rr in ((-.07, R - 30 * SS), (-.05, R + 18 * SS), (.05, R + 18 * SS), (.07, R - 30 * SS))]
    d.polygon(p, fill=INK)
d.ellipse([cx - R + 10 * SS, cy - R + 10 * SS, cx + R - 10 * SS, cy + R - 10 * SS], fill=INK)
d.ellipse([cx - R + 50 * SS, cy - R + 50 * SS, cx + R - 50 * SS, cy + R - 50 * SS], fill=GOLD2)
d.ellipse([cx - R + 66 * SS, cy - R + 66 * SS, cx + R - 66 * SS, cy + R - 66 * SS], fill=CREAM)
# wheat: an ear of small grains angled up along the stem, with whiskers
d.line([(cx, cy + 140 * SS), (cx, cy - 10 * SS)], fill=GOLD, width=8 * SS)
for side in (-1, 1):                                            # two leaves
    g = Image.new("RGBA", (180 * SS, 40 * SS), (0, 0, 0, 0)); ImageDraw.Draw(g).ellipse([0, 8 * SS, 175 * SS, 32 * SS], fill=(150, 160, 60, 255))
    g = g.rotate(28 * side, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(g, (int(cx - (g.width if side < 0 else 0)), int(cy + 70 * SS - g.height / 2)))
d = ImageDraw.Draw(im)
for i in range(6):
    yy = cy + 10 * SS - i * 24 * SS
    for side in (-1, 1):
        g = Image.new("RGBA", (50 * SS, 26 * SS), (0, 0, 0, 0)); ImageDraw.Draw(g).ellipse([0, 2 * SS, 48 * SS, 24 * SS], fill=GOLD, outline=(170, 120, 30, 255), width=2 * SS)
        g = g.rotate(62 * side, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(g, (int(cx - (g.width - 2 * SS if side < 0 else 2 * SS)), int(yy - g.height / 2)))
        d = ImageDraw.Draw(im)
        x1 = cx + side * 18 * SS; d.line([(x1, yy - 14 * SS), (x1 + side * 16 * SS, yy - 46 * SS)], fill=GOLD, width=3 * SS)
d.ellipse([cx - 12 * SS, cy - 140 * SS, cx + 12 * SS, cy - 104 * SS], fill=GOLD, outline=(170, 120, 30, 255), width=2 * SS)
d.line([(cx, cy - 140 * SS), (cx, cy - 172 * SS)], fill=GOLD, width=3 * SS)
d.text((610 * SS, 170 * SS), "O N L Y", font=font("bahnschrift.ttf", 70 * SS, "SemiBold"), fill=GOLD, anchor="lm")
d.text((600 * SS, 330 * SS), "FARMS", font=font("ariblk.ttf", 210 * SS), fill=PINE, anchor="lm")
d.rectangle([612 * SS, 450 * SS, 1500 * SS, 458 * SS], fill=GOLD)
c3 = done(im, "concept-3-wheel.png")

# ---------------------------------------------------------------- 4. sunrise rows
im = canvas(); d = ImageDraw.Draw(im)
cx, hy = 300 * SS, 300 * SS
for i in range(13):
    a = math.radians(180 + i * 15)
    d.line([(cx + math.cos(a) * 130 * SS, hy + math.sin(a) * 130 * SS), (cx + math.cos(a) * 210 * SS, hy + math.sin(a) * 210 * SS)], fill=GOLD2, width=12 * SS)
d.pieslice([cx - 110 * SS, hy - 110 * SS, cx + 110 * SS, hy + 110 * SS], 180, 360, fill=GOLD2)
d.polygon([(cx - 260 * SS, hy), (cx + 260 * SS, hy), (cx + 260 * SS, hy + 220 * SS), (cx - 260 * SS, hy + 220 * SS)], fill=FIELD)
for i in range(-6, 7):
    d.polygon([(cx + i * 6 * SS, hy + 4 * SS), (cx + i * 44 * SS - 12 * SS, hy + 220 * SS), (cx + i * 44 * SS + 12 * SS, hy + 220 * SS)], fill=LEAF if i % 2 else GOLD)
d.line([(cx - 260 * SS, hy), (cx + 260 * SS, hy)], fill=PINE, width=8 * SS)
mask = Image.new("L", im.size, 0); ImageDraw.Draw(mask).rounded_rectangle([cx - 260 * SS, 60 * SS, cx + 260 * SS, hy + 220 * SS], radius=40 * SS, fill=255)
bg = Image.new("RGBA", im.size, PAPER + (255,)); bg.paste(im, (0, 0), mask); im = bg; d = ImageDraw.Draw(im)
fi = font("ariblk.ttf", 150 * SS)
g = Image.new("RGBA", (1100 * SS, 260 * SS), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
gd.text((10 * SS, 130 * SS), "Only", font=fi, fill=PINE, anchor="lm"); w = gd.textlength("Only ", font=fi)
gd.text((10 * SS + w, 130 * SS), "Farms", font=fi, fill=GOLD, anchor="lm")
g = g.transform(g.size, Image.AFFINE, (1, 0.18, -40 * SS, 0, 1, 0), resample=Image.BICUBIC)
im.alpha_composite(g, (600 * SS, 120 * SS))
d.text((640 * SS, 430 * SS), "The open database for American agriculture", font=font("bahnschrift.ttf", 40 * SS, "SemiLight"), fill=SOIL, anchor="lm")
c4 = done(im, "concept-4-sunrise.png")

# ---------------------------------------------------------------- the sheet
sheet = Image.new("RGBA", (1660, 4 * 600 + 40), (225, 222, 214, 255)); sd = ImageDraw.Draw(sheet)
for i, (c, label) in enumerate(((c1, "1  Heritage seal"), (c2, "2  Modern mark"), (c3, "3  Wheel and wheat"), (c4, "4  Sunrise rows"))):
    y = 20 + i * 600
    sheet.paste(c, (30, y + 20)); sd.text((40, y + 6), label, font=font("bahnschrift.ttf", 26, "Bold"), fill=INK)
sheet.save(OUT / "concepts-sheet.png")
print("ok")
