"""Pruebas de la base SQLite construida desde la app v1.4.

Ejecutar desde la raíz:  python3 -m pytest -q tests
Requiere haber subido app/Mi alimentacion v1.4.html (los datos se extraen en una carpeta temporal).
"""
import json
import pathlib
import sqlite3
import subprocess
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_db  # noqa: E402

HTML = ROOT / "app" / "Mi alimentacion v1.4.html"


@pytest.fixture(scope="session")
def built(tmp_path_factory):
    tmp = tmp_path_factory.mktemp("db")
    extracted = tmp / "extracted"
    subprocess.run([sys.executable, str(ROOT / "scripts" / "extract_html_data.py"), str(HTML), str(extracted)],
                   check=True, capture_output=True)
    db = tmp / "test.db"
    stats = build_db.build(str(extracted), str(db))
    con = sqlite3.connect(db)
    con.execute("PRAGMA foreign_keys = ON")
    yield con, stats, extracted
    con.close()


def catalog(extracted):
    return json.loads((extracted / "catalogo.json").read_text(encoding="utf-8"))


def test_all_catalog_items_imported(built):
    con, stats, extracted = built
    assert stats["foods"] == len(catalog(extracted))
    assert stats["products"] == sum(1 for r in catalog(extracted) if r["f"] == "OFF")


def test_unknown_nutrients_are_not_stored_as_zero(built):
    con, _, extracted = built
    cat = catalog(extracted)
    expected_fiber = sum(1 for r in cat if r.get("fi") is not None)
    got = con.execute("SELECT COUNT(*) FROM food_nutrients WHERE nutrient_code='fiber'").fetchone()[0]
    assert got == expected_fiber
    missing = next(r for r in cat if r.get("fi") is None)
    row = con.execute("SELECT amount FROM food_nutrients WHERE food_id=? AND nutrient_code='fiber'",
                      (missing["i"],)).fetchone()
    assert row is None


def test_foreign_keys_are_consistent(built):
    con, _, _ = built
    assert con.execute("PRAGMA foreign_key_check").fetchall() == []


def test_every_recipe_has_ingredients_and_steps(built):
    con, _, _ = built
    assert con.execute(
        "SELECT COUNT(*) FROM recipes r WHERE NOT EXISTS (SELECT 1 FROM recipe_ingredients i WHERE i.recipe_id=r.id)"
    ).fetchone()[0] == 0
    assert con.execute(
        "SELECT COUNT(*) FROM recipes r WHERE NOT EXISTS (SELECT 1 FROM recipe_steps s WHERE s.recipe_id=r.id)"
    ).fetchone()[0] == 0


def test_recipe_nutrition_formula(built):
    """nutriente por porción = Σ(nutriente por 100 g × gramos / 100) / porciones"""
    con, _, _ = built
    rid = con.execute("SELECT id FROM recipes ORDER BY id LIMIT 1").fetchone()[0]
    servings = con.execute("SELECT servings FROM recipes WHERE id=?", (rid,)).fetchone()[0]
    manual = 0.0
    for food_id, grams in con.execute("SELECT food_id, grams FROM recipe_ingredients WHERE recipe_id=?", (rid,)):
        row = con.execute("SELECT amount FROM food_nutrients WHERE food_id=? AND nutrient_code='energy_kcal'",
                          (food_id,)).fetchone()
        manual += row[0] * grams / 100 if row else 0
    view = con.execute("SELECT amount_per_serving FROM recipe_nutrition WHERE recipe_id=? AND nutrient_code='energy_kcal'",
                       (rid,)).fetchone()[0]
    assert view == pytest.approx(manual / servings)


def test_prices_are_positive_and_dated(built):
    con, stats, _ = built
    assert stats["price_observations"] > 0
    assert con.execute("SELECT COUNT(*) FROM price_observations WHERE price_clp<=0 OR observed_date IS NULL").fetchone()[0] == 0


def test_online_prices_not_attributed_to_temuco(built):
    con, _, _ = built
    assert con.execute(
        "SELECT COUNT(*) FROM price_observations WHERE channel='online' AND commune IS NOT NULL").fetchone()[0] == 0


@pytest.mark.parametrize("code,ok", [("7801234567893", False), ("4006381333931", True),
                                     ("96385074", True), ("0021000026326", True), ("abc", False)])
def test_ean_validation(code, ok):
    assert build_db.ean_valid(code) is ok


def test_recipe_images_written(built):
    con, _, _ = built
    for (path,) in con.execute("SELECT image_path FROM recipes WHERE image_path IS NOT NULL"):
        assert (ROOT / path).stat().st_size > 1000


USDA_SR = next((ROOT / "data" / "raw" / "usda_sr").glob("FoodData_Central_*"), None) if (ROOT / "data" / "raw" / "usda_sr").exists() else None


@pytest.mark.skipif(USDA_SR is None, reason="Descarga USDA SR no disponible (ver docs/IMPORT_STATUS.md)")
def test_usda_import_adds_nutrients_and_is_idempotent(built, tmp_path):
    import shutil
    import import_usda
    _, _, extracted = built
    db = tmp_path / "usda.db"
    build_db.build(str(extracted), str(db))
    first = import_usda.run(str(db), str(USDA_SR), "sr", "2018-04")
    second = import_usda.run(str(db), str(USDA_SR), "sr", "2018-04")
    assert first["nutrients_inserted"] > 100000
    assert second["foods_inserted"] == 0 and second["nutrients_inserted"] == 0
    con = sqlite3.connect(db)
    # Un valor ya existente en la app no se sobrescribe; y se agregan vitaminas que antes no existían.
    assert con.execute("SELECT COUNT(*) FROM food_nutrients WHERE nutrient_code='thiamin'").fetchone()[0] > 5000
    assert con.execute("PRAGMA foreign_key_check").fetchall() == []
    assert con.execute("SELECT status FROM import_jobs ORDER BY id DESC LIMIT 1").fetchone()[0] == "completado"
