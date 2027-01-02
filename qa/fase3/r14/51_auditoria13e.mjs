// AUDITORÍA 13 · BLOQUE D (R24-AUD-13): versión de la app y service worker con la versión anterior REAL de esta ronda (d3c7f79,
// el candidato que auditó la auditoría 13) contra el código nuevo. Es la MISMA prueba SWR de las auditorías 11 y 12
// (37_auditoria11c.mjs contra aafe390; 46_auditoria12g.mjs contra 6b12c20, que siguen corriendo igual); solo cambia la versión anterior
// y la función que distingue el código nuevo en la reproducción SWR.6 (diarioSuelta: existe solo desde el Bloque C de esta ronda).
// Lo esperado (escrito a mano, desde la regla del propietario y el texto del auditor, no desde el código):
//  · las marcas de versión del código nuevo (app y service worker) son distintas y mayores que las de d3c7f79 (rotadas JUNTAS);
//  · con d3c7f79 abierta se publica la nueva: la pestaña nueva arranca la nueva con los datos; la anterior queda «solo para mirar»;
//  · recargar y sin internet, módulo de datos alterado o ausente, volver atrás y otra vez adelante: como en SWR-R22/R23;
//  · REPRODUCCIÓN (se espera que aparezca): código nuevo con la MISMA marca que d3c7f79 → ninguna pestaña sabe que la otra es distinta.
// Servidor PROPIO aislado en 127.0.0.1 (sin /api, sin Cloudflare, sin el sitio publicado). Datos SINTÉTICOS. No despliega nada.
import {fabricaSWR} from "./37_auditoria11c.mjs";
export default fabricaSWR({ANT: "d3c7f79", GRUPO: "SWR-R24", HALLAZGO: "R24-AUD-13", SOLO_NUEVA: "diarioSuelta"});
