/* Preston OS hub: habits (Daily → Habits and the Today tile). Uses app.js / daily.js helpers at call time. */
"use strict";

const HABIT_ICONS = ["check", "book", "star", "dumbbell", "drop", "night", "flame", "target", "sprout", "music", "camera", "wallet"];

async function hcall(path, body, method) {
  try { const r = await api(path, { body: body || {}, method }); S.habits = await api("/api/habits"); render(); return r; }
  catch (e) { toast(e.message); throw e; }
}

function habitSub(h) {
  const bits = [];
  if (h.per_week) bits.push(`${h.progress.done} of ${h.per_week} this week`);
  else if (h.target > 1) bits.push(`${h.today} of ${h.target} today`);
  if (h.streak) bits.push(`<span class="ok">${ico("flame")} ${plural(h.streak, h.unit)}</span>`);
  else if (!h.per_week && !h.due_today) bits.push("Off today");
  if (h.source === "gym") bits.push("auto from Gym");
  return bits.join(" · ");
}

function habitTick(h) {
  const part = h.target > 1 && h.today && !h.done_today;
  return `<button class="tick round ${h.done_today ? "on" : ""} ${part ? "part" : ""}" data-act="habit-tick" data-arg="${h.id}"
    aria-label="${esc(h.name)}">${part ? `<b>${h.today}</b>` : ""}</button>`;
}

function habitRow(h, compact = false) {
  const dots = compact ? "" : `<div class="hweek">${h.week.map((d) => `<button class="hd ${d.done ? "on" : d.count ? "part" : ""} ${d.auto ? "auto" : ""} ${!d.due && !h.per_week ? "off" : ""}"
      data-act="habit-day" data-arg="${h.id}:${d.day}" aria-label="${d.day}">${WD[(parseDay(d.day).getDay() + 6) % 7][0]}</button>`).join("")}</div>`;
  return `<div class="trow habit ${h.done_today ? "done-h" : ""}">
    ${habitTick(h)}
    <button class="grow" data-act="habit-edit" data-arg="${h.id}">
      <div class="name">${ico(h.icon || "check")}${esc(h.name)}</div>
      <div class="sub">${habitSub(h)}</div>
    </button>${dots}
  </div>`;
}

function habitsTile(cls = "w2 w2d w3l") {
  const d = S.habits;
  const head = (x) => `<div class="tile-head">${ico("flame")} Habits${x || ""}<span class="spacer"></span><a class="linkish" href="#daily" data-dtab="habits" style="font-weight:600">Open</a></div>`;
  if (!d) return `<section class="tile ${cls}">${head()}<div class="skeleton"></div></section>`;
  if (d.error) return `<section class="tile ${cls}">${head()}<div class="err">${esc(d.error)}</div></section>`;
  if (!d.habits.length) return `<section class="tile ${cls}">${head()}<div class="empty">No habits yet.</div>
    <button class="btn sm" data-act="habit-starters">${ico("plus")} Add the starter set</button></section>`;
  const list = d.habits.filter((h) => h.due_today || h.per_week);
  const count = d.due ? `<span class="muted" style="font-weight:600;margin-left:6px">${d.done}/${d.due}</span>` : "";
  return `<section class="tile ${cls}">${head(count)}<div class="tlist">${list.map((h) => habitRow(h, true)).join("")}</div></section>`;
}

function viewHabits() {
  const d = S.habits;
  if (!d) return `<div class="tile"><div class="skeleton"></div></div>`;
  if (d.error) return `<div class="tile"><div class="err">${esc(d.error)}</div></div>`;
  const best = d.habits.reduce((m, h) => Math.max(m, h.streak), 0);
  const top = d.habits.length ? `<div class="hstats">
      <div><b class="num">${d.done}/${d.due}</b><span>done today</span></div>
      <div><b class="num">${best}</b><span>longest current streak</span></div>
      <div><b class="num">${Math.round(d.habits.reduce((a, h) => a + h.rate30, 0) / d.habits.length)}%</b><span>last 30 days</span></div></div>` : "";
  const list = d.habits.length ? `<section class="tile tlist-tile"><div class="tlist">${d.habits.map((h) => habitRow(h)).join("")}</div></section>`
    : `<section class="tile"><div class="empty">Track the small stuff: Bible reading, prayer, workouts, water. Tap the circle each day and the streak builds.
       Workouts check themselves off from the gym app.</div><button class="btn sm" data-act="habit-starters">${ico("plus")} Add the starter set</button></section>`;
  return `<div class="page-actions"><button class="btn sm" data-act="habit-new">${ico("plus")} New habit</button></div>${top}${list}
    <div class="note" style="margin:8px 6px">Tap a letter to fix a past day. Gym days fill in on their own once a workout is finished.</div>`;
}

function habitSheet(id) {
  const h = id ? S.habits.habits.find((x) => x.id === id) : { name: "", icon: "check", weekdays: [], per_week: null, target: 1, source: "" };
  if (!h) return;
  const mode = h.per_week ? "week" : h.weekdays.length ? "days" : "daily";
  S.hdraft = { mode, weekdays: [...h.weekdays] };
  openSheet(() => sheetHead(id ? "Habit" : "New habit", id ? `Best streak ${plural(h.best, h.unit)} · ${h.rate30}% last 30 days` : "")
    + `<form class="stack" data-form="habit-save" data-id="${id || ""}">
    <input class="field" name="name" value="${esc(h.name)}" placeholder="Read my Bible" required>
    <div class="fl"><span>Icon</span><div class="hicons">${HABIT_ICONS.map((i) => `<label><input type="radio" name="icon" value="${i}" ${i === (h.icon || "check") ? "checked" : ""}>${ico(i)}</label>`).join("")}</div></div>
    ${fld("How often", `<select class="field" name="mode" data-act="hmode">${[["daily", "Every day"], ["days", "Certain days"], ["week", "Times a week"]].map(([v, l]) => `<option value="${v}" ${mode === v ? "selected" : ""}>${l}</option>`).join("")}</select>`)}
    <div id="h-extra">${habitExtra(h)}</div>
    ${fld("Check-offs a day", `<input class="field" name="target" type="number" min="1" max="50" inputmode="numeric" value="${h.target}">`)}
    <div class="group flat"><div class="row"><div class="grow">Check off from the gym app<small>Any day with a finished workout counts</small></div>
      <button type="button" class="switch ${h.source === "gym" ? "on" : ""}" data-act="flip" data-name="gym"></button><input type="hidden" name="gym" value="${h.source === "gym" ? 1 : ""}"></div></div>
    <button class="btn block">Save</button>
    ${id ? `<div class="row2"><button type="button" class="btn ghost" data-act="habit-up" data-arg="${id}">Move up</button><button type="button" class="btn ghost" data-act="habit-down" data-arg="${id}">Move down</button></div>
      <div class="row2"><button type="button" class="btn ghost" data-act="habit-archive" data-arg="${id}">Archive</button>
      <button type="button" class="btn danger" data-act="habit-del" data-arg="${id}">${ico("trash")} Delete</button></div>` : ""}
  </form>`, true);
}

function habitExtra(h) {
  const m = S.hdraft.mode;
  if (m === "days") return `<div class="fl"><span>On</span><div class="wdays">${WD.map((w, i) => `<button type="button" class="${S.hdraft.weekdays.includes(i) ? "on" : ""}" data-act="hwday" data-arg="${i}">${w[0]}${w[1]}</button>`).join("")}</div></div>`;
  if (m === "week") return fld("Times a week", `<input class="field" name="per_week" type="number" min="1" max="7" inputmode="numeric" value="${h?.per_week || 3}">`);
  return "";
}

async function habitClick(act, arg, el) {
  const id = Number(String(arg).split(":")[0]);
  switch (act) {
    case "habit-tick": {
      const h = S.habits.habits.find((x) => x.id === id);
      if (!h) return;
      if (!h.done_today) navigator.vibrate?.(10);
      el.classList.toggle("on", h.target === 1 ? !h.done_today : h.today + 1 >= h.target);
      const body = h.target > 1 && !h.done_today ? {} : { toggle: true };
      return hcall(`/api/habits/${id}/check`, body);
    }
    case "habit-day": { const day = arg.split(":")[1]; el.classList.toggle("on"); return hcall(`/api/habits/${id}/check`, { day, toggle: true }); }
    case "habit-new": return habitSheet(null);
    case "habit-edit": return habitSheet(id);
    case "habit-starters": return hcall("/api/habits/starters").then((r) => toast(r.added ? `Added ${plural(r.added, "habit")}` : "You already have those"));
    case "habit-up": case "habit-down": return hcall(`/api/habits/${id}/move`, { step: act === "habit-up" ? -1 : 1 }).then(() => { closeSheet(); });
    case "habit-archive": closeSheet(); return hcall(`/api/habits/${id}/archive`, { archived: true }).then(() => toast("Archived"));
    case "habit-del": closeSheet(); return hcall(`/api/habits/${id}`, null, "DELETE").then(() => toast("Deleted"));
    case "hwday": { const w = S.hdraft.weekdays, i = w.indexOf(id); i < 0 ? w.push(id) : w.splice(i, 1); el.classList.toggle("on"); return; }
  }
  return false;
}

document.addEventListener("submit", async (e) => {
  const f = e.target.closest('form[data-form="habit-save"]');
  if (!f) return;
  e.preventDefault();
  const b = formData(f), id = f.dataset.id;
  const body = { name: b.name, icon: b.icon, target: b.target, source: b.gym ? "gym" : "",
    weekdays: b.mode === "days" ? S.hdraft.weekdays : [], per_week: b.mode === "week" ? b.per_week : null };
  try { await hcall(id ? `/api/habits/${id}` : "/api/habits", body); closeSheet(); toast("Saved"); } catch { /* shown */ }
});

document.addEventListener("change", (e) => {
  if (e.target.dataset?.act === "hmode") { S.hdraft.mode = e.target.value; $("#h-extra").innerHTML = habitExtra(null); }
});
