# DevChronicleApp

DevChronicleApp is the Angular 22 web client for **DevChronicle**, a Markdown journal and coding challenge platform backed by Cloud Firestore. The browser renders Markdown into a notebook-inspired layout featuring ruled paper, a red margin, divider tabs, sticky notes for notices, and automatic or manual light/dark theming. Bundled typography (`Source Serif 4`, `Source Sans 3`, `Caveat` for brief handwritten accents, and `JetBrains Mono`) is served locally from `public/fonts`.

Designed for the Firebase Spark plan, the app uses Firebase Authentication (Google) for the author, Cloud Firestore for entries and challenges, and Firebase Hosting for the SPA—without relying on Cloud Functions, Cloud Storage, or other paid services. `public/content` serves as the import source and provides the bundled offline fallback (`/offline/journal.json`) when Firestore is unreachable.

The Firebase project ID is `devchronicle-hugo`, and local emulators use `demo-devchronicle`.

## Surfaces & Features

- **`/` (Landing):** Introduces the journal, links to the [portfolio](https://freelance-portafolio-beta.vercel.app/#/projects) and the [personal projects and drawing blog](https://feith-blog.vercel.app/) (marked with an NSFW badge), and displays the latest notes (the newest highlight plus up to three recent entries).

![DevChronicle landing](docs/screenshots/landing-desktop.png)

- **`/articles` (Archive):** Lists published entries newest-first with live search, tag filtering, and 6-item pagination (resetting to page 1 whenever filters change). `/articulos` redirects to `/articles`.

![Article archive](docs/screenshots/articles-desktop.png)

- **`/post/:slug` (Reader):** Formats articles around a comfortable ~70-character reading measure, lazy-loads syntax highlighting, and provides one-click copy buttons on code blocks.

![Article reading view](docs/screenshots/article-desktop.png)

- **Responsive Layout:** Adapts gracefully to narrow screens by expanding divider tabs, hiding notebook punch holes, and stacking multi-column grids.

![Landing on a narrow screen](docs/screenshots/landing-mobile.png)

- **`/challenges` & `/challenges/:slug` (Coding Drills):** Lists published challenges (also accessible via `/desafios`) with search, difficulty and language filters, pagination, and fallback to bundled client data if Firestore is unavailable.
- **`/admin` (Studio):** Protected by Google sign-in and an `admins/{uid}` allowlist. Provides searchable, filterable, and paginated management for both articles and challenges, live preview before publishing, unsaved-change guards (`beforeunload` and navigation prompts), and conflict detection if another tab updates the document first.
- **Local MCP Publisher (`tools/devchronicle-mcp`):** A local `stdio` MCP server authenticated as an `editors/{uid}` account (`publicador@devchronicle.local` in production) that can create, edit, publish, and unpublish articles and challenges without delete permissions. List operations return metadata only, and publish actions update `status` without round-tripping full bodies. See [`tools/devchronicle-mcp/README.md`](tools/devchronicle-mcp/README.md) for setup details.

![Studio editor](docs/screenshots/admin-editor.png)

- **404 & SEO / Metadata:** Unknown routes render a dedicated 404 page instead of silently redirecting home. Routes configure page titles, descriptions, canonical URLs, Open Graph tags, and JSON-LD, while `/admin` is marked `noindex`. `robots.txt` and `sitemap.xml` (including `<lastmod>` entries for core routes, articles, and published challenges) are generated at build time from `NG_APP_SITE_URL`.

![Page not found](docs/screenshots/not-found-desktop.png)

## Resilience

- **Firestore Retries & Offline Fallback:** Public reads retry transient Firestore errors twice (400 ms, then 800 ms). If the service remains unavailable, the header displays **Diario sin conexión** and the view loads `/offline/journal.json` inside a clearly dated sticky note with a retry action (**Intentar de nuevo**). Individual missing entries are never fabricated from fallback data.

![Landing on the offline copy](docs/screenshots/landing-offline-copy-desktop.png)

- **Draft Safety:** Studio preserves the latest loaded or saved form state and prompts before discarding unsaved edits or reloading the page.

## Requirements

- **Node.js:** `>= 22` and `< 25`
- **npm:** `12` (pinned via `packageManager`)
- **Java:** JDK `21` (required for the local Firestore emulator)

## Setup & Local Emulators

Copy the environment template and install dependencies:

```bash
cp .env.example .env
npm install

```

`.env` is gitignored and holds public web configuration (never commit service-account JSON keys). `npm run build` generates `src/environments/environment.production.ts` from environment variables, while `ng serve` connects to local emulators out of the box.

Start the emulators, seed sample data, and run the dev server:

```bash
npm run emulators
npm run import:emulator
npm run seed:admin
npm run migrate:challenges:emulator -- --apply
npm start

```

- **App URL:** `http://127.0.0.1:4200/`
- **Emulator UI:** `http://127.0.0.1:4000/`
- **Demo Admin Login:** `admin@devchronicle.test` (after running `npm run seed:admin`)

To refresh visual documentation screenshots using the local emulator and fake test account (1440 px desktop and iPhone 12 mobile):

```bash
npm run screenshots

```

## Scripts

```bash
npm start
npm run build
npm test
npm run test:import
npm run test:rules
npm run lint
npm run test:e2e

```

- `npm test`: Runs Angular unit tests.
- `npm run test:import`: Validates the Markdown import pipeline and offline JSON bundle.
- `npm run test:rules`: Runs security rule tests against the Firestore emulator.
- `npm run lint`: Checks formatting with Prettier.

### Cloud Maintenance Commands

Both commands below require `GOOGLE_APPLICATION_CREDENTIALS` or `FIREBASE_SERVICE_ACCOUNT`:

Populate an empty article body in production without touching its metadata:

```bash
node scripts/import-content.mjs --project devchronicle-hugo --only crear-base-api-node-express --fill-empty-body

```

Publish bundled challenges that are missing or still in draft status:

```bash
npx tsx scripts/migrate-challenges.ts --project devchronicle-hugo --apply

```

## Project Structure

| Path                     | Responsibility                                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `src/app/app.routes.ts`  | Application route definitions, redirects, and wildcard 404                                                  |
| `src/app/core`           | Domain models, Firestore services, Google auth, Markdown rendering, notices                                 |
| `src/app/features`       | Feature views: landing, archive, article reader, challenges, and Studio                                     |
| `src/app/shared`         | Reusable UI building blocks: cards, tags, search/filters, paginator, copy button, skeletons, header, footer |
| `public/content`         | Source Markdown entries imported into Firestore and bundled for offline fallback                            |
| `firestore.rules`        | Access policies: public reads for published content, admin full access, editor write without delete         |
| `firestore.indexes.json` | Composite indexes (`status` + `publishedAt` for entries; `status` + `order` for challenges)                 |
| `firebase.json`          | Hosting SPA rewrites and emulator port configuration                                                        |
| `tools/devchronicle-mcp` | Local `stdio` MCP server for managing content as an editor                                                  |
| `docs/files`             | Technical documentation, security specs, and operational notes                                              |

## Documentation

- [`docs/files/architecture.md`](https://www.google.com/search?q=docs/files/architecture.md) — Runtime topology, routing, data flow, and security rules
- [`docs/files/design.md`](https://www.google.com/search?q=docs/files/design.md) — Notebook visual tokens, typography, and layout rules
- [`docs/files/security-rules.md`](https://www.google.com/search?q=docs/files/security-rules.md) — Firestore security rules and editor permissions (English)
- [`docs/files/reglas-de-seguridad.md`](https://www.google.com/search?q=docs/files/reglas-de-seguridad.md) — Firestore security rules (Spanish)
- [`docs/files/autenticacion.md`](https://www.google.com/search?q=docs/files/autenticacion.md) — Google sign-in for Studio and email/password auth for the MCP publisher
- [`docs/files/modelo-de-datos.md`](https://www.google.com/search?q=docs/files/modelo-de-datos.md) — Firestore document schemas
- [`docs/files/studio.md`](https://www.google.com/search?q=docs/files/studio.md) — Authoring, preview, and publishing workflow in Studio
- [`docs/files/hosting.md`](https://www.google.com/search?q=docs/files/hosting.md) — Deployment steps, environment secrets, and CI/CD workflows
- [`docs/files/emuladores.md`](https://www.google.com/search?q=docs/files/emuladores.md) — Running local Auth and Firestore emulators
- [`docs/files/importacion.md`](https://www.google.com/search?q=docs/files/importacion.md) — Importing Markdown content into Firestore
- [`docs/files/acabado-publico.md`](https://www.google.com/search?q=docs/files/acabado-publico.md) — 404 handling, Open Graph metadata, sitemaps, and prerender notes
- [`docs/files/PENDIENTES.md`](https://www.google.com/search?q=docs/files/PENDIENTES.md) — Open technical decisions and planned follow-ups

## Author

Hugo Fernando Colmenares — [DevChronicleApp](https://github.com/HugoFernandoColmenares/DevChronicleApp)

## License

Private project. All rights reserved unless explicitly stated otherwise by the repository owner.
