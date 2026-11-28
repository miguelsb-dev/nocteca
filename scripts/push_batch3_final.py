"""Batch-3 final: covers limpios + títulos Sly ES + sync + limpia temporales."""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import urllib.request
from datetime import datetime, timezone
import os
from pathlib import Path

import cv2
from PIL import Image

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
PUR = ROOT / "_pur_extract"
OUT = ROOT / "public" / "demo" / "covers"
ENV = ROOT / ".env"
TMP = ROOT / "_tmp_batch3"
SYNC = "https://duario.alwaysdata.net/noctgame/api/nocteca-sync.php"
LIB_URL = "https://duario.alwaysdata.net/nocteca/snapshot/library.json"
PROF_URL = "https://duario.alwaysdata.net/nocteca/snapshot/profile.json"

# Títulos oficiales ES (PS Blog / Wikipedia ES)
SLY_TITLES = {
    "sly-racoon": "Sly Raccoon",
    "sly-2": "Sly 2: Ladrones de Guante Blanco",
    "sly-3": "Sly 3: Honor entre ladrones",
}

NAMED = {
    "sly-racoon": PUR / "sly-racoon-20196131420170_1.png",
    "sly-2": PUR / "PS2-Sony-Playstation-2-Spiel-Sly.png",
    "devil-may-cry": PUR / "devil-may-cry-20161012121130_1.png",
    "devil-may-cry-3": PUR / "Untitled.png",
}

# Scene boxes verificados (bordes por salto de color, sin vecinos)
SCENE_BOXES = {
    "god-of-war": (10, 2705, 330, 475),
    "god-of-war-2": (348, 2705, 334, 475),
    "god-of-war-ghost-of-sparta": (686, 2703, 276, 478),
    "god-of-war-chains-of-olympus": (966, 2703, 273, 478),
    "god-of-war-3": (1242, 2705, 330, 475),
    "sly-3": (716, 3185, 340, 482),
    "devil-may-cry-2": (352, 3672, 322, 480),
}

BATCH = [
    ("god-of-war", "God of War", "PS2", ["god-of-war"]),
    ("god-of-war-2", "God of War II", "PS2", ["god-of-war"]),
    ("god-of-war-ghost-of-sparta", "God of War: Ghost of Sparta", "PSP", ["god-of-war"]),
    ("god-of-war-chains-of-olympus", "God of War: Chains of Olympus", "PSP", ["god-of-war"]),
    ("god-of-war-3", "God of War III", "PS3", ["god-of-war"]),
    ("sly-racoon", SLY_TITLES["sly-racoon"], "PS2", ["sly"]),
    ("sly-2", SLY_TITLES["sly-2"], "PS2", ["sly"]),
    ("sly-3", SLY_TITLES["sly-3"], "PS2", ["sly"]),
    ("devil-may-cry", "Devil May Cry", "PS2", ["devil-may-cry"]),
    ("devil-may-cry-2", "Devil May Cry 2", "PS2", ["devil-may-cry"]),
    ("devil-may-cry-3", "Devil May Cry 3: Dante's Awakening", "PS2", ["devil-may-cry"]),
]


def secret() -> str:
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if line.startswith("NOCTECA_ADMIN_SECRET="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("missing secret")


def get_json(url: str):
    with urllib.request.urlopen(url + f"?t={datetime.now().timestamp()}") as r:
        return json.loads(r.read().decode("utf-8"))


def write_covers() -> list[Path]:
    if TMP.exists():
        shutil.rmtree(TMP)
    TMP.mkdir(parents=True)
    OUT.mkdir(parents=True, exist_ok=True)
    scene = cv2.imread(str(PUR / "scene.png"))
    assert scene is not None
    written: list[Path] = []

    for gid, path in NAMED.items():
        img = Image.open(path).convert("RGB")
        dest = TMP / f"{gid}.jpg"
        img.save(dest, "JPEG", quality=95, optimize=True)
        shutil.copy2(dest, OUT / f"{gid}.jpg")
        written.append(OUT / f"{gid}.jpg")
        print("named", gid, img.size, flush=True)

    for gid, (x, y, w, h) in SCENE_BOXES.items():
        crop = scene[y : y + h, x : x + w]
        img = Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB))
        dest = TMP / f"{gid}.jpg"
        img.save(dest, "JPEG", quality=95, optimize=True)
        shutil.copy2(dest, OUT / f"{gid}.jpg")
        written.append(OUT / f"{gid}.jpg")
        print("scene", gid, img.size, flush=True)

    return written


def sync_library() -> None:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    library = get_json(LIB_URL)
    profile = get_json(PROF_URL)
    games = list(library.get("games") or [])
    by_id = {g["id"]: i for i, g in enumerate(games)}

    for gid, title, platform, tags in BATCH:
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
            print("update", gid, title, flush=True)
        else:
            games.append(entry)
            print("add", gid, title, flush=True)

    # Forzar títulos Sly ES aunque ya existieran
    for g in games:
        if g.get("id") in SLY_TITLES:
            g["title"] = SLY_TITLES[g["id"]]
            g["updatedAt"] = now

    payload = {
        "library": {"version": 1, "games": games, "updatedAt": now},
        "profile": profile if isinstance(profile, dict) else {"version": 1},
    }
    token = hashlib.sha256(f"{secret()}:nocteca-sync".encode()).hexdigest()
    req = urllib.request.Request(
        SYNC,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "X-Nocteca-Token": token},
        method="POST",
    )
    with urllib.request.urlopen(req) as r:
        print("sync", r.status, r.read()[:160], flush=True)


def scp_covers(paths: list[Path]) -> None:
    key = Path(os.environ["NOCTECA_SSH_KEY"]) if "NOCTECA_SSH_KEY" in os.environ else Path.home() / ".ssh" / "id_ed25519"
    remote = os.environ.get("NOCTECA_SSH_REMOTE")
    if not remote:
        raise SystemExit("Set NOCTECA_SSH_REMOTE (e.g. user@host) and optionally NOCTECA_SSH_KEY")
    args = [
        "scp",
        "-i",
        str(key),
        "-o",
        "BatchMode=yes",
        "-o",
        "IdentitiesOnly=yes",
        *[str(p) for p in paths],
        f"{remote}:~/www/nocteca/demo/covers/",
    ]
    subprocess.check_call(args)
    print("scp ok", len(paths), flush=True)


def cleanup_temps() -> None:
    for p in [
        TMP,
        ROOT / "_tmp_cells",
        ROOT / "_pur_extract_new",
        Path(r"%TEMP%\\nocteca_pur_export"),
        Path(r"%TEMP%\\nocteca_pur_bin"),
        ROOT / "_pur_extract2",
    ]:
        if p.exists():
            shutil.rmtree(p, ignore_errors=True)
            print("rm", p, flush=True)
    # basura de intentos en covers
    for pat in ("_batch1_preview",):
        d = OUT / pat
        if d.exists():
            shutil.rmtree(d, ignore_errors=True)


def main() -> None:
    paths = write_covers()
    sync_library()
    scp_covers(paths)
    cleanup_temps()
    print("done", flush=True)


if __name__ == "__main__":
    main()
