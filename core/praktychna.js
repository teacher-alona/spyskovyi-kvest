/* Практична робота з Python на оцінку (1–12). Кілька задач з кодом, таймер, одна спроба.
   Як і в тесті на оцінку (core/exam.js): кожен вихід з роботи — мінус 1 бал до максимальної оцінки, стан зберігає таблиця (дії exam_*).
   Зміст — window.PRAK = { id, title, eyebrow, minutes, variants: [{ id, tasks: [{ level, points, title, text, starter, examples, tests }] }] }.
   Варіант визначається логіном, тож після виходу й нового початку учень отримує той самий варіант, а чернетки коду зберігаються. */
(function () {
"use strict";
const P = window.PRAK, app = document.getElementById("app");
const $ = s => app.querySelector(s);
const esc = KV.esc;
const CAT = (() => { const g = KV.GAMES.find(x => x.id === P.id); return g && KV.CATS ? KV.CATS.find(c => c.games.includes(g.id)) : null; })();
const backHref = "../" + (CAT ? "#" + CAT.id : "");
const TOTAL = P.variants[0].tasks.reduce((s, t) => s + t.points, 0);   // 12
let state = null, run = null, busy = false, finishing = false, lastLeave = 0, tick = 0, clockSkew = 0;

// ---------- текст умови: `код`, **жирне**, блоки ``` ``` і нумеровані пункти ----------
function rich(s) {
  return String(s).split(/```\n?/).map((part, i) => {
    if (i % 2) return `<pre class="code">${esc(part.replace(/\n$/, ""))}</pre>`;
    const lines = part.replace(/^\n|\n$/g, "").split("\n");
    let html = "", list = false;
    for (const l of lines) {
      const m = l.match(/^\d+\.\s+(.*)$/);
      if (m) { if (!list) { html += "<ol>"; list = true; } html += `<li>${KV.md(m[1])}</li>`; continue; }
      if (list) { html += "</ol>"; list = false; }
      html += l.trim() ? `<p>${KV.md(l)}</p>` : "";
    }
    return html + (list ? "</ol>" : "");
  }).join("");
}

// ---------- Python у браузері (Skulpt) ----------
let skPromise = null;
function loadPy() {
  if (skPromise) return skPromise;
  const add = src => new Promise((ok, fail) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  skPromise = add("https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt.min.js")
    .then(() => add("https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt-stdlib.js"))
    .catch(e => { skPromise = null; throw e; });
  return skPromise;
}
async function runPy(code, inputs) {
  await loadPy();
  let out = ""; const q = (inputs || []).slice();
  Sk.configure({
    output: s => { out += s; if (out.length > 20000) throw new Error("TOOMUCH"); },
    read: x => { if (Sk.builtinFiles && Sk.builtinFiles.files[x] !== undefined) return Sk.builtinFiles.files[x]; throw new Error("Немає модуля " + x); },
    inputfun: () => { if (!q.length) throw new Error("NOINPUT"); return q.shift(); },
    inputfunTakesPrompt: true,   // підказка в input("...") не виводиться — перевірка її не враховує
    execLimit: 4000,
    __future__: Sk.python3,
  });
  try {
    await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody("<stdin>", false, code, true));
    return { out, err: null };
  } catch (e) { return { out, err: explainErr(e) }; }
}
function explainErr(e) {
  const raw = e && e.toString ? e.toString() : String(e);
  const tips = [
    [/NOINPUT/, "Програма викликає input() більше разів, ніж є введених даних."],
    [/TOOMUCH/, "Програма виводить забагато тексту. Можливо, цикл ніколи не закінчується."],
    [/TimeLimitError/, "Програма працює занадто довго. Можливо, цикл ніколи не закінчується."],
    [/IndentationError|unindent|expected an indented/i, "Помилка відступів. Тіло циклу чи умови має бути зсунуте на 4 пробіли."],
    [/SyntaxError/, "Синтаксична помилка. Перевір двокрапки, дужки, лапки й відступи."],
    [/IndexError/, "Індекс за межами списку. Ти звертаєшся до елемента, якого немає."],
    [/NameError/, "Невідоме ім'я. Змінна ще не створена або написана з помилкою."],
    [/TypeError/, "Помилка типів. Наприклад, додаєш число до рядка."],
    [/ValueError/, "Неправильне значення. Наприклад, int() від тексту або remove() елемента, якого немає."],
    [/ZeroDivisionError/, "Ділення на нуль."],
    [/AttributeError/, "У цього об'єкта немає такого методу. Перевір назву, наприклад append, а не add."],
  ];
  const tip = (tips.find(([r]) => r.test(raw)) || [null, "Під час виконання сталася помилка."])[1];
  return { tip, raw: raw.replace(/ExternalError: Error: NOINPUT/, "input(): немає даних").replace(/ExternalError: Error: TOOMUCH/, "забагато виводу").replace(/^ExternalError: Error: /, "") };
}
const norm = s => String(s).replace(/\r/g, "").split("\n").map(l => l.replace(/\s+$/, "")).join("\n").trim();
async function runTests(task, code) {
  const res = [];
  for (const t of task.tests) {
    const r = await runPy(code, t.input);
    res.push({ ok: !r.err && norm(r.out) === norm(t.expect), got: norm(r.out), err: r.err });
  }
  return res;
}
const pointsFor = (task, res) => { const n = res.filter(r => r.ok).length; return n === res.length ? task.points : Math.min(task.points - 1, Math.round(task.points * n / res.length)); };   // повний бал — лише коли пройдено все

// ---------- варіант за логіном: той самий після нового початку ----------
function variantIdx() {
  const s = (KV.session && KV.session.login || "") + ":" + P.id;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % P.variants.length;
}
const draftKey = () => "kv-prak-" + P.id + "-" + (KV.session && KV.session.login || "");
const loadDraft = () => { try { return JSON.parse(localStorage.getItem(draftKey())) || null; } catch (e) { return null; } };
const saveDraft = () => { if (!run) return; try { localStorage.setItem(draftKey(), JSON.stringify({ v: run.v.id, code: run.code, inp: run.inp })); } catch (e) {} };

// ---------- профіль і таблиця ----------
function remember() {
  if (!state) return;
  const p = KV.profile(); p.exams = Object.assign({}, p.exams || {});
  p.exams[P.id] = { grade: state.done ? state.done.grade : null, final: !!state.final, attempts: state.attempts, inProgress: !!state.inProgress };
  KV.save("profile"); KV.scheduleSync(true);
}
async function server(action, extra) {
  const t0 = Date.now();
  const r = await KV.call(action, Object.assign({ test: P.id }, extra || {}));
  if (r && r.state) { state = r.state; remember(); if (r.state.now) clockSkew = Date.parse(r.state.now) - Math.round((t0 + Date.now()) / 2); }
  return r;
}
const ERR = { net: "Немає зв'язку з таблицею. Перевір інтернет і спробуй ще раз.", login: "Спершу увійди.", final: "Роботу вже здано остаточно.", unknown_action: "Скрипт таблиці застарів — попроси вчительку оновити його (версія 21 або новіша)." };
const errText = r => ERR[r && r.error] || ("Помилка: " + (r && r.error || "невідома"));
function confirm2(btn, askText, fn) {
  let armed = false, tm = 0;
  const label = btn.innerHTML;
  btn.onclick = () => {
    if (!armed) { armed = true; btn.innerHTML = askText; btn.classList.add("armed"); tm = setTimeout(() => { armed = false; btn.innerHTML = label; btn.classList.remove("armed"); }, 5000); return; }
    clearTimeout(tm); fn();
  };
}

// ---------- час: 35 хвилин від першого початку (час із таблиці, тож новий початок не додає хвилин) ----------
const LIMIT = (P.minutes || 35) * 60000;
function deadline() {
  const s = state && (state.startedAt || state.attemptAt);
  const t = s ? Date.parse(s) : NaN;
  return (isNaN(t) ? run.localStart : t) + LIMIT;
}
const left = () => deadline() - (Date.now() + clockSkew);
const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };

// ---------- головний екран ----------
function shell(inner) {
  KV.leaveFullscreen(); clearInterval(tick);
  const lv = document.getElementById("examleave"); if (lv) lv.hidden = true;
  document.body.classList.remove("is-play"); document.body.classList.add("is-map");
  app.innerHTML = `<div class="topnav"><a class="link" href="${backHref}">← ${CAT ? esc(CAT.title) : "Усі ігри"}</a>${KV.whoami()}</div>
    <div class="eyebrow">${esc(P.eyebrow)}</div><h1>${esc(P.title)}</h1>${inner}`;
  KV.bindWhoami();
}
async function home() {
  run = null;
  if (!KV.session || KV.offline) { shell(`<div class="card exam-card"><p>Практична робота працює лише з інтернетом і після входу в акаунт. <a href="../">Увійди на головній сторінці</a> і повернися сюди.</p></div>`); return; }
  shell(`<p class="status">Завантажую стан роботи…</p>`);
  const r = await server("exam_get");
  if (!r || !r.ok) { shell(`<div class="card exam-card"><p>${esc(errText(r))}</p><div class="row"><button class="btn" id="again">Спробувати ще раз</button></div></div>`); $("#again").onclick = home; return; }
  const S = state, V = P.variants[variantIdx()];
  const rules = `<ul class="exam-rules">
      <li>Робота на <b>оцінку від 1 до 12</b>. Твій варіант: <b>${variantIdx() + 1}</b>.</li>
      <li>Три задачі: ${V.tasks.map(t => `${esc(t.level.toLowerCase())} — <b>${t.points} б.</b>`).join(", ")}. Між задачами можна перемикатися.</li>
      <li>Кнопка «Перевірити» запускає твій код на прикладах і прихованих перевірках. Бал за задачу залежить від того, скільки перевірок пройдено. Перевіряти можна скільки завгодно разів.</li>
      <li>На все — <b>${P.minutes || 35} хвилин</b>. Коли час скінчиться, робота здасться сама.</li>
      <li>Пройти роботу можна <b>один раз</b>. <b>Кожен вихід</b> — мінус 1 бал до максимальної оцінки: вийти й почати заново, перейти на іншу вкладку чи в інший застосунок (зокрема в Thonny чи IDLE), вийти з повноекранного режиму.</li>
      <li>Наприкінці натисни «Здати роботу», а потім «Завершити остаточно».</li>
    </ul>`;
  if (S.final) {
    shell(`<div class="card exam-card exam-final"><div class="exam-grade">${S.done.grade}</div>
      <h2>Роботу здано остаточно</h2>
      <p>Оцінка: <b>${S.done.grade}</b>. Балів за задачі: ${S.done.score} з ${S.done.total}.${S.exits ? ` Виходів з роботи: ${S.exits}.` : ""}</p>
      <p class="status">Перепройти роботу вже не можна.</p>
      <div class="row"><a class="btn" href="${backHref}">До каталогу</a></div></div>`);
    return;
  }
  if (S.done) return result();
  if (S.inProgress) {
    shell(`<div class="card exam-card"><h2>Роботу було перервано</h2>
      <p>Ти вийшов(-ла) з роботи, не здавши її. Твій код збережено на цьому пристрої, а час іде далі. Максимальна оцінка тепер буде <b>${S.nextMax}</b>.</p>
      ${rules}<div class="row"><button class="btn" id="go">Продовжити (максимум ${S.nextMax})</button></div></div>`);
  } else {
    shell(`<div class="card exam-card"><h2>Правила</h2>${rules}
      <div class="row"><button class="btn" id="go">Почати роботу</button></div></div>`);
  }
  confirm2($("#go"), "Точно починаємо? Натисни ще раз", start);
}

// ---------- проходження ----------
async function start() {
  if (busy) return; busy = true;
  KV.goFullscreen();
  const r = await server("exam_start");
  busy = false;
  if (!r || !r.ok) { home(); KV.toast(errText(r)); return; }
  const V = P.variants[variantIdx()], d = loadDraft();
  const same = d && d.v === V.id;
  run = { v: V, idx: 0, localStart: Date.now(), code: V.tasks.map((t, i) => same && typeof d.code[i] === "string" ? d.code[i] : t.starter || ""),
    inp: V.tasks.map((t, i) => same && d.inp && typeof d.inp[i] === "string" ? d.inp[i] : ""), checks: V.tasks.map(() => null) };
  finishing = false; lastLeave = 0;
  document.body.classList.remove("is-map"); document.body.classList.add("is-play");
  renderTask();
  clearInterval(tick); tick = setInterval(clock, 1000); clock();
}
function clock() {
  if (!run || finishing) return;
  const ms = left(), el = document.getElementById("pk-time");
  if (el) { el.textContent = mmss(ms); el.parentElement.classList.toggle("warn", ms < 5 * 60000); }
  if (ms <= 0) { KV.toast("Час вийшов — роботу здано"); submit(true); }
}
function tabsHtml() {
  return run.v.tasks.map((t, i) => { const c = run.checks[i];
    return `<button class="pk-tab${i === run.idx ? " on" : ""}${c ? (c.all ? " ok" : " part") : ""}" data-i="${i}">${i + 1}. ${esc(t.level)} · ${t.points} б.${c ? ` <span class="pk-mark">${c.all ? "✓" : c.pass + "/" + c.total}</span>` : ""}</button>`; }).join("");
}
function bindTabs() { app.querySelectorAll(".pk-tab").forEach(b => b.onclick = () => go(+b.dataset.i)); }
function top() {
  return `<div class="topbar exam-top pk-top">
    <div class="row"><button class="link" id="quit">Вийти з роботи</button><span class="lvtitle">${esc(P.title)} · варіант ${variantIdx() + 1}</span>
      <span class="spacer"></span><span class="pk-clock">⏱ <b id="pk-time">${mmss(left())}</b></span></div>
    <div class="exam-max">Максимальна оцінка: <b id="pk-max">${state.max}</b> · Виходів з роботи: <b id="pk-exits">${state.exits || 0}</b></div>
    <div class="pk-tabs">${tabsHtml()}</div>
  </div>`;
}
let cm = null;
function renderTask() {
  const i = run.idx, t = run.v.tasks[i];
  const ex = t.tests.slice(0, t.examples || 2);
  app.innerHTML = top() + `
  <section class="card pk-card" id="card">
    <h2 class="pk-title">Задача ${i + 1}. ${esc(t.title)}</h2>
    <div class="q pk-text">${rich(t.text)}</div>
    <div class="pk-ex">${ex.map((e, k) => `<div class="pk-exbox"><div class="pk-exh">Приклад ${k + 1}</div>
      <div class="pk-excols"><div><div class="pk-lab">Введення</div><pre class="code">${esc(e.input.join("\n"))}</pre></div>
      <div><div class="pk-lab">Має вивести</div><pre class="code">${esc(e.expect)}</pre></div></div></div>`).join("")}</div>
    <p class="status pk-note">Підказки в <code>input("...")</code> писати можна — перевірка їх не враховує. Виводь рівно те, що в прикладах.</p>
    <label class="answer-label" for="ed">Твій код:</label>
    <textarea id="ed" class="editor" rows="12" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
    <details class="pk-own"${run.inp[i] ? " open" : ""}><summary>Запустити зі своїми даними</summary>
      <div class="pk-lab">Введення (кожен рядок — один <code>input()</code>):</div>
      <textarea id="inp" class="pk-inp" rows="4" spellcheck="false"></textarea>
      <div class="row"><button class="btn ghost" id="runown">▶ Запустити</button></div>
      <div id="ownout"></div>
    </details>
    <div class="tests" id="tests">${run.checks[i] ? checkHtml(run.checks[i]) : ""}</div>
    <div class="actions" id="acts">
      ${i > 0 ? `<button class="link" id="prev">← Задача ${i}</button>` : ""}
      <span class="spacer"></span><button class="btn" id="ck">Перевірити</button>
      ${i + 1 < run.v.tasks.length ? `<button class="btn ghost" id="nxt">Задача ${i + 2} →</button>` : ""}
    </div>
    <div class="pk-submit"><button class="btn pk-send" id="send">Здати роботу</button></div>
  </section>`;
  if (window.KV_HONEST) KV_HONEST($("#card"));
  const ed = $("#ed"); ed.value = run.code[i];
  cm = null;
  if (window.CodeMirror) {
    cm = CodeMirror.fromTextArea(ed, {
      mode: "python", lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, smartIndent: true,
      viewportMargin: Infinity, inputStyle: "textarea", spellcheck: false, autocorrect: false,
      extraKeys: { Tab: c => c.somethingSelected() ? c.execCommand("indentMore") : c.execCommand("insertSoftTab"), "Shift-Tab": "indentLess" },
    });
    cm.on("change", () => { run.code[i] = cm.getValue(); saveDraft(); });
  } else ed.addEventListener("input", () => { run.code[i] = ed.value; saveDraft(); });
  const inp = $("#inp"); inp.value = run.inp[i]; inp.addEventListener("input", () => { run.inp[i] = inp.value; saveDraft(); });
  confirm2($("#quit"), `Точно вийти? Продовжити можна буде лише з максимумом ${state.nextMax}`, () => { saveDraft(); run = null; clearInterval(tick); KV.leaveFullscreen(); home(); });
  bindTabs();
  if ($("#prev")) $("#prev").onclick = () => go(i - 1);
  if ($("#nxt")) $("#nxt").onclick = () => go(i + 1);
  $("#ck").onclick = check;
  $("#runown").onclick = runOwn;
  confirm2($("#send"), "Точно здати? Змінити код уже не вийде. Натисни ще раз", () => submit(false));
}
function go(i) { if (!run || i === run.idx) return; run.idx = i; renderTask(); scrollTo(0, 0); }
function checkHtml(c) {
  if (c.loadErr) return `<div class="test fail"><div class="head">Не вдалося завантажити Python</div>Перевір інтернет і натисни «Перевірити» ще раз.</div>`;
  const t = run.v.tasks[c.i], nEx = t.examples || 2;
  const exHtml = c.res.slice(0, nEx).map((r, k) => `<div class="test ${r.ok ? "ok" : "fail"}"><div class="head">${r.ok ? "✓" : "✗"} Приклад ${k + 1}</div>
    ${r.ok ? "" : r.err ? `<div>${esc(r.err.tip)}</div><pre>${esc(r.err.raw)}</pre>` : `<div>Очікували:</div><pre>${esc(t.tests[k].expect)}</pre><div>Отримали:</div><pre>${esc(r.got || "(нічого)")}</pre>`}</div>`).join("");
  const hid = c.res.slice(nEx), hp = hid.filter(r => r.ok).length;
  const hidErr = hid.find(r => r.err);
  return exHtml + (hid.length ? `<div class="test ${hp === hid.length ? "ok" : "fail"}"><div class="head">${hp === hid.length ? "✓" : "✗"} Приховані перевірки: ${hp} з ${hid.length}</div>
    ${hp < hid.length ? `<div>${hidErr ? "На якихось даних програма падає з помилкою: " + esc(hidErr.err.tip) : "Подумай, які ще дані можуть ввести: межові значення, від'ємні числа, порожній результат."}</div>` : ""}</div>` : "")
    + `<div class="pk-score">Зараз за цю задачу: <b>${c.points} з ${t.points}</b> б.</div>`;
}
async function check() {
  if (!run || run.busyCheck) return;
  const i = run.idx, t = run.v.tasks[i];
  run.busyCheck = true; $("#ck").disabled = true; $("#tests").innerHTML = `<p class="status">Перевіряю…</p>`;
  let c;
  try { const res = await runTests(t, run.code[i]); const pass = res.filter(r => r.ok).length; c = { i, res, pass, total: res.length, all: pass === res.length, points: pointsFor(t, res) }; }
  catch (e) { c = { i, loadErr: true }; }
  run.busyCheck = false;
  if (!run || finishing) return;
  if (!c.loadErr) run.checks[i] = c;
  if (run.idx === i) { const tb = app.querySelector(".pk-tabs"); if (tb) { tb.innerHTML = tabsHtml(); bindTabs(); } $("#tests").innerHTML = checkHtml(c); $("#ck").disabled = false; }
}
async function runOwn() {
  const i = run.idx, box = $("#ownout");
  box.innerHTML = `<p class="status">Запускаю…</p>`;
  const lines = run.inp[i] === "" ? [] : run.inp[i].replace(/\r/g, "").replace(/\n$/, "").split("\n");
  let r;
  try { r = await runPy(run.code[i], lines); } catch (e) { box.innerHTML = `<div class="test fail">Не вдалося завантажити Python. Перевір інтернет.</div>`; return; }
  if (!run || run.idx !== i) return;
  box.innerHTML = `<div class="pk-lab">Вивід:</div><pre class="code">${esc(r.out || "(нічого)")}</pre>${r.err ? `<div class="test fail"><div>${esc(r.err.tip)}</div><pre>${esc(r.err.raw)}</pre></div>` : ""}`;
}

// ---------- вихід з вікна роботи — мінус 1 бал ----------
KV.leave.configure({
  isActive: () => !!run && !finishing,
  onPenalty: async (reason) => {
    if (!run || finishing) return;
    const now = Date.now(); if (now - lastLeave < 2500) return;
    lastLeave = now; saveDraft();
    leaveCard(reason, null);
    const r = await server("exam_leave", { reason });
    if (r && r.ok) { leaveCard(reason, state.max); const m = document.getElementById("pk-max"); if (m) m.textContent = state.max; const x = document.getElementById("pk-exits"); if (x) x.textContent = state.exits; }
    else leaveCard(reason, -1);
  },
});
function leaveCard(reason, max) {
  let g = document.getElementById("examleave");
  if (!g) { g = document.createElement("div"); g.id = "examleave"; g.className = "devilbox"; g.setAttribute("role", "alertdialog"); document.body.appendChild(g); }
  const what = reason === "fullscreen" ? "Ти вийшов(-ла) з повноекранного режиму." : reason === "devtools" ? "Ти відкрив(-ла) інструменти розробника (F12)." : "Ти переходив(-ла) на іншу вкладку чи в інший застосунок.";
  g.innerHTML = `<div class="devilcard exam-leave"><h2>Вихід з роботи</h2><p>${what} Це рахується як вихід з роботи: <b>мінус 1 бал</b> до максимальної оцінки.</p>
    <p>${max == null ? "Записую…" : max < 0 ? "Не вдалося записати вихід у таблицю (немає зв'язку), але вчителька однаково бачить усі виходи." : `Тепер максимальна оцінка: <b>${max}</b>. Виходів: <b>${state.exits}</b>.`}</p>
    <div class="row"><button class="btn" id="leave-back">Повернутися до роботи</button></div></div>`;
  g.hidden = false;
  document.getElementById("leave-back").onclick = () => { g.hidden = true; KV.goFullscreen(); };
}

// ---------- здача: перевіряємо всі задачі на поточному коді ----------
let lastSubmit = null;
async function submit(auto) {
  if (!run || finishing) return;
  finishing = true; clearInterval(tick); saveDraft();
  if (cm) run.code[run.idx] = cm.getValue();
  const lv = document.getElementById("examleave"); if (lv) lv.hidden = true;
  app.innerHTML = `<div class="center"><p class="status">${auto ? "Час вийшов. " : ""}Перевіряю всі задачі…</p></div>`;
  const per = [];
  try {
    for (let i = 0; i < run.v.tasks.length; i++) { const t = run.v.tasks[i], res = await runTests(t, run.code[i]); per.push({ points: pointsFor(t, res), max: t.points, pass: res.filter(r => r.ok).length, total: res.length }); }
  } catch (e) {
    app.innerHTML = `<div class="center"><h2>Не вдалося завантажити Python</h2><p class="status">Код не загубився. Перевір інтернет і натисни ще раз.</p><div class="row"><button class="btn" id="again">Перевірити й здати</button></div></div>`;
    $("#again").onclick = () => { finishing = false; submit(auto); };
    return;
  }
  lastSubmit = { per, code: run.code.slice(), v: run.v.id };
  send();
}
async function send() {
  const { per, code } = lastSubmit;
  const score = per.reduce((s, p) => s + p.points, 0);
  const answers = per.map(p => "1".repeat(p.points) + "0".repeat(p.max - p.points)).join("");
  const codeText = code.map((c, i) => `# ---- Задача ${i + 1} (${per[i].points}/${per[i].max} б., перевірок ${per[i].pass}/${per[i].total}) ----\n${c}`).join("\n\n");
  app.innerHTML = `<div class="center"><p class="status">Рахую оцінку…</p></div>`;
  const r = await server("exam_finish", { score, total: TOTAL, answers, variant: "Варіант " + (variantIdx() + 1), code: codeText.slice(0, 20000) });
  if (!r || !r.ok) {
    app.innerHTML = `<div class="center"><h2>Не вдалося зберегти результат</h2><p>${esc(errText(r))}</p><p class="status">Код і бали не загубилися — натисни ще раз, коли буде зв'язок.</p>
      <div class="row"><button class="btn" id="again">Зберегти результат</button></div></div>`;
    $("#again").onclick = send;
    return;
  }
  run = null;
  result();
}
function result() {
  const S = state, d = S.done;
  const per = lastSubmit && lastSubmit.per;
  shell(`<div class="card exam-card"><div class="exam-grade">${d.grade}</div>
    <h2>Твоя оцінка: ${d.grade}</h2>
    <p>Балів за задачі: <b>${d.score} з ${d.total}</b>.${d.raw > d.grade ? ` За задачі виходило ${d.raw}, але через виходи з роботи (${S.exits}) максимум був ${d.max}.` : S.exits ? ` Виходів з роботи: ${S.exits}.` : ""}</p>
    ${per ? `<ul class="exam-rules">${per.map((p, i) => `<li>Задача ${i + 1}: <b>${p.points} з ${p.max}</b> б. (перевірок пройдено ${p.pass} з ${p.total})</li>`).join("")}</ul>` : ""}
    <p>Щоб оцінка зарахувалася, натисни <b>«Завершити остаточно»</b>.</p>
    <div class="row"><button class="btn" id="fin">Завершити остаточно</button></div>
    ${left0() > 0 ? `<p class="status exam-retry">Ще є час, тож можна повернутися до коду, але це рахується як вихід: максимальна оцінка стане ${S.nextMax}. <button class="link" id="retry">Повернутися до задач</button></p>` : ""}</div>`);
  confirm2($("#fin"), "Точно? Більше змінити не можна. Натисни ще раз", async () => {
    if (busy) return; busy = true;
    const r = await server("exam_final"); busy = false;
    if (!r || !r.ok) { KV.toast(errText(r)); return; }
    try { localStorage.removeItem(draftKey()); } catch (e) {}
    home();
  });
  if ($("#retry")) confirm2($("#retry"), `Точно повернутися з максимумом ${S.nextMax}?`, start);
}
function left0() { const s = state && (state.startedAt || state.attemptAt); const t = s ? Date.parse(s) : NaN; return isNaN(t) ? 0 : t + LIMIT - (Date.now() + clockSkew); }

// ---------- старт ----------
let homed = false;
KV.boot({ title: P.title, eyebrow: P.eyebrow, onReady: () => { if (!run && !busy && !homed) { homed = true; home(); } }, isIdle: () => !run && !busy && !homed });
window.addEventListener("beforeunload", e => { if (run) { saveDraft(); e.preventDefault(); e.returnValue = ""; } });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__prak = { get run() { return run; }, get state() { return state; }, runPy, variantIdx };
})();
