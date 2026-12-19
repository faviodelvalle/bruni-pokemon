#!/usr/bin/env python3
"""Agrega a cada especie de datos/pokedex.json cómo evoluciona, en palabras para chicos (campo "evo").
Uso: python3 metodos_evolucion.py <dir con pokemon_evolution.csv e item_names.csv> datos/pokedex.json
Correr después de generar_datos.py. Mismo commit de PokéAPI que generar_datos.py.

Pedido de la tanda 02 (fichas con método de evolución) con su advertencia: el método puede cambiar según el juego.
Por eso solo se escriben los casos simples y con una sola forma registrada en PokéAPI:
  subir de nivel (con o sin día/noche o sexo), usar un objeto, intercambio (con o sin objeto) y amistad.
Si PokéAPI registra más de un método para la especie, o el método usa otra condición, se escribe
«Tiene una forma especial de evolucionar» y la ficha no inventa el detalle."""
import csv, json, os, sys

D, PK = sys.argv[1], sys.argv[2]
# Nombres que PokéAPI trae abreviados como en las pantallas de los juegos viejos.
COMPLETO = {"Revest. Metálico": "Revestimiento Metálico"}
item = {}
for r in csv.DictReader(open(os.path.join(D, "item_names.csv"), encoding="utf-8")):
    if r["local_language_id"] == "7":
        item[r["item_id"]] = COMPLETO.get(r["name"], r["name"])
filas = {}
for r in csv.DictReader(open(os.path.join(D, "pokemon_evolution.csv"), encoding="utf-8")):
    filas.setdefault(int(r["evolved_species_id"]), []).append(r)

SIMPLES = {"trigger_item_id", "minimum_level", "gender_id", "held_item_id", "time_of_day", "minimum_happiness"}
OTRAS = ["location_id", "known_move_id", "known_move_type_id", "minimum_beauty", "minimum_affection", "relative_physical_stats",
         "party_species_id", "party_type_id", "trade_species_id", "used_move_id",
         "minimum_move_count", "minimum_steps", "minimum_damage_taken", "nature_bitmask", "condition_expression"]
BANDERAS = ["needs_overworld_rain", "turn_upside_down", "needs_multiplayer", "near_special_rock"]
MOMENTO = {"day": " durante el día", "night": " durante la noche", "dusk": " al atardecer"}
SEXO = {"1": " (solo las hembras)", "2": " (solo los machos)"}

def texto(r):
    if any(r.get(k) for k in OTRAS) or any(r.get(k) == "1" for k in BANDERAS):
        return None
    t, m, s = r["evolution_trigger_id"], MOMENTO.get(r["time_of_day"], "") if r["time_of_day"] else "", SEXO.get(r["gender_id"], "")
    if r["time_of_day"] and not m:
        return None
    if t == "1" and r["minimum_level"] and not (r["held_item_id"] or r["minimum_happiness"] or r["trigger_item_id"]):
        return f"Sube al nivel {r['minimum_level']}{m}{s}."
    if t == "1" and r["minimum_happiness"] and not (r["minimum_level"] or r["held_item_id"]):
        return f"Sube de nivel cuando es muy amigo de su Entrenador{m}."
    if t == "3" and r["trigger_item_id"] in item and not (r["minimum_level"] or r["held_item_id"] or r["time_of_day"]):
        return f"Le das el objeto {item[r['trigger_item_id']]}{s}."
    if t == "2" and not (r["minimum_level"] or r["trigger_item_id"] or r["time_of_day"] or r["gender_id"]):
        return f"Al intercambiarlo mientras lleva el objeto {item[r['held_item_id']]}." if r["held_item_id"] in item else "Al intercambiarlo con otro Entrenador." if not r["held_item_id"] else None
    return None

d = json.load(open(PK, encoding="utf-8"))
n = esp = 0
for e in d["especies"]:
    e.pop("evo", None)
    if not e.get("de"):
        continue
    # Solo la evolución a la forma común: se dejan de lado las filas que llevan a una forma regional
    # (region_id / evolved_pokemon_form_id) o que salen de otra forma que no es la común del Pokémon anterior.
    rs = [r for r in filas.get(e["n"], []) if not r["region_id"] and not r["evolved_pokemon_form_id"]
          and r["required_pokemon_form_id"] in ("", str(e["de"]))]
    txt = []
    for r in rs:
        t = texto(r)
        if t not in txt:
            txt.append(t)
    if len(txt) == 1 and txt[0]:
        e["evo"] = txt[0]; n += 1
    elif 1 < len(txt) <= 2 and None not in txt:
        a, b = (x[0].lower() + x[1:-1] for x in txt)
        e["evo"] = f"Depende del juego: {a}, o {b}."; n += 1
    else:
        e["evo"] = ""; esp += 1
d.setdefault("fuente", {})["evoluciones"] = "PokéAPI pokemon_evolution.csv e item_names.csv (español), mismo commit que el resto de la Pokédex"
json.dump(d, open(PK, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"con método: {n} · forma especial: {esp}")
