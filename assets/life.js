"use strict";

// Small touches. The village keeps the same time as your phone, friends and
// stall keepers react to a tap, and finished work gets a red stamp.
// None of it holds up a button.

// ---------- time of day ----------
// The Hush took the morning, so until the Dawn Bell rings (chapter four) the
// daytime sky is only mist. After that "sun" replaces the colors above it.
const SKIES = [
  { id: "morning", from: 5, look: "on a misty morning", hello: ["おはよう！", "ohayou", "Good morning"],
    sky: "#62779f,#a3aec6,#dccfcd", far: "#7f8fac", snow: "#c9d1de", mid: "#526a89", front: "#3b526f", path: "#8292ab", ground: "#2c405c",
    wall: "#2a3b57", inner: "#3f5270", roof: "#25344e", edge: "#6a7c98", glow: .45, cloud: "#eef1f6", haze: .5,
    sun: { look: "at sunrise", sky: "#6fa3cb,#ffc4ab,#fff1b1", far: "#98768a", snow: "#ffdebf", mid: "#516784", front: "#315867", path: "#b08d84", ground: "#23444f", orb: [283, 66, 23, "#fff6bd"], cloud: "#fff2e4", haze: 0 } },
  { id: "day", from: 11, look: "under a pale daytime sky", hello: ["こんにちは！", "konnichiwa", "Hello"],
    sky: "#7c97b5,#a9bfcf,#d3dcd9", far: "#8ea2b6", snow: "#dfe7ec", mid: "#5d7d8e", front: "#456875", path: "#a3afb4", ground: "#345460",
    wall: "#32455f", inner: "#50647e", roof: "#2b3d57", edge: "#7d90a8", glow: .3, cloud: "#f4f7f8", haze: .28, orb: [272, 36, 17, "#ffffff", .45],
    sun: { look: "on a sunny day", sky: "#3f8fd2,#8ccbee,#e9f3d9", far: "#7ba3bd", snow: "#ffffff", mid: "#5d9a7f", front: "#3f7f63", path: "#d8c08d", ground: "#2f6650", orb: [272, 34, 18, "#fff6c2", 1], cloud: "#ffffff", haze: 0 } },
  { id: "evening", from: 17, look: "at dusk", hello: ["こんばんは！", "konbanwa", "Good evening"], lamps: true, stars: 16,
    sky: "#0e1a3b,#497191,#f3a378", far: "#30496a", snow: "#6383a2", mid: "#1a3450", front: "#10253b", path: "#324465", ground: "#101c33",
    wall: "#101c36", inner: "#243753", roof: "#0e1a31", edge: "#465575", glow: 1, cloud: "#bacfe4", orb: [266, 42, 21, "#fff3d4"],
    sun: { look: "at sunset", sky: "#3a3c78,#c9688a,#ffbc72", far: "#6d4a78", snow: "#ffb9a0", mid: "#3c3560", front: "#242a4c", path: "#6b5474", ground: "#1b2040", orb: [283, 70, 23, "#ffd08a"], cloud: "#ffc0a8" } },
  { id: "night", from: 19, look: "at night", hello: ["こんばんは！", "konbanwa", "Good evening"], lamps: true, stars: 42,
    sky: "#070d29,#152c56,#35597c", far: "#1c3357", snow: "#4a6990", mid: "#122643", front: "#0c1a30", path: "#2b3b5c", ground: "#0a1428",
    wall: "#0c1730", inner: "#1d2f4c", roof: "#0a1428", edge: "#3d4d70", glow: 1, cloud: "#8fa9cc", orb: [266, 42, 21, "#fff3d4"] }
];
const clockSky = (now = new Date()) => SKIES.slice().reverse().find(s => now.getHours() >= s.from) || SKIES[3];
const sunIsBack = () => dawnCount() === 4;
const skyNow = () => (sunIsBack() && SKIES.find(s => s.id === S.sky)) || clockSky();

// Once the sun is back, a button looks ahead to the other times of day.
function nextSky() {
  const list = ["", ...SKIES.map(s => s.id).filter(id => id !== clockSky().id)];
  return list[(Math.max(0, list.indexOf(S.sky || "")) + 1) % list.length];
}
const skyButton = () => `<button id="timeOfDay">${nextSky() ? "See " + nextSky() : "Back to now"}</button>`;
function changeSky() {
  S.sky = nextSky();
  persist();
  effects.play("step");
  $(".villageScene").outerHTML = villageScene();
  $("#timeOfDay").outerHTML = skyButton();
  $("#timeOfDay").onclick = changeSky;
}

// Repaint the village if it's on screen when the time of day turns over.
function watchSky() {
  let timer, shown = skyNow();
  function sync() {
    clearTimeout(timer);
    const now = new Date(), sky = skyNow();
    if (screen === village) {
      if (sky !== shown) $(".villageScene").outerHTML = villageScene();
      greetHome();
    }
    shown = sky;
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), (SKIES.find(s => s.from > now.getHours()) || { from: 29 }).from);
    timer = setTimeout(sync, next - now + 100);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
  window.addEventListener("pageshow", sync);
  sync();
}

// ---------- greetings ----------
const bubble = ([ja, ro, en]) => `<b lang="ja">${ja}</b><small>${ro}</small><small>${en}</small>`;

// One friend looks in and says hello, once for each part of the day. They don't
// speak until you tap, because the village is the first thing to open.
let greeted = "";
function greetHome() {
  const home = $(".homeSky"), now = new Date(), sky = clockSky(now), key = dayKey(now) + sky.hello[1];
  if (!home || !friendOpen(0) || greeted === key || $(".visitor")) return;
  const around = FRIENDS.map((_, i) => i).filter(i => friendOpen(i)), i = around[(now.getDate() + SKIES.indexOf(sky)) % around.length];
  home.insertAdjacentHTML("beforeend", `<button class="visitor" aria-label="${FRIENDS[i].name} says ${sky.hello[2].toLowerCase()}. Hear it">
    <span class="visitorArt">${personArt(i)}</span><span class="helloBubble">${bubble(sky.hello)}</span></button>`);
  const visitor = $(".visitor");
  let timer;
  const stay = ms => { clearTimeout(timer); timer = setTimeout(() => { visitor.classList.add("leaving"); setTimeout(() => visitor.remove(), calm() ? 0 : 320); }, ms); };
  setTimeout(() => { if (visitor.isConnected) greeted = key; }, 2500);
  stay(8000);
  visitor.onclick = () => {
    greeted = key;
    visitor.firstElementChild.innerHTML = personArt(i, "happy");
    replay(visitor.firstElementChild, "hopUp");
    speak(sky.hello[0]);
    stay(3500);
  };
}
// Friends greet you out loud when you call on them.
function sayHello() {
  const hello = clockSky().hello, stage = $(".friendStage");
  if (!stage) return;
  yelp(stage, hello, 5000);
  speak(hello[0]);
}

// ---------- tap reactions ----------
// [shown, romaji, meaning, movement, what the voice reads if it's different]
const REACTIONS = {
  f0: [["えへへ。", "ehehe", "Hehe", "hopUp"], ["どうしたの？", "doushita no?", "What’s up?", "tilt"]],
  f1: [["なに？", "nani?", "What?", "tilt"], ["いって きます！", "itte kimasu!", "I’m off!", "hopUp", "行ってきます！"]],
  f2: [["おちゃ、どう？", "ocha, dou?", "Some tea?", "tilt", "お茶、どう？"], ["あちち！", "achichi!", "Hot, hot!", "hopUp"]],
  f3: [["しゅっぱつ しんこう！", "shuppatsu shinkou!", "And we’re off!", "hopUp", "出発進行！"], ["じかん どおり。", "jikan doori", "Right on time", "tilt", "時間どおり。"]],
  k0: [["にゃー", "nyaa", "Meow", "hopUp"], ["ごろごろ", "gorogoro", "Purr", "sway"]],
  k1: [["ケロケロ", "kerokero", "Ribbit", "leap"], ["ゲコゲコ", "gekogeko", "Croak", "puff"]],
  k2: [["ガオー！", "gaoo", "Roar!", "puff"], ["ぐうぐう", "guuguu", "Snore", "nod"]],
  k3: [["ホーホー", "hoohoo", "Hoot", "owlTilt"], ["ほほう", "hohou", "Oh, I see", "nod"]]
};
const taps = {};
function yelp(stage, words, ms = 2600) {
  stage.querySelectorAll(".yelp").forEach(old => old.remove());
  stage.insertAdjacentHTML("beforeend", `<div class="yelp" role="status">${bubble(words)}</div>`);
  const mine = stage.lastElementChild;
  setTimeout(() => mine.remove(), ms);
}
function replay(el, move) {
  el.classList.remove(...el.classList.contains("moving") ? ["moving", el.dataset.move] : ["moving"]);
  void el.getBoundingClientRect();
  el.dataset.move = move;
  el.classList.add("moving", move);
}
function poke(button) {
  const who = button.dataset.poke, list = REACTIONS[who], line = list[(taps[who] = (taps[who] || 0) + 1) % 2 ? 0 : 1];
  const stage = button.parentElement, friend = who[0] === "f";
  yelp(stage, line);
  if (friend) {
    button.innerHTML = personArt(+who[1], "happy");
    clearTimeout(button.calmDown);
    button.calmDown = setTimeout(() => { button.innerHTML = personArt(+who[1], button.dataset.mood); }, 2600);
  }
  replay(friend ? button.firstElementChild : stage.querySelector(".keeper"), line[3]);
  // Don't talk into an open microphone.
  if (!ear) speak(line[4] || line[0]);
}
app.addEventListener("click", e => {
  const button = e.target.closest("[data-poke]");
  if (button) poke(button);
});
// A stall with a keeper you can tap.
const keeperStage = (k, mood) => `<div class="keeperStage">${stallScene(k, mood)}<button class="poke" data-poke="k${k}" aria-label="Say hi to ${STALLS[k].keeper}"></button></div>`;

// ---------- the stamp ----------
// The cherry blossom stamps Japanese teachers use, best mark first.
const PRAISE = {
  3: { columns: ["たいへん", "よくでき", "ました"], ro: "Taihen yoku dekimashita", en: "Excellent work" },
  2: { columns: ["よくでき", "ました"], ro: "Yoku dekimashita", en: "Well done" },
  1: { columns: ["がんばり", "ました"], ro: "Ganbarimashita", en: "You worked hard" }
};
function hanko(mark) {
  const p = PRAISE[mark], wide = p.columns.length > 2, size = wide ? 17 : 19, words = p.columns.join("");
  const petals = (grow, color) => [0, 1, 2, 3, 4].map(k => `<ellipse transform="rotate(${72 * k})" cy="-31" rx="${23 + grow}" ry="${25 + grow}" fill="${color}"/>`).join("");
  // Tiny gaps, where the pad was a little dry.
  const dry = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 47 + 13) % 116 - 58}" cy="${(i * i * 11 + 29 * i) % 116 - 58}" r="${.5 + i % 4 * .3}"/>`).join("");
  const text = p.columns.map((c, x) => [...c].map((ch, y) => `<text x="${((p.columns.length - 1) / 2 - x) * (size + 3)}" y="${((y - ([...c].length - 1) / 2) * size + size * .36).toFixed(1)}">${ch}</text>`).join("")).join("");
  return `<button class="hanko" data-say="${words}" aria-label="${p.ro}. ${p.en}. Hear it">
    <svg viewBox="-60 -60 120 120" aria-hidden="true"><defs>
      <mask id="petalRing" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120">${petals(2.5, "#fff")}${petals(-1, "#000")}<circle r="26" fill="#000"/></mask>
      <mask id="dryInk" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120"><path fill="#fff" d="M-60-60H60V60H-60Z"/>${dry}</mask></defs>
      <g mask="url(#dryInk)" fill="#d3362c"><path mask="url(#petalRing)" d="M-60-60H60V60H-60Z"/>
        <g lang="ja" font-size="${size}" font-weight="700" text-anchor="middle" font-family="'Noto Serif CJK JP','Noto Serif JP',serif">${text}</g></g></svg>
    <span><b>${p.ro}</b><small>${p.en}</small></span></button>`;
}
// The reward plays first, then the stamp comes down.
function landStamp(aloud) {
  const stamp = $(".hanko");
  if (!stamp) return;
  setTimeout(() => {
    if (!stamp.isConnected) return;
    if (!calm()) effects.play("stamp");
    if (aloud) setTimeout(() => { if (stamp.isConnected) speak(stamp.dataset.say); }, 260);
  }, 1000);
}
