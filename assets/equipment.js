"use strict";

// Ownership comes from existing wins and memories. No migration or item currency.
// Snapshot only stable IDs in each fight, so swapping equipment cannot refill a bonus.
const WEAPONS = [
  {id:"blade", name:"Cedar blade", jp:"剣", kana:"けん", reading:"ken", meaning:"sword", tint:"#8be4c5",
    effect:"Strike deals 1 extra damage when you have combo."},
  {id:"fan", name:"River fan", jp:"扇", kana:"おうぎ", reading:"ougi", meaning:"fan", tint:"#ffad85",
    effect:"Magic deals 2 extra damage against an incoming attack."},
  {id:"bow", name:"Frost bow", jp:"弓", kana:"ゆみ", reading:"yumi", meaning:"bow", tint:"#92d6ff",
    effect:"Counter deals 2 extra damage when you answer a voice attack."},
  {id:"brush", name:"Dawn brush", jp:"筆", kana:"ふで", reading:"fude", meaning:"brush", tint:"#ffda83",
    effect:"Guard deals 1 extra damage and Ultimate deals 2 extra."}
];
const CHARMS = [
  {id:"rabbit", jp:"うさぎ", reading:"usagi", meaning:"rabbit",
    effect:"Save 1 heart on your first miss that gets past a shield."},
  {id:"bell", jp:"鈴", kana:"すず", reading:"suzu", meaning:"bell",
    effect:"A successful Counter builds 2 combo instead of 1."},
  {id:"cup", jp:"湯飲み", kana:"ゆのみ", reading:"yunomi", meaning:"teacup",
    effect:"Your first successful Magic while hurt restores 1 heart before the enemy hits."},
  {id:"ticket", jp:"切符", kana:"きっぷ", reading:"kippu", meaning:"ticket",
    effect:"Start each fight with 1 combo. You can cast Magic immediately."}
].map((c,i)=>({...c,name:FRIENDS[i].keepsake,tint:FRIENDS[i].hue}));
const RACK = {weapon:WEAPONS, charm:CHARMS};
function regionWin(i,n,save=S) {
  const t=TRAILS[i], r=save.trails && save.trails[t.id];
  return save.learned >= t.lesson && !!r && r.won.includes(n);
}
function sealCount(save=S) {
  return TRAILS.filter((t,i)=>regionWin(i,3,save) && save.trails[t.id].bestHunt).length;
}
function unlockedGear(slot,i,save=S) {
  if (slot==="charm") return friendOpen(i,save) && friendRecord(i,save).done.length===3;
  return i===3 ? sealCount(save)===3 : regionWin(i,0,save);
}
function validKit(kit,save=S) {
  const result={};
  for (const slot of Object.keys(RACK)) {
    const index=RACK[slot].findIndex(g=>kit && kit[slot]===g.id);
    if (index>=0 && unlockedGear(slot,index,save)) result[slot]=kit[slot];
  }
  return result;
}
function equippedItems(kit) {
  return Object.keys(RACK).map(slot=>RACK[slot].find(g=>kit && g.id===kit[slot])).filter(Boolean);
}
function equipmentSummary() {
  const on=equippedItems(S.kit);
  if (on.length) return on.map(g=>g.name).join(" · ");
  if (!S.learned) return "Finish First Voices to open";
  if (regionWin(0,0) || unlockedGear("charm",0)) return "Choose a weapon and a keepsake";
  return "Win at Moss gate for your first blade";
}
function setEquipment(slot,i) {
  if (!unlockedGear(slot,i)) return;
  const g=RACK[slot][i];
  const kit=S.kit=validKit(S.kit);
  if (kit[slot]===g.id) delete kit[slot];
  else kit[slot]=g.id;
  persist();
  effects.play(kit[slot] ? "equip" : "step");
}
function gearLink(fight) {
  const on=equippedItems(fight ? fight.kit : S.kit);
  const line=on.length ? on.map(g=>g.name).join(" · ") : "No gear equipped";
  return `<button id="loadout" class="gearLink">
    <span>${on.length ? on.map(g=>gearIcon(g.id)).join("") : gearIcon("blade")}</span>
    <span class="grow"><b>${fight ? "In this battle" : "Equipment"}</b><small>${line}</small></span>
    <span class="gearGo" aria-hidden="true">›</span></button>`;
}
function equipment(up=village,slot="weapon") {
  if (!S.learned) return up();
  const kit=validKit(S.kit);
  const active=(dawnBook().active && dawnBook().active.fight) || (railBook().trip && railBook().trip.fight) || TRAILS.some(t=>S.trails && S.trails[t.id] && S.trails[t.id].fight);
  const tab=(key,label)=>{
    const g=RACK[key].find(o=>o.id===kit[key]);
    return `<button data-rack="${key}" aria-pressed="${slot===key}">
      <small>${label}</small>
      <span class="perch ${g ? "filled" : ""}">${gearIcon(g ? g.id : key==="weapon" ? "blade" : "rabbit")}</span>
      <b>${g ? g.name : "Empty"}</b></button>`;
  };
  const cards=RACK[slot].map((g,i)=>{
    const open=unlockedGear(slot,i), on=kit[slot]===g.id;
    const need=slot==="charm" ? FRIENDS[i].name+" · "+friendRecord(i).done.length+"/3 stories" :
      i===3 ? sealCount()+"/3 night seals" : "Win at "+TRAILS[i].places[0];
    const action=open ? on ? "Remove" : "Equip" : need+"  ›";
    return `<article class="gearItem ${on?"worn":open?"":"unearned"}" style="--tint:${g.tint}">
      <div class="gearPic">${gearIcon(g.id)}</div><div class="grow">
      <div class="gearName"><b>${g.name}</b>${on ? "<small>Equipped</small>" : ""}</div>
      <div class="gearReading"><span lang="ja">${g.jp}</span> · ${g.reading} · ${g.meaning}</div>
      <p>${g.effect}</p>
      <div class="gearActions"><button data-item="${i}" aria-label="${action} · ${g.name}">${action}</button>
      <button class="link" data-say="${g.kana || g.jp}" aria-label="Hear ${g.jp}">Listen</button></div></div></article>`;
  }).join("");
  show(equipment,up,header("Equipment")+
    `<div class="gearRack">${tab("weapon","Weapon")}${tab("charm","Keepsake")}</div>
    <p class="kitHint" role="status">${active ? "Changes apply to new battles. Saved battles keep their gear." : "Choose a weapon and a keepsake for your next battle."}</p>
    <div class="stack gearList">${cards}</div>`);
  app.querySelectorAll("[data-rack]").forEach(b=>b.onclick=()=>equipment(up,b.dataset.rack));
  app.querySelectorAll("[data-item]").forEach(b=>b.onclick=()=>{
    const i=+b.dataset.item;
    if (!unlockedGear(slot,i)) {
      if (slot==="charm" && friendOpen(i)) return friendProfile(i,()=>equipment(up,slot));
      const target=slot==="charm" ? i-1 : i===3 ? TRAILS.findIndex((_,j)=>!trailState(j).bestHunt) : i;
      return target>=0 && trailOpen(target) ? trailMap(target) : expeditions();
    }
    const scroll=window.scrollY;
    setEquipment(slot,i);
    equipment(up,slot);
    window.scrollTo(0,scroll);
    const g=RACK[slot][i];
    $(".kitHint").textContent=g.name+(S.kit[slot] ? " equipped" : " removed")+(active ? " for new battles." : ".");
  });
}

// A shortcut on a first win, with the previous item named before swapping.
function itemDrop(slot,i) {
  const g=RACK[slot][i], old=RACK[slot].find(o=>S.kit && S.kit[slot]===o.id);
  return `<div class="itemDrop" style="--tint:${g.tint}"><div>${gearIcon(g.id)}
    <span><small>${slot==="charm"?"Keepsake":"Weapon"} unlocked</small><b>${g.name}</b></span></div>
    <p>${g.effect}</p><button id="equipDrop" data-slot="${slot}" data-item="${i}">${old ? "Replace "+old.name : "Equip now"}</button></div>`;
}
function bindDrop() {
  const b=$("#equipDrop");
  if (!b) return;
  b.onclick=()=>{
    if (!b.isConnected || b.disabled) return;
    setEquipment(b.dataset.slot,+b.dataset.item);
    b.disabled=true;
    b.textContent="Equipped for new battles";
  };
}
function gearBadge(f) {
  const on=equippedItems(f.kit);
  if (!on.length) return "";
  return `<div class="battleGear">${on.map(g=>`<span class="${f.spent===g.id ? "spent" : ""}" role="img"
    aria-label="${g.name}${f.spent===g.id ? " · Used" : ""}">${gearIcon(g.id)}</span>`).join("")}</div>`;
}
function gearGuide(f) {
  return equippedItems(f.kit).map(g=>`<p><b>${g.name}${f.spent===g.id ? " · Used" : ""}</b> · ${g.effect}</p>`).join("");
}
