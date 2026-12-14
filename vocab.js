// always load the newest word list / config (no stale browser cache)
const V = new URL(import.meta.url).searchParams.get("v") || Date.now();
const { default: WORDS, START_DATE } = await import(`./words.js?v=${V}`);
const { firebaseConfig } = await import(`./firebase-config.js?v=${V}`);

// ---------- config ----------
const PER_DAY = 10;
const PREVIEW = new URLSearchParams(location.search).has("preview"); // ?preview unlocks every day
const GAMES = [
  { id: "pendu", name: "Le Pendu", ic: "🪢", how: "Hangman: guess the French word letter by letter. 6 mistakes allowed per word." },
  { id: "motus", name: "Motus", ic: "🟥", how: "Guess the French word in 6 tries. 🟥 right letter, right spot · 🟡 letter is elsewhere." },
  { id: "trad", name: "Traduction", ic: "✍️", how: "Type the French word for the English clue. One try only! Accents are forgiven." },
  { id: "trous", name: "Sans Voyelles", ic: "🕳️", how: "All the vowels are missing. Type the full French word. One try only!" },
];

// ---------- helpers ----------
const [Y, M, D] = START_DATE.split("-").map(Number);
const dayCount = Math.ceil(WORDS.length / PER_DAY);
const dateOf = (i) => new Date(Y, M - 1, D + i);
const isOpen = (i) => PREVIEW || new Date() >= dateOf(i);
const wordsOf = (i) => WORDS.slice(i * PER_DAY, i * PER_DAY + PER_DAY);
const gameOf = (i) => GAMES[i % GAMES.length];
const fmt = (d) => d.toLocaleDateString("fr-CA", { weekday: "short", day: "numeric", month: "short" });

const deacc = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[œ]/g, "oe").replace(/[æ]/g, "ae");
const norm = (s) => deacc(s).toLowerCase().replace(/[^a-z]/g, "");
const ART = /^(le |la |les |l'|l’|un |une |des |se |s'|s’)/i;
function split(fr) { const m = fr.match(ART); return m && !/^(se |s'|s’)/i.test(m[0]) ? { art: m[0], base: fr.slice(m[0].length) } : { art: "", base: fr }; }
const matches = (typed, fr) => { const t = norm(typed); return t === norm(fr) || t === norm(split(fr).base); };
const isLetter = (c) => /[a-z]/i.test(deacc(c));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("mj_" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("mj_" + k, JSON.stringify(v)); } catch {} },
};
let name = store.get("name", "");
const results = () => store.get("res10_" + norm(name), {});
const saveResult = (i, arr) => { const r = results(); r[i] = arr; store.set("res10_" + norm(name), r); };

const app = document.getElementById("app");
const h = (html) => { app.innerHTML = html; window.scrollTo(0, 0); };
let keyHandler = null;
document.addEventListener("keydown", (e) => keyHandler && keyHandler(e));

// ---------- firebase (optional) ----------
let db = null, fs = null;
async function initDb() {
  if (!firebaseConfig) return;
  try {
    const base = "https://www.gstatic.com/firebasejs/10.12.2/";
    const { initializeApp } = await import(base + "firebase-app.js");
    fs = await import(base + "firebase-firestore.js");
    db = fs.getFirestore(initializeApp(firebaseConfig));
  } catch (e) { console.warn("Firebase unavailable", e); }
}
async function pushScore(day, score) {
  if (!db) return;
  try { await fs.setDoc(fs.doc(db, "vocab", `${day}_${norm(name)}`), { day, name, score, at: Date.now() }); }
  catch (e) { console.warn("score not saved", e); }
}

// ---------- header / setup ----------
function header() {
  const who = document.getElementById("who");
  who.innerHTML = name ? `Joueur : <b>${esc(name)}</b> <button id="chg">changer</button>` : "";
  const b = document.getElementById("chg"); if (b) b.onclick = setup;
}
function setup() {
  keyHandler = null;
  h(`<div class="card"><h2>Bienvenue ! 🥐</h2>
    <p class="muted">10 mots par jour, un jeu différent chaque jour.<br>10 words a day, a different game every day.</p>
    <label for="nm">Votre prénom</label><input id="nm" type="text" maxlength="20" value="${esc(name)}">
    <button class="btn" id="go">C'est parti</button></div>`);
  const nm = document.getElementById("nm"); nm.focus();
  const go = () => { if (!nm.value.trim()) return; name = nm.value.trim(); store.set("name", name); header(); home(); };
  document.getElementById("go").onclick = go; nm.onkeydown = (e) => { if (e.key === "Enter") go(); };
}

// ---------- home ----------
let tab = "days";
const tabs = () => `<div class="tabs"><button data-t="days" class="${tab === "days" ? "on" : ""}">📅 Jours</button><button data-t="board" class="${tab === "board" ? "on" : ""}">🏆 Classement</button></div>`;
const bindTabs = () => app.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; home(); }));

function home() {
  keyHandler = null;
  if (tab === "board") return board();
  const r = results(), today = new Date().toDateString();
  const row = (i) => {
    const g = gameOf(i), done = r[i], isToday = dateOf(i).toDateString() === today;
    const right = done ? `<span class="sc">${done.filter(Boolean).length}/${done.length}</span>` : "▶";
    return `<button class="dayrow ${done ? "done" : ""} ${isToday ? "today" : ""}" data-i="${i}">
      <span class="ic">${g.ic}</span><span class="tx"><b>Jour ${i + 1} · ${g.name}</b><small>${isToday ? "Aujourd'hui · " : ""}${fmt(dateOf(i))}</small></span>${right}</button>`;
  };
  const open = Array.from({ length: dayCount }, (_, i) => i).filter(isOpen).reverse(); // today first
  const locked = dayCount - open.length;
  const nextUp = locked ? `<p class="muted center">🔒 ${locked} jour${locked > 1 ? "s" : ""} à venir · prochain : ${fmt(dateOf(open.length))}</p>` : "";
  h(`${tabs()}<div class="card"><div class="days">${open.map(row).join("") || `<p class="muted">Le jour 1 commence le ${fmt(dateOf(0))}.</p>`}</div>${nextUp}${PREVIEW ? `<p class="muted">Preview: all days unlocked.</p>` : ""}</div>`);
  bindTabs();
  app.querySelectorAll(".dayrow").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i; results()[i] ? summary(i, results()[i]) : intro(i);
  }));
}

function intro(i) {
  const g = gameOf(i);
  h(`<div class="card center"><p class="big">${g.ic}</p><h2>Jour ${i + 1} · ${g.name}</h2><p>${g.how}</p>
     <button class="btn" id="go">Commencer</button><button class="btn ghost" id="bk">← Retour</button></div>`);
  document.getElementById("go").onclick = () => play(i);
  document.getElementById("bk").onclick = home;
}

// ---------- game runner ----------
function play(i) {
  const words = wordsOf(i), g = gameOf(i), got = [];
  const next = (k) => {
    keyHandler = null;
    if (k >= words.length) { saveResult(i, got); pushScore(i, got.filter(Boolean).length); return summary(i, got); }
    const pips = words.map((_, j) => `<span class="${j < k ? (got[j] ? "ok" : "bad") : j === k ? "cur" : ""}"></span>`).join("");
    const shell = (inner) => `<div class="card"><div class="top"><div class="pips">${pips}</div><span class="muted">${g.ic} ${k + 1}/${words.length}</span></div>
      <p class="clue"><small>English</small>${esc(words[k].en)}</p>${inner}<div id="fb"></div></div>`;
    const done = (ok) => {
      keyHandler = null; got[k] = ok;
      const w = words[k];
      document.getElementById("fb").innerHTML = `<div class="feedback ${ok ? "ok" : "bad"}">${ok ? "Bravo ! 🎉" : "Dommage…"}<span class="word">${esc(w.fr)}</span></div>
        <button class="btn" id="nx">${k === words.length - 1 ? "Voir le score" : "Suivant →"}</button>`;
      const nx = document.getElementById("nx");
      nx.onclick = () => next(k + 1);
      setTimeout(() => (keyHandler = (e) => e.key === "Enter" && next(k + 1)), 50);
    };
    ({ pendu, motus, trad: typed, trous: typed })[g.id](words[k], shell, done, g.id);
  };
  next(0);
}

// ---------- game: hangman ----------
const HANG = ["<circle cx='70' cy='32' r='10'/>", "<line x1='70' y1='42' x2='70' y2='72'/>", "<line x1='70' y1='50' x2='56' y2='62'/>",
  "<line x1='70' y1='50' x2='84' y2='62'/>", "<line x1='70' y1='72' x2='58' y2='92'/>", "<line x1='70' y1='72' x2='82' y2='92'/>"];
function pendu(w, shell, done) {
  const { art } = split(w.fr), base = split(w.fr).base.replace(/œ/g, "oe").replace(/æ/g, "ae");
  const guessed = new Set(); let miss = 0, over = false;
  const letters = new Set([...base].filter(isLetter).map((c) => norm(c)));
  const draw = () => {
    const slots = [...base].map((c) => !isLetter(c) ? `<span class="gap">${c === " " ? "&nbsp;" : esc(c)}</span>`
      : guessed.has(norm(c)) ? `<span>${esc(c.toUpperCase())}</span>` : over ? `<span class="miss">${esc(c.toUpperCase())}</span>` : `<span>&nbsp;</span>`).join("");
    const svg = `<svg width="120" height="104" viewBox="0 0 110 104" stroke="#1d2b53" stroke-width="4" fill="none" stroke-linecap="round">
      <path d="M10 100 H60 M25 100 V6 H70 V22" stroke="#857c70"/>${HANG.slice(0, miss).join("")}</svg>`;
    const kb = "AZERTYUIOPQSDFGHJKLMWXCVBN".split("").map((L) => {
      const l = L.toLowerCase(), st = guessed.has(l) ? (letters.has(l) ? "hit" : "no") : "";
      return `<button data-l="${l}" class="${st}" ${st || over ? "disabled" : ""}>${L}</button>`;
    }).join("");
    app.innerHTML = shell(`<div class="hang">${svg}</div>${art ? `<p class="center muted">${esc(art.trim())} …</p>` : ""}
      <div class="slots">${slots}</div><p class="lives">${"❤️".repeat(6 - miss)}${"🤍".repeat(miss)}</p>${over ? "" : `<div class="kb">${kb}</div>`}`);
    app.querySelectorAll(".kb button").forEach((b) => (b.onclick = () => guess(b.dataset.l)));
  };
  const guess = (l) => {
    if (over || guessed.has(l)) return;
    guessed.add(l); if (!letters.has(l)) miss++;
    const won = [...letters].every((x) => guessed.has(x));
    if (won || miss >= 6) { over = true; draw(); done(won); } else draw();
  };
  keyHandler = (e) => /^[a-z]$/i.test(e.key) && guess(e.key.toLowerCase());
  draw();
}

// ---------- game: motus (wordle) ----------
function motus(w, shell, done) {
  const target = norm(split(w.fr).base).toUpperCase(), n = target.length, rows = [];
  const size = `calc(min(42px, (100vw - 90px) / ${n}))`;
  const color = (g) => {
    const res = Array(n).fill(""), left = {};
    [...target].forEach((c, i) => { if (g[i] === c) res[i] = "g"; else left[c] = (left[c] || 0) + 1; });
    [...g].forEach((c, i) => { if (!res[i] && left[c]) { res[i] = "y"; left[c]--; } });
    return res;
  };
  let over = false;
  const draw = (msg = "") => {
    const grid = Array.from({ length: 6 }, (_, r) => {
      const g = rows[r];
      const cells = Array.from({ length: n }, (_, i) => {
        if (g) return `<span class="${g.c[i]}" style="width:${size};height:${size}">${g.w[i]}</span>`;
        const hint = r === rows.length && i === 0 ? target[0] : "";
        return `<span class="empty" style="width:${size};height:${size}">${hint}</span>`;
      }).join("");
      return `<div class="mrow">${cells}</div>`;
    }).join("");
    app.innerHTML = shell(`<p class="muted center">${n} lettres${split(w.fr).art ? ` · ${esc(split(w.fr).art.trim())} …` : ""}</p><div class="mgrid">${grid}</div>
      <p class="legend">🟥 bien placée · 🟡 mal placée</p>
      ${over ? "" : `<input id="in" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="${n + 4}" placeholder="${target[0]}${"·".repeat(n - 1)}">
      <button class="btn" id="ok">Valider</button>${msg ? `<p class="muted center" style="color:var(--red)">${msg}</p>` : ""}`}`);
    if (over) return;
    const inp = document.getElementById("in"); inp.focus();
    const submit = () => {
      const g = norm(inp.value).toUpperCase();
      if (g.length !== n) return draw(`Il faut ${n} lettres (${g.length})`);
      rows.push({ w: g, c: color(g) });
      const won = g === target;
      if (won || rows.length >= 6) { over = true; draw(); done(won); } else draw();
    };
    document.getElementById("ok").onclick = submit; inp.onkeydown = (e) => { if (e.key === "Enter") submit(); };
  };
  draw();
}

// ---------- games: translation & missing vowels ----------
function typed(w, shell, done, id) {
  const { art, base } = split(w.fr);
  const mask = id === "trous" ? `<p class="mask">${esc(art)}${[...base].map((c) => (/[aeiouy]/i.test(deacc(c)) ? "_" : c)).join("")}</p>` : "";
  app.innerHTML = shell(`${mask}<input id="in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="en français…">
    <button class="btn" id="ok">Valider</button>`);
  const inp = document.getElementById("in"), ok = document.getElementById("ok"); inp.focus();
  const submit = () => { if (!inp.value.trim()) return; inp.disabled = true; ok.remove(); done(matches(inp.value, w.fr)); };
  ok.onclick = submit; inp.onkeydown = (e) => { if (e.key === "Enter") submit(); };
}

// ---------- summary ----------
function summary(i, got) {
  keyHandler = null;
  const words = wordsOf(i), n = got.filter(Boolean).length, g = gameOf(i);
  const share = `Le Mot du Jour · Jour ${i + 1} ${g.ic}\n${got.map((x) => (x ? "🟩" : "🟥")).join("")} ${n}/${got.length}`;
  h(`<div class="card center"><p class="big">${["😬", "😅", "🙂", "😊", "🤩", "🏆"][Math.round((n / got.length) * 5)]}</p>
     <h2>${n} / ${got.length}</h2><p class="muted">Jour ${i + 1} · ${g.name}</p>
     <table class="review">${words.map((w, j) => `<tr><td>${got[j] ? "✅" : "❌"}</td><td class="fr" style="text-align:left">${esc(w.fr)}</td><td class="en">${esc(w.en)}</td></tr>`).join("")}</table>
     <button class="btn" id="sh">Partager</button><button class="btn secondary" id="bk">Retour</button></div>`);
  document.getElementById("bk").onclick = () => { tab = "days"; home(); };
  document.getElementById("sh").onclick = async (e) => {
    try { if (navigator.share) await navigator.share({ text: share }); else { await navigator.clipboard.writeText(share); e.target.textContent = "Copié !"; } } catch {}
  };
}

// ---------- leaderboard ----------
async function board() {
  h(`${tabs()}<div class="card"><h2>🏆 Classement</h2><p class="muted">…</p></div>`); bindTabs();
  let rows = null;
  if (db) { try { rows = (await fs.getDocs(fs.collection(db, "vocab"))).docs.map((d) => d.data()); } catch (e) { console.warn(e); } }
  if (tab !== "board") return;
  const todayIdx = Array.from({ length: dayCount }, (_, i) => i).find((i) => dateOf(i).toDateString() === new Date().toDateString());
  if (!rows) {
    const r = results();
    rows = Object.entries(r).map(([d, a]) => ({ day: +d, name, score: a.filter(Boolean).length }));
  }
  const by = {};
  rows.forEach((r) => { const k = norm(r.name); by[k] ??= { name: r.name, total: 0, today: "–" }; by[k].total += r.score; if (r.day === todayIdx) by[k].today = r.score; });
  const list = Object.values(by).sort((a, b) => b.total - a.total);
  const body = list.length ? `<table class="board"><tr><th>Joueur</th><th class="n">Aujourd'hui</th><th class="n">Total</th></tr>${list.map((p, i) =>
    `<tr class="${norm(p.name) === norm(name) ? "me" : ""}"><td>${["🥇", "🥈", "🥉"][i] || i + 1 + "."} ${esc(p.name)}</td><td class="n">${p.today}</td><td class="n">${p.total}</td></tr>`).join("")}</table>`
    : `<p class="muted">Pas encore de scores.</p>`;
  h(`${tabs()}<div class="card"><h2>🏆 Classement</h2>${db ? "" : `<p class="muted">Shared leaderboard not set up yet; showing this device only.</p>`}${body}</div>`);
  bindTabs();
}

// ---------- start ----------
await initDb();
header();
name ? home() : setup();
