#!/usr/bin/env python3
"""Genera la base de datos de BRUNI Pokémon (Fase 1) desde fuentes abiertas.
Uso: python3 generar_datos.py <dir_descargas> <dir_salida>
  <dir_descargas>/csv/*.csv          PokéAPI dataset (commit POKEAPI_COMMIT)
  <dir_descargas>/sets-en.json       PokemonTCG/pokemon-tcg-data sets/en.json
  <dir_descargas>/cards/<id>.json    PokemonTCG/pokemon-tcg-data cards/en/<id>.json
  <dir_descargas>/tcgdex/*.ts        TCGdex cards-database, fichas de set (segunda fuente)
Sin datos inventados: todo campo sale de una fuente o se marca como pendiente."""
import csv, json, sys, os, re, hashlib, collections, datetime

POKEAPI_COMMIT = "a0bad27a1c9d97667a3e7f863f55a6a557b1d6cb"
HOY = "2026-12-03"
D, OUT = sys.argv[1], sys.argv[2]
os.makedirs(os.path.join(OUT, "cartas"), exist_ok=True)

def rows(n): return list(csv.DictReader(open(os.path.join(D, "csv", n + ".csv"), encoding="utf-8")))
def sha(p): return hashlib.sha256(open(p, "rb").read()).hexdigest()[:16]
ES = "7"

# ---------- Especies ----------
species = rows("pokemon_species")
nombres = {r["pokemon_species_id"]: r["name"] for r in rows("pokemon_species_names") if r["local_language_id"] == ES}
nombres_en = {r["pokemon_species_id"]: r["name"] for r in rows("pokemon_species_names") if r["local_language_id"] == "9"}
categoria = {r["pokemon_species_id"]: r["genus"] for r in rows("pokemon_species_names") if r["local_language_id"] == ES}
pokemon = rows("pokemon")
ptypes = collections.defaultdict(list)
for r in rows("pokemon_types"): ptypes[r["pokemon_id"]].append((int(r["slot"]), int(r["type_id"])))
abil_es = {r["ability_id"]: r["name"] for r in rows("ability_names") if r["local_language_id"] == ES}
pabil = collections.defaultdict(list)
for r in rows("pokemon_abilities"): pabil[r["pokemon_id"]].append((int(r["slot"]), r["ability_id"], r["is_hidden"] == "1"))
flavor = {}
for r in rows("pokemon_species_flavor_text"):
    if r["language_id"] != ES: continue
    v = int(r["version_id"])
    if r["species_id"] not in flavor or v > flavor[r["species_id"]][0]:
        flavor[r["species_id"]] = (v, re.sub(r"\s+", " ", r["flavor_text"]).strip())
forms = rows("pokemon_forms")
form_by_pokemon = collections.defaultdict(list)
for f in forms: form_by_pokemon[f["pokemon_id"]].append(f)
fname_es = {r["pokemon_form_id"]: (r["form_name"], r["pokemon_name"]) for r in rows("pokemon_form_names") if r["local_language_id"] == ES}

def tipos(pid): return [t for _, t in sorted(ptypes[pid])]
default, alternas = {}, collections.defaultdict(list)
for p in pokemon:
    if p["is_default"] == "1": default[p["species_id"]] = p
    else: alternas[p["species_id"]].append(p)

esp = []
for s in species:
    sid = s["id"]; p = default[sid]
    habs = [[abil_es.get(a, a), 1 if h else 0] for _, a, h in sorted(pabil[p["id"]])]
    formas = []
    for a in alternas[sid]:
        f = form_by_pokemon.get(a["id"], [{}])[0]
        fn = fname_es.get(f.get("id"), ("", ""))
        formas.append({"id": int(a["id"]), "clave": a["identifier"], "nombre": fn[1] or fn[0] or a["identifier"], "tipos": tipos(a["id"])})
    esp.append({
        "n": int(sid), "nombre": nombres.get(sid) or nombres_en.get(sid), "en": nombres_en.get(sid),
        "cat": categoria.get(sid, ""), "gen": int(s["generation_id"]), "tipos": tipos(p["id"]),
        "alt": int(p["height"]), "peso": int(p["weight"]), "hab": habs,
        "de": int(s["evolves_from_species_id"]) if s["evolves_from_species_id"] else None,
        "cadena": int(s["evolution_chain_id"]), "leg": s["is_legendary"] == "1", "sing": s["is_mythical"] == "1",
        "bebe": s["is_baby"] == "1", "desc": flavor.get(sid, (0, ""))[1], "formas": formas})

tnames = {r["type_id"]: r["name"] for r in rows("type_names") if r["local_language_id"] == ES}
tipos_juego = [{"id": i, "nombre": tnames[str(i)]} for i in range(1, 19)]
efic = [[100] * 19 for _ in range(19)]
for r in rows("type_efficacy"):
    a, b = int(r["damage_type_id"]), int(r["target_type_id"])
    if a <= 18 and b <= 18: efic[a][b] = int(r["damage_factor"])
REG = {1: "Kanto", 2: "Johto", 3: "Hoenn", 4: "Sinnoh", 5: "Teselia", 6: "Kalos", 7: "Alola", 8: "Galar", 9: "Paldea"}
gens = []
for g in range(1, 10):
    ss = [e for e in esp if e["gen"] == g]
    gens.append({"gen": g, "region": REG[g], "especies": len(ss), "desde": ss[0]["n"], "hasta": ss[-1]["n"]})

pokedex = {"version": "1.0.0", "generado": HOY, "tipos": tipos_juego, "efectividad": [row[1:] for row in efic[1:]],
           "generaciones": gens, "especies": esp,
           "fuente": {"nombre": "PokéAPI (dataset CSV)", "licencia": "BSD-3-Clause (código); datos de Pokémon © Nintendo/Game Freak/The Pokémon Company",
                      "url": f"https://github.com/PokeAPI/pokeapi/tree/{POKEAPI_COMMIT}/data/v2/csv", "commit": POKEAPI_COMMIT, "consultado": HOY}}

# ---------- Expansiones y cartas ----------
sets = json.load(open(os.path.join(D, "sets-en.json"), encoding="utf-8"))
SERIE = {"Base": ("Original", 1), "Gym": ("Original (Gym)", 2), "Neo": ("Neo", 3), "E-Card": ("e-Card", 4), "EX": ("EX", 5),
         "Diamond & Pearl": ("Diamond & Pearl", 6), "Platinum": ("Platinum", 7), "HeartGold & SoulSilver": ("HeartGold & SoulSilver", 8),
         "Black & White": ("Black & White", 9), "XY": ("XY", 10), "Sun & Moon": ("Sun & Moon", 11), "Sword & Shield": ("Sword & Shield", 12),
         "Scarlet & Violet": ("Scarlet & Violet", 13), "Mega Evolution": ("Mega Evolution", 14), "POP": ("POP Series (promocional)", 50),
         "NP": ("Nintendo Promos", 51), "Other": ("Otros productos y promociones", 52)}
SUPER = {"Pokémon": "P", "Trainer": "E", "Energy": "N"}
PRIORITARIAS = ["base1", "base2", "base3", "base5", "sv3pt5", "sv8pt5", "me1", "me2", "me2pt5"]
INFORME = {"base1": 102, "base2": 64, "base3": 62, "base4": 130, "base5": 83, "gym1": 132, "gym2": 132,
           "neo1": 111, "neo2": 75, "neo3": 66, "neo4": 113, "sv3pt5": 207}
INFORME_BASE = {"sv3pt5": 165}
# TCGdex (segunda fuente) para las prioritarias
tcgdex = {}
for fn in os.listdir(os.path.join(D, "tcgdex")):
    t = open(os.path.join(D, "tcgdex", fn), encoding="utf-8").read()
    pid = None
    m = re.search(r'official:\s*(\d+)', t); fecha = re.search(r'releaseDate:\s*"([\d-]+)"', t)
    nm = re.search(r'name:\s*{\s*en:\s*"([^"]+)"', t)
    tcgdex[nm.group(1) if nm else fn] = {"oficial": int(m.group(1)) if m else None, "fecha": fecha.group(1) if fecha else None, "archivo": fn, "sha": sha(os.path.join(D, "tcgdex", fn))}

def num_key(n):
    m = re.match(r"([A-Za-z]*)(\d+)([a-z]*)", n)
    return (m.group(1) != "", m.group(1), int(m.group(2)), m.group(3)) if m else (True, n, 0, "")

catalogo, indice = [], collections.defaultdict(list)
rarezas = collections.Counter()
for si, st in enumerate(sorted(sets, key=lambda x: (x["releaseDate"], x["id"]))):
    p = os.path.join(D, "cards", st["id"] + ".json")
    cards = json.load(open(p, encoding="utf-8"))
    cards.sort(key=lambda c: num_key(c["number"]))
    printed = st.get("printedTotal", st["total"])
    out, especies, cnt = [], set(), collections.Counter()
    variantes_total = 0
    con_precios = 0
    for c in cards:
        sup = SUPER.get(c["supertype"], "?"); cnt[sup] += 1
        dex = c.get("nationalPokedexNumbers", [])
        especies.update(dex)
        var = sorted((c.get("tcgplayer") or {}).get("prices", {}).keys())
        variantes_total += max(1, len(var))
        con_precios += 1 if var else 0
        r = c.get("rarity", ""); rarezas[r] += 1
        m = re.match(r"(\d+)", c["number"])
        secreta = bool(m) and int(m.group(1)) > printed
        cart = {"id": c["id"], "num": c["number"], "nombre": c["name"], "sup": sup, "sub": c.get("subtypes", []),
                "rar": r, "dex": dex, "tipos": c.get("types", []), "ps": c.get("hp"),
                "deb": [[w["type"], w["value"]] for w in c.get("weaknesses", [])],
                "res": [[w["type"], w["value"]] for w in c.get("resistances", [])],
                "ret": c.get("convertedRetreatCost"), "evo": c.get("evolvesFrom"),
                "ataques": [{"n": a["name"], "coste": a.get("cost", []), "d": a.get("damage", ""), "t": a.get("text", "")} for a in c.get("attacks", [])],
                "habs": [{"n": a["name"], "t": a.get("text", ""), "tipo": a.get("type", "")} for a in c.get("abilities", [])],
                "reglas": c.get("rules", []), "artista": c.get("artist", ""), "sec": secreta,
                "img": c.get("images", {}).get("small", ""), "imgG": c.get("images", {}).get("large", "")}
        out.append(cart)
        for d in dex: indice[d].append([st["id"], c["number"], c["name"], r, c["id"]])
    holo = sum(1 for c in out if "Holo" in c["rar"] or c["rar"] in ("Rare Holo",))
    serie, orden = SERIE.get(st["series"], (st["series"], 60))
    td = next((v for k, v in tcgdex.items() if k.lower() in (st["name"].lower(), "base set" if st["id"] == "base1" else "-")), None)
    verif = []
    if st["id"] in INFORME:
        verif.append({"campo": "total numeradas", "informe": INFORME[st["id"]], "fuente": len(cards), "coincide": INFORME[st["id"]] == len(cards)})
    if st["id"] in INFORME_BASE:
        verif.append({"campo": "cartas base", "informe": INFORME_BASE[st["id"]], "fuente": printed, "coincide": INFORME_BASE[st["id"]] == printed})
    if td:
        verif.append({"campo": "cartas base (TCGdex)", "informe": None, "fuente": td["oficial"], "coincide": td["oficial"] == printed})
        verif.append({"campo": "fecha (TCGdex)", "informe": None, "fuente": td["fecha"], "coincide": td["fecha"] == st["releaseDate"].replace("/", "-")})
    catalogo.append({"id": st["id"], "nombre": st["name"], "serie": serie, "serieEn": st["series"], "ordenSerie": orden,
                     "fecha": st["releaseDate"].replace("/", "-"), "codigo": st.get("ptcgoCode", ""),
                     "base": printed, "total": len(cards), "secretas": max(0, len(cards) - printed),
                     "especies": len(especies), "pokemon": cnt["P"], "entrenador": cnt["E"], "energia": cnt["N"],
                     "holo": holo or None, "variantes": variantes_total if con_precios >= 0.9 * len(cards) else None, "prioritaria": st["id"] in PRIORITARIAS,
                     "idiomas": ["Inglés (internacional)"], "logo": st.get("images", {}).get("logo", ""), "simbolo": st.get("images", {}).get("symbol", ""),
                     "verificacion": verif, "tcgdex": td,
                     "fuente": {"archivo": f"cards/en/{st['id']}.json", "sha256": sha(p)}})
    json.dump({"set": st["id"], "cartas": out}, open(os.path.join(OUT, "cartas", st["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

colecciones = {"version": "1.0.0", "generado": HOY, "expansiones": catalogo, "rarezas": dict(rarezas),
               "fuentes": [{"nombre": "Pokémon TCG Data (PokemonTCG/pokemon-tcg-data, rama master)", "url": "https://github.com/PokemonTCG/pokemon-tcg-data",
                            "consultado": HOY, "nota": "Proyecto legado: su API se apaga el 1/3/2027. Los JSON siguen disponibles. Textos de cartas en inglés."},
                           {"nombre": "TCGdex cards-database (MIT)", "url": "https://github.com/tcgdex/cards-database", "consultado": HOY,
                            "nota": "Segunda fuente para las 9 colecciones prioritarias (cartas base y fecha)."}]}
json.dump(pokedex, open(os.path.join(OUT, "pokedex.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(colecciones, open(os.path.join(OUT, "colecciones.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump({str(k): v for k, v in sorted(indice.items())}, open(os.path.join(OUT, "indice-cartas.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(esp), "especies;", len(catalogo), "expansiones;", sum(c["total"] for c in catalogo), "cartas")
