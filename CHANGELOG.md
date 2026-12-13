# Changelog

Versions are per app. Each change is a patch bump; batch them before pushing to `main` (every push rebuilds the image).

## 2026-12-13 · hub v1.0.5 (habits) + Tri Turf v1.0.1 (orders) + gym v1.0.1

### Hub v1.0.5: habit tracker (Daily → Habits + Today tile)
- Habits that are every day, certain weekdays, or N times a week. Optional check-offs per day (e.g. water 8×).
- Tap the circle to check today off. Tap a weekday letter to fix the past week. Streaks (days, or weeks for N-a-week habits), best streak and a 30-day rate.
- "Work out" checks itself off from the gym app on any day with a finished workout (never overwrites a manual entry).
- Starter set: Read my Bible, Pray, Work out (4×/week, from Gym), Drink water (8), Read 10 pages, Phone out of bed.
- Habits tile on Today with a done/due count. Move up/down, archive, delete. New tables `habits`, `habit_log` (auto-created).

### Tri Turf v1.0.1: orders, quotes and deliveries
- Work → Orders: customer, phone, address, town, grass, pallets / big rolls / sq ft, pickup / delivery / delivery + install, day and time, crew/truck, miles, price, deposit, notes.
- Status flow: Quote → Booked → Cut → Out for delivery → Delivered → Paid (or Cancelled). Groups for past due, next 7 days, later, no date, quotes, delivered-not-paid, paid lately.
- Quote calculator from Settings → Pricing: $/sq ft per grass, sq ft per pallet and big roll, delivery base + $/mile after free miles, install $/sq ft, sales tax. Rounds a yard size up to whole pallets, flags anything past 150 miles, shows missing rates. "Price it" on an order fills the price.
- Turn a lead into an order (marks the lead Won). Call, Text and Directions buttons on each order.
- Deliveries tile on Today, orange delivery entries on the calendar and in the subscribed calendar feed, orders in export/CSV.
- Fix: changing a status on a task, lead or campaign sheet no longer shows "Method Not Allowed".
- Pricing starts at $0 and pallet/roll sizes (450/500 sq ft) are placeholders until you set your real numbers.

### Hub tile
- The Tri Turf tile now shows this week's deliveries, square footage, the next job and open quotes.

### Gym v1.0.1
- `/api/hub/today` also returns `workout_days` (last 60 days) so the hub can check off the Work out habit.

## 2026-12-13 · Tri Turf v1.0.0 (new) + hub v1.0.4

### Tri Turf content + work tracker v1.0.0 (`triturf/`, port 8104, turf.prestonpoolermedia.com)

New container. Image `ghcr.io/prestonpooler-cloud/tri-turf`, built by `.github/workflows/triturf-image.yml` (compile check, API tests, build, smoke test).

**Content**
- Board with 8 stages: Idea, Planned, Shooting, Editing, Review, Ready, Scheduled, Posted. Swipe across columns on the phone, tap the arrow on a card to move it along.
- 10 content types (short video, long video, photo set, social post, Google Business post, website article, email, print, paid ad, website change). Each starts with its own production checklist and default platforms.
- Per piece: due date, owner, priority, content pillar, campaign, grass/service tags, caption + hashtags, where the files live on the NAS, notes, linked tasks, duplicate, archive.
- Posting slots per platform with date/time, Planned/Scheduled/Posted/Skip, a per-platform caption, the post link, and results (reach, views, likes, comments, shares, saves, clicks, leads). The piece moves to Scheduled/Posted by itself as slots change.
- Shoots: day, time, location (opens Maps), customer, photo release status, shot list, gear checklist (defaults to the a1 II kit, editable in Settings), and the pieces the shoot feeds. "Reel from this" / "Photo set from this" buttons.
- Campaigns with dates, color, status, goal, budget and spent. Color shows on cards and the calendar.

**Calendar**
- Month view (Mon-Sun) with posts, shoots, due dates, task due dates and renewals. Dots on the phone, titles on desktop. Tap a day for its agenda and "Post this day".
- West Tennessee sod-season playbook: a theme and 5 ideas for every month, one tap to add an idea to the board.
- Subscribable .ics feed (Settings) for Apple/Google Calendar or the hub's calendar list, with a rotate-link button.

**Work**
- Tasks for Marketing, IT, Website, Equipment, Office and Farm. Repeats (daily to yearly) roll the next one forward when checked off. Grouped Overdue / Today / Next 7 days / Later. Starter list of 12 recurring IT + marketing tasks.
- Leads: name, contact, town, source ("how'd you hear about us"), product, square feet, value, status New/Quoted/Won/Lost, campaign.
- Systems: accounts, domains, hosting, software, devices with owner, 2FA on/off, renewal date, cost, monthly/yearly, link, and where the login lives (no passwords). Flags anything without 2FA. Starter list of 12 typical systems.

**Today**
- Weekly posting goal per platform, needs-attention list (late posts, overdue pieces, tasks due), posting today + coming up with one-tap "Posted", next shoots (flags missing releases), pipeline counts, this month's season ideas, renewals in 30 days, leads this month, and last-30-day insights (posts by platform, top posts, leads by source, campaign results).

**Library**
- Assets: where logos, brand files, footage/photo folders, templates, fonts and licensed music live, with tags, license and expiry (expiring licenses show on Today).
- Snippets: captions, calls to action, hashtag sets, review replies, bio. Tap to copy; `{phone}` and `{website}` fill from Settings. Insert into a piece's caption or hashtags.

**JACK (local Ollama, qwen3:14b by default)**
- Captions per platform in the farm's voice (plain-spoken, local, no hype), with "Use for Instagram" / "Make main" / copy.
- Shot lists for a reel, video, photo set or shoot.
- A month of content ideas from the season and what's already planned; pick which to add.

**People and data**
- Own logins with roles: admin (everything + Settings), editor (all the work), view only. Can't remove the last admin. Changing your password signs out your other devices.
- Settings: people, weekly goals, business info (phone, website, area, notes for JACK), JACK URL/model + test, calendar feed, default gear, theme.
- Export everything as JSON, CSV per table, restore from JSON (admin). Data also rides the nightly stack backup.
- Hub contract: `/api/hub/{health,manifest,today}` plus actions `add_idea` and `add_task`, bearer `HUB_TOKEN`.
- PWA: add to home screen, works offline for the app shell.

### Hub v1.0.4
- Tri Turf tile on Today (posts this week vs goal, late items, today's posts, next shoot, open leads). Hidden until Tri Turf is connected.
- Work tab: full Tri Turf tile with a quick "idea or task" box that drops straight into Tri Turf. Replaces the "coming soon" Tri Turf card.
- Clock chip: "N Tri Turf late" or "N posts today".
- Settings → Tri Turf app (URL, token, public URL). Env vars `TRITURF_URL`, `TRITURF_TOKEN`, `TRITURF_PUBLIC_URL` win.

### Stack
- `docker-compose.yml`: `triturf` turned on (no more `profiles: [later]`), with `APP_PASSWORD`, `PUBLIC_URL`, `AI_URL`, `AI_MODEL` and a healthcheck. Hub gets `TRITURF_PUBLIC_URL`.
- `.env.example`: `TRITURF_PASSWORD`, module logins grouped, duplicate AI vars cleaned up.
- `proxmox-caddy.caddy`: `turf.prestonpoolermedia.com -> 10.10.1.25:8104` is live.
