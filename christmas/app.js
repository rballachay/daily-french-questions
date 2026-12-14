import EN from "./content/en.js";
import FR from "./content/fr.js";
import { firebaseConfig } from "../firebase-config.js";

// ---------- settings ----------
const YEAR = 2026;
const DAYS = [18, 19, 20, 21, 22, 23, 24, 25];
const PREVIEW = new URLSearchParams(location.search).has("preview"); // ?preview unlocks every day (for testing)
const CONTENT = { en: EN, fr: FR };

const T = {
  en: {
    title: "Advent Games", welcome: "Welcome! 🎄", name: "Your name", lang: "Language", start: "Let's play",
    playingAs: "Playing as", change: "change", days: "Daily games", board: "Leaderboard",
    locked: "Opens", done: "Done", play: "Play", submit: "Submit", next: "Next", finish: "See score",
    correct: "Correct! 🎉", wrong: "Not quite — answer:", typeHere: "Type your answer…", hint: "Hint",
    unscramble: "Unscramble the letters", scoreTitle: "Day complete!", outOf: "out of 3",
    back: "Back to calendar", share: "Copy result", copied: "Copied!", noBoard: "Shared leaderboard isn't set up yet — scores are saved on this device only.",
    player: "Player", total: "Total", today: "Today", empty: "No scores yet. Be the first!", dec: "Dec",
  },
  fr: {
    title: "Jeux de l'Avent", welcome: "Bienvenue ! 🎄", name: "Votre prénom", lang: "Langue", start: "On joue",
    playingAs: "Joueur :", change: "changer", days: "Jeux du jour", board: "Classement",
    locked: "Ouvre le", done: "Fait", play: "Jouer", submit: "Valider", next: "Suivant", finish: "Voir le score",
    correct: "Bravo ! 🎉", wrong: "Pas tout à fait — réponse :", typeHere: "Votre réponse…", hint: "Indice",
    unscramble: "Remettez les lettres dans l'ordre", scoreTitle: "Jour terminé !", outOf: "sur 3",
    back: "Retour au calendrier", share: "Copier le résultat", copied: "Copié !", noBoard: "Le classement partagé n'est pas encore activé — les scores sont gardés sur cet appareil.",
    player: "Joueur", total: "Total", today: "Aujourd'hui", empty: "Aucun score pour l'instant. Soyez le premier !", dec: "déc.",
  },
};

// ---------- state ----------
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("ag_" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("ag_" + k, JSON.stringify(v)); } catch {} },
};
let profile = store.get("profile", null); // {name, lang}
const t = () => T[profile?.lang || "en"];
const results = () => store.get(`results_${profile.lang}_${profile.name}`, {}); // {day: [true,false,...]}
const saveResult = (day, arr) => { const r = results(); r[day] = arr; store.set(`results_${profile.lang}_${profile.name}`, r); };

const app = document.getElementById("app");
const h = (html) => { app.innerHTML = html; window.scrollTo(0, 0); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const isOpen = (d) => PREVIEW || new Date() >= new Date(YEAR, 11, d);

// ---------- firebase (optional) ----------
let db = null, fs = null;
async function initDb() {
  if (!firebaseConfig) return;
  try {
    const base = "https://www.gstatic.com/firebasejs/10.12.2/";
    const { initializeApp } = await import(base + "firebase-app.js");
    fs = await import(base + "firebase-firestore.js");
    db = fs.getFirestore(initializeApp(firebaseConfig));
  } catch (e) { console.warn("Firebase unavailable", e); db = null; }
}
async function pushScore(day, score) {
  if (!db) return;
  const id = `${profile.lang}_${day}_${norm(profile.name)}`;
  try { await fs.setDoc(fs.doc(db, "scores", id), { lang: profile.lang, day, name: profile.name, score, at: Date.now() }); }
  catch (e) { console.warn("Score not saved (maybe already played)", e); }
}
async function fetchScores(lang) {
  if (!db) return null;
  const snap = await fs.getDocs(fs.query(fs.collection(db, "scores"), fs.where("lang", "==", lang)));
  return snap.docs.map((d) => d.data());
}

// ---------- header ----------
function renderHeader() {
  document.getElementById("title").textContent = t().title;
  document.documentElement.lang = profile?.lang || "en";
  const who = document.getElementById("who");
  who.innerHTML = profile ? `${t().playingAs} <b>${esc(profile.name)}</b> · ${profile.lang.toUpperCase()} <button id="chg">${t().change}</button>` : "";
  const b = document.getElementById("chg"); if (b) b.onclick = setup;
}

// ---------- screens ----------
function setup() {
  let lang = profile?.lang || ((navigator.language || "").startsWith("fr") ? "fr" : "en");
  const draw = () => {
    const L = T[lang];
    h(`<div class="card">
      <h2>${L.welcome}</h2>
      <label>${L.lang}</label>
      <div class="seg"><button data-l="en" class="${lang === "en" ? "on" : ""}">English</button><button data-l="fr" class="${lang === "fr" ? "on" : ""}">Français</button></div>
      <label for="nm">${L.name}</label>
      <input id="nm" type="text" maxlength="20" autocomplete="given-name" value="${esc(profile?.name || "")}">
      <button class="btn" id="go">${L.start}</button>
    </div>`);
    app.querySelectorAll(".seg button").forEach((b) => (b.onclick = () => { lang = b.dataset.l; const v = nm.value; draw(); nm.value = v; }));
    const nm = document.getElementById("nm");
    const go = () => { const name = nm.value.trim(); if (!name) return nm.focus(); profile = { name, lang }; store.set("profile", profile); renderHeader(); home(); };
    document.getElementById("go").onclick = go;
    nm.onkeydown = (e) => { if (e.key === "Enter") go(); };
  };
  draw();
}

let tab = "days";
function tabs() {
  return `<div class="tabs"><button data-t="days" class="${tab === "days" ? "on" : ""}">📅 ${t().days}</button><button data-t="board" class="${tab === "board" ? "on" : ""}">🏆 ${t().board}</button></div>`;
}
function bindTabs() { app.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; home(); })); }

function home() {
  if (tab === "board") return board();
  const r = results();
  const now = new Date();
  const cells = DAYS.map((d) => {
    const done = r[d], open = isOpen(d);
    const isToday = now.getFullYear() === YEAR && now.getMonth() === 11 && now.getDate() === d;
    const cls = done ? "done" : open ? "" : "locked";
    const sub = done ? `${done.filter(Boolean).length}/3 ⭐` : open ? t().play : "🔒";
    return `<button class="day ${cls} ${isToday ? "today" : ""}" data-d="${d}" ${open ? "" : "disabled"}>${d}<small>${sub}</small></button>`;
  }).join("");
  h(`${tabs()}<div class="card"><h2>${t().days} · ${t().dec}</h2><div class="grid">${cells}</div>
     ${PREVIEW ? `<p class="muted">Preview mode: all days unlocked.</p>` : ""}</div>`);
  bindTabs();
  app.querySelectorAll(".day:not(.locked)").forEach((b) => (b.onclick = () => {
    const d = +b.dataset.d; results()[d] ? scoreScreen(d, results()[d]) : play(d);
  }));
}

function shuffleWord(word, seed) {
  const a = [...word.toUpperCase()];
  let s = seed;
  for (let tries = 0; tries < 10; tries++) {
    for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (a.join("") !== word.toUpperCase()) break;
  }
  return a;
}

function play(day) {
  const qs = CONTENT[profile.lang][day] || [];
  const got = [];
  const step = (i) => {
    const q = qs[i];
    const bar = qs.map((_, k) => `<span class="${k < i ? (got[k] ? "ok" : "bad") : k === i ? "cur" : ""}"></span>`).join("");
    let body = "";
    if (q.type === "choice") {
      body = `<div class="opts">${q.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join("")}</div>`;
    } else {
      const tiles = q.type === "scramble" ? `<p class="muted center">${t().unscramble}</p><div class="tiles">${shuffleWord(q.answer, day * 7 + i).map((c) => `<span>${esc(c)}</span>`).join("")}</div>` : "";
      body = `${tiles}<input id="ans" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${t().typeHere}"><button class="btn" id="sub">${t().submit}</button>`;
    }
    h(`<div class="card"><div class="progress">${bar}</div><p class="muted">${t().dec} ${day} · ${i + 1}/3</p>
       <p class="q">${esc(q.q)}</p>${body}${q.hint ? `<p class="hint">💡 ${t().hint}: ${esc(q.hint)}</p>` : ""}<div id="fb"></div></div>`);

    const after = (ok, answerText) => {
      got[i] = ok;
      const last = i === qs.length - 1;
      document.getElementById("fb").innerHTML = `<div class="feedback ${ok ? "ok" : "bad"}">${ok ? t().correct : `${t().wrong} <b>${esc(answerText)}</b>`}</div>
        <button class="btn" id="nx">${last ? t().finish : t().next}</button>`;
      if (last) { saveResult(day, got); pushScore(day, got.filter(Boolean).length); }
      const nx = document.getElementById("nx"); nx.focus();
      nx.onclick = () => (last ? scoreScreen(day, got) : step(i + 1));
    };

    if (q.type === "choice") {
      app.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
        app.querySelectorAll(".opt").forEach((x) => { x.disabled = true; if (+x.dataset.k === q.answer) x.classList.add("right"); });
        const ok = +b.dataset.k === q.answer; if (!ok) b.classList.add("wrong");
        after(ok, q.options[q.answer]);
      }));
    } else {
      const inp = document.getElementById("ans"), sub = document.getElementById("sub");
      inp.focus();
      const submit = () => {
        if (!inp.value.trim()) return;
        inp.disabled = sub.disabled = true; sub.style.display = "none";
        const accepted = q.type === "scramble" ? [q.answer] : q.answers;
        after(accepted.some((a) => norm(a) === norm(inp.value)), accepted[0]);
      };
      sub.onclick = submit; inp.onkeydown = (e) => { if (e.key === "Enter") submit(); };
    }
  };
  step(0);
}

function scoreScreen(day, got) {
  const n = got.filter(Boolean).length;
  const emoji = got.map((g) => (g ? "🟩" : "🟥")).join("");
  const shareText = `${t().title} · ${t().dec} ${day}\n${emoji} ${n}/3`;
  h(`<div class="card center"><h2>${t().scoreTitle}</h2><div class="big">${["☃️", "🎁", "🎄", "🌟"][n]}</div>
     <p class="q">${n} ${t().outOf}</p><p style="font-size:1.8rem;margin:0">${emoji}</p>
     <button class="btn" id="sh">${t().share}</button><button class="btn secondary" id="bk">${t().back}</button></div>`);
  document.getElementById("bk").onclick = () => { tab = "days"; home(); };
  document.getElementById("sh").onclick = async (e) => {
    try { if (navigator.share) await navigator.share({ text: shareText }); else { await navigator.clipboard.writeText(shareText); e.target.textContent = t().copied; } } catch {}
  };
}

async function board() {
  h(`${tabs()}<div class="card"><h2>🏆 ${t().board}</h2><p class="muted">…</p></div>`);
  bindTabs();
  let rows = null;
  try { rows = await fetchScores(profile.lang); } catch (e) { console.warn(e); }
  if (tab !== "board") return;
  if (!rows) {
    // fallback: this device only
    const r = results();
    const total = Object.values(r).reduce((s, a) => s + a.filter(Boolean).length, 0);
    h(`${tabs()}<div class="card"><h2>🏆 ${t().board}</h2><p class="muted">${t().noBoard}</p>
       <table><tr><th>${t().player}</th><th class="n">${t().total}</th></tr><tr class="me"><td>${esc(profile.name)}</td><td class="n">${total}</td></tr></table></div>`);
    return bindTabs();
  }
  const now = new Date(), todayN = now.getMonth() === 11 ? now.getDate() : -1;
  const by = {};
  rows.forEach((r) => { const k = norm(r.name); by[k] ??= { name: r.name, total: 0, today: "–" }; by[k].total += r.score; if (r.day === todayN) by[k].today = r.score; });
  const list = Object.values(by).sort((a, b) => b.total - a.total);
  const medal = (i) => ["🥇", "🥈", "🥉"][i] || `${i + 1}.`;
  const body = list.length
    ? `<table><tr><th>${t().player}</th><th class="n">${t().today}</th><th class="n">${t().total}</th></tr>${list.map((p, i) =>
        `<tr class="${norm(p.name) === norm(profile.name) ? "me" : ""}"><td>${medal(i)} ${esc(p.name)}</td><td class="n">${p.today}</td><td class="n">${p.total}</td></tr>`).join("")}</table>`
    : `<p class="muted">${t().empty}</p>`;
  h(`${tabs()}<div class="card"><h2>🏆 ${t().board} · ${profile.lang.toUpperCase()}</h2>${body}</div>`);
  bindTabs();
}

// ---------- snow ----------
const snow = document.getElementById("snow");
for (let i = 0; i < 24; i++) {
  const f = document.createElement("i"); f.textContent = "❄";
  f.style.left = Math.random() * 100 + "vw"; f.style.fontSize = 8 + Math.random() * 14 + "px";
  f.style.animationDuration = 8 + Math.random() * 12 + "s"; f.style.animationDelay = -Math.random() * 20 + "s";
  snow.appendChild(f);
}

// ---------- start ----------
await initDb();
renderHeader();
profile ? home() : setup();
