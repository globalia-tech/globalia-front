# Agendar demo de ForEdu, configuración compartida y seguridad

Documento de referencia de lo agregado en los PR #127 y #128. Última revisión: 2026-12-07.

## 1. Página `/foredu/agendar-demo`

- Código: `src/components/agendar/AgendarReunion.jsx`. Ruta registrada en `src/main.jsx` dentro de `<App />` (hereda header, footer y botón de WhatsApp).
- Muestra el calendario de Cal.com en un `iframe`: `https://cal.com/aegatech/demo-foredu` (evento de 20 minutos, Google Meet). No usa servidor, claves ni variables `VITE_*`.
- Si el calendario no sirve al visitante, hay un botón de respaldo "Escribinos por WhatsApp".

### Datos precargados por URL

El botón del correo de primer contacto apunta a:

```
https://aega-tech.com/foredu/agendar-demo?institucion={institucion}&email={email}
```

- `institucion` y `email` se pasan al calendario como campos precargados (`institucion`, `email`, que son los identificadores de los campos en Cal.com). Si faltan o no son válidos, el calendario funciona igual.
- Son texto no confiable. `src/components/agendar/sanitizeParams.js` los limpia: quita caracteres de control y de formato, quita `<` y `>`, colapsa espacios, corta la institución a 120 caracteres y descarta el email si no tiene formato válido. Nunca se renderizan como HTML.
- Si cambian los identificadores de campo en Cal.com (evento → Advanced → Booking questions), hay que actualizarlos en `AgendarReunion.jsx`.

### Tema del calendario

`CAL_THEME` en `src/config/contact.js`: `'light'` (por defecto), `'dark'` o `'auto'` (no envía nada y decide Cal.com). Se puede pisar con `?theme=light|dark`; cualquier otro valor se ignora.

### Metadatos

La página pone título, descripción y `<meta name="robots" content="noindex, nofollow">` al entrar y restaura los valores anteriores al salir. Es una página pensada solo para quien recibe el correo. No debe agregarse a ningún sitemap.

### Idioma y zona horaria

Cal.com muestra la página en el idioma del navegador del visitante y los horarios en su zona horaria. Algunos textos fijos de Cal.com no están traducidos y no se pueden cambiar desde la web. Las etiquetas de los campos y los textos del evento se editan en Cal.com.

## 2. Datos de contacto compartidos

Todo se cambia en un solo archivo: `src/config/contact.js`.

| Constante | Uso | Valor actual |
|---|---|---|
| `WHATSAPP_NUMBER` | enlaces `wa.me` (botón flotante, header, footer, página de agendar) | `5491124926505` |
| `WHATSAPP_DISPLAY` | número visible en header y footer | `+54 9 11 2492 6505` |
| `CONTACT_EMAIL` | correo en header, footer y sección de soporte | `info@aega-tech.com` |
| `CAL_THEME` | tema del calendario | `light` |

Para pasar al número institucional de WhatsApp, editar `WHATSAPP_NUMBER` (solo dígitos, formato internacional) y `WHATSAPP_DISPLAY`.

Fuera de este archivo, y por eso hay que revisarlos a mano si cambian:
- El campo de teléfono del formulario de contacto es solo una etiqueta.
- Los mensajes del formulario de contacto van a un Google Apps Script (`src/components/contactos/service/contactService.js`), con `mode: 'no-cors'`: la web muestra éxito aunque el servidor falle.
- Los avisos de reserva llegan al correo de la cuenta de Cal.com.

## 3. Favicon y rutas

En `index.html` el favicon, el `apple-touch-icon` y el manifest usan rutas absolutas (`/favicon-32x32.png`). Con rutas relativas, en rutas de dos niveles como `/foredu/agendar-demo` el navegador pedía `/foredu/favicon-32x32.png`, que devolvía HTML. Cualquier recurso nuevo de `public/` debe referenciarse con `/`.

## 4. Despliegue

- Dokploy con Nixpacks (`nixpacks.toml`): `npm ci`, `npm run build`, `npm start`.
- `npm start` ejecuta `serve -s dist -c ../serve.json`. `-s` hace el fallback a `index.html`, por eso las rutas de la SPA funcionan al abrirlas directo. La ruta de `-c` es relativa a `dist`.
- Dokploy es la única plataforma de despliegue. Se eliminaron las configuraciones de Vercel, Netlify, Apache y GitHub Pages (`vercel.json`, `_redirects`, `.htaccess`, `gh-pages`).

## 5. Cabeceras de seguridad y CSP (`serve.json`)

| Cabecera | Valor | Para qué |
|---|---|---|
| `X-Content-Type-Options` | `nosniff` | evita que el navegador adivine tipos de archivo |
| `X-Frame-Options` | `DENY` | la web no puede ir dentro de un iframe ajeno |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | limita lo que se envía como referrer |
| `Permissions-Policy` | cámara, micrófono, geolocalización y pagos desactivados | la web no usa esas funciones |
| `Strict-Transport-Security` | `max-age=15552000` (180 días) | fuerza HTTPS |
| `Content-Security-Policy` | ver abajo | limita de dónde se carga contenido |
| `Cache-Control` | `assets/**`: 1 año, `immutable`; `index.html`: `no-cache` | los assets tienen hash en el nombre; el HTML se revalida siempre |

### Directivas de la CSP y por qué

- `default-src 'self'`: por defecto, solo el propio dominio.
- `script-src 'self' https://static.cloudflareinsights.com`: sin scripts inline ni de terceros, salvo el script de Cloudflare Web Analytics (Cloudflare lo inyecta solo porque el sitio está detrás de Cloudflare).
- `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`: MUI/Emotion inyecta estilos inline, por eso `'unsafe-inline'`; y las hojas de Google Fonts.
- `font-src 'self' https://fonts.gstatic.com data:`: tipografías (Inter, Material Icons).
- `img-src 'self' data: blob:`; `media-src 'self'`: imágenes y video propios.
- `connect-src 'self' https://script.google.com https://script.googleusercontent.com`: el envío del formulario de contacto (el script redirige a `googleusercontent.com`), y `https://cloudflareinsights.com`, adonde Cloudflare Web Analytics envía las métricas.
- `frame-src https://cal.com https://app.cal.com`: el calendario embebido.
- `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`: cierran vectores de inyección y clickjacking.

### Si se agrega un servicio externo

Analytics, mapas, video, chat o cualquier script de terceros se bloquea hasta añadir su dominio a la directiva correspondiente en `serve.json`. Síntoma: algo funciona en desarrollo (`npm run dev`, sin CSP) y falla en producción; en la consola del navegador aparece "Refused to load… Content Security Policy". Probar siempre con `npm run build && npm start`.

### Verificación después de un deploy

```
curl -I https://aega-tech.com/foredu/agendar-demo
```

Deben aparecer `Content-Security-Policy`, `X-Frame-Options`, etc. Además: abrir la página de agendar (el calendario debe cargar), enviar un formulario de contacto de prueba y mirar la consola.

## 6. Dependencias

`npm audit fix` bajó las vulnerabilidades de 7 (1 crítica, 5 altas) a 2 (1 moderada, 1 alta). Quedan 2 alertas de `react-router` (ReDoS en `matchPath`), que solo se resuelven pasando a v7 (cambio mayor). Riesgo práctico bajo en una SPA sin rutas dinámicas de usuario; pendiente de planificar.

## 7. Pendientes conocidos

- Probar un envío real del formulario de contacto con la CSP activa (depende de `script.google.com`).
- Confirmar que la casilla `info@aega-tech.com` recibe correo.
- Lint: el repo tiene errores previos de `react/prop-types`.
- Pasar al número institucional de WhatsApp (cambio previsto el 09/12).
