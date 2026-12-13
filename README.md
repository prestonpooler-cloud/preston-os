# Preston OS stack

One Portainer stack (`preston-os`) on the UGREEN NAS (10.10.1.25) for Paperless, nightly backups, and later the hub and every module.
HTTPS is handled by the existing Caddy LXC on Proxmox (10.10.1.26). The budget app stays in its own `budget` stack.
Plan: https://claude.ai/artifact/AQwcPK84UH1h1UaHzm8KSb

| File | What it is |
| --- | --- |
| `docker-compose.yml` | The stack. Paste into Portainer, or point a Git stack at this repo. |
| `.env.example` | Every variable. Fill in and load into the stack's environment. |
| `proxmox-caddy.caddy` | Site blocks to paste into the Proxmox Caddy's Caddyfile. |

## How it fits together

```
phone / laptop (LAN or Tailscale)
   -> budget.prestonpoolermedia.com  (public GoDaddy A record, like jack)
   -> Caddy LXC 10.10.1.26  (import private: LAN + 100.64.0.0/10 only, else 403)
   -> NAS 10.10.1.25:<port>
```

Port map on the NAS:

| App | Port | Name |
| --- | --- | --- |
| budget (own stack) | 8085 | budget. |
| paperless | 8010 | docs. |
| hub | 8100 | home. |
| daily | 8101 | daily. |
| gym | 8102 | gym. |
| inventory | 8103 | gear. |
| triturf | 8104 | turf. |
| media | 8105 | media. |

Every new module follows the same pattern: give it a host port here, add a `import private` block on the Proxmox Caddy, and add a GoDaddy A record.

## What runs today vs later

Running now: `paperless` (+ `paperless-redis`), `backup`. Budget runs in its own stack, untouched.
Skipped by `profiles: [later]` until their images exist: `hub`, `daily`, `gym`, `inventory`, `triturf`, `media`.
When one ships, delete its `profiles:` line, Update the stack with Re-pull, and uncomment its block in `proxmox-caddy.caddy`.

## Env vars

**Needed tonight** (the stack refuses to deploy without them):

| Var | Notes |
| --- | --- |
| `BASE_DOMAIN` | `prestonpoolermedia.com` (Paperless trusts `https://docs.<BASE_DOMAIN>`) |
| `PAPERLESS_SECRET_KEY` | `openssl rand -hex 32` |
| `PAPERLESS_ADMIN_PASSWORD` | Paperless login `preston`, used on first start only |
| `NAS_PATH` | e.g. `/volume1/PrestonOS`, with `scans/` and `backups/` inside |
| `BACKUP_PASSPHRASE` | Keep it in your password manager. Backups can't be restored without it. |

Optional, defaults are fine: `PUID`/`PGID` (`1000`, should own `NAS_PATH/scans`; check with `id` over SSH).

**Later** (leave blank): `HUB_SECRET_KEY`, `GOOGLE_CLIENT_*`, `HA_*`, `WEATHER_HOME_ENTITY`, `FARM_LAT/LON`, `PAPERLESS_TOKEN`, every `*_TOKEN`.

## Deploy tonight

1. **Folders on the NAS** (SSH): `sudo mkdir -p /volume1/PrestonOS/scans /volume1/PrestonOS/backups && sudo chown 1000:1000 /volume1/PrestonOS/scans` (use your PUID/PGID).
2. **Stack.** Portainer → Stacks → Add stack → `preston-os` → paste `docker-compose.yml` (or Repository: this repo) → add the env vars above → Deploy. Check `http://10.10.1.25:8010` loads Paperless.
3. **DNS.** In GoDaddy, add A records for `budget` and `docs` pointing where `jack` points.
4. **Caddy.** On the LXC: paste the blocks from `proxmox-caddy.caddy` into `/etc/caddy/Caddyfile`, then `caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy`.
5. **Check** `https://budget.prestonpoolermedia.com` and `https://docs.prestonpoolermedia.com` from home and over Tailscale. From cellular without Tailscale you should get the 403.

## Later: hub sign-in

The original plan had Caddy run `forward_auth` to the hub and pass `X-Remote-User` to each app. That still works with the Proxmox Caddy (`forward_auth 10.10.1.25:8100`), with one change: the app ports are reachable directly on the LAN, so anyone could fake the header. Before turning it on, each app has to trust the header only when the request comes from 10.10.1.26 (a `TRUSTED_PROXY` setting), or the NAS firewall has to limit the module ports to the Caddy LXC. Until then `TRUST_REMOTE_USER` is `false` everywhere and Paperless header sign-on is off.

The hub talks to modules over the `preston-os` Docker network (`http://budget:8000`, etc.). When the hub ships, the budget stack joins it:

```yaml
services:
  budget:
    networks: [default, preston-os]
networks:
  preston-os:
    external: true
```

## Backups

Every night at 3:30 AM, `backup` pauses the labeled apps for a few seconds and writes one GPG-encrypted archive of this stack's volumes to `NAS_PATH/backups`, keeping 30 days. That's the same box as the data, so it covers mistakes and bad updates, not a dead NAS. Point a UGOS sync/backup job at `backups/` for an offsite copy. Budget isn't in it; it copies its own database to its `/archive` nightly.

## Unused: caddy-godaddy image

An earlier version ran its own Caddy with a GoDaddy DNS plugin (`ghcr.io/prestonpooler-cloud/caddy-godaddy`). It isn't used now. You can delete the package under your GitHub profile → Packages. The build files are in this repo's history (commit `f1e4b31`) if a DNS-challenge wildcard cert is ever wanted.
