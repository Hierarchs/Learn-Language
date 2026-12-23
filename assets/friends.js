"use strict";

// Only canonical choices are saved. Never store microphone transcripts or pass
// arbitrary text from a backup into a conversation.
const friendRank = ["New face","Acquaintance","Friend","Close friend"];
function friendOpen(i, save=S) {
  if (!i) return save.learned >= 1;
  const trail = save.trails && save.trails[TRAILS[i-1].id];
  return save.learned >= TRAILS[i-1].lesson && !!trail && trail.won.includes(3);
}
function friendRecord(i, save=S) {
  return (save.friends && save.friends[FRIENDS[i].id]) || {done:[]};
}
function lanternCount(save=S) {
  return FRIENDS.filter((_,i) => friendRecord(i,save).done.length === 3).length;
}
function restoreFriends(to, from) {
  to.friends = {};
  to.recallReplies = from.recallReplies === true;
  FRIENDS.forEach((p,i) => {
    const old = friendRecord(i,from);
    if (!friendOpen(i,to) || !Array.isArray(old.done)) return;
    const done = [];
    for (const pair of old.done.slice(0,3)) {
      if (typeof pair !== "string" || !/^[01]{2}$/.test(pair)) break;
      done.push(pair);
    }
    const r = to.friends[p.id] = {done};
    if (done.length < 3 && (old.pending===0 || old.pending===1)) r.pending = old.pending;
  });
  if (lanternCount(to)===4 && ["thanks","tomorrow"].includes(from.festival)) to.festival = from.festival;
}

function rememberedScene(i, n, done) {
  const path = done[n];
  return friendStories(i,done)[n].paths[+path[0]].ends[+path[1]];
}
function friendContext() {
  // Only include authored story details. Hana's other quests keep their own setting.
  const memories = FRIENDS.map((p,i) => {
    const d = friendRecord(i).done;
    if (!d.length) return "";
    const note = rememberedScene(i,d.length-1,d).memory;
    return p.name + " (" + friendRank[d.length] + "). " + note;
  }).filter(Boolean);
  if (S.festival) memories.push(S.festival === "thanks" ? "At the festival the learner thanked everyone." : "At the festival the learner promised to see everyone tomorrow.");
  return memories.length ? "Village memories. You are Hana. Mention one only if it fits the scene. " + memories.join(" ") : "";
}
function friendSummary() {
  if (!S.learned) return "Finish First Voices to meet Hana";
  if (lanternCount()===4) return S.festival ? "Festival memories · All 4 keepsakes" : "The lantern festival is ready";
  const i = FRIENDS.findIndex((_,k) => friendOpen(k) && friendRecord(k).done.length < 3);
  if (i === -1) return "Rescue more travellers in Adventures";
  const r = friendRecord(i);
  return (r.pending !== undefined ? "Continue with " : "Visit ") + FRIENDS[i].name + " · " + lanternCount() + "/4 lanterns";
}
function friendHearts(n) {
  return `<span class="bondHearts" aria-label="${n} of 3 friendship hearts">${[0,1,2].map(k=>`<i class="${k<n?"bonded":""}"></i>`).join("")}</span>`;
}

function friends() {
  if (!friendOpen(0)) return village();
  const count = lanternCount();
  const ready = count===4;
  const rows = FRIENDS.map((p,i) => {
    const open=friendOpen(i), r=friendRecord(i), n=r.done.length;
    const label = !open ? "Rescue at " + TRAILS[i-1].places[3] :
      n === 3 ? p.keepsake + " · Journal" : (r.pending !== undefined ? "Resume · " : "") + friendStories(i,r.done)[n].title;
    return `<button class="personRow ${open ? "" : "away"}" data-person="${i}" style="--tint:${p.hue}">
      <span class="bust">${personArt(i,n === 3 ? "happy" : "calm")}</span>
      <span class="personInfo"><b>${p.name} <small>${p.role}</small></b>
      <span>${open ? friendHearts(n) : esc(p.home)}</span>
      <small>${esc(label)}</small></span><span aria-hidden="true" class="personGo">›</span></button>`;
  }).join("");
  show(friends,village,header("Friendships") +
    `<div class="festivalPanel"><div class="row"><b class="grow">Lantern festival</b><small>${count}/4 lit</small></div>
      <div class="paperLights">${FRIENDS.map((p,i)=>lantern(i,friendRecord(i).done.length===3)).join("")}</div>
      ${ready ? `<button id="festival" class="btn">${S.festival ? "Revisit the festival" : "Light the night"}</button>` :
        '<div class="small">Finish a friend’s three stories to light their lantern.</div>'}</div>
      <div class="stack people">${rows}</div>`);
  app.querySelectorAll("[data-person]").forEach(b => b.onclick = () => {
    const i=+b.dataset.person;
    if (friendOpen(i)) return friendProfile(i);
    if (i && trailOpen(i-1)) return trailMap(i-1);
    expeditions();
  });
  if ($("#festival")) $("#festival").onclick = festivalNight;
}

function friendProfile(i, up=friends) {
  if (!friendOpen(i)) return up();
  const r=friendRecord(i), n=r.done.length, p=FRIENDS[i], stories=friendStories(i,r.done);
  const revisit = () => friendProfile(i,up), arriving = screen===friends || screen===talk;
  const past=r.done.map((pair,j) => {
    const moment=rememberedScene(i,j,r.done);
    return `<details class="memory"><summary>${j+1} · ${esc(stories[j].title)}</summary>
      <p>${esc(moment.memory)}</p>
      <p class="small dim">Explore another ending. Your original memory stays here.</p>
      <button class="link" data-revisit="${j}">Replay story</button></details>`;
  }).join("");
  show(friendProfile,up,header(p.name,friendHearts(n)) + friendStage(i,n === 3 ? "happy" : "calm") +
    `<section class="biography"><div class="row"><b class="grow" lang="ja">${p.kana}</b><small>${friendRank[n]}</small></div>
    <p>${esc(p.bio)}</p></section>
    ${n<3 ? `<button id="visit" class="btn">${r.pending!==undefined ? "Continue" : "Start"} · ${esc(stories[n].title)}</button>` :
      `<div class="keepsake">${lantern(i,true)}<span><b>${p.keepsake}</b><br>${p.name}’s lantern is glowing in the village.</span></div>`}
    ${n===3 ? '<button id="charmRack" class="link">Manage keepsakes</button>' : ""}
    ${past ? `<h2 class="memoryTitle">Memories</h2>${past}` : ""}
    ${i===0 ? '<button id="toHana" class="link">Open Hana’s live chat</button>' : ""}`);
  if (arriving) sayHello();
  if ($("#visit")) $("#visit").onclick = () => visitFriend(i,n,revisit,r.pending);
  if ($("#charmRack")) $("#charmRack").onclick=()=>equipment(revisit,"charm");
  if ($("#toHana")) $("#toHana").onclick = talk;
  app.querySelectorAll("[data-revisit]").forEach(b => b.onclick = () => visitFriend(i,+b.dataset.revisit,revisit));
}

function replyData(key) {
  const [ja,ro,en,alt] = FRIEND_REPLIES[key];
  return {ja,ro,en,alt};
}
function speechBubble(line) {
  return `<section class="speechCard cloth" aria-live="polite">
    <b lang="ja">${esc(line.ja)}</b><div class="speechReading">${esc(line.ro)}</div>
    <div class="speechTools"><button class="link" data-say="${esc(line.ja)}">Replay</button>
    <button class="link" data-say="${esc(line.ja)}" data-rate="0.55">Slowly</button>
    <button class="link showMeaning" aria-expanded="false">Meaning</button></div>
    <div class="translation" hidden>${esc(line.en)}</div></section>`;
}
function presentLine(line) {
  const meaning=$(".showMeaning");
  meaning.onclick=() => {
    const on=$(".translation").hidden;
    app.querySelectorAll(".translation").forEach(t=>t.hidden=!on);
    meaning.setAttribute("aria-expanded",String(on));
    meaning.textContent = on ? "Hide English" : "Meaning";
  };
  // The narrator goes first, then she speaks. A tap or a reply skips ahead.
  const card=$(".speechCard");
  card.classList.add("waiting");
  tellStory(()=>{ card.classList.remove("waiting"); typeOut(card.querySelector("b")); speak(line.ja); });
}
// Scenes that end with a spoken line wait for their story text.
function tellStory(done=()=>{}) {
  const text=[...app.querySelectorAll(".stageText, .gateStory>p:not(.small), .dawnVictory p, .huntBrief>p:not(.small):not(.reward), section.railStory>p")]
    .find(p=>!p.querySelector(".lastLine") && !p.classList.contains("lastLine"));
  if (text) typeOut(text,done); else done();
}
function responsePanel(choices) {
  const options=choices.map(c=>replyData(c.reply));
  return `<div class="responseHeader"><b>Your reply</b>
    <button id="replyMode" class="link small"></button></div>
    <div class="responseChoices">${options.map((a,j)=>`<button class="answerLine" data-response="${j}">
      <span lang="ja">${esc(a.ja)}</span><small>${esc(a.ro)}</small><span class="translation" hidden>${esc(a.en)}</span>
      ${choices[j].bonus ? `<small class="aidEffect">${esc(choices[j].bonus)}</small>` : ""}
    </button>`).join("")}</div>
    <div class="responseFree"><div class="small dim cue">${options.map((a,j)=>esc(a.en)+(choices[j].bonus ? " · "+esc(choices[j].bonus) : "")).join("  /  ")}</div>
      <form id="sayToFriend" class="row"><button class="mic sm" type="button" id="mic" aria-label="Speak your reply">${MIC}</button>
      <input id="friendReply" aria-label="Reply in Japanese" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="160" placeholder="Kana or romaji">
      <button class="link">Send</button></form>
      <div class="small dim" id="note" role="status"></div>
    </div>`;
}
function bindResponses(choices, line, choose) {
  const form=$("#sayToFriend"), field=$("#friendReply"), note=$("#note");
  const sync = () => {
    $(".responseChoices").hidden=!!S.recallReplies;
    $(".responseFree").hidden=!S.recallReplies;
    $("#replyMode").textContent=S.recallReplies ? "Show choices" : "From memory";
    note.textContent= S.quiet ? "Type your reply in Japanese." : "Speak or type, then send your reply.";
  };
  sync();
  app.onmodechange=sync;
  $("#replyMode").onclick=()=>{ stopEar(); S.recallReplies=!S.recallReplies; persist(); sync(); };
  app.querySelectorAll("[data-response]").forEach(b=>b.onclick=()=>choose(+b.dataset.response));
  // Keep speech editable. A guess by the recognizer must not pick a story branch.
  micButton($("#mic"),note,words=>{
    field.value=words[0];
    note.textContent="Check what the mic heard, then tap Send.";
  });
  form.onsubmit=e=>{
    e.preventDefault();
    stopEar();
    const raw=field.value.trim();
    if (!raw) return;
    const j=choices.findIndex(c=>replyMatches(raw,replyData(c.reply)));
    if (j>=0) return choose(j);
    if (trailMatches(raw,TRAILS[2].turns[1])) {
      speak(line.ja,.55);
      note.textContent="Here it is again, a little slower.";
    } else {
      note.textContent="I didn’t catch that. Try another wording or tap Show choices.";
      effects.play("retry");
    }
  };
}

function visitFriend(i,n,up,pick) {
  if (!friendOpen(i)) return up();
  const p=FRIENDS[i], r=friendRecord(i), replay=n<r.done.length;
  const scene=friendStories(i,r.done)[n];
  const path=scene.paths[pick], line=path ? path.line : scene.line;
  const options=path ? path.ends : scene.paths;
  if (!replay && storyCheck(scene.title,options.map(c=>FRIEND_WORDS[c.reply]),
    options.map(c=>replyData(c.reply)),()=>visitFriend(i,n,up,pick),up)) return;
  const last=path ? replyData(path.reply) : null;
  show(visitFriend,up,header(p.name,friendHearts(r.done.length)) +
    friendStage(i,path ? "curious" : "calm",replay ? "Replay" : "Story "+(n+1)+" of 3") +
    `<div class="stageText">${last ? `<span class="lastLine">You · <b lang="ja">${esc(last.ja)}</b> ${esc(last.en)}</span>` : esc(scene.setup)}</div>` +
    speechBubble(line)+responsePanel(options));
  presentLine(line);
  const panel=$("#sayToFriend");
  bindResponses(options,line,j=>{
    if (!panel.isConnected) return;
    if (!replay) {
      if (!S.friends) S.friends={};
      S.friends[p.id]=r;
    }
    if (!path) {
      if (!replay) { r.pending=j; persist(); }
      effects.play("step");
      return visitFriend(i,n,up,j);
    }
    const result=options[j];
    if (!replay) {
      r.done.push(String(pick)+j);
      delete r.pending;
      gain(20,"bond"); leaves(replyData(result.reply).ja);
    } else { effects.play("correct"); markPractice(); persist(); }
    const gift=!replay && r.done.length===3;
    show(visitFriend,up,header(p.name,friendHearts(r.done.length)) + friendStage(i,"happy") +
      `<div class="stageText lastLine">You · <b lang="ja">${esc(replyData(result.reply).ja)}</b> ${esc(replyData(result.reply).en)}</div>` +
      speechBubble(result.line) +
      `<div class="storyEnd"><h2 class="result">${esc(scene.title)}</h2>
      <p>${esc(result.memory)}</p>
      <div class="reward">${replay ? "Replay · Original memory kept" : "+20 XP · "+friendRank[r.done.length]}</div></div>
      ${gift ? `<p class="center small">${p.name} lit a lantern · ${lanternCount()}/4 lit</p>${itemDrop("charm",i)}` : ""}
      <div class="stack"><button class="btn" id="storyNext">${gift && lanternCount()===4 ? "Visit the festival" : "Back to "+p.name}</button>
      <button id="allFriends" class="link">All friends</button></div>`);
    presentLine(result.line);
    bindDrop();
    $("#storyNext").onclick=gift && lanternCount()===4 ? festivalNight : up;
    $("#allFriends").onclick=friends;
  });
}


// The four final decisions determine the details of festival night.
function festivalNight() {
  if (lanternCount()!==4) return friends();
  const finalChoice=i=>friendRecord(i).done[2][0]==="0";
  const details=[
    finalChoice(0) ? "Hana’s paper moon rises over the roofs." : "Hana’s gold stars dance in the wind.",
    finalChoice(1) ? "Ren and his sister wear matching red ribbons." : "A pair of blue ribbons flutter as Ren’s bell rings.",
    finalChoice(2) ? "Yuki serves tea in cups painted with cats." : "Yuki passes around a tray of rabbit cups.",
    finalChoice(3) ? "Sora punches a moon into every ticket." : "Sora showers the square with paper stars."
  ];
  const closing=S.festival;
  const line=storyLine(!closing ? "みんな、そろいましたね。|Minna, soroimashita ne.|Everyone’s here at last." :
    closing==="thanks" ? "こちらこそ、ありがとう！|Kochira koso, arigatou!|We should be thanking you!" :
    "はい、また明日！|Hai, mata ashita!|Yes, see you tomorrow!");
  const choices=[{reply:"thanks"},{reply:"tomorrow"}];
  if (!closing && storyCheck("Lantern festival",[1,47],choices.map(c=>replyData(c.reply)),festivalNight,friends)) return;
  show(festivalNight,friends,header("Lantern festival") +
    `<div class="nightArt">${villageScene(SKIES[3])}<div>${FRIENDS.map((_,i)=>personArt(i,"happy")).join("")}</div></div>
    <p class="stageText">${esc(details.join(" "))}</p>${speechBubble(line)}
    ${closing ? `<div class="storyEnd"><h2 class="result">Four lights in the dark</h2>
      <p>${closing==="thanks" ? "The last lantern carries your thanks across the river." : "You all make plans for breakfast. Mochi gets his own chair."}</p></div>
      <button class="btn" id="nightHome">Back to the village</button>` : responsePanel(choices)}`);
  presentLine(line);
  if (closing) $("#nightHome").onclick=village;
  else bindResponses(choices,line,j=>{
    if (S.festival) return;
    S.festival=choices[j].reply;
    markPractice(); persist(); effects.play("bond");
    festivalNight();
  });
}
