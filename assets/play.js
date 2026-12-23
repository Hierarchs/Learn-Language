"use strict";

// Keep the original unpadded local date keys so existing streaks carry over.
// Step through the calendar instead of counting 24-hour intervals across DST.
function dayKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}
function dayBack(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - days, 12);
}
function initPractice() {
  S.best = Math.max(S.best || 0, S.streak);
  if (!Array.isArray(S.recent)) {
    S.recent = [];
    if (S.day) {
      const [y, m, d] = S.day.split("-").map(Number);
      const last = new Date(y, m - 1, d, 12);
      for (let k = Math.min(7, S.streak) - 1; k >= 0; k--) S.recent.push(dayKey(dayBack(last, k)));
    }
  }
  document.documentElement.classList.toggle("quiet", S.quiet);
  document.documentElement.classList.toggle("still", S.still);
}
function currentRun(now) {
  return S.day === dayKey(now) || S.day === dayKey(dayBack(now, 1)) ? S.streak : 0;
}
// The calling reward or encounter saves this alongside its progress.
function markPractice() {
  const now = new Date(), key = dayKey(now);
  if (S.day === key) return;
  S.streak = S.day === dayKey(dayBack(now, 1)) ? S.streak + 1 : 1;
  S.best = Math.max(S.streak, S.best);
  S.day = key;
  S.recent = [...S.recent.filter(k => k !== key), key].slice(-7);
  refreshStreak();
}
const FLAME = `<svg class="flame" viewBox="0 0 32 40" aria-hidden="true">
  <path fill="#f58149" d="M14 1C24 7 21 14 26 17L28 12C37 30 26 38 16 38S-4 27 4 14L7 19C13 14 16 7 14 1Z"/>
  <path fill="#ffd36a" d="M17 13C16 24 7 24 9 31C11 40 25 37 24 29C24 24 21 23 17 13Z"/>
  <path fill="#fff4cb" d="M16 26C15 30 10 32 14 36Q19 39 20 33Z"/></svg>`;
function streakBadge() {
  const now = new Date(), current = currentRun(now), done = S.day === dayKey(now);
  return `<button id="streak" class="${current ? "burning" : ""}" aria-label="${current}-day streak. View practice history">
    ${FLAME}<span><b>${current}-day streak</b><small>${done ? "✓ Today" : "Practice today"} · Best ${S.best}</small></span></button>`;
}
function practiceLog() {
  const now = new Date(), current = currentRun(now);
  const row = Array.from({length:7}, (_, i) => {
    const d = dayBack(now, 6-i), complete = S.recent.includes(dayKey(d));
    const name = d.toLocaleDateString("en", {weekday:"short"});
    return `<div class="${complete ? "litDay" : ""}" aria-label="${name}, ${complete ? "practiced" : "no practice recorded"}">
      <small>${i === 6 ? "Today" : name}</small><b>${complete ? "✓" : d.getDate()}</b></div>`;
  }).join("");
  const status = S.day === dayKey(now) ? "You’ve practiced today. Come back tomorrow to keep the flame lit." :
    current ? "Practice today to keep your streak going." : "Practice today to light the first flame.";
  show(practiceLog, village, header("Practice streak") + `
    <div class="center logFlame ${current ? "burning" : ""}">${FLAME}<h1>${current} day${current === 1 ? "" : "s"}</h1>
      <p class="dim">Personal best · ${S.best} day${S.best === 1 ? "" : "s"}</p></div>
    <div class="calendar">${row}</div>
    <p>${status}</p>
    <p class="dim small">Recall a story word, earn XP or win a replay to mark the day. Each day counts once and ends at local midnight. Missing a full day resets your streak. Your best stays with you.</p>
    <div class="grow"></div><button class="btn" data-back>Back to the village</button>`);
}
function refreshStreak() {
  const badge = $("#streak");
  if (badge) badge.outerHTML = streakBadge();
  if (screen === practiceLog) practiceLog();
  if (screen === express && $("#railStart")) express();
  if (screen === village && $("#market")) $("#market .small").textContent = marketSummary();
  if (screen === village && $("#express")) {
    $("#express .small").textContent=expressSummary();
    $("#express").classList.toggle("hot",!!S.learned && (!!railBook().trip || railBook().last<railDay()));
  }
}
function watchCalendar() {
  let timer;
  function sync() {
    clearTimeout(timer);
    refreshStreak();
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(sync, midnight - now + 100);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
  window.addEventListener("pageshow", sync);
  sync();
}

// Quiet mode swaps speaking for typing. Listening stays the same in both modes.
// A mode switch only changes the presentation, so a current question, answer or
// chat is retained.
const modeCopy = (voice, quiet) => `<span class="voiceOnly">${voice}</span><span class="quietOnly">${quiet}</span>`;
function quietButton(compact = false) {
  return `<button type="button" class="quietSwitch${compact ? " compact" : ""}" data-quiet aria-label="Quiet mode" aria-pressed="${!!S.quiet}">
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
      <path d="M4 4H20V16H12L7 20.5V16H4Z"/><path class="voiceOnly" d="M8 8.4H16M8 11.8H13"/>
      <path class="quietOnly" d="M3 2L21 22"/></svg>
    ${compact ? "" : '<span>Quiet mode</span><i aria-hidden="true"></i>'}</button>`;
}
function toggleQuiet() {
  S.quiet = !S.quiet;
  if (S.quiet) stopEar();
  persist();
  document.documentElement.classList.toggle("quiet", S.quiet);
  app.querySelectorAll("[data-quiet]").forEach(b => b.setAttribute("aria-pressed", String(S.quiet)));
  if (app.onmodechange) app.onmodechange();
}
// Listening comes first in both modes. The written line is one tap away, and it
// shows by itself when the phone has no Japanese voice.
// "say" is what the voice reads when it differs from the written words.
function listenCard(ja, ro, say = ja) {
  return `<div class="cloth center listening"><div class="row">
    <button class="play" data-say="${esc(say)}" aria-label="Hear it again"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path fill="currentColor" d="M3 9H7L12 5V19L7 15H3Z"/><path d="M16 8Q20 12 16 16M19 5Q25 12 19 19"/></svg></button>
    <button class="link" data-say="${esc(say)}" data-rate="0.55">Slowly</button><button class="link" data-written>Show words</button></div>
    <div class="written"><strong lang="ja">${esc(ja)}</strong>${romaji(ja, ro)}</div></div>`;
}
function typedPractice(answer, success) {
  const form = $("#copy"), field = $("#copyText"), result = $("#copyResult");
  field.oninput = () => { result.textContent = ""; result.classList.remove("correct"); };
  form.onsubmit = e => {
    e.preventDefault();
    const v = field.value.trim();
    if (!v) return;
    const ok = trailMatches(v, answer);
    result.textContent = ok ? "✓ Correct" : "Check the spelling and try again.";
    result.classList.toggle("correct", ok);
    if (ok) success();
  };
}
function copyField() {
  return `<form id="copy" class="quietOnly typed"><div class="row">
    <input id="copyText" aria-label="Practice in Japanese" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Kana or romaji">
    <button class="link">Check</button></div><div id="copyResult" role="status" class="small dim"></div></form>`;
}

// Tap meaningful chunks in sentence order. Reuse the exact lesson text,
// including any internal particles, and keep punctuation out of the tiles.
function phraseTiles(ja, success) {
  const parts = ja.replace(/[、。]/g, "").trim().split(/\s+/);
  const order = shuffle(parts);
  if (order.join("") === parts.join("")) order.push(order.shift());
  const rack = $("#tiles"), line = $("#built");
  let pos = 0;
  order.forEach(part => {
    const tile = document.createElement("button");
    tile.textContent = part;
    tile.lang = "ja";
    tile.onclick = () => {
      if (part !== parts[pos]) {
        $("#tileNote").textContent = "Try a different piece first.";
        tile.classList.remove("wrong");
        void tile.offsetWidth;
        tile.classList.add("wrong");
        return;
      }
      tile.disabled = true;
      const chunk = document.createElement("span");
      chunk.textContent = part;
      line.append(chunk);
      pos++;
      $("#tileNote").textContent = pos === parts.length ? "✓ Phrase complete" : "Choose the next piece.";
      if (pos === parts.length) success();
    };
    rack.append(tile);
  });
}

// Houses in "fresh" light up as you watch. The sky and hills take their colors
// from life.js.
function villageScene(sky = skyNow(), fresh = []) {
  const sunny = sunIsBack() && sky.sun, c = {...sky, ...(sunny || {})}, daylight = !c.lamps;
  const houses = villageLots, count = houses.filter((_,i) => lit(i)).length;
  let chimneys = 0;
  const homes = houses.map(([x,y],i) => {
    const on = lit(i);
    const order = fresh.indexOf(i);
    // By day the fires are lit instead of the lanterns.
    const smoke = on && daylight && i % 3 === 0 && chimneys++ < 4;
    return `<g transform="translate(${x} ${y})" ${order < 0 ? "" : `class="ignite" style="--i:${order}"`}>
      ${smoke ? `<circle class="smoke" style="animation-delay:-${i*1.7}s" cx="24" cy="-12" r="3.2" fill="#fff"/>` : ""}
      <path fill="${c.wall}" d="M-3 0H35V22H-3Z"/>
      <path fill="${c.inner}" d="M-1 1H33V18H-1Z"/>
      <path fill="${c.roof}" d="M-10 2Q1 0 16-15Q31 0 42 2L39 5H-7Z"/>
      <path fill="none" stroke="${c.edge}" stroke-width="1.6" d="M-8 2Q2 0 16-14Q30 0 40 2"/>
      <path class="${on ? "pane" : ""}" fill="${on ? daylight ? "#ffd08a" : "#ffb666" : "#101f3b"}" d="M5 7H13V16H5ZM16 7H25V16H16Z"/>
      <path stroke="#16243c" d="M9 6V17M21 6V17M4 11H26"/>
      ${on ? `<circle class="glow" style="animation-delay:-${i*.7}s" fill="url(#light)" cx="15" cy="11" r="${c.glow < 1 ? 15 : 26}"/>` : ""}
      ${on && c.lamps ? '<path fill="#e5533d" d="M30 7h4q2 3.500 0 7h-4q-2-3.500 0-7Z"/><path stroke="#ffd98a" d="M30 10.500h4"/>' : ""}${order < 0 ? "" : '<circle class="bloom" fill="url(#light)" cx="15" cy="11" r="34"/>'}
    </g>`;
  }).join("");
  const stars = Array.from({length: c.stars || 0}, (_, i) => `<circle class="star" style="animation-delay:-${i*.31}s"
    cy="${6+i*i*17%67}" cx="${(i*71+4)%328}" r="${i%5 ? .8 : 1.45}" fill="#fff4bc"/>`).join("");
  const motes = daylight ? "" : Array.from({length: 10}, (_, i) => `<circle class="firefly" cx="${13+i*31}" cy="${127+(i*23)%65}"
    style="animation-delay:-${i*.68}s" fill="#ffdb92" r="${i%2 ? 1.4 : 1}"/>`).join("");
  // Someone still lights the lanterns on the path every evening.
  const lamps = c.lamps ? [[113,187],[166,183],[142,151]].map(([x,y],i) => `<g transform="translate(${x} ${y}) scale(${i > 1 ? .7 : 1})">
    <circle class="glow" style="animation-delay:-${i}s" fill="url(#light)" cy="-10" r="19"/><path fill="#0a1226" d="M-1.200 0V-6h2.400V0ZM-6-14L0-19 6-14ZM-4-14h8v9h-8Z"/><path fill="#ffd083" d="M-2.800-13h5.600v6h-5.600Z"/></g>`).join("") : "";
  const [ox, oy, or, orb, shine = sunny || daylight ? 1 : .68+count*.016] = c.orb || [];
  return `<svg class="villageScene" viewBox="0 0 328 190" role="img" aria-label="The village ${c.look}. ${count} of ${LESSONS.length} houses are lit.">
    <defs>
      <linearGradient id="evening" x2="0" y2="1">${c.sky.split(",").map((s,i) => `<stop offset="${[0,.5,sunny ? .72 : 1][i]}" stop-color="${s}"/>`).join("")}</linearGradient>
      <radialGradient id="light"><stop stop-color="#ffc45f" stop-opacity="${.72*c.glow}"/><stop offset="1" stop-color="#ffc45f" stop-opacity="0"/></radialGradient>
    </defs>
    <path fill="url(#evening)" d="M0 0H328V190H0Z"/>${stars}
    ${sunny && daylight ? '<path fill="none" stroke="#5a4c6c" stroke-width="1.7" d="M178 26q6-1 9 4q2-6 8-6m-31 15q5-1 7 3q1-5 7-6"/>' : ""}
    ${orb ? `<g fill="${orb}"><circle cx="${ox}" cy="${oy}" r="${or*1.9}" opacity=".09"/><circle cx="${ox}" cy="${oy}" r="${or*1.42}" opacity=".14"/>
    <circle cx="${ox}" cy="${oy}" r="${or}" opacity="${shine}"/></g>` : ""}
    <path class="cloud" fill="${c.cloud}" opacity="${daylight ? .62 : .29}" d="M174 51Q183 45 198 46Q217 30 238 46Q257 45 269 51ZM250 63Q270 50 291 59Q308 55 324 63Z"/>
    <path fill="${c.far}" d="M0 85L30 60 79 95 121 67 152 84 210 44 281 99 319 73 328 85V155H0Z"/>
    <path fill="${c.snow}" d="M176 68L210 44 241 68 213 57 205 62 202 56Z"/>
    ${c.haze ? `<path class="cloud" fill="#fff" opacity="${c.haze*.7}" d="M-20 88Q30 74 90 84T210 80T400 86V100Q250 92 160 100T-20 98Z"/>` : ""}
    <path fill="${c.mid}" d="M0 82Q61 114 129 95T259 98L328 77V190H0Z"/>
    <path fill="${c.front}" d="M0 126Q89 103 171 133T328 118V190H0Z"/>
    <path fill="${c.path}" d="M116 190Q143 164 127 147L165 120 138 148Q167 176 155 190Z"/>
    ${homes}
    ${c.haze ? `<path class="cloud" fill="#fff" opacity="${c.haze*.5}" d="M-10 142Q60 130 130 141T260 137T400 141V151Q270 146 170 152T-10 151Z"/>` : ""}
    <path fill="${c.ground}" d="M0 170Q20 162 75 188Q108 177 122 190H0ZM180 190Q225 175 260 183L328 165V190Z"/>
    ${lamps}${motes}${villageLanterns()}</svg>`;
}
