"use strict";

// Ten new homes across the river. Each position corresponds to one lesson.
const villageLots = [
  [12,116],[58,120],[104,116],[149,120],[195,116],[241,120],[286,116],
  [34,156],[84,154],[158,154],[210,156],[264,154],
  [6,84],[46,81],[86,85],[126,82],[166,85],[206,81],[246,85],[286,81]
];

function replyMatches(value, answer) {
  const key = s => {
    const text = String(s).normalize("NFKC").trim();
    if (!/^[a-zāīūēō\s.,!?'’-]+$/i.test(text)) return kana(text);
    // Keep the vowel length of カード and the difference between ie and iie.
    if (/^ie$/i.test(text) && answer.ro === "iie") return "";
    if (/kaado/.test(answer.ro) && /kado/i.test(text)) return "";
    return latin(text);
  };
  const typed = key(value);
  return !!typed && [answer.ja, answer.ro, ...answer.alt].some(s => key(s) === typed);
}

const SHORT_REVIEW = 10 * 60000;
function scheduleWord(record, assisted, choice) {
  // A short follow-up must require production, even if the last turn was a quiz.
  record.restored = true;
  if (assisted || choice) {
    record.needsRecall = true;
    record.interval = assisted ? SHORT_REVIEW : 4 * HOUR;
  } else {
    record.st = Math.min(STEPS.length - 1, record.st + 1);
    record.needsRecall = false;
    record.interval = STEPS[record.st];
  }
  record.due = Date.now() + record.interval;
  if (assisted) return "Try it from memory in 10 minutes. Your review stage stays the same.";
  if (choice) return "You recognized it. Recall it without choices in 4 hours.";
  return "Next review in " + span(record.interval) + ".";
}
function dueLabel(record) {
  if (!record) return "New";
  const ms = record.due - Date.now();
  if (ms <= 0) return "Due now";
  if (ms < HOUR) return Math.ceil(ms / 60000) + " min";
  if (ms < 24 * HOUR) return Math.ceil(ms / HOUR) + " hr";
  return Math.ceil(ms / (24 * HOUR)) + " d";
}

// Each lesson unlocks a new use of familiar patterns. Keep indices stable in saves.
// Scene, speaker, translation, goal, model, reading, alternatives, note, reply, meaning.
const SCENES = [
 ["A small kindness","どうぞ。","Here you go.","A shopkeeper hands you a map. Thank them.",
  "ありがとうございます。","arigatou gozaimasu",["ありがとう","有難うございます","有り難うございます","有難う","どうもありがとうございます","arigatou","doumo arigatou gozaimasu"],
  "Add ございます to thank a stranger politely.","どういたしまして。","You’re welcome."],
 ["An introduction","こちらは どなたですか。","Who’s this?","Introduce your companion as a friend.",
  "ともだちです。","tomodachi desu",["友達です","友だちです","わたしのともだちです","私の友達です","watashi no tomodachi desu"],
  "When it’s clear who you mean, ともだちです is enough. 私の means ‘my’.","はじめまして。","Nice to meet you."],
 ["A choice of drinks","おちゃですか、みずですか。","Tea or water?","Choose tea. Use です or a polite request.",
  "おちゃです。","ocha desu",["お茶です","おちゃをください","お茶をください","お茶お願いします","お茶をお願いします","おちゃをおねがいします","おちゃがいいです","お茶がいいです","ocha o kudasai","ocha o onegaishimasu","ocha ga ii desu"],
  "です answers a choice. To place an order, add を ください after the item.","はい、おちゃですね。","Tea, then."],
 ["At the counter","ごちゅうもんは？","What would you like?","Ask for water by name.",
  "みずを ください。","mizu o kudasai",["水をください","水を下さい","みずください","水ください","お水をください","おみずをください","お水ください","水をお願いします","お水をお願いします","みずをおねがいします","mizu kudasai","omizu o kudasai","omizu kudasai","mizu o onegaishimasu","omizu o onegaishimasu"],
  "Replace これ in これを ください with a noun. おみず is also common.","はい、どうぞ。","Here you are."],
 ["In the market","どうしましたか。","What’s the matter?","You can’t find the shop. Ask where it is.",
  "みせは どこですか。","mise wa doko desu ka",["店はどこですか","お店はどこですか","おみせはどこですか","omise wa doko desu ka","店は何処ですか"],
  "は marks the place you want to locate. おみせ is also natural.","あそこです。","It’s over there."],
 ["A fork in the road","えきは みぎですか、ひだりですか。","Is the station on the right or left?","The station is on the left. Give the direction with です.",
  "ひだりです。","hidari desu",["左です","駅は左です","えきはひだりです","eki wa hidari desu"],
  "The station is already the topic, so the direction plus です is enough.","ありがとう。","Thank you."],
 ["The platform sign","なんばんですか。","What number is it?","Your sign shows 3. Say the number in Japanese, with or without ばん.",
  "さんばんです。","sanban desu",["三番です","3番です","さんばん","三番","さん","三","さんです","三です","san","san desu","sanban"],
  "番 (ばん) marks a number in a sequence, such as a platform or room.","さんばんですね。","Number three, right."],
 ["After the meal","ごはんは どうですか。","How’s the meal?","Compliment the food. Say it’s delicious.",
  "おいしいです。","oishii desu",["美味しいです","ごはんはおいしいです","ご飯は美味しいです","とてもおいしいです","とても美味しいです","totemo oishii desu","gohan wa oishii desu"],
  "An い adjective keeps its final い before です. とても makes it ‘very’.","よかったです。","I’m glad."],
 ["When you’re lost","わかりましたか。","Did you understand?","Tell the guide you don’t understand.",
  "わかりません。","wakarimasen",["分かりません","わかりませんでした","分かりませんでした","すみませんわかりません","すみません分かりません","いいえわかりません","iie wakarimasen","sumimasen wakarimasen","wakarimasen deshita"],
  "ません makes the answer negative. わかりました would mean you understood.","もういちど いいますね。","I’ll say it again."],
 ["Until tomorrow","じゃあ、また あした。","Well, see you tomorrow.","Say goodbye and mention tomorrow.",
  "また あした。","mata ashita",["また明日","じゃあまたあした","じゃあまた明日","はいまた明日","はいまたあした","jaa mata ashita","hai mata ashita"],
  "また means ‘again’. Pair it with a time to say when you’ll meet next.","おやすみなさい。","Good night."],
 ["Changing trains","なにを おさがしですか。","What are you looking for?","Ask where the boarding area is.",
  "のりばは どこですか。","noriba wa doko desu ka",["乗り場はどこですか","乗場はどこですか","電車の乗り場はどこですか","でんしゃののりばはどこですか","densha no noriba wa doko desu ka"],
  "Use のりば to ask where to board. かいさつ is the gate you pass through first.","かいさつの みぎです。","It’s to the right of the ticket gate."],
 ["On the train","どこで おりますか。","Where are you getting off?","Tell your seatmate you’re getting off at the next stop.",
  "つぎで おります。","tsugi de orimasu",["次で降ります","次でおります","次の駅で降ります","つぎのえきでおります","次の駅でおります","つぎです","次です","tsugi no eki de orimasu","tsugi desu"],
  "で marks the stop. On a train, つぎ alone can stand for the next station.","わたしもです。","Me too."],
 ["Lunch rush","おすすめは うどんです。","I recommend the udon.","Take the suggestion. Order udon by name.",
  "うどんを ください。","udon o kudasai",["うどんください","うどんをお願いします","うどんをおねがいします","うどんお願いします","うどんおねがいします","うどんにします","udon kudasai","udon o onegaishimasu","udon onegaishimasu","udon ni shimasu"],
  "を ください asks for the item. に します tells someone what you’ve decided on.","はい、うどんですね。","Udon, got it."],
 ["Ordering for two","おちゃは いくつですか。","How many teas?","Ask for two. Use the item counter, then おねがいします or ください.",
  "ふたつ おねがいします。","futatsu onegaishimasu",["二つお願いします","2つお願いします","ふたつお願いします","ふたつください","二つください","2つください","お茶を二つください","おちゃをふたつください","お茶を二つお願いします","おちゃをふたつおねがいします","futatsu kudasai","ocha o futatsu kudasai","ocha o futatsu onegaishimasu"],
  "ふたつ counts items. ふたり counts people. The server already knows you mean tea.","はい、ふたつですね。","Two, got it."],
 ["Paying for lunch","おしはらいは？","How will you pay?","Tell the cashier you’ll pay in cash. Use で.",
  "げんきんで おねがいします。","genkin de onegaishimasu",["現金でお願いします","げんきんでお願いします","現金で","げんきんで","現金で払います","げんきんではらいます","genkin de","genkin de haraimasu"],
  "で can mark the method. Swap げんきん for カード to ask to pay by card.","はい、ありがとうございます。","Okay, thank you."],
 ["A takeaway meal","おはしは いりますか。","Do you need chopsticks?","Politely say you don’t need chopsticks.",
  "いいえ、いりません。","iie irimasen",["いいえ要りません","いりません","要りません","けっこうです","結構です","いいえけっこうです","いいえ結構です","お箸はいりません","おはしはいりません","大丈夫です","だいじょうぶです","irimasen","ohashi wa irimasen","kekkou desu","iie kekkou desu","daijoubu desu"],
  "いりません is explicit. だいじょうぶです can also mean ‘I’m good’ when declining an offer.","わかりました。","Understood."],
 ["At reception","ごよやくは ありますか。","Do you have a reservation?","Confirm you have a reservation. Use よやく in your answer.",
  "よやくして います。","yoyaku shite imasu",["予約しています","予約してます","よやくしてます","はい予約しています","はいよやくしています","予約しました","よやくしました","予約があります","よやくがあります","hai yoyaku shite imasu","yoyaku shitemasu","yoyaku shimashita","yoyaku ga arimasu"],
  "して います describes the result of making the booking. しました describes making it.","おなまえを おねがいします。","May I have your name?"],
 ["A late lunch","おひるに しましょう。","Let’s have lunch.","Ask what time lunch starts. Use ひるごはん and から.",
  "ひるごはんは なんじからですか。","hirugohan wa nanji kara desu ka",["昼ご飯は何時からですか","昼ごはんは何時からですか","お昼ご飯は何時からですか","おひるごはんはなんじからですか","ohirugohan wa nanji kara desu ka"],
  "The breakfast question works for lunch too. なんじから asks about the start time.","いちじはんからです。","It starts at 1:30."],
 ["A missed announcement","つぎは しんじゅくです。","The next stop is Shinjuku.","Ask the staff member to say it once more.",
  "もういちど おねがいします。","mou ichido onegaishimasu",["もう一度お願いします","もう一度おねがいします","もういちどお願いします","もう一回お願いします","もういっかいおねがいします","もう一度言ってください","もういちどいってください","mou ikkai onegaishimasu","mou ichido itte kudasai"],
  "もういちど requests a repeat. ゆっくり requests a slower pace.","つぎは、しんじゅくです。","Next stop, Shinjuku."],
 ["At the police box","なにを なくしましたか。","What did you lose?","Report that you lost your mobile phone. Use the past tense.",
  "けいたいでんわを なくしました。","keitai denwa o nakushimashita",["携帯電話をなくしました","携帯電話を失くしました","携帯をなくしました","携帯を失くしました","けいたいをなくしました","スマホをなくしました","スマホを失くしました","keitai o nakushimashita","sumaho o nakushimashita"],
  "Use を for the missing item and なくしました for ‘lost’. スマホ also works for a smartphone.","どこで なくしましたか。","Where did you lose it?"]
].map(([title, line, meaning, task, ja, ro, alt, tip, reply, translation]) =>
  ({title, line, meaning, task, ja, ro, alt, tip, reply, translation}));

function readyScenes() {
  const now = Date.now();
  const deadline = i => S.scenes[i] ? S.scenes[i].due : Number.MAX_SAFE_INTEGER;
  return SCENES.slice(0, S.learned).map((_, i) => i)
    .filter(i => !S.scenes[i] || S.scenes[i].due <= now)
    .sort((a, b) => deadline(a) - deadline(b));
}
function sceneSummary() {
  const count = readyScenes().length;
  return count ? count + " ready · Reply from memory" : S.learned + " situations open · Practice anytime";
}
function sceneList() {
  const ready = readyScenes();
  show(sceneList, village, header("Everyday Japanese") + `
    <p>Answer in Japanese before looking at the example. Each lesson opens a situation you can practice offline.</p>
    ${S.learned ? '<button id="longTalk" class="btn alt">Conversations · Try four replies</button>' : ""}
    ${ready.length ? '<button id="startScene" class="btn">Start practice · ' + ready.length + ' ready</button>' : ""}
    <div>${SCENES.map((s, i) => place("scene" + i, i + 1, s.title,
      i < S.learned ? dueLabel(S.scenes[i]) : "Finish " + LESSONS[i].t, ready.includes(i), i >= S.learned)).join("")}</div>`);
  if ($("#longTalk")) $("#longTalk").onclick=()=>conversationList(sceneList);
  if (ready.length) $("#startScene").onclick = () => scene(ready[0]);
  SCENES.slice(0, S.learned).forEach((_, i) => $("#scene" + i).onclick = () => scene(i));
}

function scene(i) {
  if (i >= S.learned) return sceneList();
  const q = SCENES[i];
  let helped = false;
  const model = `<div class="cloth"><b>One natural reply</b>
    <h2 lang="ja">${q.ja}</h2>${romaji(q.ja, q.ro)}
    <button class="link" data-say="${q.ja}">Hear it</button><p>${q.tip}</p></div>`;
  show(scene, sceneList, header(q.title) + `<div class="stack">
    <div class="cloth"><h2 lang="ja" id="line">${q.line}</h2>
      <button class="link" data-say="${q.line}">Hear again</button>
      <button class="link" data-reveal="${esc(q.meaning)}">Meaning</button></div>
    <b>${q.task}</b>
    <form class="row" id="answer"><input id="response" aria-label="Your reply" placeholder="Kana, kanji or romaji" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="link">Reply</button></form>
    <button class="mic" id="mic" aria-label="Speak your reply">${MIC}</button>
    <div class="dim center" id="feedback" role="status"></div>
    <button class="btn alt" id="example">Show an example</button></div>`);
  const note = $("#feedback"), input = $("#response");
  // Seeing a model now cannot count as independent recall after a reload.
  function flagHelp() {
    helped = true;
    const old = S.scenes[i];
    if (!old || old.due <= Date.now()) {
      S.scenes[i] = {st: old ? old.st : 0, due: Date.now() + SHORT_REVIEW};
      persist();
    }
  }
  $("#example").onclick = () => {
    stopEar();
    flagHelp();
    $("#example").outerHTML = model;
    note.textContent = "Try the reply now. It will come back for another attempt.";
    speak(q.ja);
  };
  function check(list, spoken) {
    if (!list.some(value => replyMatches(value, q))) {
      if (spoken) {
        input.value = list[0];
        note.textContent = "Check what the mic heard. You can edit it or try again.";
      } else {
        flagHelp();
        note.textContent = "I don’t recognize that version. Try another wording or check the example.";
        effects.play("retry");
      }
      return;
    }
    const old = S.scenes[i], due = !old || old.due <= Date.now();
    const xp = !helped && due ? 15 : 0;
    if (xp) {
      const st = Math.min(STEPS.length - 1, (old ? old.st : 0) + 1);
      S.scenes[i] = {st, due: Date.now() + STEPS[st]};
      gain(xp, "win");
    } else effects.play("correct");
    const next = readyScenes().find(k => k !== i);
    show(scene, sceneList, header(q.title) + `<div class="stack">
      <div class="say her"><div class="ja" lang="ja">${q.reply}</div>
      <div class="dim">${q.translation}</div><button class="link" data-say="${q.reply}">Hear it</button></div>
      <b class="result">${xp ? "From memory · +" + rollUp(15) + " XP" : "Practice complete"}</b>
      ${model}<div class="dim small">Next review · ${dueLabel(S.scenes[i])}</div>
      ${next === undefined ? "" : '<button class="btn" id="more">Next situation</button>'}
      <button class="btn alt" data-back>All situations</button>
      <button class="link" id="home">Back to the village</button></div>`);
    if ($("#more")) $("#more").onclick = () => scene(next);
    $("#home").onclick = village;
    typeOut($(".her .ja"));
    if (xp) leaves(q.ja);
    speak(q.reply);
  }
  $("#answer").onsubmit = e => {
    e.preventDefault();
    if (input.value.trim()) { stopEar(); check([input.value.trim()], false); }
  };
  micButton($("#mic"), note, r => check(r, true));
  typeOut($("#line"));
  speak(q.line);
}
