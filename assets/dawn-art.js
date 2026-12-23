"use strict";

function dawnBell(n) {
  const pips=[-36,-12,12,36].map((x,j)=>`<path transform="rotate(${x} 32 32)" fill="${n>j?"#fff4ac":"#896449"}" d="M32 57l2 3-2 3-2-3Z"/>`).join("");
  return `<svg class="dawnBell" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="26" fill="#752f39" stroke="#e6a557" stroke-width="1.6"/>
    <circle cx="32" cy="32" r="22.5" fill="#a24136" stroke="#da7744" stroke-dasharray="2 3"/>
    <circle cx="32" cy="17" r="4" stroke="#ffe3a4" stroke-width="2.6" fill="none"/>
    <path fill="#fbc05f" stroke="#71342c" d="M17 41l4-6v-6a11 11 0 0 1 22 0v6l4 6v2H17Z"/>
    <path fill="#fff2af" d="M24 31q0-9 9-10-5 3-5 10Zm-2 3h20v2H22Zm-4 6h28v2H18Zm14-15 3 4-3 4-3-4Z"/>
    <path fill="#ffb942" d="M28 44h8a4 4 0 0 1-8 0Z"/>${pips}</svg>`;
}
const dawnRepeat=(count,draw)=>Array.from({length:count},(_,j)=>draw(j)).join("");
function dawnPine(x,y,s,bright=false) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path fill="#102b40" d="M-2 0v-6h-10l6-9h-3l6-10h-2l5-11 6 12H4l5 9H6l6 9H2v6Z"/>
    <path fill="${bright?"#8cbcbc":"#40868a"}" d="M0-33l-4 8 4-2-7 10 6-2-8 11 10-5-1-3 3 1-4-7 3 1Z"/></g>`;
}
function dawnShrine(x,y,s,floors) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -15V-${18*floors+22}" stroke="#232e49" stroke-width="2"/>
    <circle cx="0" cy="-${18*floors+22}" r="2.5" fill="#ffda76"/>
    ${dawnRepeat(floors,j=>`<g transform="translate(0 ${-18*j}) scale(${1-j*.1} 1)">
    <path fill="#a54539" stroke="#152438" stroke-width="2" d="M-18 0v-20h36V0Z"/>
    <path fill="#f7b45f" d="M-14-13h28v9h-28Z"/><path stroke="#723839" stroke-width="2" d="M0-15V0m-9-15V0M9-15V0M-18-8H18"/>
    <path fill="#17243b" stroke="#2b374b" d="M-28-20Q-14-18 0-31Q13-18 28-20l-6 5h-44Z"/>
    <path stroke="#e89a5d" stroke-width="1.6" fill="none" d="M-27-20Q-14-18 0-31Q13-18 27-20"/></g>`)}
    <path fill="#12243d" d="M-24 2V-2H24V2Z"/></g>`;
}
function dawnGate(x,y,s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path stroke="#692f38" stroke-width="6" d="M-18 0l2-37M18 0l-2-37"/>
    <path stroke="#e86539" stroke-width="4" d="M-19 0l2-37M17 0l-2-37M-25-25h50M-29-36q27 7 58 0"/>
    <path fill="#11253f" d="M-34-42q34 7 68 0l-5 6q-29 5-58 0Z"/>
    <path fill="#ffd380" d="M-3-35h6v9h-6Z"/><path stroke="#f6c684" fill="none" d="M-16-24q16 10 32 0"/></g>`;
}
function dawnHill(x,y,s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path fill="#2b596f" d="M-60 0l38-40 4 3L0-63l35 43 3-3L60 0Z"/>
    <path fill="#47788b" d="M-60 0l38-40 4 3L0-63l-7 32 5-6-9 26-4-9-14 20Z"/>
    <path fill="#c7e2dc" d="M-37-24l15-16 4 3L0-63l25 31-18-10 4 11-12-13-5 6-3-3-8 12-5-5Z"/></g>`;
}
function dawnFlies(n,h) {
  return dawnRepeat(n,j=>`<circle class="firefly" fill="#ffe4a2" cx="${(17+j*137)%338}" cy="${(j*71+37)%h}" r="${j%4?.9:1.7}" style="animation-delay:-${j*.33}s"/>`);
}
function dawnAtlas(n) {
  const road="M72 238C98 196 128 242 176 200S304 208 248 161S150 175 83 106S179 104 255 40";
  return `<svg viewBox="0 0 340 300" aria-hidden="true">
    <defs><linearGradient id="atlas" x2="0" y2="1">
      <stop stop-color="#293659"/><stop offset=".19" stop-color="#cc7f72"/><stop offset=".36" stop-color="#40677a"/>
      <stop offset=".62" stop-color="#225564"/><stop offset="1" stop-color="#173845"/></linearGradient></defs>
    <path fill="url(#atlas)" d="M0 0H340V300H0Z"/>
    <circle cx="156" cy="39" r="38" fill="#ffd98a" opacity=".14"/><circle cx="156" cy="39" r="26" fill="#ffe2ac"/>
    <path fill="#fee2b0" opacity=".55" d="M66 26h49q9-9 14 0h22l11 2H67ZM138 41h54q14-8 26 0h29l8 2H136Z"/>
    ${dawnHill(26,87,1.2)}${dawnHill(212,96,.95)}${dawnHill(311,66,1)}
    <path fill="#234457" d="M0 121Q59 34 147 73Q213 65 252 24Q316 27 340 67V114L98 148Z"/>
    ${dawnRepeat(18,k=>dawnPine(13+k*20,76+18*Math.sin(k/2),.53))}
    <path d="M-7 143Q115 107 142 146T243 196T372 155V300H-7Z" fill="#327072"/>
    <path d="M-10 171Q108 126 200 203T355 170V300H-10Z" fill="#1c4651"/>
    <path d="M350 103Q226 154 246 185T115 226Q50 215 43 320" stroke="#78abb3" stroke-width="33" fill="none"/>
    <path d="M350 103Q226 154 246 185T115 226Q50 215 43 320" stroke="#356687" stroke-width="27" fill="none"/>
    ${dawnRepeat(25,k=>`<path stroke="#85c9cf" opacity=".45" d="M${110+k*9%183} ${244+k*19%51}h${k%4+4}"/>`)}
    ${dawnRepeat(24,k=>dawnPine(k*13+7,165+23*Math.sin(k*.39),.65+(k%3)*.12))}
    <path stroke="#162c43" stroke-width="6" fill="none" d="${road}"/>
    <path stroke="#ffc97b" stroke-dasharray="2 6" stroke-linecap="round" stroke-width="2.6" fill="none" d="${road}"/>
    ${dawnHill(89,104,1.2)}${dawnPine(42,106,.9,true)}${dawnPine(129,111,1.3,true)}
    ${dawnGate(84,111,.6)}
    ${dawnShrine(255,48,.64,2)}
    ${dawnPine(308,174,1.35)}${dawnShrine(228,177,.85,1)}${dawnShrine(271,176,1,2)}
    <path d="M14 236Q73 199 140 235" stroke="#23263c" stroke-width="10" fill="none"/>
    <path d="M14 230Q73 193 140 229M14 235Q73 198 140 234" stroke="#fc9554" stroke-width="3" fill="none"/>
    ${dawnGate(75,222,.72)}
    ${dawnRepeat(16,k=>dawnPine(97+k*17,310-13*Math.sin(k*.55),.8+(k%5)*.21))}
    ${dawnRepeat(7,k=>dawnPine(1+k*5,290-k*15,1.22))}
    ${dawnRepeat(4,k=>`<circle cx="${[75,271,84,255][k]}" cy="${[198,150,89,29][k]}" r="${k<n?5:3}" class="glow" fill="${k<=n?"#fff7b9":"#8abccc"}"/>`)}
    ${dawnFlies(32,300)}</svg>`;
}

// Chibi silhouettes share a face scale so that the small details read at phone size.
function guardianArt(k) {
  const [coat,light,accent]=[
    ["#ab6548","#ffdc95","#61dbcc"],["#95604b","#ffe4a5","#f4893d"],
    ["#ef813f","#fff2cb","#df4846"],["#da4542","#ffad68","#73d6dc"],
    ["#c4dff2","#fff9ec","#ff99b2"],["#88aabd","#fff8d9","#da3949"],
    ["#3689a6","#b1fbdf","#fcef98"],["#e64a39","#ffd568","#ff9d35"]
  ][k];
  const path=(color,d)=>`<path fill="${color}" d="${d}"/>`;
  const pair=p=>p+`<g transform="scale(-1 1)">${p}</g>`;
  const dark="#17223a",gold="#ffcf67",bird=k===5 || k===7;
  const crown=[
    "M-9-21q-21-23-25-6t15 19Z",
    "M-11-22q-23-24-25-7t15 21Z",
    "M-7-18l-25-21 3 36Z",
    "M-10-18l-5-17-9 1 1 19Z",
    "M-5-18Q-9-68-23-55Q-36-45-15-11Z",
    "M-7-21l-10-15 15 7 2-9 4 21Z",
    "M-12-14l-5-18-4 3-9-12 2 16-8-2 12 16Z",
    "M-6-12Q-24-32-15-46q1 12 13 13L0-53 8-20Z"
  ][k];
  const wing=`<path fill="${coat}" d="M-10 3Q-48 8-62-35Q-72-8-55 7L-68 0Q-64 20-45 22L-56 25Q-38 36-12 25Z"/>
    <path fill="${light}" stroke="none" d="M-17 8Q-51 6-59-17Q-56 3-43 8l-8-2q11 11 29 9l-10 4 17 1Z"/>`;
  const legs=k===3 ? pair(path(coat,"M-19 9l-21-5-13 14 13-6 9 4-15 3-4 14 10-9 12-1-9 11 9-3 12-7Z")+
    path(coat,"M-26 10l-17-20q-18 4-20-17l12 5-4-12q25 1 19 21l18 11Z")+
    path(light,"M-42-21l-6-8q10 0 10 9Z")) : "";
  const mask=k===1 ? pair(path("#452f37","M-27-8Q-3-16-3 0Q-10 16-28 4Z")) : "";
  const crest=[
    path("#fac976","M-22 29V8h44v21Z")+path("#ee8541","M-24 6h48v7h-48Z")+path(accent,"M-3 6h6v23h-6Z"),
    path(accent,"M-18-26l-5-10 10 2 2-10 7 5 5-13 5 13 11-5-3 13 10-1-9 10Z"),
    path("#f7ead7","M-17 17H17v16h-34Z")+path(accent,"M-15 14l-7 15 17-11 12 2 13 8-6-15Z"),
    path(light,"M-28-24l-7-12Q0-55 35-36l-7 12Z")+path("#29506b","M-28-25h56l-5 7h-46Z")+path(gold,"M0-39l4 6-4 6-4-6Z"),
    path(accent,"M-23 12l23 4 23-4-4 10-7 1 10 13-14 1-5-12-22-1Z"),
    path(accent,"M-12-22Q0-38 12-22L0-15Z"),
    pair(path(gold,"M-18-17l-15-10-6-19 10 10 3-11 2 16 11 5Z"))+path(accent,"M0-21l6 8-6 7-6-7Z"),
    path(light,"M-14-28L0-46l14 18L0-13Z")+path(accent,"M0-27l4 6-4 5-4-5Z")
  ][k];
  return `<g stroke="${dark}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
    ${bird?pair(wing):""}${legs}
    ${k===6 ? path(coat,"M10 35Q64 31 47-5q21 2 14-21Q36-11 38 13l-33 8Z") : ""}
    ${k===0||k===1?path(coat,"M-1 31Q-74 46-46 6q6 19 39 14Z"):""}
    ${pair(path(k===6||k===7 ? accent : coat,crown))}
    ${k===4?pair(`<path fill="#ee98ad" stroke="none" d="M-12-24Q-27-57-18-49Z"/>`):""}
    ${k!==3?pair(path(bird?gold:coat,"M-5 28q-19-5-21 8h19Z")):""}
    <ellipse cy="15" rx="${k===3?32:23}" ry="19" fill="${coat}"/>
    <ellipse cy="18" rx="15" ry="14" fill="${light}" stroke="none"/>
    <path fill="${coat}" d="M-30-2Q-30-25 0-25T30-2Q33 16 0 17T-30-2Z"/>
    <path fill="${light}" stroke="none" d="M-26 2Q-13-8 0 1Q13-8 26 2Q22 15 0 15T-26 2Z"/>
    ${mask}${crest}
    ${pair(`<g stroke="none"><ellipse fill="${dark}" cx="-13" cy="-3" rx="4.2" ry="5.5"/>
      <circle fill="white" cx="-14.4" cy="-5" r="1.7"/><ellipse fill="#f98272" opacity=".72" cx="-20" cy="4" rx="4.5" ry="2.1"/></g>`)}
    ${bird?path(gold,"M-6 2L0-1l6 3-6 10Z"):k===3?path(dark,"M-4 6Q0 10 4 6Z"):
      path(dark,"M-3 3H3L0 6Z")+'<path fill="none" stroke-width="1.5" d="M-6 7q3 4 6-1 3 5 6 1"/>'}
    ${k===0||k===2||k===6?pair('<path stroke-width="1.3" fill="none" d="M-23 2l-12-1m13 5-12 3"/>'):""}
    ${!bird&&k!==3?pair(`<ellipse cx="-20" cy="20" rx="7" ry="6" fill="${coat}"/>`):""}
    ${k!==0?path(gold,"M0 16l5 6-5 6-5-6Z"):""}
  </g>`;
}

function dawnLand(i,k=-1,hit=false) {
  const [sky,haze,water,lit]=[
    ["#172d52","#69bfad","#235574","#ffffc0"],
    ["#482f5b","#ff9467","#5a446c","#fff0a9"],
    ["#23457c","#afcee7","#5b85a2","#e8fbff"],
    k===7?["#934468","#ffb472","#835061","#fffcae"]:["#201d51","#936da5","#3b3769","#c8f9ff"]
  ][i];
  const x=i%2?73:261;
  const label=k<0 ? DAWN[i].site : DAWN[i].roads[k%2].name;
  return `<svg class="vista" viewBox="0 0 340 150" role="img" aria-label="${label}">
    <defs>
    <linearGradient id="dawnSky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".68" stop-color="${haze}"/></linearGradient>
    <linearGradient id="dawnLake" x2="0" y2="1"><stop stop-color="${water}"/><stop offset="1" stop-color="#0b1b35"/></linearGradient>
    </defs>
    <path fill="url(#dawnSky)" d="M0 0h340v150H0Z"/>
    <circle cx="${x}" cy="45" r="39" fill="${lit}" opacity=".1"/>
    <circle cx="${x}" cy="45" r="21" fill="${lit}"/>
    <path fill="${lit}" opacity=".35" d="M0 32h70q16-11 30 0h52l15 3H0Zm196 13h52q17-10 36 0h56v3H174Z"/>
    ${dawnHill(67,94,i===2?1.4:.82)}${dawnHill(286,99,1.04)}
    <path fill="${sky}" opacity=".84" d="M0 52Q64 81 98 72T204 81Q291 64 340 48V111H0Z"/>
    ${dawnRepeat(23,j=>dawnPine(j*16,95-Math.abs(11-j)*2,.4+(j%3)*.15,i===2))}
    <path fill="url(#dawnLake)" d="M0 91h340v59H0Z"/>
    ${dawnRepeat(52,j=>`<path stroke="${lit}" opacity="${.1+(j%4)*.065}" d="M${j*73%332} ${93+j*19%55}h${3+j%16}"/>`)}
    ${[dawnGate(72,96,.99),dawnShrine(257,92,.89,2)+dawnShrine(303,92,.75,1),
      dawnShrine(287,95,.86,1)+dawnGate(50,95,.72),dawnShrine(270,94,1,3)][i]}
    ${i===0?'<path fill="none" stroke="#a5443a" stroke-width="6" d="M-10 127Q170 51 350 127"/><path fill="none" stroke="#fa9d60" stroke-width="2" d="M-10 123Q170 47 350 123"/>':""}
    ${dawnRepeat(6,j=>dawnPine(j<3?j*17:340-(j-3)*17,140-j%3*7,3-j%3*.78,i===2))}
    <path fill="#132640" d="M0 120Q62 111 105 120L143 110H217L255 121Q310 115 340 108V150H0Z"/>
    <path fill="${i===2?"#adcfe3":"#355069"}" d="M34 138L110 115H230L306 138l-47 12H77Z"/>
    <ellipse fill="#101e37" cx="170" cy="124" rx="52" ry="8" opacity=".65"/>
    ${k>=0?`<g transform="translate(170 85)"><g class="${hit?"hit":"drift"}">${guardianArt(k)}</g></g>`:""}
    ${dawnFlies(25,144)}</svg>`;
}
function guardianScene(a,hit=false) {
  return dawnLand(a.chapter,dawnIndex(a),hit);
}
