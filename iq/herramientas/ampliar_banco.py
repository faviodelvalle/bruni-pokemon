#!/usr/bin/env python3
"""Amplía el banco de IQ Bruno Pokémon con preguntas nuevas, todas sacadas de datos verificables.

Entrada:
  - iq/datos/banco-preguntas.v1.json: las 126 preguntas originales (no se tocan).
  - Carpeta con el dataset CSV de PokéAPI (mismo commit que el banco original).
  - datos/historia.json y datos/colecciones.json de BRUNI (cada dato con su fuente).
Salida: iq/datos/banco-preguntas.v2.json (las originales + las nuevas).

Reglas: la respuesta correcta sale del dato; los distractores se comprueban contra el mismo dataset
para que no puedan ser también correctos; la semilla es fija (el resultado es reproducible).
Uso: python3 iq/herramientas/ampliar_banco.py <carpeta_csv>
"""
import csv, json, os, random, sys
from collections import Counter

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSV = sys.argv[1]
POKEAPI_COMMIT = "a0bad27a1c9d97667a3e7f863f55a6a557b1d6cb"
FECHA = "2026-12-04"
ES = "7"
rnd = random.Random(20261204)

base = json.load(open(os.path.join(R, "iq/datos/banco-preguntas.v1.json"), encoding="utf-8"))
historia = json.load(open(os.path.join(R, "datos/historia.json"), encoding="utf-8"))
colecciones = json.load(open(os.path.join(R, "datos/colecciones.json"), encoding="utf-8"))

def rows(name):
    with open(os.path.join(CSV, name + ".csv"), encoding="utf-8") as f:
        return list(csv.DictReader(f))

species = {int(r["id"]): r for r in rows("pokemon_species")}
sp_name = {int(r["pokemon_species_id"]): r["name"] for r in rows("pokemon_species_names") if r["local_language_id"] == ES}
sp_genus = {int(r["pokemon_species_id"]): r["genus"] for r in rows("pokemon_species_names") if r["local_language_id"] == ES}
pkm = {int(r["species_id"]): r for r in rows("pokemon") if r["is_default"] == "1"}
pid = {s: int(p["id"]) for s, p in pkm.items()}
ptypes = {}
for r in rows("pokemon_types"):
    ptypes.setdefault(int(r["pokemon_id"]), []).append((int(r["slot"]), int(r["type_id"])))
types_of = lambda s: [t for _, t in sorted(ptypes[pid[s]])]
type_es = {int(r["type_id"]): r["name"] for r in rows("type_names") if r["local_language_id"] == ES}
TIPOS = list(range(1, 19))
eff = {(int(r["damage_type_id"]), int(r["target_type_id"])): int(r["damage_factor"]) for r in rows("type_efficacy")}
gen_es = {int(r["generation_id"]): r["name"] for r in rows("generation_names") if r["local_language_id"] == ES}
hab_es = {int(r["pokemon_habitat_id"]): r["name"] for r in rows("pokemon_habitat_names") if r["local_language_id"] == ES}
children = {}
for sid, r in species.items():
    if r["evolves_from_species_id"]:
        children.setdefault(int(r["evolves_from_species_id"]), []).append(sid)
chain = lambda s: int(species[s]["evolution_chain_id"])
N = lambda s: sp_name[s]

LIC = "PokéAPI: código BSD-3; datos de uso libre con atribución (ver pokeapi.co/docs)"
SRC_CSV = "https://github.com/PokeAPI/pokeapi/blob/" + POKEAPI_COMMIT + "/data/v2/csv/{}.csv"
def f_especie(sid, archivos):
    return {"nombre": "PokéAPI", "url": f"https://pokeapi.co/api/v2/pokemon-species/{sid}/",
            "dataset": [SRC_CSV.format(a) for a in archivos], "licencia": LIC}
def f_tipo(tid):
    return {"nombre": "PokéAPI", "url": f"https://pokeapi.co/api/v2/type/{tid}/",
            "dataset": [SRC_CSV.format("type_efficacy"), SRC_CSV.format("type_names")], "licencia": LIC}
FUENTES_H = {f["id"]: f for f in historia["fuentes"]}
def f_historia(ids):
    for i in ids:  # la primera fuente con URL pública (preferimos las de mayor nivel: 1 oficial)
        f = FUENTES_H.get(i)
        if f and f.get("url"):
            return {"nombre": f["nombre"], "url": f["url"], "dataset": [], "licencia": "Dato contrastado en la fuente citada; ver datos/historia.json"}
    raise ValueError(ids)
def ordenar_fuentes(ids):
    return sorted(ids, key=lambda i: FUENTES_H.get(i, {}).get("nivel", 9))
F_SETS = {"nombre": "Pokémon TCG Data", "url": "https://github.com/PokemonTCG/pokemon-tcg-data/blob/master/sets/en.json",
          "dataset": ["https://github.com/tcgdex/cards-database"], "licencia": "Datos de texto (MIT); sin imágenes"}

Q = []
EXISTENTES = {(q["enunciado"].lower(), tuple(sorted(q["opciones"]))) for q in base["preguntas"]}
EXIST_ENUN = {q["enunciado"].lower() for q in base["preguntas"]}

def add(cat, sub, dif, tipo, enun, correcta, distract, expl, fuente, tags=None, estado="verificada-con-fuente", imagen=None):
    assert correcta not in distract, (enun, correcta, distract)
    assert len(set(distract)) == len(distract), (enun, distract)
    clave_enun = enun.lower() + ("|" + str(imagen["especie"]) if imagen else "")
    if clave_enun in EXIST_ENUN:
        return  # ya está en el banco original
    if tipo == "vf":
        opciones = ["Verdadero", "Falso"]
    else:
        assert len(distract) == 3, enun
        opciones = distract + [correcta]
        rnd.shuffle(opciones)
        if correcta not in expl:  # la explicación siempre nombra la respuesta correcta
            expl = f"La respuesta es «{correcta}». " + expl
    EXIST_ENUN.add(clave_enun)
    Q.append({"id": "IQB-%04d" % (len(base["preguntas"]) + len(Q) + 1), "categoria": cat, "subcategoria": sub,
              "dificultad": dif, "edad": "6-12", "idioma": "es", "tipo": tipo, "enunciado": enun, "opciones": opciones,
              "correcta": opciones.index(correcta), "explicacion": expl, "imagen": imagen, "fuente": fuente,
              "fechaVerificacion": FECHA, "estado": estado, "revisionHumana": "pendiente", "etiquetas": tags or [],
              "version": 1, "historial": [{"fecha": FECHA, "cambio": "Creación a partir del dato de la fuente (tanda 1 de mejora continua)"}]})
def vf(cat, sub, dif, enun, val, expl, fuente, tags=None, estado="verificada-con-fuente"):
    add(cat, sub, dif, "vf", enun, "Verdadero" if val else "Falso", ["Falso" if val else "Verdadero"], expl, fuente, tags, estado)
kt = lambda *s: ["kanto"] if all(x <= 151 for x in s) else []

# Pokémon iniciales de las 9 generaciones (planta, fuego, agua) y otros muy conocidos por los chicos.
INICIALES = [(1, 4, 7), (152, 155, 158), (252, 255, 258), (387, 390, 393), (495, 498, 501),
             (650, 653, 656), (722, 725, 728), (810, 813, 816), (906, 909, 912)]
FAMOSOS = sorted(set(range(1, 152)) | {s for g in INICIALES for s in g} |
                 {172, 175, 196, 197, 448, 445, 658, 700, 778, 887, 249, 250, 382, 383, 384, 483, 484, 487, 643, 644,
                  716, 717, 791, 792, 888, 889, 1007, 1008, 245, 243, 244, 151, 251, 385, 386, 470, 471, 133})
GEN_ORD = ["Primera", "Segunda", "Tercera", "Cuarta", "Quinta", "Sexta", "Séptima", "Octava", "Novena"]

# ---------- Tipos de los iniciales de todas las generaciones ----------
for g, trio in enumerate(INICIALES, 1):
    for sid in trio:
        ts = types_of(sid)
        dif = "facil" if g <= 4 else "intermedio"
        d = [type_es[t] for t in rnd.sample([t for t in TIPOS if t not in ts], 3)]
        if len(ts) == 1:
            enun, expl = f"¿De qué tipo es {N(sid)}?", f"{N(sid)} es de tipo {type_es[ts[0]]}. Es uno de los Pokémon iniciales de la {gen_es[g]}."
        else:
            enun = f"¿Cuál de estos es uno de los tipos de {N(sid)}?"
            expl = f"{N(sid)} es de tipo {type_es[ts[0]]} y {type_es[ts[1]]}. Es uno de los Pokémon iniciales de la {gen_es[g]}."
        add("Tipos y habilidades", "Pokémon iniciales", dif, "multiple", enun, type_es[ts[0]], d, expl,
            f_especie(sid, ["pokemon_types", "type_names"]), kt(sid) + ["iniciales"])

# ---------- ¿Cuál de estos Pokémon es de tipo X? ----------
for t, dif in [(10, "facil"), (11, "facil"), (12, "facil"), (13, "facil"), (8, "intermedio"), (15, "intermedio"),
               (14, "intermedio"), (16, "avanzado"), (7, "intermedio"), (6, "intermedio"), (5, "intermedio"), (2, "intermedio")]:
    con = [s for s in range(1, 152) if t in types_of(s)]
    sin = [s for s in range(1, 152) if t not in types_of(s)]
    c = rnd.choice(con); d = rnd.sample(sin, 3)
    add("Tipos y habilidades", "Buscá el tipo", dif, "multiple", f"¿Cuál de estos Pokémon es de tipo {type_es[t]}?",
        N(c), [N(x) for x in d],
        f"{N(c)} es de tipo " + " y ".join(type_es[x] for x in types_of(c)) + ". " +
        "Los otros: " + "; ".join(f"{N(x)} es " + " y ".join(type_es[y] for y in types_of(x)) for x in d) + ".",
        f_especie(c, ["pokemon_types", "type_names"]), ["kanto"])

# ---------- Inmunidades: ataques que no hacen ningún daño ----------
for a in [1, 2, 4, 5, 8, 13, 14, 16]:
    inm = [t for t in TIPOS if eff[(a, t)] == 0]
    assert len(inm) == 1, (a, inm)
    c = inm[0]
    d = rnd.sample([t for t in TIPOS if eff[(a, t)] > 0 and t != a], 3)
    add("Tipos y habilidades", "Inmunidades", "avanzado" if a in (4, 14, 16) else "intermedio", "multiple",
        f"Los ataques de tipo {type_es[a]} no le hacen ningún daño a un tipo. ¿Cuál es?", type_es[c], [type_es[x] for x in d],
        f"Los Pokémon de tipo {type_es[c]} no reciben daño de los ataques de tipo {type_es[a]}: son inmunes.", f_tipo(c))
for a, t, dif in [(13, 5, "facil"), (1, 8, "intermedio"), (5, 3, "intermedio"), (16, 18, "avanzado"), (10, 11, "facil"), (11, 10, "facil")]:
    f = eff[(a, t)]
    desc = {0: "no le hacen ningún daño", 50: "hacen la mitad de daño", 100: "hacen daño normal", 200: "hacen el doble de daño"}[f]
    vf("Tipos y habilidades", "Inmunidades", dif, f"Los ataques de tipo {type_es[a]} no le hacen ningún daño a los Pokémon de tipo {type_es[t]}.",
       f == 0, f"Los ataques de tipo {type_es[a]} {desc} a los Pokémon de tipo {type_es[t]}.", f_tipo(t))

# ---------- Fortalezas: más tipos ----------
for target, dif in [(1, "intermedio"), (2, "intermedio"), (3, "intermedio"), (4, "intermedio"), (6, "intermedio"),
                    (7, "intermedio"), (14, "avanzado"), (15, "intermedio"), (17, "avanzado"), (18, "avanzado")]:
    strong = [a for a in TIPOS if eff[(a, target)] == 200]
    weak = [a for a in TIPOS if eff[(a, target)] <= 100]
    c = rnd.choice(strong); d = rnd.sample(weak, 3)
    add("Tipos y habilidades", "Fortalezas y debilidades", dif, "multiple",
        f"¿Qué tipo de ataque es súper eficaz contra un Pokémon de tipo {type_es[target]}?", type_es[c], [type_es[x] for x in d],
        f"Los ataques de tipo {type_es[c]} hacen el doble de daño a los Pokémon de tipo {type_es[target]}. " +
        ("Es el único tipo súper eficaz contra él." if len(strong) == 1 else "Todos los tipos súper eficaces contra él: " + ", ".join(type_es[s] for s in strong) + "."), f_tipo(target))

# ---------- Evoluciones de los iniciales de las generaciones II a IX ----------
for g, trio in enumerate(INICIALES, 1):
    if g == 1:
        continue
    for sid in trio:
        ch = children[sid]; assert len(ch) == 1
        c = ch[0]
        d = rnd.sample([s for s in FAMOSOS if chain(s) != chain(sid)], 3)
        add("Evoluciones", "Pokémon iniciales", "facil" if g <= 4 else "intermedio", "multiple",
            f"¿En qué Pokémon evoluciona {N(sid)}?", N(c), [N(x) for x in d],
            f"{N(sid)} evoluciona en {N(c)}" + (f", y después en {N(children[c][0])}." if c in children and len(children[c]) == 1 else "."),
            f_especie(c, ["pokemon_species"]), ["iniciales"])
# Más evoluciones de Kanto
for sid, dif in [(19, "facil"), (41, "facil"), (43, "intermedio"), (50, "facil"), (52, "facil"), (54, "facil"),
                 (56, "intermedio"), (58, "facil"), (66, "intermedio"), (74, "intermedio"), (77, "facil"),
                 (81, "intermedio"), (92, "facil"), (104, "intermedio"), (116, "intermedio"), (138, "avanzado"), (140, "avanzado")]:
    ch = children.get(sid, [])
    if len(ch) != 1:
        continue
    c = ch[0]
    d = rnd.sample([s for s in range(1, 152) if chain(s) != chain(sid)], 3)
    add("Evoluciones", "¿En qué evoluciona?", dif, "multiple", f"¿En qué Pokémon evoluciona {N(sid)}?", N(c), [N(x) for x in d],
        f"{N(sid)} evoluciona en {N(c)}.", f_especie(c, ["pokemon_species"]), ["kanto"])
# Bebés (Pokémon que aparecieron después como etapa anterior)
for sid, dif in [(172, "facil"), (173, "intermedio"), (174, "intermedio"), (236, "avanzado"), (238, "avanzado"), (239, "avanzado"), (240, "avanzado")]:
    assert species[sid]["is_baby"] == "1"
    hijo = children[sid]
    vf("Evoluciones", "Pokémon bebé", dif, f"{N(sid)} es un Pokémon bebé que evoluciona en {N(hijo[0])}.", True,
       f"Sí. {N(sid)} es un Pokémon bebé: apareció en la {gen_es[int(species[sid]['generation_id'])]} y evoluciona en " +
       " o ".join(N(h) for h in hijo) + ".", f_especie(sid, ["pokemon_species"]))

# ---------- Generaciones: debut de iniciales y legendarios ----------
for sid, dif in [(152, "facil"), (255, "intermedio"), (393, "intermedio"), (501, "intermedio"), (658, "intermedio"),
                 (722, "facil"), (813, "intermedio"), (909, "facil"), (249, "intermedio"), (384, "avanzado"),
                 (448, "intermedio"), (700, "avanzado"), (778, "intermedio"), (888, "avanzado"), (1007, "avanzado"),
                 (196, "avanzado"), (470, "avanzado")]:
    g = int(species[sid]["generation_id"])
    d = rnd.sample([x for x in range(1, 10) if x != g], 3)
    add("Generaciones", "Debut", dif, "multiple", f"¿En qué generación apareció por primera vez {N(sid)}?", gen_es[g],
        [gen_es[x] for x in d], f"{N(sid)} debutó en la {gen_es[g]}.", f_especie(sid, ["pokemon_species", "generation_names"]))
# Cantidad de especies nuevas por generación (contadas en el dataset)
cnt = Counter(int(r["generation_id"]) for r in species.values())
assert sum(cnt.values()) == 1025 and N(1025) == "Pecharunt" and N(1) == "Bulbasaur" and N(151) == "Mew"
add("Generaciones", "Números", "facil", "multiple", "¿Cuántos Pokémon había en la Primera generación?", str(cnt[1]),
    ["100", "251", "200"], f"La Primera generación tiene {cnt[1]} Pokémon, del número 1 (Bulbasaur) al 151 (Mew).", f_especie(151, ["pokemon_species"]))
add("Generaciones", "Números", "intermedio", "multiple", "¿Cuántas especies de Pokémon hay en total, contando las nueve generaciones?",
    "1.025", ["151", "809", "1.200"], "Hay 1.025 especies: de Bulbasaur (n.º 1) a Pecharunt (n.º 1025).", f_especie(1025, ["pokemon_species"]))
big = max(cnt, key=cnt.get)
add("Generaciones", "Números", "avanzado", "multiple", "¿Qué generación presentó más Pokémon nuevos?", gen_es[big],
    [gen_es[x] for x in rnd.sample([g for g in cnt if g != big], 3)],
    f"La {gen_es[big]} fue la que más Pokémon nuevos presentó. Pokémon nuevos por generación: " + ", ".join(f"{GEN_ORD[g-1]} {cnt[g]}" for g in sorted(cnt)) + ".", f_especie(494, ["pokemon_species"]))

# ---------- Datos curiosos: legendarios y singulares ----------
for sid, dif in [(144, "facil"), (145, "facil"), (146, "facil"), (243, "intermedio"), (382, "intermedio"), (483, "intermedio"),
                 (643, "avanzado"), (716, "avanzado"), (791, "avanzado"), (888, "avanzado")]:
    assert species[sid]["is_legendary"] == "1"
    d = rnd.sample([s for s in FAMOSOS if species[s]["is_legendary"] == "0" and species[s]["is_mythical"] == "0"], 3)
    add("Datos curiosos Pokémon", "Legendarios", dif, "multiple", "¿Cuál de estos Pokémon es legendario?", N(sid), [N(x) for x in d],
        f"{N(sid)} es un Pokémon legendario de la {gen_es[int(species[sid]['generation_id'])]}. Los otros tres no son legendarios.",
        f_especie(sid, ["pokemon_species"]), kt(sid))
for sid, dif in [(151, "intermedio"), (251, "intermedio"), (385, "avanzado"), (493, "avanzado")]:
    assert species[sid]["is_mythical"] == "1"
    vf("Datos curiosos Pokémon", "Singulares", dif, f"{N(sid)} es un Pokémon singular (también llamado mítico).", True,
       f"Sí. Según la Pokédex de PokéAPI, {N(sid)} es un Pokémon singular (mítico) de la {gen_es[int(species[sid]['generation_id'])]}.",
       f_especie(sid, ["pokemon_species"]), kt(sid))
# Hábitat (Pokédex de las primeras generaciones)
HABS = {1: "En las cavernas", 2: "En el bosque", 3: "En la pradera", 4: "En la montaña", 7: "En el mar", 8: "En la ciudad"}
assert {k: hab_es[k] for k in HABS} == {1: "caverna", 2: "bosque", 3: "pradera", 4: "montaña", 7: "mar", 8: "ciudad"}
for sid, dif in [(10, "facil"), (41, "facil"), (74, "facil"), (72, "facil"), (16, "intermedio"), (88, "intermedio"),
                 (95, "intermedio"), (90, "intermedio"), (46, "intermedio"), (66, "avanzado"), (81, "avanzado"), (129, "intermedio"),
                 (122, "avanzado"), (43, "intermedio")]:
    h = int(species[sid]["habitat_id"] or 0)
    if h not in HABS:
        continue
    d = rnd.sample([v for k, v in HABS.items() if k != h], 3)
    add("Datos curiosos Pokémon", "Hábitat", dif, "multiple", f"Según la Pokédex, ¿dónde vive {N(sid)}?", HABS[h], d,
        f"{HABS[h]}: la Pokédex dice que el hábitat de {N(sid)} es «{hab_es[h]}».", f_especie(sid, ["pokemon_species", "pokemon_habitat_names"]), ["kanto"])
# Clasificación
for sid, dif in [(1, "intermedio"), (4, "intermedio"), (7, "intermedio"), (39, "facil"), (52, "facil"), (129, "facil"),
                 (150, "avanzado"), (94, "intermedio"), (132, "avanzado")]:
    others = [s for s in range(1, 152) if sp_genus[s] != sp_genus[sid]]
    d = list(dict.fromkeys(sp_genus[s] for s in rnd.sample(others, 6)))[:3]
    add("Conocé los Pokémon", "Clasificación", dif, "multiple", f"¿Cómo se clasifica a {N(sid)}?", sp_genus[sid], d,
        f"A {N(sid)} se lo conoce como «{sp_genus[sid]}».", f_especie(sid, ["pokemon_species_names"]), ["kanto"])
# Número de Pokédex de los iniciales y famosos
for sid, dif in [(152, "intermedio"), (155, "intermedio"), (158, "intermedio"), (6, "facil"), (9, "facil"), (3, "facil"),
                 (52, "intermedio"), (54, "intermedio"), (448, "avanzado"), (658, "avanzado")]:
    lo, hi = max(1, sid - 60), sid + 60
    d = rnd.sample([n for n in range(lo, hi) if abs(n - sid) > 2], 3)
    add("Conocé los Pokémon", "Pokédex Nacional", dif, "multiple", f"¿Qué número tiene {N(sid)} en la Pokédex Nacional?", str(sid),
        [str(x) for x in d], f"{N(sid)} tiene el número {sid} en la Pokédex Nacional.", f_especie(sid, ["pokemon_species"]), kt(sid))
# Pesos y alturas (comparaciones)
for grp, que, dif in [([25, 26, 172, 1], "peso", "facil"), ([6, 9, 3, 25], "peso", "intermedio"), ([150, 151, 25, 133], "altura", "facil"),
                      ([131, 130, 129, 7], "altura", "intermedio"), ([76, 74, 75, 95], "peso", "avanzado"), ([143, 149, 6, 3], "peso", "intermedio"),
                      ([384, 383, 382, 25], "altura", "avanzado"), ([54, 55, 79, 80], "peso", "intermedio")]:
    k = "weight" if que == "peso" else "height"
    vals = {s: int(pkm[s][k]) for s in grp}
    top = max(grp, key=lambda s: vals[s])
    assert sorted(vals.values())[-1] > sorted(vals.values())[-2], grp
    u = lambda s: (f"{vals[s]/10:g} kg" if que == "peso" else f"{vals[s]/10:g} m").replace(".", ",")
    add("Datos curiosos Pokémon", "Comparaciones", dif, "multiple", f"¿Cuál de estos Pokémon es el más {'pesado' if que == 'peso' else 'alto'}?",
        N(top), [N(s) for s in grp if s != top],
        f"{N(top)} es el más {'pesado' if que == 'peso' else 'alto'}: " + ", ".join(f"{N(s)} {u(s)}" for s in grp) + ".",
        f_especie(top, ["pokemon"]), kt(*grp))

# ---------- Historia Pokémon (datos/historia.json, cada dato con su fuente) ----------
H = "Historia Pokémon"
O = {o["id"]: o for o in historia["origen"]}
EST = {"Verificado oficialmente": "verificada-con-fuente", "Contrastado con fuentes secundarias": "verificada-con-fuente"}
def fo(i): return f_historia(ordenar_fuentes(O[i]["fuentes"]))
assert "Satoshi Tajiri" in O["bichos"]["nino"] and "Doctor Bicho" in O["bichos"]["nino"]
add(H, "Cómo nació Pokémon", "facil", "multiple", "¿Cómo se llama el creador de Pokémon?", "Satoshi Tajiri",
    ["Ken Sugimori", "Ash Ketchum", "Profesor Oak"], O["bichos"]["nino"], fo("bichos"))
add(H, "Cómo nació Pokémon", "facil", "multiple", "¿Qué le gustaba juntar de chico al creador de Pokémon?", "Insectos",
    ["Estampillas", "Piedras", "Monedas"], O["bichos"]["nino"], fo("bichos"))
add(H, "Cómo nació Pokémon", "intermedio", "multiple", "¿Qué apodo tenía de chico Satoshi Tajiri?", "Doctor Bicho",
    ["Capitán Rayo", "Señor Pokémon", "Maestro Game Boy"], O["bichos"]["nino"], fo("bichos"))
assert "Game Freak" in O["revista"]["nino"] and "Ken Sugimori" in O["revista"]["nino"]
add(H, "Cómo nació Pokémon", "intermedio", "multiple", "¿Cómo se llamaba la revista de videojuegos que hizo Satoshi Tajiri?", "Game Freak",
    ["Poké News", "Nintendo Kids", "Bicho Mundo"], O["revista"]["nino"], fo("revista"))
add(H, "Cómo nació Pokémon", "avanzado", "multiple", "¿Quién hacía los dibujos de la revista Game Freak?", "Ken Sugimori",
    ["Satoshi Tajiri", "Shigeru Miyamoto", "Hideo Kojima"], O["revista"]["nino"], fo("revista"))
assert "cable" in O["cable"]["nino"]
add(H, "Cómo nació Pokémon", "intermedio", "multiple", "¿Qué objeto le dio a Satoshi Tajiri la idea de intercambiar Pokémon?",
    "El cable para conectar dos Game Boy", ["Un álbum de figuritas", "Un control remoto", "Un walkie-talkie"], O["cable"]["nino"], fo("cable"))
assert "seis años" in O["esfuerzo"]["nino"]
add(H, "Cómo nació Pokémon", "avanzado", "multiple", "¿Cuánto tardaron en hacer el primer juego de Pokémon?", "Seis años",
    ["Seis meses", "Un año", "Diez años"], O["esfuerzo"]["nino"], fo("esfuerzo"))
assert "27 de febrero de 1996" in O["rojo-verde"]["nino"] and "151" in O["rojo-verde"]["nino"]
add(H, "Primeros juegos", "facil", "multiple", "¿En qué país salieron los primeros juegos de Pokémon?", "Japón",
    ["Estados Unidos", "Argentina", "España"], O["rojo-verde"]["nino"], fo("rojo-verde"))
add(H, "Primeros juegos", "facil", "multiple", "¿En qué año salieron los primeros juegos de Pokémon?", "1996",
    ["1990", "1999", "2001"], O["rojo-verde"]["nino"], fo("rojo-verde"))
add(H, "Primeros juegos", "intermedio", "multiple", "¿Cómo se llamaban los dos primeros juegos de Pokémon en Japón?", "Rojo y Verde",
    ["Oro y Plata", "Rubí y Zafiro", "Rojo y Azul"], O["rojo-verde"]["nino"] + " Fuera de Japón llegaron como Rojo y Azul.", fo("rojo-verde"))
add(H, "Primeros juegos", "facil", "multiple", "¿Para qué consola salieron los primeros juegos de Pokémon?", "Game Boy",
    ["Nintendo Switch", "PlayStation", "Wii"], O["rojo-verde"]["nino"], fo("rojo-verde"))
vf(H, "Primeros juegos", "facil", "Los primeros juegos de Pokémon tenían 151 Pokémon para atrapar.", True, O["rojo-verde"]["nino"], fo("rojo-verde"))
assert "octubre de 1996" in O["cartas"]["nino"] and "enero de 1999" in O["cartas"]["nino"]
add(H, "Cartas", "intermedio", "multiple", "¿En qué año aparecieron las primeras cartas Pokémon en Japón?", "1996",
    ["1993", "1999", "2003"], O["cartas"]["nino"], fo("cartas"))
add(H, "Cartas", "intermedio", "multiple", "¿En qué año llegaron las cartas Pokémon a Estados Unidos?", "1999",
    ["1996", "1997", "2002"], O["cartas"]["nino"], fo("cartas"))
assert "abril de 1997" in O["anime"]["nino"]
add(H, "Anime y películas", "intermedio", "multiple", "¿En qué año empezó en Japón el dibujo animado de Pokémon?", "1997",
    ["1994", "2000", "2005"], O["anime"]["nino"], fo("anime"))
hp = [h for h in historia["hitos"] if h["titulo"].startswith("Primera película (Japón)")][0]
add(H, "Anime y películas", "avanzado", "multiple", "¿Cómo se llamó la primera película de Pokémon?", "Mewtwo contraataca",
    ["Pikachu, la película", "El poder de uno", "Detective Pikachu"], "La primera película, de 1998, fue «Mewtwo contraataca», junto al corto «Las vacaciones de Pikachu».",
    f_historia(ordenar_fuentes(hp["fuentes"])))
hd = [h for h in historia["hitos"] if "Detective Pikachu" in h["titulo"]][0]
add(H, "Anime y películas", "intermedio", "multiple", "¿Cuál fue la primera película de Pokémon hecha en Hollywood?", "Detective Pikachu",
    ["Mewtwo contraataca", "Pokémon 2000", "Zoroark"], "«POKÉMON Detective Pikachu» se estrenó en mayo de 2019 y fue la primera película de Hollywood.",
    f_historia(ordenar_fuentes(hd["fuentes"])))
assert "Nintendo, Creatures y Game Freak" in O["empresa"]["nino"]
add(H, "Empresas", "intermedio", "multiple", "¿Cuál de estas empresas es una de las tres dueñas de Pokémon?", "Nintendo",
    ["Sony", "Disney", "Sega"], O["empresa"]["nino"], fo("empresa"))
add(H, "Empresas", "avanzado", "multiple", "¿Cómo se llama hoy la empresa que cuida a Pokémon?", "The Pokémon Company",
    ["Pokémon Center Co.", "Game Boy Company", "Poké Studios"], O["empresa"]["nino"], fo("empresa"))
assert "debilitado" in O["debilitado"]["nino"]
vf(H, "Cómo nació Pokémon", "facil", "En los juegos, cuando un Pokémon pierde una batalla, queda debilitado y después se recupera.", True,
   O["debilitado"]["nino"], fo("debilitado"))
assert "Pokémon GO (2016)" in O["hoy"]["nino"]
add(H, "Videojuegos", "facil", "multiple", "¿En qué año salió Pokémon GO para celulares?", "2016", ["2010", "2013", "2020"], O["hoy"]["nino"], fo("hoy"))
for g in historia["generaciones"]:
    otros = [x["juegos"].split(" (")[0] for x in historia["generaciones"] if x["gen"] != g["gen"]]
    juego = g["juegos"].split(" (")[0]
    add(H, "Videojuegos", "facil" if g["gen"] in (1, 9) else ("intermedio" if g["gen"] <= 5 else "avanzado"), "multiple",
        f"¿Con qué juegos empezó la {gen_es[g['gen']]}?", juego, rnd.sample(otros, 3),
        f"La {gen_es[g['gen']]} empezó con Pokémon {juego} ({g['anio']}).", f_historia(ordenar_fuentes(g["fuentes"])))
for g in historia["generaciones"][1:]:
    if g["gen"] in (2, 7, 9):
        y = g["anio"]
        add(H, "Videojuegos", "avanzado", "multiple", f"¿En qué año salieron Pokémon {g['juegos'].split(' (')[0]}?", str(y),
            [str(x) for x in rnd.sample([v for v in (y - 3, y - 2, y + 2, y + 3) if v <= 2026], 3)], f"Pokémon {g['juegos'].split(' (')[0]} salió en {y} y empezó la {gen_es[g['gen']]}.",
            f_historia(ordenar_fuentes(g["fuentes"])))
hw = [h for h in historia["hitos"] if "editorial" in h["titulo"]][0]
add(H, "Cartas", "avanzado", "multiple", "¿Qué empresa publicaba las primeras cartas Pokémon en inglés, hasta 2003?", "Wizards of the Coast",
    ["Hasbro", "Mattel", "Konami"], hw["texto"], f_historia(ordenar_fuentes(hw["fuentes"])), estado="verificada-con-fuente")
hh = [h for h in historia["hitos"] if "tipo Hada" in h["titulo"]][0]
vf(H, "Cartas", "avanzado", "En las cartas nuevas de hoy ya no se usa el tipo de Energía Hada.", True,
   "En las cartas llegó en 2013 y dejó de usarse en cartas nuevas desde Espada y Escudo (2020). En los videojuegos el tipo Hada sigue existiendo.",
   f_historia(ordenar_fuentes(hh["fuentes"])))

# ---------- Cartas: colecciones (datos/colecciones.json) ----------
EXP = {e["id"]: e for e in colecciones["expansiones"]}
C = "Colecciones de cartas"
for i, dif in [("base1", "facil"), ("sv3pt5", "facil"), ("base2", "intermedio"), ("base3", "intermedio"), ("base5", "avanzado"),
               ("neo1", "avanzado"), ("swsh1", "avanzado"), ("sv1", "avanzado"), ("xy1", "avanzado"), ("sm1", "avanzado")]:
    e = EXP[i]; y = int(e["fecha"][:4])
    add("Años de lanzamiento", "Colecciones de cartas", dif, "multiple", f"¿En qué año salió en inglés la colección de cartas «{e['nombre']}»?",
        str(y), [str(x) for x in rnd.sample([x for x in range(y - 4, min(y + 5, 2027)) if x != y], 3)],
        f"«{e['nombre']}» salió en inglés el {e['fecha']}. En Japón las fechas pueden ser otras.", F_SETS)
for i, dif in [("sv3pt5", "facil"), ("base2", "intermedio"), ("base3", "intermedio"), ("neo1", "avanzado"), ("ex1", "avanzado"), ("xy1", "avanzado")]:
    e = EXP[i]; o = e["base"]
    d = rnd.sample([o - 20, o - 10, o + 10, o + 20, o + 5], 3)
    add(C, "Cantidad de cartas", dif, "multiple", f"¿Cuántas cartas numeradas tiene la colección en inglés «{e['nombre']}», sin contar las secretas?",
        str(o), [str(x) for x in d], f"«{e['nombre']}» tiene {o} cartas en su numeración" + (f", más {e['secretas']} cartas secretas." if e["secretas"] else "."), F_SETS)
s151 = EXP["sv3pt5"]
vf(C, "Colecciones especiales", "facil", "La colección de cartas «151» está dedicada a los Pokémon de la primera generación (Kanto).", True,
   f"Sí. «151» salió el {s151['fecha']} y trae a los 151 Pokémon de Kanto, como los primeros juegos.", F_SETS)
vf(C, "Colecciones especiales", "intermedio", "Las cartas secretas tienen un número más alto que el total impreso en la carta.", True,
   f"Sí. Por ejemplo, «151» tiene {s151['base']} cartas numeradas y {s151['secretas']} secretas, con números más altos que {s151['base']}.", F_SETS)
series = ["Original", "Neo", "EX", "Diamond & Pearl", "Black & White", "XY", "Sun & Moon", "Sword & Shield", "Scarlet & Violet", "Mega Evolution"]
pri = {s: min(e["fecha"] for e in colecciones["expansiones"] if e["serie"] == s) for s in series}
assert sorted(series, key=pri.get) == series, pri
for grp, dif in [(["Neo", "XY", "Sun & Moon", "Scarlet & Violet"], "intermedio"), (["Original", "EX", "Black & White", "Sword & Shield"], "facil"),
                 (["Diamond & Pearl", "XY", "Sword & Shield", "Mega Evolution"], "avanzado")]:
    last = max(grp, key=pri.get)
    add("Expansiones", "Series", dif, "multiple", "¿Cuál de estas series de cartas es la más nueva?", last, [g for g in grp if g != last],
        "Primeras colecciones de cada serie en inglés: " + ", ".join(f"{g} ({pri[g][:4]})" for g in sorted(grp, key=pri.get)) + ".", F_SETS)
add("Expansiones", "Series", "intermedio", "multiple", "¿Cómo se llama la serie de cartas que empezó en septiembre de 2025?", "Mega Evolution",
    ["Scarlet & Violet", "Sword & Shield", "Sun & Moon"], f"La serie Mega Evolution empezó con la colección «Mega Evolution» el {EXP['me1']['fecha']}.", F_SETS)

# ========== Tanda 2 (4/12/2026) ==========
IMG = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{}.png"
def f_imagen(sid):
    f = f_especie(sid, ["pokemon_species", "pokemon_species_names"])
    f["imagen"] = {"nombre": "PokeAPI/sprites (ilustración oficial, se muestra como referencia, no se copia)", "url": IMG.format(sid)}
    return f
def tipos_txt(s): return " y ".join(type_es[t] for t in types_of(s))

# ---------- ¿Quién es ese Pokémon? (siluetas) ----------
SILUETAS = [(25, "facil"), (1, "facil"), (4, "facil"), (7, "facil"), (133, "facil"), (39, "facil"), (52, "facil"), (54, "facil"),
            (6, "facil"), (9, "facil"), (3, "facil"), (143, "facil"), (129, "facil"), (150, "intermedio"), (151, "intermedio"),
            (94, "intermedio"), (131, "intermedio"), (149, "intermedio"), (130, "intermedio"), (59, "intermedio"), (65, "intermedio"),
            (68, "intermedio"), (95, "intermedio"), (144, "intermedio"), (145, "intermedio"), (146, "intermedio"), (132, "intermedio"),
            (37, "intermedio"), (77, "intermedio"), (123, "avanzado"), (142, "avanzado"), (115, "avanzado"), (108, "avanzado"),
            (172, "facil"), (175, "intermedio"), (448, "intermedio"), (658, "intermedio"), (778, "intermedio"), (700, "intermedio"),
            (249, "avanzado"), (250, "avanzado"), (384, "avanzado"), (445, "avanzado"), (196, "avanzado"), (197, "avanzado")]
SILUETAS += [(s, "intermedio" if g <= 4 else "avanzado") for g, trio in enumerate(INICIALES, 1) if g > 1 for s in trio]
for sid, dif in SILUETAS:
    g = int(species[sid]["generation_id"])
    mismo = [s for s in FAMOSOS if s != sid and chain(s) != chain(sid) and abs(int(species[s]["generation_id"]) - g) <= 1]
    d = rnd.sample(mismo, 3)
    add("Conocé los Pokémon", "¿Quién es ese Pokémon?", dif, "multiple", "¿Quién es ese Pokémon?", N(sid), [N(x) for x in d],
        f"¡Es {N(sid)}! Tiene el número {sid} en la Pokédex Nacional y es de tipo {tipos_txt(sid)}.", f_imagen(sid), kt(sid) + ["silueta"],
        imagen={"especie": sid, "modo": "silueta", "url": IMG.format(sid)})

# ---------- Tipos de Pokémon famosos de las generaciones II a IX ----------
for sid, dif in [(175, "facil"), (183, "facil"), (196, "intermedio"), (197, "intermedio"), (248, "avanzado"), (249, "intermedio"),
                 (250, "intermedio"), (282, "intermedio"), (359, "avanzado"), (376, "avanzado"), (382, "intermedio"), (383, "intermedio"),
                 (384, "intermedio"), (448, "intermedio"), (445, "intermedio"), (447, "facil"), (483, "avanzado"), (484, "avanzado"),
                 (570, "intermedio"), (643, "avanzado"), (644, "avanzado"), (700, "facil"), (716, "avanzado"), (717, "avanzado"),
                 (778, "intermedio"), (791, "avanzado"), (792, "avanzado"), (888, "avanzado"), (1007, "avanzado"), (1008, "avanzado"),
                 (470, "facil"), (471, "facil"), (135, "facil"), (134, "facil"), (136, "facil")]:
    ts = types_of(sid)
    d = [type_es[t] for t in rnd.sample([t for t in TIPOS if t not in ts], 3)]
    enun = f"¿De qué tipo es {N(sid)}?" if len(ts) == 1 else f"¿Cuál de estos es uno de los tipos de {N(sid)}?"
    add("Tipos y habilidades", "Tipo del Pokémon", dif, "multiple", enun, type_es[ts[0]], d,
        f"{N(sid)} es de tipo {tipos_txt(sid)}.", f_especie(sid, ["pokemon_types", "type_names"]), kt(sid))
# Evoluciones de Eevee por tipo
EEVEE = children[133]
for t in sorted({types_of(s)[0] for s in EEVEE}):
    c = [s for s in EEVEE if types_of(s)[0] == t]
    assert len(c) == 1
    d = rnd.sample([s for s in EEVEE if s != c[0]], 3)
    add("Evoluciones", "Evoluciones de Eevee", "facil" if t in (10, 11, 13) else "intermedio", "multiple",
        f"¿Cuál de las evoluciones de Eevee es de tipo {type_es[t]}?", N(c[0]), [N(x) for x in d],
        f"{N(c[0])} es la evolución de Eevee de tipo {type_es[t]}. Eevee tiene {len(EEVEE)} evoluciones: " + ", ".join(N(s) for s in sorted(EEVEE)) + ".",
        f_especie(c[0], ["pokemon_species", "pokemon_types"]))
# Etapa final de los iniciales de las generaciones II a IX
for g, trio in enumerate(INICIALES, 1):
    if g == 1:
        continue
    for sid in trio:
        mid = children[sid][0]; fin = children[mid]
        assert len(fin) == 1
        d = rnd.sample([s for s in FAMOSOS if chain(s) != chain(sid)], 3)
        add("Evoluciones", "Pokémon iniciales", "intermedio" if g <= 5 else "avanzado", "multiple",
            f"¿En qué Pokémon evoluciona {N(mid)}?", N(fin[0]), [N(x) for x in d],
            f"{N(sid)} evoluciona en {N(mid)}, y {N(mid)} evoluciona en {N(fin[0])}, su última etapa.", f_especie(fin[0], ["pokemon_species"]), ["iniciales"])
# ¿Cuál de estos Pokémon apareció en la generación X?
for g in range(2, 10):
    pool = [s for s in FAMOSOS if int(species[s]["generation_id"]) == g]
    otros = [s for s in FAMOSOS if int(species[s]["generation_id"]) != g]
    c = rnd.choice(pool); d = rnd.sample(otros, 3)
    add("Generaciones", "Debut", "intermedio" if g <= 4 else "avanzado", "multiple", f"¿Cuál de estos Pokémon apareció por primera vez en la {gen_es[g]}?",
        N(c), [N(x) for x in d], f"{N(c)} debutó en la {gen_es[g]}. " + "; ".join(f"{N(x)}: {gen_es[int(species[x]['generation_id'])]}" for x in d) + ".",
        f_especie(c, ["pokemon_species", "generation_names"]))
# Legendarios de portada (región en inglés según PokéAPI, generación de debut)
for sid in [243, 149, 377, 130, 480, 448, 638, 445, 785, 248, 245, 658, 482, 376, 787, 143]:  # mitad legendarios, mitad no
    vf("Datos curiosos Pokémon", "Legendarios", "avanzado", f"{N(sid)} es un Pokémon legendario.", species[sid]["is_legendary"] == "1",
       f"Según PokéAPI, {N(sid)} es legendario y debutó en la {gen_es[int(species[sid]['generation_id'])]}." if species[sid]["is_legendary"] == "1"
       else f"Según PokéAPI, {N(sid)} no es legendario.", f_especie(sid, ["pokemon_species"]))

# ---------- Tanda 7: color de la Pokédex (dato color_id de PokéAPI) ----------
# Solo Pokémon cuyo color de la Pokédex coincide claramente con su dibujo, y distractores que no se parecen al correcto.
col_es = {int(r["pokemon_color_id"]): r["name"] for r in rows("pokemon_color_names") if r["local_language_id"] == ES}
PARECIDOS = {"Rojo": {"Rosa", "Marrón"}, "Rosa": {"Rojo", "Morado", "Blanco"}, "Morado": {"Rosa", "Azul"}, "Azul": {"Morado", "Gris"},
             "Marrón": {"Rojo", "Amarillo", "Gris", "Negro"}, "Amarillo": {"Marrón", "Blanco"}, "Gris": {"Blanco", "Negro", "Azul", "Marrón"},
             "Blanco": {"Gris", "Rosa", "Amarillo"}, "Negro": {"Gris", "Marrón", "Morado"}, "Verde": set()}
for sid, dif in [(1, "facil"), (4, "facil"), (7, "facil"), (25, "facil"), (39, "facil"), (94, "facil"), (151, "facil"), (35, "facil"),
                 (113, "facil"), (129, "facil"), (130, "facil"), (131, "facil"), (133, "facil"), (54, "facil"), (95, "facil"), (150, "facil"),
                 (172, "facil"), (175, "facil"), (92, "intermedio"), (104, "intermedio"), (144, "intermedio"), (145, "intermedio"),
                 (152, "intermedio"), (158, "intermedio"), (183, "intermedio"), (197, "intermedio"), (196, "intermedio"), (249, "intermedio"),
                 (250, "intermedio"), (243, "intermedio"), (252, "intermedio"), (255, "intermedio"), (258, "intermedio"), (387, "intermedio"),
                 (393, "intermedio"), (448, "intermedio"), (470, "intermedio"), (471, "intermedio"), (700, "intermedio"), (778, "intermedio"),
                 (906, "intermedio"), (909, "intermedio")]:
    c = col_es[int(species[sid]["color_id"])]
    d = rnd.sample(sorted(v for v in col_es.values() if v != c and v not in PARECIDOS[c]), 3)
    add("Conocé los Pokémon", "Colores de la Pokédex", dif, "multiple", f"Según la Pokédex, ¿de qué color es {N(sid)}?", c, d,
        f"La Pokédex agrupa a cada Pokémon según el color principal de su cuerpo, y a {N(sid)} lo pone en el grupo «{c}».",
        f_especie(sid, ["pokemon_species", "pokemon_color_names"]), kt(sid))

# ---------- Tanda 8: «¿Cuál de estos es…?» con 4 imágenes (ilustración oficial de PokeAPI/sprites) ----------
# Las opciones son imágenes; los distractores son de otra familia evolutiva y de otro color de la Pokédex, para que no se confundan.
ELEGIR = [(25, "facil"), (1, "facil"), (4, "facil"), (7, "facil"), (39, "facil"), (52, "facil"), (54, "facil"), (94, "facil"),
          (129, "facil"), (133, "facil"), (143, "facil"), (150, "facil"), (151, "facil"), (35, "facil"), (113, "facil"), (131, "facil"),
          (6, "facil"), (9, "facil"), (3, "facil"), (175, "facil"), (172, "facil"), (152, "intermedio"), (155, "intermedio"),
          (158, "intermedio"), (252, "intermedio"), (255, "intermedio"), (258, "intermedio"), (393, "intermedio"), (448, "intermedio"),
          (700, "intermedio"), (778, "intermedio"), (906, "intermedio"), (909, "intermedio"), (912, "intermedio"), (197, "intermedio"),
          (196, "intermedio")]
for sid, dif in ELEGIR:
    col = species[sid]["color_id"]
    pool = [s for s in FAMOSOS if chain(s) != chain(sid) and species[s]["color_id"] != col]
    d = rnd.sample(pool, 3)
    assert len({species[x]["color_id"] for x in d} | {col}) >= 2
    add("Conocé los Pokémon", "¿Cuál de estos es?", dif, "multiple", f"¿Cuál de estos es {N(sid)}?", N(sid), [N(x) for x in d],
        f"¡Este es {N(sid)}! Tiene el número {sid} en la Pokédex Nacional y es de tipo {tipos_txt(sid)}.", f_imagen(sid), kt(sid) + ["elegir-imagen"],
        imagen={"especie": sid, "modo": "elegir", "url": IMG.format(sid)})
    q = Q[-1]
    ids = {N(x): x for x in d + [sid]}
    q["imagen"]["opciones"] = [IMG.format(ids[o]) for o in q["opciones"]]

# ---------- Revisión humana de FAVIO (4/12/2026, doc «Revisión de preguntas de IQ Bruno») ----------
# Se aplica al final para no alterar el orden aleatorio ni los IDs. FAVIO revisó la muestra sin marcar errores.
REVISADAS = ['IQB-0302', 'IQB-0152', 'IQB-0332', 'IQB-0299', 'IQB-0271', 'IQB-0322', 'IQB-0338', 'IQB-0502', 'IQB-0306', 'IQB-0238', 'IQB-0304', 'IQB-0446', 'IQB-0183', 'IQB-0259', 'IQB-0171', 'IQB-0251', 'IQB-0248', 'IQB-0282', 'IQB-0226', 'IQB-0128', 'IQB-0294', 'IQB-0340', 'IQB-0252', 'IQB-0443', 'IQB-0307', 'IQB-0212', 'IQB-0342', 'IQB-0072', 'IQB-0110', 'IQB-0018', 'IQB-0038', 'IQB-0054', 'IQB-0019']
CORRECCIONES = {"IQB-0302": ("Pikachu, la película", "Pokémon Héroes")}  # duda de revisión: el distractor se parecía a otro título de la 1.ª película
for q in base["preguntas"] + Q:
    if q["id"] in CORRECCIONES:
        viejo, nuevo = CORRECCIONES[q["id"]]
        q["opciones"] = [nuevo if o == viejo else o for o in q["opciones"]]
        q["historial"] = q.get("historial", []) + [{"fecha": "2026-12-04", "cambio": f"Distractor «{viejo}» cambiado por «{nuevo}» tras la revisión"}]
    if q["id"] in REVISADAS:
        q["revisionHumana"] = "revisada por FAVIO (2026-12-04)"

# ---------- Validación y salida ----------
todas = base["preguntas"] + Q
claves = set()
for q in todas:
    k = (q["enunciado"].lower(), tuple(sorted(q["opciones"])), str((q.get("imagen") or {}).get("especie")))
    assert k not in claves, k
    claves.add(k)
    assert len(q["opciones"]) == (2 if q["tipo"] == "vf" else 4) and len(set(q["opciones"])) == len(q["opciones"]), q["id"]
    assert q["fuente"]["url"].startswith("https://"), q["id"]
meta = dict(base["meta"])
meta.update({"version": "2.0.0", "generado": FECHA, "total": len(todas),
             "nota": "126 preguntas originales + " + str(len(Q)) + " nuevas (4/12/2026) de PokéAPI, datos/historia.json y datos/colecciones.json. Respuestas extraídas del dato de la fuente; distractores comprobados contra el mismo dataset. Revisión humana pendiente."})
meta["fuentes"] = meta["fuentes"] + [{"nombre": "BRUNI datos/historia.json (fuentes oficiales y secundarias citadas en cada dato)", "url": "https://github.com/faviodelvalle/bruni-pokemon/blob/main/datos/historia.json"},
                                     {"nombre": "Pokémon TCG Data (sets/en.json)", "url": "https://github.com/PokemonTCG/pokemon-tcg-data"}]
out = {"meta": meta, "preguntas": todas, "enciclopedia": base["enciclopedia"], "colecciones": base["colecciones"]}
json.dump(out, open(os.path.join(R, "iq/datos/banco-preguntas.v2.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("nuevas", len(Q), "total", len(todas))
print(Counter(q["categoria"] for q in todas))
print(Counter(q["dificultad"] for q in Q), Counter(q["tipo"] for q in Q))
