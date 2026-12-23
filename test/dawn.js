// Exercise the interface with trails.py's local Android bridge, including saves
// made while feedback or the second half of an Ultimate is still on screen.
() => {
  const check=(ok,msg)=>{ if (!ok) throw Error(msg); };
  const tap=sel=>{
    const el=$(sel);
    check(el && !el.disabled && el.getClientRects().length,"Missing control "+sel);
    el.click(); passWords();
    check(!/undefined|NaN/.test(app.innerText),"Bad copy after "+sel);
    check(document.documentElement.scrollWidth<=innerWidth,"Overflow after "+sel);
  };
  const seed=n=>{
    S={v:1,intro:true,xp:0,learned:n,words:{},quests:{},scenes:{},halls:{},quiet:true,still:true,streak:0};
    for(let i=0;i<n*5;i++) S.words[i]={st:1,due:1234};
    initPractice(); village();
  };
  const active=()=>dawnBook().active;
  const fight=()=>active().fight;
  const reload=()=>{
    const before=JSON.stringify(S.dawn);
    S=JSON.parse(Native.load()); initPractice(); village();
    tap("#dawn"); tap("#chapterStart");
    check(JSON.stringify(S.dawn)===before,"Resume changed story");
  };
  const choose=i=>tap('[data-response="'+i+'"]');
  const start=(chapter,road)=>{
    tap('[data-chapter="'+chapter+'"]'); choose(road);
    check(active().road===road && active().chapter===chapter,"Wrong route");
    tap("#meetGuardian");
    check(fight().shield===!road && fight().combo===road,"Wrong bonus");
    check($(".battlefield .vista").getAttribute("aria-label")===DAWN[chapter].roads[road].name,"Wrong guardian");
  };
  const answer=(ok=true)=>{
    const t=fight().talk;
    choose(t.order.findIndex(j=>(j===t.k)===ok));
  };
  const befriend=()=>{
    tap("#talkMove"); answer(); tap("#talkNext"); answer();
    check(!active() && $("#dawnNext"),"Peace ending");
  };
  const skill=k=>tap('[data-skill="'+k+'"]');
  const solve=()=>{
    const a=fight().action;
    if(a.options) return tap('[data-choice="'+a.word+'"]');
    $("#reply").value=duelAnswer(0,a).ro; tap("#strike button.link");
  };
  function battleToEnd() {
    for(let j=0;j<20 && active() && fight();j++) {
      const f=fight(), m=intent(0,f), moves=skills(0,f);
      if (f.combo===3) {
        skill("ultimate"); solve(); reload();
        check(fight().action.turn===1 && fight().action.guardian===f.guardian,"Wrong finishing reply");
        solve();
      } else {
        skill(m.voice ? "counter" : !moves.guard.lock && (m.damage || moves.strike.lock) ? "guard" : "strike");
        solve();
      }
    }
    check(!active() && $("#dawnNext"),"Combat ending");
  }
  for (const [k,q] of DAWN_LINES.entries()) {
    const answers=[k,...q.other].map(j=>replyData("dawn"+j));
    check(answers.length===3 && q.ask.ro && q.reply.en && q.tip,"Missing line");
    for (const text of [q.answer[0],q.answer[1],...q.answer[3]]) {
      check(replyMatches(text,answers[0]) && answers.filter(a=>replyMatches(text,a)).length===1,"Ambiguous "+text);
    }
  }
  seed(0); check($("#dawn").disabled && !$("#timeOfDay"),"Lesson gate");
  seed(1); tap("#dawn");
  check($('[data-chapter="1"]').disabled,"Early chapter");
  tap("#phraseBook"); check(!$(".journalEntry"),"Unearned phrase"); goBack();
  tap("#chapterStart"); tap(".showMeaning"); tap("#replyMode");
  check(!$("#mic").getClientRects().length && !$(".translation").hidden,"Quiet mode and translation");
  $("#friendReply").value="はしをわたります"; tap("#sayToFriend button.link"); reload();
  check(active().road===0,"Typed fork");
  tap("#meetGuardian"); tap("#talkMove"); tap("[data-quiet]");
  window.heard=["???"]; tap("#mic");
  check($("#friendReply").value==="???" && fight().trust===0,"Editable speech");
  window.heard=["持ちましょうか"]; tap("#mic"); tap("#sayToFriend button.link");
  check(fight().trust===1,"Speech reply"); reload();
  tap("[data-quiet]"); tap("#backMoves"); skill("magic");
  let a=fight().action;
  for(let j=0;j<phraseForms(a.lesson)[0].parts.length;j++) tap('[data-tile="'+j+'"]');
  tap("#cast"); check(fight().hp===6 && fight().trust===1 && !fight().shield && fight().hearts===3,"Mixed moves");
  tap("#talkMove"); tap("#replyMode"); reload(); answer(false);
  check(fight().hearts===2 && $(".railTip"),"Reply feedback");
  reload(); tap("#talkNext"); answer(false);
  check(fight().hearts===1 && !S.xp,"Wrong reply");
  tap("#talkNext"); answer();
  check(S.xp===50 && dawnTrust()===1 && dawnPhrases().length===2,"First reward");
  tap("#remember"); tap(".journalEntry summary");
  check($(".journalEntry[open] b").textContent===DAWN_LINES[0].answer[0],"Review line");
  tap("[data-quiet]"); tap(".journalEntry [data-say]");
  check(window.said===DAWN_LINES[0].answer[0],"Phrase audio"); tap("[data-quiet]"); goBack();
  start(1,1); tap("#talkMove"); answer(false);
  let save=cleanSave(S);
  check(save.dawn.active.stage==="gate" && !save.dawn.active.fight && save.dawn.chapters.length===1,"Backup mid-battle");
  tap("#talkNext"); answer(false); tap("#talkNext"); answer(false);
  check(fight().helped && fight().hearts===1 && app.innerText.includes("Reed Otter"),"Ally saved the last heart");
  reload(); tap("#talkNext"); answer(false);
  check(active().stage==="lost" && !fight() && S.xp===50,"Loss");
  reload(); tap("#meetGuardian"); check(fight().hearts===3,"Retry health");
  goBack(); tap("#leaveDawn"); tap("#stayDawn"); goBack(); tap("#leaveDawn"); tap("#restartDawn");
  check(!active() && S.xp===50 && $("#sayToFriend"),"Cancel attempt"); goBack();
  for (let i=1;i<4;i++) {
    start(i,0); befriend(); tap("#dawnNext");
  }
  check(S.xp===200 && dawnTrust()===4 && app.innerText.includes("The morning chorus"),"All allies");
  tap("#dawnHome");
  const looks=new Set([$(".villageScene").getAttribute("aria-label")]);
  for(let i=0;i<3;i++) { tap("#timeOfDay"); looks.add($(".villageScene").getAttribute("aria-label")); }
  check(looks.size===4 && [...looks].some(t=>t.includes("sunrise")),"Every sky");
  tap("#timeOfDay"); check(S.sky==="","Back to the clock");
  tap("#dawn");
  for(let i=0;i<4;i++) {
    start(i,1); battleToEnd(); tap("#dawnNext");
    check(app.innerText.includes(i===3?"A single voice":"An open door"),"Wrong ending");
    goBack();
  }
  check(dawnPhrases().length===16 && S.xp===280 && !dawnTrust(),"All routes");
  save=cleanSave(S);
  check(save.dawn.sun && dawnPhrases(save.dawn).length===16,"Restore collection");
  tap("#phraseBook"); check(app.querySelectorAll(".journalEntry").length===16,"Missing phrases");
  goBack(); start(3,1); befriend();
  check(dawnTrust()===1 && S.xp===280 && S.words[0].due===1234,"Replay reward or word schedule");
  save=cleanSave({...S,dawn:{sun:true,chapters:[{road:1,peace:"no",seen:99},{road:8}],active:{road:1,chapter:3,stage:"gate"}}});
  check(!save.dawn.sun && !save.dawn.active && dawnCount(save)===1 && dawnPhrases(save.dawn).length===2 && !dawnTrust(save.dawn),"Invalid backup");
  seed(20); tap("#dawn");
  for(let i=0;i<4;i++) {
    start(i,0);
    check(regionWords(0,fight()).length===100 && fight().lessons.length===20,"Full deck");
    battleToEnd(); tap("#dawnNext");
  }
  check(S.xp===200 && !dawnTrust(),"All battles");
  return "PASS: Dawn Bell, 8 guardians, 16 phrases, 3 endings, mixed moves, typing, voice, saves, restores and XP";
}
