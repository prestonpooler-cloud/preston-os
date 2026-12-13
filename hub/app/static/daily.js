/* Preston OS hub: the Daily tab (to-do, routines, vehicle maintenance) and its Today tile.
   Loaded before app.js; uses its helpers (api, ico, esc, S, render, openSheet...) at call time. */
"use strict";

const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const miles = (n) => n == null ? "—" : Number(n).toLocaleString("en-US");
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const t12 = (hhmm) => { if (!hhmm) return ""; const [h, m] = hhmm.split(":").map(Number); return `${h % 12 || 12}${m ? ":" + pad(m) : ""} ${h >= 12 ? "PM" : "AM"}`; };
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };

function dueLabel(day, status) {
  if (!day) return "";
  const n = Math.round((parseDay(day) - parseDay(ymd(new Date()))) / 864e5);
  if (n < 0) return n === -1 ? "Yesterday" : `${-n} days late`;
  return dayLabel(day);
}

function agoLabel(day) {
  const n = Math.round((parseDay(ymd(new Date())) - parseDay(day)) / 864e5);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 45 ? `${n} days ago` : `${Math.round(n / 30.4)} months ago`;
}

async function dailyLoad() { try { S.daily = await api("/api/daily"); } catch (e) { toast(e.message); } render(); }
async function dcall(path, body, method) {
  try { const r = await api(path, { body: body || {}, method }); await dailyLoad(); return r; }
  catch (e) { toast(e.message); throw e; }
}

// ------------------------------------------------------------------ rows
function taskRow(t, compact = false) {
  const sub = [];
  if (t.due && !compact) sub.push(`<span class="${t.status === "overdue" ? "bad" : ""}">${dueLabel(t.due)}</span>`);
  if (t.due && compact && t.status === "overdue") sub.push(`<span class="bad">${dueLabel(t.due)}</span>`);
  if (t.due_time) sub.push(t12(t.due_time));
  if (t.area && t.area !== "Personal") sub.push(esc(t.area));
  if (t.notes) sub.push(esc(t.notes.split("\n")[0]));
  return `<div class="trow ${t.done ? "done" : ""}">
    <button class="tick ${t.done ? "on" : ""}" data-act="task-tick" data-arg="${t.id}" aria-label="${t.done ? "Not done" : "Done"}"></button>
    <button class="grow" data-act="task-edit" data-arg="${t.id}">
      <div class="name">${t.starred ? `<span class="star">${ico("star")}</span>` : ""}${esc(t.title)}</div>
      ${sub.length ? `<div class="sub">${sub.join(" · ")}</div>` : ""}
    </button>
  </div>`;
}

function routineRow(r) {
  const when = r.status === "overdue" ? `<span class="bad">${dueLabel(r.next_due)}</span>`
    : r.status === "today" ? `<span class="ok">Today</span>` : dueLabel(r.next_due);
  const canTick = ["overdue", "today", "soon"].includes(r.status);
  return `<div class="trow">
    <button class="tick round ${canTick ? "" : "later"}" data-act="routine-tick" data-arg="${r.id}" aria-label="Mark done"></button>
    <button class="grow" data-act="routine-edit" data-arg="${r.id}">
      <div class="name">${esc(r.title)}</div>
      <div class="sub">${when} · ${esc(r.schedule)}${r.area && r.area !== "Home" ? ` · ${esc(r.area)}` : ""}</div>
    </button>
  </div>`;
}

function serviceLine(it) {
  const parts = [];
  if (it.miles_left != null) parts.push(it.miles_left < 0 ? `<span class="bad">${miles(-it.miles_left)} mi over</span>` : `${miles(it.miles_left)} mi`);
  if (it.days_left != null) parts.push(it.days_left < 0 ? `<span class="bad">${plural(-it.days_left, "day")} over</span>`
    : it.days_left > 60 ? `${Math.round(it.days_left / 30.4)} mo` : plural(it.days_left, "day"));
  return parts.join(" · ");
}

// ------------------------------------------------------------------ Today tile
function dailyTile(cls = "w2 w2d w3l") {
  const d = S.daily;
  const head = `<div class="tile-head">${ico("check")} Daily<span class="spacer"></span><a class="linkish" href="#daily" style="font-weight:600">Open</a></div>`;
  if (!d) return `<section class="tile ${cls}">${head}<div class="skeleton"></div><div class="skeleton" style="width:70%"></div></section>`;
  if (d.error) return `<section class="tile ${cls}">${head}<div class="err">${esc(d.error)}</div></section>`;
  const s = d.summary;
  const due = s.routines.filter((r) => r.status !== "soon");
  const soon = s.routines.filter((r) => r.status === "soon").slice(0, 2);
  let body = s.tasks.slice(0, 6).map((t) => taskRow(t, true)).join("") + due.slice(0, 5).map(routineRow).join("");
  if (soon.length) body += soon.map(routineRow).join("");
  const svc = s.service.slice(0, 3).map((x) => `<a class="trow svc" href="#daily" data-dtab="garage">
    <span class="dot ${x.status}"></span><div class="grow"><div class="name">${esc(x.vehicle)} · ${esc(x.name)}</div>
    <div class="sub">${serviceLine(x)}</div></div></a>`).join("");
  const quick = `<form class="quick" data-form="quick-task"><input class="field" id="quick-today" placeholder="Add a to-do for today" enterkeyhint="done" autocomplete="off">
    <button class="iconbtn" aria-label="Add">${ico("plus")}</button></form>`;
  const empty = !body && !svc ? `<div class="empty">Nothing due today.${s.counts.open ? ` ${plural(s.counts.open, "open to-do")} on the list.` : ""}</div>` : "";
  return `<section class="tile daily-tile ${cls}">${head}${body ? `<div class="tlist">${body}</div>` : ""}${svc ? `<div class="tlist">${svc}</div>` : ""}${empty}${quick}</section>`;
}

// ------------------------------------------------------------------ the tab
function viewDaily() {
  const d = S.daily;
  const vname = d?.vehicles?.length === 1 ? d.vehicles[0].name : "Garage";
  const tabs = [["todo", "To-do"], ["habits", "Habits"], ["routines", "Routines"], ["garage", vname]];
  const c = d?.summary?.counts || {};
  const hb = S.habits && !S.habits.error ? S.habits.due - S.habits.done : 0;
  const badge = { todo: c.tasks, habits: hb, routines: c.routines, garage: c.service };
  const head = `<div class="page-head"><div><h1>Daily</h1><div class="sub">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div></div></div>
    <div class="seg wide">${tabs.map(([k, l]) => `<button class="${S.dtab === k ? "on" : ""}" data-act="dtab" data-arg="${k}">${esc(l)}${badge[k] ? `<i class="badge">${badge[k]}</i>` : ""}</button>`).join("")}</div>`;
  if (!d) return head + `<div class="tile"><div class="skeleton"></div><div class="skeleton"></div></div>`;
  if (d.error) return head + `<div class="tile"><div class="err">${esc(d.error)}</div></div>`;
  return head + ({ todo: viewTodo, habits: viewHabits, routines: viewRoutines, garage: viewGarage }[S.dtab] || viewTodo)(d);
}

function group(label, rows, extra = "") {
  if (!rows.length) return "";
  return `<div class="section-label">${label}${extra}</div><section class="tile tlist-tile"><div class="tlist">${rows.join("")}</div></section>`;
}

function viewTodo(d) {
  const open = d.tasks.filter((t) => !t.done);
  const by = (st) => open.filter((t) => t.status === st);
  const done = d.tasks.filter((t) => t.done);
  const quick = `<form class="quick big" data-form="quick-task-full">
    <input class="field" id="quick-todo" placeholder="New to-do" enterkeyhint="done" autocomplete="off">
    <button class="btn" aria-label="Add">${ico("plus")}</button></form>
    <div class="quick-opts">${[["", "No date"], [addDays(0), "Today"], [addDays(1), "Tomorrow"]].map(([v, l]) =>
      `<button class="chip ${(S.qdue ?? "") === v ? "on" : ""}" data-act="qdue" data-arg="${v}">${l}</button>`).join("")}
      <select class="chip" id="qarea" aria-label="Area">${d.areas.map((a) => `<option ${a === (S.qarea || "Personal") ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>`;
  const upcoming = [...by("soon"), ...by("later")];
  const body = group("Overdue", by("overdue").map((t) => taskRow(t)))
    + group("Today", by("today").map((t) => taskRow(t, true)))
    + group("Upcoming", upcoming.map((t) => taskRow(t)))
    + group("Anytime", by("none").map((t) => taskRow(t)))
    + group("Done", done.map((t) => taskRow(t)), `<button data-act="task-clear">Clear</button>`);
  return quick + (open.length || done.length ? body : `<div class="tile" style="margin-top:14px"><div class="empty">No to-dos yet. Type one above. Add a date and time to get a push from Home Assistant.</div></div>`);
}

function viewRoutines(d) {
  const r = d.routines;
  const due = r.filter((x) => ["overdue", "today"].includes(x.status));
  const soon = r.filter((x) => x.status === "soon" || (x.status === "later" && x.days <= 14));
  const later = r.filter((x) => x.status === "later" && x.days > 14);
  const starters = Object.entries(d.starters).map(([k, p]) => `<button class="tile tap starter" data-act="starter" data-arg="${k}">
    <div class="bubble">${ico(k === "home" ? "home" : k === "money" ? "wallet" : "camera")}</div>
    <div class="grow"><div class="name">${esc(p.label)}</div><div class="sub">${esc(p.items.join(", "))}</div></div>${ico("plus")}</button>`).join("");
  return `<div class="page-actions"><button class="btn sm" data-act="routine-new">${ico("plus")} New routine</button></div>`
    + group("Due", due.map(routineRow)) + group("Next two weeks", soon.map(routineRow)) + group("Later", later.map(routineRow))
    + `<div class="section-label">${r.length ? "Starter packs" : "Start with a pack"}</div>
       <div class="grid">${starters}</div>
       <div class="note" style="margin:8px 6px">Packs skip anything you already have. Their first dates are spread out, so tap each one and set when it's really due.</div>`;
}

function viewGarage(d) {
  if (!d.vehicles.length) return `<section class="tile" style="margin-top:14px"><div class="tile-head">${ico("car")} Add your Jeep</div>
    <form class="stack" data-form="vehicle-new">
      <input class="field" name="name" value="Jeep" placeholder="Name">
      <div class="row3"><input class="field" name="year" placeholder="Year" inputmode="numeric"><input class="field" name="make" value="Jeep" placeholder="Make"><input class="field" name="model" placeholder="Model (Wrangler)"></div>
      <input class="field" name="odometer" placeholder="Current mileage" inputmode="numeric">
      <div class="note">Starts with a standard list (oil, rotation, filters, diff and transfer case fluid, tag renewal...). Change any interval to match your owner's manual.</div>
      <button class="btn">Add vehicle</button>
    </form></section>`;
  return d.vehicles.map(vehicleCard).join("") + `<div class="page-actions" style="margin-top:14px"><button class="btn ghost sm" data-act="vehicle-new">${ico("plus")} Another vehicle</button></div>`;
}

function vehicleCard(v) {
  const sub = [v.year, v.make, v.model].filter(Boolean).join(" ");
  const rows = v.items.map((it) => {
    const st = it.status === "unset" ? `<span class="faint">Set when it was last done</span>` : serviceLine(it);
    const every = [it.every_miles && `${miles(it.every_miles)} mi`, it.every_months && `${it.every_months} mo`].filter(Boolean).join(" / ");
    return `<button class="svc-row" data-act="item-edit" data-arg="${v.id}:${it.id}">
      <span class="dot ${it.status}"></span>
      <div class="grow"><div class="name">${esc(it.name)}</div><div class="sub">${st}${every ? ` <span class="faint">· every ${every}</span>` : ""}</div>
      ${it.status !== "unset" ? `<div class="bar sm ${it.status}"><i style="width:${it.pct}%"></i></div>` : ""}</div></button>`;
  }).join("");
  const hist = v.history.slice(0, 8).map((h) => `<div class="li"><div class="grow"><div class="name">${esc(h.name)}</div>
    <div class="sub">${parseDay(h.day).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}${h.miles ? ` · ${miles(h.miles)} mi` : ""}${h.shop ? ` · ${esc(h.shop)}` : ""}</div></div>
    ${h.cost ? `<div class="amt">${money(h.cost, true)}</div>` : ""}<button class="iconbtn" data-act="service-del" data-arg="${h.id}" aria-label="Delete">${ico("trash")}</button></div>`).join("");
  return `<section class="tile vehicle" style="margin-top:14px">
    <div class="vhead"><div class="bubble">${ico("car")}</div><div class="grow"><div class="name">${esc(v.name)}</div><div class="sub">${esc(sub)}</div></div>
      <button class="iconbtn" data-act="vehicle-edit" data-arg="${v.id}" aria-label="Edit vehicle">${ico("edit")}</button></div>
    <div class="odo"><div><div class="big num">${miles(v.odometer)}<small> mi</small></div>
      <div class="sub">${v.odo_day ? `Updated ${agoLabel(v.odo_day)}` : "No mileage yet"}${v.miles_per_day ? ` · about ${miles(Math.round(v.miles_per_day * 30.4))} mi/month` : ""}</div></div>
      <button class="btn sm" data-act="odo" data-arg="${v.id}">${ico("gauge")} Update</button></div>
    <div class="vbtns"><button class="btn ghost sm" data-act="service-log" data-arg="${v.id}">${ico("wrench")} Log service</button>
      <button class="btn ghost sm" data-act="item-new" data-arg="${v.id}">${ico("plus")} Add item</button></div>
    <div class="svc-list">${rows}</div>
    ${hist ? `<div class="section-label" style="margin:18px 0 6px">Service history</div><div class="list">${hist}</div>` : ""}
  </section>`;
}

// ------------------------------------------------------------------ sheets
const fld = (label, inner) => `<label class="fl"><span>${label}</span>${inner}</label>`;
const areaSelect = (val) => `<select class="field" name="area">${S.daily.areas.map((a) => `<option ${a === val ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>`;

function taskSheet(id) {
  const t = S.daily.tasks.find((x) => x.id === id);
  if (!t) return;
  openSheet(() => sheetHead("To-do") + `<form class="stack" data-form="task-save" data-id="${t.id}">
    <input class="field" name="title" value="${esc(t.title)}" required>
    <textarea class="field" name="notes" rows="3" placeholder="Notes">${esc(t.notes)}</textarea>
    <div class="row2">${fld("Date", `<input class="field" type="date" name="due" value="${esc(t.due || "")}">`)}${fld("Remind at", `<input class="field" type="time" name="due_time" value="${esc(t.due_time || "")}">`)}</div>
    <div class="row2">${fld("Area", areaSelect(t.area))}${fld("Starred", `<button type="button" class="switch ${t.starred ? "on" : ""}" data-act="flip" data-name="starred"></button><input type="hidden" name="starred" value="${t.starred ? 1 : ""}">`)}</div>
    <div class="note">A time sends a push through Home Assistant at that time (set the phone in Settings → Reminders).</div>
    <button class="btn block">Save</button>
    <button type="button" class="btn danger block" data-act="task-del" data-arg="${t.id}">${ico("trash")} Delete</button>
  </form>`, true);
}

function routineSheet(id) {
  const r = id ? S.daily.routines.find((x) => x.id === id) : { title: "", notes: "", area: "Home", every: 1, unit: "week", weekdays: [], dates: [], from_done: 0, lead_days: 0, remind: 1, next_due: "" };
  if (!r) return;
  S.rdraft = { unit: r.unit, weekdays: [...r.weekdays], dates: r.dates.map((x) => [...x]) };
  openSheet(() => sheetHead(id ? "Routine" : "New routine", id && r.last_done ? `Last done ${parseDay(r.last_done).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "")
    + `<form class="stack" data-form="routine-save" data-id="${id || ""}">
    <input class="field" name="title" value="${esc(r.title)}" placeholder="What needs doing (e.g. Change HVAC filter)" required>
    <div class="row2">${fld("Repeat", `<select class="field" name="unit" data-act="runit">
        ${[["day", "Days"], ["week", "Weeks"], ["month", "Months"], ["year", "Years"], ["dates", "Set dates"]].map(([v, l]) => `<option value="${v}" ${r.unit === v ? "selected" : ""}>${l}</option>`).join("")}</select>`)}
      ${fld("Every", `<input class="field" name="every" type="number" min="1" max="365" inputmode="numeric" value="${r.every}" ${r.unit === "dates" ? "disabled" : ""}>`)}</div>
    <div id="r-extra">${routineExtra()}</div>
    <div class="row2">${fld("Next due", `<input class="field" type="date" name="next_due" value="${esc(r.next_due)}">`)}${fld("Show early (days)", `<input class="field" name="lead_days" type="number" min="0" max="90" inputmode="numeric" value="${r.lead_days}">`)}</div>
    <div class="group flat">
      <div class="row"><div class="grow">Count from when I do it<small>For things like filters: the next one is due a set time after you actually did it</small></div>
        <button type="button" class="switch ${r.from_done ? "on" : ""}" data-act="flip" data-name="from_done"></button><input type="hidden" name="from_done" value="${r.from_done ? 1 : ""}"></div>
      <div class="row"><div class="grow">Include in the morning push</div>
        <button type="button" class="switch ${r.remind ? "on" : ""}" data-act="flip" data-name="remind"></button><input type="hidden" name="remind" value="${r.remind ? 1 : ""}"></div>
    </div>
    ${fld("Area", areaSelect(r.area))}
    <textarea class="field" name="notes" rows="2" placeholder="Notes">${esc(r.notes)}</textarea>
    <button class="btn block">Save</button>
    ${id ? `<div class="row2"><button type="button" class="btn ghost" data-act="routine-skip" data-arg="${id}">Skip this one</button>
      <button type="button" class="btn danger" data-act="routine-del" data-arg="${id}">${ico("trash")} Delete</button></div>` : ""}
  </form>`, true);
}

function routineExtra() {
  const d = S.rdraft;
  if (d.unit === "week") return `<div class="fl"><span>On</span><div class="wdays">${WD.map((w, i) => `<button type="button" class="${d.weekdays.includes(i) ? "on" : ""}" data-act="wday" data-arg="${i}">${w[0]}${w[1]}</button>`).join("")}</div></div>`;
  if (d.unit === "dates") return `<div class="fl"><span>Dates each year</span><div class="datechips">${d.dates.map(([m, dd], i) => `<button type="button" class="chip" data-act="rdate-del" data-arg="${i}">${MONTHS[m - 1]} ${dd} ${ico("x")}</button>`).join("")}
    <span class="adddate"><select id="rd-m">${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join("")}</select><input id="rd-d" type="number" min="1" max="31" value="15" inputmode="numeric"><button type="button" class="chip" data-act="rdate-add">${ico("plus")} Add</button></span></div></div>`;
  return "";
}

function odoSheet(vid) {
  const v = S.daily.vehicles.find((x) => x.id === vid);
  openSheet(() => sheetHead(`${esc(v.name)} mileage`, v.odometer ? `Last: ${miles(v.odometer)} mi` : "") + `<form class="stack" data-form="odo-save" data-id="${vid}">
    <input class="field huge num" name="miles" inputmode="numeric" pattern="[0-9,]*" placeholder="${v.odometer ? miles(v.odometer) : "Odometer"}" autofocus required>
    ${fld("Date", `<input class="field" type="date" name="day" value="${ymd(new Date())}">`)}
    <button class="btn block">Save mileage</button>
    ${v.logs.length ? `<div class="section-label" style="margin:12px 0 4px">Recent readings</div><div class="list">${v.logs.map((l) => `<div class="li"><div class="grow">${miles(l.miles)} mi<div class="sub">${parseDay(l.day).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</div></div><button type="button" class="iconbtn" data-act="odo-del" data-arg="${l.id}">${ico("trash")}</button></div>`).join("")}</div>` : ""}
  </form>`, true);
  setTimeout(() => $("#sheet [name=miles]")?.focus(), 300);
}

function itemSheet(vid, iid) {
  const v = S.daily.vehicles.find((x) => x.id === vid);
  const it = iid ? v.items.find((x) => x.id === iid) : { name: "", every_miles: "", every_months: "", last_miles: "", last_day: "", notes: "" };
  openSheet(() => sheetHead(iid ? esc(it.name) : "New service item", iid && it.status !== "unset" ? serviceLine(it) + (it.est_day ? ` · around ${parseDay(it.est_day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "") : "")
    + `<form class="stack" data-form="item-save" data-vid="${vid}" data-id="${iid || ""}">
    ${fld("Name", `<input class="field" name="name" value="${esc(it.name)}" required>`)}
    <div class="row2">${fld("Every (miles)", `<input class="field" name="every_miles" inputmode="numeric" value="${it.every_miles ?? ""}" placeholder="—">`)}${fld("Every (months)", `<input class="field" name="every_months" inputmode="numeric" value="${it.every_months ?? ""}" placeholder="—">`)}</div>
    <div class="row2">${fld("Last done (miles)", `<input class="field" name="last_miles" inputmode="numeric" value="${it.last_miles ?? ""}">`)}${fld("Last done (date)", `<input class="field" type="date" name="last_day" value="${esc(it.last_day || "")}">`)}</div>
    <div class="note">Whichever comes first, miles or months. Leave one blank to track only the other.</div>
    <textarea class="field" name="notes" rows="2" placeholder="Notes (oil type, part numbers...)">${esc(it.notes || "")}</textarea>
    <button class="btn block">Save</button>
    ${iid ? `<div class="row2"><button type="button" class="btn ghost" data-act="item-done" data-arg="${vid}:${iid}">${ico("wrench")} Done today</button>
      <button type="button" class="btn danger" data-act="item-del" data-arg="${iid}">${ico("trash")} Delete</button></div>` : ""}
  </form>`, true);
}

function serviceSheet(vid, preset = []) {
  const v = S.daily.vehicles.find((x) => x.id === vid);
  openSheet(() => sheetHead("Log service", esc(v.name)) + `<form class="stack" data-form="service-save" data-id="${vid}">
    <div class="group flat checks">${v.items.map((it) => `<label class="row"><input type="checkbox" name="items" value="${it.id}" ${preset.includes(it.id) ? "checked" : ""}><span class="grow">${esc(it.name)}</span><span class="dot ${it.status}"></span></label>`).join("")}</div>
    <input class="field" name="name" placeholder="Something else (optional)">
    <div class="row2">${fld("Mileage", `<input class="field" name="miles" inputmode="numeric" value="${v.odometer ?? ""}">`)}${fld("Date", `<input class="field" type="date" name="day" value="${ymd(new Date())}">`)}</div>
    <div class="row2">${fld("Cost", `<input class="field" name="cost" inputmode="decimal" placeholder="$">`)}${fld("Shop", `<input class="field" name="shop" placeholder="Me / shop name">`)}</div>
    <textarea class="field" name="notes" rows="2" placeholder="Notes"></textarea>
    <button class="btn block">Save</button>
  </form>`, true);
}

function vehicleSheet(vid) {
  const v = vid ? S.daily.vehicles.find((x) => x.id === vid) : { name: "", year: "", make: "", model: "", notes: "" };
  openSheet(() => sheetHead(vid ? "Vehicle" : "New vehicle") + `<form class="stack" data-form="${vid ? "vehicle-save" : "vehicle-new"}" data-id="${vid || ""}">
    <input class="field" name="name" value="${esc(v.name)}" placeholder="Name" required>
    <div class="row3"><input class="field" name="year" value="${esc(v.year)}" placeholder="Year"><input class="field" name="make" value="${esc(v.make)}" placeholder="Make"><input class="field" name="model" value="${esc(v.model)}" placeholder="Model"></div>
    ${vid ? "" : `<input class="field" name="odometer" placeholder="Current mileage" inputmode="numeric">`}
    <textarea class="field" name="notes" rows="2" placeholder="Notes (VIN, tire size, oil spec...)">${esc(v.notes)}</textarea>
    <button class="btn block">Save</button>
    ${vid ? `<button type="button" class="btn danger block" data-act="vehicle-del" data-arg="${vid}">${ico("trash")} Delete vehicle and its history</button>` : ""}
  </form>`, true);
}

// ------------------------------------------------------------------ settings section
function remindersSettings(s, env) {
  return `<h3 class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:18px 4px 8px" id="set-reminders">Reminders</h3>
  <div class="group"><div class="stack">
    <select class="field" id="notify_service"><option value="">${s.notify_service ? esc(s.notify_service) : "Pick your phone (needs Home Assistant)"}</option></select>
    <div class="row"><div class="grow">Morning push</div><input class="field" type="time" id="digest_time" value="${esc(s.digest_time || "07:00")}" style="width:auto">
      <button class="switch ${s.digest_on ? "on" : ""}" data-act="flip-digest" aria-label="Morning push"></button></div>
    <input class="field" id="hub_public_url" placeholder="https://home.prestonpoolermedia.com" value="${esc(s.hub_public_url || "")}" ${env.has("hub_public_url") ? "disabled" : ""}>
    <div class="note">Pushes go through the Home Assistant iPhone app (notify.mobile_app_…). The morning push lists to-dos and routines due today plus Jeep service coming up. Tapping it opens Daily if the link above is set.</div>
    <div style="display:flex;gap:8px"><button class="btn sm" data-act="save-reminders">Save</button><button class="btn ghost sm" data-act="test-reminder">Send a test</button></div>
  </div></div>`;
}

async function loadNotifyServices() {
  const el = $("#notify_service"); if (!el) return;
  const list = await api("/api/settings/notify-services").catch(() => []);
  const cur = S.settings?.notify_service || "";
  const all = [...new Set([...(cur ? [cur] : []), ...list])];
  el.innerHTML = `<option value="">${all.length ? "No pushes" : "Connect Home Assistant first"}</option>` + all.map((x) => `<option value="${esc(x)}" ${x === cur ? "selected" : ""}>${esc(x)}</option>`).join("");
}

// ------------------------------------------------------------------ actions
function formData(form) {
  const o = {};
  for (const [k, v] of new FormData(form)) { if (k in o) o[k] = [].concat(o[k], v); else o[k] = v; }
  return o;
}

async function dailyClick(act, arg, el) {
  const id = Number(arg);
  switch (act) {
    case "dtab": S.dtab = arg; localStorage.setItem("dtab", arg); return render();
    case "qdue": S.qdue = arg; return render();
    case "task-tick": {
      const t = S.daily.tasks.find((x) => x.id === id) || S.daily.summary.tasks.find((x) => x.id === id);
      el.classList.toggle("on"); el.closest(".trow")?.classList.toggle("done");
      if (!t?.done) navigator.vibrate?.(10);
      setTimeout(() => dcall(`/api/daily/tasks/${id}/done`, { done: !t?.done }), 250);
      return;
    }
    case "task-edit": return taskSheet(id);
    case "task-del": closeSheet(); return dcall(`/api/daily/tasks/${id}`, null, "DELETE").then(() => toast("Deleted"));
    case "task-clear": return dcall("/api/daily/tasks-clear");
    case "routine-tick": {
      el.classList.add("on"); navigator.vibrate?.(10);
      const r = await dcall(`/api/daily/routines/${id}/done`).catch(() => null);
      if (r) undoToast(`Done. Next one: ${dueLabel(r.next_due)}`,
        () => dcall(`/api/daily/routines/${id}/undo`, { prev_due: r.prev_due, prev_last: r.prev_last }));
      return;
    }
    case "routine-edit": return routineSheet(id);
    case "routine-new": return routineSheet(null);
    case "routine-skip": closeSheet(); return dcall(`/api/daily/routines/${id}/done`, { skip: true }).then((r) => toast(`Skipped. Next one ${dayLabel(r.next_due)}`));
    case "routine-del": closeSheet(); return dcall(`/api/daily/routines/${id}`, null, "DELETE").then(() => toast("Deleted"));
    case "starter": return dcall(`/api/daily/starters/${arg}`).then((r) => toast(r.added ? `Added ${plural(r.added, "routine")}` : "You already have all of those"));
    case "wday": { const w = S.rdraft.weekdays; const i = w.indexOf(id); i < 0 ? w.push(id) : w.splice(i, 1); el.classList.toggle("on"); return; }
    case "rdate-add": S.rdraft.dates.push([Number($("#rd-m").value), Math.min(31, Math.max(1, Number($("#rd-d").value) || 1))]); $("#r-extra").innerHTML = routineExtra(); return;
    case "rdate-del": S.rdraft.dates.splice(id, 1); $("#r-extra").innerHTML = routineExtra(); return;
    case "flip": { el.classList.toggle("on"); el.nextElementSibling.value = el.classList.contains("on") ? 1 : ""; return; }
    case "odo": return odoSheet(id);
    case "odo-del": await dcall(`/api/daily/odometer/${id}`, null, "DELETE"); closeSheet(); return;
    case "item-edit": { const [v, i] = arg.split(":").map(Number); return itemSheet(v, i); }
    case "item-new": return itemSheet(id, null);
    case "item-del": closeSheet(); return dcall(`/api/daily/items/${id}`, null, "DELETE");
    case "item-done": { const [v, i] = arg.split(":").map(Number); return serviceSheet(v, [i]); }
    case "service-log": return serviceSheet(id);
    case "service-del": return dcall(`/api/daily/service/${id}`, null, "DELETE").then(() => toast("Removed from history"));
    case "vehicle-new": return vehicleSheet(null);
    case "vehicle-edit": return vehicleSheet(id);
    case "vehicle-del": closeSheet(); return dcall(`/api/daily/vehicles/${id}`, null, "DELETE");
    case "flip-digest": el.classList.toggle("on"); return;
    case "save-reminders": {
      const patch = { notify_service: $("#notify_service").value, digest_time: $("#digest_time").value || "07:00", digest_on: $('[data-act="flip-digest"]').classList.contains("on") };
      if (!$("#hub_public_url").disabled) patch.hub_public_url = $("#hub_public_url").value.trim().replace(/\/+$/, "");
      return saveSettings(patch, "Reminders saved");
    }
    case "test-reminder": {
      const r = await api("/api/daily/test-reminder", { body: {} }).catch((e) => ({ ok: false, error: e.message }));
      return toast(r.ok ? "Sent. Check your phone." : r.error);
    }
  }
}

function undoToast(msg, undo) {
  const t = $("#toast");
  t.innerHTML = `<span>${esc(msg)}</span><button class="undo">Undo</button>`;
  t.classList.add("show", "has-btn");
  t.querySelector(".undo").onclick = () => { t.classList.remove("show", "has-btn"); undo(); };
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show", "has-btn"), 4500);
}

document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form[data-form]");
  if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form, id = f.dataset.id, b = formData(f);
  try {
    switch (kind) {
      case "quick-task": case "quick-task-full": {
        const input = f.querySelector("input"); const title = input.value.trim(); if (!title) return;
        const body = kind === "quick-task" ? { title, due: ymd(new Date()) } : { title, due: S.qdue || null, area: $("#qarea")?.value || "Personal" };
        input.value = ""; S.qarea = body.area;
        await dcall("/api/daily/tasks", body); input.focus(); return;
      }
      case "task-save": await dcall(`/api/daily/tasks/${id}`, { ...b, starred: !!b.starred }); closeSheet(); return;
      case "routine-save": {
        const body = { ...b, unit: b.unit || S.rdraft.unit, weekdays: S.rdraft.weekdays, dates: S.rdraft.dates, from_done: !!b.from_done, remind: !!b.remind };
        if (body.unit === "week" && !body.weekdays.length) body.weekdays = [];
        await dcall(id ? `/api/daily/routines/${id}` : "/api/daily/routines", body); closeSheet(); toast("Saved"); return;
      }
      case "odo-save": await dcall(`/api/daily/vehicles/${id}/odometer`, b); closeSheet(); toast("Mileage saved"); return;
      case "item-save": await dcall(id ? `/api/daily/vehicles/${f.dataset.vid}/items/${id}` : `/api/daily/vehicles/${f.dataset.vid}/items`, b); closeSheet(); return;
      case "service-save": await dcall(`/api/daily/vehicles/${id}/service`, { ...b, items: [].concat(b.items || []) }); closeSheet(); toast("Service logged"); return;
      case "vehicle-new": await dcall("/api/daily/vehicles", b); closeSheet(); S.dtab = "garage"; render(); return;
      case "vehicle-save": await dcall(`/api/daily/vehicles/${id}`, b); closeSheet(); return;
    }
  } catch { /* dcall already showed the error */ }
});

document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset?.act === "runit") {
    S.rdraft.unit = el.value;
    const ev = el.form.querySelector("[name=every]"); ev.disabled = el.value === "dates";
    $("#r-extra").innerHTML = routineExtra();
  }
  if (el.id === "qarea") S.qarea = el.value;
});

// a tile link like "Jeep service" opens the right sub-tab
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-dtab]");
  if (a) { S.dtab = a.dataset.dtab; localStorage.setItem("dtab", S.dtab); }
}, true);
