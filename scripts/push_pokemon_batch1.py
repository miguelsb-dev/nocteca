"""Merge batch-1 Pokémon into Alwaysdata snapshot via sync API."""
from __future__ import annotations

import hashlib
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA")
ENV = ROOT / ".env"
SYNC = "https://duario.alwaysdata.net/noctgame/api/nocteca-sync.php"
LIB_URL = "https://duario.alwaysdata.net/nocteca/snapshot/library.json"
PROF_URL = "https://duario.alwaysdata.net/nocteca/snapshot/profile.json"

BATCH = [
    ("pokemon-rubi", "Pokémon Rubí", "Game Boy"),
    ("pokemon-zafiro", "Pokémon Zafiro", "Game Boy"),
    ("pokemon-esmeralda", "Pokémon Esmeralda", "Game Boy"),
    ("pokemon-rojo-fuego", "Pokémon Rojo Fuego", "Game Boy"),
    ("pokemon-verde-hoja", "Pokémon Verde Hoja", "Game Boy"),
    ("pokemon-perla", "Pokémon Perla", "NDS"),
    ("pokemon-diamante", "Pokémon Diamante", "NDS"),
    ("pokemon-blanca-2", "Pokémon Blanca 2", "NDS"),
    ("pokemon-ranger", "Pokémon Ranger", "NDS"),
    ("pokemon-ranger-almia", "Pokémon Ranger: Sombras de Almia", "NDS"),
    ("pokemon-y", "Pokémon Y", "N3DS"),
    ("pokemon-luna", "Pokémon Luna", "N3DS"),
    ("pokemon-ultra-luna", "Pokémon Ultra Luna", "N3DS"),
    ("pokemon-md-azul", "Pokémon Mundo Misterioso: Equipo de Rescate Azul", "NDS"),
    ("pokemon-md-tiempo", "Pokémon Mundo Misterioso: Exploradores del Tiempo", "NDS"),
    ("pokemon-md-cielo", "Pokémon Mundo Misterioso: Exploradores del Cielo", "NDS"),
    ("pokemon-battle-revolution", "Pokémon Battle Revolution", "WII"),
    ("pokemon-escudo", "Pokémon Escudo", "Switch | 2"),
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
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    library = get_json(LIB_URL)
    profile = get_json(PROF_URL)
    games = list(library.get("games") or [])
    by_id = {g["id"]: i for i, g in enumerate(games)}

    added = 0
    for gid, title, platform in BATCH:
        entry = {
            "id": gid,
            "title": title,
            "platform": platform,
            "tags": ["pokémon"],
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
            # keep score/review if already filled later
            if "score" in old:
                entry["score"] = old["score"]
            if old.get("review"):
                entry["review"] = old["review"]
            if old.get("description"):
                entry["description"] = old["description"]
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
        body = r.read().decode("utf-8")
    print(body)
    print(f"total_games={len(games)} newly_added={added}")


if __name__ == "__main__":
    main()
