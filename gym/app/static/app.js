/* Preston OS gym: Today / JACK / History / Progress / Routines, plus the live workout logger. Vanilla JS, no build step. */
"use strict";

// ------------------------------------------------------------------ icons
const P = {
  grid: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
  dumbbell: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  dots: '<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
  play: '<path d="M7.5 4.5v15l12-7.5z" fill="currentColor"/>',
  flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9a4 4 0 0 1 8 0zM12 9l1.5-2"/>',
  steps: '<path d="M8 3c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5zM6 15h4v2a2 2 0 0 1-4 0zM16 7c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5zM14 19h4v.5a2 2 0 0 1-4 0z"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  watch: '<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
};
const ico = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.grid}</svg>`;

// ------------------------------------------------------------------ helpers
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WDL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const num = (n, d = 0) => n == null || isNaN(n) ? "—" : Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
const g = (n) => n == null || n === "" ? "" : String(Math.round(Number(n) * 100) / 100);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const dayLabel = (s) => {
  const d = parseDay(s), t = parseDay(ymd(new Date()));
  const diff = Math.round((d - t) / 864e5);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 0 && diff < 7) return d.toLocaleDateString("en-US", { weekday: "long" });
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: d.getFullYear() !== t.getFullYear() ? "numeric" : undefined });
};
const rel = (s) => { const l = dayLabel(s); return /^(Today|Tomorrow|Yesterday)$/.test(l) ? l.toLowerCase() : l; };
const mmss = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const hms = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600); return h ? `${h}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : mmss(s); };
const repRange = (lo, hi) => lo == null ? "" : lo === hi || hi == null ? `${lo}` : `${lo}–${hi}`;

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
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}

// ------------------------------------------------------------------ state
const S = { tab: "today", st: null, ex: null, hist: null, prog: null, coach: null, settings: null, wk: null, wkOpen: false, rest: null };
const TABS = [["today", "Today", "dumbbell"], ["jack", "JACK", "spark"], ["history", "History", "clock"], ["progress", "Progress", "chart"], ["routines", "Routines", "list"]];

async function boot() {
  stopTimers();
  let a;
  try { a = await (await fetch("/api/auth", { credentials: "same-origin" })).json(); }
  catch { document.body.innerHTML = `<div class="auth"><div class="card"><h1>Can't reach the gym app</h1><p>Check that the container is running.</p></div></div>`; return; }
  if (a.setup) return authScreen(true);
  if (!a.ok) return authScreen(false);
  S.user = a.user; S.version = a.version;
  shell();
}

function authScreen(setup) {
  document.body.innerHTML = `
  <div class="auth"><div class="card">
    <img class="logo" src="/static/icon-192.png" alt="">
    <h1>${setup ? "Set up Gym" : "Gym"}</h1>
    <p>${setup ? "Pick a password. You'll stay signed in on this phone." : "Sign in to log your workouts."}</p>
    <form id="authf" autocomplete="on">
      <input class="field" name="username" autocomplete="username" value="preston" aria-label="Username">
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
    try { await api(setup ? "/api/setup" : "/api/login", { body: { username: f.username, password: f.password } }); boot(); }
    catch (err) { $("#authmsg").textContent = err.message; }
  };
}

function shell() {
  document.body.innerHTML = `
    <main id="view"></main>
    <div id="float"></div>
    <nav class="tabs" id="tabs">${TABS.map(([id, label, ic]) => `<a href="#${id}" data-tab="${id}">${ico(ic)}<span>${label}</span></a>`).join("")}</nav>
    <div class="scrim" id="scrim"></div><div class="sheet" id="sheet"></div>
    <div class="toast" id="toast"></div>`;
  $("#scrim").onclick = closeSheet;
  document.body.addEventListener("click", onClick);
  document.body.addEventListener("input", onInput);
  document.body.addEventListener("change", onChange);
  window.onhashchange = route;
  restoreRest();
  loadState().then(async () => {
    const cur = await api("/api/workouts/current").catch(() => ({}));
    if (cur.workout) { S.wk = cur.workout; mergeLocal(); } else S.wkOpen = false;
    route();
  });
  route();
  startTimers();
}

function route() {
  const h = (location.hash || "#today").slice(1);
  const [t, arg] = h.split("/");
  if (t === "start" && arg) { history.replaceState(null, "", "#today"); return startWorkout({ routine_id: Number(arg) }); }
  if (t === "plan" && arg) { history.replaceState(null, "", "#jack"); return startWorkout({ plan_ref: decodeURIComponent(arg) }); }
  if (t === "workout") { history.replaceState(null, "", "#today"); S.wkOpen = true; }
  S.tab = TABS.some((x) => x[0] === t) ? t : "today";
  $$("nav.tabs a").forEach((a) => a.classList.toggle("active", a.dataset.tab === S.tab));
  if (S.tab === "history" && !S.hist) loadHist();
  if (S.tab === "progress") { loadProg(); if (!S.ex) loadEx(); }
  if (S.tab === "routines" && !S.ex) loadEx();
  if (S.tab === "jack") loadCoach();
  render();
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------------ data
async function loadState() { try { S.st = await api("/api/state"); } catch (e) { S.st = S.st || { error: e.message }; } render(); }
async function loadEx() { try { S.ex = await api("/api/exercises"); } catch (e) { toast(e.message); } render(); }
async function loadHist() { try { S.hist = await api("/api/workouts?limit=40"); } catch (e) { S.hist = { error: e.message }; } render(); }
async function loadProg() { try { S.prog = await api("/api/progress"); } catch (e) { S.prog = { error: e.message }; } render(); }
async function loadCoach() {
  try { S.coach = await api("/api/coach"); } catch (e) { S.coach = { error: e.message }; }
  if (!S.profileDraft && S.coach.profile) S.profileDraft = { ...S.coach.profile };
  render();
}

let timers = [];
function startTimers() {
  stopTimers();
  timers.push(setInterval(tick, 1000));
  timers.push(setInterval(() => { if (document.visibilityState === "visible" && !S.wkOpen && !S.sheetOpen && S.tab === "today") loadState(); }, 120e3));
  timers.push(setInterval(() => { if (S.coach?.plan?.status === "building" && document.visibilityState === "visible") loadCoach().then(() => { if (S.coach?.plan?.status !== "building") loadState(); }); }, 3000));
  document.onvisibilitychange = () => { if (document.visibilityState === "visible" && !S.wkOpen) loadState(); };
}
function stopTimers() { timers.forEach(clearInterval); timers = []; }

// ------------------------------------------------------------------ render
function render() {
  const v = $("#view"); if (!v) return;
  if (S.sheetOpen && S.sheetRender) S.sheetRender();
  const showWk = S.wk && S.wkOpen;
  $("#tabs").style.display = showWk ? "none" : "";
  v.style.paddingBottom = S.wk && !showWk ? "calc(env(safe-area-inset-bottom) + 160px)" : "";
  const keepY = window.scrollY;
  v.innerHTML = showWk ? viewWorkout() : ({ today: viewToday, jack: viewJack, history: viewHistory, progress: viewProgress, routines: viewRoutines }[S.tab])();
  renderFloat();
  window.scrollTo(0, keepY);
}

function renderFloat() {
  const f = $("#float"); if (!f) return;
  let h = "";
  if (S.wk && !S.wkOpen) h += `<button class="resume" data-act="wk-open">${ico("play")}<span class="grow">${esc(S.wk.name)}</span><span class="num" id="resume-t">${hms(Date.now() / 1000 - S.wk.started)}</span>${ico("chev")}</button>`;
  if (S.rest && S.wk && S.wkOpen) h += restBar();
  f.innerHTML = h;
}

function tick() {
  if (S.wk) {
    const t = hms(Date.now() / 1000 - S.wk.started);
    const a = $("#wk-t"); if (a) a.textContent = t;
    const b = $("#resume-t"); if (b) b.textContent = t;
  }
  if (S.rest) {
    const left = S.rest.end - Date.now() / 1000;
    const el = $("#rest-t");
    if (left <= 0 && !S.rest.done) {
      S.rest.done = true;
      try { navigator.vibrate?.([200, 100, 200]); } catch {}
      beep();
      renderFloat();
    } else if (el) {
      el.textContent = mmss(left);
      const fill = $("#rest-fill"); if (fill) fill.style.width = `${Math.max(0, Math.min(100, (left / S.rest.total) * 100))}%`;
    }
    if (left < -20) { S.rest = null; localStorage.removeItem("rest"); renderFloat(); }
  }
}

let actx;
function beep() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach((t) => {
      const o = actx.createOscillator(), gn = actx.createGain();
      o.frequency.value = 880; gn.gain.value = 0.15; o.connect(gn); gn.connect(actx.destination);
      o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.15);
    });
  } catch {}
}

// ------------------------------------------------------------------ Today
function viewToday() {
  const s = S.st;
  const head = `<div class="page-head"><div><h1>Gym</h1><div class="sub">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div></div>
    <button class="iconbtn" style="width:38px;height:38px" data-act="settings" aria-label="Settings">${ico("sliders")}</button></div>`;
  if (!s) return head + `<div class="grid"><section class="tile w2"><div class="skeleton"></div><div class="skeleton" style="width:60%"></div></section></div>`;
  if (s.error) return head + `<div class="grid"><section class="tile w2"><div class="err">${esc(s.error)}</div></section></div>`;
  return head + `<div class="grid">${heroTile()}${weekTile()}${activityTile()}${prTile()}${quickStartTile()}</div>`;
}

function heroTile() {
  const s = S.st;
  if (S.wk) {
    const done = S.wk.exercises.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0);
    return `<section class="tile hero w2 w2d"><div class="tile-head">${ico("play")} In progress</div>
      <h2>${esc(S.wk.name)}</h2><div class="sub">${plural(done, "set")} done · started ${new Date(S.wk.started * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div>
      <div class="row2" style="margin-top:14px"><button class="btn" data-act="wk-open">${ico("play")} Resume</button></div></section>`;
  }
  const done = s.done_today || [];
  const pt = s.plan_today;
  if (pt && !pt.done) {
    return `<section class="tile hero w2 w2d"><div class="tile-head">${ico("spark")} JACK's plan for today</div>
      <h2>${esc(pt.name)}</h2>${pt.focus ? `<div class="sub">${esc(pt.focus)}</div>` : ""}
      <div class="exlist">${pt.exercises.map(esc).join(" · ")}</div>
      <div class="row2"><button class="btn" data-act="start-plan" data-arg="${esc(pt.ref)}">${ico("play")} Start ${esc(pt.name)}</button>
      <a class="btn ghost" href="#jack">Week</a></div></section>`;
  }
  if (done.length) {
    const w = done[done.length - 1];
    return `<section class="tile hero w2 w2d"><div class="tile-head">${ico("check")} Done today</div>
      <h2>${esc(w.name)}</h2><div class="sub">${[w.minutes ? `${w.minutes} min` : "", w.sets ? plural(w.sets, "set") : "", w.volume ? `${num(w.volume)} lb moved` : "", w.kcal ? `${num(w.kcal)} cal` : ""].filter(Boolean).join(" · ")}</div>
      ${w.prs ? `<div style="margin-top:10px"><span class="pr">${ico("trophy")} ${plural(w.prs, "PR")}</span></div>` : ""}
      ${s.plan?.next ? `<div class="exlist" style="margin-bottom:0">Next: ${esc(s.plan.next.name)}, ${dayLabel(s.plan.next.date)}</div>` : ""}</section>`;
  }
  const n = s.next;
  if (s.plan?.next) {
    const d = s.plan.next;
    return `<section class="tile hero w2 w2d"><div class="tile-head">${ico("spark")} Rest day</div>
      <h2>Next: ${esc(d.name)}</h2><div class="sub">${dayLabel(d.date)}${d.focus ? ` · ${esc(d.focus)}` : ""}</div>
      <div class="row2" style="margin-top:14px"><button class="btn ghost" data-act="start-plan" data-arg="${esc(d.ref)}">Do it today instead</button></div></section>`;
  }
  if (n) {
    return `<section class="tile hero w2 w2d"><div class="tile-head">${ico("dumbbell")} Up next</div>
      <h2>${esc(n.name)}</h2><div class="sub">${n.last ? `Last done ${rel(n.last)}` : "Not done yet"}</div>
      <div class="exlist">${n.exercises.map(esc).join(" · ")}</div>
      <div class="row2"><button class="btn" data-act="start-routine" data-arg="${n.id}">${ico("play")} Start ${esc(n.name)}</button></div></section>`;
  }
  return `<section class="tile hero w2 w2d"><div class="tile-head">${ico("spark")} Let's get you set up</div>
    <h2>No plan yet</h2><div class="sub">Have JACK build your week, grab a starter split, or just start lifting.</div>
    <div class="row2" style="margin-top:14px"><a class="btn" href="#jack">${ico("spark")} Ask JACK</a><a class="btn ghost" href="#routines">Starter splits</a></div></section>`;
}

function weekTile() {
  const s = S.st, w = s.week;
  const t = new Date(); const ti = (t.getDay() + 6) % 7;
  const planDays = new Set();
  const pl = S.coach?.plan?.status === "ready" ? S.coach.plan : null;
  const wEnd = ymd(new Date(parseDay(w.start).getTime() + 6 * 864e5));
  if (pl) pl.plan.days.forEach((d) => { if (d.date >= w.start && d.date <= wEnd && !d.workout_id) planDays.add(d.weekday); });
  return `<section class="tile w2 w2d"><div class="tile-head">${ico("flame")} This week<span class="spacer"></span>
      <span class="${w.count >= w.goal ? "ok" : ""}" style="font-weight:700">${w.count} / ${w.goal}</span></div>
    <div class="weekdots">${w.days.map((on, i) => `<div><i class="${on ? "on" : planDays.has(i) ? "plan" : ""} ${i === ti ? "today" : ""}">${on ? ico("check") : ""}</i>${WD[i]}</div>`).join("")}</div>
    <div class="muted" style="font-size:13px;margin-top:12px">${s.streak_weeks ? `${plural(s.streak_weeks, "week")} in a row hitting your goal` : w.count >= w.goal ? "Goal hit. Anything else is a bonus." : `${plural(w.goal - w.count, "workout")} to go`}${w.volume ? ` · ${num(w.volume)} lb this week` : ""}</div>
  </section>`;
}

function activityTile() {
  const s = S.st, a = s.activity, wt = s.latest_weight;
  if (!a && !wt) return `<section class="tile w2 w2d"><div class="tile-head">${ico("scale")} Body weight</div>
    <div class="row2"><input class="field grow" id="wt-in" inputmode="decimal" placeholder="Weight in lb"><button class="btn sm" data-act="log-weight">Log</button></div>
    <div class="note" style="padding-bottom:0">Steps and Watch workouts can come in from Apple Health too. Settings → Apple Health.</div></section>`;
  const goal = s.settings.steps_goal || 8000, steps = a?.steps || 0, pct = Math.min(1, steps / goal);
  const C = 2 * Math.PI * 36;
  return `<section class="tile w2 w2d"><div class="tile-head">${ico("steps")} Activity<span class="spacer"></span><button class="linkish" data-act="weight-sheet" style="font-weight:600">Log weight</button></div>
    <div class="row2" style="gap:16px;flex-wrap:nowrap">
      <svg class="ring" viewBox="0 0 84 84"><circle class="bg" cx="42" cy="42" r="36"/><circle class="fg" cx="42" cy="42" r="36" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/>
        <text x="42" y="47" text-anchor="middle" fill="currentColor" style="font-size:15px;font-weight:700">${Math.round(pct * 100)}%</text></svg>
      <div class="stat3 grow">
        <div><b class="num">${a?.steps != null ? num(a.steps) : "—"}</b><small>steps</small></div>
        <div><b class="num">${a?.active_kcal != null ? num(a.active_kcal) : "—"}</b><small>cal</small></div>
        <div><b class="num">${wt ? g(wt.weight) : "—"}</b><small>${wt ? (wt.day === ymd(new Date()) ? "lb today" : `lb · ${rel(wt.day)}`) : "lb"}</small></div>
      </div></div></section>`;
}

function prTile() {
  const prs = S.st.prs || [];
  if (!prs.length) return "";
  return `<section class="tile w2 w2d"><div class="tile-head">${ico("trophy")} Recent PRs</div><div class="list">${prs.map(prLine).join("")}</div></section>`;
}
const prText = (p) => p.type === "weight" ? `${g(p.value)} lb` : p.type === "e1rm" ? `${g(p.value)} lb est. 1RM` : p.type === "reps" ? `${p.value} reps` : p.type === "seconds" ? `${p.value} sec` : `${g(p.value)} mi`;
const prLine = (p) => `<div class="li"><span class="pr">${ico("trophy")}</span><div class="grow"><div class="name">${esc(p.name)}</div><div class="sub">${p.day ? dayLabel(p.day) + " · " : ""}was ${p.type === "weight" || p.type === "e1rm" ? g(p.was) + " lb" : g(p.was)}</div></div><div class="amt">${prText(p)}</div></div>`;

function quickStartTile() {
  const rs = S.st.routines || [];
  return `<section class="tile w2 w4d"><div class="tile-head">${ico("dumbbell")} Start something else</div>
    <div class="chips">${rs.map((r) => `<button class="chip tap" data-act="start-routine" data-arg="${r.id}">${esc(r.name)}</button>`).join("")}
    <button class="chip tap" data-act="start-empty">${ico("plus")} Empty workout</button></div></section>`;
}

// ------------------------------------------------------------------ live workout
function suggest(e, i) {
  // What to pre-fill a set with: same set from last time, nudged up when you hit the top of the range on every set.
  const prev = e.prev?.sets?.filter((s) => !s.warmup) || [];
  const p = prev[i] || prev[prev.length - 1];
  if (!p) return {};
  const out = { weight: p.weight, reps: p.reps, seconds: p.seconds, distance: p.distance };
  const hi = e.target?.hi;
  if (e.kind === "weight" && hi && prev.length && prev.every((s) => (s.reps || 0) >= hi) && e.step) {
    out.weight = (p.weight || 0) + e.step; out.reps = e.target.lo || p.reps; out.up = true;
  }
  return out;
}
const prevText = (e, i) => {
  const prev = e.prev?.sets?.filter((s) => !s.warmup) || [];
  const p = prev[i]; if (!p) return "—";
  if (e.kind === "cardio") return [p.seconds ? `${Math.round(p.seconds / 60)}m` : "", p.distance ? `${g(p.distance)}mi` : ""].filter(Boolean).join(" ") || "—";
  if (e.kind === "time") return `${p.seconds || 0}s`;
  if (e.kind === "bodyweight") return p.weight ? `+${g(p.weight)}×${p.reps}` : `${p.reps || 0}`;
  return `${g(p.weight)}×${p.reps}`;
};

function viewWorkout() {
  const w = S.wk;
  const edit = !!w.ended;
  return `<div class="wk-head">
      <button class="iconbtn" style="width:36px;height:36px" data-act="wk-min" aria-label="Minimize">${ico(edit ? "x" : "down")}</button>
      <button class="grow" data-act="wk-rename"><div class="title">${esc(w.name)}</div><div class="timer num">${edit ? dayLabel(w.day) : `<span id="wk-t">${hms(Date.now() / 1000 - w.started)}</span>`}</div></button>
      <button class="btn sm" data-act="${edit ? "wk-save-edit" : "wk-finish"}">${edit ? "Save" : "Finish"}</button>
    </div>
    ${w.exercises.map((e, ei) => exCard(e, ei)).join("")}
    <div class="stack" style="padding-top:0">
      <button class="btn ghost block" data-act="wk-add-ex">${ico("plus")} Add exercise</button>
      <textarea class="field" id="wk-notes" placeholder="Notes for this workout">${esc(w.notes || "")}</textarea>
      ${edit ? `<button class="btn danger block" data-act="wk-delete">${ico("trash")} Delete workout</button>` : `<button class="btn danger block" data-act="wk-discard">${ico("trash")} Discard workout</button>`}
    </div>
    <div style="height:${S.rest ? 90 : 20}px"></div>`;
}

function exCard(e, ei) {
  const k = e.kind;
  const cols = k === "cardio" ? ["Min", "Miles"] : k === "time" ? ["Sec"] : k === "bodyweight" ? ["+lb", "Reps"] : ["lb", "Reps"];
  const t = e.target;
  const tgt = t ? `${t.sets} × ${repRange(t.lo, t.hi)}${k === "time" ? " sec" : k === "cardio" ? " min" : ""}` : "";
  const rows = e.sets.map((s, si) => {
    const sg = suggest(e, si);
    const field = (f, ph, mode = "decimal") => `<td><input inputmode="${mode}" data-wk="${ei}.${si}.${f}" value="${esc(g(s[f]))}" placeholder="${esc(g(ph))}"></td>`;
    let cells;
    if (k === "cardio") cells = field("minutes", sg.seconds ? sg.seconds / 60 : "") + field("distance", sg.distance);
    else if (k === "time") cells = field("seconds", sg.seconds, "numeric");
    else cells = field("weight", sg.weight) + field("reps", sg.reps, "numeric");
    return `<tr class="${s.done ? "done" : ""}">
      <td><button class="setno ${s.warmup ? "w" : ""}" data-act="set-warm" data-arg="${ei}.${si}">${s.warmup ? "W" : si + 1 - e.sets.slice(0, si).filter((x) => x.warmup).length}</button></td>
      <td class="prev">${prevText(e, si)}${sg.up && !s.done ? `<span class="up">↑ ${g(e.step)} lb</span>` : ""}</td>
      ${cells}
      <td><button class="ck" data-act="set-done" data-arg="${ei}.${si}" aria-label="Done">${ico("check")}</button></td></tr>`;
  }).join("");
  return `<section class="excard">
    <div class="exhead"><button class="grow" data-act="ex-info" data-arg="${e.exercise_id}">
      <div class="exname">${esc(e.name)}</div>
      <div class="extarget">${[tgt, e.rest ? `rest ${mmss(e.rest)}` : "", e.prev ? `last ${rel(e.prev.day)}` : "first time"].filter(Boolean).join(" · ")}</div>
      ${t?.note ? `<div class="exnote">${esc(t.note)}</div>` : ""}</button>
      <button class="iconbtn" data-act="ex-menu" data-arg="${ei}" aria-label="Exercise options">${ico("dots")}</button></div>
    <table class="sets"><thead><tr><th>Set</th><th>Previous</th>${cols.map((c) => `<th>${c}</th>`).join("")}<th></th></tr></thead><tbody>${rows}</tbody></table>
    <div class="exfoot"><button data-act="set-add" data-arg="${ei}">${ico("plus")} Add set</button>${e.sets.length > 1 ? `<button data-act="set-del" data-arg="${ei}" style="flex:0 0 80px">${ico("minus")}</button>` : ""}</div>
  </section>`;
}

function restBar() {
  const r = S.rest, left = r.end - Date.now() / 1000;
  return `<div class="restbar ${r.done ? "done" : ""}"><div class="fill" id="rest-fill" style="width:${Math.max(0, (left / r.total) * 100)}%"></div>
    <div class="t"><small>${r.done ? "Rest's over" : "Rest"}</small><span id="rest-t">${r.done ? "Go" : mmss(left)}</span></div>
    <button data-act="rest-adj" data-arg="-15">−15</button><button data-act="rest-adj" data-arg="15">+15</button><button data-act="rest-skip">${r.done ? "OK" : "Skip"}</button></div>`;
}
function startRest(sec) {
  if (!sec) return;
  S.rest = { end: Date.now() / 1000 + sec, total: sec, done: false };
  localStorage.setItem("rest", JSON.stringify(S.rest));
  renderFloat();
}
function restoreRest() { try { const r = JSON.parse(localStorage.getItem("rest") || "null"); if (r && r.end > Date.now() / 1000 - 20) S.rest = r; } catch {} }

// autosave: localStorage right away, server after a short pause
let saveT;
function wkChanged(now = false) {
  if (!S.wk) return;
  localStorage.setItem("wk", JSON.stringify({ id: S.wk.id, at: Date.now(), name: S.wk.name, notes: S.wk.notes, exercises: S.wk.exercises }));
  clearTimeout(saveT);
  saveT = setTimeout(saveWk, now ? 0 : 700);
}
async function saveWk() {
  if (!S.wk) return;
  try { await api(`/api/workouts/${S.wk.id}`, { body: wkPayload() }); localStorage.removeItem("wk"); }
  catch (e) { if (e.message !== "Signed out") toast("Saved on this phone. Will sync when the server's back."); }
}
function wkPayload() {
  return { name: S.wk.name, notes: S.wk.notes, exercises: S.wk.exercises.map((e) => ({ exercise_id: e.exercise_id, rest: e.rest, target: e.target,
    sets: e.sets.map((s) => ({ weight: s.weight, reps: s.reps, seconds: s.seconds, distance: s.distance, warmup: !!s.warmup, done: !!s.done })) })) };
}
function mergeLocal() {
  // a save that never reached the server (no signal in the gym) wins over what the server has
  try {
    const l = JSON.parse(localStorage.getItem("wk") || "null");
    if (l && S.wk && l.id === S.wk.id) {
      const byId = Object.fromEntries(S.wk.exercises.map((e) => [e.exercise_id, e]));
      S.wk.exercises = l.exercises.map((e) => ({ ...(byId[e.exercise_id] || {}), ...e, prev: byId[e.exercise_id]?.prev ?? e.prev }));
      S.wk.name = l.name; S.wk.notes = l.notes;
      saveWk();
    }
  } catch {}
}

async function startWorkout(body) {
  if (S.wk && !S.wk.ended) { S.wkOpen = true; render(); return toast("Finish or discard the workout you're in first"); }
  try {
    S.wk = await api("/api/workouts/start", { body });
    S.wk.exercises.forEach((e) => e.sets.forEach((s) => { s.done = !!s.done; }));
    S.wkOpen = true; window.scrollTo(0, 0); closeSheet(true); render();
  } catch (e) { toast(e.message); }
}

function setPath(arg) { const [ei, si] = arg.split(".").map(Number); return [S.wk.exercises[ei], ei, si]; }

function toggleDone(arg) {
  const [e, , si] = setPath(arg);
  const s = e.sets[si];
  if (!s.done) {
    const sg = suggest(e, si);
    if (e.kind === "cardio") { if (s.seconds == null && sg.seconds) s.seconds = sg.seconds; if (s.distance == null && sg.distance != null) s.distance = sg.distance; }
    else if (e.kind === "time") { if (s.seconds == null) s.seconds = sg.seconds ?? e.target?.lo ?? null; if (s.seconds == null) return toast("Type the seconds first"); }
    else {
      if (s.weight == null && sg.weight != null) s.weight = sg.weight;
      if (s.reps == null) s.reps = sg.reps ?? e.target?.hi ?? null;
      if (s.reps == null) return toast("Type your reps first");
      if (e.kind === "weight" && s.weight == null) return toast("Type the weight first");
    }
    s.done = true;
    if (!s.warmup) startRest(e.rest || S.st?.settings?.default_rest || 90); else startRest(45);
  } else s.done = false;
  wkChanged(true); render();
}

async function finishWorkout() {
  const w = S.wk;
  const done = w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
  const filled = w.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done && (s.weight != null || s.reps != null)).length, 0);
  if (!done) return toast("Check off at least one set first");
  if (filled && !confirm(`${plural(filled, "set")} has numbers but isn't checked off. Finish anyway and drop ${filled > 1 ? "them" : "it"}?`)) return;
  clearTimeout(saveT);
  try {
    const res = await api(`/api/workouts/${w.id}/finish`, { body: wkPayload() });
    localStorage.removeItem("wk"); localStorage.removeItem("rest");
    S.wk = null; S.wkOpen = false; S.rest = null; S.hist = null; S.prog = null;
    render(); loadState(); loadCoach();
    summarySheet(res);
  } catch (e) { toast(e.message); }
}

function summarySheet(w) {
  openSheet(() => sheetHead(w.prs.length ? "New PRs. Nice." : "Workout saved", `${esc(w.name)} · ${w.minutes} min`) + `
    <div class="stat3" style="margin-bottom:14px"><div><b class="num">${w.minutes}</b><small>minutes</small></div>
      <div><b class="num">${w.sets_done}</b><small>sets</small></div><div><b class="num">${num(w.volume)}</b><small>lb moved</small></div></div>
    ${w.prs.length ? `<div class="group"><div class="list" style="padding:8px 0">${w.prs.map(prLine).join("")}</div></div>` : ""}
    <div class="group">${w.exercises.map((e) => `<div class="row"><div class="grow">${esc(e.name)}<small>${e.sets.map((s) => setText(e, s)).join(", ")}</small></div></div>`).join("")}</div>
    <button class="btn block" data-act="close">Done</button>`);
}
const setText = (e, s) => e.kind === "cardio" ? [s.seconds ? `${Math.round(s.seconds / 60)} min` : "", s.distance ? `${g(s.distance)} mi` : ""].filter(Boolean).join(" ")
  : e.kind === "time" ? `${s.seconds}s` : (s.weight ? `${g(s.weight)}×${s.reps}` : `${s.reps} reps`) + (s.warmup ? " (w)" : "");

// ------------------------------------------------------------------ JACK
function viewJack() {
  const c = S.coach;
  const head = `<div class="page-head"><div><h1>JACK</h1><div class="sub">Your week, built from your training</div></div></div>`;
  if (!c) return head + `<div class="grid"><section class="tile w2"><div class="skeleton"></div></section></div>`;
  if (c.error) return head + `<div class="grid"><section class="tile w2"><div class="err">${esc(c.error)}</div></section></div>`;
  if (!c.config.url) return head + `<div class="grid"><section class="tile jack w2 w4d"><div class="tile-head">${ico("spark")} Connect JACK</div>
    <p class="say">I need your Ollama address before I can start telling you what to do. It's the same box JACK runs on.</p>
    <div class="row2" style="margin-top:12px"><button class="btn" data-act="settings" data-arg="jack">Set it up</button></div></section></div>`;
  const p = c.plan;
  let top = "";
  if (p?.status === "building") top = `<section class="tile jack w2 w4d"><div class="row2" style="flex-wrap:nowrap"><div class="spin"></div><div class="grow">
      <div style="font-weight:700">JACK is building your week…</div><div class="muted" style="font-size:13px">Usually under two minutes. You can leave this screen.</div></div></div></section>`;
  else if (p?.status === "error") top = `<section class="tile w2 w4d"><div class="tile-head">${ico("x")} That didn't work</div><div class="err">${esc(p.error)}</div>
      <div class="row2" style="margin-top:10px"><button class="btn sm" data-act="coach-build">Try again</button><button class="btn ghost sm" data-act="coach-dismiss" data-arg="${p.id}">Dismiss</button></div></section>`;
  const ready = p?.status === "ready" ? p : p?.fallback;
  let plan = "";
  if (ready) {
    const pl = ready.plan;
    plan = `<section class="tile jack w2 w4d"><div class="tile-head">${ico("spark")} Week of ${parseDay(ready.week_start).toLocaleDateString("en-US", { month: "short", day: "numeric" })}<span class="spacer"></span>
        <span class="tag">${pl.days.filter((d) => d.workout_id).length}/${pl.days.length} done</span></div>
      <h2 style="margin:0;font-size:22px">${esc(pl.title)}</h2>${pl.note ? `<p class="say">${esc(pl.note)}</p>` : ""}</section>
      ${pl.days.map((d) => planDayTile(d)).join("")}
      <section class="tile w2 w4d"><div class="row2"><button class="btn ghost sm" data-act="coach-routines" data-arg="${ready.id}">${ico("copy")} Save days as routines</button></div></section>`;
  }
  return head + `<div class="grid">${top}${plan}${askTile(!!ready)}${profileTile()}</div>`;
}

function planDayTile(d) {
  const today = d.date === ymd(new Date());
  return `<section class="tile planday w2 w2d ${d.workout_id ? "done" : ""}">
    <div class="row2" style="flex-wrap:nowrap"><div class="datebox"><small>${WD[d.weekday]}</small><b>${parseDay(d.date).getDate()}</b></div>
      <div class="grow"><div style="font-weight:700;font-size:16.5px">${esc(d.name)}</div>${d.focus ? `<div class="muted" style="font-size:13px">${esc(d.focus)}</div>` : ""}</div>
      ${d.workout_id ? `<span class="tag good">Done</span>` : today ? `<span class="tag">Today</span>` : ""}</div>
    <div>${d.exercises.map((e) => `<div class="exrow"><div>${esc(e.name)}${e.note ? `<small>${esc(e.note)}</small>` : ""}</div>
      <div class="num">${e.sets} × ${repRange(e.reps_lo, e.reps_hi)}${e.kind === "time" ? "s" : e.kind === "cardio" ? " min" : ""}</div></div>`).join("")}</div>
    <div class="row2">${d.workout_id ? `<button class="btn ghost sm" data-act="hist-open" data-arg="${d.workout_id}">View workout</button>`
      : `<button class="btn ${today ? "" : "ghost"} sm" data-act="start-plan" data-arg="${esc(d.ref)}">${ico("play")} Start</button>
         <select class="field" style="width:auto;padding:7px 10px;font-size:13.5px" data-act="plan-move" data-arg="${esc(d.ref)}" aria-label="Move to day">
           ${WDL.map((n, i) => `<option value="${i}" ${i === d.weekday ? "selected" : ""}>${n}</option>`).join("")}</select>`}</div>
  </section>`;
}

function askTile(hasPlan) {
  const building = S.coach?.plan?.status === "building";
  return `<section class="tile w2 w4d"><div class="tile-head">${ico("spark")} ${hasPlan ? "Change it up" : "Build my week"}</div>
    <textarea class="field" id="coach-req" placeholder="${hasPlan ? "Swap legs to Saturday, my knee's sore, more arms, I'm traveling Thursday…" : "Anything for this week? Sore spots, busy days, what you want to bring up…"}">${esc(S.coachReq || "")}</textarea>
    <div class="row2" style="margin-top:10px"><button class="btn" data-act="coach-build" ${building ? "disabled" : ""}>${ico("spark")} ${hasPlan ? "Rebuild the week" : "Build my week"}</button>
    <span class="muted" style="font-size:12.5px">For the week of ${S.coach?.week_start ? parseDay(S.coach.week_start).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}</span></div></section>`;
}

const GOALS = ["Build muscle", "Get stronger", "Lose fat, keep muscle", "General fitness", "Athletic / conditioning"];
const EXPS = ["Beginner", "Intermediate", "Advanced"];
const EQUIP = ["Full gym", "Home gym (rack, barbell, dumbbells)", "Dumbbells only", "Bodyweight only"];
const CARDIO = ["None", "1-2 short sessions", "3+ sessions", "Daily walks only"];
function profileTile() {
  const p = S.profileDraft || S.coach?.profile || {};
  const sel = (id, opts) => `<select class="field" data-prof="${id}">${opts.map((o) => `<option ${o === p[id] ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  const open = S.profOpen || !S.coach?.plan;
  return `<section class="tile w2 w4d"><button class="tile-head" style="width:100%;margin:0" data-act="prof-toggle">${ico("sliders")} Your setup<span class="spacer"></span>
      <span class="muted" style="font-weight:500">${esc(p.goal || "")} · ${p.days || 4} days</span>${ico(open ? "up" : "down")}</button>
    ${open ? `<div style="margin-top:10px">
      <label class="lbl">Goal</label>${sel("goal", GOALS)}
      <div class="grid2"><div><label class="lbl">Days per week</label><input class="field" data-prof="days" inputmode="numeric" value="${esc(p.days)}"></div>
        <div><label class="lbl">Minutes per session</label><input class="field" data-prof="minutes" inputmode="numeric" value="${esc(p.minutes)}"></div></div>
      <label class="lbl">Days you like to train</label>
      <div class="wdpick">${WD.map((d, i) => `<button class="${(p.weekdays || []).includes(i) ? "on" : ""}" data-act="prof-wd" data-arg="${i}">${d[0]}${d[1]}</button>`).join("")}</div>
      <div class="grid2"><div><label class="lbl">Experience</label>${sel("experience", EXPS)}</div><div><label class="lbl">Cardio</label>${sel("cardio", CARDIO)}</div></div>
      <label class="lbl">Equipment</label>${sel("equipment", EQUIP)}
      <label class="lbl">Bring up / focus on</label><input class="field" data-prof="focus" value="${esc(p.focus || "")}" placeholder="Arms, upper chest, deadlift…">
      <label class="lbl">Avoid / injuries</label><input class="field" data-prof="avoid" value="${esc(p.avoid || "")}" placeholder="Bad left shoulder, no overhead pressing…">
      <div class="row2" style="margin-top:12px"><button class="btn ghost sm" data-act="prof-save">Save setup</button></div></div>` : ""}
  </section>`;
}

// ------------------------------------------------------------------ History
function viewHistory() {
  const h = S.hist;
  const head = `<div class="page-head"><div><h1>History</h1><div class="sub">${h?.total != null ? plural(h.total, "workout") : ""}</div></div></div>`;
  if (!h) return head + `<div class="grid"><section class="tile w2"><div class="skeleton"></div></section></div>`;
  if (h.error) return head + `<div class="grid"><section class="tile w2"><div class="err">${esc(h.error)}</div></section></div>`;
  if (!h.workouts.length) return head + `<div class="grid"><section class="tile w2"><div class="empty">Nothing logged yet. Your first workout shows up here.</div></section></div>`;
  let out = "", month = "";
  for (const w of h.workouts) {
    const m = parseDay(w.day).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    if (m !== month) { if (month) out += "</div>"; out += `<div class="section-label">${m}</div><div class="grid">`; month = m; }
    out += histCard(w);
  }
  return head + out + "</div>" + (h.workouts.length < h.total ? `<div class="page-actions"><button class="btn ghost sm" data-act="hist-more">Load more</button></div>` : "");
}
function histCard(w) {
  const watch = w.source === "health";
  return `<button class="tile tap w2 w2d" data-act="hist-open" data-arg="${w.id}">
    <div class="row2" style="flex-wrap:nowrap"><div class="datebox"><small>${parseDay(w.day).toLocaleDateString("en-US", { weekday: "short" })}</small><b>${parseDay(w.day).getDate()}</b></div>
      <div class="grow"><div style="font-weight:700;font-size:16px">${esc(w.name)}</div>
      <div class="muted" style="font-size:13px">${[w.minutes ? `${w.minutes} min` : "", w.sets_done ? plural(w.sets_done, "set") : "", w.volume ? `${num(w.volume)} lb` : "", w.kcal ? `${num(w.kcal)} cal` : "", w.distance ? `${g(w.distance)} mi` : ""].filter(Boolean).join(" · ")}</div></div>
      ${w.prs.length ? `<span class="pr">${ico("trophy")} ${w.prs.length}</span>` : watch ? `<span class="tag muted">${ico("watch")} Watch</span>` : ""}</div>
    ${w.summary?.length ? `<div class="list" style="margin-top:8px">${w.summary.slice(0, 6).map((x) => `<div class="li"><div class="grow"><div class="sub" style="color:var(--text)">${x.sets} × ${esc(x.name)}</div></div><div class="sub">${esc(x.best)}</div></div>`).join("")}</div>` : ""}
  </button>`;
}
async function histOpen(id) {
  let w;
  try { w = await api(`/api/workouts/${id}`); } catch (e) { return toast(e.message); }
  openSheet(() => sheetHead(esc(w.name), `${dayLabel(w.day)} · ${new Date(w.started * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}${w.minutes ? ` · ${w.minutes} min` : ""}`) + `
    <div class="stat3" style="margin-bottom:14px"><div><b class="num">${w.sets_done}</b><small>sets</small></div><div><b class="num">${num(w.volume)}</b><small>lb moved</small></div>
      <div><b class="num">${w.kcal ? num(w.kcal) : "—"}</b><small>${w.avg_hr ? `cal · ${num(w.avg_hr)} bpm` : "cal"}</small></div></div>
    ${w.prs.length ? `<div class="group"><div class="list" style="padding:8px 0">${w.prs.map(prLine).join("")}</div></div>` : ""}
    ${w.exercises.length ? `<div class="group">${w.exercises.map((e) => `<div class="row"><div class="grow">${esc(e.name)}<small>${e.sets.map((s) => setText(e, s)).join(", ")}</small></div></div>`).join("")}</div>` : `<div class="note">Logged by your Apple Watch${w.health_type ? ` as ${esc(w.health_type)}` : ""}.</div>`}
    ${w.notes ? `<div class="note">${esc(w.notes)}</div>` : ""}
    <div class="stack">${w.source === "app" ? `<button class="btn ghost block" data-act="hist-edit" data-arg="${w.id}">${ico("edit")} Edit</button>` : ""}
      ${w.routine_id == null && w.source === "app" ? `<button class="btn ghost block" data-act="hist-routine" data-arg="${w.id}">${ico("copy")} Save as routine</button>` : ""}
      <button class="btn danger block" data-act="hist-del" data-arg="${w.id}">${ico("trash")} Delete</button></div>`);
  S.histW = w;
}

// ------------------------------------------------------------------ Progress
function viewProgress() {
  const p = S.prog;
  const head = `<div class="page-head"><div><h1>Progress</h1><div class="sub">${p?.total != null ? `${plural(p.total, "workout")} logged` : ""}</div></div></div>`;
  if (!p) return head + `<div class="grid"><section class="tile w2"><div class="skeleton"></div></section></div>`;
  if (p.error) return head + `<div class="grid"><section class="tile w2"><div class="err">${esc(p.error)}</div></section></div>`;
  const maxW = Math.max(p.week.goal, ...p.weeks.map((w) => w.count), 1);
  const mus = p.muscles_14d || [], maxM = Math.max(1, ...mus.map((m) => m.sets));
  const weights = p.activity.weights || [];
  const exs = (S.ex?.exercises || []).filter((e) => e.times > 0).sort((a, b) => b.times - a.times);
  const q = (S.exq || "").toLowerCase();
  return head + `<div class="grid">
    <section class="tile w2 w2d"><div class="tile-head">${ico("flame")} Workouts per week<span class="spacer"></span><span class="muted">goal ${p.week.goal}</span></div>
      <div class="bars">${p.weeks.map((w) => `<div><i class="${w.count >= p.week.goal ? "hit" : ""}" style="height:${(w.count / maxW) * 100}%"></i><span>${parseDay(w.start).getMonth() + 1}/${parseDay(w.start).getDate()}</span></div>`).join("")}</div>
      <div class="muted" style="font-size:13px;margin-top:10px">${p.streak_weeks ? `${plural(p.streak_weeks, "week")} streak` : "No streak going yet"}</div></section>
    <section class="tile w2 w2d"><div class="tile-head">${ico("scale")} Body weight<span class="spacer"></span><button class="linkish" data-act="weight-sheet" style="font-weight:600">Log</button></div>
      ${weights.length > 1 ? lineChart(weights.map((w) => ({ x: w.day, y: w.weight })), (v) => g(v)) + `<div class="muted" style="font-size:13px">${g(weights[weights.length - 1].weight)} lb now · ${(weights[weights.length - 1].weight - weights[0].weight >= 0 ? "+" : "") + g(weights[weights.length - 1].weight - weights[0].weight)} since ${parseDay(weights[0].day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>`
        : `<div class="empty">${weights.length ? `${g(weights[0].weight)} lb logged. One more and you get a chart.` : "Log your weight a few times and the trend shows here."}</div>`}</section>
    ${mus.length ? `<section class="tile w2 w2d"><div class="tile-head">${ico("chart")} Working sets, last 14 days</div>
      ${mus.map((m) => `<div class="hbar"><span>${esc(m.muscle)}</span><i style="width:${(m.sets / maxM) * 70}%"></i><b class="num">${m.sets}</b></div>`).join("")}</section>` : ""}
    ${p.prs.length ? `<section class="tile w2 w2d"><div class="tile-head">${ico("trophy")} PRs, last 90 days</div><div class="list">${p.prs.slice(0, 8).map(prLine).join("")}</div></section>` : ""}
  </div>
  <div class="section-label">Exercises</div>
  <div class="grid"><section class="tile w2 w4d">
    <input class="field" id="exq" placeholder="Search your lifts" value="${esc(S.exq || "")}" style="margin-bottom:6px">
    <div class="list">${exs.filter((e) => !q || e.name.toLowerCase().includes(q)).map((e) => `<button class="li" style="width:100%;text-align:left" data-act="ex-info" data-arg="${e.id}">
      <div class="grow"><div class="name">${esc(e.name)}</div><div class="sub">${esc(e.muscle)} · ${plural(e.times, "workout")}${e.last ? ` · last ${rel(ymd(new Date(e.last * 1000)))}` : ""}</div></div>${ico("chev")}</button>`).join("") || `<div class="empty">Lifts you log show up here with their charts.</div>`}</div>
  </section></div>`;
}

function lineChart(pts, fmt = (v) => v) {
  if (pts.length < 2) return "";
  const W = 320, H = 150, L = 34, R = 8, T = 10, B = 22;
  const xs = pts.map((p) => parseDay(p.x).getTime()), ys = pts.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys); if (hi === lo) { hi += 1; lo -= 1; }
  const padY = (hi - lo) * 0.12; lo -= padY; hi += padY;
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1;
  const X = (x) => L + ((x - x0) / Math.max(1, x1 - x0)) * (W - L - R), Y = (y) => T + (1 - (y - lo) / (hi - lo)) * (H - T - B);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${X(xs[i]).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ");
  const grid = [0, 0.5, 1].map((f) => { const v = lo + (hi - lo) * f; return `<line class="gl" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 5}" y="${Y(v) + 3}" text-anchor="end">${fmt(Math.round(v))}</text>`; }).join("");
  const lbl = (i) => `<text x="${X(xs[i])}" y="${H - 6}" text-anchor="${i ? "end" : "start"}">${parseDay(pts[i].x).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5b8cff" stop-opacity=".35"/><stop offset="1" stop-color="#5b8cff" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path class="ar" d="${d} L${X(xs[xs.length - 1])},${H - B} L${X(xs[0])},${H - B} Z"/><path class="ln" d="${d}"/>
    ${pts.length <= 40 ? pts.map((p, i) => `<circle class="dt" cx="${X(xs[i])}" cy="${Y(p.y)}" r="2.6"/>`).join("") : ""}${lbl(0)}${lbl(pts.length - 1)}</svg>`;
}

async function exInfo(id) {
  let e;
  try { e = await api(`/api/exercises/${id}`); } catch (err) { return toast(err.message); }
  const ses = e.sessions;
  const key = e.kind === "weight" ? "e1rm" : e.kind === "bodyweight" ? "reps" : e.kind === "time" ? "seconds" : "distance";
  const label = { e1rm: "Estimated 1-rep max (lb)", reps: "Best set (reps)", seconds: "Longest hold (sec)", distance: "Distance (mi)" }[key];
  const pts = ses.filter((s) => s[key]).map((s) => ({ x: s.day, y: s[key] }));
  openSheet(() => sheetHead(esc(e.name), `${esc(e.muscle)} · ${plural(ses.length, "session")}`) + `
    ${pts.length > 1 ? `<div class="group" style="padding:12px 14px"><div class="muted" style="font-size:12.5px;font-weight:600;margin-bottom:4px">${label}</div>${lineChart(pts, (v) => g(v))}</div>` : ""}
    ${e.kind === "weight" && e.bests.weight ? `<div class="stat3" style="margin-bottom:14px"><div><b class="num">${g(e.bests.weight)}</b><small>heaviest lb</small></div>
      <div><b class="num">${g(e.bests.e1rm)}</b><small>est. 1RM</small></div><div><b class="num">${num(e.bests.volume)}</b><small>best set vol</small></div></div>` : ""}
    ${e.rep_bests.length ? `<div class="group"><h3>Best weight for reps</h3>${e.rep_bests.map((r) => `<div class="row"><div class="grow">${r.reps} rep${r.reps > 1 ? "s" : ""}<small>${dayLabel(r.day)}</small></div><b class="num">${g(r.weight)} lb</b></div>`).join("")}</div>` : ""}
    ${ses.length ? `<div class="group"><h3>History</h3>${ses.slice().reverse().slice(0, 15).map((s) => `<div class="row"><div class="grow">${dayLabel(s.day)}<small>${s.sets.map((x) => setText(e, x)).join(", ")}</small></div></div>`).join("")}</div>` : `<div class="empty">You haven't logged this one yet.</div>`}
    ${e.custom ? `<button class="btn danger block" data-act="ex-archive" data-arg="${e.id}">${ico("trash")} Remove from library</button>` : ""}`);
}

// ------------------------------------------------------------------ Routines
function viewRoutines() {
  const rs = S.st?.routines || [];
  const head = `<div class="page-head"><div><h1>Routines</h1><div class="sub">Your saved workouts</div></div>
    <button class="btn sm" data-act="routine-new">${ico("plus")} New</button></div>`;
  const starters = S.st?.starters || {};
  return head + `<div class="grid">
    ${rs.map((r, i) => `<section class="tile w2 w2d">
      <div class="row2" style="flex-wrap:nowrap"><div class="grow"><div style="font-weight:700;font-size:17px">${esc(r.name)}</div>
        <div class="muted" style="font-size:13px">${plural(r.items.length, "exercise")}${r.last ? ` · last ${rel(r.last)}` : ""}</div></div>
        <button class="iconbtn" data-act="routine-move" data-arg="${r.id}" data-d="-1" ${i ? "" : "disabled"} aria-label="Move up">${ico("up")}</button>
        <button class="iconbtn" data-act="routine-edit" data-arg="${r.id}" aria-label="Edit">${ico("edit")}</button></div>
      <div class="exlist">${r.items.map((it) => `${esc(it.name)} <span class="faint">${it.sets}×${repRange(it.reps_lo, it.reps_hi)}</span>`).join(" · ")}</div>
      <button class="btn sm" data-act="start-routine" data-arg="${r.id}">${ico("play")} Start</button></section>`).join("")}
    ${!rs.length ? `<section class="tile w2 w4d"><div class="empty">No routines yet. Grab a starter split, make your own, or let JACK build your week and save it here.</div></section>` : ""}
    <section class="tile w2 w4d"><div class="tile-head">${ico("list")} Starter splits</div>
      <div class="chips">${Object.entries(starters).map(([k, v]) => `<button class="chip tap" data-act="starter" data-arg="${k}">${ico("plus")} ${esc(v.label)}</button>`).join("")}</div></section>
    <button class="tile tap w2 w4d" data-act="ex-library" style="display:flex;align-items:center;gap:12px"><div class="bubble">${ico("dumbbell")}</div>
      <div class="grow"><div style="font-weight:650">Exercise library</div><div class="muted" style="font-size:13px">${S.ex ? `${S.ex.exercises.length} exercises` : ""} · add your own</div></div>${ico("chev")}</button>
  </div>`;
}

function routineEditor(r) {
  S.rt = r ? { id: r.id, name: r.name, notes: r.notes || "", items: r.items.map((i) => ({ ...i })) } : { name: "", notes: "", items: [] };
  openSheet(routineBody, true);
}
function routineBody() {
  const r = S.rt;
  return sheetHead(r.id ? "Edit routine" : "New routine") + `
    <input class="field" id="rt-name" placeholder="Name (Push, Legs, Upper A…)" value="${esc(r.name)}">
    <div class="group" style="margin-top:12px;padding:4px 12px">${r.items.map((it, i) => `<div class="row" style="flex-wrap:wrap">
      <div class="grow" style="font-weight:600">${esc(it.name)}</div>
      <button class="iconbtn" data-act="rt-move" data-arg="${i}" data-d="-1" aria-label="Up">${ico("up")}</button>
      <button class="iconbtn" data-act="rt-del" data-arg="${i}" aria-label="Remove">${ico("trash")}</button>
      <div class="grid2" style="width:100%;grid-template-columns:repeat(4,1fr);gap:6px">
        <label class="lbl" style="margin:0">Sets<input class="field" data-rt="${i}.sets" inputmode="numeric" value="${it.sets}"></label>
        <label class="lbl" style="margin:0">Reps from<input class="field" data-rt="${i}.reps_lo" inputmode="numeric" value="${it.reps_lo}"></label>
        <label class="lbl" style="margin:0">to<input class="field" data-rt="${i}.reps_hi" inputmode="numeric" value="${it.reps_hi}"></label>
        <label class="lbl" style="margin:0">Rest s<input class="field" data-rt="${i}.rest" inputmode="numeric" value="${it.rest}"></label></div></div>`).join("") || `<div class="row muted">No exercises yet</div>`}</div>
    <div class="stack"><button class="btn ghost block" data-act="rt-add">${ico("plus")} Add exercise</button>
      <button class="btn block" data-act="rt-save">Save routine</button>
      ${r.id ? `<button class="btn danger block" data-act="rt-delete">${ico("trash")} Delete routine</button>` : ""}</div>`;
}

// ------------------------------------------------------------------ exercise picker
function picker(onPick, manage = false) {
  S.pick = { onPick, manage, q: "", muscle: "" };
  if (!S.ex) loadEx().then(() => S.sheetOpen && S.sheetRender && S.sheetRender());
  openSheet(pickerBody);
  setTimeout(() => $("#pick-q")?.focus(), 300);
}
function pickerBody() {
  const pk = S.pick, all = S.ex?.exercises || [];
  const q = pk.q.toLowerCase();
  const list = all.filter((e) => (!pk.muscle || e.muscle === pk.muscle) && (!q || e.name.toLowerCase().includes(q)))
    .sort((a, b) => (b.times > 0) - (a.times > 0) || a.name.localeCompare(b.name));
  return sheetHead(pk.manage ? "Exercise library" : "Add exercise") + `
    <div class="search"><input class="field" id="pick-q" placeholder="Search or type a new one" value="${esc(pk.q)}">
      <div class="chips" style="margin-top:8px">${["", ...(S.ex?.muscles || [])].map((m) => `<button class="chip tap ${pk.muscle === m ? "on" : ""}" data-act="pick-muscle" data-arg="${m}">${m || "All"}</button>`).join("")}</div></div>
    <div class="group picklist" id="pick-list">${pickRows(list, pk)}</div>`;
}
function pickRows(list, pk) {
  const exact = list.some((e) => e.name.toLowerCase() === pk.q.trim().toLowerCase());
  return (pk.q.trim() && !exact ? `<button class="row" data-act="pick-new">${ico("plus")}<div class="grow">Create “${esc(pk.q.trim())}”<small>New exercise</small></div></button>` : "")
    + list.slice(0, 120).map((e) => `<button class="row" data-act="${pk.manage ? "ex-info" : "pick"}" data-arg="${e.id}"><div class="grow">${esc(e.name)}<small>${esc(e.muscle)}${e.kind !== "weight" ? ` · ${e.kind}` : ""}${e.times ? ` · ${plural(e.times, "workout")}` : ""}</small></div>${ico(pk.manage ? "chev" : "plus")}</button>`).join("");
}
function newExerciseSheet(name, onPick) {
  openSheet(() => sheetHead("New exercise") + `
    <input class="field" id="nx-name" value="${esc(name)}">
    <label class="lbl">Muscle group</label><select class="field" id="nx-muscle">${(S.ex?.muscles || []).map((m) => `<option>${m}</option>`).join("")}</select>
    <label class="lbl">Tracked by</label><select class="field" id="nx-kind"><option value="weight">Weight × reps</option><option value="bodyweight">Reps (bodyweight, optional added weight)</option><option value="time">Time (holds)</option><option value="cardio">Minutes + distance (cardio)</option></select>
    <div class="stack"><button class="btn block" data-act="nx-save">Add it</button></div>`, true);
  S.nxPick = onPick;
}

// ------------------------------------------------------------------ settings + small sheets
function settingsSheet(focus) {
  S.settings = null;
  api("/api/settings").then((s) => { S.settings = s; S.sheetOpen && S.sheetRender?.(); if (focus) setTimeout(() => $(`#set-${focus}`)?.scrollIntoView({ block: "start" }), 50); }).catch((e) => toast(e.message));
  openSheet(settingsBody);
}
function settingsBody() {
  const s = S.settings;
  if (!s) return sheetHead("Settings") + `<div class="skeleton"></div>`;
  const env = new Set(s.from_env || []);
  return sheetHead("Settings", `Gym v${esc(s.version)}`) + `
  <div class="group" id="set-jack"><h3>JACK (Ollama)</h3>
    <div class="stack"><input class="field" id="ai_url" placeholder="http://10.10.1.129:11434" value="${esc(s.url || "")}" ${env.has("ai_url") ? "disabled" : ""}>
      <input class="field" id="ai_model" placeholder="qwen3:14b" value="${esc(s.model || "")}" ${env.has("ai_model") ? "disabled" : ""}>
      <div class="row2"><button class="btn sm" data-act="save-ai">Save</button><button class="btn ghost sm" data-act="test-ai">Test</button><span class="note" id="ai-test" style="padding:0"></span></div></div></div>
  <div class="group"><h3>Training</h3>
    <div class="row"><div class="grow">Workouts per week goal</div><input class="field" style="width:70px;text-align:center" id="gym_week_goal" inputmode="numeric" value="${s.week_goal}"></div>
    <div class="row"><div class="grow">Daily steps goal</div><input class="field" style="width:90px;text-align:center" id="gym_steps_goal" inputmode="numeric" value="${s.steps_goal}"></div>
    <div class="row"><div class="grow">Default rest (seconds)<small>Routines and JACK's plans set their own</small></div><input class="field" style="width:70px;text-align:center" id="gym_default_rest" inputmode="numeric" value="${s.default_rest}"></div>
    <div class="stack"><button class="btn sm" style="align-self:flex-start" data-act="save-training">Save</button></div></div>
  <div class="group" id="set-health"><h3>Apple Health (optional)</h3>
    <div class="note">Sends steps, active calories, body weight and Apple Watch workouts here once a day. A free iOS Shortcut does it; the steps are in the README.${s.last_ingest ? ` Last update ${new Date(s.last_ingest * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}.` : " Nothing received yet."}</div>
    <div class="row"><div class="grow" style="word-break:break-all">${esc(s.ingest_url)}<small>URL (POST, JSON)</small></div><button class="iconbtn" data-act="copy" data-arg="${esc(s.ingest_url)}">${ico("copy")}</button></div>
    <div class="row"><div class="grow" style="word-break:break-all;font-family:ui-monospace,monospace;font-size:13px">${esc(s.ingest_token)}<small>Header: Authorization: Bearer (this token)</small></div><button class="iconbtn" data-act="copy" data-arg="${esc(s.ingest_token)}">${ico("copy")}</button></div>
    <div class="stack"><button class="btn ghost sm" style="align-self:flex-start" data-act="rotate-ingest">${ico("refresh")} New token</button></div></div>
  <div class="group"><h3>Home dashboard</h3><div class="note">${s.hub_token_set ? "The hub can read your Today tile (HUB_TOKEN is set)." : "Set GYM_TOKEN in the preston-os stack so the hub's Today screen can show your gym tile."}</div></div>
  <div class="group"><h3>Password</h3><div class="stack"><input class="field" type="password" id="pw_old" placeholder="Current password" autocomplete="current-password">
    <input class="field" type="password" id="pw_new" placeholder="New password (8+)" autocomplete="new-password"><button class="btn sm" style="align-self:flex-start" data-act="pw">Change password</button></div></div>
  <div class="stack"><button class="btn danger block" data-act="logout">Sign out</button></div>`;
}

function weightSheet() {
  openSheet(() => sheetHead("Log body weight") + `<div class="row2"><input class="field grow" id="wt-in" inputmode="decimal" placeholder="lb" autofocus>
    <button class="btn" data-act="log-weight">Save</button></div><div class="note">Saved for today. Apple Health weigh-ins land here automatically if you set that up.</div>`, true);
  setTimeout(() => $("#wt-in")?.focus(), 300);
}

function exMenu(ei) {
  const e = S.wk.exercises[ei];
  openSheet(() => sheetHead(esc(e.name)) + `<div class="group">
    <button class="row" style="width:100%" data-act="exm-warm" data-arg="${ei}">${ico("flame")}<div class="grow">Add warm-up set</div></button>
    <button class="row" style="width:100%" data-act="exm-rest" data-arg="${ei}">${ico("clock")}<div class="grow">Rest timer<small>${mmss(e.rest || 90)} between sets</small></div></button>
    <button class="row" style="width:100%" data-act="exm-move" data-arg="${ei}" data-d="-1" ${ei ? "" : "disabled"}>${ico("up")}<div class="grow">Move up</div></button>
    <button class="row" style="width:100%" data-act="exm-move" data-arg="${ei}" data-d="1" ${ei < S.wk.exercises.length - 1 ? "" : "disabled"}>${ico("down")}<div class="grow">Move down</div></button>
    <button class="row" style="width:100%" data-act="exm-swap" data-arg="${ei}">${ico("refresh")}<div class="grow">Swap for another exercise</div></button>
    <button class="row bad" style="width:100%" data-act="exm-del" data-arg="${ei}">${ico("trash")}<div class="grow">Remove</div></button></div>`);
}

// ------------------------------------------------------------------ sheets
function openSheet(renderFn, form = false) {
  S.sheetOpen = true; S.sheetRender = () => { $("#sheet").innerHTML = `<div class="grab"></div>${renderFn()}`; };
  S.sheetRender();
  if (form) S.sheetRender = null;
  $("#scrim").style.display = "block";
  requestAnimationFrame(() => { $("#scrim").classList.add("show"); $("#sheet").classList.add("show"); });
}
function closeSheet(quiet) {
  if (!S.sheetOpen) return;
  S.sheetOpen = false; S.sheetRender = null;
  $("#scrim").classList.remove("show"); $("#sheet").classList.remove("show");
  setTimeout(() => { if (!S.sheetOpen) $("#scrim").style.display = "none"; }, 300);
  if (quiet !== true) render();
}
const sheetHead = (title, sub = "") => `<div class="head"><div><h2>${title}</h2>${sub ? `<div class="muted" style="font-size:13.5px">${sub}</div>` : ""}</div>
  <button class="x" data-act="close">${ico("x")}</button></div>`;

// ------------------------------------------------------------------ events
async function onClick(e) {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const { act, arg } = el.dataset;
  if (el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
  switch (act) {
    case "close": return closeSheet();
    case "settings": return settingsSheet(arg);
    // workouts
    case "start-routine": return startWorkout({ routine_id: Number(arg) });
    case "start-plan": return startWorkout({ plan_ref: arg });
    case "start-empty": return startWorkout({});
    case "wk-open": S.wkOpen = true; window.scrollTo(0, 0); return render();
    case "wk-min":
      if (S.wk?.ended) { S.wk = null; } S.wkOpen = false; return render();
    case "wk-rename": {
      const n = prompt("Workout name", S.wk.name); if (n && n.trim()) { S.wk.name = n.trim(); wkChanged(); render(); } return;
    }
    case "wk-finish": return finishWorkout();
    case "wk-discard":
      if (!confirm("Discard this workout? Nothing from it gets saved.")) return;
      await api(`/api/workouts/${S.wk.id}`, { method: "DELETE" }).catch(() => {});
      localStorage.removeItem("wk"); localStorage.removeItem("rest"); S.wk = null; S.wkOpen = false; S.rest = null; render(); return loadState();
    case "wk-save-edit":
      clearTimeout(saveT);
      try { await api(`/api/workouts/${S.wk.id}`, { body: wkPayload() }); localStorage.removeItem("wk"); toast("Saved"); } catch (err) { return toast(err.message); }
      S.wk = null; S.wkOpen = false; S.hist = null; S.prog = null; loadHist(); return loadState();
    case "wk-delete":
      if (!confirm("Delete this workout for good?")) return;
      await api(`/api/workouts/${S.wk.id}`, { method: "DELETE" }); S.wk = null; S.wkOpen = false; S.hist = null; loadHist(); return loadState();
    case "wk-add-ex": return picker((x) => { S.wk.exercises.push(newWkEx(x)); wkChanged(true); closeSheet(); });
    case "set-done": return toggleDone(arg);
    case "set-warm": { const [ex, , si] = setPath(arg); ex.sets[si].warmup = !ex.sets[si].warmup; wkChanged(); return render(); }
    case "set-add": { const ex = S.wk.exercises[Number(arg)]; ex.sets.push({}); wkChanged(); return render(); }
    case "set-del": { const ex = S.wk.exercises[Number(arg)]; const i = ex.sets.map((s) => s.done).lastIndexOf(false); ex.sets.splice(i >= 0 ? i : ex.sets.length - 1, 1); wkChanged(); return render(); }
    case "rest-adj": if (S.rest) { S.rest.end += Number(arg); S.rest.total = Math.max(S.rest.total, S.rest.end - Date.now() / 1000); S.rest.done = false; localStorage.setItem("rest", JSON.stringify(S.rest)); } return renderFloat();
    case "rest-skip": S.rest = null; localStorage.removeItem("rest"); return renderFloat();
    case "ex-menu": return exMenu(Number(arg));
    case "exm-warm": { const ex = S.wk.exercises[Number(arg)]; ex.sets.unshift({ warmup: true }); wkChanged(); return closeSheet(); }
    case "exm-rest": {
      const ex = S.wk.exercises[Number(arg)]; const v = prompt("Rest between sets (seconds)", ex.rest || 90);
      if (v && !isNaN(v)) { ex.rest = Number(v); wkChanged(); } return closeSheet();
    }
    case "exm-move": { const i = Number(arg), j = i + Number(el.dataset.d), xs = S.wk.exercises; if (j < 0 || j >= xs.length) return; [xs[i], xs[j]] = [xs[j], xs[i]]; wkChanged(); return closeSheet(); }
    case "exm-del": if (confirm("Remove this exercise and its sets?")) { S.wk.exercises.splice(Number(arg), 1); wkChanged(true); } return closeSheet();
    case "exm-swap": {
      const i = Number(arg);
      return picker((x) => { const old = S.wk.exercises[i]; S.wk.exercises[i] = { ...newWkEx(x), target: old.target, rest: old.rest, sets: old.sets.map(() => ({})) }; wkChanged(true); closeSheet(); });
    }
    case "ex-info": return exInfo(Number(arg));
    case "ex-archive": if (confirm("Remove this exercise from your library? Past workouts keep it.")) { await api(`/api/exercises/${arg}`, { method: "DELETE" }); await loadEx(); closeSheet(); } return;
    case "ex-library": return picker(null, true);
    case "pick": { const x = S.ex.exercises.find((y) => y.id === Number(arg)); return S.pick.onPick?.(x); }
    case "pick-muscle": S.pick.muscle = arg; return S.sheetRender?.();
    case "pick-new": return newExerciseSheet(S.pick.q.trim(), S.pick.onPick);
    case "nx-save": {
      try {
        const b = { name: $("#nx-name").value, muscle: $("#nx-muscle").value, kind: $("#nx-kind").value };
        const { id } = await api("/api/exercises", { body: b }); await loadEx();
        const x = S.ex.exercises.find((y) => y.id === id);
        if (S.nxPick) S.nxPick(x); else { toast("Added"); closeSheet(); }
      } catch (err) { toast(err.message); }
      return;
    }
    // weight
    case "weight-sheet": return weightSheet();
    case "log-weight": {
      try { await api("/api/weight", { body: { weight: $("#wt-in").value } }); toast("Weight saved"); closeSheet(); S.prog = null; loadState(); if (S.tab === "progress") loadProg(); }
      catch (err) { toast(err.message); }
      return;
    }
    // history
    case "hist-open": return histOpen(Number(arg));
    case "hist-more": { const more = await api(`/api/workouts?limit=40&offset=${S.hist.workouts.length}`); S.hist.workouts.push(...more.workouts); return render(); }
    case "hist-edit": {
      if (S.wk && !S.wk.ended) return toast("Finish the workout in progress first");
      S.wk = await api(`/api/workouts/${arg}`); S.wkOpen = true; closeSheet(true); window.scrollTo(0, 0); return render();
    }
    case "hist-del": if (confirm("Delete this workout for good?")) { await api(`/api/workouts/${arg}`, { method: "DELETE" }); closeSheet(); S.hist = null; S.prog = null; loadHist(); loadState(); } return;
    case "hist-routine": {
      const w = S.histW;
      await api("/api/routines", { body: { name: w.name, items: w.exercises.map((e) => { const reps = e.sets.filter((s) => !s.warmup).map((s) => s.reps || s.seconds || 8);
        return { exercise_id: e.exercise_id, sets: e.sets.filter((s) => !s.warmup).length || 3, reps_lo: Math.min(...reps), reps_hi: Math.max(...reps), rest: e.rest || 90 }; }) } });
      toast("Saved as a routine"); closeSheet(); return loadState();
    }
    // routines
    case "routine-new": if (!S.ex) await loadEx(); return routineEditor(null);
    case "routine-edit": if (!S.ex) await loadEx(); return routineEditor(S.st.routines.find((r) => r.id === Number(arg)));
    case "routine-move": await api(`/api/routines/${arg}/move`, { body: { d: Number(el.dataset.d) } }); return loadState();
    case "starter": { try { const r = await api(`/api/starters/${arg}`, { body: {} }); toast(`Added ${plural(r.added, "routine")}`); loadState(); } catch (err) { toast(err.message); } return; }
    case "rt-add": readRt(); return picker((x) => { S.rt.items.push({ exercise_id: x.id, name: x.name, sets: 3, reps_lo: x.kind === "time" ? 30 : 8, reps_hi: x.kind === "time" ? 60 : 12, rest: 90 }); openSheet(routineBody, true); });
    case "rt-del": readRt(); S.rt.items.splice(Number(arg), 1); return openSheet(routineBody, true);
    case "rt-move": { readRt(); const i = Number(arg), j = i - 1; if (j < 0) return; [S.rt.items[i], S.rt.items[j]] = [S.rt.items[j], S.rt.items[i]]; return openSheet(routineBody, true); }
    case "rt-save": {
      readRt();
      try { await api(S.rt.id ? `/api/routines/${S.rt.id}` : "/api/routines", { body: S.rt }); toast("Routine saved"); closeSheet(); loadState(); } catch (err) { toast(err.message); }
      return;
    }
    case "rt-delete": if (confirm("Delete this routine? Past workouts stay.")) { await api(`/api/routines/${S.rt.id}`, { method: "DELETE" }); closeSheet(); loadState(); } return;
    // JACK
    case "coach-build": {
      S.coachReq = $("#coach-req")?.value || "";
      try { await api("/api/coach/build", { body: { request: S.coachReq, profile: S.profileDraft } }); S.coachReq = ""; S.profOpen = false; await loadCoach(); window.scrollTo(0, 0); }
      catch (err) { toast(err.message); }
      return;
    }
    case "coach-dismiss": await api(`/api/coach/plans/${arg}`, { method: "DELETE" }); return loadCoach();
    case "coach-routines": { const r = await api(`/api/coach/plans/${arg}/routines`, { body: {} }); toast(`Saved ${plural(r.added, "routine")}`); return loadState(); }
    case "prof-toggle": S.profOpen = !(S.profOpen || !S.coach?.plan); return render();
    case "prof-wd": {
      const p = S.profileDraft; const i = Number(arg); const s = new Set(p.weekdays || []); s.has(i) ? s.delete(i) : s.add(i);
      p.weekdays = [...s].sort(); if (p.weekdays.length) p.days = p.weekdays.length; return render();
    }
    case "prof-save": try { S.coach.profile = await api("/api/coach/profile", { body: S.profileDraft }); S.profileDraft = { ...S.coach.profile }; toast("Saved"); render(); } catch (err) { toast(err.message); } return;
    // settings
    case "save-ai": try { S.settings = await api("/api/settings", { body: { ai_url: $("#ai_url").value, ai_model: $("#ai_model").value } }); toast("Saved"); S.sheetRender?.(); loadCoach(); } catch (err) { toast(err.message); } return;
    case "test-ai": {
      if (!$("#ai_url").disabled) await api("/api/settings", { body: { ai_url: $("#ai_url").value, ai_model: $("#ai_model").value } }).catch(() => {});
      const out = $("#ai-test"); out.textContent = "Checking…";
      const r = await api("/api/coach/test").catch((err) => ({ ok: false, error: err.message }));
      out.innerHTML = r.ok ? (r.has_model ? `<span class="ok">Connected. ${esc(r.model)} is there.</span>` : `<span class="bad">Connected, but ${esc(r.model)} isn't pulled. Have: ${esc(r.models.slice(0, 5).join(", "))}</span>`) : `<span class="bad">${esc(r.error)}</span>`;
      loadCoach(); return;
    }
    case "save-training": try { S.settings = await api("/api/settings", { body: { gym_week_goal: $("#gym_week_goal").value, gym_steps_goal: $("#gym_steps_goal").value, gym_default_rest: $("#gym_default_rest").value } }); toast("Saved"); loadState(); } catch (err) { toast(err.message); } return;
    case "rotate-ingest": if (confirm("Make a new token? You'll need to paste it into the Shortcut again.")) { S.settings = await api("/api/settings", { body: { rotate_ingest: true } }); S.sheetRender?.(); } return;
    case "copy": try { await navigator.clipboard.writeText(arg); toast("Copied"); } catch { prompt("Copy this", arg); } return;
    case "pw": try { await api("/api/password", { body: { old: $("#pw_old").value, new: $("#pw_new").value } }); toast("Password changed"); } catch (err) { toast(err.message); } return;
    case "logout": await api("/api/logout", { body: {} }).catch(() => {}); closeSheet(true); return boot();
  }
}

function newWkEx(x) {
  return { exercise_id: x.id, name: x.name, muscle: x.muscle, kind: x.kind, step: x.step, rest: S.st?.settings?.default_rest || 90, target: null, prev: null, sets: [{}, {}, {}],
    _loadPrev: api(`/api/exercises/${x.id}`).then((d) => {
      const last = d.sessions[d.sessions.length - 1];
      const ex = S.wk?.exercises.find((e) => e.exercise_id === x.id && !e.prev);
      if (last && ex) { ex.prev = { day: last.day, sets: last.sets }; render(); }
    }).catch(() => {}) };
}

function readRt() {
  if (!S.rt) return;
  const n = $("#rt-name"); if (n) S.rt.name = n.value;
  $$("[data-rt]").forEach((inp) => { const [i, k] = inp.dataset.rt.split("."); if (S.rt.items[i]) S.rt.items[i][k] = Number(inp.value) || 0; });
}

function onInput(e) {
  const el = e.target;
  if (el.dataset.wk && S.wk) {
    const [ei, si, f] = el.dataset.wk.split(".");
    const s = S.wk.exercises[Number(ei)].sets[Number(si)];
    const v = el.value.trim() === "" ? null : Number(el.value.replace(",", "."));
    if (v != null && isNaN(v)) return;
    if (f === "minutes") s.seconds = v == null ? null : Math.round(v * 60); else s[f] = v;
    return wkChanged();
  }
  if (el.id === "wk-notes" && S.wk) { S.wk.notes = el.value; return wkChanged(); }
  if (el.id === "pick-q" && S.pick) {
    S.pick.q = el.value;
    const q = el.value.toLowerCase();
    const list = (S.ex?.exercises || []).filter((x) => (!S.pick.muscle || x.muscle === S.pick.muscle) && (!q || x.name.toLowerCase().includes(q)))
      .sort((a, b) => (b.times > 0) - (a.times > 0) || a.name.localeCompare(b.name));
    $("#pick-list").innerHTML = pickRows(list, S.pick); return;
  }
  if (el.id === "exq") { S.exq = el.value; const pos = el.selectionStart; render(); const n = $("#exq"); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (el.id === "coach-req") { S.coachReq = el.value; return; }
  if (el.dataset.prof && S.profileDraft) { S.profileDraft[el.dataset.prof] = el.value; }
}
async function onChange(e) {
  const el = e.target;
  if (el.dataset.prof && S.profileDraft) { S.profileDraft[el.dataset.prof] = el.value; return; }
  if (el.dataset.act === "plan-move") {
    try { await api(`/api/coach/days/${encodeURIComponent(el.dataset.arg)}`, { body: { weekday: Number(el.value) } }); await loadCoach(); loadState(); } catch (err) { toast(err.message); }
  }
}

// ------------------------------------------------------------------ start
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
boot();
