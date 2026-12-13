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

Running now: `hub` (the homepage), `gym`, `triturf`, `paperless` (+ `paperless-redis`), `backup`. Budget runs in its own stack.
Skipped by `profiles: [later]` until their images exist: `daily`, `inventory`, `media`.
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

## Hub (homepage)

`hub/` is the Preston OS homepage: FastAPI + SQLite + a vanilla JS PWA, dark by default (light/auto in Settings).
GitHub Actions (`.github/workflows/hub-image.yml`) builds `ghcr.io/prestonpooler-cloud/preston-os-hub` on every push to `main` that touches `hub/`.

Tabs: **Today** (clock, weather, safe-to-spend, bills, calendar, rooms, locks, now playing, thermostat), **Home** (every room with Warm / Calm / On / Off and a brightness bar), **Money**, **Work** and **Me** (future modules + Settings).

- **Sign-in**: its own login (cookie lasts a year). First visit asks you to pick a password, or set `HUB_PASSWORD`.
- **Home Assistant**: URL + long-lived token in Settings (or `HA_URL`/`HA_TOKEN`). Rooms are your HA areas. Warm = 2700K 75%, Calm = 2200K 30%, On = 4000K 100%. An HA scene in an area with "Warm"/"Calm" in its name overrides the built-in one. Unlocking a door always asks first. The hub can only call light/switch/fan/lock/media/scene/thermostat services.
- **Calendar**: paste Google Calendar's *Secret address in iCal format* in Settings (read-only, no OAuth), or pick a calendar HA already has.
- **Weather**: Open-Meteo, no key. Search your town in Settings.
- **Budget**: reads `/api/hub/today` from budget v1.1.2+ with `BUDGET_TOKEN` = budget's `HUB_TOKEN`. Older budget builds fall back to `/api/cashflow` (only works without `APP_PASSWORD`).
- Add to iPhone: open it in Safari → Share → Add to Home Screen.

Run locally: `cd hub && pip install -r requirements.txt && DATA_DIR=./data uvicorn app.main:app --port 8100`.

## Later: hub sign-in for every app

The original plan had Caddy run `forward_auth` to the hub and pass `X-Remote-User` to each app. That still works with the Proxmox Caddy (`forward_auth 10.10.1.25:8100`), with one change: the app ports are reachable directly on the LAN, so anyone could fake the header. Before turning it on, each app has to trust the header only when the request comes from 10.10.1.26 (a `TRUSTED_PROXY` setting), or the NAS firewall has to limit the module ports to the Caddy LXC. Until then `TRUST_REMOTE_USER` is `false` everywhere and Paperless header sign-on is off.

Future modules in this stack are reached over the `preston-os` Docker network (`http://daily:8000`, etc.). Budget is reached on `http://10.10.1.25:8085` for now; if you'd rather use the network, have the budget stack join it and set `BUDGET_URL=http://budget:8000`:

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

## Daily (inside the hub, v1.0.2+)

The **Daily** tab has three parts. Everything is stored in the hub's own `/data/hub.db`, so it's in the nightly backup with the rest of the hub.

- **To-do**: quick add, optional date, time and area (Personal, Home, Tri Turf, Media, Church). A to-do with a time sends a push at that time.
- **Routines**: recurring things on a fixed schedule (every Sunday, every month, Jan 15/Apr 15/Jun 15/Sep 15 for estimated taxes) or counted from when you did it (HVAC filter every 3 months after the last change). Starter packs: Home upkeep, Money & taxes, Media business.
- **Garage**: log the odometer, set service intervals by miles and/or months, and see what's due soon. It learns your miles per month from the readings and estimates when a mileage-based item comes due. "Log service" marks items done and keeps a history with cost and shop.

The Today screen shows to-dos and routines due today, plus any service that's due soon, and you can check things off right there.

**Reminders** go through Home Assistant: Settings → Reminders → pick `mobile_app_<your phone>`, set the morning push time (default 7:00 AM) and hit "Send a test". Service items only show up in the morning push when they first turn due-soon, when they go overdue, and then once a week, so it doesn't nag daily.


## Gym app (gym.prestonpoolermedia.com)

Its own container like budget (`gym/`, image `ghcr.io/prestonpooler-cloud/gym-tracker`, port 8102, data in the `gym-data` volume as `gym.db`). It replaces Strong/Hevy-style apps:

- **Log workouts** from a routine, from JACK's plan, or empty. Weight × reps, bodyweight reps (+ added weight), timed holds, cardio minutes + miles. Warm-up sets, rest timer with sound/vibration, swap/reorder exercises. Every tap saves to the phone right away and to the server a moment later, so a dead spot in the gym doesn't lose sets.
- **Pre-fills** each set from last time, and bumps the weight (↑ 5 lb, per exercise step) when you hit the top of the rep range on every set.
- **PRs** (heaviest weight, est. 1RM, reps, hold time, distance), history, per-exercise charts and best-weight-for-reps, workouts per week, sets per muscle group, body weight trend.
- **JACK** (Ollama, `qwen3:14b` by default) builds your week from your setup (goal, days, time, equipment, injuries) plus your last 4 weeks of training. Ask for changes in plain English ("knee's sore, swap legs to Saturday") and rebuild. JACK picks exercises/sets/reps/rest; the weights come from your own history. Plans can be saved as routines.
- **Hub**: the Today screen shows a Gym tile (today's plan day, start/resume, week dots, steps). Set `GYM_TOKEN` (`openssl rand -hex 24`) in the preston-os stack env; the hub and the gym both read it.

Setup: set `GYM_TOKEN` (and optionally `AI_URL`) in the stack env, Update the stack with Re-pull, add the `gym.` block from `proxmox-caddy.caddy` + the GoDaddy/UniFi A records, then open gym.prestonpoolermedia.com on the iPhone, pick a password, Share → Add to Home Screen.

### Optional: Apple Health

Steps, active calories, body weight and Apple Watch workouts can come in once a day with a free iOS Shortcut (Shortcuts → Automation → Time of Day, 9 PM, Run Immediately):

1. **Find Health Samples** where Type is Steps, Start Date is Today → **Calculate Statistics** Sum. Repeat for Active Energy (Sum) and Weight (Latest, limit 1).
2. **Find Health Samples** Type Workouts, Start Date is Today (optional).
3. **Dictionary**: `steps`, `active_kcal`, `weight`, and `date` (Format Date → ISO 8601). For workouts add a `workouts` list of dictionaries with `type`, `start` (ISO 8601), `minutes`, `kcal`.
4. **Get Contents of URL**: the URL from Gym → Settings → Apple Health, Method POST, Header `Authorization: Bearer <token from the same screen>`, Request Body JSON = the dictionary.

The paid Health Auto Export app's REST automation also works pointed at the same URL and header. A Watch strength workout near a workout you logged in the app gets merged into it (calories + heart rate) instead of showing twice.


## Tri Turf content + work tracker (turf.prestonpoolermedia.com)

Its own container (`triturf/`, image `ghcr.io/prestonpooler-cloud/tri-turf`, port 8104, data in the `triturf-data` volume as `triturf.db`). Built for whoever runs marketing and IT at Tri Turf Sod Farm. See `CHANGELOG.md` for everything in it.

- **Content board**: every reel, long video, photo set, social post, Google Business post, article, email, print piece, ad and website change, from Idea → Planned → Shooting → Editing → Review → Ready → Scheduled → Posted. Each type starts with its own production checklist (ingest + 2-copy backup, cull, color, captions, export 16:9 + 9:16...).
- **Posting calendar**: each piece gets a slot per platform (Facebook, Instagram, TikTok, YouTube, Google Business, website, email, Nextdoor) with a date/time, status, its own caption, the post link and results (reach, likes, comments, shares, saves, clicks, leads). The piece moves to Posted on its own when every slot is posted. Weekly goals per platform on Today.
- **Shoots**: day, time, location, customer, photo release, shot list, gear checklist (your kit by default), and which pieces the shoot feeds.
- **Campaigns** with dates, color, budget/spent, and the leads they brought in. **Leads** log with "how'd you hear about us" so you can see which platform actually sells sod.
- **Work**: IT, marketing, website and equipment tasks with repeats (starter list: weekly Google Business post, card backups to the NAS, monthly updates, quarterly 2FA review...). **Systems**: every account, domain, software and device with owner, 2FA, renewal date and cost, and where the login lives (never the password).
- **Library**: where brand files, footage folders, templates and licensed music live (paths or links), and caption/CTA/hashtag snippets that fill in `{phone}`.
- **Season playbook**: West Tennessee sod-season themes and ideas for every month (Fescue in fall, Bermuda/Zoysia late spring to summer), one tap to add to the board.
- **JACK** (same Ollama as the gym): captions per platform in the farm's voice, shot lists, and a month of ideas. Nothing is saved until you pick it.
- **Calendar feed**: an .ics link (Settings) for Apple/Google Calendar or the hub's calendar list.
- **People**: admin / editor / view only logins, so Dad and your brother can get Tri Turf without the rest of Preston OS.
- **Hub**: Today shows a Tri Turf tile (posts this week, late items, today's posts, next shoot) and Work has the full tile with a quick idea/task box.

Setup: set `TRITURF_TOKEN` (`openssl rand -hex 24`) in the stack env (optional `TRITURF_PASSWORD`), Update the stack with Re-pull, add the `turf.` block from `proxmox-caddy.caddy` + the GoDaddy/UniFi A records, then open turf.prestonpoolermedia.com, make the admin login, and Share → Add to Home Screen.
