// Run on a disposable save with the Native mock in trails.py.
() => {
  const assert = (ok, msg) => { if (!ok) throw Error(msg); };
  const tap = s => {
    const b = $(s);
    assert(b && !b.disabled && b.getClientRects().length, "Missing or hidden " + s);
    b.click(); passWords();
    assert(document.documentElement.scrollWidth <= innerWidth, "Overflow after " + s);
  };
  const reply = s => { $("#friendReply").value=s; tap("#sayToFriend button.link"); };
  const choose = j => tap('[data-response="' + j + '"]');
  const person = i => tap('[data-person="' + i + '"]');
  const seed = () => {
    S = {v:1,intro:true,xp:0,learned:6,words:{},quests:{},scenes:{},halls:{},streak:0,quiet:true,still:true};
    for (let k=0; k<30; k++) S.words[k]={st:1,due:5};
    initPractice();
  };
  seed();
  S.learned=0;
  village();
  assert($("#friends").disabled, "First Voices lock");
  seed();
  village(); tap("#friends");
  assert(!$("#festival") && !friendOpen(1), "Initial rescue and festival locks");
  person(0); tap("#visit"); tap(".showMeaning");
  assert(!$(".translation").hidden && $(".answerLine .translation").innerText==="Yes.", "Translations");
  tap("#replyMode");
  assert(!$("#mic").getClientRects().length && $(".responseChoices").hidden, "Quiet recall");
  reply("unrelated");
  assert(!S.xp && !S.friends && $("#note").innerText.includes("Show choices"), "Bad guess advanced story");
  tap("[data-quiet]");
  window.heard=["いいえ"];
  tap("#mic");
  assert(!S.friends && $("#friendReply").value==="いいえ", "Check transcript before committing");
  tap("[data-quiet]");
  reply("hai");
  assert(friendRecord(0).pending===0 && !Native.load().includes("いいえ"), "Edited answer");
  S=cleanSave(JSON.parse(Native.load()));
  initPractice(); village(); tap("#friends"); person(0); tap("#visit");
  assert($(".lastLine").innerText.includes("はい") && S.recallReplies, "Restore pending choice");
  reply("うさぎ");
  assert(S.xp===20 && friendRecord(0).done[0]==="00" && friendContext().includes("Mochi"), "Kana reply");
  tap("#storyNext"); tap(".memory summary"); tap("[data-revisit]");
  tap("#replyMode"); choose(1); choose(0);
  assert(S.xp===20 && friendRecord(0).done[0]==="00", "Journal replay overwrote memory");
  const bad = cleanSave({...S,festival:"thanks",friends:{hana:{done:["10","11x"],pending:2},ren:{done:["00"]}}});
  assert(!bad.festival && !bad.friends.ren && bad.friends.hana.done.join("")==="10" &&
    bad.friends.hana.pending===undefined, "Invalid backup data restored");

  seed();
  for (const k of Object.keys(FRIEND_REPLIES)) {
    const a=replyData(k);
    assert([a.ja,a.ro,...a.alt].every(s=>replyMatches(s,a)), "Reply spellings for "+k);
  }
  const memories=new Set();
  for (let i=0; i<4; i++) {
    if (i) {
      assert(!friendOpen(i), "Open before rescue");
      trailState(i-1).won=[0,1,3];
      trailMap(i-1); tap("#localVisit"); tap("[data-back]");
      assert($("#localVisit"), "Back to trail");
    }
    assert(friendOpen(i) && lanternCount()===i, "Rescue unlock");
    for (let n=0; n<3; n++) {
      const scene=friendStories(i,friendRecord(i).done)[n];
      for (let a=0; a<2; a++) for (let b=0; b<2; b++) {
        const path=scene.paths[a], end=path.ends[b];
        friends(); person(i);
        if (!a && !b) tap("#visit");
        else {
          const replay=$('[data-revisit="'+n+'"]');
          replay.closest("details").open=true;
          tap('[data-revisit="'+n+'"]');
        }
        choose(a);
        assert($(".speechCard b").textContent===path.line.ja,"Wrong follow-up");
        choose(b);
        assert($(".storyEnd p:not(.reward)").textContent===end.memory && $(".speechCard b").textContent===end.line.ja,
          "Wrong outcome "+[i,n,a,b]);
        memories.add(end.memory);
        assert(S.xp===20*(3*i+n+1) && friendRecord(i).done[n]==="00", "Replay changed XP or original");
        assert(friendRecord(i).pending===undefined, "Unfinished choice");
      }
    }
    assert(lanternCount()===i+1, "Missing lantern");
  }
  assert(memories.size===48 && S.xp===240, "Expected 48 outcomes and 240 XP");
  friends(); tap("#festival");
  assert(app.querySelectorAll(".nightArt>div svg").length===4 && $(".stageText").innerText.includes("paper moon"),
    "Festival guests or endings");
  choose(0); tap("#nightHome");
  assert(S.festival==="thanks" && cleanSave(S).festival==="thanks" && S.xp===240, "Festival restore");
  delete S.festival;
  FRIENDS.forEach(p=>S.friends[p.id].done[2]="11");
  friends(); tap("#festival");
  assert($(".stageText").innerText.includes("gold stars"), "Festival choices");
  choose(1);
  assert(S.festival==="tomorrow" && $("#nightHome"), "Alternate closing");
  return "PASS: 12 stories, 48 outcomes, both festival replies, saves, replay XP, Quiet mode, typed and voice replies";
}
