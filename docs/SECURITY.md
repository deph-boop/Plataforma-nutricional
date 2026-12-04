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

## Pendiente
- Límite de pedidos por minuto (hoy depende de la protección estándar de Cloudflare).
- Borrar la cuenta desde la app (hoy: desconectar el equipo; borrar datos del servidor requiere pedirlo).
