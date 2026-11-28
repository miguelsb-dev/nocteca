"""Batch 37: portadas PureRef separadas + títulos ES cuando salen en carátula."""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import urllib.request
from datetime import datetime, timezone
import os
from pathlib import Path

from PIL import Image

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
OUT = ROOT / "public" / "demo" / "covers"
CROPS = ROOT / "_tmp_batch37"
EXP = Path(r"%TEMP%\\nocteca_pur_export")
ENV = ROOT / ".env"
SYNC = "https://duario.alwaysdata.net/noctgame/api/nocteca-sync.php"
LIB_URL = "https://duario.alwaysdata.net/nocteca/snapshot/library.json"
PROF_URL = "https://duario.alwaysdata.net/nocteca/snapshot/profile.json"

# (id, title, platform, tags, crop_id, optional hi-res export name)
BATCH: list[tuple[str, str, str, list[str], str, str | None]] = [
    ("demons-souls", "Demon's Souls", "PS3", ["souls"], "c00", None),
    ("daxter", "Daxter", "PSP", ["jak"], "c02", None),
    (
        "soulcalibur-broken-destiny",
        "SoulCalibur: Broken Destiny",
        "PSP",
        ["soulcalibur"],
        "c03",
        None,
    ),
    (
        "prince-of-persia-revelations",
        "Prince of Persia: Revelations",
        "PSP",
        ["prince-of-persia"],
        "c04",
        None,
    ),
    (
        "invizimals",
        "Invizimals",
        "PSP",
        ["invizimals"],
        "c05",
        "102577--invizimals.png",
    ),
    (
        "invizimals-shadow-zone",
        "Invizimals: Shadow Zone",
        "PSP",
        ["invizimals"],
        "c06",
        None,
    ),
    ("chaos-legion", "Chaos Legion", "PS2", ["chaos-legion"], "c07", None),
    (
        "zelda-spirit-tracks",
        "Zelda: Spirit Tracks",
        "NDS",
        ["zelda"],
        "c08",
        None,
    ),
    (
        "zelda-phantom-hourglass",
        "Zelda: Phantom Hourglass",
        "NDS",
        ["zelda"],
        "c09",
        "the-legend-of-zelda-phantom-hourglass-2014231260_1.png",
    ),
    (
        "metroid-prime-3",
        "Metroid Prime 3: Corruption",
        "WII",
        ["metroid"],
        "c10",
        None,
    ),
    ("metroid-dread", "Metroid Dread", "Switch", ["metroid"], "c11", None),
    ("metroid-fusion", "Metroid Fusion", "Game Boy", ["metroid"], "c12", None),
    (
        "metroid-prime-hunters",
        "Metroid Prime Hunters",
        "NDS",
        ["metroid"],
        "c13",
        "metroid-prime-hunters-20142320418_1.png",
    ),
    (
        "classic-nes-mario-bros",
        "Classic NES Series: Mario Bros.",
        "Game Boy",
        ["mario"],
        "c14",
        None,
    ),
    (
        "super-mario-advance-4",
        "Super Mario Advance 4: Super Mario Bros. 3",
        "Game Boy",
        ["mario"],
        "c15",
        "super-mario-advance-4-super-mario-bros-3-201423203516_1.png",
    ),
    (
        "super-mario-64-ds",
        "Super Mario 64 DS",
        "NDS",
        ["mario"],
        "c16",
        None,
    ),
    (
        "new-super-mario-bros",
        "New Super Mario Bros.",
        "NDS",
        ["mario"],
        "c17",
        None,
    ),
    (
        "new-super-mario-bros-wii",
        "New Super Mario Bros. Wii",
        "WII",
        ["mario"],
        "c18",
        None,
    ),
    (
        "shin-chan-shock-gahn",
        "Shin Chan: Contra los muñecos de Shock Gahn",
        "Game Boy",
        ["shin-chan"],
        "c19",
        "shin-chan-contra-los-munecos-de-shock-gahn-2014418163953_1.png",
    ),
    (
        "spyro-fusion",
        "Spyro Fusion",
        "Game Boy",
        ["spyro"],
        "c20",
        "spyro-fusion-201442192830_1.png",
    ),
    (
        "re4-remake",
        "Resident Evil 4 Remake",
        "PC",
        ["resident-evil"],
        "c21",
        "resident-evil-4-remake-smartcdkeys-cheap-cd-key-cover-390x580.png",
    ),
    (
        "smash-bros-brawl",
        "Super Smash Bros. Brawl",
        "WII",
        ["smash"],
        "c22",
        None,
    ),
    (
        "animal-crossing-wild-world",
        "Animal Crossing: Wild World",
        "NDS",
        ["animal-crossing"],
        "c23",
        None,
    ),
    (
        "animal-crossing-city",
        "Animal Crossing: Let's Go to the City",
        "WII",
        ["animal-crossing"],
        "c24",
        None,
    ),
    (
        "animal-crossing-new-horizons",
        "Animal Crossing: New Horizons",
        "Switch",
        ["animal-crossing"],
        "c25",
        None,
    ),
    (
        "nintendogs-dachshund",
        "Nintendogs: Dachshund & Friends",
        "NDS",
        ["nintendogs"],
        "c26",
        None,
    ),
    (
        "drawn-to-life",
        "Drawn to Life",
        "NDS",
        ["drawn-to-life"],
        "c27",
        "Drawn_to_Life_coverart.png",
    ),
    (
        "dinosaur-king",
        "Dinosaur King",
        "NDS",
        ["dinosaur-king"],
        "c28",
        "dinosaur-king-20196181145014_1.png",
    ),
    (
        "sonic-advance-2",
        "Sonic Advance 2",
        "Game Boy",
        ["sonic"],
        "c29",
        None,
    ),
    ("sonic-heroes", "Sonic Heroes", "PS2", ["sonic"], "c30", None),
    ("sonic-unleashed", "Sonic Unleashed", "WII", ["sonic"], "c31", None),
    (
        "shadow-the-hedgehog",
        "Shadow the Hedgehog",
        "PS2",
        ["sonic"],
        "c32",
        None,
    ),
    ("kingdom-hearts", "Kingdom Hearts", "PS2", ["kingdom-hearts"], "c33", None),
    (
        "kingdom-hearts-bbs",
        "Kingdom Hearts: Birth by Sleep",
        "PSP",
        ["kingdom-hearts"],
        "c34",
        None,
    ),
    (
        "dbz-budokai-3",
        "Dragon Ball Z: Budokai 3",
        "PS2",
        ["dragon-ball"],
        "c35",
        None,
    ),
    (
        "dbz-tenkaichi-tag-team",
        "Dragon Ball Z: Tenkaichi Tag Team",
        "PSP",
        ["dragon-ball"],
        "c36",
        None,
    ),
    (
        "dbz-budokai-tenkaichi",
        "Dragon Ball Z: Budokai Tenkaichi",
        "PS2",
        ["dragon-ball"],
        "c37",
        None,
    ),
]

SLY_TITLES = {
    "sly-racoon": "Sly Raccoon",
    "sly-2": "Sly 2: Ladrones de Guante Blanco",
    "sly-3": "Sly 3: Honor entre ladrones",
}


def secret() -> str:
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if line.startswith("NOCTECA_ADMIN_SECRET="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("missing secret")


def get_json(url: str):
    with urllib.request.urlopen(url + f"?t={datetime.now().timestamp()}") as r:
        return json.loads(r.read().decode("utf-8"))


def save_cover(src: Path, gid: str) -> Path:
    img = Image.open(src).convert("RGB")
    dest = OUT / f"{gid}.jpg"
    img.save(dest, "JPEG", quality=95, optimize=True)
    return dest


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    assert len(BATCH) == 37, len(BATCH)

    for gid, title, platform, tags, crop, hi in BATCH:
        src = None
        if hi:
            cand = EXP / hi
            if cand.exists() and cand.stat().st_size > 1000:
                src = cand
        if src is None:
            src = CROPS / f"{crop}.jpg"
        assert src.exists(), f"missing {gid} {src}"
        paths.append(save_cover(src, gid))
        print("cover", gid, src.name, Image.open(paths[-1]).size)

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    library = get_json(LIB_URL)
    profile = get_json(PROF_URL)
    games = list(library.get("games") or [])
    by_id = {g["id"]: i for i, g in enumerate(games)}

    for gid, title, platform, tags, _crop, _hi in BATCH:
        entry = {
            "id": gid,
            "title": title,
            "platform": platform,
            "tags": tags,
            "cover": f"/demo/covers/{gid}.jpg",
            "screenshots": [],
            "description": "",
            "reviewPath": "review.md",
            "review": "",
            "addedAt": now,
            "updatedAt": now,
        }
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

    for gid, title in SLY_TITLES.items():
        if gid in by_id:
            games[by_id[gid]]["title"] = title
            games[by_id[gid]]["updatedAt"] = now
            print("sly", gid, title)

    payload = {
        "library": {"version": 1, "games": games, "updatedAt": now},
        "profile": profile if isinstance(profile, dict) else {"version": 1},
    }
    token = hashlib.sha256(f"{secret()}:nocteca-sync".encode()).hexdigest()
    req = urllib.request.Request(
        SYNC,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-Nocteca-Token": token,
        },
        method="POST",
    )
    with urllib.request.urlopen(req) as r:
        print("sync", r.status, r.read()[:200])

    key = Path(os.environ["NOCTECA_SSH_KEY"]) if "NOCTECA_SSH_KEY" in os.environ else Path.home() / ".ssh" / "id_ed25519"
    remote = os.environ.get("NOCTECA_SSH_REMOTE")
    if not remote:
        raise SystemExit("Set NOCTECA_SSH_REMOTE (e.g. user@host) and optionally NOCTECA_SSH_KEY")
    # scp in chunks
    chunk = 15
    for i in range(0, len(paths), chunk):
        part = paths[i : i + chunk]
        subprocess.check_call(
            [
                "scp",
                "-i",
                str(key),
                "-o",
                "BatchMode=yes",
                "-o",
                "IdentitiesOnly=yes",
                *[str(p) for p in part],
                f"{remote}:~/www/nocteca/demo/covers/",
            ]
        )
        print("scp", len(part))

    print("games", len(games))


if __name__ == "__main__":
    main()
