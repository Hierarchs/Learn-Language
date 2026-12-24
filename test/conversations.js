// Run on an isolated save with the mock Android bridge in test/trails.py.
() => {
  const check=(ok,msg)=>{if(!ok) throw Error(msg);};
  function tap(s) {
    const b=$(s);
    check(b && !b.disabled && b.getClientRects().length,"Unavailable "+s);
    b.click();
    check(document.documentElement.scrollWidth<=innerWidth,"Overflow after "+s);
  }
  const pick=id=>tap('[data-conversation="'+id+'"]');
  function type(s) { $("#conversationText").value=s; tap("#conversationForm .link"); }
  function seed(learned) {
    S={v:1,intro:true,xp:0,learned,words:{},quests:{},scenes:{},halls:{},streak:0,quiet:true,still:true,effects:false};
    for(let k=0;k<5*learned;k++) S.words[k]={st:1,due:Date.now()+HOUR};
    initPractice(); persist(); village();
  }
  function chooseTile(s) {
    const b=Array.from(app.querySelectorAll("[data-talk-tile]")).find(b=>b.textContent===s);
    check(b,"No tile "+s);
    tap('[data-talk-tile="'+b.dataset.talkTile+'"]');
  }
  function resume(id) {
    S=JSON.parse(Native.load());
    initPractice(); village(); tap("#conversations"); pick(id);
  }
  // Enumerate all prompt variations and all valid paths. Check every spelling
  // once per answer set, including both choices when the question allows either.
  let paths=0, checks=0;
  const tested=new Set();
  function visit(c,n,ids=[]) {
    const q=c.turn(n,ids);
    check(q.ja && q.ro && q.en && !/undefined/.test(JSON.stringify(q)),"Missing dialogue "+c.id);
    if(ids.length===4) {check(!q.options,"Too many turns"); paths++; return;}
    check(q.task && q.options.length && q.words.length<=5 && q.words.every(k=>storyWord(k).ja),"Missing parts "+c.id);
    const key=JSON.stringify(q.options);
    if(!tested.has(key)) {
      tested.add(key);
      for (const o of q.options) {
        const tiles=phraseTilesFor(q.options.map(o=>o.forms[0]));
        check(o.forms[0].parts.every(p=>tiles.includes(p)) && new Set(o.forms[0].parts).size===o.forms[0].parts.length,"Unbuildable "+o.id);
        for (const f of o.forms) for(const text of [f.ja,f.ro,...f.alt]) {
          const result=conversationAnswer(q,text);
          check(!conversationRepair(text) && result && result.id===o.id,"Rejected "+o.id+" · "+text);
          checks++;
        }
      }
    }
    for (const o of q.options) visit(c,n,[...ids,o.id]);
  }
  for (const c of CONVERSATIONS) for(let v=0;v<8;v++) visit(c,v);
  check(paths===368,"Unexpected path count "+paths);
  const [paper,tea,route,tickets,lunch,lost]=CONVERSATIONS;
  check(tea.turn(1,["water"]).ja!==tea.turn(1,["tea"]).ja,"Drink branch ignored");
  check(lunch.turn(1,["udon","away"]).ja!==lunch.turn(1,["udon","here"]).ja,"Lunch branch ignored");
  check(!conversationAnswer(tea.turn(0,[]),"お茶と水です"),"Both drinks accepted");
  check(!conversationAnswer(route.turn(2,["station"]),"左です"),"Opposite sign accepted");
  check(!conversationAnswer(lost.turn(6,["wallet","train","blue"]),"はい"),"Wrong item confirmed");
  check(!conversationAnswer(tickets.turn(2,["tokyo","aisle"]),"いいえ京都です"),"Changed trip destination");
  check(!conversationAnswer(lunch.turn(1,["udon","here","accept"]),"kado de"),"Short vowel for card");
  const bag=lunch.turn(0,["udon","away"]);
  check(conversationAnswer(bag,"袋はいりません").id==="decline" && conversationAnswer(bag,"袋は要ります").id==="accept","Named offer polarity");
  check(!conversationAnswer(bag,"氷をください"),"Wrong object for offer");
  check(conversationAnswer(tea.turn(0,["water"]),"氷なしでお願いします").id==="decline","No ice");
  check(conversationAnswer(tickets.turn(0,["kyoto"]),"窓側の席をお願いします").id==="window","Seat request");
  for(const [v,kind] of [["もう一度お願いします","repeat"],["mou ichido onegaishimasu","repeat"],["ゆっくりお願いします","slow"],
    ["yukkuri onegaishimasu","slow"],["すみません、わかりません","meaning"],["wakarimasen","meaning"]]) {
    check(conversationRepair(v)===kind,"Repair "+v);
  }

  seed(0);check($("#conversations").disabled,"New save lock");
  seed(1);tap("#conversations");
  check($('[data-conversation="tea"]').disabled,"Early topic lock");
  pick("paper");
  check($("#testWords") && !$("#conversationText"),"First words missing");
  tap("#testWords"); tap("#teachAgain"); tap("#studyNext");
  tap("[data-back]");pick("paper");passWords();
  check($("#npcLine") && !$("#mic").getClientRects().length && recalled(S.storyWords.cat),"Quiet after word check");
  const old=$("#npcLine").textContent;
  type("mou ichido onegaishimasu");type("ゆっくりお願いします");
  check(window.said===old && !S.conversations.paper.run.help && !S.conversations.paper.run.answers.length,"Repeat should be free");
  type("猫をください");
  check($("#testWords") && S.conversations.paper.run.answers[0].id==="cat","Follow-up checkpoint");
  passWords();
  check($("#npcLine").textContent.includes("ねこ"),"Speaker lost first choice");
  type("わかりません");
  check(!$("#translation").hidden && S.conversations.paper.run.help,"Meaning request");
  const same=$("#npcLine").textContent;
  resume("paper");
  check($("#npcLine").textContent===same && /Guided/.test($("#helpStatus").textContent),"Resume help or line");
  tap("#assemble");chooseTile("あか");tap("#undoTalk");chooseTile("あお");chooseTile("です");tap("#sendTiles");passWords();
  const run=S.conversations.paper.run, q=conversationTurn(paper,run);
  check(run.answers[1].id==="blue" && run.answers[1].help,"Tile answer");
  type(q.options[0].id==="yes"?"いいえ":"はい");
  check(run.answers.length===2 && run.help && $("#talkNote").textContent,"Wrong confirmation");
  tap("#modelReplies");
  check($("#models .storyExample"),"Example missing");
  type(q.options[0].forms[0].ro); passWords();
  check($("#npcLine").textContent.includes("あおい ねこ"),"Wrong final paper animal");
  const backup=cleanSave(JSON.parse(Native.load()));
  check(JSON.stringify(backup.conversations.paper.run)===JSON.stringify(run),"Backup lost progress");
  const bad=JSON.parse(JSON.stringify(backup));
  bad.conversations.paper.run.answers[0].id="<b>invalid</b>";
  check(!cleanSave(bad).conversations.paper,"Invalid path imported");
  tap("[data-quiet]");
  window.heard=["private unrecognized reply"];tap("#mic");
  check($("#conversationText").value===window.heard[0] && !Native.load().includes(window.heard[0]),"Transcript storage");
  window.heard=["?","ありがとうございます"];tap("#mic");
  check($("#newConversation") && !S.conversations.paper.run && S.xp===15 && S.streak===1,"Guided reward");
  tap('[data-retry-turn="1"]');type("あかです");
  check($("#newConversation") && S.xp===15 && !S.conversations.paper.run,"Retry changes progress");
  tap("#newConversation");passWords();
  check($("#npcLine").textContent!==old,"Repeated opener");
  for(let j=0;j<4;j++){
    const q=conversationTurn(paper,S.conversations.paper.run);
    type(q.options[0].forms[0].ro);passWords();
  }
  check(S.xp===20 && S.conversations.paper.clean && S.conversations.paper.wins===2,"Independent bonus");
  check(cleanSave(S).conversations.paper.clean,"Finished backup");

  seed(20);
  S.storyWords=Object.fromEntries(Object.keys(STORY_VOCAB).map(k=>[k,{st:1,due:Date.now()+HOUR}]));
  const dates=JSON.stringify([S.words,S.storyWords,S.scenes]);
  tap("#scenes");tap("#longTalk");
  for (const c of CONVERSATIONS) {
    pick(c.id);
    for(let round=0;round<2;round++){
      if(round)tap("#newConversation");
      for(let j=0;j<4;j++) {
        const q=conversationTurn(c,S.conversations[c.id].run);
        check($("#npcLine").textContent===q.ja && window.said===q.ja,"Prompt mismatch "+c.id);
        const choice=q.options[round%q.options.length];
        if(round) {
          tap("#assemble");
          choice.forms[0].parts.forEach(chooseTile);
          tap("#sendTiles");
        } else type(choice.forms[0].ro);
      }
      check($("#newConversation") && app.querySelectorAll(".talkRecord").length===4,"End review");
    }
    tap("[data-back]");
  }
  check(S.xp===120 && conversationCount()===6 && !conversationPending(),"Duplicate XP");
  check(dates===JSON.stringify([S.words,S.storyWords,S.scenes]),"Rescheduled known words");
  tap("[data-back]"); check($("#longTalk"),"Return to Everyday Japanese");
  return "PASS: "+paths+" conversation paths, "+checks+" answer checks, vocabulary, meaning, repairs, retries, Quiet mode, voice, backup and XP";
}
