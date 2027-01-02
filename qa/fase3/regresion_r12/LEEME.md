# Evidencia de la regresión completa · 12.ª ronda

- Código probado: commit `b6b7aa2` (rama `qa/fase-3-p0`, PR #4 en borrador). HTML SHA-256
  `a604ecba0348781abeab49016accd16ac5039c6958b442e82c0b9f42814d87c4` (974.039 bytes), registrado en cada JSON
  (`html_sha256`, `commit_repo`, `html_igual_a_commit`).
- «Antes»: copia inmutable de `4bcb714` (HTML SHA-256 `f21ca981…48a5e`, 931.705 bytes), con su propio `worker/`.
  En los JSON su ruta temporal se anota como `<copia-temporal>`.
- Entorno: Linux (contenedor), Node v22.23.5, Python 3.13.18, Playwright 1.63.0, Chromium 158.0.8127.36 sin interfaz, zona America/Santiago
  en las pruebas que lo fijan. Servidores locales sobre SQLite en memoria (no es el D1 de Cloudflare). Datos sintéticos.
- No probado: Safari/WebKit, teléfonos reales, VoiceOver/TalkBack/NVDA, D1 real.

| Archivo | Qué es |
|---|---|
| `resultado_ronda3.json` … `resultado_ronda11.json`, `resultado_matriz.json` | segunda pasada de cada suite |
| `../resultado_ronda12.json` / `../resultado_ronda12_antes.json` | ronda12 después / antes |
| `repeticion_ronda12.json`, `repeticion_ESQ-R8.json` | repeticiones |
| `*.log`, `tiempos.txt` | salida de cada corrida (sin avisos de Node) y duración |
| `pytest.log` | pytest completo tras la última corrección (93 PASS + 1 omitida) |
| `primera_pasada/` | ronda8 de la primera pasada (7 FAIL) y su resumen completo |
| `pruebas_historicas.diff` | diff 4bcb714 → rama de cada prueba histórica modificada |
| `medicion_planificador.txt` | tiempos de `planificaSemana` (`qa/fase3/medicion_r12.mjs`) |

Tabla: `python3 qa/fase3/tabla_regresion_r12.py`.
