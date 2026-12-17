/* Тест на оцінку (1–12). Одна спроба: кожен вихід з тесту й новий початок — мінус 1 бал до максимальної оцінки.
   Стан тесту (спроби, результат, «завершено остаточно») зберігає таблиця, тож почати заново без штрафу не вийде й з іншого комп'ютера.
   Зміст — window.EXAM = { id, title, eyebrow, topics, items }. Завдання: quiz, output і тренажери з core/sims.js (keys, sort, explorer). */
(function () {
"use strict";
const E = window.EXAM, app = document.getElementById("app");
const $ = s => app.querySelector(s);
const esc = KV.esc, md = KV.md;
const pre = code => `<pre class="code">${esc(code)}</pre>`;
const CAT = (() => { const g = KV.GAMES.find(x => x.id === E.id); return g && KV.CATS ? KV.CATS.find(c => c.games.includes(g.id)) : null; })();
const backHref = "../" + (CAT ? "#" + CAT.id : "");
let state = null, run = null, busy = false;

// ---------- підготовка завдань: V(...) — один з варіантів, G(() => …) — згенероване ----------
function resolve(it) {
  let guard = 0;
  while (it && (it.pick || it.gen) && guard++ < 10) it = it.pick ? it.pick[Math.floor(Math.random() * it.pick.length)] : it.gen();
  return it;
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- профіль: щоб у каталозі було видно «пройдено, оцінка …» ----------
function remember() {
  if (!state) return;
  const p = KV.profile(); p.exams = Object.assign({}, p.exams || {});
  p.exams[E.id] = { grade: state.done ? state.done.grade : null, final: !!state.final, attempts: state.attempts, inProgress: !!state.inProgress };
  KV.save("profile"); KV.scheduleSync(true);
}
async function server(action, extra) {
  const r = await KV.call(action, Object.assign({ test: E.id }, extra || {}));
  if (r && r.state) { state = r.state; remember(); }
  return r;
}
const ERR = { net: "Немає зв'язку з таблицею. Перевір інтернет і спробуй ще раз.", login: "Спершу увійди.", final: "Тест уже завершено остаточно.", unknown_action: "Скрипт таблиці застарів — попроси вчительку оновити його (версія 18 або новіша)." };
const errText = r => ERR[r && r.error] || ("Помилка: " + (r && r.error || "невідома"));

// ---------- двоклікове підтвердження без браузерних діалогів ----------
function confirm2(btn, askText, fn) {
  let armed = false, tm = 0;
  const label = btn.innerHTML;
  btn.onclick = () => {
    if (!armed) { armed = true; btn.innerHTML = askText; btn.classList.add("armed"); tm = setTimeout(() => { armed = false; btn.innerHTML = label; btn.classList.remove("armed"); }, 5000); return; }
    clearTimeout(tm); fn();
  };
}

// ---------- головний екран тесту ----------
function shell(inner) {
  KV.leaveFullscreen();
  const lv = document.getElementById("examleave"); if (lv) lv.hidden = true;
  document.body.classList.remove("is-play"); document.body.classList.add("is-map");
  app.innerHTML = `<div class="topnav"><a class="link" href="${backHref}">← ${CAT ? esc(CAT.title) : "Усі ігри"}</a>${KV.whoami()}</div>
    <div class="eyebrow">${esc(E.eyebrow)}</div><h1>${esc(E.title)}</h1>${inner}`;
  KV.bindWhoami();
}
async function home() {
  run = null;
  if (!KV.session || KV.offline) { shell(`<div class="card exam-card"><p>Тест на оцінку працює лише з інтернетом і після входу в акаунт. <a href="../">Увійди на головній сторінці</a> і повернися сюди.</p></div>`); return; }
  shell(`<p class="status">Завантажую стан тесту…</p>`);
  const r = await server("exam_get");
  if (!r || !r.ok) { shell(`<div class="card exam-card"><p>${esc(errText(r))}</p><div class="row"><button class="btn" id="again">Спробувати ще раз</button></div></div>`); $("#again").onclick = home; return; }
  const S = state, n = E.items.length;
  const rules = `<ul class="exam-rules">
      <li>Тест на <b>оцінку від 1 до 12</b> — її поставлять у щоденник. Теми: ${esc(E.topics)}.</li>
      <li>${n} завдань. На кожне — <b>одна відповідь</b>; правильно чи ні, тест не підказує.</li>
      <li>Якщо не знаєш, натисни «Пропустити» — завдання зарахується як неправильне.</li>
      <li>Пройти тест можна <b>один раз</b>. <b>Кожен вихід з тесту</b> — мінус 1 бал до максимальної оцінки: якщо вийти й почати заново, перейти на іншу вкладку чи в інший застосунок або вийти з повноекранного режиму.</li>
      <li>Наприкінці натисни «Завершити тест остаточно».</li>
    </ul>`;
  if (S.final) {
    shell(`<div class="card exam-card exam-final"><div class="exam-grade">${S.done.grade}</div>
      <h2>Тест завершено остаточно</h2>
      <p>Оцінка: <b>${S.done.grade}</b>. Правильних відповідей: ${S.done.score} з ${S.done.total}.${S.exits ? ` Виходів з тесту: ${S.exits}.` : ""}</p>
      <p class="status">Перепройти тест уже не можна.</p>
      <div class="row"><a class="btn" href="${backHref}">До каталогу</a></div></div>`);
    return;
  }
  if (S.done) return result();
  if (S.inProgress) {
    shell(`<div class="card exam-card"><h2>Тест було перервано</h2>
      <p>Ти вийшов(-ла) з тесту, не закінчивши його. Почати можна лише з початку, і максимальна оцінка тепер буде <b>${S.nextMax}</b>.</p>
      ${rules}<div class="row"><button class="btn" id="go">Почати заново (максимум ${S.nextMax})</button></div></div>`);
  } else {
    shell(`<div class="card exam-card"><h2>Правила</h2>${rules}
      <div class="row"><button class="btn" id="go">Почати тест</button></div></div>`);
  }
  confirm2($("#go"), "Точно починаємо? Натисни ще раз", start);
}

// ---------- проходження ----------
async function start() {
  if (busy) return; busy = true;
  KV.goFullscreen();   // як і рівні в іграх — на весь екран (просимо одразу після кліку, поки браузер дозволяє)
  const r = await server("exam_start");
  busy = false;
  if (!r || !r.ok) { home(); KV.toast(errText(r)); return; }
  run = { items: E.items.map(resolve), idx: 0, res: [], st: {} }; finishing = false; lastLeave = 0;
  try { localStorage.removeItem("kv-exam-" + E.id); } catch (e) {}
  document.body.classList.remove("is-map"); document.body.classList.add("is-play");
  renderItem();
}
function frame(it, body) {
  const n = run.items.length, pct = Math.round(run.idx / n * 100);
  app.innerHTML = `
  <div class="topbar exam-top">
    <div class="row"><button class="link" id="quit">Вийти з тесту</button><span class="lvtitle">${esc(E.title)} · ${run.idx + 1}/${n}</span></div>
    <div class="exam-max">Максимальна оцінка: <b id="ex-max">${state.max}</b> · Виходів з тесту: <b id="ex-exits">${state.exits || 0}</b></div>
    <div class="progress"><div style="width:${pct}%"></div></div>
  </div>
  <section class="card" id="card">
    <div class="exam-q">${body}</div>
    <div id="fb"></div>
    <div class="actions" id="acts"></div>
    <div class="exam-skip"><button class="link" id="skip">Не знаю — пропустити</button></div>
  </section>`;
  confirm2($("#quit"), `Точно вийти? Почати знову можна буде лише з максимумом ${state.nextMax}`, () => { run = null; KV.leaveFullscreen(); home(); });
  $("#skip").onclick = () => { record(false); next(); };
  if (window.KV_HONEST) KV_HONEST($("#card"));
}
// відповідь на завдання: рахуємо лише першу
function record(ok) {
  if (run.res[run.idx] !== undefined) return false;
  run.res[run.idx] = !!ok;
  const card = $("#card"); if (card) card.classList.add("answered");
  const sk = $("#skip"); if (sk) sk.parentElement.remove();
  return true;
}
function nextBtn() {
  $("#acts").innerHTML = `<button class="btn" id="nx">${run.idx + 1 < run.items.length ? "Далі →" : "Завершити й побачити оцінку"}</button>`;
  $("#nx").onclick = next; $("#nx").focus({ preventScroll: true });
}
function accepted() {
  $("#fb").innerHTML = `<div class="feedback exam-ok"><div class="verdict">Відповідь прийнято</div></div>`;
  nextBtn();
}
function next() {
  if (!run) return;
  if (run.res[run.idx] === undefined) run.res[run.idx] = false;
  run.idx++; run.st = {};
  if (run.idx >= run.items.length) return finish();
  renderItem(); scrollTo(0, 0);
}
// API для тренажерів з core/sims.js: правильність запам'ятовуємо, але учневі не показуємо
const API = {
  frame: (it, body) => frame(it, body),
  feedback: (good, title, text, extra) => { const it = run.items[run.idx]; if (record(it.t === "explorer" ? true : good)) accepted(); },
  setActs: (html, handlers) => { if (run.res[run.idx] !== undefined) return; $("#acts").innerHTML = html; Object.entries(handlers || {}).forEach(([id, fn]) => { const el = $("#" + id); if (el) el.onclick = fn; }); },
  nextBtn: () => { if (run.res[run.idx] !== undefined) nextBtn(); },
  praise: () => "", frame0Hearts: () => {}, lose: () => {}, $, md, esc, pre,
  get hearts() { return 99; }, get st() { return run.st; },
};
function renderItem() {
  const it = run.items[run.idx];
  if (it.t === "quiz") return rQuiz(it);
  if (it.t === "output") return rOutput(it);
  if (it.t === "order") return rOrder(it);
  if (it.t === "fill") return rFill(it);
  (window.GAME_TYPES || {})[it.t](it, API);
}
function rQuiz(it) {
  const order = shuffle(it.options.map((_, i) => i));
  frame(it, `<div class="q">${md(it.q)}</div>${it.code ? pre(it.code) : ""}
    <div class="options">${order.map(i => `<button class="opt" data-i="${i}">${md(it.options[i])}</button>`).join("")}</div>`);
  app.querySelectorAll(".opt").forEach(b => b.onclick = () => {
    app.querySelectorAll(".opt").forEach(o => { o.disabled = true; });
    b.classList.add("chosen");
    if (record(+b.dataset.i === it.a)) accepted();
  });
}
const normAns = s => String(s).trim().replace(/\s*\\\s*/g, "\\").replace(/\s+/g, " ").replace(/[«»"']/g, "").toLowerCase();
function rOutput(it) {
  frame(it, `<div class="q">${md(it.q)}</div>${it.code ? pre(it.code) : ""}
    <input class="answer-input exam-input" id="ans" autocomplete="off" spellcheck="false" placeholder="Твоя відповідь">`);
  $("#acts").innerHTML = `<button class="btn" id="ck">Відповісти</button>`;
  const go = () => {
    const v = $("#ans").value; if (!v.trim()) { $("#ans").focus(); return; }
    $("#ans").disabled = true;
    const ok = [it.a].concat(it.accept || []).some(a => normAns(a) === normAns(v));
    if (record(ok)) accepted();
  };
  $("#ck").onclick = go;
  $("#ans").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); go(); } };
  $("#ans").focus();
}

// розставити рядки програми в правильному порядку; alts — інші правильні порядки (масиви рядків)
function rOrder(it) {
  const correct = it.code.split("\n");
  let pool = shuffle(correct.map((_, i) => i));
  if (pool.every((v, i) => v === i) && pool.length > 1) pool.push(pool.shift());
  let ans = [], locked = false;
  frame(it, `<div class="q">${md(it.q)}</div>
    <div class="answer-label">Натискай рядки по черзі в правильному порядку. Натисни на вибраний рядок, щоб повернути його назад.</div>
    <div class="zone target" id="tz"></div>
    <div class="answer-label">Рядки:</div>
    <div class="zone" id="pz"></div>`);
  $("#acts").innerHTML = `<button class="btn" id="ck" disabled>Відповісти</button>`;
  const draw = () => {
    $("#tz").innerHTML = ans.length ? ans.map((k, p) => `<button class="piece" data-p="${p}">${esc(correct[k])}</button>`).join("") : `<div class="empty">Тут з'явиться твоя програма</div>`;
    $("#pz").innerHTML = pool.length ? pool.map((k, p) => `<button class="piece" data-q="${p}">${esc(correct[k])}</button>`).join("") : `<div class="empty">Усі рядки використано</div>`;
    if (locked) { app.querySelectorAll(".piece").forEach(b => b.disabled = true); return; }
    app.querySelectorAll("#tz .piece").forEach(b => b.onclick = () => { pool.push(ans.splice(+b.dataset.p, 1)[0]); draw(); });
    app.querySelectorAll("#pz .piece").forEach(b => b.onclick = () => { ans.push(pool.splice(+b.dataset.q, 1)[0]); draw(); });
    const ck = $("#ck"); if (ck) ck.disabled = pool.length > 0;
  };
  $("#ck").onclick = () => {
    if (pool.length) return;
    const got = ans.map(k => correct[k]);
    const ok = [correct].concat(it.alts || []).some(o => o.length === got.length && o.every((l, i) => l === got[i]));
    locked = true; draw();
    if (record(ok)) accepted();
  };
  draw();
}
// доповнити код: ___ — пропуски, a — масив варіантів для кожного пропуску
const normFill = s => String(s).trim().replace(/"/g, "'").replace(/\s+/g, "");
function rFill(it) {
  const parts = it.code.split("___");
  let html = "";
  parts.forEach((p, i) => {
    html += esc(p);
    if (i < parts.length - 1) {
      const w = Math.max(3, ...it.a[i].map(x => x.length)) + 1;
      html += `<input type="text" id="b${i}" style="width:${w + 2}ch" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Пропуск ${i + 1}">`;
    }
  });
  frame(it, `<div class="q">${md(it.q)}</div><pre class="code fillcode">${html}</pre>`);
  const ins = [...app.querySelectorAll(".fillcode input")];
  $("#acts").innerHTML = `<button class="btn" id="ck">Відповісти</button>`;
  const go = () => {
    const empty = ins.find(x => !x.value.trim()); if (empty) { empty.focus(); return; }
    ins.forEach(x => x.disabled = true);
    const ok = ins.every((x, i) => it.a[i].some(a => normFill(a) === normFill(x.value)));
    if (record(ok)) accepted();
  };
  $("#ck").onclick = go;
  ins.forEach(x => x.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } }));
  if (ins[0]) ins[0].focus({ preventScroll: true });
}

// ---------- вихід з вікна тесту: інша вкладка, інший застосунок, вихід з повноекранного режиму — мінус 1 бал ----------
let lastLeave = 0, finishing = false;
KV.leave.configure({
  isActive: () => !!run && !finishing,
  onPenalty: async (reason, n, t, wasOpen) => {
    if (!run || finishing) return;
    const now = Date.now(); if (now - lastLeave < 2500) return;   // одна дія (Alt + Tab, Esc) — один вихід
    lastLeave = now;
    leaveCard(reason, null);
    const r = await server("exam_leave", { reason });
    if (r && r.ok) { leaveCard(reason, state.max); const m = $("#ex-max"); if (m) m.textContent = state.max; const x = $("#ex-exits"); if (x) x.textContent = state.exits || 0; }
    else leaveCard(reason, -1);
  },
});
function leaveCard(reason, max) {
  let g = document.getElementById("examleave");
  if (!g) { g = document.createElement("div"); g.id = "examleave"; g.className = "devilbox"; g.setAttribute("role", "alertdialog"); document.body.appendChild(g); }
  const what = reason === "fullscreen" ? "Ти вийшов(-ла) з повноекранного режиму." : reason === "devtools" ? "Ти відкрив(-ла) інструменти розробника (F12)." : "Ти переходив(-ла) на іншу вкладку чи в інший застосунок.";
  g.innerHTML = `<div class="devilcard exam-leave"><h2>Вихід з тесту</h2><p>${what} Це рахується як вихід з тесту: <b>мінус 1 бал</b> до максимальної оцінки.</p>
    <p>${max == null ? "Записую…" : max < 0 ? "Не вдалося записати вихід у таблицю (немає зв'язку), але вчителька однаково бачить усі виходи." : `Тепер максимальна оцінка: <b>${max}</b>.`}</p>
    <div class="row"><button class="btn" id="leave-back">Повернутися до тесту</button></div></div>`;
  g.hidden = false;
  document.getElementById("leave-back").onclick = () => { g.hidden = true; KV.goFullscreen(); };
}

// ---------- кінець: оцінка ----------
async function finish() {
  finishing = true;
  const score = run.res.filter(Boolean).length, total = run.items.length, answers = run.res.map(x => x ? 1 : 0).join("");
  try { localStorage.setItem("kv-exam-" + E.id, JSON.stringify({ score, total, answers })); } catch (e) {}
  app.innerHTML = `<div class="center"><p class="status">Рахую оцінку…</p></div>`;
  const r = await server("exam_finish", { score, total, answers });
  if (!r || !r.ok) {
    app.innerHTML = `<div class="center"><h2>Не вдалося зберегти результат</h2><p>${esc(errText(r))}</p><p class="status">Відповіді не загубилися — натисни ще раз, коли буде зв'язок.</p>
      <div class="row"><button class="btn" id="again">Зберегти результат</button></div></div>`;
    $("#again").onclick = () => finish();
    return;
  }
  try { localStorage.removeItem("kv-exam-" + E.id); } catch (e) {}
  run = null;
  result();
}
function result() {
  const S = state, d = S.done;
  shell(`<div class="card exam-card"><div class="exam-grade">${d.grade}</div>
    <h2>Твоя оцінка: ${d.grade}</h2>
    <p>Правильних відповідей: <b>${d.score} з ${d.total}</b>.${d.raw > d.grade ? ` За відповіді виходило ${d.raw}, але через виходи з тесту (${S.exits}) максимум був ${d.max}.` : S.exits ? ` Виходів з тесту: ${S.exits}.` : ""}</p>
    <p>Щоб оцінка зарахувалася, натисни <b>«Завершити тест остаточно»</b>. Після цього перепройти тест уже не можна.</p>
    <div class="row"><button class="btn" id="fin">Завершити тест остаточно</button></div>
    <p class="status exam-retry">Можна й пройти тест заново, але це як вихід з тесту: максимальна оцінка стане ${S.nextMax}. <button class="link" id="retry">Пройти заново</button></p></div>`);
  confirm2($("#fin"), "Точно? Більше пройти не можна. Натисни ще раз", async () => {
    if (busy) return; busy = true;
    const r = await server("exam_final"); busy = false;
    if (!r || !r.ok) { KV.toast(errText(r)); return; }
    home();
  });
  confirm2($("#retry"), `Точно пройти заново з максимумом ${S.nextMax}?`, start);
}

// ---------- старт ----------
let homed = false;
KV.boot({ title: E.title, eyebrow: E.eyebrow, onReady: () => { if (!run && !busy && !homed) { homed = true; home(); } }, isIdle: () => !run && !busy && !homed });
// вихід зі сторінки посеред тесту: сервер уже знає, що тест почато, — при поверненні буде «Тест було перервано»
window.addEventListener("beforeunload", e => { if (run) { e.preventDefault(); e.returnValue = ""; } });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__exam = { get run() { return run; }, get state() { return state; } };
})();
