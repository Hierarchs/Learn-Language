// Run on trails.py's disposable Android bridge. Exercise real controls and the
// old save format, including a player who updated halfway through a fight.
() => {
  const check=(ok,msg)=>{if(!ok) throw Error(msg);};
  const tap=q=>{
    check($(q) && $(q).getClientRects().length && !$(q).disabled,"Missing "+q);
    $(q).click();
    check(document.documentElement.scrollWidth<=innerWidth,"Overflow after "+q);
    check(!/undefined|NaN/.test(app.innerText),"Bad text after "+q);
  };
  const seed=()=>{
    S={v:1,intro:true,xp:25,learned:1,words:{},quests:{},scenes:{},halls:{},quiet:true,still:true,streak:0};
    for(let k=0;k<5;k++) S.words[k]={st:1,due:Date.now()+HOUR};
    initPractice(); persist(); village();
  };
  const restore=()=>{ S=JSON.parse(Native.load()); initPractice(); village(); };
  const submit=text=>{ $("#wordInput").value=text; tap("#wordForm button"); };
  const prompt=keys=>keys.find(id=>storyWord(id).en===$("#wordPrompt").textContent);
  const fork=FORK_WORDS[0];
  seed();
  tap("#dawn"); tap("#chapterStart");
  check(!$("#sayToFriend") && !dawnBook().active && !S.storyWords,"Unseen fork already open");
  tap("#studyWords");
  for (const id of fork) {
    check($(".studyCard h1").textContent===storyWord(id).written && window.said===storyWord(id).kana,"Wrong card "+id);
    tap(".studyCard [data-rate]");
    tap("#studyNext");
  }
  check(!$("#wordMic").getClientRects().length && !$(".storyExample"),"Recall prompt leaked the answer");
  const miss=prompt(fork);
  submit("no idea");
  check(!recalled(storyRecord(miss)) && !S.dawn && S.xp===25 && !S.streak,"Miss granted progress");
  tap("#studyNext");
  const first=prompt(fork);
  check(first!==miss,"No interleaving");
  submit(storyWord(first).ro);
  check(S.streak===1 && storyRecord(first).interval===4*HOUR,"First recall");
  restore(); tap("#dawn"); tap('[data-chapter="0"]');
  check($(".studyIntro ul").children.length===3 && !$("#sayToFriend"),"Reload lost progress or bypassed a miss");
  tap("#testWords");
  for(let n=0;n<3;n++) {
    const id=prompt(fork), w=storyWord(id);
    if(n===0) {
      tap("#useSounds");
      const tiles=[...app.querySelectorAll("[data-sound]")];
      check(tiles.length>new Set(w.kana).size,"No distractors");
      for(const k of w.kana) tap('[data-sound="'+k+'"]');
      check($("#wordInput").value===w.kana,"Tap spelling");
      tap("#wordForm button");
    } else submit(n===1?w.written:w.ro);
  }
  check($("#sayToFriend") && storyRecord(miss).interval===SHORT_REVIEW && !window.listened,"Failed retry or quiet mode");
  check(!trailMatches("箸",storyWord("bridge")) && !trailMatches("橋",WORDS[76]),"Bridge and chopsticks");
  tap('[data-response="0"]');
  check(!$("#meetGuardian") && !dawnBook().active.fight && !storyRecord("turn"),"Started fight or taught wrong road");
  tap("#testWords"); tap("#teachAgain");
  const saved=cleanSave(JSON.parse(Native.load()));
  check(saved.dawn.active.road===0 && storyMissing(GUARDIAN_WORDS[0]).length===5,"Reveal bypass");
  S=saved; initPractice(); village(); tap("#dawn"); tap("#chapterStart"); tap("#testWords");
  tap("[data-quiet]");
  const id=prompt(GUARDIAN_WORDS[0]);
  window.heard=["???"]; tap("#wordMic");
  check($("#wordInput").value==="???" && !recalled(storyRecord(id)),"Speech mismatch");
  window.heard=[storyWord(id).kana]; tap("#wordMic");
  check(recalled(storyRecord(id)),"Speech recall");
  tap("[data-quiet]");
  for(let j=0;j<4;j++) submit(storyWord(prompt(GUARDIAN_WORDS[0])).ro);
  check($("#meetGuardian") && S.xp===25,"Guardian did not unlock or paid twice");
  tap("#meetGuardian"); tap("#talkMove");
  const fight=JSON.stringify(dawnBook().active.fight);
  delete S.storyWords; persist(); restore(); tap("#dawn"); tap("#chapterStart");
  check($("#testWords") && !$("#sayToFriend"),"2.3 fight skipped the check");
  passWords();
  check($("#sayToFriend") && fight===JSON.stringify(dawnBook().active.fight),"2.3 fight changed");
  const early=storyRecord(21);
  check(early && !S.words[21] && S.learned===1,"Story advanced a village lesson");
  addLessonWords(4);
  check(S.words[21]===early && !S.storyWords[21],"Duplicate review schedule");
  seed();
  S.dawn={chapters:[{road:0,seen:1,peace:true}],sun:false,active:null};
  dawnMap(); tap('[data-chapter="0"]');
  check($("#sayToFriend"),"Legacy chapter locked");
  tap("[data-back]"); tap("#catchUp"); passWords(); tap("#catchUp"); passWords();
  check(!$("#catchUp") && dawnCount()===1 && dawnTrust()===1 && S.xp===25,"Catch-up changed ending");
  check(storyMissing(GUARDIAN_WORDS[1]).length===4,"Taught the unvisited route");
  const old=JSON.stringify(S.storyWords);
  village(); tap("#storyShelf"); tap("#storyReview");
  for(let j=0;j<5;j++) submit(storyWord(prompt(Object.keys(S.storyWords))).ro);
  check($("#endReview") && old===JSON.stringify(S.storyWords),"Practice changed dates");
  for (const r of Object.values(S.storyWords)) r.due=1;
  village(); tap("#cta");
  for(let j=0;j<5;j++) submit(storyWord(prompt(Object.keys(S.storyWords))).ro);
  check(storyDue().length===4 && $("#moreWords") && S.xp===25,"Review batch or XP");
  check(Object.values(S.storyWords).filter(r=>r.interval===24*HOUR).length===5,"Spacing");
  const clean=cleanSave({...S,storyWords:{...S.storyWords, unknown:{st:9,due:1}, bogus:[],cat:{due:"oops"},sun:{st:55,passed:"yes",due:4}}});
  check(!clean.storyWords.unknown && !clean.storyWords.cat && !recalled(clean.storyWords.sun),"Import validation");
  seed();
  S.words[3]={st:0,restored:true,needsRecall:true,due:Date.now()+SHORT_REVIEW,interval:SHORT_REVIEW};
  lesson(1);
  check($(".studyIntro li").textContent===WORDS[3].en && !$(".tale"),"Hint counted as unaided");
  tap("#testWords"); submit("ie"); tap("#studyNext"); submit("iie");
  check(screen===lesson && S.learned===1 && recalled(cleanSave(S).words[3]),"New lesson requirements");
  seed();
  S.words[1].st=0;
  check(!hanaRules(null).includes("ありがとう (thank you)") && hanaRules(null).includes("はい (yes)"),"Hana assumed exposure was mastery");
  // Every checkpoint can be solved using the displayed Japanese or reading.
  const ids=[...Object.keys(STORY_VOCAB),...WORDS.map((_,i)=>i)];
  for (const key of ids) {
    const w=storyWord(key);
    for (const input of [w.ro,w.written,w.kana]) check(trailMatches(input,w),"Unanswerable "+key+" "+input);
  }
  for (const [i,friend] of FRIENDS.entries()) for (const s of friendStories(i,[]))
    for (const path of s.paths) for (const item of [path,...path.ends])
      check(FRIEND_WORDS[item.reply]!==undefined,friend.name+" missing "+item.reply);
  return "PASS: new and 2.3 saves, fork and guardian locks, tests, retry, quiet, voice, reviews, shared words, Hana and catch-up";
}
