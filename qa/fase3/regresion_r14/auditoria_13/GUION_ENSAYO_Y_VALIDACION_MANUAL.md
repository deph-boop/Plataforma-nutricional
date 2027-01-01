# Auditoría 13 · guion de ensayo y propuesta de validación manual controlada (NOT_RUN)

**Nada de este guion se ejecutó en equipos reales.** Todo está en **NOT_RUN** (o BLOCKED donde se indica). Las pruebas de esta
ronda corrieron en Chromium sin interfaz, con el servidor del repositorio (`worker/`) sobre SQLite en memoria. Eso no reemplaza
Safari, un teléfono físico, un lector de pantalla ni la base D1 real de Cloudflare.

Base del guion: el de la auditoría 10 (`auditoria_10/GUION_VALIDACION_MANUAL.md`), que sigue valiendo para equipos, lectores de
pantalla y revisión competente. Aquí se agregan los casos de los hallazgos R24 y el ensayo previo.

## 1. Propuesta (la decide el propietario; no se hace sin su permiso)

Si la auditoría independiente confirma que los P0 y P1 internos (R24-AUD-01 … 11 y 13 en lo interno) están cerrados:
1. publicar una **versión de prueba aislada** (no la de producción), con una base D1 de prueba vacía y cuentas sintéticas nuevas.
   Eso es un despliegue: necesita autorización expresa del propietario y **no** se hizo en esta ronda;
2. correr el ensayo de la sección 3 en un computador (Chrome) y después los casos de la sección 4 en los equipos de la auditoría 10;
3. anotar cada caso con equipo, navegador y versión, SHA-256 del HTML, fecha y hora de Chile, estado (PASS / FAIL / NOT_RUN /
   BLOCKED), captura y nota. Un caso que no se pudo hacer es NOT_RUN o BLOCKED, nunca PASS;
4. no fusionar ni publicar en producción por el resultado del ensayo: eso es otra decisión del propietario.

Versión que se probaría: HTML `5224d679ef54ba4505053f6f2ff41c9f69a96f7bfc0cdc492eb74f1c158216e9` (1.385.611 bytes), `VERSION_APP`
2027-01-01-r17, `sw.js` ma-2027-01-01-r17, commit `636d0c9`.

## 2. Condiciones

- Solo datos sintéticos: hogares inventados, productos «QA», ningún dato real, ninguna clave en el repositorio.
- `PROTOCOLO_NUTRICIONAL` en `null`, `PROTO_MINIMO_GLOBAL` sin definir: no se prueban metas ni déficit en perfiles protegidos.
- Presupuesto: «cero» no es «sin límite»; lo desconocido no se cuenta como $0.

## 3. Ensayo previo (30 a 45 minutos, un computador con Chrome, versión de prueba)

| # | Acción | Esperado | Estado |
|---|---|---|---|
| E1 | Abrir la versión de prueba, crear cuenta sintética, anotar el SHA del HTML (Mi perfil → versión) | Arranca r17 completa | NOT_RUN |
| E2 | Hogar con alergia a leche; nueva receta «Crema de zanahoria QA» con zanahoria 100 g y pasos «No agregues leche.» / «Incorpórala al final.» | La receta queda «sin confirmar» (no compatible) | NOT_RUN |
| E3 | Nueva receta con porciones «0», «-2» y «abc» | No se guarda; aviso «Porciones: escribe un número mayor que 0…» | NOT_RUN |
| E4 | Receta con un ingrediente y borrar ese alimento en Mis alimentos | La receta muestra nutrientes «≥», peso incompleto, costo sin total exacto | NOT_RUN |
| E5 | «Compartir receta» de una receta con un alimento sin proteína conocida | El texto dice «proteína sin dato», nunca «0 g» | NOT_RUN |
| E6 | Dos pestañas: en B desactivar Jumbo; en A (abierta antes en «Menú de menor costo») tocar «Pasar a la semana» | No se aplica; aviso de que algo cambió; recalcular | NOT_RUN |
| E7 | Presupuesto 40.000, pagado 30.000, compromiso 8.000, alternativa 5.000 | 43.000, excede en 3.000; con reserva 10 %: 36.000 operativo, excede en 7.000; nada aplicado | NOT_RUN |
| E8 | Recargar sin internet | Arranca r17 completa con los mismos datos | NOT_RUN |

## 4. Casos por hallazgo en equipos reales

| Hallazgo | Caso | Equipos | Estado |
|---|---|---|---|
| R24-AUD-01/02/03 | E2 y las variantes «No muelas el choclo.» + «Añade la harina», «pasta de choclo del tarro» | todos | NOT_RUN |
| R24-AUD-04 | Lote en unidades corregido en dos teléfonos con pesos distintos y sincronizado en los dos órdenes: el consumo queda «sin cantidad», no acreditado | 2 teléfonos | NOT_RUN |
| R24-AUD-05 | E6 en Safari y en Chrome Android (dos pestañas o pestaña + app instalada) | todos | NOT_RUN |
| R24-AUD-06/07 | Teléfono con el almacenamiento casi lleno: marcar un fallo, cerrar la app sin aviso, abrir otra pestaña: la sección sigue «por revisar» hasta sincronizar | Android gama baja, iPhone | NOT_RUN (IndexedDB en Safari privado puede no estar disponible: anotar) |
| R24-AUD-08 | E3 con el teclado numérico del teléfono (coma decimal) | todos | NOT_RUN |
| R24-AUD-09/10 | E4 y E5; compartir por WhatsApp o correo y leer el texto recibido | todos | NOT_RUN |
| R24-AUD-11 | Restaurar una receta borrada y cerrar la app de golpe (deslizar) en seguida; abrir en otro equipo: la receta aparece una vez, sin duplicar | 2 equipos + D1 de prueba | NOT_RUN / BLOCKED (D1) |
| R24-AUD-13 | Tener instalada r15, publicar r17 en la versión de prueba: arranca r17 con los datos; volver a r15: arranca con los datos | todos | NOT_RUN |
| Accesibilidad | VoiceOver, TalkBack y NVDA leen los avisos nuevos («sin dato», «porciones no válidas»); zoom físico 200 % y 400 % | ver auditoría 10 | NOT_RUN |

## 5. Revisión competente pendiente (no es una prueba técnica)

- Vocabulario de pronombres, verbos de proceso y regionalismos de productos elaborados (R24-AUD-01/02/03): persona competente en
  alérgenos y cocina chilena.
- Lista de frescos y procedencia (heredada de auditorías anteriores).
