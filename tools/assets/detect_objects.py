"""
Deteksi objek pada asset sheet berdasarkan alpha channel (transparansi asli).

Kegunaan: membuat daftar kandidat objek (nomor + bounding box) dan gambar
"peta nomor" supaya manusia bisa memilih objek mana yang dipakai dan
memberi nama. Hasil pilihan ditulis manual ke `asset-map.json`, lalu
`extract_assets.py` memotongnya.

Pemakaian:
    python tools/assets/detect_objects.py SHEET OUT_DIR [ALPHA_MIN] [JOIN_RADIUS]
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ALPHA_MIN = int(sys.argv[3]) if len(sys.argv) > 3 else 20   # alpha > ini = bagian objek
JOIN_RADIUS = int(sys.argv[4]) if len(sys.argv) > 4 else 7  # px; bagian berdekatan digabung
MIN_AREA = 600       # abaikan noda kecil (luas bounding box, px²)


def detect(sheet_path: Path) -> list[dict]:
    """Kembalikan daftar objek {id, x, y, w, h} yang terurut baris lalu kolom."""
    rgba = np.array(Image.open(sheet_path).convert("RGBA"))
    mask = rgba[..., 3] > ALPHA_MIN
    joined = ndimage.binary_dilation(mask, iterations=JOIN_RADIUS)
    labels, _ = ndimage.label(joined)
    objects = []
    for sl in ndimage.find_objects(labels):
        ys, xs = sl
        # kembalikan ke batas asli (tanpa efek dilasi)
        sub = mask[ys, xs]
        if not sub.any():
            continue
        rows = np.where(sub.any(axis=1))[0]
        cols = np.where(sub.any(axis=0))[0]
        x0, x1 = xs.start + cols[0], xs.start + cols[-1] + 1
        y0, y1 = ys.start + rows[0], ys.start + rows[-1] + 1
        if (x1 - x0) * (y1 - y0) < MIN_AREA:
            continue
        objects.append({"x": int(x0), "y": int(y0), "w": int(x1 - x0), "h": int(y1 - y0)})
    objects.sort(key=lambda o: (o["y"] // 60, o["x"]))
    for i, o in enumerate(objects, 1):
        o["id"] = i
    return objects


def draw_map(sheet_path: Path, objects: list[dict], out_png: Path) -> None:
    """Gambar peta nomor: setiap objek diberi kotak merah dan nomornya."""
    sheet = Image.open(sheet_path).convert("RGBA")
    bg = Image.new("RGBA", sheet.size, (255, 255, 255, 255))
    bg.alpha_composite(sheet)
    d = ImageDraw.Draw(bg)
    for o in objects:
        d.rectangle([o["x"], o["y"], o["x"] + o["w"], o["y"] + o["h"]], outline=(220, 0, 0), width=2)
        d.rectangle([o["x"], o["y"], o["x"] + 26, o["y"] + 16], fill=(220, 0, 0))
        d.text((o["x"] + 3, o["y"] + 2), str(o["id"]), fill=(255, 255, 255))
    bg.convert("RGB").save(out_png)


if __name__ == "__main__":
    sheet = Path(sys.argv[1])
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    objs = detect(sheet)
    (out / f"{sheet.stem}.objects.json").write_text(json.dumps(objs, indent=1))
    draw_map(sheet, objs, out / f"{sheet.stem}.map.png")
    print(f"{sheet.name}: {len(objs)} objek")
