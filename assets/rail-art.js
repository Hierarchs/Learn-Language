"use strict";

// The train, staff and stamps are rendered locally. Coordinates are in art pixels.
const RAIL_PAINTS=[
  ["Vermilion","#c74748","#79253a"],["Jade","#31968a","#125163"],
  ["Wisteria","#9872d2","#533d85"],["Gold","#ef9e39","#9f4737"]
];
function trainBody(paint) {
  const [,coat,shade]=RAIL_PAINTS[paint];
  const windows=[20,34,61,75,90,105].map((x,j)=>`<rect x="${x}" y="5" width="11" height="12" rx="1" fill="${j===1||j===4?"#ffc571":"#ffedae"}"/>
    <path fill="#422e47" d="M${x} 8h11v1h-11Z"/>${j%3===0 ? `<path fill="#af5e51" d="M${x+3} 17v-3h2v-3h3v4h2v2Z"/>`:""}`).join("");
  const truck=`<path fill="#141b38" d="M0 0H120V27H0ZM5 27h18v4H5ZM97 27h18v4H97ZM27 27h64v3H27Z"/>
    <path fill="${coat}" d="M1 2h118v23H1Z"/><path fill="#ffefd1" d="M1 4h118v14H1Z"/>
    <path fill="${shade}" d="M1 22h118v4H1ZM1 3h118v1H1Z"/><path fill="#4d3950" d="M3 5h12v12H3ZM18 5h99v12H18Z"/>
    ${windows}<path fill="#ffc968" d="M4 6h9v9H4ZM1 19h118v1H1Z"/><path fill="#493145" d="M15 4h2v21h-2ZM47 4h12v21H47Z"/>
    <path fill="#ffdaa2" d="M48 6h4v10h-4ZM54 6h4v10h-4Z"/><path fill="#735069" d="M4-2h112v2H4ZM34-5h19v3H34ZM76-5h19v3H76Z"/>
    <path fill="#291f3e" d="M1 25h118v2H1ZM6-1h108v1H6Z"/>`;
  return `<g transform="translate(38 91)"><g class="railRide" shape-rendering="crispEdges">
    <path stroke="#272442" stroke-width="1.4" fill="none" d="M74-4l-9-6 9-6 9 6-9 6m-8-12h16"/>
    ${truck}<path fill="#1a1937" d="M120 4h5v22h-5Z"/><g transform="translate(245 0) scale(-1 1)">${truck}</g>
    <path fill="#ffe9aa" d="M240 19h5v3h-5ZM0 19h4v3H0Z"/><circle cx="242" cy="20" r="7" fill="#fff0a1" opacity=".24"/>
    <path fill="#fff0a1" opacity=".16" d="M245 19l61-8v23l-61-12Z"/>
  </g></g>`;
}

function railFace(index) {
  const hair=["#552c47","#33263b","#25335a","#583342","#442234","#2e2e44","#6d413e"][index];
  const skin=["#ffcb98","#c08158","#f0ad84","#ffc195","#ffc69a","#e09b71","#fbd197"][index];
  const coat=["#bb4553","#478988","#374879","#b86934","#c06b92","#288781","#705fb5"][index];
  const long=index===0||index===4||index===2;
  return `<svg viewBox="0 0 36 36" class="railFace" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="#111731" d="M3 36V31H6V28H10V25H6V13H8V8H12V5H24V8H28V13H30V25H26V28H30V31H33V36Z"/>
    <path fill="${hair}" d="M8 24V13H10V9H26V13H28V24ZM${long?"6 19h5v10H6ZM25 19h5v10h-5":"8 17h4v4H8"}Z"/>
    <path fill="${skin}" d="M11 13H25V17H28V21H25V23H23V25H20V28H16V25H13V23H11V21H8V17H11Z"/>
    <path fill="${hair}" d="M9 16V9H27V17H24V15H21V12H19V15H15V13H14V16Z"/>
    <path class="trainEyes" fill="#29182f" d="M13 17h2v3h-2ZM21 17h2v3h-2Z"/>
    <path fill="#993e41" d="M16 22h4v1h-4Z"/><path fill="#e27863" d="M11 20h3v1h-3ZM22 20h3v1h-3Z"/>
    <path fill="${coat}" d="M4 36v-4h4v-3h5v-3h10v3h5v3h4v4Z"/><path fill="#fff5dc" d="M13 26h3v2h4v-2h3v2h-2v2h-2v2h-2v-2h-2v-2h-2Z"/>
    ${index<4 ? `<path fill="#171d36" d="M5 10V6H9V4H13V2H23V4H27V6H31V10H28V12H8V10Z"/>
    <path fill="${coat}" d="M7 9V7H11V5H15V4H21V5H25V7H29V9Z"/>
    <path fill="#ffcf75" d="M8 9h20v1H8ZM16 5h4v3h-4ZM23 31h4v2h-4Z"/>
    <path fill="#18213b" d="M11 12h14v1H11Z"/>` :
    `<path fill="${coat}" d="M7 14V9H10V6H14V4H22V6H26V9H29V14Z"/><path fill="#f4cf88" d="M7 11h22v2H7Z"/>`}
    ${index===1||index===6 ? '<path d="M11 16h6v5h-6Zm8 0h6v5h-6Zm-2 2h2" fill="none" stroke="#2b3049"/>':""}
  </svg>`;
}

function railMoth(hit) {
  return `<g class="${hit?"hit":"drift"}"><g transform="translate(170 73)" shape-rendering="crispEdges">
    <path fill="#34224e" d="M-5-23l-14-13h4L0-25L15-36h4L5-23Z"/>
    ${[-1,1].map(side=>`<g transform="scale(${side} 1)"><g class="paperWing">
      <path fill="#231b42" d="M4-9L32-30H52V-14H48V-3H42V5H30V9H39V24H33V31H19L6 18Z"/>
      <path fill="#a368c3" d="M7-7L34-26H48V-12H43V-5H37V1H22V10H34V20H28V26H20L7 14Z"/>
      <path fill="#ffd586" d="M10-6L34-22H44V-14H40V-8H35V-4H23V1H10ZM17 12H29V18H26V22H20Z"/>
      <path fill="#e8786a" d="M25-16H35V-8H25ZM13-2H18V3H13Z"/>
      <path fill="#352045" d="M28-15H33V-10H28Z"/></g></g>`).join("")}
    <path fill="#251933" d="M-9-19H9V-13H13V7H8V23H4V29H-4V23H-8V7H-13V-13H-9Z"/>
    <path fill="#fee49d" d="M-9-10H-3V-4H-9ZM3-10H9V-4H3ZM-4 1H4V4H-4Z"/>
    <path fill="#fc9e7b" d="M-13 6H13V10H10V14H13V17H-13V14H-10V10H-13Z"/>
    <path stroke="#84485c" stroke-width="2" stroke-dasharray="2 2" d="M5 7v10"/>
  </g></g>`;
}

function railScene(mode="train",hit=false) {
  const dark=mode==="moth", paint=(S.rail && S.rail.paint)||0;
  const sky=dark ? ["#17204b","#764977","#f88772"] : ["#314989","#db7884","#ffca81"];
  const town=Array.from({length:22},(_,i)=>{
    const h=9+(i*17)%18;
    return `<path fill="#3a3655" d="M${i*17-6} ${99-h}h15v${h}h-15Z"/><path stroke="#e9a568" stroke-width="3" stroke-dasharray="2 2" d="M${i*17-4} ${104-h}h11"/>`;
  }).join("");
  const bridge=Array.from({length:16},(_,i)=>`<path d="M${i*28-55} 126l14 17 14-17v19" stroke="#171c35" fill="none" stroke-width="4"/>`).join("");
  return `<svg class="vista railScene" viewBox="0 0 340 142" aria-hidden="true">
    <defs><linearGradient id="trainSky" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset=".57" stop-color="${sky[1]}"/><stop offset=".95" stop-color="${sky[2]}"/></linearGradient></defs>
    <path fill="url(#trainSky)" d="M0 0H340V142H0Z"/>
    <circle cx="253" cy="48" r="36" fill="#ffd190" opacity=".19"/><circle cx="253" cy="48" r="25" fill="#ffecb1"/>
    <g fill="#ffe7bf">${Array.from({length:34},(_,k)=>`<circle cx="${(k*51+7)%338}" cy="${(k*41+13)%65}" r="${k%4?.6:1.1}"/>`).join("")}</g>
    <path fill="#ffb894" opacity=".62" d="M0 41h29v-4h22v3h8v3h30v2H0ZM188 55h31v-3h11v-2h20v3h22v3h-84ZM279 33h7v-4h28v2h26v3h-61Z"/>
    <path fill="#665780" d="M0 80L48 63L75 69L130 26L185 68L207 61L247 77L300 53L340 61V112H0Z"/>
    <path fill="#f8d4bb" d="M89 58L130 26L168 55L146 46L146 51L133 41L126 49L120 45L105 57L108 50Z"/>
    <path fill="#483c65" d="M0 56L55 80L94 71L148 87L206 69L247 89L300 67L340 49V109H0Z"/>
    ${town}<path fill="#343b62" d="M0 96H340V142H0Z"/><path stroke="#d59377" stroke-width="2" stroke-dasharray="17 8 3 7 8 4" d="M0 101H340M81 108H301M0 118H340M123 132H340"/>
    <path fill="#151d36" d="M0 122H340V128H0Z"/><g class="railBridge">${bridge}</g>
    ${mode==="train" ? `<path stroke="#322842" stroke-width="1" d="M0 75H340M0 66Q106 76 230 66T370 66"/><path stroke="#262139" stroke-width="4" d="M16 123V52M321 123V52"/><path stroke="#262139" stroke-width="3" d="M8 60H41M296 60H330"/>${trainBody(paint)}`
      : dark ? `<path fill="#19112e" opacity=".4" d="M0 0H340V142H0Z"/>${railMoth(hit)}` : ""}
  </svg>`;
}

const STAMP_PATHS={
  watch:"M12 5a8 8 0 1 0 .01 0M10 2h4m-2 0v3m0 4v5l3 1",
  camera:"M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 10h1",
  box:"M2 9h20v10H2ZM4 9V6h16v3M8 9v10M12 9v10M2 13h20",
  letter:"M2 5h20v14H2ZM2 6l10 8L22 6M2 19l7-7m6 0 7 7",
  key:"M13 7a5 5 0 1 0 2 5l6 6v3h-4v-3h-3v-3l-3-3M6 7h1",
  bell:"M4 18h16l-2-4V9a6 6 0 0 0-12 0v5ZM10 20q2 3 4 0M12 2v1"
};
function railStamp(id) {
  return `<svg class="railStamp" viewBox="0 0 44 44" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="22" cy="22" r="20" stroke-width="2"/><circle cx="22" cy="22" r="16" stroke-dasharray="2 2"/>
    <path transform="translate(10 10)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${STAMP_PATHS[RAIL_CASES[id].mark]}"/></svg>`;
}
