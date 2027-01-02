"""Worker de sincronización (worker/index.js) con D1 simulada en SQLite de Node."""
import json, pathlib, shutil, subprocess
import pytest

RAIZ = pathlib.Path(__file__).resolve().parent.parent


@pytest.mark.skipif(not shutil.which("node"), reason="requiere Node")
def test_worker_sync():
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "worker_prueba.mjs")], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    assert o["sinDB"] == [200, {"activa": False}]
    assert o["estado"] == [200, {"activa": True}]
    assert o["sinToken"] == 401
    assert o["vacio"] == [200, {"claves": {}}]
    assert o["sube"] == 200 and o["vieja"] == 409
    assert o["baja"] == [200, {"t": 10, "partes": ["1g.abc", "def="]}]
    assert o["nueva"] == 200 and o["baja2"] == {"t": 11, "partes": ["xyz"]}
    assert o["lista"] == {"claves": {"perfil": 11}}
    assert o["otraCuenta"] == {"claves": {}}          # otra persona no ve nada
    assert o["malaClave"] == 400 and o["malosDatos"] == 400
    assert o["guardaToken"] == 0                      # en la base no queda el token, solo su SHA-256
    # versión 2 (Etapa 2): revisiones numeradas por el servidor, escritura condicionada a la base
    assert o["v2vacio"] == {"revs": {}}
    assert o["v2primera"] == [200, {"ok": True, "rev": 1}]
    assert o["v2baseVieja"][0] == 409 and o["v2baseVieja"][1]["rev"] == 1
    assert o["v2segunda"] == [200, {"ok": True, "rev": 2}]
    assert o["v2baja"] == [200, {"rev": 2, "partes": ["2g.ccc", "ddd"]}]
    assert o["v2lista"] == {"revs": {"registro": 2}}
    assert o["v2carrera"] == [200, 409]                # dos equipos con la misma base: entra solo uno
    assert o["v2trasCarrera"]["rev"] == 3 and len(o["v2trasCarrera"]["partes"]) == 1
    assert o["v2partesViejas"] == 2                     # se guarda la revisión anterior (lectores en curso), no todas
    assert o["v2baseInvalida"] == 400 and o["v2baseTexto"] == 400
    assert o["v2otraCuenta"] == {"revs": {}} and o["v2otraCuentaLee"] == 404
    assert o["v1bloqueada"] == 410 and o["v1lecturaOk"] == 200


@pytest.mark.skipif(not shutil.which("node"), reason="requiere Node")
def test_cuentas_y_sugerencias():
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "acceso_prueba.mjs")], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    assert o["yoAbierto"] == {"abierto": True} and o["abiertoSinCuentas"][0] == 200   # sin cuentas, el sitio sigue abierto
    assert o["codigoMalo"] == 403 and o["segundoAdmin"] == 409
    assert o["adminCreado"] == [200, "dueno", "admin", True]                           # cookie HttpOnly, Secure, SameSite
    assert o["paginaSinSesion"][0] == 302 and "/ingresar" in o["paginaSinSesion"][1]
    assert o["datosSinSesion"] == 401 and o["paginaConSesion"][0] == 200
    assert o["formularioAjeno"] == 400
    assert o["creadas"] == [200, ["ana", "beto"], True] and o["repetida"] == 409 and o["nombreMalo"] == 400
    assert o["anaIngresa"] == [200, {"usuario": "ana", "rol": "usuario"}] and o["anaNoEsAdmin"] == 403
    assert o["sugerencia"] == 200 and o["sugerenciaVacia"] == 400 and o["sugerenciaSinSesion"] == 401
    assert o["adminLee"] == [["ana", "Agregar más recetas de pescado", "recetas", 0]] and o["anaNoLee"] == 403
    assert o["leida"] == 1
    assert o["cambiaMala"] == 403 and o["cambia"] == 200 and o["sesionViejaCae"] == 401 and o["conNueva"] == 200
    assert o["betoFuera"] == [401, 401] and o["noAutoDesactiva"] == 400 and o["reinicio"] == [200, 200]
    assert o["fallos"][-1] == 429 and o["bloqueadoAunConBuena"] == 429
    assert o["salir"] == [200, True, 401]
    assert o["sinClavesLegibles"] is True and o["syncSigue"] == 200


@pytest.mark.skipif(not shutil.which("node"), reason="requiere Node")
def test_receta_desde_enlace():
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "receta_prueba.mjs")], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    assert o["n"] == 1 and o["sin"] == 0                                   # JSON-LD dentro de @graph; el bloque roto se ignora
    assert o["r"] == {"nombre": "Porotos con riendas", "porciones": 4, "ingredientes": ["250 g de porotos", "150 g de tallarines", "1 zapallo & sal"],
                      "pasos": ["Remoja los porotos.", "Cuece 40 minutos."], "minutos": 80, "fuente": "https://ejemplo.cl/r", "autor": "Ana"}


def test_prueba_de_fotos():
    """Fotos de recetas (Workers AI): solo admin, se guardan y no se regeneran, máximo 20 nuevas al día."""
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "fotos_prueba.mjs")], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    assert o["lista"] == 3 and o["primera"] == [200, "JPEG1"] and o["guardada"] == [200, "JPEG1"] and o["nueva"] == [200, "JPEG2"]
    assert o["noExiste"] == 404 and o["sinSesion"] == 403 and o["admin"] == [200, "JPEG3"]
    assert o["tope"] == 429 and o["llamadas"] == 20


def test_fotos_diarias_y_aprobacion():
    """Fotos REALES buscadas por los componentes del nombre, revisadas solas; quedan las 3 mejores y el admin elige (IA apagada)."""
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "fotos_reales_prueba.mjs")], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    # "Albóndigas ... con puré de papas y brócoli": 3 componentes, el puré incluido
    assert [p["es"] for p in o["plato"]["partes"]] == ["albondigas de pavo en salsa de tomate", "pure de papas", "brocoli"]
    assert o["plato"]["tipo"] == "plato" and o["plato"]["faltan"] == []
    assert o["tildes"] == ["Albóndigas de pavo en salsa de tomate", "puré de papas", "brócoli"]
    assert "mashed potatoes" in o["prompt"] and "separate" in o["prompt"]
    assert o["busquedas"][0] == "turkey meatballs tomato sauce mashed potatoes broccoli" and o["busquedas"][-1] == "albondigas de pavo en salsa de tomate"
    # cron: sin IA; busca en Pexels (con clave), Openverse y Commons; filtra licencias no comerciales, logos y fotos chicas
    assert o["llamadas"] == {"flux": 0, "vision": 4, "agree": 1} and o["lote1"]["auto"] == 0
    assert set(o["hosts"]) == {"api.pexels.com", "api.openverse.org", "commons.wikimedia.org", "img"} and o["hosts"]["img"] == 4
    assert o["sinSesion"] == 401
    alb, nada = o["pend"]["recetas"]
    assert alb[:3] == ["t:albondigas", "pendiente", ["Albóndigas de pavo en salsa de tomate", "puré de papas", "brócoli"]]
    assert alb[3] == [["Pexels", "Licencia de Pexels", "Ana Pérez", True, "Revisión automática: todo visible, 9/10"],
                      ["Openverse · flickr", "CC BY-SA 2.0", "Luis", False, "Revisión automática: no se ve: puré de papas, brócoli"],
                      ["Openverse · wikimedia", "CC0", "autor sin nombre", False,
                       "Revisión automática: no se ve: Albóndigas de pavo en salsa de tomate, puré de papas, brócoli; poco apetitosa (4/10)"]]
    assert nada == ["t:nada", "sin_real", ["Pantrucas"], []] and o["lote2"]["conFoto"] == 0 and o["pend"]["auto"] == []
    assert o["pend"]["hoy"]["imagenes"] == 0 and o["pend"]["hoy"]["revisiones"] == 4
    # el admin elige → queda fija con crédito
    assert o["aprobar"][1]["credito"] == "Foto: Ana Pérez · Licencia de Pexels · Pexels" and o["img"] == [200, "image/jpeg"]
    assert o["mapa"]["creditos"] == {"t:albondigas": "Foto: Ana Pérez · Licencia de Pexels · Pexels"}
    assert o["lote3"]["revisadas"] == 1 and o["iaManual"][0] == 200 and o["iaManual"][1]["revision"]["ok"] is True
    assert o["quitar"] == 200 and o["imgQuitada"] == 404 and o["lote4"].get("sinPresupuesto") is True


def test_fotos_ia_piloto_con_ficha_visual():
    """Piloto de fotos con IA: ficha visual por receta, hasta 3 intentos con correcciones, calidad sobre 100, el admin elige."""
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "fotos_ia_prueba.mjs")], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    f = o["ficha"]
    # ficha: 1 porción de 4, lo de adentro no se muestra, nada de adornos que no están en la receta
    assert f["serving_count"] == 4 and f["recipe_structure"] == "plato"
    assert [c["es"] for c in f["main_components"]] == ["Albóndigas de pollo", "puré de papa"]
    assert {"en": "egg", "como": "interno"} in f["hidden_ingredients"] and {"en": "salt", "como": "no_visible"} in f["hidden_ingredients"]
    assert "lemon wedges" in f["prohibited_ingredients"] and "fresh parsley" in f["prohibited_ingredients"]
    assert next(x for x in f["visible_ingredients"] if x["en"] == "ground chicken")["g"] == 125
    assert "no grill marks" in f["positive_prompt"] and "single serving" in f["positive_prompt"]
    # piloto: albóndigas pasa en el 2.º intento (con las correcciones del 1.º); salmón usa los 3 y queda para el admin
    assert o["lote1"]["intentos"] == 2 and o["lote2"]["intentos"] == 3 and o["lote3"]["terminado"] is True
    assert o["llamadas"] == {"flux2": 5, "vision": 5, "agree": 1}
    assert o["prompts"][0] == ["1024", "816", False, False, False] and o["prompts"][1] == ["1024", "816", True, True, True]
    assert o["ia"]["pilotoTotal"] == 2 and o["ia"]["pilotoHechas"] == 2 and o["ia"]["enRevision"] == 2 and o["ia"]["puntajePromedio"] == 75
    alb, sal = o["recetas"]
    assert alb["log"] == [[1, 70, False, ["alimentos que no están en la receta: lemon wedges"]], [2, 94, True, []]]
    assert alb["cands"][0] == [91, "Calidad 94/100: pasa"]
    assert sal["etapa"] == "revision_manual" and sal["cands"][0][1] == "Calidad 70/100: bajo el mínimo de 90"
    # aprobar deja la foto fija y conserva el historial (auditoría); configuración y regenerar con nota
    assert o["aprobar"][1]["credito"] == "Imagen generada con IA (Workers AI · FLUX.2 klein)" and o["etapaAlb"] == "aprobada" and o["auditoria"] == 2
    assert o["configMala"] == 400 and o["config"]["umbral"] == "85"
    assert o["regenerar"]["hechos"] == 3 and o["notaEnPrompt"] is True and o["neuronas"]["agotado"] is False
    # prompt del propietario (CSV) se usa tal cual, con las correcciones agregadas al final
    assert o["promptPropio"] == [True, True]
    # foto subida por el propietario: queda aprobada con su crédito; se rechaza lo que no es imagen o receta desconocida
    assert o["subir"][0] == 200 and o["subir"][1]["credito"] == "Imagen generada con IA (ChatGPT) por el propietario"
    assert o["subirMalo"] == 400 and o["subirNoExiste"] == 404 and o["fotoSubida"] == [200, "image/jpeg"]
    # limpieza única: queda solo la foto subida por el propietario; lo demás aprobado vuelve a revisión
    L = o["limpieza"]
    assert L["ok"] == [["t:otra", "Imagen generada con IA (ChatGPT) por el propietario"]]
    assert L["auto"] == 0 and L["reales"] == 0 and L["ia"] is True and L["modo"] == "piloto" and L["etapaAlb"] == "revision_manual"
    assert o["configReales"] == 400
    # referencia de estilo: una foto del propietario del mismo tipo de plato va como imagen de entrada
    assert o["refs"] == [["salmon-arroz-brocoli.jpg", 6]] * 3
    # fallas: respaldo con FLUX.1 schnell, error visible, "limit" no agota el día; si todo falla la receta vuelve a la cola
    assert o["respaldo"]["hechos"] >= 1 and o["respaldoLic"] == "FLUX.1 schnell"
    assert "FLUX.2 klein con referencia: 3010" in o["errorVisible"]["mensaje"] and "sin referencia" in o["errorVisible"]["mensaje"]
    assert o["errorVisible"]["receta"] == "t:sal" and o["agotadoTrasError"] is False
    assert o["todoFalla"][0] == 429 and "Detalle: FLUX.2 klein" in o["todoFalla"][1]["error"] and o["salEnCola"] == 0
    assert "no trae una imagen (campos: foo)" in o["loteError"]["error"] and "FLUX.1 schnell: 5000" in o["loteError"]["error"]
    assert o["vacia"] == 0
    assert o["agotadoCuota"] is True and o["cuota"]["procesadas"] == 0
    # modo OpenAI: de pago, apagado sin clave y con tope US$ 0; 1 imagen por receta con la referencia; topes y errores a la vista
    assert o["oaSinClave"][0] == 400 and "OPENAI_API_KEY" in o["oaSinClave"][1]["error"] and o["oaModo"] == 200
    assert o["oaApagado"]["procesadas"] == 0 and "tope de gasto" in o["oaApagado"]["freno"] and o["oaMalo"] == 400
    assert o["oaTopes"]["oa_tope_usd"] == "0.05" and o["oaTopes"]["oa_tope_dia"] == "5" and o["oaTopes"]["oa_calidad"] == "low"
    assert o["oaLote"]["procesadas"] == 1 and o["oaLote"]["intentos"] == 1 and o["oaCand"] == [["t:alb", 90, "gpt-image-2"]]
    assert o["oaPanel"]["clave"] is True and o["oaPanel"]["hoy"] == 1 and o["oaPanel"]["usd"] == 0.02
    assert o["oaTope"][0] == 429 and "tope de gasto" in o["oaTope"][1]["error"]
    assert o["oaError"][0] == 429 and "OpenAI 401: Incorrect API key" in o["oaError"][1]["error"] and o["oaRequeue"] == 0
    assert o["oaOtra"]["procesadas"] == 1 and o["oaAprobar"]["credito"] == "Imagen generada con IA (OpenAI · gpt-image-2)"
    assert o["oaGasto"] == {"n": 2, "usd": 0.04} and len(o["oaLlamadas"]) == 3
    assert all(x["url"].endswith("/v1/images/edits") and x["auth"] == "Bearer sk-prueba" and x["size"] == "1536x1024" and x["fmt"] == "jpeg"
               and x["quality"] == "low" and x["ref"] for x in o["oaLlamadas"])


@pytest.mark.skipif(shutil.which("node") is None, reason="node no instalado")
def test_dictado_libre_de_comidas_y_compras():
    """Dictado libre (worker/dictado.js): el modelo solo ordena por comida, con los gramos que la persona dijo; compras
    aparte; sin gramos inventados; tope gratis del día y sesión obligatoria cuando hay cuentas."""
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "dictado_prueba.mjs")], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    assert o["lineas"].splitlines() == [
        "Desayuno: 2 tostadas de pan integral, huevo (130 g), 2 hojitas de lechuga, 1 cucharadita de café descafeinado, leche (70 g)",
        "Colación: nectarín (200 g)",
        "Almuerzo: 1 tacita de tallarines, garbanzos en conserva (230 g), lechuga (50 g), cebollín",
        "Snack: pan integral (100 g), 1 chilenito con manjar"]                     # "15:30" → Snack; sin coma dentro del nombre
    chil = o["limpia"]["comidas"][3]["alimentos"][1]
    assert chil["kcal_dichas"] == 450 and chil["gramos"] is None                    # las calorías que dijo, no gramos inventados
    assert o["limpia"]["compras"] == [
        {"producto": "huevos", "cantidad": 180, "unidad": "un", "precio_total": 28000, "peso_unidad_g": 62.5},
        {"producto": "papas", "cantidad": 25, "unidad": "kg", "precio_total": 14000, "peso_unidad_g": None}]
    assert o["r1"][0] == 200 and o["r1"][2] == 2 and o["r1"][3] == ["comer pan con huevo más tarde", "hacer deporte en un rato"]
    assert o["llamada"] == [True, True, True, True]                                # modelo, JSON con esquema, texto tal cual
    assert o["texto"] == 200 and o["basura"] == 422 and o["falla"] == 502 and o["corto"] == 400 and o["largo"] == 413
    assert o["uso"] == [["dictado", 3, 451]]                                       # neuronas según los tokens usados
    assert o["tope"] == [429, True] and o["sinSesion"] == 401
