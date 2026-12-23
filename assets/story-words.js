"use strict";

function storyWord(id) {
  if (Number.isInteger(+id)) {
    const w=WORDS[id];
    // Show the written form the learner will encounter in the conversation.
    const kanji=+id>4 && w.alt.find(a=>/[一-龯]/.test(a) && !(speechOnly[w.ja] || []).includes(a));
    return {...w, kana:w.ja, written:kanji || w.ja};
  }
  const [written,kana,ro,en,tip,alt=[]]=STORY_VOCAB[id];
  return {ja:written,written,kana,ro,en,tip,alt:[kana,...alt]};
}

// Until a village lesson is open, its words can live here without adding
// unrelated lessons or combat moves. One word has only one review clock.
const storyRecord=(id,save=S)=>save.words[id] || (save.storyWords || {})[id];
const recalled=r=>!!r && (r.passed===true || r.st>0);
const storyMissing=ids=>[...new Set(ids)].filter(id=>!recalled(storyRecord(id)));
const storyDue=()=>Object.keys(S.storyWords || {}).filter(id=>S.storyWords[id].due<=Date.now())
  .sort((a,b)=>S.storyWords[a].due-S.storyWords[b].due);
const lessonWords=n=>[0,1,2,3,4].map(i=>n*5+i);
function addLessonWords(n) {
  for (const id of lessonWords(n)) {
    S.words[id]=storyRecord(id) || {st:0,due:Date.now()};
    if (S.storyWords) delete S.storyWords[id];
  }
}
function restoreStoryWords(to,from) {
  if (!to.learned || !from.storyWords || typeof from.storyWords!=="object") return;
  to.storyWords={};
  const ids=[...Object.keys(STORY_VOCAB),...WORDS.map((_,k)=>String(k))];
  for (const id of ids) {
    const r=from.storyWords[id];
    if (to.words[id] || !r || typeof r!=="object" || !Number.isFinite(r.due)) continue;
    to.storyWords[id]=cleanWord(r);
  }
}

function storyExamples(lines) {
  return lines.map(({ja,ro,en})=>`<button class="storyExample" data-say="${esc(ja)}">
    <b lang="ja">${esc(ja)}</b><small>${esc(ro)}</small><span>${esc(en)}</span></button>`).join("");
}
const storyAudio=w=>`<button class="link" data-say="${esc(w.kana)}">Listen</button>
  <button class="link" data-say="${esc(w.kana)}" data-rate="0.55">Slowly</button>`;
const storyReading=w=>esc([w.written!==w.kana?w.kana:"", w.ro].filter(Boolean).join(" · "));

function storyShelf() {
  const ids=Object.keys(S.storyWords || {}), dueNow=storyDue();
  const rows=ids.sort((a,b)=>storyRecord(a).due-storyRecord(b).due).map(id=>{
    const w=storyWord(id), r=storyRecord(id);
    return `<details class="journalEntry"><summary>${esc(w.en)} <small>${dueLabel(r)}</small></summary>
      <b lang="ja">${esc(w.written)}</b><div>${storyReading(w)}</div><p>${mixed(w.tip)}</p>${storyAudio(w)}</details>`;
  });
  show(storyShelf,village,header("Story words")+
    `<div class="dawnBar"><b>${ids.filter(id=>recalled(storyRecord(id))).length} recalled</b><span>${dueNow.length} due</span></div>
    <p class="small dim">Try the Japanese before opening a card. Words from lessons move to the Codex and the Hush for review.</p>
    <button class="btn" id="storyReview">${dueNow.length?"Review":"Practice"} · ${Math.min(5,dueNow.length || ids.length)}</button>
    <p class="small dim">${dueNow.length?"Start with the oldest reviews.":"Extra practice keeps the same review dates."}</p>${rows.join("")}`);
  $("#storyReview").onclick=()=>reviewStory(dueNow.length?dueNow:shuffle(ids),storyShelf,!dueNow.length);
}
function reviewStory(ids=storyDue(),back=village,practice=false) {
  if (!ids.length) return back();
  storySession("Story review",ids.slice(0,5),[],back,back,true,practice);
}

// Call from the actual scene entry point so the map, shortcuts and resume agree.
function storyCheck(title,ids,lines,enter,back) {
  const missing=storyMissing(ids);
  if (!missing.length) return false;
  storySession(title,missing,lines,enter,back);
  return true;
}

function storySession(title,ids,lines,enter,back,review=false,practice=false) {
  const cards=ids.map(id=>({id,w:storyWord(id)}));
  let queue=shuffle(cards), studied=0;
  const head=()=>header(review?"Story review":"Story words")+
    `<div class="dawnBar"><b>${review?"Recall in Japanese":esc(title)}</b><span>${cards.length-queue.length}/${cards.length}</span></div>
     <div class="bar studyBar"><i style="width:${100*(1-queue.length/cards.length)}%"></i></div>`;
  const examples=lines.length ? `<section class="storyLines"><h2 class="villageLabel">In the story · tap to hear</h2>${storyExamples(lines)}</section>` : "";
  const render=body=>show(storySession,back,head()+body);
  function preview() {
    render(`<div class="cloth studyIntro"><b>Before you go on</b>
      <p>Learn these words, then recall each one in Japanese. You can retry as often as you like.</p>
      <ul>${cards.map(c=>`<li>${esc(c.w.en)}</li>`).join("")}</ul></div>
      <div class="stack studyActions"><button class="btn" id="studyWords">Learn ${cards.length===1?"this word":"these words"}</button>
      <button class="btn alt" id="testWords">Test me first</button></div>
      <p class="small dim center">Each correct answer is saved. Type, speak or tap sounds to build the word.</p>`);
    $("#studyWords").onclick=()=>study(cards[studied]);
    $("#testWords").onclick=ask;
  }
  function study(c,retry=false) {
    const w=c.w;
    render(`<div class="cloth center studyCard">
      <small>${retry?"Let’s try this one again":"Learn · "+(studied+1)+" of "+cards.length}</small>
      <h1 lang="ja">${esc(w.written)}</h1><div class="dim">${storyReading(w)}</div>
      <h2>${esc(w.en)}</h2>${storyAudio(w)}</div>
      <p class="studyTip">${mixed(w.tip)}</p>
      <button id="studyNext" class="btn">${retry?"Try again":studied+1===cards.length?"Check my memory":"Next word"}</button>
      ${retry?'<p class="dim small center">You’ll need to recall this one again. No hearts lost.</p>':""}${examples}`);
    speak(w.kana);
    $("#studyNext").onclick=()=>retry || ++studied===cards.length ? ask() : study(cards[studied]);
  }
  function ask() {
    if (!queue.length) {
      if (!review) return enter();
      render(`<div class="cloth center"><h2>Review complete</h2><p>${practice?"Review dates stayed the same.":storyDue().length+" more due."}</p></div>
        <div class="stack studyActions">${storyDue().length?'<button class="btn" id="moreWords">Review more</button>':""}
        <button class="btn alt" id="endReview">Done</button></div>`);
      if ($("#moreWords")) $("#moreWords").onclick=()=>reviewStory(storyDue(),back);
      $("#endReview").onclick=back;
      return;
    }
    const c=queue[0], w=c.w;
    render(`<div class="cloth center studyPrompt"><small>How do you say this in Japanese?</small>
      <h1 id="wordPrompt">${esc(w.en)}</h1></div>
      <form id="wordForm" class="row"><input id="wordInput" aria-label="Japanese answer" placeholder="Kana or romaji" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100">
      <button class="link">Check</button></form>
      <div class="row studyTools"><button id="wordMic" class="mic sm" aria-label="Speak your answer">${MIC}</button>
      <button id="useSounds" class="link">Build with sounds</button></div>
      <div id="wordNote" class="small dim center" role="status"></div>
      <div id="sounds" hidden></div>
      <button class="btn alt" id="teachAgain">Teach me this word</button>`);
    const form=$("#wordForm"), input=$("#wordInput"), note=$("#wordNote");
    let built=false;
    function check(ok) {
      if (!form.isConnected || queue[0]!==c) return;
      stopEar();
      queue.shift();
      if (!practice) {
        const old=storyRecord(c.id);
        const r=old || {st:0,due:0};
        if (!old) {
          if (!S.storyWords) S.storyWords={};
          S.storyWords[c.id]=r;
        }
        // A reveal or a miss never grants passage. Preserve the short follow-up
        // even if the learner closes the app before the successful retry.
        const repeat=r.needsRecall && r.interval===SHORT_REVIEW && r.due>Date.now();
        if (ok) {
          scheduleWord(r,c.missed || repeat,built);
          r.passed=true;
        } else {
          if (!c.missed) r.st=Math.max(0,r.st-1);
          r.interval=SHORT_REVIEW;
          r.needsRecall=true;
          r.due=Date.now()+SHORT_REVIEW;
        }
      }
      if (ok) markPractice();
      persist();
      effects.play(ok?"correct":"retry");
      if (!ok) { c.missed=true; queue.push(c); return study(c,true); }
      if (queue.length) {
        speak(w.kana);
        toast("✓ "+w.written+" · "+w.ro,null,850);
      } else {
        clearTimeout(toastT);
        document.getElementById("toast").style.display="none";
      }
      ask();
    }
    form.onsubmit=e=>{
      e.preventDefault();
      if (!input.value.trim()) { note.textContent="Enter a word or tap Build with sounds."; return; }
      check(trailMatches(input.value.trim(),w));
    };
    micButton($("#wordMic"),note,results=>{
      if (results.some(x=>trailMatches(x,w,true))) return check(true);
      input.value=results[0];
      note.textContent="Check what the mic heard. Edit it or try again.";
    });
    $("#teachAgain").onclick=()=>check(false);
    $("#useSounds").onclick=()=>{
      stopEar(); built=true;
      $("#useSounds").hidden=true;
      buildSounds(w.kana,input,note);
    };
  }
  if (review) ask(); else preview();
}

// Include distractors and allow reuse. The number and order of taps are
// hidden, even for a word with repeated sounds such as あたたかい.
function buildSounds(reading,input,note) {
  const box=$("#sounds"), chars=[...new Set(reading.replace(/\s/g,"").match(/.[ゃゅょャュョ]?/gu))];
  const letters="あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽっゃゅょーぁぃぅぇぉ";
  const ro="a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa o n ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po pause ya yu yo long a i u e o".split(" ");
  const sound=k=>{
    const s=kana(k);
    if (s.length===1) return ro[letters.indexOf(s)] || k;
    const start={し:"sh",ち:"ch",じ:"j",き:"ky",ぎ:"gy",に:"ny",ひ:"hy",び:"by",ぴ:"py",み:"my",り:"ry"}[s[0]];
    return start ? start+({ゃ:"a",ゅ:"u",ょ:"o"})[s[1]] : k;
  };
  const decoys=shuffle([..."あいうえおかきくけこたちつてとまみむめもらりるれろ"].filter(k=>!chars.includes(k))).slice(0,Math.max(3,7-chars.length));
  const tiles=shuffle([...chars,...decoys]);
  note.textContent="Tap in order, then Check. You can reuse a sound.";
  box.hidden=false;
  box.innerHTML=`<div class="soundGrid">${tiles.map(k=>`<button type="button" data-sound="${esc(k)}"><b lang="ja">${esc(k)}</b><small>${esc(sound(k))}</small></button>`).join("")}</div>
    <button class="link" id="undoSound">Undo</button><button class="link" id="clearSounds">Clear</button>`;
  box.querySelectorAll("[data-sound]").forEach(b=>b.onclick=()=>{ if(input.value.length<100) input.value+=b.dataset.sound; });
  $("#undoSound").onclick=()=>input.value=input.value.replace(/.[ゃゅょャュョ]?$/u,"");
  $("#clearSounds").onclick=()=>input.value="";
}
