"""Готовит снимки для сайта: WebP нескольких размеров и крупные фрагменты примет.

Запуск:  python scripts/images.py <папка с исходными PNG> public/img
Нужно:   pip install pillow

В папке должны лежать before.png, under.png, after.png, front.png,
plate.png и plate-hidden.png (выгружаются из макета в Paper).
В каждый файл пишется отметка XMP «создано ИИ» (IPTC DigitalSourceType).
"""
import sys
from pathlib import Path

from PIL import Image

XMP = b"""<?xpacket begin="\xef\xbb\xbf" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"
 Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"/>
</rdf:RDF></x:xmpmeta><?xpacket end="w"?>"""

PHOTOS = {"before": (480, 800, 1200, 1800, 2400), "under": (480, 800, 1200, 1800, 2400),
          "after": (480, 800, 1200, 1800, 2400), "front": (480, 800, 1200, 1800, 2400)}
PLATES = {"plate": (420, 840), "plate-hidden": (420, 840)}

# Центр приметы в долях снимка и во сколько раз снимок шире фрагмента
FEATURES = {"scratch": (.425, .522, 3.83), "sticker": (.52, .55, 8.66),
            "cargo": (.705, .395, 3.11), "wheel": (.468, .7515, 4.15)}
RATIO = 196 / 270

# Бампер крупно для первого экрана: левый, верхний, правый и нижний край в долях снимка front
BUMPER = (.24, .58, .76, .9304)


def save(im, path, quality=80):
    im.save(path, "WEBP", quality=quality, method=6, xmp=XMP)
    print(f"{path.name:28} {im.width}x{im.height}  {path.stat().st_size // 1024} КБ")


def widths(im, name, sizes, out):
    for w in sizes:
        scaled = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        save(scaled, out / f"{name}-{w}.webp", 80 if w < 1800 else 74)


def main():
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for name, sizes in PHOTOS.items():
        widths(Image.open(src / f"{name}.png").convert("RGB"), name, sizes, out)
    for name, sizes in PLATES.items():
        widths(Image.open(src / f"{name}.png").convert("RGBA"), name, sizes, out)
    front = Image.open(src / "front.png").convert("RGB")
    bumper = front.crop([round(v * (front.width, front.height)[i % 2]) for i, v in enumerate(BUMPER)])
    widths(bumper, "bumper", (480, 800, bumper.width), out)
    for photo in ("before", "under"):
        im = Image.open(src / f"{photo}.png").convert("RGB")
        for feature, (cx, cy, zoom) in FEATURES.items():
            w = im.width / zoom
            h = w * RATIO
            box = [round(v) for v in (cx * im.width - w / 2, cy * im.height - h / 2,
                                      cx * im.width + w / 2, cy * im.height + h / 2)]
            crop = im.crop(box)
            if crop.width < 540:  # маленький фрагмент плавно увеличиваем заранее
                crop = crop.resize((540, round(540 * RATIO)), Image.LANCZOS)
            save(crop, out / f"{feature}-{photo}.webp")


if __name__ == "__main__":
    main()
