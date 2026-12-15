/**
 * ІТ-квести — сервер для всіх ігор порталу.
 * Аркуш «Учні»: Логін | PIN | Ім'я | Клас — заповнює вчителька.
 * Аркуш «Доступ»: таблиця з галочками — рядки ігри, стовпці класи. Клас, якого там немає, бачить усі ігри.
 * Аркуш «Профілі»: змійка учня (спільна для всіх ігор) — заповнюється сам.
 * Аркуші «Прогрес: <гра>»: прогрес у кожній грі — заповнюються самі.
 * Старий аркуш «Прогрес» сам перейменовується на «Прогрес: Списки».
 * Аркуш «Галерея»: ігри з пісочниці, які учні опублікували для інших. Зняти галочку «Показувати» — гру сховано.
 */
const VERSION = "2026.12.15-21";
const SPYSKY_SHEET = "Прогрес: Списки";
const DATA_HEADER = "Дані гри (не змінювати)";

function doGet() {
  return out({ ok: true, msg: "ІТ-квести: сервер працює", version: VERSION });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: "bad_request" }); }
  // Замок лише для запису. Вхід, лідерборд і галерея тільки читають — їх обслуговуємо паралельно,
  // інакше коли весь клас входить одночасно, запити стоять у черзі й отримують «сервер зайнятий».
  const writes = { save: 1, publish: 1, unpublish: 1, exam_start: 1, exam_finish: 1, exam_final: 1, exam_leave: 1 };
  let lock = null;
  if (writes[req.action]) {
    lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) return out({ ok: false, error: "сервер зайнятий" });
  }
  try {
    // настільна гра: часті короткі запити — окремо, через швидку пам'ять скрипта (CacheService)
    if (String(req.action || "").indexOf("room_") === 0) return out(roomAction(req));
    // захист від підбору PIN: після 8 невдалих спроб вхід під цим логіном блокується на 15 хвилин
    const fkey = "fail:" + norm(req.login || "");
    const fails = Number(CacheService.getScriptCache().get(fkey) || 0);
    if (fails >= 8) return out({ ok: false, error: "too_many" });
    const st = findStudent(req.login, req.pin);
    if (!st) { CacheService.getScriptCache().put(fkey, String(fails + 1), 900); return out({ ok: false, error: "auth" }); }

    if (req.action === "login") {
      const res = { ok: true, v: 2, version: VERSION, name: st.name, cls: st.cls, access: accessFor(st.cls, req.games || []), profile: readProfile(st.login), games: {} };
      const games = req.games || [{ id: "spysky", sheet: SPYSKY_SHEET }];
      games.forEach(g => { res.games[g.id] = readGame(g.sheet, st.login); });
      // стара версія гри чекає data / levels / bytes
      const sp = res.games.spysky || readGame(SPYSKY_SHEET, st.login);
      res.data = sp.data; res.levels = sp.levels; res.bytes = sp.bytes;
      return out(res);
    }

    if (req.action === "save") {
      if (req.profile) writeProfile(st, req.profile);
      if (req.game) writeGame(st, req.game.sheet, req.game.data || {}, req.game.summary || {});
      else if (!req.v && req.data) writeGame(st, SPYSKY_SHEET, req.data, req.summary || {});   // стара версія гри
      return out({ ok: true });
    }
    if (req.action === "leaders") return out(Object.assign({ ok: true }, leaders(st)));
    if (req.action === "publish") return out(publish(st, req));
    if (req.action === "unpublish") return out(unpublish(st, req.kind));
    if (req.action === "gallery") return out(gallery(st));
    if (String(req.action || "").indexOf("exam_") === 0) return out(examAction(st, req));
    return out({ ok: false, error: "unknown_action" });
  } catch (err) {
    return out({ ok: false, error: "помилка таблиці: " + (err && err.message ? err.message : err) });
  } finally {
    if (lock) lock.releaseLock();
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function norm(s) { return String(s == null ? "" : s).trim().toLowerCase(); }
function ss() { return SpreadsheetApp.getActive(); }

// ---------- учні й доступ ----------
function findStudent(login, pin) {
  const sh = ss().getSheetByName("Учні");
  if (!sh) throw new Error("немає аркуша «Учні»");
  const rows = sh.getDataRange().getDisplayValues();
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r[0] && norm(r[0]) === norm(login) && String(r[1]).trim() === String(pin).trim()) return { login: norm(r[0]), name: r[2], cls: r[3] };
  }
  return null;
}
// ---------- доступ: таблиця з прапорцями ----------
// Рядки — ігри, стовпці — класи; галочка на перетині означає, що клас бачить гру.
// Нові класи (з аркуша «Учні») і нові ігри додаються самі: клас — з усіма галочками, гра — без галочок.
// Якщо класу в таблиці немає, він бачить усі ігри.
const GAME_LIST = [["spysky", "Списковий квест"], ["python6", "Перші кроки в Python"], ["fajly", "Файли і папки"],
  ["klavishi", "Гарячі клавіші"], ["trenazhery", "Тренажери"], ["robo", "Робототехніка"], ["swift", "SwiftUI"], ["flow", "Блок-схеми"]];
const isTrue = v => v === true || String(v).trim().toUpperCase() === "TRUE";
function accessSheet(extraCodes) {
  const book = ss();
  let sh = book.getSheetByName("Доступ");
  // що вже позначено: { код: { клас: true/false } }, порядок класів і ігор
  const marks = {}, classes = [], games = [];
  const addGame = (code, title) => {
    code = norm(code); if (!code) return;
    const g = games.find(x => x[0] === code);
    if (!g) games.push([code, title || code]);
    else if (title && g[1] === code) { g[1] = title; changed = true; }   // раніше назви не знали — підставляємо
  };
  let changed = !sh;
  if (sh) {
    const v = sh.getDataRange().getValues();
    if (norm(v[0][0]) === "клас") {
      // старий вигляд «Клас | Ігри»: переносимо в нову таблицю, а старий аркуш лишаємо як «Доступ (старий)»
      const old = {};
      v.slice(1).forEach(r => { if (String(r[0]).trim()) old[String(r[0]).trim()] = String(r[1]).split(",").map(norm).filter(x => x); });
      sh.setName("Доступ (старий)"); sh = null; changed = true;
      GAME_LIST.forEach(g => addGame(g[0], g[1]));
      Object.keys(old).forEach(c => { classes.push(c); games.forEach(g => { (marks[g[0]] = marks[g[0]] || {})[c] = old[c].indexOf(g[0]) >= 0; }); });
    } else {
      const head = v[0].slice(2).map(x => String(x).trim());
      head.forEach(c => { if (c) classes.push(c); });
      v.slice(1).forEach(r => { const code = norm(r[1]); if (!code) return; addGame(code, String(r[0]).trim()); marks[code] = marks[code] || {}; head.forEach((c, k) => { if (c) marks[code][c] = isTrue(r[2 + k]); }); });
    }
  }
  const before = games.length;
  GAME_LIST.forEach(g => addGame(g[0], g[1]));
  // ігри, які надсилає сайт: нова гра з'являється в таблиці сама, оновлювати цей скрипт не треба
  (extraCodes || []).forEach(c => typeof c === "string" ? addGame(c) : addGame(c.id, c.title));
  if (games.length !== before) changed = true;
  // класи з аркуша «Учні», яких ще немає в таблиці: бачать усе, як і раніше
  const fresh = [];
  book.getSheetByName("Учні").getDataRange().getDisplayValues().slice(1).forEach(r => {
    const c = String(r[3] || "").trim();
    if (c && !isTeacher(c) && !classes.some(x => norm(x) === norm(c)) && !fresh.some(x => norm(x) === norm(c))) fresh.push(c);
  });
  fresh.sort((a, b) => (parseInt(a) || 99) - (parseInt(b) || 99) || a.localeCompare(b, "uk"));
  fresh.forEach(c => { classes.push(c); games.forEach(g => { (marks[g[0]] = marks[g[0]] || {})[c] = true; }); });
  if (fresh.length) changed = true;
  // переписуємо аркуш лише під замком (буває рідко: нова гра чи новий клас)
  const lk = changed ? LockService.getScriptLock() : null;
  if (changed && lk.tryLock(15000)) try {
    sh = book.getSheetByName("Доступ");
    if (!sh) sh = book.insertSheet("Доступ"); else sh.clear();
    const rows = [["Гра", "Код"].concat(classes)].concat(games.map(g => [g[1], g[0]].concat(classes.map(c => !!(marks[g[0]] || {})[c]))));
    sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
    sh.getRange(1, 1, 1, rows[0].length).setFontWeight("bold");
    if (classes.length && games.length) sh.getRange(2, 3, games.length, classes.length).insertCheckboxes();
    sh.getRange(1, 1).setNote("Постав галочку на перетині гри й класу — і клас бачитиме цю гру. Нові класи з аркуша «Учні» й нові ігри з'являються тут самі. Клас, якого тут немає, бачить усі ігри. Колонку «Код» не змінюй.");
    sh.setFrozenRows(1); sh.setFrozenColumns(2);
  } finally { lk.releaseLock(); }
  return { sh, classes, games, marks };
}
function accessFor(cls, extraCodes) {
  const a = accessSheet(extraCodes);
  if (isTeacher(cls)) return null;   // учитель завжди бачить усі ігри
  const col = a.classes.find(c => norm(c) === norm(cls));
  if (!col) return null;
  return a.games.filter(g => (a.marks[g[0]] || {})[col]).map(g => g[0]);
}

// ---------- профіль (змійка) ----------
const PROFILE_HEAD = ["Логін", "Ім'я", "Клас", "Ім'я змійки", "Забарвлення", "Аксесуар", "Секрети", "Оновлено", DATA_HEADER];
function profileSheet() {
  let sh = ss().getSheetByName("Профілі");
  if (!sh) {
    sh = ss().insertSheet("Профілі");
    sh.getRange(1, 1, 1, PROFILE_HEAD.length).setValues([PROFILE_HEAD]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}
function findRow(sh, login) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const logins = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
  for (let i = 0; i < logins.length; i++) if (norm(logins[i][0]) === login) return i + 2;
  return 0;
}
// Учителька може змінити ім'я змійки просто в колонці «Ім'я змійки» аркуша «Профілі».
// Тоді ім'я в даних гри не збігається з колонкою — переносимо його в дані й позначаємо часом (nameAt), щоб воно перемогло старе ім'я з браузера учня.
function storedProfile(sh, r) {
  let j = null; try { j = JSON.parse(sh.getRange(r, PROFILE_HEAD.length).getValue() || "null"); } catch (e) {}
  if (!j) return null;
  const col = String(sh.getRange(r, 4).getValue() || "").trim().slice(0, 16);
  if (col !== String(j.name || "")) {
    j.name = col || "Пітоша"; j.nameAt = Date.now();
    sh.getRange(r, 4).setValue(j.name); sh.getRange(r, PROFILE_HEAD.length).setValue(JSON.stringify(j));
  }
  return j;
}
function readProfile(login) {
  const sh = profileSheet(), r = findRow(sh, login);
  return r ? storedProfile(sh, r) : null;
}
function writeProfile(st, p) {
  const sh = profileSheet(), old = findRow(sh, st.login) ? storedProfile(sh, findRow(sh, st.login)) : null;
  // ім'я, яке змінили пізніше (учителька в таблиці або учень у грі), не перезаписуємо старішим
  if (old && (old.nameAt || 0) > (p.nameAt || 0)) { p.name = old.name; p.nameAt = old.nameAt; }
  const row = [st.login, st.name, st.cls, p.name || "", p.skin || "", p.acc || "", Object.keys(p.ach || {}).join(", "), new Date(), JSON.stringify(p)];
  const r = findRow(sh, st.login) || sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
}

// ---------- прогрес гри ----------
// Колонки: Логін | Ім'я | Клас | Зірки всього | Байти | Виходів з гри | <рівні…> | Ім'я змійки | Забарвлення | Аксесуар | Оновлено | Дані гри | Поза грою, хв | Спроб рівнів | Спроби по рівнях | Коротких перемикань | Мишка за вікном | Сек. на питання | Сек. по рівнях
function gameSheet(name, create, levelTitles) {
  let sh = ss().getSheetByName(name);
  if (!sh && name === SPYSKY_SHEET) {
    const old = ss().getSheetByName("Прогрес");
    if (old) { old.setName(SPYSKY_SHEET); sh = old; }
  }
  if (!sh && create) {
    sh = ss().insertSheet(name);
    const head = ["Логін", "Ім'я", "Клас", "Зірки всього", "Байти", "Виходів з гри"].concat(levelTitles || [])
      .concat(["Ім'я змійки", "Забарвлення", "Аксесуар", "Оновлено", DATA_HEADER, "Поза грою, хв", "Спроб рівнів", "Спроби по рівнях", "Коротких перемикань", "Мишка за вікном", "Сек. на питання", "Сек. по рівнях"]);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}
function dataCol(sh) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0];
  const i = head.indexOf(DATA_HEADER);
  if (i < 0) throw new Error("в аркуші «" + sh.getName() + "» немає колонки «" + DATA_HEADER + "»");
  return i + 1;
}
function readGame(name, login) {
  const sh = gameSheet(name, false);
  if (!sh) return { data: null, levels: [], bytes: 0 };
  const r = findRow(sh, login);
  if (!r) return { data: null, levels: [], bytes: 0 };
  const dc = dataCol(sh), n = dc - 5 - 6;
  const vals = sh.getRange(r, 1, 1, dc).getValues()[0];
  let data = null;
  try { data = vals[dc - 1] ? JSON.parse(vals[dc - 1]) : null; } catch (e) { data = null; }
  return { data: data, levels: vals.slice(6, 6 + n).map(v => Number(v) || 0), bytes: Number(vals[4]) || 0 };
}
function writeGame(st, name, data, s) {
  const sh = gameSheet(name, true, s.levelTitles);
  const dc = dataCol(sh), n = dc - 5 - 6;
  const levels = (s.levels || []).slice(0, n);
  while (levels.length < n) levels.push("");
  // додаткові колонки праворуч від «Дані гри»; старі аркуші отримують нові заголовки самі
  const EXTRA = ["Поза грою, хв", "Спроб рівнів", "Спроби по рівнях", "Коротких перемикань", "Мишка за вікном", "Сек. на питання", "Сек. по рівнях"];
  const extra = sh.getRange(1, dc + 1, 1, EXTRA.length).getDisplayValues()[0];
  if (EXTRA.some((h, i) => extra[i] !== h)) sh.getRange(1, dc + 1, 1, EXTRA.length).setValues([EXTRA]);
  const r0 = findRow(sh, st.login);
  // зірки в таблиці ніколи не зменшуються: ручні трійки вчительки не затре навіть стара копія гри
  if (r0 && n > 0) {
    const cur = sh.getRange(r0, 7, 1, n).getValues()[0];
    for (let i = 0; i < n; i++) {
      const a = Number(cur[i]) || 0, b = Number(levels[i]) || 0;
      if (a > b) levels[i] = a;
    }
  }
  const sum = levels.reduce((t, v) => t + (Number(v) || 0), 0);
  const row = [st.login, st.name, st.cls, Math.max(Number(s.total) || 0, sum), Number(s.bytes) || 0, Number(s.leaves) || 0]
    .concat(levels)
    .concat([s.snake || "", s.skin || "", s.acc || "", new Date(), JSON.stringify(data),
      Number(s.awayMin) || 0, Number(s.attemptsTotal) || 0, (s.attempts || []).join(" · "), Number(s.peeks) || 0, Number(s.mouseOut) || 0,
      s.secAvg === "" || s.secAvg == null ? "" : Number(s.secAvg) || 0, (s.secLevels || []).map(x => x === "" || x == null ? "–" : x).join(" · ")]);
  const r = r0 || sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
}

// ---------- лідерборд ----------
// Рахує зірки кожного учня в усіх аркушах «Прогрес: …». Вчителі (клас «вчитель», «вчителька», «вчителі») у список не потрапляють.
const isTeacher = cls => norm(cls).indexOf("вчител") === 0;
function leaders(me) {
  const cache = CacheService.getScriptCache();
  let all = null;
  const hit = cache.get("leaders");
  if (hit) { try { all = JSON.parse(hit); } catch (e) { all = null; } }
  if (!all) { all = buildLeaders(); try { cache.put("leaders", JSON.stringify(all), 120); } catch (e) {} }
  const mineCls = norm(me.cls), teacher = isTeacher(me.cls);
  const cls = teacher ? [] : all.filter(x => norm(x.cls) === mineCls);
  const classes = Array.from(new Set(all.map(x => x.cls))).sort();
  // повний список і всі класи бачать і учні (вкладки по класах), і вчитель
  return { me: me.login, teacher: teacher, cls: cls.map(strip(me)), school: all.slice(0, 10).map(strip(me)), all: all.map(strip(me)), classes: classes };
}
function strip(me) { return function (x) { return { name: x.name, cls: x.cls, stars: x.stars, streak: x.streak, streakToday: !!x.streakToday, snake: x.snake, look: x.look, me: x.login === me.login }; }; }
function buildLeaders() {
  const book = ss(), people = {};
  const us = book.getSheetByName("Учні");
  us.getDataRange().getDisplayValues().slice(1).forEach(r => {
    if (!r[0] || isTeacher(r[3])) return;
    people[norm(r[0])] = { login: norm(r[0]), name: String(r[2] || r[0]).trim(), cls: String(r[3]).trim(), stars: 0, streak: 0, snake: "", look: {} };
  });
  book.getSheets().forEach(sh => {
    if (sh.getName().indexOf("Прогрес: ") !== 0) return;
    const rows = sh.getDataRange().getValues();
    rows.slice(1).forEach(r => { const p = people[norm(r[0])]; if (p) p.stars += Number(r[3]) || 0; });
  });
  const pf = book.getSheetByName("Профілі");
  if (pf) {
    const today = Utilities.formatDate(new Date(), "Europe/Kyiv", "yyyy-MM-dd");
    const yest = Utilities.formatDate(new Date(Date.now() - 864e5), "Europe/Kyiv", "yyyy-MM-dd");
    pf.getDataRange().getValues().slice(1).forEach(r => {
      const p = people[norm(r[0])]; if (!p) return;
      let j = null; try { j = JSON.parse(r[PROFILE_HEAD.length - 1] || "null"); } catch (e) {}
      if (!j) return;
      p.snake = j.name || "";
      p.look = { skin: j.skin || "", acc: j.acc || "", shape: j.shape || "", head: j.head || "" };
      const k = j.streak || {};
      p.streak = (k.last === today || k.last === yest) ? (k.n || 0) : 0;
      p.streakToday = k.last === today;   // сьогодні серію вже продовжено (у рейтингу — яскравий вогник, інакше сірий)
    });
  }
  return Object.keys(people).map(k => people[k]).sort((a, b) => b.stars - a.stars || b.streak - a.streak || a.name.localeCompare(b.name, "uk"));
}

// ---------- галерея ігор із пісочниці ----------
// Одна опублікована гра кожного виду на учня; нова публікація замінює стару.
const GAL_HEAD = ["Логін", "Ім'я", "Клас", "Змійка", "Вид", "Назва", "Опубліковано", "Показувати", "ID", "Гра (не змінювати)"];
const GAL_KINDS = { adv: "Пригодницька", run: "Стрибалка" };
function gallerySheet() {
  let sh = ss().getSheetByName("Галерея");
  if (!sh) {
    sh = ss().insertSheet("Галерея");
    sh.getRange(1, 1, 1, GAL_HEAD.length).setValues([GAL_HEAD]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}
function galRow(sh, login, kind) {
  const last = sh.getLastRow(); if (last < 2) return 0;
  const v = sh.getRange(2, 1, last - 1, 5).getDisplayValues();
  for (let i = 0; i < v.length; i++) if (norm(v[i][0]) === login && v[i][4] === GAL_KINDS[kind]) return i + 2;
  return 0;
}
// перевіряємо, що прийшла саме сцена чи рівень, а не щось довільне
function cleanGame(kind, g) {
  g = g || {};
  if (kind === "adv") {
    const scene = (g.scene || []).slice(0, 12).map(r => String(r).replace(/[^.#PcevFh]/g, ".").slice(0, 16));
    const rules = (g.rules || []).slice(0, 30);
    if (!scene.length || JSON.stringify(rules).length > 6000) return null;
    return { scene: scene, rules: rules };
  }
  const level = (g.level || []).slice(0, 8).map(r => String(r).replace(/[^.#^=SC<>|]/g, ".").slice(0, 200));
  return level.length >= 5 ? { level: level } : null;
}
function publish(st, req) {
  if (!GAL_KINDS[req.kind]) return { ok: false, error: "bad_kind" };
  const game = cleanGame(req.kind, req.game);
  if (!game) return { ok: false, error: "bad_game" };
  const title = String(req.title || "").replace(/\s+/g, " ").trim().slice(0, 40) || "Без назви";
  const sh = gallerySheet(), prof = readProfile(st.login) || {};
  const old = galRow(sh, st.login, req.kind), r = old || sh.getLastRow() + 1;
  const id = old ? String(sh.getRange(r, 9).getValue()) : Math.random().toString(36).slice(2, 10);
  const show = old ? sh.getRange(r, 8).getValue() : true;
  sh.getRange(r, 1, 1, GAL_HEAD.length).setValues([[st.login, st.name, st.cls, prof.name || "", GAL_KINDS[req.kind], title, new Date(), show === false ? false : true, id, JSON.stringify(game)]]);
  sh.getRange(r, 8).insertCheckboxes();
  return { ok: true, id: id, hidden: show === false };
}
function unpublish(st, kind) {
  const sh = gallerySheet(), r = galRow(sh, st.login, kind);
  if (r) sh.getRange(r, 1, 1, GAL_HEAD.length).setValues([GAL_HEAD.map(() => "")]);
  return { ok: true };
}
function gallery(me) {
  const sh = gallerySheet(), last = sh.getLastRow();
  if (last < 2) return { ok: true, items: [] };
  const items = [];
  sh.getRange(2, 1, last - 1, GAL_HEAD.length).getValues().forEach(r => {
    if (!r[0] || r[7] === false || String(r[7]).toUpperCase() === "FALSE") return;
    const kind = r[4] === GAL_KINDS.adv ? "adv" : r[4] === GAL_KINDS.run ? "run" : "";
    let game = null; try { game = JSON.parse(r[9] || "null"); } catch (e) {}
    if (!kind || !game) return;
    const at = r[6] instanceof Date ? r[6].getTime() : Number(new Date(r[6])) || 0;
    // логіни іншим не показуємо — лише змійку й клас
    items.push({ id: String(r[8]), kind: kind, title: String(r[5]), snake: String(r[3] || "Змійка"), cls: String(r[2]), at: at, game: game, mine: norm(r[0]) === me.login });
  });
  items.sort((a, b) => b.at - a.at);
  return { ok: true, items: items };
}

// ---------- настільна гра «Python-роботи»: кімнати на 2–4 гравців ----------
// Стан кімнати лежить у CacheService (не в аркушах), живе до 3 годин без ходів.
// Сервер лише зберігає гравців і їхні програми по раундах; хід гри кожен комп'ютер рахує сам однаково.
const ROOM_TTL = 3 * 60 * 60, ROUND_SEC = 90, ROOM_MAX = 4, ROUNDS = 8;
function cache() { return CacheService.getScriptCache(); }
// вхід із кешем на 10 хвилин, щоб не читати аркуш «Учні» на кожну перевірку
function roomStudent(login, pin) {
  const key = "auth:" + norm(login) + ":" + String(pin).trim();
  const hit = cache().get(key);
  if (hit) return JSON.parse(hit);
  const st = findStudent(login, pin);
  if (st) cache().put(key, JSON.stringify(st), 600);
  return st;
}
const roomKey = code => "room:" + String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
function roomGet(code) { const r = cache().get(roomKey(code)); return r ? JSON.parse(r) : null; }
function roomPut(room) { room.v = (room.v || 0) + 1; room.at = Date.now(); cache().put(roomKey(room.code), JSON.stringify(room), ROOM_TTL); return room; }
function roomCode() { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; for (let t = 0; t < 20; t++) { let c = ""; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; if (!roomGet(c)) return c; } return null; }
// що бачить гравець (без PIN і зайвого)
function roomView(room, me) { return { ok: true, room: room, me: me.login, now: Date.now() }; }
// якщо час раунду вийшов — хто не здав програму, стоїть на місці
function roomExpire(room) {
  if (room.status !== "play") return false;
  const r = room.rounds[room.round];
  if (Date.now() < room.deadline) return false;
  room.players.forEach(p => { if (!p.bot && !r[p.login]) r[p.login] = { prog: [], late: true }; });
  return true;
}
function roomAdvance(room) {
  const r = room.rounds[room.round];
  // роботи-комп'ютери програм не здають: їхні ходи кожен комп'ютер рахує сам
  if (room.players.every(p => p.bot || r[p.login])) {
    if (room.round + 1 >= ROUNDS) { room.status = "done"; return; }
    room.round++; room.rounds.push({}); room.deadline = Date.now() + ROUND_SEC * 1000;
  }
}
function roomAction(req) {
  const st = roomStudent(req.login, req.pin);
  if (!st) return { ok: false, error: "auth" };
  const a = req.action;
  if (a === "room_state") {
    let room = roomGet(req.code);
    if (!room) return { ok: false, error: "no_room" };
    if (req.v && room.v === req.v && !(room.status === "play" && Date.now() >= room.deadline)) return { ok: true, same: true, now: Date.now() };
    if (room.status === "play" && Date.now() >= room.deadline) {
      const lock = LockService.getScriptLock();
      if (lock.tryLock(5000)) try { room = roomGet(req.code); if (roomExpire(room)) { roomAdvance(room); roomPut(room); } } finally { lock.releaseLock(); }
    }
    return roomView(room, st);
  }
  // решта — запис: коротко під замком
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, error: "сервер зайнятий" };
  try {
    const nick = String(req.nick || st.name || st.login).slice(0, 24);
    if (a === "room_create") {
      const code = roomCode();
      if (!code) return { ok: false, error: "no_code" };
      const room = { code: code, host: st.login, status: "lobby", players: [{ login: st.login, nick: nick, cls: st.cls }], rounds: [], round: 0, seed: 0 };
      return roomView(roomPut(room), st);
    }
    const room = roomGet(req.code);
    if (!room) return { ok: false, error: "no_room" };
    const inRoom = room.players.some(p => p.login === st.login);
    if (a === "room_join") {
      if (inRoom) return roomView(room, st);
      if (room.status !== "lobby") return { ok: false, error: "started" };
      if (room.players.length >= ROOM_MAX) return { ok: false, error: "full" };
      room.players.push({ login: st.login, nick: nick, cls: st.cls });
      return roomView(roomPut(room), st);
    }
    if (!inRoom) return { ok: false, error: "not_in_room" };
    if (a === "room_leave") {
      room.players = room.players.filter(p => p.login !== st.login);
      const people = room.players.filter(p => !p.bot);
      if (!people.length) room.players = [];   // лишилися самі роботи — кімната порожня
      if (room.host === st.login && people.length) room.host = people[0].login;
      if (room.status === "play" && (room.players.length < 2 || !people.length)) room.status = "done";
      else if (room.status === "play") roomAdvance(room);
      roomPut(room);
      return { ok: true };
    }
    if (a === "room_addbot" || a === "room_delbot") {
      if (room.host !== st.login) return { ok: false, error: "not_host" };
      if (room.status !== "lobby") return roomView(room, st);
      if (a === "room_addbot") {
        if (room.players.length >= ROOM_MAX) return { ok: false, error: "full" };
        let n = 1; while (room.players.some(p => p.login === "~bot" + n)) n++;
        room.players.push({ login: "~bot" + n, nick: "Робот-" + n + " 🤖", cls: "", bot: true });
      } else room.players = room.players.filter(p => !(p.bot && p.login === req.bot));
      return roomView(roomPut(room), st);
    }
    if (a === "room_start") {
      if (room.host !== st.login) return { ok: false, error: "not_host" };
      if (room.status !== "lobby") return roomView(room, st);
      if (room.players.length < 2) return { ok: false, error: "few" };
      room.order = room.players.map(p => p.login);   // порядок гравців фіксуємо: від нього залежать старт і карти
      room.status = "play"; room.seed = Math.floor(Math.random() * 2e9); room.round = 0; room.rounds = [{}]; room.deadline = Date.now() + ROUND_SEC * 1000;
      return roomView(roomPut(room), st);
    }
    if (a === "room_move") {
      if (room.status !== "play") return roomView(room, st);
      if (Number(req.round) !== room.round) return roomView(room, st);
      const prog = (req.prog || []).slice(0, 5).map(c => String(c).slice(0, 12));
      room.rounds[room.round][st.login] = { prog: prog };
      roomAdvance(room);
      return roomView(roomPut(room), st);
    }
    return { ok: false, error: "unknown_action" };
  } finally { lock.releaseLock(); }
}


// ---------- підсумкові тести на оцінку ----------
// Аркуш «Підсумкові тести»: рядок на кожного учня й тест. Сервер сам рахує спроби, тож почати заново
// без штрафу не вийде навіть з іншого комп'ютера. Кожен вихід з тесту — мінус 1 бал до максимуму: і вихід з тесту
// з початком заново, і перехід під час тесту на іншу вкладку, в інший застосунок чи з повноекранного режиму.
const EXAM_SHEET = "Підсумкові тести";
const EXAM_HEAD = ["Логін", "Ім'я", "Клас", "Тест", "Оцінка", "Правильно", "Завдань", "Спроб", "Виходів з тесту", "Максимум", "Завершено остаточно", "Почато", "Оновлено", "Стан"];
const EXAM_NOTE = "Усі виходи з тесту: вийшов і почав заново, перейшов на іншу вкладку чи в інший застосунок, вийшов з повноекранного режиму. Кожен вихід знижує максимальну оцінку на 1 бал. Подробиці — у колонці «Стан» (restarts — почато заново, leaves — виходи з вікна тесту).";
function examSheet() {
  let sh = ss().getSheetByName(EXAM_SHEET);
  if (!sh) {
    sh = ss().insertSheet(EXAM_SHEET);
    sh.getRange(1, 1, 1, EXAM_HEAD.length).setValues([EXAM_HEAD]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  // заголовки оновлюємо щоразу: так старий аркуш отримує нові назви колонок сам
  const h = sh.getRange(1, 1, 1, EXAM_HEAD.length).getDisplayValues()[0];
  if (EXAM_HEAD.some((x, i) => h[i] !== x)) { sh.getRange(1, 1, 1, EXAM_HEAD.length).setValues([EXAM_HEAD]).setFontWeight("bold"); sh.getRange(1, 9).setNote(EXAM_NOTE); }
  return sh;
}
function examRow(sh, login, test) {
  const v = sh.getDataRange().getDisplayValues();
  for (let i = 1; i < v.length; i++) if (norm(v[i][0]) === login && v[i][3] === test) return i + 1;
  return 0;
}
function examRead(sh, r) {
  if (!r) return { attempts: 0 };
  try { return JSON.parse(sh.getRange(r, EXAM_HEAD.length).getValue()) || { attempts: 0 }; } catch (e) { return { attempts: 0 }; }
}
// виходи: почато заново (спроб − 1) плюс виходи з вікна тесту під час проходження
const examExits = S => Math.max(0, (S.attempts || 0) - 1) + (S.leaves || 0);
const examMax = S => Math.max(1, 12 - examExits(S));
function examAction(st, req) {
  const test = String(req.test || "").trim();
  if (!/^[a-z0-9_-]{2,40}$/.test(test)) return { ok: false, error: "bad_test" };
  const sh = examSheet(), r0 = examRow(sh, st.login, test), S = examRead(sh, r0);
  const view = () => ({ ok: true, state: { attempts: S.attempts || 0, leaves: S.leaves || 0, exits: examExits(S), inProgress: !!S.inProgress, done: S.done || null, final: !!S.final,
    max: examMax(S), nextMax: examMax({ attempts: (S.attempts || 0) + 1, leaves: S.leaves || 0 }),
    startedAt: S.startedAt || null, attemptAt: S.attemptAt || null, now: new Date().toISOString() } });
  if (req.action === "exam_get") return view();
  let codeNote = "";
  if (S.final) return Object.assign(view(), { ok: false, error: "final" });
  if (req.action === "exam_start") {
    S.attempts = (S.attempts || 0) + 1; S.inProgress = true; S.startedAt = S.startedAt || new Date().toISOString(); S.attemptAt = new Date().toISOString();
  } else if (req.action === "exam_leave") {
    if (!S.inProgress) return view();
    S.leaves = (S.leaves || 0) + 1;
    S.leaveLog = (S.leaveLog || []).concat([String(req.reason || "away").slice(0, 20) + " " + new Date().toISOString()]).slice(-30);
  } else if (req.action === "exam_finish") {
    if (!S.inProgress) return Object.assign(view(), { ok: false, error: "not_started" });
    const total = Math.max(1, Math.min(200, Number(req.total) || 1)), score = Math.max(0, Math.min(total, Number(req.score) || 0));
    // перевірка правдоподібності: рядок відповідей має збігатися з балом, а на кожне завдання — хоча б 4 секунди
    const ans = String(req.answers || "");
    if (ans.length !== total || ans.split("").filter(c => c === "1").length !== score) return Object.assign(view(), { ok: false, error: "bad_result" });
    const secs = (Date.now() - new Date(S.attemptAt || 0).getTime()) / 1000;
    if (secs < total * 4) { S.suspicious = (S.suspicious || 0) + 1; S.leaveLog = (S.leaveLog || []).concat(["too_fast " + Math.round(secs) + "s " + new Date().toISOString()]).slice(-30); }
    const raw = Math.max(1, Math.round(score / total * 12)), max = examMax(S);
    S.done = { score: score, total: total, raw: raw, grade: Math.min(raw, max), max: max, at: new Date().toISOString(), answers: String(req.answers || "").slice(0, 400) };
    // практична з кодом: варіант і код учня — у примітку до клітинки з оцінкою (наведи мишку на оцінку)
    if (req.variant) S.done.variant = String(req.variant).slice(0, 40);
    codeNote = req.code ? ((S.done.variant ? S.done.variant + "\n\n" : "") + String(req.code).slice(0, 20000)) : "";
    S.inProgress = false;
  } else if (req.action === "exam_final") {
    if (!S.done) return Object.assign(view(), { ok: false, error: "not_done" });
    S.final = true; S.finalAt = new Date().toISOString();
  } else return { ok: false, error: "unknown_action" };
  const d = S.done || {};
  const row = [st.login, st.name, st.cls, test, d.grade || "", d.score != null ? d.score : "", d.total || "", S.attempts || 0, examExits(S),
    examMax(S), (S.final ? "так" : (S.inProgress ? "проходить зараз" : (S.done ? "ні" : ""))) + (S.suspicious ? " ⚠️ відповіді надіслано підозріло швидко" : ""), S.startedAt || "", new Date(), JSON.stringify(S)];
  const r = r0 || sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  if (codeNote) sh.getRange(r, 5).setNote(codeNote);
  return view();
}
