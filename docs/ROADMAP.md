# ROADMAP

Orden propuesto (2026-12-04). Cada fase deja la app funcionando; nada se elimina.

1. **Datos (en curso):** catálogo de alimentos (13.097), precios ODEPA semanales, supermercados online
   (32.292 productos, semanal), enlace producto→alimento, fichas con etiqueta nutricional y código de barras
   (lectura nocturna por tandas, ~18 h en total).
2. **Experiencia estilo NeatEat** (Fase 3 de TASKS.md; diseño propio, sin copiar marcas ni pantallas):
   navegación del spec → bienvenida de una pregunta por pantalla → tarjetas con foto y modo oscuro →
   Mi semana → Compras con precios por supermercado → Despensa.
3. **Planificador** (§ del motor): elegir recetas de la semana que cumplan presupuesto, nutrición, equipamiento,
   tiempo y despensa; explicar por qué eligió cada una.
4. **Infraestructura** (requiere autorización): Cloudflare D1 + API para no descargar archivos grandes al teléfono,
   cuentas y sincronización entre dispositivos.
