"""Only Farms logo, in the layout of the Only Trains logo: an illustrated roundel (sunset sky, rolling fields, crop rows
running out of the ring, a red barn and a generic tractor) beside a bold slanted wordmark, "Only" in chrome above a
bigger "Farms" in glossy green. Drawn from scratch with Pillow; no stock art, no brand trade dress (the tractor is
orange-red and charcoal, not any maker's colours).
  img/brand/only-farms-logo-color.png   the full logo, transparent, 1400 px wide
  img/brand/only-farms-mark-color.png   the roundel alone, 512 px (tab icon)"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "img/brand"; OUT.mkdir(parents=True, exist_ok=True)
SS = 3                                    # supersampling
W, H = 2600 * SS, 860 * SS
CX, CY, R = 430 * SS, 430 * SS, 380 * SS  # the roundel

def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))
def vgrad(w, h, stops):
    im = Image.new("RGBA", (w, h)); px = im.load()
    for y in range(h):
        t = y / max(1, h - 1)
        for i in range(len(stops) - 1):
            if stops[i][0] <= t <= stops[i + 1][0]:
                k = (t - stops[i][0]) / max(1e-6, stops[i + 1][0] - stops[i][0]); c = lerp(stops[i][1], stops[i + 1][1], k); break
        for x in range(w): px[x, y] = c
    return im
def disc(size, r, cx, cy):
    m = Image.new("L", size, 0); ImageDraw.Draw(m).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255); return m

canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))

# ---------------------------------------------------------------- the scene inside the ring
S = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sky = vgrad(2 * R, 2 * R, [(0, (38, 42, 92, 255)), (0.30, (120, 60, 120, 255)), (0.50, (238, 112, 52, 255)), (0.60, (255, 190, 90, 255)), (1, (255, 210, 120, 255))])
S.paste(sky, (CX - R, CY - R))
d = ImageDraw.Draw(S)
horizon = CY + int(0.06 * R)
# sun
for k, a in ((1.9, 40), (1.45, 70), (1.0, 255)):
    r = int(95 * SS * k)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([CX + 60 * SS - r, horizon - r, CX + 60 * SS + r, horizon + r], fill=(255, 236, 170, a))
    S = Image.alpha_composite(S, glow.filter(ImageFilter.GaussianBlur(8 * SS)) if k > 1 else glow)
d = ImageDraw.Draw(S)
# clouds: soft streaks lit from below
for (x, y, w, h) in [(-260, -250, 300, 26), (-40, -300, 260, 22), (120, -210, 240, 24), (-200, -150, 220, 18), (60, -120, 200, 16)]:
    cl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(cl).rounded_rectangle([CX + x * SS, CY + y * SS, CX + (x + w) * SS, CY + (y + h) * SS], radius=h * SS // 2, fill=(255, 170, 120, 150))
    S = Image.alpha_composite(S, cl.filter(ImageFilter.GaussianBlur(5 * SS)))
d = ImageDraw.Draw(S)
# far hills
def hill(points, color):
    d.polygon([(CX + x * SS, CY + y * SS) for x, y in points], fill=color)
hill([(-400, 40), (-300, 0), (-180, 18), (-60, -6), (60, 20), (190, -10), (300, 14), (400, 0), (400, 400), (-400, 400)], (54, 84, 70, 255))
hill([(-400, 70), (-250, 40), (-100, 62), (40, 44), (200, 70), (400, 50), (400, 400), (-400, 400)], (40, 96, 52, 255))
# fields: crop rows converging toward a point on the horizon, alternating greens and gold
vx, vy = CX + 40 * SS, CY + 58 * SS
base_y = CY + R + 40 * SS
cols = [(74, 140, 58, 255), (196, 170, 70, 255), (58, 120, 48, 255), (222, 190, 86, 255)]
n = 26
for i in range(n):
    x0 = CX - 1100 * SS + i * (2200 * SS / n); x1 = x0 + 2200 * SS / n
    d.polygon([(vx, vy), (x0, base_y), (x1, base_y)], fill=cols[i % 4])
# a band of darker earth along the near rows for depth
shade = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(shade).rectangle([0, CY + 250 * SS, W, H], fill=(20, 40, 10, 90))
S = Image.alpha_composite(S, shade.filter(ImageFilter.GaussianBlur(40 * SS)))
d = ImageDraw.Draw(S)
# red barn on the left hill
bx, by = CX - 250 * SS, CY + 40 * SS
d.polygon([(bx, by), (bx + 70 * SS, by - 46 * SS), (bx + 140 * SS, by), (bx + 140 * SS, by + 90 * SS), (bx, by + 90 * SS)], fill=(170, 30, 28, 255))
d.polygon([(bx - 10 * SS, by + 2 * SS), (bx + 70 * SS, by - 52 * SS), (bx + 150 * SS, by + 2 * SS), (bx + 140 * SS, by + 8 * SS), (bx + 70 * SS, by - 40 * SS), (bx, by + 8 * SS)], fill=(60, 30, 26, 255))
d.rectangle([bx + 48 * SS, by + 36 * SS, bx + 92 * SS, by + 90 * SS], fill=(245, 240, 225, 255))
d.rectangle([bx + 52 * SS, by + 40 * SS, bx + 88 * SS, by + 90 * SS], fill=(150, 24, 22, 255))
d.line([(bx + 52 * SS, by + 40 * SS), (bx + 88 * SS, by + 90 * SS)], fill=(245, 240, 225, 255), width=4 * SS)
d.line([(bx + 88 * SS, by + 40 * SS), (bx + 52 * SS, by + 90 * SS)], fill=(245, 240, 225, 255), width=4 * SS)
d.rectangle([bx + 58 * SS, by - 18 * SS, bx + 82 * SS, by + 2 * SS], fill=(245, 240, 225, 255))
# silo
d.rounded_rectangle([bx - 46 * SS, by - 40 * SS, bx - 6 * SS, by + 90 * SS], radius=4 * SS, fill=(200, 200, 205, 255))
d.ellipse([bx - 46 * SS, by - 60 * SS, bx - 6 * SS, by - 20 * SS], fill=(150, 150, 160, 255))
for k in range(4): d.line([(bx - 46 * SS, by - 10 * SS + k * 26 * SS), (bx - 6 * SS, by - 10 * SS + k * 26 * SS)], fill=(150, 150, 160, 255), width=2 * SS)
# the tractor, big in the foreground, heading right-to-left, three-quarter-ish side view
tx, ty = CX - 10 * SS, CY + 175 * SS               # ground line under the wheels
T = Image.new("RGBA", (W, H), (0, 0, 0, 0)); t = ImageDraw.Draw(T)
BODY, DARK, CHAR, RIM = (232, 84, 24, 255), (150, 44, 10, 255), (32, 32, 36, 255), (240, 196, 60, 255)
t.ellipse([tx - 60 * SS, ty + 4 * SS, tx + 300 * SS, ty + 40 * SS], fill=(0, 0, 0, 90))                   # shadow
t.rounded_rectangle([tx - 70 * SS, ty - 150 * SS, tx + 150 * SS, ty - 70 * SS], radius=14 * SS, fill=BODY)  # hood
t.polygon([(tx - 70 * SS, ty - 150 * SS), (tx - 90 * SS, ty - 120 * SS), (tx - 90 * SS, ty - 80 * SS), (tx - 70 * SS, ty - 70 * SS)], fill=DARK)   # grille
for k in range(5): t.line([(tx - 86 * SS, ty - 118 * SS + k * 9 * SS), (tx - 72 * SS, ty - 118 * SS + k * 9 * SS)], fill=CHAR, width=3 * SS)
t.line([(tx - 60 * SS, ty - 140 * SS), (tx + 140 * SS, ty - 140 * SS)], fill=(255, 170, 110, 255), width=5 * SS)       # highlight
t.rectangle([tx + 10 * SS, ty - 200 * SS, tx + 24 * SS, ty - 150 * SS], fill=CHAR)                                   # exhaust
t.rectangle([tx + 6 * SS, ty - 206 * SS, tx + 28 * SS, ty - 198 * SS], fill=CHAR)
t.polygon([(tx + 140 * SS, ty - 80 * SS), (tx + 140 * SS, ty - 250 * SS), (tx + 270 * SS, ty - 250 * SS), (tx + 290 * SS, ty - 80 * SS)], fill=BODY)   # cab
t.polygon([(tx + 156 * SS, ty - 236 * SS), (tx + 256 * SS, ty - 236 * SS), (tx + 270 * SS, ty - 140 * SS), (tx + 156 * SS, ty - 140 * SS)], fill=(150, 205, 235, 255))   # glass
t.polygon([(tx + 160 * SS, ty - 232 * SS), (tx + 200 * SS, ty - 232 * SS), (tx + 172 * SS, ty - 146 * SS), (tx + 160 * SS, ty - 146 * SS)], fill=(220, 240, 250, 255))  # glare
t.rectangle([tx + 130 * SS, ty - 262 * SS, tx + 284 * SS, ty - 246 * SS], fill=CHAR)                                 # roof
t.ellipse([tx + 248 * SS, ty - 250 * SS, tx + 262 * SS, ty - 236 * SS], fill=(255, 220, 120, 255))                   # work light
def wheel(cx, cy, r, tread):
    t.ellipse([cx - r, cy - r, cx + r, cy + r], fill=CHAR)
    for k in range(tread):
        a = k * 2 * math.pi / tread
        t.line([(cx + math.cos(a) * (r - 8 * SS), cy + math.sin(a) * (r - 8 * SS)), (cx + math.cos(a + .2) * (r + 2 * SS), cy + math.sin(a + .2) * (r + 2 * SS))], fill=(70, 70, 76, 255), width=6 * SS)
    t.ellipse([cx - r * .55, cy - r * .55, cx + r * .55, cy + r * .55], fill=RIM)
    t.ellipse([cx - r * .42, cy - r * .42, cx + r * .42, cy + r * .42], fill=(200, 150, 30, 255))
    t.ellipse([cx - r * .14, cy - r * .14, cx + r * .14, cy + r * .14], fill=CHAR)
wheel(tx + 220 * SS, ty - 70 * SS, 92 * SS, 16)        # big rear wheel
wheel(tx - 20 * SS, ty - 38 * SS, 50 * SS, 12)         # front wheel
t.rectangle([tx - 76 * SS, ty - 132 * SS, tx - 66 * SS, ty - 116 * SS], fill=(255, 236, 170, 255))                   # headlight
S = Image.alpha_composite(S, T)
# clip the scene to the circle
scene = Image.new("RGBA", (W, H), (0, 0, 0, 0)); scene.paste(S, (0, 0), disc((W, H), R - 6 * SS, CX, CY))

# ---------------------------------------------------------------- the ring and the fields running out of it (like the train logo's rails)
ring = Image.new("RGBA", (W, H), (0, 0, 0, 0)); rd = ImageDraw.Draw(ring)
rd.ellipse([CX - R - 26 * SS, CY - R - 26 * SS, CX + R + 26 * SS, CY + R + 26 * SS], fill=(18, 28, 16, 255))
gold = vgrad(2 * (R + 18 * SS), 2 * (R + 18 * SS), [(0, (255, 228, 140, 255)), (0.45, (224, 168, 50, 255)), (0.55, (160, 104, 16, 255)), (1, (240, 190, 80, 255))])
ring.paste(gold, (CX - R - 18 * SS, CY - R - 18 * SS), disc((W, H), R + 18 * SS, CX, CY).crop((CX - R - 18 * SS, CY - R - 18 * SS, CX + R + 18 * SS, CY + R + 18 * SS)))
rd = ImageDraw.Draw(ring); rd.ellipse([CX - R - 4 * SS, CY - R - 4 * SS, CX + R + 4 * SS, CY + R + 4 * SS], fill=(18, 28, 16, 255))
# a swoosh of field sweeping out of the ring at the bottom left
sw = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sw)
sd.polygon([(CX - R - 120 * SS, CY + 330 * SS), (CX - 120 * SS, CY + 250 * SS), (CX + 120 * SS, CY + R - 30 * SS), (CX - 200 * SS, CY + R + 40 * SS)], fill=(18, 28, 16, 255))
sd.polygon([(CX - R - 100 * SS, CY + 334 * SS), (CX - 130 * SS, CY + 262 * SS), (CX + 80 * SS, CY + R - 34 * SS), (CX - 200 * SS, CY + R + 26 * SS)], fill=(224, 168, 50, 255))
sd.polygon([(CX - R - 60 * SS, CY + 336 * SS), (CX - 140 * SS, CY + 276 * SS), (CX + 40 * SS, CY + R - 30 * SS), (CX - 200 * SS, CY + R + 12 * SS)], fill=(70, 130, 50, 255))
for k in range(7):
    a = (CX - R - 40 * SS + k * 36 * SS, CY + 338 * SS - k * 4 * SS); b = (CX - 150 * SS + k * 26 * SS, CY + R - 4 * SS + k * 3 * SS)
    sd.line([a, b], fill=(222, 190, 86, 255) if k % 2 else (50, 104, 40, 255), width=7 * SS)
canvas = Image.alpha_composite(canvas, ring)
canvas = Image.alpha_composite(canvas, sw)
canvas = Image.alpha_composite(canvas, scene)

# ---------------------------------------------------------------- the wordmark
FONT = "C:/Windows/Fonts/ariblk.ttf"
def word(text, size, stops, x, y):
    f = ImageFont.truetype(FONT, size)
    l, tp, r, b = f.getbbox(text)
    w, h = r - l + 40 * SS, b - tp + 40 * SS
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).text((20 * SS - l, 20 * SS - tp), text, font=f, fill=255)
    shear = 0.22                                                    # slant like the train wordmark
    m = m.transform((int(w + h * shear), h), Image.AFFINE, (1, shear, -h * shear, 0, 1, 0), resample=Image.BICUBIC)
    outline = m.filter(ImageFilter.MaxFilter(2 * int(7 * SS) + 1))
    shadow = m.filter(ImageFilter.MaxFilter(2 * int(9 * SS) + 1))
    fill = vgrad(m.width, m.height, stops)
    layer = Image.new("RGBA", m.size, (0, 0, 0, 0))
    sh = Image.new("RGBA", m.size, (0, 0, 0, 150)); layer.paste(sh, (0, 0), shadow)
    layer = ImageChops.offset(layer, 6 * SS, 8 * SS)
    ol = Image.new("RGBA", m.size, (20, 26, 20, 255)); layer.paste(ol, (0, 0), outline)
    layer.paste(fill, (0, 0), m)
    # a glossy highlight on the upper half of the letters
    gl = Image.new("L", m.size, 0); ImageDraw.Draw(gl).rectangle([0, 0, m.width, int(m.height * 0.42)], fill=70)
    layer.paste(Image.new("RGBA", m.size, (255, 255, 255, 255)), (0, 0), ImageChops.multiply(gl, m))
    canvas.alpha_composite(layer, (x, y))
    return m.size
CHROME = [(0, (250, 252, 255, 255)), (0.40, (190, 200, 210, 255)), (0.50, (96, 108, 122, 255)), (0.62, (210, 222, 232, 255)), (1, (140, 152, 166, 255))]
GREEN = [(0, (186, 236, 110, 255)), (0.42, (96, 190, 70, 255)), (0.52, (34, 124, 46, 255)), (0.75, (62, 160, 60, 255)), (1, (24, 96, 36, 255))]
word("Only", 250 * SS, CHROME, 880 * SS, 70 * SS)
word("Farms", 330 * SS, GREEN, 860 * SS, 340 * SS)

logo = canvas.crop(canvas.getbbox())
logo.resize((1400, round(logo.height * 1400 / logo.width)), Image.LANCZOS).save(OUT / "only-farms-logo-color.png", optimize=True)
m = canvas.crop((CX - R - 140 * SS, CY - R - 40 * SS, CX + R + 40 * SS, CY + R + 60 * SS)); m = m.crop(m.getbbox())
s = max(m.size); sq = Image.new("RGBA", (s, s), (0, 0, 0, 0)); sq.paste(m, ((s - m.width) // 2, (s - m.height) // 2))
sq.resize((512, 512), Image.LANCZOS).save(OUT / "only-farms-mark-color.png", optimize=True)
print("logo", logo.size)
