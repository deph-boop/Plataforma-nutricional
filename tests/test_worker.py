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
