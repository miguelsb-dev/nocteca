"""Replace the 19 batch-2 covers using ONLY individual PureRef extracts."""
from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
PUR = ROOT / "_pur_extract"
OUT = ROOT / "public" / "demo" / "covers"
SHOT = Path(
    r"LOCAL_PATH"
    r"\image-e35a6ef9-d543-450a-bcb1-b556c07799c3.jpg"
)

IDS = [
    "ratchet-1",
    "ratchet-going-commando",
    "ratchet-up-your-arsenal",
    "ratchet-gladiator",
    "ratchet-size-matters",
    "ratchet-all-4-one",
    "ratchet-qforce",
    "ratchet-crack-in-time",
    "mh-freedom-unite",
    "mh-portable-3rd",
    "mh-tri",
    "mh-generations-ultimate",
    "mh-generations",
    "mh-stories",
    "mh-rise-sunbreak",
    "mh-wilds",
    "mh-iceborne",
    "ff7-dirge-of-cerberus",
    "dissidia-ff",
]

# Confirmed filename mapping from PureRef exports
NAMED: dict[str, str] = {
    "ratchet-1": "ratchet-clank-201423203933_1.png",
    "ratchet-going-commando": "711719650416_l.png",
    "ratchet-up-your-arsenal": "ratchet-clank-3-up-your-arsenal-ps2-109490-160018_1024x.png",
    "ratchet-gladiator": "2005121403658_1.png",
    "ratchet-all-4-one": "815Q5xsEcsL.png",
    "mh-freedom-unite": "511BCe5ktUL._AC_UF894,1000_QL80_.png",
    "mh-portable-3rd": "Monster_Hunter_Portable_3rd.png",
    "mh-tri": "916M-w-jZBL.png",
    "mh-generations-ultimate": "Untitled(7).png",
    "mh-stories": "81Jeks6HQpL._AC_UF894,1000_QL80_.png",
    "mh-wilds": "Untitled(8).png",
    "mh-iceborne": "monster-hunter-world-iceborne.png",
    "ff7-dirge-of-cerberus": "final-fantasy-vii-dirge-of-cerberus-201372811654_1.png",
}


def save_cover(img: Image.Image, gid: str) -> None:
    rgb = img.convert("RGB")
    path = OUT / f"{gid}.jpg"
    rgb.save(path, "JPEG", quality=93, optimize=True)
    print("ok", gid, rgb.size, "<-", getattr(img, "filename", "?"))


def equal_cells(shot_bgr: np.ndarray) -> dict[str, np.ndarray]:
    h, w = shot_bgr.shape[:2]
    rows = [(0, h // 3), (h // 3, 2 * h // 3), (2 * h // 3, h)]
    counts = [8, 9, 2]
    cells: dict[str, np.ndarray] = {}
    idx = 0
    for (y0, y1), n in zip(rows, counts):
        row = shot_bgr[y0:y1]
        cw = row.shape[1] / n
        for i in range(n):
            x0 = int(i * cw) + 2
            x1 = int((i + 1) * cw) - 2
            cells[IDS[idx]] = row[:, x0:x1]
            idx += 1
    return cells


def score_against(cell: np.ndarray, cover_bgr: np.ndarray) -> float:
    """Compare cell to a cover by resizing cover to cell size."""
    if cover_bgr is None or cover_bgr.size == 0:
        return -1.0
    h, w = cell.shape[:2]
    if h < 8 or w < 8:
        return -1.0
    resized = cv2.resize(cover_bgr, (w, h), interpolation=cv2.INTER_AREA)
    # Use both color and gray correlation
    c1 = cv2.matchTemplate(resized, cell, cv2.TM_CCOEFF_NORMED)[0, 0]
    g1 = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    g2 = cv2.cvtColor(cell, cv2.COLOR_BGR2GRAY)
    c2 = cv2.matchTemplate(g1, g2, cv2.TM_CCOEFF_NORMED)[0, 0]
    return float(0.5 * c1 + 0.5 * c2)


def load_candidates() -> list[tuple[Path, np.ndarray]]:
    skip = {"_contact.png", "scene.png"}
    out: list[tuple[Path, np.ndarray]] = []
    for p in sorted(PUR.glob("*.png")):
        if p.name in skip:
            continue
        im = cv2.imread(str(p))
        if im is None:
            continue
        h, w = im.shape[:2]
        if h * w < 40_000:
            continue
        out.append((p, im))
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    shot = cv2.imread(str(SHOT))
    assert shot is not None
    cells = equal_cells(shot)
    cands = load_candidates()
    print("candidates", len(cands))

    used_files: set[str] = set()

    for gid in IDS:
        if gid in NAMED:
            p = PUR / NAMED[gid]
            img = Image.open(p)
            img.filename = p.name  # type: ignore[attr-defined]
            save_cover(img, gid)
            used_files.add(p.name)
            continue

        cell = cells[gid]
        best_score = -1.0
        best_path: Path | None = None
        best_im: np.ndarray | None = None
        for p, im in cands:
            if p.name in used_files:
                continue
            sc = score_against(cell, im)
            if sc > best_score:
                best_score = sc
                best_path = p
                best_im = im
        print(f"match {gid}: {best_score:.3f} <- {best_path.name if best_path else None}")
        if best_path is None or best_im is None or best_score < 0.25:
            print("FAIL", gid)
            continue
        used_files.add(best_path.name)
        rgb = cv2.cvtColor(best_im, cv2.COLOR_BGR2RGB)
        img = Image.fromarray(rgb)
        img.filename = best_path.name  # type: ignore[attr-defined]
        save_cover(img, gid)

    print("done")


if __name__ == "__main__":
    main()
