#!/usr/bin/env python3
"""Pone nombres legibles a las formas alternativas que PokéAPI no tiene en español.
Uso: python3 nombrar_formas.py <dir con pokemon_forms.csv y pokemon_form_names.csv> datos/pokedex.json
Correr después de generar_datos.py. Mismo commit de PokéAPI que generar_datos.py.

Reglas (solo patrones con nombre oficial en español conocido):
  *-gmax            -> «<Nombre> Gigamax»
  *-mega[-x|-y|-z]  -> «Mega-<Nombre> [X|Y|Z]»
  *-hisui           -> «Forma de Hisui»;  *-paldea -> «Forma de Paldea»
  *-totem*          -> «<Nombre> dominante»
  *-female          -> «<Nombre> hembra»
El resto usa el nombre oficial en inglés de PokéAPI y queda marcado con "idioma": "en"."""
import csv, json, os, re, sys

D, PK = sys.argv[1], sys.argv[2]
forms = {}
for f in csv.DictReader(open(os.path.join(D, "pokemon_forms.csv"), encoding="utf-8")):
    forms.setdefault(f["pokemon_id"], f["id"])
names = {}
for r in csv.DictReader(open(os.path.join(D, "pokemon_form_names.csv"), encoding="utf-8")):
    names.setdefault(r["pokemon_form_id"], {})[r["local_language_id"]] = (r["form_name"], r["pokemon_name"])

d = json.load(open(PK, encoding="utf-8"))
es = en = 0
for e in d["especies"]:
    for f in e["formas"]:
        if not re.fullmatch(r"[a-z0-9\-]+", f["nombre"]):
            continue
        clave, nom = f["clave"], e["nombre"]
        m = re.search(r"-mega(?:-([xyz]))?$", clave)
        nuevo = None
        if clave.endswith("-gmax"): nuevo = f"{nom} Gigamax"
        elif m and not re.search(r"-(curly|droopy|stretchy|original|male|female)-mega$", clave): nuevo = f"Mega-{nom}" + (f" {m.group(1).upper()}" if m.group(1) else "")
        elif clave.endswith("-hisui"): nuevo = "Forma de Hisui"
        elif clave.endswith("-paldea"): nuevo = "Forma de Paldea"
        elif "-totem" in clave and not re.search(r"totem-(disguised|busted)", clave): nuevo = f"{nom} dominante"
        elif clave.endswith("-female"): nuevo = f"{nom} hembra"
        if nuevo:
            f["nombre"] = nuevo; es += 1
        else:
            n = names.get(forms.get(str(f["id"]), ""), {}).get("9", ("", ""))
            f["nombre"] = n[1] or n[0] or clave.replace("-", " ").title()
            f["idioma"] = "en"; en += 1
json.dump(d, open(PK, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"formas nombradas: {es} en español por regla, {en} con el nombre oficial en inglés")
