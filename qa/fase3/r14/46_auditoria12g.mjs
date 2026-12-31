// AUDITORÍA 12 · BLOQUE E (R23-AUD-12): versión de la app y service worker con la versión anterior REAL de esta ronda (6b12c20,
// el candidato que auditó la auditoría 12) contra el código nuevo. Es la MISMA prueba de la auditoría 11 (SWR-R22,
// 37_auditoria11c.mjs, que sigue corriendo igual contra aafe390); solo cambia la versión anterior y la función que distingue el
// código nuevo en la reproducción SWR.6 (reclaveRevisar: existe solo desde el Bloque C de esta ronda).
// Lo esperado (escrito a mano, desde la regla del propietario y el texto del auditor, no desde el código):
//  · las marcas de versión del código nuevo (app y service worker) son distintas y mayores que las de 6b12c20 (rotadas JUNTAS);
//  · con 6b12c20 abierta se publica la nueva: la pestaña nueva arranca la nueva con los datos; la anterior queda «solo para mirar»;
//  · recargar y sin internet, módulo de datos alterado o ausente, volver atrás y otra vez adelante: como en SWR-R22;
//  · REPRODUCCIÓN (se espera que aparezca): código nuevo con la MISMA marca que 6b12c20 → ninguna pestaña sabe que la otra es distinta.
// Servidor PROPIO aislado en 127.0.0.1 (sin /api, sin Cloudflare, sin el sitio publicado). Datos SINTÉTICOS. No despliega nada.
import {fabricaSWR} from "./37_auditoria11c.mjs";
export default fabricaSWR({ANT: "6b12c20", GRUPO: "SWR-R23", HALLAZGO: "R23-AUD-12", SOLO_NUEVA: "reclaveRevisar"});
