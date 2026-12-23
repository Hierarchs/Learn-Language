"use strict";

// Night Hunts share ordinary moves and review words, but have their own enemies,
// Counter prompts, ally decisions, phase changes and best turn records.
const HUNTS = [
  {enemy:"Hollow Owl", site:"Bell tower", hp:18, seal:"Feather",
    setup:"A giant owl has swallowed the sound of every bell in the hollow. Ren can still feel his sister’s bell vibrating.",
    pattern:[["steal","wind","rush","drift","chime"],["chime","leap","steal","wind","rush"]],
    calls:[
      ["誰かいますか？|Dareka imasu ka?|Is anyone there?", "Let Ren know you’re here. Say yes.", "yes"],
      ["一緒に行きませんか？|Issho ni ikimasen ka?|Will you come with me?", "Agree to go with Ren.", "together"],
      ["今、出発しますか？|Ima, shuppatsu shimasu ka?|Are we leaving now?", "Ask him to wait a moment.", "wait"]
    ],
    scene:"The owl circles the tower. Ren unrolls a map with two paths up to the bell.",
    line:"右ですか、左ですか？|Migi desu ka, hidari desu ka?|Right or left?",
    routes:[
      ["right","Across the roof","Ren sprints ahead. The tiles ring under his feet.","His sister hears the first chime and rings back twice."],
      ["left","Under the eaves","Ren pulls a thick wooden shutter across the opening.","Beneath the eaves, you find a nest of tiny bells. One is already ringing."]
    ]},
  {enemy:"Undertow", site:"Floating market", hp:20, seal:"Wave",
    setup:"The tide is climbing the lantern strings. Yuki has a kettle, two cups and a plan to bring the river back down.",
    pattern:[["drift","veil","rush","chime","nip"],["veil","nip","chime","rush","drift"]],
    calls:[
      ["何にしますか？|Nani ni shimasu ka?|What would you like?", "Order water for the kettle.", "water"],
      ["いくつですか？|Ikutsu desu ka?|How many?", "Ask for two cups. Use the general counter for two.", "two"],
      ["お茶はどうですか？|Ocha wa dou desu ka?|How about some tea?", "Politely decline the offer.", "pass"]
    ],
    scene:"The spirit curls around the ferry. Yuki uncorks two flasks. One is steaming, the other frosted.",
    line:"温かいのと冷たいの、どちらにしますか？|Atatakai no to tsumetai no, dochira ni shimasu ka?|Warm or cold?",
    routes:[
      ["hot","Raise a jet of steam","Steam lifts the ferry clear of the waves.","The steam clears. A row of lanterns floats back into place, one flame at a time."],
      ["cold","Freeze the spray","A wall of ice catches the rising tide.","The river settles. Yuki’s cat skates down the last piece of ice."]
    ]},
  {enemy:"Midnight Wolf", site:"Moonlit rails", hp:22, seal:"Moon",
    setup:"A wolf runs beside the last train. Each time it howls, a carriage vanishes. Sora has one signal left.",
    pattern:[["ice","drift","leap","chime","nip"],["steal","rush","ice","nip","chime"]],
    calls:[
      ["どこへ行きたいですか？|Doko e ikitai desu ka?|Where would you like to go?", "Ask where the station is.", "station"],
      ["聞こえましたか？|Kikoemashita ka?|Did you hear that?", "Ask Sora to repeat the announcement.", "again"],
      ["いつ乗りますか？|Itsu norimasu ka?|When will you ride?", "Tell Sora you prefer the morning.", "morning"]
    ],
    scene:"Sora holds up two signal flags. The wolf’s shadow has almost reached the engine.",
    line:"青と赤、どちらにしますか？|Ao to aka, dochira ni shimasu ka?|Blue or red?",
    routes:[
      ["blue","Send the train ahead","A blue light races down the track.","The lost cars catch up to the engine. Sora counts the passengers twice."],
      ["red","Stop behind the gate","The gate drops between you and the wolf.","The wolf curls up under the red light. Every missing carriage rolls back into view."]
    ]}
];
function huntAnswer(i,n) {
  const [text,prompt,key]=HUNTS[i].calls[n], line=storyLine(text);
  return {...replyData(key), line:line.ja, reading:line.ro, prompt};
}
function huntMarker(i) {
  const t=HUNTS[i], state=trailState(i);
  const active=state.fight && state.fight.node===4;
  const title=active ? "Resume hunt" : state.bestHunt ? "Hunt again" : "Night Hunt";
  const record=state.bestHunt ? t.seal+" seal · Best "+state.bestHunt+" turns" : t.hp+" HP · "+t.seal+" seal";
  return `<button class="huntMarker" id="openHunt" ${state.fight && !active ? "disabled" : ""}>
    <span class="huntMoon" aria-hidden="true"></span>
    <span class="grow"><small>${title}</small><b>${t.enemy}</b><span>${record}</span></span>
    <span class="gearGo" aria-hidden="true">›</span></button>`;
}
function huntBrief(i) {
  const state=trailState(i), t=HUNTS[i], back=()=>trailMap(i);
  if (!trailOpen(i) || !state.won.includes(3)) return back();
  if (state.fight) return state.fight.node===4 ? trailFight(i,4) : back();
  const ally=FRIENDS[i+1].name;
  show(huntBrief,back,header("Night Hunt") + trailScene(i,4) +
    `<div class="huntBrief"><small>${t.site} · ${t.hp} HP</small><h1>${t.enemy}</h1>
    <p>${t.setup}</p><p class="small dim">At half health the enemy changes its attacks. Answer ${ally} in Japanese to choose a bonus.</p>
    ${gearLink(null)}
    <div class="huntLoot">${state.bestHunt ? t.seal+" seal earned · Best "+state.bestHunt+" turns" : "First win · "+t.seal+" seal and 40 XP"}</div>
    <button id="startHunt" class="btn">Hunt with ${ally}</button>
    <p class="small dim center">${sealCount()}/3 seals · ${sealCount()===3 ? "Dawn brush unlocked" : "Collect all three for the Dawn brush"}</p></div>`);
  if (!state.bestHunt) tellStory();
  $("#loadout").onclick=()=>equipment(()=>huntBrief(i));
  $("#startHunt").onclick=()=>trailFight(i,4);
}
function huntChoice(i,f,resume) {
  const t=HUNTS[i], p=FRIENDS[i+1], line=storyLine(t.line);
  const charge=f.combo===3 ? "Ally hit · 2 dmg" : "Full combo";
  const options=t.routes.map(([reply,action],j)=>({reply,bonus:action+" · "+(j ? "Shield" : charge)}));
  show(huntChoice,()=>trailMap(i),header(p.name,heartMeter(f))+
    friendStage(i+1,"curious","Night Hunt · Phase 2") +
    `<p class="stageText">${t.scene}</p>`+speechBubble(line)+
    responsePanel(options));
  const panel=$("#sayToFriend");
  presentLine(line);
  bindResponses(options,line,j=>{
    if (!panel.isConnected || f.aid!=="pending" || f!==trailState(i).fight) return;
    f.aid=j===0 ? "combo" : "shield";
    if (j===1) f.shield=true;
    else if (f.combo===3) {
      // Even at full charge the aggressive route is useful. Keep the finishing
      // blow with the player and leave at least one HP for the second phase.
      f.assistDamage=Math.min(2, f.hp-1);
      f.hp-=f.assistDamage;
    } else f.combo=3;
    persist();
    effects.play("bond");
    resume();
  });
}
function huntSupport(i,f) {
  if (f.aidRound!==f.round || !f.aid || f.aid==="pending") return "";
  const combo=f.aid==="combo";
  return `<div class="supportNote" role="status">${HUNTS[i].routes[combo?0:1][2]}
    <b>${combo ? f.assistDamage ? "Ally hit · "+f.assistDamage+" dmg" : "Combo full" : "Shield ready"}</b></div>`;
}
function finishHunt(i,f) {
  const state=trailState(i);
  if (state.fight!==f) return;
  const t=HUNTS[i], win=f.hp===0, first=win && !state.bestHunt;
  const record=win && (!state.bestHunt || f.round<state.bestHunt);
  if (record) state.bestHunt=f.round;
  state.fight=null;
  if (first) gain(40,"win");
  else {
    if (win) markPractice();
    persist();
    effects.play(win?"win":"retreat");
  }
  const message=win ? t.routes[f.aid==="shield" ? 1 : 0][3] : "Rest at camp. Your gear and seals are safe.";
  const back=()=>trailMap(i);
  show(finishHunt,back,header(t.site)+trailScene(i,4,win ? "fallen" : "drift")+
    `<div class="huntBrief center">
      <h2 class="result">${win ? t.enemy+" defeated" : "Back at camp"}</h2>
      ${first ? `<p class="reward">+${rollUp(40)} XP · ${t.seal} seal · ${sealCount()}/3</p>` : ""}
      <p>${message}</p>
      ${win ? `<p class="small dim">${f.round} turns · ${record && !first ? "New best" : "Best "+state.bestHunt}</p>` : ""}
      ${duelReport(f)}
      ${f.missed.length ? `<p class="small dim">Review · ${f.missed.map(esc).join(" / ")}</p>` : ""}
      ${first && sealCount()===3 ? itemDrop("weapon",3) : ""}
    </div>
    <div class="stack"><button class="btn" id="map">Back to trail</button>
    <button class="btn alt" id="huntAgain">${win?"Hunt again":"Retry hunt"}</button></div>`);
  if (win) {
    if (f.report) impact("hit",f.report.ja.replace(/[、。？！\s]/g,""),f.report.damage);
    if (first) leaves(f.report ? f.report.ja : "");
    tellStory();
  }
  bindDrop();
  $("#map").onclick=back;
  $("#huntAgain").onclick=()=>huntBrief(i);
}
