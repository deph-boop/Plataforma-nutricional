# Auditoría 10 · guion de validación manual en equipos reales (NOT_RUN)

**Nada de este guion se ejecutó.** Todo lo que sigue está en estado **NOT_RUN** (o BLOCKED donde se indica). Las pruebas
automáticas de esta ronda corrieron en Chromium sin interfaz y con el servidor del repositorio sobre SQLite en memoria. Eso **no**
reemplaza Safari, un teléfono físico, un lector de pantalla ni la base D1 real de Cloudflare.

## Condiciones antes de empezar

1. **Autorización del propietario.** Probar en teléfonos requiere una versión de prueba publicada. Eso es un despliegue y el mandato
   de la auditoría 10 lo prohíbe en esta ronda. Debe decidirlo el propietario, después de la auditoría independiente.
2. **Datos.** Solo datos sintéticos: cuentas de prueba nuevas, hogares inventados y productos con nombres «QA». Ningún dato real.
3. **Versión.** Anotar el SHA-256 del HTML que se prueba. El de esta ronda es `840442c9…0c650`; ver §17.4 del registro.
4. **Registro por equipo.** Anotar en cada caso:
   - modelo, sistema operativo, navegador y su versión;
   - SHA del HTML;
   - fecha y hora de Chile;
   - estado: PASS, FAIL, NOT_RUN o BLOCKED;
   - captura de pantalla y una nota de lo observado.

   Un caso que no se pudo hacer es NOT_RUN o BLOCKED, nunca PASS.

## Equipos

| Equipo | Navegador | Lector de pantalla | Estado |
|---|---|---|---|
| Android de gama baja (2 GB de RAM) | Chrome | TalkBack | NOT_RUN |
| Android de gama media | Chrome y Samsung Internet | TalkBack | NOT_RUN |
| iPhone (iOS 16 o más reciente) | Safari | VoiceOver | NOT_RUN |
| Computador con Windows | Firefox y Chrome | NVDA | NOT_RUN |
| Computador con macOS | Safari (WebKit real) | VoiceOver | NOT_RUN |
| Cloudflare D1 real (base de prueba aislada, no la de producción) | — | — | NOT_RUN (necesita autorización y credenciales que no están en este entorno) |

## Casos (uno por hallazgo; lo esperado se escribió antes, desde la regla del propietario)

| N.º | Hallazgo | Entrada sintética | Acciones | Resultado esperado |
|---|---|---|---|---|
| T01 | R21-AUD-01 | Hogar con alergia a la leche. Producto «Arroz preparado QA» revisado con «arroz, leche de coco». | Cargar una oferta del mismo código que publica «arroz, leche» y «contiene leche». Mirar Compras, Menú por tienda, la ficha y las sustituciones. | Ninguna pantalla lo ofrece. La ficha muestra las dos composiciones como versiones en conflicto y nombra la leche. |
| T02 | R21-AUD-02 | Damascos enlazados a «deshidratado, sulfitado». | Buscar el producto en la tienda y en la lista. | No aparece como «fresco sin etiqueta»: pide revisar la etiqueta. |
| T03 | R21-AUD-03 | Producto revisado con envase de 500 g. | Elegir una oferta que no publica su envase. | La oferta no hereda la revisión. Dice que no se sabe si es la presentación revisada. |
| T04 | R21-AUD-04 | Alergia al maní. Producto con «aceite vegetal» y otro con «galletas (harina, (azúcar)» (paréntesis roto). | Revisar los dos productos. | Los dos quedan «sin confirmar» y el motivo nombra el ingrediente que no dice de qué es. |
| T05 | R21-AUD-05 | Receta propia sin leche en los ingredientes y con el paso «Agregar 100 ml de leche». | Abrir la receta con alergia a la leche. | La receta se contradice: no se aprueba. «No agregar leche» no la bloquea. |
| T06 | R21-AUD-06 | Lote con dos correcciones distintas hechas en dos teléfonos sin conexión. | Confirmar la cantidad en el formulario. | El saldo queda confirmado, pero lo cocinado antes no se acredita entero. La compra pendiente no baja a $0. |
| T07 | R21-AUD-07 | Comida cocinada y después editar la receta (otra cantidad). | Mirar la compra y el diario. | Lo cocinado con la versión anterior no cubre la versión nueva. |
| T08 | R21-AUD-08 | Receta con un ingrediente sin precio. | Compartir «Diario y semanal» y abrir el modal. | Dice «≥ $X» o «falta al menos un precio». Nunca un total como si fuera exacto. |
| T09 | R21-AUD-09 | Plan con ajuste de porción 1 y luego 0,25. | Comparar con la semana de referencia. | No se presenta como la misma semana: se detecta la baja de cobertura. |
| T10 | R21-AUD-10 | Comidas sin kcal ni proteína conocidas. | Mirar la cobertura de la semana. | Cobertura desconocida, nunca aprobada. |
| T11 | R21-AUD-11 | Dos teléfonos con la misma cuenta. | Con «Menú de menor costo» abierto en uno, cambiar en el otro el titular a 15 años (o embarazo) y tocar «Usar este menú». | No se aplica. Pide volver a calcular. Las porciones de un protegido no bajan. |
| T12 | R21-AUD-12 y 13 | Servidor que falla al guardar una sección. | Provocar el fallo (modo avión a mitad de guardado) y luego recibir una copia antigua. | La marca de fallo sigue hasta que se confirma la versión exacta. Nada se pierde. |
| T13 | R21-AUD-14 | Sin conexión y con el almacenamiento casi lleno. | Borrar un lote, recargar y reconectar. | El lote no revive en silencio. Si no se puede asegurar el borrado, aparece un aviso para revisarlo. |
| T14 | R21-AUD-15 | Lote que vence el domingo 10. | Dejar la app abierta hasta el lunes 11, sin tocarla, y mirar Compras. | La compra cuenta el lote como vencido ($500 en el caso de prueba). |
| T15 | R21-AUD-16 | — | Abrir «Agregar comida» a las 23:58, esperar a las 00:05 y guardar. | La app pregunta o muestra el día antes de guardar. Se guarda una sola vez, en el día elegido. |
| T16 | R21-AUD-18 | Recetario completo y un hogar de 7 personas. | Medir Explorar en frío, después de anotar en el diario y después de cambiar una alergia. | Anotar los tiempos (no hay umbral aprobado). Después de una alergia nueva, ninguna receta con ese alimento queda compatible. |
| T17 | Accesibilidad | — | Recorrer Explorar, Compras, el diario y los avisos con TalkBack, VoiceOver y NVDA. | Cada botón tiene nombre. Los avisos de seguridad se anuncian. El orden de lectura tiene sentido. |
| T18 | Service worker | App instalada. | Actualizar sin internet y abrir con caché antigua. | La app abre. No mezcla versiones de módulos. No pierde datos. |
| T19 | D1 real | Cuenta de prueba en una base D1 aislada. | Sincronizar dos equipos con conflicto (409) y con el servidor caído (503). | Igual que con SQLite: no se duplica ni desaparece nada y no se mezclan cuentas. |

## Revisión competente pendiente (no es una prueba técnica)

Revisión por un profesional de nutrición y de alérgenos de las reglas que esta ronda hizo más estrictas. Las decisiones están
en §17 H del registro:
- «aceite» a secas;
- derivados del maíz;
- negación en el texto de ingredientes;
- lo cocinado contado como ración.

Estado: **NOT_RUN**. Ninguna regla se declaró clínicamente adecuada y el protocolo nutricional sigue apagado.
