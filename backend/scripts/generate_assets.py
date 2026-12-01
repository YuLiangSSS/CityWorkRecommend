from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math

root = Path(r"D:\Project\citywalk-recommend\backend\src\main\resources\static\assets")
root.mkdir(parents=True, exist_ok=True)
FONT_BOLD = r"C:\Windows\Fonts\msyhbd.ttc"
FONT_REG = r"C:\Windows\Fonts\msyh.ttc"

routes = [
    ("01", "西湖以西", "北山街民国漫游", "HANGZHOU · WEST LAKE", (28, 56, 48), (230, 167, 112), (244, 236, 218)),
    ("02", "河坊街", "南宋市井寻味", "HANGZHOU · SOUTH SONG", (91, 43, 32), (225, 122, 70), (248, 230, 196)),
    ("03", "运河边", "拱宸桥工业遗存", "HANGZHOU · GRAND CANAL", (40, 52, 56), (139, 166, 154), (224, 226, 215)),
    ("04", "龙井村", "茶山慢行", "HANGZHOU · TEA HILLS", (30, 68, 44), (120, 151, 92), (237, 232, 211)),
    ("05", "武康路", "梧桐区建筑漫步", "SHANGHAI · WUKANG ROAD", (57, 54, 43), (217, 154, 84), (247, 239, 218)),
    ("06", "苏州河", "外滩源城市切片", "SHANGHAI · SUZHOU CREEK", (35, 44, 58), (94, 125, 151), (230, 230, 221)),
    ("07", "愚园路", "弄堂烟火", "SHANGHAI · YUYUAN ROAD", (86, 56, 42), (201, 131, 88), (245, 232, 208)),
    ("08", "良渚", "玉鸟集艺术漫游", "HANGZHOU · LIANGZHU", (58, 60, 43), (173, 169, 101), (240, 234, 209)),
]

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def gradient(w, h, top, bottom):
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        c = lerp(top, bottom, y / max(1, h - 1))
        for x in range(w):
            px[x, y] = c
    return img

def noise(img):
    d = ImageDraw.Draw(img, "RGBA")
    rnd = random.Random(42)
    for _ in range(450):
        x, y = rnd.randrange(img.width), rnd.randrange(img.height)
        r = rnd.randrange(1, 4)
        d.ellipse((x, y, x + r, y + r), fill=(255, 255, 255, rnd.randrange(3, 10)))
    return img

def route_cover(idx, num, title, subtitle, place, c1, c2, paper):
    W, H = 1200, 800
    img = gradient(W, H, c1, c2)
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # sun / moon
    d.ellipse((820, 70, 1120, 370), fill=(255, 245, 218, 120))
    d.ellipse((885, 135, 1055, 305), fill=(250, 219, 157, 180))
    # mid hills
    d.polygon([(0, 520), (180, 420), (400, 510), (620, 410), (860, 500), (1200, 390), (1200, 800), (0, 800)],
              fill=(18, 28, 25, 90))
    # city silhouettes
    rnd = random.Random(100 + idx)
    x = -20
    base = 650
    while x < W:
        bw = rnd.randint(35, 90)
        bh = rnd.randint(60, 210)
        alpha = rnd.randint(120, 185)
        d.rectangle((x, base - bh, x + bw, base + 90), fill=(15, 23, 22, alpha))
        for wx in range(x + 8, x + bw - 8, 16):
            for wy in range(base - bh + 15, base - 5, 24):
                if rnd.random() > 0.55:
                    d.rectangle((wx, wy, wx + 5, wy + 7), fill=(247, 207, 137, 120))
        x += bw + rnd.randint(5, 20)
    # path line
    pts = [(80, 735), (300, 690), (520, 710), (740, 660), (1000, 685)]
    d.line(pts, fill=(250, 233, 195, 170), width=3)
    for p in pts[1:-1]:
        d.ellipse((p[0]-6, p[1]-6, p[0]+6, p[1]+6), outline=(255, 245, 220, 220), width=2)
    img = Image.alpha_composite(img.convert("RGBA"), overlay)
    # bottom gradient panel
    shade = Image.new("RGBA", (W, 320), (12, 18, 16, 0))
    sd = ImageDraw.Draw(shade)
    for y in range(320):
        sd.rectangle((0, y, W, y), fill=(12, 18, 16, int(200 * (y / 320) ** 1.5)))
    img.alpha_composite(shade, (0, H - 320))
    d = ImageDraw.Draw(img)
    try:
        f_num = ImageFont.truetype(FONT_BOLD, 30)
        f_place = ImageFont.truetype(FONT_REG, 19)
        f_title = ImageFont.truetype(FONT_BOLD, 58)
        f_sub = ImageFont.truetype(FONT_REG, 30)
        f_tag = ImageFont.truetype(FONT_REG, 17)
    except Exception:
        f_num = f_place = f_title = f_sub = f_tag = ImageFont.load_default()
    d.text((60, 55), f"XIANGYOU  /  {num}", font=f_num, fill=(255, 241, 208, 235))
    d.text((60, 100), place, font=f_place, fill=(255, 241, 208, 165))
    d.text((60, H - 205), title, font=f_title, fill=(255, 248, 229, 255), stroke_width=1, stroke_fill=(20, 26, 23, 80))
    d.text((62, H - 130), subtitle, font=f_sub, fill=(255, 244, 220, 235))
    d.text((62, H - 62), "CITYWALK  ·  用脚步重读城市", font=f_tag, fill=(255, 235, 197, 190))
    # tiny route line mark
    d.line((W - 230, 70, W - 60, 70), fill=(255, 245, 220, 180), width=2)
    d.ellipse((W - 70, 64, W - 58, 76), outline=(255, 245, 220, 200), width=2)
    # vignette
    mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(mask)
    md.ellipse((-W * .2, -H * .2, W * 1.2, H * 1.2), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(120))
    black = Image.new("RGBA", (W, H), (0, 0, 0, 50))
    img = Image.composite(img, black, mask.point(lambda v: int(v * 0.4 + 153)))
    return noise(img.convert("RGB"))

for i, r in enumerate(routes, start=1):
    img = route_cover(i, *r)
    img.save(root / f"route-{i}.jpg", quality=90, optimize=True)

# Spot images: quiet abstract crops with spot numbers
palettes = [((40, 62, 50), (174, 158, 116)), ((64, 47, 38), (205, 153, 105)),
            ((42, 52, 57), (129, 157, 157)), ((36, 66, 43), (151, 171, 117))]
for i in range(1, 40):
    c1, c2 = palettes[(i - 1) % len(palettes)]
    img = gradient(900, 600, c1, c2)
    d = ImageDraw.Draw(img, "RGBA")
    rnd = random.Random(200 + i)
    d.ellipse((620, -100, 980, 260), fill=(255, 245, 220, 50))
    for _ in range(14):
        x, y = rnd.randint(0, 900), rnd.randint(220, 600)
        d.rounded_rectangle((x, y, x + rnd.randint(50, 160), y + rnd.randint(80, 260)),
                            radius=4, fill=(20, 30, 27, rnd.randint(55, 110)))
    d.line([(40, 540), (220, 470), (430, 500), (650, 430), (860, 450)],
           fill=(250, 238, 209, 140), width=4)
    try:
        f = ImageFont.truetype(FONT_BOLD, 80)
        fs = ImageFont.truetype(FONT_REG, 26)
    except Exception:
        f = fs = ImageFont.load_default()
    d.text((55, 60), f"{i:02d}", font=f, fill=(255, 247, 226, 210))
    d.text((60, 160), "CITYWALK  STOP", font=fs, fill=(255, 247, 226, 150))
    img.save(root / f"spot-{i}.jpg", quality=84, optimize=True)

# Post images: crop covers and add a paper quote feel
for i in range(1, 9):
    cover = Image.open(root / f"route-{i}.jpg").convert("RGB")
    side = min(cover.width, cover.height)
    left = (cover.width - side) // 2
    top = (cover.height - side) // 2
    img = cover.crop((left, top, left + side, top + side)).resize((900, 900))
    tint = Image.new("RGBA", (900, 900), (22, 32, 28, 28))
    img = Image.alpha_composite(img.convert("RGBA"), tint).convert("RGB")
    img.save(root / f"post-{i}.jpg", quality=84, optimize=True)

# Avatars
palette = [(201, 150, 110), (93, 126, 109), (177, 120, 103), (107, 121, 149), (152, 144, 96), (125, 100, 120)]
names = ["满", "屿", "梨", "默", "山", "管"]
for i in range(6):
    size = 240
    img = gradient(size, size, palette[i], tuple(max(0, c - 45) for c in palette[i]))
    d = ImageDraw.Draw(img, "RGBA")
    d.ellipse((25, 25, size - 25, size - 25), fill=(255, 248, 228, 35))
    try:
        f = ImageFont.truetype(FONT_BOLD, 96)
    except Exception:
        f = ImageFont.load_default()
    bbox = d.textbbox((0, 0), names[i], font=f)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text(((size - tw) / 2, (size - th) / 2 - 10), names[i], font=f, fill=(255, 248, 228, 235))
    img.save(root / f"avatar-{i+1}.png")

for name, char, color in [("avatar-admin", "管", (37, 57, 50)), ("avatar-default", "巷", (126, 121, 108))]:
    size = 240
    img = gradient(size, size, color, tuple(max(0, c - 35) for c in color))
    d = ImageDraw.Draw(img)
    try:
        f = ImageFont.truetype(FONT_BOLD, 96)
    except Exception:
        f = ImageFont.load_default()
    bbox = d.textbbox((0, 0), char, font=f)
    d.text(((size - (bbox[2] - bbox[0])) / 2, (size - (bbox[3] - bbox[1])) / 2 - 10), char, font=f, fill=(255, 248, 228, 235))
    img.save(root / f"{name}.png")

# QR placeholder
img = Image.new("RGB", (420, 420), "white")
d = ImageDraw.Draw(img)
rnd = random.Random(2026)
for y in range(18):
    for x in range(18):
        if rnd.random() > 0.5:
            d.rectangle((30 + x * 19, 30 + y * 19, 45 + x * 19, 45 + y * 19), fill=(28, 48, 40))
# finder patterns
for ox, oy in [(30, 30), (300, 30), (30, 300)]:
    d.rectangle((ox, oy, ox + 70, oy + 70), fill=(28, 48, 40))
    d.rectangle((ox + 12, oy + 12, ox + 58, oy + 58), fill="white")
    d.rectangle((ox + 24, oy + 24, ox + 46, oy + 46), fill=(28, 48, 40))
d.rectangle((140, 160, 280, 220), fill="white")
try:
    f = ImageFont.truetype(FONT_BOLD, 26)
except Exception:
    f = ImageFont.load_default()
d.text((172, 171), "巷游", font=f, fill=(28, 48, 40))
img.save(root / "qr-placeholder.png")

print("generated assets:", len(list(root.glob("*"))))
