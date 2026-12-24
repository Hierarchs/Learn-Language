"use strict";

// Backups are plain files that you keep wherever you like. A file can come from
// anywhere, so restoring rebuilds a clean save and copies over only known fields.

const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
const isDay = v => typeof v === "string" && /^\d{4}-\d{1,2}-\d{1,2}$/.test(v);

function cleanWord(from) {
  const w = from || {}, word = { st: whole(w.st, STEPS.length - 1), due: Number.isFinite(w.due) ? w.due : 0 };
  for (const key of ["restored", "needsRecall", "passed"]) if (typeof w[key] === "boolean") word[key] = w[key];
  if (w.interval === SHORT_REVIEW || STEPS.includes(w.interval)) word.interval = w.interval;
  return word;
}
function cleanSave(o) {
  if (!o || typeof o !== "object" || o.v !== 1 || typeof o.words !== "object" || !o.words) return null;
  const s = {
    v: 1, intro: true, xp: whole(o.xp, 1e7), learned: whole(o.learned, LESSONS.length),
    words: {}, scenes: {}, halls: {}, quests: {}, trails: {}, model: "",
    day: isDay(o.day) ? o.day : "", streak: whole(o.streak, 1e5), best: whole(o.best, 1e5),
    effects: o.effects !== false, quiet: o.quiet === true, still: o.still === true
  };
  for (let i = 0; i < s.learned * 5; i++) {
    s.words[i] = cleanWord(o.words[i]);
  }
  for (let i = 0; i < s.learned; i++) {
    const r = o.scenes && o.scenes[i];
    if (r && Number.isFinite(r.due)) s.scenes[i] = {st: whole(r.st, STEPS.length - 1), due: r.due};
  }
  KANA_ROWS.forEach((_, i) => { if (o.halls && o.halls[i]) s.halls[i] = 1; });
  QUESTS.forEach(q => { if (o.quests && o.quests[q.id]) s.quests[q.id] = 1; });
  if (Array.isArray(o.recent)) s.recent = o.recent.filter(isDay).slice(-7);
  if (Array.isArray(o.pace) && /^[A-Za-z0-9 ]{1,20}$/.test(o.pace[0])) s.pace = [o.pace[0], whole(o.pace[1], 99)];
  // A half-finished fight starts over. Cleared paths, crests and weak words come back.
  TRAILS.forEach(t => {
    const from = o.trails && o.trails[t.id];
    if (!from) return;
    const list = (a, max) => Array.isArray(a) ? [...new Set(a.filter(n => Number.isInteger(n) && n >= 0 && n < max))] : [];
    s.trails[t.id] = { won: list(from.won, 4), weak: list(from.weak, s.learned * 5), fight: null };
    const best=whole(from.bestHunt,1e6);
    if (best && s.learned>=t.lesson && s.trails[t.id].won.includes(3)) s.trails[t.id].bestHunt=best;
    if (t.id === "cedar" && ["bell","lantern"].includes(from.ending) && s.trails[t.id].won.includes(3))
      s.trails[t.id].ending = from.ending;
  });
  restoreFriends(s,o);
  s.kit=validKit(o.kit,s);
  restoreExpress(s,o);
  restoreDawn(s,o);
  restoreStoryWords(s,o);
  restoreConversations(s,o);
  restoreMarket(s,o);
  if (dawnCount(s) === 4 && SKIES.some(k => k.id === o.sky)) s.sky = o.sky;
  return s;
}

function backupCard() {
  return `<div class="backup"><b>Backup</b>
    <p class="dim small">Uninstalling erases your progress. Save a copy somewhere safe, like Google Drive, before you change phones. Your ChatGPT sign-in isn't included.</p>
    <div class="row"><button class="btn alt" id="exportSave">Save a backup</button><button class="btn alt" id="importSave">Restore</button></div></div>`;
}
function wireBackup() {
  $("#exportSave").onclick = () => { persist(); Native.exportSave("kotonoha-backup-" + new Date().toLocaleDateString("en-CA") + ".json"); };
  $("#importSave").onclick = () => Native.importSave();
}

function reviewBackup(text) {
  let found = null;
  try { found = cleanSave(JSON.parse(text)); } catch (e) { }
  if (!found) return toast("That isn't a Kotonoha backup. Nothing was changed.", null, 6000);
  const crests = s => TRAILS.filter(t => ((s.trails || {})[t.id] || { won: [] }).won.includes(3)).length;
  const rows = [
    ["XP", s => s.xp], ["Lessons learned", s => s.learned], ["Glyph halls", s => Object.keys(s.halls).length],
    ["Conversations completed", s=>conversationCount(s)], ["Story words", s=>Object.values(s.storyWords || {}).filter(recalled).length], ["Dawn notes", s=>dawnCount(s)], ["Market stalls", s=>marketCleared(s)], ["Station stamps", s=>stampsOwned(s)], ["Crests", crests], ["Night seals", s=>sealCount(s)], ["Friendship hearts", s => FRIENDS.reduce((sum,_,i)=>sum+friendRecord(i,s).done.length,0)], ["Last practiced", s => s.day || "Never"]
  ];
  show(reviewBackup, settings0, header("Restore backup") + `<p>This replaces the progress on this phone. It can't be undone.</p>
    <table class="compare"><tr><th></th><th>This phone</th><th>Backup</th></tr>
    ${rows.map(([name, get]) => `<tr><td>${name}</td><td>${esc(get(S))}</td><td><b>${esc(get(found))}</b></td></tr>`).join("")}</table>
    <div class="grow"></div><div class="stack"><button class="btn ${S.intro ? "" : "alt"}" id="keep">Keep this phone's progress</button><button class="btn ${S.intro ? "alt" : ""}" id="replace">Replace with the backup</button></div>`);
  $("#keep").onclick = settings0;
  $("#replace").onclick = () => {
    S = found;
    initPractice();
    persist();
    village();
    toast("Backup restored.");
  };
}
const settings0 = () => S.intro ? settings() : intro();

// ---------- finishing a sign-in by hand ----------
function pasteForm() {
  return `<form id="paste" ${signingIn ? "" : "hidden"}><p class="small"><b>Browser stuck on a page that won't load?</b> Copy that page's full address and paste it here.</p>
    <div class="row"><input id="address" aria-label="Address from the browser" placeholder="http://127.0.0.1…" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="link">Finish</button></div>
    <p class="small" id="pasteNote" role="status"></p></form>`;
}
function wirePaste() {
  const form = $("#paste");
  if (!form) return;
  form.onsubmit = e => {
    e.preventDefault();
    const field = $("#address"), ok = Native.finishSignIn(field.value);
    field.value = "";
    $("#pasteNote").textContent = ok ? "Finishing sign-in…" :
      "That address doesn't match this sign-in. Copy the whole address, or cancel and connect again.";
  };
}
