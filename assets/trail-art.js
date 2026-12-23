"use strict";

// Symmetric sprite rows, drawn in the region's colors. One unit is one pixel.
const TRAIL_MASKS = [
  ["     +  ","    ++  ","   +#*  ","  +##*  ","  ##*   "," *###***","*#######","###*####","##*oo###","###*oo##","*######*"," *######","  **####","   *##**","  *##*  ","  ##    "],
  ["#       ","##      ","#o#     ","#oo#    ","#oo#####"," #**###*"," #*o*##*"," ####*##","  #oo###","  ###o##","   #**##","  ###**#"," ####*o#"," **##*oo","   *##**","     *##"],
  ["     oo#","    ####","   *o**o","  #ooooo"," #******"," #o*oo*o"," #oo*o*o"," #oo*o*o"," #oooooo"," #******","  #ooooo","   #####","     **#","    *#o#","    *#o#","    *  *"],
  ["  o   o ","  o  o  ","o o oo  ","ooooo   ","  oo  o ","   oooo ","**  o  #"," *# o###","  **#**#","   #*oo*","   ##*o*","    #**#","   ###*#","  #*##*o"," #*##**o","#*#***o#"],
  ["     #  ","    ## *","  # #*##"," #*#*##o"," #o*#oo#"," ####***"," #*o*##*","  *ooo##","  **ooo#"," *##***#"," *#o####"," #**oo#o"," #*####o"," ##*ooo#","*#*####*","*  *##* "],
  ["       o","   o  oo","   oo oo","o  ooooo","oo o*oo*"," oo**oo#","  o####*","  *o####","  *#ooo#"," ##*###*"," #o**#*o","##oo**oo","#*##*oo#","**##*##o","*##*#oo#"," ##*o#*#"]
];

// mood: "drift" floats, "hit" recoils, "appear" arrives and "fallen" fades away.
function trailScene(i, node = -1, mood = "drift") {
  const [sky, light, hill, ink, gold] = TRAILS[i].colors;
  const trees = (offset, tone, scale) => Array.from({length: 17}, (_, n) => {
    const size = scale * (0.52 + (n * 17 % 11) / 16);
    return `<path fill="${tone}" transform="translate(${22*n-6} ${offset}) scale(${size})" d="M0-75L-13-42H-7L-20-20H-12L-24 0H24L12-20H20L7-42H13Z"/>`;
  }).join("");
  const gate = `<path fill="${ink}" d="M-33-38Q0-33 33-38L30-31H-30ZM-21-30H-16L-15 0H-23ZM21-30H16L15 0H23ZM-27-24H27V-20H-27Z"/><path stroke="${gold}" d="M-26-30H26M0-30V-20"/>`;
  const quay = Array.from({length: 9}, (_, n) => {
    const y = [75, 66, 80, 70][n % 4];
    return `<g transform="translate(${n * 43 - 7} ${y})">
      <path fill="${hill}" d="M2 0H41V40H2Z"/><path fill="${ink}" d="M-6 2Q4 0 21-13Q38 0 48 2V5H-6Z"/>
      <path stroke="${gold}" stroke-width="6" stroke-dasharray="3 3" d="M7 12H35"/></g>`;
  }).join("");
  const lanterns = [14,44,84,260,300,328].map((x, n) => `
    <g transform="translate(${x} ${[23,42,54,55,37,20][n]})">
      <path stroke="${ink}" stroke-width="2" d="M0-60V0"/><rect x="-6" y="-12" width="12" height="25" fill="${ink}"/>
      <circle r="17" fill="${light}" opacity=".28"/><rect x="-9" y="-10" width="18" height="20" rx="7" fill="#fc8041"/>
      <path stroke="${gold}" stroke-width="11" stroke-dasharray="3 1" d="M0-9V9"/></g>`).join("");
  const landmarks = [
    `${trees(109,hill,.74)}
      <path fill="${light}" d="M0 97Q98 78 174 98T340 88V156H0Z"/>
      <g transform="translate(${node < 0 ? 173 : 70} 96)">${gate}</g>
      <path fill="${hill}" d="M0 98Q155 137 340 92V156H0Z"/>
      <path fill="${light}" opacity=".65" d="M136 156Q244 125 176 118Q120 111 181 97Q105 110 160 121Q211 131 69 156Z"/>
      <g transform="translate(-280 1)">${trees(143,ink,1.45)}</g>
      <g transform="translate(280 1)">${trees(143,ink,1.5)}</g>
      <path fill="${ink}" d="M0 128L102 156H0ZM340 125L234 156H340Z"/>`,
    `${quay}<path fill="${hill}" d="M0 99H340V156H0Z"/>
      <path stroke="${light}" stroke-width="2" opacity=".8" stroke-dasharray="13 8 4 12 17 22" d="M0 106H340M321 112H0M40 129H340M296 145H84"/>
      <path fill="${ink}" d="M42 88H75L84 103H30ZM9 103Q52 107 108 101L94 114H22ZM241 127Q295 135 339 123L324 139H259Z"/>
      ${lanterns}`,
    `<path fill="${hill}" d="M0 98L79 17 125 69 186 30 316 107V151H0Z"/>
      <path fill="${gold}" d="M42 55L79 17 111 53 83 39 74 52 74 38ZM150 54L186 30 230 56 188 43 179 52 176 43Z"/>
      ${trees(123,ink,.72)}
      <path fill="${light}" d="M0 104Q120 136 208 112T340 98V156H0Z"/>
      <path fill="${gold}" d="M0 120Q130 101 254 139L340 110V156H0Z"/>
      <path fill="${hill}" d="M8 156L138 112 169 112 82 156ZM142 156L189 112 216 112 223 156Z"/>
      <path stroke="${ink}" stroke-width="4" d="M0 147L140 112M100 157L167 112"/>
      <g transform="translate(299 117)">${trees(0,ink,1.3)}</g>`
  ];
  let focus = "";
  if (node >= 0) {
    const rows = TRAIL_MASKS[node === 3 ? 3+i : node];
    const palette = {"#":"#0c1429", "*":light, "o":gold, "+":"#fff6d9"};
    let pixels = "";
    rows.forEach((line, y) => [...line].forEach((c, x) => {
      if (palette[c]) pixels += `<path fill="${palette[c]}" d="M${x-8} ${y}h1v1h-1ZM${7-x} ${y}h1v1h-1Z"/>`;
    }));
    focus = `<ellipse cx="170" cy="139" rx="54" ry="7" opacity=".4"/>
      <g class="${mood}"><g transform="translate(170 26) scale(6)" shape-rendering="crispEdges">${pixels}</g></g>`;
  }
  const lights = Array.from({length: 36}, (_, k) => `<circle cx="${(k*61+19)%340}" cy="${(k*k*13+9)%133}" r="${k%3===0?1.4:.7}"/>`).join("");
  return `<svg aria-hidden="true" class="vista" viewBox="0 0 340 156">
    <defs><linearGradient id="dusk${i}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".64" stop-color="${light}"/></linearGradient></defs>
    <path fill="url(#dusk${i})" d="M0 0H340V156H0Z"/>
    <circle cx="246" cy="40" r="33" fill="${gold}" opacity=".15"/><circle cx="246" cy="40" r="24" fill="${gold}"/>
    <path fill="${hill}" opacity=".66" d="M0 26L80 79 115 46 176 82 214 54 235 70 321 30 340 42V149H0Z"/>
    ${landmarks[i]}
    <g fill="${gold}">${lights}</g>${focus}</svg>`;
}
