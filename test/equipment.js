// Exercise gear and all three hunts through the same controls used by players.
// Use only on the isolated test page in trails.py.
() => {
  const check=(ok,msg)=>{ if (!ok) throw Error(msg); };
  const fits=s=>{
    check(document.documentElement.scrollWidth<=innerWidth,"Overflow after "+s);
    check(!app.innerText.includes("undefined") && !app.innerText.includes("NaN"),"Bad label after "+s);
  };
  const tap=s=>{
    const b=$(s);
    check(b && !b.disabled && b.getClientRects().length,"Missing control "+s);
    b.click(); passWords();
    fits(s);
  };
  const item=k=>tap('[data-item="'+k+'"]');
  const fight=i=>trailState(i).fight;
  const skill=k=>tap('[data-skill="'+k+'"]');
  const solve=i=>{
    $("#reply").value=duelAnswer(i,fight(i).action).ro;
    tap("#strike button.link");
  };
  const guard=i=>tap('[data-choice="'+fight(i).action.word+'"]');
  const missGuard=i=>{
    skill("guard");
    const a=fight(i).action;
    tap('[data-choice="'+a.options.find(k=>k!==a.word)+'"]');
  };
  const cast=i=>{
    for(let k=0;k<phraseForms(fight(i).action.lesson)[0].parts.length;k++) tap('[data-tile="'+k+'"]');
    tap("#cast");
  };
  const reload=()=>{
    S=JSON.parse(Native.load());
    initPractice();
    village();
  };
  const seed=()=>{
    S={v:1,intro:true,xp:0,learned:6,words:{},quests:{},scenes:{},halls:{},streak:0,quiet:true,still:true};
    for (let k=0;k<30;k++) S.words[k]={st:1,due:k+1};
    initPractice();
  };
  seed();
  village(); tap("#equipment");
  check(!$(".worn") && app.querySelectorAll(".unearned").length===4,"Initial locks");
  setEquipment("weapon",0);
  check(!S.kit,"Locked item");
  item(0);
  check(!$("#openHunt"),"Hunt before crest");
  tap('[data-node="0"]');
  for(let j=0;j<3;j++){skill("strike"); solve(0);}
  check(S.xp===20 && !S.kit,"Win pays once without forcing gear");
  tap("#equipDrop"); tap("#map");
  check(S.kit.weapon==="blade","Equip from drop");
  tap('[data-node="1"]'); skill("strike"); solve(0);
  check(skills(0,fight(0)).strike.power===4 && $(".strike.powered"),"Blade combo bonus");
  tap("[data-back]"); tap("#loadout"); item(0);
  check(!S.kit.weapon && fight(0).kit.weapon==="blade","Kit snapshots");
  reload();
  tap("#adventure"); tap('[data-region="0"]'); tap('[data-node="1"]');
  check(skills(0,fight(0)).strike.power===4,"Resume kept the weapon");
  delete fight(0).kit;
  check(skills(0,fight(0)).strike.power===3,"A legacy duel stays unequipped");

  seed();
  const unlock=()=>{
    S.friends={};
    FRIENDS.forEach(p=>S.friends[p.id]={done:["00","01","11"]});
    for(let i=0;i<3;i++) trailState(i).won=[0,1,2,3];
  };
  unlock();
  // An existing 1.7 save owns the first three weapons and all four charms.
  equipment();
  check(app.querySelectorAll(".unearned").length===1,"1.7 weapons");
  item(1); tap('[data-rack="charm"]');
  check(!$(".unearned"),"1.7 keepsakes");
  item(2);
  check(S.kit.weapon==="fan" && S.kit.charm==="cup","Independent slots");
  trailFight(0,1);
  skill("strike"); tap("#skip");
  skill("guard"); guard(0);
  check(fight(0).hearts===2 && skills(0,fight(0)).magic.power===4,"Fan at rest");
  skill("magic"); cast(0);
  check(fight(0).hearts===3 && fight(0).spent==="cup","Cup restores heart");
  const f=fight(0);
  f.combo=2; f.hearts=2; trailFight(0,1);
  check(skills(0,f).magic.power===6,"Fan against an attack");
  skill("magic"); cast(0);
  check(f.hearts===2 && !fight(0),"Cup only heals once");
  S.kit={charm:"rabbit"};
  trailFight(0,3);
  skill("strike"); tap("#skip");
  check(!fight(0).shield && !fight(0).spent,"Shield before rabbit");
  missGuard(0);
  check(fight(0).hearts===3 && fight(0).spent==="rabbit","Rabbit saved a heart");
  missGuard(0);
  check(fight(0).hearts===2,"Rabbit only once");
  trailState(0).fight=null;
  S.kit={weapon:"bow",charm:"bell"};
  trailFight(0,4); passWords();
  skill("counter"); solve(0);
  check(fight(0).hp===13 && fight(0).combo===2,"Bow and bell synergy");
  trailState(0).fight=null;
  S.kit={charm:"ticket"};
  trailFight(0,4);
  check(fight(0).combo===1 && !$(".magic").disabled,"Ticket opener");
  for(let j=0;j<3;j++){missGuard(0);}
  check($("#huntAgain") && !sealCount() && !S.xp,"Defeat awards nothing");
  tap("#huntAgain"); tap("#startHunt");
  check(fight(0).round===0 && fight(0).combo===1,"Retry");
  trailState(0).fight=null;
  S.kit={weapon:"blade",charm:"rabbit"};
  const words=JSON.stringify(S.words);
  const hunt=(i,branch)=>{
    trailMap(i);
    tap("#openHunt"); tap("#startHunt");
    let decisions=0;
    for(let j=0;j<20 && fight(i);j++){
      const d=fight(i);
      if(d.aid==="pending"){
        decisions++;
        const before=JSON.stringify(d);
        reload(); tap("#adventure"); tap('[data-region="'+i+'"]'); tap("#openHunt");
        check(JSON.stringify(fight(i))===before,"Resume ally choice");
        if (branch) {
          tap("#replyMode");
          const send=s=>{ $("#friendReply").value=s; tap("#sayToFriend button.link"); };
          send("wrong");
          check(fight(i).aid==="pending","Invalid choice");
          send(replyData(HUNTS[i].routes[1][0]).ro);
          check(fight(i).shield,"Typed shield route");
          S.recallReplies=false;
        } else {
          tap('[data-response="0"]');
          check(fight(i).combo===3,"Combo route");
        }
        check($(".supportNote") && intent(i,fight(i)).id===HUNTS[i].pattern[1][0],"Second phase");
      } else if(d.combo===3) {
        skill("ultimate"); solve(i); solve(i);
      } else if(intent(i,d).voice) {
        skill("counter"); solve(i);
      } else if(intent(i,d).damage) {
        skill("guard"); guard(i);
      } else {
        skill("strike"); solve(i);
      }
    }
    check(!fight(i) && decisions===1 && $("#map") && trailState(i).bestHunt,"Unfinished hunt "+i);
    check(app.innerText.includes(HUNTS[i].routes[branch][3]),"Wrong choice in ending");
  };
  for(let i=0;i<3;i++){
    for(let j=0;j<3;j++){
      const a=huntAnswer(i,j);
      check(a.line && [a.ja,a.ro].every(s=>trailMatches(s,a)),"Counter prompt");
    }
    hunt(i,0);
    const best=trailState(i).bestHunt;
    check(S.xp===40*(i+1) && sealCount()===i+1,"Hunt reward");
    if (i===2) {
      tap("#equipDrop");
      check(S.kit.weapon==="brush","Dawn brush unlock");
    }
    hunt(i,1);
    check(!$("#equipDrop") && S.xp===40*(i+1) && trailState(i).bestHunt<=best,"Replay payout or record");
  }
  S=cleanSave(JSON.parse(Native.load()));
  check(sealCount()===3 && S.kit.weapon==="brush" && S.kit.charm==="rabbit","Restore equipment");
  const d=newDuel(0,0,trailState(0));
  check(skills(0,d).guard.power===1 && skills(0,d).ultimate.power===9,"Dawn brush abilities");
  check(words===JSON.stringify(S.words) && window.said && !window.listened,"Review schedule or Quiet mode");
  const bad=cleanSave({...S,trails:{cedar:{won:[0],bestHunt:1},pass:{won:[3],bestHunt:-1}},
    kit:{weapon:"brush",charm:"ticket-injected"}});
  check(!sealCount(bad) && !Object.keys(bad.kit).length,"Invalid gear or records");
  return "PASS: 8 items, upgrade, snapshots, 3 hunts, 6 endings, defeat and retry, no duplicate payouts, records and backups";
}
