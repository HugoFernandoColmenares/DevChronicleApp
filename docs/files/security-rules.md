# Security rules

`firestore.rules` is the only write gate. The Spark plan has no Cloud Functions hiding that logic, so the rules do the work. The Spanish operational note is [`reglas-de-seguridad.md`](./reglas-de-seguridad.md).

## Roles

| Document        | Who uses it                              | Can do                                                                                          |
| :-------------- | :--------------------------------------- | :---------------------------------------------------------------------------------------------- |
| `admins/{uid}`  | Studio, Google sign-in                   | Create, update, publish, unpublish, and delete articles and challenges                          |
| `editors/{uid}` | `tools/devchronicle-mcp`, email/password | Create, update, publish, and unpublish articles and challenges. Cannot delete or edit role docs |

Neither role can be written by a client. Create the documents in the Firebase console (or with `npm run seed:admin` on the emulators).

The publisher account the MCP expects in production is `publicador@devchronicle.local`. On the emulators the seeded account is `publicador@devchronicle.test` / `devchronicle-publicador`, with uid `local-publisher`.

`editorStatusAllowed()` returns true: a valid write may leave `status` as `draft` or `published`. `validEntry` and `validChallenge` still constrain the fields. Delete rules stay `isAdmin()`.

## Reads and writes

- Anyone can read an `entries/{slug}` document when `status` is `published`, and `body/current` only when the parent entry is published.
- Drafts, and their bodies, fail as permission denied. The app shows that as not found.
- A public query must filter `status == published`. Listing the whole collection fails when a draft exists.
- Entry documents accept only the model fields. Markdown stays in `entries/{slug}/body/current`, whose id must be `current`, whose only field is `markdown`, and whose text stays under 200,000 characters.
- A draft stores `publishedAt: null`. A published note stores a timestamp.
- `challenges/{slug}` follows the same draft/published split. Public reads see published drills only. Editors may publish them. Only an admin may delete one.
- Each signed-in user can read only their own `admins/{uid}` or `editors/{uid}` document.

Indexes live in `firestore.indexes.json`: `entries` on `status` + `publishedAt`, and `challenges` on `status` + `order`.

Tests: `tests/firestore.rules.spec.ts`, run with `npm run test:rules` against the `demo-devchronicle` emulator. They do not use production credentials.
