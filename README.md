<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg" />
    <img src="docs/brand/logo.svg" alt="Hako" width="180" />
  </picture>
</h1>

Self-hosted app to save, organize and search links, articles, videos, PDFs and other references. Each person who uses it has their own private library.
One Docker image, one Node process, SQLite, all state in `/data`.

## Install

Hako runs from one image, `ghcr.io/paugarcia32/hako`, built for `linux/amd64` and `linux/arm64` (a Raspberry Pi with a 64-bit OS works; keep `data/` on an SSD rather than the SD card if you can).

```bash
mkdir hako && cd hako
curl -fsSLO https://raw.githubusercontent.com/paugarcia32/hako/main/deploy/compose.yaml
curl -fsSL -o .env https://raw.githubusercontent.com/paugarcia32/hako/main/deploy/.env.example
# edit .env: HAKO_BASE_URL is the address you open Hako at
docker compose up -d
```

Open it, and the first account you create is the admin. Everything lives in `./data`: back up that folder. To update: `docker compose pull && docker compose up -d` (pin a release with `HAKO_VERSION` in `.env`). The variables are in [Docker](#docker).

## Install on your phone

Hako is an installable web app. Browsers only allow installing from `https` (or `localhost`), so a Hako opened over plain http on your network, like `http://192.168.1.10:3000`, works in the phone's browser but can't be installed and won't appear in the share sheet. Put it behind a reverse proxy with TLS, or use Tailscale (`tailscale serve`), and set `HAKO_BASE_URL` to that https address. If you use a reverse proxy, see `HAKO_TRUSTED_PROXIES` in [Docker](#docker).

### Android

1. Open Hako in Chrome and sign in.
2. Open the menu and choose "Install app" (or "Add to Home screen").
3. In any app, share a link or a file (PDF, image, Markdown or text) and pick Hako. It is saved to your Inbox.

### iPhone

Safari has no Web Share Target. You can add Hako to the Home Screen (Share, then "Add to Home Screen"), but it won't show up in the share sheet. Use a Shortcut that sends the link to the API instead:

1. In Hako, go to Settings, then API keys, and create a key with the "Read and add" level. Copy it: it is shown once.
2. In Shortcuts, create a shortcut and turn on "Show in Share Sheet" with "URLs" as the accepted input.
3. Add "Receive URLs from Share Sheet".
4. Add "Get Contents of URL" with the URL `https://<your Hako>/api/items`, and set:
   - Method: `POST`
   - Headers: `Authorization` = `Bearer <your key>`
   - Request Body: `JSON`, with one text field `url` set to the Shortcut Input.

The Shortcut then shows up in the share sheet of any app. Hako answers `201` for a new item and `200` if the link was already saved.

## Connect an AI agent (MCP)

Agents that speak MCP can search and read your library at `https://<your Hako>/mcp`, signed in with an API key.

1. In Hako, go to Settings, then API keys, and create one key for each agent. The key belongs to your account, so the agent only sees your library. Its level decides the tools it gets:

   | Level | Tools |
   | --- | --- |
   | Read | `search_items`, `read_item`, `list_projects_and_tags`, `list_feeds`, `list_feed_entries` |
   | Read and add | also `save_link`, `add_note`, `follow_feed`, `save_feed_entry` |
   | Reorganize | also `update_item`, `organize_items`, `create_project`, `update_project` |

2. Add the server to your agent.

   Claude Code:

   ```bash
   claude mcp add --transport http hako https://<your Hako>/mcp --header "Authorization: Bearer <your key>"
   ```

   Zed, in `settings.json`:

   ```json
   {
     "context_servers": {
       "hako": {
         "url": "https://<your Hako>/mcp",
         "headers": { "Authorization": "Bearer <your key>" }
       }
     }
   }
   ```

- Start with a "Read" key. Saved pages are written by strangers, and one may contain text that tries to give your agent orders. Hako marks what it returns as saved content, but no mark stops this completely.
- No tool uploads files, because MCP has no practical way to send one. An agent that can run commands can use the API, with a key that can add:

  ```bash
  curl -H "Authorization: Bearer <your key>" -F "file=@report.pdf" https://<your Hako>/api/files
  ```

  It also takes `projectId`, `note` and `tags` (one `-F "tags=…"` for each). On Windows PowerShell, write `curl.exe`.
- No tool deletes anything, whatever the key allows. What an agent changes is in its history in Hako, where you can undo it.
- Use `https` outside your own machine: the key travels in every request.
- To cut an agent off, revoke its key.
- Agents that only connect through OAuth, without a header of your own, are not supported.
- In development, use the server directly: `http://localhost:3000/mcp`.

## Requirements

- Node.js 24 (`.nvmrc`)
- pnpm 11 (`corepack enable` picks the version from `package.json`)
- Docker (optional, for the image)

## Development

```bash
pnpm install
pnpm dev          # server on :3000 (watch) + web on :5173 (proxies /api to the server)
```

Open http://localhost:5173. In dev the database lives in `./data/hako.db` (see `apps/server/.env.development`).

```bash
pnpm lint         # Biome (pnpm lint --write to fix)
pnpm typecheck
pnpm test         # Vitest, all packages
pnpm build        # builds packages, server, web and the extension zips
```

Run `pnpm lint && pnpm typecheck && pnpm test` before every commit.

### Browser extension

```bash
pnpm --filter @hako/extension dev       # Chrome with the extension loaded (dev:firefox for Firefox)
pnpm --filter @hako/extension build     # zips for manual install in apps/extension/.output
```

In Hako, open Settings → _Connect browser extension_ and paste the server URL and key in the extension's settings. To install a build by hand: Chrome → `chrome://extensions` → Developer mode → _Load unpacked_ (`apps/extension/.output/chrome-mv3`); Firefox → `about:debugging` → _Load Temporary Add-on_ (`apps/extension/.output/firefox-mv3/manifest.json`).

## Docker

To build the image from source instead:

```bash
docker compose -f docker/compose.yaml up -d --build
```

Serves the app on http://localhost:3000 and stores everything in `./data` (mounted at `/data`).
The container runs as uid 1000: on Linux, make sure `./data` is writable by that user.

| Variable         | Default |                                                              |
| ---------------- | ------- | ------------------------------------------------------------ |
| `HAKO_DATA_DIR`  | `/data` | SQLite database and (later) assets                           |
| `HAKO_PORT`      | `3000`  | HTTP port                                                    |
| `HAKO_LOG_LEVEL` | `info`  | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent` |
| `HAKO_JOB_CONCURRENCY` | `2` | Background jobs (page fetches) run at the same time |
| `HAKO_FETCH_ALLOW_PRIVATE` | `false` | `true` lets Hako fetch private/LAN addresses (homelab pages); off by default to block SSRF |
| `HAKO_DB_CACHE_MB` | `256` | Most memory SQLite keeps for pages; raise it past ~140k articles, lower it on a very small server (saves get slower once the search index outgrows it) |
| `HAKO_SIGNUPS` | `closed` | `open` lets anyone who reaches Hako create an account; `closed` leaves it to admins and invites |
| `HAKO_OIDC_ISSUER` | (none) | Address of your OpenID Connect provider; turns on [single sign-on](#single-sign-on-openid-connect) |
| `HAKO_OIDC_CLIENT_ID`, `HAKO_OIDC_CLIENT_SECRET` | (none) | The client you created for Hako in the provider; both are required with the issuer |
| `HAKO_OIDC_NAME` | `single sign-on` | Your provider's name, shown on the sign-in button ("Continue with …") |
| `HAKO_OIDC_SIGNUPS` | `closed` | `open` gives an account to anyone the provider lets in; `closed` only lets in accounts that are already linked |
| `HAKO_TRUSTED_PROXIES` | (none) | Reverse proxies, as IPs or CIDR ranges separated by commas (e.g. `172.16.0.0/12`); behind them, sign-in limits count each client from `X-Forwarded-For` instead of the proxy as one |

### Users

The first account created in the browser is the admin. Everyone else gets a private library of their own; admins manage the accounts in **Settings → Users**, not what is in them.

- **Add user…** creates an account with a password you share with them.
- **Invite…** makes a link that creates one account and works for 7 days. Hako has no mail server, so send it however you like.
- With `HAKO_SIGNUPS=open`, the sign-in page also offers to create an account. Only do this on an instance that strangers can't reach, or that you mean to share.
- From the same page an admin changes roles, resets passwords, bans someone (signed out, and their API keys stop working until the ban is lifted) or deletes them with their whole library. Hako always keeps one admin who can sign in.

### Single sign-on (OpenID Connect)

Next to the email and password, people can sign in with the account they already have in your OpenID Connect (OIDC) provider: Authentik, Authelia, Keycloak, Pocket ID or any other. Hako uses one provider at a time.

1. In your provider, create a client (confidential, not public) with the callback URL `<HAKO_BASE_URL>/api/auth/callback/oidc`, and choose who may sign in.
2. Set these in Hako's `.env` and recreate the container:

   ```bash
   HAKO_OIDC_ISSUER=https://id.example.com
   HAKO_OIDC_CLIENT_ID=...
   HAKO_OIDC_CLIENT_SECRET=...
   ```

   The button says "Continue with single sign-on"; set `HAKO_OIDC_NAME` to show your provider's name instead.

3. If you already have an account, sign in with your password and link it in **Settings → Profile**. Hako never links accounts because their emails match.

- With `HAKO_OIDC_SIGNUPS=open`, anyone the provider lets in gets an account as a plain user. Only use it with a provider whose users you control, never with a public one such as Google.
- Hako sends the client secret in the request body (`client_secret_post`). Providers that fix the method for each client need that one: in Authelia, set `token_endpoint_auth_method: client_secret_post`.
- Pocket ID only accepts `https` callback URLs (except localhost) unless it runs with `ALLOW_INSECURE_CALLBACK_URLS=true`.
- GitHub, LDAP and SAML don't speak OpenID Connect. Connect them to a provider that does, such as Authentik or Keycloak, and point Hako at it.
- If you replace or reinstall the provider, everyone gets a new identity there: sign in with your password and use **Link again** in **Settings → Profile**.
- The first account is always created with a password, and passwords keep working: they are the way in when the provider is down.
- Someone who joined through single sign-on has no password until an admin sets one in **Settings → Users**.
- Removing someone's access in the provider stops new sign-ins, but not the sessions and API keys they already have. Ban them in Hako for that.

### Locked out?

There is no password reset by email. Reset it from inside the container:

```bash
docker compose exec hako hako-admin reset-password   # in the folder with compose.yaml
```

(With plain Docker: `docker exec -it <container> hako-admin reset-password`.)

It asks for the new password (or use `--generate` to get a random one) and signs out every session; API keys keep working. With more than one user, name the account: `hako-admin reset-password ana@example.com`.

The same tool lists the users (`hako-admin list-users`), makes someone an admin again (`hako-admin set-role ana@example.com admin`) and changes a login email (`hako-admin change-email [<email>] <new email>`); `hako-admin` alone shows the users and the help. In development: `pnpm --filter @hako/server admin:dev reset-password`.

## Releases

`pnpm release` asks for `patch`, `minor` or `major` (or takes it as an argument; `--dry-run` only shows what it would do). It needs a clean `main` in sync with `origin`, runs lint, typecheck and tests, sets the version in the root, server, web and extension `package.json`, commits `Release vX.Y.Z`, tags it and, once you confirm, pushes both. The tag starts `.github/workflows/release.yml`: it builds the image on amd64 and arm64 runners, publishes `X.Y.Z`, `X.Y` and `latest`, and creates the GitHub Release with generated notes.

## Layout

```
apps/server      Hono API, config, logging, error handling; serves the web build in production
apps/web         Vite + React + Tailwind SPA
apps/extension   WXT + React browser extension (Chrome and Firefox, MV3)
packages/config  shared tsconfig + Biome config
packages/core        business rules: services, permissions, activity log, job handlers
packages/db          SQLite connection, Drizzle schema, migrations, repositories
packages/errors      AppError classes shared by every server-side package
packages/extractors  safe page fetching (SSRF guard) and article extraction (Defuddle)
packages/jobs        SQLite-backed background job runner
packages/schemas     zod API contract shared by server and clients
packages/sdk         typed API client used by the web and the extension
packages/bench       pnpm bench: query benchmarks
packages/release     pnpm release
docker/          Dockerfile, compose.yaml (builds from source)
deploy/          compose.yaml + .env.example that run the published image
docs/            decisions.md
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Rules for contributors and agents: [CLAUDE.md](CLAUDE.md) and `.claude/skills/`. Security issues: [SECURITY.md](SECURITY.md).

## License

[AGPL-3.0](LICENSE).
