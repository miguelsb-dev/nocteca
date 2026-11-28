"""Add batch-2 (Ratchet/MH/FF) covers + sync to Alwaysdata."""
from __future__ import annotations

import hashlib
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
PUR = ROOT / "_pur_extract"
DL = ROOT / "public" / "demo" / "covers" / "_dl"
OUT = ROOT / "public" / "demo" / "covers"
ENV = ROOT / ".env"
SYNC = "https://duario.alwaysdata.net/noctgame/api/nocteca-sync.php"
LIB_URL = "https://duario.alwaysdata.net/nocteca/snapshot/library.json"
PROF_URL = "https://duario.alwaysdata.net/nocteca/snapshot/profile.json"

# (id, title, platform, cover_source)
BATCH = [
    ("ratchet-1", "Ratchet & Clank", "PS2", DL / "rc1_up.png"),
    ("ratchet-going-commando", "Ratchet & Clank 2: Going Commando", "PS2", OUT / "ratchet-2.jpg"),
    ("ratchet-up-your-arsenal", "Ratchet & Clank 3: Up Your Arsenal", "PS2", PUR / "ratchet-clank-3-up-your-arsenal-ps2-109490-160018_1024x.png"),
    ("ratchet-gladiator", "Ratchet: Gladiator", "PS2", PUR / "2005121403658_1.png"),
    ("ratchet-size-matters", "Ratchet & Clank: Size Matters", "PSP", DL / "size-matters.png"),
    ("ratchet-all-4-one", "Ratchet & Clank: All 4 One", "PS3", PUR / "815Q5xsEcsL.png"),
    ("ratchet-qforce", "Ratchet & Clank: QForce", "PS3", DL / "qforce.png"),
    ("ratchet-crack-in-time", "Ratchet & Clank Future: A Crack in Time", "PS3", OUT / "ratchet-time.jpg"),
    ("mh-freedom-unite", "Monster Hunter Freedom Unite", "PSP", DL / "freedom-unite.png"),
    ("mh-portable-3rd", "Monster Hunter Portable 3rd", "PSP", DL / "portable-3rd.png"),
    ("mh-tri", "Monster Hunter Tri", "WII", PUR / "916M-w-jZBL.png"),
    ("mh-generations-ultimate", "Monster Hunter Generations Ultimate", "Switch | 2", PUR / "Untitled(7).png"),
    ("mh-generations", "Monster Hunter Generations", "N3DS", DL / "mh-generations.png"),
    ("mh-stories", "Monster Hunter Stories", "N3DS", PUR / "81Jeks6HQpL._AC_UF894,1000_QL80_.png"),
    ("mh-rise-sunbreak", "Monster Hunter Rise: Sunbreak", "Switch | 2", DL / "sunbreak.png"),
    ("mh-wilds", "Monster Hunter Wilds", "PC", PUR / "Untitled(8).png"),
    ("mh-iceborne", "Monster Hunter World: Iceborne", "PC", PUR / "monster-hunter-world-iceborne.png"),
    ("ff7-dirge-of-cerberus", "Dirge of Cerberus: Final Fantasy VII", "PS2", PUR / "final-fantasy-vii-dirge-of-cerberus-201372811654_1.png"),
    ("dissidia-ff", "Dissidia Final Fantasy", "PSP", DL / "dissidia.png"),
]


def save_cover(src: Path, gid: str) -> None:
    img = Image.open(src).convert("RGB")
    path = OUT / f"{gid}.jpg"
    img.save(path, "JPEG", quality=93, optimize=True)
    print("cover", gid, img.size, "<-", src.name)


def secret() -> str:
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if line.startswith("NOCTECA_ADMIN_SECRET="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("missing secret")


def get_json(url: str):
    with urllib.request.urlopen(url + f"?t={datetime.now().timestamp()}") as r:
        return json.loads(r.read().decode("utf-8"))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    missing = []
    for gid, _title, _plat, src in BATCH:
        if not src.exists():
            missing.append((gid, src))
            continue
        save_cover(src, gid)
    if missing:
        print("MISSING_COVERS:")
        for gid, src in missing:
            print(" ", gid, src)
        raise SystemExit(1)

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    library = get_json(LIB_URL)
    profile = get_json(PROF_URL)
    games = list(library.get("games") or [])
    by_id = {g["id"]: i for i, g in enumerate(games)}

    added = 0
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
        elif "ff" in gid or "dissidia" in gid or "dirge" in gid:
            entry["tags"] = ["final-fantasy"]

        if gid in by_id:
            old = games[by_id[gid]]
            entry["addedAt"] = old.get("addedAt", now)
            for k in ("score", "review", "description", "screenshots"):
                if old.get(k):
                    entry[k] = old[k]
            games[by_id[gid]] = entry
            print("update", gid)
        else:
            games.append(entry)
            added += 1
            print("add", gid, title, platform)

    payload = {
        "library": {"version": 1, "games": games, "updatedAt": now},
        "profile": profile,
    }
    token = hashlib.sha256(f"{secret()}:nocteca-sync".encode()).hexdigest()
    req = urllib.request.Request(
        SYNC,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-Nocteca-Token": token,
            "Authorization": f"Bearer {token}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req) as r:
        print(r.read().decode("utf-8"))
    print(f"total_games={len(games)} newly_added={added}")


if __name__ == "__main__":
    main()
