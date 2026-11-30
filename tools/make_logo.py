"""Only Farms logo for the CMS header: the barn mark (img/mark.svg, drawn again here) beside the wordmark
"Only Farms" in Georgia Bold, cream on transparent for the green header (img/brand/only-farms-logo.png)."""
from PIL import Image, ImageDraw, ImageFont
S = 4  # draw at 4x the 48-unit mark
def mark(size):
    k = size / 48; im = Image.new("RGBA", (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    P = lambda pts: [(x * k, y * k) for x, y in pts]
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=7 * k, fill="#2F5D3A")
    d.line(P([(0, 37.5), (48, 37.5)]), fill="#C8962E", width=round(2 * k))
    d.polygon(P([(9, 37.5), (9, 21), (24, 10.5), (39, 21), (39, 37.5)]), fill="#F4EBD4")
    d.rectangle([18.5 * k, 27 * k, 29.5 * k, 37.5 * k], fill="#2F5D3A")
    d.line(P([(18.5, 27), (29.5, 37.5)]), fill="#F4EBD4", width=round(1.8 * k)); d.line(P([(29.5, 27), (18.5, 37.5)]), fill="#F4EBD4", width=round(1.8 * k))
    d.rectangle([21.5 * k, 18 * k, 26.5 * k, 22.5 * k], fill="#2F5D3A")
    return im
H = 200; im = Image.new("RGBA", (1000, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
m = mark(170); im.paste(m, (6, 15), m)
f = ImageFont.truetype("C:/Windows/Fonts/georgiab.ttf", 112)
d.text((205, H / 2), "Only", font=f, fill="#F4EBD4", anchor="lm")
w = d.textlength("Only ", font=f); d.text((205 + w, H / 2), "Farms", font=f, fill="#E0B04A", anchor="lm")
im = im.crop(im.getbbox()); out = Image.new("RGBA", (im.width + 12, im.height + 12), (0, 0, 0, 0)); out.paste(im, (6, 6))
out.save("img/brand/only-farms-logo.png"); print(out.size)
