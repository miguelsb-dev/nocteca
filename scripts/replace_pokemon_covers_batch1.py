"""Replace batch-1 Pokémon covers using PureRef extracts (+ splits)."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
PUR = ROOT / "_pur_extract"
OUT = ROOT / "public" / "demo" / "covers"


def save_cover(img: Image.Image, gid: str) -> None:
    # Normalize to portrait-ish cover without destroying aspect too much
    rgb = img.convert("RGB")
    path = OUT / f"{gid}.jpg"
    rgb.save(path, "JPEG", quality=93, optimize=True)
    print("ok", gid, rgb.size, "->", path.name)


def split_horizontal(path: Path, left_id: str, right_id: str) -> None:
    im = Image.open(path)
    w, h = im.size
    mid = w // 2
    save_cover(im.crop((0, 0, mid, h)), left_id)
    save_cover(im.crop((mid, 0, w, h)), right_id)


def copy_one(path: Path, gid: str) -> None:
    save_cover(Image.open(path), gid)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    split_horizontal(PUR / "pokemon-edicion-rubi_347316_pn2.png", "pokemon-rubi", "pokemon-zafiro")
    split_horizontal(PUR / "Q7JZOJ4HXBBV7F4EUI6KM6JTJQ.png", "pokemon-rojo-fuego", "pokemon-verde-hoja")
    split_horizontal(PUR / "Untitled(11).png", "pokemon-perla", "pokemon-diamante")

    copy_one(PUR / "045496465537_l.png", "pokemon-blanca-2")
    copy_one(PUR / "Carátula_Pokémon_Ranger.png", "pokemon-ranger")
    copy_one(PUR / "pokemon-ranger-2-shadows-of-almia-2014214141341_1.png", "pokemon-ranger-almia")
    copy_one(PUR / "81ILHAC3VYL.png", "pokemon-y")
    copy_one(PUR / "810COTRat6L._AC_UF894,1000_QL80_.png", "pokemon-luna")
    copy_one(PUR / "81mabwutpPL._AC_UF894,1000_QL80_.png", "pokemon-ultra-luna")
    copy_one(PUR / "618JlfFAuFL._AC_UF894,1000_QL80_.png", "pokemon-md-azul")
    copy_one(
        PUR / "pokemon-mundo-misterioso-exploradores-del-tiempo-y-de-la-oscuridad-2014410131419_1.png",
        "pokemon-md-tiempo",
    )
    copy_one(PUR / "71YFZyIkwGL.png", "pokemon-battle-revolution")

    # No están en PureRef: portadas del repo / boxart Nintendo
    save_cover(Image.open(OUT / "pokemon-emerald.jpg"), "pokemon-esmeralda")
    save_cover(Image.open(OUT / "pokemon-explorers-sky.jpg"), "pokemon-md-cielo")
    # pokemon-escudo.jpg se descarga aparte (boxart Nintendo); no tocar si ya es portada frontal


if __name__ == "__main__":
    main()
