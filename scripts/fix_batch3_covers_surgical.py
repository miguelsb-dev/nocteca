"""Portadas batch-3 perfectas: extract suelto o crop fijo del scene (sin trim agresivo)."""
from __future__ import annotations

from pathlib import Path

import cv2
from PIL import Image

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
PUR = ROOT / "_pur_extract"
OUT = ROOT / "public" / "demo" / "covers"
TMP = ROOT / "_tmp_cells"

# Archivos PureRef ya recortados limpios
NAMED = {
    "sly-racoon": PUR / "sly-racoon-20196131420170_1.png",
    "sly-2": PUR / "PS2-Sony-Playstation-2-Spiel-Sly.png",
    "devil-may-cry": PUR / "devil-may-cry-20161012121130_1.png",
    "devil-may-cry-3": PUR / "Untitled.png",
}

# Crops fijos del scene (x, y, w, h) — medidos por match de vecinos named + ajuste visual
# Sin pad de vecinos: el w termina justo antes del siguiente cover.
SCENE_BOXES = {
    "god-of-war": (11, 2706, 322, 472),
    "god-of-war-2": (341, 2706, 322, 472),
    "god-of-war-ghost-of-sparta": (671, 2704, 322, 474),
    "god-of-war-chains-of-olympus": (1001, 2704, 322, 474),
    "god-of-war-3": (1335, 2706, 318, 472),
    # sly1@11,3185 w342; sly2@360,3187 w348 → sly3
    "sly-3": (716, 3185, 340, 482),
    # dmc1@8,3673 w338; dmc3@680,3671 → dmc2 en medio
    "devil-may-cry-2": (352, 3672, 322, 480),
}


def save(img: Image.Image, gid: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)
    img = img.convert("RGB")
    img.save(OUT / f"{gid}.jpg", "JPEG", quality=95, optimize=True)
    prev = img.copy()
    prev.thumbnail((260, 380), Image.Resampling.LANCZOS)
    prev.save(TMP / f"final_{gid}.jpg", "JPEG", quality=92)
    print(f"ok {gid} {img.size} aspect={img.width / img.height:.3f}", flush=True)


def main() -> None:
    scene = cv2.imread(str(PUR / "scene.png"))
    assert scene is not None

    for gid, path in NAMED.items():
        assert path.exists(), path
        save(Image.open(path), gid)

    for gid, (x, y, w, h) in SCENE_BOXES.items():
        crop = scene[y : y + h, x : x + w]
        assert crop.shape[0] == h and crop.shape[1] == w, (gid, crop.shape)
        save(Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)), gid)

    print("done", flush=True)


if __name__ == "__main__":
    main()
