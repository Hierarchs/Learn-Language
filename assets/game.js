"use strict";
const app = document.getElementById("app"), $ = s => app.querySelector(s);
const WORDS = LESSONS.flatMap((l, n) => l.w.map(w => ({ ja: w[0], ro: w[1], en: w[2], alt: w[3], tip: w[4], lesson: n })));
const HOUR = 36e5, STEPS = [0, 4 * HOUR, 24 * HOUR, 72 * HOUR, 168 * HOUR, 384 * HOUR, 840 * HOUR, 2160 * HOUR];
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- save ----------
let S = { v: 1, intro: false, effects: true, xp: 0, learned: 0, words: {}, halls: {}, quests: {}, model: "", day: "", streak: 0 };
try { const t = Native.load(); if (t) S = Object.assign(S, JSON.parse(t)); } catch (e) { }
const persist = () => Native.save(JSON.stringify(S));
const level = () => Math.floor(Math.sqrt(S.xp / 60)) + 1;
const levelPct = () => { const l = level(), a = 60 * (l - 1) ** 2, b = 60 * l * l; return (S.xp - a) / (b - a) * 100; };
const RANKS = ["Stranger", "Listener", "Guest", "Echo-Bearer", "Glyph Reader", "Lantern Keeper", "Voice of the Village", "Hushbreaker"];
const rank = () => RANKS[Math.min(RANKS.length - 1, level() - 1)];
function gain(n, cue) {
  const b = level(); S.xp += n;
  const key = d => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(), now = new Date(), y = new Date(now); y.setDate(y.getDate() - 1);
  if (S.day !== key(now)) { S.streak = S.day === key(y) ? S.streak + 1 : 1; S.day = key(now); }
  persist();
  const leveled = level() > b;
  if (leveled || cue) effects.play(leveled ? "level" : cue);
  if (leveled) toast("Level " + level() + ". The village now calls you " + rank() + ".");
}
const learned = () => Object.keys(S.words).map(Number);
const due = () => learned().filter(i => S.words[i].due <= Date.now()).sort((a, b) => S.words[a].due - S.words[b].due);
const lit = n => n < S.learned && [0, 1, 2, 3, 4].every(i => (S.words[n * 5 + i] || {}).st >= 1);
const canLearn = n => n < LESSONS.length && (n < S.learned || (n === S.learned && (n === 0 || lit(n - 1))));

// ---------- matching ----------
const kana = s => String(s).normalize("NFKC").replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[\s、。，．,.!?！？・「」~〜ー]/g, "").toLowerCase();
const latin = s => String(s).toLowerCase().replace(/ā/g, "a").replace(/ī/g, "i").replace(/ū/g, "u").replace(/ē/g, "e").replace(/ō/g, "o").replace(/[^a-z]/g, "")
  .replace(/ou/g, "o").replace(/([aiueo])\1/g, "$1").replace(/shi/g, "si").replace(/chi/g, "ti").replace(/tsu/g, "tu").replace(/ji/g, "zi").replace(/fu/g, "hu").replace(/nn/g, "n");
function matches(input, w) {
  if (/[a-z]/i.test(input) && latin(input) === latin(w.ro)) return true;
  const got = kana(input);
  if (WORDS.some(o => o !== w && (kana(o.ja) === got || (o.alt[0] === got && !w.alt.includes(got))))) return false;
  return got && [w.ja, ...w.alt].map(kana).some(a => got === a || (a.length > 1 && got.includes(a) && got.length <= a.length + 2));
}
function closeness(a, b) {
  if (!a.length || !b.length) return 0;
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return 1 - p[b.length] / Math.max(a.length, b.length);
}
const knownKana = () => new Set(KANA_ROWS.flatMap((h, i) => S.halls[i] ? h.k.flatMap(k => [...k[0]]) : []));
function needsRomaji(ja) { const k = knownKana(); return [...kana(ja)].some(c => c !== "っ" && !k.has(c) && !(/[ゃゅょ]/.test(c) && k.has(String.fromCharCode(c.charCodeAt(0) + 1)))); }
const romaji = (ja, ro) => needsRomaji(ja) ? `<div class="dim">${esc(ro)}</div>` : `<button class="link dim small" data-reveal="${esc(ro)}">Show reading</button>`;

// ---------- phone ----------
let ear = null, chatWait = {}, chatId = 0, voiceWarned = false;
const speak = (t, r) => Native.speak(t, r || 0.85);
function listen(h) { if (ear) stopEar(); effects.stop(); ear = h; Native.listen(); }
function stopEar() { if (ear) { const e = ear; ear = null; Native.cancelListening(); e.end && e.end(); } }
window.onNative = (ev, d) => {
  if (ev === "hearing" && ear) ear.partial && ear.partial(d.text);
  else if (ev === "earOpen" && ear) ear.open && ear.open();
  else if (ev === "heard" && ear) { const e = ear; ear = null; e.end && e.end(); d.results.length ? e.done(d.results) : e.fail("I couldn't hear any words. Tap and try again."); }
  else if (ev === "heardError" && ear) { const e = ear; ear = null; e.end && e.end(); e.fail(d.message); }
  else if (ev === "noVoice" && !voiceWarned) { voiceWarned = true; toast("Your phone has no Japanese voice yet.", ["Install it", () => Native.installVoice()], 9000); }
  else if (ev === "chat" && chatWait[d.id]) { const f = chatWait[d.id]; delete chatWait[d.id]; f(d); }
  else if (ev === "signedIn") { signingIn = false; if (d.ok) { toast("Connected. Hana can hear you now."); S.model = ""; persist(); Native.models(); } else toast(d.message, null, 9000); if (screen === settings) settings(d.ok ? "" : d.message); }
  else if (ev === "models") {
    if (d.list) { models = d.list; if (!models.some(m => m.slug === S.model)) { S.model = pickModel(models); persist(); } }
    if (screen === settings) settings(d.message || "");
    modelWait.splice(0).forEach(f => f(d));
  }
};
let models = [], modelWait = [], signingIn = false;
// Hana needs quick, short replies, so prefer the lighter models when the account has them.
const pickModel = l => (l.find(m => /luna|mini|nano/i.test(m.slug)) || l.find(m => /terra/i.test(m.slug)) || l[0] || {}).slug || "";
const account = () => JSON.parse(Native.account());

let toastT;
function toast(msg, act, ms) {
  const t = document.getElementById("toast"); t.textContent = msg; t.style.display = "block";
  if (act) { const b = document.createElement("button"); b.className = "link"; b.textContent = act[0]; b.onclick = () => { t.style.display = "none"; act[1](); }; t.append(b); }
  clearTimeout(toastT); toastT = setTimeout(() => t.style.display = "none", ms || 3800);
}

// ---------- screens ----------
let screen = null, parent = null;
function show(fn, up, html) {
  stopEar(); screen = fn; parent = up;
  if (window.Native && Native.setCanGoBack) Native.setCanGoBack(!!up);
  app.innerHTML = html; window.scrollTo(0, 0);
}
window.goBack = () => { if (!parent) return false; parent(); return true; };
const header = (t, right) => `<div class="top"><button class="back" data-back aria-label="Back">‹</button><h2>${esc(t)}</h2>${right || ""}</div>`;
app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.matches(".place, .region, .waypoint, [data-back], #go, #set, #streak, #cta")) effects.play("step");
  if ("back" in b.dataset) goBack();
  if (b.dataset.say) speak(b.dataset.say, +b.dataset.rate || 0);
  if (b.dataset.reveal) { const d = document.createElement("div"); d.className = "dim"; d.textContent = b.dataset.reveal; b.replaceWith(d); }
});

function villageArt() {
  let h = "";
  const spots = [[18, 128], [62, 112], [104, 132], [148, 108], [192, 126], [236, 110], [278, 132], [82, 158], [170, 160], [250, 162]];
  spots.forEach(([x, y], i) => { const on = lit(i); h += `<path d="M${x - 5} ${y}l21-15 21 15z" fill="#0f1d38"/><rect x="${x}" y="${y}" width="32" height="20" fill="#14254a"/><rect x="${x + 10}" y="${y + 5}" width="12" height="10" rx="1" fill="${on ? "#ef8a4c" : "#22365d"}"/>${on ? `<circle cx="${x + 16}" cy="${y + 10}" r="19" fill="#ef8a4c" opacity=".16"/>` : ""}`; });
  const n = LESSONS.filter((_, i) => lit(i)).length;
  return `<svg viewBox="0 0 328 190" role="img" aria-label="The village at night. ${n} of 10 houses are lit." style="width:100%;border-radius:12px;display:block"><rect width="328" height="190" fill="#17294a"/><circle cx="270" cy="38" r="20" fill="#f4f1e8" opacity="${.25 + n * .075}"/><path d="M0 104Q60 50 118 92T230 72T328 96V190H0Z" fill="#1c3156"/><path d="M0 142Q90 116 170 138T328 134V190H0Z" fill="#1f3a5f"/>${h}</svg>`;
}

function updateLink(label) {
  return `<a class="updateLink" href="https://github.com/Hierarchs/Learn-Language#readme" aria-label="Update on GitHub">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>
    </svg>${label}</a>`;
}

function village() {
  const d = due().length, n = S.learned, nextOpen = canLearn(n), hall = KANA_ROWS.findIndex((_, i) => !S.halls[i]);
  let cta, go;
  if (d) { cta = `Fight the Hush: ${d} fading ${d === 1 ? "word" : "words"}`; go = battle; }
  else if (nextOpen && !(S.pace && S.pace[0] === new Date().toDateString() && S.pace[1] >= 2 && hall >= 0)) { cta = `Learn: ${LESSONS[n].t}`; go = () => lesson(n); }
  else if (hall >= 0) { cta = `Read the ruins: ${KANA_ROWS[hall].t}`; go = () => ruin(hall); }
  else { cta = "Talk with Hana"; go = talk; }
  const q = QUESTS.find(q => !S.quests[q.id] && S.learned >= q.after);
  show(village, null, `<div class="row" style="margin-bottom:12px"><div class="grow"><b>${esc(rank())}</b> <span class="dim">level ${level()}${S.streak > 1 ? ", " + S.streak + "-day streak" : ""}</span><div class="bar" style="margin-top:6px"><i style="width:${levelPct()}%"></i></div></div>${updateLink("Update")}<button class="link small" id="set">Settings</button></div>
  ${villageArt()}<button class="btn" id="cta" style="margin:16px 0 8px">${esc(cta)}</button><div>
  ${place("elder", "長", "Elder's house", n >= 10 ? "Every lesson learned" : nextOpen ? "New words are waiting" : "Win a battle with your new words first")}
  ${place("fight", "闇", "The Hush", d ? d + " fading now" : learned().length ? "All words are bright. Practice is open" : "Learn some words first", d, !learned().length)}
  ${place("ruins", "石", "Glyph ruins", Object.keys(S.halls).length + " of " + KANA_ROWS.length + " halls read")}
  ${place("hana", "花", "Hana", q ? "Quest: " + q.t : "Talk freely, by voice", !!q)}
  ${place("codex", "本", "Codex", learned().length + " of 50 words found")}</div>`);
  $("#cta").onclick = go; $("#elder").onclick = elder; $("#fight").onclick = battle; $("#ruins").onclick = ruins; $("#hana").onclick = talk; $("#codex").onclick = codex; $("#set").onclick = () => settings();
}
const place = (id, m, t, s, hot, off) => `<button class="place ${hot ? "hot" : ""}" id="${id}" ${off ? "disabled" : ""}><span class="mark" lang="ja" aria-hidden="true">${m}</span><span class="grow"><b>${t}</b><span class="dim small">${esc(s)}</span></span></button>`;

function intro() {
  show(intro, null, `<div class="grow"></div><div class="center"><div class="glyph" lang="ja" style="font-size:62px">言の葉</div><p class="dim">Kotonoha: the forgotten tongue</p></div>
  <p>A people once kept the world awake by naming it. Then the Hush came, and took their words one by one.</p><p>You have woken in their last village. Ten houses, all dark. Learn a word, and it is theirs again. Forget it, and the Hush takes it back.</p><p class="dim small">Every word here is real, everyday Japanese.</p><div class="grow"></div><button class="btn" id="go">Wake up</button>`);
  $("#go").onclick = () => { S.intro = true; persist(); lesson(0); };
}

function elder() {
  show(elder, village, header("Elder's house") + `<div>${LESSONS.map((l, i) => place("l" + i, i + 1, esc(l.t), i < S.learned ? (lit(i) ? "House lit" : "Learned. Recall all five in battle to light it") : canLearn(i) ? l.w.map(w => w[2].split(" / ")[0]).join(", ") : "Light the house before this one", i === S.learned && canLearn(i), !canLearn(i))).join("")}</div>`);
  LESSONS.forEach((_, i) => $("#l" + i).onclick = () => lesson(i));
}

// ---------- speaking control used by lessons and phrases ----------
function micButton(btn, note, onHeard) {
  btn.onclick = () => {
    if (btn.classList.contains("on")) { Native.stopListening(); return; }
    btn.classList.add("on"); note.textContent = "Getting ready…";
    listen({ open: () => note.textContent = "Listening. Speak now.", partial: t => note.textContent = t, end: () => btn.classList.remove("on"), fail: m => note.textContent = m, done: r => onHeard(r) });
  };
}

function lesson(n) {
  const L = LESSONS[n]; let i = -1;
  const up = n < S.learned ? elder : village;
  const story = () => {
    show(lesson, up, header(L.t) + `<div class="grow"></div><p style="font-size:20px">${esc(L.story)}</p><div class="grow"></div><button class="btn" id="n">Listen to her</button>`);
    $("#n").onclick = next;
  };
  const next = () => {
    if (++i >= 5) return quiz(shuffle([0, 1, 2, 3, 4]));
    const w = WORDS[n * 5 + i];
    show(lesson, up, header(L.t, `<span class="dim">${i + 1} of 5</span>`) + `<div class="cloth center"><div class="glyph" lang="ja">${w.ja}</div>${romaji(w.ja, w.ro)}<p style="font-size:21px"><b>${esc(w.en)}</b></p><button class="link" data-say="${w.ja}">Hear it</button><button class="link" data-say="${w.ja}" data-rate="0.5">Slowly</button></div>
    <p>${esc(w.tip)}</p><div class="grow"></div><button class="mic" id="mic" aria-label="Say it aloud">${MIC}</button><p class="center dim" id="note" aria-live="polite">Say it aloud</p><button class="btn alt" id="n">Next word</button>`);
    speak(w.ja);
    $("#n").onclick = next;
    micButton($("#mic"), $("#note"), r => {
      const ok = r.some(x => matches(x, w));
      effects.play(ok ? "correct" : "retry");
      if (ok) { $("#note").textContent = "She nods. She understood you."; $("#n").className = "btn"; }
      else $("#note").textContent = `She heard "${r[0]}". Listen again and retry, or move on.`;
    });
  };
  const quiz = q => {
    if (!q.length) return phrase();
    const w = WORDS[n * 5 + q[0]], o = shuffle([0, 1, 2, 3, 4]);
    show(lesson, up, header("What did she say?", `<span class="dim">${q.length} left</span>`) + `<div class="grow"></div><button class="cloth center" data-say="${w.ja}" style="width:100%"><span style="font-size:22px"><b>Tap to hear it again</b></span></button><div class="grow"></div><div class="opts">${o.map(k => `<button class="opt" data-k="${k}">${esc(L.w[k][2])}</button>`).join("")}</div>`);
    speak(w.ja);
    app.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      if (b.disabled) return; const ok = +b.dataset.k === q[0];
      app.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (+x.dataset.k === q[0]) x.classList.add("ok"); });
      effects.play(ok ? "correct" : "retry");
      if (!ok) b.classList.add("no");
      const rest = q.slice(1); if (!ok) rest.push(q[0]);
      setTimeout(() => { if (screen === lesson && b.isConnected) quiz(rest); }, ok ? 700 : 1700);
    });
  };
  const phrase = () => {
    const [ja, ro, en, alt, note] = L.p; let tries = 0;
    show(lesson, up, header("Speak the spell") + `<div class="cloth center"><div class="glyph" lang="ja" style="font-size:31px">${ja}</div>${romaji(ja, ro)}<p><b>${esc(en)}</b></p><button class="link" data-say="${ja}">Hear it</button><button class="link" data-say="${ja}" data-rate="0.5">Slowly</button></div><p>${esc(note)}</p>
    <div class="grow"></div><button class="mic" id="mic" aria-label="Repeat the phrase">${MIC}</button><p class="center dim" id="note" aria-live="polite">Listen, then repeat right behind her</p><button class="btn alt" id="n">Skip speaking</button>`);
    speak(ja);
    const finish = xp => {
      const first = n >= S.learned;
      if (first) { const t = new Date().toDateString(); S.pace = [t, (S.pace && S.pace[0] === t ? S.pace[1] : 0) + 1]; S.learned = n + 1; for (let k = 0; k < 5; k++) S.words[n * 5 + k] = { st: 0, due: Date.now() }; }
      gain((first ? 25 : 5) + xp, "win");
      show(lesson, village, `<div class="grow"></div><div class="center"><div class="glyph" lang="ja" style="font-size:32px">${ja}</div><h1 style="margin:16px 0">${first ? "Five words returned" : "Lesson repeated"}</h1><p>${first ? "They are faint, and the Hush has noticed. Pull them from memory now, while it's hard. That is what makes them stay." : "Your words are a little steadier."}</p></div><div class="grow"></div><div class="stack">${first ? '<button class="btn" id="f">Defend them</button>' : ""}<button class="btn alt" id="v">Back to the village</button></div>`);
      if (first) $("#f").onclick = battle; $("#v").onclick = village;
    };
    $("#n").onclick = () => finish(0);
    micButton($("#mic"), $("#note"), r => {
      tries++;
      const best = Math.max(...r.map(x => Math.max(...[ja, ...alt].map(a => closeness(kana(x), kana(a))))));
      effects.play(best >= .7 ? "correct" : "retry");
      if (best >= .7) { $("#note").textContent = "The air shivers. The spell holds."; $("#n").className = "btn"; $("#n").textContent = "Finish"; $("#n").onclick = () => finish(15); }
      else { $("#note").textContent = `She heard "${r[0]}". Try it slowly.`; if (tries > 1) $("#n").textContent = "Finish without the bonus"; }
    });
  };
  story();
}

// ---------- battle ----------
function hushArt(hp, max) {
  const k = .55 + .45 * hp / max;
  return `<svg class="hush" id="hush" viewBox="0 0 200 150" role="img" aria-label="The Hush"><g transform="translate(100 78) scale(${k})"><path d="M-70 60C-92 10-60-58 0-62S92 8 70 60C54 46 46 70 28 58S6 74-10 58-34 74-46 58-60 66-70 60Z" fill="#0c162c" stroke="#f4f1e8" stroke-width="2" stroke-dasharray="6 5"/><ellipse cx="-22" cy="-8" rx="9" ry="13" fill="#f4f1e8"/><ellipse cx="24" cy="-8" rx="9" ry="13" fill="#f4f1e8"/><path d="M-16 26h34" stroke="#f4f1e8" stroke-width="3" stroke-dasharray="5 5"/></g></svg>`;
}
function battle() {
  const real = due().length > 0;
  let queue = real ? due().slice(0, 8) : shuffle(learned()).sort((a, b) => S.words[a].st - S.words[b].st).slice(0, 6);
  if (!queue.length) return village();
  queue = shuffle(queue).map(i => ({ i, again: false }));
  const max = queue.length; let hp = max, hearts = 3, xp = 0, missed = new Set();
  const head = () => header(real ? "The Hush" : "Practice", `<span class="hearts" aria-label="${hearts} hearts left">${"♥".repeat(hearts)}<span style="opacity:.25">${"♥".repeat(3 - hearts)}</span></span>`) + hushArt(hp, max);
  const turn = () => {
    if (!hearts || !queue.length) return end();
    const c = queue[0], w = WORDS[c.i];
    if (S.words[c.i].st >= 2 && !c.again && Math.random() < .3 && learned().length >= 4) return hear(c, w);
    let tries = 0, hinted = false;
    show(battle, village, head() + `<div class="center"><p class="dim" style="margin:0">Say this in Japanese</p><h1>${esc(w.en)}</h1><p id="note" class="dim" aria-live="polite" style="min-height:50px"></p></div><div class="grow"></div>
    <button class="mic" id="mic" aria-label="Speak your answer">${MIC}</button><form class="row" id="f" style="margin-top:16px"><input id="t" placeholder="Or type it, like mizu" aria-label="Type your answer" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="link">Strike</button></form>
    <div class="row" style="justify-content:space-between;margin-top:6px"><button class="link dim" id="hint">Hint</button><button class="link dim" id="over" hidden>I said it right</button><button class="link dim" id="give">I forgot</button></div>`);
    const note = $("#note");
    const judge = (list, spoken) => {
      if (list.some(x => matches(x, w))) return win(c, w, hinted ? 5 : 10);
      tries++;
      if (tries >= (spoken ? 3 : 2)) return lose(c, w, list[0]);
      effects.play("retry");
      note.textContent = `The Hush swallows "${list[0]}". Try again.`; if (spoken) $("#over").hidden = false;
    };
    micButton($("#mic"), note, r => judge(r, true));
    $("#f").onsubmit = e => { e.preventDefault(); const v = $("#t").value.trim(); if (v) { $("#t").value = ""; judge([v], false); } };
    $("#hint").onclick = () => { hinted = true; note.textContent = `It starts with ${w.ja[0]} (${w.ro.slice(0, 2)}…), ${[...w.ja].length} glyphs long.`; };
    $("#over").onclick = () => win(c, w, 5); $("#give").onclick = () => lose(c, w);
  };
  const hear = (c, w) => {
    const o = shuffle([c.i, ...shuffle(learned().filter(i => i !== c.i)).slice(0, 3)]);
    show(battle, village, head() + `<div class="center"><p class="dim" style="margin:0">A voice in the dark. What does it mean?</p><button class="link" data-say="${w.ja}">Hear it again</button></div><div class="grow"></div><div class="opts">${o.map(i => `<button class="opt" data-i="${i}">${esc(WORDS[i].en)}</button>`).join("")}</div>`);
    speak(w.ja);
    app.querySelectorAll(".opt").forEach(b => b.onclick = () => +b.dataset.i === c.i ? win(c, w, 8) : lose(c, w));
  };
  const reveal = (w, title, text, hit) => {
    show(battle, village, head() + `<div class="cloth center"><p style="margin-top:0"><b>${title}</b></p><div class="glyph" lang="ja">${w.ja}</div>${romaji(w.ja, w.ro)}<p>${esc(w.en)}</p><button class="link" data-say="${w.ja}">Hear it</button></div><p class="center">${esc(text)}</p><div class="grow"></div><button class="btn" id="n">Continue</button>`);
    effects.play(hit ? "hit" : "hurt");
    if (hit) $("#hush").classList.add("hit"); speak(w.ja); $("#n").onclick = turn;
  };
  const win = (c, w, x) => {
    queue.shift(); hp--; xp += x; let text = "Say it once more out loud.";
    if (real && !c.again) { const r = S.words[c.i]; r.st = Math.min(STEPS.length - 1, r.st + 1); r.due = Date.now() + STEPS[r.st]; text = "It will stay bright for " + span(STEPS[r.st]) + "."; }
    persist(); reveal(w, "Restored", text, true);
  };
  const lose = (c, w, said) => {
    queue.shift(); hearts--; missed.add(c.i);
    if (real && !c.again) { const r = S.words[c.i]; r.st = Math.max(0, r.st - 2); r.due = Date.now(); }
    persist(); queue.push({ i: c.i, again: true });
    reveal(w, "The Hush bites", (said ? `It heard "${said}". ` : "") + "Say it aloud. You'll meet it again soon.");
  };
  const end = () => {
    const won = hearts > 0, houses = LESSONS.filter((_, i) => lit(i)).length;
    gain(xp + (won && real ? 20 : 0), won ? "win" : "retreat");
    show(battle, village, `<div class="grow"></div>${won ? villageArt() : hushArt(1, 1)}<h1 class="center" style="margin:18px 0 8px">${won ? (real ? "The Hush retreats" : "Good practice") : "You are driven back"}</h1><p class="center">${won ? `+${xp + (real ? 20 : 0)} XP. ${houses} of 10 houses lit.` : "The words you restored stay restored. Catch your breath and go again."}</p>${missed.size ? `<p class="center dim">Still slippery: ${[...missed].map(i => `<span lang="ja">${WORDS[i].ja}</span> (${esc(WORDS[i].en)})`).join(", ")}</p>` : ""}<div class="grow"></div><div class="stack">${due().length ? '<button class="btn" id="a">Fight on</button>' : ""}<button class="btn ${due().length ? "alt" : ""}" id="v">Back to the village</button></div>`);
    if ($("#a")) $("#a").onclick = battle; $("#v").onclick = village;
  };
  turn();
}
const span = ms => { const h = Math.round(ms / HOUR); return h < 24 ? h + " hours" : h < 48 ? "a day" : Math.round(h / 24) + " days"; };

// ---------- ruins ----------
function ruins() {
  const open = i => i === 0 || S.halls[i - 1] || S.halls[i];
  show(ruins, village, header("Glyph ruins") + `<p class="dim">Hiragana, the sound glyphs. Once you can read a hall, its letters lose their English spelling everywhere in the game.</p><div>${KANA_ROWS.map((h, i) => place("h" + i, h.k[0][0], h.t, S.halls[i] ? "Read" : open(i) ? h.k.map(k => k[1]).join(", ") : "Sealed", open(i) && !S.halls[i], !open(i))).join("")}</div>`);
  KANA_ROWS.forEach((_, i) => $("#h" + i).onclick = () => ruin(i));
}
function ruin(n) {
  const H = KANA_ROWS[n];
  show(ruin, ruins, header(H.t) + `<p>Tap each glyph and say its sound aloud. Trace it with a finger. When they feel familiar, take the trial.</p><div class="grid ${H.k[0][0].length > 1 ? "three" : ""}">${H.k.map(k => `<button data-say="${k[0]}" lang="ja">${k[0]}<small>${k[1]}</small></button>`).join("")}</div><div class="grow" style="min-height:20px"></div><button class="btn" id="n">Begin the trial</button>`);
  $("#n").onclick = () => trial(shuffle([...H.k, ...H.k]).slice(0, Math.max(10, H.k.length)), 0, 0);
  const pool = [...H.k, ...KANA_ROWS.slice(0, n).flatMap(h => h.k), ...KANA_ROWS[n ? 0 : 1].k];
  function trial(q, at, right) {
    if (at >= q.length) {
      const pass = right / q.length >= .8, first = pass && !S.halls[n];
      if (pass) { S.halls[n] = 1; gain(first ? 30 : 5, "win"); }
      else effects.play("retreat");
      show(ruin, ruins, `<div class="grow"></div><div class="center"><div class="glyph huge" lang="ja">${H.k[0][0]}</div><h1>${pass ? "The hall is read" : "The stone stays silent"}</h1><p>${right} of ${q.length} correct. ${pass ? "The next door grinds open." : "You need 8 in 10. Study the glyphs once more."}</p></div><div class="grow"></div><button class="btn" id="n">${pass ? "Continue" : "Study again"}</button>`);
      $("#n").onclick = pass ? ruins : () => ruin(n); return;
    }
    const k = q[at], bySound = at % 2 === 1, used = new Set([k[1]]);
    const opts = shuffle([k, ...shuffle(pool).filter(x => !used.has(x[1]) && used.add(x[1])).slice(0, 3)]);
    show(ruin, ruins, header(bySound ? "Find the glyph" : "Read the glyph", `<span class="dim">${at + 1} of ${q.length}</span>`) + `<div class="grow"></div><div class="center">${bySound ? `<button class="cloth" data-say="${k[0]}" style="width:100%"><span style="font-size:40px;font-weight:700">${k[1]}</span><br><span class="dim">Tap to hear it</span></button>` : `<div class="cloth"><div class="glyph huge" lang="ja">${k[0]}</div></div>`}</div><div class="grow"></div><div class="opts two">${opts.map(o => `<button class="opt" data-r="${o[1]}" ${bySound ? 'lang="ja" style="font-size:36px"' : 'style="font-size:22px"'}>${bySound ? o[0] : o[1]}</button>`).join("")}</div>`);
    if (bySound) speak(k[0]);
    app.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const ok = b.dataset.r === k[1];
      effects.play(ok ? "correct" : "retry");
      if (!ok) b.classList.add("no");
      if (!bySound) speak(k[0]);
      app.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (x.dataset.r === k[1]) x.classList.add("ok"); });
      setTimeout(() => { if (screen === ruin && b.isConnected) trial(q, at + 1, right + ok); }, ok ? 650 : 1700);
    });
  }
}

// ---------- codex ----------
function codex() {
  const l = learned().sort((a, b) => a - b), now = Date.now();
  show(codex, village, header("Codex") + (l.length ? l.map(i => { const w = WORDS[i], r = S.words[i], p = Math.max(4, Math.min(100, r.st ? (r.due - now) / STEPS[r.st] * 100 : 0));
    return `<button class="place" data-say="${w.ja}"><span class="grow"><b lang="ja" style="font-size:21px">${w.ja}</b><span class="dim small">${esc(w.ro)}: ${esc(w.en)}</span></span><span style="width:84px"><span class="dim small">${p > 4 ? "bright" : "fading"}</span><span class="bar" style="display:block"><i style="width:${p}%"></i></span></span></button>`; }).join("") : '<p class="dim">Empty for now. The Elder teaches the first words.</p>'));
}

// ---------- Hana ----------
function talk() {
  const on = account().connected;
  show(talk, village, header("Hana") + `<p>She lives at the edge of the village. She speaks only the old tongue, slowly, and never minds a mistake.</p>${on ? "" : `<div class="cloth"><b>Hana can't hear you yet</b><p>Connect your ChatGPT account to talk with her. It uses the plan you already have.</p><button class="btn" id="c">Connect ChatGPT</button></div>`}
  <div style="margin-top:8px">${QUESTS.map(q => { const o = S.learned >= q.after; return place("q" + q.id, S.quests[q.id] ? "✓" : "?", q.t, o ? q.goal : `Opens after "${LESSONS[q.after - 1].t}"`, o && !S.quests[q.id], !o || !on); }).join("")}${place("free", "話", "Just talk", "Say anything you like", false, !on || !S.learned)}</div>`);
  if (!on) $("#c").onclick = () => settings();
  QUESTS.forEach(q => $("#q" + q.id).onclick = () => chat(q)); $("#free").onclick = () => chat(null);
}

function hanaRules(q) {
  const known = learned().map(i => WORDS[i].ja + " (" + WORDS[i].en + ")").join(", ");
  const phrases = LESSONS.slice(0, S.learned).map(l => l.p[0]).join(" / ");
  return `You are Hana (はな), a warm, curious villager in a gentle fantasy game that teaches real, modern, polite Japanese to an adult beginner. Stay in character. The villagers' "old tongue" is ordinary Japanese; never invent words.
SCENE: ${q ? q.scene : "A relaxed chat outside Hana's house about anything the learner brings up."}
${q ? "LEARNER'S GOAL: " + q.goal : ""}
WORDS THE LEARNER KNOWS: ${known}. PHRASES: ${phrases}.
RULES
- Reply with one or two very short sentences in です/ます style, mostly from known words. Use at most two new words per reply, only if context makes them guessable. Usually end with an easy question.
- Write "ja" in hiragana (katakana for loanwords), no kanji, with spaces between phrases.
- The learner's text comes from speech recognition or typing. It may be kanji, kana, romaji, or slightly misheard. Assume the most sensible meaning.
- If they make a mistake, first respond naturally to what they meant, repeating the correct form in your own reply. Also fill "fix" for one important mistake only. Do not fix spelling, script choice, spacing or missing punctuation.
- If they write English or are stuck, stay kind: answer in simple Japanese and put the Japanese they need in "fix".
- "suggest" is one short thing the learner could say next, using known words.
- "quest_done" is true only when the learner has achieved every part of the goal themselves in Japanese during this conversation.
OUTPUT only one JSON object, no code fence:
{"ja":"...","romaji":"...","en":"English meaning","fix":null or {"ja":"better Japanese","romaji":"...","why":"one short plain-English sentence"},"suggest":{"ja":"...","romaji":"...","en":"..."},"quest_done":false}`;
}
function parseReply(t) {
  try { const o = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); if (o && o.ja) return o; } catch (e) { }
  return t.trim() ? { ja: t.trim(), romaji: "", en: "", fix: null } : null;
}
function chat(q) {
  const hist = [{ role: "user", content: "(The learner walks up to you. Greet them and begin the scene.)" }];
  let busy = false, last = null, turns = 0, done = false;
  show(chat, talk, header(q ? q.t : "Just talk") + (q ? `<p class="dim" style="margin-top:0">${esc(q.goal)}</p>` : "") + `<div id="log" aria-live="polite"></div><div class="dock"><div class="row" style="justify-content:space-between"><span class="dim small" id="note">Tap the microphone and speak</span><button class="link small" id="help" hidden>What could I say?</button></div><form class="row" id="f"><input id="t" placeholder="Speak, or type here" aria-label="Your reply" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="link" id="send" hidden>Send</button><button type="button" class="mic sm" id="mic" aria-label="Speak">${MIC}</button></form></div>`);
  const log = $("#log"), note = $("#note");
  const add = (cls, html) => { const d = document.createElement("div"); d.className = "say " + cls; d.innerHTML = html; log.append(d); window.scrollTo(0, document.body.scrollHeight); return d; };
  const ask = () => {
    busy = true; const w = add("dim", "Hana is thinking…");
    const run = () => { const id = ++chatId; chatWait[id] = got; Native.chat(id, S.model, hanaRules(q), JSON.stringify(hist.length > 17 ? [hist[0], ...hist.slice(-16)] : hist)); };
    const got = d => {
      if (!log.isConnected) return; w.remove(); busy = false;
      const r = d.text != null ? parseReply(d.text) : null;
      if (!r) {
        const e = add("note", esc(d.message || "Hana's words were lost in the wind.") + "<br>");
        const b = document.createElement("button"); b.className = "link"; b.style.paddingLeft = 0; b.textContent = d.connected === false ? "Connect ChatGPT" : "Try again"; b.onclick = () => { if (d.connected === false) return settings(); e.remove(); ask(); }; e.append(b); return;
      }
      hist.push({ role: "assistant", content: JSON.stringify({ ja: r.ja, en: r.en }) });
      if (r.fix && r.fix.ja) add("note", `Try: <b lang="ja">${esc(r.fix.ja)}</b> <span class="dim">${esc(r.fix.romaji)}</span><br>${esc(r.fix.why)}`);
      add("her", `<div class="ja" lang="ja">${esc(r.ja)}</div>${r.romaji ? romaji(r.ja, r.romaji) : ""}<button class="link" style="padding-left:0" data-say="${esc(r.ja)}">Hear it</button><button class="link" data-say="${esc(r.ja)}" data-rate="0.5">Slowly</button>${r.en ? `<button class="link" data-reveal="${esc(r.en)}">Meaning</button>` : ""}`);
      speak(r.ja); last = r.suggest; $("#help").hidden = !(last && last.ja);
      if (q && r.quest_done === true && turns && !done) {
        done = true; const first = !S.quests[q.id]; S.quests[q.id] = 1; gain(first ? 60 : 10, "win");
        add("note", `<b>Quest complete.</b> +${first ? 60 : 10} XP. Keep talking, or head back when you like.`);
      }
    };
    if (S.model) run(); else { modelWait.push(d => S.model ? run() : got({ message: d.message || "ChatGPT offered no models for this account." })); Native.models(); }
  };
  const send = t => { t = t.trim(); if (!t || busy) return; turns++; if (turns <= 20) gain(3); add("me", esc(t)); hist.push({ role: "user", content: t }); note.textContent = "Tap the microphone and speak"; ask(); };
  micButton($("#mic"), note, r => busy ? note.textContent = "Wait for Hana to finish." : send(r[0]));
  $("#t").oninput = e => { $("#send").hidden = !e.target.value; $("#mic").hidden = !!e.target.value; $("#mic").style.display = e.target.value ? "none" : ""; };
  $("#f").onsubmit = e => { e.preventDefault(); if (busy) return; const v = $("#t").value; $("#t").value = ""; $("#t").oninput({ target: $("#t") }); send(v); };
  $("#help").onclick = () => { if (last) { add("note", `You could say: <b lang="ja">${esc(last.ja)}</b> <span class="dim">${esc(last.romaji)}</span><br>${esc(last.en)}`); speak(last.ja); $("#help").hidden = true; } };
  ask();
}

// ---------- settings ----------
function settings(msg) {
  const a = account(), version = Native.appVersion ? Native.appVersion() : "";
  const updates = `<div class="updateRow">
    <div><b>${version ? "Version " + esc(version) : "App updates"}</b></div>
    ${updateLink("Update on GitHub")}</div>`;
  const soundSwitch = `<button type="button" class="prefLine" id="effects" aria-pressed="${S.effects}">
    <b>Sound effects</b><i aria-hidden="true"></i></button>`;
  show(settings, village, header("Settings") + `<div class="stack">${soundSwitch}${updates}<div class="cloth"><b>ChatGPT</b>${a.connected ? `<p>Connected${a.email ? " as " + esc(a.email) : ""}. Talking with Hana uses your plan's allowance.</p>` : `<ol style="padding-left:22px"><li>Tap Connect. Your browser opens.</li><li>Sign in to ChatGPT.</li><li>Allow <b>Use your ChatGPT plan</b>.</li><li>Tap <b>Return to the village</b>.</li></ol><button class="btn" id="c">Connect ChatGPT</button>`}${msg ? `<p style="color:#a5301c;-webkit-user-select:text;user-select:text">${esc(msg)}</p>` : ""}</div>
  ${a.connected ? `<label>Hana's mind<select id="m">${models.length ? models.map(m => `<option value="${esc(m.slug)}" ${m.slug === S.model ? "selected" : ""}>${esc(m.name)}</option>`).join("") : `<option>${esc(S.model || "Loading…")}</option>`}</select></label><p class="dim small" style="margin:0">Lighter models reply faster and use less of your plan.</p><button class="btn alt" id="o">Disconnect</button>` : ""}
  <button class="btn alt" id="v">Test the Japanese voice</button><button class="btn alt" id="i">Install a Japanese voice</button></div>`);
  $("#effects").onclick = () => {
    S.effects = !S.effects;
    $("#effects").setAttribute("aria-pressed", String(S.effects));
    persist();
    if (S.effects) effects.play("correct");
    else effects.stop();
  };
  const connect = $("#c");
  if (connect) {
    if (signingIn) connect.textContent = "Cancel sign-in";
    connect.onclick = () => {
      if (signingIn) {
        connect.disabled = true;
        connect.textContent = "Finishing sign-in…";
        Native.cancelSignIn();
        return;
      }
      signingIn = true;
      connect.textContent = "Cancel sign-in";
      Native.signIn();
    };
  }
  if ($("#o")) $("#o").onclick = () => { Native.signOut(); settings(); };
  if ($("#m") && models.length) $("#m").onchange = e => { S.model = e.target.value; persist(); };
  if (a.connected && !models.length && !msg) Native.models();
  $("#v").onclick = () => { voiceWarned = false; speak("こんにちは。ことのはへ ようこそ。"); }; $("#i").onclick = () => Native.installVoice();
}

S.intro ? village() : intro();
