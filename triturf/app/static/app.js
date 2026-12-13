/* Preston OS · Tri Turf: content + work tracker. Today / Content / Calendar / Work / Library. Vanilla JS, no build step. */
"use strict";

// ------------------------------------------------------------------ icons
const P = {
  truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  grid: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
  sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4-3-7-8-7 0 4 3 7 8 7z"/><path d="M12 14c0-4 3-7 8-7 0 4-3 7-8 7z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  checks: '<path d="M3 7l3 3 5-6M13 7h8M3 15l3 3 5-6M13 15h8"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  megaphone: '<path d="M3 10v4h4l7 4V6L7 10z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  shieldok: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  dollar: '<path d="M12 3v18M16.5 7.5c0-1.9-2-3-4.5-3s-4.5 1.2-4.5 3.2c0 4.6 9 2.4 9 7 0 2-2 3.3-4.5 3.3S7.5 16 7.5 14"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  dots: '<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>',
};
const ico = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.grid}</svg>`;
const KIND_ICO = { reel: "video", video: "film", photo: "camera", post: "megaphone", gbp: "pin", blog: "edit", email: "megaphone", print: "flag", ad: "dollar", website: "server" };
const PF_SHORT = { facebook: "FB", instagram: "IG", tiktok: "TT", youtube: "YT", gbp: "G", website: "WEB", email: "@", nextdoor: "ND" };

// ------------------------------------------------------------------ helpers
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const todayStr = () => ymd(new Date());
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const money = (n) => n == null ? "" : "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
const daysFrom = (s) => Math.round((parseDay(s) - parseDay(todayStr())) / 864e5);
const dayLabel = (s) => {
  if (!s) return "";
  const diff = daysFrom(s), d = parseDay(s);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 0 && diff < 7) return d.toLocaleDateString("en-US", { weekday: "long" });
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
};
const relDay = (s) => { const l = dayLabel(s); return /^(Today|Tomorrow|Yesterday)$/.test(l) ? l.toLowerCase() : l; };
const timeLabel = (hm) => { if (!hm) return ""; let [h, m] = hm.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${pad(m)} ${ap}`; };
const atLabel = (at) => at ? `${dayLabel(at.slice(0, 10))}${at.length > 10 ? " · " + timeLabel(at.slice(11, 16)) : ""}` : "No date yet";
const dueCls = (s) => !s ? "" : daysFrom(s) < 0 ? "late" : daysFrom(s) <= 2 ? "soon" : "";
const pf = (p, st = "") => `<span class="pf ${esc(p)} ${st ? "s-" + esc(st) : ""}" title="${esc(platLabel(p))}">${PF_SHORT[p] || "?"}</span>`;
const platLabel = (p) => (S.meta?.platforms || []).find((x) => x[0] === p)?.[1] || p;
const stageLabel = (k) => (S.meta?.stages || []).find((x) => x[0] === k)?.[1] || k;
const kindLabel = (k) => S.meta?.kinds?.[k] || k;
const opts = (list, cur, blank) => (blank != null ? `<option value="">${esc(blank)}</option>` : "") +
  list.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(cur ?? "") ? "selected" : ""}>${esc(l)}</option>`; }).join("");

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
// writes go through one queue so a blur-save and a tap never race each other
let writeQ = Promise.resolve();
const write = (path, body, method) => (writeQ = writeQ.catch(() => {}).then(() => api(path, { body: body || {}, method })));

let toastT;
function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}
async function copyText(text, msg = "Copied") {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast(msg); }
}
const fillBrand = (t) => String(t || "").replace(/\{phone\}/g, S.meta?.brand?.phone || "{phone}").replace(/\{website\}/g, S.meta?.brand?.website || "{website}");

// ------------------------------------------------------------------ state
const S = {
  tab: "today", meta: null, today: null, board: null, cal: null, calMonth: null, calSel: todayStr(), lists: {},
  seg: { content: localStorage.getItem("seg-content") || "board", work: localStorage.getItem("seg-work") || "tasks", library: localStorage.getItem("seg-library") || "assets" },
  f: { kind: "", campaign: "", mine: false, area: "", q: "" },
};
const TABS = [["today", "Today", "sprout"], ["content", "Content", "film"], ["cal", "Calendar", "calendar"], ["work", "Work", "checks"], ["library", "Library", "folder"]];
let D = "";   // "disabled" for view-only logins

async function boot() {
  stopTimers();
  let a;
  try { a = await (await fetch("/api/auth", { credentials: "same-origin" })).json(); }
  catch { document.body.innerHTML = `<div class="auth"><div class="card"><h1>Can't reach Tri Turf</h1><p>Check that the container is running.</p></div></div>`; return; }
  if (a.setup) return authScreen(true);
  if (!a.ok) return authScreen(false);
  S.user = a.user; S.version = a.version;
  D = a.user.role === "viewer" ? "disabled" : "";
  document.documentElement.classList.toggle("ro", !!D);
  shell();
}

function authScreen(setup) {
  document.body.innerHTML = `
  <div class="auth"><div class="card">
    <img class="logo" src="/static/icon-192.png" alt="">
    <h1>${setup ? "Set up Tri Turf" : "Tri Turf"}</h1>
    <p>${setup ? "Make the admin login. You can add Dad and the crew later in Settings." : "Sign in to the content and work tracker."}</p>
    <form id="authf" autocomplete="on">
      <input class="field" name="username" autocomplete="username" value="${setup ? "preston" : ""}" placeholder="Username" aria-label="Username" required>
      <input class="field" name="password" type="password" autocomplete="${setup ? "new-password" : "current-password"}" placeholder="Password" required ${setup ? "" : "autofocus"}>
      ${setup ? '<input class="field" name="confirm" type="password" autocomplete="new-password" placeholder="Same password again" required>' : ""}
      <button class="btn block">${setup ? "Create and sign in" : "Sign in"}</button>
      <div class="msg" id="authmsg"></div>
    </form>
  </div></div><div class="toast" id="toast"></div>`;
  $("#authf").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (setup && f.password !== f.confirm) return ($("#authmsg").textContent = "Passwords don't match");
    try { await api(setup ? "/api/setup" : "/api/login", { body: { username: f.username, password: f.password } }); boot(); }
    catch (err) { $("#authmsg").textContent = err.message; }
  };
}

function shell() {
  document.body.innerHTML = `
    <main id="view"></main>
    <button class="fab w-only" data-act="quick" aria-label="Add">${ico("plus")}</button>
    <nav class="tabs" id="tabs">${TABS.map(([id, label, ic]) => `<a href="#${id}" data-tab="${id}">${ico(ic)}<span>${label}</span></a>`).join("")}</nav>
    <div class="scrim" id="scrim"></div><div class="sheet" id="sheet"></div>
    <div class="toast" id="toast"></div>`;
  $("#scrim").onclick = () => closeSheet();
  document.body.addEventListener("click", onClick);
  document.body.addEventListener("change", onChange);
  document.body.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset.enter) { e.preventDefault(); onClick({ target: $(`[data-act="${e.target.dataset.enter}"]`) || e.target, preventDefault() {} }); } });
  window.onhashchange = route;
  api("/api/meta").then((m) => { S.meta = m; route(); }).catch((e) => toast(e.message));
  startTimers();
}

function route() {
  const h = (location.hash || "#today").slice(1);
  const [t, arg] = h.split("/");
  if (t === "item" && arg) { history.replaceState(null, "", "#content"); S.tab = "content"; openItem(Number(arg)); }
  else S.tab = TABS.some((x) => x[0] === t) ? t : "today";
  $$("nav.tabs a").forEach((a) => a.classList.toggle("active", a.dataset.tab === S.tab));
  refresh();
  render();
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------------ data
async function load(key, path, pick) {
  try { const j = await api(path); S[key] = pick ? pick(j) : j; } catch (e) { if (!S[key]) S[key] = { error: e.message }; }
  render();
}
async function loadList(t, q = "") {
  try { S.lists[t] = (await api(`/api/${t}${q}`)).rows; } catch (e) { toast(e.message); }
  render();
}
function calRange() {
  const m = S.calMonth || (S.calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  return [start, addDays(start, 41)];
}
function refresh() {
  if (!S.meta) return;
  if (S.tab === "today") load("today", "/api/today");
  if (S.tab === "content") {
    load("board", "/api/board", (j) => j.items);
    if (S.seg.content === "shoots") loadList("shoots");
    loadList("campaigns");
  }
  if (S.tab === "cal") { const [a, b] = calRange(); load("cal", `/api/calendar?start=${ymd(a)}&end=${ymd(b)}`); }
  if (S.tab === "work") { loadList(S.seg.work === "tasks" ? "tasks" : S.seg.work); if (S.seg.work === "leads") loadList("campaigns"); }
  if (S.tab === "library") loadList(S.seg.library);
}

let timers = [];
function startTimers() {
  stopTimers();
  timers.push(setInterval(() => { if (document.visibilityState === "visible" && !S.sheetOpen) refresh(); }, 120e3));
  document.onvisibilitychange = () => { if (document.visibilityState === "visible" && !S.sheetOpen) refresh(); };
}
function stopTimers() { timers.forEach(clearInterval); timers = []; }

// ------------------------------------------------------------------ render
function render() {
  const v = $("#view"); if (!v) return;
  if (S.sheetOpen && S.sheetRender) S.sheetRender();
  if (!S.meta) { v.innerHTML = `<div class="skeleton" style="height:40px;margin-top:40px"></div>`; return; }
  const keepY = window.scrollY;
  const f = document.activeElement, fid = f && v.contains(f) && f.id, fval = fid && f.value;
  v.innerHTML = ({ today: viewToday, content: viewContent, cal: viewCal, work: viewWork, library: viewLibrary }[S.tab])();
  if (fid && $("#" + fid)) { const n = $("#" + fid); n.value = fval; n.focus({ preventScroll: true }); }
  window.scrollTo(0, keepY);
}

const head = (title, sub = "", extra = "") => `<div class="page-head"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div>
  <div class="acts">${extra}<button class="round" data-act="settings" aria-label="Settings">${ico("sliders")}</button></div></div>`;
const segbar = (key, items) => `<div class="segbar"><div class="seg">${items.map(([k, l]) => `<button class="${S.seg[key] === k ? "on" : ""}" data-act="seg" data-arg="${key}" data-do="${k}">${l}</button>`).join("")}</div></div>`;
const skel = () => `<div class="tile w2 w4d"><div class="skeleton"></div><div class="skeleton" style="width:60%"></div></div>`;
const emptyTile = (msg, cls = "w2 w4d") => `<section class="tile ${cls}"><div class="empty">${msg}</div></section>`;

// ------------------------------------------------------------------ Today
function viewToday() {
  const s = S.today;
  const date = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  if (!s) return head("Tri Turf", date) + `<div class="grid">${skel()}</div>`;
  if (s.error) return head("Tri Turf", date) + `<div class="grid">${emptyTile(esc(s.error))}</div>`;
  const w = s.week;
  const attention = [
    ...s.posts_late.map((p) => postRow(p, true)),
    ...s.overdue.map((i) => itemRow(i)),
    ...s.due_today.map((i) => itemRow(i)),
    ...s.tasks_due.map((t) => taskRow(t)),
  ];
  const ren = [...s.renewals.map((r) => ({ name: r.name, day: r.renews, extra: r.cost ? `${money(r.cost)}${r.cycle ? "/" + (r.cycle === "yearly" ? "yr" : "mo") : ""}` : "", act: "system", id: r.id })),
    ...s.expiring.map((a) => ({ name: `${a.name} license`, day: a.expires, extra: "", act: "asset", id: a.id }))];
  return head("Tri Turf", date) + `
  <div class="grid today">
    <section class="tile hero w2 w4d w3l">
      <div class="tile-head">${ico("megaphone")} This week's posting<span class="spacer"></span><a class="linkish" href="#cal">Calendar</a></div>
      <div class="big num">${w.posted}<span class="muted" style="font-size:18px;font-weight:600"> / ${w.goal} posts</span></div>
      <div class="bar"><i style="width:${w.goal ? Math.min(100, (w.done / w.goal) * 100) : 0}%"></i></div>
      ${w.by_platform.length ? `<div class="pgoal">${w.by_platform.map((x) => `<div class="${x.done >= x.goal ? "met" : ""}">${pf(x.platform)}<div><b class="num">${x.done}/${x.goal}</b><small> ${esc(x.label)}</small></div></div>`).join("")}</div>`
        : `<div class="note">Set weekly goals per platform in <button class="linkish" data-act="settings" data-arg="goals">Settings</button>.</div>`}
    </section>
    <section class="tile w2 w2d w3l">
      <div class="tile-head">${ico("clock")} Needs attention<span class="spacer"></span>${attention.length ? `<span class="tag ${s.posts_late.length + s.overdue.length ? "bad" : "warn"}">${attention.length}</span>` : ""}</div>
      ${attention.length ? `<div class="list">${attention.slice(0, 8).join("")}</div>${attention.length > 8 ? `<div class="note">+${attention.length - 8} more</div>` : ""}` : `<div class="empty">Nothing late. You're caught up.</div>`}
    </section>
    ${ordersTile(s.orders)}
    <section class="tile w2 w2d w3l">
      <div class="tile-head">${ico("calendar")} Posting today</div>
      ${s.posts_today.length ? `<div class="list">${s.posts_today.map((p) => postRow(p)).join("")}</div>` : `<div class="empty">Nothing scheduled today.${s.posts_next.length ? "" : ` <button data-act="quick">Plan something</button>`}</div>`}
      ${s.posts_next.length ? `<div class="section-label" style="margin:14px 0 4px">Coming up</div><div class="list">${s.posts_next.slice(0, 4).map((p) => postRow(p)).join("")}</div>` : ""}
    </section>
    <section class="tile w2 w2d w3l">
      <div class="tile-head">${ico("camera")} Shoots<span class="spacer"></span><button class="linkish w-only" data-act="new-shoot">Plan one</button></div>
      ${s.shoots.length ? `<div class="list">${s.shoots.map((x) => { const d = parseDay(x.day); return `<button class="li" data-act="shoot" data-arg="${x.id}" style="width:100%;text-align:left">
        <div class="datebox"><small>${d.toLocaleDateString("en-US", { month: "short" })}</small><b>${d.getDate()}</b></div>
        <div class="grow"><div class="name">${esc(x.title)}</div><div class="sub">${[dayLabel(x.day), timeLabel(x.time), x.location].filter(Boolean).map(esc).join(" · ")}</div></div>
        ${x.customer && x.release !== "signed" ? `<span class="tag warn">Release</span>` : ""}</button>`; }).join("")}</div>` : `<div class="empty">No shoots planned.</div>`}
    </section>
    <section class="tile w2 w2d w3l">
      <div class="tile-head">${ico("film")} Pipeline<span class="spacer"></span><a class="linkish" href="#content">Board</a></div>
      ${pipelineBars(s.counts)}
    </section>
    <section class="tile w2 w4d w3l">
      <div class="tile-head">${ico("sprout")} ${esc(s.season.month)}: ${esc(s.season.title)}<span class="spacer"></span>${S.meta.jack ? `<button class="linkish w-only" data-act="jack-ideas">${ico("spark")} More from JACK</button>` : ""}</div>
      <div class="muted" style="font-size:13.5px;margin-bottom:6px">${esc(s.season.blurb)}</div>
      <div>${s.season.ideas.map((t) => `<div class="idea"><div class="grow">${esc(t)}</div><button class="btn ghost sm w-only" data-act="idea-add" data-arg="${esc(t)}">${ico("plus")} Idea</button></div>`).join("")}</div>
    </section>
    ${ren.length ? `<section class="tile w2 w2d w3l"><div class="tile-head">${ico("refresh")} Renewals in 30 days</div><div class="list">${ren.map((r) => `<button class="li" data-act="${r.act}" data-arg="${r.id}" style="width:100%;text-align:left"><div class="grow"><div class="name">${esc(r.name)}</div><div class="sub">${dayLabel(r.day)}</div></div><div class="amt">${esc(r.extra)}</div></button>`).join("")}</div></section>` : ""}
    <section class="tile w2 w2d w3l"><div class="tile-head">${ico("star")} Leads in ${esc(s.season.month)}<span class="spacer"></span><a class="linkish" href="#work" data-act="seg-jump" data-arg="work" data-do="leads">All leads</a></div>
      ${s.leads.total ? `<div class="big num">${s.leads.total}</div><div class="list" style="margin-top:8px">${s.leads.month.map((l) => `<div class="li"><div class="grow">${esc(l.source || "Unknown")}</div><div class="amt">${l.n}${l.won ? ` · <span class="ok">${money(l.won)} won</span>` : ""}</div></div>`).join("")}</div>`
        : `<div class="empty">No leads logged this month. Ask every caller how they heard about you and log it in Work → Leads.</div>`}
      ${s.leads.open ? `<div class="note">${plural(s.leads.open, "open lead")} waiting on a quote or answer</div>` : ""}
    </section>
  </div>
  ${insightsBlock(s.insights)}`;
}

function ordersTile(o) {
  if (!o) return "";
  const dated = o.next.filter((x) => x.day);
  if (!dated.length && !o.quotes && !o.unpaid) return "";
  return `<section class="tile w2 w2d w3l"><div class="tile-head">${ico("truck")} Deliveries<span class="spacer"></span><a class="linkish" href="#work" data-act="seg-jump" data-arg="work" data-do="orders">Orders</a></div>
    ${dated.length ? `<div class="list">${dated.slice(0, 5).map(orderRow).join("")}</div>` : `<div class="empty">Nothing booked for the next 7 days.</div>`}
    <div class="note">${[o.week_sqft ? `${sqftTxt(o.week_sqft)} this week` : "", o.quotes ? plural(o.quotes, "open quote") : "", o.unpaid ? `<span class="bad">${o.unpaid} unpaid (${money(o.unpaid_amt)})</span>` : ""].filter(Boolean).join(" · ")}</div></section>`;
}

const pipelineBars = (c) => {
  const max = Math.max(1, ...Object.values(c));
  return `<div class="stagebars">${S.meta.stages.filter(([k]) => k !== "posted").map(([k, l]) => `<a class="r" href="#content"><span>${l}</span><span class="b"><i style="width:${(c[k] / max) * 100}%"></i></span><b>${c[k]}</b></a>`).join("")}
    <div class="r"><span>Posted</span><span class="b"><i style="width:${(c.posted / max) * 100}%;background:var(--good)"></i></span><b>${c.posted}</b></div></div>`;
};
const postRow = (p, late) => `<div class="li"><button class="grow" data-act="item" data-arg="${p.item_id}" style="text-align:left;display:flex;gap:10px;align-items:center;min-width:0">
  ${pf(p.platform, p.status)}<div style="min-width:0"><div class="name">${esc(p.title)}</div><div class="sub ${late ? "bad" : ""}">${late ? "Late · " : ""}${atLabel(p.at)}${p.status === "scheduled" ? " · scheduled" : ""}</div></div></button>
  <button class="btn ghost sm w-only" data-act="post-done" data-arg="${p.id}">${ico("check")} Posted</button></div>`;
const itemRow = (i) => `<button class="li" data-act="item" data-arg="${i.id}" style="width:100%;text-align:left"><div class="bubble" style="width:30px;height:30px">${ico(KIND_ICO[i.kind] || "film")}</div>
  <div class="grow"><div class="name">${esc(i.title)}</div><div class="sub"><span class="due ${dueCls(i.due)}">Due ${relDay(i.due)}</span> · ${esc(stageLabel(i.stage))}</div></div>${ico("chev")}</button>`;
const taskRow = (t) => `<div class="li"><button class="circle ${t.status === "done" ? "on" : ""} w-only" data-act="task-done" data-arg="${t.id}" aria-label="Done">${ico("check")}</button>
  <button class="grow" data-act="task" data-arg="${t.id}" style="text-align:left;min-width:0"><div class="name">${esc(t.title)}</div>
  <div class="sub">${t.area ? esc(t.area) + " · " : ""}${t.due ? `<span class="due ${dueCls(t.due)}">${dayLabel(t.due)}</span>` : "No date"}${t.repeat_days ? ` · every ${t.repeat_days === 7 ? "week" : t.repeat_days === 30 ? "month" : t.repeat_days + " days"}` : ""}</div></button></div>`;

function insightsBlock(ins) {
  if (!ins) return "";
  const maxP = Math.max(1, ...ins.platforms.map((p) => p.posts));
  return `<div class="section-label">Last ${ins.days} days</div>
  <div class="grid">
    <section class="tile w2 w2d"><div class="tile-head">${ico("chart")} Posted by platform</div>
      ${ins.platforms.length ? `<div class="stagebars">${ins.platforms.map((p) => `<div class="r"><span class="lab">${pf(p.platform)}</span><span class="b"><i style="width:${(p.posts / maxP) * 100}%"></i></span><b>${p.posts}</b></div>`).join("")}</div>
      <div class="note" style="margin-top:8px">${ins.posted} posts · ${ins.platforms.reduce((a, p) => a + p.engagement, 0).toLocaleString()} likes, comments, shares and saves</div>` : `<div class="empty">Nothing marked posted yet.</div>`}
    </section>
    <section class="tile w2 w2d"><div class="tile-head">${ico("star")} Top posts</div>
      ${ins.top.filter((t) => t.engagement || t.reach).length ? `<div class="list">${ins.top.filter((t) => t.engagement || t.reach).map((t) => `<button class="li" data-act="item" data-arg="${t.item_id}" style="width:100%;text-align:left">${pf(t.platform)}<div class="grow"><div class="name">${esc(t.title)}</div><div class="sub">${t.engagement} engagements${t.reach ? ` · ${t.reach.toLocaleString()} reach` : ""}</div></div></button>`).join("")}</div>`
        : `<div class="empty">Log likes, comments and reach on a posted slot to see what's working.</div>`}
    </section>
    ${ins.leads.length ? `<section class="tile w2 w2d"><div class="tile-head">${ico("phone")} Leads by source</div><div class="list">${ins.leads.map((l) => `<div class="li"><div class="grow">${esc(l.source || "Unknown")}</div><div class="amt">${l.n} · ${l.won || 0} won${l.value ? ` · ${money(l.value)}` : ""}</div></div>`).join("")}</div></section>` : ""}
    ${ins.campaigns.length ? `<section class="tile w2 w2d"><div class="tile-head">${ico("flag")} Campaigns</div><div class="list">${ins.campaigns.map((c) => `<button class="li" data-act="campaign" data-arg="${c.id}" style="width:100%;text-align:left"><i style="width:10px;height:10px;border-radius:50%;background:${esc(c.color || "var(--accent)")}"></i><div class="grow"><div class="name">${esc(c.name)}</div><div class="sub">${plural(c.items, "piece")} · ${plural(c.leads, "lead")}${c.won ? ` · ${money(c.won)} won` : ""}${c.spent ? ` · ${money(c.spent)} spent` : ""}</div></div></button>`).join("")}</div></section>` : ""}
  </div>`;
}

// ------------------------------------------------------------------ Content
function viewContent() {
  const sub = { board: "Every video, photo set and post, idea to posted", shoots: "Shoot days, shot lists, gear and releases", campaigns: "Seasonal pushes and promos" }[S.seg.content];
  return head("Content", sub) + segbar("content", [["board", "Board"], ["shoots", "Shoots"], ["campaigns", "Campaigns"]]) +
    ({ board: viewBoard, shoots: viewShoots, campaigns: viewCampaigns }[S.seg.content])();
}

function viewBoard() {
  const items = S.board;
  if (!items) return `<div class="grid">${skel()}</div>`;
  if (items.error) return `<div class="grid">${emptyTile(esc(items.error))}</div>`;
  const me = S.user.name || S.user.username;
  const f = S.f;
  const shown = items.filter((i) => (!f.kind || i.kind === f.kind) && (!f.campaign || String(i.campaign_id) === f.campaign) && (!f.mine || i.owner === me));
  const camps = S.lists.campaigns || [];
  const filters = `<div class="filters">
    <select class="chip" data-f2="kind" aria-label="Type">${opts(Object.entries(S.meta.kinds), f.kind, "All types")}</select>
    ${camps.length ? `<select class="chip" data-f2="campaign" aria-label="Campaign">${opts(camps.map((c) => [c.id, c.name]), f.campaign, "All campaigns")}</select>` : ""}
    <button class="chip ${f.mine ? "on" : ""}" data-act="f-mine">${ico("user")} Mine</button>
    ${S.meta.jack ? `<button class="chip w-only" data-act="jack-ideas">${ico("spark")} Ideas from JACK</button>` : ""}
  </div>`;
  if (!items.length) return filters + `<div class="grid"><section class="tile w2 w4d"><div class="empty">The board is empty. Tap <b>+</b> to add your first piece, or grab one of this month's ideas on the Today tab.</div></section></div>`;
  return filters + `<div class="board">${S.meta.stages.map(([k, l]) => {
    const col = shown.filter((i) => i.stage === k);
    return `<div class="col"><h3>${l} <b>${col.length}</b></h3>${col.map(card).join("") || `<div class="note" style="padding:4px 6px">Nothing here</div>`}
      ${k === "idea" ? `<button class="btn ghost sm block w-only" data-act="new-item" data-do="idea">${ico("plus")} Idea</button>` : ""}</div>`;
  }).join("")}</div>`;
}

function card(i) {
  const [done, total] = i.progress;
  const next = S.meta.stages.findIndex(([k]) => k === i.stage) + 1;
  return `<button class="card prio-${i.priority}" data-act="item" data-arg="${i.id}" style="border-left-color:${esc(i.campaign?.color || "transparent")}">
    <div class="meta"><span class="tag muted">${ico(KIND_ICO[i.kind] || "film")} ${esc(kindLabel(i.kind))}</span>${i.due ? `<span class="due ${i.stage !== "posted" ? dueCls(i.due) : ""}">${dayLabel(i.due)}</span>` : ""}</div>
    <div class="t">${esc(i.title)}</div>
    <div class="meta">${i.posts.length ? `<span class="pfs">${i.posts.map((p) => pf(p.platform, p.status)).join("")}</span>` : (i.platforms || []).map((p) => pf(p)).join("")}
      ${i.owner ? `<span>${esc(i.owner)}</span>` : ""}${i.campaign ? `<span>${esc(i.campaign.name)}</span>` : ""}</div>
    ${total ? `<div class="bar"><i style="width:${(done / total) * 100}%"></i></div>` : ""}
    ${next < S.meta.stages.length && !D ? `<span class="adv" data-act="advance" data-arg="${i.id}" data-do="${S.meta.stages[next][0]}" title="Move to ${esc(S.meta.stages[next][1])}" role="button">${ico("right")}</span>` : ""}
  </button>`;
}

function viewShoots() {
  const rows = S.lists.shoots;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  const t = todayStr();
  const up = rows.filter((r) => r.day >= t && r.status === "planned").sort((a, b) => (a.day + (a.time || "")).localeCompare(b.day + (b.time || "")));
  const past = rows.filter((r) => !(r.day >= t && r.status === "planned"));
  const row = (x) => { const d = parseDay(x.day); const sh = x.shots || [], done = sh.filter((s) => s.done).length;
    return `<button class="li" data-act="shoot" data-arg="${x.id}" style="width:100%;text-align:left"><div class="datebox"><small>${d.toLocaleDateString("en-US", { month: "short" })}</small><b>${d.getDate()}</b></div>
    <div class="grow"><div class="name">${esc(x.title)}</div><div class="sub">${[dayLabel(x.day), timeLabel(x.time), x.location].filter(Boolean).map(esc).join(" · ")}${sh.length ? ` · ${done}/${sh.length} shots` : ""}</div></div>
    ${x.status === "cancelled" ? `<span class="tag muted">Cancelled</span>` : x.status === "shot" ? `<span class="tag good">Shot</span>` : x.customer && x.release !== "signed" ? `<span class="tag warn">Release</span>` : ""}${ico("chev")}</button>`; };
  return `<div class="grid">
    <section class="tile w2 w4d"><div class="tile-head">${ico("camera")} Coming up<span class="spacer"></span><button class="btn sm w-only" data-act="new-shoot">${ico("plus")} Shoot</button></div>
      ${up.length ? `<div class="list">${up.map(row).join("")}</div>` : `<div class="empty">No shoots planned. One shoot day can feed a reel, a photo set and a week of posts.</div>`}</section>
    ${past.length ? `<section class="tile w2 w4d"><div class="tile-head">${ico("clock")} Past</div><div class="list">${past.slice(0, 30).map(row).join("")}</div></section>` : ""}
  </div>`;
}

function viewCampaigns() {
  const rows = S.lists.campaigns;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  return `<div class="grid"><section class="tile w2 w4d"><div class="tile-head">${ico("flag")} Campaigns<span class="spacer"></span><button class="btn sm w-only" data-act="new-campaign">${ico("plus")} Campaign</button></div>
    ${rows.length ? `<div class="list">${rows.map((c) => `<button class="li" data-act="campaign" data-arg="${c.id}" style="width:100%;text-align:left">
      <i style="width:12px;height:12px;border-radius:50%;flex:none;background:${esc(c.color || "var(--accent)")}"></i>
      <div class="grow"><div class="name">${esc(c.name)}</div><div class="sub">${c.start ? `${dayLabel(c.start)}${c.end ? " to " + dayLabel(c.end) : ""}` : "No dates"}${c.goal ? " · " + esc(c.goal) : ""}</div></div>
      <span class="tag ${c.status === "active" ? "good" : c.status === "done" ? "muted" : "blue"}">${esc(c.status)}</span></button>`).join("")}</div>`
      : `<div class="empty">Group pieces into a push like "Spring booking" or "Fall is for Fescue" to see what each one brings in.</div>`}</section></div>`;
}

// ------------------------------------------------------------------ Calendar
function viewCal() {
  const [start] = calRange();
  const m = S.calMonth;
  const label = m.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const c = S.cal;
  const evs = c && !c.error ? c.events : [];
  const byDay = {};
  evs.forEach((e) => (byDay[e.day] = byDay[e.day] || []).push(e));
  const cls = (e) => e.type === "post" && e.status === "posted" ? "ev-done" : "ev-" + e.type;
  const season = c?.season?.find((x) => x.month === `${m.getFullYear()}-${pad(m.getMonth() + 1)}`);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i), k = ymd(d), list = byDay[k] || [];
    cells.push(`<button class="day ${d.getMonth() !== m.getMonth() ? "out" : ""} ${k === todayStr() ? "today" : ""} ${k === S.calSel ? "sel" : ""}" data-act="cal-day" data-arg="${k}">
      <span class="n num">${d.getDate()}</span>
      <span class="dots">${list.slice(0, 6).map((e) => `<i class="${cls(e)}"></i>`).join("")}</span>
      <span class="lines">${list.slice(0, 4).map((e) => `<span class="${cls(e)}">${e.type === "post" ? PF_SHORT[e.platform] + " " : ""}${esc(e.title)}</span>`).join("")}${list.length > 4 ? `<span>+${list.length - 4}</span>` : ""}</span>
    </button>`);
  }
  const sel = (byDay[S.calSel] || []).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  const camps = (c?.campaigns || []);
  return head("Calendar", season ? `${esc(season.title)}` : "Posts, shoots, deliveries, due dates and renewals",
    `<button class="round" data-act="cal-feed" aria-label="Subscribe">${ico("link")}</button>`) + `
  <div class="calhead"><button class="round" data-act="cal-move" data-arg="-1" aria-label="Previous month">${ico("left")}</button><h2>${label}</h2>
    <button class="round" data-act="cal-move" data-arg="1" aria-label="Next month">${ico("right")}</button></div>
  ${camps.length ? `<div class="campbar">${camps.map((x) => `<span style="border-left-color:${esc(x.color || "var(--accent)")}">${esc(x.name)}</span>`).join("")}</div>` : ""}
  <div class="month">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="dow">${d}</div>`).join("")}${cells.join("")}</div>
  <div class="legend"><span><i class="ev-post"></i>Post</span><span><i class="ev-done"></i>Posted</span><span><i class="ev-shoot"></i>Shoot</span><span><i class="ev-due"></i>Due</span><span><i class="ev-task"></i>Task</span><span><i class="ev-renewal"></i>Renewal</span><span><i class="ev-order"></i>Delivery</span></div>
  <div class="section-label">${dayLabel(S.calSel)}${daysFrom(S.calSel) > 6 || daysFrom(S.calSel) < -1 ? "" : `, ${parseDay(S.calSel).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
    <button class="w-only" data-act="new-item" data-do="slot" data-arg="${S.calSel}">${ico("plus")} Post this day</button></div>
  <div class="grid"><section class="tile w2 w4d">${sel.length ? `<div class="list">${sel.map(calRow).join("")}</div>` : `<div class="empty">Nothing on this day.</div>`}</section>
  ${season ? `<section class="tile w2 w4d"><div class="tile-head">${ico("sprout")} ${esc(season.title)}</div><div class="muted" style="font-size:13.5px">${esc(season.blurb)}</div>
    <div style="margin-top:6px">${season.ideas.map((t) => `<div class="idea"><div class="grow">${esc(t)}</div><button class="btn ghost sm w-only" data-act="idea-add" data-arg="${esc(t)}">${ico("plus")} Idea</button></div>`).join("")}</div></section>` : ""}</div>`;
}
function calRow(e) {
  const tm = e.time ? timeLabel(e.time) : "";
  if (e.type === "post") return `<button class="li" data-act="item" data-arg="${e.item_id}" style="width:100%;text-align:left">${pf(e.platform, e.status)}<div class="grow"><div class="name">${esc(e.title)}</div><div class="sub">${[tm, platLabel(e.platform), e.status].filter(Boolean).map(esc).join(" · ")}</div></div>${ico("chev")}</button>`;
  if (e.type === "shoot") return `<button class="li" data-act="shoot" data-arg="${e.id}" style="width:100%;text-align:left"><div class="bubble" style="width:30px;height:30px">${ico("camera")}</div><div class="grow"><div class="name">${esc(e.title)}</div><div class="sub">${["Shoot", tm, e.location].filter(Boolean).map(esc).join(" · ")}</div></div>${ico("chev")}</button>`;
  if (e.type === "due") return `<button class="li" data-act="item" data-arg="${e.item_id}" style="width:100%;text-align:left"><div class="bubble" style="width:30px;height:30px">${ico(KIND_ICO[e.kind] || "film")}</div><div class="grow"><div class="name">${esc(e.title)}</div><div class="sub">Due · ${esc(stageLabel(e.stage))}</div></div>${ico("chev")}</button>`;
  if (e.type === "task") return `<button class="li" data-act="task" data-arg="${e.id}" style="width:100%;text-align:left"><div class="bubble" style="width:30px;height:30px">${ico("checks")}</div><div class="grow"><div class="name">${esc(e.title)}</div><div class="sub">${esc(e.area || "Task")}</div></div>${ico("chev")}</button>`;
  if (e.type === "order") return `<button class="li" data-act="order" data-arg="${e.id}" style="width:100%;text-align:left"><div class="bubble" style="width:30px;height:30px">${ico("truck")}</div><div class="grow"><div class="name">${esc(e.title)}</div><div class="sub">${[svcShort[e.service], tm, e.location, ordLabel(e.status)].filter(Boolean).map(esc).join(" · ")}</div></div>${ico("chev")}</button>`;
  return `<button class="li" data-act="system" data-arg="${e.id}" style="width:100%;text-align:left"><div class="bubble" style="width:30px;height:30px">${ico("refresh")}</div><div class="grow"><div class="name">${esc(e.title)}</div></div>${ico("chev")}</button>`;
}

// ------------------------------------------------------------------ Work
function viewWork() {
  const sub = { orders: "Sod orders, quotes and the delivery schedule", tasks: "IT, marketing, website and equipment to-dos", leads: "Who called and how they heard about you", systems: "Accounts, domains, software and devices" }[S.seg.work];
  return head("Work", sub) + segbar("work", [["orders", "Orders"], ["tasks", "Tasks"], ["leads", "Leads"], ["systems", "Systems"]]) +
    ({ orders: viewOrders, tasks: viewTasks, leads: viewLeads, systems: viewSystems }[S.seg.work] || viewTasks)();
}

// ---------------- orders + deliveries
const ordLabel = (k) => (S.meta.order_status || []).find((x) => x[0] === k)?.[1] || k;
const svcShort = { pickup: "Pickup", delivery: "Delivery", install: "Install" };
const sqftTxt = (n) => n ? `${Math.round(n).toLocaleString("en-US")} sq ft` : "";
const ordTag = (st) => `<span class="tag ${st === "paid" ? "good" : st === "cancelled" ? "muted" : st === "quote" ? "warn" : st === "delivered" ? "bad" : "blue"}">${esc(st === "delivered" ? "Unpaid" : ordLabel(st))}</span>`;
const orderRow = (o) => `<button class="li" data-act="order" data-arg="${o.id}" style="width:100%;text-align:left">
  ${o.day ? (() => { const d = parseDay(o.day); return `<div class="datebox"><small>${d.toLocaleDateString("en-US", { month: "short" })}</small><b>${d.getDate()}</b></div>`; })() : `<div class="bubble" style="width:30px;height:30px">${ico("truck")}</div>`}
  <div class="grow"><div class="name">${esc(o.customer)}</div><div class="sub">${[o.day ? dayLabel(o.day) + (o.time ? " " + timeLabel(o.time) : "") : "", sqftTxt(o.sqft), o.grass, svcShort[o.service], o.city].filter(Boolean).map(esc).join(" · ")}</div></div>
  ${o.price ? `<div class="amt">${money(o.price)}</div>` : ""}${ordTag(o.status)}</button>`;

function viewOrders() {
  const rows = S.lists.orders;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  const t = todayStr(), wk = ymd(addDays(new Date(), 7));
  const active = rows.filter((o) => ["booked", "cut", "out"].includes(o.status));
  const week = active.filter((o) => o.day && o.day >= t && o.day <= wk);
  const groups = [
    ["Past due", active.filter((o) => o.day && o.day < t), "bad"],
    ["Next 7 days", week],
    ["Later", active.filter((o) => o.day > wk)],
    ["No date yet", active.filter((o) => !o.day)],
    ["Quotes", rows.filter((o) => o.status === "quote")],
    ["Delivered, not paid", rows.filter((o) => o.status === "delivered")],
    ["Paid lately", rows.filter((o) => o.status === "paid").sort((a, b) => (b.paid_at || "").localeCompare(a.paid_at || "")).slice(0, 15)],
  ].filter(([, l]) => l.length);
  const unpaid = rows.filter((o) => o.status === "delivered").reduce((a, o) => a + (o.price || 0) - (o.deposit || 0), 0);
  return `<div class="grid">
    <section class="tile hero w2 w4d"><div class="tile-head">${ico("truck")} Next 7 days<span class="spacer"></span>
      <button class="btn ghost sm w-only" data-act="quote-calc">${ico("dollar")} Quote</button><button class="btn sm w-only" data-act="new-order">${ico("plus")} Order</button></div>
      <div class="stat3"><div><b class="num">${week.length}</b><small>jobs</small></div><div><b class="num">${week.reduce((a, o) => a + (o.sqft || 0), 0).toLocaleString("en-US")}</b><small>sq ft to cut</small></div>
        <div><b class="num">${money(unpaid) || "$0"}</b><small>unpaid</small></div></div>
      ${!S.meta.pricing?.price || !Object.values(S.meta.pricing.price).some(Number) ? `<div class="note" style="margin-top:8px">Put your prices in <button class="linkish" data-act="settings" data-arg="pricing">Settings → Pricing</button> and the quote button does the math.</div>` : ""}</section>
    ${groups.length ? groups.map(([g, l, c]) => `<section class="tile w2 w4d"><div class="tile-head">${c ? `<span class="${c}">${g}</span>` : g}<span class="spacer"></span><span class="muted">${l.length}</span></div>
      <div class="list">${l.map(orderRow).join("")}</div></section>`).join("") : `<section class="tile w2 w4d"><div class="empty">No orders yet. Add one when somebody calls, or turn a lead into an order from its page.</div></section>`}
  </div>`;
}

const newOrder = (pre = {}) => simpleNew("orders", "New order", `
  <input class="field" name="customer" placeholder="Customer name" required autofocus value="${esc(pre.customer || "")}">
  <div class="grid2"><div>${lbl("Phone")}<input class="field" name="phone" inputmode="tel" value="${esc(pre.phone || "")}"></div><div>${lbl("Town")}<input class="field" name="city" value="${esc(pre.city || "")}"></div></div>
  <div class="grid2"><div>${lbl("Grass")}<select class="field" name="grass">${opts(S.meta.grasses, pre.grass || "Bermuda")}</select></div>
    <div>${lbl("Service")}<select class="field" name="service">${opts(S.meta.services, "delivery")}</select></div>
    <div>${lbl("Sold by")}<select class="field" name="unit">${opts(S.meta.units, "pallet")}</select></div><div>${lbl("How many")}<input class="field" name="qty" inputmode="decimal"></div>
    <div>${lbl("Day")}<input class="field" type="date" name="day"></div><div>${lbl("Status")}<select class="field" name="status">${opts(S.meta.order_status.filter(([k]) => ["quote", "booked"].includes(k)), "booked")}</select></div></div>
  ${pre.sqft ? `<input type="hidden" name="sqft" value="${pre.sqft}">` : ""}${pre.lead_id ? `<input type="hidden" name="lead_id" value="${pre.lead_id}">` : ""}`, (r) => { refresh(); openOrder(r.id); });

function openOrder(id) { editSimple("orders", id, orderSheet); }
const orderSheet = (o) => sheetHead("Order", [o.day ? dayLabel(o.day) : "No day yet", sqftTxt(o.sqft)].filter(Boolean).join(" · ")) + `
  <input class="field" data-f="customer" value="${esc(o.customer)}" style="font-size:18px;font-weight:650" ${D}>
  <div class="seg scroll" style="width:100%;margin-top:12px">${S.meta.order_status.map(([k, lb]) => `<button class="${o.status === k ? "on" : ""}" data-act="setf" data-f="status" data-arg="${k}" ${D}>${lb}</button>`).join("")}</div>
  <div class="grid2"><div>${lbl("Grass")}${sel("grass", S.meta.grasses, o.grass)}</div><div>${lbl("Service")}${sel("service", S.meta.services, o.service)}</div>
    <div>${lbl("Sold by")}${sel("unit", S.meta.units, o.unit)}</div><div>${lbl(o.unit === "sqft" ? "Square feet" : "How many")}${o.unit === "sqft" ? inp("sqft", o.sqft, 'inputmode="numeric"') : inp("qty", o.qty, 'inputmode="decimal"')}</div>
    <div>${lbl("Day")}${inp("day", o.day, 'type="date"')}</div><div>${lbl("Time")}${inp("time", o.time, 'type="time"')}</div>
    <div>${lbl("Phone")}${inp("phone", o.phone, 'inputmode="tel"')}</div><div>${lbl("Crew / truck")}${inp("crew", o.crew)}</div></div>
  ${lbl("Address")}${inp("address", o.address)}
  <div class="grid2"><div>${lbl("Town")}${inp("city", o.city)}</div><div>${lbl("Miles from the farm")}${inp("miles", o.miles, 'inputmode="decimal"')}</div>
    <div>${lbl("Price")}${inp("price", o.price, 'inputmode="decimal" placeholder="$"')}</div><div>${lbl("Deposit paid")}${inp("deposit", o.deposit, 'inputmode="decimal" placeholder="$"')}</div></div>
  ${D ? "" : `<button class="btn ghost sm" data-act="order-quote" style="margin-top:12px">${ico("dollar")} Price it from my rates</button>`}<div id="quote-out"></div>
  ${lbl("Notes")}${area("notes", o.notes, 'rows="3" placeholder="Gate code, where to drop pallets, irrigation..."')}
  <div class="row2" style="margin-top:10px;flex-wrap:wrap">${o.phone ? `<a class="btn ghost sm" href="tel:${esc(o.phone.replace(/[^\d+]/g, ""))}">${ico("phone")} Call</a><a class="btn ghost sm" href="sms:${esc(o.phone.replace(/[^\d+]/g, ""))}">Text</a>` : ""}
    ${o.address ? `<a class="btn ghost sm" href="https://maps.apple.com/?daddr=${encodeURIComponent([o.address, o.city, "TN"].filter(Boolean).join(", "))}" target="_blank" rel="noopener">${ico("pin")} Directions</a>` : ""}
    ${o.lead_id ? `<button class="btn ghost sm" data-act="lead" data-arg="${o.lead_id}">Lead</button>` : ""}</div>
  <div class="row2 w-only" style="margin-top:18px"><button class="btn danger sm" data-act="del" data-arg="orders">${ico("trash")} Delete</button></div>`;

function quoteBox(q) {
  return `<div class="group" style="margin-top:10px;padding:10px 14px">${q.lines.map((l) => `<div class="li"><div class="grow">${esc(l.label)}</div><div class="amt">${money(l.amount)}</div></div>`).join("")}
    <div class="li"><div class="grow"><b>Total</b></div><div class="amt"><b>${"$" + q.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></div></div>
    ${q.missing.length ? `<div class="note bad">No rate set for ${esc(q.missing.join(", "))} yet (Settings → Pricing).</div>` : ""}${q.over_150 ? `<div class="note">That's past the usual 150-mile delivery range.</div>` : ""}</div>`;
}

function quoteSheet() {
  openSheet(() => sheetHead("Quick quote", "Nothing is saved until you make it an order") + `
    <div class="grid2"><div>${lbl("Grass")}<select class="field" id="qq-grass">${opts(S.meta.grasses, "Bermuda")}</select></div><div>${lbl("Service")}<select class="field" id="qq-service">${opts(S.meta.services, "delivery")}</select></div>
      <div>${lbl("Yard size (sq ft)")}<input class="field" id="qq-sqft" inputmode="numeric" placeholder="e.g. 3000"></div><div>${lbl("Round up to")}<select class="field" id="qq-unit">${opts(S.meta.units, "pallet")}</select></div>
      <div>${lbl("Miles from the farm")}<input class="field" id="qq-miles" inputmode="decimal"></div></div>
    <button class="btn block" data-act="qq-go" style="margin-top:12px">Price it</button><div id="quote-out"></div>`, false);
}

function viewTasks() {
  const rows = S.lists.tasks;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  const a = S.f.area;
  const r = rows.filter((t) => !a || t.area === a);
  const t = todayStr(), wk = ymd(addDays(new Date(), 7));
  const open = r.filter((x) => x.status !== "done");
  const groups = [
    ["Overdue", open.filter((x) => x.due && x.due < t)],
    ["Today", open.filter((x) => x.due === t)],
    ["Next 7 days", open.filter((x) => x.due > t && x.due <= wk)],
    ["Later", open.filter((x) => x.due > wk)],
    ["No date", open.filter((x) => !x.due)],
    ["Done lately", r.filter((x) => x.status === "done").sort((x, y) => (y.done_at || "").localeCompare(x.done_at || ""))],
  ].filter(([, l]) => l.length);
  const add = `<section class="tile w2 w4d w-only"><div class="row2">
    <input class="field grow" id="task-new" placeholder="Add a task (e.g. Renew the domain)" data-enter="task-add">
    <select class="field" id="task-area" style="width:auto">${opts(S.meta.task_areas, a || "Marketing")}</select>
    <button class="btn" data-act="task-add">${ico("plus")}</button></div></section>`;
  return `<div class="filters">${["", ...S.meta.task_areas].map((x) => `<button class="chip ${a === x ? "on" : ""}" data-act="f-area" data-arg="${esc(x)}">${x || "All"}</button>`).join("")}</div>
  <div class="grid">${add}
    ${groups.length ? groups.map(([g, l]) => `<section class="tile w2 w4d"><div class="tile-head">${g === "Overdue" ? `<span class="bad">${g}</span>` : g}<span class="spacer"></span><span class="muted">${l.length}</span></div>
      <div class="list">${l.map(taskRow).join("")}</div></section>`).join("")
      : `<section class="tile w2 w4d"><div class="empty">No tasks yet.</div>${D ? "" : `<button class="btn ghost sm" data-act="starter-tasks" style="margin-top:8px">${ico("plus")} Add the starter IT + marketing list</button>
        <div class="note">Weekly Google Business post, review replies, card backups to the NAS, monthly updates, quarterly 2FA check and a few more. All repeat on their own.</div>`}</section>`}
    ${rows.length && !D ? `<div class="w2 w4d"><button class="linkish" data-act="starter-tasks" style="font-size:13px;margin:4px 6px">Add any missing starter tasks</button></div>` : ""}
  </div>`;
}

function viewLeads() {
  const rows = S.lists.leads;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  const st = Object.fromEntries(S.meta.lead_status);
  const open = rows.filter((l) => l.status === "new" || l.status === "quoted");
  const month = todayStr().slice(0, 7);
  const mine = rows.filter((l) => (l.day || "").startsWith(month));
  const won = mine.filter((l) => l.status === "won").reduce((a, l) => a + (l.value || 0), 0);
  const row = (l) => `<button class="li" data-act="lead" data-arg="${l.id}" style="width:100%;text-align:left"><div class="grow"><div class="name">${esc(l.name)}</div>
    <div class="sub">${[dayLabel(l.day), l.source, l.product, l.city].filter(Boolean).map(esc).join(" · ")}</div></div>
    ${l.value ? `<div class="amt">${money(l.value)}</div>` : ""}<span class="tag ${l.status === "won" ? "good" : l.status === "lost" ? "muted" : l.status === "quoted" ? "warn" : "blue"}">${esc(st[l.status] || l.status)}</span></button>`;
  return `<div class="grid">
    <section class="tile hero w2 w4d"><div class="tile-head">${ico("star")} This month<span class="spacer"></span><button class="btn sm w-only" data-act="new-lead">${ico("plus")} Lead</button></div>
      <div class="stat3"><div><b class="num">${mine.length}</b><small>leads</small></div><div><b class="num">${mine.filter((l) => l.status === "won").length}</b><small>won</small></div><div><b class="num">${money(won) || "$0"}</b><small>won value</small></div></div>
      <div class="note" style="margin-top:8px">Ask every caller "how'd you hear about us?" This is how you know which posts and campaigns actually sell sod.</div></section>
    ${open.length ? `<section class="tile w2 w4d"><div class="tile-head">${ico("phone")} Open</div><div class="list">${open.map(row).join("")}</div></section>` : ""}
    <section class="tile w2 w4d"><div class="tile-head">${ico("clock")} All leads</div>${rows.length ? `<div class="list">${rows.filter((l) => !open.includes(l)).slice(0, 60).map(row).join("") || `<div class="empty">Everything's open above.</div>`}</div>` : `<div class="empty">No leads yet.</div>`}</section>
  </div>`;
}

function viewSystems() {
  const rows = S.lists.systems;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  const noMfa = rows.filter((s) => s.status === "active" && !s.mfa && ["Account", "Domain", "Hosting", "Software"].includes(s.kind));
  const monthly = rows.filter((s) => s.status === "active" && s.cost).reduce((a, s) => a + (s.cycle === "yearly" ? s.cost / 12 : s.cost), 0);
  const row = (s) => `<button class="li" data-act="system" data-arg="${s.id}" style="width:100%;text-align:left">
    <span style="color:${s.mfa ? "var(--good)" : "var(--faint)"}">${ico(s.mfa ? "shieldok" : "shield")}</span>
    <div class="grow"><div class="name">${esc(s.name)}</div><div class="sub">${[s.kind, s.vendor, s.owner, s.renews ? "renews " + relDay(s.renews) : ""].filter(Boolean).map(esc).join(" · ")}</div></div>
    ${s.cost ? `<div class="amt">${money(s.cost)}<span class="muted" style="font-size:11px">/${s.cycle === "yearly" ? "yr" : "mo"}</span></div>` : ""}${s.status !== "active" ? `<span class="tag muted">Retired</span>` : ""}</button>`;
  return `<div class="grid">
    <section class="tile w2 w4d"><div class="tile-head">${ico("server")} Systems<span class="spacer"></span><button class="btn sm w-only" data-act="new-system">${ico("plus")} Add</button></div>
      ${rows.length ? `<div class="note">${plural(rows.filter((s) => s.status === "active").length, "active system")}${monthly ? ` · about ${money(monthly)}/mo` : ""}${noMfa.length ? ` · <span class="bad">${noMfa.length} without 2FA</span>` : ""}</div>
        <div class="list">${rows.map(row).join("")}</div>` : `<div class="empty">Track every account, domain and device the farm depends on: who owns it, where the login lives, 2FA and when it renews.</div>
        ${D ? "" : `<button class="btn ghost sm" data-act="starter-systems" style="margin-top:8px">${ico("plus")} Add the usual list</button>`}`}
      <div class="note" style="margin-top:8px">Never put passwords here. "Login lives in" should point to your password manager.</div></section>
  </div>`;
}

// ------------------------------------------------------------------ Library
function viewLibrary() {
  const sub = { assets: "Logos, brand files, footage and photo folders, templates, music", snippets: "Captions, calls to action, hashtag sets and replies. Tap to copy." }[S.seg.library];
  return head("Library", sub) + segbar("library", [["assets", "Assets"], ["snippets", "Snippets"]]) + (S.seg.library === "assets" ? viewAssets() : viewSnippets());
}
function viewAssets() {
  const rows = S.lists.assets;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  const q = S.f.q.toLowerCase();
  const r = rows.filter((a) => !q || [a.name, a.tags, a.location, a.kind].join(" ").toLowerCase().includes(q));
  const kinds = [...new Set(r.map((a) => a.kind || "Other"))];
  return `<div class="row2" style="margin:0 2px 12px"><input class="field grow" id="lib-q" placeholder="Search name, tag or folder" value="${esc(S.f.q)}" data-f2="q"><button class="btn w-only" data-act="new-asset">${ico("plus")}</button></div>
  <div class="grid">${kinds.length ? kinds.map((k) => `<section class="tile w2 w2d"><div class="tile-head">${ico("folder")} ${esc(k)}</div><div class="list">${r.filter((a) => (a.kind || "Other") === k).map((a) => {
    const url = /^https?:\/\//.test(a.location || "");
    return `<div class="li"><button class="grow" data-act="asset" data-arg="${a.id}" style="text-align:left;min-width:0"><div class="name">${esc(a.name)}</div><div class="sub">${esc(a.location || "")}${a.tags ? " · " + esc(a.tags) : ""}</div></button>
      ${a.location ? (url ? `<a class="iconbtn" href="${esc(a.location)}" target="_blank" rel="noopener" aria-label="Open">${ico("ext")}</a>` : `<button class="iconbtn" data-act="copy" data-arg="${esc(a.location)}" aria-label="Copy path">${ico("copy")}</button>`) : ""}</div>`; }).join("")}</div></section>`).join("")
    : `<section class="tile w2 w4d"><div class="empty">${q ? "Nothing matches." : "Point to where things live: the logo files, brand colors, the NAS folder for 2026 install footage, Canva templates, licensed music. Paths or links, not the files themselves."}</div></section>`}</div>`;
}
function viewSnippets() {
  const rows = S.lists.snippets;
  if (!rows) return `<div class="grid">${skel()}</div>`;
  const kinds = [...new Set(rows.map((s) => s.kind || "Caption"))];
  return `<div class="grid">${kinds.map((k) => `<section class="tile w2 w2d"><div class="tile-head">${ico("tag")} ${esc(k)}</div><div class="list">${rows.filter((s) => (s.kind || "Caption") === k).map((s) => `
    <div class="li"><button class="grow" data-act="copy" data-arg="${esc(fillBrand(s.text))}" style="text-align:left;min-width:0"><div class="name">${esc(s.name || s.text.slice(0, 40))}</div><div class="sub">${esc(fillBrand(s.text))}</div></button>
    <button class="iconbtn w-only" data-act="snippet" data-arg="${s.id}" aria-label="Edit">${ico("edit")}</button></div>`).join("")}</div></section>`).join("")}
    <div class="w2 w4d w-only"><button class="btn ghost sm" data-act="new-snippet">${ico("plus")} Snippet</button>${!S.meta.brand?.phone ? ` <span class="note">Add your phone number in Settings so {phone} fills in.</span>` : ""}</div></div>`;
}

// ------------------------------------------------------------------ sheets
function openSheet(renderFn, live = true) {
  S.sheetOpen = true; S.sheetRender = () => { const sh = $("#sheet"); const y = sh.scrollTop; sh.innerHTML = `<div class="grab"></div>${renderFn()}`; sh.scrollTop = y; };
  S.sheetRender();
  if (!live) S.sheetRender = null;
  $("#sheet").scrollTop = 0;
  $("#scrim").style.display = "block";
  requestAnimationFrame(() => { $("#scrim").classList.add("show"); $("#sheet").classList.add("show"); });
}
function closeSheet(quiet) {
  if (!S.sheetOpen) return;
  S.sheetOpen = false; S.sheetRender = null; S.sheet = null;
  $("#scrim").classList.remove("show"); $("#sheet").classList.remove("show");
  setTimeout(() => { if (!S.sheetOpen) $("#scrim").style.display = "none"; }, 300);
  if (!quiet) refresh();
}
const sheetHead = (title, sub = "") => `<div class="head"><div style="min-width:0"><h2>${title}</h2>${sub ? `<div class="muted" style="font-size:13.5px">${sub}</div>` : ""}</div>
  <button class="x" data-act="close" aria-label="Close">${ico("x")}</button></div>`;
const lbl = (t) => `<label class="lbl">${t}</label>`;
const inp = (f, v, extra = "") => `<input class="field" data-f="${f}" value="${esc(v ?? "")}" ${D} ${extra}>`;
const area = (f, v, extra = "") => `<textarea class="field" data-f="${f}" ${D} ${extra}>${esc(v ?? "")}</textarea>`;
const sel = (f, list, v, blank) => `<select class="field" data-f="${f}" ${D}>${opts(list, v, blank)}</select>`;
const checklist = (field, list, t, id) => `<div>${(list || []).map((c, i) => `<div class="ck ${c.done ? "done" : ""}">
    <button class="box" data-act="check" data-t="${t}" data-id="${id}" data-field="${field}" data-idx="${i}" ${D} aria-label="Toggle">${ico("check")}</button>
    <div class="grow lbl2">${esc(c.t)}</div><button class="rm w-only" data-act="check-rm" data-t="${t}" data-id="${id}" data-field="${field}" data-idx="${i}" aria-label="Remove">${ico("x")}</button></div>`).join("")}
  <div class="row2 w-only" style="margin-top:6px"><input class="field grow" id="ck-${field}" placeholder="Add a line" data-enter="check-add-${field}">
  <button class="btn ghost sm" data-act="check-add-${field}" data-t="${t}" data-id="${id}" data-field="${field}">${ico("plus")}</button></div></div>`;

// the sheet being edited: {t: table, id, data}
async function editRecord(t, id, renderFn, path) {
  try {
    const data = await api(path || `/api/${t}/${id}`);
    S.sheet = { t, id, data, render: renderFn };
    openSheet(() => S.sheet ? renderFn(S.sheet.data) : "");
  } catch (e) { toast(e.message); }
}
async function reloadSheet() {
  if (!S.sheet) return;
  const { t, id } = S.sheet;
  try { S.sheet.data = S.sheet.simple ? await getRow(t, id) : await api(t === "items" ? `/api/items/${id}` : `/api/shoots/${id}`); S.sheetRender && S.sheetRender(); } catch (e) { toast(e.message); }
}

// generic GET for one row of a simple table: the list endpoint already has it
async function getRow(t, id) {
  const rows = (await api(`/api/${t}${t === "tasks" ? "?all=1" : ""}`)).rows;
  const r = rows.find((x) => x.id === id);
  if (!r) throw new Error("Not found");
  return r;
}
async function editSimple(t, id, renderFn) {
  try { S.sheet = { t, id, data: await getRow(t, id), render: renderFn, simple: true }; openSheet(() => S.sheet ? renderFn(S.sheet.data) : ""); }
  catch (e) { toast(e.message); }
}

// ---------------- content piece
function openItem(id) { editRecord("items", id, itemSheet); }
function itemSheet(it) {
  const st = S.meta.stages, cur = st.findIndex(([k]) => k === it.stage);
  const camps = S.lists.campaigns || [];
  const used = new Set(it.posts.map((p) => p.platform));
  const free = S.meta.platforms.filter(([k]) => !used.has(k));
  return sheetHead(`${ico(KIND_ICO[it.kind] || "film")} ${esc(kindLabel(it.kind))}`, it.campaign ? esc(it.campaign.name) : "") + `
  <input class="field" data-f="title" value="${esc(it.title)}" style="font-size:18px;font-weight:650" ${D}>
  <div class="stages" style="margin-top:12px">${st.map(([k, l], i) => `<button class="${i === cur ? "on" : i < cur ? "past" : ""}" data-act="stage" data-arg="${k}" ${D}>${l}</button>`).join("")}</div>
  <div class="grid2">
    <div>${lbl("Due")}${inp("due", it.due, 'type="date"')}</div>
    <div>${lbl("Owner")}${sel("owner", S.meta.people, it.owner, "Nobody")}</div>
    <div>${lbl("Type")}${sel("kind", Object.entries(S.meta.kinds), it.kind)}</div>
    <div>${lbl("Priority")}${sel("priority", [[0, "Low"], [1, "Normal"], [2, "High"]], it.priority)}</div>
    <div>${lbl("Pillar")}${sel("pillar", S.meta.pillars, it.pillar, "None")}</div>
    <div>${lbl("Campaign")}${sel("campaign_id", camps.map((c) => [c.id, c.name]), it.campaign_id, "None")}</div>
  </div>
  ${lbl("Grass / service")}<div class="chips">${S.meta.products.map((p) => `<button class="chip tap ${(it.products || []).includes(p) ? "on" : ""}" data-act="product" data-arg="${esc(p)}" ${D}>${esc(p)}</button>`).join("")}</div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:20px 4px 8px">Where and when it posts</h3>
  ${it.posts.map(slotBox).join("") || `<div class="note">No platforms yet. Add where this goes and when.</div>`}
  ${free.length && !D ? `<div class="grid2" style="margin-top:4px"><select class="field" id="slot-pf">${opts(free.map(([k, l]) => [k, l]), (it.platforms || []).find((p) => !used.has(p)))}</select>
    <input class="field" type="datetime-local" id="slot-at" value="${it.posts.at(-1)?.at || ""}"></div>
    <button class="btn ghost sm" data-act="slot-add" style="margin-top:8px">${ico("plus")} Add platform</button>
    ${!it.posts.length && (it.platforms || []).length ? `<button class="linkish" data-act="slot-defaults" style="font-size:13px;margin-top:8px">Add ${it.platforms.map(platLabel).join(", ")}</button>` : ""}` : ""}

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:20px 4px 8px">Caption</h3>
  ${area("caption", it.caption, 'rows="4" placeholder="Main caption. Each platform can override it below."')}
  <div class="row2 w-only" style="margin-top:8px">
    ${S.meta.jack ? `<button class="btn ghost sm" data-act="jack-captions">${ico("spark")} JACK, write captions</button>` : ""}
    <button class="btn ghost sm" data-act="snippet-pick">${ico("tag")} Insert snippet</button>
    ${it.caption ? `<button class="btn ghost sm" data-act="copy" data-arg="${esc(fillBrand([it.caption, it.hashtags].filter(Boolean).join("\n\n")))}">${ico("copy")} Copy</button>` : ""}
  </div>
  ${lbl("Hashtags")}${inp("hashtags", it.hashtags, 'placeholder="#TriTurf #ParisTN"')}
  <div id="jack-out"></div>

  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:20px 4px 8px">Checklist <span class="faint num">${(it.checklist || []).filter((c) => c.done).length}/${(it.checklist || []).length}</span></h3>
  <div class="group" style="padding:2px 14px 10px">${checklist("checklist", it.checklist, "items", it.id)}
    ${S.meta.jack && ["reel", "video", "photo"].includes(it.kind) && !D ? `<button class="linkish" data-act="jack-shots" style="font-size:13px;margin-top:8px">${ico("spark")} JACK, make a shot list</button>` : ""}</div>

  ${lbl("Shoot")}${it.shoot ? `<button class="li" data-act="shoot" data-arg="${it.shoot.id}" style="width:100%;text-align:left;background:var(--card);border-radius:14px;padding:10px 12px">${ico("camera")}<div class="grow"><div class="name">${esc(it.shoot.title)}</div><div class="sub">${dayLabel(it.shoot.day)}${it.shoot.location ? " · " + esc(it.shoot.location) : ""}</div></div>${ico("chev")}</button>`
    : `<button class="btn ghost sm w-only" data-act="new-shoot" data-arg="${it.id}">${ico("camera")} Plan a shoot for this</button>`}
  ${lbl("Where the files live")}${inp("media_path", it.media_path, 'placeholder="/volume1/Media/TriTurf/2027/04 Smith install"')}
  ${lbl("Notes")}${area("notes", it.notes, 'rows="3" placeholder="Hook, talking points, who to film, customer name..."')}
  ${it.tasks.length ? `${lbl("Tasks")}<div class="group" style="padding:2px 14px">${it.tasks.map(taskRow).join("")}</div>` : ""}
  <div class="row2 w-only" style="margin-top:18px">
    <button class="btn ghost sm" data-act="item-task">${ico("checks")} Add a task</button>
    <button class="btn ghost sm" data-act="item-dup">${ico("copy")} Duplicate</button>
    <button class="btn ghost sm" data-act="item-archive">${it.archived ? "Unarchive" : "Archive"}</button>
    <button class="btn danger sm" data-act="del" data-arg="items">${ico("trash")} Delete</button></div>
  <div class="note" style="margin-top:12px">Changes save as you go.</div>`;
}
function slotBox(p) {
  const m = p.metrics || {};
  const eng = ["likes", "comments", "shares", "saves"].reduce((a, k) => a + (Number(m[k]) || 0), 0);
  return `<div class="slot" data-slot="${p.id}"><div class="top">${pf(p.platform, p.status)}<b style="font-size:14px">${esc(platLabel(p.platform))}</b>
    <input class="field" type="datetime-local" data-pf="at" data-pid="${p.id}" value="${esc(p.at || "")}" ${D}>
    <button class="iconbtn w-only" data-act="slot-del" data-arg="${p.id}" aria-label="Remove">${ico("x")}</button></div>
    <div class="seg">${[["planned", "Planned"], ["scheduled", "Scheduled"], ["posted", "Posted"], ["skipped", "Skip"]].map(([k, l]) => `<button class="${p.status === k ? "on " + k : ""}" data-act="slot-status" data-arg="${p.id}" data-do="${k}" ${D}>${l}</button>`).join("")}</div>
    ${p.status === "posted" ? `<div class="row2" style="margin-top:8px"><input class="field grow" data-pf="url" data-pid="${p.id}" value="${esc(p.url || "")}" placeholder="Link to the post" ${D}>
      <button class="btn ghost sm" data-act="metrics" data-arg="${p.id}">${ico("chart")} ${eng || m.reach || m.views ? `${eng} eng${m.reach || m.views ? ` · ${(Number(m.reach || m.views)).toLocaleString()}` : ""}` : "Results"}</button></div>` : ""}
    <details style="margin-top:6px"><summary class="muted" style="font-size:12.5px;cursor:pointer">${p.caption ? "Own caption" : "Use a different caption here"}</summary>
      <textarea class="field" data-pf="caption" data-pid="${p.id}" rows="3" style="margin-top:6px" ${D}>${esc(p.caption || "")}</textarea>
      ${p.caption ? `<button class="linkish" data-act="copy" data-arg="${esc(fillBrand(p.caption))}" style="font-size:13px;margin-top:4px">Copy</button>` : ""}</details></div>`;
}

function metricsSheet(pid) {
  const p = S.sheet?.data?.posts?.find((x) => x.id === pid); if (!p) return;
  const m = p.metrics || {};
  const back = S.sheet;
  const keys = [["reach", "Reach"], ["views", "Views"], ["likes", "Likes"], ["comments", "Comments"], ["shares", "Shares"], ["saves", "Saves"], ["clicks", "Clicks"], ["leads", "Leads"]];
  openSheet(() => sheetHead(`${esc(platLabel(p.platform))} results`, esc(back.data.title)) + `
    <div class="kv">${keys.map(([k, l]) => `<div><label>${l}</label><input class="field num" id="m-${k}" inputmode="numeric" value="${esc(m[k] ?? "")}" ${D}></div>`).join("")}</div>
    <div class="note" style="margin-top:8px">Copy these from Meta Business Suite, TikTok or YouTube Studio after a few days. Leads = calls or messages it brought in.</div>
    <div class="row2" style="margin-top:10px"><button class="btn w-only" data-act="metrics-save" data-arg="${pid}">Save</button><button class="btn ghost" data-act="back-item">Back</button></div>`, false);
  S.sheetBack = back;
}

// ---------------- new things
function quickSheet() {
  openSheet(() => sheetHead("Add") + `<div class="choice">
    <button data-act="new-item" data-do="reel">${ico("video")}Short video<small>Reel, TikTok, Short</small></button>
    <button data-act="new-item" data-do="photo">${ico("camera")}Photo set<small>Shoot, cull, edit, post</small></button>
    <button data-act="new-item" data-do="post">${ico("megaphone")}Post<small>Social or Google post</small></button>
    <button data-act="new-item" data-do="video">${ico("film")}Long video<small>YouTube, Facebook</small></button>
    <button data-act="new-shoot">${ico("camera")}Shoot day<small>Shot list + gear</small></button>
    <button data-act="new-task">${ico("checks")}Task<small>IT, marketing, website</small></button>
    <button data-act="new-lead">${ico("phone")}Lead<small>Who called, from where</small></button>
    <button data-act="new-item" data-do="idea">${ico("bulb")}Just an idea<small>Straight to the board</small></button>
  </div>`, false);
}
function newItemSheet(kind = "post", day = "") {
  const idea = kind === "idea";
  const k = idea ? "post" : kind;
  openSheet(() => sheetHead(idea ? "New idea" : `New ${kindLabel(k).toLowerCase()}`) + `
    <form id="newitem">
      <input class="field" name="title" placeholder="${idea ? "What's the idea?" : "Title (e.g. Smith Zoysia install reel)"}" required autofocus style="font-size:17px">
      <div class="grid2">
        <div>${lbl("Type")}<select class="field" name="kind">${opts(Object.entries(S.meta.kinds), k)}</select></div>
        <div>${lbl(idea ? "Due (optional)" : "Due")}<input class="field" type="date" name="due" value="${day && !idea ? ymd(addDays(parseDay(day), -1)) : ""}"></div>
      </div>
      ${idea ? "" : `${lbl("Post on")}<input class="field" type="datetime-local" name="slot_at" value="${day ? day + "T09:00" : ""}">
        <div class="note">Adds the usual platforms for this type at that time. Change them after.</div>`}
      ${lbl("Notes")}<textarea class="field" name="notes" rows="2"></textarea>
      <button class="btn block" style="margin-top:14px">${idea ? "Add to the board" : "Create and open"}</button>
    </form>`, false);
  $("#newitem").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try {
      const it = await write("/api/items", { title: f.title, kind: f.kind, due: f.due || null, notes: f.notes || null, stage: idea ? "idea" : "planned",
        slots: !!f.slot_at, slot_at: f.slot_at || null });
      if (idea) { closeSheet(); toast("Idea added"); } else { closeSheet(true); openItem(it.id); }
    } catch (err) { toast(err.message); }
  };
}
function simpleNew(t, title, fields, after) {
  openSheet(() => sheetHead(title) + `<form id="newrec">${fields}<button class="btn block" style="margin-top:14px">Create</button></form>`, false);
  $("#newrec").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    Object.keys(f).forEach((k) => { if (f[k] === "") f[k] = null; });
    try { const r = await write(`/api/${t}`, f); closeSheet(true); after ? after(r) : refresh(); } catch (err) { toast(err.message); }
  };
}
const newShoot = (itemId) => simpleNew("shoots", "Plan a shoot", `
  <input class="field" name="title" placeholder="What are you shooting? (e.g. Smith Zoysia install)" required autofocus>
  <div class="grid2"><div>${lbl("Day")}<input class="field" type="date" name="day" required value="${ymd(addDays(new Date(), 1))}"></div><div>${lbl("Time")}<input class="field" type="time" name="time"></div></div>
  ${lbl("Location")}<input class="field" name="location" placeholder="Address or field">
  ${lbl("Customer (if it's their property)")}<input class="field" name="customer">`,
  async (r) => { if (itemId) await write(`/api/shoots/${r.id}/items`, { item_ids: [itemId] }); openShoot(r.id); });
const newTask = (itemId) => simpleNew("tasks", "New task", `
  <input class="field" name="title" placeholder="What needs doing?" required autofocus>
  <div class="grid2"><div>${lbl("Area")}<select class="field" name="area">${opts(S.meta.task_areas, "Marketing")}</select></div><div>${lbl("Due")}<input class="field" type="date" name="due"></div></div>
  ${lbl("Repeat")}<select class="field" name="repeat_days">${opts([["", "Doesn't repeat"], [1, "Every day"], [7, "Every week"], [14, "Every 2 weeks"], [30, "Every month"], [90, "Every 3 months"], [365, "Every year"]], "")}</select>
  ${itemId ? `<input type="hidden" name="item_id" value="${itemId}">` : ""}`, () => { if (itemId) { closeSheet(true); openItem(itemId); } else refresh(); });
const newLead = () => simpleNew("leads", "New lead", `
  <input class="field" name="name" placeholder="Name" required autofocus>
  <div class="grid2"><div>${lbl("How they heard about us")}<select class="field" name="source">${opts(S.meta.lead_sources, "", "Pick one")}</select></div>
  <div>${lbl("What they want")}<select class="field" name="product">${opts(S.meta.products, "", "Not sure yet")}</select></div></div>
  <div class="grid2"><div>${lbl("Phone or email")}<input class="field" name="contact"></div><div>${lbl("Town")}<input class="field" name="city"></div></div>`, (r) => openLead(r.id));
const newCampaign = () => simpleNew("campaigns", "New campaign", `
  <input class="field" name="name" placeholder="e.g. Fall is for Fescue" required autofocus>
  <div class="grid2"><div>${lbl("Starts")}<input class="field" type="date" name="start"></div><div>${lbl("Ends")}<input class="field" type="date" name="end"></div></div>
  ${lbl("Goal")}<input class="field" name="goal" placeholder="e.g. 20 Fescue installs booked">
  ${lbl("Color")}<input class="field" type="color" name="color" value="#2fbf71" style="height:44px;padding:4px">`, (r) => openCampaign(r.id));
const newSystem = () => simpleNew("systems", "Add a system", `
  <input class="field" name="name" placeholder="e.g. Domain name (triturf.com)" required autofocus>
  <div class="grid2"><div>${lbl("Kind")}<select class="field" name="kind">${opts(S.meta.system_kinds, "Account")}</select></div><div>${lbl("Vendor")}<input class="field" name="vendor" placeholder="GoDaddy, Google..."></div></div>`, (r) => openSystem(r.id));
const newAsset = () => simpleNew("assets", "Add to the library", `
  <input class="field" name="name" placeholder="e.g. Logo, full color" required autofocus>
  ${lbl("Kind")}<select class="field" name="kind">${opts(S.meta.asset_kinds, "Logo")}</select>
  ${lbl("Where it lives (NAS path or link)")}<input class="field" name="location" placeholder="/volume1/Media/TriTurf/Brand or https://...">
  ${lbl("Tags")}<input class="field" name="tags" placeholder="logo, transparent, png">`);
const newSnippet = () => simpleNew("snippets", "New snippet", `
  ${lbl("Kind")}<select class="field" name="kind">${opts(S.meta.snippet_kinds, "Caption")}</select>
  ${lbl("Name")}<input class="field" name="name" placeholder="Short name">
  ${lbl("Text")}<textarea class="field" name="text" rows="4" required placeholder="Use {phone} and {website} to fill from Settings"></textarea>`);

// ---------------- shoot / campaign / task / lead / system / asset / snippet editors
function openShoot(id) { editRecord("shoots", id, shootSheet); }
function shootSheet(s) {
  const items = s.items || [];
  return sheetHead("Shoot", dayLabel(s.day)) + `
  <input class="field" data-f="title" value="${esc(s.title)}" style="font-size:18px;font-weight:650" ${D}>
  <div class="grid2"><div>${lbl("Day")}${inp("day", s.day, 'type="date"')}</div><div>${lbl("Time")}${inp("time", s.time, 'type="time"')}</div></div>
  ${lbl("Location")}<div class="row2">${inp("location", s.location).replace('class="field"', 'class="field grow"')}${s.location ? `<a class="iconbtn" href="https://maps.apple.com/?q=${encodeURIComponent(s.location)}" target="_blank" rel="noopener" aria-label="Map">${ico("pin")}</a>` : ""}</div>
  <div class="grid2"><div>${lbl("Customer")}${inp("customer", s.customer)}</div>
    <div>${lbl("Photo release")}${sel("release", [["", "Not needed"], ["pending", "Need to get it"], ["signed", "Signed"]], s.release)}</div></div>
  ${lbl("Status")}<div class="seg" style="width:100%">${[["planned", "Planned"], ["shot", "Shot"], ["cancelled", "Cancelled"]].map(([k, l]) => `<button style="flex:1" class="${s.status === k ? "on" : ""}" data-act="setf" data-f="status" data-arg="${k}" ${D}>${l}</button>`).join("")}</div>
  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:20px 4px 8px">Shot list <span class="faint num">${(s.shots || []).filter((x) => x.done).length}/${(s.shots || []).length}</span></h3>
  <div class="group" style="padding:2px 14px 10px">${checklist("shots", s.shots, "shoots", s.id)}
    ${S.meta.jack && items.length && !D ? `<button class="linkish" data-act="jack-shots" data-arg="${items[0].id}" style="font-size:13px;margin-top:8px">${ico("spark")} JACK, shot list for "${esc(items[0].title)}"</button>` : ""}</div>
  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:20px 4px 8px">Gear <span class="faint num">${(s.gear || []).filter((x) => x.done).length}/${(s.gear || []).length} packed</span></h3>
  <div class="group" style="padding:2px 14px 10px">${checklist("gear", s.gear, "shoots", s.id)}</div>
  <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:20px 4px 8px">What this shoot feeds</h3>
  <div class="group" style="padding:2px 14px">${items.map((i) => `<button class="li" data-act="item" data-arg="${i.id}" style="width:100%;text-align:left">${ico(KIND_ICO[i.kind] || "film")}<div class="grow"><div class="name">${esc(i.title)}</div><div class="sub">${esc(stageLabel(i.stage))}</div></div>${ico("chev")}</button>`).join("") || `<div class="note" style="padding:10px 0">Nothing linked yet.</div>`}</div>
  <div class="row2 w-only" style="margin-top:8px"><button class="btn ghost sm" data-act="shoot-new-item" data-do="reel">${ico("plus")} Reel from this</button><button class="btn ghost sm" data-act="shoot-new-item" data-do="photo">${ico("plus")} Photo set from this</button></div>
  ${lbl("Where the files go")}${inp("media_path", s.media_path, 'placeholder="/volume1/Media/TriTurf/2027/..."')}
  ${lbl("Notes")}${area("notes", s.notes, 'rows="3" placeholder="Parking, who to talk to, weather backup day..."')}
  <div class="row2 w-only" style="margin-top:18px"><button class="btn danger sm" data-act="del" data-arg="shoots">${ico("trash")} Delete</button></div>`;
}
function openCampaign(id) { editSimple("campaigns", id, campaignSheet); }
const campaignSheet = (c) => sheetHead("Campaign") + `
  <input class="field" data-f="name" value="${esc(c.name)}" style="font-size:18px;font-weight:650" ${D}>
  <div class="grid2"><div>${lbl("Starts")}${inp("start", c.start, 'type="date"')}</div><div>${lbl("Ends")}${inp("end", c.end, 'type="date"')}</div>
    <div>${lbl("Status")}${sel("status", [["planned", "Planned"], ["active", "Active"], ["done", "Done"]], c.status)}</div><div>${lbl("Color")}${inp("color", c.color || "#2fbf71", 'type="color" style="height:44px;padding:4px"')}</div>
    <div>${lbl("Budget")}${inp("budget", c.budget, 'inputmode="decimal" placeholder="$"')}</div><div>${lbl("Spent")}${inp("spent", c.spent, 'inputmode="decimal" placeholder="$"')}</div></div>
  ${lbl("Goal")}${inp("goal", c.goal)}${lbl("How you'll measure it")}${inp("kpi", c.kpi, 'placeholder="e.g. calls that mention the ad"')}
  ${lbl("Notes")}${area("notes", c.notes, 'rows="3"')}
  <div class="row2 w-only" style="margin-top:18px"><button class="btn danger sm" data-act="del" data-arg="campaigns">${ico("trash")} Delete</button></div>`;
function openTask(id) { editSimple("tasks", id, taskSheet); }
const taskSheet = (t) => sheetHead("Task", t.done_at ? `Done ${relDay(t.done_at.slice(0, 10))}` : "") + `
  <input class="field" data-f="title" value="${esc(t.title)}" style="font-size:18px;font-weight:650" ${D}>
  <div class="seg" style="width:100%;margin-top:12px">${S.meta.task_status.map(([k, l]) => `<button style="flex:1" class="${t.status === k ? "on" : ""}" data-act="setf" data-f="status" data-arg="${k}" ${D}>${l}</button>`).join("")}</div>
  <div class="grid2"><div>${lbl("Area")}${sel("area", S.meta.task_areas, t.area)}</div><div>${lbl("Due")}${inp("due", t.due, 'type="date"')}</div>
    <div>${lbl("Owner")}${sel("owner", S.meta.people, t.owner, "Nobody")}</div><div>${lbl("Priority")}${sel("priority", [[0, "Low"], [1, "Normal"], [2, "High"]], t.priority)}</div></div>
  ${lbl("Repeat")}${sel("repeat_days", [["", "Doesn't repeat"], [1, "Every day"], [3, "Every 3 days"], [7, "Every week"], [14, "Every 2 weeks"], [30, "Every month"], [90, "Every 3 months"], [180, "Every 6 months"], [365, "Every year"]], t.repeat_days ?? "")}
  ${t.repeat_days ? `<div class="note">When you check it off, the next one shows up ${t.repeat_days} days after this due date.</div>` : ""}
  ${lbl("Notes")}${area("notes", t.notes, 'rows="4"')}
  ${t.item_id ? `<button class="linkish" data-act="item" data-arg="${t.item_id}" style="margin-top:10px">Open the content piece</button>` : ""}
  <div class="row2 w-only" style="margin-top:18px"><button class="btn danger sm" data-act="del" data-arg="tasks">${ico("trash")} Delete</button></div>`;
function openLead(id) { if (!S.lists.campaigns) loadList("campaigns"); editSimple("leads", id, leadSheet); }
const leadSheet = (l) => sheetHead("Lead", dayLabel(l.day)) + `
  <input class="field" data-f="name" value="${esc(l.name)}" style="font-size:18px;font-weight:650" ${D}>
  <div class="seg" style="width:100%;margin-top:12px">${S.meta.lead_status.map(([k, lb]) => `<button style="flex:1" class="${l.status === k ? "on" : ""}" data-act="setf" data-f="status" data-arg="${k}" ${D}>${lb}</button>`).join("")}</div>
  <div class="grid2"><div>${lbl("Heard about us")}${sel("source", S.meta.lead_sources, l.source, "Unknown")}</div><div>${lbl("Wants")}${sel("product", S.meta.products, l.product, "Not sure")}</div>
    <div>${lbl("Phone or email")}${inp("contact", l.contact)}</div><div>${lbl("Town")}${inp("city", l.city)}</div>
    <div>${lbl("Square feet")}${inp("sqft", l.sqft, 'inputmode="numeric"')}</div><div>${lbl("Job value")}${inp("value", l.value, 'inputmode="decimal" placeholder="$"')}</div>
    <div>${lbl("Date")}${inp("day", l.day, 'type="date"')}</div><div>${lbl("Campaign")}${sel("campaign_id", (S.lists.campaigns || []).map((c) => [c.id, c.name]), l.campaign_id, "None")}</div></div>
  ${lbl("Notes")}${area("notes", l.notes, 'rows="3"')}
  ${l.contact && /\d{7,}/.test(l.contact.replace(/\D/g, "")) ? `<a class="btn ghost sm" href="tel:${esc(l.contact.replace(/[^\d+]/g, ""))}" style="margin-top:10px">${ico("phone")} Call</a>` : ""}
  ${D ? "" : `<button class="btn ghost sm" data-act="order-from-lead" style="margin-top:10px">${ico("truck")} Make it an order</button>`}
  <div class="row2 w-only" style="margin-top:18px"><button class="btn danger sm" data-act="del" data-arg="leads">${ico("trash")} Delete</button></div>`;
function openSystem(id) { editSimple("systems", id, systemSheet); }
const systemSheet = (s) => sheetHead("System") + `
  <input class="field" data-f="name" value="${esc(s.name)}" style="font-size:18px;font-weight:650" ${D}>
  <div class="grid2"><div>${lbl("Kind")}${sel("kind", S.meta.system_kinds, s.kind)}</div><div>${lbl("Vendor")}${inp("vendor", s.vendor)}</div>
    <div>${lbl("Owner")}${sel("owner", S.meta.people, s.owner, "Nobody")}</div><div>${lbl("2FA")}${sel("mfa", [[0, "Off"], [1, "On"]], s.mfa)}</div>
    <div>${lbl("Renews")}${inp("renews", s.renews, 'type="date"')}</div><div>${lbl("Status")}${sel("status", [["active", "Active"], ["retired", "Retired"]], s.status)}</div>
    <div>${lbl("Cost")}${inp("cost", s.cost, 'inputmode="decimal" placeholder="$"')}</div><div>${lbl("Billed")}${sel("cycle", [["monthly", "Monthly"], ["yearly", "Yearly"]], s.cycle || "monthly")}</div></div>
  ${lbl("Link")}<div class="row2">${inp("url", s.url, 'placeholder="https://"').replace('class="field"', 'class="field grow"')}${s.url ? `<a class="iconbtn" href="${esc(s.url)}" target="_blank" rel="noopener">${ico("ext")}</a>` : ""}</div>
  ${lbl("Login lives in")}${inp("login_hint", s.login_hint, 'placeholder="e.g. iCloud Passwords, shared Tri Turf group"')}
  <div class="note">No passwords here. Just where to find them.</div>
  ${lbl("Notes")}${area("notes", s.notes, 'rows="3" placeholder="Account email, recovery phone, who else has access..."')}
  <div class="row2 w-only" style="margin-top:18px"><button class="btn danger sm" data-act="del" data-arg="systems">${ico("trash")} Delete</button></div>`;
function openAsset(id) { editSimple("assets", id, assetSheet); }
const assetSheet = (a) => sheetHead("Library item") + `
  <input class="field" data-f="name" value="${esc(a.name)}" style="font-size:18px;font-weight:650" ${D}>
  ${lbl("Kind")}${sel("kind", S.meta.asset_kinds, a.kind)}
  ${lbl("Where it lives")}<div class="row2">${inp("location", a.location).replace('class="field"', 'class="field grow"')}${a.location ? `<button class="iconbtn" data-act="copy" data-arg="${esc(a.location)}">${ico("copy")}</button>` : ""}</div>
  ${lbl("Tags")}${inp("tags", a.tags)}
  <div class="grid2"><div>${lbl("License / rights")}${inp("license", a.license, 'placeholder="e.g. Epidemic Sound, ours"')}</div><div>${lbl("License ends")}${inp("expires", a.expires, 'type="date"')}</div></div>
  ${lbl("Notes")}${area("notes", a.notes, 'rows="3"')}
  <div class="row2 w-only" style="margin-top:18px"><button class="btn danger sm" data-act="del" data-arg="assets">${ico("trash")} Delete</button></div>`;
function openSnippet(id) { editSimple("snippets", id, snippetSheet); }
const snippetSheet = (s) => sheetHead("Snippet") + `
  ${lbl("Kind")}${sel("kind", S.meta.snippet_kinds, s.kind)}${lbl("Name")}${inp("name", s.name)}
  ${lbl("Text")}${area("text", s.text, 'rows="6"')}
  <div class="row2" style="margin-top:12px"><button class="btn ghost sm" data-act="copy" data-arg="${esc(fillBrand(s.text))}">${ico("copy")} Copy</button><button class="btn danger sm w-only" data-act="del" data-arg="snippets">${ico("trash")} Delete</button></div>`;

// ---------------- JACK
async function jackIdeas() {
  const st = { month: new Date().getMonth() + 1, extra: "", busy: false, ideas: null, pick: new Set(), err: "" };
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const draw = () => sheetHead(`${ico("spark")} Ideas from JACK`, "Built from the season and what's already on the board") + `
    <div class="grid2"><div>${lbl("For")}<select class="field" id="ji-month">${opts(months.map((m, i) => [i + 1, m]), st.month)}</select></div>
      <div>${lbl("Anything specific?")}<input class="field" id="ji-extra" value="${esc(st.extra)}" placeholder="e.g. more Zoysia, a big-roll job"></div></div>
    <button class="btn block" data-act="ji-go" style="margin-top:12px" ${st.busy ? "disabled" : ""}>${st.busy ? `<span class="spin"></span> JACK is thinking...` : `${ico("spark")} ${st.ideas ? "Try again" : "Get ideas"}`}</button>
    ${st.err ? `<div class="note bad" style="margin-top:8px">${esc(st.err)}</div>` : ""}
    ${st.ideas ? `<div class="group" style="margin-top:14px;padding:2px 14px">${st.ideas.map((i, n) => `<div class="ck ${st.pick.has(n) ? "done" : ""}" style="align-items:flex-start">
      <button class="box" data-act="ji-pick" data-arg="${n}">${ico("check")}</button><div class="grow"><b style="font-size:14px">${esc(i.title)}</b>
      <div class="muted" style="font-size:12.5px;margin-top:2px">${esc(kindLabel(i.kind))}${i.pillar ? " · " + esc(i.pillar) : ""} · ${esc(i.why)}</div></div></div>`).join("")}</div>
      <button class="btn block" data-act="ji-add" ${st.pick.size ? "" : "disabled"}>Add ${st.pick.size || ""} to the board</button>` : ""}`;
  S.jackIdeas = st;
  openSheet(draw);
  S.jackIdeasDraw = draw;
}
async function jackIdeasGo() {
  const st = S.jackIdeas; st.month = Number($("#ji-month").value); st.extra = $("#ji-extra").value; st.busy = true; st.err = ""; S.sheetRender();
  try { st.ideas = (await api("/api/jack/ideas", { body: { month: st.month, extra: st.extra, count: 8 } })).ideas; st.pick = new Set(st.ideas.map((_, i) => i)); }
  catch (e) { st.err = e.message; }
  st.busy = false; S.sheetRender && S.sheetRender();
}

// ---------------- settings
async function settingsSheet(focus) {
  try {
    const [s, users] = await Promise.all([api("/api/settings"), S.user.role === "admin" ? api("/api/users") : Promise.resolve(null)]);
    S.settings = s; S.users = users;
  } catch (e) { return toast(e.message); }
  const admin = S.user.role === "admin";
  const AD = admin ? "" : "disabled";
  const env = new Set(S.settings.from_env);
  openSheet(() => { const s = S.settings; const g = s.post_goals || {}; const b = s.brand || {};
    return sheetHead("Settings", `Tri Turf v${esc(s.version)} · signed in as ${esc(S.user.name || S.user.username)} (${esc(S.user.role)})`) + `
    ${admin ? `<h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:4px 4px 8px">People</h3>
    <div class="group">${S.users.map((u) => `<div class="row"><div class="grow">${esc(u.name)}<small>${esc(u.username)}</small></div>
      <select class="field" style="width:auto" data-act-change="user-role" data-arg="${u.id}">${opts([["admin", "Admin"], ["editor", "Editor"], ["viewer", "View only"]], u.role)}</select>
      <button class="iconbtn" data-act="user-pw" data-arg="${u.id}" aria-label="Reset password">${ico("refresh")}</button>
      ${u.id !== S.user.id ? `<button class="iconbtn" data-act="user-del" data-arg="${u.id}" aria-label="Remove">${ico("trash")}</button>` : ""}</div>`).join("")}
      <div class="stack"><div class="grid2"><input class="field" id="nu-name" placeholder="Name (e.g. Dad)"><input class="field" id="nu-user" placeholder="Username" autocapitalize="off"></div>
      <div class="grid2"><input class="field" id="nu-pw" type="password" placeholder="Password (8+)" autocomplete="new-password"><select class="field" id="nu-role">${opts([["editor", "Editor"], ["viewer", "View only"], ["admin", "Admin"]], "editor")}</select></div>
      <button class="btn sm" data-act="user-add" style="align-self:flex-start">${ico("plus")} Add person</button>
      <div class="note">Editors can do all the work. View only can look but not change anything. Only admins see this list and Settings.</div></div></div>` : ""}

    <h3 class="muted" id="set-goals" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Weekly posting goals</h3>
    <div class="group"><div class="kv" style="padding:12px 0">${S.meta.platforms.map(([k, l]) => `<div><label>${esc(l)}</label><input class="field num" id="goal-${k}" inputmode="numeric" value="${esc(g[k] ?? "")}" placeholder="0" ${AD}></div>`).join("")}</div>
      ${admin ? `<button class="btn sm" data-act="save-goals" style="margin-bottom:12px">Save goals</button>` : ""}</div>

    <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Business info (fills {phone} and JACK's captions)</h3>
    <div class="group"><div class="stack">
      <input class="field" id="br-phone" placeholder="Phone (e.g. 731-555-0123)" value="${esc(b.phone || "")}" ${AD}>
      <input class="field" id="br-website" placeholder="Website" value="${esc(b.website || "")}" ${AD}>
      <input class="field" id="br-area" placeholder="Service area (e.g. within 150 miles of Paris, TN)" value="${esc(b.area || "")}" ${AD}>
      <textarea class="field" id="br-notes" rows="3" placeholder="Anything JACK should always know (current specials, words to avoid...)" ${AD}>${esc(b.notes || "")}</textarea>
      ${admin ? `<button class="btn sm" data-act="save-brand" style="align-self:flex-start">Save</button>` : ""}</div></div>

    <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">JACK (local AI)</h3>
    <div class="group"><div class="stack">
      <input class="field" id="ai_url" placeholder="http://10.10.1.129:11434" value="${esc(s.url || "")}" ${env.has("ai_url") || !admin ? "disabled" : ""}>
      <input class="field" id="ai_model" placeholder="qwen3:14b" value="${esc(s.model || "")}" ${env.has("ai_model") || !admin ? "disabled" : ""}>
      <div class="row2">${admin ? `<button class="btn sm" data-act="save-ai">Save</button>` : ""}<button class="btn ghost sm" data-act="test-ai">Test</button><span id="ai-res" class="note" style="padding:0"></span></div>
      ${env.size ? `<div class="note">Grayed-out fields are set by the stack's env vars.</div>` : ""}</div></div>

    ${admin ? (() => { const pr = s.pricing; const f = (k, l, ph = "") => `<div><label>${l}</label><input class="field num" id="pr-${k}" inputmode="decimal" value="${esc(pr[k] ?? "")}" placeholder="${ph}"></div>`;
      return `<h3 class="muted" id="set-pricing" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Pricing (for quotes)</h3>
    <div class="group"><div class="kv" style="padding:12px 0">${S.meta.grasses.map((g) => `<div><label>${esc(g)} $/sq ft</label><input class="field num" id="pr-${g}" inputmode="decimal" value="${esc(pr.price[g] || "")}" placeholder="0.00"></div>`).join("")}
      ${f("pallet_sqft", "Sq ft per pallet")}${f("roll_sqft", "Sq ft per big roll")}${f("delivery_base", "Delivery base $")}${f("per_mile", "$ per mile")}${f("free_miles", "Free miles")}${f("install_sqft", "Install $/sq ft")}${f("tax_pct", "Sales tax %")}</div>
      <div class="note" style="margin-bottom:8px">Pallet and roll sizes are placeholders. Set them to what you actually cut.</div>
      <button class="btn sm" data-act="save-pricing" style="margin-bottom:12px">Save pricing</button></div>`; })() : ""}

    ${admin ? `<h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Calendar feed</h3>
    <div class="group"><div class="stack"><div class="copyline"><code>${esc(s.ics_url)}</code><button class="btn ghost sm" data-act="copy" data-arg="${esc(s.ics_url)}">${ico("copy")}</button></div>
      <div class="note">Subscribe in Apple Calendar (File → New Calendar Subscription) or Google Calendar (Other calendars → From URL), or paste it into the hub's calendar list. Posts, shoots, deliveries, due dates, tasks and renewals show up. Works on your LAN and Tailscale.</div>
      <button class="btn ghost sm" data-act="rotate-ics" style="align-self:flex-start">New link (old one stops working)</button></div></div>

    <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Default gear for new shoots</h3>
    <div class="group"><div class="stack"><textarea class="field" id="gear" rows="6">${esc((s.default_gear || []).join("\n"))}</textarea><div class="note">One per line.</div>
      <button class="btn sm" data-act="save-gear" style="align-self:flex-start">Save</button></div></div>` : ""}

    <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Data</h3>
    <div class="group"><div class="stack">
      <a class="btn ghost sm" href="/api/export" style="align-self:flex-start">${ico("download")} Download everything (JSON)</a>
      <div class="chips">${["orders", "items", "posts", "tasks", "leads", "systems", "assets"].map((t) => `<a class="chip" href="/api/export/${t}.csv">${t}.csv</a>`).join("")}</div>
      ${admin ? `<label class="btn ghost sm" style="align-self:flex-start">${ico("refresh")} Restore from a JSON export<input type="file" accept="application/json" id="import-file" hidden></label>
      <div class="note">Restoring replaces all content, tasks, leads and the library. Logins and settings stay. The nightly stack backup covers this too.</div>` : ""}</div></div>

    <h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px">Account</h3>
    <div class="group"><div class="stack">
      <input class="field" id="pw_old" type="password" placeholder="Current password" autocomplete="current-password">
      <input class="field" id="pw_new" type="password" placeholder="New password" autocomplete="new-password">
      <div class="row2"><button class="btn ghost sm" data-act="pw">Change password</button><button class="btn danger sm" data-act="logout">Sign out</button></div>
      <div class="row2"><span class="note" style="padding:0">Theme</span><div class="seg">${["dark", "light", "auto"].map((t) => `<button class="${(localStorage.getItem("theme") || "dark") === t ? "on" : ""}" data-act="theme" data-arg="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div></div>
    </div></div>`; }, false);
  if (focus) setTimeout(() => $(`#set-${focus}`)?.scrollIntoView({ block: "start" }), 60);
}
function applyTheme() {
  const t = localStorage.getItem("theme") || "dark";
  const dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

// ------------------------------------------------------------------ events
async function saveField(f, v) {
  if (!S.sheet) return;
  const { t, id } = S.sheet;
  try {
    const r = await write(`/api/${t}/${id}`, { [f]: v });
    if (S.sheet && S.sheet.id === id) {
      if (S.sheet.simple) S.sheet.data = r; else Object.assign(S.sheet.data, r);
    }
    return r;
  } catch (e) { toast(e.message); reloadSheet(); }
}

async function onChange(e) {
  const el = e.target;
  if (el.dataset.f && S.sheet) {
    let v = el.value;
    if (["priority", "mfa", "repeat_days", "campaign_id"].includes(el.dataset.f)) v = v === "" ? null : Number(v);
    const structural = ["kind", "status", "repeat_days", "stage", "campaign_id", "unit", "qty", "day"].includes(el.dataset.f);
    await saveField(el.dataset.f, v);
    if (structural) { await reloadSheet(); }
    return;
  }
  if (el.dataset.pf && S.sheet) {
    try { await write(`/api/posts/${el.dataset.pid}`, { [el.dataset.pf]: el.value || null }); if (el.dataset.pf !== "caption") await reloadSheet(); }
    catch (err) { toast(err.message); reloadSheet(); }
    return;
  }
  if (el.dataset.f2) { S.f[el.dataset.f2] = el.value; render(); return; }
  if (el.dataset.actChange === "user-role") {
    try { await write(`/api/users/${el.dataset.arg}`, { role: el.value }); toast("Role saved"); } catch (err) { toast(err.message); settingsSheet(); }
    return;
  }
  if (el.id === "import-file" && el.files[0]) {
    if (!confirm("Replace all Tri Turf content with this file?")) return;
    try { const r = await write("/api/import", JSON.parse(await el.files[0].text())); toast(`Restored ${r.items} pieces, ${r.tasks} tasks`); closeSheet(); }
    catch (err) { toast(err.message); }
  }
}
document.addEventListener("input", (e) => { if (e.target.id === "lib-q") { S.f.q = e.target.value; render(); } });

async function onClick(e) {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act, arg = el.dataset.arg;
  if (el.tagName === "A" && !["seg-jump"].includes(act)) return;
  e.preventDefault?.();
  if (act.startsWith("check-add-")) {
    const field = act.slice(10), input = $(`#ck-${field}`);
    const btn = $(`[data-act="${act}"]`);
    if (!input?.value.trim() || !btn) return;
    const { t, id } = btn.dataset;
    try { const r = await write(`/api/${t}/${id}/check`, { field, idx: null, text: input.value.trim() }); S.sheet.data = t === "items" ? r : { ...S.sheet.data, ...r }; S.sheetRender(); $(`#ck-${field}`)?.focus(); }
    catch (err) { toast(err.message); }
    return;
  }
  try {
    switch (act) {
      case "close": return closeSheet();
      case "settings": return settingsSheet(arg);
      case "quick": return quickSheet();
      case "seg": S.seg[arg] = el.dataset.do; localStorage.setItem("seg-" + arg, el.dataset.do); refresh(); return render();
      case "seg-jump": S.seg[arg] = el.dataset.do; localStorage.setItem("seg-" + arg, el.dataset.do); location.hash = "#" + arg; return;
      case "f-mine": S.f.mine = !S.f.mine; return render();
      case "f-area": S.f.area = arg; return render();
      case "item": closeSheet(true); return openItem(Number(arg));
      case "shoot": closeSheet(true); return openShoot(Number(arg));
      case "task": closeSheet(true); return openTask(Number(arg));
      case "lead": closeSheet(true); return openLead(Number(arg));
      case "order": closeSheet(true); return openOrder(Number(arg));
      case "new-order": closeSheet(true); return newOrder();
      case "quote-calc": return quoteSheet();
      case "qq-go": case "order-quote": {
        const b = act === "qq-go" ? { grass: $("#qq-grass").value, service: $("#qq-service").value, sqft: $("#qq-sqft").value, unit: $("#qq-unit").value, miles: $("#qq-miles").value }
          : S.sheet.data;
        const q = await api("/api/quote", { body: b });
        S.lastQuote = { ...b, ...q };
        $("#quote-out").innerHTML = quoteBox(q) + (act === "order-quote" ? (q.missing.length ? "" : `<button class="btn sm" data-act="quote-use" style="margin-top:8px">Set price to ${money(q.total)}</button>`)
          : `<button class="btn sm" data-act="quote-order" style="margin-top:8px">${ico("plus")} Make it an order</button>`);
        return;
      }
      case "quote-use": await saveField("price", S.lastQuote.total); toast("Price set"); return reloadSheet();
      case "quote-order": {
        const q = S.lastQuote; closeSheet(true);
        const r = await write("/api/orders", { customer: "New customer", grass: q.grass, service: q.service, unit: q.unit, qty: q.qty, sqft: q.sqft, miles: q.miles || null, price: q.missing.length ? null : q.total, status: "quote" });
        refresh(); return openOrder(r.id);
      }
      case "order-from-lead": {
        const l = S.sheet.data; closeSheet(true);
        const phone = /\d{7,}/.test((l.contact || "").replace(/\D/g, "")) ? l.contact : "";
        return newOrder({ customer: l.name, phone, city: l.city, sqft: l.sqft, lead_id: l.id, grass: S.meta.grasses.find((g) => g === l.product) });
      }
      case "save-pricing": {
        const price = {}; S.meta.grasses.forEach((g) => { price[g] = $(`#pr-${g}`).value || 0; });
        const p = { price }; ["pallet_sqft", "roll_sqft", "delivery_base", "per_mile", "free_miles", "install_sqft", "tax_pct"].forEach((k) => { p[k] = $(`#pr-${k}`).value || 0; });
        S.settings = await write("/api/settings", { pricing: p }); S.meta = await api("/api/meta"); return toast("Pricing saved");
      }
      case "campaign": closeSheet(true); return openCampaign(Number(arg));
      case "system": closeSheet(true); return openSystem(Number(arg));
      case "asset": return openAsset(Number(arg));
      case "snippet": return openSnippet(Number(arg));
      case "copy": return copyText(arg);
      case "new-item": closeSheet(true); return newItemSheet(el.dataset.do, el.dataset.do === "slot" ? arg : "");
      case "new-shoot": closeSheet(true); return newShoot(arg ? Number(arg) : null);
      case "new-task": closeSheet(true); return newTask();
      case "new-lead": closeSheet(true); return newLead();
      case "new-campaign": return newCampaign();
      case "new-system": return newSystem();
      case "new-asset": return newAsset();
      case "new-snippet": return newSnippet();
      case "idea-add": await write("/api/items", { title: arg, stage: "idea", kind: /reel|time-lapse|video|footage|flyover/i.test(arg) ? "reel" : /photo/i.test(arg) ? "photo" : "post" }); toast("Added to ideas"); return refresh();
      case "advance": e.stopPropagation?.(); await write(`/api/items/${arg}`, { stage: el.dataset.do }); toast(`Moved to ${stageLabel(el.dataset.do)}`); return refresh();
      case "post-done": await write(`/api/posts/${arg}`, { status: "posted" }); toast("Marked posted"); return refresh();
      case "task-done": {
        const done = el.classList.contains("on");
        await write(`/api/tasks/${arg}`, { status: done ? "todo" : "done" });
        toast(done ? "Back on the list" : "Done");
        if (S.sheet?.t === "items") reloadSheet();
        return refresh();
      }
      case "task-add": {
        const v = $("#task-new").value.trim(); if (!v) return;
        await write("/api/tasks", { title: v, area: $("#task-area").value, due: todayStr() });
        $("#task-new").value = ""; return loadList("tasks");
      }
      case "starter-tasks": { const r = await write("/api/starters/tasks"); toast(r.added ? `Added ${r.added} tasks` : "You already have them all"); return loadList("tasks"); }
      case "starter-systems": { const r = await write("/api/starters/systems"); toast(`Added ${r.added}`); return loadList("systems"); }
      case "cal-day": S.calSel = arg; return render();
      case "cal-move": S.calMonth = new Date(S.calMonth.getFullYear(), S.calMonth.getMonth() + Number(arg), 1); S.cal = null; refresh(); return render();
      case "cal-feed": return S.user.role === "admin" ? settingsSheet() : toast("Ask an admin for the calendar link");
      case "jack-ideas": return jackIdeas();
      case "ji-go": return jackIdeasGo();
      case "ji-pick": { const st = S.jackIdeas, n = Number(arg); st.pick.has(n) ? st.pick.delete(n) : st.pick.add(n); return S.sheetRender(); }
      case "ji-add": {
        const st = S.jackIdeas;
        for (const n of st.pick) { const i = st.ideas[n]; await write("/api/items", { title: i.title, kind: i.kind, pillar: i.pillar, products: i.products, notes: i.why, stage: "idea" }); }
        toast(`Added ${st.pick.size} ideas`); closeSheet(); return;
      }
      // ---- item sheet
      case "stage": await saveField("stage", arg); return reloadSheet();
      case "setf": await saveField(el.dataset.f, arg); return reloadSheet();
      case "product": { const p = new Set(S.sheet.data.products || []); p.has(arg) ? p.delete(arg) : p.add(arg); await saveField("products", [...p]); return S.sheetRender(); }
      case "check": case "check-rm": {
        const { t, id, field, idx } = el.dataset;
        const r = await write(`/api/${t}/${id}/check`, { field, idx: Number(idx), remove: act === "check-rm" });
        S.sheet.data = t === "items" ? r : { ...S.sheet.data, ...r }; return S.sheetRender();
      }
      case "slot-add": {
        const at = $("#slot-at").value || null;
        S.sheet.data = await write(`/api/items/${S.sheet.id}/slots`, { platforms: [$("#slot-pf").value], at }); return S.sheetRender();
      }
      case "slot-defaults": S.sheet.data = await write(`/api/items/${S.sheet.id}/slots`, { platforms: S.sheet.data.platforms }); return S.sheetRender();
      case "slot-del": await write(`/api/posts/${arg}`, null, "DELETE"); return reloadSheet();
      case "slot-status": await write(`/api/posts/${arg}`, { status: el.dataset.do }); return reloadSheet();
      case "metrics": return metricsSheet(Number(arg));
      case "metrics-save": {
        const m = {}; $$(".kv input").forEach((i) => { if (i.value !== "") m[i.id.slice(2)] = Number(i.value.replace(/,/g, "")) || 0; });
        await write(`/api/posts/${arg}`, { metrics: m }); toast("Results saved");
        const back = S.sheetBack; closeSheet(true); if (back) openItem(back.id); return;
      }
      case "back-item": { const back = S.sheetBack; closeSheet(true); if (back) openItem(back.id); return; }
      case "item-dup": { const r = await write(`/api/items/${S.sheet.id}/duplicate`); closeSheet(true); toast("Duplicated"); return openItem(r.id); }
      case "item-archive": await saveField("archived", S.sheet.data.archived ? 0 : 1); toast(S.sheet.data.archived ? "Archived" : "Back on the board"); return closeSheet();
      case "item-task": { const id = S.sheet.id; closeSheet(true); return newTask(id); }
      case "shoot-new-item": {
        const s = S.sheet.data;
        const it = await write("/api/items", { title: `${s.title} ${el.dataset.do === "reel" ? "reel" : "photos"}`, kind: el.dataset.do, stage: "planned", due: s.day });
        await write(`/api/shoots/${s.id}/items`, { item_ids: [it.id] }); toast("Linked"); return reloadSheet();
      }
      case "del": {
        if (!confirm("Delete this for good?")) return;
        await write(`/api/${arg}/${S.sheet.id}`, null, "DELETE"); toast("Deleted"); return closeSheet();
      }
      case "jack-captions": {
        const out = $("#jack-out"); out.innerHTML = `<div class="row2" style="margin-top:10px"><span class="spin"></span><span class="muted">JACK is writing...</span></div>`;
        try {
          const r = await api("/api/jack/captions", { body: { item_id: S.sheet.id } });
          out.innerHTML = `<h3 class="muted" style="font-size:13px;margin:14px 4px 8px">${ico("spark")} JACK's drafts</h3>` + r.captions.map((c) => `<div class="cap">${pf(c.platform)} ${esc(c.text)}
            <div class="row2"><button class="btn ghost sm" data-act="cap-use" data-arg="${esc(c.platform)}" data-text="${esc(c.text)}">Use for ${esc(platLabel(c.platform))}</button>
            <button class="btn ghost sm" data-act="cap-main" data-text="${esc(c.text)}">Make main</button><button class="btn ghost sm" data-act="copy" data-arg="${esc(fillBrand(c.text))}">${ico("copy")}</button></div></div>`).join("");
        } catch (err) { out.innerHTML = `<div class="note bad" style="margin-top:8px">${esc(err.message)}</div>`; }
        return;
      }
      case "cap-main": await saveField("caption", el.dataset.text); toast("Main caption set"); return S.sheetRender();
      case "cap-use": {
        let slot = S.sheet.data.posts.find((p) => p.platform === arg);
        if (!slot) { S.sheet.data = await write(`/api/items/${S.sheet.id}/slots`, { platforms: [arg] }); slot = S.sheet.data.posts.find((p) => p.platform === arg); }
        await write(`/api/posts/${slot.id}`, { caption: el.dataset.text }); toast(`Saved for ${platLabel(arg)}`);
        const keep = $("#jack-out").innerHTML; await reloadSheet(); $("#jack-out").innerHTML = keep; return;
      }
      case "jack-shots": {
        const iid = Number(arg || S.sheet.id);
        toast("JACK is building a shot list...");
        const r = await api("/api/jack/shotlist", { body: { item_id: iid } });
        const t = S.sheet.t, id = S.sheet.id, field = t === "shoots" ? "shots" : "checklist";
        for (const s of r.shots) await write(`/api/${t}/${id}/check`, { field, idx: null, text: s });
        toast(`Added ${r.shots.length} shots`); return reloadSheet();
      }
      case "snippet-pick": {
        const rows = (await api("/api/snippets")).rows;
        const box = $("#jack-out");
        box.innerHTML = `<div class="group" style="margin-top:10px;padding:2px 14px">${rows.map((s) => `<button class="li" data-act="snippet-insert" data-text="${esc(s.text)}" data-kind="${esc(s.kind)}" style="width:100%;text-align:left"><div class="grow"><div class="name">${esc(s.name || s.kind)}</div><div class="sub">${esc(fillBrand(s.text))}</div></div>${ico("plus")}</button>`).join("") || `<div class="note">No snippets yet. Add some in Library.</div>`}</div>`;
        return;
      }
      case "snippet-insert": {
        const text = fillBrand(el.dataset.text);
        if (el.dataset.kind === "Hashtags") { const h = S.sheet.data.hashtags; await saveField("hashtags", h ? `${h} ${text}` : text); }
        else { const c = S.sheet.data.caption; await saveField("caption", c ? `${c}\n\n${text}` : text); }
        toast("Inserted"); return S.sheetRender();
      }
      // ---- settings
      case "save-goals": { const g = {}; S.meta.platforms.forEach(([k]) => { g[k] = Number($(`#goal-${k}`).value) || 0; }); S.settings = await write("/api/settings", { post_goals: g }); toast("Goals saved"); S.meta = await api("/api/meta"); return; }
      case "save-brand": S.settings = await write("/api/settings", { brand: { phone: $("#br-phone").value, website: $("#br-website").value, area: $("#br-area").value, notes: $("#br-notes").value } }); S.meta = await api("/api/meta"); return toast("Saved");
      case "save-ai": { const p = {}; if (!$("#ai_url").disabled) p.ai_url = $("#ai_url").value; if (!$("#ai_model").disabled) p.ai_model = $("#ai_model").value; S.settings = await write("/api/settings", p); S.meta = await api("/api/meta"); return toast("Saved"); }
      case "test-ai": { $("#ai-res").textContent = "Checking..."; const r = await api("/api/jack/test"); $("#ai-res").innerHTML = r.ok ? (r.has_model ? `<span class="ok">Connected, ${esc(r.model)} is there</span>` : `<span class="bad">Connected, but ${esc(r.model)} isn't pulled</span>`) : `<span class="bad">${esc(r.error)}</span>`; return; }
      case "save-gear": S.settings = await write("/api/settings", { default_gear: $("#gear").value.split("\n") }); return toast("Saved");
      case "rotate-ics": if (!confirm("Make a new link? Calendars using the old one stop updating.")) return; S.settings = await write("/api/settings", { rotate_ics: true }); toast("New link made"); return settingsSheet();
      case "user-add": await write("/api/users", { name: $("#nu-name").value, username: $("#nu-user").value, password: $("#nu-pw").value, role: $("#nu-role").value }); toast("Added"); S.meta = await api("/api/meta"); return settingsSheet();
      case "user-pw": { const pw = prompt("New password for this person (8+ characters)"); if (!pw) return; await write(`/api/users/${arg}`, { password: pw }); return toast("Password changed"); }
      case "user-del": if (!confirm("Remove this person's login?")) return; await write(`/api/users/${arg}`, null, "DELETE"); toast("Removed"); return settingsSheet();
      case "pw": await write("/api/password", { old: $("#pw_old").value, new: $("#pw_new").value }); $("#pw_old").value = $("#pw_new").value = ""; return toast("Password changed");
      case "logout": await api("/api/logout", { body: {} }); return boot();
      case "theme": localStorage.setItem("theme", arg); applyTheme(); $$("[data-act=theme]").forEach((b) => b.classList.toggle("on", b.dataset.arg === arg)); return;
    }
  } catch (err) { toast(err.message); }
}

applyTheme();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
boot();
