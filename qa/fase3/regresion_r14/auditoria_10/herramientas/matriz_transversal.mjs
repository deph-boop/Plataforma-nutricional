// Auditoría 10, §12 del mandato («regresión transversal obligatoria»): ubica, por cada dimensión de la matriz cruzada, las
// comprobaciones YA EJECUTADAS cuyo nombre trata esa dimensión, y cuenta su estado. No ejecuta nada ni decide por su cuenta que
// una dimensión esté cubierta: la búsqueda es por texto del nombre de la comprobación, así que un número alto solo dice «hay
// pruebas con ese tema», no que todas las combinaciones estén probadas. Lo que no se ejecutó en ningún lado queda como NOT_RUN en
// la columna «hueco» (escrita a mano en FILAS).
// Uso: node matriz_transversal.mjs <salida.md> <resultado_*.json> ...
import fs from "node:fs";
import path from "node:path";

const [salida, ...archivos] = process.argv.slice(2);
if (!salida || !archivos.length) { console.error("uso: node matriz_transversal.mjs <salida.md> <resultado_*.json> ..."); process.exit(2); }

const checks = [];
for (const f of archivos) {
  const suite = path.basename(f).replace(/^resultado_|\.json$/g, "");
  const r = JSON.parse(fs.readFileSync(f, "utf8"));
  if (Array.isArray(r.casos)) r.casos.forEach(c => checks.push({ suite, id: c.id, st: c.status || c.estado, n: c.title || c.nombre || "" }));
  else if (Array.isArray(r.grupos)) r.grupos.forEach(g => (g.checks || []).forEach(x => checks.push({ suite, id: g.id, st: x.clase || (x.ok ? "PASS" : "FAIL"), n: x.nombre || "" })));
  else (r.pruebas || []).forEach(p => (p.checks || []).forEach(x => checks.push({ suite, id: p.id, st: x.ok === true ? "PASS" : (p.status && p.status !== "PASS" && p.status !== "FAIL" ? p.status : "FAIL"), n: (p.nombre || p.titulo || "") + " · " + (x.nombre || "") })));
}

// [viñeta del §12, dimensión, expresión sobre el nombre, hueco conocido (NOT_RUN/BLOCKED) o ""]
const FILAS = [
  ["1 Hogares", "una persona", /una persona|un adulto|titular solo|1 integrante|mismo adulto/i, ""],
  ["1 Hogares", "adultos con objetivos separados", /dos adultos|objetivos separados|otro adulto|ajuste del titular/i, ""],
  ["1 Hogares", "hogar mixto con menor", /menor|15 años|adolescen|niñ[oa]|edad 7|edad 9/i, ""],
  ["1 Hogares", "embarazo o lactancia", /embaraz|lactan/i, ""],
  ["1 Hogares", "perfil incierto", /edad desconocida|edad sin dato|edadSinDato|perfil (incierto|desconocido)|situación desconocida/i, ""],
  ["1 Hogares", "alergias diferentes y restricciones compartidas", /integrante.*alerg|alerg.*integrante|todo el hogar|hogar.*alerg/i, ""],
  ["2 Composición", "composición ambigua o contradictoria", /ambig|contradic|sin confirmar/i, ""],
  ["2 Composición", "etiquetas y trazas", /etiqueta|traza/i, ""],
  ["2 Composición", "preparaciones y comidas guardadas", /preparaci|comida guardada|semana guardada|plantilla|pasos/i, ""],
  ["2 Composición", "importación y sincronización con datos antiguos", /importa|versión 1|v1|antigu/i, ""],
  ["3 Presupuesto", "configurado, $0, sin configurar, sin límite", /sin límite|sinLimite|sin tope|\$0|sin configurar|no configurado|presupuesto 0/i, ""],
  ["3 Presupuesto", "costo completo / desconocido", /desconocid|sin precio|precio ausente|≥ ?\$/i, ""],
  ["3 Presupuesto", "exceso 40.000 / 30.000 / 8.000 / 5.000", /40\.000|30\.000|8\.000|5\.000/, ""],
  ["3 Presupuesto", "reserva 10 %", /reserva|10 ?%/i, ""],
  ["3 Presupuesto", "boletas parciales, duplicadas, anuladas / restauradas", /boleta|anulad|restaur|duplicad/i, ""],
  ["4 Inventario", "comprado, preparado, consumido dentro / fuera del plan", /consum|cocin|dentro del plan|fuera del plan/i, ""],
  ["4 Inventario", "reservado, vencido, desconocido", /reserv|vencid|cantidad desconocida|en disputa/i, ""],
  ["4 Inventario", "tres dispositivos y conflictos", /tres equipos|3 equipos|tres pestañas|conflicto/i, ""],
  ["4 Inventario", "lista y caja con la misma asignación física", /lista|caja|misma asignación/i, ""],
  ["5 Nutrición", "semana sin presión de precio frente al candidato económico", /candidato|presión de precio|económic|menor costo/i, ""],
  ["5 Nutrición", "cobertura antes / después; tolerancias sin cambio", /cobertura|tolerancia|2 pp|1 pp/i, ""],
  ["5 Nutrición", "protocolo apagado; desconocido no es adecuado", /protocolo|adecuaci|sin confirmar/i, ""],
  ["6 Cuentas y fallos", "cuenta A, cuenta B, sin sesión; nada cambia de dueño", /cuenta B|otra cuenta|sin sesión|sin cuenta|dueño|propietario/i, ""],
  ["6 Cuentas y fallos", "almacenamiento lleno", /lleno|QuotaExceeded|cuota|falla la escritura|no se puede guardar/i, ""],
  ["6 Cuentas y fallos", "servidor caído, 409, 500 / 503, respuesta inválida", /\b409\b|\b50[03]\b( ?\/| de| del| o|\)|,|$)|servidor caído|inválida|JSON inválido/i, ""],
  ["6 Cuentas y fallos", "GET / PUT simultáneos, pestañas y relojes distintos", /simultáne|GET\/PUT|pestaña|reloj/i, ""],
  ["6 Cuentas y fallos", "offline / reconexión, cierre y recuperación", /offline|sin conexión|reconex|cierra|recupera/i, ""],
  ["7 Fechas", "enero / febrero; semana que cruza diciembre / enero", /enero|febrero|diciembre|fin de año|31\/12/i, ""],
  ["7 Fechas", "cambio de hora en Chile", /cambio de hora|horario/i, ""],
  ["7 Fechas", "pagos y consumos separados; memorias sin limpieza", /pago|memoria/i, ""],
  ["8 Pantallas", "Inicio", /\bInicio\b|«Hoy»/, ""],
  ["8 Pantallas", "Semana", /\bSemana\b/, ""],
  ["8 Pantallas", "Mes existente", /\bMes\b|mes civil|Quincena/, "C01/C02 (calendario 2027, PR #5) siguen FAIL: no se integra el PR #5"],
  ["8 Pantallas", "Recetas", /Recetas|recetario/, ""],
  ["8 Pantallas", "Explorar", /Explorar/i, ""],
  ["8 Pantallas", "Diario", /Diario/, ""],
  ["8 Pantallas", "menú barato", /menú barato|menor costo/i, ""],
  ["8 Pantallas", "por tienda", /por tienda|TIENDA_SOLO|una tienda|planificador de Jumbo/i, ""],
  ["8 Pantallas", "sustituciones", /sustitu/i, ""],
  ["8 Pantallas", "presupuesto, formato compartido e informes", /Presupuesto|compartir|compartido|informe|Estadísticas|exporta/i, ""],
  ["8 Pantallas", "estado persistido (no solo HTML)", /persist|recarga|guardado|localStorage/i, ""],
  ["9 Instalación", "service worker y actualización sin internet", /\bSW\b|service|sw\.js|sin internet/i, "Safari/WebKit e instalación en teléfono: NOT_RUN"],
  ["9 Instalación", "módulos incompatibles o incompletos, caché antigua", /módulo|incomplet|caché|cache/i, ""],
  ["9 Instalación", "recuperación de sesión", /sesión/i, ""],
];

const EST = ["PASS", "FAIL", "NOT_RUN", "BLOCKED", "NO_APLICA", "AUSENTE"];
const lin = [];
lin.push("# Matriz transversal (§12 del mandato de la auditoría 10)", "");
lin.push(`Generado por \`herramientas/matriz_transversal.mjs\` el ${new Date().toISOString()} sobre ${archivos.length} archivos de resultados (${checks.length} comprobaciones).`);
lin.push("", "**Cómo leerla.** Cada fila cuenta las comprobaciones ya ejecutadas cuyo NOMBRE trata esa dimensión (búsqueda por texto). Un número alto");
lin.push("dice que hay pruebas con ese tema, no que cada combinación de la matriz cruzada esté probada. La columna «hueco» lista lo que no se");
lin.push("ejecutó en ningún lado (NOT_RUN o BLOCKED); nunca se cuenta como PASS.", "");
lin.push("| Viñeta | Dimensión | Comprobaciones | " + EST.join(" | ") + " | Suites | Ejemplo | Hueco |");
lin.push("|---|---|---|" + EST.map(() => "---").join("|") + "|---|---|---|");
for (const [v, d, re, hueco] of FILAS) {
  const m = checks.filter(c => re.test(c.n));
  const c = Object.fromEntries(EST.map(e => [e, m.filter(x => x.st === e).length]));
  const suites = [...new Set(m.map(x => x.suite))].sort().join(", ");
  const ej = m.find(x => x.st === "PASS");
  const ejT = ej ? `${ej.suite} ${ej.id}: ${ej.n.replace(/\|/g, "/").replace(/^\s*·\s*/, "").slice(0, 90)}…` : "—";
  const h = hueco || (m.length ? "" : "NOT_RUN: ninguna comprobación con ese tema");
  lin.push(`| ${v} | ${d} | ${m.length} | ${EST.map(e => c[e]).join(" | ")} | ${suites} | ${ejT} | ${h} |`);
}
lin.push("", "Validaciones que ninguna fila puede cubrir (ver `GUION_VALIDACION_MANUAL.md`): Safari/WebKit real, iPhone y Android físicos,");
lin.push("VoiceOver, TalkBack, NVDA, D1 real de Cloudflare y revisión competente de la política nutricional y de alérgenos: NOT_RUN.");
fs.writeFileSync(salida, lin.join("\n") + "\n");
console.log(`${FILAS.length} filas, ${checks.length} comprobaciones → ${salida}`);
