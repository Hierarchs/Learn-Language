// Exercise gameplay through the rendered controls with a simulated Android bridge.
// Run this function on a disposable test page, never on a player's real save.
() => {
  const assert = (value, message) => { if (!value) throw Error(message); };
  function tap(selector) {
    const button = $(selector);
    assert(button && !button.disabled, "Missing or disabled " + selector);
    button.click(); passWords();
    assert(document.documentElement.scrollWidth <= innerWidth, "Overflow after " + selector);
  }
  function reply(text) {
    $("#reply").value = text;
    tap("#strike button.link");
  }
  const fight = i => trailState(i).fight;
  const skill = key => tap('[data-skill="' + key + '"]');
  const guard = i => tap('[data-choice="' + fight(i).action.word + '"]');
  const solve = i => reply(duelAnswer(i, fight(i).action).ro);
  function cast(i) {
    const a = fight(i).action;
    for (let k = 0; k < phraseForms(a.lesson)[0].parts.length; k++) tap('[data-tile="' + k + '"]');
    tap("#cast");
  }
  function resume(i) {
    const old = JSON.stringify(fight(i));
    S = JSON.parse(Native.load());
    initPractice();
    trailFight(i, fight(i).node);
    assert(JSON.stringify(fight(i)) === old, "Reload changed the action");
  }

  S = {v:1, intro:true, xp:0, learned:6, words:{}, quests:{}, scenes:{}, halls:{}, streak:0, quiet:true, still:true};
  for (let k=0; k<30; k++) S.words[k]={st:1,due:5};
  initPractice();
  const words = JSON.stringify(S.words);
  trailFight(0,0);
  assert($(".magic").disabled && $(".heal").disabled && $(".ultimate").disabled, "Opening locks");
  skill("strike");
  const lost = fight(0).action.word;
  reply("unknown");
  resume(0);
  reply("unknown");
  assert(fight(0).hearts === 2 && trailState(0).weak.includes(lost), "Miss and free retry");
  skill("heal");
  assert(fight(0).action.word === lost, "Healing uses missed word");
  solve(0);
  assert(fight(0).hearts === 3 && fight(0).healed && !trailState(0).weak.length, "Heal and block");
  skill("magic");
  tap('[data-tile="1"]');
  resume(0);
  tap("#undo");
  cast(0);
  assert(fight(0).hp === 2 && fight(0).combo === 0, "Magic cost");
  skill("counter");
  solve(0);
  assert(S.xp === 20 && !fight(0), "First win");
  trailFight(0,1);
  skill("strike"); solve(0);
  assert(fight(0).hp === 5 && intent(0,fight(0)).damage === 2, "Fox weakness and heavy attack");
  skill("guard"); resume(0); guard(0);
  assert(fight(0).hearts === 3, "Guard absorbs pounce");
  skill("magic"); cast(0);
  assert(!fight(0) && S.xp === 40, "Killing blow");
  trailFight(0,2);
  for(let k=0;k<4;k++){ skill("guard"); guard(0); }
  assert(!fight(0) && S.xp === 60, "Bell weakness");
  trailFight(0,3);
  assert(fight(0).shield && fight(0).hp===12, "Path rewards");
  skill("strike"); solve(0);
  assert(!fight(0).shield && fight(0).hearts===3 && $(".strike").disabled, "Shield and stolen Strike");
  skill("guard"); guard(0);
  assert(!$(".strike").disabled, "Strike returns");
  skill("strike"); solve(0);
  skill("ultimate"); solve(0);
  resume(0);
  assert(fight(0).action.turn===1 && fight(0).combo===3, "Two-part Ultimate");
  solve(0);
  assert(fight(0).combo===0 && fight(0).hearts===3 && fight(0).hp===1, "Ultimate interrupts");
  skill("strike"); solve(0);
  assert(fight(0).rescue && fight(0).deck.length===3 && S.xp===60, "Can't skip the rescue");
  reply("こんにちは"); tap("#continue");
  tap("#hint"); tap("#hint");
  resume(0);
  reply("いいえ"); tap("#continue");
  resume(0);
  assert($(".challenge").innerText.includes("lantern"), "Quiet branch");
  reply("ありがとう");
  assert(S.xp===110 && cleanSave(S).trails.cedar.ending==="lantern", "Single hint charge and ending backup");

  for(let i=0;i<3;i++) {
    for(let n=0;n<4;n++) {
      const oldXp=S.xp;
      const state=trailState(i);
      trailMap(i);
      if (state.won.includes(n)) tap("#practice");
      tap('[data-node="'+n+'"]');
      for(let round=0;round<15 && fight(i) && !fight(i).deck;round++) {
        const f=fight(i), move=intent(i,f);
        if (f.combo===3) {
          skill("ultimate"); solve(i); solve(i);
        } else if (move.voice) {
          skill("counter"); solve(i);
          if (fight(i)) assert(!fight(i).curse,"Countered curse");
        } else if (move.damage > 0) {
          skill("guard");
          assert(new Set(f.action.options).size===4,"Four distinct choices");
          assert($(".written strong").textContent===WORDS[f.action.word].ja && window.said===WORDS[f.action.word].ja,"Quiet mode still speaks");
          guard(i);
        } else {
          skill("strike"); solve(i);
        }
      }
      if (n===3) {
        assert(fight(i).rescue && fight(i).hp===3,"Expected rescue");
        for (let k=0;k<3;k++) {
          const card = fight(i).deck[0];
          reply(trailLine(TRAILS[i],card).ro);
          if (k<2) tap("#continue");
        }
      }
      assert(!fight(i) && state.won.includes(n) && $("#map"), "Unfinished encounter "+i+"/"+n);
      assert(S.xp === oldXp + (i===0 ? 0 : n===3 ? 60 : 20), "Duplicate or missing payout");
    }
  }
  assert(trailState(0).ending==="bell" && homeStory(0).includes("bell"), "Bell path");
  assert(JSON.stringify(S.words)===words && !window.listened, "Review dates and Quiet mode");
  for(const i of [1,2]) {
    const state=trailState(i);
    state.fight=null;
    trailFight(i,3);
    if (i===1) {skill("strike");solve(i);}
    skill("guard"); guard(i);
    assert(i===1 ? skills(i,fight(i)).strike.power===0 : $(".guard").disabled, "Boss curse "+i);
    skill("magic"); cast(i);
    assert(!fight(i).curse && !$(".guard").disabled, "Curse expired");
  }
  // An updated phone resumes a partly answered pre-1.6 fight under the old rules.
  trailState(0).fight={node:3,max:5,hp:2,hearts:1,shield:true,hints:[0],missed:[],deck:[{word:1,options:[1,2,3,4]},{turn:2}]};
  persist();
  const before=S.xp;
  resume(0); tap('[data-choice="1"]'); tap("#continue"); reply("arigatou");
  assert(!fight(0) && S.xp===before, "Legacy replay");
  trailFight(0,0);
  skill("strike"); tap("#skip"); skill("strike"); tap("#skip"); skill("strike"); tap("#skip");
  assert($("#retry") && S.xp===before && !fight(0), "Defeat");
  tap("#retry");
  assert(fight(0).hearts===3 && fight(0).round===0, "Fresh retry");
  skill("strike");
  $("#reply").value = "draft";
  tap("[data-quiet]");
  assert($("#reply").value==="draft" && !S.quiet,"Switching modes keeps a typed draft");
  window.heard=["???"];
  tap("#mic");
  assert($("#reply").value==="???" && fight(0).hearts===3 && !fight(0).action.retried,"Speech can be edited for free");
  window.heard=["???",WORDS[fight(0).action.word].ja];
  tap("#mic");
  assert(fight(0).hp===4 && fight(0).combo===1, "Second speech alternative");
  skill("magic");
  tap('[data-tile="2"]'); tap('[data-tile="0"]'); tap("#cast");
  assert(fight(0).combo===0 && fight(0).hearts===2 && fight(0).hp===4,"Wrong spell");
  skill("guard");
  assert(window.said===WORDS[fight(0).action.word].ja,"Spoken Guard");
  tap("[data-quiet]");
  assert($(".written strong").textContent===window.said, "Guard keeps the word across modes");
  guard(0);
  assert(fight(0).hp===4 && fight(0).combo===1, "No free Guard damage at rest");
  assert(JSON.stringify(S.words)===words,"Adventure must not alter spaced reviews");
  return "PASS: 12 battles, 6 skills, 3 curses, 2 endings, legacy save, XP, retries, Quiet mode, voice alternatives";
}
