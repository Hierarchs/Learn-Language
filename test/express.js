// On a fresh page with trails.py's disposable Native mock.
() => {
  const check=(ok,msg)=>{ if (!ok) throw Error(msg); };
  const tap=selector=>{
    const b=$(selector);
    check(b && !b.disabled && b.getClientRects().length,"Missing control "+selector);
    b.click(); passWords();
    check(!/undefined|NaN/.test(app.innerText),"Bad label after "+selector);
    check(document.documentElement.scrollWidth<=innerWidth,"Overflow after "+selector);
  };
  const trip=()=>S.rail.trip;
  const fight=()=>trip().fight;
  const reload=()=>{
    const before=JSON.stringify(S.rail);
    S=JSON.parse(Native.load()); initPractice(); village();
    tap("#express"); tap("#railStart");
    check(before===JSON.stringify(S.rail),"Resume changed state");
  };
  const seed=n=>{
    S={v:1,intro:true,xp:0,learned:n,words:{},quests:{},scenes:{},halls:{},streak:0,quiet:true,still:true};
    for(let j=0;j<5*n;j++) S.words[j]={st:1,due:Date.now()+8*HOUR};
    initPractice(); village();
  };
  const ask=(answer=0)=>{
    const t=trip(), slot=t.stage==="ask" ? t.first : 1-t.first;
    const k=railPuzzle(t.roll).prompts[slot].indexOf(answer);
    tap('[data-response="'+k+'"]');
  };
  const skill=k=>tap('[data-skill="'+k+'"]');
  const solve=()=>{
    $("#reply").value=duelAnswer(0,fight().action).ro;
    tap("#strike button.link");
  };
  const guard=()=>{
    const a=fight().action;
    check(new Set(a.options.map(k=>WORDS[k].en)).size===4,"Duplicate guard choice");
    tap('[data-choice="'+a.word+'"]');
  };
  function solveBattle() {
    for (let r=0;r<18 && fight();r++) {
      const f=fight(), move=intent(0,f);
      if (f.combo===3) {
        skill("ultimate"); solve(); reload();
        check(fight().action.turn===1 && fight().action.express===trip().first,"Ultimate lost its second line");
        solve();
      } else if (move.voice) {
        skill("counter"); solve();
      } else if (move.damage && !skills(0,f).guard.lock) {
        skill("guard"); guard();
      } else if (skills(0,f).strike.lock) {
        skill("guard"); guard();
      } else {
        skill("strike"); solve();
      }
    }
    check(trip().stage==="won" && !fight(),"Battle did not end");
  }
  function findOwner(miss=false) {
    const t=trip(), puzzle=railPuzzle(t.roll);
    check(t.stage==="match" && app.querySelectorAll(".railNote").length===2,"Missing clue");
    tap("#translateNotes"); check(!$(".translation").hidden,"Meaning");
    if (miss) {
      const bad=(puzzle.owner+1)%3;
      tap('[data-seat="'+bad+'"]');
      reload();
      check($('[data-seat="'+bad+'"]').disabled && !S.xp,"Wrong owner");
    }
    tap('[data-seat="'+puzzle.owner+'"]');
    check(!trip() && $("#railHome") && app.innerText.includes(RAIL_CASES[t.id].end),"Wrong ending");
    const xp=S.xp;
    solveRail(t);
    check(S.xp===xp,"Awarded twice");
    tap("#railHome");
  }
  for(const c of RAIL_CLUES) {
    check(new Set(c.answers.map(a=>a[1])).size===4,"Clue labels");
    c.answers.forEach(([text])=>check(text.split("|").length===3,"Missing translation"));
  }
  for(let roll=0;roll<RAIL_ROLLS;roll++){
    const p=railPuzzle(roll);
    for (let k=0;k<2;k++){
      check(p.seats.filter(row=>row[k]===p.facts[k]).length===2,"One clue gave it away");
      check(p.seats[p.owner][k]===p.facts[k],"Wrong owner");
    }
    check(p.seats.filter(r=>r[0]===p.facts[0] && r[1]===p.facts[1]).length===1,"Ambiguous puzzle");
  }
  seed(0); check($("#express").disabled,"Lesson gate");
  seed(1); tap("#express");
  check($('[data-paint="1"]').disabled,"Early train color");
  tap('[data-stamp="0"]'); tap('[data-witness="0"]');
  ask(1); check($(".railTip") && !S.xp,"Wrong question feedback"); tap("#railAgain");
  ask(2); tap("#railAgain");
  tap("#replyMode"); tap("[data-quiet]");
  window.heard=["???"]; tap("#mic");
  check($("#friendReply").value==="???" && trip().stage==="ask","Review transcript");
  tap("[data-quiet]");
  $("#friendReply").value="かばんはなにいろですか";
  tap("#sayToFriend button.link"); reload();
  check(trip().stage==="clue","Typed interview");
  tap("#railNext");
  check(fight().shield && !fight().combo,"Shield bonus");
  skill("strike"); reload(); solve();
  check(cleanSave(S).rail.trip.stage==="clue","Backup safe restart");
  for(let k=0;k<6 && fight();k++){skill("strike");tap("#skip");}
  check(trip().stage==="lost" && !S.xp,"Defeat");
  tap("#railNext"); check(fight().hearts===3 && fight().shield,"Fresh retry");
  solveBattle(); tap("#railNext"); tap("#replyMode"); ask(); tap("#railNext");
  findOwner(true);
  check(S.xp===40 && S.rail.stamps[0]===1 && S.streak===1,"First reward");

  seed(20);
  S.words[99].needsRecall=true;
  S.words[98].due=5;
  const words=JSON.stringify(S.words);
  trailState(0).won=[0,1,3]; trailState(0).fight=newDuel(0,3,trailState(0));
  const saved=JSON.stringify(S.trails);
  S.kit={weapon:"blade"};
  express();
  tap('[data-stamp="2"]');tap('[data-witness="1"]');
  tap("[data-back]");tap('[data-stamp="0"]');tap("#keepTrip");
  check(trip().id===2,"Cancelled switch lost progress");
  tap("[data-back]");tap('[data-stamp="0"]');tap("#replaceTrip");
  tap('[data-witness="1"]');ask();tap("#railNext");
  check(fight().combo===1 && !fight().shield && fight().kit.weapon==="blade","Combo and gear");
  const scratch=JSON.parse(JSON.stringify(fight()));
  const drawn=Array.from({length:100},()=>drawWord(0,scratch));
  check(drawn[0]===99 && drawn[1]===98 && new Set(drawn).size===100,"Adaptive word bag");
  for(let j=0;j<LESSONS.length;j++) {
    const answer=railEcho(j), parts=spellPieces(j);
    check(answer.reading && trailMatches(answer.ro,answer),"Missing echo "+j);
    check(parts.every(Boolean) && new Set(parts).size===parts.length &&
      kana(parts.slice(0,phraseForms(j)[0].parts.length).join(""))===kana(LESSONS[j].p[0]),"Magic pieces "+j);
  }
  fight().lessons[0]=14; skill("magic"); tap('[data-tile="0"]');reload();
  tap('[data-tile="1"]');tap("#cast");
  check(fight().report.ok && fight().hp===11,"Katakana magic");
  window.said="";
  for(let i=0;i<6;i++){
    if (i) {
      tap('[data-stamp="'+i+'"]');tap('[data-witness="'+i%2+'"]');
      ask(); tap("#railNext");
    }
    solveBattle(); tap("#railNext"); ask(); tap("#railNext");
    findOwner();
    check(stampsOwned()===i+1 && S.rail.stamps[i]===3 && S.xp===25+15*(i+1),"Stamp or daily reward "+i);
    if (i%2===1) tap('[data-paint="'+((i+1)/2)+'"]');
  }
  check(JSON.stringify(S.trails)===saved && JSON.stringify(S.words)===words && window.said,"Affected other saves or Quiet mode");
  const copy=cleanSave(S);
  check(copy.rail.paint===3 && copy.rail.last===railDay() && stampsOwned(copy)===6,"Backup");
  const bad=cleanSave({...S,rail:{paint:3,stamps:[99,"2",-2],last:20260230,trip:{id:-1,stage:"match"}}});
  check(!stampsOwned(bad) && !bad.rail.paint && !bad.rail.trip && !bad.rail.last,"Invalid restore");

  const replay=()=>{
    tap('[data-stamp="0"]'); tap('[data-witness="0"]');ask();tap("#railNext");
    solveBattle();tap("#railNext");ask();tap("#railNext");findOwner();
  };
  replay(); check(S.xp===115,"Same-day repeat");
  S.rail.last=railDay(dayBack(new Date(),1));
  replay(); check(S.xp===140 && S.rail.last===railDay(),"New day");
  check(railDay(new Date(2027,0,1))===20270101,"Local calendar");
  return "PASS: 6 cases, "+RAIL_ROLLS+" puzzle layouts, 100 words, 20 lessons, saves, gear, rewards, daily reset, Quiet mode";
}
