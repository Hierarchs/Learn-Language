"use strict";

// These patterns are public to the player one move ahead. There is no clock.
// On a miss even a resting foe gets one hit. A finishing blow lands first.
const MOVES = {
  drift: ["Gathering mist", 0, "Open for a hit"],
  nip:   ["Ink bite", 1, "Guard or finish it"],
  leap:  ["Briar pounce", 2, "Guard or finish it"],
  chime: ["False chime", 1, "Counter its voice", true],
  steal: ["Word thief", 1, "Counter or lose Strike next turn", true],
  veil:  ["Mirror flame", 1, "Counter or lose 2 damage next turn", true],
  ice:   ["Frost breath", 1, "Counter or lose Guard next turn", true],
  rush:  ["Wild charge", 2, "Guard or finish it"],
  wind:  ["Winding up", 0, "Heavy hit next turn"]
};
const PATTERNS = [
  ["drift", "nip", "drift", "chime"],
  ["wind", "leap", "drift", "chime"],
  ["chime", "drift", "nip", "drift"],
  ["steal", "drift", "wind", "rush", "drift"],
  ["drift", "veil", "nip", "wind", "rush"],
  ["ice", "nip", "drift", "wind", "rush"]
];

function newDuel(i, node, state) {
  const boss = node === 3;
  const kit = validKit(S.kit);
  const max = node===DAWN_NODE ? dawnHealth(state) : [6, 8, 8, 13 + i, HUNTS[i].hp, 9+Math.min(6,Math.floor(S.learned/3))][node] - Number(boss && state.won.includes(1));
  return { node, max, hp:max, hearts:3, shield:boss && state.won.includes(2), hints:[], missed:[],
    round:0, kit, combo:kit.charm==="ticket" ? 1 : 0, bag:[], healWord:null, healed:false, action:null, curse:"", calls:0,
    mirror:i === 2 && Math.random() < .5 };
}

function encounterState(i,f) {
  if (f.node===DAWN_NODE) return dawnBook().active;
  return f.node===TRAIN_NODE ? railBook().trip : trailState(i);
}
function fullDeck(f) {
  return f && (f.node===TRAIN_NODE || f.node===DAWN_NODE);
}
function regionWords(i,f) {
  if (fullDeck(f)) return learned();

  const t = TRAILS[i];
  return learned().filter(k => k >= t.start && k < t.lesson * 5);
}

function drawWord(i, f) {
  if (!f.bag.length) {
    const weak=encounterState(i,f).weak, now=Date.now();
    const priority=k=>weak.includes(k) ? 3 : !fullDeck(f) ? 0 :
      S.words[k].needsRecall ? 2 : S.words[k].due<=now ? 1 : 0;
    f.bag = shuffle(regionWords(i,f)).sort((a,b) =>
      priority(b)-priority(a) || S.words[a].st-S.words[b].st);
    if (f.bag[0] === f.previous && f.bag.length > 1) f.bag.push(f.bag.shift());
  }
  f.previous = f.bag.shift();
  return f.previous;
}

function intent(i, f) {
  const hunt=f.node===4, phase=hunt && f.aidRound!==undefined;
  const pattern = f.node===DAWN_NODE ? dawnRoad(dawnBook().active).moves :
    f.node===TRAIN_NODE ? MOTH_PATTERNS[f.route] : hunt ? HUNTS[i].pattern[phase ? 1 : 0] : PATTERNS[f.node === 3 ? i + 3 : f.node];
  const step = phase ? f.round-f.aidRound : f.round;
  const id = pattern[step % pattern.length];
  const [name, damage, tip, voice] = MOVES[id];
  return {id, name, damage, tip, voice};
}

// The menu and the resolver use the same damage, cost and availability.
function skills(i, f) {
  const move = intent(i, f);
  const weapon=(f.kit || {}).weapon;
  const bonus={
    strike: weapon==="blade" && f.combo>0 ? 1 : 0,
    guard: weapon==="brush" ? 1 : 0,
    magic: weapon==="fan" && move.damage ? 2 : 0,
    counter: weapon==="bow" ? 2 : 0,
    ultimate: weapon==="brush" ? 2 : 0
  };
  const damage=(k,n)=>{
    const penalty=f.curse==="veil" ? 2 : 0;
    const base=Math.max(0,n-penalty), power=Math.max(0,n+bonus[k]-penalty);
    return {power, bonus:power-base};
  };
  const fox = f.node === 1, bell = f.node === 2;
  return {
    strike: {name:"Strike", ...damage("strike",fox ? 3 : 2), task:"Recall", lock:f.curse === "steal" && "Word stolen"},
    guard: {name:"Guard", ...damage("guard",bell ? 2 : move.damage ? 1 : 0), task:"Block", block:true, lock:f.curse === "ice" && "Frozen"},
    magic: {name:"Magic", ...damage("magic",4), task:"Phrase", cost:1, lock:f.combo < 1 && "Needs 1 combo"},
    heal: {name:"Heal", power:0, task:"Recall · +1 heart", block:true,
      lock:f.healed ? "Already used" : f.hearts === 3 ? "Full health" : f.healWord === null && "Miss a word first"},
    counter: {name:"Counter", ...damage("counter",3), task:"Interrupt", block:true, lock:!move.voice && "Voice only"},
    ultimate: {name:"Ultimate", ...damage("ultimate",7), task:"2 replies", block:true, cost:3, lock:f.combo < 3 && "Needs 3 combo"}
  };
}

function commitSkill(i, f, key) {
  if (f.action || skills(i,f)[key].lock) return;
  const a = f.action = {key};
  if (key === "strike" || key === "guard" || key === "heal") {
    a.word = key === "heal" ? f.healWord : drawWord(i, f);
    if (key === "guard") {
      a.options = shuffle([a.word, ...shuffle(regionWords(i,f).filter(k => k !== a.word)).slice(0,3)]);
    }
  } else if (key === "magic") {
    a.lesson = fullDeck(f) ? f.lessons[0] : i === 0 ? 0 : 2 * i + Math.floor(Math.random()*2);
    if (fullDeck(f)) f.lessons.push(f.lessons.shift());
    const chunks = spellPieces(a.lesson);
    a.tiles = shuffle(chunks.map((_,k) => k));
    a.chosen = [];
  } else {
    a.turn = key === "ultimate" ? 0 : f.calls++ % 3;
    a.mirror = f.mirror;
    if (f.node===4 && key==="counter") a.hunt=true;
    if (fullDeck(f)) {
      if (key==="counter") a.echo=f.echoes[(f.calls-1)%f.echoes.length];
      else if (f.node===DAWN_NODE) a.guardian=f.guardian;
      else a.express=railBook().trip.first;
    }
  }
  persist();
}

// Keep the original words and distractor at their 2.4 indices for saved battles.
function spellPieces(lesson) {
  const distractor = ["いいえ","あなたは","さかな","なに","みせは","ここは","ろく",
    "みずは","わかります","きょう","のりばは","いまの","いくらですか","ひとりです",
    "げんきんは","いります","きっぷを","ひるごはんは","はやく","みつけました"][lesson];
  return phraseTilesFor(phraseForms(lesson),distractor);
}

// Echoes are short, self-contained conversations. They can happen before
// meeting the person at the shrine, on the ferry or in the station.
function ultimateLine(i, turn, mirror) {
  if (i === 0) {
    return turn === 0 ? {...TRAILS[0].turns[1], line:"これ、あなたのですか？", reading:"Kore, anata no desu ka?",
      prompt:"A fox holds up your lost bell. Say yes, it’s yours.", accept:null,
      alt:["はいそうです", "はい、そうです", "hai sou desu","そうです","sou desu","はい私のです","hai watashi no desu"]}
      : {...TRAILS[0].turns[2], line:"はい、どうぞ。", reading:"Hai, douzo.", prompt:"It drops the bell into your hand. Thank it."};
  }
  if (i === 1) {
    return turn === 0 ? {...TRAILS[1].turns[1], line:"おちゃですか、みずですか？", reading:"Ocha desu ka, mizu desu ka?",
      prompt:"The boatman has two drinks. Ask for tea.",alt:[...TRAILS[1].turns[1].alt,"お茶です","おちゃです","ocha desu"]}
      : {...TRAILS[0].turns[2], line:"あついですよ。どうぞ。", reading:"Atsui desu yo. Douzo.", prompt:"He hands you the hot cup. Thank him."};
  }
  const right = !!mirror;
  return turn === 0 ? {line:"みちを おしえてください。", reading:"Michi o oshiete kudasai.",
    prompt:"A traveller is lost. The sign points " + (right ? "right" : "left") + ". Give that direction.",
    ja:right ? "みぎ" : "ひだり", ro:right ? "migi" : "hidari", en:right ? "Right" : "Left",
    accept:right ? SAY.right : SAY.left, alt:[right ? "右" : "左"]}
    : {...TRAILS[0].turns[1], line:right ? "みぎですね？" : "ひだりですね？",
      reading:right ? "Migi desu ne?" : "Hidari desu ne?", prompt:"Confirm that the traveller understood. Say yes.",
      accept:null,alt:["はいそうです","そうです","hai sou desu","sou desu"]};
}

function duelAnswer(i, a) {
  if (a.word !== undefined) return WORDS[a.word];
  if (a.lesson !== undefined) {
    const [ja,ro,en,alt,tip] = LESSONS[a.lesson].p;
    return {ja,ro,en,alt,tip};
  }
  if (a.guardian!==undefined) return dawnUltimate(a.guardian,a.turn);
  if (a.echo!==undefined) return railEcho(a.echo);
  if (a.express!==undefined) return railUltimate(a.turn,a.express);
  if (a.hunt) return huntAnswer(i,a.turn);
  if (a.key === "ultimate") return ultimateLine(i,a.turn,a.mirror);
  const line = trailLine(TRAILS[i],a);
  // The Hush copies voices. Adapt the objective to the encounter.
  if (a.key === "counter") {
    const orders = [
      ["A familiar voice greets you. Greet it back.", "It asks if you’re all right. Answer yes.", "It offers you a gift. Thank the speaker."],
      ["An echo welcomes you to a stall. Ask the price.", "The echo quotes a price. Order tea.", "Decline the offer of anything else."],
      ["You hear a greeting. Ask where the station is.", "Ask for the directions again.", "Confirm the last turn in one word."]
    ];
    return {...line,prompt:orders[i][a.turn]};
  }
  return line;
}

// Shields absorb the entire hit first. A missed answer can then spend
// the paper rabbit once, even if the mistake happens during a rescue.
function takeHit(f,incoming,ok) {
  const blocked = incoming>0 && f.shield;
  if (blocked) f.shield=false;
  const saved = !ok && !blocked && incoming>0 && (f.kit || {}).charm==="rabbit" && !f.spent;
  if (saved) f.spent="rabbit";
  let lost = blocked ? 0 : Math.min(incoming-Number(saved), f.hearts);
  // An ally from the previous chapter intervenes only on a lethal hit.
  const rescued = !!(f.node===DAWN_NODE && f.escort && !f.helped && lost>0 && lost===f.hearts);
  if (rescued) { f.helped=true; lost--; }
  f.hearts-=lost;
  return {blocked,lost,saved,rescued};
}

function settleDuel(i, f, ok) {
  const a = f.action, move = intent(i,f), skill = skills(i,f)[a.key], state = encounterState(i,f);
  const answer = duelAnswer(i,a);
  if (!ok && !f.missed.includes(answer.ja)) f.missed.push(answer.ja);
  if (a.word !== undefined) {
    state.weak = state.weak.filter(k => k !== a.word);
    if (!ok) {
      state.weak.push(a.word);
      f.healWord = a.word;
    }
  }
  const damage = ok ? Math.min(f.hp, skill.power) : 0;
  const healing = ok && a.key === "heal";
  if (healing) { f.hearts++; f.healed = true; }
  const charm=(f.kit || {}).charm;
  const cup=ok && a.key==="magic" && charm==="cup" && !f.spent && f.hearts<3;
  if (cup) { f.hearts++; f.spent="cup"; }
  f.hp -= damage;
  const interrupt = ok && (a.key === "counter" || a.key === "ultimate");
  f.curse = !interrupt && ["steal","veil","ice"].includes(move.id) ? move.id : "";
  const incoming = !f.hp || (ok && skill.block) ? 0 : ok ? move.damage : Math.max(1, move.damage);
  const {blocked,lost,saved,rescued}=takeHit(f,incoming,ok);
  const bell=ok && charm==="bell" && a.key==="counter" && f.combo<2;
  f.combo = !ok ? 0 : skill.cost ? f.combo - skill.cost : Math.min(3, f.combo + (bell ? 2 : 1));
  f.round++;
  f.action = null;
  if (f.node===4 && f.hp && f.hearts && !f.aid && f.hp<=f.max/2) {
    f.aid="pending";
    f.aidRound=f.round;
  }
  const perk=rescued ? f.escort+" saved your last heart" : saved ? "Paper rabbit saved 1 heart" : cup ? "Painted cup +1 heart" : bell ? "Brass bell +1 combo" : "";
  return {damage, lost, blocked, saved:saved || rescued, healing, interrupt, ok, key:a.key, name:skill.name, perk,
    boosted:!!(skill.bonus && damage>skill.power-skill.bonus)};
}

const GLYPHS = {
  strike:"M4 20l5-5m-4-3 7 7M8 12 17 3l4-1-1 5-9 9",
  guard:"M12 2 3 6v5q1 7 9 11 8-4 9-11V6ZM12 6v11M7 10h10",
  magic:"M12 2v20M2 12h20M5 5l14 14M5 19 19 5M12 4l7 8-7 8-7-8Z",
  heal:"M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z",
  counter:"M4 12a8 8 0 1 1 4 7M1 8l3 4 4-4M12 7l3 5-3 5-3-5Z",
  ultimate:"M12 2 4 13h6l-1 9 11-13h-7l2-7ZM3 4l2 1M20 17l2 1"
};
const skillIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${GLYPHS[k]}"/></svg>`;

function duelView(i, f, hit) {
  const t = TRAILS[i], move = intent(i,f), n = f.node;
  const story=n===DAWN_NODE ? dawnBook().active : null;
  const enemy = story ? dawnRoad(story).name : n===TRAIN_NODE ? "Ticket Moth" : n===4 ? HUNTS[i].enemy : n === 3 ? t.boss : FOES[n];
  const subtitle=story ? "Trust "+f.trust+"/2" : n===TRAIN_NODE ? "Express" : n===4 ? (f.aid ? "Night Hunt" : "Ally at "+f.max/2+" HP") :
    ["","Weak to Strike","Weak to Guard",""][n];
  const struck=hit && hit.damage ? "hit" : !hit && !f.round && !f.action && !f.missed.length ? "appear" : "drift";
  const art = story ? guardianScene(story,struck) : n===TRAIN_NODE ? railScene("moth",struck) : trailScene(i,n,struck);
  const combo = [1,2,3].map(k => `<i class="${k<=f.combo ? "charged" : ""}"></i>`).join("");
  const status = {steal:"Strike sealed", veil:"−2 damage", ice:"Guard frozen"}[f.curse];
  const float = hit ? (hit.healing ? "+1" : hit.damage ? "−"+hit.damage : hit.blocked ? "Blocked" : hit.saved ? "Saved" : hit.lost ? "Miss" : "Parry") : "";
  const from = (f.hp + (hit ? hit.damage : 0))*100/f.max;
  return header(story ? DAWN[story.chapter].site : n===TRAIN_NODE ? "Dining car" : n===4 ? HUNTS[i].site : t.places[n], heartMeter(f)) + `<div class="battlefield">
    ${art}${gearBadge(f)}<span class="round">${n===4 ? (f.aid ? "Phase 2 · " : "Phase 1 · ") : ""}Turn ${f.round+1}</span>
    ${f.shield ? '<span class="blessing">Shield</span>' : ""}
    ${float ? `<b class="damagePop" aria-hidden="true">${float}</b>` : ""}
    </div>
    <div class="duelInfo">
      <div class="row"><b class="grow">${enemy}</b><small>${f.hp} / ${f.max} HP</small></div>
      <div class="bar"><i class="${hit && hit.damage ? "damage" : ""}" style="width:${f.hp*100/f.max}%;--from:${from}%"></i></div>
      <div class="intent ${move.damage ? "danger" : ""}">
        <div><b>${move.name}</b>${move.damage ? ` · ${move.damage} heart${move.damage === 1 ? "" : "s"} at risk` : ""}</div>
        <small>${move.tip}</small>
      </div>
      <div class="combo"><span>Combo</span>${combo}<b>${f.combo}/3</b>
        <small>${status || (f.combo===3 ? "Ultimate ready" : subtitle)}</small>
      </div>
    </div>`;
}

function duelMenu(i, f) {
  const actions = Object.entries(skills(i,f)).map(([key,skill]) => {
    const desc = skill.lock || (key === "guard" && !skill.power ? "Block · 0 dmg" :
      skill.task + (key === "heal" ? "" : " · " + skill.power + " dmg"));
    return `<button class="move ${key}${skill.bonus && !skill.lock ? " powered" : ""}" data-skill="${key}" ${skill.lock ? "disabled" : ""}>
        ${skillIcon(key)}<span><b>${skill.name}</b>${skill.cost && !skill.lock ? `<em aria-label="Costs ${skill.cost} combo">-${skill.cost}</em>` : ""}<small>${desc}</small></span>
      </button>`;
  }).join("");
  return `<div class="moves">${actions}</div>
    <details class="fieldGuide"><summary>How to battle</summary>
    ${gearGuide(f)}
    <p>Pick a move, then answer in Japanese. You act first. Finish the enemy and it can’t hit back. A miss costs at least one heart before shields or gear.</p>
    <p>Strike from memory. Guard blocks damage if you catch the meaning of the word you hear. It deals damage against attacks and Bell Mimics. Counter a voice move to stop both its damage and its curse.</p>
    <p>Strike, Guard, Heal and Counter build one combo each. Magic spends one to assemble a phrase. Ultimate spends three on two replies and stops the enemy’s move. A miss resets your combo.</p>
    <p>Once per battle, Heal lets you recall a missed word to recover a heart and block damage. Your shield, if earned, absorbs one hit.</p></details>`;
}

function duelReport(f) {
  const h = f.report;
  if (!h) return "";
  const parts = [!h.ok ? "Miss" : h.healing ? "+1 heart" : h.name + " · " + h.damage + " dmg"];
  if (h.boosted) parts.push("Weapon boost");
  if (h.perk) parts.push(h.perk);
  if (h.blocked) parts.push("Shield held");
  if (h.lost) parts.push("Lost " + h.lost + (h.lost === 1 ? " heart" : " hearts"));
  if (h.interrupt) parts.push("Interrupted");
  else if (h.ok && h.key === "guard") parts.push("Blocked");
  return `<div class="duelReport ${h.ok ? "" : "missed"}" role="status">
    <b>${parts.join(" · ")}</b> <span lang="ja">${esc(h.ja)}</span> <small>${esc(h.ro)} · ${esc(h.en)}</small>
    ${!h.ok && h.tip ? `<div>${esc(h.tip)}</div>` : ""}
    </div>`;
}

function wordSpell(a,parts,resolve) {
  const forms=phraseForms(a.lesson), sizes=[...new Set(forms.map(f=>f.parts.length))].sort((a,b)=>a-b);
  const length=sizes.length===1 ? sizes[0] : sizes.join(" or ");
  const message="Use "+length+" pieces. "+forms.length+" wordings work.";
  const picked=()=>a.chosen.map(k=>parts[k]);
  let hint=0;
  const refresh = () => {
    const line=picked();
    $("#spellLine").textContent=line.join(" ") || "…";
    app.querySelectorAll("[data-tile]").forEach(b=>b.disabled=a.chosen.includes(+b.dataset.tile) || line.length===sizes[sizes.length-1]);
    $("#undo").disabled=!line.length;
    // A valid start of a longer sentence is not a failed short answer.
    const partial=forms.some(f=>line.length<f.parts.length && prefixFits(f,line));
    $("#cast").disabled=!sizes.includes(line.length) || partial;
    $("#note").textContent=message;
    persist();
  };
  app.querySelectorAll("[data-tile]").forEach(b=>b.onclick=()=>{
    if (b.disabled || !b.isConnected) return;
    a.chosen.push(+b.dataset.tile);
    effects.play("step");
    refresh();
  });
  $("#undo").onclick=()=>{ a.chosen.pop(); refresh(); };
  $("#cast").onclick=()=>{
    const form=builtPhrase(forms,picked());
    resolve(!!form,form);
  };
  $("#hint").onclick=()=>{
    const f=forms[hint++ % forms.length];
    $("#note").textContent=f.ro+" · "+f.tip;
  };
  $("#skip").onclick=()=>resolve(false);
  refresh();
}

function duel(i, f, finish, rescue, result) {
  const state = encounterState(i,f), a = f.action, back = f.node===DAWN_NODE ? dawnMap : f.node===TRAIN_NODE ? express : () => trailMap(i);
  if (f.node===DAWN_NODE && f.talk) return dawnTalk(state);
  if (f.aid==="pending") return huntChoice(i,f,()=>duel(i,f,finish,rescue));
  const top = duelView(i, f, result);
  if (!a) {
    show(duel, back, top + huntSupport(i,f) + duelReport(f) +
      (f.node===DAWN_NODE ? dawnTalkButton(f) : "") + duelMenu(i, f));
    if ($("#talkMove")) $("#talkMove").onclick=()=>startDawnTalk(f);
    if (result) {
      combatEffect(result.blocked || result.saved || result.healing || result.key === "guard" && result.ok ? "block" : result.ok ? "hit" : "hurt", f.report.ja.replace(/[、。？！\s]/g, ""));
      if (result.lost) $(".hearts").classList.add("lost");
      if (result.ok && ["magic","ultimate"].includes(result.key)) {
        $(".battlefield").classList.add("burst");
        effects.play(result.key);
      }
      speak(f.report.ja);
    }
    app.querySelectorAll("[data-skill]").forEach(b => b.onclick = () => {
      if (f.action || f !== state.fight) return;
      commitSkill(i, f, b.dataset.skill);
      duel(i, f, finish, rescue);
    });
    return;
  }
  const skill = skills(i,f)[a.key], answer = duelAnswer(i, a);
  const line = answer.line || (a.options ? answer.ja : "");
  const goal = a.options ? "Choose the meaning" : answer.prompt || answer.en;
  const task = a.options ? "Listen" : a.tiles ? "Arrange the phrase" :
    a.key === "ultimate" ? "Reply " + (a.turn+1) + " of 2" : "Reply in Japanese";
  const label = a.key === "heal" ? "+1 heart" : skill.power + " dmg";
  const challenge = `<div class="challenge tactical center">
    <div class="small">${skill.name} · ${task} · ${label}</div><h2>${esc(goal)}</h2>
    ${line ? audioChallenge(line, answer.reading || answer.ro) : ""}
    </div>`;
  const tiles = a.tiles && spellPieces(a.lesson);
  if (tiles && a.tiles.length<tiles.length) {
    // Append the missing alternatives once. Keep the order and selected
    // indices from a 2.4 action, including a partially assembled phrase.
    a.tiles.push(...shuffle(tiles.map((_,k)=>k).filter(k=>!a.tiles.includes(k))));
  }
  const controls = a.options ? guardButtons(a.options) : a.tiles ?
    `<div id="spellLine" lang="ja" role="status"></div><div id="spellTiles">${a.tiles.map(k=>
      `<button data-tile="${k}" lang="ja">${tiles[k]}</button>`).join("")}</div>
    <div class="row"><button class="link" id="undo">Undo</button><button id="cast" class="btn">Cast</button></div>
    <div id="note" class="small center dim" role="status"></div>${trailAids}` : replyForm();
  show(duel, back, top + challenge + controls);

  function resolve(ok,form) {
    if (state.fight !== f || f.action !== a) return;
    if (ok && a.key === "ultimate" && a.turn === 0) {
      f.action = {key:a.key, turn:1, mirror:f.mirror, express:a.express, guardian:a.guardian};
      persist();
      effects.play("correct");
      return duel(i, f, finish, rescue);
    }
    const h = settleDuel(i, f, ok);
    const spoken=ok && a.tiles ? form : answer;
    f.report = {...h, ja:spoken.ja, ro:spoken.ro, en:spoken.en, tip:spoken.tip};
    if (!f.hearts || !f.hp && f.node !== 3) return finish(spoken);
    if (!f.hp) {
      // Keep the traveller's three replies distinct from damage. A finisher
      // may break the spell but it must never skip a conversation.
      f.deck = TRAILS[i].turns.map((_,turn) => ({turn, mirror:f.mirror}));
      f.rescue = true;
      f.max = f.hp = f.deck.length;
      persist();
      effects.play(["ultimate","magic"].includes(a.key) ? a.key : "win");
      rescue();
      if (a.key === "ultimate" || a.key === "magic") $(".friendStage").classList.add("burst");
      return;
    }
    persist();
    duel(i,f,finish,rescue,h);
  }

  if (a.tiles) wordSpell(a,tiles,resolve);
  else if (a.options) bindGuard(a, resolve);
  else bindReply(a,answer,resolve, () => {
    $("#note").textContent = answer.line ? answer.en + " · " + skeleton(answer.ro) :
      answer.tip + " Starts with " + firstSound(answer);
  });
  if (answer.prompt) typeOut($(".challenge h2"));
  if (line) speak(line);
}
