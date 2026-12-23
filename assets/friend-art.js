"use strict";

// Small, independent expressions keep each speaker legible with motion off.
function expression(mood) {
  const eyes=mood==="happy" ? "M25 30v-2h1v-1h3v1h1v2h-1v-1h-3v1ZM35 30v-2h1v-1h3v1h1v2h-1v-1h-3v1Z" :
    "M26 27h3v5h-3ZM36 27h3v5h-3Z";
  const lips=mood==="happy" ? "M29 33h7v2h-1v1h-5v-1h-1Z" : mood==="curious" ? "M31 33h3v3h-3Z" : "M30 34h5v1h-5Z";
  return `<g fill="#332036"><g class="friendEyes"><path d="${eyes}"/>
    ${mood==="happy"?"":'<path fill="#fff5d2" d="M26 27h1v2h-1ZM36 27h1v2h-1Z"/>'}</g>
    <path d="${lips}"/>${mood==="curious"?'<path d="M25 25v-1h3v-1h2v1h-2v1Z"/>':""}</g>`;
}

function personArt(i,mood="calm") {
  if (i===1) return courierPortrait(mood);
  const hair=["#4f293c","","#251e38","#243550"][i], skin=["#ffcc9e","","#f7b88f","#d59169"][i];
  const cloth=["#ba4351","","#73468e","#244985"][i], edge=["#ffad70","","#f399bc","#69acc5"][i];
  const outline="#141b32";
  const back=[
    `<path fill="${outline}" d="M13 40V18h3v-5h4V9h7V5h4V2h12v3h3v9h3v6h3v20h-5v6H17v-6Z"/>
    <path fill="${hair}" d="M15 38V18h4v-5h5V9h7V5h11v3h2v8h4v6h2v16h-5v5H19v-5Z"/>
    <path fill="#ffbd72" d="M27 9h14v3H27ZM44 8h8v2h-8Z"/>`,
    "",
    `<path fill="${outline}" d="M11 49V21h3v-7h4V9h7V6h14v3h7v5h4v5h3v26h-4v6H15v-2Z"/>
    <path fill="${hair}" d="M14 45V20h3v-5h4v-4h6V9h11v2h6v4h4v6h2v24Z"/>
    <path fill="#533358" d="M16 29h2v12h-2ZM46 26h3v14h-3Z"/>`,
    `<path fill="${outline}" d="M13 21h38v9h-4v6h-4v5H21v-5h-4v-6h-4Z"/>`
  ][i];
  const front=[
    `<path fill="${hair}" d="M17 27V16h5v-4h19v3h5v13h-4v-5h-4v-4h-4v4h-4v2h-7v6h-3v-4Z"/>
    <path fill="#954351" d="M19 19v-3h5v-2h9v2h-7v2h-4v1Z"/>
    <path fill="#ff6472" d="M40 14v-4h5v4h4v4h-4v4h-5v-4h-4v-4Z"/>
    <path fill="#ffe583" d="M41 14h3v4h-3ZM46 20h2v6h-2ZM44 26h5v3h-5Z"/>`,
    "",
    `<path fill="${hair}" d="M16 28V16h6v-4h22v4h5v17h-5v-5h-2v-4h-7v-4h-2v4H22v8h-3v-4Z"/>
    <path fill="#62426e" d="M24 15h14v2H24ZM20 17h4v3h-4ZM37 20h5v2h-5Z"/>
    <path fill="#f3a654" d="M12 17h5v-4h2v4h4v5h-4v3h-2v-3h-5Z"/>
    <path fill="#ffe6a1" d="M16 18h4v3h-4ZM16 25h2v7h-2ZM15 32h4v4h-4Z"/>`,
    `<path fill="${hair}" d="M17 24V13h31v15h-5v-5h-5v-3h-5v4h-5v-2h-5v6h-3v-4Z"/>
    <path fill="${outline}" d="M10 17V9h6V6h8V4h17v2h7v3h6v8h-4v4h-4v2H18v-2h-4v-4Z"/>
    <path fill="#36578a" d="M13 15v-4h5V8h8V6h13v2h7v3h5v4Z"/>
    <path fill="#f8bc5b" d="M16 15h32v2H16ZM30 9h5v5h-5Z"/>
    <path fill="#111a31" d="M16 17h32v2h-6v2H22v-2h-6Z"/>
    <path fill="#47728f" d="M22 25h9v1h3v-1h9v7h-1v1h-7v-1h-1v-5h-3v5h-1v1h-7v-1h-1Zm1 1v6h7v-6Zm12 0v6h7v-6Z" fill-rule="evenodd"/>`
  ][i];
  return `<svg class="portrait" aria-hidden="true" viewBox="0 0 64 60" shape-rendering="crispEdges">
    ${back}<path fill="${outline}" d="M5 60V49h5v-4h7v-3h6v-4h-3v-6h-3V19h31v13h-3v6h-4v4h6v3h7v4h5v11Z"/>
    <path fill="#a75545" d="M21 21h23v13h-3v4h-4v4H27v-4h-4v-4h-2Z"/>
    <path fill="${skin}" d="M22 18h21v14h-2v4h-4v2h-9v-2h-4v-4h-2Z"/>
    <path fill="#e57969" d="M23 31h4v2h-4ZM38 31h4v2h-4Z"/>
    ${front}${expression(mood)}
    <path fill="${cloth}" d="M8 60v-9h4v-4h7v-3h6v-3h14v3h6v3h7v4h4v9Z"/>
    <path fill="#ffefd1" d="M22 41h5v3h4v3h3v-3h4v-3h5v4h-4v3h-4v5h-6v-5h-4v-3h-3Z"/>
    <path fill="${edge}" d="M19 44h4v3h4v4h4v4h4v-4h4v-4h4v-3h3v5h-4v4h-4v4h-4v3h-6v-5h-5v-4h-4ZM9 53h4v-4h5v3h-4v4H9Z"/>
    ${i===3 ? '<path fill="#172844" d="M30 47h5v3h-1v3h2v7h-7v-7h2v-3h-1Z"/><path fill="#ffd26d" d="M43 52h7v2h-7ZM43 56h5v1h-5Z"/>' :
      '<path fill="#ffdc7a" d="M16 55h34v5H16Z"/><path fill="#bb434f" d="M28 54h9v6h-9Z"/>'}
  </svg>`;
}

function friendStage(i,mood,tag) {
  const p=FRIENDS[i];
  return `<div class="friendStage" style="--tint:${p.hue}">${i ? trailScene(i-1) : villageScene()}
    <span class="sceneBadge">${tag || p.home}</span>
    <button class="actor ${mood}" data-poke="f${i}" data-mood="${mood}" aria-label="Say hi to ${p.name}">${personArt(i,mood)}</button>
    <span class="speaker">${p.role}</span></div>`;
}
function lantern(i,lit) {
  const p=FRIENDS[i];
  const symbol=[
    "M10 23v-9h1V7h3v7h3V7h3v7h1v9h-3v2h-5v-2ZM12 18v2h2v-2Zm5 0v2h2v-2Z",
    "M8 22h15v-3h-2v-6h-2v-2h-2V9h-3v2h-2v2h-2v6H8Zm6 1h3v2h-3Z",
    "M7 16h14v1h3v5h-4v2H9v-2H7Zm14 2v2h2v-2Zm-10-3v-4h2v4Zm4 0V9h2v6Z",
    "M15 8l3 6h6l-5 4 2 6-6-4-5 4 2-6-5-4h6Z"
  ][i];
  return `<svg viewBox="0 0 31 42" class="friendLight ${lit?"lit":""}" role="img" aria-label="${p.name} · ${lit?p.keepsake:"unlit"}" shape-rendering="crispEdges">
    <path d="M15 0v7m0 21v9" stroke="${lit?"#ffcf86":"#7494b1"}" stroke-width="2"/>
    <path fill="${lit?p.hue:"#3e5679"}" d="M7 6h17v3h3v3h1v12h-2v3h-3v3H8v-3H5v-3H3V12h1V9h3Z"/>
    <path fill="#172441" d="M8 4h15v3H8ZM8 29h15v3H8Z"/>
    <path d="${symbol}" fill="${lit?"#70393f":"#1e3254"}" fill-rule="evenodd"/>
    <path d="M13 35h5v6h-5Z" fill="${lit?"#f38354":"#47647c"}"/></svg>`;
}
function villageLanterns() {
  if (!lanternCount()) return "";
  return `<g class="villageLights"><path stroke="#151e39" fill="none" d="M0 61Q164 113 328 61"/>
    ${FRIENDS.map((p,i)=> {
      if (friendRecord(i).done.length!==3) return "";
      const x=53+74*i, y=i===0||i===3?75:86;
      return `<g transform="translate(${x} ${y})">
        <circle class="glow" fill="${p.hue}" r="18" fill-opacity=".3"/>
        <path fill="${p.hue}" d="M-6 0h12v3h2v11H6v3H-6v-3h-2V3h2Z"/>
        <path fill="#122140" d="M-5 -1h10v3H-5ZM-5 16h10v2H-5Z"/>
        <path stroke="#f78a68" stroke-width="2" d="M0 18v6"/></g>`;
    }).join("")}</g>`;
}
