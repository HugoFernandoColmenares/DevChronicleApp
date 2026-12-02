# DevChronicleApp

DevChronicleApp is the Angular 22 client of DevChronicle, a Markdown journal. Published entries live in Cloud Firestore. The browser compiles Markdown to HTML and presents it as a notebook: ruled paper, a red margin, divider tabs, sticky notes for notices, and an automatic dark theme. Source Serif 4, Source Sans 3, Caveat (short handwritten accents only), and JetBrains Mono are served from `public/fonts`.

The Spark plan is the deploy target: Firebase Authentication (Google) for the author, Firestore for entries and challenges, and Firebase Hosting for the SPA. The app does not use Cloud Functions, Cloud Storage, or other paid products. `public/content` is the import source and, on every build, the offline copy shown (always labelled) when Firestore does not answer.

The Firebase project id is `devchronicle-hugo`. Local emulators use `demo-devchronicle`. The Spanish guide is [`README.md`](README.md).

## Documentation

| Document                                                                 | What it is                                                        | Keep?                                                       |
| :----------------------------------------------------------------------- | :---------------------------------------------------------------- | :---------------------------------------------------------- |
| [`docs/files/architecture.md`](docs/files/architecture.md)               | Runtime topology, routes, data model, rules                       | Yes                                                         |
| [`docs/files/design.md`](docs/files/design.md)                           | Notebook tokens, type, and layout                                 | Yes                                                         |
| [`docs/files/security-rules.md`](docs/files/security-rules.md)           | Rules and the editor role, in English. The MCP README points here | Yes                                                         |
| [`docs/files/reglas-de-seguridad.md`](docs/files/reglas-de-seguridad.md) | The same rules, in Spanish                                        | Yes                                                         |
| [`docs/files/autenticacion.md`](docs/files/autenticacion.md)             | Google for Studio, email/password for the MCP publisher           | Yes                                                         |
| [`docs/files/modelo-de-datos.md`](docs/files/modelo-de-datos.md)         | Firestore documents                                               | Yes                                                         |
| [`docs/files/studio.md`](docs/files/studio.md)                           | How Studio works                                                  | Yes                                                         |
| [`docs/files/hosting.md`](docs/files/hosting.md)                         | Deploy, secrets, workflows                                        | Yes                                                         |
| [`docs/files/emuladores.md`](docs/files/emuladores.md)                   | Local Auth and Firestore                                          | Yes                                                         |
| [`docs/files/importacion.md`](docs/files/importacion.md)                 | Markdown into Firestore                                           | Yes                                                         |
| [`docs/files/acabado-publico.md`](docs/files/acabado-publico.md)         | 404, Open Graph, sitemap                                          | Yes                                                         |
| [`docs/files/PENDIENTES.md`](docs/files/PENDIENTES.md)                   | Decisions still open (App Check, import-on-deploy, real HTTP 404) | Yes                                                         |
| [`docs/files/audit.md`](docs/files/audit.md)                             | November 2026 audit and screenshots                               | Historical. Safe to delete if the file is no longer needed  |
| [`docs/files/improvement-plan.md`](docs/files/improvement-plan.md)       | Phased plan, already applied                                      | Historical. Safe to delete; open work is in `PENDIENTES.md` |
| [`docs/files/robustez-mvp.md`](docs/files/robustez-mvp.md)               | Notes from the first robustness pass, now in the code             | Historical. Safe to delete                                  |
| [`docs/files/ops-phase4.md`](docs/files/ops-phase4.md)                   | Phase 4 extras, partly repeated in `hosting.md`                   | Safe to delete after checking `hosting.md`                  |

`docs/files/diseno.md` was removed. It only pointed at `design.md`. The historical files above were left in place because they still link to each other.

## Surfaces

`/` is the project landing. It explains the journal, links to the [portfolio](https://freelance-portafolio-beta.vercel.app/#/projects) and to the [personal projects and drawing blog](https://feith-blog.vercel.app/), and warns that the blog includes NSFW drawing. It shows only the latest notes (the newest card plus up to three more), not the whole archive.

![DevChronicle landing](docs/screenshots/landing-desktop.png)

`/articles` lists every published entry, newest first. Search and the tag dropdown live in `src/app/shared/catalog-toolbar`. Pagination lives in `src/app/shared/paginator`. Changing a filter returns to page 1. The page size is 6.

![Article archive](docs/screenshots/articles-desktop.png)

`/post/:slug` keeps the body near 70 characters, loads syntax highlighting lazily, and offers copy on each code block.

![Article reading view](docs/screenshots/article-desktop.png)

On a narrow screen the tabs span the width, the page loses the punch holes, and the grids stack.

![Landing on a narrow screen](docs/screenshots/landing-mobile.png)

`/challenges` (alias `/desafios`) lists published drills with the same search, difficulty and language dropdowns, and pagination. If Firestore is down, the page says so and shows the copy bundled in the client. Each drill is `/challenges/:slug`.

`/admin` is Studio. It requires Google sign-in and an `admins/{uid}` document. The Studio tab is visible only for those accounts. Both lists (articles and challenges) can be searched, filtered by status, and paged. On a narrow screen the action bar stacks and each button takes the full width. The editor previews before publish and notices when another tab saved first. Challenge copy is in Spanish, like the article editor.

The local MCP server in `tools/devchronicle-mcp` signs in as `editors/{uid}`. That account can create, edit, publish, and unpublish articles and challenges. It cannot delete them. List tools return metadata only, and publish patches `status` without resending the body, so an agent does not pull every solution or essay on each call. The production publisher email to create is `publicador@devchronicle.local`, plus an `editors/{uid}` document. The password stays out of the repository. Setup is in [`tools/devchronicle-mcp/README.md`](tools/devchronicle-mcp/README.md).

![Studio editor](docs/screenshots/admin-editor.png)

Unknown URLs show a 404 view instead of redirecting home.

![Page not found](docs/screenshots/not-found-desktop.png)

Each route sets its title, description, canonical link, Open Graph tags, and JSON-LD. `/admin` stays `noindex`. `robots.txt` and `sitemap.xml` are generated at build time from `NG_APP_SITE_URL`. The sitemap includes `/`, `/articles`, `/challenges`, each post slug, each published challenge, and a `<lastmod>` on every URL. Social crawlers do not run the client, so per-article preview cards still need prerender. See [`docs/files/acabado-publico.md`](docs/files/acabado-publico.md).

## Resilience

Public reads retry transient Firestore failures twice (400 ms, then 800 ms). If the journal still does not answer, the header shows **Diario sin conexión** and the page loads the offline copy (`/offline/journal.json`, built from `public/content`) under a sticky note with the copy date and **Intentar de nuevo**. A missing entry is never filled from that copy.

![Landing on the offline copy](docs/screenshots/landing-offline-copy-desktop.png)

Studio remembers the last loaded or saved form. Leaving with unsaved edits asks for confirmation, and reload triggers the browser `beforeunload` warning.

## Requirements

- Node.js 22 or newer, below 25
- npm 12 (this repository pins `packageManager`)
- A JDK 21 to run the Firestore emulator

## Install

```bash
cp .env.example .env
npm install
```

`.env` is gitignored. It holds the public web config. Do not commit a service-account JSON. `npm run build` writes `src/environments/environment.production.ts` from those variables. `ng serve` talks to the emulators and does not need them.

## Emulators

```bash
npm run emulators
npm run import:emulator
npm run seed:admin
npm run migrate:challenges:emulator -- --apply
npm start
```

The app is at `http://127.0.0.1:4200/`. The emulator UI is at `http://127.0.0.1:4000/`. Sign in to Studio as `admin@devchronicle.test` after `npm run seed:admin`.

`npm run screenshots` regenerates `docs/screenshots` from this local flow (1440 px wide, and iPhone 12 for mobile), always with the fake emulator account.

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

`test` runs the Angular unit suite. `test:import` checks the Markdown parser and the offline copy. `test:rules` starts the Firestore emulator. `lint` runs Prettier.

To fill an empty article body in the cloud without rewriting metadata:

```bash
node scripts/import-content.mjs --project devchronicle-hugo --only crear-base-api-node-express --fill-empty-body
```

To publish the bundled challenges when they are missing or still drafts:

```bash
npx tsx scripts/migrate-challenges.ts --project devchronicle-hugo --apply
```

Both cloud commands need `GOOGLE_APPLICATION_CREDENTIALS` or `FIREBASE_SERVICE_ACCOUNT`.

## Architecture

| Path                     | Responsibility                                                                     |
| :----------------------- | :--------------------------------------------------------------------------------- |
| `src/app/core`           | Models, Firestore, Google auth, Markdown, notices                                  |
| `src/app/features`       | Landing, paged archive, article reader, challenges, Studio                         |
| `src/app/shared`         | Cards, tags, search and dropdowns, paginator, copy, skeleton, header, footer       |
| `public/content`         | Markdown imported into Firestore                                                   |
| `firestore.rules`        | Public reads of published documents; admin writes; editor writes without delete    |
| `firestore.indexes.json` | `status` + `publishedAt` for the public catalog; `status` + `order` for challenges |
| `firebase.json`          | SPA rewrite and emulator ports                                                     |
| `tools/devchronicle-mcp` | Local stdio MCP server                                                             |
| `docs/files`             | Architecture, design, rules, and operations                                        |

Routes live in `src/app/app.routes.ts`. `/` is the landing. `/articles` is the archive (`/articulos` redirects there). `/post/:slug` is the reader. `/challenges` is the drill list. `/admin` is Studio. The wildcard is the 404 view.

## Author

Hugo Fernando Colmenares. This repository is [DevChronicleApp](https://github.com/HugoFernandoColmenares/DevChronicleApp).

## License

Private project. All rights reserved unless the repository owner says otherwise.
