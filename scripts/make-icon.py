from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path

size = 1024
out = Path(__file__).resolve().parent.parent / "build"
out.mkdir(exist_ok=True)
base = Image.new("RGBA", (size, size))
pixels = base.load()
for y in range(size):
    for x in range(size):
        t = (x + y) / (2 * size)
        pixels[x, y] = (int(95 - 50*t), int(163 - 70*t), int(255 - 20*t), 255)
mask = Image.new("L", (size, size))
ImageDraw.Draw(mask).rounded_rectangle((32, 32, 992, 992), radius=245, fill=255)
base.putalpha(mask)
cloud = Image.new("L", (size, size))
d = ImageDraw.Draw(cloud)
d.rounded_rectangle((220, 470, 807, 715), radius=120, fill=255)
d.ellipse((340, 290, 620, 570), fill=255)
d.ellipse((510, 365, 744, 600), fill=255)
inner = cloud.filter(ImageFilter.MinFilter(53))
outline = Image.new("L", (size, size))
from PIL import ImageChops
outline = ImageChops.subtract(cloud, inner)
base.paste((241, 249, 255, 255), (0, 0), outline)
ImageDraw.Draw(base).ellipse((747, 266, 799, 318), fill=(211, 237, 255, 255))
base.save(out / "icon.png")
base.save(out / "icon.ico", sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
