"""
Ekstrak aset individual dari asset sheet sesuai tools/assets/asset-map.json.

Cara kerja (PRD Part 3.2):
1. Deteksi ulang objek dengan parameter yang sama seperti detect_objects.py.
2. Untuk tiap aset, ambil HANYA piksel milik objek yang dipilih (mask), sehingga
   potongan objek tetangga tidak ikut terbawa.
3. Mask diperlebar sedikit (EDGE_PX) agar tepi halus & bayangan lembut tidak
   terpotong; alpha asli dipertahankan.
4. Tambah ruang transparan ~10% di sekeliling objek, tanpa mengubah rasio.
5. Simpan PNG RGBA + catat di public/assets/asset-manifest.json.
6. Buat contact sheet di 4 latar (putih, krem, teal, gelap) untuk inspeksi.

Pemakaian (dari root repo):
    python tools/assets/extract_assets.py
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
MAP_FILE = ROOT / "tools/assets/asset-map.json"
SHEET_DIR = ROOT / "design/reference"
OUT_DIR = ROOT / "public/assets"
PREVIEW_DIR = ROOT / "design/asset-preview"

EDGE_PX = 10         # pelebaran mask untuk tepi halus & bayangan
PADDING = 0.10       # ruang transparan di sekitar objek (10%)
PREVIEW_BGS = {"putih": "#FFFFFF", "krem": "#F5F6F4", "teal": "#0D5960", "gelap": "#17313C"}


def label_sheet(rgba: np.ndarray, alpha_min: int, join_radius: int):
    """Beri label tiap objek. Urutan id sama persis dengan detect_objects.py."""
    mask = rgba[..., 3] > alpha_min
    joined = ndimage.binary_dilation(mask, iterations=join_radius)
    labels, _ = ndimage.label(joined)
    found = []
    for lab_id, sl in enumerate(ndimage.find_objects(labels), 1):
        ys, xs = sl
        sub = mask[ys, xs]
        if not sub.any():
            continue
        rows = np.where(sub.any(axis=1))[0]
        cols = np.where(sub.any(axis=0))[0]
        x0, y0 = xs.start + cols[0], ys.start + rows[0]
        w, h = cols[-1] - cols[0] + 1, rows[-1] - rows[0] + 1
        if w * h < 600:
            continue
        found.append((int(y0) // 60, int(x0), lab_id))
    found.sort()
    # nomor urut (1-based) -> label scipy
    return labels, {i: lab for i, (_, _, lab) in enumerate(found, 1)}


def extract_one(rgba: np.ndarray, labels: np.ndarray, label_ids: list[int]) -> tuple[Image.Image, dict]:
    """Potong satu aset; kembalikan gambar dan info bounding box sumber."""
    chosen = np.isin(labels, label_ids)
    region = ndimage.binary_dilation(chosen, iterations=EDGE_PX)
    out = rgba.copy()
    out[..., 3] = np.where(region, rgba[..., 3], 0)

    ys, xs = np.where(out[..., 3] > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = out[y0:y1, x0:x1]
    h, w = crop.shape[:2]
    pad = int(round(max(w, h) * PADDING))
    canvas = np.zeros((h + 2 * pad, w + 2 * pad, 4), dtype=np.uint8)
    canvas[pad:pad + h, pad:pad + w] = crop
    box = {"x": int(x0), "y": int(y0), "w": int(w), "h": int(h)}
    return Image.fromarray(canvas, "RGBA"), box


def audit(img: Image.Image) -> dict:
    """Pemeriksaan otomatis: tepi transparan & tidak ada latar penuh/checkerboard."""
    a = np.array(img)[..., 3]
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    opaque_ratio = float((a == 255).mean())
    return {
        "hasAlpha": bool(a.min() == 0),
        "transparentBorder": bool(border.max() == 0),
        "opaqueRatio": round(opaque_ratio, 3),
    }


def contact_sheet(items: list[tuple[str, Image.Image]], out_png: Path) -> None:
    """Tampilkan setiap aset di 4 latar sebagai bahan persetujuan manusia."""
    cell, label_h, cols = 150, 22, 4
    font = ImageFont.load_default()
    header_h = 30
    width = cols * len(PREVIEW_BGS) * cell
    per_row = cols
    rows = (len(items) + per_row - 1) // per_row
    sheet = Image.new("RGB", (width, header_h + rows * (cell + label_h)), "#FFFFFF")
    d = ImageDraw.Draw(sheet)
    d.text((8, 8), "SERVISIN - pratinjau aset (setiap aset di latar putih / krem / teal / gelap)", fill="#17313C", font=font)
    for i, (name, img) in enumerate(items):
        r, c = divmod(i, per_row)
        ox, oy = c * len(PREVIEW_BGS) * cell, header_h + r * (cell + label_h)
        thumb = img.copy()
        thumb.thumbnail((cell - 12, cell - 12), Image.LANCZOS)
        for j, color in enumerate(PREVIEW_BGS.values()):
            tile = Image.new("RGBA", (cell, cell), color)
            tile.alpha_composite(thumb, ((cell - thumb.width) // 2, (cell - thumb.height) // 2))
            sheet.paste(tile.convert("RGB"), (ox + j * cell, oy))
        d.text((ox + 6, oy + cell + 5), f"{i + 1}. {name}  ({img.width}x{img.height})", fill="#17313C", font=font)
    sheet.save(out_png)


def logo_variants(logo: Image.Image, base_id: str, wanted: list[str]) -> dict[str, Image.Image]:
    """
    Varian logo tanpa mengubah bentuknya:
    - light: bagian teal gelap jadi putih (untuk sidebar teal), gear oranye tetap.
    - mono : seluruh logo hitam (untuk printer struk thermal hitam-putih).
    """
    a = np.array(logo).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    is_orange = (r - b > 70) & (r > g)
    light = a.copy()
    light[..., :3] = np.where(is_orange[..., None], a[..., :3], 255)
    mono = a.copy()
    mono[..., :3] = 17
    variants = {
        "light": Image.fromarray(light.astype(np.uint8), "RGBA"),
        "mono": Image.fromarray(mono.astype(np.uint8), "RGBA"),
    }
    return {f"{base_id}-{name}": variants[name] for name in wanted}


def asset_status(asset: dict, config: dict, check: dict) -> str:
    """Status inspeksi aset. Aset yang gagal audit alpha tidak pernah 'disetujui'."""
    if not (check["hasAlpha"] and check["transparentBorder"]):
        return "ditolak-audit"
    return asset.get("status", config.get("defaultStatus", "menunggu-inspeksi"))


def main() -> None:
    config = json.loads(MAP_FILE.read_text())
    params = config["detect"]
    sheets = {}
    manifest, previews = [], []
    for asset in config["assets"]:
        name = asset["sheet"]
        if name not in sheets:
            rgba = np.array(Image.open(SHEET_DIR / f"{name}.webp").convert("RGBA"))
            sheets[name] = (rgba, *label_sheet(rgba, params["alpha_min"], params["join_radius"]))
        rgba, labels, order = sheets[name]
        img, box = extract_one(rgba, labels, [order[i] for i in asset["ids"]])
        rel = Path(asset["dir"]) / f"{asset['id']}.png"
        (OUT_DIR / asset["dir"]).mkdir(parents=True, exist_ok=True)
        img.save(OUT_DIR / rel, optimize=True)
        check = audit(img)
        status = asset_status(asset, config, check)
        manifest.append({
            "id": asset["id"],
            "path": f"/assets/{rel.as_posix()}",
            "sourceSheet": f"design/reference/{name}.webp",
            "sourceObjectIds": asset["ids"],
            "sourceBoundingBox": box,
            "exportSize": {"w": img.width, "h": img.height},
            "alpha": check,
            "module": asset["module"],
            # Resolusi sumber kecil: di atas ukuran ini gambar mulai buram.
            "recommendedMaxDisplayPx": {"w": box["w"], "h": box["h"]},
            "status": status,
        })
        previews.append((asset["id"], img))
        if asset.get("variants"):
            for vid, vimg in logo_variants(img, asset["id"], asset["variants"]).items():
                vrel = Path(asset["dir"]) / f"{vid}.png"
                vimg.save(OUT_DIR / vrel, optimize=True)
                manifest.append({
                    "id": vid,
                    "path": f"/assets/{vrel.as_posix()}",
                    "sourceSheet": f"design/reference/{name}.webp",
                    "sourceObjectIds": asset["ids"],
                    "sourceBoundingBox": box,
                    "exportSize": {"w": vimg.width, "h": vimg.height},
                    "alpha": audit(vimg),
                    "module": "Sidebar gelap" if vid.endswith("light") else "Nota thermal / cetak",
                    "derivedFrom": f"{asset['id']} (warna diubah, bentuk sama)",
                    "recommendedMaxDisplayPx": {"w": box["w"], "h": box["h"]},
                    "status": status,
                })
                previews.append((vid, vimg))
        flag = "OK" if check["hasAlpha"] and check["transparentBorder"] else "PERIKSA"
        print(f"{flag:7} {asset['id']:24} {img.width}x{img.height}")

    (OUT_DIR / "asset-manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    contact_sheet(previews, PREVIEW_DIR / "contact-sheet.png")
    print(f"{len(manifest)} aset diekstrak -> public/assets, pratinjau -> design/asset-preview/contact-sheet.png")


if __name__ == "__main__":
    main()
