"use strict";

// Scrolling text, screen changes and rewards. All of it is decoration: a tap
// finishes the text at once, no button waits for it, and Reduce motion skips it.
const calm = () => S.still || matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- text that writes itself ----------
let typing = [];

// Longer rests after a full stop make a line sound spoken.
function beat(c) {
  if (/[。.!?！？…]/.test(c)) return 280;
  if (/[、,;:]/.test(c)) return 130;
  return /[\u3040-\u30ff\u4e00-\u9fff]/.test(c) ? 85 : 24;
}

// The whole text takes up its space from the start, so nothing jumps as it appears.
function typeOut(el, done) {
  if (!el) return;
  if (calm()) { if (done) done(); return; }
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) if (walk.currentNode.data.trim()) nodes.push(walk.currentNode);
  const parts = nodes.map(node => {
    const box = document.createElement("span"), said = document.createTextNode(""), rest = document.createElement("span");
    const chars = [...node.data];
    rest.className = "unsaid";
    rest.textContent = node.data;
    node.replaceWith(box);
    box.append(said, rest);
    return { node, box, said, rest, chars, at: 0 };
  });
  el.setAttribute("aria-busy", "true");   // screen readers wait for the full line
  const job = { el, last: 0, wait: 120 };
  job.finish = () => {
    cancelAnimationFrame(job.frame);
    typing = typing.filter(t => t !== job);
    parts.forEach(p => p.box.replaceWith(p.node));
    el.removeAttribute("aria-busy");
    if (done && el.isConnected) done();
  };
  const step = now => {
    if (!el.isConnected || calm()) return job.finish();
    job.wait -= job.last ? Math.min(100, now - job.last) : 0;
    job.last = now;
    while (job.wait <= 0) {
      const part = parts.find(p => p.at < p.chars.length);
      if (!part) return job.finish();
      job.wait += beat(part.chars[part.at++]);
      part.said.data = part.chars.slice(0, part.at).join("");
      part.rest.textContent = part.chars.slice(part.at).join("");
    }
    job.frame = requestAnimationFrame(step);
  };
  typing.push(job);
  job.frame = requestAnimationFrame(step);
}
function finishTyping(jobs = typing) {
  const busy = jobs.length > 0;
  jobs.slice().forEach(t => t.finish());
  return busy;
}
// A tap on the page finishes the text. A tap on a button does its own job first,
// so a reply that moves on doesn't set off the line it just skipped.
document.addEventListener("click", e => {
  const crawl = e.target.closest(".crawl:not(.done)");
  if (crawl) crawl.classList.add("done");
  if (e.target.closest("button, a, input, summary")) {
    const before = typing.slice();
    if (before.length) setTimeout(() => finishTyping(before.filter(t => typing.includes(t))));
  } else e.skippedText = finishTyping();
}, true);

// A story window. Tap once to finish the text, and again to go on.
const tale = (text, cue) => `<div class="tale"><p>${esc(text)}</p>${cue ? '<i class="goOn" aria-hidden="true"></i>' : ""}</div>`;
function tellTale(next) {
  const box = $(".tale");
  if (!box) return;
  typeOut(box.querySelector("p"), () => box.classList.add("told"));
  if (next) box.onclick = e => { if (!e.skippedText) next(); };
}

// ---------- screen changes ----------
// Forward slides in from the right, back from the left. A new question on the
// same screen doesn't slide.
function enterScreen(from, fn, up, oldUp) {
  app.dataset.enter = !from || from === fn ? "" : up === null || fn === oldUp ? "back" : "fwd";
  if (calm()) return;
  app.querySelectorAll("[data-count]").forEach(el => {
    const end = +el.dataset.count, start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / 750);
      el.textContent = Math.round(end * (1 - (1 - p) ** 3));
      if (p < 1 && el.isConnected && !calm()) requestAnimationFrame(tick); else el.textContent = end;
    };
    if (end > 0) requestAnimationFrame(tick);
  });
}
const rollUp = n => `<span data-count="${n}">${n}</span>`;

// Brush each glyph on in turn.
const ink = ja => [...ja].map((c, i) => `<span class="ink" style="--i:${i}">${c}</span>`).join("");

// Kotonoha means "leaves of words". Some of the leaves carry the glyphs you brought back.
function leaves(words = "") {
  if (calm()) return;
  const glyphs = shuffle([...words.replace(/[\s、。？！]/g, "")]);
  const old = document.getElementById("leaves");
  if (old) old.remove();
  const layer = document.createElement("div");
  layer.id = "leaves";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 22; i++) {
    const leaf = document.createElement("i"), glyph = i % 3 === 0 && glyphs.length ? glyphs[i / 3 % glyphs.length] : "";
    if (glyph) { leaf.className = "word"; leaf.lang = "ja"; leaf.textContent = glyph; }
    leaf.style.cssText = `left:${(i * 41 + Math.random() * 12) % 96}%;--sway:${Math.random() * 90 - 45}px;--turn:${Math.random() * 540 - 270}deg;` +
      `animation-delay:${(Math.random() * .9).toFixed(2)}s;animation-duration:${(2 + Math.random() * 1.3).toFixed(2)}s;` +
      (glyph ? "" : `background:${["#ef8a4c", "#ffd36a", "#8fd3a5", "#f3b6a0"][i % 4]}`);
    layer.append(leaf);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 4400);
}

// ---------- combat ----------
// Your word flies at the enemy, then the blow lands. Results never wait for it.
function impact(kind, word, damage = 1) {
  const art = $(".vista, .hush");
  if (!art) return;
  const x = art.classList.contains("vista") ? 170 : 100;
  const slash = '<path class="slash" d="M-68 39Q-8-8 70-38Q-28 14-68 39" fill="#fffcdf" stroke="#ffdf97" stroke-width="2"/>';
  const guard = '<path class="ward" d="M0-42L36-28Q40 20 0 45Q-40 20-36-28Z" fill="#50afc6" fill-opacity=".38" stroke="#b4ffff" stroke-width="4"/>';
  const bits = Array.from({length: 9}, (_, i) => `<g transform="rotate(${40*i})"><path class="spark" d="M-2-2L0-10 2-2 0 3Z"/></g>`).join("");
  const thrown = word ? `<text class="thrown" lang="ja" text-anchor="middle" y="8" style="font-size:${Math.min(30, (x === 170 ? 250 : 150) / [...word].length).toFixed(1)}px">${esc(word)}</text>` : "";
  // Battles from 1.6 on already show their own damage number.
  const tally = $(".battlefield") ? ["", "", 0] : { hit: ["−" + damage, "#fff4cb", 34], hurt: ["♥ −1", "#ff9d8f", -30], block: ["Blocked", "#b4ffff", 0] }[kind];
  art.insertAdjacentHTML("beforeend", `${kind === "hurt" ? '<path class="pain" d="M0 0H340V156H0Z" fill="#d4402f"/>' : ""}
    <g transform="translate(${x} 76)" class="impact" fill="${kind === "block" ? "#aafaff" : "#ffe085"}">
    ${kind === "hurt" ? "" : (kind === "hit" ? slash : guard) + bits}${kind === "hit" ? thrown : ""}
    <text class="tally" text-anchor="middle" x="${tally[2]}" y="-14" fill="${tally[1]}">${tally[0]}</text></g>`);
  if (kind === "hurt") {
    const hearts = $(".hearts");
    if (hearts) hearts.classList.add("lost");
    art.classList.add("lunge");
  }
}
function combatEffect(kind, word) {
  // Hold the sound until the word lands.
  if (kind !== "hit" || calm()) effects.play(kind);
  else { const now = screen; setTimeout(() => { if (screen === now && $(".impact")) effects.play("hit"); }, 230); }
  impact(kind, word);
}
