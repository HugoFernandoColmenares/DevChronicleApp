# DevChronicleApp

DevChronicleApp es el cliente web en Angular 22 de **DevChronicle**, un diario en Markdown y plataforma de retos de programación respaldada por Cloud Firestore. El navegador compila el Markdown a HTML y lo presenta con estética de libreta: papel rayado, margen rojo, pestañas separadoras, notas adhesivas para avisos y tema claro u oscuro (el selector del encabezado recuerda tu elección; de lo contrario, sigue la preferencia del sistema). Las tipografías (`Source Serif 4`, `Source Sans 3`, `Caveat` para acentos breves manuscritos y `JetBrains Mono`) se sirven de forma local desde `public/fonts`.

Pensada para el plan gratuito **Spark** de Firebase, la aplicación utiliza Firebase Authentication (Google) para el autor, Cloud Firestore para entradas y desafíos, y Firebase Hosting para la SPA, sin depender de Cloud Functions, Cloud Storage ni otros productos de pago. `public/content` actúa como fuente de importación y provee la copia sin conexión empaquetada (`/offline/journal.json`) cuando Firestore no responde.

El ID del proyecto en Firebase es `devchronicle-hugo`, y los emuladores locales utilizan `demo-devchronicle`. La guía en inglés está disponible en [`README.en.md`](README.en.md).

## Vistas y Funcionalidades

- **`/` (Portada):** Presenta el diario, enlaza al [portafolio](https://freelance-portafolio-beta.vercel.app/#/projects) y al [blog personal de proyectos y dibujo](https://feith-blog.vercel.app/) (marcado con una etiqueta NSFW), y muestra únicamente las notas más recientes (la tarjeta destacada más reciente junto con hasta tres entradas adicionales).

![Portada de DevChronicle](docs/screenshots/landing-desktop.png)

- **`/articles` (Archivo):** Lista todas las entradas publicadas de la más reciente a la más antigua, con búsqueda en vivo, filtro por etiquetas y paginación de 6 elementos por página (volviendo a la página 1 cada vez que cambian los filtros). `/articulos` redirige a `/articles`.

![Archivo de artículos](docs/screenshots/articles-desktop.png)

- **`/post/:slug` (Lector):** Formatea los artículos con un ancho de lectura cómodo cercano a los 70 caracteres, carga el resaltado de sintaxis de forma diferida (_lazy loading_) e incluye botón de copiado rápido en cada bloque de código.

![Vista de lectura de artículo](docs/screenshots/article-desktop.png)

- **Diseño Responsivo:** Se adapta a pantallas estrechas expandiendo las pestañas a todo el ancho, ocultando las perforaciones de la hoja y apilando las cuadrículas en una sola columna.

![Portada en pantalla móvil](docs/screenshots/landing-mobile.png)

- **`/challenges` y `/challenges/:slug` (Retos de Programación):** Lista los desafíos publicados (también accesibles desde `/desafios`) con búsqueda, filtros por dificultad y lenguaje, paginación y respaldo desde la copia local del cliente si Firestore no está disponible.
- **`/admin` (Studio):** Protegido mediante inicio de sesión con Google y una lista blanca en `admins/{uid}`. Permite buscar, filtrar por estado y paginar tanto artículos como retos, previsualizar antes de publicar, proteger cambios sin guardar (`beforeunload` y confirmación al navegar) y detectar conflictos si otra pestaña guardó cambios primero.
- **Publicador MCP Local (`tools/devchronicle-mcp`):** Servidor MCP local por `stdio` que inicia sesión como `editors/{uid}` (`publicador@devchronicle.local` en producción) para crear, editar, publicar y despublicar artículos y desafíos sin permisos de eliminación. Las herramientas de listado devuelven solo metadatos y la publicación actualiza únicamente `status` sin reenviar todo el cuerpo del documento. Consulta [`tools/devchronicle-mcp/README.md`](tools/devchronicle-mcp/README.md) para su configuración.

![Editor de Studio](docs/screenshots/admin-editor.png)

- **404 y SEO / Metadatos:** Las rutas desconocidas muestran una vista 404 dedicada en lugar de redirigir al inicio. Cada ruta configura su título, descripción, URL canónica, etiquetas Open Graph y JSON-LD, mientras que `/admin` se mantiene como `noindex`. Los archivos `robots.txt` y `sitemap.xml` (con `<lastmod>` para las rutas principales, artículos y retos publicados) se generan en tiempo de compilación a partir de `NG_APP_SITE_URL`.

![Página no encontrada](docs/screenshots/not-found-desktop.png)

## Resiliencia

- **Reintentos en Firestore y Respaldo Sin Conexión:** Las lecturas públicas reintentan fallos transitorios de Firestore dos veces (a los 400 ms y luego a los 800 ms). Si el servicio sigue sin responder, el encabezado muestra **Diario sin conexión** y la página carga `/offline/journal.json` bajo una nota adhesiva con la fecha de la copia y el botón **Intentar de nuevo**. Nunca se rellena una entrada inexistente con datos de esa copia.

![Portada en modo sin conexión](docs/screenshots/landing-offline-copy-desktop.png)

- **Seguridad de Borradores:** Studio conserva el último estado cargado o guardado del formulario y solicita confirmación antes de descartar ediciones pendientes o recargar la página.

## Requisitos

- **Node.js:** `>= 22` y `< 25`
- **npm:** `12` (fijado mediante `packageManager`)
- **Java:** JDK `21` (necesario para ejecutar el emulador local de Firestore)

## Instalación y Emuladores Locales

Copia la plantilla de variables de entorno e instala las dependencias:

```bash
cp .env.example .env
npm install

```

`.env` está ignorado en Git y contiene la configuración web pública (nunca subas al repositorio un JSON de cuenta de servicio). `npm run build` genera `src/environments/environment.production.ts` a partir de esas variables, mientras que `ng serve` se conecta directamente a los emuladores locales.

Inicia los emuladores, carga los datos de ejemplo y levanta el servidor de desarrollo:

```bash
npm run emulators
npm run import:emulator
npm run seed:admin
npm run migrate:challenges:emulator -- --apply
npm start

```

- **URL de la aplicación:** `http://127.0.0.1:4200/`
- **Interfaz de emuladores:** `http://127.0.0.1:4000/`
- **Usuario administrador de prueba:** `admin@devchronicle.test` (tras ejecutar `npm run seed:admin`)

Para regenerar las capturas de documentación visual usando el flujo local y la cuenta ficticia del emulador (1440 px en escritorio e iPhone 12 en móvil):

```bash
npm run screenshots

```

## Scripts Disponibles

```bash
npm start
npm run build
npm test
npm run test:import
npm run test:rules
npm run lint
npm run test:e2e

```

- `npm test`: Ejecuta las pruebas unitarias de Angular.
- `npm run test:import`: Valida el parser de Markdown y la copia JSON sin conexión.
- `npm run test:rules`: Ejecuta las pruebas de reglas de seguridad contra el emulador de Firestore.
- `npm run lint`: Verifica el formato del código con Prettier.

### Comandos de Mantenimiento en la Nube

Ambos comandos requieren tener configurada la variable `GOOGLE_APPLICATION_CREDENTIALS` o `FIREBASE_SERVICE_ACCOUNT`:

Rellenar el cuerpo vacío de un artículo en producción sin sobrescribir sus metadatos:

```bash
node scripts/import-content.mjs --project devchronicle-hugo --only crear-base-api-node-express --fill-empty-body

```

Publicar los desafíos incluidos en el proyecto cuando falten o sigan en borrador:

```bash
npx tsx scripts/migrate-challenges.ts --project devchronicle-hugo --apply

```

## Estructura del Proyecto

| Ruta                     | Responsabilidad                                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/app.routes.ts`  | Definición de rutas, redirecciones y vista comodín 404                                                                            |
| `src/app/core`           | Modelos de dominio, servicios de Firestore, autenticación con Google, Markdown y avisos                                           |
| `src/app/features`       | Vistas principales: portada, archivo, lector de artículos, desafíos y Studio                                                      |
| `src/app/shared`         | Componentes compartidos: tarjetas, etiquetas, búsqueda y filtros, paginador, copiado, esqueletos, encabezado y pie de página      |
| `public/content`         | Entradas en Markdown importadas a Firestore y empaquetadas como respaldo sin conexión                                             |
| `firestore.rules`        | Reglas de acceso: lectura pública de contenido publicado, acceso total para administradores y escritura sin borrado para editores |
| `firestore.indexes.json` | Índices compuestos (`status` + `publishedAt` para entradas; `status` + `order` para desafíos)                                     |
| `firebase.json`          | Reescrituras de SPA en Hosting y puertos de emuladores                                                                            |
| `tools/devchronicle-mcp` | Servidor MCP local (`stdio`) para gestionar contenido con rol de editor                                                           |
| `docs/files`             | Documentación técnica, reglas de seguridad y guías operativas                                                                     |

## Documentación

- [`docs/files/architecture.md`](https://www.google.com/search?q=docs/files/architecture.md) — Topología en tiempo de ejecución, rutas, flujo de datos y reglas de seguridad
- [`docs/files/design.md`](https://www.google.com/search?q=docs/files/design.md) — Tokens visuales de libreta, tipografía y reglas de maquetación
- [`docs/files/security-rules.md`](https://www.google.com/search?q=docs/files/security-rules.md) — Reglas de seguridad de Firestore y permisos de editor (en inglés)
- [`docs/files/reglas-de-seguridad.md`](https://www.google.com/search?q=docs/files/reglas-de-seguridad.md) — Reglas de seguridad de Firestore (en español)
- [`docs/files/autenticacion.md`](https://www.google.com/search?q=docs/files/autenticacion.md) — Inicio de sesión con Google para Studio y correo/contraseña para el publicador MCP
- [`docs/files/modelo-de-datos.md`](https://www.google.com/search?q=docs/files/modelo-de-datos.md) — Esquemas de documentos en Firestore
- [`docs/files/studio.md`](https://www.google.com/search?q=docs/files/studio.md) — Flujo de edición, previsualización y publicación en Studio
- [`docs/files/hosting.md`](https://www.google.com/search?q=docs/files/hosting.md) — Despliegue, secretos de entorno y flujos de CI/CD
- [`docs/files/emuladores.md`](https://www.google.com/search?q=docs/files/emuladores.md) — Ejecución local de los emuladores de Auth y Firestore
- [`docs/files/importacion.md`](https://www.google.com/search?q=docs/files/importacion.md) — Importación de contenido Markdown hacia Firestore
- [`docs/files/acabado-publico.md`](https://www.google.com/search?q=docs/files/acabado-publico.md) — Manejo de 404, metadatos Open Graph, sitemap y notas sobre prerenderizado
- [`docs/files/PENDIENTES.md`](https://www.google.com/search?q=docs/files/PENDIENTES.md) — Decisiones técnicas abiertas y próximos pasos

## Autor

Hugo Fernando Colmenares — [DevChronicleApp](https://github.com/HugoFernandoColmenares/DevChronicleApp)

## Licencia

Proyecto privado. Todos los derechos reservados salvo que el propietario del repositorio indique lo contrario.
