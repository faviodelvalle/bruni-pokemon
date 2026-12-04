#!/usr/bin/env python3
"""Genera el banco de preguntas de IQ Bruno Pokémon a partir de datos verificables.

Fuentes:
  - PokéAPI, dataset CSV oficial del repositorio PokeAPI/pokeapi (commit indicado en POKEAPI_COMMIT).
  - TCGdex, repositorio tcgdex/cards-database (commit indicado en TCGDEX_COMMIT), fichas de colecciones en inglés.

Cada respuesta correcta sale directamente del dato; los distractores se comprueban contra el mismo
dataset para garantizar que no sean también correctos. Uso:
  python3 generar_banco.py <carpeta_csv> <carpeta_tcg> <salida.json>
"""
import csv, json, random, sys, re, os, urllib.parse

CSV, TCG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
POKEAPI_COMMIT = "a0bad27a1c9d97667a3e7f863f55a6a557b1d6cb"
TCGDEX_COMMIT = "f4c5c759a18d154fba6de71d96c49a56eac73602"
FECHA = "2026-12-02"
ES = "7"; EN = "9"
rnd = random.Random(20261202)

def rows(name):
    with open(os.path.join(CSV, name + ".csv"), encoding="utf-8") as f:
        return list(csv.DictReader(f))

species = {int(r["id"]): r for r in rows("pokemon_species")}
sp_name = {int(r["pokemon_species_id"]): r["name"] for r in rows("pokemon_species_names") if r["local_language_id"] == ES}
sp_genus = {int(r["pokemon_species_id"]): r["genus"] for r in rows("pokemon_species_names") if r["local_language_id"] == ES}
pkm = {int(r["species_id"]): r for r in rows("pokemon") if r["is_default"] == "1"}
pid_by_species = {s: int(p["id"]) for s, p in pkm.items()}
ptypes = {}
for r in rows("pokemon_types"):
    ptypes.setdefault(int(r["pokemon_id"]), []).append((int(r["slot"]), int(r["type_id"])))
def types_of(sid):
    return [t for _, t in sorted(ptypes[pid_by_species[sid]])]
type_es = {int(r["type_id"]): r["name"] for r in rows("type_names") if r["local_language_id"] == ES}
BASE_TYPES = list(range(1, 19))
eff = {(int(r["damage_type_id"]), int(r["target_type_id"])): int(r["damage_factor"]) for r in rows("type_efficacy")}
gens = {int(r["id"]): r for r in rows("generations")}
gen_es = {int(r["generation_id"]): r["name"] for r in rows("generation_names") if r["local_language_id"] == ES}
region_en = {int(r["region_id"]): r["name"] for r in rows("region_names") if r["local_language_id"] == EN}
children = {}
for sid, r in species.items():
    if r["evolves_from_species_id"]:
        children.setdefault(int(r["evolves_from_species_id"]), []).append(sid)
def chain(sid):
    return int(species[sid]["evolution_chain_id"])

SRC_CSV = "https://github.com/PokeAPI/pokeapi/blob/" + POKEAPI_COMMIT + "/data/v2/csv/{}.csv"
def src_species(sid, archivos):
    return {"nombre": "PokéAPI",
            "url": f"https://pokeapi.co/api/v2/pokemon-species/{sid}/",
            "dataset": [SRC_CSV.format(a) for a in archivos],
            "licencia": "PokéAPI: código BSD-3; datos de uso libre con atribución (ver pokeapi.co/docs)"}
def src_type(tid):
    return {"nombre": "PokéAPI", "url": f"https://pokeapi.co/api/v2/type/{tid}/",
            "dataset": [SRC_CSV.format("type_efficacy"), SRC_CSV.format("type_names")],
            "licencia": "PokéAPI: código BSD-3; datos de uso libre con atribución (ver pokeapi.co/docs)"}
def src_gen(g):
    return {"nombre": "PokéAPI", "url": f"https://pokeapi.co/api/v2/generation/{g}/",
            "dataset": [SRC_CSV.format("generations"), SRC_CSV.format("region_names")],
            "licencia": "PokéAPI: código BSD-3; datos de uso libre con atribución (ver pokeapi.co/docs)"}

Q = []
TAGS = []
USED = set()
def kanto(*sids):
    USED.update(sids)
    TAGS[:] = ["kanto"] if all(x <= 151 for x in sids) else []
def add(cat, sub, dif, tipo, enun, correcta, distract, expl, fuente, edad="6-12", tags=None):
    tags = list(tags or TAGS)
    assert correcta not in distract, (enun, correcta, distract)
    assert len(set(distract)) == len(distract)
    if tipo == "vf":
        opciones = ["Verdadero", "Falso"]
    else:
        assert len(distract) == 3, enun
        opciones = distract + [correcta]
        rnd.shuffle(opciones)
    Q.append({
        "id": f"IQB-{len(Q)+1:04d}", "categoria": cat, "subcategoria": sub, "dificultad": dif,
        "edad": edad, "idioma": "es", "tipo": tipo, "enunciado": enun, "opciones": opciones,
        "correcta": opciones.index(correcta), "explicacion": expl, "imagen": None,
        "fuente": fuente, "fechaVerificacion": FECHA,
        "estado": "verificada-con-fuente", "revisionHumana": "pendiente",
        "etiquetas": tags, "version": 1, "historial": [{"fecha": FECHA, "cambio": "Creación a partir del dato de la fuente"}]})

N = lambda s: sp_name[s]

# ---------- 1. Conocé los Pokémon: número de Pokédex Nacional ----------
dex_set = [(25, "facil"), (1, "facil"), (4, "facil"), (7, "facil"), (150, "intermedio"), (151, "intermedio"),
           (133, "intermedio"), (39, "intermedio"), (143, "avanzado"), (94, "avanzado")]
for sid, dif in dex_set:
    kanto(sid)
    pool = [n for n in range(1, 152) if n != sid and abs(n - sid) > 2]
    d = rnd.sample(pool, 3)
    add("Conocé los Pokémon", "Pokédex Nacional", dif, "multiple",
        f"¿Qué número tiene {N(sid)} en la Pokédex Nacional?", str(sid), [str(x) for x in d],
        f"{N(sid)} tiene el número {sid} en la Pokédex Nacional.", src_species(sid, ["pokemon_species"]))

# Categoría (genus)
for sid, dif in [(25, "facil"), (133, "intermedio"), (143, "intermedio"), (6, "intermedio"), (54, "avanzado")]:
    kanto(sid)
    others = [s for s in [1, 4, 7, 25, 39, 52, 54, 6, 133, 143, 129, 94, 150] if s != sid and sp_genus[s] != sp_genus[sid]]
    d = [sp_genus[s] for s in rnd.sample(others, 3)]
    add("Conocé los Pokémon", "Clasificación", dif, "multiple",
        f"¿Cómo se clasifica a {N(sid)}?", sp_genus[sid], d,
        f"A {N(sid)} se lo conoce como «{sp_genus[sid]}».", src_species(sid, ["pokemon_species_names"]))

# ---------- 2. Tipos y habilidades ----------
type_qs = [(25, "facil"), (4, "facil"), (7, "facil"), (1, "facil"), (133, "facil"), (92, "intermedio"),
           (74, "intermedio"), (131, "intermedio"), (147, "intermedio"), (123, "avanzado"), (81, "avanzado"),
           (35, "avanzado")]
for sid, dif in type_qs:
    kanto(sid)
    ts = types_of(sid)
    correct = type_es[ts[0]]
    d = [type_es[t] for t in rnd.sample([t for t in BASE_TYPES if t not in ts], 3)]
    if len(ts) == 1:
        enun = f"¿De qué tipo es {N(sid)}?"; expl = f"{N(sid)} es de tipo {correct}."
    else:
        enun = f"¿Cuál de estos es uno de los tipos de {N(sid)}?"
        expl = f"{N(sid)} es de tipo {type_es[ts[0]]} y {type_es[ts[1]]}."
    add("Tipos y habilidades", "Tipo del Pokémon", dif, "multiple", enun, correct, d, expl,
        src_species(sid, ["pokemon_types", "type_names"]))

# Eficacia: un único tipo súper eficaz entre las opciones (ataque de un solo tipo contra defensor de un solo tipo)
for target, dif in [(10, "facil"), (11, "facil"), (12, "facil"), (13, "intermedio"), (5, "intermedio"),
                    (16, "avanzado"), (8, "avanzado"), (9, "avanzado")]:
    TAGS[:] = []
    strong = [a for a in BASE_TYPES if eff[(a, target)] == 200]
    weak = [a for a in BASE_TYPES if eff[(a, target)] <= 100]
    c = rnd.choice(strong); d = rnd.sample(weak, 3)
    add("Tipos y habilidades", "Fortalezas y debilidades", dif, "multiple",
        f"¿Qué tipo de ataque es súper eficaz contra un Pokémon de tipo {type_es[target]}?",
        type_es[c], [type_es[x] for x in d],
        f"Los ataques de tipo {type_es[c]} hacen el doble de daño a los Pokémon de tipo {type_es[target]}. "
        f"Contra ese tipo también son súper eficaces: {', '.join(type_es[s] for s in strong)}.",
        src_type(target))

# ---------- 3. Evoluciones ----------
evo_into = [(1, "facil"), (4, "facil"), (7, "facil"), (172, "facil"), (10, "intermedio"), (129, "intermedio"),
            (92, "intermedio"), (147, "intermedio"), (16, "intermedio"), (63, "avanzado"), (60, "avanzado")]
famous = list(range(1, 152))
for sid, dif in evo_into:
    kanto(sid)
    ch = children[sid]; assert len(ch) == 1, sid
    c = ch[0]
    d = rnd.sample([s for s in famous if chain(s) != chain(sid)], 3)
    add("Evoluciones", "¿En qué evoluciona?", dif, "multiple",
        f"¿En qué Pokémon evoluciona {N(sid)}?", N(c), [N(x) for x in d],
        f"{N(sid)} evoluciona en {N(c)}.", src_species(c, ["pokemon_species"]))
for sid, dif in [(26, "facil"), (6, "intermedio"), (149, "intermedio"), (65, "avanzado")]:
    kanto(sid)
    pre = int(species[sid]["evolves_from_species_id"])
    d = rnd.sample([s for s in famous if chain(s) != chain(sid)], 3)
    add("Evoluciones", "¿De quién evoluciona?", dif, "multiple",
        f"¿De qué Pokémon evoluciona {N(sid)}?", N(pre), [N(x) for x in d],
        f"{N(sid)} evoluciona a partir de {N(pre)}.", src_species(sid, ["pokemon_species"]))
# Eevee: cuántas evoluciones directas
kanto(133)
ev = sorted(children[133])
add("Evoluciones", "Evoluciones múltiples", "avanzado", "multiple",
    "¿Cuántas evoluciones distintas tiene Eevee?", str(len(ev)), [str(len(ev)-2), str(len(ev)-1), str(len(ev)+2)],
    "Eevee puede evolucionar en " + str(len(ev)) + " Pokémon distintos: " + ", ".join(N(s) for s in ev) + ".",
    src_species(133, ["pokemon_species"]))

# ---------- 4. Generaciones ----------
gen_qs = [(25, "facil"), (152, "intermedio"), (252, "intermedio"), (387, "intermedio"), (495, "avanzado"),
          (650, "avanzado"), (722, "intermedio"), (810, "avanzado"), (906, "intermedio"), (175, "avanzado")]
for sid, dif in gen_qs:
    kanto(sid)
    g = int(species[sid]["generation_id"])
    d = rnd.sample([x for x in range(1, 10) if x != g], 3)
    add("Generaciones", "Debut", dif, "multiple",
        f"¿En qué generación apareció por primera vez {N(sid)}?", gen_es[g], [gen_es[x] for x in d],
        f"{N(sid)} debutó en la {gen_es[g]}, cuya región principal es {region_en[int(gens[g]['main_region_id'])]}.",
        src_species(sid, ["pokemon_species", "generation_names"]))

# ---------- 5. Regiones ----------
for g, dif in [(1, "facil"), (2, "intermedio"), (3, "intermedio"), (4, "intermedio"), (5, "avanzado"),
               (6, "intermedio"), (7, "intermedio"), (8, "intermedio"), (9, "intermedio")]:
    TAGS[:] = ["kanto"] if g == 1 else []
    r = int(gens[g]["main_region_id"])
    others = [region_en[int(gens[x]["main_region_id"])] for x in range(1, 10) if x != g]
    d = rnd.sample(others, 3)
    add("Regiones", "Región principal", dif, "multiple",
        f"¿Cuál es la región principal de la {gen_es[g]}?", region_en[r], d,
        f"La {gen_es[g]} transcurre principalmente en la región de {region_en[r]}.", src_gen(g))

# ---------- Conocimientos generales: comparaciones de peso y altura ----------
groups = [([143, 25, 1, 39], "peso", "facil"), ([95, 4, 7, 133], "peso", "intermedio"),
          ([130, 25, 52, 16], "altura", "facil"), ([95, 143, 6, 150], "altura", "intermedio"),
          ([131, 9, 3, 6], "peso", "avanzado"), ([149, 94, 65, 68], "peso", "avanzado")]
for grp, what, dif in groups:
    kanto(*grp)
    key = "weight" if what == "peso" else "height"
    vals = {s: int(pkm[s][key]) for s in grp}
    assert sorted(vals.values())[-1] > sorted(vals.values())[-2], (grp, vals)
    top = max(grp, key=lambda s: vals[s])
    unit = lambda s: (f"{vals[s]/10:g} kg" if what == "peso" else f"{vals[s]/10:g} m").replace(".", ",")
    add("Conocimientos generales", "Comparaciones", dif, "multiple",
        f"¿Cuál de estos Pokémon es el más {'pesado' if what == 'peso' else 'alto'}?", N(top),
        [N(s) for s in grp if s != top],
        f"{N(top)} es el más {'pesado' if what == 'peso' else 'alto'}: " + ", ".join(f"{N(s)} {unit(s)}" for s in grp) + ".",
        src_species(top, ["pokemon"]))

# ---------- Verdadero o falso ----------
def vf(cat, sub, dif, enun, val, expl, fuente):
    add(cat, sub, dif, "vf", enun, "Verdadero" if val else "Falso", ["Falso" if val else "Verdadero"], expl, fuente)
for sid, t, dif in [(25, 13, "facil"), (4, 11, "facil"), (6, 3, "intermedio"), (94, 8, "intermedio"),
                    (143, 1, "facil"), (130, 16, "intermedio"), (35, 18, "avanzado"), (448, 2, "avanzado")]:
    kanto(sid)
    ts = types_of(sid); val = t in ts
    expl = f"{N(sid)} es de tipo " + " y ".join(type_es[x] for x in ts) + "."
    vf("Tipos y habilidades", "Tipo del Pokémon", dif, f"{N(sid)} es de tipo {type_es[t]}.", val, expl,
       src_species(sid, ["pokemon_types", "type_names"]))
for a, t, dif in [(11, 10, "facil"), (10, 12, "facil"), (13, 5, "intermedio"), (5, 13, "intermedio"),
                  (1, 8, "avanzado"), (18, 16, "avanzado")]:
    TAGS[:] = []
    f = eff[(a, t)]
    desc = {0: "no le hacen ningún daño", 50: "hacen la mitad de daño", 100: "hacen daño normal", 200: "hacen el doble de daño"}[f]
    vf("Tipos y habilidades", "Fortalezas y debilidades", dif,
       f"Los ataques de tipo {type_es[a]} son súper eficaces contra el tipo {type_es[t]}.", f == 200,
       f"Los ataques de tipo {type_es[a]} {desc} a los Pokémon de tipo {type_es[t]}.", src_type(t))
for sid, other, dif in [(172, 25, "facil"), (133, 136, "facil"), (129, 6, "facil"), (1, 4, "intermedio")]:
    kanto(sid)
    val = other in children.get(sid, [])
    ch = children.get(sid, [])
    vf("Evoluciones", "¿En qué evoluciona?", dif, f"{N(sid)} evoluciona en {N(other)}.", val,
       f"{N(sid)} evoluciona en " + ", ".join(N(x) for x in ch) + ".", src_species(sid, ["pokemon_species"]))
for sid, g, dif in [(25, 1, "facil"), (175, 1, "intermedio"), (906, 9, "intermedio")]:
    kanto(sid)
    real = int(species[sid]["generation_id"])
    vf("Generaciones", "Debut", dif, f"{N(sid)} apareció por primera vez en la {gen_es[g]}.", real == g,
       f"{N(sid)} debutó en la {gen_es[real]}.", src_species(sid, ["pokemon_species", "generation_names"]))
for sid, dif in [(150, "facil"), (151, "intermedio"), (25, "facil"), (249, "intermedio"), (143, "intermedio")]:
    kanto(sid)
    leg = species[sid]["is_legendary"] == "1"; myth = species[sid]["is_mythical"] == "1"
    estado = "es legendario" if leg else ("es singular (mítico), no legendario" if myth else "no es legendario ni singular")
    vf("Conocimientos generales", "Clasificaciones especiales", dif, f"{N(sid)} es un Pokémon legendario.", leg,
       f"Según PokéAPI, {N(sid)} {estado}.", src_species(sid, ["pokemon_species"]))
for g, rid, dif in [(1, 1, "facil"), (4, 3, "intermedio"), (9, 10, "intermedio")]:
    TAGS[:] = ["kanto"] if g == 1 else []
    real = int(gens[g]["main_region_id"])
    vf("Regiones", "Región principal", dif, f"La región principal de la {gen_es[g]} es {region_en[rid]}.", real == rid,
       f"La región principal de la {gen_es[g]} es {region_en[real]}.", src_gen(g))

# ---------- Cartas (TCGdex) ----------
sets = []
for fn in sorted(os.listdir(TCG)):
    TAGS[:] = []
    txt = open(os.path.join(TCG, fn), encoding="utf-8").read()
    if "releaseDate" not in txt: continue
    name = re.search(r'\ben:\s*"([^"]+)"', txt).group(1)
    date = re.search(r'releaseDate:\s*"([^"]+)"', txt).group(1)
    off = int(re.search(r'cardCount:\s*{[^}]*official:\s*(\d+)', txt, re.S).group(1))
    path = fn  # nombre local
    sets.append({"name": name, "date": date, "year": int(date[:4]), "official": off, "file": fn})
setfile = {
    "Base Set": "Base/Base Set", "Jungle": "Base/Jungle", "Fossil": "Base/Fossil", "Team Rocket": "Base/Team Rocket",
    "Base Set 2": "Base/Base Set 2", "Gym Heroes": "Gym/Gym Heroes", "Gym Challenge": "Gym/Gym Challenge",
    "Neo Genesis": "Neo/Neo Genesis", "Neo Discovery": "Neo/Neo Discovery", "Neo Destiny": "Neo/Neo Destiny",
    "Expedition Base Set": "E-Card/Expedition Base Set", "Ruby & Sapphire": "EX/Ruby & Sapphire",
    "FireRed & LeafGreen": "EX/FireRed & LeafGreen", "Diamond & Pearl": "Diamond & Pearl/Diamond & Pearl",
    "Platinum": "Platinum/Platinum", "Black & White": "Black & White/Black & White", "XY": "XY/XY",
    "Evolutions": "XY/Evolutions", "Sun & Moon": "Sun & Moon/Sun & Moon", "Sword & Shield": "Sword & Shield/Sword & Shield",
    "Celebrations": "Sword & Shield/Celebrations", "Scarlet & Violet": "Scarlet & Violet/Scarlet & Violet",
    "151": "Scarlet & Violet/151", "Paldea Evolved": "Scarlet & Violet/Paldea Evolved"}
def src_set(s):
    p = urllib.parse.quote(setfile[s["name"]])
    return {"nombre": "TCGdex (cards-database)",
            "url": f"https://github.com/tcgdex/cards-database/blob/{TCGDEX_COMMIT}/data/{p}.ts",
            "dataset": [], "licencia": "TCGdex cards-database: licencia MIT; solo se usan datos de texto, sin imágenes"}
by = {s["name"]: s for s in sets}
for nm, dif in [("Base Set", "facil"), ("Jungle", "intermedio"), ("Neo Genesis", "intermedio"),
                ("Ruby & Sapphire", "avanzado"), ("Diamond & Pearl", "avanzado"), ("Black & White", "intermedio"),
                ("XY", "intermedio"), ("Sun & Moon", "intermedio"), ("Sword & Shield", "intermedio"),
                ("Scarlet & Violet", "facil"), ("151", "intermedio"), ("Celebrations", "avanzado")]:
    TAGS[:] = []
    s = by[nm]; y = s["year"]
    d = rnd.sample([x for x in range(y - 4, y + 5) if x != y], 3)
    add("Años de lanzamiento", "Colecciones de cartas", dif, "multiple",
        f"¿En qué año se lanzó en inglés la colección de cartas «{nm}»?", str(y), [str(x) for x in d],
        f"Según TCGdex, «{nm}» salió en inglés el {s['date']}. Ojo: en Japón y otras regiones las fechas pueden ser distintas.",
        src_set(s))
for nm, dif in [("Base Set", "intermedio"), ("Jungle", "avanzado"), ("Fossil", "avanzado"), ("151", "intermedio")]:
    TAGS[:] = []
    s = by[nm]; o = s["official"]
    d = rnd.sample([o - 20, o - 10, o + 10, o + 20, o + 5], 3)
    add("Colecciones de cartas", "Cantidad de cartas", dif, "multiple",
        f"¿Cuántas cartas numeradas oficiales tiene la colección en inglés «{nm}»?", str(o), [str(x) for x in d],
        f"La colección «{nm}» tiene {o} cartas en su numeración oficial (sin contar cartas secretas), según TCGdex.",
        src_set(s))
# Orden cronológico (multiple): ¿cuál salió primero?
for grp, dif in [(["Base Set", "Neo Genesis", "XY", "Sword & Shield"], "facil"),
                 (["Jungle", "Fossil", "Team Rocket", "Gym Heroes"], "avanzado"),
                 (["Platinum", "Black & White", "Diamond & Pearl", "Sun & Moon"], "intermedio")]:
    TAGS[:] = []
    first = min(grp, key=lambda n: by[n]["date"])
    add("Expansiones", "Orden cronológico", dif, "multiple",
        "¿Cuál de estas colecciones de cartas salió primero en inglés?", first, [n for n in grp if n != first],
        "Orden de salida en inglés según TCGdex: " + ", ".join(f"{n} ({by[n]['date']})" for n in sorted(grp, key=lambda n: by[n]['date'])) + ".",
        src_set(by[first]))
TAGS[:] = []
vf("Colecciones de cartas", "Historia", "facil", "La colección «Base Set» salió en inglés en 1999.", by["Base Set"]["year"] == 1999,
   f"«Base Set» salió en inglés el {by['Base Set']['date']}, según TCGdex.", src_set(by["Base Set"]))
vf("Colecciones de cartas", "Historia", "intermedio", "La colección «Scarlet & Violet» salió en inglés antes que «Sword & Shield».",
   by["Scarlet & Violet"]["date"] < by["Sword & Shield"]["date"],
   f"«Sword & Shield» salió el {by['Sword & Shield']['date']} y «Scarlet & Violet» el {by['Scarlet & Violet']['date']}.",
   src_set(by["Scarlet & Violet"]))

# Duplicados
seen = set()
for q in Q:
    TAGS[:] = []
    k = (q["enunciado"].lower(), tuple(sorted(q["opciones"])))
    assert k not in seen, k; seen.add(k)

meta = {"version": "1.0.0", "generado": FECHA, "total": len(Q),
        "fuentes": [{"nombre": "PokéAPI (dataset CSV)", "commit": POKEAPI_COMMIT,
                     "url": f"https://github.com/PokeAPI/pokeapi/tree/{POKEAPI_COMMIT}/data/v2/csv"},
                    {"nombre": "TCGdex cards-database", "commit": TCGDEX_COMMIT,
                     "url": f"https://github.com/tcgdex/cards-database/tree/{TCGDEX_COMMIT}/data"}],
        "nota": "Respuestas correctas extraídas automáticamente del dato de la fuente; distractores comprobados contra el mismo dataset. Revisión humana pendiente."}
enc = []
for sid in sorted(set(range(1, 152)) | USED):
    r = species[sid]; g = int(r["generation_id"])
    enc.append({"n": sid, "nombre": N(sid), "clase": sp_genus.get(sid, ""), "tipos": [type_es[t] for t in types_of(sid)],
                "gen": g, "genNombre": gen_es[g], "region": region_en[int(gens[g]["main_region_id"])],
                "altura": int(pkm[sid]["height"]) / 10, "peso": int(pkm[sid]["weight"]) / 10,
                "de": N(int(r["evolves_from_species_id"])) if r["evolves_from_species_id"] else None,
                "a": [N(c) for c in sorted(children.get(sid, []))],
                "legendario": r["is_legendary"] == "1", "singular": r["is_mythical"] == "1",
                "url": f"https://pokeapi.co/api/v2/pokemon-species/{sid}/"})
cols = [{"nombre": s["name"], "fecha": s["date"], "cartas": s["official"], "url": src_set(s)["url"]}
        for s in sorted(sets, key=lambda s: s["date"])]
json.dump({"meta": meta, "preguntas": Q, "enciclopedia": enc, "colecciones": cols}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
from collections import Counter
print(len(Q), Counter(q["categoria"] for q in Q), Counter(q["tipo"] for q in Q), Counter(q["dificultad"] for q in Q))
