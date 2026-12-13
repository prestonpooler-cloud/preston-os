# Preston OS stack

One Portainer stack (`preston-os`) for Caddy, Paperless, nightly backups, and later the hub and every module.
The budget app stays in its own `budget` stack and joins this stack's network.
Plan: https://claude.ai/artifact/AQwcPK84UH1h1UaHzm8KSb

| File | What it is |
| --- | --- |
| `docker-compose.yml` | The stack. Paste into Portainer, or point a Git stack at this repo. |
| `.env.example` | Every variable. Fill in and load into the stack's environment. |
| `Caddyfile` | Routes `*.home.prestonpoolermedia.com` to each app. Goes in `STACK_DIR` (default `/volume1/docker/preston-os`) on the NAS. |
| `caddy/Dockerfile` | Caddy + the `caddy-dns/godaddy` plugin, patched so it accepts a GoDaddy Personal Access Token (`caddy/godaddy-auth.go`). |
| `.github/workflows/caddy-image.yml` | Builds that image, checks the Caddyfile parses with it, pushes `ghcr.io/prestonpooler-cloud/caddy-godaddy:latest`. Reruns monthly for Caddy updates. |

## What runs today vs later

Running now: `caddy`, `paperless` (+ `paperless-redis`), `backup`. Budget runs in its own stack.
Skipped by `profiles: [later]` until their images exist: `hub`, `daily`, `gym`, `inventory`, `triturf`, `media`.
When one ships, delete its `profiles:` line, then Update the stack with Re-pull.

The `import auth` lines for budget and docs are commented out until the hub exists. Budget's `APP_PASSWORD` and Paperless's own login cover them for now. The other subdomains return 502 until their apps run.

## Env vars

**Needed tonight** (the stack refuses to deploy without them):

| Var | Notes |
| --- | --- |
| `LAN_IP` | The UGREEN NAS's LAN IP (it's the Docker host). Caddy binds 80/443 here only. |
| `BASE_DOMAIN` | `prestonpoolermedia.com` |
| `ACME_EMAIL` | Let's Encrypt expiry notices |
| `GODADDY_TOKEN` | GoDaddy Personal Access Token (below). A classic `KEY:SECRET` pair also works. |
| `PAPERLESS_SECRET_KEY` | `openssl rand -hex 32` |
| `PAPERLESS_ADMIN_PASSWORD` | Paperless login `preston`, used on first start only |
| `NAS_PATH` | Host folder on the NAS, e.g. `/volume1/PrestonOS`, with `scans/` and `backups/` inside. Plain bind mounts, no SMB. |
| `BACKUP_PASSPHRASE` | Keep it in your password manager. Backups can't be restored without it. |

Optional tonight, defaults are fine: `STACK_DIR` (`/volume1/docker/preston-os`), `HTTPS_PORT`/`HTTP_PORT` (`443`/`80`), `PUID`/`PGID` (`1000`, should match the owner of `NAS_PATH/scans`; check with `id` over SSH), `PAPERLESS_SSO` (`false`).

### GoDaddy token

developer.godaddy.com → Personal Access Token → Custom → Domains & DNS → turn on reading and updating DNS records (that's all Caddy needs) → pick an expiry. Paste it straight into the Portainer env var `GODADDY_TOKEN`, never into chat or GitHub. Caddy renews certs every ~60 days, so a 1-year token is the practical choice. Put its expiry date on your calendar; when it lapses, renewals fail quietly until the cert expires.

**Later** (leave blank for now): `HUB_SECRET_KEY`, `GOOGLE_CLIENT_*`, `HA_*`, `WEATHER_HOME_ENTITY`, `FARM_LAT/LON`, `PAPERLESS_TOKEN`, and every `*_TOKEN`.

## Deploy tonight

0. **Free 80/443 on the NAS.** UGOS → Control Panel → Device Connection → Portal settings → uncheck "Redirect port 80 to HTTP port" and "Redirect port 443 to HTTPS port". The UGOS web UI stays on its own ports (9999/9443). Check over SSH: `sudo ss -ltnp | grep -E ':(80|443) '` should show nothing.
1. **Folders.** Over SSH: `sudo mkdir -p /volume1/docker/preston-os /volume1/PrestonOS/scans /volume1/PrestonOS/backups` and `sudo chown 1000:1000 /volume1/PrestonOS/scans` (use your PUID/PGID). Or make a `PrestonOS` shared folder in UGOS first and create the subfolders in it.
2. **Caddy image.** Pushing to `main` builds it (Actions tab → caddy-image, or Run workflow by hand). The package is private, so the Docker host needs to be logged in to `ghcr.io` the same way it is for `budget-app` (Portainer → Registries).
3. **Caddyfile on the NAS.** Copy `Caddyfile` to `/volume1/docker/preston-os/Caddyfile` (scp, or `sudo nano` and paste).
4. **Stack.** Portainer → Stacks → Add stack → name `preston-os` → paste `docker-compose.yml` (or Repository: this repo, path `docker-compose.yml`) → add the env vars above → Deploy.
5. **Join the budget stack** (next section).
6. **Check.** `docker logs caddy` should show "certificate obtained successfully" for `home.` and `*.home.`. Then open `https://budget.home.prestonpoolermedia.com` and `https://docs.home.prestonpoolermedia.com`.

## Join the budget stack

Deploy `preston-os` first so the network exists. Then in Portainer → Stacks → `budget` → Editor, add the `networks` line to the `budget` service and the top-level block, and Update the stack:

```yaml
services:
  budget:
    # ...everything already there stays...
    networks: [default, preston-os]

networks:
  preston-os:
    external: true
```

Port 8085 keeps working and your data volume isn't touched. `docker network connect preston-os budget` also works for a quick test, but it's lost the next time the budget container is recreated (like a Re-pull), so use the stack edit.

Check it: `docker exec caddy wget -qO- http://budget:8000/api/health`

## Backups

Every night at 3:30 AM, `backup` pauses the labeled apps for a few seconds and writes one GPG-encrypted archive of this stack's volumes to `NAS_PATH/backups`, keeping 30 days. That's the same box as the data, so it covers mistakes and bad updates, not a dead NAS. Point a UGOS sync/backup job at `backups/` for an offsite copy. The budget app isn't in it; it lives in its own stack and copies its database to its own `/archive` nightly.
