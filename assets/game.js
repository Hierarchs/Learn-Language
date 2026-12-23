"use strict";
const app = document.getElementById("app"), $ = s => app.querySelector(s);
const WORDS = LESSONS.flatMap((l, n) => l.w.map(w => ({ ja: w[0], ro: w[1], en: w[2], alt: w[3], tip: w[4], lesson: n })));
// See market-data.js for why these sit at negative positions.
MARKET_WORDS.forEach((w, i) => WORDS[marketWord(i)] = { ja: w[0], ro: w[1], en: w[2], alt: w[3], tip: w[4], price: w[5], lesson: -1 });
const HOUR = 36e5, STEPS = [0, 4 * HOUR, 24 * HOUR, 72 * HOUR, 168 * HOUR, 384 * HOUR, 840 * HOUR, 2160 * HOUR];
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// English text with Japanese inside it. Keep each Japanese word on one line.
const mixed = s => esc(s).replace(/[ぁ-ヿ一-龯]+/g, m => `<span lang="ja" class="whole">${m}</span>`);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- save ----------
let S = { v: 1, scenes: {}, intro: false, effects: true, xp: 0, learned: 0, words: {}, halls: {}, quests: {}, model: "", day: "", streak: 0, quiet: false, still: false };
try { const t = Native.load(); if (t) S = Object.assign(S, JSON.parse(t)); } catch (e) { }
initPractice();
const persist = () => Native.save(JSON.stringify(S));
const level = () => Math.floor(Math.sqrt(S.xp / 60)) + 1;
const levelPct = () => { const l = level(), a = 60 * (l - 1) ** 2, b = 60 * l * l; return (S.xp - a) / (b - a) * 100; };
const RANKS = ["Stranger", "Listener", "Guest", "Echo-Bearer", "Glyph Reader", "Lantern Keeper", "Voice of the Village", "Hushbreaker"];
const rank = () => RANKS[Math.min(RANKS.length - 1, level() - 1)];
let levelNotice = "";
function gain(n, cue) {
  const b = level(); S.xp += n;
  if (n > 0) markPractice();
  persist();
  const leveled = level() > b;
  if (leveled || cue) effects.play(leveled ? "level" : cue);
  if (leveled) {
    const message = "Level " + level() + " · " + rank();
    leaves();
    if (screen === chat) $("#log").insertAdjacentHTML("beforeend", `<div class="say note reward">${message}</div>`);
    else levelNotice = message;
  }
}
const learned = () => Object.keys(S.words).map(Number);
const due = () => learned().filter(i => S.words[i].due <= Date.now()).sort((a, b) => S.words[a].due - S.words[b].due);
const lit = n => n < S.learned && [0, 1, 2, 3, 4].every(i => (S.words[n * 5 + i] || {}).restored || (S.words[n * 5 + i] || {}).st >= 1);
const canLearn = n => n < LESSONS.length && (n < S.learned || (n === S.learned && (n === 0 || lit(n - 1))));

// ---------- matching ----------
const kana = s => String(s).normalize("NFKC").replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[\s、。，．,.!?！？・「」~〜]/g, "").toLowerCase();
// Several romaji spellings are all correct: "kore wo" and "kore o", "watashi ha" and
// "watashi wa", "densha" and "densya", "sanban" and "samban". Reduce them to one.
const latin = s => String(s).toLowerCase().replace(/ā/g, "a").replace(/ī/g, "i").replace(/ū/g, "u").replace(/ē/g, "e").replace(/ō/g, "o")
  .replace(/\bha\b/g, "wa").replace(/\bhe\b/g, "e").replace(/konnichiha/g, "konnichiwa").replace(/wo/g, "o").replace(/[^a-z]/g, "")
  .replace(/ou/g, "o").replace(/([aiueo])\1/g, "$1").replace(/sh([auo])/g, "sy$1").replace(/(?:ch|cy)([auo])/g, "ty$1").replace(/jy?([auo])/g, "zy$1")
  .replace(/shi/g, "si").replace(/chi/g, "ti").replace(/tsu/g, "tu").replace(/ji/g, "zi").replace(/fu/g, "hu").replace(/m(?=[bp])/g, "n").replace(/n+/g, "n");
function matches(input, w) {
  if (/^[a-zāīūēō\s.,!?\x27-]+$/i.test(input)) return replyMatches(input, w);
  const got = kana(input);
  if (WORDS.some(o => o !== w && (kana(o.ja) === got || (o.alt[0] === got && !w.alt.includes(got))))) return false;
  return !!got && [w.ja, ...w.alt, ...(speechOnly[w.ja] || [])].map(kana).some(a => got === a);
}
function closeness(a, b) {
  if (!a.length || !b.length) return 0;
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return 1 - p[b.length] / Math.max(a.length, b.length);
}
const knownKana = () => new Set(KANA_ROWS.flatMap((h, i) => S.halls[i] ? h.k.flatMap(k => [...k[0]]) : []));
// The ruins teach hiragana only, so katakana always keeps its reading.
function needsRomaji(ja) { if (/[ァ-ヺ]/.test(ja)) return true; const k = knownKana(); return [...kana(ja)].some(c => c !== "っ" && !k.has(c) && !(/[ゃゅょ]/.test(c) && k.has(String.fromCharCode(c.charCodeAt(0) + 1)))); }
const romaji = (ja, ro) => needsRomaji(ja) ? `<div class="dim">${esc(ro)}</div>` : `<button class="link dim small" data-reveal="${esc(ro)}">Show reading</button>`;

// ---------- phone ----------
let ear = null, chatWait = {}, chatId = 0, voiceWarned = false;
// Quiet mode is about your voice, not hers. It never opens the mic, but you still hear everything.
const speak = (t, r) => Native.speak(t, r || 0.85);
function listen(h) { if (S.quiet) return; if (ear) stopEar(); effects.stop(); ear = h; Native.listen(); }
function stopEar() { if (ear) { const e = ear; ear = null; Native.cancelListening(); e.end && e.end(); } }
window.onNative = (ev, d) => {
  if (ev === "hearing" && ear) ear.partial && ear.partial(d.text);
  else if (ev === "earOpen" && ear) ear.open && ear.open();
  else if (ev === "earClosed" && ear) ear.closed && ear.closed();
  else if (ev === "heard" && ear) { const e = ear; ear = null; e.end && e.end(); d.results.length ? e.done(d.results) : e.fail("I couldn't hear any words. Tap and try again."); }
  else if (ev === "heardError" && ear) { const e = ear; ear = null; e.end && e.end(); e.fail(d.message); }
  else if (ev === "noVoice") {
    // Without a voice, every listening question shows its words so that it can still be answered.
    document.documentElement.classList.add("novoice");
    if (!voiceWarned) { voiceWarned = true; toast("Your phone has no Japanese voice yet. Words will show instead.", ["Install voice", () => Native.installVoice()], 6500); }
  }
  else if (ev === "voiceReady") { document.documentElement.classList.remove("novoice"); voiceWarned = false; toast("The Japanese voice is ready."); }
  else if (ev === "chat" && chatWait[d.id]) { const f = chatWait[d.id]; delete chatWait[d.id]; f(d); }
  else if (ev === "signedIn") { signingIn = false; if (d.ok) { toast("Connected. Hana is ready to chat."); S.model = ""; persist(); Native.models(); } else toast(d.message, null, 9000); if (screen === settings) settings(d.ok ? "" : d.message); }
  else if (ev === "exported") toast(d.ok ? "Backup saved." : d.message, null, 6000);
  else if (ev === "imported") d.ok ? reviewBackup(d.text) : toast(d.message, null, 6000);
  else if (ev === "models") {
    if (d.list && !d.list.length) d = { message: "ChatGPT offered no models for this account." };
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
  stopEar();
  app.onmodechange = null;
  const from = screen, oldUp = parent;
  screen = fn; parent = up;
  if (window.Native && Native.setCanGoBack) Native.setCanGoBack(!!up);
  app.innerHTML = html;
  if (levelNotice) {
    const title = $(".result, h1");
    if (title) title.insertAdjacentHTML("afterend", `<p class="reward center" role="status">${levelNotice}</p>`);
    levelNotice = "";
  }
  enterScreen(from, fn, up, oldUp);
  window.scrollTo(0, 0);
}
window.goBack = () => { if (!parent) return false; if (Native.stopSpeaking) Native.stopSpeaking(); parent(); return true; };
const header = (t, right) => `<div class="top"><button class="back" data-back aria-label="Back">‹</button><h2>${esc(t)}</h2>${right || ""}${quietButton(true)}</div>`;
app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if ("quiet" in b.dataset) return toggleQuiet();
  if (b.matches(".place:not([data-say]), .region, .waypoint, [data-back], #go, #set, #streak, #cta")) effects.play("step");
  if (b.id === "streak") return practiceLog();
  if ("back" in b.dataset) return goBack();
  if ("written" in b.dataset) return b.closest(".listening").classList.add("open");
  if (b.dataset.say) {
    if (b.closest(".grid")) b.classList.add("peek");
    if (b.closest(".dictionary")) b.classList.toggle("showTip");
    speak(b.dataset.say, +b.dataset.rate || 0);
  }
  if (b.dataset.reveal) { const d = document.createElement("div"); d.className = "dim"; d.textContent = b.dataset.reveal; b.replaceWith(d); }
});

function updateLink() {
  return `<a class="updateLink" href="https://github.com/Hierarchs/Learn-Language#readme" aria-label="Update on GitHub">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>
    </svg>Update on GitHub</a>`;
}

function village() {
  const ready = readyScenes(), reviews=storyDue(), storyCount=Object.keys(S.storyWords || {}).length;
  const d = due().length, n = S.learned, nextOpen = canLearn(n), hall = KANA_ROWS.findIndex((_, i) => !S.halls[i]);
  let cta, go;
  if (d) { cta = `Fight the Hush: ${d} fading ${d === 1 ? "word" : "words"}`; go = battle; }
  else if (reviews.length) { cta = "Review story words · " + Math.min(5,reviews.length); go = () => reviewStory(); }
  else if (ready.length) { cta = "Everyday Japanese · " + SCENES[ready[0]].title; go = () => scene(ready[0]); }
  else if (nextOpen && !(S.pace && S.pace[0] === new Date().toDateString() && S.pace[1] >= 2 && hall >= 0)) { cta = `Learn: ${LESSONS[n].t}`; go = () => lesson(n); }
  else if (hall >= 0) { cta = `Read the ruins: ${KANA_ROWS[hall].t}`; go = () => ruin(hall); }
  else { cta = "Talk with Hana"; go = talk; }
  const q = QUESTS.find(q => !S.quests[q.id] && S.learned >= q.after);
  show(village, null, `<div class="row homeTop"><div class="grow"><b>${esc(rank())}</b>
    <div class="small dim">Level ${level()} · ${S.xp} XP</div>
    <div class="bar"><i style="width:${levelPct()}%"></i></div></div>
    ${quietButton()}<button class="gear" id="set" aria-label="Settings"><svg viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M10 2h4l.7 2.5 2.4 1.4 2.6-.6 2 3.5-1.8 2v2.5l1.8 2-2 3.5-2.6-.6-2.4 1.4L14 22h-4l-.7-2.4-2.4-1.4-2.6.6-2-3.5 1.8-2v-2.5l-1.8-2 2-3.5 2.6.6 2.4-1.4Z"/><circle cx="12" cy="12" r="3.5"/></svg></button></div>
  <div class="homeSky">${villageScene()}${streakBadge()}${sunIsBack() ? skyButton() : ""}</div>
  ${dawnCard()}
  <button class="btn" id="cta">${esc(cta)}</button>
  <h2 class="villageLabel">Explore</h2><div class="villageGrid">
  ${place("market", "市", "Night market", marketSummary(), n > 0 && (marketBook().trip || marketBook().last < railDay()), !n).replace('class="place', 'class="place wide')}
  ${place("adventure", "旅", "Adventures", trailSummary(), n > 0, !n)}
  ${place("express", "鉄", "Lantern Express", expressSummary(), n>0 && (railBook().trip || railBook().last<railDay()), !n)}
  ${place("equipment", "装", "Equipment", equipmentSummary(), !equippedItems(S.kit).length && (regionWin(0,0) || unlockedGear("charm",0)), !n)}
  ${place("friends", "縁", "Friendships", friendSummary(), n > 0 && !S.festival, !n)}
  </div><h2 class="villageLabel">Practice</h2><div class="villageGrid">
  ${storyCount ? place("storyShelf","言","Story words",reviews.length ? reviews.length+" due · Review up to five" : "Listen or practice anytime",reviews.length) : ""}
  ${place("elder", "長", "Elder's house", n >= LESSONS.length ? "Every lesson learned" : nextOpen ? "New words are waiting" : "Win a battle with your new words first")}
  ${place("scenes", "会", "Everyday Japanese", n ? sceneSummary() : "Finish First Voices to start", ready.length, !n)}
  ${place("fight", "闇", "The Hush", d ? d + " fading now" : learned().length ? "All words are bright. Practice is open" : "Learn some words first", d, !learned().length)}
  ${place("ruins", "石", "Glyph ruins", Object.keys(S.halls).length + " of " + KANA_ROWS.length + " halls read")}
  ${place("hana", "花", "Hana", q ? "Quest: " + q.t : "Chat by voice or text", !!q)}
  ${place("codex", "本", "Codex", learned().length + " of " + (WORDS.length + MARKET_WORDS.length) + " words found")}</div>`);
  if ($("#storyShelf")) $("#storyShelf").onclick=storyShelf;
  $("#dawn").onclick = dawnMap;
  if ($("#timeOfDay")) $("#timeOfDay").onclick = changeSky;
  greetHome();
  $("#adventure").onclick = expeditions;
  $("#market").onclick = nightMarket;
  $("#express").onclick = express;
  $("#equipment").onclick = () => equipment();
  $("#friends").onclick = friends;
  $("#scenes").onclick = sceneList;
  $("#cta").onclick = go; $("#elder").onclick = elder; $("#fight").onclick = battle; $("#ruins").onclick = ruins; $("#hana").onclick = talk; $("#codex").onclick = codex; $("#set").onclick = () => settings();
}
const place = (id, m, t, s, hot, off) => `<button class="place ${hot ? "hot" : ""}" id="${id}" ${off ? "disabled" : ""}><span class="mark" lang="ja" aria-hidden="true">${m}</span><span class="grow"><b>${t}</b><span class="dim small">${esc(s)}</span></span></button>`;

function intro() {
  show(intro, null, `<div class="grow"></div><div class="titleVista">${dawnLand(3)}<div class="center"><b lang="ja">${ink("言の葉")}</b><h1>Kotonoha Trails</h1></div></div>
  <div class="crawl"><div><p>The Hush has stolen the words from the last village. Twenty houses stand dark. Even the bell has forgotten how to ring.</p><p>Learn Japanese with Hana to bring light back to the houses. Use what you remember to fight the Hush and find the four notes of the Dawn Bell.</p></div></div><div class="grow"></div>
  <div class="introMode">${quietButton()}<p class="dim small">Type your answers instead of speaking. You’ll still hear the Japanese.</p></div><button class="btn" id="go">Wake up</button><button class="link small dim" id="restore">Restore a backup</button>`);
  $(".crawl > div").onanimationend = () => $(".crawl").classList.add("done");
  if (calm()) $(".crawl").classList.add("done");
  $("#restore").onclick = () => Native.importSave();
  $("#go").onclick = () => { S.intro = true; persist(); lesson(0); };
}

function elder() {
  show(elder, village, header("Elder's house") + `<div>${LESSONS.map((l, i) => place("l" + i, i + 1, esc(l.t), i < S.learned ? (lit(i) ? "House lit" : "Learned. Recall all five in battle to light it") : canLearn(i) ? l.w.map(w => w[2].split(" / ")[0]).join(", ") : "Light the house before this one", i === S.learned && canLearn(i), !canLearn(i))).join("")}</div>`);
  LESSONS.forEach((_, i) => $("#l" + i).onclick = () => lesson(i));
}

// ---------- speaking control used by lessons and phrases ----------
function micButton(btn, note, onHeard) {
  btn.onclick = () => {
    if (S.quiet) return;
    if (btn.classList.contains("on")) {
      const session = ear;
      Native.stopListening();
      note.textContent = "Checking…";
      // Some phones never answer after an early stop. Don't leave the button stuck.
      setTimeout(() => { if (session && ear === session) { stopEar(); note.textContent = "Tap to try again."; } }, 5000);
      return;
    }
    btn.classList.add("on"); note.textContent = "Getting ready…";
    let heard = false;
    listen({
      open: () => note.textContent = "Listening. Speak now.",
      partial: t => { heard = true; note.textContent = t; },
      closed: () => { if (!heard) note.textContent = "Checking…"; },
      end: () => btn.classList.remove("on"),
      fail: m => {
        note.textContent = m;
        // The mic can't work here, so offer the typed version of the exercise.
        if (/type instead/i.test(m)) app.querySelectorAll(".typed").forEach(e => e.classList.remove("quietOnly"));
      },
      done: r => onHeard(r)
    });
  };
}

// One new word: see it, hear it, then say or type it. Lessons and market stalls share it.
function wordCard(owner, up, title, badge, w, next, extra = "", praise = "She nods. She understood you.") {
  show(owner, up, header(title, `<span class="dim">${badge}</span>`) + `<div class="cloth center">${extra}<div class="glyph" lang="ja">${ink(w.ja)}</div>${romaji(w.ja, w.ro)}<p style="font-size:21px"><b>${esc(w.en)}</b></p><button class="link" data-say="${w.ja}">Hear it</button><button class="link" data-say="${w.ja}" data-rate="0.5">Slowly</button></div>
    <p>${mixed(w.tip)}</p><div class="grow"></div>
    <div class="quietOnly"><p class="small dim">Practice typing the word, or continue.</p></div>${copyField()}<button class="mic" id="mic" aria-label="Say it aloud">${MIC}</button><p class="center dim voiceOnly" id="note" aria-live="polite">Say it aloud</p><button class="btn alt" id="n">Next word</button>`);
  speak(w.ja);
  $("#n").onclick = next;
  typedPractice(w, () => { $("#n").className = "btn"; });
  micButton($("#mic"), $("#note"), r => {
    const ok = r.some(x => matches(x, w));
    effects.play(ok ? "correct" : "retry");
    if (ok) { $("#note").textContent = praise; $("#n").className = "btn"; }
    else $("#note").textContent = `You said "${r[0]}". Listen again and retry, or move on.`;
  });
}

function lesson(n) {
  if (!canLearn(n)) return elder();
  // The Hush can restore a house with hints. Check only words that the player
  // has never produced independently before starting the next new lesson.
  if (n && n===S.learned && storyCheck(LESSONS[n-1].t,lessonWords(n-1),[],()=>lesson(n),elder)) return;
  const L = LESSONS[n]; let i = -1, slips = 0;
  const up = n < S.learned ? elder : village;
  const story = () => {
    show(lesson, up, header(L.t) + `${villageScene()}${tale(L.story, true)}<div class="grow"></div><button class="btn" id="n">Listen to her</button>`);
    $("#n").onclick = next;
    tellTale(next);
  };
  const next = () => {
    if (++i >= 5) return quiz(shuffle([0, 1, 2, 3, 4]));
    wordCard(lesson, up, L.t, `${i + 1} of 5`, WORDS[n * 5 + i], next);
  };
  const quiz = q => {
    if (!q.length) return phrase();
    const w = WORDS[n * 5 + q[0]], o = shuffle([0, 1, 2, 3, 4]);
    show(lesson, up, header("Choose the meaning", `<span class="dim">${q.length} left</span>`) + `<div class="grow"></div>${listenCard(w.ja, w.ro)}<div class="grow"></div><div class="opts">${o.map(k => `<button class="opt" data-k="${k}">${esc(L.w[k][2])}</button>`).join("")}</div>`);
    speak(w.ja);
    app.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      if (b.disabled) return; const ok = +b.dataset.k === q[0];
      app.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (+x.dataset.k === q[0]) x.classList.add("ok"); });
      effects.play(ok ? "correct" : "retry");
      if (!ok) b.classList.add("no");
      const rest = q.slice(1); if (!ok) { rest.push(q[0]); slips++; }
      setTimeout(() => { if (screen === lesson && b.isConnected) quiz(rest); }, ok ? 700 : 1700);
    });
  };
  const phrase = () => {
    const [ja, ro, en, alt, note] = L.p; let tries = 0;
    show(lesson, up, header("Phrase practice") + `<div class="cloth center"><div class="glyph" lang="ja" style="font-size:31px">${ja}</div>${romaji(ja, ro)}<p><b>${esc(en)}</b></p><button class="link" data-say="${ja}">Hear it</button><button class="link" data-say="${ja}" data-rate="0.5">Slowly</button></div><p>${esc(note)}</p>
    <div class="grow"></div><div class="quietOnly typed buildPhrase">
    <div id="tileNote" class="small dim" role="status">Tap the pieces in order or type the phrase.</div>
    <div id="built" lang="ja"></div><div id="tiles"></div>${copyField()}</div>
    <button class="mic" id="mic" aria-label="Repeat the phrase">${MIC}</button><p class="center dim voiceOnly" id="note" aria-live="polite">Listen, then repeat right behind her</p><button class="btn alt" id="n">Skip bonus</button>`);
    speak(ja);
    const finish = xp => {
      const first = n >= S.learned;
      if (first) { const t = new Date().toDateString(); S.pace = [t, (S.pace && S.pace[0] === t ? S.pace[1] : 0) + 1]; S.learned = n + 1; addLessonWords(n); }
      gain((first ? 25 : 5) + xp, "win");
      show(lesson, village, `<div class="grow"></div><div class="cloth center stamped lessonPage"><div class="glyph" lang="ja">${ja}</div>${hanko(xp && !slips ? 3 : 2)}</div><div class="center"><h1 class="result" style="margin:16px 0 8px">${first ? "Five words returned" : "Lesson repeated"}</h1><p class="reward">+${rollUp((first ? 25 : 5) + xp)} XP</p><p id="tale">${first ? "They are faint, and the Hush has noticed. Pull them from memory now, while it's hard. That is what makes them stay." : "Your words are a little steadier."}</p></div><div class="grow"></div><div class="stack">${first ? '<button class="btn" id="f">Defend them</button>' : ""}<button class="btn alt" id="useIt">Use it in conversation</button><button class="btn alt" id="v">Back to the village</button></div>`);
      if (first) { leaves(L.w.map(w => w[0]).join("")); typeOut($("#tale")); }
      landStamp(true);
      $("#useIt").onclick = () => scene(n);
      if (first) $("#f").onclick = battle; $("#v").onclick = village;
    };
    const solved = () => {
      $("#n").className = "btn";
      $("#n").textContent = "Finish · +15 XP";
      $("#n").onclick = () => finish(15);
    };
    $("#n").onclick = () => finish(0);
    phraseTiles(ja, solved);
    typedPractice({ ja, ro, alt }, solved);
    micButton($("#mic"), $("#note"), r => {
      tries++;
      const best = Math.max(...r.map(x => Math.max(...[ja, ...alt].map(a => closeness(kana(x), kana(a))))));
      effects.play(best >= .7 ? "correct" : "retry");
      if (best >= .7) { $("#note").textContent = "The air shivers. The spell holds."; solved(); }
      else { $("#note").textContent = `She heard "${r[0]}". Try it slowly.`; if (tries > 1 && $("#n").classList.contains("alt")) $("#n").textContent = "Finish without the bonus"; }
    });
  };
  story();
}

// ---------- battle ----------
function hushArt(hp, max, was = hp, mood = "") {
  const size = n => .55 + .45 * n / max, k = size(hp);
  return `<svg class="hush ${mood}" id="hush" viewBox="0 0 200 150" role="img" aria-label="The Hush"><g transform="translate(100 78) scale(${k})"><g class="${was === hp ? "" : "shrink"}" style="--from:${size(was) / k}"><path d="M-70 60C-92 10-60-58 0-62S92 8 70 60C54 46 46 70 28 58S6 74-10 58-34 74-46 58-60 66-70 60Z" fill="#0c162c" stroke="#f4f1e8" stroke-width="2" stroke-dasharray="6 5"/><ellipse cx="-22" cy="-8" rx="9" ry="13" fill="#f4f1e8"/><ellipse cx="24" cy="-8" rx="9" ry="13" fill="#f4f1e8"/><path d="M-16 26h34" stroke="#f4f1e8" stroke-width="3" stroke-dasharray="5 5"/></g></g></svg>`;
}
function battle() {
  const real = due().length > 0;
  let queue = real ? due().slice(0, 8) : shuffle(learned()).sort((a, b) => S.words[a].st - S.words[b].st).slice(0, 6);
  if (!queue.length) return village();
  const names = queue.map(i => WORDS[i].ja).join("");
  queue = shuffle(queue).map(i => ({ i, again: false }));
  const dark = LESSONS.map((_, i) => i).filter(i => !lit(i));
  const max = queue.length; let hp = max, was = max, hearts = 3, xp = 0, missed = new Set();
  const head = () => header(real ? "The Hush" : "Practice", `<span class="hearts" aria-label="${hearts} hearts left">${"♥".repeat(hearts)}<span style="opacity:.25">${"♥".repeat(3 - hearts)}</span></span>`) + hushArt(hp, max, was, hp === max && hearts === 3 && !missed.size ? "appear" : "");
  // Leaving early keeps the XP for the words you already restored.
  const leave = () => { const n = xp; xp = 0; if (n) gain(n); village(); };
  const turn = () => {
    if (!hearts || !queue.length) return end();
    const c = queue[0], w = WORDS[c.i];
    if (!S.words[c.i].needsRecall && S.words[c.i].st >= 2 && !c.again && Math.random() < .3 && learned().length >= 4) return hear(c, w);
    let tries = 0, hinted = false;
    show(battle, leave, head() + `<div class="center"><p class="dim" style="margin:0">${modeCopy("Say this in Japanese", "Type this in Japanese")}</p><h1>${esc(w.en)}</h1><p id="note" class="dim" aria-live="polite" style="min-height:50px"></p></div><div class="grow"></div>
    <button class="mic" id="mic" aria-label="Speak your answer">${MIC}</button><form class="row" id="f" style="margin-top:16px"><input id="t" placeholder="Kana or romaji" aria-label="Type your answer" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="link">Strike</button></form>
    <div class="row" style="justify-content:space-between;margin-top:6px"><button class="link dim" id="hint">Hint</button><button class="link dim" id="over" hidden>I said it right</button><button class="link dim" id="give">I forgot</button></div>`);
    const note = $("#note");
    const judge = (list, spoken) => {
      if (list.some(x => spoken ? matches(x, w) : trailMatches(x, w))) return win(c, w, hinted || tries ? 5 : 10, hinted || tries ? "assisted" : "recall");
      tries++;
      if (tries >= (spoken ? 3 : 2)) return lose(c, w, list[0]);
      effects.play("retry");
      note.textContent = `The Hush swallows "${list[0]}". Try again.`; if (spoken) $("#over").hidden = false;
    };
    app.onmodechange = () => {
      $("#over").hidden = true;
      note.textContent = "";
    };
    micButton($("#mic"), note, r => judge(r, true));
    $("#f").onsubmit = e => { e.preventDefault(); const v = $("#t").value.trim(); if (v) { $("#t").value = ""; judge([v], false); } };
    $("#hint").onclick = () => { hinted = true; note.textContent = wordHint(w); };
    $("#over").onclick = () => win(c, w, 5, "assisted"); $("#give").onclick = () => lose(c, w);
  };
  const hear = (c, w) => {
    const o = shuffle([c.i, ...shuffle(learned().filter(i => i !== c.i)).slice(0, 3)]);
    show(battle, leave, head() + `<div class="center"><p class="dim" style="margin:0">Listen, then choose the meaning.</p>${listenCard(w.ja, w.ro)}</div><div class="grow"></div><div class="opts">${o.map(i => `<button class="opt" data-i="${i}">${esc(WORDS[i].en)}</button>`).join("")}</div>`);
    speak(w.ja);
    app.querySelectorAll(".opt").forEach(b => b.onclick = () => +b.dataset.i === c.i ? win(c, w, 8, "choice") : lose(c, w));
  };
  const reveal = (w, title, text, hit) => {
    show(battle, leave, head() + `<div class="cloth center"><p style="margin-top:0"><b>${title}</b></p><div class="glyph" lang="ja">${w.ja}</div>${romaji(w.ja, w.ro)}<p>${esc(w.en)}</p><button class="link" data-say="${w.ja}">Hear it</button></div><p class="center">${esc(text)}</p><div class="grow"></div><button class="btn" id="n">Continue</button>`);
    if (hit) $("#hush").classList.add("hit");
    combatEffect(hit ? "hit" : "hurt", w.ja);
    was = hp;
    speak(w.ja); $("#n").onclick = turn;
  };
  const win = (c, w, x, kind = "recall") => {
    queue.shift(); hp--; xp += x;
    const text = real ? scheduleWord(S.words[c.i], c.again || kind === "assisted", kind === "choice")
      : "Practice only. Your next review stays on schedule.";
    persist(); reveal(w, "Restored", text, true);
  };
  const lose = (c, w, said) => {
    queue.shift(); hearts--; missed.add(c.i);
    if (real && !c.again) { const r = S.words[c.i]; r.st = Math.max(0, r.st - 2); r.restored = false; r.needsRecall = true; r.due = Date.now(); }
    persist(); queue.push({ i: c.i, again: true });
    reveal(w, "The Hush bites", (said ? `Your answer was “${said}”. ` : "") + "You’ll meet it again soon.");
  };
  const end = () => {
    const won = hearts > 0, houses = LESSONS.filter((_, i) => lit(i)).length;
    const fresh = won ? dark.filter(lit) : [], total = xp + (won && real ? 20 : 0);
    gain(total, won ? "win" : "retreat");
    show(battle, village, `<div class="grow"></div>${won ? villageScene(skyNow(), fresh) : hushArt(1, 1)}<h1 class="center result" style="margin:18px 0 8px">${won ? (real ? "The Hush retreats" : "Good practice") : "You are driven back"}</h1><p class="center">${won ? `<span class="reward">+${rollUp(total)} XP</span><br>${houses} of ${LESSONS.length} houses lit.` : `${total ? "+" + total + " XP. " : ""}The words you restored stay restored. Catch your breath and go again.`}</p>${missed.size ? `<p class="center dim">Still slippery: ${[...missed].map(i => `<span lang="ja">${WORDS[i].ja}</span> (${esc(WORDS[i].en)})`).join(", ")}</p>` : ""}<div class="grow"></div><div class="stack">${due().length ? '<button class="btn" id="a">Fight on</button>' : ""}<button class="btn ${due().length ? "alt" : ""}" id="v">Back to the village</button></div>`);
    if (won && real) leaves(names);
    if ($("#a")) $("#a").onclick = battle; $("#v").onclick = village;
  };
  turn();
}
// Name the first sound without giving a one-glyph word away.
const firstSound = w => w.ro.slice(0, [...w.ja].length > 1 ? 2 : 1) + "…";
const wordHint = w => { const n = [...w.ja].length; return n > 1 ? `It starts with ${w.ja[0]} (${firstSound(w)}), ${n} glyphs long.` : `It’s a single glyph. The sound starts with ${firstSound(w)}`; };
const span = ms => { const h = Math.round(ms / HOUR); return h < 24 ? h + " hours" : h < 48 ? "a day" : Math.round(h / 24) + " days"; };

// ---------- ruins ----------
function ruins() {
  const open = i => i === 0 || S.halls[i - 1] || S.halls[i];
  show(ruins, village, header("Glyph ruins") + `<p class="dim">Hiragana, the sound glyphs. Once you can read a hall, its letters lose their English spelling everywhere in the game.</p><div>${KANA_ROWS.map((h, i) => place("h" + i, h.k[0][0], h.t, S.halls[i] ? "Read" : open(i) ? h.k.map(k => k[1]).join(", ") : "Sealed", open(i) && !S.halls[i], !open(i))).join("")}</div>`);
  KANA_ROWS.forEach((_, i) => $("#h" + i).onclick = () => ruin(i));
}
function ruin(n) {
  const H = KANA_ROWS[n];
  show(ruin, ruins, header(H.t) + `<p>Tap each glyph to hear it. Trace it with a finger. When they feel familiar, take the trial.</p><div class="grid ${H.k[0][0].length > 1 ? "three" : ""}">${H.k.map(k => `<button data-say="${k[0]}" lang="ja">${k[0]}<small>${k[1]}</small></button>`).join("")}</div><button class="link small dim" id="cover" aria-pressed="false">Hide the readings</button><div class="grow" style="min-height:20px"></div><button class="btn" id="n">Begin the trial</button>`);
  $("#cover").onclick = () => {
    const on = $(".grid").classList.toggle("covered");
    app.querySelectorAll(".peek").forEach(b => b.classList.remove("peek"));
    $("#cover").textContent = on ? "Show the readings" : "Hide the readings";
    $("#cover").setAttribute("aria-pressed", String(on));
  };
  $("#n").onclick = () => trial(shuffle([...H.k, ...H.k]).slice(0, Math.max(10, H.k.length)), 0, 0);
  const pool = [...H.k, ...KANA_ROWS.slice(0, n).flatMap(h => h.k), ...KANA_ROWS[n ? 0 : 1].k];
  function trial(q, at, right) {
    if (at >= q.length) {
      const pass = right / q.length >= .8, first = pass && !S.halls[n];
      if (pass) { S.halls[n] = 1; gain(first ? 30 : 5, "win"); }
      else effects.play("retreat");
      if (first) leaves(H.k.map(k => k[0]).join(""));
      show(ruin, ruins, `<div class="grow"></div><div class="center"><div class="glyph huge" lang="ja">${ink(H.k[0][0])}</div><h1>${pass ? "The hall is read" : "The stone stays silent"}</h1><p>${right} of ${q.length} correct. ${pass ? "The next door grinds open." : "You need 8 in 10. Study the glyphs once more."}</p></div><div class="grow"></div><button class="btn" id="n">${pass ? "Continue" : "Study again"}</button>`);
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
  const l = learned().sort((a, b) => (a < 0) - (b < 0) || Math.abs(a) - Math.abs(b)), now = Date.now();
  show(codex, village, header("Codex") + (l.length ? '<div class="dictionary"><p class="small dim">Tap a word to hear it and see a memory tip.</p>' + l.map(i => { const w = WORDS[i], r = S.words[i], p = Math.max(4, Math.min(100, r.st ? (r.due - now) / (r.interval || STEPS[r.st]) * 100 : 0));
    return `<button class="place" data-say="${w.ja}"><span class="grow"><b lang="ja" style="font-size:21px">${w.ja}</b><span class="dim small">${esc(w.ro)} · ${esc(w.en)}</span><span class="wordTip small">${esc(w.tip)}</span></span><span style="width:84px"><span class="dim small">${dueLabel(r)}</span><span class="bar" style="display:block"><i style="width:${p}%"></i></span></span></button>`; }).join("") + "</div>" : '<p class="dim">Empty for now. The Elder teaches the first words.</p>'));
}

// ---------- Hana ----------
function talk() {
  const on = account().connected;
  show(talk, village, header("Hana") + `<p>Hana lives at the edge of the village. She welcomes beginners and never minds a mistake.</p>${on ? "" : `<div class="cloth"><b>Chat with Hana</b><p>Connect your ChatGPT account to talk with her. It uses the plan you already have.</p><button class="btn" id="c">Connect ChatGPT</button></div>`}
  ${friendOpen(0) ? '<button class="btn alt" id="hanaStories">Hana’s offline stories</button>' : ""}
  <div style="margin-top:8px">${QUESTS.map(q => { const o = S.learned >= q.after; return place("q" + q.id, S.quests[q.id] ? "✓" : "?", q.t, o ? q.goal : `Opens after "${LESSONS[q.after - 1].t}"`, o && !S.quests[q.id], !o || !on); }).join("")}${place("free", "話", "Just talk", "Say anything you like", false, !on || !S.learned)}</div>`);
  if (!on) $("#c").onclick = () => settings();
  if ($("#hanaStories")) $("#hanaStories").onclick=()=>friendProfile(0,talk);
  QUESTS.forEach(q => $("#q" + q.id).onclick = () => chat(q)); $("#free").onclick = () => chat(null);
}

function hanaRules(q, trip) {
  const known = [...learned().filter(i=>recalled(S.words[i])).map(i=>WORDS[i]),
    ...Object.keys(S.storyWords || {}).filter(id=>recalled(storyRecord(id))).map(storyWord)]
    .map(w=>w.ja+" ("+w.en+")").join(", ");
  const phrases = LESSONS.slice(0, S.learned).map(l => l.p[0]).join(" / ");
  return `You are Hana (はな), a warm, curious villager in a gentle fantasy game that teaches real, modern, polite Japanese to an adult beginner. Stay in character. The villagers' "old tongue" is ordinary Japanese; never invent words.
SCENE: ${trip ? trip.chat : q ? q.scene : "A relaxed chat outside Hana's house about anything the learner brings up."}
${q ? "LEARNER'S GOAL: " + q.goal : ""}
${!q ? friendContext() : ""}
${!q && !trip ? `TIME: It is ${clockSky().id} for the learner. Open with the greeting that fits it.` : ""}
WORDS RECALLED AT LEAST ONCE: ${known || 'None yet'}. PHRASES SEEN, NOT NECESSARILY KNOWN: ${phrases}.
REVIEW WORDS: ${[...storyDue().filter(id=>recalled(storyRecord(id))).map(id=>storyWord(id).ja),
  ...learned().filter(i=>recalled(S.words[i]) && (S.words[i].needsRecall || S.words[i].due<=Date.now())).map(i=>WORDS[i].ja)].slice(0,5).join(", ")}.
RULES
- When relevant, prompt the learner to recall one review word in a new situation. Wait for their reply before giving a model. Accept natural alternatives.
- Use one short, natural sentence at a time in です/ます style. Prefer recalled words. If a new word is necessary, introduce only one, explain it in "en" and model its use in "suggest" before expecting it in a reply. When the learner struggles, simplify and reuse the same words. Usually end with an easy question.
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
  // A reply that was cut short or badly quoted: keep her line instead of showing code.
  const line = /"ja"\s*:\s*"((?:[^"\\]|\\.)+)"/.exec(t);
  if (line) return { ja: line[1].replace(/\\n/g, " ").replace(/\\(.)/g, "$1"), romaji: "", en: "", fix: null };
  if (/^\s*(?:```|\{)/.test(t)) return null;
  return t.trim() ? { ja: t.trim(), romaji: "", en: "", fix: null } : null;
}
function chat(q, trip) {
  const hist = [{ role: "user", content: "(The learner walks up to you. Greet them and begin the scene.)" }];
  let busy = false, last = null, turns = 0, rewarded = 0, done = false;
  const chatHint = () => S.quiet ? "Type in kana or romaji." : "Tap the microphone and speak";
  show(chat, talk, header(trip ? trip.title + " · Hana" : q ? q.t : "Just talk") + (q ? `<p class="dim" style="margin-top:0">${esc(q.goal)}</p>` : "") + `<div id="log" aria-live="polite"></div><div class="dock"><div class="row" style="justify-content:space-between"><span class="dim small" id="note">${chatHint()}</span><button class="link small" id="help" hidden>What could I say?</button></div><form class="row" id="f"><input id="t" placeholder="Your reply" aria-label="Your reply" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="link" id="send" hidden>Send</button><button type="button" class="mic sm" id="mic" aria-label="Speak">${MIC}</button></form></div>`);
  const log = $("#log"), note = $("#note");
  const add = (cls, html) => { const d = document.createElement("div"); d.className = "say " + cls; d.innerHTML = html; log.append(d); window.scrollTo(0, document.body.scrollHeight); return d; };
  const ask = () => {
    if (busy) return;
    log.querySelectorAll(".retry").forEach(e => e.remove());
    busy = true; inputs(); const w = add("dim", 'Hana is thinking<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>');
    const run = () => { if (!log.isConnected) return; const id = ++chatId; chatWait[id] = got; Native.chat(id, S.model, hanaRules(q, trip), JSON.stringify(hist.length > 17 ? [hist[0], ...hist.slice(-16)] : hist)); };
    const got = d => {
      if (!log.isConnected) return; w.remove(); busy = false; inputs();
      const r = d.text != null ? parseReply(d.text) : null;
      if (!r) {
        const e = add("note retry", esc(d.message || "Hana's words were lost in the wind.") + "<br>");
        const b = document.createElement("button"); b.className = "link"; b.style.paddingLeft = 0; b.textContent = d.connected === false ? "Connect ChatGPT" : "Try again"; b.onclick = () => { if (d.connected === false) return settings(); e.remove(); ask(); }; e.append(b); return;
      }
      if (turns > rewarded && turns <= 20) { rewarded = turns; gain(3); }
      hist.push({ role: "assistant", content: JSON.stringify({ ja: r.ja, en: r.en }) });
      if (r.fix && r.fix.ja) add("note", `Try: <b lang="ja">${esc(r.fix.ja)}</b> <span class="dim">${esc(r.fix.romaji)}</span><br>${esc(r.fix.why)}`);
      const line = add("her", `<div class="ja" lang="ja">${esc(r.ja)}</div>${r.romaji ? romaji(r.ja, r.romaji) : ""}<button class="link" style="padding-left:0" data-say="${esc(r.ja)}">Hear it</button><button class="link" data-say="${esc(r.ja)}" data-rate="0.5">Slowly</button>${r.en ? `<button class="link" data-reveal="${esc(r.en)}">Meaning</button>` : ""}`);
      typeOut(line.querySelector(".ja"));
      speak(r.ja); last = r.suggest; $("#help").hidden = !(last && last.ja);
      if (q && r.quest_done === true && turns && !done) {
        done = true; const first = !S.quests[q.id]; S.quests[q.id] = 1; gain(first ? 60 : 10, "win"); if (first) leaves("ことのは");
        add("note", `<b>Quest complete.</b> +${first ? 60 : 10} XP. Keep talking, or head back when you like.`);
      }
    };
    if (S.model) run(); else { modelWait.push(d => S.model ? run() : got({ message: d.message || "ChatGPT offered no models for this account." })); Native.models(); }
  };
  const send = t => { t = t.trim(); if (!t || busy) return; turns++; add("me", esc(t)); hist.push({ role: "user", content: t }); note.textContent = chatHint(); ask(); };
  micButton($("#mic"), note, r => busy ? note.textContent = "Wait for Hana to finish." : send(r[0]));
  const inputs = () => {
    const filled = !!$("#t").value.trim();
    $("#send").hidden = !S.quiet && !filled;
    $("#send").disabled = !filled || busy;
    $("#mic").style.display = filled ? "none" : "";
  };
  $("#t").oninput = inputs;
  app.onmodechange = () => { note.textContent = chatHint(); inputs(); };
  inputs();
  $("#f").onsubmit = e => { e.preventDefault(); if (busy) return; const v = $("#t").value; $("#t").value = ""; inputs(); send(v); };
  $("#help").onclick = () => { if (last) { add("note", `You could say: <b lang="ja">${esc(last.ja)}</b> <span class="dim">${esc(last.romaji)}</span><br>${esc(last.en)}`); speak(last.ja); $("#help").hidden = true; } };
  ask();
}

// ---------- settings ----------
function settings(msg) {
  const a = account(), version = Native.appVersion ? Native.appVersion() : "";
  const updates = `<div class="updateRow">
    <div><b>${version ? "Version " + esc(version) : "App updates"}</b></div>
    ${updateLink()}</div>`;
  const soundSwitch = `<button type="button" class="prefLine" id="effects" aria-pressed="${S.effects}">
    <b>Sound effects</b><i aria-hidden="true"></i></button>`;
  show(settings, village, header("Settings") + `<div class="stack">
  <section class="preferences">
    <button class="prefLine" type="button" data-quiet aria-pressed="${S.quiet}"><b>Quiet mode</b><i aria-hidden="true"></i></button>
    <p class="dim small">Type your answers instead of speaking. You still hear the Japanese and the sound effects. The speech bubble at the top switches modes during play.</p>
    ${soundSwitch}
    <p class="dim small">Hear cues for answers, battles and rewards. Japanese speech stays on either way.</p>
    <button class="prefLine" id="motion" aria-pressed="${S.still}"><b>Reduce motion</b><i aria-hidden="true"></i></button>
    <p class="dim small">Stops animations and scrolling text. Your phone’s reduced motion setting also takes priority.</p>
  </section>${updates}${backupCard()}<div class="cloth"><b>ChatGPT</b>${a.connected ? `<p>Connected${a.email ? " as " + esc(a.email) : ""}. Talking with Hana uses your plan's allowance.</p>` : `<ol style="padding-left:22px"><li>Tap Connect. Your browser opens.</li><li>Sign in to ChatGPT.</li><li>Allow <b>Use your ChatGPT plan</b>.</li><li>Tap <b>Return to the village</b>.</li></ol><button class="btn" id="c">Connect ChatGPT</button>${pasteForm()}`}${msg ? `<p style="color:#a5301c;-webkit-user-select:text;user-select:text">${esc(msg)}</p>` : ""}</div>
  ${a.connected ? `<label>Hana's mind<select id="m">${models.length ? models.map(m => `<option value="${esc(m.slug)}" ${m.slug === S.model ? "selected" : ""}>${esc(m.name)}</option>`).join("") : `<option>${esc(S.model || "Loading…")}</option>`}</select></label><p class="dim small" style="margin:0">Lighter models reply faster and use less of your plan.</p><button class="btn alt" id="o">Disconnect</button>` : ""}
  <button class="btn alt" id="v">Test the Japanese voice</button><button class="btn alt" id="i">Install a Japanese voice</button></div>`);
  $("#motion").onclick = () => {
    S.still = !S.still;
    document.documentElement.classList.toggle("still", S.still);
    $("#motion").setAttribute("aria-pressed", String(S.still));
    persist();
  };
  $("#effects").onclick = () => {
    S.effects = !S.effects;
    $("#effects").setAttribute("aria-pressed", String(S.effects));
    persist();
    if (S.effects) effects.play("correct");
    else effects.stop();
  };
  wireBackup();
  wirePaste();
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
      $("#paste").hidden = false;
      Native.signIn();
    };
  }
  if ($("#o")) $("#o").onclick = () => { Native.signOut(); settings(); };
  if ($("#m") && models.length) $("#m").onchange = e => { S.model = e.target.value; persist(); };
  if (a.connected && !models.length && !msg) Native.models();
  $("#v").onclick = () => { voiceWarned = false; speak("こんにちは。ことのはへ ようこそ。"); }; $("#i").onclick = () => Native.installVoice();
}

S.intro ? village() : intro();
watchCalendar();
watchSky();
