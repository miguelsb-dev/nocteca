"""Batch-2: solo PureRef real + títulos en español. Sin inventar juegos."""
from __future__ import annotations

import hashlib
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import cv2
from PIL import Image

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
PUR = ROOT / "_pur_extract"
OUT = ROOT / "public" / "demo" / "covers"
ENV = ROOT / ".env"
SYNC = "https://duario.alwaysdata.net/noctgame/api/nocteca-sync.php"
LIB_URL = "https://duario.alwaysdata.net/nocteca/snapshot/library.json"
PROF_URL = "https://duario.alwaysdata.net/nocteca/snapshot/profile.json"

# Solo lo que está en el .pur (Ratchet: 8 reales; sin QForce ni Crack in Time)
BATCH: list[tuple[str, str, str, Path]] = [
    ("ratchet-1", "Ratchet & Clank", "PS2", PUR / "ratchet-clank-201423203933_1.png"),
    (
        "ratchet-going-commando",
        "Ratchet & Clank 2: Totalmente a tope",
        "PS2",
        PUR / "711719650416_l.png",
    ),
    (
        "ratchet-up-your-arsenal",
        "Ratchet & Clank 3: Armados hasta los dientes",
        "PS2",
        PUR / "ratchet-clank-3-up-your-arsenal-ps2-109490-160018_1024x.png",
    ),
    ("ratchet-gladiator", "Ratchet: Gladiator", "PS2", PUR / "2005121403658_1.png"),
    ("ratchet-size-matters", "Ratchet & Clank: El tamaño importa", "PSP", Path("__scene_sm__")),
    ("ratchet-all-4-one", "Ratchet & Clank: Todos para uno", "PS3", PUR / "815Q5xsEcsL.png"),
    (
        "ratchet-tools-of-destruction",
        "Ratchet & Clank: Las herramientas de la destrucción",
        "PS3",
        PUR / "Untitled(10).png",
    ),
    (
        "ratchet-quest-for-booty",
        "Ratchet & Clank Future: A la caza del tesoro",
        "PS3",
        PUR / "RATCHET-CLANK-QUEST-FOR-BOOTY-PS3.png",
    ),
    (
        "mh-freedom-unite",
        "Monster Hunter Freedom Unite",
        "PSP",
        PUR / "511BCe5ktUL._AC_UF894,1000_QL80_.png",
    ),
    (
        "mh-portable-3rd",
        "Monster Hunter Portable 3rd",
        "PSP",
        PUR / "Monster_Hunter_Portable_3rd.png",
    ),
    ("mh-tri", "Monster Hunter Tri", "WII", PUR / "916M-w-jZBL.png"),
    (
        "mh-generations-ultimate",
        "Monster Hunter Generations Ultimate",
        "Switch | 2",
        PUR / "Untitled(7).png",
    ),
    (
        "mh-stories",
        "Monster Hunter Stories",
        "N3DS",
        PUR / "81Jeks6HQpL._AC_UF894,1000_QL80_.png",
    ),
    ("mh-rise-sunbreak", "Monster Hunter Rise: Sunbreak", "Switch | 2", Path("__scene_sb__")),
    ("mh-wilds", "Monster Hunter Wilds", "PC", PUR / "Untitled(8).png"),
    (
        "mh-iceborne",
        "Monster Hunter World: Iceborne",
        "PC",
        PUR / "monster-hunter-world-iceborne.png",
    ),
    (
        "ff7-dirge-of-cerberus",
        "Dirge of Cerberus: Final Fantasy VII",
        "PS2",
        PUR / "final-fantasy-vii-dirge-of-cerberus-201372811654_1.png",
    ),
    ("dissidia-ff", "Dissidia Final Fantasy", "PSP", Path("__scene_diss__")),
]

# IDs inventados a quitar de la biblioteca
REMOVE_IDS = {
    "ratchet-qforce",
    "ratchet-crack-in-time",
    "mh-generations",  # era el XX 3DS equivocado
}


def save_cover(img: Image.Image, gid: str) -> None:
    path = OUT / f"{gid}.jpg"
    img.convert("RGB").save(path, "JPEG", quality=93, optimize=True)
    print("cover", gid, img.size)


def scene_crop(x: int, y: int, w: int, h: int) -> Image.Image:
    scene = cv2.imread(str(PUR / "scene.png"))
    assert scene is not None
    crop = scene[y : y + h, x : x + w]
    return Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB))


def write_covers() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    # Size Matters solo (sin All 4 One a la derecha)
    save_cover(scene_crop(1450, 1200, 260, 470), "ratchet-size-matters")
    # Sunbreak entre Stories e Iceborne
    save_cover(scene_crop(2370, 1710, 290, 500), "mh-rise-sunbreak")
    # Dissidia (PureRef scene)
    save_cover(scene_crop(355, 2230, 285, 400), "dissidia-ff")

    for gid, _t, _p, src in BATCH:
        if str(src).startswith("__scene_"):
            continue
        assert src.exists(), src
        save_cover(Image.open(src), gid)


def secret() -> str:
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if line.startswith("NOCTECA_ADMIN_SECRET="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("missing secret")


def get_json(url: str):
    with urllib.request.urlopen(url + f"?t={datetime.now().timestamp()}") as r:
        return json.loads(r.read().decode("utf-8"))


def main() -> None:
    write_covers()
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    library = get_json(LIB_URL)
    profile = get_json(PROF_URL)
    games = [g for g in (library.get("games") or []) if g.get("id") not in REMOVE_IDS]
    by_id = {g["id"]: i for i, g in enumerate(games)}

    for gid, title, platform, _src in BATCH:
        entry = {
            "id": gid,
            "title": title,
            "platform": platform,
            "tags": [],
            "cover": f"/demo/covers/{gid}.jpg",
            "screenshots": [],
            "description": "",
            "reviewPath": "review.md",
            "review": "",
            "addedAt": now,
            "updatedAt": now,
        }
        if "ratchet" in gid:
            entry["tags"] = ["ratchet"]
        elif gid.startswith("mh-"):
            entry["tags"] = ["monster-hunter"]
        else:
            entry["tags"] = ["final-fantasy"]

        if gid in by_id:
            old = games[by_id[gid]]
            entry["addedAt"] = old.get("addedAt", now)
            for k in ("score", "review", "description", "screenshots"):
                if old.get(k):
                    entry[k] = old[k]
            games[by_id[gid]] = entry
            print("update", gid, title)
        else:
            games.append(entry)
            by_id[gid] = len(games) - 1
            print("add", gid, title)

    payload = {
        "library": {"version": 1, "games": games, "updatedAt": now},
        "profile": profile if isinstance(profile, dict) else {"version": 1},
    }
    token = hashlib.sha256(f"{secret()}:nocteca-sync".encode()).hexdigest()
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        SYNC,
        data=body,
        headers={
            "Content-Type": "application/json",
            "X-Nocteca-Token": token,
        },
        method="POST",
    )
    with urllib.request.urlopen(req) as r:
        print("sync", r.status, r.read()[:200])
    print("games", len(games))


if __name__ == "__main__":
    main()
