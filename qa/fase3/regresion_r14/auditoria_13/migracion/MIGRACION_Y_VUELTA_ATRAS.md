# Diario de fallos (IndexedDB «ma_diario») · migración, fencing y vuelta atrás

Qué se guarda: una entrada por cuenta|sección|operación de un fallo de sincronización que NO se pudo escribir en
localStorage (sin espacio). Nada de datos de la persona: solo la sección, el id de la operación, la revisión y la cuenta
(clave interna). No se guarda en el servidor ni en D1.

| Caso | Qué pasa | Prueba |
|---|---|---|
| Primera apertura (migración) | `onupgradeneeded` crea solo lo que falta: tiendas «fallos» y «meta» y el registro de esquema v 1 | AUD13.G1 |
| Abrir otra vez | versión 1 igual, un solo registro de esquema, entradas intactas (idempotente) | AUD13.G1 |
| Volver a d3c7f79 (rollback) | la versión anterior arranca sin errores, no conoce el diario, no lo borra; ve las marcas normales (localStorage) que esta versión también escribe | AUD13.G2 |
| Volver a la nueva | el diario sigue igual y las marcas siguen en fallo | AUD13.G2 |
| Esquema mayor ya creado (versión futura) | esta versión recibe error, no lo usa (estado «no»), no lo baja ni lo borra; la app arranca | AUD13.G3 |
| Una versión futura sube el esquema con la app abierta | `onversionchange` cierra la conexión; lo del diario NO se suelta (queda en fallo: lado seguro) | AUD13.G4 |

**Límite conocido (no se promete):** en la versión anterior, una marca que existe SOLO en el diario (la pestaña no tenía
espacio en localStorage) no se ve. La versión anterior sigue viendo los sellos quitados, como antes.

**Reversión manual** (si el propietario lo decide): volver a publicar d3c7f79 no necesita migración. Si se quisiera borrar
el diario: `indexedDB.deleteDatabase("ma_diario")` en la consola del sitio; solo pierde las marcas de fallo que no cupieron
en localStorage (la sección volvería a verse como buena sin estarlo). No se recomienda sin sincronizar antes.

Corridas: `t53g_intento1` (G3/G4 fallaron por montaje: el manifiesto se descargaba), `t53g_intento2` (G3 exigía «no
pendiente», pero una cuenta recién creada ya es «pendiente» por otra razón; ahora se compara con un control),
`t53g_intento3` 4/4. En d3c7f79 (`t53g_cand`) 0/4: no tiene diario (esperado; no es una regresión).
