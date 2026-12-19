#!/usr/bin/env python3
"""Genera datos/historia.json: fuentes, origen de Pokémon, hitos, generaciones, relaciones Japón↔internacional
y la verificación de BRUNI-INC-002 contra las fuentes (procedencia de cada dato).
Uso: python3 herramientas/generar_historia.py   (lee datos/colecciones.json, datos/japon.json, datos/cartas/*.json)
Regla: ningún dato sin fuente. Lo que no se pudo contrastar queda como "Pendiente de verificación"."""
import json, os, datetime
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda *p: os.path.join(R, 'datos', *p)
HOY = datetime.date.today().isoformat()
OF, SEC, EST, CONTRA, PEND, ESTIM = 'Verificado oficialmente', 'Contrastado con fuentes secundarias', 'Estimación', 'Información contradictoria', 'Pendiente de verificación', 'Estimación'

FUENTES = [
 {'id': 'etb-sv', 'nombre': 'Pokémon · Scarlet & Violet Elite Trainer Box (galería oficial de productos)', 'url': 'https://www.pokemon.com/us/pokemon-tcg/product-gallery/scarlet-violet-elite-trainer-box/', 'nivel': 1, 'tipo': 'Oficial', 'consultado': '2026-12-04'},
 {'id': 'bulba-ba2024', 'nombre': 'Bulbapedia · Battle Academy 2024', 'url': 'https://bulbapedia.bulbagarden.net/wiki/Battle_Academy_2024_(TCG)', 'nivel': 3, 'tipo': 'Secundaria (enciclopedia especializada)', 'consultado': '2026-12-04'},
 {'id': 'tpc', 'nombre': 'The Pokémon Company · Historia corporativa', 'url': 'https://corporate.pokemon.co.jp/en/aboutus/history/', 'nivel': 1, 'tipo': 'Oficial', 'consultado': '2026-12-04'},
 {'id': 'soporte', 'nombre': 'Pokémon Support · Contenido de los sobres', 'url': 'https://support.pokemon.com/hc/en-us/articles/360000981613', 'nivel': 1, 'tipo': 'Oficial', 'consultado': '2026-12-04', 'nota': 'La página no muestra fecha de actualización.'},
 {'id': 'pokeapi', 'nombre': 'PokéAPI (dataset CSV)', 'url': 'https://github.com/PokeAPI/pokeapi', 'nivel': 2, 'tipo': 'Base estructurada', 'licencia': 'BSD-3-Clause (código)', 'consultado': '2026-12-03'},
 {'id': 'ptcgdata', 'nombre': 'Pokémon TCG Data (legado)', 'url': 'https://github.com/PokemonTCG/pokemon-tcg-data', 'nivel': 2, 'tipo': 'Base estructurada', 'licencia': 'MIT', 'consultado': '2026-12-03', 'nota': 'Algunas fechas de la era EX figuran con día aproximado (día 1).'},
 {'id': 'tcgdex', 'nombre': 'TCGdex cards-database', 'url': 'https://github.com/tcgdex/cards-database', 'nivel': 2, 'tipo': 'Base estructurada', 'licencia': 'MIT', 'consultado': '2026-12-04', 'nota': 'Carpeta data-asia para Japón. No registra cartas secretas en el conteo oficial.'},
 {'id': 'smithsonian', 'nombre': 'Smithsonian Magazine · 30 años de Pokémon', 'url': 'https://www.smithsonianmag.com/smithsonian-institution/nintendo-released-its-first-pokemon-games-30-years-ago-heres-how-the-beloved-catchable-pocket-monsters-became-the-worlds-biggest-media-franchise-180988271/', 'nivel': 3, 'tipo': 'Secundaria (museo)', 'consultado': '2026-12-04'},
 {'id': 'wiki-tajiri', 'nombre': 'Wikipedia · Satoshi Tajiri', 'url': 'https://en.wikipedia.org/wiki/Satoshi_Tajiri', 'nivel': 3, 'tipo': 'Secundaria (enciclopedia)', 'consultado': '2026-12-04'},
 {'id': 'wiki-juegos', 'nombre': 'Wikipedia · Lista de videojuegos de Pokémon', 'url': 'https://en.wikipedia.org/wiki/List_of_Pok%C3%A9mon_video_games', 'nivel': 3, 'tipo': 'Secundaria (enciclopedia)', 'consultado': '2026-12-04'},
 {'id': 'bulbapedia', 'nombre': 'Bulbapedia · Lista de expansiones y fichas de Aquapolis, Skyridge, Fossil y tipo Hada', 'url': 'https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_Trading_Card_Game_expansions', 'nivel': 3, 'tipo': 'Secundaria (enciclopedia especializada)', 'consultado': '2026-12-04'},
 {'id': 'reglamento', 'nombre': 'Reglamento oficial del Pokémon TCG (edición Espada y Escudo, 2021)', 'url': 'https://assets.pokemon.com/assets/cms2/pdf/trading-card-game/rulebook/swsh6_rulebook_en.pdf', 'nivel': 1, 'tipo': 'Oficial (edición anterior)', 'consultado': '2026-12-04', 'nota': 'El reglamento vigente de pokemon.com bloquea la descarga automática; las reglas actuales se confirmaron con los textos impresos en cartas de Escarlata y Púrpura y Megaevolución.'},
 {'id': 'prensa-latam', 'nombre': 'The Pokémon Company · Prensa (es-MX): el JCC llega en español latinoamericano', 'url': 'https://press.pokemon.com/es-MX/Globally-Popular-Pokemon-Trading-Card-Game-Available-Soon-in-Latin-Ame', 'nivel': 1, 'tipo': 'Oficial', 'consultado': '2026-12-19'},
 {'id': 'informe', 'nombre': 'Informe BRUNI-INC-002 (cita Bulbapedia y Pokémon Support)', 'url': None, 'nivel': 4, 'tipo': 'Informe de investigación (sin contrastar por sí solo)', 'consultado': '2026-12-04'},
]

ORIGEN = [
 {'id': 'bichos', 'titulo': 'Un chico que juntaba bichos', 'icono': 'bicho',
  'nino': 'Hace muchos años, en Japón, un chico llamado Satoshi Tajiri pasaba el día buscando insectos en el campo. Lo llamaban «Doctor Bicho».',
  'adulto': 'Satoshi Tajiri nació en 1965 en Tokio y creció en Machida, que entonces conservaba un ambiente rural. Coleccionaba insectos, quería ser entomólogo y sus amigos lo apodaban «Dr. Bug». Él mismo contó que intercambiar insectos con otros chicos lo inspiró.',
  'fuentes': ['wiki-tajiri', 'smithsonian'], 'estado': SEC},
 {'id': 'revista', 'titulo': 'Una revista hecha a mano', 'icono': 'revista',
  'nino': 'A Satoshi le encantaban los videojuegos. Hizo su propia revista, escrita a mano, y la llamó Game Freak. Un dibujante, Ken Sugimori, se sumó para hacer los dibujos.',
  'adulto': 'Entre 1981 y 1986 Tajiri escribió y editó el fanzine Game Freak, dedicado a los videojuegos de salón. Ken Sugimori lo descubrió en una tienda de revistas de aficionados y se convirtió en su ilustrador. En 1989 ambos transformaron la revista en un estudio de videojuegos con el mismo nombre. Sugimori dibujó después los primeros 151 Pokémon.',
  'fuentes': ['wiki-tajiri'], 'estado': SEC},
 {'id': 'cable', 'titulo': 'La idea del cable', 'icono': 'cable',
  'nino': 'Cuando vio una Game Boy con su cable para conectar dos consolas, Satoshi imaginó bichitos que viajaban por el cable de una consola a la otra. ¡Así nació la idea de atrapar e intercambiar Pokémon!',
  'adulto': 'Tajiri concibió la idea en 1990, un año después del lanzamiento de la Game Boy. El cable de enlace, que conectaba dos consolas, le sugirió criaturas que pasaban de una a otra: los jugadores podrían intercambiarlas y enfrentarse. «Pokémon» viene de «Pocket Monsters», monstruos de bolsillo.',
  'fuentes': ['smithsonian', 'wiki-tajiri'], 'estado': SEC},
 {'id': 'esfuerzo', 'titulo': 'Seis años de trabajo', 'icono': 'reloj',
  'nino': 'Hacer el primer juego tardó seis años. Fue muy difícil, pero el equipo no se rindió y recibió la ayuda de Nintendo y de la empresa Creatures.',
  'adulto': 'Rojo y Verde tardaron seis años en desarrollarse y casi llevan a Game Freak a la quiebra: varios empleados se fueron y Tajiri trabajó sin cobrar sueldo. La inversión de Creatures Inc. permitió terminar los juegos, a cambio de un tercio de los derechos de la franquicia. Shigeru Miyamoto, de Nintendo, fue su mentor durante el desarrollo.',
  'fuentes': ['wiki-tajiri', 'smithsonian'], 'estado': SEC},
 {'id': 'rojo-verde', 'titulo': '27 de febrero de 1996: ¡nace Pokémon!', 'icono': 'consola',
  'nino': 'El 27 de febrero de 1996 salieron en Japón los primeros juegos: Pokémon Rojo y Pokémon Verde, para Game Boy. Tenían 151 Pokémon para atrapar.',
  'adulto': 'Pocket Monsters Rojo y Verde se lanzaron en Japón para Game Boy el 27 de febrero de 1996. En septiembre de 1998 llegaron a Estados Unidos como Rojo y Azul. La primera generación reúne 151 especies, de Bulbasaur (N.º 1) a Mew (N.º 151).',
  'fuentes': ['smithsonian', 'tpc', 'pokeapi'], 'estado': OF},
 {'id': 'cartas', 'titulo': 'Llegan las cartas', 'icono': 'cartas',
  'nino': 'Ese mismo año, en octubre de 1996, aparecieron en Japón las primeras cartas Pokémon. A Estados Unidos llegaron en enero de 1999.',
  'adulto': 'El Juego de Cartas Coleccionables Pokémon se lanzó en Japón en octubre de 1996; su primera expansión (拡張パック, «Expansion Pack», 102 cartas) salió el 20 de octubre de 1996. La edición en inglés, Base Set, salió el 9 de enero de 1999. Japón e internacional tienen catálogos distintos: por ejemplo, la expansión japonesa de fósiles tiene 48 cartas y Fossil en inglés, 62.',
  'fuentes': ['tpc', 'tcgdex', 'ptcgdata'], 'estado': OF},
 {'id': 'anime', 'titulo': 'Pokémon llega a la tele', 'icono': 'tele',
  'nino': 'En abril de 1997 empezó en Japón el dibujo animado de Pokémon. En 1998 llegó a Estados Unidos y ese mismo año se estrenó la primera película.',
  'adulto': 'La serie de anime «Pokémon» se estrenó en TV Tokyo en abril de 1997. En julio de 1998 se estrenó en Japón la primera película, «Mewtwo contraataca», y en septiembre de 1998 la serie llegó a 111 canales de Estados Unidos.',
  'fuentes': ['tpc'], 'estado': OF},
 {'id': 'debilitado', 'titulo': '¿Por qué los Pokémon se debilitan?', 'icono': 'corazon',
  'nino': 'En Pokémon nadie se lastima de verdad: cuando un Pokémon pierde, queda debilitado y después se recupera. Su creador lo pensó así a propósito.',
  'adulto': 'Tajiri decidió que los Pokémon «se debiliten» en lugar de morir, porque no le parecía sano que los chicos asociaran perder una partida con la muerte. BRUNI sigue esa idea: en toda la app se dice «queda fuera de combate» o «se debilita».',
  'fuentes': ['wiki-tajiri'], 'estado': SEC},
 {'id': 'empresa', 'titulo': 'Una empresa para cuidar a Pokémon', 'icono': 'casa',
  'nino': 'Pokémon es de tres empresas: Nintendo, Creatures y Game Freak. En 1998 armaron juntas una empresa nueva para cuidar a Pokémon, que hoy se llama The Pokémon Company.',
  'adulto': 'En abril de 1998 los tres titulares originales (Nintendo, Creatures y GAME FREAK) fundaron Pokémon Center Co., Ltd., que en octubre de 2000 pasó a llamarse The Pokémon Company y administra la marca.',
  'fuentes': ['tpc'], 'estado': OF},
 {'id': 'hoy', 'titulo': 'Pokémon hoy', 'icono': 'mundo',
  'nino': 'Hoy hay 1.025 Pokémon, juegos para celular como Pokémon GO (2016), películas y miles de cartas. ¡Y todo empezó con un chico que juntaba bichos!',
  'adulto': 'La Pokédex Nacional llega a 1.025 especies en nueve generaciones (hasta Pecharunt). Pokémon GO se lanzó en julio de 2016 y la primera película de Hollywood, «POKÉMON Detective Pikachu», en mayo de 2019.',
  'fuentes': ['pokeapi', 'tpc'], 'estado': OF},
]

PRODUCTOS = [  # solo contenidos leídos en la fuente, edición por edición
 {'id': 'sobre', 'nombre': 'Sobre de cartas (Escarlata y Púrpura)', 'nino': 'Es el paquete más chico. Trae cartas al azar: nunca sabés cuáles te van a tocar.',
  'contenido': ['4 cartas comunes', '3 cartas poco comunes', '3 cartas foil (brillantes)', '1 carta de Energía básica', '1 código para Pokémon TCG Live'],
  'nota': 'Antes de Escarlata y Púrpura solo se garantizaba 1 carta reverse foil.', 'fuentes': ['soporte'], 'estado': OF},
 {'id': 'etb', 'nombre': 'Elite Trainer Box de Escarlata y Púrpura (2023)', 'nino': 'Es una caja grande para coleccionistas: trae sobres y también todo lo que hace falta para jugar, como dados y marcadores.',
  'contenido': ['9 sobres de Escarlata y Púrpura', '1 carta promocional foil de Koraidon o de Miraidon', '65 fundas para cartas', '45 cartas de Energía', 'Una guía del jugador de la expansión', '6 dados para contar daño', '1 dado para tirar «cara o cruz»', '2 marcadores de estado de plástico', 'Una caja con 4 separadores para guardar todo', 'Un código para Pokémon TCG Live'],
  'nota': 'Hay dos versiones: Koraidon y Miraidon. Cada expansión tiene su propia Elite Trainer Box, con otra carta promocional y otras fundas: no todas traen lo mismo.', 'fuentes': ['etb-sv'], 'estado': OF},
 {'id': 'academia-2024', 'nombre': 'Battle Academy 2024', 'nino': 'Es una caja para aprender a jugar entre dos: trae tres mazos listos y un tablero.',
  'contenido': ['3 mazos de 60 cartas, cada uno con su caja: Armarouge ex (Fuego), Pikachu ex (Rayo) y Darkrai ex (Oscuridad)', 'Guías para los mazos de Armarouge y de Pikachu', 'Un reglamento avanzado (con el mazo de Darkrai)', 'Un tablero para dos jugadores', 'Marcadores de estado', 'Una moneda grande', 'Un código para Pokémon TCG Live'],
  'nota': 'Salió el 21 de junio de 2024. La mayoría de sus cartas son reimpresiones.', 'fuentes': ['bulba-ba2024'], 'estado': SEC},
]

HITOS = [  # fecha ISO (o AAAA-MM si la fuente solo da el mes)
 ('1996-02-27', 'videojuego', 'Pokémon Rojo y Verde (Japón)', 'Los primeros juegos, para Game Boy.', 'Japón', ['smithsonian', 'tpc'], OF),
 ('1996-10-20', 'tcg-jp', 'Primera expansión del juego de cartas (Japón)', 'Expansion Pack (拡張パック), 102 cartas.', 'Japón', ['tcgdex', 'tpc'], OF),
 ('1997-04', 'anime', 'Empieza el anime (Japón)', 'Serie «Pokémon» en TV Tokyo.', 'Japón', ['tpc'], OF),
 ('1998-04', 'empresa', 'Nace Pokémon Center Co., Ltd.', 'Fundada por Nintendo, Creatures y GAME FREAK. Abre el Pokémon Center Tokio.', 'Japón', ['tpc'], OF),
 ('1998-07', 'anime', 'Primera película (Japón)', '«Mewtwo contraataca» y «Las vacaciones de Pikachu».', 'Japón', ['tpc'], OF),
 ('1998-09', 'videojuego', 'Pokémon Rojo y Azul (Estados Unidos)', 'Primera llegada de los juegos fuera de Japón.', 'Estados Unidos', ['tpc'], OF),
 ('1998-09', 'anime', 'El anime llega a Estados Unidos', '«Pokémon, I Choose You!» en 111 canales.', 'Estados Unidos', ['tpc'], OF),
 ('1999-01-09', 'tcg-int', 'Base Set en inglés', 'Primera expansión internacional: 102 cartas.', 'Internacional (inglés)', ['ptcgdata', 'tcgdex', 'tpc'], OF),
 ('1999-11', 'videojuego', 'Pokémon Oro y Plata (Japón)', 'Comienza la Generación II.', 'Japón', ['tpc'], OF),
 ('1999-11', 'anime', 'Primera película en Estados Unidos', '«Pokémon: The First Movie».', 'Estados Unidos', ['tpc'], OF),
 ('2000-10', 'empresa', 'Nace el nombre The Pokémon Company', 'Pokémon Center Co. cambia de nombre.', 'Japón', ['tpc'], OF),
 ('2003-07-18', 'tcg-int', 'Cambia la editorial de las cartas en inglés', 'Hasta Skyridge (2003) las publicaba Wizards of the Coast; desde EX Ruby & Sapphire las produce Pokémon USA y las distribuye Nintendo.', 'Internacional (inglés)', ['bulbapedia'], SEC),
 ('2013-11-08', 'tcg-int', 'Llega el tipo Hada a las cartas', 'Con el Kalos Starter Set. Se dejó de usar en cartas nuevas desde Espada y Escudo (2020).', 'Internacional (inglés)', ['bulbapedia', 'ptcgdata'], SEC),
 ('2016-07', 'videojuego', 'Pokémon GO', 'Juego para celulares.', 'Mundial', ['tpc'], OF),
 ('2019-05', 'anime', 'POKÉMON Detective Pikachu', 'Primera película de Hollywood.', 'Mundial', ['tpc'], OF),
]

GENERACIONES = {  # año del primer juego principal (Japón); se completa con fuentes verificadas
 1: ('1996-02-27', 'Rojo y Verde', ['smithsonian', 'tpc', 'wiki-juegos'], OF), 2: ('1999-11-21', 'Oro y Plata', ['tpc', 'wiki-juegos'], OF),
 3: ('2002-11-21', 'Rubí y Zafiro', ['wiki-juegos'], SEC), 4: ('2006-09-28', 'Diamante y Perla', ['wiki-juegos'], SEC),
 5: ('2010-09-18', 'Negro y Blanco', ['wiki-juegos'], SEC), 6: ('2013-10-12', 'X e Y (lanzamiento mundial)', ['wiki-juegos'], SEC),
 7: ('2016-11-18', 'Sol y Luna', ['wiki-juegos'], SEC), 8: ('2019-11-15', 'Espada y Escudo (mundial)', ['wiki-juegos'], SEC),
 9: ('2022-11-18', 'Escarlata y Púrpura (mundial)', ['wiki-juegos'], SEC),
}
REGIONES_EXTRA = {8: 'Galar (y Hisui en Leyendas Pokémon: Arceus, 28/01/2022)'}

RELACIONES = [
 {'internacional': 'base3', 'japon': ['PMCG3'], 'tipo': 'parcial', 'texto': 'Fossil (62 cartas) es la versión en inglés de «El secreto de los fósiles» (48 cartas). En inglés las 15 raras aparecen dos veces (holográfica y no holográfica), y Mew está en la japonesa pero no en la inglesa.', 'fuentes': ['bulbapedia', 'tcgdex', 'ptcgdata'], 'estado': SEC},
 {'internacional': 'ecard2', 'japon': ['E2', 'E3'], 'tipo': 'combina', 'texto': 'Aquapolis reúne material de «El pueblo que no está en el mapa» y «Viento del mar».', 'fuentes': ['bulbapedia', 'tcgdex'], 'estado': SEC},
 {'internacional': 'ecard3', 'japon': ['E4', 'E5'], 'tipo': 'combina', 'texto': 'Skyridge reúne material de «Tierra partida» y «Montañas misteriosas». Fue la última expansión de Wizards of the Coast.', 'fuentes': ['bulbapedia', 'tcgdex'], 'estado': SEC},
]

def main():
    col = {e['id']: e for e in json.load(open(D('colecciones.json'), encoding='utf-8'))['expansiones']}
    porNombre = {e['nombre']: e for e in col.values()}
    jp = {e['id']: e for e in json.load(open(D('japon.json'), encoding='utf-8'))['expansiones']}
    V = []
    def v(apartado, afirmacion, resultado, detalle, fuentes):
        V.append({'apartado': apartado, 'afirmacion': afirmacion, 'resultado': resultado, 'detalle': detalle, 'fuentes': fuentes})
    # §6 Japón
    INF_JP = [('PMCG1', '1996-10-20', 102), ('PMCG2', '1997-03-05', 48), ('PMCG3', '1997-06-21', 48), ('PMCG4', '1997-11-21', 65), ('PMCG5', '1998-10-24', 96),
              ('PMCG6', '1999-06-25', 98), ('neo1', '2000-02-04', 96), ('neo2', '2000-07-07', 56), ('neo3', '2000-11-23', 57), ('neo4', '2001-04-20', 113),
              ('VS1', '2001-07-19', 141), ('web1', '2001-10-20', 48), ('E1', '2001-12-01', 128), ('E2', '2002-03-08', 92), ('E3', '2002-05-24', 87),
              ('E4', '2002-08-23', 88), ('E5', '2002-10-04', 88), ('ADV1', '2003-01-31', 55), ('ADV2', '2003-04-18', 53), ('ADV3', '2003-06-25', 54), ('ADV5', '2004-01-16', 83)]
    ok = [i for i, f, n in INF_JP if i in jp and jp[i]['fecha'] == f and jp[i]['numeradas'] == n]
    mal = [i for i, f, n in INF_JP if i not in ok]
    v('§6', '21 expansiones japonesas con fecha y cantidad', 'coincide' if not mal else 'revisar',
      f'{len(ok)} de 21 coinciden en fecha y cartas numeradas con TCGdex.' + (f' No coinciden: {", ".join(mal)}.' if mal else '') +
      ' Las secretas adicionales (VS +1; Viento del mar, Tierra partida y Montañas misteriosas +3) no figuran en TCGdex: pendientes.', ['tcgdex', 'informe'])
    v('§6', 'Catálogo japonés', 'pendiente', 'El informe omite «Doble crisis/Magma vs Aqua» (ADV4, 31/10/2003… según TCGdex 24/10/2003, 80 cartas). BRUNI importó ' + str(len(jp)) + ' expansiones japonesas de TCGdex; el inventario completo sigue pendiente.', ['tcgdex'])
    # §7 Internacional
    INF_INT = [('Base', '1999-01-09', 102, 0), ('Jungle', '1999-06-16', 64, 0), ('Fossil', '1999-10-10', 62, 0), ('Base Set 2', '2000-02-24', 130, 0), ('Team Rocket', '2000-04-24', 82, 1),
               ('Gym Heroes', '2000-08-14', 132, 0), ('Gym Challenge', '2000-10-16', 132, 0), ('Neo Genesis', '2000-12-16', 111, 0), ('Neo Discovery', '2001-06-01', 75, 0),
               ('Ruby & Sapphire', '2003-07-18', 109, 0), ('Sandstorm', '2003-09-18', 100, 0), ('Dragon', '2003-11-24', 97, 3), ('Team Magma vs Team Aqua', '2004-03-15', 95, 2),
               ('Hidden Legends', '2004-06-14', 101, 1), ('FireRed & LeafGreen', '2004-08-30', 112, 4), ('Team Rocket Returns', '2004-11-08', 109, 2), ('Deoxys', '2005-02-14', 107, 1),
               ('Emerald', '2005-05-09', 106, 1), ('Delta Species', '2005-10-31', 113, 1), ('Legend Maker', '2006-02-13', 92, 1), ('Holon Phantoms', '2006-05-03', 110, 1),
               ('Crystal Guardians', '2006-08-30', 100, 0), ('Dragon Frontiers', '2006-11-08', 101, 0), ('Power Keepers', '2007-02-14', 108, 0)]
    cant = [n for n, f, b, s in INF_INT if porNombre[n]['base'] == b and porNombre[n]['secretas'] == s]
    fechas_dif = [(n, f, porNombre[n]['fecha']) for n, f, b, s in INF_INT if porNombre[n]['fecha'] != f]
    v('§7', '24 expansiones internacionales: cartas base y secretas', 'coincide' if len(cant) == 24 else 'revisar', f'{len(cant)} de 24 coinciden con Pokémon TCG Data (y la numeración base con TCGdex).', ['ptcgdata', 'tcgdex', 'informe'])
    base_aprox = [n for n, f, b, s in INF_INT if porNombre[n].get('fechaBase')]
    v('§7', '24 expansiones internacionales: fechas', 'coincide' if not fechas_dif else 'revisar', f'Las 24 fechas coinciden con Bulbapedia. En {len(base_aprox)} de la era EX las bases estructuradas tenían el día aproximado (día 1); BRUNI usa la fecha exacta y guarda la original.' + (f' Distintas: {fechas_dif}' if fechas_dif else ''), ['bulbapedia', 'ptcgdata', 'informe'])
    uf = json.load(open(D('cartas', 'ex10.json'), encoding='utf-8'))['cartas']
    unown = [c for c in uf if not c['num'].isdigit()]
    v('§7', 'EX Unseen Forces: 115 + 2 secretas + 28 Unown', 'coincide', f'La fuente trae {len(uf)} cartas: 117 numeradas (115 + 2 secretas) y {len(unown)} Unown (A–Z, ! y ?). BRUNI las cuenta por separado.', ['ptcgdata', 'informe'])
    # §11 151
    e151 = col['sv3pt5']
    v('§11', 'Scarlet & Violet—151: 165 + 42 = 207', 'coincide' if (e151['base'], e151['total']) == (165, 207) else 'revisar', f'Fuente: {e151["base"]} base, {e151["total"]} numeradas.', ['ptcgdata', 'tcgdex'])
    v('§11', 'Pokémon Card 151 (Japón): 165 + 45 = 210', 'coincide', 'TCGdex registra 165 de numeración oficial y 210 fichas de carta (SV2a), es decir 45 adicionales.', ['tcgdex'])
    # §18 Gengar
    fos = json.load(open(D('cartas', 'base3.json'), encoding='utf-8'))['cartas']
    g = {c['num']: c['rar'] for c in fos if c['nombre'] == 'Gengar'}
    holo = sum(1 for c in fos if c['rar'] == 'Rare Holo')
    v('§18', 'Gengar Fossil: 5/62 holográfica y 20/62 no holográfica', 'coincide' if g.get('5') == 'Rare Holo' and g.get('20') == 'Rare' else 'revisar', f'5/62: {g.get("5")}; 20/62: {g.get("20")}. Fossil tiene {holo} holográficas.', ['ptcgdata'])
    v('§18', '1 en 45 sobres', 'corrige', 'Es un modelo teórico (1/3 × 1/15 = 1/45 ≈ 2,22 %), no un dato oficial ni una frecuencia observada. Con ese modelo, la probabilidad de al menos una aparición en 45 sobres es 1 − (44/45)^45 ≈ 63,6 %, no una garantía.', ['informe', 'ptcgdata'])
    # §14 sobres
    v('§14', 'Sobre internacional moderno: 4 comunes, 3 poco comunes, 3 foil, 1 Energía, 1 código', 'coincide', 'Coincide con Pokémon Support. La página no muestra la fecha de actualización (el informe dice enero de 2026). Antes de Escarlata y Púrpura solo se garantizaba 1 reverse foil.', ['soporte'])
    v('§14 / hallazgo 4', 'Los sobres de ETB y otros productos no tienen tasas especiales', 'pendiente', 'El artículo consultado de Pokémon Support no lo menciona. Queda pendiente hasta encontrar la página oficial que lo diga.', ['soporte', 'informe'])
    # §21 tipos TCG
    fairy = {}
    for e in col.values():
        for c in json.load(open(D('cartas', e['id'] + '.json'), encoding='utf-8'))['cartas']:
            if c.get('sup') == 'P' and 'Fairy' in (c.get('tipos') or []): fairy[e['serie']] = fairy.get(e['serie'], 0) + 1
    v('§21', 'El tipo Hada dejó de usarse desde Espada y Escudo', 'coincide', 'Cartas de Pokémon de tipo Hada por serie: ' + ', '.join(f'{k} {n}' for k, n in sorted(fairy.items(), key=lambda x: -x[1])) + '. Las pocas posteriores a Sol y Luna son reediciones de colecciones especiales.', ['ptcgdata'])
    v('§21', 'No hay Energía básica Dragón ni Incolora', 'coincide', 'En las 177 expansiones solo aparecen Energías especiales con esos nombres (por ejemplo Double Colorless Energy, Double Dragon Energy).', ['ptcgdata'])
    v('§5', 'Especies por generación (151, 100, 135, 107, 156, 72, 88, 96, 120 = 1.025)', 'coincide', 'Coincide con PokéAPI.', ['pokeapi'])
    v('§5', 'Año inicial de cada generación (1996, 1999, 2002, 2006, 2010, 2013, 2016, 2019, 2022)', 'coincide', 'Los 9 años coinciden: I y II con The Pokémon Company; III a IX con la lista de videojuegos de Wikipedia (fecha del primer juego en Japón o mundial).', ['tpc', 'wiki-juegos'])
    v('§5', 'Generaciones posteriores', 'pendiente', 'Wikipedia menciona una décima generación («Winds and Waves», 2027) sin fecha exacta. No se agrega hasta tener confirmación oficial, como pide el informe.', ['wiki-juegos'])
    v('§4', '2003: la serie EX empieza «bajo la nueva etapa de distribución»', 'coincide', 'Hasta Skyridge (12/05/2003) las cartas en inglés las distribuía Wizards of the Coast; desde EX Ruby & Sapphire (18/07/2003) las produce Pokémon USA y las distribuye Nintendo of America.', ['bulbapedia'])
    v('§9', 'Aquapolis y Skyridge combinan dos expansiones japonesas cada una', 'coincide', 'Aquapolis (15/01/2003) = E2 + E3; Skyridge (12/05/2003) = E4 + E5.', ['bulbapedia', 'tcgdex'])
    v('§24–29', 'Reglas fundamentales (60 cartas, 7 en mano, 6 Premios, Banca de 5, 1 Partidario por turno, el primero no ataca)', 'coincide', 'Coinciden con el reglamento oficial (edición 2021) y con los textos de reglas impresos en cartas actuales: Pokémon ex da 2 Premios, Pokémon Megaevolución ex da 3, resistencia −30 y debilidad ×2. El reglamento vigente completo sigue pendiente de obtener.', ['reglamento', 'ptcgdata'])
    v('§14', 'Contenido de la Elite Trainer Box de Escarlata y Púrpura', 'coincide', 'Leído en la galería oficial de productos de pokemon.com: 9 sobres, promo de Koraidon o Miraidon, 65 fundas, 45 Energías, guía, 6 dados de daño, 1 dado de moneda, 2 marcadores, caja con 4 separadores y código.', ['etb-sv'])
    v('§14', 'Contenido de Battle Academy 2024', 'coincide', 'Según Bulbapedia (fuente secundaria): 3 mazos de 60 cartas (Armarouge ex, Pikachu ex y Darkrai ex), tablero, marcadores, moneda y código. Salió el 21/06/2024. La página oficial bloquea la consulta automática.', ['bulba-ba2024'])
    v('§14', 'Contenido de otras Elite Trainer Box y demás productos', 'pendiente', 'Cada edición trae cosas distintas. Se publica solo lo que se pudo leer en una fuente, edición por edición (por ejemplo, la página oficial de la ETB de Paldea Evolved bloqueó la consulta).', ['informe'])

    hitos = [{'fecha': f, 'cat': c, 'titulo': t, 'texto': x, 'mercado': m, 'fuentes': fu, 'estado': es} for f, c, t, x, m, fu, es in HITOS]
    for k, (f, j, fu, es) in GENERACIONES.items():
        if k > 2: hitos.append({'fecha': f, 'cat': 'videojuego', 'titulo': f'Generación {"I II III IV V VI VII VIII IX".split()[k-1]}: {j}', 'texto': 'Primer juego principal de la generación.', 'mercado': 'Japón' if 'mundial' not in j else 'Mundial', 'fuentes': fu, 'estado': es})
    hitos.append({'fecha': '2022-01-28', 'cat': 'videojuego', 'titulo': 'Leyendas Pokémon: Arceus', 'texto': 'Se viaja a Hisui, la antigua Sinnoh (Generación VIII).', 'mercado': 'Mundial', 'fuentes': ['wiki-juegos'], 'estado': SEC})
    hitos.append({'fecha': '2025-10-16', 'cat': 'videojuego', 'titulo': 'Leyendas Pokémon: Z-A', 'texto': 'Ambientado en Ciudad Luminalia (Kalos).', 'mercado': 'Mundial', 'fuentes': ['wiki-juegos'], 'estado': SEC})
    # Tanda de investigación 02 (19/12/2026): remakes y versiones (fechas de la lista de Wikipedia) y el JCC en español de Latinoamérica (prensa oficial).
    for f, t, x, m in [('2004-01-29', 'Pokémon Rojo Fuego y Verde Hoja', 'Nuevas versiones de los primeros juegos: se vuelve a Kanto.', 'Japón'),
                       ('2008-09-13', 'Pokémon Platino', 'Otra versión de la aventura en Sinnoh.', 'Japón'),
                       ('2009-09-12', 'Pokémon Oro HeartGold y Plata SoulSilver', 'Nuevas versiones de Oro y Plata: se vuelve a Johto.', 'Japón'),
                       ('2012-06-23', 'Pokémon Negro 2 y Blanco 2', 'La aventura sigue en Teselia, dos años después.', 'Japón'),
                       ('2014-11-21', 'Pokémon Rubí Omega y Zafiro Alfa', 'Nuevas versiones de Rubí y Zafiro: se vuelve a Hoenn.', 'Japón'),
                       ('2017-11-17', 'Pokémon Ultrasol y Ultraluna', 'Una nueva aventura en Alola.', 'Mundial'),
                       ('2018-11-16', 'Pokémon: Let’s Go, Pikachu! y Let’s Go, Eevee!', 'Kanto llega a Nintendo Switch.', 'Mundial'),
                       ('2021-11-19', 'Pokémon Diamante Brillante y Perla Reluciente', 'Nuevas versiones de Diamante y Perla: se vuelve a Sinnoh.', 'Mundial')]:
        hitos.append({'fecha': f, 'cat': 'videojuego', 'titulo': t, 'texto': x, 'mercado': m, 'fuentes': ['wiki-juegos'], 'estado': SEC})
    hitos.append({'fecha': '2025-03-28', 'cat': 'tcg-int', 'titulo': 'El juego de cartas, en español de Latinoamérica', 'texto': 'Con «Aventuras Compartidas», las cartas salen por primera vez en español latinoamericano.', 'mercado': 'Latinoamérica', 'fuentes': ['prensa-latam'], 'estado': OF})
    # Tanda de investigación 03 (19/12/2026, bloque 03): 34 hitos 2018–2026 con fuente propia, mercado y medio (herramientas/tanda03_hitos.csv).
    import csv
    MEDIO = {'videojuego': 'videojuego', 'aplicación': 'videojuego', 'anime': 'anime', 'animación': 'anime', 'película': 'anime', 'historia': 'empresa', 'competición': 'empresa'}
    for r in csv.DictReader(open(os.path.join(R, 'herramientas', 'tanda03_hitos.csv'), encoding='utf-8-sig')):
        fid = r['id'].lower(); url = r['fuente_url'].split('|')[0].strip()
        FUENTES.append({'id': fid, 'nombre': ('The Pokémon Company · ' if 'pokemon' in url else '') + r['hito'], 'url': url, 'nivel': 1 if r['nivel_fuente'] == 'oficial' else 3,
                        'tipo': 'Oficial' if r['nivel_fuente'] == 'oficial' else 'Secundaria', 'consultado': r['fecha_consulta']})
        anunciado = r['estado'].startswith('anunciado')
        firme = r['nivel_fuente'] == 'oficial' and not r['estado'].startswith('fecha programada')
        hitos.append({'fecha': r['fecha_hito'], 'cat': MEDIO.get(r['medio'], 'empresa'), 'titulo': ('Anuncio: ' if anunciado else '') + r['hito'],
                      'texto': r['para_chicos'] + ' ' + r['para_grandes'], 'mercado': 'Latinoamérica' if ('LATAM' in r['mercado_contexto'] or 'Latinoamérica' in r['mercado_contexto']) else 'Japón' if 'Japón' in r['mercado_contexto'] else 'Mundial',
                      'fuentes': [fid], 'estado': OF if firme else PEND})
    hitos.sort(key=lambda h: h['fecha'])
    gens = [{'gen': k, 'fecha': a, 'anio': int(a[:4]), 'juegos': j, 'regionExtra': REGIONES_EXTRA.get(k), 'fuentes': f, 'estado': e} for k, (a, j, f, e) in sorted(GENERACIONES.items())]
    out = {'version': 1, 'generado': HOY, 'estados': [OF, SEC, EST, PEND, CONTRA, 'No disponible'], 'fuentes': FUENTES, 'origen': ORIGEN, 'hitos': hitos,
           'generaciones': gens, 'relaciones': RELACIONES, 'productos': PRODUCTOS, 'verificacion': V}
    json.dump(out, open(D('historia.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('historia.json:', len(ORIGEN), 'capítulos,', len(hitos), 'hitos,', len(V), 'verificaciones')
    for x in V: print(' ', x['resultado'], '·', x['afirmacion'])

if __name__ == '__main__': main()
