from PIL import Image
from pathlib import Path

src = Path(
    r"LOCAL_PATH"
    r"\Captura_de_pantalla_2026-11-24_000708-0ab069fd-1b65-4506-89e0-fbbd9782699d.jpg"
)
im = Image.open(src).convert("RGB")
w, h = im.size
cols, rows = 8, 3
cw, rh = w / cols, h / rows
pad = 2

games = [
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

out_dir = Path(r"D:\PROYECTOS DEV\CURSOR\NOCTECA\public\demo\covers")
out_dir.mkdir(parents=True, exist_ok=True)
preview = out_dir / "_batch1_preview"
preview.mkdir(parents=True, exist_ok=True)

for i, (gid, title, plat) in enumerate(games):
    r, c = divmod(i, cols)
    left = int(c * cw) + pad
    top = int(r * rh) + pad
    right = int((c + 1) * cw) - pad
    bottom = int((r + 1) * rh) - pad
    crop = im.crop((left, top, right, bottom))
    crop = crop.resize((crop.width * 3, crop.height * 3), Image.Resampling.LANCZOS)
    path = out_dir / f"{gid}.jpg"
    crop.save(path, "JPEG", quality=92, optimize=True)
    crop.save(preview / f"{i + 1:02d}-{gid}.jpg", "JPEG", quality=85)
    print(f"{i + 1:02d} {gid:28s} {plat:12s} {title}")

print("done", len(games))
