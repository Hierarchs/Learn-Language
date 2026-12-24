"use strict";

// The same numbered version can always be replayed from its choice IDs. Later
// questions must never change between leaving a screen and resuming it.
const conversationCount=(s=S)=>CONVERSATIONS.filter(c=>s.conversations && s.conversations[c.id] && s.conversations[c.id].wins).length;
const conversationPending=()=>CONVERSATIONS.some(c=>S.conversations && S.conversations[c.id] && S.conversations[c.id].run);
function conversationSummary() {
  if (!S.learned) return "Finish First Voices to start";
  if (conversationPending()) return "Resume a conversation";
  return conversationCount()+" / "+CONVERSATIONS.length+" finished · Four replies each";
}
const conversationTurn=(c,run)=>c.turn(run.seed,run.answers.map(a=>a.id));
function conversationHistory(c,run) {
  const history=[], path=[];
  for (const a of run.answers) {
    const q=c.turn(run.seed,path), choice=q.options.find(o=>o.id===a.id);
    history.push({q,choice,form:choice.forms[a.form],help:a.help});
    path.push(a.id);
  }
  return history;
}
function restoreConversations(to,from) {
  if (!to.learned || !from.conversations) return;
  to.conversations={};
  const version=n=>Number.isInteger(n) && n>=0 && n<8;
  for (const c of CONVERSATIONS) {
    const src=from.conversations[c.id];
    if (c.level>to.learned || !src || typeof src!=="object") continue;
    const wins=whole(src.wins,1e6);
    const rec={wins,clean:!!wins && src.clean===true};
    if (version(src.last) && wins) rec.last=src.last;
    const r=src.run;
    if (r && version(r.seed) && Array.isArray(r.answers) && r.answers.length<4) {
      const run={seed:r.seed,answers:[],help:r.help===true};
      for (const a of r.answers) {
        if (!a || !Number.isInteger(a.form)) break;
        const choice=conversationTurn(c,run).options.find(o=>o.id===a.id);
        if (!choice || !choice.forms[a.form]) break;
        run.answers.push({id:a.id,form:a.form,help:a.help===true});
      }
      if (run.answers.length===r.answers.length) rec.run=run;
    }
    if (rec.run || rec.wins) to.conversations[c.id]=rec;
  }
}

// Add common written spellings to the 2.5 matcher. Do not accept an answer
// just because it contains one of the offered nouns.
const CONVERSATION_KANJI={
  "通路側":"つうろがわ","窓側":"まどがわ","東京":"とうきょう","京都":"きょうと","席":"せき",
  "箸":"はし","氷":"こおり","無し":"なし",
  "携帯電話":"けいたいでんわ","携帯":"けいたい","中":"なか","猫":"ねこ","兎":"うさぎ",
  "赤":"あか","青":"あお","右":"みぎ","左":"ひだり","真っ直ぐ":"まっすぐ","真っすぐ":"まっすぐ",
  "曲がって":"まがって","先":"さき","行き":"いき","行って":"いって","店内":"てんない","店":"みせ",
  "持ち帰":"もちかえ","食べ":"たべ","現金":"げんきん","切符":"きっぷ","一つ":"ひとつ","二つ":"ふたつ",
  "1つ":"ひとつ","2つ":"ふたつ","温かい":"あたたかい","暖かい":"あたたかい","冷たい":"つめたい",
  "違い":"ちがい","致し":"いたし","一度":"いちど","1度":"いちど","言って":"いって","分かり":"わかり",
  "良い":"いい","結構":"けっこう","合って":"あって","有難う":"ありがとう","願い":"ねがい"
};
function conversationReading(value) {
  let text=phraseReading(value);
  for (const [word,reading] of Object.entries(CONVERSATION_KANJI)) text=text.split(word).join(reading);
  return text;
}
function conversationAnswer(q,input) {
  const value=conversationReading(input);
  if (!value) return;
  for (const o of q.options) {
    const f=matchPhrase(o.forms,/[ぁ-ん一-龯]/.test(value)?value:input);
    if (f) return {id:o.id,form:o.forms.indexOf(f)};
  }
}
// These are useful Japanese replies even though they do not resolve the task.
function conversationRepair(value) {
  const v=conversationReading(value).replace(/^すみません/,"");
  const ro=/^[a-zāīūēō]+$/.test(v)?latin(v).replace(/^sumimasen/,""):"";
  // Use the same romanization rules for both the input and each model.
  const like=(...examples)=>ro && examples.some(e=>latin(e)===ro);
  if (/^(もういちど|もういっかい)(おねがいします|いってください)?$/.test(v) ||
      like("mou ichido","mou ichido onegaishimasu","mou ichido itte kudasai","mou ikkai","mou ikkai onegaishimasu")) return "repeat";
  if (/^(もっと)?ゆっくり(おねがいします|はなしてください)?$/.test(v) ||
      like("yukkuri","yukkuri onegaishimasu","yukkuri hanashite kudasai","motto yukkuri","motto yukkuri onegaishimasu")) return "slow";
  if (/^(よく)?わかりません$/.test(v) || like("wakarimasen","yoku wakarimasen")) return "meaning";
}

function conversationList(back=village) {
  if (!S.learned) return village();
  const rows=CONVERSATIONS.map(c=>{
    const p=FRIENDS[c.person], rec=(S.conversations || {})[c.id] || {}, open=c.level<=S.learned;
    const status=!open?"Finish lesson "+c.level+" · "+LESSONS[c.level-1].t:
      rec.run?"Resume · Reply "+(rec.run.answers.length+1)+" of 4":
      rec.clean?"✓ From memory · Try a new version":rec.wins?"✓ Finished · Try without help":"Start with "+p.name;
    return `<button class="personRow ${open?"":"away"}" data-conversation="${c.id}" style="--tint:${p.hue}" ${open?"":"disabled"}>
      <span class="bust">${personArt(c.person,rec.wins?"happy":"calm")}</span>
      <span class="personInfo"><b>${esc(c.title)}</b><small>${esc(c.topic)}</small>
      <span>${esc(status)}</span></span><span class="personGo" aria-hidden="true">›</span></button>`;
  });
  show(conversationList,back,header("Conversations")+`
    <div class="talkIntro">
      <div class="row"><b class="grow">Four replies each</b><small>${conversationCount()} / ${CONVERSATIONS.length} finished</small></div>
      <p>Your choices change the next question. Listen for mistakes and correct them. You can come back mid-conversation.</p>
      <small>Play offline by typing or tapping. Voice uses your phone’s speech service.</small>
    </div>
    <div class="stack talkList">${rows.join("")}</div>
    <p class="small dim">Earn 15 XP the first time you finish each conversation and 5 more the first time you finish it from memory.</p>`);
  for (const c of CONVERSATIONS) $('[data-conversation="'+c.id+'"]').onclick=()=>startConversation(c,back);
}

function startConversation(c,back=village) {
  if (c.level>S.learned) return conversationList(back);
  const book=S.conversations || (S.conversations={});
  const rec=book[c.id] || (book[c.id]={wins:0,clean:false});
  if (!rec.run) {
    // Change the opener on every replay. Which detail is checked can also vary.
    const seed=rec.last===undefined?Math.floor(Math.random()*8):2*Math.floor(Math.random()*4)+(1-(rec.last&1));
    rec.run={seed,answers:[],help:false};
    persist();
  }
  const run=rec.run, q=conversationTurn(c,run);
  const list=()=>conversationList(back);
  const again=()=>startConversation(c,back);
  if (storyCheck(c.title,q.words,[q],again,list)) return;
  const pos=run.answers.length;
  const prev=pos?conversationHistory(c,run)[pos-1].form:null;
  renderConversation(c,q,pos,prev,list,()=>{
    if (!run.help) {run.help=true; persist();}
  },result=>{
    if (rec.run!==run || run.answers.length!==pos) return;
    run.answers.push({...result,help:run.help});
    run.help=false;
    if (run.answers.length<4) {persist(); return again();}
    const memory=run.answers.filter(a=>!a.help).length;
    const xp=(rec.wins?0:15)+(memory===4 && !rec.clean?5:0);
    rec.wins++;
    rec.last=run.seed;
    rec.clean=rec.clean || memory===4;
    delete rec.run;
    markPractice();
    gain(xp,"win");
    conversationEnd(c,run,memory,xp,back);
  },run.help);
}

function renderConversation(c,q,pos,prev,up,help,submit,helped,drill=false) {
  const name=FRIENDS[c.person].name;
  const meter=`<div class="row talkProgress"><b class="grow">${drill?"Second try":"Reply "+(pos+1)+" of 4"}</b>
    ${[0,1,2,3].map(n=>`<i class="${n<pos?"done":n===pos?"current":""}"></i>`).join("")}</div>`;
  show(renderConversation,up,header(c.title)+meter+`
    <section class="talkScene">
      ${friendStage(c.person,pos?"happy":"curious",name)}
      ${prev?`<button data-say="${esc(prev.ja)}" id="lastReply">You · <span lang="ja">${esc(prev.ja)}</span></button>`:""}
      <div class="cloth talkBubble">
        <b lang="ja" id="npcLine">${esc(q.ja)}</b>
        <div class="row"><button class="link" data-say="${esc(q.ja)}">Again</button>
          <button class="link" data-say="${esc(q.ja)}" data-rate="0.55">Slowly</button>
          <button class="link" id="translate" aria-expanded="false">Meaning</button></div>
        <div id="translation" hidden><small>${esc(q.ro)}</small><div>${esc(q.en)}</div></div>
      </div>
    </section>
    <div class="talkGoal"><b>${esc(q.task)}</b></div>
    <form class="row" id="conversationForm">
      <button class="mic sm" type="button" id="mic" aria-label="Speak your reply">${MIC}</button>
      <input id="conversationText" aria-label="Reply in Japanese" placeholder="Kana, kanji or romaji" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="160">
      <button class="link">Reply</button>
    </form>
    <div id="talkNote" class="small center" role="status"></div>
    <div class="row talkTools"><button class="btn alt" id="assemble">Build a reply</button>
      <button class="btn alt" id="modelReplies">Examples</button></div>
    <div class="small center dim" id="helpStatus"></div>
    <div id="replyBank" hidden></div>
    <div id="models" hidden></div>
    <details class="talkRescue"><summary>Ask for help in Japanese</summary>
      <p class="small dim">Say or type one of these to hear the question again or get its meaning.</p>
      ${storyExamples([{ja:"もういちど おねがいします。",ro:"mou ichido onegaishimasu",en:"One more time, please."},
        {ja:"ゆっくり おねがいします。",ro:"yukkuri onegaishimasu",en:"Slowly, please."},
        {ja:"わかりません。",ro:"wakarimasen",en:"I don’t understand."}])}</details>`);
  const form=$("#conversationForm"),input=$("#conversationText"),note=$("#talkNote");
  const status=()=>$("#helpStatus").textContent=drill?"Replay for practice · No XP":
    helped?"Guided reply · You can retry it at the end.":"Meaning, tiles and examples count as help.";
  const guided=()=>{helped=true;help();status();};
  status();
  function translate(on) {
    stopEar();
    if (on) guided();
    $("#translation").hidden=!on;
    $("#translate").setAttribute("aria-expanded",String(on));
    $("#translate").textContent=on?"Hide":"Meaning";
  }
  $("#translate").onclick=()=>translate($("#translation").hidden);
  function send(result) {
    if (!form.isConnected) return;
    stopEar();
    effects.play("correct");
    submit(result);
  }
  function check(values,spoken) {
    if (!form.isConnected) return;
    stopEar();
    for (const text of values) {
      const request=conversationRepair(text);
      if (request) {
        input.value="";
        if (request==="meaning") translate(true);
        else speak(q.ja,request==="slow"?0.55:0.85);
        note.textContent=request==="meaning"?"The meaning is under the question.":"Listen again, then answer when you’re ready.";
        return;
      }
      const result=conversationAnswer(q,text);
      if (result) return send(result);
    }
    if (spoken) {
      input.value=values[0] || "";
      note.textContent="Check what the mic heard. You can edit the words or speak again.";
    } else {
      guided();
      note.textContent=q.miss || "That wording isn’t in this exercise yet. Try another way, or open Examples.";
      effects.play("retry");
    }
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if (input.value.trim()) check([input.value.trim()],false);
    else note.textContent="Type a reply or tap Build a reply.";
  };
  micButton($("#mic"),note,values=>check(values,true));
  $("#modelReplies").onclick=()=>{
    stopEar();
    guided();
    const box=$("#models");
    box.hidden=!box.hidden;
    $("#modelReplies").textContent=box.hidden?"Examples":"Hide examples";
    if (!box.hidden) {
      box.innerHTML=q.options.map(o=>`<div class="talkModel">${storyExamples([{...o.forms[0],en:o.en}])}<p class="small">${mixed(o.tip)}</p></div>`).join("");
      box.scrollIntoView({block:"nearest"});
    }
  };
  $("#assemble").onclick=()=>{
    stopEar(); guided();
    const box=$("#replyBank");
    if (!box.childElementCount) conversationTiles(q,box,note,send);
    box.hidden=!box.hidden;
    $("#assemble").textContent=box.hidden?"Build a reply":"Hide tiles";
    if (!box.hidden) box.scrollIntoView({block:"nearest"});
  };
  speak(q.ja);
}

function conversationTiles(q,box,note,send) {
  // Offer the model for each choice. Also recognize any other legal wording
  // a learner can construct from those same pieces.
  const models=q.options.map(o=>o.forms[0]), tiles=shuffle(phraseTilesFor(models));
  const choices=q.options.flatMap(o=>o.forms);
  const parts=[];
  box.innerHTML=`<div class="row"><span class="grow" id="tileLine" lang="ja"></span>
      <button class="link" id="undoTalk">Undo</button></div>
    <div class="talkTiles">${tiles.map((s,i)=>`<button data-talk-tile="${i}" lang="ja">${esc(s)}</button>`).join("")}</div>
    <button class="btn" id="sendTiles">Send reply</button>`;
  function draw() {
    $("#tileLine").textContent=parts.join(" ") || "…";
    $("#undoTalk").disabled=!parts.length;
    $("#sendTiles").disabled=!builtPhrase(choices,parts);
    box.querySelectorAll("[data-talk-tile]").forEach(b=>b.disabled=parts.includes(tiles[+b.dataset.talkTile]));
  }
  box.querySelectorAll("[data-talk-tile]").forEach(b=>b.onclick=()=>{
    stopEar();
    const word=tiles[+b.dataset.talkTile], next=[...parts,word];
    if (!choices.some(f=>prefixFits(f,next))) {
      const model=models.find(f=>prefixFits(f,parts));
      note.textContent=model && model.parts[parts.length]?"Try “"+model.parts[parts.length]+"” here.":"Try Undo to change the last piece.";
      effects.play("retry");
      return;
    }
    parts.push(word);note.textContent="";draw();
  });
  $("#undoTalk").onclick=()=>{parts.pop();note.textContent="";draw();};
  $("#sendTiles").onclick=()=>{
    const result=conversationAnswer(q,parts.join(""));
    if (result) send(result);
  };
  draw();
}

function conversationEnd(c,run,memory,xp,back) {
  const history=conversationHistory(c,run), prompt=conversationTurn(c,run);
  const name=FRIENDS[c.person].name;
  function recap(play=false) {
    const turns=history.map(({q,form,help,choice},i)=>`<details class="talkRecord" ${help?"open":""}>
      <summary>${i+1} · ${esc(choice.en)} <small>${help?"Guided":"Recalled"}</small></summary>
      <b>${name}</b>${storyExamples([q])}<b>You</b>${storyExamples([{...form,en:choice.en}])}
      <p class="small">${mixed(choice.tip)}</p><button class="link" data-retry-turn="${i}">Retry this reply</button>
      </details>`).join("");
    show(conversationEnd,()=>conversationList(back),header(c.title)+`<div class="talkScene">
      ${friendStage(c.person,"happy",name)}${storyExamples([prompt])}</div>
      <div class="talkScore"><h2 class="result">${memory} / 4 from memory</h2>
        <b>${xp?"+"+xp+" XP":"Practice complete"}</b></div>
      <button class="btn" id="newConversation">Try a new version</button>
      <button class="link" data-back>All conversations</button>
      <h2 class="villageLabel">Review your replies · Tap to listen</h2>${turns}`);
    $("#newConversation").onclick=()=>startConversation(c,back);
    app.querySelectorAll("[data-retry-turn]").forEach(b=>b.onclick=()=>{
      const i=+b.dataset.retryTurn, {q}=history[i];
      renderConversation(c,q,i,i?history[i-1].form:null,recap,()=>{},result=>{
        const o=q.options.find(o=>o.id===result.id), f=o.forms[result.form];
        recap();
        toast("✓ "+f.ja+" · "+f.ro);
        speak(f.ja);
      },false,true);
    });
    if (play) speak(prompt.ja);
  }
  recap(true);
}
