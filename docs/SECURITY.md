# SECURITY

## Sincronización entre equipos (§41, desde 2026-12-04)
- **Sin correo ni contraseña:** la persona crea un *código de sincronización* de 20 caracteres
  (alfabeto de 32 símbolos sin 0/1/I/O → ~100 bits al azar, `crypto.getRandomValues`). Se escribe en el otro equipo.
- **Cifrado en el navegador:** del código salen
  - un *token* = SHA-256("mi-alimentacion:token:" + código), que identifica la cuenta ante el servidor;
  - una *llave* AES-GCM de 256 bits = PBKDF2-SHA-256(código, 150.000 iteraciones), que cifra cada sección (comprimida con gzip).
  El código y los datos legibles **nunca** salen del teléfono.
- **Servidor** (`worker/index.js` + Cloudflare D1): guarda solo SHA-256("cuenta:" + token) y el texto cifrado.
  Una persona con acceso a la base no puede leer los datos ni sacar el código.
- **Riesgo aceptado:** quien tenga el código ve los datos. Si se pierde, no se recupera (no hay correo). La app lo
  advierte y sugiere guardarlo en Notas con clave.
- **Conflictos:** por sección (perfil, precios, recetas…) gana la versión más nueva. Si dos equipos cambian la misma
  sección sin sincronizar, se conserva la última. Al conectar un equipo, lo que tenía antes queda respaldado en
  `localStorage` (`ma_respaldo_antes_sync`); no se borra nada.
- **Límites del servidor:** solo 10 secciones conocidas, partes de hasta 900.000 caracteres en base64, 12 partes por
  sección y 30 MB por cuenta. El token debe ser hexadecimal de 64 caracteres.
- **Sin secretos en el repositorio:** `wrangler.jsonc` solo nombra la base (`mialimentacion-datos`); wrangler 4 la crea
  o la reutiliza al publicar desde Cloudflare (Workers Builds). No se usa ningún token de API propio.

## Cuentas de prueba, administrador y sugerencias (desde 2026-12-10)
- Pedido del propietario: barrera simple de usuario y contraseña para ~10 personas de prueba, él como administrador
  y un botón de sugerencias que solo él lee. Código: `worker/acceso.js`; prueba: `tests/acceso_prueba.mjs`.
- Mientras no exista ninguna cuenta el sitio sigue abierto. La primera cuenta (administrador) se crea en `/ingresar`
  con un **código de un solo uso**: en el repositorio solo está su SHA-256; el código se entregó al propietario por chat.
  Apenas existe una cuenta, el Worker (`run_worker_first`) exige sesión para páginas y datos; sin sesión → `/ingresar`.
- Contraseñas: PBKDF2-SHA-256, 100.000 vueltas, sal aleatoria por cuenta. Sesión: token aleatorio de 256 bits en cookie
  `HttpOnly; Secure; SameSite=Lax` (30 días); en D1 solo su SHA-256. Las peticiones deben ser JSON (corta formularios de otros sitios).
- Límite: 8 intentos fallidos por usuario o por IP cada 15 minutos; 30 sugerencias por cuenta al día; máximo 100 cuentas.
- El administrador crea cuentas (contraseña al azar que se muestra una sola vez), genera contraseñas nuevas y desactiva
  cuentas. No hay borrado de cuentas desde la app.
- Los datos personales (comidas, peso, compras) siguen en el teléfono de cada persona: la cuenta no los sube.
- Es una barrera para una prueba entre conocidos, no un sistema de cuentas definitivo (falta: recuperar contraseña por
  correo, borrar la cuenta, auditoría).

## Pendiente
- Límite de pedidos por minuto (hoy depende de la protección estándar de Cloudflare).
- Borrar la cuenta desde la app (hoy: desconectar el equipo; borrar datos del servidor requiere pedirlo).

## 2026-12-10 · Fotos de recetas con Workers AI
- /api/foto-prueba: solo administrador (o sitio abierto sin cuentas), solo GET, imágenes guardadas en D1 para no regenerar, máximo 20 imágenes nuevas por día (evita gasto por abuso).
- /api/fotos/*: ver y aprobar solo el administrador; las imágenes aprobadas solo con sesión. Descargas externas limitadas a 1,4 MB y a tipos de imagen; máximo 40 consultas a Commons por ejecución.

## 2026-12-11 · Clave de OpenAI (fotos 10)
- OPENAI_API_KEY solo como secreto de Cloudflare (Workers → plataforma-nutricional → Settings → Variables and Secrets).
  Nunca en el repositorio, en el chat ni en el navegador: la llamada a OpenAI la hace el servidor, solo para el administrador.
- Recomendado: clave de un proyecto propio en OpenAI con límite de gasto mensual; si se filtra, revocarla allá.
