"use strict";

const DAWN_NODE=6;
const dawnBook=(save=S)=>save.dawn || {chapters:[],sun:false,active:null};
const dawnRoad=a=>DAWN[a.chapter].roads[a.road];
const dawnIndex=a=>a.chapter*2+a.road;
const dawnCount=(save=S)=>dawnBook(save).chapters.length;
const dawnTrust=(book=dawnBook())=>book.chapters.filter(c=>c.peace).length;
const dawnPhrases=(book=dawnBook())=>DAWN_LINES.map((_,k)=>k).filter(k=>{
  const c=book.chapters[Math.floor(k/4)];
  return c && c.seen & (1<<(Math.floor(k/2)%2));
});

// Keep only a contiguous story. Importing a backup resets an unfinished fight
// at its guardian. An ordinary app restart resumes even a half-finished reply.
function restoreDawn(to,from) {
  if (!to.learned || !from.dawn) return;
  const src=from.dawn, book=dawnBook(to), valid=v=>v===0 || v===1;
  to.dawn=book;
  if (Array.isArray(src.chapters)) {
    for (const c of src.chapters.slice(0,DAWN.length)) {
      if (!c || !valid(c.road)) break;
      book.chapters.push({road:c.road,peace:c.peace===true,seen:whole(c.seen,3)|(1<<c.road)});
    }
  }
  book.sun=book.chapters.length===DAWN.length && src.sun===true;
  const a=src.active;
  if (!a || !Number.isInteger(a.chapter) || !DAWN[a.chapter] || a.chapter>book.chapters.length ||
      !valid(a.road) || !["gate","battle","lost"].includes(a.stage)) return;
  const weak=Array.isArray(a.weak) ? [...new Set(a.weak.filter(k=>Number.isInteger(k)&&k>=0&&k<to.learned*5))] : [];
  book.active={chapter:a.chapter,road:a.road,weak,fight:null,stage:"gate"};
}

function dawnStatus() {
  const b=dawnBook();
  if (!S.learned) return "Complete First Voices to begin";
  if (b.active) return "Resume · "+dawnRoad(b.active).name;
  if (b.chapters.length===4) return "Four notes found · "+dawnTrust(b)+(dawnTrust(b)===1?" ally":" allies");
  return "Chapter "+(b.chapters.length+1)+" · "+DAWN[b.chapters.length].site;
}
function dawnCard() {
  const n=dawnCount();
  return `<button id="dawn" ${!S.learned?"disabled":""} class="dawnCard">
    ${dawnBell(n)}<span class="grow"><b>The Dawn Bell</b><small>${dawnStatus()}</small></span>
    ${S.learned?'<span aria-hidden="true" class="gearGo">›</span>':""}</button>`;
}
function forkLesson(i) {
  return [DAWN[i].site,FORK_WORDS[i],DAWN[i].roads.map((_,j)=>replyData("door"+i+j))];
}
function guardianLesson(k) {
  const lines=[0,1].flatMap(t=>[DAWN_LINES[2*k+t].ask,replyData("dawn"+(2*k+t))]);
  return [DAWN[k>>1].roads[k%2].name,GUARDIAN_WORDS[k],lines];
}
// Players who finished chapters in 2.3 can study them without replaying or
// losing their ending. Offer only the paths they have actually visited.
function earlierLesson(book) {
  for (const [i,c] of book.chapters.entries()) {
    if (storyMissing(FORK_WORDS[i]).length) return forkLesson(i);
    for (const j of [0,1]) {
      const k=2*i+j;
      if (c.seen & (1<<j) && storyMissing(GUARDIAN_WORDS[k]).length) return guardianLesson(k);
    }
  }
}
function dawnMap() {
  if (!S.learned) return village();
  const b=dawnBook(), n=b.chapters.length, a=b.active;
  const id=a ? a.chapter : Math.min(n,3);
  const progress=DAWN.map((c,j)=>{
    const done=b.chapters[j], on=j===id && (a || n<4), locked=j>n || (a && a.chapter!==j);
    return `<button data-chapter="${j}" class="dawnPoint ${on?"current":done?"found":""}"
        ${locked?"disabled":""}><span>${j+1}</span>${c.site}</button>`;
  }).join("");
  const label=a ? "Resume · "+dawnRoad(a).name : n===4 ? "See your ending" : "Chapter "+(id+1)+" · "+DAWN[id].title;
  const catchUp=earlierLesson(b);
  const pending=a ? GUARDIAN_WORDS[dawnIndex(a)] : FORK_WORDS[n];
  const seen=a && b.chapters[id] && b.chapters[id].seen & (1<<a.road);
  const left=pending && !seen ? storyMissing(pending).length : 0;
  show(dawnMap,village,header("The Dawn Bell")+
    `<div class="dawnBar"><span>${n}/4 notes</span><span>${dawnTrust(b)} ${dawnTrust(b)===1?"ally":"allies"}</span></div>
    <div class="dawnMap">${dawnAtlas(n)}${progress}</div>
    <p class="mapHint">${a ? "Your place is saved. Resume here or return to the fork to change paths." :
      n===4 ? "Tap any location to try a different path. Your latest outcome in each chapter shapes the ending." :
      "The village has forgotten morning. Find four stolen notes and ring the bell. Win each encounter through conversation or combat."}</p>
    ${left?`<p class="small reward">${left} ${left===1?"word":"words"} to recall · Learn here or test yourself.</p>`:""}
    <button class="btn" id="chapterStart">${label}</button>
    ${catchUp?`<button class="link small" id="catchUp">Learn earlier words · ${esc(catchUp[0])}</button>`:""}
    <button id="phraseBook" class="bookButton">${dawnBell(n)}<span class="grow"><b>Traveller’s phrasebook</b><small>${dawnPhrases(b).length}/16 phrases · ${dawnPhrases(b).length?"Review your lines":"Win an encounter to begin"}</small></span><span class="gearGo">›</span></button>
    ${a ? '<button class="link small" id="leaveDawn">Return to the fork</button>' : ""}`);
  app.querySelectorAll("[data-chapter]").forEach(btn=>btn.onclick=()=>a ? resumeDawn(a) : dawnFork(+btn.dataset.chapter));
  $("#chapterStart").onclick=()=>a ? resumeDawn(a) : n===4 ? dawnEnding() : dawnFork(id);
  if (catchUp) $("#catchUp").onclick=()=>storyCheck(...catchUp,dawnMap,dawnMap);
  $("#phraseBook").onclick=phraseBook;
  if (a) $("#leaveDawn").onclick=()=>{
    show(dawnMap,dawnMap,header("Change paths?")+guardianScene(a)+
      `<p>This ends your current attempt against the ${dawnRoad(a).name}. Your completed chapters, phrases and XP stay with you.</p>
        <div class="stack"><button class="btn" id="stayDawn">Keep playing</button><button class="btn alt" id="restartDawn">End this attempt</button></div>`);
    $("#stayDawn").onclick=()=>resumeDawn(a);
    $("#restartDawn").onclick=()=>{ b.active=null; persist(); dawnFork(a.chapter); };
  };
}

function dawnFork(i) {
  if (!S.learned || i>dawnCount() || !DAWN[i]) return dawnMap();
  const b=dawnBook(), c=DAWN[i], prev=b.chapters[i-1], past=b.chapters[i];
  if (!past && storyCheck(...forkLesson(i),()=>dawnFork(i),dawnMap)) return;
  const earlier=prev && DAWN[i-1].roads[prev.road].name;
  const lead=prev ? (prev.peace ? "The "+earlier+" joins you at the next gate. " :
    "The "+earlier+" watches you leave from a distance. ") : "";
  const options=c.roads.map((r,j)=>({reply:"door"+i+j,bonus:r.name+" · "+(j?"Start with 1 extra combo":"Start with a shield")+
    (past && past.seen&(1<<j)?" · Visited":"")}));
  const line=storyLine(c.line);
  show(dawnFork,dawnMap,header(c.site)+
    `<div class="dawnGuide">${dawnLand(i)}<div class="actor calm">${personArt(0)}</div>
    <span class="sceneBadge">Chapter ${i+1}</span><span class="speaker">Hana</span></div>
    <p class="stageText">${lead}${c.scene}</p>`+speechBubble(line)+responsePanel(options));
  presentLine(line);
  const panel=$("#sayToFriend");
  bindResponses(options,line,j=>{
    if (!panel.isConnected || b.active) return;
    S.dawn=b;
    b.active={chapter:i,road:j,stage:"gate",fight:null,weak:[]};
    persist(); effects.play("step"); resumeDawn(b.active);
  });
}
function resumeDawn(a) {
  if (dawnBook().active!==a) return dawnMap();
  const guardian=dawnIndex(a), past=dawnBook().chapters[a.chapter];
  if (!(past && past.seen & (1<<a.road)) && storyCheck(...guardianLesson(guardian),()=>resumeDawn(a),dawnMap)) return;
  if (a.fight) return duel(0,a.fight,()=>dawnFinish(a,false));
  const r=dawnRoad(a), lost=a.stage==="lost";
  const previous=dawnBook().chapters[a.chapter-1];
  const escort=previous && previous.peace ? DAWN[a.chapter-1].roads[previous.road].name : "";
  show(resumeDawn,dawnMap,header(r.place)+guardianScene(a)+
    `<section class="gateStory"><small>${DAWN[a.chapter].note} note · ${dawnHealth(a)} HP</small>
      <h1>${r.name}</h1>
      <p>${lost?"Hana draws you back to safety. Take a breath and try again with full hearts.":r.arrival}</p>
      <p class="small dim">Give two fitting replies with <b>Talk</b> to win an ally, or reduce the guardian’s HP to zero. You can switch tactics during the encounter.</p>
      ${escort?`<p class="small reward">The ${escort} will save your last heart once during this encounter.</p>`:""}
      ${gearLink(null)}
      <div class="huntLoot">${a.road?"Start with 1 extra combo":"Start with a shield"}</div>
      <button class="btn" id="meetGuardian">${lost?"Try again":"Meet the "+r.name}</button></section>`);
  tellStory();
  $("#loadout").onclick=()=>equipment(()=>resumeDawn(a));
  $("#meetGuardian").onclick=()=>{
    if (a.fight || dawnBook().active!==a) return;
    const f=a.fight=newDuel(0,DAWN_NODE,a);
    f.guardian=dawnIndex(a);
    f.lessons=shuffle(Array.from({length:S.learned},(_,j)=>j));
    f.echoes=shuffle(f.lessons);
    f.combo+=a.road;
    f.shield=!a.road;
    f.trust=0;
    f.escort=escort;
    a.stage="battle"; persist(); effects.play("step"); resumeDawn(a);
  };
}
const dawnHealth=a=>10+3*a.chapter+a.road;
function dawnTalkButton(f) {
  return `<button class="talkMove" id="talkMove"><span class="talkGlyph" lang="ja">話</span>
    <span class="grow"><b>Talk · ${f.trust}/2</b><small>${f.trust?"One more reply to gain an ally":"Win the guardian’s trust"}</small></span>
    <span class="gearGo">›</span></button>`;
}
function startDawnTalk(f) {
  const a=dawnBook().active;
  if (!a || a.fight!==f || f.action || f.talk) return;
  const k=f.guardian*2+f.trust;
  f.talk={k,order:shuffle([k,...DAWN_LINES[k].other])};
  persist(); dawnTalk(a);
}
function dawnTalk(a) {
  const f=a.fight, r=dawnRoad(a), card=f.talk, q=DAWN_LINES[card.k];
  const opts=card.order.map(k=>({reply:"dawn"+k}));
  const head=header(r.name,heartMeter(f))+
    `<div class="speechVista">${guardianScene(a)}<span class="sceneBadge">Trust ${f.trust}/2</span></div>`;
  if (card.selected!==undefined) {
    const ok=card.selected===card.k;
    const model=replyData("dawn"+card.k);
    const line=ok?q.reply:{ja:model.ja,ro:model.ro,en:model.en};
    show(dawnTalk,dawnMap,head+
      `<p class="railTask">${ok?(card.full?"Trust gained · Combo full":"Trust gained · +1 combo"):card.rescued?f.escort+" saved your last heart":card.shielded?"Shield held":card.saved?"Paper rabbit saved a heart":"Misunderstanding · Lost 1 heart"}</p>`+
      speechBubble(line)+
      `<p class="railTip">${ok ? q.tip : "You said “"+esc(DAWN_LINES[card.selected].answer[2])+"” Try the line above. "+esc(q.tip)}</p>
      <div class="stack"><button class="btn" id="talkNext">${ok?"Keep talking":"Try that reply again"}</button>
      <button class="link" id="backMoves">Return to moves</button></div>`);
    presentLine(line);
    $("#talkNext").onclick=()=>{ f.talk=null; startDawnTalk(f); };
    $("#backMoves").onclick=()=>{ f.talk=null; persist(); resumeDawn(a); };
    return;
  }
  show(dawnTalk,dawnMap,head+`<p class="railTask">${q.goal}</p>`+speechBubble(q.ask)+
    responsePanel(opts)+`<p class="small dim center">An unsuitable reply costs one heart before shields or gear.</p>
    <button class="link" id="backMoves">Return to moves</button>`);
  presentLine(q.ask);
  const panel=$("#sayToFriend");
  $(".cue").textContent="Reply in Japanese or tap Show choices.";
  $("#backMoves").onclick=()=>{f.talk=null; persist(); resumeDawn(a);};
  bindResponses(opts,q.ask,j=>{
    if (!panel.isConnected || a.fight!==f || f.talk!==card || card.selected!==undefined) return;
    card.selected=card.order[j];
    f.report=null; f.round++; f.curse="";
    if (card.selected===card.k) {
      card.full=f.combo===3;
      f.combo=Math.min(3,f.combo+1); f.trust++;
      if (f.trust===2) return dawnFinish(a,true);
      effects.play("bond");
    } else {
      const h=takeHit(f,1,false);
      card.shielded=h.blocked; card.saved=h.saved; card.rescued=h.rescued;
      f.combo=0;
      if (!f.hearts) return dawnFinish(a,false);
      effects.play(h.lost?"hurt":"block");
    }
    persist(); dawnTalk(a);
  });
}

function dawnFinish(a,peace) {
  const b=dawnBook(), f=a.fight;
  if (b.active!==a || !f || (peace ? f.trust!==2 : f.hp && f.hearts)) return;
  a.fight=null;
  if (!f.hearts) {
    a.stage="lost"; persist(); effects.play("retreat"); return resumeDawn(a);
  }
  const i=a.chapter, r=dawnRoad(a), old=b.chapters[i], bit=1<<a.road;
  const xp=!old ? 50 : old.seen&bit ? 0 : 20;
  b.chapters[i]={road:a.road,peace,seen:(old?old.seen:0)|bit};
  b.active=null;
  if (!old && i===3) b.sun=true;   // versions before 2.3 read this
  if (xp) gain(xp,"chord");
  else {markPractice();persist();effects.play("chord");}
  const line=DAWN_LINES[f.guardian*2+1].reply;
  show(dawnFinish,dawnMap,header(DAWN[i].site)+guardianScene(a)+
    `<div class="dawnVictory"><h2 class="result">${peace?"Ally gained · "+r.name:DAWN[i].note+" note recovered"}</h2>
      <p>${peace?r.accord:r.win}</p></div>`+(peace?speechBubble(line):duelReport(f))+
    `<p class="reward center">${xp?"+"+rollUp(xp)+" XP · ":""}${dawnCount()}/4 notes · ${dawnPhrases().length}/16 phrases</p>
    <div class="stack"><button class="btn" id="dawnNext">${dawnCount()===4?"Ring the bell":"Continue the journey"}</button>
    <button class="link" id="remember">Review these phrases</button></div>`);
  if (!old) leaves(DAWN_LINES[f.guardian*2].answer[0]+DAWN_LINES[f.guardian*2+1].answer[0]);
  if (peace) presentLine(line); else tellStory();
  $("#dawnNext").onclick=dawnCount()===4 ? dawnEnding : dawnMap;
  $("#remember").onclick=()=>phraseBook(f.guardian);
}
function dawnEnding() {
  const b=dawnBook();
  if (b.chapters.length!==DAWN.length) return dawnMap();
  const trust=dawnTrust(b), path=trust===4?2:trust?1:0;
  const companions=b.chapters.map((c,i)=>c.peace?DAWN[i].roads[c.road].name:"").filter(Boolean);
  const ending=[
    ["A single voice","You pull the rope alone. A clear note travels from house to house. Far out on the empty road, four shadows turn to listen.",
      "朝が来ました。|Asa ga kimashita.|Morning has come."],
    ["An open door","The bell swings. Your friends keep the tower doors open for the guardians still outside. A knock comes just as the sun breaks over the ridge.",
      "どうぞ、入ってください。|Douzo, haitte kudasai.|Please, come in."],
    ["The morning chorus","Four guardians reach the tower before you do. Each takes one strand of the rope. For once the bell waits for you. Hana grins. “Together?”",
      "みんなで鳴らしましょう！|Minna de narashimashou!|Let’s ring it together!"]
  ][path];
  const line=storyLine(ending[2]);
  show(dawnEnding,dawnMap,header("The Dawn Bell")+villageScene(SKIES[0])+
    `<section class="gateStory"><small>Ending ${path+1} of 3 · ${trust}/4 allies</small>
    <h1>${ending[0]}</h1><p>${ending[1]}</p>
    ${companions.length?`<p class="small reward">At the bell · ${companions.join(" · ")}</p>`:""}</section>`+
    speechBubble(line)+
    `<p class="railIntro">The sun is back. The village now has real mornings, blue skies and sunsets, at the same time as you. Revisit any chapter to change its outcome.</p>
    <div class="stack"><button id="dawnHome" class="btn">Return to the village</button>
    <button class="link" data-back>Explore other paths</button></div>`);
  presentLine(line);
  $("#dawnHome").onclick=village;
}
function phraseBook(first) {
  const entries=dawnPhrases();
  if (typeof first==="number") entries.sort((a,b)=>Number((b>>1)===first)-Number((a>>1)===first));
  const rows=entries.map(k=>{
    const q=DAWN_LINES[k], [ja,ro,en]=q.answer;
    return `<details class="journalEntry"><summary>${esc(en)}</summary>
      <small>${DAWN[k>>2].roads[(k>>1)%2].name} · ${esc(q.goal)}</small>
      <b lang="ja">${esc(ja)}</b><div>${esc(ro)}</div><p>${esc(q.tip)}</p>
      <button class="link" data-say="${esc(ja)}">Listen</button><button class="link" data-say="${esc(ja)}" data-rate="0.55">Slowly</button>
    </details>`;
  }).join("");
  show(phraseBook,dawnMap,header("Phrasebook")+
    `<div class="dawnBar"><b>${entries.length}/16 phrases</b><small>${entries.length/2}/8 guardians</small></div>
    <p class="railIntro">${entries.length?"Try saying each line in Japanese before opening it.":"Finish an encounter to learn two phrases. Take the other route to collect two more."}</p>
    ${rows}<button class="btn alt" data-back>Return to the map</button>`);
}

// Ultimate asks for both replies from memory, even if Talk has already earned trust.
function dawnUltimate(guardian,turn) {
  const k=guardian*2+turn, q=DAWN_LINES[k];
  return {...replyData("dawn"+k),line:q.ask.ja,reading:q.ask.ro,prompt:q.goal,tip:q.tip};
}
