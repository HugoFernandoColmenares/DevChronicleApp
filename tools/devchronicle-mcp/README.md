# devchronicle-mcp

Local stdio MCP server so an agent can draft, edit, publish, and unpublish DevChronicle articles and challenges through the Firestore REST API. It never deletes documents and does not store credentials in the repository.

## Setup

```bash
cd tools/devchronicle-mcp
npm install
```

Set these variables in your shell or secret manager (never in the repo). They are read on the first Firestore call. The process still starts, and `tools/list` still works, when they are unset. A tool call then fails with the name of each missing variable and the process keeps running:

```bash
DEVCHRONICLE_WEB_API_KEY="(the public FIREBASE_API_KEY of the site)"
DEVCHRONICLE_EMAIL="publicador@devchronicle.local"
DEVCHRONICLE_PASSWORD="(from your password manager)"
```

The publisher account must exist in Firebase Auth (email/password) and have a document in `editors/{uid}`. Editors can create, edit, publish, and unpublish. They cannot delete. See [`docs/files/security-rules.md`](../../docs/files/security-rules.md) and the Spanish note [`docs/files/reglas-de-seguridad.md`](../../docs/files/reglas-de-seguridad.md).

Production account to create: `publicador@devchronicle.local`. Do not commit the password. On the emulators, `npm run seed:admin` creates `publicador@devchronicle.test` / `devchronicle-publicador`.

## Cursor

```json
{
  "mcpServers": {
    "devchronicle": {
      "command": "node",
      "args": ["/absolute/path/to/DevChronicleApp/tools/devchronicle-mcp/server.mjs"],
      "env": {
        "DEVCHRONICLE_PROJECT_ID": "devchronicle-hugo",
        "DEVCHRONICLE_WEB_API_KEY": "${env:DEVCHRONICLE_WEB_API_KEY}",
        "DEVCHRONICLE_EMAIL": "${env:DEVCHRONICLE_EMAIL}",
        "DEVCHRONICLE_PASSWORD": "${env:DEVCHRONICLE_PASSWORD}"
      }
    }
  }
}
```

## Emulator

Add `"DEVCHRONICLE_PROJECT_ID": "demo-devchronicle"`, `"DEVCHRONICLE_AUTH_EMULATOR": "127.0.0.1:9099"`, and `"DEVCHRONICLE_FIRESTORE_EMULATOR": "127.0.0.1:8080"` to `env`. The seeded publisher is `publicador@devchronicle.test` / `devchronicle-publicador` after `npm run seed:admin`.

## Tools

| Tool                                          | Purpose                                                                            |
| :-------------------------------------------- | :--------------------------------------------------------------------------------- |
| `list_articles` / `get_article`               | List metadata only (no Markdown). `get_article` returns the body and `updateTime`. |
| `create_article_draft` / `update_article`     | Create or edit without changing `status`.                                          |
| `publish_article` / `unpublish_article`       | Patch `status` with `expectedUpdateTime`. Does not resend the Markdown.            |
| `list_challenges` / `get_challenge`           | List metadata only (no prompt, hint, or solution).                                 |
| `create_challenge_draft` / `update_challenge` | Create or edit a drill; `articleSlug` copies the article title.                    |
| `publish_challenge` / `unpublish_challenge`   | Patch `status` with `expectedUpdateTime`. Does not resend the drill text.          |

`create_article_draft` and `create_challenge_draft` return `url` for the public page (`/post/{slug}` or `/challenges/{slug}`). That page stays hidden until the piece is published. The response does not link to Studio: an `editors/{uid}` account cannot open `/admin`.

There is no delete tool. Deletion stays in the Studio with an admin account.

## Test

```bash
npx @modelcontextprotocol/inspector node tools/devchronicle-mcp/server.mjs
```

Run the emulators, `npm run seed:admin`, and `npm run migrate:challenges:emulator -- --apply` first, then point the Inspector at the emulator variables.
