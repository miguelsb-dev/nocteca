"""Batch-3: GoW + Sly + DMC desde PureRef. Sly = título escrito en carátula."""
from __future__ import annotations

import hashlib
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
OUT = ROOT / "public" / "demo" / "covers"
ENV = ROOT / ".env"
SYNC = "https://duario.alwaysdata.net/noctgame/api/nocteca-sync.php"
LIB_URL = "https://duario.alwaysdata.net/nocteca/snapshot/library.json"
PROF_URL = "https://duario.alwaysdata.net/nocteca/snapshot/profile.json"

# Sly: exactamente el título escrito en la portada PureRef
BATCH: list[tuple[str, str, str, list[str]]] = [
    ("god-of-war", "God of War", "PS2", ["god-of-war"]),
    ("god-of-war-2", "God of War II", "PS2", ["god-of-war"]),
    (
        "god-of-war-ghost-of-sparta",
        "God of War: Ghost of Sparta",
        "PSP",
        ["god-of-war"],
    ),
    (
        "god-of-war-chains-of-olympus",
        "God of War: Chains of Olympus",
        "PSP",
        ["god-of-war"],
    ),
    ("god-of-war-3", "God of War III", "PS3", ["god-of-war"]),
    ("sly-racoon", "Sly Raccoon", "PS2", ["sly"]),
    ("sly-2", "Sly 2: Band of Thieves", "PS2", ["sly"]),
    ("sly-3", "Sly 3: Honor Entre Ladrones", "PS2", ["sly"]),
    ("devil-may-cry", "Devil May Cry", "PS2", ["devil-may-cry"]),
    ("devil-may-cry-2", "Devil May Cry 2", "PS2", ["devil-may-cry"]),
    (
        "devil-may-cry-3",
        "Devil May Cry 3: Dante's Awakening",
        "PS2",
        ["devil-may-cry"],
    ),
]


def secret() -> str:
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if line.startswith("NOCTECA_ADMIN_SECRET="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("missing secret")


def get_json(url: str):
    with urllib.request.urlopen(url + f"?t={datetime.now().timestamp()}") as r:
        return json.loads(r.read().decode("utf-8"))


def main() -> None:
    for gid, *_rest in BATCH:
        assert (OUT / f"{gid}.jpg").exists(), gid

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
    print("games", len(games))


if __name__ == "__main__":
    main()
