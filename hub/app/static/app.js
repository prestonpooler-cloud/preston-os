/* Preston OS hub: Today / Home / Money / Work / Me. Vanilla JS, no build step. */
"use strict";

// ------------------------------------------------------------------ icons
const P = {
  grid: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/><path d="M6 6V5a2 2 0 0 1 2-2h9"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  clear: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  night: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  partly: '<path d="M8 2.5V4M3.3 8H2M4.4 4.4l1 1M12.6 4.4l-1 1"/><path d="M5.3 10.6A3.5 3.5 0 0 1 11.6 7"/><path d="M9 20h9a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 9 13a3.5 3.5 0 0 0 0 7z"/>',
  cloudy: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 11 3.5 3.5 0 0 0 7 18z"/>',
  fog: '<path d="M4 9h16M6 13h12M4 17h16M8 5h8"/>',
  drizzle: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 7 3.5 3.5 0 0 0 7 14z"/><path d="M8 18v1M12 18v1M16 18v1M10 21v1M14 21v1"/>',
  rain: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 7 3.5 3.5 0 0 0 7 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
  snow: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 7 3.5 3.5 0 0 0 7 14z"/><path d="M8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01"/>',
  storm: '<path d="M7 14h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 7 3.5 3.5 0 0 0 7 14z"/><path d="M13 14l-3 4h4l-3 4"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  play: '<path d="M7.5 4.5v15l12-7.5z" fill="currentColor"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/>',
  next: '<path d="M5 5v14l10-7z" fill="currentColor"/><path d="M19 5v14"/>',
  prev: '<path d="M19 5v14L9 12z" fill="currentColor"/><path d="M5 5v14"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z"/>',
  power: '<path d="M12 3v9"/><path d="M6.3 6.3a8 8 0 1 0 11.4 0"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  thermo: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-7 4-7 2 0 2 3 0 5l-4 2M14 12c4 0 7 1 7 4 0 2-3 2-5 0l-2-4M12 14c0 4-1 7-4 7-2 0-2-3 0-5l4-2M10 12c-4 0-7-1-7-4 0-2 3-2 5 0l2 4"/>',
  plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
  sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 14c0-3-2-6-7-6 0 4 2 6 7 6z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  check: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 12l3 3 5-6"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4z"/><path d="M12 5v16"/>',
  dumbbell: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  bill: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  wave: '<path d="M0 60 C 20 40, 40 80, 60 60 S 100 40, 120 60" /><path d="M0 70 C 20 50, 40 90, 60 70 S 100 50, 120 70" /><path d="M0 80 C 20 60, 40 100, 60 80 S 100 60, 120 80" /><path d="M0 50 C 20 30, 40 70, 60 50 S 100 30, 120 50" />',
  speaker: '<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3"/><path d="M12 7h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  car: '<path d="M5 17h14M4 17v-5l2-5h12l2 5v5"/><path d="M4 12h16"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.5-1.5a4 4 0 0 1-5-5l2.5 2.5 2-2z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};
const ico = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.grid}</svg>`;
const waveArt = () => `<svg class="i" viewBox="0 0 120 120" preserveAspectRatio="none">${P.wave}</svg>`;

// ------------------------------------------------------------------ helpers
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n, cents = false) => {
  if (n == null || isNaN(n)) return "—";
  const v = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  return (n < 0 ? "-$" : "$") + v;
};
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const dayLabel = (s) => {
  const d = parseDay(s), t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.round((d - t) / 864e5);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff < 7 && diff > 0) return d.toLocaleDateString("en-US", { weekday: "long" });
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};
const hm = (iso) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "");

async function api(path, opts = {}) {
  const r = await fetch(path, {
    method: opts.method || (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "Content-Type": "application/json" } : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  if (r.status === 401 && !path.startsWith("/api/login")) { boot(); throw new Error("Signed out"); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail || `Error ${r.status}`);
  return j;
}

let toastT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}

// ------------------------------------------------------------------ theme
function applyTheme() {
  const pref = localStorage.getItem("theme") || "dark";
  const dark = pref === "dark" || (pref === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $('meta[name="theme-color"]').content = dark ? "#090b10" : "#e8ecf4";
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
applyTheme();

// ------------------------------------------------------------------ state
const S = { tab: "today", weather: null, cal: null, budget: null, home: null, daily: null, gym: null, turf: null, settings: null, user: "", busy: {}, dtab: localStorage.getItem("dtab") || "todo" };
const TABS = [
  ["today", "Today", "grid"], ["daily", "Daily", "check"], ["home", "Home", "home"], ["money", "Money", "wallet"],
  ["work", "Work", "briefcase"], ["me", "Me", "user"],
];

// ------------------------------------------------------------------ boot / sign-in
async function boot() {
  stopPolling();
  let a;
  try { a = await (await fetch("/api/auth", { credentials: "same-origin" })).json(); }
  catch { document.body.innerHTML = `<div class="auth"><div class="card"><h1>Can't reach the hub</h1><p>Check that the container is running.</p></div></div>`; return; }
  if (a.setup) return authScreen(true);
  if (!a.ok) return authScreen(false);
  S.user = a.user; S.version = a.version;
  shell();
}

function authScreen(setup) {
  document.body.innerHTML = `
  <div class="auth"><div class="card">
    <img class="logo" src="/static/icon-192.png" alt="">
    <h1>${setup ? "Welcome to Preston OS" : "Preston OS"}</h1>
    <p>${setup ? "Pick a password for the hub. You'll stay signed in on this device." : "Sign in to your dashboard."}</p>
    <form id="authf" autocomplete="on">
      <input class="field" name="username" autocomplete="username" value="preston" ${setup ? "" : 'aria-label="Username"'}>
      <input class="field" name="password" type="password" autocomplete="${setup ? "new-password" : "current-password"}" placeholder="Password" required autofocus>
      ${setup ? '<input class="field" name="confirm" type="password" autocomplete="new-password" placeholder="Same password again" required>' : ""}
      <button class="btn block">${setup ? "Create and sign in" : "Sign in"}</button>
      <div class="msg" id="authmsg"></div>
    </form>
  </div></div><div class="toast" id="toast"></div>`;
  $("#authf").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (setup && f.password !== f.confirm) return ($("#authmsg").textContent = "Passwords don't match");
    $("#authmsg").textContent = "";
    try {
      await api(setup ? "/api/setup" : "/api/login", { body: { username: f.username, password: f.password } });
      boot();
    } catch (err) { $("#authmsg").textContent = err.message; }
  };
}

function shell() {
  document.body.innerHTML = `
    <main id="view"></main>
    <nav class="tabs">${TABS.map(([id, label, ic]) => `<a href="#${id}" data-tab="${id}">${ico(ic)}<span>${label}</span></a>`).join("")}</nav>
    <div class="scrim" id="scrim"></div><div class="sheet" id="sheet"></div>
    <div class="toast" id="toast"></div>`;
  $("#scrim").onclick = closeSheet;
  document.body.addEventListener("click", onClick);
  document.body.addEventListener("input", onInput);
  document.body.addEventListener("change", onChange);
  window.onhashchange = route;
  route();
  loadAll();
  startPolling();
}

function route() {
  const t = (location.hash || "#today").slice(1);
  S.tab = TABS.some((x) => x[0] === t) ? t : "today";
  document.querySelectorAll("nav.tabs a").forEach((a) => a.classList.toggle("active", a.dataset.tab === S.tab));
  render();
  window.scrollTo(0, 0);
  if (S.tab === "me" && !S.settings) loadSettings();
}

// ------------------------------------------------------------------ data
async function load(key, path) {
  try { S[key] = await api(path); } catch (e) { if (!S[key]) S[key] = { error: e.message }; }
  render();
}
const loadAll = () => Promise.all([
  load("weather", "/api/weather"), load("cal", "/api/calendar?days=7"),
  load("budget", "/api/budget"), load("home", "/api/home"), load("gym", "/api/gym"), load("daily", "/api/daily"), load("habits", "/api/habits"), load("turf", "/api/triturf"),
]);
async function loadSettings() { S.settings = await api("/api/settings"); render(); }

let timers = [];
function startPolling() {
  stopPolling();
  const every = (ms, fn) => timers.push(setInterval(() => { if (document.visibilityState === "visible" && !S.sheetOpen) fn(); }, ms));
  every(1000, tickClock);
  every(5000, () => { if (["today", "home"].includes(S.tab) && !S.dragging) load("home", "/api/home"); });
  every(10 * 60e3, () => load("weather", "/api/weather"));
  every(5 * 60e3, () => load("cal", "/api/calendar?days=7"));
  every(2 * 60e3, () => load("budget", "/api/budget"));
  every(2 * 60e3, () => load("daily", "/api/daily"));
  every(2 * 60e3, () => load("habits", "/api/habits"));
  every(2 * 60e3, () => load("gym", "/api/gym"));
  every(2 * 60e3, () => load("turf", "/api/triturf"));
  document.onvisibilitychange = () => { if (document.visibilityState === "visible") loadAll(); };
}
function stopPolling() { timers.forEach(clearInterval); timers = []; }

// ------------------------------------------------------------------ render
function render() {
  const v = $("#view");
  if (!v) return;
  if (S.sheetOpen && S.sheetRender) S.sheetRender();
  const keepY = window.scrollY;
  const f = document.activeElement, fid = f && v.contains(f) && f.id, fval = fid && f.value, fsel = fid && f.selectionStart;
  v.innerHTML = ({ today: viewToday, daily: viewDaily, home: viewHome, money: viewMoney, work: viewWork, me: viewMe }[S.tab])();
  if (fid && $("#" + fid)) { const n = $("#" + fid); n.value = fval; n.focus({ preventScroll: true }); try { n.setSelectionRange(fsel, fsel); } catch {} }
  window.scrollTo(0, keepY);
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function clockTile(cls = "w2 w2d w3l") {
  const now = new Date();
  let h = now.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  const date = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const name = (S.user || "preston").replace(/^./, (c) => c.toUpperCase());
  const chips = [];
  const todays = (S.cal?.events || []).filter((e) => e.start.slice(0, 10) === ymd(now));
  if (S.cal?.configured) chips.push(`${ico("calendar")} ${todays.length ? `${todays.length} event${todays.length > 1 ? "s" : ""} today` : "Nothing on the calendar"}`);
  const bills = (S.budget?.bills || []).filter((b) => Math.round((parseDay(b.date) - parseDay(ymd(now))) / 864e5) <= 3);
  if (bills.length) chips.push(`${ico("bill")} ${bills.length} bill${bills.length > 1 ? "s" : ""} in 3 days`);
  const dc = S.daily?.summary?.counts;
  if (dc && dc.tasks + dc.routines) chips.push(`${ico("check")} ${dc.tasks + dc.routines} to do today`);
  if (dc?.service) chips.push(`${ico("car")} ${dc.service} service due`);
  const gy = S.gym;
  if (gy?.in_progress) chips.push(`${ico("dumbbell")} ${esc(gy.in_progress.name)} in progress`);
  else if (gy?.plan_today && !gy.plan_today.done) chips.push(`${ico("dumbbell")} ${esc(gy.plan_today.name)} day`);
  else if (gy?.done_today?.length) chips.push(`${ico("dumbbell")} Worked out`);
  const tt = S.turf;
  if (tt?.configured && !tt.error) {
    const late = (tt.posts_late?.length || 0) + (tt.overdue?.length || 0);
    const todayPosts = tt.posts_today?.length || 0;
    if (late) chips.push(`${ico("sprout")} ${late} Tri Turf late`);
    else if (todayPosts) chips.push(`${ico("sprout")} ${todayPosts} post${todayPosts > 1 ? "s" : ""} today`);
  }
  const lit = (S.home?.rooms || []).filter((r) => r.on && !r.hidden).length;
  if (S.home?.rooms) chips.push(`${ico("bulb")} ${lit ? `${lit} room${lit > 1 ? "s" : ""} lit` : "All lights off"}`);
  const open = (S.home?.locks || []).filter((l) => l.state === "unlocked").length;
  if (open) chips.push(`${ico("unlock")} ${open} unlocked`);
  return `<section class="tile clock ${cls}" id="clock">
    <div>
      <div class="time num"><span id="clock-hm">${h}:${pad(now.getMinutes())}</span><small id="clock-ap">${ap}</small></div>
    </div>
    <div>
      <div class="date" id="clock-date">${date}</div>
      <div class="greet">${greeting()}, ${esc(name)}</div>
      ${chips.length ? `<div class="brief">${chips.map((c) => `<span class="chip">${c}</span>`).join("")}</div>` : ""}
    </div>
  </section>`;
}
function tickClock() {
  const el = $("#clock-hm"); if (!el) return;
  const now = new Date(); let h = now.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  const t = `${h}:${pad(now.getMinutes())}`;
  if (el.textContent !== t) { el.textContent = t; $("#clock-ap").textContent = ap; if (now.getMinutes() === 0) render(); }
}

function wIcon(icon, day = true) { return ico(icon === "clear" && !day ? "night" : icon); }

function weatherTile(cls = "w2 w2d w3l") {
  const w = S.weather;
  if (!w) return `<section class="tile weather ${cls}"><div class="skeleton" style="width:40%"></div><div class="skeleton"></div></section>`;
  if (w.error) return `<section class="tile weather ${cls}"><div class="tile-head">${ico("cloudy")} Weather</div><div class="err">${esc(w.error)}</div></section>`;
  const days = w.days.slice(1, 6);
  return `<section class="tile weather ${cls}">
    <div class="now">
      ${wIcon(w.icon, w.day)}
      <div class="t num">${w.temp}<sup>°</sup></div>
      <div class="meta"><b>${esc(w.label)}</b>H ${w.hi}° · L ${w.lo}°<br>${esc(w.location)}</div>
    </div>
    <div class="forecast">${days.map((d) => `<div>
      <span>${parseDay(d.date).toLocaleDateString("en-US", { weekday: "short" })}</span>${wIcon(d.icon)}
      <b class="num">${d.hi}°</b><span class="num">${d.lo}°</span><span class="rain">${d.rain >= 30 ? d.rain + "%" : ""}</span></div>`).join("")}
    </div>
  </section>`;
}

function safeTile(cls = "") {
  const b = S.budget;
  if (!b) return `<section class="tile money ${cls}"><div class="skeleton"></div><div class="skeleton" style="width:60%"></div></section>`;
  const head = `<div class="tile-head">${ico("wallet")} Safe to spend</div>`;
  if (!b.configured) return `<a class="tile money ${cls}" href="#me">${head}<div class="empty">Connect the budget app in <span class="linkish">Settings</span></div></a>`;
  if (b.error) return `<section class="tile money ${cls}">${head}<div class="err">${esc(b.error)}</div></section>`;
  const used = b.spent != null && b.safe_to_spend != null ? Math.min(100, Math.max(0, (b.spent / Math.max(1, b.spent + Math.max(0, b.safe_to_spend))) * 100)) : 0;
  return `<a class="tile money tap ${cls}" href="#money">${head}
    <div class="big num ${b.safe_to_spend < 0 ? "neg" : ""}">${money(b.safe_to_spend)}</div>
    <div class="muted" style="font-size:13px">${money(b.per_day)}/day · ${b.days_left} days left</div>
    <div class="bar"><i style="width:${used}%"></i></div>
  </a>`;
}

function billsTile(cls = "", n = 3) {
  const b = S.budget;
  const head = `<div class="tile-head">${ico("bill")} Bills</div>`;
  if (!b || !b.configured || b.error) return `<section class="tile ${cls}">${head}<div class="empty">${b ? "—" : '<div class="skeleton"></div>'}</div></section>`;
  const bills = (b.bills || []).slice(0, n);
  return `<a class="tile tap ${cls}" href="#money">${head}
    ${bills.length ? `<div class="list">${bills.map((x) => {
      const d = parseDay(x.date);
      return `<div class="li"><div class="grow"><div class="name">${esc(x.name)}</div><div class="sub">${dayLabel(x.date)}</div></div>
      <div class="amt">${x.varies ? "~" : ""}${money(x.amount)}</div></div>`;
    }).join("")}</div>` : `<div class="empty">No bills coming up</div>`}
  </a>`;
}

function calTile(cls = "w2 w2d w2l", days = 3, limit = 6) {
  const c = S.cal;
  const head = `<div class="tile-head">${ico("calendar")} Up next</div>`;
  if (!c) return `<section class="tile ${cls}">${head}<div class="skeleton"></div><div class="skeleton"></div></section>`;
  if (!c.configured) return `<section class="tile ${cls}">${head}<div class="empty">Add your Google Calendar in <button data-act="settings" data-arg="calendars">Settings</button></div></section>`;
  if (c.error) return `<section class="tile ${cls}">${head}<div class="err">${esc(c.error)}</div></section>`;
  const end = new Date(); end.setDate(end.getDate() + days);
  const evs = c.events.filter((e) => parseDay(e.start) < end).slice(0, limit);
  if (!evs.length) return `<section class="tile ${cls}">${head}<div class="empty">Nothing in the next ${days} days</div></section>`;
  let last = "", html = "";
  for (const e of evs) {
    const day = e.start.slice(0, 10) < ymd(new Date()) ? ymd(new Date()) : e.start.slice(0, 10);
    if (day !== last) { html += `<div class="dayhead">${dayLabel(day)}</div>`; last = day; }
    html += `<div class="ev"><div class="when">${e.all_day ? "<b>All day</b>" : `<b>${hm(e.start)}</b>${hm(e.end)}`}</div>
      <div class="what" style="${e.color ? `border-color:${esc(e.color)}` : ""}"><div class="name">${esc(e.title)}</div>
      ${e.where || e.calendar ? `<div class="sub">${esc(e.where || e.calendar)}</div>` : ""}</div></div>`;
  }
  return `<section class="tile ${cls}">${head}${html}</section>`;
}

function roomTile(r) {
  const lit = r.on > 0 || r.switches.some((s) => s.state === "on");
  const state = r.total ? (r.on ? `${r.on} of ${r.total} on${r.brightness ? ` · ${r.brightness}%` : ""}` : "Off")
    : `${r.switches.filter((s) => s.state === "on").length} on`;
  return `<div class="tile tap room ${lit ? "lit" : ""}" data-act="room" data-arg="${esc(r.id)}" role="button">
    <div class="top"><div class="bubble">${ico(r.total ? "bulb" : "plug")}</div>
      <button class="switch ${lit ? "on" : ""}" data-act="room-toggle" data-arg="${esc(r.id)}" aria-label="Toggle ${esc(r.name)}"></button></div>
    <div><div class="name">${esc(r.name)}</div><div class="state">${state}</div></div>
  </div>`;
}

function lockTile(l) {
  const locked = l.state === "locked";
  const label = { locked: "Locked", unlocked: "Unlocked", locking: "Locking…", unlocking: "Unlocking…", jammed: "Jammed" }[l.state] || l.state;
  return `<div class="tile tap room lock ${locked ? "locked" : "unlocked"}" data-act="lock" data-arg="${esc(l.id)}" role="button">
    <div class="top"><div class="bubble">${ico(locked ? "lock" : "unlock")}</div>
      <button class="switch ${locked ? "on" : ""}" data-act="lock" data-arg="${esc(l.id)}" aria-label="Lock ${esc(l.name)}"></button></div>
    <div><div class="name">${esc(l.name)}</div><div class="state ${locked ? "" : "bad"}">${label}</div></div>
  </div>`;
}

function thermoTile(c) {
  return `<section class="tile thermo">
    <div class="tile-head">${ico("thermo")} ${esc(c.name)}</div>
    <div class="big num">${c.current != null ? Math.round(c.current) : "—"}<sup>°</sup></div>
    <div class="muted" style="font-size:13px">${esc(c.action || c.mode)}${c.target != null ? ` · set ${c.target}°` : ""}</div>
    ${c.target != null ? `<div class="steppers"><button data-act="temp" data-arg="${esc(c.id)}" data-d="-1">−</button><button data-act="temp" data-arg="${esc(c.id)}" data-d="1">+</button></div>` : ""}
  </section>`;
}

function mediaTile(cls = "w2 w2d w2l") {
  const h = S.home;
  if (!h?.configured || h.error) return "";
  const m = (h.media || [])[0];
  const head = "";
  if (!m) return `<section class="tile ${cls}"><div class="media"><div class="art wave">${waveArt()}</div><div class="body"><div><div class="title">Nothing playing</div><div class="artist">No media players found</div></div></div></div></section>`;
  const playing = m.state === "playing";
  const vol = m.volume != null ? Math.round(m.volume * 100) : null;
  const art = m.has_art && ["playing", "paused"].includes(m.state)
    ? `<div class="art" style="background-image:url('/api/home/art/${encodeURIComponent(m.id)}?k=${encodeURIComponent(m.art_key || "")}')"></div>`
    : `<div class="art wave">${waveArt()}</div>`;
  return `<section class="tile ${cls}"><div class="media">
    ${art}
    <div class="body">
      <div>
        <button class="player" data-act="pick-player">${ico("speaker")} ${esc(m.name)} ${(h.media.length > 1) ? ico("down") : ""}</button>
        <div class="title">${esc(m.title || (m.state === "off" ? "Off" : m.app || "Idle"))}</div>
        <div class="artist">${esc(m.artist || (m.title ? "" : m.state))}</div>
      </div>
      <div class="controls">
        <button data-act="media" data-arg="${esc(m.id)}" data-do="media_previous_track" aria-label="Previous">${ico("prev")}</button>
        <button class="pp" data-act="media" data-arg="${esc(m.id)}" data-do="media_play_pause" aria-label="Play or pause">${ico(playing ? "pause" : "play")}</button>
        <button data-act="media" data-arg="${esc(m.id)}" data-do="media_next_track" aria-label="Next">${ico("next")}</button>
        ${vol != null ? `<input class="vol" type="range" min="0" max="100" value="${vol}" style="--p:${vol}%" data-act="volume" data-arg="${esc(m.id)}" aria-label="Volume">` : ""}
      </div>
    </div>
  </div></section>`;
}

function homeNotReady() {
  const h = S.home;
  if (!h) return `<section class="tile w2 w4d"><div class="skeleton"></div><div class="skeleton" style="width:50%"></div></section>`;
  if (!h.configured) return `<section class="tile w2 w4d"><div class="tile-head">${ico("home")} Home Assistant</div>
    <div class="empty">Connect Home Assistant to get your rooms, locks and music here. <button data-act="settings" data-arg="ha">Set it up</button></div></section>`;
  if (h.error) return `<section class="tile w2 w4d"><div class="tile-head">${ico("home")} Home Assistant</div><div class="err">${esc(h.error)}</div></section>`;
  return null;
}

function viewToday() {
  const nr = homeNotReady();
  const rooms = (S.home?.rooms || []).filter((r) => !r.hidden);
  return `<div class="grid today">
    ${clockTile()}
    ${weatherTile()}
    ${safeTile("w2l")}
    ${billsTile("w2l")}
    ${calTile()}
    ${dailyTile()}
    ${habitsTile()}
    ${gymTile()}
    ${turfTile()}
  </div>
  <div class="section-label">Home <a href="#home">All rooms</a></div>
  <div class="grid">
    ${nr || rooms.slice(0, 6).map(roomTile).join("") + (S.home.locks || []).map(lockTile).join("") + mediaTile("w2 w2d") + (S.home.climate || []).slice(0, 1).map(thermoTile).join("")}
  </div>`;
}

function homeRoomCard(r) {
  const lit = r.on > 0;
  return `<section class="tile home-room w2 w2d">
    <div class="top"><div class="bubble ${lit ? "lit" : ""}">${ico(r.total ? "bulb" : "plug")}</div>
      <div class="grow"><div style="font-weight:650;font-size:17px">${esc(r.name)}</div>
      <div class="muted" style="font-size:13px">${r.total ? (r.on ? `${r.on} of ${r.total} lights on` : "All off") : `${r.switches.length} switch${r.switches.length > 1 ? "es" : ""}`}</div></div>
      <button class="iconbtn" data-act="room" data-arg="${esc(r.id)}" aria-label="Room details">${ico("chev")}</button></div>
    ${r.total ? sceneButtons(r.id) : switchList(r)}
    ${r.total ? `<input type="range" min="1" max="100" value="${r.brightness || 1}" style="--p:${lit ? r.brightness : 0}%;margin-top:12px" data-act="room-bright" data-arg="${esc(r.id)}" aria-label="${esc(r.name)} brightness">` : ""}
  </section>`;
}
const sceneButtons = (id) => `<div class="scenes">
  <button class="scene warm" data-act="scene" data-arg="${esc(id)}" data-do="warm">${ico("flame")}Warm</button>
  <button class="scene calm" data-act="scene" data-arg="${esc(id)}" data-do="calm">${ico("night")}Calm</button>
  <button class="scene on" data-act="scene" data-arg="${esc(id)}" data-do="on">${ico("clear")}On</button>
  <button class="scene off" data-act="scene" data-arg="${esc(id)}" data-do="off">${ico("power")}Off</button></div>`;
const switchList = (r) => `<div>${r.switches.map((s) => `<div class="dev"><div class="grow">${esc(s.short || s.name)}</div>
  <button class="switch ${s.state === "on" ? "on" : ""}" data-act="ent-toggle" data-arg="${esc(s.id)}"></button></div>`).join("")}</div>`;

function viewHome() {
  const nr = homeNotReady();
  const h = S.home || {};
  const rooms = (h.rooms || []).filter((r) => !r.hidden);
  const on = rooms.reduce((a, r) => a + r.on, 0);
  return `<div class="page-head"><div><h1>Home</h1><div class="sub">${nr ? "" : `${on ? `${on} light${on > 1 ? "s" : ""} on` : "Everything's off"}`}</div></div>
    ${nr ? "" : `<button class="btn ghost sm" data-act="all-off">${ico("power")} All off</button>`}</div>
  <div class="grid">${nr || rooms.map(homeRoomCard).join("")}</div>
  ${nr ? "" : `${(h.locks || []).length || (h.climate || []).length ? `<div class="section-label">Locks & climate</div><div class="grid">${(h.locks || []).map(lockTile).join("")}${(h.climate || []).map(thermoTile).join("")}</div>` : ""}
  <div class="section-label">Now playing</div><div class="grid">${mediaTile("w2 w2d")}</div>`}`;
}

function viewMoney() {
  const b = S.budget;
  const open = b?.public_url ? `<a class="btn ghost sm" href="${esc(b.public_url)}" target="_blank" rel="noopener">${ico("ext")} Open Budget</a>` : "";
  let extra = "";
  if (b?.configured && !b.error) {
    const moves = b.moves || [];
    extra = `
    <section class="tile w2 w2d"><div class="tile-head">${ico("bill")} Coming up</div>
      ${(b.bills || []).length ? `<div class="list">${b.bills.map((x) => {
        const d = parseDay(x.date);
        return `<div class="li"><div class="datebox"><small>${d.toLocaleDateString("en-US", { month: "short" })}</small><b>${d.getDate()}</b></div>
          <div class="grow"><div class="name">${esc(x.name)}</div><div class="sub">${dayLabel(x.date)}${x.kind ? ` · ${esc(x.kind)}` : ""}</div></div>
          <div class="amt">${x.varies ? "~" : ""}${money(x.amount, true)}</div></div>`;
      }).join("")}</div>` : `<div class="empty">No bills in the next couple weeks</div>`}
    </section>
    <section class="tile w2 w2d"><div class="tile-head">${ico("target")} Savings moves</div>
      ${moves.length ? `<div class="list">${moves.map((m) => `<div class="li"><div class="grow"><div class="name">${esc(m.text || m.name)}</div>${m.detail ? `<div class="sub">${esc(m.detail)}</div>` : ""}</div></div>`).join("")}</div>`
        : `<div class="empty">You're caught up on savings transfers</div>`}
      ${b.goals?.length ? `<div style="margin-top:8px">${b.goals.map((g) => `<div class="li" style="display:block"><div style="display:flex;justify-content:space-between"><span class="name">${esc(g.name)}</span><span class="muted num">${money(g.saved)} / ${money(g.target)}</span></div>
        <div class="bar"><i style="width:${Math.min(100, g.target ? (g.saved / g.target) * 100 : 0)}%"></i></div></div>`).join("")}</div>` : ""}
    </section>
    ${b.low_point ? `<section class="tile w2 w2d"><div class="tile-head">${ico("wallet")} Checking low point (45 days)</div>
      <div class="big num ${b.low_point.balance < 0 ? "neg" : ""}">${money(b.low_point.balance)}</div><div class="muted" style="font-size:13px;margin-top:6px">${dayLabel(b.low_point.date)}</div></section>` : ""}`;
  }
  return `<div class="page-head"><div><h1>Money</h1><div class="sub">${b?.month_label || new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}</div></div>${open}</div>
  <div class="grid">${safeTile("w2 w2d")}${b?.configured && !b.error ? `<section class="tile w2 w2d"><div class="tile-head">${ico("bill")} This month</div>
    <div class="list">
      <div class="li"><div class="grow">Spent so far</div><div class="amt">${money(b.spent)}</div></div>
      <div class="li"><div class="grow">Bills still due</div><div class="amt">${money(b.bills_left)}</div></div>
      ${b.goals_left != null ? `<div class="li"><div class="grow">Savings still to move</div><div class="amt">${money(b.goals_left)}</div></div>` : ""}
    </div></section>` : ""}${extra}</div>`;
}

const SOON = {
  work: [
    ["camera", "Preston Pooler Media", "Shoots, clients, invoices and delivery deadlines.", "Planned"],
    ["box", "Gear & inventory", "Cameras, lenses, truck and farm equipment, with receipts from Paperless.", "Planned"],
  ],
  me: [
    ["book", "Journal & faith", "Bible reading plan, prayer list and quick journal.", "Planned"],
  ],
};
const soonCards = (k) => SOON[k].map(([ic, name, desc, tag]) => `<section class="tile soon w2 w2d">
  <div style="display:flex;align-items:center;gap:12px"><div class="bubble">${ico(ic)}</div><div style="flex:1;font-weight:650;font-size:16px">${name}</div><span class="tag">${tag}</span></div>
  <p>${desc}</p></section>`).join("");

function viewWork() {
  return `<div class="page-head"><div><h1>Work</h1><div class="sub">Tri Turf content, IT and marketing, and the media business</div></div></div>
  <div class="grid">${turfTile("w2 w4d", true)}${calTile("w2 w4d", 7, 12)}${soonCards("work")}</div>`;
}

function viewMe() {
  return `<div class="page-head"><div><h1>Me</h1><div class="sub">Signed in as ${esc(S.user)}</div></div>
    <button class="btn ghost sm" data-act="settings">${ico("sliders")} Settings</button></div>
  <div class="grid">${gymTile("w2 w2d")}${soonCards("me")}
    <button class="tile tap w2 w2d" data-act="settings" style="display:flex;align-items:center;gap:12px">
      <div class="bubble">${ico("sliders")}</div><div style="flex:1"><div style="font-weight:650;font-size:16px">Settings</div>
      <div class="muted" style="font-size:13px">Home Assistant, calendars, weather, budget, rooms, theme</div></div>${ico("chev")}</button>
  </div>`;
}

// ------------------------------------------------------------------ Tri Turf (its own app; the hub shows a tile)
const PF_SHORT = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", gbp: "Google", website: "Website", email: "Email", nextdoor: "Nextdoor" };
const relDay = (s) => { const l = dayLabel(s); return /^(Today|Tomorrow|Yesterday)$/.test(l) ? l.toLowerCase() : l; };
function turfTile(cls = "w2 w2d w3l", full = false) {
  const t = S.turf;
  const base = t?.public_url || "";
  const open = base ? `<a class="linkish" href="${esc(base)}/#today" style="font-weight:600">Open</a>` : "";
  const head = `<div class="tile-head">${ico("sprout")} Tri Turf<span class="spacer"></span>${open}</div>`;
  if (!t) return `<section class="tile ${cls}">${head}<div class="skeleton"></div><div class="skeleton" style="width:60%"></div></section>`;
  if (!t.configured) return full ? `<section class="tile ${cls}">${head}<div class="empty">Connect the Tri Turf content and work tracker in <button data-act="settings">Settings</button></div></section>` : "";
  if (t.error) return `<section class="tile ${cls}">${head}<div class="err">${esc(t.error)}</div></section>`;
  const link = (h) => base ? `${esc(base)}/${h}` : "#";
  const w = t.week || { posted: 0, goal: 0, done: 0 };
  const late = [...(t.posts_late || []).map((p) => ({ title: p.title, sub: `${PF_SHORT[p.platform] || p.platform} post late`, id: p.item_id })),
    ...(t.overdue || []).map((i) => ({ title: i.title, sub: `Due ${relDay(i.due)}`, id: i.id }))];
  const todayPosts = (t.posts_today || []).map((p) => ({ title: p.title, sub: `${PF_SHORT[p.platform] || p.platform} today${p.at && p.at.length > 10 ? " at " + p.at.slice(11, 16) : ""}`, id: p.item_id }));
  const rows = [...late.map((r) => ({ ...r, bad: true })), ...todayPosts].slice(0, full ? 6 : 3);
  const tasks = (t.tasks_due || []).length;
  const shoot = (t.shoots || [])[0];
  const o = t.orders, od = (o?.next || []).filter((x) => x.day);
  const ordersLine = o && (od.length || o.quotes) ? `<a class="li" href="${link("#work")}"><div class="grow"><div class="name">${od.length ? `${od.length} deliver${od.length > 1 ? "ies" : "y"} this week${o.week_sqft ? ` · ${o.week_sqft.toLocaleString("en-US")} sq ft` : ""}` : "No deliveries booked"}</div>
    <div class="sub ${o.late ? "neg" : ""}">${[o.late ? `${o.late} past due` : od[0] ? `Next: ${esc(od[0].customer)} ${relDay(od[0].day)}` : "", o.quotes ? `${o.quotes} open quote${o.quotes > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")}</div></div>${ico("chev")}</a>` : "";
  return `<section class="tile ${cls}">${head}
    <div style="display:flex;align-items:baseline;gap:8px"><div class="big num">${w.posted}</div><div class="muted">of ${w.goal} posts this week</div></div>
    <div class="bar"><i style="width:${w.goal ? Math.min(100, (w.done / w.goal) * 100) : 0}%"></i></div>
    ${ordersLine ? `<div class="list" style="margin-top:10px">${ordersLine}</div>` : ""}
    ${rows.length ? `<div class="list" style="margin-top:10px">${rows.map((r) => `<a class="li" href="${link("#item/" + r.id)}"><div class="grow"><div class="name">${esc(r.title)}</div><div class="sub ${r.bad ? "neg" : ""}">${esc(r.sub)}</div></div>${ico("chev")}</a>`).join("")}</div>` : `<div class="muted" style="font-size:13px;margin-top:10px">Nothing late or due to post today.</div>`}
    <div class="muted" style="font-size:12.5px;margin-top:8px">${[tasks ? `${tasks} task${tasks > 1 ? "s" : ""} due` : "", shoot ? `Shoot ${relDay(shoot.day)}: ${esc(shoot.title)}` : "", t.leads?.open ? `${t.leads.open} open lead${t.leads.open > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ") || esc(t.season?.title || "")}</div>
    ${full ? `<div style="display:flex;gap:8px;margin-top:12px"><input class="field" id="turf-idea" placeholder="Quick idea or task for Tri Turf" style="flex:1">
      <button class="btn sm" data-act="turf-idea">Idea</button><button class="btn ghost sm" data-act="turf-task">Task</button></div>` : ""}
  </section>`;
}

// ------------------------------------------------------------------ gym (its own app; the hub shows a tile)
function gymTile(cls = "w2 w2d w3l") {
  const gy = S.gym;
  const base = gy?.public_url || "";
  const open = base ? `<a class="linkish" href="${esc(base)}/#today" style="font-weight:600">Open</a>` : "";
  const head = `<div class="tile-head">${ico("dumbbell")} Gym<span class="spacer"></span>${open}</div>`;
  if (!gy) return `<section class="tile ${cls}">${head}<div class="skeleton"></div><div class="skeleton" style="width:60%"></div></section>`;
  if (!gy.configured) return `<section class="tile ${cls}">${head}<div class="empty">Connect the gym app in <button data-act="settings">Settings</button></div></section>`;
  if (gy.error) return `<section class="tile ${cls}">${head}<div class="err">${esc(gy.error)}</div></section>`;
  const link = (hash) => base ? `${esc(base)}/${hash}` : "#";
  let main = "";
  const exl = (xs) => `<div class="muted" style="font-size:13px;margin:4px 0 12px;line-height:1.45">${xs.slice(0, 6).map(esc).join(" · ")}</div>`;
  if (gy.in_progress) {
    main = `<div style="font-weight:700;font-size:20px">${esc(gy.in_progress.name)}</div><div class="muted" style="font-size:13px;margin:2px 0 12px">In progress · ${gy.in_progress.sets} sets done</div>
      <a class="btn sm" href="${link("#workout")}">${ico("play")} Resume</a>`;
  } else if (gy.plan_today && !gy.plan_today.done) {
    const d = gy.plan_today;
    main = `<div style="font-weight:700;font-size:20px">${esc(d.name)}</div>${d.focus ? `<div class="muted" style="font-size:13px">${esc(d.focus)}</div>` : ""}${exl(d.exercises)}
      <a class="btn sm" href="${link("#plan/" + encodeURIComponent(d.ref))}">${ico("play")} Start</a>`;
  } else if (gy.done_today?.length) {
    const w = gy.done_today[gy.done_today.length - 1];
    main = `<div style="font-weight:700;font-size:20px">${esc(w.name)} done</div>
      <div class="muted" style="font-size:13px;margin-top:2px">${[w.minutes ? `${w.minutes} min` : "", w.sets ? `${w.sets} sets` : "", w.prs ? `${w.prs} PR${w.prs > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")}</div>`;
  } else if (gy.plan?.next) {
    main = `<div style="font-weight:700;font-size:20px">Rest day</div><div class="muted" style="font-size:13px;margin-top:2px">Next: ${esc(gy.plan.next.name)}, ${dayLabel(gy.plan.next.date)}</div>`;
  } else if (gy.next) {
    main = `<div style="font-weight:700;font-size:20px">Up next: ${esc(gy.next.name)}</div>${exl(gy.next.exercises)}
      <a class="btn sm" href="${link("#start/" + gy.next.id)}">${ico("play")} Start</a>`;
  } else {
    main = `<div class="empty">No plan yet. <a class="linkish" href="${link("#jack")}">Have JACK build your week</a></div>`;
  }
  const w = gy.week;
  const dots = w ? `<div style="display:flex;gap:5px;margin-top:14px;align-items:center">${w.days.map((on, i) => `<i title="${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}" style="width:12px;height:12px;border-radius:50%;background:${on ? "var(--good)" : "var(--card2)"}"></i>`).join("")}
    <span class="muted" style="font-size:12.5px;margin-left:6px">${w.count}/${w.goal} this week${gy.streak_weeks ? ` · ${gy.streak_weeks} wk streak` : ""}</span></div>` : "";
  const act = gy.activity?.steps != null ? `<div class="muted" style="font-size:12.5px;margin-top:6px">${Number(gy.activity.steps).toLocaleString()} steps today${gy.latest_weight ? ` · ${gy.latest_weight.weight} lb` : ""}</div>` : "";
  return `<section class="tile ${cls}">${head}${main}${dots}${act}</section>`;
}

// ------------------------------------------------------------------ sheets
function openSheet(renderFn, form = false) {
  S.sheetOpen = true; S.sheetRender = () => { $("#sheet").innerHTML = `<div class="grab"></div>${renderFn()}`; };
  S.sheetRender();
  if (form) S.sheetRender = null;   // a form: don't wipe what's being typed when data refreshes
  $("#scrim").style.display = "block";
  requestAnimationFrame(() => { $("#scrim").classList.add("show"); $("#sheet").classList.add("show"); });
}
function closeSheet() {
  S.sheetOpen = false; S.sheetRender = null;
  $("#scrim").classList.remove("show"); $("#sheet").classList.remove("show");
  setTimeout(() => { if (!S.sheetOpen) $("#scrim").style.display = "none"; }, 300);
  render();
}
const sheetHead = (title, sub = "") => `<div class="head"><div><h2>${title}</h2>${sub ? `<div class="muted" style="font-size:13.5px">${sub}</div>` : ""}</div>
  <button class="x" data-act="close">${ico("x")}</button></div>`;

function roomSheet(id) {
  openSheet(() => {
    const r = (S.home?.rooms || []).find((x) => x.id === id);
    if (!r) return sheetHead("Room") + `<div class="empty">Room not found</div>`;
    const lit = r.on > 0;
    return sheetHead(esc(r.name), r.total ? (r.on ? `${r.on} of ${r.total} lights on` : "All lights off") : "")
      + (r.total ? sceneButtons(r.id) + `<input type="range" min="1" max="100" value="${r.brightness || 1}" style="--p:${lit ? r.brightness : 0}%;margin:14px 0 6px" data-act="room-bright" data-arg="${esc(r.id)}" aria-label="Brightness">` : "")
      + (r.ha_scenes.length ? `<div class="section-label" style="margin-left:0">Scenes</div><div style="display:flex;flex-wrap:wrap;gap:8px">${r.ha_scenes.map((s) => `<button class="chip" data-act="ha-scene" data-arg="${esc(s.id)}">${esc(s.name)}</button>`).join("")}</div>` : "")
      + `<div class="section-label" style="margin-left:0">Devices</div><div class="group">${[...r.lights, ...r.switches].map((d) => `<div class="row">
          <div class="bubble ${d.state === "on" && d.domain === "light" ? "lit" : ""}" style="width:34px;height:34px">${ico(d.domain === "light" ? "bulb" : d.domain === "fan" ? "fan" : "plug")}</div>
          <div class="grow">${esc(d.short || d.name)}<small>${d.state === "on" ? (d.brightness ? `${d.brightness}%` : "On") : d.state === "unavailable" ? "Unavailable" : "Off"}</small></div>
          <button class="switch ${d.state === "on" ? "on" : ""}" data-act="ent-toggle" data-arg="${esc(d.id)}" aria-label="Toggle ${esc(d.name)}"></button></div>`).join("")}</div>`;
  });
}

function lockSheet(id) {
  openSheet(() => {
    const l = (S.home?.locks || []).find((x) => x.id === id);
    if (!l) return sheetHead("Lock");
    const locked = l.state === "locked";
    return sheetHead(esc(l.name), locked ? "Locked" : "Unlocked")
      + `<div class="stack">${locked ? `<button class="btn danger block" data-act="lock-do" data-arg="${esc(l.id)}" data-do="unlock">${ico("unlock")} Unlock ${esc(l.name)}</button>`
        : `<button class="btn block" data-act="lock-do" data-arg="${esc(l.id)}" data-do="lock">${ico("lock")} Lock ${esc(l.name)}</button>`}</div>`;
  });
}

function playerSheet() {
  openSheet(() => sheetHead("Speakers & TVs") + `<div class="group">${(S.home?.media || []).map((m) => `<button class="row" style="width:100%;text-align:left" data-act="set-player" data-arg="${esc(m.id)}">
    <div class="grow">${esc(m.name)}<small>${esc(m.state)}${m.title ? ` · ${esc(m.title)}` : ""}</small></div>
    ${S.home.media[0]?.id === m.id ? `<span class="ok">${ico("check")}</span>` : ""}</button>`).join("")}</div>`);
}

// settings
function settingsSheet(focus) {
  S.settingsFocus = focus;
  if (!S.settings) loadSettings();
  openSheet(settingsBody);
}
function settingsBody() {
  const s = S.settings;
  if (!s) return sheetHead("Settings") + `<div class="skeleton"></div>`;
  const env = new Set(s.from_env || []);
  const theme = localStorage.getItem("theme") || "dark";
  const lockedNote = (k) => env.has(k) ? `<small>Set in the stack's environment</small>` : "";
  const rooms = S.home?.rooms || [];
  const cals = s.calendars || [];
  return sheetHead("Settings", `Preston OS hub v${esc(s.version)}`) + `
  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:4px 4px 8px">Appearance</h3>
  <div class="group"><div class="row"><div class="grow">Theme</div>
    <div class="seg">${["dark", "light", "auto"].map((t) => `<button class="${theme === t ? "on" : ""}" data-act="theme" data-arg="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div></div></div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px" id="set-ha">Home Assistant</h3>
  <div class="group"><div class="stack">
    <input class="field" id="ha_url" placeholder="http://10.10.1.11:8123" value="${esc(s.ha_url || "")}" ${env.has("ha_url") ? "disabled" : ""}>
    <input class="field" id="ha_token" type="password" placeholder="${s.ha_token_set ? "Token saved (paste to replace)" : "Long-lived access token"}" ${env.has("ha_token") ? "disabled" : ""}>
    <div class="note">In HA: your profile → Security → Long-lived access tokens → Create token. ${lockedNote("ha_url")}</div>
    <div style="display:flex;gap:8px"><button class="btn sm" data-act="save-ha">Save</button><button class="btn ghost sm" data-act="test-ha">Test connection</button><span id="ha-test" class="note" style="align-self:center;padding:0"></span></div>
  </div></div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px" id="set-calendars">Calendars</h3>
  <div class="group">
    ${cals.map((c, i) => `<div class="row"><div class="grow">${esc(c.name || "Calendar")}<small>${c.url ? "Google iCal link" : esc(c.entity_id)}</small></div>
      <button class="switch ${c.enabled !== false ? "on" : ""}" data-act="cal-toggle" data-arg="${i}"></button>
      <button class="iconbtn" data-act="cal-del" data-arg="${i}" aria-label="Remove">${ico("trash")}</button></div>`).join("")}
    <div class="stack">
      <input class="field" id="cal_name" placeholder="Name (e.g. Personal)">
      <input class="field" id="cal_url" placeholder="Secret address in iCal format (…/basic.ics)">
      <div class="note">Google Calendar on a computer → Settings → your calendar → Integrate calendar → <b>Secret address in iCal format</b>. Read-only, no Google sign-in needed.</div>
      <button class="btn sm" data-act="cal-add" style="align-self:flex-start">${ico("plus")} Add calendar</button>
    </div>
    <div id="ha-cals"></div>
  </div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Weather location</h3>
  <div class="group"><div class="stack">
    <div>${esc(s.location?.name || "")} <span class="faint num">(${(+s.location?.lat).toFixed(2)}, ${(+s.location?.lon).toFixed(2)})</span></div>
    <div style="display:flex;gap:8px"><input class="field" id="loc_q" placeholder="Search a town"><button class="btn ghost sm" data-act="loc-search">Search</button></div>
    <div id="loc-results"></div>
  </div></div>

  ${rooms.length ? `<h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Rooms</h3>
  <div class="group">${rooms.map((r, i) => `<div class="row"><div class="grow">${esc(r.name)}<small>${r.total} light${r.total === 1 ? "" : "s"}${r.switches.length ? `, ${r.switches.length} switch${r.switches.length > 1 ? "es" : ""}` : ""}</small></div>
    <button class="iconbtn" data-act="room-move" data-arg="${esc(r.id)}" data-d="-1" ${i === 0 ? "disabled" : ""}>${ico("up")}</button>
    <button class="iconbtn" data-act="room-move" data-arg="${esc(r.id)}" data-d="1" ${i === rooms.length - 1 ? "disabled" : ""}>${ico("down")}</button>
    <button class="switch ${r.hidden ? "" : "on"}" data-act="room-hide" data-arg="${esc(r.id)}" aria-label="Show ${esc(r.name)}"></button></div>`).join("")}
    <div class="note">Rooms come from your Home Assistant areas. To give a room its own Warm or Calm, make an HA scene in that area with "Warm" or "Calm" in the name.</div></div>` : ""}

  ${remindersSettings(s, env)}

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Budget app</h3>
  <div class="group"><div class="stack">
    <input class="field" id="budget_url" placeholder="http://10.10.1.25:8085" value="${esc(s.budget_url || "")}" ${env.has("budget_url") ? "disabled" : ""}>
    <input class="field" id="budget_token" type="password" placeholder="${s.budget_token_set ? "Token saved (paste to replace)" : "Hub token (same as budget's HUB_TOKEN)"}" ${env.has("budget_token") ? "disabled" : ""}>
    <input class="field" id="budget_public_url" placeholder="https://budget.prestonpoolermedia.com" value="${esc(s.budget_public_url || "")}" ${env.has("budget_public_url") ? "disabled" : ""}>
    <button class="btn sm" data-act="save-budget" style="align-self:flex-start">Save</button>
  </div></div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Gym app</h3>
  <div class="group"><div class="stack">
    <input class="field" id="gym_url" placeholder="http://gym:8000" value="${esc(s.gym_url || "")}" ${env.has("gym_url") ? "disabled" : ""}>
    <input class="field" id="gym_token" type="password" placeholder="${s.gym_token_set ? "Token saved (paste to replace)" : "Hub token (same as the gym's HUB_TOKEN)"}" ${env.has("gym_token") ? "disabled" : ""}>
    <input class="field" id="gym_public_url" placeholder="https://gym.prestonpoolermedia.com" value="${esc(s.gym_public_url || "")}" ${env.has("gym_public_url") ? "disabled" : ""}>
    <button class="btn sm" data-act="save-gym" style="align-self:flex-start">Save</button>
  </div></div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Tri Turf app</h3>
  <div class="group"><div class="stack">
    <input class="field" id="triturf_url" placeholder="http://triturf:8000" value="${esc(s.triturf_url || "")}" ${env.has("triturf_url") ? "disabled" : ""}>
    <input class="field" id="triturf_token" type="password" placeholder="${s.triturf_token_set ? "Token saved (paste to replace)" : "Hub token (same as Tri Turf's HUB_TOKEN)"}" ${env.has("triturf_token") ? "disabled" : ""}>
    <input class="field" id="triturf_public_url" placeholder="https://turf.prestonpoolermedia.com" value="${esc(s.triturf_public_url || "")}" ${env.has("triturf_public_url") ? "disabled" : ""}>
    <button class="btn sm" data-act="save-turf" style="align-self:flex-start">Save</button>
  </div></div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Account</h3>
  <div class="group"><div class="stack">
    <input class="field" id="pw_old" type="password" placeholder="Current password" autocomplete="current-password">
    <input class="field" id="pw_new" type="password" placeholder="New password" autocomplete="new-password">
    <div style="display:flex;gap:8px"><button class="btn ghost sm" data-act="pw">Change password</button><button class="btn danger sm" data-act="logout">Sign out</button></div>
  </div></div>`;
}

async function loadHaCalendars() {
  const el = $("#ha-cals"); if (!el) return;
  const list = await api("/api/settings/ha-calendars").catch(() => []);
  const have = new Set((S.settings.calendars || []).map((c) => c.entity_id).filter(Boolean));
  const fresh = list.filter((c) => !have.has(c.entity_id));
  if (fresh.length) el.innerHTML = `<div class="note" style="padding-top:8px">Or add a calendar Home Assistant already has:</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;padding-bottom:12px">${fresh.map((c) => `<button class="chip" data-act="cal-add-ha" data-arg="${esc(c.entity_id)}" data-name="${esc(c.name)}">${ico("plus")} ${esc(c.name)}</button>`).join("")}</div>`;
}

async function saveSettings(patch, msg = "Saved") {
  try { S.settings = await api("/api/settings", { body: patch }); toast(msg); render(); loadHaCalendars(); loadNotifyServices(); loadAll(); }
  catch (e) { toast(e.message); }
}

// ------------------------------------------------------------------ actions
async function homeCall(path, body) {
  try { const h = await api(path, { body: body || {} }); S.home = { configured: true, ...h }; render(); }
  catch (e) { toast(e.message); load("home", "/api/home"); }
}
function findRoom(id) { return (S.home?.rooms || []).find((r) => r.id === id); }

async function onClick(e) {
  const el = e.target.closest("[data-act]");
  if (!el || el.tagName === "INPUT") return;
  const { act, arg } = el.dataset;
  if (el.tagName === "A") return;
  e.preventDefault(); e.stopPropagation();
  switch (act) {
    case "close": return closeSheet();
    case "settings": settingsSheet(arg); setTimeout(() => { loadHaCalendars(); loadNotifyServices(); if (arg) $(`#set-${arg}`)?.scrollIntoView({ behavior: "smooth" }); }, 350); return;
    case "room": return roomSheet(arg);
    case "room-toggle": {
      const r = findRoom(arg); const lit = r.on > 0 || r.switches.some((s) => s.state === "on");
      el.classList.toggle("on", !lit); el.closest(".room")?.classList.toggle("lit", !lit);
      return homeCall(`/api/home/room/${encodeURIComponent(arg)}/${lit ? "off" : "resume"}`);
    }
    case "scene": el.animate?.([{ transform: "scale(.92)" }, { transform: "none" }], 200); return homeCall(`/api/home/room/${encodeURIComponent(arg)}/${el.dataset.do}`);
    case "ha-scene": return homeCall(`/api/home/entity/${encodeURIComponent(arg)}/turn_on`);
    case "ent-toggle": el.classList.toggle("on"); return homeCall(`/api/home/entity/${encodeURIComponent(arg)}/toggle`);
    case "all-off": {
      for (const r of (S.home?.rooms || []).filter((x) => x.on && !x.hidden)) await api(`/api/home/room/${encodeURIComponent(r.id)}/off`, { body: {} }).catch(() => {});
      toast("Lights off"); return load("home", "/api/home");
    }
    case "lock": {
      const l = (S.home?.locks || []).find((x) => x.id === arg);
      if (l?.state === "locked") return lockSheet(arg);   // unlocking always asks first
      toast(`Locking ${l?.name || ""}`); return homeCall(`/api/home/entity/${encodeURIComponent(arg)}/lock`);
    }
    case "lock-do": closeSheet(); return homeCall(`/api/home/entity/${encodeURIComponent(arg)}/${el.dataset.do}`);
    case "media": return homeCall(`/api/home/entity/${encodeURIComponent(arg)}/${el.dataset.do}`);
    case "pick-player": if ((S.home?.media || []).length > 1) playerSheet(); return;
    case "set-player": await saveSettings({ media_player: arg }, "Player set"); closeSheet(); return load("home", "/api/home");
    case "temp": {
      const c = (S.home?.climate || []).find((x) => x.id === arg);
      return homeCall(`/api/home/entity/${encodeURIComponent(arg)}/set_temperature`, { temperature: (c?.target || 70) + Number(el.dataset.d) });
    }
    // settings
    case "theme": localStorage.setItem("theme", arg); applyTheme(); return S.sheetRender();
    case "save-ha": {
      const patch = { ha_url: $("#ha_url").value.trim() }; const t = $("#ha_token").value.trim(); if (t) patch.ha_token = t;
      await saveSettings(patch, "Home Assistant saved"); return $("#set-ha")?.scrollIntoView();
    }
    case "test-ha": {
      const out = $("#ha-test"); out.textContent = "Testing…";
      const patch = { ha_url: $("#ha_url").value.trim() }; const t = $("#ha_token").value.trim(); if (t) patch.ha_token = t;
      const r = await api("/api/settings/test/ha", { body: patch }).catch((e) => ({ ok: false, error: e.message }));
      if (r.ok && !(S.settings.from_env || []).includes("ha_url")) {   // it works, so keep it
        await saveSettings(patch, `Connected to ${r.location || "Home Assistant"}`);
        return $("#set-ha")?.scrollIntoView();
      }
      out.innerHTML = r.ok ? `<span class="ok">Connected to ${esc(r.location || "HA")} (${esc(r.version || "")})</span>` : `<span class="bad">${esc(r.error)}</span>`;
      return;
    }
    case "cal-add": {
      const url = $("#cal_url").value.trim().replace(/^webcal:/, "https:"); if (!url) return toast("Paste the iCal link first");
      const cals = [...(S.settings.calendars || []), { name: $("#cal_name").value.trim() || "Calendar", url, enabled: true }];
      return saveSettings({ calendars: cals }, "Calendar added");
    }
    case "cal-add-ha": return saveSettings({ calendars: [...(S.settings.calendars || []), { name: el.dataset.name, entity_id: arg, enabled: true }] }, "Calendar added");
    case "cal-toggle": { const c = [...S.settings.calendars]; c[arg] = { ...c[arg], enabled: c[arg].enabled === false }; return saveSettings({ calendars: c }); }
    case "cal-del": { const c = [...S.settings.calendars]; c.splice(Number(arg), 1); return saveSettings({ calendars: c }, "Removed"); }
    case "loc-search": {
      const q = $("#loc_q").value.trim(); if (!q) return;
      const res = await api(`/api/settings/geocode?q=${encodeURIComponent(q)}`).catch(() => []);
      $("#loc-results").innerHTML = res.length ? res.map((r) => `<button class="chip" style="margin:0 6px 6px 0" data-act="loc-set" data-lat="${r.lat}" data-lon="${r.lon}" data-name="${esc(r.name)}">${esc(r.name)}</button>`).join("") : `<div class="note">No matches</div>`;
      return;
    }
    case "loc-set": return saveSettings({ location: { name: el.dataset.name, lat: +el.dataset.lat, lon: +el.dataset.lon } }, "Location saved");
    case "room-hide": {
      const cfg = { hidden: [], order: [], ...(S.settings.rooms || {}) }; const h = new Set(cfg.hidden);
      h.has(arg) ? h.delete(arg) : h.add(arg); cfg.hidden = [...h];
      await saveSettings({ rooms: cfg }); return load("home", "/api/home");
    }
    case "room-move": {
      const ids = (S.home.rooms || []).map((r) => r.id); const i = ids.indexOf(arg); const j = i + Number(el.dataset.d);
      if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]];
      await saveSettings({ rooms: { hidden: [], ...(S.settings.rooms || {}), order: ids } }); return load("home", "/api/home");
    }
    case "save-budget": {
      const patch = { budget_url: $("#budget_url").value.trim(), budget_public_url: $("#budget_public_url").value.trim() };
      const t = $("#budget_token").value.trim(); if (t) patch.budget_token = t;
      return saveSettings(patch, "Budget saved");
    }
    case "save-turf": {
      const patch = { triturf_url: $("#triturf_url").value.trim(), triturf_public_url: $("#triturf_public_url").value.trim() };
      const t = $("#triturf_token").value.trim(); if (t) patch.triturf_token = t;
      await saveSettings(patch, "Tri Turf saved"); return load("turf", "/api/triturf");
    }
    case "turf-idea": case "turf-task": {
      const v = $("#turf-idea").value.trim(); if (!v) return toast("Type something first");
      try { await api(`/api/triturf/${act === "turf-idea" ? "add_idea" : "add_task"}`, { body: { title: v } }); $("#turf-idea").value = ""; toast(act === "turf-idea" ? "Idea added to the board" : "Task added"); load("turf", "/api/triturf"); }
      catch (e) { toast(e.message); }
      return;
    }
    case "save-gym": {
      const patch = { gym_url: $("#gym_url").value.trim(), gym_public_url: $("#gym_public_url").value.trim() };
      const t = $("#gym_token").value.trim(); if (t) patch.gym_token = t;
      await saveSettings(patch, "Gym saved"); return load("gym", "/api/gym");
    }
    case "pw": try { await api("/api/password", { body: { old: $("#pw_old").value, new: $("#pw_new").value } }); toast("Password changed"); } catch (err) { toast(err.message); } return;
    case "logout": await api("/api/logout", { body: {} }).catch(() => {}); closeSheet(); return boot();
    default: return /^(habit|hwday)/.test(act) ? habitClick(act, arg, el) : dailyClick(act, arg, el);
  }
}

let rangeT;
function onInput(e) {
  const el = e.target;
  if (el.type === "range") el.style.setProperty("--p", el.value + "%");
  if (el.dataset.act === "room-bright" || el.dataset.act === "volume") S.dragging = true;
}
function onChange(e) {
  const el = e.target; const { act, arg } = el.dataset; S.dragging = false;
  if (act === "room-bright") homeCall(`/api/home/room/${encodeURIComponent(arg)}/brightness`, { brightness: Number(el.value) });
  if (act === "volume") homeCall(`/api/home/entity/${encodeURIComponent(arg)}/volume_set`, { volume_level: Number(el.value) / 100 });
}

// ------------------------------------------------------------------ start
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
boot();
