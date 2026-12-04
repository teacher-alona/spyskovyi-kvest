// ---- Фінальне змагання з цифрової грамотності, 5 клас: файли й папки, гарячі клавіші. Тест на оцінку (core/exam.js). ----
// Потрібні: core/fileskit.js (G, rnd, shuf, EXT, fileOf, S, X, lc) і core/keyskit.js (P, does, which, mix, K)
const L = (title, text, code) => ({ t: "lesson", title, text, code });
const Q = (q, options, a, why, code) => ({ t: "quiz", q, options, a, why, code });
const T = (q, a, why, code, accept) => ({ t: "output", q, a, why, code: code || "", accept: accept || [] });
const V = (...pick) => ({ pick });
const opts = (right, pool, n = 4) => [right].concat(shuf(pool.filter(x => x !== right)).slice(0, n - 1));

const DISKS = ["C:", "D:"], FOLDERS1 = ["Школа", "Документи", "Навчання"], FOLDERS2 = ["5 клас", "Уроки", "Домашка"], FOLDERS3 = ["Українська мова", "Інформатика", "Математика"];
const randPath = () => {
  const d = rnd.pick(DISKS), a = rnd.pick(FOLDERS1), b = rnd.pick(FOLDERS2), c = rnd.pick(FOLDERS3), f = fileOf(rnd.pick(EXT.slice(0, 8)));
  return { d, a, b, c, f, full: `${d}\\${a}\\${b}\\${c}\\${f}` };
};
const tree = p => `${p.d}\\\n└── ${p.a}\n    └── ${p.b}\n        └── ${p.c}\n            └── ${p.f}`;

window.EXAM = {
  id: "cg5final",
  title: "Фінальне змагання",
  eyebrow: "Цифрова грамотність · 5 клас",
  topics: "файли й папки, розширення, шлях до файлу, дії в Провіднику та гарячі клавіші",
  items: [
    // ---------- файли й папки ----------
    V(
      Q("Що таке **файл**?", ["Іменована частина пам'яті, у якій зберігаються дані", "Місце, де лежать інші файли й папки", "Програма для малювання", "Значок на робочому столі"], 0),
      Q("Що таке **папка**?", ["Місце, де зберігаються файли й інші папки", "Файл з розширенням txt", "Частина клавіатури", "Програма для перегляду фото"], 0),
    ),
    G(() => { const x = rnd.pick(EXT); return Q(`Що, найімовірніше, у файлі \`${fileOf(x)}\`?`, opts(x.what, EXT.map(y => y.what)), 0); }),
    G(() => { const x = rnd.pick(EXT), f = fileOf(x); return T(`Яке **розширення** у файлу \`${f}\`? Напиши тільки розширення, без крапки.`, x.e, "", "", ["." + x.e]); }),
    G(() => {
      const good = shuf(["домашка_1.docx", "мій вірш.txt", "фото-2026.jpg", "космос.pptx", "оцінки.xlsx"]).slice(0, 3);
      const bad = rnd.pick(["що це?.docx", "урок 5/6.pptx", "мама:тато.jpg", "супер*гра.exe", "так|ні.txt"]);
      return Q("Яке ім'я файлу Windows **не дозволить** зберегти?", [bad].concat(good), 0);
    }),
    G(() => { const p = randPath(); return T("Напиши **повний шлях** до файлу з малюнка. Частини шляху розділяй знаком `\\`.", p.full, "", tree(p)); }),
    V(
      Q("Чим **Delete** відрізняється від **Shift + Delete**?", ["Delete кладе файл у Кошик, Shift + Delete видаляє назавжди", "Нічим", "Delete видаляє назавжди, Shift + Delete — у Кошик", "Shift + Delete перейменовує файл"], 0),
      Q("Що станеться з програмою, якщо видалити її **ярлик**?", ["Програма залишиться, зникне лише ярлик", "Програма видалиться", "Програма опиниться в Кошику", "Комп'ютер вимкнеться"], 0),
    ),
    G(() => { const sets = [["img", "doc", "snd"], ["vid", "ppt", "img"], ["xls", "doc", "vid"], ["snd", "ppt", "xls"]]; return S("Розклади файли по папках за розширенням.", rnd.pick(sets), 2, "").gen(); }),
    V(
      X("Створи нову папку **Інформатика** в папці `D:\\Школа\\5 клас`.", h => h.dir("D:\\Школа\\5 клас\\Інформатика"), ""),
      X("Перейменуй файл `новий документ.txt` у папці Школа на `план.txt`.", h => h.file("D:\\Школа\\план.txt") && !h.has("D:\\Школа\\новий документ.txt"), ""),
    ),
    V(
      X("Скопіюй файл `домашка.docx` з папки Школа в папку `5 клас\\Математика`. Оригінал має лишитися на місці.", h => h.file("D:\\Школа\\домашка.docx") && h.file("D:\\Школа\\5 клас\\Математика\\домашка.docx"), ""),
      X("Перемісти файл `пісня.mp3` з папки Фото в нову папку **Музика** на диску D:. У Фото його вже не має бути.", h => h.file("D:\\Музика\\пісня.mp3") && !h.has("D:\\Фото\\пісня.mp3"), ""),
    ),
    V(
      X("Видали фотографію `море.png` з папки Фото.", h => h.inBin("море.png") && !h.has("D:\\Фото\\море.png"), ""),
      X("Учора випадково видалили `реферат.docx`. Віднови його з Кошика.", h => h.file("D:\\реферат.docx"), "", { binItems: [{ n: "реферат.docx", k: "file" }] }),
    ),
    // ---------- гарячі клавіші ----------
    mix(["copy", "paste", "cut"], false),
    mix(["undo", "redo", "all"], false),
    mix(["save", "print", "find"], false),
    mix(["rename", "del", "hard", "open"], false),
    mix(["explorer", "desktop", "switchw"], false),
    mix(["close", "lock", "shot", "task"], false),
    G(() => does(rnd.pick(Object.keys(K))).gen()),
    G(() => which(rnd.pick(Object.keys(K))).gen()),
    V(
      Q("Як **перемістити** файл в іншу папку клавішами?", ["Ctrl + X, відкрити папку, Ctrl + V", "Ctrl + C, відкрити папку, Ctrl + V", "F2, потім Enter", "Ctrl + Z, потім Ctrl + Y"], 0),
      Q("Як отримати **копію** файлу в іншій папці?", ["Ctrl + C, відкрити папку, Ctrl + V", "Ctrl + X, відкрити папку, Ctrl + V", "Delete, потім Enter", "Ctrl + A, потім F2"], 0),
    ),
    G(() => { const p = randPath(); return T(`Шлях: \`${p.full}\`. Напиши назву папки, у якій **безпосередньо** лежить файл.`, p.c, ""); }),
  ],
};
