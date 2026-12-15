const CFG = window.JUJUTSU_CONFIG || {};
const NAMES = { juliana: "Juliana", juan: "Juan" };
const other = (p) => (p === "juliana" ? "juan" : "juliana");
const MAX_DIGITS = 9;

const $ = (s) => document.querySelector(s);
const fmt = (n) => "$ " + Math.round(n).toLocaleString("es-CO", { maximumFractionDigits: 0 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD local

/* ---------- Almacenamiento local seguro ---------- */
const mem = {};
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { mem[k] = String(v); } },
  del(k) { try { localStorage.removeItem(k); } catch { delete mem[k]; } },
};

/* ---------- Datos ---------- */

function localStore() {
  const KEY = "jujutsu.movimientos";
  const read = () => { try { return JSON.parse(LS.get(KEY) || "[]"); } catch { return []; } };
  const write = (rows) => { LS.set(KEY, JSON.stringify(rows)); listeners.forEach((f) => f()); };
  const listeners = [];
  return {
    async list() { return read(); },
    async add(m) { const row = { creado_en: new Date().toISOString(), ...m, id: "m" + Date.now() + Math.random().toString(36).slice(2, 7) }; write([...read(), row]); return row; },
    async update(id, m) { write(read().map((r) => (r.id === id ? { ...r, ...m } : r))); },
    async remove(id) { write(read().filter((r) => r.id !== id)); },
    subscribe(f) { listeners.push(f); try { window.addEventListener("storage", (e) => e.key === KEY && f()); } catch {} },
  };
}

function amplifyStore() {
  // Data API de Amplify (compatible con PostgREST). Sin tiempo real: se consulta cada pocos segundos.
  const base = CFG.AMPLIFY_BACKEND_URL.replace(/\/+$/, "") + "/rest/movimientos";
  const headers = { apikey: CFG.AMPLIFY_BACKEND_KEY, "content-type": "application/json" };
  async function call(url, opts = {}) {
    const res = await fetch(url, { ...opts, headers: { ...headers, ...opts.headers } });
    if (!res.ok) throw new Error(`Amplify ${res.status}: ${await res.text()}`);
    return res.status === 204 ? null : res.json();
  }
  return {
    list: () => call(base + "?select=*"),
    async add(m) { return (await call(base, { method: "POST", body: JSON.stringify(m), headers: { Prefer: "return=representation" } }))[0]; },
    update: (id, m) => call(`${base}?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(m), headers: { Prefer: "return=minimal" } }),
    remove: (id) => call(`${base}?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } }),
    subscribe(f) {
      setInterval(() => document.visibilityState === "visible" && sheet.hidden && f(), 10000);
      document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && f());
    },
  };
}

async function supabaseStore() {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const db = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  const T = "movimientos";
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async list() { return ok(await db.from(T).select("*")); },
    async add(m) { return ok(await db.from(T).insert(m).select().single()); },
    async update(id, m) { ok(await db.from(T).update(m).eq("id", id)); },
    async remove(id) { ok(await db.from(T).delete().eq("id", id)); },
    subscribe(f) { db.channel("mov").on("postgres_changes", { event: "*", schema: "public", table: T }, f).subscribe(); },
  };
}

/* ---------- Saldo ---------- */
// Positivo: Juan le debe a Juliana. Negativo: Juliana le debe a Juan.
// Dos frentes separados: lo que cada uno le debe al otro.
// Solo cuentan los movimientos anotados después del último "saldo".
function sinceSettle(rows) {
  const last = rows.filter((m) => m.tipo === "saldo").map((m) => m.creado_en).sort().pop();
  return last ? rows.filter((m) => m.tipo !== "saldo" && m.creado_en > last) : rows;
}

function fronts(rows) {
  const owes = { juan: 0, juliana: 0 };
  for (const m of sinceSettle(rows)) {
    if (m.tipo === "gasto") owes[other(m.de)] += m.monto / 2; // el otro debe la mitad
    else if (m.tipo === "deuda") owes[m.de] += m.monto;       // "X le debe a Y"
    else owes[m.de] -= m.monto;                                // "X le pagó a Y": abona a su deuda
  }
  // Si alguien pagó de más, el excedente pasa a ser deuda del otro.
  for (const p of ["juan", "juliana"]) {
    if (owes[p] < 0) { owes[other(p)] += -owes[p]; owes[p] = 0; }
  }
  owes.juan = Math.round(owes.juan); owes.juliana = Math.round(owes.juliana);
  return owes;
}

/* ---------- Estado ---------- */
const state = {
  store: null,
  rows: [],
  me: null,
  draft: null, // { id?, tipo, de, digits, note, fecha }
};

/* ---------- Entrada ---------- */
// Cada clave lleva a un perfil.
const PINS = CFG.PINS || {};
const whoForPin = (pin) => Object.keys(PINS).find((p) => pin && String(PINS[p]) === String(pin)) || null;

function showLogin() {
  $("#home").hidden = true;
  $("#login").hidden = false;
  $("#pin").value = "";
  setTimeout(() => $("#pin").focus(), 50);
}

function tryPin(show) {
  const pin = $("#pin").value.trim();
  const who = whoForPin(pin);
  if (who) {
    state.me = who;
    LS.set("jujutsu.pin", pin);
    $("#pin-error").hidden = true;
    showHome();
  } else if (show) {
    $("#pin-error").hidden = false;
    $("#pin").select();
  }
}

$("#pin-form").addEventListener("submit", (e) => { e.preventDefault(); tryPin(true); });
// Entra solo al completar una clave válida.
$("#pin").addEventListener("input", () => { $("#pin-error").hidden = true; tryPin(false); });

$("#switch-user").addEventListener("click", () => {
  LS.del("jujutsu.pin");
  state.me = null;
  showLogin();
});

/* ---------- Inicio ---------- */
async function showHome() {
  $("#login").hidden = true;
  $("#home").hidden = false;
  $("#switch-user").innerHTML = `<span class="avatar a-${state.me}">J</span>${NAMES[state.me]}<span class="chip-out">Salir</span>`;
  await refresh();
}

async function refresh() {
  try {
    state.rows = await state.store.list();
  } catch {
    $("#list").innerHTML = `<p class="empty"><strong>No se pudieron cargar las cuentas.</strong>Revisa tu conexión y vuelve a abrir la app.</p>`;
    return;
  }
  renderBalance();
  renderList();
}

function renderBalance() {
  const owes = fronts(state.rows);
  const me = state.me, them = other(me);
  $("#f-mine-label").innerHTML = `Le debes a <strong>${NAMES[them]}</strong>`;
  $("#f-theirs-label").innerHTML = `<strong>${NAMES[them]}</strong> te debe`;
  const mine = $("#f-mine"), theirs = $("#f-theirs");
  mine.textContent = fmt(owes[me]);
  theirs.textContent = fmt(owes[them]);
  mine.classList.toggle("neg", owes[me] > 0);
  theirs.classList.toggle("pos", owes[them] > 0);

  const bal = owes[me] - owes[them]; // > 0: yo debo
  const sentence = $("#balance-sentence");
  const amount = $("#balance-amount");
  const settle = $("#settle");
  amount.className = "balance-amount";
  settle.hidden = owes[me] === 0 && owes[them] === 0;
  settle.onclick = () => settleUp(Math.abs(bal));
  if (bal === 0) {
    sentence.textContent = "Balance";
    amount.textContent = "A paz y salvo";
    amount.classList.add("even");
    return;
  }
  sentence.innerHTML = bal > 0 ? `Balance: le debes a <strong>${NAMES[them]}</strong>` : `Balance: <strong>${NAMES[them]}</strong> te debe`;
  amount.classList.add(bal > 0 ? "neg" : "pos");
  amount.textContent = fmt(Math.abs(bal));
}

// Saldar: no es un pago, es una marca que deja las cuentas en cero desde ahora.
async function settleUp(balance) {
  const btn = $("#settle");
  btn.disabled = true;
  try {
    const row = await state.store.add({
      tipo: "saldo", de: state.me, para: other(state.me), monto: balance,
      observacion: null, fecha: today(), creado_por: state.me,
    });
    toast("Cuentas saldadas", () => state.store.remove(row.id).then(refresh));
    await refresh();
  } catch {
    toast("No se pudo saldar. Intenta de nuevo");
  } finally {
    btn.disabled = false;
  }
}

function title(m) {
  const de = NAMES[m.de], para = NAMES[other(m.de)];
  if (m.tipo === "gasto") return `${de} pagó por los dos`;
  if (m.tipo === "deuda") return `${de} le debe a ${para}`;
  if (m.tipo === "saldo") return "Cuentas saldadas";
  return `${de} le pagó a ${para}`;
}

function dayLabel(iso) {
  const d = new Date(iso + "T12:00:00");
  const t = new Date(today() + "T12:00:00");
  const diff = Math.round((t - d) / 864e5);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Ayer";
  return d.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: d.getFullYear() === t.getFullYear() ? undefined : "numeric" });
}

function renderList() {
  const list = $("#list");
  if (!state.rows.length) {
    list.innerHTML = `<div class="empty"><strong>Aún no hay cuentas</strong>Anota el primer gasto con el botón de abajo.</div>`;
    return;
  }
  const rows = [...state.rows].sort((a, b) => (b.fecha + b.creado_en).localeCompare(a.fecha + a.creado_en));
  let html = "", day = null;
  for (const m of rows) {
    if (m.fecha !== day) { day = m.fecha; html += `<p class="day">${dayLabel(day)}</p>`; }
    if (m.tipo === "saldo") {
      html += `<button class="row row-saldo" data-id="${m.id}">
      <span class="avatar avatar-saldo"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span>
      <span class="row-main"><span class="row-title">Cuentas saldadas</span><span class="row-sub">Saldó ${NAMES[m.de]} · todo vuelve a cero</span></span>
      <span class="row-amount">${m.monto ? fmt(m.monto) : ""}</span></button>`;
      continue;
    }
    const sub = m.observacion ? esc(m.observacion) : m.tipo === "gasto" ? `Cada uno ${fmt(m.monto / 2)}` : "Sin observación";
    html += `<button class="row" data-id="${m.id}">
      <span class="avatar a-${m.de}">J</span>
      <span class="row-main"><span class="row-title">${title(m)}</span><span class="row-sub">${sub}</span></span>
      <span class="row-amount">${fmt(m.monto)}</span></button>`;
  }
  list.innerHTML = html;
  list.querySelectorAll(".row").forEach((r) =>
    r.addEventListener("click", () => {
      const m = state.rows.find((x) => x.id === r.dataset.id);
      if (m.tipo === "saldo") return undoSettle(m);
      openSheet({ id: m.id, tipo: m.tipo, de: m.de, digits: String(m.monto), note: m.observacion || "", fecha: m.fecha });
    })
  );
}

async function undoSettle(m) {
  if (!confirm("¿Quitar este saldo? Las cuentas anteriores volverán a contar.")) return;
  try {
    await state.store.remove(m.id);
    const { id, ...rest } = m;
    toast("Saldo quitado", () => state.store.add(rest).then(refresh));
    await refresh();
  } catch {
    toast("No se pudo quitar. Intenta de nuevo");
  }
}

/* ---------- Hoja Anotar ---------- */
const sheet = $("#sheet");

function openSheet(init = {}) {
  state.draft = { tipo: "gasto", de: state.me, digits: "", note: "", fecha: today(), ...init };
  $("#sheet-title").textContent = init.id ? "Editar" : "Anotar";
  $("#sheet-delete").hidden = !init.id;
  $("#note").value = state.draft.note;
  $("#toast").hidden = true;
  sheet.classList.remove("closing");
  sheet.hidden = false;
  document.body.style.overflow = "hidden";
  renderDraft();
}

function closeSheet() {
  sheet.classList.add("closing");
  setTimeout(() => { sheet.hidden = true; sheet.classList.remove("closing"); document.body.style.overflow = ""; }, 180);
  state.draft = null;
}

function setTipo(tipo) {
  const d = state.draft;
  if (d.tipo === tipo) return;
  d.tipo = tipo;
  // Por defecto: en una deuda, el otro me debe a mí; en gasto y pago, lo hice yo.
  d.de = tipo === "deuda" ? other(state.me) : state.me;
  renderDraft();
}

function pill(p) {
  return `<button class="person-pill" type="button" data-swap aria-label="Cambiar persona: ${NAMES[p]}">
    <span class="avatar a-${p}">J</span>${NAMES[p]}<svg class="icon"><use href="#i-swap"/></svg></button>`;
}

function sizeAmount(text) {
  const el = $("#amount");
  const maxSize = window.innerHeight < 700 ? 72 : 88;
  const avail = Math.min(sheet.clientWidth - 56, 424);
  const units = [...text].reduce((a, c) => a + (c === "." ? 0.28 : 0.58), 0) + 0.5; // + "$"
  el.style.setProperty("--size", Math.max(36, Math.min(maxSize, Math.floor(avail / units))) + "px");
}

function renderDraft() {
  const d = state.draft;
  const n = Number(d.digits || 0);

  document.querySelectorAll(".segmented button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.tipo === d.tipo)));

  const text = n.toLocaleString("es-CO");
  $("#amount-digits").textContent = text;
  $("#amount").classList.toggle("is-empty", n === 0);
  sizeAmount(text);

  const para = other(d.de);
  const s = $("#sentence");
  if (d.tipo === "gasto") s.innerHTML = `${pill(d.de)} <span>pagó por los dos</span>`;
  if (d.tipo === "deuda") s.innerHTML = `${pill(d.de)} <span>le debe a</span> ${pill(para)}`;
  if (d.tipo === "pago") s.innerHTML = `${pill(d.de)} <span>le pagó a</span> ${pill(para)}`;
  s.querySelectorAll("[data-swap]").forEach((b) => b.addEventListener("click", () => { d.de = other(d.de); renderDraft(); }));

  const hint = $("#amount-hint");
  if (d.tipo === "gasto") hint.innerHTML = n ? `Cada uno pone <strong>${fmt(n / 2)}</strong>` : "Se divide a la mitad";
  else hint.innerHTML = "&nbsp;";

  const save = $("#save");
  save.disabled = n === 0;
  save.textContent = n ? `${d.id ? "Guardar" : "Anotar"} ${fmt(n)}` : "Escribe el monto";
}

function press(k) {
  const d = state.draft;
  if (!d) return;
  const amount = $("#amount");
  if (k === "del") d.digits = d.digits.slice(0, -1);
  else {
    const next = (d.digits + k).replace(/^0+/, "");
    if (next.length > MAX_DIGITS) {
      amount.classList.remove("shake"); void amount.offsetWidth; amount.classList.add("shake");
      navigator.vibrate?.(30);
      return;
    }
    d.digits = next;
  }
  amount.classList.remove("bump"); void amount.offsetWidth; amount.classList.add("bump");
  renderDraft();
}

$("#keypad").addEventListener("pointerdown", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  e.preventDefault(); // no robar foco ni hacer zoom
  if (document.activeElement === $("#note")) $("#note").blur();
  press(b.dataset.k);
});
// Mantener presionado "borrar" limpia todo
let holdTimer;
$('[data-k="del"]').addEventListener("pointerdown", () => {
  holdTimer = setTimeout(() => { if (state.draft) { state.draft.digits = ""; renderDraft(); } }, 500);
});
["pointerup", "pointerleave", "pointercancel"].forEach((ev) => $('[data-k="del"]').addEventListener(ev, () => clearTimeout(holdTimer)));

document.querySelectorAll(".segmented button").forEach((b) => b.addEventListener("click", () => setTipo(b.dataset.tipo)));
$("#note").addEventListener("input", (e) => (state.draft.note = e.target.value));
$("#note").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });
$("#sheet-close").addEventListener("click", closeSheet);

document.addEventListener("keydown", (e) => {
  if (sheet.hidden || !state.draft) return;
  if (e.key === "Escape") return closeSheet();
  if (document.activeElement === $("#note")) return;
  if (/^[0-9]$/.test(e.key)) { press(e.key); flash(e.key); }
  else if (e.key === "Backspace") { press("del"); flash("del"); }
  else if (e.key === "Enter" && !$("#save").disabled) save();
});
function flash(k) {
  const b = document.querySelector(`[data-k="${k}"]`);
  b?.classList.add("pressed");
  setTimeout(() => b?.classList.remove("pressed"), 120);
}

async function save() {
  const d = state.draft;
  const m = {
    tipo: d.tipo, de: d.de, para: other(d.de), monto: Number(d.digits),
    observacion: d.note.trim() || null, fecha: d.fecha, creado_por: state.me,
  };
  const btn = $("#save");
  btn.disabled = true;
  btn.textContent = "Guardando…";
  try {
    if (d.id) {
      await state.store.update(d.id, m);
      closeSheet();
      toast("Cambios guardados");
    } else {
      const row = await state.store.add(m);
      closeSheet();
      toast(`Anotado ${fmt(m.monto)}`, () => state.store.remove(row.id).then(refresh));
    }
    await refresh();
  } catch {
    btn.disabled = false;
    btn.textContent = "No se pudo guardar. Reintentar";
  }
}
$("#save").addEventListener("click", save);

$("#sheet-delete").addEventListener("click", async () => {
  const d = state.draft;
  const old = state.rows.find((r) => r.id === d.id);
  try {
    await state.store.remove(d.id);
    closeSheet();
    const { id, ...rest } = old; // conserva creado_en para que no salte después de un saldo
    toast("Movimiento eliminado", () => state.store.add(rest).then(refresh));
    await refresh();
  } catch {
    $("#sheet-delete").textContent = "Reintentar";
  }
});

/* ---------- Toast ---------- */
let toastTimer;
function toast(text, undo) {
  const t = $("#toast");
  $("#toast-text").textContent = text;
  const u = $("#toast-undo");
  u.hidden = !undo;
  u.onclick = () => { t.hidden = true; undo?.(); };
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 4000);
}

$("#add").addEventListener("click", () => openSheet());
window.addEventListener("resize", () => state.draft && renderDraft());

/* ---------- Arranque ---------- */
(async function start() {
  try {
    if (CFG.AMPLIFY_BACKEND_URL && CFG.AMPLIFY_BACKEND_KEY) state.store = amplifyStore();
    else if (CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY) state.store = await supabaseStore();
    else state.store = localStore();
  } catch {
    state.store = localStore();
  }
  state.store.subscribe(() => !$("#home").hidden && refresh());
  state.me = whoForPin(LS.get("jujutsu.pin"));
  if (state.me) showHome();
  else showLogin();
})();

