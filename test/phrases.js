// Exercise the same controls as a lesson, the Elder and a saved Magic turn.
() => {
  function check(value, message) { if (!value) throw Error(message); }
  function tap(selector) {
    const b=$(selector);
    check(b && b.getClientRects().length && !b.disabled, "Unavailable "+selector);
    b.click();
    check(document.documentElement.scrollWidth<=innerWidth,"Overflow after "+selector);
  }
  function piece(text) {
    const tile=Array.from(app.querySelectorAll("#tiles button")).find(b=>b.textContent===text);
    check(tile,"Missing "+text);
    tap('[data-part="'+tile.dataset.part+'"]');
  }
  function type(value) {
    $("#copyText").value=value;
    $("#copyText").dispatchEvent(new Event("input"));
    tap("#copy button.link");
  }
  function magic(n,tiles,chosen=[]) {
    const state=trailState(0), f=state.fight=newDuel(0,0,state);
    f.combo=2;
    f.action={key:"magic",lesson:n,tiles:tiles || spellPieces(n).map((_,k)=>k),chosen};
    persist();
    return f;
  }
  function resume() {
    S=JSON.parse(Native.load());
    initPractice();
    trailFight(0,0);
    return trailState(0).fight;
  }
  function castPiece(n,part) { tap('[data-tile="'+spellPieces(n).indexOf(part)+'"]'); }

  S={v:1,intro:true,xp:0,learned:0,words:{},quests:{},scenes:{},halls:{},streak:0,quiet:true,still:true,effects:false};
  initPractice();
  elder();
  check(!$("#phraseList"),"Locked before first lesson");
  tap("#l0");
  for (let i=0;i<6;i++) tap("#n");
  const timer=window.setTimeout;
  try {
    window.setTimeout=fn=>fn();
    for (let i=0;i<5;i++) {
      const k=WORDS.findIndex(w=>w.ja===$(".written strong").textContent);
      tap('[data-k="'+k+'"]');
    }
  } finally { window.setTimeout=timer; }
  check(!$("#phraseModel").hidden && !$("#mic").getClientRects().length,"Lesson model and Quiet mode");
  piece("ありがとう"); piece("すみません");
  tap("#tryForm"); piece("すみません"); piece("ありがとうございます");
  tap("#n");
  check(S.xp===40 && S.learned===1 && S.streak===1,"Only one lesson bonus");
  village(); tap("#elder"); tap("#phraseList");
  check($("#phrase0") && !$("#phrase1"),"Only finished lessons available");

  S.learned=LESSONS.length;
  for (let k=0;k<WORDS.length;k++) S.words[k]={st:1,due:Date.now()+HOUR};
  initPractice();
  const records=JSON.stringify(S.words);
  phraseList();
  let count=0;
  LESSONS.forEach((lesson,n)=>{
    const forms=phraseForms(n);
    check(forms.length>=2,"No variation in "+n);
    tap("#phrase"+n);
    check($("#phraseModel").hidden,"Memory first");
    tap("#nextModel"); tap("#nextModel");
    check(window.said===forms[1].ja,"Example playback");
    forms.forEach((form,i)=>{
      if (i) tap("#tryForm");
      for (const value of [form.ro,form.ja,...form.alt]) {
        check(matchPhrase(forms,value)===form,"Answer not recognized "+value);
      }
      form.parts.forEach(piece);
      check(!$("#tryForm").hidden && window.said===form.ja,"Tile answer "+form.ja);
      check($("#phraseCount").textContent.startsWith((i+1)+" / "),"Distinct wordings");
      count++;
    });
    tap("#n");
  });
  tap("#phrase2");
  piece("みずと"); piece("みずです");
  check($("#tileNote").textContent.includes("おちゃです") && $("#tryForm").hidden,"Wrong drink hint");
  tap("#undoPart"); check($("#undoPart").disabled,"Undo to empty");
  type("水とお茶です！");
  check($("#copyResult.correct") && window.said===phraseForms(2)[1].ja,"Mixed kanji answer");
  type("お茶とみずです");
  check($("#copyResult.correct") && window.said===phraseForms(2)[0].ja,"Mixed original");
  type("みずとみずです");
  check(!$("#copyResult.correct") && $("#tryForm").hidden,"Wrong typed answer after a success");
  tap("#n"); tap("#phrase3"); type("kore wo onegaishimasu");
  check($("#copyResult.correct") && window.said===phraseForms(3)[1].ja,"Alternate romaji");
  type("それをください");
  check($("#copyResult").textContent.includes("これ"),"This and that hint");
  for (const [n,value] of [[2,"お茶です水と"],[3,"それをください"],[6,"いち に さん ご よん"],
    [8,"すみません分かります"],[14,"kado ga tsukaemasu ka"],[15,"袋はいります"],[16,"ここを荷物に預けていいですか"]]) {
    check(!matchPhrase(phraseForms(n),value),"Meaning changed "+value);
  }
  S.quiet=false; initPractice(); practicePhrase(15);
  window.heard=["袋はいります"]; tap("#mic");
  check($("#tryForm").hidden && $("#copyText").value===window.heard[0],"Mic polarity and editable transcript");
  check($("#note").textContent.includes("いりません"),"Negative ending hint");
  window.heard=["???","袋は結構です"]; tap("#mic");
  check(!$("#tryForm").hidden && window.said===phraseForms(15)[1].ja,"Second speech candidate");
  check(S.xp===40 && JSON.stringify(S.words)===records,"No XP or review changes from extra practice");

  magic(2,[2,0,1],[0]);
  const old=resume().action;
  check(old.tiles.slice(0,3).join()==="2,0,1" && $("#spellLine").textContent==="おちゃと","2.4 save");
  tap("#undo"); castPiece(2,"みずと");
  const f=resume();
  check($("#spellLine").textContent==="みずと" && f.action.tiles.join()===old.tiles.join(),"Resumed new tiles");
  castPiece(2,"おちゃです"); tap("#cast");
  check(f.report.ja===phraseForms(2)[1].ja && f.hp===2 && f.combo===1,"Resumed Magic damage");
  LESSONS.forEach((_,n)=>{
    for (const form of phraseForms(n)) {
      const duel=magic(n); trailFight(0,0);
      form.parts.forEach((p,i)=>{
        castPiece(n,p);
        if (i<form.parts.length-1) check($("#cast").disabled,"Premature cast "+form.ja);
      });
      tap("#cast");
      check(duel.report.ok && duel.report.ja===form.ja && window.said===form.ja,"Magic "+form.ja);
    }
  });
  const miss=magic(15); trailFight(0,0);
  castPiece(15,"ふくろは"); castPiece(15,"いります"); tap("#cast");
  check(!miss.report.ok && miss.hp===6 && miss.hearts<3,"Opposite meaning in Magic");
  return "PASS: "+count+" forms across "+LESSONS.length+" lessons and Magic, 2.4 saves, input, hints, speech, XP and mistakes";
}
