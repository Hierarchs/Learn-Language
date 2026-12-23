"use strict";

// The lesson model is always form 0. Each additional line answers the same
// English task. Spaces in Japanese mark tile boundaries, not mandatory pauses.
// Append new lines after the existing ones to keep saved Magic tile IDs stable.
const PHRASE_VARIANTS = [
  [
    ["すみません、 ありがとうございます。","sumimasen, arigatou gozaimasu","Add ございます for a polite thank-you to someone you don’t know."],
    ["ありがとう、 すみません。","arigatou, sumimasen","Thank someone first, then acknowledge the trouble you caused."],
    ["ありがとうございます、 すみません。","arigatou gozaimasu, sumimasen","A polite way to say thanks and then apologize for the trouble."]
  ],
  [
    ["ともだちです。","tomodachi desu","When they ask who you are, the listener already knows you mean yourself."],
    ["わたしは ともだちですよ。","watashi wa tomodachi desu yo","The final よ adds reassurance or emphasis."],
    ["ともだちですよ。","tomodachi desu yo","When it’s clear who you mean, you can leave out わたしは and still use よ to reassure someone."]
  ],
  [
    ["みずと おちゃです。","mizu to ocha desu","Either drink can come first. Attach と to the first drink and です to the second."],
    ["おちゃと おみずです。","ocha to omizu desu","At a restaurant you may hear おみず for water."],
    ["おみずと おちゃです。","omizu to ocha desu","おみず is a polite way to say water. と connects it to tea."]
  ],
  [
    ["これを おねがいします。","kore o onegaishimasu","お願いします is a polite way to request the item you point to."],
    ["これ ください。","kore kudasai","People often leave out を when ordering in conversation."],
    ["これ おねがいします。","kore onegaishimasu","You can point to an item and say これ followed by お願いします."]
  ],
  [
    ["おてあらいは どちらですか。","otearai wa dochira desu ka","どちら is a polite way to ask which way to go."],
    ["トイレは どこですか。","toire wa doko desu ka","トイレ is a common everyday word for restroom."],
    ["トイレは どちらですか。","toire wa dochira desu ka","どちら makes this an especially polite request for directions."]
  ],
  [
    ["えきは ちかいですかね。","eki wa chikai desu ka ne","ね softens the question, as if wondering aloud."],
    ["えき、 ちかいですか。","eki, chikai desu ka","In speech a pause after 駅 can take the place of は."],
    ["えき、 ちかいですかね。","eki, chikai desu ka ne","Pause after えき and use かね to wonder aloud whether the station is close."]
  ],
  [
    ["いち、 に、 さん、 し、 ご。","ichi, ni, san, shi, go","し is another reading of four when counting aloud. Keep the numbers in order."]
  ],
  [
    ["ごはんが おいしいです。","gohan ga oishii desu","が highlights what tastes good. は sets the meal as the topic."],
    ["ごはん、 おいしいです。","gohan, oishii desu","A conversational compliment with a short pause after ごはん."]
  ],
  [
    ["ごめんなさい、 わかりません。","gomennasai, wakarimasen","ごめんなさい is a direct apology. Keep the negative ending ません."],
    ["すみません、 よく わかりません。","sumimasen, yoku wakarimasen","よく with a negative means you don’t quite understand."],
    ["ごめんなさい、 よく わかりません。","gomennasai, yoku wakarimasen","ごめんなさい works with よくわかりません when you’re sorry you don’t quite follow."]
  ],
  [
    ["じゃあ、 また あした。","jaa, mata ashita","じゃあ adds a friendly “well then” before saying goodbye."],
    ["また あしたね。","mata ashita ne","Add ね for a friendly goodbye to someone you know."],
    ["じゃあ、 また あしたね。","jaa, mata ashita ne","Combine じゃあ and ね when parting from a friend."]
  ],
  [
    ["かいさつは どちらですか。","kaisatsu wa dochira desu ka","Use どちら to ask politely which way the ticket gate is."],
    ["かいさつぐちは どこですか。","kaisatsuguchi wa doko desu ka","改札口 is another word for the ticket gate. Look for it on signs."],
    ["かいさつぐちは どちらですか。","kaisatsuguchi wa dochira desu ka","You can use どちら with 改札口 too."]
  ],
  [
    ["つぎで おります。","tsugi de orimasu","On a train, つぎで is enough to mean at the next stop."],
    ["つぎの えきで でんしゃを おります。","tsugi no eki de densha o orimasu","で marks where you get off. を marks the train you leave."],
    ["でんしゃを つぎの えきで おります。","densha o tsugi no eki de orimasu","Move the train and its particle を together. Keep で with the station."],
    ["つぎで でんしゃを おります。","tsugi de densha o orimasu","Start with the next stop, つぎで. You can still name the train."],
    ["でんしゃを つぎで おります。","densha o tsugi de orimasu","Mention the train first and use つぎで for the next stop."]
  ],
  [
    ["なにが おすすめですか。","nani ga osusume desu ka","Ask what’s recommended using なにが. Before です, 何 is read なん."],
    ["おすすめは なんでしょうか。","osusume wa nan deshou ka","でしょうか makes the question a little softer."]
  ],
  [
    ["ふたりで おねがいします。","futari de onegaishimasu","で tells the host how many people are in your group."],
    ["ふたり おねがいします。","futari onegaishimasu","A short polite answer at a restaurant. ふたり counts people."]
  ],
  [
    ["カードが つかえますか。","kaado ga tsukaemasu ka","が can mark what you can use. は makes the card the topic."],
    ["カード つかえますか。","kaado tsukaemasu ka","A common spoken question at the register, with the particle left out."],
    ["カードで はらえますか。","kaado de haraemasu ka","で marks the payment method. 払えますか asks if you can pay that way."]
  ],
  [
    ["ふくろは けっこうです。","fukuro wa kekkou desu","At checkout, 結構です politely declines a bag."],
    ["ふくろ いりません。","fukuro irimasen","Drop は in conversation, but keep ません so you decline the bag."],
    ["ふくろは だいじょうぶです。","fukuro wa daijoubu desu","When offered a bag, this means “I’m fine without one.” いりません is clearer."],
    ["ふくろ、 けっこうです。","fukuro, kekkou desu","At the register, pause after ふくろ and say けっこうです to decline."],
    ["ふくろ、 だいじょうぶです。","fukuro, daijoubu desu","A common spoken way to decline a bag when the cashier offers you one."]
  ],
  [
    ["にもつを ここに あずけても いいですか。","nimotsu o koko ni azukete mo ii desu ka","ここに makes “here” explicit. Keep を with the luggage."],
    ["ここに にもつを あずけても いいですか。","koko ni nimotsu o azukete mo ii desu ka","You can mention the place first. に stays with the place and を with the item."],
    ["にもつを あずけて いいですか。","nimotsu o azukete ii desu ka","In conversation you can leave out も in this permission question."],
    ["にもつを ここに あずけて いいですか。","nimotsu o koko ni azukete ii desu ka","Add ここに to specify where you’d like to leave your luggage."],
    ["ここに にもつを あずけて いいですか。","koko ni nimotsu o azukete ii desu ka","Lead with the place, then use the shorter ていいですか to ask permission."]
  ],
  [
    ["ちょうしょくは なんじからですか。","choushoku wa nanji kara desu ka","朝食 is a more formal word for breakfast, often heard at hotels."],
    ["あさごはんは なんじからでしょうか。","asagohan wa nanji kara deshou ka","でしょうか softens the question. から still asks for the starting time."],
    ["ちょうしょくは なんじからでしょうか。","choushoku wa nanji kara deshou ka","Use 朝食 and でしょうか together at a hotel desk."]
  ],
  [
    ["ゆっくり はなしてもらえますか。","yukkuri hanashite moraemasu ka","Ask “Could you speak slowly?” with the request ending てもらえますか."],
    ["ゆっくり はなしていただけますか。","yukkuri hanashite itadakemasu ka","ていただけますか makes this request especially polite."],
    ["ゆっくり はなしてくれませんか。","yukkuri hanashite kuremasen ka","てくれませんか is another polite way to ask someone to do something."]
  ],
  [
    ["さいふを なくして しまいました。","saifu o nakushite shimaimashita","しまいました conveys regret about losing the wallet."],
    ["さいふ、 なくしました。","saifu, nakushimashita","In speech, a pause can replace を. Keep ました to describe a past event."],
    ["さいふを なくしちゃいました。","saifu o nakushichaimashita","ちゃいました is a conversational contraction of てしまいました."],
    ["さいふ、 なくして しまいました。","saifu, nakushite shimaimashita","Pause after さいふ and use しまいました to express regret."],
    ["さいふ、 なくしちゃいました。","saifu, nakushichaimashita","In conversation, you can drop を and shorten てしまいました to ちゃいました."]
  ]
];

// Accept mixed kana and kanji without permitting arbitrary particles, synonyms
// or word order. Longer spellings come first so 改札口 stays a single word.
const PHRASE_READINGS = {
  "済みません":"すみません","有り難う":"ありがとう","有難う":"ありがとう","私":"わたし",
  "友達":"ともだち","友だち":"ともだち","お茶":"おちゃ","水":"みず","下さい":"ください",
  "お願い":"おねがい","お手洗い":"おてあらい","御手洗い":"おてあらい","何処":"どこ",
  "駅":"えき","近い":"ちかい","ご飯":"ごはん","御飯":"ごはん","美味しい":"おいしい",
  "分かり":"わかり","解り":"わかり","明日":"あした","改札口":"かいさつぐち","改札":"かいさつ",
  "次":"つぎ","降り":"おり","電車":"でんしゃ","お勧め":"おすすめ","お薦め":"おすすめ",
  "何が":"なにが","何時":"なんじ","何":"なん","二人":"ふたり","2人":"ふたり",
  "使え":"つかえ","払え":"はらえ","袋":"ふくろ","要り":"いり","結構":"けっこう",
  "大丈夫":"だいじょうぶ","荷物":"にもつ","預け":"あずけ","朝食":"ちょうしょく",
  "朝":"あさ","話し":"はなし","財布":"さいふ","失くし":"なくし","無くし":"なくし"
};
function phraseReading(text) {
  let s=kana(text);
  for (const [written,reading] of Object.entries(PHRASE_READINGS)) s=s.split(written).join(reading);
  return s;
}
const phraseParts=ja=>ja.replace(/[、。？！]/g,"").trim().split(/\s+/);
function phraseForms(n) {
  const [ja,ro,en,alt,tip]=LESSONS[n].p;
  return [{ja,ro,en,alt,tip},...PHRASE_VARIANTS[n].map(([ja,ro,tip])=>({ja,ro,en,tip,alt:[]}))]
    .map(f=>({...f,parts:phraseParts(f.ja)}));
}
function matchPhrase(forms,value) {
  const s=String(value).normalize("NFKC").trim();
  if (!s) return;
  const reading=phraseReading(s), exact=kana(s);
  // Try the exact romaji before folding long vowels. "to omizu" and
  // "to mizu" both work, but should play back as two different answers.
  return forms.find(f=>kana(f.ro)===exact || kana(f.ja)===reading)
    || forms.find(f=>replyMatches(s,f));
}
function phraseHint(n,value) {
  const s=phraseReading(value);
  if (n===3 && /^(それ|sore)/.test(s)) return "それ means “that one.” For the item near you, start with これ (kore).";
  if (n===6) return "Count up from one to five. Either よん (yon) or し (shi) works for four.";
  if (n===8 && /(わかります|wakarimasu)$/.test(s)) return "わかります means “I understand.” Use わかりません (wakarimasen) when you don’t follow.";
  if (n===15 && /(いります|irimasu)$/.test(s)) return "いります means you need it. To decline, try いりません (irimasen).";
  return "";
}
const prefixFits=(form,chosen)=>chosen.every((part,i)=>form.parts[i]===part);
const builtPhrase=(forms,chosen)=>forms.find(f=>f.parts.length===chosen.length && prefixFits(f,chosen));
function phraseTilesFor(forms,distractor) {
  const tiles=new Set(forms[0].parts);
  // Old saves use the original pieces followed by the distractor.
  if (distractor) tiles.add(distractor);
  for (const f of forms.slice(1)) for (const p of f.parts) tiles.add(p);
  return [...tiles];
}

function phraseList() {
  if (!S.learned) return elder();
  show(phraseList,elder,header("Phrase practice")+
    `<p class="small dim">Build a sentence from memory. Try another way to say it or listen to an example. Your review dates and XP stay the same.</p>
    <div>${LESSONS.slice(0,S.learned).map((l,n)=>place("phrase"+n,n+1,esc(l.p[2]),l.t+" · "+phraseForms(n).length+" ways")).join("")}</div>`);
  LESSONS.slice(0,S.learned).forEach((_,n)=>$("#phrase"+n).onclick=()=>practicePhrase(n));
}
function practicePhrase(n) {
  if (!Number.isInteger(n) || n<0 || n>=S.learned) return phraseList();
  phraseSession(n,phraseList);
}

// Use the same answers for the lesson bonus and a quick repeat from the Elder.
// Only the lesson's finish button can award XP.
function phraseSession(n,up,finish) {
  const forms=phraseForms(n), found=new Set(), parts=shuffle(phraseTilesFor(forms));
  let current=0, earned=null, chosen=[], complete=false;
  const practice=!finish;
  show(practice?practicePhrase:lesson,up,header("Phrase practice")+
    `<section class="phraseTask">
      <div class="row"><small class="grow">${esc(LESSONS[n].t)}</small><small id="phraseCount"></small></div>
      <h2 class="center">${esc(forms[0].en)}</h2>
      <div id="phraseModel" ${practice?"hidden":""}></div>
      <button class="link small" id="nextModel"></button>
    </section>
    <div class="buildPhrase">
      <div class="row"><div class="grow" id="built" lang="ja" aria-label="Your phrase"></div><button class="link small" id="undoPart">Undo</button></div>
      <div id="tiles">${parts.map((p,k)=>`<button lang="ja" data-part="${k}">${esc(p)}</button>`).join("")}</div>
      <div id="tileNote" class="small dim center" role="status"></div>
      <button class="link" id="tryForm" hidden>Try another way</button>
    </div>
    <form id="copy" class="row phraseInput">
      <button type="button" class="mic sm" id="mic" aria-label="Speak a phrase">${MIC}</button>
      <input id="copyText" aria-label="Type a phrase in Japanese" placeholder="Kana or romaji" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="160">
      <button class="link">Check</button>
    </form>
    <div class="small dim center" id="copyResult" role="status"></div>
    <div class="small dim center" id="note" role="status"></div>
    <button id="n" class="btn alt">${practice?"Back to phrases":"Skip bonus"}</button>`);
  const field=$("#copyText"), model=$("#phraseModel"), note=$("#tileNote"), result=$("#copyResult"), voice=$("#note");
  const counts=()=>$("#phraseCount").textContent=found.size+" / "+forms.length+" tried";
  function display(form,play) {
    current=forms.indexOf(form);
    model.hidden=false;
    model.innerHTML=`<div class="cloth center">
      <b lang="ja">${esc(form.ja)}</b>${romaji(form.ja,form.ro)}
      <button class="link small" data-say="${esc(form.ja)}">Listen</button>
      <button class="link small" data-say="${esc(form.ja)}" data-rate="0.55">Slowly</button>
      <div class="small dim">${mixed(form.tip)}</div></div>`;
    $("#nextModel").textContent="Another example · "+(current+1)+"/"+forms.length;
    if (play) speak(form.ja);
  }
  function redraw() {
    $("#built").innerHTML=chosen.map(p=>`<span>${esc(p)}</span>`).join("") || "…";
    $("#undoPart").disabled=!chosen.length;
    app.querySelectorAll("[data-part]").forEach(b=>{
      b.disabled=complete || chosen.includes(parts[+b.dataset.part]);
      b.classList.remove("wrong");
    });
    $("#tryForm").hidden=!complete;
    if (complete) $("#tryForm").textContent=found.size===forms.length?"Build it again":"Try another way";
  }
  function clearNotes() {
    result.textContent=voice.textContent="";
    result.classList.remove("correct");
  }
  function reset() {
    stopEar();
    chosen=[]; complete=false; field.value="";
    clearNotes();
    redraw();
    note.textContent="Tap the pieces you need, or enter your own wording.";
    if (practice) {
      model.hidden=true;
      $("#nextModel").textContent="Show an example";
    }
  }
  function solve(form,source) {
    if (!field.isConnected) return;
    stopEar();
    clearNotes();
    found.add(form);
    counts();
    earned=form;
    complete=true;
    chosen=form.parts.slice();
    if (source!=="type") field.value="";
    redraw();
    display(form,true);
    effects.play("correct");
    note.textContent=found.size===forms.length?"✓ You found every example.":"✓ That works. "+(practice?"Try a different wording.":"Bonus earned.");
    if (source==="type") { result.textContent="✓ Correct"; result.classList.add("correct"); }
    if (practice) { markPractice(); persist(); }
    else { $("#n").className="btn"; $("#n").textContent="Finish · +15 XP"; }
  }
  counts(); reset();
  if (!practice) display(forms[0],true);
  $("#nextModel").onclick=()=>{
    stopEar();
    const next=model.hidden?forms.find(f=>!found.has(f)) || forms[0]:forms[(current+1)%forms.length];
    display(next,true);
  };
  $("#tryForm").onclick=reset;
  $("#undoPart").onclick=()=>{
    stopEar(); complete=false; chosen.pop(); clearNotes(); field.value=""; redraw();
    note.textContent=chosen.length?"Choose the next piece.":"Start with any valid opening.";
  };
  app.querySelectorAll("[data-part]").forEach(b=>b.onclick=()=>{
    if (b.disabled || !b.isConnected) return;
    stopEar(); clearNotes(); field.value="";
    const next=[...chosen,parts[+b.dataset.part]];
    if (!forms.some(f=>prefixFits(f,next))) {
      const valid=forms.filter(f=>prefixFits(f,chosen));
      const suggestion=valid.find(f=>!found.has(f)) || valid[0];
      note.textContent="Try “"+suggestion.parts[chosen.length]+"” here, or undo the last piece.";
      b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
      effects.play("retry");
      return;
    }
    chosen=next;
    const match=builtPhrase(forms,chosen);
    if (match) return solve(match,"tiles");
    redraw(); note.textContent="Choose the next piece.";
  });
  field.oninput=()=>{
    stopEar();
    clearNotes();
    if (complete) {
      complete=false; chosen=[]; redraw();
      note.textContent="Check your new wording or try the tiles.";
    }
  };
  $("#copy").onsubmit=e=>{
    e.preventDefault(); stopEar();
    if (!field.value.trim()) return;
    const match=matchPhrase(forms,field.value);
    if (match) return solve(match,"type");
    clearNotes();
    result.textContent=phraseHint(n,field.value) || "I don’t recognize that wording. Try another version or listen to an example.";
    effects.play("retry");
  };
  micButton($("#mic"),voice,heard=>{
    for (const text of heard) {
      const match=matchPhrase(forms,text);
      if (match) return solve(match,"voice");
    }
    clearNotes();
    field.value=heard[0] || "";
    voice.textContent=phraseHint(n,field.value) || "Check what the mic heard. Edit the words or speak again.";
  });
  $("#n").onclick=()=>{
    if (!field.isConnected) return;
    if (practice) return phraseList();
    finish(earned?15:0,earned || forms[0]);
  };
}
