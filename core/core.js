/* Спільний рушій для всіх ігор порталу: вхід, профіль і прогрес, синхронізація з таблицею,
   змійка з гардеробом, заслона при виході з гри. Кожна гра підключає цей файл і додає свої рівні. */
(function () {
"use strict";
const VERSION = "2026.12.17-113";
const API = "https://script.google.com/macros/s/AKfycbzPtRGlYI4osS-xL-J_pAZ2A2HxTWUeuecjy9-13MgAdFIzkDnYuCr1qmLHqZvqWkQMWQ/exec";

// Усі ігри порталу. sheet — назва аркуша з прогресом у таблиці вчительки.
const GAMES = [
  { id: "spysky", title: "Списковий квест", sub: "Python · списки", path: "spysky/", sheet: "Прогрес: Списки", max: 36,
    levelIds: ["index","slices","methods","loops","search","strings","tools","sorting","comprehension","nested","copy","boss"] },
  { id: "python6", title: "Перші кроки в Python", sub: "Python · print, змінні, input", path: "python6/", sheet: "Прогрес: Перші кроки", max: 21,
    levelIds: ["intro","print","math","types","vars","input","final"] },
  { id: "fajly", title: "Файли і папки", sub: "Цифрова грамотність · 5 клас", path: "fajly/", sheet: "Прогрес: Файли", max: 30,
    levelIds: ["basics","names","extlearn","ext","path","shortcuts","actions","explorer","final","hardware"] },
  { id: "klavishi", title: "Гарячі клавіші", sub: "Цифрова грамотність · 5 клас", path: "klavishi/", sheet: "Прогрес: Клавіші", max: 18,
    levelIds: ["copy","edit","files","windows","train","test"] },
  { id: "trenazhery", title: "Тренажери", sub: "Розширення, Провідник і гарячі клавіші · відкриті завжди", path: "trenazhery/", sheet: "Прогрес: Тренажери", max: 42,
    levelIds: ["ext_media", "ext_docs", "ext_exe", "ext_all", "xp_nav", "xp_make", "xp_copy", "xp_bin", "xp_tidy", "k_copy", "k_text", "k_files", "k_win", "k_all"] },
  { id: "robo", title: "Робототехніка", sub: "Arduino Uno R3 · основи, відкриті завжди", path: "robototekhnika/", sheet: "Прогрес: Робототехніка", max: 24,
    levelIds: ["board", "led", "button", "buzzer", "pot", "ldr", "servo", "sonar"] },
  { id: "swift", title: "SwiftUI", sub: "Swift · 8–10 класи, усі рівні відкриті", path: "swiftui/", sheet: "Прогрес: SwiftUI", max: 33,
    levelIds: ["file", "stacks", "mods", "color", "card", "symbols", "vars", "struct", "buttons", "state", "boss"] },
  { id: "flow", title: "Блок-схеми", sub: "Основи програмування · 5 клас", path: "blok-skhemy/", sheet: "Прогрес: Блок-схеми", max: 27,
    levelIds: ["blocks", "rules", "line", "branch", "loops", "t_shape", "t_fill", "t_bug", "boss"] },
  { id: "graphs", title: "Графи", sub: "Python · 10 клас", path: "grafy/", sheet: "Прогрес: Графи", max: 30,
    levelIds: ["basics", "directed", "paths", "edges", "matrix", "adj", "bfs", "dfs", "dijkstra", "boss"] },
  { id: "pybase", title: "Основи Python", sub: "Python · умови, цикли, списки, функції, файли", path: "python-osnovy/", sheet: "Прогрес: Основи Python", max: 27,
    levelIds: ["mathmod", "logic", "ifelse", "while", "for", "lists", "funcs", "files", "boss"] },
  { id: "gamedev", title: "Майстерня ігор", sub: "Розробка ігор · 5 клас", path: "rozrobka-ihor/", sheet: "Прогрес: Майстерня ігор", max: 18,
    levelIds: ["rules", "lives", "goals", "bugs", "runner", "levels"] },
];
GAMES.push({ id: "swiftlab", title: "SwiftUI: практичні", sub: "Swift · практичні в браузері, без Mac", path: "swiftui-praktyka/", sheet: "Прогрес: SwiftUI практичні", max: 33,
  levelIds: ["stacks", "mods", "symbols", "shapes", "card", "views", "state", "input", "lists", "nav", "project"] });
GAMES.push({ id: "rastr", title: "Растрова графіка", sub: "Цифрове мистецтво · 5 клас", path: "rastrova-hrafika/", sheet: "Прогрес: Растрова графіка", max: 21,
  levelIds: ["intro", "pixels", "code", "res", "formats", "photopea", "boss"] });
GAMES.push({ id: "vektor", title: "Векторна графіка", sub: "Цифрове мистецтво · 6 клас", path: "vektorna-hrafika/", sheet: "Прогрес: Векторна графіка", max: 21,
  levelIds: ["vs", "tools", "fill", "order", "nodes", "bool", "boss"] });
GAMES.push({ id: "py6final", title: "Фінальне тестування: лінійні програми", sub: "Python · 6 клас · на оцінку · ~20 хв", path: "python6-final/", sheet: "Прогрес: Фінал Python 6 (не використовується)", max: 0, levelIds: [], exam: true });
GAMES.push({ id: "cg5final", title: "Фінальне змагання", sub: "Цифрова грамотність · 5 клас · на оцінку", path: "tsyfrova-final-5/", sheet: "Прогрес: Фінал ЦГ 5 (не використовується)", max: 0, levelIds: [], exam: true });
GAMES.push({ id: "py8prak", title: "Практична робота: списки", sub: "Python · 8 клас · на оцінку · 35 хв", path: "python-praktychna-8/", sheet: "Прогрес: Практична списки 8 (не використовується)", max: 0, levelIds: [], exam: true });
GAMES.push({ id: "pix", title: "Піксельна малювалка", sub: "Цифрове мистецтво · вільна творчість", path: "pikselna-malyuvalka/", sheet: "Прогрес: Піксельна малювалка", max: 0, levelIds: [], tool: "малюй свій піксель-арт" });
GAMES.push({ id: "roboty", title: "Python-роботи", sub: "Python · настільна гра", path: "python-roboty/", sheet: "Прогрес: Python-роботи", max: 0, levelIds: [], board: "з однокласниками або проти комп'ютера" });
// розділи порталу: на головній — плитки розділів, у розділі — його ігри
const CATS = [
  { id: "python", title: "Python", icon: "🐍", games: ["python6", "py6final", "pybase", "spysky", "graphs", "roboty", "py8prak"] },
  { id: "swift", title: "Swift", icon: "🍎", games: ["swift", "swiftlab"] },
  { id: "prog", title: "Основи програмування", icon: "🧩", games: ["flow"] },
  { id: "gamedev", title: "Розробка ігор", icon: "🎮", games: ["gamedev"] },
  { id: "digital", title: "Цифрова грамотність", icon: "💻", games: ["fajly", "klavishi", "trenazhery", "cg5final"] },
  { id: "art", title: "Цифрове мистецтво", icon: "🎨", games: ["rastr", "vektor", "pix"] },
  { id: "robo", title: "Робототехніка", icon: "🤖", games: ["robo"] },
];
GAMES.forEach(g => { const c = CATS.find(c => c.games.includes(g.id)); g.cat = c ? c.id : "other"; });

// ---------- утиліти ----------
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const md = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtTime = ms => { const t = Math.round(ms / 1000), m = Math.floor(t / 60), sec = t % 60; return m ? `${m} хв ${sec} с` : `${sec} с`; };
const starStr = (n, cls) => `<span class="${cls}">${[1, 2, 3].map(k => `<span class="${k <= n ? "on" : ""}">★</span>`).join("")}</span>`;
const app = () => document.getElementById("app");
const $ = s => app().querySelector(s);
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };

// ---------- сховище: профіль (змійка, спільна для всіх ігор) + прогрес кожної гри ----------
const SKEY = "kv-session", DKEY = "kv-store";
const PROFILE_KEYS = ["name", "skin", "acc", "ach", "bought"];
// поля старого формату «Спискового квесту», які тепер живуть у профілі
const splitLegacy = old => {
  const profile = {}, game = {};
  Object.entries(old || {}).forEach(([k, v]) => { if (PROFILE_KEYS.includes(k)) profile[k] = v; else if (k !== "owner" && k !== "all") game[k] = v; });
  profile.updatedAt = old && old.updatedAt || 0;
  return { profile, game };
};
let store = lsGet(DKEY);
let session = lsGet(SKEY);
// переїзд зі старої гри: ключі spyskovyi-kvest-*
if (!store) {
  const old = lsGet("spyskovyi-kvest-v1");
  if (old && old.stars) { const sp = splitLegacy(old); store = { owner: old.owner || null, profile: sp.profile, games: { spysky: sp.game } }; }
}
if (!session) { session = lsGet("spyskovyi-kvest-session"); if (session) lsSet(SKEY, session); }
const blankStore = () => ({ owner: null, profile: {}, games: {} });
// як підписувати запити: ключ сесії від таблиці (новий скрипт) або PIN (старий скрипт, доки його не оновили)
const creds = () => session.token ? { login: session.login, token: session.token } : { login: session.login, pin: session.pin };
if (!store) store = blankStore();
function fixStore() {
  store.profile = store.profile || {}; store.games = store.games || {};
  const p = store.profile; p.skin = p.skin || "classic"; p.acc = p.acc || "none"; p.name = p.name || "Пітоша"; p.ach = p.ach || {}; p.bought = Array.isArray(p.bought) ? p.bought : []; p.mix = p.mix && typeof p.mix === "object" ? p.mix : {};
  // прибрана з крамниці паляниця: повертаємо байти, якщо хтось устиг купити
  if (p.bought.includes("palianytsia")) { p.bought = p.bought.filter(x => x !== "palianytsia"); p.spent = Math.max(0, (p.spent || 0) - 20); }
}
fixStore();
// ---------- тема: світла за замовчуванням, темна — за вимикачем; вибір живе в профілі учня ----------
function applyTheme() { document.documentElement.dataset.theme = store.profile.theme === "dark" ? "dark" : "light"; }
applyTheme();
function toggleTheme() {
  store.profile.theme = store.profile.theme === "dark" ? "light" : "dark";
  applyTheme(); save("profile");
  const b = document.getElementById("themesw"); if (b) b.outerHTML = themeBtn(); bindTheme();
}
const themeSwitch = () => themeBtn() + (isNySeason() ? nyBtn() : "");
const nyBtn = () => `<button class="nysw ${store.profile.nyOff ? "off" : ""}" id="nysw" type="button" title="${store.profile.nyOff ? "Увімкнути сніг і гірлянду" : "Вимкнути сніг і гірлянду"}" aria-label="Сніг і гірлянда">❄</button>`;
const themeBtn = () => { const dark = store.profile.theme === "dark";
  return `<button class="lightsw ${dark ? "off" : "on"}" id="themesw" type="button" aria-pressed="${dark}" title="${dark ? "Увімкнути світло (світла тема)" : "Вимкнути світло (темна тема)"}" aria-label="${dark ? "Увімкнути світлу тему" : "Увімкнути темну тему"}"><span class="plate"><span class="rocker"></span></span></button>`; };
function bindTheme() { const b = document.getElementById("themesw"); if (b) b.onclick = toggleTheme;
  const n = document.getElementById("nysw"); if (n) n.onclick = () => { nyToggle(); }; }
const gameData = id => { const g = store.games[id] = store.games[id] || {}; g.stars = g.stars || {}; return g; };
const profile = () => store.profile;
let currentGame = null; // id гри на цій сторінці (null — портал)
let gameSummary = null; // функція гри: що записати в її аркуш
function persist() { lsSet(DKEY, store); }
// save(): після будь-якої зміни прогресу чи профілю
function save(part) {
  const now = Date.now();
  if (part === "profile" || !currentGame) store.profile.updatedAt = now;
  if (currentGame) gameData(currentGame).updatedAt = now;
  if (part === "both") store.profile.updatedAt = now;
  persist(); scheduleSync();
}
const totalStars = () => Object.values(store.games).reduce((s, g) => s + Object.values((g && g.stars) || {}).reduce((a, b) => a + b, 0), 0);

// ---------- зв'язок з таблицею ----------
let offline = false;
let serverV = +(lsGet("kv-server-v") || 1);   // 2 — новий скрипт таблиці (кілька ігор)
async function api(body) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), redirect: "follow" });
  return r.json();
}
// вхід: якщо таблиця зайнята чи зв'язок зірвався, пробуємо ще кілька разів з паузою
const pause = ms => new Promise(ok => setTimeout(ok, ms));
async function apiRetry(body, onWait) {
  for (let i = 0; ; i++) {
    let r = null;
    try { r = await api(body); } catch (e) { if (i >= 3) throw e; }
    if (r && (r.ok || r.error !== "сервер зайнятий")) return r;
    if (i >= 3) return r || { ok: false, error: "сервер зайнятий" };
    if (onWait) onWait(i + 1);
    await pause(1500 + Math.random() * 2500 * (i + 1));
  }
}
// лідерборд: зірки учнів (без учителів) — рахує скрипт таблиці
let leadersCache = null;
async function leaders(force) {
  if (!session || offline) return { ok: false, error: "offline" };
  if (!force && leadersCache && Date.now() - leadersCache.t < 60000) return leadersCache.r;
  try { const r = await api(Object.assign({ action: "leaders" }, creds())); if (r.ok) leadersCache = { t: Date.now(), r }; return r; }
  catch (e) { return { ok: false, error: "net" }; }
}
function payload() {
  const body = Object.assign({ action: "save", v: 2, profile: store.profile, resetSeen: store.resetSeen || 0 }, creds());
  if (currentGame) {
    const G = GAMES.find(g => g.id === currentGame), g = gameData(currentGame), s = gameSummary ? gameSummary(g) : {};
    Object.assign(s, { snake: store.profile.name, skin: store.profile.skin, acc: store.profile.acc });
    body.game = { id: currentGame, sheet: G.sheet, data: g, summary: s };
  }
  return body;
}
let syncTimer = null, syncing = false, dirty = false, again = false;
function scheduleSync(now) {
  if (!session || offline) return;
  if (serverV < 2 && !currentGame) return;   // старий скрипт уміє зберігати лише прогрес гри
  dirty = true;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, now ? 0 : 1500);
}
async function syncNow() {
  if (!session || offline || !dirty) return;
  if (syncing) { again = true; return; }
  syncing = true; dirty = false; again = false;
  setSync("saving");
  let failed = false, why = "";
  try {
    const r = await api(payload());
    if (!r.ok) { failed = true; why = r.error || "server"; }
  } catch (e) { failed = true; why = "network"; }
  syncing = false;
  // учительку обнулила прогрес або вхід відкликано: дані цього браузера більше не зберігаємо
  if (why === "reset" || why === "auth") { lsDel(DKEY); if (why === "auth") { session = null; lsDel(SKEY); } location.reload(); return; }
  if (failed) { dirty = true; setSync("fail", why); syncTimer = setTimeout(syncNow, 5000 + Math.random() * 6000); }
  else if (again || dirty) { dirty = true; syncTimer = setTimeout(syncNow, 300); }
  else setSync("ok");
}
let syncState = "ok", syncWhy = "";
function syncLabel() {
  if (!session || offline) return "";
  if (syncState === "saving") return `<span class="sync saving">Зберігаю…</span>`;
  if (syncState === "fail") return `<span class="sync fail">Не збережено${syncWhy === "network" ? ": немає зв'язку з таблицею" : syncWhy ? ": " + esc(syncWhy) : ""}. Спробую ще раз</span>`;
  return `<span class="sync ok">Збережено ✓</span>`;
}
function setSync(st, why) { syncState = st; syncWhy = why || ""; document.querySelectorAll(".syncbox").forEach(el => { el.innerHTML = syncLabel(); }); }
function beacon() {
  if (!dirty || !session || offline || !navigator.sendBeacon) return;
  try { navigator.sendBeacon(API, new Blob([JSON.stringify(payload())], { type: "text/plain;charset=utf-8" })); } catch (e) {}
}
window.addEventListener("pagehide", beacon);
document.addEventListener("visibilitychange", () => { if (document.hidden) beacon(); });

// ---------- зведення даних з таблиці й браузера ----------
const mx = (a, b) => { const o = Object.assign({}, b || {}); Object.entries(a || {}).forEach(([k, v]) => { o[k] = Math.max(v, o[k] || 0); }); return o; };
function mergeGame(local, remote) {
  if (!remote) return local || {};
  if (!local) return remote;
  const newer = (local.updatedAt || 0) > (remote.updatedAt || 0) ? local : remote;
  const m = Object.assign({}, newer);
  m.stars = mx(local.stars, remote.stars);
  m.attempts = mx(local.attempts, remote.attempts);
  m.lvLeaves = mx(local.lvLeaves, remote.lvLeaves);
  ["leaves", "bytes", "awayMs", "peeks", "mouseOut", "secSum", "secN"].forEach(k => { m[k] = Math.max(local[k] || 0, remote[k] || 0); });
  return m;
}
function mergeProfile(local, remote) {
  if (!remote) return local || {};
  if (!local) return remote;
  const newer = (local.updatedAt || 0) > (remote.updatedAt || 0) ? local : remote;
  const m = Object.assign({}, newer);
  m.ach = Object.assign({}, remote.ach || {}, local.ach || {});
  m.bought = [...new Set([...(remote.bought || []), ...(local.bought || [])])];   // куплене не зникає
  // серія: беремо ту, де останній день пізніший (або довша, якщо день той самий)
  const a = remote.streak || {}, b = local.streak || {};
  m.streak = (a.last || "") > (b.last || "") ? a : (b.last || "") > (a.last || "") ? b : ((a.n || 0) >= (b.n || 0) ? a : b);
  m.streak = Object.assign({}, m.streak, { best: Math.max(a.best || 0, b.best || 0, m.streak.n || 0) });
  m.bonus = Math.max(remote.bonus || 0, local.bonus || 0);
  m.fine = Math.max(remote.fine || 0, local.fine || 0);
  m.daily = (remote.daily || "") > (local.daily || "") ? remote.daily : local.daily;   // день, за який уже дали байти за вогник
  m.spent = Math.max(remote.spent || 0, local.spent || 0);
  // ім'я змійки — те, яке змінили пізніше (учень у гардеробі або вчителька в таблиці)
  // збережені ігри з пісочниці: кожну беремо за її власним часом збереження
  const sa = remote.sandbox || {}, sb = local.sandbox || {}, sm = {};
  ["adv", "run", "swift", "flow", "pix"].forEach(k => { const x = sa[k], y = sb[k]; const v = !x ? y : !y ? x : (x.at || 0) >= (y.at || 0) ? x : y; if (v) sm[k] = v; });
  if (Object.keys(sm).length) m.sandbox = sm;
  if ((remote.nameAt || 0) || (local.nameAt || 0)) { const src = (remote.nameAt || 0) >= (local.nameAt || 0) ? remote : local; m.name = src.name; m.nameAt = src.nameAt; }
  return m;
}
// r — відповідь сервера на вхід (новий скрипт: profile + games; старий: data + levels + bytes)
function applyServer(r) {
  serverV = r.v >= 2 ? 2 : 1; lsSet("kv-server-v", serverV);
  const mine = store.owner === session.login;
  if (!mine && store.owner) store = blankStore();               // браузер іншого учня
  // учителька обнулила прогрес: усе, що лежить у браузері, викидаємо й беремо лише таблицю
  if ((r.resetAt || 0) > (store.resetSeen || 0)) { store = blankStore(); store.resetSeen = r.resetAt; }
  const before = JSON.stringify(store);
  let remoteProfile = r.profile || null;
  const remoteGames = {};
  if (r.games) Object.entries(r.games).forEach(([id, x]) => { remoteGames[id] = x; });
  else if ("data" in r) remoteGames.spysky = { data: r.data, levels: r.levels, bytes: r.bytes };   // старий скрипт
  Object.entries(remoteGames).forEach(([id, x]) => {
    let data = x && x.data;
    if (data && (data.name || data.skin || data.acc || data.ach)) {   // старий формат: профіль усередині гри
      const sp = splitLegacy(data); data = sp.game;
      if (!remoteProfile) remoteProfile = sp.profile; else remoteProfile.ach = Object.assign({}, sp.profile.ach || {}, remoteProfile.ach || {});
    }
    const merged = mergeGame(store.games[id], data);
    merged.stars = merged.stars || {};
    // ручні зміни вчительки в колонках рівнів (лише збільшення)
    const G = GAMES.find(g => g.id === id);
    if (x && x.levels && G && G.levelIds) x.levels.forEach((v, i) => { const lid = G.levelIds[i], n = Math.min(3, Math.max(0, Math.round(v))); if (lid && n > (merged.stars[lid] || 0)) merged.stars[lid] = n; });
    if (x && x.bytes > (merged.bytes || 0)) merged.bytes = x.bytes;
    store.games[id] = merged;
  });
  store.profile = mergeProfile(store.profile, remoteProfile);
  store.owner = session.login;
  fixStore(); applyTheme();
  const changed = JSON.stringify(store) !== before;
  persist();
  // зберігаємо лише якщо щось справді змінилось (або новий скрипт ще не має профілю), щоб не затерти ручні зміни вчительки
  if (changed || (r.v >= 2 && !r.profile)) { dirty = true; scheduleSync(true); }
  return changed;
}
// ---------- байти за вогник: коли серію продовжено (перший пройдений рівень за день) ----------
// серія 1 день — 1 байт, 2 дні — 2 байти … від 5 днів — 5 байтів щодня. p.daily — день, за який байти вже дали.
const DAILY_MAX = 5;
function dailyPopup(n, add) {
  let g = document.getElementById("daily");
  if (!g) { g = document.createElement("div"); g.id = "daily"; g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); document.body.appendChild(g); }
  g.innerHTML = `<div class="dailycard">
    <div class="dflame">🔥</div>
    <h2>Вогник горить: ${n} ${daysWord(n)} поспіль!</h2>
    <p class="dplus">+${add} ${bytesWord(add)}</p>
    <p>Це байти за вогник: серію продовжено, і вона триває вже ${n} ${daysWord(n)}. За кожен день серії дають стільки байтів, скільки в ній днів${n >= DAILY_MAX ? ` — але не більше ${DAILY_MAX}. У тебе вже максимум!` : `, але не більше ${DAILY_MAX}.`}</p>
    <p class="status">${n >= DAILY_MAX ? "Пройди рівень і завтра — знову отримаєш +" + DAILY_MAX + "." : "Пройди рівень і завтра — отримаєш +" + Math.min(n + 1, DAILY_MAX) + "."}</p>
    <button class="btn" id="daily-ok">Дякую!</button>
  </div>`;
  const close = () => { g.remove(); document.removeEventListener("keydown", esc1); };
  const esc1 = e => { if (e.key === "Escape" || e.key === "Enter") close(); };
  document.addEventListener("keydown", esc1);
  g.onclick = e => { if (e.target === g) close(); };
  document.getElementById("daily-ok").onclick = close;
  document.getElementById("daily-ok").focus();
  // байти на сторінці (якщо показані) оновлюються при наступному перемальовуванні; тут — одразу
  document.querySelectorAll("[data-bytes]").forEach(el => el.textContent = bytesLeft());
}
const loginBody = (login, pin) => Object.assign({ action: "login", v: 2, games: GAMES.map(g => ({ id: g.id, sheet: g.sheet, title: g.title })) }, pin != null ? { login, pin } : creds());
let access = lsGet("kv-access");

// ---------- вхід ----------
// opts.onReady — що показати після входу; opts.title/eyebrow — заголовок екрана входу
let bootOpts = {};
function renderLogin(msg) {
  app().innerHTML = `<div class="whoami">${themeSwitch()}</div><div class="center login">
    <div class="eyebrow">${esc(bootOpts.eyebrow || "Python, цифрова грамотність і не тільки")}</div>
    <h1 class="logintitle">${esc(bootOpts.title || "ІТ-квести")}</h1>
    ${snakeSVG({ len: 5, cls: "big", skin: "classic", acc: "none" })}
    <form id="lf" class="loginform" autocomplete="off">
      <label class="answer-label" for="lg">Логін</label>
      <input type="text" id="lg" autocapitalize="off" spellcheck="false" placeholder="наприклад, prizvyshche.i" required>
      <label class="answer-label" for="pn">PIN</label>
      <input type="text" id="pn" inputmode="numeric" maxlength="8" placeholder="4 цифри" required>
      <div id="lmsg" class="status">${msg ? esc(msg) : "Логін і PIN дає вчителька."}</div>
      <div class="row"><button class="btn" id="lgo" type="submit">Увійти</button><span id="lalt"></span></div>
    </form>
    <div class="version">версія ${VERSION}</div>
  </div>`;
  bindTheme();
  $("#lf").addEventListener("submit", async e => {
    e.preventDefault();
    const login = $("#lg").value.trim().toLowerCase(), pin = $("#pn").value.trim();
    if (!login || !pin) return;
    $("#lgo").disabled = true; $("#lmsg").textContent = "Перевіряю…";
    try {
      const r = await apiRetry(loginBody(login, pin), () => { $("#lmsg").textContent = "Багато учнів входять одночасно. Пробую ще раз…"; });
      if (!r.ok) { $("#lgo").disabled = false; $("#lmsg").textContent = r.error === "too_many" ? "Забагато невдалих спроб. Вхід під цим логіном заблоковано на 15 хвилин — якщо забув PIN, спитай у вчительки." : r.error === "auth" || !r.error ? "Невірний логін або PIN. Перевір і спробуй ще раз." : r.error === "сервер зайнятий" ? "Зараз дуже багато учнів входять одночасно. Зачекай хвилинку і натисни «Увійти» ще раз." : "Таблиця відповіла помилкою: " + r.error; return; }
      session = r.token ? { login, token: r.token, name: r.name, cls: r.cls } : { login, pin, name: r.name, cls: r.cls };
      lsSet(SKEY, session);
      access = r.access || null; lsSet("kv-access", access);
      applyServer(r);
      bootOpts.onReady();
    } catch (err) {
      $("#lgo").disabled = false;
      $("#lmsg").textContent = "Не вдалося з'єднатися з сервером. Перевір інтернет і спробуй ще раз.";
      $("#lalt").innerHTML = `<button class="link" type="button" id="off">Грати без збереження</button>`;
      $("#off").onclick = () => { offline = true; bootOpts.onReady(); };
    }
  });
  $("#lg").focus();
}
// boot: показує екран входу або одразу гру; onRefresh — перемалювати, якщо з таблиці прийшли нові дані
async function boot(opts) {
  bootOpts = opts;
  if (!session) return renderLogin();
  if (store.owner === session.login) opts.onReady(); else app().innerHTML = `<div class="center"><p class="status">Завантажую твій прогрес…</p></div>`;
  try {
    const r = await apiRetry(loginBody(session.login, session.token ? null : session.pin));
    if (!r.ok && r.error === "auth") { session = null; lsDel(SKEY); return renderLogin("Вхід застарів. Увійди ще раз."); }
    if (!r.ok) throw new Error(r.error || "server");
    session.name = r.name; session.cls = r.cls;
    // старий запис сесії з PIN: сервер видав ключ — PIN у браузері більше не тримаємо
    if (r.token) { session.token = r.token; delete session.pin; }
    lsSet(SKEY, session);
    access = r.access || null; lsSet("kv-access", access);
    const changed = applyServer(r);
    if (opts.isIdle()) opts.onReady(changed);
  } catch (e) {
    if (store.owner === session.login) { if (opts.isIdle()) opts.onReady(); }
    else renderLogin("Не вдалося з'єднатися з сервером.");
  }
}
// підтягнути свіжий профіль із таблиці (для сторінок без boot, як-от пісочниця)
async function pull() {
  if (!session || offline) return false;
  try { const r = await api(loginBody(session.login, session.token ? null : session.pin)); if (!r.ok) return false; applyServer(r); return true; } catch (e) { return false; }
}
// довільний запит до таблиці від імені учня (галерея пісочниці тощо)
async function call(action, body) {
  if (!session) return { ok: false, error: "login" };
  try { return await api(Object.assign({ action }, creds(), body || {})); } catch (e) { return { ok: false, error: "net" }; }
}
function logout() {
  if (dirty) syncNow();
  if (session && session.token) api(Object.assign({ action: "logout" }, creds())).catch(() => {});   // ключ цього браузера більше не діє
  session = null; offline = false;
  lsDel(SKEY); lsDel(DKEY); lsDel("kv-access");
  store = blankStore(); fixStore();
  renderLogin();
}
// рядок «хто увійшов» для шапки
function whoami() {
  return `<div class="whoami">${themeSwitch()}${session ? `<span class="syncbox">${syncLabel()}</span><span>${esc(session.name)}${session.cls ? " · " + esc(session.cls) : ""}</span><button class="link" id="logout">Вийти</button>` : offline ? `<span>Гра без збереження</span><button class="link" id="logout">Увійти</button>` : ""}</div>`;
}
function bindWhoami() { const b = $("#logout"); if (b) b.onclick = logout; bindTheme(); }

// ---------- змійка ----------
const N = 5;
const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const h = x => [1, 3, 5].map(k => parseInt(x.substr(k, 2), 16)); const A = h(a), B = h(b); return "rgb(" + A.map((v, k) => Math.round(v + (B[k] - v) * t)).join(",") + ")"; };
const SKINS = [
  { id: "classic", name: "Класика", need: 0, col: () => "#3fae6b" },
  { id: "white", name: "Біла", need: 1, col: () => "#f7f8fa", idx: "#7a8291", head: "#ffffff" },
  { id: "loaf", name: "Батон", need: 2, col: () => "#d9a35b", rx: 9,
    seg: (x, y) => `<path d="M${x + 5} ${y + 5} l5 -10 M${x + 12} ${y + 5} l5 -10" stroke="#f6d9a2" stroke-width="2.4" stroke-linecap="round"/>` },
  { id: "sky", name: "Небо", need: 4, col: () => "#3d8bfd" },
  { id: "sausage", name: "Сосиска", need: 6, col: () => "#e07a6e", rx: 11,
    seg: (x, y, i) => (i > 0 ? `<path d="M${x + 23} ${y - 4} v8" stroke="#7a4a2a" stroke-width="2.2" stroke-linecap="round"/>` : "") + `<path d="M${x + 5} ${y - 6} q6 -3 12 0" stroke="rgba(255,255,255,.45)" stroke-width="2" fill="none" stroke-linecap="round"/>` },
  { id: "sunset", name: "Захід сонця", need: 9, col: i => mix("#ff4f7b", "#ffa53d", i / N) },
  { id: "melon", name: "Кавун", need: 11, col: () => "#2f8f3a", idx: "rgba(255,255,255,.8)",
    seg: (x, y) => `<path d="M${x + 7} ${y - 10} v20 M${x + 15} ${y - 10} v20" stroke="#1b5e25" stroke-width="2.6"/>`,
    head: "#ff5a63", headStroke: "#2f8f3a",
    headDeco: (hx, hy) => [[6, -7], [8, 5], [31, -8], [5, -1]].map(([dx, dy]) => `<ellipse cx="${hx + dx}" cy="${hy + dy}" rx="1.3" ry="2" fill="#1b1b1b"/>`).join("") },
  { id: "night", name: "Нічна", need: 15, col: () => "#4b3a8f", idx: "rgba(255,255,255,.75)",
    seg: (x, y) => `<circle cx="${x + 4.5}" cy="${y - 6.5}" r="1.2" fill="#fff"/><circle cx="${x + 18}" cy="${y + 6.5}" r="1" fill="#fff"/>` },
  { id: "train", name: "Потяг", need: 17, col: () => "#5b7bd5", rx: 3, idx: "#1b2a55",
    seg: (x, y) => `<rect x="${x + 4}" y="${y - 7}" width="14" height="9" rx="2" fill="#dbe7ff"/><circle cx="${x + 6}" cy="${y + 11}" r="3.2" fill="#222"/><circle cx="${x + 16}" cy="${y + 11}" r="3.2" fill="#222"/>` + `<path d="M${x + 22} ${y + 3} h4" stroke="#444" stroke-width="2"/>`,
    head: "#d64545", headRx: 5,
    headDeco: (hx, hy, acc) => (acc === "none" ? `<rect x="${hx + 22}" y="${hy - 23}" width="7" height="10" fill="#333"/><circle cx="${hx + 26}" cy="${hy - 28}" r="3.4" fill="#cfd5df" opacity=".9"/><circle cx="${hx + 20}" cy="${hy - 32}" r="2.6" fill="#cfd5df" opacity=".7"/>` : "") + `<circle cx="${hx + 8}" cy="${hy + 15}" r="3.6" fill="#222"/><circle cx="${hx + 26}" cy="${hy + 15}" r="3.6" fill="#222"/>` },
  { id: "cheese", name: "Сирна", need: 21, col: () => "#f5c84c", idx: "#8a6510",
    seg: (x, y) => `<circle cx="${x + 5}" cy="${y - 5}" r="2.2" fill="#d9a92a"/><circle cx="${x + 17}" cy="${y + 5}" r="3" fill="#d9a92a"/><circle cx="${x + 6}" cy="${y + 7}" r="1.5" fill="#d9a92a"/>`,
    headDeco: (hx, hy) => `<circle cx="${hx + 6}" cy="${hy + 6}" r="2.6" fill="#d9a92a"/><circle cx="${hx + 9}" cy="${hy - 9}" r="1.6" fill="#d9a92a"/>` },
  { id: "gold", name: "Золота", need: 24, col: () => "#e0aa2b",
    seg: (x, y) => `<rect x="${x + 4}" y="${y - 8}" width="5" height="3" rx="1.5" fill="rgba(255,255,255,.6)"/>` },
  { id: "sock", name: "Шкарпетка", need: 27, col: i => (i % 2 ? "#fdfdfd" : "#ff6b6b"), rx: 5,
    seg: (x, y) => `<path d="M${x + 1} ${y - 6} h20" stroke="#3d8bfd" stroke-width="2"/>`, head: "#ff6b6b",
    headDeco: (hx, hy) => `<path d="M${hx + 1} ${hy + 9} h32" stroke="#3d8bfd" stroke-width="2"/>` },
  { id: "rocket", name: "Ракета", need: 30, col: () => "#e9eef6", rx: 4, idx: "#1b2a55",
    seg: (x, y, i) => `<rect x="${x}" y="${y - 2}" width="22" height="4" fill="#e8483f"/>`
      + (i === N - 1 ? `<path d="M${x + 2} ${y - 11} L${x - 6} ${y - 19} L${x + 10} ${y - 11} Z M${x + 2} ${y + 11} L${x - 6} ${y + 19} L${x + 10} ${y + 11} Z" fill="#e8483f"/><g class="flame"><path d="M${x} ${y - 6} Q${x - 14} ${y} ${x} ${y + 6} Z" fill="#ffb02e"/><path d="M${x} ${y - 3} Q${x - 8} ${y} ${x} ${y + 3} Z" fill="#fff3b0"/></g>` : ""),
    head: "#e9eef6", headRx: 8,
    headDeco: (hx, hy) => `<path d="M${hx + 30} ${hy - 13} Q${hx + 46} ${hy - 6} ${hx + 48} ${hy} Q${hx + 46} ${hy + 6} ${hx + 30} ${hy + 13} Z" fill="#e8483f" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/><rect x="${hx}" y="${hy + 7}" width="30" height="3" fill="#e8483f"/>` },
  // за байти
  // шкільна форма А+ (для всіх, без зірок і байтів)
  { id: "aplus", name: "Форма А+", need: 0, col: () => "#c8102e", idx: "#fff", head: "#c8102e",
    seg: (x, y) => `<circle cx="${x + 11}" cy="${y - 6.5}" r="1.3" fill="#d9dbe0"/><circle cx="${x + 11}" cy="${y + 7}" r="1.3" fill="#d9dbe0"/>`,
    headDeco: (hx, hy) => `<text x="${hx + 6}" y="${hy + 12}" font-family="Georgia, 'Times New Roman', serif" font-size="9" fill="#fff" opacity=".9">A<tspan font-size="6" dy="-3.5">+</tspan></text>` },
  { id: "tartan", name: "Шотландка А+", need: 0, col: () => "#b3122a", idx: "#fff", head: "#b3122a",
    seg: (x, y) => `<g opacity=".85"><path d="M${x + 1} ${y - 4} h20 M${x + 1} ${y + 5} h20" stroke="#1f5a3a" stroke-width="3.2"/><path d="M${x + 7} ${y - 10} v20 M${x + 15} ${y - 10} v20" stroke="#1f5a3a" stroke-width="3.2" opacity=".75"/><path d="M${x + 1} ${y + .5} h20 M${x + 11} ${y - 10} v20" stroke="#1d2a5c" stroke-width="1"/><path d="M${x + 1} ${y + 8.5} h20" stroke="#f0d04a" stroke-width=".8"/></g>` },
  { id: "battery", name: "Батарейка", price: 25, col: () => "#2b2f36", idx: "#fff", head: "#2b2f36", rx: 4,
    seg: (x, y, i) => `<rect x="${x + 15}" y="${y - 11}" width="7" height="22" rx="2" fill="#e0a526"/><rect x="${x + 22}" y="${y - 3.5}" width="2.5" height="7" rx="1" fill="#c48d17"/><text x="${x + 18.5}" y="${y + 3}" text-anchor="middle" font-size="7" font-weight="900" fill="#2b2f36">+</text><rect x="${x + 2.5}" y="${y + 6}" width="11" height="2.6" rx="1" fill="${["#3ddc6a", "#3ddc6a", "#ffd24d", "#ffd24d", "#ff5a4d"][i] || "#3ddc6a"}"/>` },
  { id: "tiger67", name: "Тигр 67", price: 35, col: () => "#f39a1e", idx: "#7a3d00", head: "#f39a1e",
    seg: (x, y) => `<g font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="10" fill="#3a1f05" opacity=".55"><text x="${x + 2}" y="${y - 2}" transform="rotate(-14 ${x + 5} ${y - 5})">6</text><text x="${x + 14}" y="${y + 10}" transform="rotate(-14 ${x + 17} ${y + 7})">7</text></g>`,
    headDeco: (hx, hy) => `<g font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="8" fill="#3a1f05"><text x="${hx + 3}" y="${hy + 12}" transform="rotate(-14 ${hx + 6} ${hy + 9})">6</text><text x="${hx + 27}" y="${hy + 12}" transform="rotate(-14 ${hx + 30} ${hy + 9})">7</text></g>` },
  // скін за малюнком учня: світна зелена планета з кільцем у космосі
  { id: "fayniks", name: "Файнікс", price: 30, col: () => "#35e07f", idx: "#0b3b2a", head: "#35e07f", rx: 11, headStroke: "#9dffc8",
    seg: (x, y) => `<circle cx="${x + 8}" cy="${y - 4}" r="5" fill="#d8ffe9" opacity=".55"/>`,
    // кільце планети малюємо поверх форми блоку, щоб воно не обрізалось
    segOver: (x, y, i) => `<ellipse cx="${x + 11}" cy="${y}" rx="14.5" ry="4.2" transform="rotate(-22 ${x + 11} ${y})" fill="none" stroke="#5dffa4" stroke-width="2" opacity=".9"/>${i % 2 ? `<circle cx="${x + 2}" cy="${y - 14}" r=".9" fill="#7dffb6"/>` : `<circle cx="${x + 21}" cy="${y + 13}" r=".9" fill="#7dffb6"/>`}`,
    headDeco: (hx, hy) => `<circle cx="${hx + 9}" cy="${hy - 7}" r="5" fill="#d8ffe9" opacity=".5"/>` },
  { id: "trash", name: "Смітник", price: 25, col: () => "#8d96a3", idx: "#2b2f36", head: "#7b8491", rx: 4,
    seg: (x, y) => `<path d="M${x + 5} ${y - 8} v16 M${x + 11} ${y - 8} v16 M${x + 17} ${y - 8} v16" stroke="#6b7380" stroke-width="2"/><rect x="${x - 1}" y="${y - 12}" width="24" height="4" rx="2" fill="#6b7380"/>`,
    headDeco: (hx, hy) => `<rect x="${hx - 2}" y="${hy - 18}" width="38" height="7" rx="3" fill="#5e6673" stroke="#454b55" stroke-width="1"/><rect x="${hx + 12}" y="${hy - 23}" width="10" height="5" rx="2" fill="none" stroke="#454b55" stroke-width="2"/><path d="M${hx + 3} ${hy + 4} l3 3 l-3 0" stroke="#3ddc6a" stroke-width="1.6" fill="none"/>` },
  { id: "crow", name: "Ворон", price: 25, col: () => "#1d2230", idx: "#9fb0d6", head: "#161a25",
    seg: (x, y) => `<path d="M${x + 1} ${y + 2} q5 6 10 0 q5 6 10 0 M${x + 1} ${y - 5} q5 6 10 0 q5 6 10 0" stroke="#3b4a72" stroke-width="1.6" fill="none"/><path d="M${x + 3} ${y - 9} q6 -3 12 0" stroke="#5c6f9e" stroke-width="1.2" fill="none" opacity=".7"/>`,
    headDeco: (hx, hy) => `<path d="M${hx + 32} ${hy - 1} L${hx + 45} ${hy + 3} L${hx + 32} ${hy + 7} Z" fill="#f2b33d" stroke="#b37a12" stroke-width="1" stroke-linejoin="round"/><path d="M${hx + 32} ${hy + 3} L${hx + 44} ${hy + 3}" stroke="#b37a12" stroke-width=".8"/><path d="M${hx + 6} ${hy - 14} q3 -7 8 -6 q-1 4 -3 6" fill="#161a25" stroke="#3b4a72" stroke-width="1"/>` },
  // секрет: понад 40 байтів за один рівень у піщану бурю
  { id: "sandgiant", name: "Піщаний велетень", ach: "dune", secret: true, col: i => mix("#d9a55b", "#b97a35", i / N), idx: "#5a3410", head: "#c98a42", rx: 9,
    seg: (x, y) => `<path d="M${x + 2} ${y - 6} q9 -4 18 0 M${x + 2} ${y} q9 -4 18 0 M${x + 2} ${y + 6} q9 -4 18 0" stroke="#8e5a22" stroke-width="1.4" fill="none" opacity=".75"/><circle cx="${x + 4}" cy="${y - 13}" r=".9" fill="#e8c48a"/><circle cx="${x + 19}" cy="${y + 13}" r="1.1" fill="#e8c48a"/>`,
    headDeco: (hx, hy) => `<path d="M${hx + 3} ${hy - 10} q14 -5 28 0" stroke="#8e5a22" stroke-width="1.4" fill="none" opacity=".75"/><circle cx="${hx + 31}" cy="${hy + 10}" r="1" fill="#e8c48a"/>` },
  { id: "neon", name: "Неон", price: 40, col: () => "#141826", idx: "#39ff14", head: "#141826", headStroke: "#39ff14",
    seg: (x, y) => `<rect x="${x + 2.5}" y="${y - 8.5}" width="17" height="17" rx="5" fill="none" stroke="#39ff14" stroke-width="1.6"/>` },
  { id: "zebra", name: "Зебра", price: 60, col: () => "#fafafa", idx: "#1b1b1b",
    seg: (x, y) => `<path d="M${x + 5} ${y - 11} q3 11 -1 22 M${x + 12} ${y - 11} q-3 11 1 22 M${x + 18} ${y - 11} q3 11 -1 22" stroke="#1b1b1b" stroke-width="2.4" fill="none"/>` },
  { id: "galaxy", name: "Галактика", price: 100, col: i => mix("#2a1b5c", "#7b2ff7", i / N), idx: "rgba(255,255,255,.8)", head: "#22164d",
    seg: (x, y) => `<circle cx="${x + 5}" cy="${y - 6}" r="1.1" fill="#fff"/><circle cx="${x + 17}" cy="${y - 2}" r="1.4" fill="#ffe27a"/><circle cx="${x + 8}" cy="${y + 7}" r="0.9" fill="#fff"/>`,
    headDeco: (hx, hy) => `<circle cx="${hx + 7}" cy="${hy + 8}" r="1.3" fill="#fff"/><circle cx="${hx + 30}" cy="${hy - 9}" r="1.1" fill="#ffe27a"/>` },
  // секрет: пройти рівень у зорепад. Голова — Сонце, кожен блок — планета по порядку від Сонця
  { id: "solar", name: "Сонячна система", ach: "starfall", secret: true, rx: 11,
    col: i => ["#a8a39d", "#e6c27a", "#2f80d8", "#cf5a33", "#d9a068", "#e8d197", "#86dbe3", "#3d5fd9"][i % 8],
    idx: "#2b2b2b", head: "#ffbf1f", headStroke: "#ff8a00",
    seg: (x, y, i) => { const k = i % 8, c = x + 11;
      if (k === 0) return `<circle cx="${c - 4}" cy="${y - 3}" r="2" fill="#8a857e"/><circle cx="${c + 4}" cy="${y + 4}" r="1.5" fill="#8a857e"/>`;
      if (k === 2) return `<path d="M${c - 8} ${y - 3} q4 -6 9 -2 q2 4 -3 6 q-4 1 -6 -4 Z M${c + 2} ${y + 3} q5 -1 6 3 q-3 4 -7 1 Z" fill="#3fae5a"/><path d="M${c - 6} ${y - 9} q6 -2 12 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`;
      if (k === 3) return `<circle cx="${c + 3}" cy="${y - 3}" r="2.4" fill="#a8401f"/><circle cx="${c - 4}" cy="${y + 4}" r="1.6" fill="#a8401f"/>`;
      if (k === 4) return `<path d="M${x} ${y - 6} h22 M${x} ${y - 1} h22 M${x} ${y + 5} h22" stroke="#b07440" stroke-width="2.2"/><ellipse cx="${c + 4}" cy="${y + 2}" rx="3.4" ry="2" fill="#c2552e"/>`;
      if (k === 5) return `<path d="M${x} ${y - 3} h22 M${x} ${y + 3} h22" stroke="#cdb06b" stroke-width="1.6"/>`;
      if (k === 7) return `<path d="M${x} ${y - 2} h22" stroke="#2f4bb8" stroke-width="2.4"/><circle cx="${c + 3}" cy="${y + 4}" r="2" fill="#20348a"/>`;
      return ""; },
    // кільце Сатурна — поверх форми блоку, щоб не обрізалось
    segOver: (x, y, i) => i % 8 === 5 ? `<ellipse cx="${x + 11}" cy="${y}" rx="16" ry="4" transform="rotate(-18 ${x + 11} ${y})" fill="none" stroke="#c9a85a" stroke-width="2.2"/>` : "",
    headDeco: (hx, hy) => Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6, cx = hx + 17, r1 = 19, r2 = k % 2 ? 23 : 26;
      return `<path d="M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(hy + r1 * Math.sin(a)).toFixed(1)} L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(hy + r2 * Math.sin(a)).toFixed(1)}" stroke="#ffb000" stroke-width="2.4" stroke-linecap="round"/>`; }).join("") },
  // секрет: правильна відповідь богу-змійці
  { id: "god", name: "Бог-змійка", ach: "god", secret: true, col: i => mix("#fff3b0", "#f2b705", i / N), idx: "#7a5200", head: "#ffe27a", headStroke: "#d99a00",
    seg: (x, y) => `<path d="M${x + 11} ${y - 6} l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6 Z" fill="#fffbe6" opacity=".9"/>`,
    headDeco: (hx, hy) => `<ellipse cx="${hx + 17}" cy="${hy - 21}" rx="12" ry="3.6" fill="none" stroke="#ffd23d" stroke-width="2.6"/><ellipse cx="${hx + 17}" cy="${hy - 21}" rx="12" ry="3.6" fill="none" stroke="#fff6c4" stroke-width="1"/>` },
  { id: "rainbow", name: "Веселка", need: 33, col: i => `hsl(${(i * 62 + 330) % 360} 72% 55%)` },
  { id: "glitch", name: "Глітч", ach: "fail", col: () => "#1a1a1a", idx: "#39ff14", jitter: true,
    seg: () => "", head: "#1a1a1a",
    headDeco: (hx, hy) => `<text x="${hx + 3}" y="${hy + 12}" font-family="monospace" font-size="6" fill="#39ff14">ERR</text>` },
  // папір і олівець: пом'ятий аркуш, контур ніби обведений олівцем двічі
  { id: "paper", name: "Олівець на папері", price: 35, col: () => "#f7f2e4", idx: "#555", head: "#f7f2e4",
    seg: (x, y, i) => `<path d="M${x + [3, 6, 2, 8, 4, 5][i % 6]} ${y - 11} L${x + 11} ${y - 1} L${x + [19, 16, 21, 14, 18, 20][i % 6]} ${y + 11} M${x} ${y + [2, -4, 5, -2, 3, -5][i % 6]} L${x + 9} ${y + 1} L${x + 22} ${y - [3, 6, 1, 4, 7, 2][i % 6]}" stroke="#d9d0bc" stroke-width=".9" fill="none"/><path d="M${x + 2} ${y + 9} l5 -5 M${x + 2} ${y + 6} l5 -5 M${x + 4} ${y + 10} l5 -5" stroke="#9a9a9a" stroke-width=".6"/>`,
    segOver: (x, y, i, shape) => shapeEl(shape, x + .9, y - 11.6, 7, `fill="none" stroke="#4d4d4d" stroke-width=".9" opacity=".75"`) + shapeEl(shape, x - .7, y - 10.3, 7, `fill="none" stroke="#5c5c5c" stroke-width=".7" opacity=".55"`),
    headDeco: (hx, hy) => `<rect x="${hx + 1.2}" y="${hy - 14.8}" width="33" height="28.6" rx="11" fill="none" stroke="#4d4d4d" stroke-width=".8" opacity=".6"/><path d="M${hx + 4} ${hy - 9} L${hx + 14} ${hy - 2} L${hx + 9} ${hy + 12} M${hx + 22} ${hy - 14} L${hx + 25} ${hy - 5}" stroke="#d9d0bc" stroke-width=".9" fill="none"/>` },
  // ---------- новорічна колекція (ny: true — показуємо окремим розділом гардероба) ----------
  { id: "nysweater", name: "Новорічний светр", ny: true, need: 0, col: () => "#c62828", idx: "#fff", head: "#c62828",
    seg: (x, y) => `<path d="M${x} ${y - 6} l2.75 -3 2.75 3 2.75 -3 2.75 3 2.75 -3 2.75 3 2.75 -3 2.75 3" stroke="#fff" stroke-width="1.5" fill="none"/>${[3, 8.3, 13.7, 19].map(d => `<circle cx="${x + d}" cy="${y + 8}" r="1.2" fill="#fff"/>`).join("")}<path d="M${x} ${y + 5} h22" stroke="#1f7a43" stroke-width="1.3"/>` },
  { id: "candy", name: "Льодяник", ny: true, price: 25, col: () => "#fbfbfb", idx: "#b71c1c", head: "#fbfbfb", headStroke: "#e53935",
    seg: (x, y) => nyClip(x, y - 11, 22, 22, 7, nyStripes(x, y - 11, 22, 22, 11, "#e53935", 4.2)),
    headDeco: (hx, hy) => nyClip(hx, hy - 14, 34, 28, 11, nyStripes(hx, hy - 14, 34, 28, 13, "#e53935", 4)) },
  { id: "snowman", name: "Сніговик", ny: true, price: 30, col: () => "#ffffff", idx: "#5b6b80", head: "#ffffff", rx: 11,
    seg: (x, y, i) => i % 2 ? `<circle cx="${x + 11}" cy="${y - 6}" r="1.8" fill="#2b2f36"/>` : `<circle cx="${x + 11}" cy="${y + 8}" r="1.8" fill="#2b2f36"/>`,
    headDeco: (hx, hy) => `<path d="M${hx + 31} ${hy - 1} L${hx + 46} ${hy + 1.5} L${hx + 31} ${hy + 4} Z" fill="#ff8a1c" stroke="#d96a00" stroke-width="1" stroke-linejoin="round"/>` },
  { id: "gingerbread", name: "Пряник", ny: true, price: 25, col: () => "#b8692a", idx: "#fff3e0", head: "#a85d22", rx: 9,
    seg: (x, y, i) => `<path d="M${x + 2} ${y - 7} l3 -2.6 3 2.6 3 -2.6 3 2.6 3 -2.6 3 2.6 M${x + 2} ${y + 7} l3 2.6 3 -2.6 3 2.6 3 -2.6 3 2.6 3 -2.6" stroke="#fffaf0" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x + 18}" cy="${y}" r="1.7" fill="${["#e53935", "#43a047", "#1e88e5"][i % 3]}"/>`,
    headDeco: (hx, hy) => `<path d="M${hx + 5} ${hy - 9} l3.2 -2.6 3.2 2.6 3.2 -2.6 3.2 2.6 3.2 -2.6 3.2 2.6 3.2 -2.6 3.2 2.6" stroke="#fffaf0" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
  { id: "nytree", name: "Ялинка", ny: true, price: 30, col: () => "#1f8f4e", idx: "#e8fff0", head: "#1b7d44",
    seg: (x, y, i) => `<path d="M${x - 2} ${y - 3} q6.5 7 13 0 q6.5 7 13 0" stroke="#ffd43b" stroke-width="1.2" fill="none"/>${[[4.5, 1.6], [17.5, 1.6]].map(([dx, dy], k) => `<circle class="tw" style="animation-delay:-${((i * 2 + k) * .37).toFixed(2)}s" cx="${x + dx}" cy="${y + dy}" r="2.1" fill="${NY_LIGHTS[(i * 2 + k) % 4]}"/>`).join("")}<path d="M${x + 3} ${y - 8} l2 2 2 -2 M${x + 14} ${y + 9} l2 -2 2 2" stroke="#46b874" stroke-width="1.2" fill="none"/>`,
    headDeco: (hx, hy, acc) => String(acc).split(",").some(a => SLOT[a] === "hat") ? "" : `<polygon class="tw big" points="${starPts(hx + 17, hy - 21, 5, 8, 3.6)}" fill="#ffd43b" stroke="#c79a12" stroke-width="1" stroke-linejoin="round"/>` },
  { id: "nygift", name: "Подарунок", ny: true, price: 35, rx: 3, col: i => ["#e53935", "#1e88e5", "#43a047", "#8e44ad", "#f39c12"][i % 5], idx: "#fff", head: "#e53935", headRx: 6,
    seg: (x, y) => `<rect x="${x + 14}" y="${y - 11}" width="4" height="22" fill="#ffd43b"/><rect x="${x}" y="${y - 8}" width="22" height="4" fill="#ffd43b"/>`,
    headDeco: (hx, hy, acc) => `<rect x="${hx + 4}" y="${hy - 14}" width="4" height="28" fill="#ffd43b"/>` + (String(acc).split(",").some(a => SLOT[a] === "hat") ? "" : `<path d="M${hx + 17} ${hy - 14} q-11 -10 -12 -2 q1 5 12 2 Z M${hx + 17} ${hy - 14} q11 -10 12 -2 q-1 5 -12 2 Z" fill="#ffd43b" stroke="#c79a12" stroke-width="1"/><circle cx="${hx + 17}" cy="${hy - 14}" r="2.4" fill="#f2b705"/>`) },
  { id: "santa", name: "Санта Клаус", ny: true, price: 35, col: () => "#d32f2f", idx: "#fff", head: "#f5c6a5", headStroke: "#d9a27f",
    seg: (x, y, i) => `<rect x="${x}" y="${y + 7.5}" width="22" height="3.5" fill="#fff"/><rect x="${x}" y="${y + 4}" width="22" height="3.5" fill="#222"/>${i % 2 ? "" : `<rect x="${x + 15}" y="${y + 3.2}" width="5" height="5" rx=".8" fill="none" stroke="#ffcc33" stroke-width="1.3"/>`}<rect x="${x}" y="${y - 11}" width="22" height="3" fill="#fff" opacity=".9"/>`,
    headDeco: (hx, hy, acc) => {
      const hat = String(acc).split(",").some(a => SLOT[a] === "hat") ? "" : `<path d="M${hx + 3} ${hy - 12} Q${hx + 10} ${hy - 32} ${hx + 25} ${hy - 29} Q${hx + 34} ${hy - 27} ${hx + 39} ${hy - 19} L${hx + 31} ${hy - 12} Z" fill="#d32f2f" stroke="#9a1b1b" stroke-width="1.2" stroke-linejoin="round"/><rect x="${hx}" y="${hy - 15}" width="35" height="6.5" rx="3.2" fill="#fff" stroke="#dfe3e8"/><circle cx="${hx + 39}" cy="${hy - 19}" r="4.2" fill="#fff" stroke="#dfe3e8"/>`;
      return hat + `<g fill="#fff" stroke="#dfe3e8" stroke-width="1">${[[9, 9, 4.5], [14, 13, 5.5], [21, 15, 6], [28, 13, 5.5], [33, 9, 4.5], [18, 19, 4.5], [25, 19, 4.3]].map(([dx, dy, r]) => `<circle cx="${hx + dx}" cy="${hy + dy}" r="${r}"/>`).join("")}</g><path d="M${hx + 21} ${hy + 5} q-5 -3 -9 1 q4 3 9 -1 q5 -3 9 1 q-4 3 -9 -1 Z" fill="#fff" stroke="#dfe3e8"/><circle cx="${hx + 30}" cy="${hy + 1}" r="2.6" fill="#f08a8a"/>`;
    } },
  { id: "krampus", name: "Крампус", ny: true, price: 35, col: i => mix("#2a1d17", "#4a3326", i / N), idx: "#e8d5c4", head: "#2e1f19", headStroke: "#120b08",
    seg: (x, y, i) => `<path d="M${x + 2} ${y - 9} l2 4 2 -4 M${x + 10} ${y - 9} l2 4 2 -4 M${x + 17} ${y - 9} l2 4 2 -4 M${x + 4} ${y + 9} l2 -4 2 4 M${x + 13} ${y + 9} l2 -4 2 4" stroke="#6b4c3a" stroke-width="1.1" fill="none"/>${i % 2 ? `<ellipse cx="${x + 5}" cy="${y + 7}" rx="3" ry="1.9" fill="none" stroke="#9aa3ad" stroke-width="1.3"/><ellipse cx="${x + 11}" cy="${y + 7}" rx="3" ry="1.9" fill="none" stroke="#b9c1ca" stroke-width="1.3"/><ellipse cx="${x + 17}" cy="${y + 7}" rx="3" ry="1.9" fill="none" stroke="#9aa3ad" stroke-width="1.3"/>` : ""}`,
    headDeco: (hx, hy, acc) => (String(acc).split(",").some(a => SLOT[a] === "hat") ? "" : `<g fill="none" stroke="#c9b48f" stroke-width="3.2" stroke-linecap="round"><path d="M${hx + 8} ${hy - 12} C${hx - 2} ${hy - 22} ${hx + 2} ${hy - 32} ${hx + 9} ${hy - 30} C${hx + 14} ${hy - 28} ${hx + 11} ${hy - 22} ${hx + 7} ${hy - 23}"/><path d="M${hx + 26} ${hy - 12} C${hx + 36} ${hy - 22} ${hx + 32} ${hy - 32} ${hx + 25} ${hy - 30} C${hx + 20} ${hy - 28} ${hx + 23} ${hy - 22} ${hx + 27} ${hy - 23}"/></g>`)
      + `<path d="M${hx + 26} ${hy + 8} q2 9 -1 13 q-2 3 -3 -1 q1 -6 0 -12 Z" fill="#e53950" stroke="#a51a30" stroke-width=".8"/><path d="M${hx + 21} ${hy + 8} l1.4 3.4 1.4 -3.4 M${hx + 29} ${hy + 8} l1.4 3.4 1.4 -3.4" fill="#fff" stroke="#fff" stroke-width=".8"/>` },
  // оригінальний персонаж: буркотун, який не любить свят
  { id: "frostgrump", name: "Сніговий буркотун", ny: true, price: 30, grump: true, col: i => mix("#9fc7e8", "#cfe6f7", i / N), idx: "#2b4a66", head: "#a9cdea", headStroke: "#5f8fb5",
    seg: (x, y) => `<path d="M${x + 3} ${y + 11} l1.5 5 1.5 -5 M${x + 10} ${y + 11} l1.8 7 1.8 -7 M${x + 17} ${y + 11} l1.3 4 1.3 -4" fill="#e9f6ff" stroke="#8fb9db" stroke-width=".8" stroke-linejoin="round"/><circle cx="${x + 6}" cy="${y - 6}" r="1" fill="#fff"/><circle cx="${x + 16}" cy="${y - 4}" r="1.2" fill="#fff"/>`,
    headDeco: (hx, hy) => `<path d="M${hx + 10} ${hy - 13} L${hx + 19} ${hy - 9} M${hx + 30} ${hy - 13} L${hx + 22} ${hy - 9}" stroke="#2b4a66" stroke-width="2.4" stroke-linecap="round"/><path d="M${hx + 6} ${hy + 14} l1.5 5 1.5 -5 M${hx + 13} ${hy + 14} l1.5 4 1.5 -4" fill="#e9f6ff" stroke="#8fb9db" stroke-width=".8"/>` },
  // лише з льодяникового дощу: друга правильна відповідь під дощем
  { id: "swirl", name: "Карамельний вихор", ny: true, ach: "candyrain2", rx: 11, col: i => ["#ff6fae", "#7ad3ff", "#ffd43b", "#69f0ae", "#b388ff"][i % 5], idx: "#fff", head: "#ff6fae",
    seg: (x, y) => `<path d="M${x + 5} ${y} a6 6 0 1 1 12 0 a4.5 4.5 0 1 1 -9 0 a3 3 0 1 1 6 0" stroke="#fff" stroke-width="1.7" fill="none" opacity=".9"/>`,
    headDeco: (hx, hy) => `<path d="M${hx + 3} ${hy + 6} a4 4 0 1 1 8 0 a3 3 0 1 1 -6 0 a1.8 1.8 0 1 1 3.6 0" stroke="#fff" stroke-width="1.5" fill="none" opacity=".9"/>` },
  // секрет: вийти з рівня 10 разів, а потім неправильно відповісти дияволу на всі три питання
  { id: "devilskin", name: "Диявол", ach: "devilskin", secret: true, col: i => mix("#6e0a10", "#d42a2a", i / N), idx: "#ffd6d6", head: "#c62828", headStroke: "#6e0a10",
    seg: (x, y) => `<path d="M${x + 2} ${y - 6} l2.5 -3.5 2.5 3.5 M${x + 15} ${y - 6} l2.5 -3.5 2.5 3.5 M${x + 3} ${y + 10} l2 -3 2 3 M${x + 15} ${y + 10} l2 -3 2 3" stroke="#ff8a65" stroke-width="1.2" fill="none" stroke-linejoin="round" opacity=".85"/>`,
    headDeco: (hx, hy, acc) => (String(acc).split(",").some(a => SLOT[a] === "hat") ? "" : `<g fill="#2b0306" stroke="#000" stroke-width=".8" stroke-linejoin="round"><path d="M${hx + 7} ${hy - 12} Q${hx + 2} ${hy - 20} ${hx + 6} ${hy - 26} Q${hx + 9} ${hy - 18} ${hx + 12} ${hy - 13} Z"/><path d="M${hx + 25} ${hy - 13} Q${hx + 28} ${hy - 18} ${hx + 31} ${hy - 26} Q${hx + 35} ${hy - 20} ${hx + 30} ${hy - 12} Z"/></g>`)
      + `<path d="M${hx + 22} ${hy + 8} l1.5 3.5 1.5 -3.5 M${hx + 27} ${hy + 8} l1.5 3.5 1.5 -3.5" fill="#fff" stroke="#fff" stroke-width=".8"/>` },
  // секрет: пройти рівень без помилок на зимових канікулах
  { id: "aurora", name: "Північне сяйво", ny: true, ach: "winter", secret: true, col: i => mix("#1de9b6", "#7c4dff", i / N), idx: "#fff", head: "#14204a", headStroke: "#1de9b6",
    seg: (x, y, i) => `<path d="M${x} ${y - 4} q5.5 -5 11 0 t11 0" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none"/><path d="M${x} ${y + 4} q5.5 -5 11 0 t11 0" stroke="rgba(255,255,255,.3)" stroke-width="1.3" fill="none"/>`,
    headDeco: (hx, hy) => `<circle cx="${hx + 6}" cy="${hy - 8}" r="1" fill="#fff"/><circle cx="${hx + 30}" cy="${hy + 9}" r="1.2" fill="#b9fff0"/><circle cx="${hx + 8}" cy="${hy + 9}" r=".9" fill="#fff"/>` },
];
// фон «Затишний вечір»: камін з вогнем ліворуч, ялинка праворуч, гірлянда згори, тепле світло
function cozyBg(W) {
  const flames = `<g class="cz-fire"><path d="M9 60 Q5 51 10 46 Q11 51 14 49 Q13 42 19 38 Q18 46 23 47 Q27 44 26 40 Q32 47 29 60 Z" fill="#ff8a1c"/><path d="M13 60 Q11 54 15 51 Q16 54 18 53 Q19 48 22 47 Q22 52 25 54 Q27 57 25 60 Z" fill="#ffd43b"/></g>`;
  const fire = `<rect x="0" y="22" width="40" height="44" fill="#a4503a"/>${[28, 36, 44, 52, 60].map((y, r) => Array.from({ length: 4 }, (_, k) => `<rect x="${(r % 2 ? -6 : 0) + k * 12 + .5}" y="${y - 6}" width="11" height="7" fill="none" stroke="#7c3a2a" stroke-width="1"/>`).join("")).join("")}`
    + `<path d="M5 66 V40 Q19 30 34 40 V66 Z" fill="#2b1a14"/>${flames}<rect x="6" y="60" width="28" height="3" rx="1.5" fill="#6d4c2f"/>`;
  const mantel = `<rect x="-2" y="18" width="44" height="6" rx="2" fill="#6d4c2f"/><path d="M9 24 v7 q0 4 4 4 h3 v-4 h-2 v-7 Z" fill="#e53935"/><rect x="8" y="23" width="6.5" height="3" fill="#fff"/><path d="M27 24 v7 q0 4 4 4 h3 v-4 h-2 v-7 Z" fill="#43a047"/><rect x="26" y="23" width="6.5" height="3" fill="#fff"/>`;
  const tx = W - 13, tree = `<rect x="${tx - 2.5}" y="56" width="5" height="8" fill="#7a4a24"/><polygon points="${tx},10 ${tx - 9},26 ${tx + 9},26" fill="#1f8f4e"/><polygon points="${tx},18 ${tx - 11},38 ${tx + 11},38" fill="#1b7d44"/><polygon points="${tx},30 ${tx - 13},57 ${tx + 13},57" fill="#176b3a"/>`
    + `<polygon points="${starPts(tx, 10, 5, 4.6, 2)}" fill="#ffd43b"/>${[[-4, 23], [5, 33], [-6, 41], [6, 49], [-1, 52], [1, 29]].map(([dx, y], k) => `<circle class="tw" style="animation-delay:-${(k * .5).toFixed(1)}s" cx="${tx + dx}" cy="${y}" r="1.9" fill="${NY_LIGHTS[k % 4]}"/>`).join("")}`;
  const lights = `<path d="M44 3 ${Array.from({ length: 6 }, (_, k) => { const a = 44 + k * (W - 74) / 6, b = a + (W - 74) / 6; return `Q${(a + b) / 2} 11 ${b} 3`; }).join(" ")}" stroke="#4a5a4a" stroke-width="1" fill="none"/>`
    + Array.from({ length: 6 }, (_, k) => `<circle class="tw" style="animation-delay:-${(k * .4).toFixed(1)}s" cx="${44 + (k + .5) * (W - 74) / 6}" cy="8.5" r="1.8" fill="${NY_LIGHTS[k % 4]}"/>`).join("");
  const id = "cz" + Math.random().toString(36).slice(2, 8);
  return `<g class="sbg bg-cozy"><clipPath id="${id}"><rect x="0" y="0" width="${W}" height="66" rx="10"/></clipPath><clipPath id="${id}f"><rect x="0" y="22" width="40" height="44"/></clipPath><g clip-path="url(#${id})"><rect x="0" y="0" width="${W}" height="66" fill="#fff1dc" opacity=".55"/><ellipse cx="20" cy="58" rx="40" ry="14" fill="#ffb74d" opacity=".25"/>${lights}<g clip-path="url(#${id}f)">${fire}</g>${mantel}${tree}</g></g>`;
}
// для новорічних скінів: смужки під 45° у прямокутнику і обрізання по формі з заокругленням
const NY_LIGHTS = ["#ff5252", "#ffd43b", "#40c4ff", "#69f0ae"];
function nyStripes(x0, y0, w, h, step, col, sw) {
  let d = "";
  for (let c = step / 2; c < w + h; c += step) d += `M${(x0 + Math.max(0, c - h)).toFixed(1)} ${(y0 + Math.min(c, h)).toFixed(1)} L${(x0 + Math.min(c, w)).toFixed(1)} ${(y0 + Math.max(0, c - w)).toFixed(1)} `;
  return `<path d="${d}" stroke="${col}" stroke-width="${sw}"/>`;
}
function nyClip(x, y, w, h, rx, inner) {
  const id = "nyc" + Math.random().toString(36).slice(2, 8);
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
}
const ACCS = [
  { id: "none", name: "Без нічого", need: 0 },
  { id: "moustache", name: "Вуса", need: 1 },
  { id: "glasses", name: "Окуляри", need: 3 },
  { id: "catears", name: "Котячі вушка", need: 5 },
  { id: "cap", name: "Кепка", need: 7 },
  { id: "cowboy", name: "Ковбойський капелюх", need: 9 },
  { id: "scarf", name: "Шарф", need: 12 },
  { id: "propeller", name: "Шапка з пропелером", need: 14 },
  { id: "phones", name: "Навушники", need: 19 },
  { id: "duck", name: "Каченя", need: 22 },
  { id: "horn", name: "Ріжок єдинорога", need: 25 },
  { id: "crown", name: "Корона", need: 30 },
  { id: "halo", name: "Німб", ach: "perfect" },
  { id: "pot", name: "Каструля", ach: "peek" },
  { id: "devil", name: "Роги диявола", ach: "lastdeath", secret: true },
  { id: "wings", name: "Крила янгола", ach: "angel", secret: true },
  { id: "devilwings", name: "Крила диявола", price: 35 },
  { id: "cattail", name: "Котячий хвостик", price: 20 },
  { id: "teleport", name: "Телепорт", price: 40 },
  // за байти
  { id: "bow", name: "Бантик", price: 15 },
  { id: "flower", name: "Квітка", price: 25 },
  { id: "pirate", name: "Пов'язка пірата", price: 35 },
  { id: "wizard", name: "Капелюх чарівника", price: 60 },
  { id: "bearhood", name: "Капюшон-ведмедик", price: 45 },
  { id: "gasmask", name: "Протигаз", price: 50 },
  { id: "balaclava", name: "Балаклава", price: 30 },
  { id: "sunhood", name: "Соняшниковий капюшон", price: 10 },
  { id: "glasses67", name: "Очі 6 і 7", price: 25 },
  { id: "badgeaplus", name: "Значок А+", need: 0 },
  { id: "polo", name: "Комірець поло", need: 0 },
  { id: "iron", name: "Паяльник", price: 25 },
  { id: "hat67", name: "Шапка 67", price: 20 },
  { id: "loafhat", name: "Батон на голові", ach: "loafhat", secret: true },
  // відкривається, коли куплено обидві речі
  { id: "starry", name: "Зоряний шлях", combo: ["galaxy", "star"] },
  // новорічна колекція
  { id: "nyhat", name: "Новорічна шапка", ny: true, need: 0 },
  { id: "antlers", name: "Оленячі роги", ny: true, price: 25 },
  { id: "rednose", name: "Червоний носик", ny: true, price: 10 },
  { id: "earmuffs", name: "Хутряні навушники", ny: true, price: 20 },
  { id: "garland", name: "Гірлянда", ny: true, price: 30 },
  { id: "snowflake", name: "Сніжинка", ny: true, price: 10 },
  { id: "bauble", name: "Ялинкова кулька", ny: true, price: 15 },
  { id: "nyscarf", name: "Смугастий шарф", ny: true, price: 15 },
  { id: "beard", name: "Борода Санти", ny: true, price: 20 },
];
// місце аксесуара: з одного місця можна вдягти лише одну річ, з різних — скільки завгодно
const SLOT = { cap: "hat", cowboy: "hat", propeller: "hat", crown: "hat", horn: "hat", halo: "hat", pot: "hat", loafhat: "hat", devil: "hat", wizard: "hat", duck: "hat", catears: "hat", bearhood: "hat", sunhood: "hat", hat67: "hat", glasses67: "eyes",
  glasses: "eyes", pirate: "eyes", moustache: "face", gasmask: "face", balaclava: "mask", scarf: "neck", devilwings: "back", cattail: "tail", teleport: "portal", polo: "neck", badgeaplus: "decor", iron: "tool", phones: "ears", bow: "decor", flower: "decor", wings: "back", starry: "sky",
  nyhat: "hat", antlers: "antlers", rednose: "nose", earmuffs: "ears", garland: "garland", snowflake: "decor", bauble: "tail", nyscarf: "neck", beard: "beard" };
const SLOT_NAME = { hat: "на голову", eyes: "на очі", face: "на обличчя", neck: "на шию", ears: "навушники", decor: "прикраса", tool: "паяє хвіст", tail: "хвостик", portal: "ефект", back: "на спину", sky: "зорі", antlers: "роги", nose: "на ніс", mask: "на голову (під шапку)", garland: "на тіло", beard: "борода" };
const accList = () => String(store.profile.acc || "").split(",").map(x => x.trim()).filter(x => x && x !== "none");
const hasAcc = id => accList().includes(id);
const ACH = { fail: "Лишитися без хвоста", perfect: "Пройти рівень без жодної помилки", peek: "Підглянути розв'язок задачі", lastdeath: "", loafhat: "", angel: "", dune: "", starfall: "", god: "", winter: "", candyrain: "Правильно відповісти під льодяниковим дощем", candyrain2: "Двічі правильно відповісти під льодяниковим дощем", devilskin: "" };
// зимові канікули: 24 грудня — 11 січня (для секрету «Північне сяйво»)
const isWinterBreak = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 24) || (d.getMonth() === 0 && d.getDate() <= 11);
// новорічний сезон на порталі: сніг і гірлянда з 25 листопада до 15 січня
const isNySeason = (d = new Date()) => (d.getMonth() === 10 && d.getDate() >= 25) || d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 15);
// ---------- байти ----------
const BYTES_PERFECT = 5;
// fine — байти, які забрав диявол (лише росте; при злитті беремо більше значення, як і для bonus)
const bytesEarned = () => Object.values(store.games).reduce((s, g) => s + ((g && g.bytes) || 0), 0) + (store.profile.bonus || 0) - (store.profile.fine || 0);
// ---------- щоденна серія: дні поспіль, коли пройдено хоча б один рівень ----------
const STREAK_EVERY = 7, STREAK_BONUS = 10;   // кожен 7-й день серії — +10 байтів
const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d); };
const streakNow = () => { const st = store.profile.streak || {}; return st.last === dayStr() || st.last === yesterday() ? (st.n || 0) : 0; };
const streakDoneToday = () => (store.profile.streak || {}).last === dayStr();
function streakTouch() {   // викликається, коли рівень пройдено; повертає {n, grew, bonus}
  const p = store.profile, st = p.streak || {}, today = dayStr();
  if (st.last === today) return { n: st.n, grew: false, bonus: 0 };
  const n = st.last === yesterday() ? (st.n || 0) + 1 : 1;
  const bonus = n % STREAK_EVERY === 0 ? STREAK_BONUS : 0;
  p.streak = { last: today, n, best: Math.max(st.best || 0, n) };
  if (bonus) p.bonus = (p.bonus || 0) + bonus;
  // байти за вогник — раз на день, коли серія продовжується
  let daily = 0;
  if (p.daily !== today) { daily = Math.min(n, DAILY_MAX); p.daily = today; p.bonus = (p.bonus || 0) + daily; setTimeout(() => dailyPopup(n, daily), 1200); }
  save("profile");
  return { n, grew: true, bonus, daily };
}
const daysWord = n => { n = Math.abs(n) % 100; const d = n % 10; return n > 10 && n < 20 ? "днів" : d === 1 ? "день" : d >= 2 && d <= 4 ? "дні" : "днів"; };
const streakBadge = (stacked) => { const n = streakNow(), today = streakDoneToday();
  // як у TikTok: вогник сірий, поки сьогодні не пройдено жодного рівня, і кольоровий після
  const tip = today ? "Серію сьогодні вже продовжено!" : n ? "Пройди сьогодні хоча б один рівень, щоб серія не згасла" : "Пройди рівень, щоб почати серію";
  if (stacked) return `<span class="streak st ${today ? "today" : ""}" title="${tip}"><b><span class="flame">🔥</span> ${n}</b><span>${daysWord(n)} поспіль</span></span>`;
  return `<span class="streak ${today ? "today" : ""}" title="${tip}"><span class="flame">🔥</span><b>${n}</b> ${daysWord(n)} поспіль</span>`; };
// анімації змійки (видно на великій змійці: головна сторінка, гардероб)
// форма блоків змійки (голова лишається з обличчям)
const SHAPES = [
  { id: "square", name: "Квадратики", need: 0 },
  { id: "circle", name: "Кружечки", price: 10 },
  { id: "diamond", name: "Ромбики", price: 15 },
  { id: "hexagon", name: "Шестикутники", price: 15 },
  { id: "heart", name: "Сердечка", price: 20 },
  { id: "star", name: "Зірочки", price: 25 },
];
// фігура в квадраті 22×22 з лівим верхнім кутом (x, y): атрибути заливки й обведення передаються готовими
function shapeEl(kind, x, y, rx, attrs) {
  const cx = x + 11, cy = y + 11, pts = arr => arr.map(([a, b]) => `${(cx + a).toFixed(1)},${(cy + b).toFixed(1)}`).join(" ");
  const poly = (n, r1, r2, rot) => pts(Array.from({ length: n * (r2 ? 2 : 1) }, (_, k) => { const r = r2 && k % 2 ? r2 : r1, a = rot + k * Math.PI * 2 / (n * (r2 ? 2 : 1)); return [r * Math.cos(a), r * Math.sin(a)]; }));
  if (kind === "circle") return `<circle cx="${cx}" cy="${cy}" r="11.5" ${attrs}/>`;
  if (kind === "diamond") return `<polygon points="${pts([[0, -13], [13, 0], [0, 13], [-13, 0]])}" stroke-linejoin="round" ${attrs}/>`;
  if (kind === "hexagon") return `<polygon points="${poly(6, 12.5, 0, 0)}" stroke-linejoin="round" ${attrs}/>`;
  if (kind === "star") return `<polygon points="${poly(5, 14, 7.5, -Math.PI / 2)}" stroke-linejoin="round" ${attrs}/>`;
  if (kind === "heart") return `<path d="M${cx} ${cy + 11} C${cx - 16} ${cy + 1} ${cx - 12} ${cy - 15} ${cx} ${cy - 6} C${cx + 12} ${cy - 15} ${cx + 16} ${cy + 1} ${cx} ${cy + 11} Z" stroke-linejoin="round" ${attrs}/>`;
  return `<rect x="${x}" y="${y}" width="22" height="22" rx="${rx}" ${attrs}/>`;
}
// яка голова в змійки
const HEADS = [
  { id: "snake", name: "Голова змійки", need: 0 },
  { id: "unicorn", name: "Голова єдинорога", price: 40 },
  { id: "dino", name: "Голова динозавра", price: 35 },
  { id: "croc", name: "Голова крокодила", price: 35 },
  { id: "six7", name: "Голова 67", price: 40 },
  { id: "pupil", name: "Голова учня", price: 30 },
  { id: "pupilgirl", name: "Голова учениці", price: 30 },
];
// емоція змійки — обличчя, яке вона має весь час (на рівнях після помилки змійка все одно засмучується, а після успіху — дивується)
const FACES = [
  { id: "happy", name: "Усміхнена", need: 0 },
  { id: "joy", name: "Радіє", need: 0 },
  { id: "wink", name: "Підморгує", price: 15 },
  { id: "love", name: "Закохана", price: 20 },
  { id: "sleepy", name: "Сонна", price: 15 },
  { id: "surprised", name: "Здивована", price: 10 },
  { id: "sly", name: "Хитра", price: 15 },
  { id: "angry", name: "Сердита", price: 15 },
  { id: "sadface", name: "Сумна", price: 10 },
  { id: "cry", name: "Плаче від щастя", price: 20 },
];
const ANIMS = [
  { id: "none", name: "Без анімації", need: 0 },
  { id: "jump", name: "Підстрибує", price: 15 },
  { id: "crawl", name: "Повзе", price: 20 },
  { id: "six7", name: "Танець 67", price: 30 },
  { id: "shiver", name: "Змерзла", ny: true, price: 15 },
];
// фон за змійкою: візерунок на прозорому тлі
const BGS = [
  { id: "none", name: "Без фону", need: 0 },
  { id: "stars", name: "Зорі", price: 20 },
  { id: "snow", name: "Сніжинки", price: 20 },
  { id: "hearts", name: "Сердечка", price: 20 },
  { id: "bubbles", name: "Бульбашки", price: 15 },
  { id: "code", name: "Нулі й одиниці", price: 25 },
  { id: "notes", name: "Ноти", price: 20 },
  { id: "snowfall", name: "Снігопад", ny: true, price: 20 },
  { id: "fireworks", name: "Феєрверк", ny: true, price: 25 },
  { id: "cozy", name: "Затишний вечір", ny: true, price: 30 },
  { id: "candies", name: "Льодяники", ny: true, ach: "candyrain" },
];
// зірка з n променями: r1 — до кінчика, r2 — до западини
const starPts = (cx, cy, n, r1, r2) => Array.from({ length: n * 2 }, (_, k) => { const r = k % 2 ? r2 : r1, a = -Math.PI / 2 + k * Math.PI / n; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
// місця для візерунка фону: однакові щоразу, рівномірно по всій ширині
const BG_SPOTS = (() => { let q = 7; const r = () => (q = (q * 1103515245 + 12345) % 2147483648) / 2147483648;
  return Array.from({ length: 44 }, (_, k) => ({ x: 4 + (k % 11) * 20.5 + r() * 14, y: 4 + Math.floor(k / 11) * 15 + r() * 10, s: 0.65 + r() * 0.55, d: r() * 2.4 })); })();
function bgEl(id, W) {
  if (id === "cozy") return cozyBg(W);
  const sc = W / 230;
  const item = (sp, k) => { const x = sp.x * sc, y = sp.y, r = sp.s;
    if (id === "stars") return k % 3 ? `<circle cx="${x}" cy="${y}" r="${1.1 * r}" fill="#ffe27a"/>` : `<polygon points="${starPts(x, y, 5, 4 * r, 1.8 * r)}" fill="#ffd43b"/>`;
    if (id === "snow") return `<g stroke="#8ec5ff" stroke-width="${0.9 * r}" stroke-linecap="round"><path d="M${x} ${y - 4 * r} V${y + 4 * r} M${x - 3.5 * r} ${y - 2 * r} L${x + 3.5 * r} ${y + 2 * r} M${x - 3.5 * r} ${y + 2 * r} L${x + 3.5 * r} ${y - 2 * r}"/></g>`;
    if (id === "hearts") return `<path d="M${x} ${y + 3.5 * r} C${x - 5 * r} ${y} ${x - 3.5 * r} ${y - 4.5 * r} ${x} ${y - 1.6 * r} C${x + 3.5 * r} ${y - 4.5 * r} ${x + 5 * r} ${y} ${x} ${y + 3.5 * r} Z" fill="#ff7aa8" opacity=".8"/>`;
    if (id === "bubbles") return `<circle cx="${x}" cy="${y}" r="${3.4 * r}" fill="rgba(120,200,255,.18)" stroke="#6cc0f5" stroke-width=".9"/><circle cx="${x - 1.1 * r}" cy="${y - 1.2 * r}" r="${0.8 * r}" fill="#fff" opacity=".8"/>`;
    if (id === "code") return `<text x="${x}" y="${y + 3}" font-family="monospace" font-size="${7 * r}" font-weight="700" fill="#2fbf5b" opacity=".75" text-anchor="middle">${k % 2 ? 1 : 0}</text>`;
    if (id === "snowfall") return `<circle cx="${x}" cy="${y}" r="${1.6 * r}" fill="#9fd0ff" stroke="#5aa7e8" stroke-width=".5"/>`;
    if (id === "fireworks") { if (k % 4) return `<circle cx="${x}" cy="${y}" r="${0.9 * r}" fill="${NY_LIGHTS[k % 4]}"/>`;
      const c = NY_LIGHTS[(k >> 2) % 4]; return `<g stroke="${c}" stroke-width="${1.1 * r}" stroke-linecap="round">${Array.from({ length: 8 }, (_, j) => { const a = j * Math.PI / 4; return `<path d="M${(x + 2 * r * Math.cos(a)).toFixed(1)} ${(y + 2 * r * Math.sin(a)).toFixed(1)} L${(x + 6 * r * Math.cos(a)).toFixed(1)} ${(y + 6 * r * Math.sin(a)).toFixed(1)}"/>`; }).join("")}</g>`; }
    if (id === "candies") return k % 2 ? `<g stroke-linecap="round" fill="none"><path d="M${x} ${y + 5 * r} V${y - 1 * r} a${2.2 * r} ${2.2 * r} 0 0 1 ${4.4 * r} 0" stroke="#e53935" stroke-width="${1.8 * r}"/><path d="M${x} ${y + 5 * r} V${y - 1 * r} a${2.2 * r} ${2.2 * r} 0 0 1 ${4.4 * r} 0" stroke="#fff" stroke-width="${1.8 * r}" stroke-dasharray="${1.2 * r} ${1.4 * r}"/></g>`
      : `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 6 * r}" stroke="#c9a77a" stroke-width="${0.9 * r}"/><circle cx="${x}" cy="${y}" r="${3 * r}" fill="${["#ff6fae", "#7ad3ff", "#ffd43b"][k % 3]}"/><path d="M${x} ${y} m-${1.6 * r} 0 a${1.6 * r} ${1.6 * r} 0 1 1 ${3.2 * r} 0" stroke="#fff" stroke-width="${0.8 * r}" fill="none"/>`;
    if (id === "notes") return `<text x="${x}" y="${y + 4}" font-size="${9 * r}" fill="#9b6dff" opacity=".8" text-anchor="middle">${k % 2 ? "♪" : "♫"}</text>`;
    return ""; };
  return `<g class="sbg bg-${id}">${BG_SPOTS.map((sp, k) => `<g class="bgi" style="animation-delay:-${sp.d.toFixed(2)}s">${item(sp, k)}</g>`).join("")}</g>`;
}
// комплекти: усе разом дешевше
const SETS = [{ id: "set67", name: "Комплект 67", price: 67, items: ["tiger67", "glasses67", "hat67", "six7"] },
  { id: "setny", name: "Новорічний комплект", ny: true, price: 75, items: ["nytree", "antlers", "garland", "snowfall"] }];
// шостий сегмент — одне додаткове життя на кожному рівні; купується один раз
const EXTRA = { id: "seg6", name: "Шостий сегмент", price: 1000 };
const hasExtra = () => (store.profile.bought || []).includes(EXTRA.id);
const maxHearts = () => N + (hasExtra() ? 1 : 0);
const ALLITEMS = () => [...SKINS, ...ACCS, ...ANIMS, ...SHAPES, ...HEADS, ...FACES, ...BGS, ...SETS, EXTRA];
const setCost = st => Math.max(0, st.price - st.items.reduce((s, id) => { const x = ALLITEMS().find(y => y.id === id); return s + (x && isOpen(x) ? x.price : 0); }, 0));
// витрачене: тепер ведемо рахунок (spent); для старих покупок рахуємо за списком
const bytesSpent = () => Math.max(store.profile.spent || 0, (store.profile.bought || []).reduce((s, id) => { const x = [...SKINS, ...ACCS, EXTRA].find(y => y.id === id); return s + (x && x.price || 0); }, 0));
const bytesLeft = () => Math.max(0, bytesEarned() - bytesSpent());
const bytesWord = n => { n = Math.abs(n) % 100; const d = n % 10; return n > 10 && n < 20 ? "байтів" : d === 1 ? "байт" : d >= 2 && d <= 4 ? "байти" : "байтів"; };
const isOpen = x => x.combo ? x.combo.every(id => { const y = ALLITEMS().find(z => z.id === id); return y && isOpen(y); }) : x.price ? ((x.gift && store.profile.ach && store.profile.ach[x.gift]) || (store.profile.bought || []).includes(x.id) || SETS.some(st => st.items.includes(x.id) && (store.profile.bought || []).includes(st.id))) : x.ach ? !!(store.profile.ach && store.profile.ach[x.ach]) : x.need <= totalStars();
const openIds = () => [...SKINS, ...ACCS].filter(isOpen).map(x => x.id);
// бог-змійка: з'являється після трьох рівнів поспіль на три зірки (з будь-яких ігор); рівень на 1–2 зірки або програш скидає лічильник
const GOD_EVERY = 3, GOD_CAP = 100;
function godTouch(passed) {   // passed: true — новий рівень пройдено, false — рівень програно; повертає true, коли час з'явитися
  const p = store.profile;
  p.godRun = passed ? (p.godRun || 0) + 1 : 0;
  const now = p.godRun >= GOD_EVERY;
  if (now) p.godRun = 0;
  save("profile");
  return now;
}
function godGift() {   // подвоює байти, але не більше ніж на GOD_CAP
  const gift = Math.min(bytesLeft(), GOD_CAP);
  store.profile.bonus = (store.profile.bonus || 0) + gift; save("profile");
  return gift;
}
// ---------- диявол: з'являється після 10 виходів з ОДНОГО рівня (кнопка «← Карта» посеред рівня) ----------
// p.quits = { "гра:рівень": скільки разів вийшли }; лічильник кожного рівня свій
const DEVIL_EVERY = 10, DEVIL_FINE = 10;
function devilQuit(key) {
  const p = store.profile;
  if (!p.quits || typeof p.quits !== "object") p.quits = {};
  p.quits[key] = (p.quits[key] || 0) + 1;
  if (p.quits[key] >= DEVIL_EVERY) { delete p.quits[key]; p.devilDue = true; }
  save("profile");
}
function devilFine() { store.profile.fine = (store.profile.fine || 0) + DEVIL_FINE; save("profile"); }
// питання з робототехніки для диявола (правильна відповідь — перша, варіанти перемішуються)
const ROBO_Q = [
  ["Скільки цифрових пінів (0–13) на платі Arduino Uno?", ["14", "6", "20", "8"]],
  ["Скільки аналогових входів (A0–A5) на Arduino Uno?", ["6", "14", "2", "10"]],
  ["Яка функція в Arduino виконується один раз на початку?", ["setup()", "loop()", "main()", "start()"]],
  ["Яка функція в Arduino повторюється безкінечно?", ["loop()", "setup()", "repeat()", "while()"]],
  ["Що робить команда digitalWrite(13, HIGH)?", ["Подає напругу на пін 13", "Зчитує пін 13", "Вимикає плату", "Чекає 13 секунд"]],
  ["Що робить delay(1000)?", ["Чекає 1 секунду", "Чекає 1000 секунд", "Вмикає 1000 світлодіодів", "Перезапускає плату"]],
  ["Навіщо світлодіоду резистор?", ["Обмежити струм, щоб світлодіод не згорів", "Щоб світив яскравіше", "Щоб блимав", "Він не потрібен"]],
  ["Яку довшу ніжку має світлодіод?", ["Анод (+)", "Катод (−)", "Обидві однакові", "Землю"]],
  ["Яка функція зчитує значення аналогового датчика?", ["analogRead()", "digitalRead()", "analogWrite()", "Serial.read()"]],
  ["Які значення повертає analogRead() на Arduino Uno?", ["Від 0 до 1023", "Від 0 до 255", "Лише 0 або 1", "Від −100 до 100"]],
  ["Що вимірює ультразвуковий датчик HC-SR04?", ["Відстань до перешкоди", "Температуру", "Освітленість", "Вологість"]],
  ["Що таке GND на платі?", ["Земля, мінус живлення", "Плюс 5 вольт", "Аналоговий вхід", "Кнопка скидання"]],
  ["Яка команда налаштовує пін як вихід?", ["pinMode(pin, OUTPUT)", "pinMode(pin, INPUT)", "digitalRead(pin)", "output(pin)"]],
  ["Для чого макетна плата (breadboard)?", ["Щоб з'єднувати деталі без паяння", "Щоб програмувати Arduino", "Щоб охолоджувати плату", "Щоб заряджати батарейки"]],
  ["Що показує фоторезистор?", ["Скільки світла падає на датчик", "Відстань", "Звук", "Колір"]],
  ["Яка функція виводить текст у монітор порту?", ["Serial.println()", "print()", "lcd.show()", "console.log()"]],
  ["Яка напруга на піні 5V Arduino Uno?", ["5 вольт", "3 вольти", "12 вольт", "220 вольт"]],
  ["Що потрібно, щоб плавно змінювати яскравість світлодіода?", ["analogWrite() на пін з ШІМ (~)", "digitalWrite() з HIGH", "delay(0)", "Більший резистор"]],
].map(([q, options]) => ({ q, options, a: 0 }));
function achieve(key) {
  const p = store.profile; p.ach = p.ach || {};
  if (p.ach[key]) return [];
  p.ach[key] = true; save("both");
  return [...SKINS, ...ACCS].filter(x => x.ach === key);
}
const skinOf = id => SKINS.find(s => s.id === id) || SKINS[0];
const popName = () => (store.profile.name || "змійка").trim().toLowerCase().replace(/[^\wЀ-ӿ]+/g, "_") || "змійка";
// len — скільки сегментів лишилось; falling — скільки щойно відвалилось
// голова єдинорога: біла, з веселковою гривою, вушком і золотим рогом; очі й усмішка малюються як у змійки
const unicornHead = (hx, hy) => {
  const mane = ["#ff8fc7", "#ffd24d", "#7ee0b5", "#7fb6ff", "#c39bff"].map((c, k) => `<circle cx="${hx + 1 - k * 1.2}" cy="${hy - 13 + k * 6.5}" r="6" fill="${c}"/>`).join("");
  return mane
    + `<path d="M${hx + 3} ${hy - 6} Q${hx + 3} ${hy - 15} ${hx + 14} ${hy - 15} L${hx + 26} ${hy - 15} Q${hx + 33} ${hy - 15} ${hx + 34} ${hy - 7} L${hx + 35} ${hy - 2} Q${hx + 44} ${hy - 1} ${hx + 44} ${hy + 6} Q${hx + 44} ${hy + 14} ${hx + 35} ${hy + 14} L${hx + 10} ${hy + 14} Q${hx + 3} ${hy + 14} ${hx + 3} ${hy + 6} Z" fill="#fdfbff" stroke="#b9a5d6" stroke-width="1.5"/>`
    + `<path d="M${hx + 7} ${hy - 13} L${hx + 9} ${hy - 24} L${hx + 15} ${hy - 14} Z" fill="#fdfbff" stroke="#b9a5d6" stroke-width="1.3"/><path d="M${hx + 9} ${hy - 15} L${hx + 9.8} ${hy - 20} L${hx + 12.5} ${hy - 15} Z" fill="#ffc6df"/>`
    + `<path d="M${hx + 18} ${hy - 14} L${hx + 23} ${hy - 36} L${hx + 27} ${hy - 14} Z" fill="#ffd54a" stroke="#c79a12" stroke-width="1.2" stroke-linejoin="round"/><path d="M${hx + 19.5} ${hy - 19} l7 -2.2 M${hx + 20.8} ${hy - 25} l5 -1.6 M${hx + 22} ${hy - 30.5} l2.8 -.9" stroke="#c79a12" stroke-width="1.1"/>`
    + `<circle cx="${hx + 40}" cy="${hy + 3}" r="1.4" fill="#e58bb3"/>`;
};
// емоції: очі й рот на тих самих місцях, що й у звичайної змійки (очі — hx+15 і hx+24, рот — праворуч унизу)
const faceEl = (f, hx, hy, eye) => {
  const K = "#1b1b1b", L = (d, w = 1.7) => `<path d="${d}" stroke="${K}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const blush = `<circle cx="${hx + 10}" cy="${hy + 5}" r="2.6" fill="rgba(255,120,150,.55)"/>`;
  const smile = L(`M${hx + 20} ${hy + 6} Q${hx + 25} ${hy + 11} ${hx + 30} ${hy + 5}`);
  const arcEye = ex => L(`M${ex - 3.5} ${hy - 3} Q${ex} ${hy - 8} ${ex + 3.5} ${hy - 3}`, 1.9);   // очі-дужки ^ ^
  const heart = (cx, cy, r) => `<path d="M${cx} ${cy + r * .9} C${cx - r * 1.6} ${cy - r * .2} ${cx - r * .9} ${cy - r * 1.5} ${cx} ${cy - r * .5} C${cx + r * .9} ${cy - r * 1.5} ${cx + r * 1.6} ${cy - r * .2} ${cx} ${cy + r * .9} Z" fill="#ff3d6e"/>`;
  switch (f) {
    case "joy": return arcEye(hx + 15) + arcEye(hx + 24) + `<path d="M${hx + 19} ${hy + 4} Q${hx + 25} ${hy + 4} ${hx + 31} ${hy + 3} Q${hx + 30} ${hy + 12} ${hx + 24} ${hy + 11} Q${hx + 20} ${hy + 10} ${hx + 19} ${hy + 4} Z" fill="#7a1f2b"/><path d="M${hx + 22} ${hy + 9.5} Q${hx + 25} ${hy + 7.5} ${hx + 28} ${hy + 9.5}" fill="#ff7b93"/>` + blush;
    case "wink": return eye(hx + 15) + L(`M${hx + 20.5} ${hy - 4} Q${hx + 24} ${hy - 1.5} ${hx + 27.5} ${hy - 4}`, 1.9) + smile + L(`M${hx + 29} ${hy + 4} l1.8 1.6`, 1.5) + blush;
    case "love": return heart(hx + 15, hy - 4, 4) + heart(hx + 24, hy - 4, 4) + smile + blush;
    case "sleepy": return L(`M${hx + 11.5} ${hy - 3} Q${hx + 15} ${hy - 1} ${hx + 18.5} ${hy - 3}`) + L(`M${hx + 20.5} ${hy - 3} Q${hx + 24} ${hy - 1} ${hx + 27.5} ${hy - 3}`)
      + `<ellipse cx="${hx + 26}" cy="${hy + 7}" rx="2" ry="1.6" fill="${K}"/><text x="${hx + 31}" y="${hy - 9}" font-size="7" font-weight="800" fill="#5b6bd6" font-family="system-ui, sans-serif">z</text><text x="${hx + 35}" y="${hy - 14}" font-size="9" font-weight="800" fill="#5b6bd6" font-family="system-ui, sans-serif">Z</text>`;
    case "surprised": return `<circle cx="${hx + 15}" cy="${hy - 4}" r="5.2" fill="#fff"/><circle cx="${hx + 15}" cy="${hy - 4}" r="1.6" fill="${K}"/><circle cx="${hx + 24}" cy="${hy - 4}" r="5.2" fill="#fff"/><circle cx="${hx + 24}" cy="${hy - 4}" r="1.6" fill="${K}"/>`
      + L(`M${hx + 11} ${hy - 11} q4 -2.5 8 -.5 M${hx + 20} ${hy - 11.5} q4 -2 8 .5`, 1.4) + `<ellipse cx="${hx + 26}" cy="${hy + 7.5}" rx="2.4" ry="3" fill="${K}"/>`;
    case "sly": return `<circle cx="${hx + 15}" cy="${hy - 4}" r="4.6" fill="#fff"/><circle cx="${hx + 24}" cy="${hy - 4}" r="4.6" fill="#fff"/><circle cx="${hx + 17}" cy="${hy - 3}" r="2.1" fill="${K}"/><circle cx="${hx + 26}" cy="${hy - 3}" r="2.1" fill="${K}"/>`
      + L(`M${hx + 10.5} ${hy - 6} L${hx + 19.5} ${hy - 6} M${hx + 19.5} ${hy - 6} L${hx + 28.5} ${hy - 6}`, 1.6) + L(`M${hx + 20} ${hy + 7} Q${hx + 26} ${hy + 9} ${hx + 31} ${hy + 3}`);
    case "angry": return eye(hx + 15) + eye(hx + 24) + L(`M${hx + 10} ${hy - 11} L${hx + 18.5} ${hy - 7.5} M${hx + 28.5} ${hy - 11} L${hx + 20.5} ${hy - 7.5}`, 2.2) + L(`M${hx + 20} ${hy + 9} Q${hx + 25} ${hy + 5} ${hx + 30} ${hy + 9}`);
    case "sadface": return eye(hx + 15) + eye(hx + 24) + L(`M${hx + 11} ${hy - 9} l6 -2.5 M${hx + 28} ${hy - 9} l-6 -2.5`, 1.5) + L(`M${hx + 20} ${hy + 10} Q${hx + 25} ${hy + 5} ${hx + 30} ${hy + 10}`)
      + `<path d="M${hx + 12} ${hy + 1} q-1.6 3 0 4.2 q1.6 -1.2 0 -4.2 Z" fill="#5ab4ff"/>`;
    case "cry": return arcEye(hx + 15) + arcEye(hx + 24) + `<path d="M${hx + 19} ${hy + 4} Q${hx + 25} ${hy + 4} ${hx + 31} ${hy + 3} Q${hx + 30} ${hy + 12} ${hx + 24} ${hy + 11} Q${hx + 20} ${hy + 10} ${hx + 19} ${hy + 4} Z" fill="#7a1f2b"/>`
      + `<path d="M${hx + 11.5} ${hy - 2} q-2.4 5 0 7 q2.4 -2 0 -7 Z M${hx + 27.5} ${hy - 2} q-2.4 5 0 7 q2.4 -2 0 -7 Z" fill="#5ab4ff"/>` + blush;
  }
  return "";
};
// голова динозавра: того ж кольору, що й змійка, з помаранчевими шипами й заокругленою мордою
const dinoHead = (hx, hy, hc) => {
  const spikes = [3, 10, 17, 24].map(dx => `<path d="M${hx + dx} ${hy - 12} L${hx + dx + 4} ${hy - 22} L${hx + dx + 8} ${hy - 12} Z" fill="#ff9f43" stroke="#c96a12" stroke-width="1.1" stroke-linejoin="round"/>`).join("");
  return spikes
    + `<path d="M${hx + 2} ${hy - 4} Q${hx + 2} ${hy - 15} ${hx + 14} ${hy - 15} L${hx + 28} ${hy - 15} Q${hx + 36} ${hy - 15} ${hx + 37} ${hy - 6} L${hx + 38} ${hy - 2} Q${hx + 46} ${hy - 1} ${hx + 46} ${hy + 6} Q${hx + 46} ${hy + 14} ${hx + 37} ${hy + 14} L${hx + 9} ${hy + 14} Q${hx + 2} ${hy + 14} ${hx + 2} ${hy + 5} Z" fill="${hc}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>`
    + `<circle cx="${hx + 42}" cy="${hy + 2}" r="1.4" fill="rgba(0,0,0,.45)"/><circle cx="${hx + 8}" cy="${hy - 9}" r="1.6" fill="rgba(0,0,0,.12)"/><circle cx="${hx + 31}" cy="${hy - 10}" r="1.3" fill="rgba(0,0,0,.12)"/>`
    + `<path d="M${hx + 32} ${hy + 8} l1.6 3 l1.6 -3 M${hx + 37} ${hy + 8} l1.6 3 l1.6 -3" fill="#fff" stroke="#fff" stroke-width=".8"/>`;
};
// голова крокодила: горбики над очима, довга пласка паща із зубками
const crocHead = (hx, hy, hc) => {
  const teeth = [33, 38, 43, 48].map(dx => `<path d="M${hx + dx} ${hy + 5.5} l2 3.6 l2 -3.6 Z" fill="#fff"/>`).join("");
  return `<circle cx="${hx + 15}" cy="${hy - 12}" r="6.5" fill="${hc}" stroke="rgba(0,0,0,.25)" stroke-width="1.3"/><circle cx="${hx + 25}" cy="${hy - 12}" r="6.5" fill="${hc}" stroke="rgba(0,0,0,.25)" stroke-width="1.3"/>`
    + `<path d="M${hx + 2} ${hy - 2} Q${hx + 2} ${hy - 12} ${hx + 13} ${hy - 12} L${hx + 27} ${hy - 12} Q${hx + 33} ${hy - 12} ${hx + 34} ${hy - 4} L${hx + 51} ${hy - 3} Q${hx + 57} ${hy - 2} ${hx + 57} ${hy + 4} Q${hx + 57} ${hy + 12} ${hx + 50} ${hy + 12} L${hx + 10} ${hy + 12} Q${hx + 2} ${hy + 12} ${hx + 2} ${hy + 4} Z" fill="${hc}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>`
    + `<path d="M${hx + 30} ${hy + 5.5} L${hx + 55} ${hy + 5}" stroke="rgba(0,0,0,.45)" stroke-width="1.3" stroke-linecap="round"/>` + teeth
    + `<circle cx="${hx + 53}" cy="${hy - 1}" r="1.2" fill="rgba(0,0,0,.45)"/><circle cx="${hx + 49}" cy="${hy - 1.5}" r="1.2" fill="rgba(0,0,0,.45)"/>`
    + [[8, 6], [40, 0], [44, 8], [36, 8]].map(([dx, dy]) => `<circle cx="${hx + dx}" cy="${hy + dy}" r="1.6" fill="rgba(0,0,0,.13)"/>`).join("");
};
// голова 67: звичайна голова змійки, а над нею дві долоні з цифрами 6 і 7 по черзі гойдаються вгору-вниз
const six7Head = (hx, hy, hc, rx) => {
  const hand = (cls, x0, x1, num, col) => `<g class="${cls}"><path d="M${x0} ${hy - 6} L${x1} ${hy - 19}" stroke="${hc}" stroke-width="4" stroke-linecap="round"/><path d="M${x0} ${hy - 6} L${x1} ${hy - 19}" stroke="rgba(0,0,0,.2)" stroke-width="5.4" stroke-linecap="round" opacity=".5"/>`
    + `<ellipse cx="${x1}" cy="${hy - 21}" rx="6" ry="2.6" fill="#ffd7b5" stroke="#c8906a" stroke-width="1"/><text x="${x1}" y="${hy - 25}" text-anchor="middle" font-size="12" font-weight="900" fill="${col}" stroke="#fff" stroke-width="2.4" paint-order="stroke" font-family="system-ui, sans-serif">${num}</text></g>`;
  return hand("h67a", hx + 4, hx - 2, "6", "#ff4d6d") + hand("h67b", hx + 30, hx + 37, "7", "#2f6fe4")
    + `<rect x="${hx}" y="${hy - 14}" width="34" height="28" rx="${rx}" fill="${hc}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>`;
};
// голови учня й учениці: обличчя, волосся, біленький комірець; в учениці — хвостик і шкільний бант
const FACE = "#f7d3b2", FACE_LINE = "#c99a78";
const pupilHead = (hx, hy, girl) => {
  const hair = girl ? "#7a4a26" : "#4b3020";
  const face = `<rect x="${hx}" y="${hy - 14}" width="34" height="28" rx="12" fill="${FACE}" stroke="${FACE_LINE}" stroke-width="1.4"/><ellipse cx="${hx + 3.5}" cy="${hy + 1}" rx="3" ry="4" fill="${FACE}" stroke="${FACE_LINE}" stroke-width="1.2"/>`;
  const collar = `<path d="M${hx + 6} ${hy + 12} L${hx + 13} ${hy + 19} L${hx + 17} ${hy + 13} L${hx + 21} ${hy + 19} L${hx + 28} ${hy + 12} Z" fill="#fff" stroke="#b8c0cc" stroke-width="1"/>`
    + (girl ? `<path d="M${hx + 13} ${hy + 14} l4 2.6 l4 -2.6 v5 l-4 -2.6 l-4 2.6 Z" fill="#e53950"/>` : `<path d="M${hx + 15.5} ${hy + 13.5} h3 l1 2 l-2.5 8 l-2.5 -8 Z" fill="#2f4ea8"/>`);
  if (!girl) return collar + face
    + `<path d="M${hx - 1} ${hy - 2} Q${hx - 2} ${hy - 18} ${hx + 16} ${hy - 18} Q${hx + 34} ${hy - 18} ${hx + 35} ${hy - 6} Q${hx + 27} ${hy - 12} ${hx + 19} ${hy - 9.5} Q${hx + 11} ${hy - 13} ${hx + 6} ${hy - 7} Q${hx + 3} ${hy - 4} ${hx + 2} ${hy + 1} Z" fill="${hair}"/>`;
  return `<ellipse cx="${hx - 5}" cy="${hy - 1}" rx="6" ry="10" fill="${hair}" transform="rotate(18 ${hx - 5} ${hy - 1})"/>`
    + collar + face
    + `<path d="M${hx - 1} ${hy + 4} Q${hx - 3} ${hy - 19} ${hx + 16} ${hy - 19} Q${hx + 35} ${hy - 19} ${hx + 35.5} ${hy - 4} Q${hx + 31} ${hy - 9} ${hx + 26} ${hy - 9} Q${hx + 22} ${hy - 12} ${hx + 18} ${hy - 9} Q${hx + 13} ${hy - 12} ${hx + 9} ${hy - 8} Q${hx + 5} ${hy - 7} ${hx + 4} ${hy + 4} Z" fill="${hair}"/>`
    + `<g transform="translate(${hx + 1} ${hy - 15}) rotate(-12)"><path d="M0 0 L-9 -7 Q-11.5 0 -9 7 Z M0 0 L9 -7 Q11.5 0 9 7 Z" fill="#fff" stroke="#c9ced6" stroke-width="1"/><circle r="2.6" fill="#fff" stroke="#c9ced6" stroke-width="1"/></g>`;
};
function snakeSVG(o) {
  const p = store.profile, N = o.max || maxHearts();   // скільки місць для сегментів (5 або 6)
  // аксесуари: o.acc — для попереднього перегляду, інакше вдягнуте (лише відкрите)
  const A = new Set(o.acc ? String(o.acc).split(",").filter(x => x !== "none") : accList().filter(id => { const it = ACCS.find(a => a.id === id); return it && isOpen(it); }));
  const has = id => A.has(id), acc = A.size ? [...A].join(",") : "none";
  // забарвлення: o.skin — уся змійка одного кольору; інакше кожен блок може мати своє (p.mix)
  const mix = o.skin ? {} : (p.mix || {});
  const skinAt = k => { const id = mix[k]; const it = id && SKINS.find(x => x.id === id); return it && isOpen(it) ? it : skinOf(o.skin || p.skin); };
  const len = o.len, falling = o.falling || 0, mood = o.mood || "happy";
  // анімація: o.anim — для попереднього перегляду; інакше обрана, але лише на великій змійці
  const shIt = SHAPES.find(x => x.id === (o.shape || p.shape));
  const shape = shIt && (o.shape || isOpen(shIt)) ? shIt.id : "square";
  const hdIt = HEADS.find(x => x.id === (o.headType || p.head));
  const headType = hdIt && (o.headType || isOpen(hdIt)) ? hdIt.id : "snake";
  const uid = "s" + Math.random().toString(36).slice(2, 8);   // для clipPath, щоб візерунок скіна не вилазив за фігуру
  const animIt = ANIMS.find(a => a.id === (o.anim || (String(o.cls || "").includes("big") ? p.anim : "")));
  const anim = animIt && animIt.id !== "none" && (o.anim || isOpen(animIt)) ? animIt.id : "";
  const W = 18 + N * 26 + 58, H = 66;
  const bgIt = BGS.find(x => x.id === (o.bg || p.bg));
  const bg = !o.crop && bgIt && bgIt.id !== "none" && (o.bg || isOpen(bgIt)) ? bgEl(bgIt.id, W) : "";
  const segX = i => 18 + (N - 1 - i) * 26, segY = i => 40 + Math.sin((N - i) * 1.15) * 5;
  let g = "";
  const parts = [];   // розмітка кожного блоку окремо — для телепорту
  for (let i = N - 1; i >= 0; i--) {
    const x = segX(i), y = segY(i), sk = skinAt(i);
    const ghost = shapeEl(shape, x, y - 11, 7, `class="ghost"`);
    const jx = sk.jitter ? [2, -3, 1, -2, 3][i % 5] : 0, jy = sk.jitter ? [-2, 3, -3, 1, 2][i % 5] : 0;
    const rect = (fill, dx, op) => shapeEl(shape, x + jx + dx, y + jy - 11, sk.rx ?? 7, `fill="${fill}"${op ? ` opacity="${op}"` : ` stroke="rgba(0,0,0,.22)" stroke-width="1.5"`}`);
    const body = (sk.jitter ? rect("#00e5ff", -2.5, .8) + rect("#ff2bd6", 2.5, .8) : "") + rect(sk.col(i), 0)
      + (sk.seg ? (shape !== "square" ? `<clipPath id="${uid}c${i}">${shapeEl(shape, x + jx, y + jy - 11, 7, "")}</clipPath>` : "") + `<g transform="translate(${jx} ${jy})"${shape !== "square" ? ` clip-path="url(#${uid}c${i})"` : ""}>${sk.seg(x, y, i)}</g>` : "") + (sk.segOver ? `<g transform="translate(${jx} ${jy})">${sk.segOver(x + jx, y + jy, i, shape)}</g>` : "")
      + `<text x="${x + jx + 11}" y="${y + jy + 3.5}" class="segidx"${sk.idx ? ` style="fill:${sk.idx}"` : ""}>${i}</text>`;
    const wing = (dx, fill) => `<path d="M${x + 12 + dx} ${y - 8} C${x + 7 + dx} ${y - 26} ${x - 5 + dx} ${y - 32} ${x - 16 + dx} ${y - 30} Q${x - 12 + dx} ${y - 26} ${x - 13 + dx} ${y - 22} Q${x - 7 + dx} ${y - 21} ${x - 8 + dx} ${y - 17} Q${x - 2 + dx} ${y - 16} ${x - 2 + dx} ${y - 12} Q${x + 4 + dx} ${y - 12} ${x + 5 + dx} ${y - 8} Z" fill="${fill}"/><path d="M${x + 9 + dx} ${y - 12} Q${x + dx} ${y - 22} ${x - 11 + dx} ${y - 27}" fill="none" stroke-width=".9"/>`;
    const wings = has("wings") && i === 2 ? `<g class="wings" stroke="#8fa3c4" stroke-width="1.2" stroke-linejoin="round">${wing(8, "#e6edfa")}${wing(0, "#fff")}</g>` : "";
    // крила диявола — кажанячі, на тому ж блоці 2, що й янгольські
    const bat = (dx, fill) => `<path d="M${x + 12 + dx} ${y - 8} C${x + 6 + dx} ${y - 24} ${x - 4 + dx} ${y - 31} ${x - 16 + dx} ${y - 32} Q${x - 10 + dx} ${y - 26} ${x - 14 + dx} ${y - 19} Q${x - 8 + dx} ${y - 22} ${x - 6 + dx} ${y - 15} Q${x - 1 + dx} ${y - 19} ${x + 2 + dx} ${y - 11} Q${x + 6 + dx} ${y - 13} ${x + 12 + dx} ${y - 8} Z" fill="${fill}"/><path d="M${x + 10 + dx} ${y - 10} L${x - 13 + dx} ${y - 30} M${x + 4 + dx} ${y - 14} L${x - 7 + dx} ${y - 24}" fill="none" stroke-width=".8"/>`;
    const dwings = has("devilwings") && i === 2 ? `<g class="wings" stroke="#2a050b" stroke-width="1.2" stroke-linejoin="round">${bat(8, "#4a0b14")}${bat(0, "#8a1424")}</g>` : "";
    // котячий хвостик росте з останнього блоку, того ж кольору, що й блок
    const ctail = has("cattail") && i === len - 1 ? `<path d="M${x + 3} ${y + 5} C${x - 9} ${y + 8} ${x - 15} ${y - 2} ${x - 11} ${y - 13} C${x - 9} ${y - 19} ${x - 3} ${y - 21} ${x - 3} ${y - 15}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="6.5" stroke-linecap="round"/><path d="M${x + 3} ${y + 5} C${x - 9} ${y + 8} ${x - 15} ${y - 2} ${x - 11} ${y - 13} C${x - 9} ${y - 19} ${x - 3} ${y - 21} ${x - 3} ${y - 15}" fill="none" stroke="${sk.col(i)}" stroke-width="4" stroke-linecap="round"/>` : "";
    // «Зоряний шлях»: над кожним блоком хвоста — п'ятикутна зірочка
    const sstar = has("starry") ? `<polygon class="tw" style="animation-delay:-${(i * 0.45).toFixed(2)}s" points="${starPts(x + 11, y - 18 - (i % 2) * 4, 5, 4.6, 2)}" fill="#ffd43b" stroke="#c79a12" stroke-width=".8" stroke-linejoin="round"/>` : "";
    // гірлянда: провід через усі блоки й лампочки, що мерехтять
    const garl = has("garland") ? `<path d="M${x - 2} ${y - 9} q6.5 7 13 0 q6.5 7 13 0" stroke="#2e3a2e" stroke-width="1.1" fill="none"/>${[4.5, 17.5].map((dx, k) => `<ellipse class="tw" style="animation-delay:-${((i * 2 + k) * .41).toFixed(2)}s" cx="${x + dx}" cy="${y - 4.6}" rx="2" ry="2.7" fill="${NY_LIGHTS[(i * 2 + k) % 4]}" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>`).join("")}` : "";
    // ялинкова кулька висить на кінчику хвоста
    const baub = has("bauble") && i === len - 1 ? `<path d="M${x + 2} ${y + 2} Q${x - 4} ${y + 4} ${x - 8} ${y + 9}" stroke="#c79a12" stroke-width="1.1" fill="none"/><rect x="${x - 10.5}" y="${y + 8}" width="5" height="3" rx="1" fill="#c9ced6"/><circle cx="${x - 8}" cy="${y + 15.5}" r="5.6" fill="#e53935" stroke="#a31515" stroke-width="1"/><path d="M${x - 12.5} ${y + 14} q4.5 3 9 0" stroke="#ffd43b" stroke-width="1.2" fill="none"/><circle cx="${x - 10}" cy="${y + 13.5}" r="1.3" fill="#fff" opacity=".8"/>` : "";
    if (i < len) parts[i] = `<g class="seg ${i % 2 ? "o" : "e"}" style="--i:${i}">${wings}${dwings}${ctail}${baub}${body}${garl}${sstar}</g>`;
    else if (i < len + falling) parts[i] = ghost + `<g class="fall">${body}</g>`;
    else parts[i] = ghost;
  }
  // телепорт: блок 2 розрізано навпіл — передня частина (голова, 0, 1, пів блоку 2) переїжджає назад,
  // а задня (пів блоку 2, 3, 4) — вперед, і між ними видно портали
  const tele = has("teleport") && !o.crop && !o.tpRun && N >= 4;
  let dxF = 0, dxB = 0;
  if (tele) {
    const cut = segX(2) + 11, left = segX(N - 1), frontLen = segX(0) + 58 - cut;
    dxF = left - cut; dxB = frontLen + 22;
    const y2 = segY(2), clip = (id, x0, w) => `<clipPath id="${uid}${id}"><rect x="${x0}" y="0" width="${w}" height="${H}"/></clipPath>`;
    g += clip("tl", -40, cut + 40) + clip("tr", cut, W + 40);
    g += `<g transform="translate(${dxB} 0)">${parts.slice(3).reverse().join("")}<g clip-path="url(#${uid}tl)">${parts[2]}</g></g>`;
    g += `<g transform="translate(${dxF} 0)"><g clip-path="url(#${uid}tr)">${parts[2]}</g>${parts[1] || ""}${parts[0] || ""}</g>`;
    const portal = (x, c1, c2) => `<ellipse cx="${x}" cy="${y2}" rx="4.5" ry="17" fill="${c2}" opacity=".35"/><ellipse cx="${x}" cy="${y2}" rx="3" ry="15" fill="none" stroke="${c1}" stroke-width="2.6"/>`;
    g += `<g class="portals">${portal(cut + dxF - 1, "#2b9bd6", "#7cc8ff")}${portal(cut + dxB + 1, "#f08a24", "#ffc27a")}</g>`;
  } else g += parts.slice().reverse().join("");
  // паяльник стоїть за хвостом і з кожним втраченим блоком переїжджає ближче до голови
  if (has("iron") && len > 0) { const x = segX(len - 1) - 12, y = segY(len - 1); g += `<g stroke-linecap="round"${tele ? ` transform="translate(${len - 1 >= 2 ? dxB : dxF} 0)"` : ""}><path d="M${x - 9} ${y - 33} L${x + 1} ${y - 23}" stroke="#2b5fc7" stroke-width="5.2"/><path d="M${x - 7} ${y - 32} L${x} ${y - 25}" stroke="#4d82e8" stroke-width="1.4"/><path d="M${x + 1} ${y - 23} L${x + 4} ${y - 20}" stroke="#d4d7dc" stroke-width="3.4"/><path d="M${x + 4} ${y - 20} L${x + 9} ${y - 15}" stroke="#9aa1ad" stroke-width="2.2"/><path d="M${x + 9} ${y - 15} l2 2" stroke="#e07b2a" stroke-width="1.8"/><path d="M${x + 14} ${y - 14} l3 -2 M${x + 13} ${y - 17} l1 -3.5 M${x + 15} ${y - 11} l3.5 0" stroke="#ffc83d" stroke-width="1.3"/></g>`; }
  const sk = skinAt("h"), hx = segX(0) + 24, hy = 38, hc = sk.head || sk.col(-0.6);
  let head = (sk.jitter ? `<rect x="${hx - 2.5}" y="${hy - 14}" width="34" height="28" rx="11" fill="#00e5ff" opacity=".8"/><rect x="${hx + 2.5}" y="${hy - 14}" width="34" height="28" rx="11" fill="#ff2bd6" opacity=".8"/>` : "")
    + (headType === "unicorn" ? unicornHead(hx, hy)
      : headType === "dino" ? dinoHead(hx, hy, hc)
      : headType === "croc" ? crocHead(hx, hy, hc)
      : headType === "six7" ? six7Head(hx, hy, hc, sk.headRx ?? 11) + (sk.headDeco ? sk.headDeco(hx, hy, acc) : "")
      : headType === "pupil" || headType === "pupilgirl" ? pupilHead(hx, hy, headType === "pupilgirl")
      : `<rect x="${hx}" y="${hy - 14}" width="34" height="28" rx="${sk.headRx ?? 11}" fill="${hc}" stroke="${sk.headStroke || "rgba(0,0,0,.25)"}" stroke-width="${sk.headStroke ? 3 : 1.5}"/>`
        + (sk.headDeco ? sk.headDeco(hx, hy, acc) : ""));
  // десятикутна зірка над головою — на самому верху, вище за шапки
  const bigStar = has("starry") ? `<g class="tw big"><polygon points="${starPts(hx + 17, 9, 10, 8.5, 4.2)}" fill="#ffd43b" stroke="#c79a12" stroke-width="1" stroke-linejoin="round"/><circle cx="${hx + 17}" cy="9" r="2" fill="#fff6c4"/></g>` : "";
  if (has("scarf")) head = `<rect x="${hx - 7}" y="${hy + 1}" width="13" height="10" rx="3" fill="#e8483f"/><rect x="${hx - 4}" y="${hy + 8}" width="6" height="14" rx="2" fill="#e8483f" transform="rotate(14 ${hx - 1} ${hy + 8})"/><rect x="${hx - 7}" y="${hy + 4}" width="13" height="2.5" fill="#fff" opacity=".8"/>` + head;
  const eye = (ex) => `<circle cx="${ex}" cy="${hy - 4}" r="4.6" fill="#fff"/><circle cx="${ex + 1.3}" cy="${hy - 3.6}" r="2.3" fill="#1b1b1b"/>`;
  // обрана емоція замінює звичайне усміхнене обличчя (o.face — для попереднього перегляду)
  const fcIt = FACES.find(x => x.id === (o.face || p.face));
  const face = mood === "happy" && !sk.grump && fcIt && fcIt.id !== "happy" && (o.face || isOpen(fcIt)) ? fcIt.id : "";
  if (face) head += faceEl(face, hx, hy, eye);
  else head += mood === "sad"
    ? `<path d="M${hx + 12} ${hy - 5} l6 -2.5 M${hx + 21} ${hy - 7.5} l6 2.5" stroke="#1b1b1b" stroke-width="1.6"/>` + `<circle cx="${hx + 15}" cy="${hy - 1}" r="1.8" fill="#1b1b1b"/><circle cx="${hx + 24}" cy="${hy - 1}" r="1.8" fill="#1b1b1b"/>`
    : eye(hx + 15) + eye(hx + 24);
  if (face) { /* обличчя вже намальоване */ }
  else if (mood === "happy" && sk.grump) head += `<path d="M${hx + 20} ${hy + 10} Q${hx + 25} ${hy + 5} ${hx + 30} ${hy + 10}" stroke="#1b1b1b" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;   // буркотун не посміхається
  else if (mood === "happy") head += `<path d="M${hx + 20} ${hy + 6} Q${hx + 25} ${hy + 11} ${hx + 30} ${hy + 5}" stroke="#1b1b1b" stroke-width="1.7" fill="none" stroke-linecap="round"/><circle cx="${hx + 10}" cy="${hy + 5}" r="2.6" fill="rgba(255,120,150,.55)"/>`;
  if (mood === "sad") head += `<path d="M${hx + 20} ${hy + 10} Q${hx + 25} ${hy + 5} ${hx + 30} ${hy + 10}" stroke="#1b1b1b" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  if (mood === "wow") head += `<ellipse cx="${hx + 26}" cy="${hy + 7}" rx="2.6" ry="3.2" fill="#1b1b1b"/><path d="M${hx + 33} ${hy + 3} l6 1 l3 -3 M${hx + 39} ${hy + 4} l3 3" stroke="#e8483f" stroke-width="1.5" fill="none"/>`;
  if (has("glasses")) head += `<g stroke="#1b1b1b" stroke-width="1.8" fill="rgba(160,210,255,.25)"><circle cx="${hx + 15}" cy="${hy - 4}" r="5.6"/><circle cx="${hx + 27}" cy="${hy - 4}" r="5.6"/></g><path d="M${hx + 20.6} ${hy - 4} h0.8 M${hx + 9.4} ${hy - 5} l-6 -1" stroke="#1b1b1b" stroke-width="1.8"/>`;
  if (has("cap")) head += `<path d="M${hx + 3} ${hy - 11} Q${hx + 15} ${hy - 29} ${hx + 30} ${hy - 11} Z" fill="#2f5bd3"/><ellipse cx="${hx + 34}" cy="${hy - 11}" rx="10" ry="3" fill="#1d3f9e"/><circle cx="${hx + 16}" cy="${hy - 21}" r="2" fill="#f2c94c"/>`;
  if (has("phones")) head += `<path d="M${hx + 4} ${hy - 4} Q${hx + 10} ${hy - 26} ${hx + 30} ${hy - 13}" stroke="#2b2b2b" stroke-width="3.2" fill="none"/><rect x="${hx}" y="${hy - 8}" width="9" height="13" rx="3.5" fill="#2b2b2b"/><circle cx="${hx + 4.5}" cy="${hy - 1.5}" r="2" fill="#ff4f7b"/>`;
  if (has("moustache")) head += `<g fill="#3a2416"><ellipse cx="${hx + 22}" cy="${hy + 4}" rx="5" ry="2.2" transform="rotate(-18 ${hx + 22} ${hy + 4})"/><ellipse cx="${hx + 30}" cy="${hy + 4}" rx="5" ry="2.2" transform="rotate(18 ${hx + 30} ${hy + 4})"/></g>`;
  if (has("catears")) head += `<path d="M${hx + 5} ${hy - 11} L${hx + 8} ${hy - 25} L${hx + 16} ${hy - 13} Z M${hx + 20} ${hy - 13} L${hx + 28} ${hy - 25} L${hx + 31} ${hy - 11} Z" fill="${hc}" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/><path d="M${hx + 8} ${hy - 13} L${hx + 9} ${hy - 20} L${hx + 13} ${hy - 14} Z M${hx + 23} ${hy - 14} L${hx + 27} ${hy - 20} L${hx + 28} ${hy - 13} Z" fill="#ff9fb8"/>`;
  if (has("cowboy")) head += `<path d="M${hx + 7} ${hy - 13} Q${hx + 7} ${hy - 28} ${hx + 17} ${hy - 23} Q${hx + 27} ${hy - 28} ${hx + 27} ${hy - 13} Z" fill="#a0693a"/><rect x="${hx + 7}" y="${hy - 17}" width="20" height="3" fill="#3a2416"/><ellipse cx="${hx + 17}" cy="${hy - 13}" rx="21" ry="3.6" fill="#8b5a2b"/>`;
  if (has("propeller")) head += `<path d="M${hx + 4} ${hy - 11} Q${hx + 17} ${hy - 29} ${hx + 30} ${hy - 11} Z" fill="#e8483f"/><path d="M${hx + 17} ${hy - 20} v-14" stroke="#555" stroke-width="1.6"/><g class="prop" style="transform-origin:${hx + 17}px ${hy - 33}px"><ellipse cx="${hx + 11}" cy="${hy - 33}" rx="6" ry="1.8" fill="#f2c94c"/><ellipse cx="${hx + 23}" cy="${hy - 33}" rx="6" ry="1.8" fill="#3d8bfd"/></g><path d="M${hx + 6} ${hy - 13} Q${hx + 17} ${hy - 18} ${hx + 28} ${hy - 13}" stroke="#f2c94c" stroke-width="2" fill="none"/>`;
  if (has("duck")) head += `<ellipse cx="${hx + 15}" cy="${hy - 18}" rx="8.5" ry="5.5" fill="#ffd43b" stroke="#d9a400" stroke-width="1"/><circle cx="${hx + 21}" cy="${hy - 24}" r="4.6" fill="#ffd43b" stroke="#d9a400" stroke-width="1"/><path d="M${hx + 25} ${hy - 24.5} l5 1 l-5 2 Z" fill="#ff8c1a"/><circle cx="${hx + 22.5}" cy="${hy - 25.5}" r="1" fill="#1b1b1b"/>`;
  if (has("horn")) head += `<path d="M${hx + 13} ${hy - 13} L${hx + 19} ${hy - 35} L${hx + 24} ${hy - 13} Z" fill="#ffd6f0" stroke="#c45bab" stroke-width="1.2"/><path d="M${hx + 15} ${hy - 19} l7 -2 M${hx + 16.5} ${hy - 25} l5 -1.5" stroke="#c45bab" stroke-width="1.2"/>`;
  if (has("loafhat")) head += `<g transform="rotate(-8 ${hx + 17} ${hy - 19})"><rect x="${hx + 1}" y="${hy - 25}" width="32" height="12" rx="6" fill="#d9a35b" stroke="#a8743a" stroke-width="1.3"/><path d="M${hx + 8} ${hy - 15} l4 -8 M${hx + 15} ${hy - 15} l4 -8 M${hx + 22} ${hy - 15} l4 -8" stroke="#f6d9a2" stroke-width="2" stroke-linecap="round"/></g>`;
  if (has("devil")) head += `<g fill="#d42a2a" stroke="#8a1010" stroke-width="1.2" stroke-linejoin="round"><path d="M${hx + 6} ${hy - 12} Q${hx + 1} ${hy - 21} ${hx + 6} ${hy - 29} Q${hx + 8} ${hy - 20} ${hx + 14} ${hy - 13} Z"/><path d="M${hx + 21} ${hy - 13} Q${hx + 27} ${hy - 20} ${hx + 29} ${hy - 29} Q${hx + 34} ${hy - 21} ${hx + 29} ${hy - 12} Z"/></g>`;
  if (has("bow")) head += `<path d="M${hx + 9} ${hy - 15} l-9 -6 v12 Z M${hx + 9} ${hy - 15} l9 -6 v12 Z" fill="#ff5fa2" stroke="#d6337a" stroke-width="1"/><circle cx="${hx + 9}" cy="${hy - 15}" r="2.6" fill="#d6337a"/>`;
  if (has("flower")) head += [0, 72, 144, 216, 288].map(a => `<circle cx="${hx + 27 + 4.6 * Math.cos(a * Math.PI / 180)}" cy="${hy - 15 + 4.6 * Math.sin(a * Math.PI / 180)}" r="3.4" fill="#fff" stroke="#f0a1c0" stroke-width="1"/>`).join("") + `<circle cx="${hx + 27}" cy="${hy - 15}" r="2.8" fill="#ffcf3d"/>`;
  if (has("pirate")) head += `<path d="M${hx + 3} ${hy - 12} L${hx + 33} ${hy + 1}" stroke="#1b1b1b" stroke-width="1.8"/><ellipse cx="${hx + 24}" cy="${hy - 4}" rx="5.6" ry="5" fill="#1b1b1b"/>`;
  if (has("wizard")) head += `<path d="M${hx + 5} ${hy - 12} L${hx + 19} ${hy - 37} L${hx + 30} ${hy - 12} Z" fill="#3b2f8f" stroke="#241a66" stroke-width="1.2"/><ellipse cx="${hx + 17}" cy="${hy - 12}" rx="17" ry="3.4" fill="#2c2275"/><path d="M${hx + 14} ${hy - 24} l1.2 2.6 2.8 .3 -2.1 1.9 .6 2.8 -2.5 -1.4 -2.5 1.4 .6 -2.8 -2.1 -1.9 2.8 -.3 Z" fill="#ffd43b"/><circle cx="${hx + 22}" cy="${hy - 17}" r="1.2" fill="#ffd43b"/>`;
  if (has("halo")) head += `<ellipse cx="${hx + 17}" cy="${hy - 22}" rx="12" ry="3.4" fill="none" stroke="#f2c230" stroke-width="2.6"/>`;
  if (has("pot")) head += `<rect x="${hx + 2}" y="${hy - 25}" width="30" height="15" rx="2" fill="#b8c0cc" stroke="#7d8794" stroke-width="1.2"/><rect x="${hx - 4}" y="${hy - 22}" width="7" height="3" rx="1.5" fill="#7d8794"/><rect x="${hx + 31}" y="${hy - 22}" width="7" height="3" rx="1.5" fill="#7d8794"/><path d="M${hx + 2} ${hy - 20} h30" stroke="#9aa3b0" stroke-width="1"/><rect x="${hx + 6}" y="${hy - 22}" width="5" height="9" rx="1.5" fill="rgba(255,255,255,.45)"/>`;
  const hoodShape = (fill, stroke) => `<path fill-rule="evenodd" fill="${fill}" stroke="${stroke}" stroke-width="1.2" d="M${hx - 4} ${hy - 4} Q${hx - 4} ${hy - 20} ${hx + 17} ${hy - 20} Q${hx + 38} ${hy - 20} ${hx + 38} ${hy - 4} L${hx + 38} ${hy + 12} Q${hx + 38} ${hy + 17} ${hx + 33} ${hy + 17} L${hx + 1} ${hy + 17} Q${hx - 4} ${hy + 17} ${hx - 4} ${hy + 12} Z M${hx + 4} ${hy - 6} Q${hx + 4} ${hy - 13} ${hx + 12} ${hy - 13} L${hx + 30} ${hy - 13} Q${hx + 35} ${hy - 13} ${hx + 35} ${hy - 7} L${hx + 35} ${hy + 9} Q${hx + 35} ${hy + 14} ${hx + 30} ${hy + 14} L${hx + 9} ${hy + 14} Q${hx + 4} ${hy + 14} ${hx + 4} ${hy + 9} Z"/>`;
  if (has("bearhood")) head += `<g stroke="#4f7fa6" stroke-width="1.2"><circle cx="${hx + 5}" cy="${hy - 17}" r="5.5" fill="#7fb3d9"/><circle cx="${hx + 29}" cy="${hy - 17}" r="5.5" fill="#7fb3d9"/><circle cx="${hx + 5}" cy="${hy - 17}" r="2.6" fill="#f6c6d4" stroke="none"/><circle cx="${hx + 29}" cy="${hy - 17}" r="2.6" fill="#f6c6d4" stroke="none"/><path fill-rule="evenodd" fill="#7fb3d9" d="M${hx - 4} ${hy - 4} Q${hx - 4} ${hy - 20} ${hx + 17} ${hy - 20} Q${hx + 38} ${hy - 20} ${hx + 38} ${hy - 4} L${hx + 38} ${hy + 12} Q${hx + 38} ${hy + 17} ${hx + 33} ${hy + 17} L${hx + 1} ${hy + 17} Q${hx - 4} ${hy + 17} ${hx - 4} ${hy + 12} Z M${hx + 4} ${hy - 6} Q${hx + 4} ${hy - 13} ${hx + 12} ${hy - 13} L${hx + 30} ${hy - 13} Q${hx + 35} ${hy - 13} ${hx + 35} ${hy - 7} L${hx + 35} ${hy + 9} Q${hx + 35} ${hy + 14} ${hx + 30} ${hy + 14} L${hx + 9} ${hy + 14} Q${hx + 4} ${hy + 14} ${hx + 4} ${hy + 9} Z"/></g>`;
  if (has("sunhood")) head += hoodShape("#f7cc1e", "#b8930a");
  // балаклава: в'язана маска на всю голову з вирізом для очей і круглим отвором для рота (отвори — це «дірки» в контурі)
  if (has("balaclava")) {
    const rr = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
    head += `<path fill-rule="evenodd" d="${rr(hx - 1.5, hy - 15.5, 37, 31, 12)} ${rr(hx + 9, hy - 9.5, 22, 11, 5)} M${hx + 19} ${hy + 7.5} a6 4.2 0 1 0 12 0 a6 4.2 0 1 0 -12 0 Z" fill="#2b2f36" stroke="#14171c" stroke-width="1"/>`
      + `<g stroke="#3d434d" stroke-width=".9" stroke-linecap="round">${[3, 7, 33].map(dx => `<path d="M${hx + dx} ${hy - 11} v22"/>`).join("")}<path d="M${hx + 9} ${hy + 13} h${12}" /></g>`;
  }
  if (has("gasmask")) head += `<path d="M${hx + 9} ${hy - 7} L${hx + 1} ${hy - 11}" stroke="#2b2b2b" stroke-width="2.2"/><ellipse cx="${hx + 21}" cy="${hy + 1}" rx="13" ry="11.5" fill="#56664a" stroke="#2f3a28" stroke-width="1.2"/><circle cx="${hx + 15}" cy="${hy - 4}" r="4.3" fill="#a8dcea" stroke="#1f1f1f" stroke-width="1.6"/><circle cx="${hx + 25}" cy="${hy - 4}" r="4.3" fill="#a8dcea" stroke="#1f1f1f" stroke-width="1.6"/><rect x="${hx + 25}" y="${hy + 3}" width="11" height="11" rx="3.5" fill="#2e2e2e"/><path d="M${hx + 28} ${hy + 5} v7 M${hx + 31} ${hy + 5} v7 M${hx + 34} ${hy + 5} v7" stroke="#6b6b6b" stroke-width="1"/>`;
  if (has("polo")) head = `<path d="M${hx - 6} ${hy + 4} L${hx + 4} ${hy + 1} L${hx + 2} ${hy + 13} Z" fill="#c8102e" stroke="#8a0b20" stroke-width="1.1" stroke-linejoin="round"/><path d="M${hx - 6} ${hy + 15} L${hx + 4} ${hy + 1} L${hx + 6} ${hy + 15} Z" fill="#a50d26" stroke="#8a0b20" stroke-width="1.1" stroke-linejoin="round"/>` + head;
  if (has("badgeaplus")) head += `<circle cx="${hx + 6}" cy="${hy - 13}" r="6.2" fill="#5c1229" stroke="#f4a7b9" stroke-width="1"/><text x="${hx + 5.3}" y="${hy - 9.5}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="9" fill="#f4a7b9">A<tspan font-size="6" dy="-3.5">+</tspan></text>`;
  if (has("hat67")) head += `<path d="M${hx + 3} ${hy - 12} Q${hx + 17} ${hy - 36} ${hx + 31} ${hy - 12} Z" fill="#e8483f" stroke="#a8261f" stroke-width="1.2"/><rect x="${hx + 1}" y="${hy - 15}" width="32" height="6" rx="3" fill="#b8302a"/><circle cx="${hx + 17}" cy="${hy - 31}" r="3.6" fill="#fff" stroke="#ddd"/><text x="${hx + 17}" y="${hy - 17.5}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="8" fill="#fff">67</text>`;
  if (has("glasses67")) head += `<g font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="7.5" text-anchor="middle"><circle cx="${hx + 14.5}" cy="${hy - 4}" r="5" fill="#fff" stroke="#1b1b1b" stroke-width="1.5"/><circle cx="${hx + 25.5}" cy="${hy - 4}" r="5" fill="#fff" stroke="#1b1b1b" stroke-width="1.5"/><path d="M${hx + 19.5} ${hy - 4} h1" stroke="#1b1b1b" stroke-width="1.5"/><text x="${hx + 14.5}" y="${hy - 1.2}" fill="#1b1b1b">6</text><text x="${hx + 25.5}" y="${hy - 1.2}" fill="#1b1b1b">7</text></g>`;
  if (has("nyscarf")) head = `<rect x="${hx - 7}" y="${hy + 1}" width="13" height="10" rx="3" fill="#2e7d32"/><path d="M${hx - 4} ${hy + 1} v10 M${hx + 1} ${hy + 1} v10" stroke="#fff" stroke-width="2"/><rect x="${hx - 4}" y="${hy + 8}" width="6" height="14" rx="2" fill="#2e7d32" transform="rotate(14 ${hx - 1} ${hy + 8})"/><path d="M${hx - 4} ${hy + 14} h6 M${hx - 4} ${hy + 18} h6" stroke="#e53935" stroke-width="2" transform="rotate(14 ${hx - 1} ${hy + 8})"/>` + head;
  if (has("beard")) head += `<g fill="#fff" stroke="#d5dae1" stroke-width="1">${[[9, 7, 4.5], [14, 12, 5.5], [21, 15, 6], [28, 13, 5.5], [33, 8, 4.5], [18, 20, 4.8], [25, 20, 4.5]].map(([dx, dy, r]) => `<circle cx="${hx + dx}" cy="${hy + dy}" r="${r}"/>`).join("")}</g><g fill="#fff"><circle cx="${hx + 14}" cy="${hy + 12}" r="4.2"/><circle cx="${hx + 21}" cy="${hy + 15}" r="4.8"/><circle cx="${hx + 28}" cy="${hy + 13}" r="4.2"/><circle cx="${hx + 21}" cy="${hy + 19}" r="3.6"/></g><path d="M${hx + 21} ${hy + 5} q-5 -3 -9 1 q4 3 9 -1 q5 -3 9 1 q-4 3 -9 -1 Z" fill="#fff" stroke="#d5dae1" stroke-width="1"/>`;
  if (has("rednose")) head += `<circle cx="${hx + 34}" cy="${hy + 1}" r="4.6" fill="#ff2d2d" stroke="#b71c1c" stroke-width="1"/><circle cx="${hx + 32.6}" cy="${hy - .6}" r="1.3" fill="#fff" opacity=".85"/>`;
  if (has("earmuffs")) head += `<path d="M${hx + 4} ${hy - 4} Q${hx + 10} ${hy - 27} ${hx + 30} ${hy - 13}" stroke="#d81b60" stroke-width="2.6" fill="none"/>${[[0, 0], [3.2, -3], [-3, -2.6], [3, 3], [-3, 3]].map(([dx, dy]) => `<circle cx="${hx + 4 + dx}" cy="${hy - 1 + dy}" r="4.2" fill="#fff" stroke="#f3b6cc" stroke-width=".8"/>`).join("")}<circle cx="${hx + 4}" cy="${hy - 1}" r="3.4" fill="#fff"/>`;
  if (has("antlers")) head += `<g stroke="#8d5a2b" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${hx + 9} ${hy - 12} L${hx + 6} ${hy - 24} L${hx + 1} ${hy - 31} M${hx + 6} ${hy - 24} L${hx + 12} ${hy - 30} M${hx + 7.4} ${hy - 19} L${hx + 1} ${hy - 21}"/><path d="M${hx + 25} ${hy - 12} L${hx + 28} ${hy - 24} L${hx + 33} ${hy - 31} M${hx + 28} ${hy - 24} L${hx + 22} ${hy - 30} M${hx + 26.6} ${hy - 19} L${hx + 33} ${hy - 21}"/></g>`;
  if (has("nyhat")) head += `<path d="M${hx + 4} ${hy - 14} Q${hx + 10} ${hy - 34} ${hx + 24} ${hy - 31} Q${hx + 33} ${hy - 29} ${hx + 38} ${hy - 22} L${hx + 31} ${hy - 14} Z" fill="#e53935" stroke="#a31515" stroke-width="1.2" stroke-linejoin="round"/><rect x="${hx + 1}" y="${hy - 17}" width="33" height="6.5" rx="3.2" fill="#fff" stroke="#dfe3e8" stroke-width="1"/><circle cx="${hx + 38}" cy="${hy - 22}" r="4.3" fill="#fff" stroke="#dfe3e8" stroke-width="1"/>`;
  if (has("snowflake")) head += `<g stroke="#5aa7e8" stroke-width="1.6" stroke-linecap="round">${[0, 60, 120].map(a => { const r = a * Math.PI / 180, cx = hx + 28, cy = hy - 15, dx = 6 * Math.cos(r), dy = 6 * Math.sin(r); return `<path d="M${(cx - dx).toFixed(1)} ${(cy - dy).toFixed(1)} L${(cx + dx).toFixed(1)} ${(cy + dy).toFixed(1)}"/>`; }).join("")}</g><circle cx="${hx + 28}" cy="${hy - 15}" r="1.6" fill="#fff" stroke="#5aa7e8"/>`;
  if (has("crown")) head += `<path d="M${hx + 8} ${hy - 13} L${hx + 7} ${hy - 25} L${hx + 12.5} ${hy - 19} L${hx + 17} ${hy - 28} L${hx + 21.5} ${hy - 19} L${hx + 27} ${hy - 25} L${hx + 26} ${hy - 13} Z" fill="#f2c230" stroke="#b8860b" stroke-width="1.2"/><circle cx="${hx + 17}" cy="${hy - 17}" r="1.8" fill="#e8483f"/>`;
  head += bigStar;
  const pop = falling ? `<text class="poptxt" x="${segX(len + falling - 1) - 2}" y="12">${esc(popName())}.pop()</text>` : "";
  const t67 = anim === "six7" ? `<text class="t67 a" x="${segX(N - 1) + 4}" y="14">6</text><text class="t67 b" x="${segX(0) + 30}" y="14">7</text>` : "";
  // анімація телепорту (безкоштовно до «Телепорту»): змійка ціла пірнає в помаранчевий портал праворуч і виринає з синього ліворуч
  // анімація телепорту: змійка їде праворуч, пірнає в помаранчевий портал і виринає з синього.
  // Довжина петлі дорівнює відстані між порталами, тож останній кадр збігається з розрізаною змійкою — без ривка
  if (has("teleport") && o.tpRun && !o.crop && N >= 4) {
    const whole = `${g}<g class="head">${head}</g>`;
    const cut = segX(2) + 11, left = segX(N - 1), frontLen = segX(0) + 58 - cut;
    const fF = left - cut, fB = frontLen + 22, L = fB - fF, pB = cut + fF, pO = cut + fB, y2 = segY(2);
    const ring = (x, c1, c2) => `<ellipse cx="${x}" cy="${y2}" rx="4.5" ry="17" fill="${c2}" opacity=".35"/><ellipse cx="${x}" cy="${y2}" rx="3" ry="15" fill="none" stroke="${c1}" stroke-width="2.6"/>`;
    const copy = dx => `<g transform="translate(${dx} 0)">${whole}</g>`;
    return `<svg class="snake ${o.cls || ""}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Змійка проходить крізь портал">${bg}
      <clipPath id="${uid}tp"><rect x="${pB}" y="-40" width="${pO - pB}" height="${H + 80}"/></clipPath>
      <g clip-path="url(#${uid}tp)"><g class="tpmove" style="--tw:${L}px">${copy(fF - L)}${copy(fF)}${copy(fB)}</g></g>
      ${ring(pB - 1, "#2b9bd6", "#7cc8ff")}${ring(pO + 1, "#f08a24", "#ffc27a")}</svg>`;
  }
  return `<svg class="snake ${o.cls || ""} ${anim ? "anim-" + anim : ""}" viewBox="${o.crop ? `${segX(len - 1) - 6} 0 ${W - segX(len - 1) + 6} ${H}` : `0 0 ${W} ${H}`}" role="img" aria-label="Змійка, сегментів: ${len} з ${N}">${bg}${g}${tele ? `<g transform="translate(${dxF} 0)">` : ""}<g class="head">${head}</g>${tele ? "</g>" : ""}${pop}${t67}</svg>`;
}

// ---------- гардероб (спільний для всіх ігор) ----------
let pendingBuy = null; // перший клік по товару — «натисни ще раз», другий — купівля
let wardMode = "mine";   // «mine» — мій гардероб (те, що є), «shop» — магазин (що можна купити)
let paintTarget = "all"; // що фарбуємо: "all" — усю змійку, "h" — голову, 0..N-1 — блок
// права колонка гардероба: що зараз вдягнуто (із кнопкою «зняти»), зірки й байти та швидкий перехід до розділів
function wardSide(wr, pv, back, backLabel) {
  if (!wr || !pv) return;
  const p = store.profile, nm = (list, id) => (list.find(x => x.id === id) || {}).name;
  const accs = String(p.acc || "none").split(",").filter(a => a && a !== "none");
  const worn = [
    ["Забарвлення", Object.keys(p.mix || {}).length ? "Мікс блоків" : nm(SKINS, p.skin)],
    ["Голова", nm(HEADS, p.head)], ["Емоція", p.face && p.face !== "happy" ? nm(FACES, p.face) : ""], ["Форма", nm(SHAPES, p.shape)],
    ["Фон", p.bg && p.bg !== "none" ? nm(BGS, p.bg) : ""], ["Анімація", p.anim && p.anim !== "none" ? nm(ANIMS, p.anim) : ""],
  ].filter(x => x[1]);
  const heads = [...wr.querySelectorAll(":scope > h3, :scope > .nysec > h3")];
  heads.forEach((h, i) => { h.id = "wsec" + i; });
  const stars = totalStars();
  pv.insertAdjacentHTML("beforeend", `
    <div class="wpstats"><span>★ ${stars}</span><span>${bytesLeft()} ${bytesWord(bytesLeft())}</span></div>
    <div class="wpblock"><div class="wph">Зараз на змійці</div>
      <ul class="wpworn">${worn.map(([k, v]) => `<li><span class="muted">${k}</span> ${esc(v)}</li>`).join("")}
      ${accs.map(a => `<li class="wpacc"><span>${esc(nm(ACCS, a) || a)}</span><button class="wpx" data-take="${esc(a)}" title="Зняти">✕</button></li>`).join("") || `<li class="muted">Аксесуарів немає</li>`}</ul></div>
    <div class="wpblock wpnav"><div class="wph">Розділи</div>${heads.map((h, i) => `<button class="wpjump" data-to="wsec${i}">${esc(h.textContent.trim())}</button>`).join("")}</div>`);
  pv.querySelectorAll("[data-take]").forEach(b => b.onclick = () => {
    const l = accs.filter(a => a !== b.dataset.take); p.acc = l.length ? l.join(",") : "none";
    const y = scrollY; save("profile"); scheduleSync(); renderWardrobe(back, backLabel); scrollTo(0, y);
  });
  pv.querySelectorAll("[data-to]").forEach(b => b.onclick = () => { const h = document.getElementById(b.dataset.to); if (h) scrollTo({ top: h.getBoundingClientRect().top + scrollY - 12, behavior: "smooth" }); });
}
function renderWardrobe(back, backLabel) {
  const total = totalStars(), maxAll = GAMES.reduce((s, g) => s + g.max, 0), p = store.profile, left = bytesLeft();
  const tile = (x, kind) => {
    const curSkin = paintTarget === "all" ? (Object.keys(p.mix || {}).length ? null : p.skin) : ((p.mix || {})[paintTarget] || p.skin);
    const curAnim = p.anim && p.anim !== "none" ? p.anim : "none", curShape = p.shape || "square";
    const open = isOpen(x), sel = open && (kind === "set" ? false : kind === "bg" ? (p.bg || "none") === x.id : kind === "anim" ? curAnim === x.id : kind === "shape" ? curShape === x.id : kind === "headtype" ? (p.head || "snake") === x.id : kind === "face" ? (p.face || "happy") === x.id : kind === "skin" ? curSkin === x.id : x.id === "none" ? !accList().length : hasAcc(x.id));
    const prev = kind === "set" ? snakeSVG({ len: maxHearts(), skin: x.items[0], acc: x.items.filter(id => ACCS.some(a => a.id === id)).join(","), anim: x.items.find(id => ANIMS.some(a => a.id === id)), bg: x.items.find(id => BGS.some(a => a.id === id)) })
      : kind === "anim" ? snakeSVG({ len: maxHearts(), anim: x.id, acc: "none", bg: "none" })
      : kind === "bg" ? snakeSVG({ len: maxHearts(), bg: x.id, acc: "none" })
      : kind === "shape" ? snakeSVG({ len: maxHearts(), shape: x.id, acc: "none", bg: "none" })
      : kind === "headtype" ? snakeSVG({ len: maxHearts(), headType: x.id, acc: "none", bg: "none" })
      : kind === "face" ? snakeSVG({ len: maxHearts(), face: x.id, acc: "none", bg: "none" })
      : snakeSVG(kind === "skin" ? { len: maxHearts(), skin: x.id, acc: "none", bg: "none" } : { len: maxHearts(), acc: x.id, bg: "none" });
    if (kind === "extra") return `<button class="wtile shop extra ${open ? "sel" : ""} ${pendingBuy === x.id ? "confirm" : ""}" data-kind="extra" data-id="${x.id}" ${open || left >= x.price ? "" : "disabled"}>
      ${snakeSVG({ len: N + 1, max: N + 1, acc: "none", bg: "none" })}<span class="wname">${esc(x.name)} ❤</span>
      <span class="wlock">${open ? "Куплено · на рівнях 6 життів" : pendingBuy === x.id ? `Натисни ще раз, щоб купити за ${x.price}` : left >= x.price ? `Купити за ${x.price} ${bytesWord(x.price)}` : `Коштує ${x.price} ${bytesWord(x.price)}`}</span></button>`;
    const cost = kind === "set" ? setCost(x) : x.price;
    const shop = x.price && !open, can = shop && left >= cost;
    if (kind === "set" && open) return `<div class="wtile set" data-id="${x.id}">${prev}<span class="wname">${esc(x.name)}</span><span class="wlock">Куплено</span></div>`;
    const label = sel ? (kind === "acc" && x.id !== "none" ? "Вдягнуто · зняти" : "Обрано") : open ? (kind === "acc" && SLOT[x.id] ? "Відкрито · " + SLOT_NAME[SLOT[x.id]] : "Відкрито")
      : shop ? (pendingBuy === x.id ? `Натисни ще раз, щоб купити за ${cost}` : can ? `Купити за ${cost} ${bytesWord(cost)}` : `Коштує ${cost} ${bytesWord(cost)}`)
      : x.combo ? "Купи " + x.combo.map(id => "«" + ALLITEMS().find(y => y.id === id).name + "»").join(" і ")
      : (x.secret ? "Секрет" : x.ach ? "Секрет: " + ACH[x.ach].toLowerCase() : `Потрібно ★ ${x.need}`);
    return `<button class="wtile ${sel ? "sel" : ""} ${shop ? "shop" : ""} ${pendingBuy === x.id ? "confirm" : ""}" data-kind="${kind}" data-id="${x.id}" ${open || can ? "" : "disabled"}>
      ${prev}<span class="wname">${esc(x.name)}</span>
      <span class="wlock">${label}</span></button>`;
  };
  // гардероб — те, що вже є; магазин — те, що можна купити або ще відкрити
  const KINDS = [["skin", SKINS], ["acc", ACCS], ["headtype", HEADS], ["face", FACES], ["shape", SHAPES], ["bg", BGS], ["anim", ANIMS]];
  const mineCount = KINDS.reduce((n, [, l]) => n + l.filter(isOpen).length, 0);
  const closed = (l, f) => l.filter(x => !isOpen(x) && f(x));
  const shopCount = KINDS.reduce((n, [, l]) => n + closed(l, x => x.price).length, 0) + SETS.filter(x => !isOpen(x)).length + (isOpen(EXTRA) ? 0 : 1);
  const grid = list => `<div class="wgrid">${list.join("")}</div>`;
  const sec = (title, note, list) => list.length ? `<h3>${title}</h3>${note ? `<p class="status">${note}</p>` : ""}${grid(list)}` : "";
  const shopHtml = () => {
    const ny = [...SETS.filter(x => x.ny && !isOpen(x)).map(x => tile(x, "set")), ...KINDS.flatMap(([k, l]) => closed(l, x => x.ny).map(x => tile(x, k)))];
    const html = (ny.length ? `<div class="nysec"><h3>🎄 Новорічна колекція</h3><p class="status">Новорічні речі за байти. А ще тут сховано один секрет.</p>${grid(ny)}</div>` : "")
      + sec("Комплекти й покращення", "«Шостий сегмент» — це одне додаткове життя на кожному рівні. Купити його можна лише один раз.",
        [...(isOpen(EXTRA) ? [] : [tile(EXTRA, "extra")]), ...SETS.filter(x => !x.ny && !isOpen(x)).map(x => tile(x, "set"))])
      + sec("Скіни", "", closed(SKINS, x => x.price && !x.ny).map(x => tile(x, "skin")))
      + sec("Аксесуари", "", closed(ACCS, x => x.price && !x.ny).map(x => tile(x, "acc")))
      + sec("Голови", "", closed(HEADS, x => x.price && !x.ny).map(x => tile(x, "headtype")))
      + sec("Емоції", "", closed(FACES, x => x.price && !x.ny).map(x => tile(x, "face")))
      + sec("Форма блоків", "", closed(SHAPES, x => x.price && !x.ny).map(x => tile(x, "shape")))
      + sec("Фони", "", closed(BGS, x => x.price && !x.ny).map(x => tile(x, "bg")))
      + sec("Анімації", "", closed(ANIMS, x => x.price && !x.ny).map(x => tile(x, "anim")))
      + sec("Ще закрито", "Ці речі не купуються: їх відкривають зірки або секрети.", KINDS.flatMap(([k, l]) => closed(l, x => !x.price && !x.ny).map(x => tile(x, k))));
    return html || `<p class="status">Ти вже маєш усе, що є в магазині!</p>`;
  };
  app().innerHTML = `<div class="center wardrobe">
    <button class="link" id="back">← ${esc(backLabel || "Назад")}</button>
    <h2>Гардероб</h2>
    <aside class="wpreview" aria-label="Твоя змійка">${snakeSVG({ len: maxHearts(), cls: "big" })}<div class="wpname">${esc(p.name)}</div><div class="status wpbytes">Байтів: <b>${left}</b></div></aside>
    <div class="pet">
      <div class="petinfo"><label class="answer-label" for="petname">Ім'я змійки</label>
      <input type="text" id="petname" maxlength="16" value="${esc(p.name)}" autocomplete="off">
      <div class="status">У тебе ★ ${total} з ${maxAll} в усіх іграх. Більше зірок — більше скінів.</div>
      <div class="status">${streakBadge()} Найдовша серія: ${(p.streak || {}).best || 0} ${daysWord((p.streak || {}).best || 0)}.</div>
      <div class="status bytes">Байтів: <b>${left}</b>. Їх дають за правильні відповіді з першої спроби на рівнях, які ти проходиш уперше, і ще ${BYTES_PERFECT} за рівень без помилок.</div></div></div>
    <div class="wtabs" role="tablist">
      <button class="wtab ${wardMode === "mine" ? "on" : ""}" data-mode="mine" role="tab">👕 Мій гардероб <span class="wtabn">${mineCount}</span></button>
      <button class="wtab ${wardMode === "shop" ? "on" : ""}" data-mode="shop" role="tab">🛒 Магазин <span class="wtabn">${shopCount}</span></button>
    </div>
    ${wardMode === "mine" ? `
    <h3>Забарвлення</h3>
    <p class="status">Змійку можна зібрати з різних блоків. Обери, що фарбуєш, а потім забарвлення.</p>
    <div class="paint">${[["all", "Усю змійку"], ["h", "Голову"], ...Array.from({ length: maxHearts() }, (_, i) => [String(i), "Блок " + i])].map(([k, t]) => `<button class="pchip ${String(paintTarget) === k ? "on" : ""}" data-t="${k}">${t}</button>`).join("")}</div>
    <div class="wgrid">${SKINS.filter(isOpen).map(x => tile(x, "skin")).join("")}</div>
    <h3>Аксесуари</h3>
    <p class="status">Можна вдягти кілька речей одразу, але по одній на кожне місце: одну шапку, одні окуляри і так далі. Клік по вдягнутій речі знімає її.</p>
    <div class="wgrid">${ACCS.filter(isOpen).map(x => tile(x, "acc")).join("")}</div>
    <h3>Голова</h3>
    <div class="wgrid">${HEADS.filter(isOpen).map(x => tile(x, "headtype")).join("")}</div>
    <h3>Емоції</h3>
    <p class="status">Обличчя, з яким змійка ходить весь час. На рівнях після помилки вона однаково засмутиться, а після правильної відповіді — здивується.</p>
    <div class="wgrid">${FACES.filter(isOpen).map(x => tile(x, "face")).join("")}</div>
    <h3>Форма блоків</h3>
    <div class="wgrid">${SHAPES.filter(isOpen).map(x => tile(x, "shape")).join("")}</div>
    <h3>Фон</h3>
    <p class="status">Візерунок за змійкою на прозорому тлі.</p>
    <div class="wgrid">${BGS.filter(isOpen).map(x => tile(x, "bg")).join("")}</div>
    <h3>Анімації</h3>
    <p class="status">Анімацію видно на великій змійці: на головній сторінці й тут, у гардеробі.</p>
    <div class="wgrid">${ANIMS.filter(isOpen).map(x => tile(x, "anim")).join("")}</div>
    ${isOpen(EXTRA) ? `<h3>Покращення</h3><div class="wgrid">${tile(EXTRA, "extra")}</div>` : ""}
    <p class="status wshopnote">Більше скінів, голів і аксесуарів — у <button class="link" id="toshop">магазині</button>.</p>`
    : shopHtml()}
  </div>`;
  // змійка праворуч займає стільки рядків, скільки є розділів — без порожніх рядків унизу
  { const wr = app().querySelector(".wardrobe"), pv = wr && wr.querySelector(".wpreview"); if (pv) pv.style.gridRow = `1 / span ${Math.max(1, wr.children.length - 1)}`; wardSide(wr, pv, back, backLabel); }
  $("#back").onclick = back;
  app().querySelectorAll(".wtab").forEach(b => b.onclick = () => { wardMode = b.dataset.mode; pendingBuy = null; renderWardrobe(back, backLabel); });
  if ($("#toshop")) $("#toshop").onclick = () => { wardMode = "shop"; pendingBuy = null; renderWardrobe(back, backLabel); scrollTo(0, 0); };
  $("#petname").addEventListener("change", e => { p.name = e.target.value.trim().slice(0, 16) || "Пітоша"; p.nameAt = Date.now(); save("profile"); renderWardrobe(back, backLabel); });
  app().querySelectorAll(".wtile").forEach(b => b.onclick = () => {
    const kind = b.dataset.kind, x = ALLITEMS().find(y => y.id === b.dataset.id);
    if (x.price && !isOpen(x)) {
      if (pendingBuy !== x.id) { pendingBuy = x.id; renderWardrobe(back, backLabel); return; }
      const cost = kind === "set" ? setCost(x) : x.price;
      if (bytesLeft() < cost) return;
      p.spent = bytesSpent() + cost;
      p.bought = [...(p.bought || []), x.id]; toast(`Куплено: ${x.name}! Тепер це в гардеробі`);
      if (kind === "extra") { pendingBuy = null; save("profile"); scheduleSync(true); renderWardrobe(back, backLabel); return; }
    }
    if (kind === "extra") return;
    pendingBuy = null;
    const id = b.dataset.id;
    if (kind === "set") {   // одразу вдягаємо весь комплект
      x.items.forEach(it => { if (SKINS.some(y => y.id === it)) { p.skin = it; p.mix = {}; } else if (ANIMS.some(y => y.id === it)) p.anim = it; else if (BGS.some(y => y.id === it)) p.bg = it;
        else { const l = accList().filter(a => !SLOT[it] || SLOT[a] !== SLOT[it]); l.push(it); p.acc = l.join(","); } });
    } else if (kind === "anim") p.anim = id;
    else if (kind === "bg") p.bg = id;
    else if (kind === "shape") p.shape = id;
    else if (kind === "headtype") p.head = id;
    else if (kind === "face") p.face = id;
    else if (kind === "skin") {
      if (paintTarget === "all") { p.skin = id; p.mix = {}; }
      else { p.mix = Object.assign({}, p.mix, { [paintTarget]: id }); }
    } else if (id === "none") p.acc = "none";
    else if (hasAcc(id)) { const l = accList().filter(a => a !== id); p.acc = l.length ? l.join(",") : "none"; }
    else { const l = accList().filter(a => !SLOT[id] || SLOT[a] !== SLOT[id]); l.push(id); p.acc = l.join(","); }
    save("profile"); renderWardrobe(back, backLabel);
  });
  app().querySelectorAll(".paint .pchip").forEach(b => b.onclick = () => { paintTarget = b.dataset.t; renderWardrobe(back, backLabel); });
}

// ---------- вихід з гри під час рівня ----------
// Гра повідомляє, чи йде рівень (isActive), і отримує штраф (onPenalty) з причиною, кількістю сегментів і часом.
const GRACE = 1500, AWAY_STEP = 30000;
let leaveCfg = { isActive: () => false, onPenalty: () => {} };
let awaySince = 0, guardOpen = false, wasFull = false;
function goneAway() { if (leaveCfg.isActive() && !awaySince) awaySince = Date.now(); }
function cameBack() {
  if (!awaySince || document.hidden) return;
  const t = Date.now() - awaySince; awaySince = 0;
  if (!leaveCfg.isActive()) return;
  // коротке перемикання (до 1,5 с) не штрафуємо, але рахуємо — учителька бачить його в таблиці
  if (t < GRACE) { if (!guardOpen && leaveCfg.onPeek) leaveCfg.onPeek(t); return; }
  // якщо заслона вже висить, за сам вихід уже знято — рахуємо лише час
  const n = (guardOpen ? 0 : 1) + Math.floor(t / AWAY_STEP);
  leaveCfg.onPenalty("away", n, t, guardOpen);
}
document.addEventListener("visibilitychange", () => document.hidden ? goneAway() : cameBack());
window.addEventListener("blur", goneAway);
window.addEventListener("focus", cameBack);
// мишка за межами сторінки (наприклад, на другому моніторі) довше 2 с — не штраф, лише лічильник для вчительки
const MOUSE_OUT = 2000;
let mouseOutSince = 0;
document.documentElement.addEventListener("mouseleave", () => { if (leaveCfg.isActive() && !mouseOutSince) mouseOutSince = Date.now(); });
document.documentElement.addEventListener("mouseenter", () => {
  if (!mouseOutSince) return;
  const t = Date.now() - mouseOutSince; mouseOutSince = 0;
  if (t >= MOUSE_OUT && leaveCfg.isActive() && !document.hidden && leaveCfg.onMouseOut) leaveCfg.onMouseOut(t);
});
document.addEventListener("fullscreenchange", () => {
  if (document.fullscreenElement) { wasFull = true; return; }
  if (!wasFull) return;
  wasFull = false;
  if (leaveCfg.isActive()) leaveCfg.onPenalty("fullscreen", 1, 0, guardOpen);
});
// ---------- інструменти розробника (F12) під час рівня чи тесту ----------
// Комбінації, що відкривають їх, і пункт «Перевірити» в меню правої кнопки не працюють, поки йде рівень.
// Зміну розміру вікна НЕ рахуємо виходом: діти на телефонах збільшують сторінку, щоб роздивитися дрібне.
window.addEventListener("keydown", e => {
  if (!leaveCfg.isActive()) return;
  const k = (e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (e.key === "F12" || (mod && (e.shiftKey || e.altKey) && ["i", "j", "c", "ш", "о", "с"].includes(k)) || (mod && ["u", "г"].includes(k) && !e.shiftKey)) {
    e.preventDefault(); e.stopPropagation(); toast("Інструменти розробника під час рівня вимкнені 🙂");
  }
}, true);
window.addEventListener("contextmenu", e => { if (leaveCfg.isActive()) e.preventDefault(); }, true);
// o: { reason, lost, time, hearts, max }
function showGuard(o) {
  guardOpen = true;
  let g = document.getElementById("guard");
  if (!g) { g = document.createElement("div"); g.id = "guard"; g.setAttribute("role", "alertdialog"); g.setAttribute("aria-modal", "true"); document.body.appendChild(g); }
  const what = o.reason === "fullscreen" ? "Ти вийшов(-ла) з повноекранного режиму." : o.reason === "devtools" ? "Ти відкрив(-ла) інструменти розробника (F12)." : "Ти переходив(-ла) на іншу вкладку чи в інший застосунок.";
  const lost = o.lost || 1, tm = o.time || 0;
  const word = lost === 1 ? "сегмент" : lost < 5 ? "сегменти" : "сегментів";
  g.innerHTML = `<div class="guardcard">
    ${snakeSVG({ len: o.hearts, mood: "sad", cls: "big" })}
    <div class="stamp">Мінус ${lost === 1 ? "сегмент" : lost + " " + word}!</div>
    <p>${what}${tm >= GRACE ? ` Тебе не було ${fmtTime(tm)}.` : ""} ${esc(store.profile.name)} злякалась і загубила ${lost === 1 ? "шматок хвоста" : lost + " " + word}. Лишилось сегментів: ${o.hearts} з ${o.max}.</p>
    <p class="status">Кожні 30 секунд поза грою — ще мінус сегмент.</p>
    <button class="btn" id="guard-back">Повернутися до гри</button>
  </div>`;
  g.hidden = false;
  document.getElementById("guard-back").onclick = () => { hideGuard(); goFullscreen(); };
  document.getElementById("guard-back").focus();
}
function hideGuard() { guardOpen = false; awaySince = 0; const g = document.getElementById("guard"); if (g) g.hidden = true; if (leaveCfg.onHide) leaveCfg.onHide(); }
function goFullscreen() {
  try { const el = document.documentElement; if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {}); } catch (e) {}
}
function leaveFullscreen() {
  wasFull = false;
  try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); } catch (e) {}
}
function toast(text) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "alert"); document.body.appendChild(t); }
  t.textContent = text; t.className = "show";
  clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.className = ""; }, 4500);
}

window.KV = {
  VERSION, GAMES, CATS, esc, md, shuffle, fmtTime, starStr, $, app,
  get session() { return session; }, get offline() { return offline; }, get access() { return access; },
  profile, gameData, totalStars, save, scheduleSync, pull, call, syncLabel, boot, logout, whoami, bindWhoami,
  useGame: (id, summaryFn, levelIds) => { currentGame = id; gameSummary = summaryFn; const G = GAMES.find(g => g.id === id); if (G) G.levelIds = levelIds; },
  N, maxHearts, hasExtra, SKINS, ACCS, ALLITEMS, ACH, isOpen, godTouch, godGift, GOD_EVERY, GOD_CAP, devilQuit, devilFine, ROBO_Q, DEVIL_EVERY, DEVIL_FINE, openIds, achieve, snakeSVG, renderWardrobe, hasAcc, leaders, bytesLeft, bytesWord, BYTES_PERFECT, streakTouch, streakNow, streakBadge, daysWord, STREAK_EVERY,
  leave: { configure: cfg => { leaveCfg = Object.assign({ isActive: () => false, onPenalty: () => {}, onPeek: null, onMouseOut: null }, cfg); }, GRACE, AWAY_STEP },
  get guardOpen() { return guardOpen; }, showGuard, hideGuard, goFullscreen, leaveFullscreen, toast,
  isWinterBreak, isNySeason, nyDecor,
};

// ---------- новорічні прикраси порталу: гірлянда згори й легкий сніг ----------
// Сніг ховається, поки йде рівень, щоб не заважав. Вимикач ❄ — біля перемикача теми.
function nyDecor() {
  if (!isNySeason() || !document.body) return;
  let g = document.getElementById("nygarland");
  if (!g) {
    g = document.createElement("div"); g.id = "nygarland"; g.setAttribute("aria-hidden", "true");
    // візерунок шириною 200 px повторюється вздовж екрана, тож на широких екранах гірлянда не розтягується й не обрізається
    const tile = (ks, wire) => { const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="34" viewBox="0 0 200 34">${wire ? `<path d="M0 6 Q25 16 50 6 Q75 20 100 6 Q125 16 150 6 Q175 20 200 6" stroke="#4a5a4a" stroke-width="2" fill="none"/>` : ""}${ks.map(k => `<rect x="${k * 50 + 22}" y="${k % 2 ? 12 : 9}" width="6" height="4" rx="1" fill="#6b7280"/><ellipse cx="${k * 50 + 25}" cy="${k % 2 ? 21 : 18}" rx="5" ry="7" fill="${NY_LIGHTS[k]}"/>`).join("")}</svg>`;
      return `url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27")}')`; };
    g.innerHTML = `<div style="background-image:${tile([], true)}"></div><div class="nyb" style="background-image:${tile([0, 2])}"></div><div class="nyb b" style="background-image:${tile([1, 3])}"></div>`;
    document.body.appendChild(g);
    const sn = document.createElement("div"); sn.id = "nysnow"; sn.setAttribute("aria-hidden", "true");
    sn.innerHTML = Array.from({ length: 28 }, (_, k) => { const q = (k * 37) % 100, d = 7 + (k * 13) % 9, sz = 3 + (k * 7) % 5;
      return `<i style="left:${q}%;width:${sz}px;height:${sz}px;animation-duration:${d}s;animation-delay:-${((k * 1.9) % d).toFixed(1)}s;--dx:${(k % 2 ? 1 : -1) * (10 + k % 20)}px"></i>`; }).join("");
    document.body.appendChild(sn);
    setInterval(() => document.body.classList.toggle("ny-busy", !!(leaveCfg.isActive() || guardOpen)), 1000);
  }
  document.body.classList.toggle("ny-off", !!store.profile.nyOff);
  const b = document.getElementById("nysw");
  if (b) { b.classList.toggle("off", !!store.profile.nyOff); b.title = store.profile.nyOff ? "Увімкнути сніг і гірлянду" : "Вимкнути сніг і гірлянду"; }
}
function nyToggle() { store.profile.nyOff = !store.profile.nyOff; save("profile"); nyDecor(); }
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", nyDecor); else nyDecor();
})();

// ---------- нагадування про чесність: маленька зноска в кожному завданні ----------
// Ставимо після умови (разом з її кодом чи малюнком) — перед варіантами відповіді чи полем для неї.
window.KV_HONEST = function (card) {
  if (!card || card.querySelector(".honest")) return;
  const note = document.createElement("p"); note.className = "honest";
  note.textContent = "Виконуй завдання самостійно: без сторонньої допомоги й без ШІ. Зірки й байти мають показувати саме твої знання.";
  const STATIC = "pre, .code, .gbox, .flowbox, .files, figure, img, .tree, .codebox";
  let at = card.querySelector(".q");
  if (at) {
    while (at.nextElementSibling && at.nextElementSibling.matches(STATIC)) at = at.nextElementSibling;
    at.after(note); return;
  }
  const inter = card.querySelector(".options, .answer-input, textarea, .editor, .vkb, .bins, .pool, .fpool, .board, canvas");
  if (inter) { inter.before(note); return; }
  const fb = card.querySelector("#fb"); if (fb) fb.before(note); else card.appendChild(note);
};
