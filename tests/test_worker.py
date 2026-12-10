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
    """Fotos: 3 opciones con IA que muestran cada componente del nombre, revisor automático y aprobación fija."""
    r = subprocess.run(["node", "--no-warnings", str(RAIZ / "tests" / "fotos_reales_prueba.mjs")], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    o = json.loads(r.stdout.strip().splitlines()[-1])
    # "Albóndigas ... con puré de papas y brócoli": 3 porciones separadas, el puré incluido
    assert [p["es"] for p in o["plato"]["partes"]] == ["albondigas de pavo en salsa de tomate", "pure de papas", "brocoli"]
    assert o["plato"]["tipo"] == "plato" and o["plato"]["faltan"] == []
    assert o["tildes"] == ["Albóndigas de pavo en salsa de tomate", "puré de papas", "brócoli"]
    assert "mashed potatoes" in o["prompt"] and "separate" in o["prompt"] and "top-down" in o["prompt"] and "no text" in o["prompt"]
    # cron: 3 opciones FLUX + 3 revisiones (licencia de Meta aceptada 1 vez) → la mejor se aprueba sola
    assert o["lote1"]["auto"] == 1 and o["llamadas1"] == {"flux": 3, "sdxl": 0, "vision": 3, "agree": 1}
    assert o["lote2"]["auto"] == 0 and o["sinSesion"] == 401
    assert o["pend"]["recetas"] == [["t:salmon", ["Salmón al horno", "camote", "espárragos"],
        [[True, "FLUX.1 schnell", False, "Revisión automática: no se ve: camote"]] * 3]]
    assert o["pend"]["auto"] == ["t:albondigas"] and o["pend"]["aprobadasSolas"] == 1
    assert o["pend"]["hoy"] == {"imagenes": 6, "revisiones": 6, "neuronas": 423, "presupuesto": 8000, "agotado": False}
    # pasado el tope planificado para FLUX se usa SDXL-Lightning; respuesta confusa del revisor → a mano
    assert o["sdxl"] == [3, [["SDXL-Lightning", "El revisor no respondió claro; revisar a mano."]] * 3] and o["candPng"] == [200, "image/png"]
    assert o["aprobarMano"][1]["credito"] == "Imagen generada con IA (Workers AI · FLUX.1 schnell)"
    assert o["quitar"] == 200 and o["imgQuitada"] == 404 and list(o["mapa"]["creditos"]) == ["t:salmon"] and o["img"] == [200, "image/jpeg"]
    # tramo gratis agotado de verdad → se marca y no se gasta nada más ese día
    assert o["lote4"]["conFoto"] == 0 and o["lote5"].get("sinPresupuesto") is True and o["externas"] == 0
