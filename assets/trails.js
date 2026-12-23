"use strict";

// Each rescue is a short, authored conversation. The foe steals the traveller's
// voice. Restore it by answering in context, then take the scene to Hana.
const TRAILS = [
  {
    id: "cedar", title: "Cedar Hollow", lesson: 1, start: 0, crest: "Cedar",
    places: ["Moss gate", "Fox den", "Bell pond", "Lost shrine"],
    boss: "The Hollow Stag", colors: ["#14294d", "#5eab9c", "#174452", "#0b2532", "#ffd691"],
    goal: "Ren, the village courier, vanished on his last delivery. His bell still rings at the old shrine.",
    after: "The courier finds his voice. He rings the shrine bell twice. An answering bell sounds in the village.",
    chat: "The learner rescued a courier at the shrine. Welcome them home, then offer tea and wait for their answer.",
    turns: [
      { line: "こんにちは。", reading: "Konnichiwa.", prompt: "The courier greets you in the daytime. Greet him back.",
        ja: "こんにちは。", ro: "konnichiwa", accept: SAY.hello, en: "Hello.", alt: ["今日は", "konnichiha"] },
      { line: "だいじょうぶですか。", reading: "Daijoubu desu ka?", prompt: "He asks if you’re okay. Tell him yes.",
        ja: "はい。", ro: "hai", accept: SAY.yes, en: "Yes.", alt: ["はい大丈夫です", "はいだいじょうぶです", "大丈夫です", "だいじょうぶです", "hai daijoubu desu", "daijoubu desu"] },
      { line: "どうぞ。", reading: "Douzo.", prompt: "He hands you a lantern. Thank him.",
        ja: "ありがとうございます。", ro: "arigatou gozaimasu", accept: SAY.thanks, en: "Thank you.", alt: ["ありがとう", "有難う", "有り難う", "有難うございます", "有り難うございます", "arigatou", "どうもありがとう", "doumo arigatou"] }
    ]
  },
  {
    id: "quay", title: "Lantern Quay", lesson: 4, start: 10, crest: "Lantern",
    places: ["River gate", "Fish market", "Tea house", "Night ferry"],
    boss: "The Lantern Eater", colors: ["#301e4c", "#ef926f", "#633553", "#271e39", "#fff0b4"],
    goal: "The ferry lanterns have gone dark. Free the tea seller and get a drink for the crossing.",
    after: "The seller pours your tea. One by one, little flames return to the boats on the river.",
    chat: "The learner saved a tea seller. Run a different stall. Offer water or rice, ask how much they want, and quote a simple price in yen.",
    turns: [
      { line: "いらっしゃいませ。", reading: "Irasshaimase.", prompt: "You point to the tea. Ask how much it costs.",
        ja: "これはいくらですか。", ro: "kore wa ikura desu ka", accept: SAY.price, en: "How much is this?", alt: ["いくらですか", "ikura desu ka", "これは幾らですか", "お茶はいくらですか", "おちゃはいくらですか", "ocha wa ikura desu ka"] },
      { line: "ひゃくえんです。", reading: "Hyaku en desu.", prompt: "It costs ¥100. Ask for tea by name.",
        ja: "お茶をください。", ro: "ocha o kudasai", accept: SAY.tea, en: "Tea, please.", alt: ["おちゃをください", "お茶ください", "おちゃください", "お茶を下さい", "お茶をお願いします", "お茶お願いします", "おちゃをおねがいします", "おちゃおねがいします", "ocha kudasai", "ocha wo kudasai", "ocha onegaishimasu", "ocha o onegaishimasu"] },
      { line: "ほかには？", reading: "Hoka ni wa?", prompt: "Anything else? Politely say no.",
        ja: "いいえ、けっこうです。", ro: "iie, kekkou desu", accept: SAY.noMore, en: "No, thank you.", alt: ["いいえ", "iie", "いいえ結構です", "結構です", "けっこうです", "kekkou desu", "大丈夫です", "だいじょうぶです", "daijoubu desu"] }
    ]
  },
  {
    id: "pass", title: "Snowbell Pass", lesson: 6, start: 20, crest: "Snowbell",
    places: ["Stone steps", "Wolf ridge", "Ice caves", "Last station"],
    boss: "The Frost Sentinel", colors: ["#272a64", "#99cafa", "#435980", "#192741", "#dbfbff"],
    goal: "Snow hides every sign. Lift the curse on the station keeper and find the way back.",
    after: "Snow falls from the station sign. The keeper waves as the last train rolls into the light.",
    chat: "The learner freed the station keeper. You are lost. Ask the learner where the station is. Let them give you directions and check what you heard.",
    turns: [
      { line: "こんにちは。", reading: "Konnichiwa.", prompt: "Ask the keeper where the station is.",
        ja: "駅はどこですか。", ro: "eki wa doko desu ka", accept: SAY.where, en: "Where is the station?", alt: ["えきはどこですか", "すみません駅はどこですか", "すみませんえきはどこですか", "sumimasen eki wa doko desu ka", "駅は何処ですか"] },
      { line: "まっすぐいって、みぎにまがって、それからひだりです。", reading: "Massugu itte, migi ni magatte, sorekara hidari desu.", prompt: "That was fast. Ask to hear it once more.",
        ja: "もう一度お願いします。", ro: "mou ichido onegaishimasu", accept: SAY.again, en: "Once more, please.", alt: ["もういちどおねがいします", "もう一度おねがいします", "もういちどお願いします", "もう一度", "もういちど", "mou ichido", "もう一回お願いします", "もういっかいおねがいします", "mou ikkai onegaishimasu"] },
      { line: "まっすぐいって。みぎにまがって。それから、ひだりです。", reading: "Massugu itte. Migi ni magatte. Sorekara, hidari desu.", prompt: "Listen again. Confirm the LAST direction in one word.",
        ja: "ひだり", ro: "hidari", accept: SAY.left, en: "Left", alt: ["左", "左ですか", "ひだりですか", "hidari desu ka", "左ですね", "ひだりですね", "hidari desu ne"] }
    ]
  }
];

function trailOpen(i) {
  return S.learned >= TRAILS[i].lesson && (!i || trailState(i - 1).won.includes(3));
}

function trailState(i) {
  const key = TRAILS[i].id;
  if (!S.trails) S.trails = {};
  if (!S.trails[key]) S.trails[key] = { won: [], weak: [], fight: null };
  return S.trails[key];
}

function trailSummary() {
  const count = TRAILS.filter((_, i) => trailState(i).won.includes(3)).length;
  if (!S.learned) return "Finish First Voices to set out";
  if (count === TRAILS.length) return "3 crests · " + sealCount() + "/3 night seals";
  return count + "/3 crests · " + (trailOpen(count) ? TRAILS[count].title : "Learn " + LESSONS[TRAILS[count].lesson - 1].t);
}

// The fast line and the slow repeat must agree, even after a reload.
function trailLine(t, card) {
  const line = t.turns[card.turn];
  if (!card.mirror) return line;
  const swap = s => s.replace(/みぎ|ひだり/g, k => k === "みぎ" ? "ひだり" : "みぎ");
  const reading = line.reading.replace(/migi|hidari/gi, k => k.toLowerCase() === "migi" ? "hidari" : "migi");
  if (card.turn !== 2) return { ...line, line: swap(line.line), reading };
  return { ...line, line: swap(line.line), reading, ja: "みぎ", ro: "migi", en: "Right", accept: SAY.right,
    alt: ["右", "右ですか", "みぎですか", "migi desu ka", "右ですね", "みぎですね", "migi desu ne"] };
}

// A speech recognizer can return the right sound with the wrong meaning.
// Exclude these spellings only in text input, across lessons and both battle modes.
const speechOnly = {
  "はい":["杯","灰","肺"], "いいえ":["家","言え","いえ"], "わたし":["渡し"],
  "ひと":["一"], "みず":["見ず"], "さかな":["肴"], "ここ":["個々"], "みち":["未知"],
  "みせ":["見せ"], "えき":["液","易"], "ちかい":["誓い","地下い"],
  "いち":["市","位置"], "に":["荷"], "さん":["山","さーん"], "よん":["読ん"],
  "ご":["後","語"], "あつい":["厚い"], "いく":["幾","育"], "いま":["居間"],
  "きょう":["京","強"], "あした":["足した"], "つき":["付き","突き"],
  "のる":["載る"], "まつ":["松","末"], "つく":["付く","突く","就く"], "つぎ":["継ぎ"],
  "かいさつ":["開札"], "ひとり":["独り"], "つかう":["遣う"], "えん":["縁","園"],
  "はし":["橋","端"], "いる":["居る","入る","射る"], "なんじ":["汝"], "あさ":["麻","浅"],
  "よる":["寄る"], "はん":["班","版","判"], "はなす":["離す","放す"], "きく":["菊","効く","利く"],
  "なくす":["亡くす"], "こうばん":["降板"],
  "ろく":["録"], "はち":["蜂","鉢"], "きゅう":["急","球","級"], "じゅう":["銃","重","柔"], "せん":["線","戦","選"], "たかい":["他界"], "やすい":["易い"]
};
function trailMatches(value, answer, spoken = false) {
  const excluded = !spoken && answer.lesson !== undefined && speechOnly[answer.ja];
  const spellings = excluded ? answer.alt.filter(x => !excluded.includes(x))
    : spoken ? [...answer.alt, ...(speechOnly[answer.ja] || [])] : answer.alt;
  if (replyMatches(value, { ...answer, alt: spellings })) return true;
  return !!answer.accept && answer.accept.test(sound(value));
}

const bossReward = f => 60 - 10 * (f.hints || []).length;
// First letter of each word, then dots: "kore wa ikura" becomes "k··· w· i····".
const skeleton = ro => ro.replace(/[a-z]+/g, w => w[0] + "·".repeat(w.length - 1));

const FOES = ["Ink Wisp", "Briar Fox", "Bell Mimic"];
const routeTip = n => ["Choose your moves", "Strike · Cut 1 boss HP", "Guard · Block 1 hit", "Boss & rescue"][n];

const RETURNS = {
  bell: "Ren rings twice. A tiny bell answers from the village. His little sister has been waiting at the gate all night.",
  lantern: "Ren shades the lantern. Fireflies trace a quiet path home. At the gate, his sister falls asleep on his shoulder."
};
function homeStory(i) {
  return RETURNS[trailState(i).ending] || TRAILS[i].after;
}

function renLine(turn, ending) {
  const base = TRAILS[0].turns[turn];
  if (turn === 0) return {...base, prompt:"A voice slips through the cedar branches. Greet Ren."};
  if (turn === 1) return {...base, line:"かねを ならしますか？", reading:"Kane o narashimasu ka?",
    prompt:"“Shall I ring the bell?” Say yes to call home or no to take the quiet path.", en:"Yes or no", ro:"hai / iie",
    ja:"はい / いいえ", alt:[], accept:null, fork:true};
  return {...base, prompt:ending === "bell" ? "A bell answers in the distance. Ren gives you a little brass charm. Thank him."
    : "Ren nods and hands you the last lantern. Thank him."};
}

function expeditions() {
  show(expeditions, village, header("Adventures") + `<div class="stack">
    ${TRAILS.map((t, i) => {
      const state = trailState(i), open = trailOpen(i);
      const status = !open ? (S.learned < t.lesson ? "Finish “" + LESSONS[t.lesson - 1].t + "”" : "Clear " + TRAILS[i-1].title)
        : state.fight ? "Resume · " + (state.fight.node===4 ? HUNTS[i].enemy : t.places[state.fight.node])
        : state.won.includes(3) ? t.crest + " crest · " + (state.bestHunt ? HUNTS[i].seal+" seal" : "Night Hunt ready") : state.won.length ? "Continue the trail" : "Set out";
      return `<button class="region" data-region="${i}" ${open ? "" : "disabled"}>${trailScene(i)}
        <span><b>${t.title}</b><small>${status}</small></span></button>`;
    }).join("")}</div>`);
  app.querySelectorAll("[data-region]").forEach(b => b.onclick = () => trailMap(+b.dataset.region));
}

function trailMap(i) {
  const t = TRAILS[i], state = trailState(i), won = n => state.won.includes(n);
  const fork = won(1) || won(2);
  const open = n => state.fight ? state.fight.node === n : !won(n) && (n === 0 || (n === 3 ? fork : won(0)));
  const tile = n => {
    const active = state.fight && state.fight.node === n;
    const tip = active ? "Resume battle" : won(n) ? "✓ Cleared" : routeTip(n);
    return `<button data-node="${n}" class="waypoint ${won(n) ? "cleared" : ""}" ${open(n) ? "" : "disabled"}>
      <b>${t.places[n]}</b><small>${tip}</small></button>`;
  };
  const hint = state.fight ? "Your battle is saved. Resume where you left off." :
    !won(0) ? "Start at " + t.places[0] + ", then choose a path." :
    !fork ? "Take either path to reach the boss. Clear both to combine the bonuses." :
    won(3) ? "Your crest is safe. Replay any cleared fight for practice." :
    "The way is open." + (won(1) ? " The boss starts wounded." : "") + (won(2) ? " Your shield blocks one hit." : "");
  show(trailMap, expeditions, header(t.title) + trailScene(i) +
    `<p id="tale">${won(3) ? homeStory(i) : t.goal}</p>
      ${won(3) ? huntMarker(i) : ""}
      ${gearLink(state.fight)}<div class="paths">${tile(0)}
      <div class="fork">${tile(1)}${tile(2)}</div>${tile(3)}</div>
      <p class="small dim center">${hint}</p>
      ${won(3) && !state.fight ? '<button id="practice" class="btn alt">Replay a fight</button>' : ""}
      ${won(3) ? `<button class="btn alt" id="localVisit">Visit ${FRIENDS[i+1].name} · Offline stories</button>` : ""}
      ${won(3) ? '<button class="link" id="homecoming">Talk to Hana about the trip</button>' : ""}`);
  // Tell the story on the first visit only.
  if (!state.won.length && !state.fight) typeOut($("#tale"));
  app.querySelectorAll("[data-node]").forEach(b => b.onclick = () => trailFight(i, +b.dataset.node));
  $("#loadout").onclick=()=>equipment(()=>trailMap(i));
  if ($("#openHunt")) $("#openHunt").onclick=()=>huntBrief(i);
  if ($("#practice")) $("#practice").onclick = () => {
    app.querySelectorAll(".cleared").forEach(b => { b.disabled = false; b.querySelector("small").textContent = "Practice"; });
    $("#practice").remove();
  };
  if ($("#localVisit")) $("#localVisit").onclick = () => friendProfile(i+1,()=>trailMap(i));
  if ($("#homecoming")) $("#homecoming").onclick = () => trailChat(i);
}

function trailChat(i) {
  if (!account().connected) return talk();
  const t = TRAILS[i];
  chat(null, trailState(i).ending ? {...t, chat:t.chat + " Remember how Ren returned home. " + homeStory(i)} : t);
}

const heartMeter = f => `<span class="hearts" aria-label="${f.hearts} hearts">${"♥".repeat(f.hearts)}<span style="opacity:.25">${"♥".repeat(3-f.hearts)}</span></span>`;
const trailAids = '<div class="row aids"><button id="hint" class="link">Hint</button><button id="skip" class="link">I forgot</button></div>';
const replyForm = () => `<form class="row" id="strike"><button type="button" class="mic sm" id="mic" aria-label="Speak">${MIC}</button>
  <input id="reply" aria-label="Japanese answer" placeholder="Kana or romaji" autocomplete="off" autocapitalize="off" spellcheck="false">
  <button class="link">Send</button></form>
  <div class="center small dim" id="note" aria-live="polite">${modeCopy("Speak or type your answer.", "Type in kana or romaji.")}</div>${trailAids}`;
const guardButtons = options => `<div class="opts two">${options.map(k =>
  `<button class="opt" data-choice="${k}">${esc(WORDS[k].en)}</button>`).join("")}</div>`;
const audioChallenge = (ja, ro) => listenCard(ja, ro);

function bindGuard(card, resolve) {
  app.querySelectorAll("[data-choice]").forEach(b => b.onclick = () => resolve(+b.dataset.choice === card.word));
}

function bindReply(card, answer, resolve, hint) {
  const note = $("#note"), input = $("#reply");
  const check = (list, spoken) => {
    for (const value of list) {
      if (answer.fork) {
        if (trailMatches(value, WORDS[2], spoken) || ["はいお願いします","はいおねがいします","お願いします","おねがいします","haionegaishimasu","onegaishimasu"].includes(kana(value)))
          return resolve(true, "bell");
        if (trailMatches(value, WORDS[3], spoken) || ["いいえ結構です","いいえけっこうです","iiekekkoudesu","iiekekkodesu"].includes(kana(value)))
          return resolve(true, "lantern");
      } else if (trailMatches(value, answer, spoken)) return resolve(true);
    }
    if (spoken) {
      input.value = list[0];
      note.textContent = "Check what the mic heard. Edit it or speak again.";
    } else if (!card.retried) {
      card.retried = true;
      persist();
      effects.play("retry");
      note.textContent = "Try another wording, or use a hint. One free retry.";
    } else resolve(false);
  };
  if (card.retried) note.textContent = "One try left. You can use a hint.";
  micButton($("#mic"), note, r => check(r,true));
  $("#strike").onsubmit = e => {
    e.preventDefault();
    if (input.value.trim()) { stopEar(); check([input.value.trim()],false); }
  };
  $("#hint").onclick = hint;
  $("#skip").onclick = () => resolve(false);
}

function trailFight(i, node) {
  const t = TRAILS[i], state = trailState(i), boss = node === 3;
  if (state.fight && state.fight.node!==node) return trailMap(i);
  if (node===4 && (!state.won.includes(3) || !trailOpen(i))) return trailMap(i);
  const enemy = boss ? t.boss : FOES[node];
  const back = () => trailMap(i);
  if (!state.fight) {
    if (node===4 && !state.bestHunt) {
      const h=HUNTS[i], replies=[...h.routes.map(r=>r[0]),...h.calls.map(c=>c[2])];
      if (storyCheck(h.enemy, replies.map(k=>FRIEND_WORDS[k]),replies.map(replyData),()=>trailFight(i,node),back)) return;
    } else if (node!==4 && !state.won.includes(3) &&
        storyCheck(t.title,REGION_WORDS[i],t.turns,()=>trailFight(i,node),back)) return;
    state.fight = newDuel(i, node, state);
    persist();
  }
  const f = state.fight;
  // Older installs save a fixed deck. Finish it intact, including any paid hints.
  if (!f.deck) return duel(i, f, finish, () => trailFight(i,node));
  const head = mood => {
    const title = header(t.places[node], heartMeter(f));
    if (f.rescue) {
      const speaker = ["Ren · Courier","Tea seller","Station keeper"][i];
      return title + friendStage(i+1, mood === "hit" ? "happy" : "calm", FRIENDS[i+1].name) + `
        <div class="row foe"><b class="grow">${speaker}</b>${f.shield ? "<small>Shield</small>" : ""}
        <small>${f.max-f.hp}/${f.max} replies</small></div>
        <div class="bar"><i style="width:${(f.max-f.hp)*100/f.max}%"></i></div>`;
    }
    return title + trailScene(i, node, mood) + `<div class="row foe"><b class="grow">${enemy}</b>${f.shield ? '<small>Shield</small>' : ""}
      <small>${f.hp}/${f.max} HP</small></div><div class="bar"><i style="width:${f.hp*100/f.max}%;--from:${(f.hp+1)*100/f.max}%"></i></div>`;
  };

  function turn() {
    if (!f.hp || !f.hearts) return finish();
    const card = f.deck[0], scene = card.turn !== undefined;
    let a = f.rescue && i === 0 ? renLine(card.turn, f.ending) : scene ? trailLine(t, card) : WORDS[card.word];
    const audio = scene ? a.line : card.options ? a.ja : "";
    const skill = f.rescue ? "Rescue · Reply in Japanese" : scene ? "Counter · Reply in Japanese" : audio
      ? "Guard · Listen for the meaning"
      : modeCopy("Strike · Say it in Japanese", "Strike · Type it in Japanese");
    const prompt = scene ? a.prompt : audio ? "Choose the meaning" : a.en;
    show(trailFight, back, head("drift") + `<div class="challenge center">
      <div class="dim small">${skill}</div><h2>${esc(prompt)}</h2>
      ${audio ? audioChallenge(audio,scene ? a.reading : a.ro) : ""}
      </div>${card.options ? guardButtons(card.options) : replyForm()}`);

    // Commit the entire turn before showing feedback, including the reward on
    // a killing blow. Reloading or leaving feedback can never pay twice.
    function resolve(ok, ending) {
      if (f !== state.fight || f.deck[0] !== card) return;
      if (ending) {
        f.ending = ending;
        a = WORDS[ending === "bell" ? 2 : 3];
      }
      const {blocked,saved}=takeHit(f,ok ? 0 : 1,ok);
      if (ok) f.hp--;
      else {
        if (!f.missed.includes(a.ja)) f.missed.push(a.ja);
      }
      if (!scene) {
        state.weak = state.weak.filter(k => k !== card.word);
        if (!ok || f.missed.includes(a.ja)) state.weak.push(card.word);
      }
      if (ok) f.deck.shift();
      else if (!scene && f.hp > 1) {
        // Revisit this word before the conversation without shuffling its lines.
        const remaining = f.deck.filter(c => c.word !== undefined).length;
        f.deck.splice(remaining-1, 0, f.deck.shift());
      }
      if (!f.hp || !f.hearts) return finish(a);
      persist();
      let title = saved ? "Paper rabbit saved 1 heart" : blocked ? "Shield held" : "Hit taken · −1 heart";
      if (ok) {
        title = card.options ? "Parry! −1 HP" : "Hit! −1 HP";
        if (f.rescue) title = i === 0 ? "Ren steps into the light." : "The spell weakens.";
        if (ending) title = ending === "bell" ? "Ren reaches for the bell." : "Ren lowers the bell.";
      }
      show(trailFight, back, head(ok ? "hit" : "drift") + `<div class="cloth center feedback" role="status">
        <b>${title}</b><h2 lang="ja">${esc(a.ja)}</h2>${romaji(a.ja, a.ro)}
        <div>${esc(a.en)}</div><button class="link" data-say="${a.ja}">Hear it</button>
        ${!ok && !scene ? `<div class="small">${esc(a.tip)}</div>` : ""}
        </div><button class="btn" id="continue">Continue</button>`);
      if (f.rescue && ok) effects.play("correct");
      else combatEffect(ok ? "hit" : blocked || saved ? "block" : "hurt", a.ja.replace(/[。、]/g, ""));
      if (ok && !f.rescue) $(".bar i").classList.add("damage");
      speak(a.ja);
      $("#continue").onclick = turn;
    }

    if (card.options) bindGuard(card, resolve);
    else bindReply(card, a, resolve, () => {
      const note = $("#note");
      if (!scene) { note.textContent = a.tip + " Starts with " + firstSound(a); return; }
      const pays = !state.won.includes(node);
      if (!f.hints) f.hints = [];
      if (pays && !f.hints.includes(card.turn)) { f.hints.push(card.turn); persist(); }
      note.innerHTML = `“${esc(a.en)}”<br><span class="skeleton">${esc(skeleton(a.ro))}</span>${pays ? `<br>Reward now ${bossReward(f)} XP` : ""}`;
    });
    if (scene) typeOut($(".challenge h2"));
    if (audio) speak(audio);
  }

  function finish(answer) {
    if (f!==state.fight) return;
    if (node===4) return finishHunt(i,f);
    const win = f.hp === 0, first = win && !state.won.includes(node);
    const xp = first ? (boss ? bossReward(f) : 20) : 0;
    if (first) state.won.push(node);
    if (win && f.ending) state.ending = f.ending;
    state.fight = null;
    if (xp) gain(xp, "win");
    else {
      effects.play(win ? "win" : "retreat");
      if (win) markPractice();
      persist();
    }
    const title = win ? enemy + " defeated" : "Back at camp";
    const text = !win ? "Rest and retry with full hearts. Your cleared paths are safe." :
      boss ? homeStory(i) : !first ? "Practice complete." : [
        "Two paths open. Each offers a different advantage against the boss.",
        "The fox drops a fang. The boss loses one starting HP.",
        "The bell gives you a shield. It absorbs one hit against the boss."
      ][node];
    show(trailFight, back, header(t.title) + trailScene(i, node, win ? "fallen" : "drift") +
      `<div class="center"><h2 class="result" style="margin-top:16px">${title}</h2>
        ${xp ? `<p class="reward">+${rollUp(xp)} XP${boss ? " · " + t.crest + " crest" : ""}</p>` : ""}
        <p id="tale">${text}</p>
        ${first && node===0 ? itemDrop("weapon",i) : ""}
        ${first && boss ? `<p class="reward">Night Hunt unlocked · ${HUNTS[i].enemy}</p>` : ""}
        ${f.report && !f.rescue ? `<div class="duelEnd">${duelReport(f)}</div>` : ""}
        ${answer && (!f.report || f.rescue) ? `<p lang="ja">${esc(answer.ja)}</p><div>${esc(answer.en)}</div><button class="link" data-say="${answer.ja}">Hear it</button>` : ""}
        ${f.missed.length ? `<p class="small dim">Practice again · ${f.missed.map(esc).join(" / ")}</p>` : ""}
      </div><div class="grow"></div><div class="stack">
        ${win ? "" : '<button class="btn" id="retry">Retry fight</button>'}
        <button class="btn ${win ? "" : "alt"}" id="map">Back to trail</button>
        ${boss && win ? `<button class="btn" id="visitRescued">Visit ${FRIENDS[i+1].name} · Offline stories</button>` : ""}
        ${boss && win ? '<button class="btn alt" id="return">Talk to Hana</button>' : ""}
      </div>`);
    if (win && !f.rescue && f.report && ["magic","ultimate"].includes(f.report.key)) {
      $(".vista").classList.add("finisher");
    }
    if (win) {
      if (answer && !f.rescue) impact("hit", answer.ja.replace(/[、。？！\s]/g, ""), f.report ? f.report.damage : 1);
      if (first) leaves(boss ? t.turns.map(l => l.ja).join("") : answer ? answer.ja : "");
      typeOut($("#tale"));
    }
    if (answer) speak(answer.ja);
    bindDrop();
    $("#map").onclick = back;
    if ($("#retry")) $("#retry").onclick = () => trailFight(i, node);
    if ($("#visitRescued")) $("#visitRescued").onclick=()=>friendProfile(i+1,back);
    if ($("#return")) $("#return").onclick = () => trailChat(i);
  }
  turn();
}
