"use strict";

// Daily rewards follow the device's local date. A carriage can stay in progress
// overnight. The first completed case of the new day earns that day's bonus.
function railDay(date=new Date()) {
  return date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate();
}
function railFeatured(date=new Date()) {
  const days=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
  return days%RAIL_CASES.length;
}
function railBook(save=S) {
  return save.rail || {stamps:RAIL_CASES.map(()=>0),last:0,paint:0,trip:null};
}
function stampsOwned(save=S) {
  return railBook(save).stamps.filter(Boolean).length;
}
function expressSummary() {
  if (!S.learned) return "Finish First Voices to board";
  const r=railBook();
  if (r.trip) return "Resume · "+RAIL_CASES[r.trip.id].title;
  return stampsOwned()+"/6 stamps · "+(r.last<railDay() ? "Daily bonus +25 XP" : "Play another mystery");
}

// Device saves resume the exact question. An imported backup resumes the case,
// restarting only an unfinished duel, just like the other adventure backups.
function restoreExpress(to,from) {
  if (!to.learned || !from.rail) return;
  const r=from.rail, book=railBook(to);
  to.rail=book;
  if (Array.isArray(r.stamps)) book.stamps=RAIL_CASES.map((_,i)=>whole(r.stamps[i],3));
  book.paint=whole(r.paint,Math.floor(stampsOwned(to)/2));
  const last=whole(r.last,99991231);
  const d=new Date(Math.floor(last/10000),Math.floor(last/100)%100-1,last%100);
  book.last=railDay(d)===last ? last : 0;
  const x=r.trip;
  if (!x || !Number.isInteger(x.id) || !RAIL_CASES[x.id] || !Number.isInteger(x.roll) ||
      x.roll<0 || x.roll>=RAIL_ROLLS || ![0,1].includes(x.first) ||
      !["ask","clue","fight","lost","won","ask2","clue2","match"].includes(x.stage)) return;
  book.trip={id:x.id,roll:x.roll,first:x.first,stage:x.stage==="fight"?"clue":x.stage,
    stumble:x.stumble===true,excluded:whole(x.excluded,7)&~(1<<railPuzzle(x.roll).owner),
    fight:null,weak:Array.isArray(x.weak) ? [...new Set(x.weak.filter(k=>Number.isInteger(k) && k>=0 && k<to.learned*5))] : []};
}
function railHeading(t) {
  const step=["ask","clue"].includes(t.stage) ? 0 : ["fight","won","lost"].includes(t.stage) ? 1 :
    t.stage==="match" ? 3 : 2;
  return `<div class="railSteps">${["Clue 1","Battle","Clue 2","Owner"].map((s,j)=>
    `<span class="${j===step?"here":j<step?"past":""}">${s}</span>`).join("")}</div>`;
}
const railStars=n=>`<span class="railStars" aria-label="${n} of 3 stars">${"★".repeat(n)}<span>${"☆".repeat(3-n)}</span></span>`;

function express() {
  if (!S.learned) return village();
  const r=railBook(), t=r.trip, count=stampsOwned(), today=railFeatured(), id=t?t.id:today;
  const c=RAIL_CASES[id];
  const stamps=RAIL_CASES.map((a,i)=>`<button data-stamp="${i}" class="stampSlot ${r.stamps[i]?"stamped":""}">
    ${railStamp(i)}<b>${a.station}</b>${r.stamps[i]?railStars(r.stamps[i]):"<small>Play case</small>"}</button>`).join("");
  const paints=RAIL_PAINTS.map(([name,color],i)=>`<button data-paint="${i}" style="--coat:${color}"
    aria-label="${name} · ${2*i} stamps" aria-pressed="${i===r.paint}" ${i*2>count?"disabled":""}>
    <i></i><small>${i*2>count?2*i+" stamps":name}</small></button>`).join("");
  show(express,village,header("Lantern Express")+railScene()+
    `<button id="railStart" class="railTicket">
      <span><small>${t?"In progress":"Today’s case"} · ${c.station}</small><b>${c.title}</b>
      <small>${r.last<railDay() ? "First case today · +25 XP" : "Daily bonus collected"}</small></span>
      <strong>${t?"Resume":"Board"} ›</strong></button>
    ${t?railHeading(t):'<p class="railIntro">Question two witnesses, battle the Ticket Moth and find a lost item’s owner.</p>'}
    <div class="railSection"><b>Station stamps</b><small>${count}/6 · Pick any case</small></div>
    <div class="stampBook">${stamps}</div>
    <div class="railSection"><b>Train color</b><small>${RAIL_PAINTS[r.paint][0]}</small></div>
    <div class="railPaint">${paints}</div>
    <details class="fieldGuide"><summary>Rewards and replays</summary>
      <p>Get 15 XP for each new stamp, plus 25 XP for your first solved case each local day. Every two stamps unlock a train color.</p>
      <p>Earn a star for solving the case, one for finding the owner on your first try and one for winning the battle without a miss or defeat. Your best score stays in the book.</p>
      <p>Replays shuffle the clues and seats. The Ticket Moth favors words that need work. It leaves your review dates alone.</p></details>`);
  $("#railStart").onclick=()=>t ? continueRail(t) : railDesk(id);
  app.querySelectorAll("[data-stamp]").forEach(b=>b.onclick=()=>{
    const i=+b.dataset.stamp;
    if (!t) return railDesk(i);
    if (t.id===i) return continueRail(t);
    show(express,express,header("Switch cases?")+railScene()+
      `<p>Starting <b>${RAIL_CASES[i].title}</b> will end your unfinished case, <b>${c.title}</b>. You’ll keep your stamps and XP.</p>
      <div class="stack"><button class="btn" id="keepTrip">Continue ${c.title}</button>
      <button class="btn alt" id="replaceTrip">End case and switch</button></div>`);
    $("#keepTrip").onclick=()=>continueRail(t);
    $("#replaceTrip").onclick=()=>{r.trip=null; persist(); railDesk(i);};
  });
  app.querySelectorAll("[data-paint]").forEach(b=>b.onclick=()=>{
    const k=+b.dataset.paint;
    if (k*2>count || k===r.paint) return;
    S.rail=r; r.paint=k; persist(); effects.play("equip"); express();
  });
}
function railDesk(id) {
  const c=RAIL_CASES[id], r=railBook();
  const choices=c.pair.map((index,j)=>{
    const p=RAIL_CLUES[index];
    return `<button data-witness="${j}" class="railPerson">
      ${railFace(index)}<span><b>${p.name} · ${p.role}</b><small>${p.topic}</small></span>
      <em>${j ? "+1 combo" : "Shield"}</em></button>`;
  }).join("");
  show(railDesk,express,header(c.station)+railScene()+
    `<section class="railStory"><h2>${c.title}</h2><p>${c.lead}</p></section>
    <b>Who will you ask first?</b>
    <p class="railIntro">Your first witness gives you a battle bonus. Reach the next car to hear the other clue.</p>
    <div class="stack">${choices}</div>${gearLink(null)}
    <small class="center dim">${r.stamps[id]?"Best · "+r.stamps[id]+"/3 stars":"New stamp · +15 XP"}</small>`);
  tellStory();
  $("#loadout").onclick=()=>equipment(()=>railDesk(id));
  app.querySelectorAll("[data-witness]").forEach(b=>b.onclick=()=>{
    if (r.trip || !b.isConnected) return;
    S.rail=r;
    r.trip={id,first:+b.dataset.witness,roll:Math.floor(Math.random()*RAIL_ROLLS),stage:"ask",
      stumble:false,excluded:0,weak:[],fight:null};
    effects.play("depart");
    railAdvance(r.trip,"ask");
  });
}
function railAdvance(t,stage) {
  if (railBook().trip!==t) return;
  t.stage=stage;
  persist();
  continueRail(t);
}
function continueRail(t) {
  if (railBook().trip!==t) return express();
  switch (t.stage) {
    case "ask": case "ask2": case "clue": case "clue2": return railInterview(t);
    case "fight": return duel(0,t.fight,()=>endRailFight(t));
    case "won": case "lost": return railDebrief(t);
    case "match": return matchPassenger(t);
  }
}
function railInterview(t,wrong=0) {
  const second=t.stage.endsWith("2"), got=t.stage.startsWith("clue");
  const slot=second ? 1-t.first : t.first;
  const index=RAIL_CASES[t.id].pair[slot], p=RAIL_CLUES[index], puzzle=railPuzzle(t.roll);
  if (!got && !wrong && storyCheck(p.topic,WITNESS_WORDS[index],
    [replyData("rail"+index+"0")],()=>railInterview(t),express)) return;
  const options=puzzle.prompts[slot].map(k=>({reply:"rail"+index+k,number:k}));
  const mistake=p.questions[wrong];
  const line=storyLine(got ? p.answers[puzzle.facts[slot]][0] : wrong ? mistake[4] : p.intro);
  const intro=`<div class="crewScene">${railScene("window")}${railFace(index)}
    <span class="speaker">${p.role}</span></div>`;
  const prompt=got ? `<b class="railTask">Clue saved · ${p.topic}</b>` :
    wrong ? `<p class="railTask">You asked “${mistake[2]}”</p>` : `<b class="railTask">${p.ask}</b>`;
  const next=got ? `<p class="railIntro">${second?"Both clues are in your notebook. Find the passenger who matches both.":
    "A moth is eating the tickets between cars. Beat it to reach the next witness."}</p>
    ${second?"":`<p class="reward">${t.first?"Start with 1 extra combo":"Start with a shield"}</p>`}
    <button id="railNext" class="btn">${second?"Find the owner":"Battle the Ticket Moth"}</button>` :
    wrong ? `<p class="railTip">${mistake[5]}</p><button id="railAgain" class="btn">Try again</button>` : responsePanel(options);
  show(railInterview,express,header(p.name)+railHeading(t)+intro+prompt+speechBubble(line)+next);
  presentLine(line);
  if (wrong) $("#railAgain").onclick=()=>railInterview(t);
  else if (got) $("#railNext").onclick=()=>second ? railAdvance(t,"match") : startRailFight(t);
  else {
    const panel=$("#sayToFriend");
    $(".cue").textContent="Ask in Japanese or tap Show choices.";
    bindResponses(options,line,j=>{
      if (!panel.isConnected) return;
      const k=options[j].number;
      if (k) { effects.play("retry"); return railInterview(t,k); }
      effects.play("correct");
      railAdvance(t,second?"clue2":"clue");
    });
  }
}
function matchPassenger(t,wrong=-1) {
  const c=RAIL_CASES[t.id], puzzle=railPuzzle(t.roll);
  const notes=c.pair.map((index,k)=>{
    const p=RAIL_CLUES[index], a=storyLine(p.answers[puzzle.facts[k]][0]);
    return `<div class="railNote"><div><small>${p.name} · ${p.topic}</small>
      <b lang="ja">${a.ja}</b><small>${a.ro}</small><span class="translation" hidden>${a.en}</span></div>
      <button class="link" data-say="${a.ja}">Replay</button></div>`;
  }).join("");
  const seats=puzzle.seats.map((row,j)=>{
    const labels=row.map((v,k)=>RAIL_CLUES[c.pair[k]].answers[v][1]);
    return `<button data-seat="${j}" class="railPerson" ${t.excluded&(1<<j)?"disabled":""}>
      ${railFace(j+4)}<span><b>Seat ${"ABC"[j]}</b><small>${labels.join(" · ")}</small></span>
      <em>${t.excluded&(1<<j)?"Ruled out":"Choose"}</em></button>`;
  }).join("");
  const hint=wrong<0 ? "Use both clues." : "Check the "+RAIL_CLUES[c.pair[puzzle.seats[wrong][0]===puzzle.facts[0]?1:0]].topic.toLowerCase()+" again.";
  show(matchPassenger,express,header("Find the owner")+railHeading(t)+
    `<div class="railNotes">${notes}<button class="link" id="translateNotes" aria-expanded="false">Show English</button></div>
    <p class="railTask">You found ${c.item}. Who lost it?</p><p class="railIntro" role="status">${hint}</p>
    <div class="stack">${seats}</div>`);
  $("#translateNotes").onclick=()=>{
    const on=$(".translation").hidden;
    app.querySelectorAll(".translation").forEach(a=>a.hidden=!on);
    $("#translateNotes").textContent=on?"Hide English":"Show English";
    $("#translateNotes").setAttribute("aria-expanded",String(on));
  };
  app.querySelectorAll("[data-seat]").forEach(b=>b.onclick=()=>{
    if (!b.isConnected || t!==railBook().trip) return;
    const k=+b.dataset.seat;
    if (k===puzzle.owner) return solveRail(t);
    t.excluded|=1<<k; persist(); effects.play("retry");
    matchPassenger(t,k);
  });
}
function solveRail(t) {
  const r=railBook();
  if (r.trip!==t || t.stage!=="match") return;
  const id=t.id,c=RAIL_CASES[id], line=storyLine(c.thanks);
  const stars=1+Number(!t.stumble)+Number(!t.excluded), old=r.stamps[id];
  const day=railDay(), daily=r.last<day, xp=(daily?25:0)+(old?0:15);
  r.stamps[id]=Math.max(stars,old);
  if (daily) r.last=day;
  r.trip=null;
  if (xp) gain(xp,"win");
  else {markPractice();persist();effects.play("bond");}
  const count=stampsOwned(), paint=!old && count%2===0 ? RAIL_PAINTS[count/2][0] : "";
  show(solveRail,express,header("Case solved")+railScene()+
    `<div class="railMedal">${railStamp(id)}<div><h2 class="result">${c.station}</h2>
    ${railStars(stars)} <small>${old ? stars>old?"New best":"Best "+r.stamps[id]+"/3" : "New stamp"}</small></div></div>
    ${speechBubble(line)}<p class="railStory">${c.end}</p>
    <div class="railReview">${t.stumble?"Missed a move":"Clean battle"} · ${t.excluded?"Needed another guess":"First guess correct"}</div>
    <p class="center reward">${xp ? "+"+rollUp(xp)+" XP" : "Practice complete"}${daily?" · Daily bonus included":""}</p>
    ${paint ? `<p class="center">New train color · ${paint}</p>` : ""}
    <button class="btn" id="railHome">Stamp book · ${count}/6</button>`);
  if (!old) leaves(c.station);
  presentLine(line);
  $("#railHome").onclick=express;
}

// The moth lives on the train. Its word bag, action, perks and weak words must
// never overwrite a saved map encounter or reschedule a player's reviews.
const TRAIN_NODE=5;
const MOTH_PATTERNS=[
  ["drift","chime","nip","wind","rush"],
  ["chime","drift","wind","rush","nip"],
  ["nip","wind","rush","drift","chime"],
  ["steal","nip","drift","wind","rush"],
  ["drift","veil","wind","rush","chime"],
  ["ice","drift","nip","chime","rush"]
];
function startRailFight(t) {
  if (t!==railBook().trip || t.fight || !["clue","lost"].includes(t.stage)) return;
  const f=t.fight=newDuel(0,TRAIN_NODE,t);
  f.combo+=t.first;
  f.shield=!t.first;
  f.route=t.id;
  f.echoes=shuffle(Array.from({length:S.learned},(_,i)=>i));
  f.lessons=shuffle(f.echoes);
  railAdvance(t,"fight");
}
function endRailFight(t) {
  const f=t.fight;
  if (!f || t!==railBook().trip) return;
  t.stumble=t.stumble || !f.hearts || !!f.missed.length;
  t.fight=null;
  effects.play(f.hearts?"win":"retreat");
  railAdvance(t,f.hearts ? "won" : "lost");
}
function railDebrief(t) {
  const won=t.stage==="won";
  const words=t.weak.map(k=>`<button class="link" data-say="${esc(WORDS[k].ja)}">${esc(WORDS[k].ja)}</button> ${esc(WORDS[k].ro)} · ${esc(WORDS[k].en)}`);
  const next=RAIL_CLUES[RAIL_CASES[t.id].pair[1-t.first]];
  show(railDebrief,express,header("Ticket Moth")+railHeading(t)+railScene(won?"train":"moth")+
    `<section class="railStory"><h2>${won?"The aisle is clear":"A ticket in tatters"}</h2>
      <p>${won?"The moth folds its wings into a tiny ticket and slips out the window. "+next.name+" waves from the next car.":
      "The conductor hands you a fresh ticket. Keep your first clue and try again with full hearts."}</p></section>
      ${words.length ? `<div class="railNotes"><b>Words to revisit</b><p>${words.join("<br>")}</p></div>` : ""}
      <button id="railNext" class="btn">${won?"Ask "+next.name:"Retry battle"}</button>`);
  tellStory();
  $("#railNext").onclick=()=>won ? railAdvance(t,"ask2") : startRailFight(t);
}

const ECHO_READINGS=[
  "Douzo.","Kochira wa donata desu ka?","Ocha desu ka, mizu desu ka?","Gochuumon wa?",
  "Dou shimashita ka?","Eki wa migi desu ka, hidari desu ka?","Nanban desu ka?","Gohan wa dou desu ka?",
  "Wakarimashita ka?","Jaa, mata ashita.","Nani o osagashi desu ka?","Doko de orimasu ka?",
  "Osusume wa udon desu.","Ocha wa ikutsu desu ka?","Oshiharai wa?","Ohashi wa irimasu ka?",
  "Goyoyaku wa arimasu ka?","Ohiru ni shimashou.","Tsugi wa Shinjuku desu.","Nani o nakushimashita ka?"
];
const ECHO_MEANINGS=[
  "Thank you.","They’re a friend.","Tea, please.","Water, please.","Where is the shop?",
  "It’s on the left.","Number three.","It’s delicious.","I don’t understand.","See you tomorrow.",
  "Where is the boarding area?","I’m getting off at the next stop.","Udon, please.","Two, please.",
  "Cash, please.","No, I don’t need any.","I have a reservation.","What time does lunch start?",
  "Once more, please.","I lost my mobile phone."
];
function railEcho(i) {
  const s=SCENES[i];
  return {...s,reading:ECHO_READINGS[i],en:ECHO_MEANINGS[i],prompt:s.task};
}
function railUltimate(turn,attack) {
  const [text,prompt,key]=(attack ? [
    ["今、行きますか？|Ima, ikimasu ka?|Shall we go now?","Ask the conductor to wait a moment.","wait"],
    ["もういいですか？|Mou ii desu ka?|Ready now?","Suggest going now.","now"]
  ] : [
    ["切符を見せてください。|Kippu o misete kudasai.|Please show me your ticket.","Hand your ticket over. Say “Here you go.”","you"],
    ["はい、どうぞ。|Hai, douzo.|Here it is.","The conductor hands it back. Thank them.","thanks"]
  ])[turn];
  const line=storyLine(text);
  const reply=key==="thanks" ? TRAILS[0].turns[2] : replyData(key);
  if (key==="you") reply.en="Here you go.";
  return {...reply,line:line.ja,reading:line.ro,prompt};
}
