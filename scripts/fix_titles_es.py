"""Fuerza títulos en español (oficiales ES) en el lote PureRef."""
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

# Títulos oficiales / de mercado español
TITLES_ES: dict[str, str] = {
    "ratchet-1": "Ratchet & Clank",
    "ratchet-going-commando": "Ratchet & Clank 2: Totalmente a tope",
    "ratchet-up-your-arsenal": "Ratchet & Clank 3: Armados hasta los dientes",
    "ratchet-gladiator": "Ratchet: Gladiator",
    "ratchet-size-matters": "Ratchet & Clank: El tamaño importa",
    "ratchet-all-4-one": "Ratchet & Clank: Todos para uno",
    "ratchet-tools-of-destruction": "Ratchet & Clank: Las herramientas de la destrucción",
    "ratchet-quest-for-booty": "Ratchet & Clank Future: A la caza del tesoro",
    "mh-freedom-unite": "Monster Hunter Freedom Unite",
    "mh-portable-3rd": "Monster Hunter Portable 3rd",
    "mh-tri": "Monster Hunter Tri",
    "mh-generations-ultimate": "Monster Hunter Generations Ultimate",
    "mh-stories": "Monster Hunter Stories",
    "mh-rise-sunbreak": "Monster Hunter Rise: Sunbreak",
    "mh-wilds": "Monster Hunter Wilds",
    "mh-iceborne": "Monster Hunter World: Iceborne",
    "ff7-dirge-of-cerberus": "Dirge of Cerberus: Final Fantasy VII",
    "dissidia-ff": "Dissidia Final Fantasy",
}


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
    changed = 0
    for g in games:
        gid = g.get("id")
        if gid in TITLES_ES and g.get("title") != TITLES_ES[gid]:
            print(f"{gid}: {g.get('title')} -> {TITLES_ES[gid]}")
            g["title"] = TITLES_ES[gid]
            g["updatedAt"] = now
            changed += 1
        elif gid in TITLES_ES:
            print(f"{gid}: ok ({g.get('title')})")
    if changed == 0:
        print("nothing to change")
        return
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
    print("changed", changed)


if __name__ == "__main__":
    main()
