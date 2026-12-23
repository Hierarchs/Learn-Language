"use strict";

// Stall keepers and goods, in the same flat outlined style as the guardians.
const MARKET_INK = "#17223a";
function keeperArt(k) {
  const [coat, light, cloth, trim] = [
    ["#fff4e2", "#ffffff", "#d9483f", "#ffd06a"], ["#6fbf6a", "#d9f2b4", "#2f5f9e", "#fff4da"],
    ["#8a5a44", "#f1cfa4", "#2e7a78", "#ffe1a0"], ["#7d6a9e", "#f6ead2", "#8c3b56", "#ffcf67"]
  ][k];
  const path = (color, d, extra = "") => `<path fill="${color}" ${extra} d="${d}"/>`;
  const pair = p => p + `<g transform="scale(-1 1)">${p}</g>`;
  const eye = (x, y) => `<g stroke="none" class="keeperEyes"><ellipse fill="${MARKET_INK}" cx="${x}" cy="${y}" rx="4.2" ry="5.4"/><circle fill="#fff" cx="${x - 1.4}" cy="${y - 2}" r="1.7"/></g>`;
  const ears = [
    pair(path(coat, "M-27-8L-29-38L-8-23Z") + path("#f7a9a0", "M-24-16L-25-30L-14-22Z", 'stroke="none"')),
    pair(`<circle fill="${coat}" cx="-16" cy="-24" r="11.5"/>`),
    pair(`<circle fill="${coat}" cx="-22" cy="-19" r="10"/><circle fill="${light}" stroke="none" cx="-22" cy="-19" r="5"/>`),
    pair(path(coat, "M-28-8L-34-36L-6-24Z"))
  ][k];
  const face = [
    // A calico cat with a bell.
    path("#f29a4a", "M2-25Q30-25 30-3Q18-4 10-12Q3-17 2-25Z", 'stroke="none"') + path("#4b3a4a", "M-30-3Q-29-19-14-24Q-12-14-19-7Q-24-3-30-3Z", 'stroke="none"') +
      pair(eye(-13, -3) + `<ellipse stroke="none" fill="#f98272" opacity=".7" cx="-20" cy="5" rx="4.5" ry="2.1"/><path fill="none" stroke-width="1.3" d="M-23 3l-13-2m14 6l-13 3"/>`) +
      path("#e8786a", "M-3 3H3L0 6Z") + '<path fill="none" stroke-width="1.5" d="M-6 7q3 4 6-1 3 5 6 1"/>',
    // A frog with a festival headband.
    path(light, "M-27 4Q0-6 27 4Q22 16 0 16T-27 4Z", 'stroke="none"') + path(trim, "M-29-9Q0-19 29-9L29-2Q0-12-29-2Z") + '<circle fill="#e5483f" stroke="none" cy="-10.5" r="4.2"/>' +
      pair(`<circle fill="#fffdf2" cx="-16" cy="-25" r="7.5"/>` + eye(-15.5, -24.5) + '<ellipse stroke="none" fill="#f58b6d" opacity=".65" cx="-21" cy="4" rx="4.5" ry="2.2"/>') +
      '<path fill="none" stroke-width="2" d="M-14 5Q0 14 14 5"/>',
    // A bear with a dotted head cloth.
    path(cloth, "M-30-5Q-28-28 0-28T30-5Q0-17-30-5Z") + [[-17, -15], [-6, -21], [6, -17], [17, -14], [0, -25]].map(([x, y]) => `<circle stroke="none" fill="${trim}" cx="${x}" cy="${y}" r="1.8"/>`).join("") +
      pair(eye(-13, -2) + '<ellipse stroke="none" fill="#f98272" opacity=".6" cx="-21" cy="5" rx="4.2" ry="2"/>') +
      `<ellipse stroke="none" fill="${light}" cy="7" rx="11" ry="7.5"/>` + path(MARKET_INK, "M-4 2H4L0 6Z") + '<path fill="none" stroke-width="1.5" d="M0 6v3m-5 0q3 3 5 0 2 3 5 0"/>',
    // An owl with round spectacles.
    path(light, "M0-13Q-10-22-24-13Q-30 6-16 12Q-6 14 0 6Q6 14 16 12Q30 6 24-13Q10-22 0-13Z", 'stroke="none"') +
      pair(eye(-12.5, -2) + `<circle fill="#ffffff" fill-opacity=".18" stroke="${trim}" cx="-12.5" cy="-2" r="10"/>`) + `<path stroke="${trim}" fill="none" d="M-2.5-3Q0-5 2.5-3"/>` + path("#ffb347", "M-5 5L0 2L5 5L0 13Z")
  ][k];
  const chest = k === 0 ? `<circle fill="${trim}" cy="21" r="5"/><path stroke-width="1.5" d="M0 21v4"/>` : path(trim, "M-9 15L0 28L9 15L4 14L0 20L-4 14Z", 'stroke-width="1.8"');
  return `<g stroke="${MARKET_INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
    ${ears}<ellipse cy="26" rx="29" ry="20" fill="${cloth}"/>
    <path fill="${coat}" d="M-30-2Q-30-25 0-25T30-2Q33 16 0 17T-30-2Z"/>
    ${face}${chest}${pair(`<ellipse cx="-27" cy="31" rx="8" ry="6.5" fill="${coat}"/>`)}</g>`;
}

const GOODS = {
  candy: `<path fill="#ff9d8f" d="M9 16L2 10V22ZM23 16l7-6v12Z"/><circle cx="16" cy="16" r="8" fill="#ef5f5f"/><path fill="none" stroke="#ffe3d5" stroke-width="2.4" d="M12 11q7 4 8 10M10 16q4 1 6 6"/>`,
  cracker: `<circle cx="16" cy="16" r="12" fill="#d98b42"/><circle cx="16" cy="16" r="8" fill="none" stroke="#f3bd72" stroke-width="2" stroke-dasharray="3 3"/><path fill="#27463c" d="M10 13h12v16H10Z"/>`,
  dango: `<path stroke-width="2.4" d="M16 1V31"/><circle cx="16" cy="7" r="5.4" fill="#f7a8b8"/><circle cx="16" cy="15.5" r="5.4" fill="#fff6e6"/><circle cx="16" cy="24" r="5.4" fill="#9ccf7a"/>`,
  mochi: `<path fill="#4f8f56" d="M3 22Q16 10 29 22Q24 30 16 30T3 22Z"/><ellipse cx="16" cy="17" rx="11" ry="9" fill="#ffc6d0"/><path fill="none" stroke="#fff" stroke-width="2" d="M10 13q3-3 6-3"/><path fill="#6fb06f" d="M5 23Q16 17 27 23Q22 29 16 29T5 23Z"/>`,
  takoyaki: `<path fill="#e8c48a" d="M2 17H30L26 28H6Z"/>${[[9, 14], [16, 12], [23, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.4" fill="#c9742f"/><path fill="none" stroke="#5b2a1d" stroke-width="2" d="M${x - 3} ${y - 2}q3 3 6 0"/><circle cx="${x}" cy="${y + 1.5}" r="1" fill="#7fc26a" stroke="none"/>`).join("")}`,
  noodles: `<ellipse cx="16" cy="22" rx="14" ry="7" fill="#e9eef6"/><path fill="#c98238" d="M5 20Q6 8 16 9T27 20Q16 27 5 20Z"/><path fill="none" stroke="#f1b465" stroke-width="1.8" d="M8 19q3-8 8-6t7 6M11 21q2-6 6-5t5 4"/><path stroke="#e5483f" stroke-width="2.4" d="M12 12l4 2M18 11l3 3"/>`,
  soda: `<path fill="#9fe0ee" d="M12 3h8v6q0 3 3 6v13q0 2-2 2H11q-2 0-2-2V15q3-3 3-6Z"/><path fill="#dff8fb" stroke="none" d="M12 18h3v9h-3Z"/><path fill="#3a7fd0" d="M11 1h10v4H11Z"/><circle cx="16" cy="12" r="2.2" fill="#fff"/>`,
  fish: `<path fill="#d9893a" d="M3 16Q9 6 19 9L29 5L26 16L29 27L19 23Q9 26 3 16Z"/><path fill="none" stroke="#8a4c1f" stroke-width="1.6" d="M13 11q3 5 0 10M18 12q2 4 0 8M24 12l-3 4 3 4"/><circle cx="8.5" cy="14.5" r="1.4" fill="#17223a" stroke="none"/>`,
  fan: `<path fill="#ef6a5a" d="M16 28L2 14Q16-1 30 14Z"/><path fill="#ffe2a8" d="M16 28L7 19Q16 10 25 19Z"/><path fill="none" stroke-width="1.4" d="M16 28L8 9M16 28V6M16 28L24 9"/>`,
  yukata: `<path fill="#4a78c2" d="M11 3L2 9V19H8V30H24V19H30V9L21 3L16 8Z"/><path fill="#fff" d="M11 3L16 13L21 3L18 3L16 7L14 3Z"/><path fill="#ffcb5c" d="M8 16H24V20H8Z"/><g fill="#cfe4ff" stroke="none"><circle cx="6" cy="13" r="1.4"/><circle cx="26" cy="13" r="1.4"/><circle cx="12" cy="25" r="1.4"/><circle cx="20" cy="26" r="1.4"/></g>`,
  teapot: `<path fill="#8f4a3a" d="M24 15h7v4h-7Z"/><path fill="#a85a45" d="M5 18Q1 13 3 9L7 12Z"/><path fill="#a85a45" d="M5 17Q6 10 16 10T27 17Q28 28 16 28T5 17Z"/><path fill="#c9755b" d="M9 11Q16 5 23 11Z"/><circle cx="16" cy="6.5" r="2" fill="#ffd06a"/><path fill="none" stroke="#e2a184" stroke-width="1.6" d="M9 19q7 4 14 0"/>`,
  mask: `<path fill="#fff6ea" d="M5 3L12 8H20L27 3V17Q25 29 16 30Q7 29 5 17Z"/><path fill="#e5483f" stroke="none" d="M7 6l4 4-3 3ZM25 6l-4 4 3 3ZM14 9h4l-2 6Z"/><path fill="none" stroke-width="1.8" d="M8 18q3-3 6 0M18 18q3-3 6 0"/><path fill="#17223a" d="M14.5 23h3L16 25Z"/><path stroke="#e5483f" stroke-width="1.4" d="M6 22l5-1M26 22l-5-1"/>`,
  lantern: `<path fill="#2b3557" d="M11 2h10v4H11ZM11 26h10v4H11Z"/><ellipse cx="16" cy="16" rx="11" ry="11" fill="#ffb14e"/><path fill="none" stroke="#c96a2a" stroke-width="1.3" d="M6 11H26M5 16H27M6 21H26"/><path fill="#7a2e2a" stroke="none" d="M16 9q5 5 3 9-1 3-3 3t-3-3q-2-4 3-9Z"/>`,
  kimono: `<path fill="#c2456b" d="M11 2L1 7V22H8V31H24V22H31V7L21 2L16 8Z"/><path fill="#ffe9d2" d="M11 2L16 14L21 2L18 2L16 7L14 2Z"/><path fill="#ffcb5c" d="M8 15H24V21H8Z"/><g fill="#ffd9e2" stroke="none"><circle cx="5" cy="17" r="1.8"/><circle cx="27" cy="13" r="1.8"/><circle cx="12" cy="26" r="1.8"/><circle cx="21" cy="27" r="1.5"/></g>`,
  vase: `<path fill="#5fa3b8" d="M12 2h8v4q-1 3 3 6 5 5 3 11-2 7-10 7T6 23Q4 17 9 12q4-3 3-6Z"/><path fill="none" stroke="#e9f8fb" stroke-width="2" d="M7 17q4 4 9 0t9 0M8 23q4 3 8 0t8 0"/>`,
  clock: `<path fill="#8a5636" d="M6 13Q6 2 16 2T26 13V30H6Z"/><circle cx="16" cy="13" r="7.5" fill="#fff3d6"/><path fill="none" stroke-width="2" d="M16 8.5V13l3.5 2"/><path fill="#5a3421" d="M11 23H21V30H11Z"/><circle cx="16" cy="26" r="2" fill="#ffcf67"/>`
};
const goodsArt = icon => `<svg class="goods" viewBox="0 0 32 32" aria-hidden="true"><g stroke="${MARKET_INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${GOODS[icon]}</g></svg>`;

const paperLamp = (x, y, r, color, i = 0) => `<g transform="translate(${x} ${y})"><circle class="glow" style="animation-delay:-${i * .6}s" r="${r * 2.1}" fill="${color}" fill-opacity=".25"/>
  <ellipse rx="${r}" ry="${r * 1.08}" fill="${color}"/><path stroke="#17223a" stroke-width="${r * .34}" d="M${-r * .5} ${-r}H${r * .5}M${-r * .5} ${r}H${r * .5}"/><path fill="none" stroke="#b3512f" stroke-opacity=".55" d="M${-r * .9} ${-r * .35}H${r * .9}M${-r * .9} ${r * .35}H${r * .9}"/></g>`;
const marketSky = id => `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#141a45"/><stop offset=".6" stop-color="#51376f"/><stop offset="1" stop-color="#b4606a"/></linearGradient></defs>
  <path fill="url(#${id})" d="M0 0H340V156H0Z"/><g fill="#ffeec2">${Array.from({ length: 26 }, (_, i) => `<circle class="star" style="animation-delay:-${i * .4}s" cx="${(i * 67 + 11) % 338}" cy="${(i * 29 + 5) % 52}" r="${i % 4 ? .8 : 1.4}"/>`).join("")}</g>`;

// One stall up close, with its keeper behind the counter.
function stallScene(k, mood = "drift") {
  const [stripe, dark] = [["#e2574c", "#8e2f3c"], ["#3f7fc4", "#234a7d"], ["#3a9188", "#1f5a5a"], ["#8a5cb0", "#52346f"]][k], s = STALLS[k];
  const awning = Array.from({ length: 10 }, (_, i) => `<path fill="${i % 2 ? "#fff1d8" : stripe}" d="M${50 + i * 24} 20h24v24q0 9-12 9t-12-9Z"/>`).join("");
  const shelf = s.items.map((it, i) => `<g transform="translate(${[62, 92, 220, 250][i]} 90) scale(.9)" stroke="${MARKET_INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${GOODS[it[3]]}</g>`).join("");
  return `<svg class="vista" viewBox="0 0 340 156" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${s.t}. ${s.keeper} is behind the counter.">${marketSky("marketSky")}
    <path fill="#241b45" d="M0 96L24 78 58 92 92 74 340 84V156H0Z"/><path fill="#33254f" d="M-6 88H40V156H-6ZM300 84H346V156H300Z"/><path fill="#ffb86b" opacity=".75" d="M4 100H30V126H4ZM310 98H336V124H310Z"/><path stroke="#33254f" stroke-width="2.5" d="M17 98V128M323 96V126M2 113H32M308 111H338"/>
    <path fill="#2b1f3f" d="M58 24H282V120H58Z"/><path fill="#ffb56a" opacity=".22" d="M58 44H282V120H58Z"/>
    <path fill="none" stroke="#171c35" stroke-width="1.6" d="M0 14Q170 34 340 12"/>
    <g transform="translate(170 84)"><g class="keeper ${mood}">${keeperArt(k)}</g></g>
    <path fill="#6d3f36" stroke="${MARKET_INK}" stroke-width="2.5" d="M44 117H296V127H44Z"/><path fill="#54302f" d="M50 128H290V156H50Z"/>
    ${shelf}
    <path fill="${dark}" d="M132 129H208V156H132Z"/><text x="170" y="150" text-anchor="middle" lang="ja" font-size="20" font-weight="700" fill="#fff1d8" font-family="'Noto Serif CJK JP','Noto Serif JP',serif">${s.sign}</text>
    <path fill="#54302f" stroke="${MARKET_INK}" stroke-width="2" d="M50 20H57V156H50ZM283 20H290V156H283Z"/>
    <g stroke="${MARKET_INK}" stroke-width="2">${awning}</g><path fill="${dark}" stroke="${MARKET_INK}" stroke-width="2.5" d="M46 12H294V22H46Z"/>
    ${paperLamp(26, 46, 11, "#ff9a4d", 1)}${paperLamp(314, 44, 11, "#ff9a4d", 2)}</svg>`;
}

// The whole lane. A stall lights up once you have shopped there.
function marketScene(cleared, fresh = -1) {
  const stall = (x, k) => {
    const on = cleared > k, color = ["#e2574c", "#3f7fc4", "#3a9188", "#8a5cb0"][k];
    return `<g transform="translate(${x} 74)" ${k === fresh ? 'class="ignite" style="--i:0"' : ""}><path fill="${on ? "#5d3b4c" : "#231d40"}" d="M4 14H64V58H4Z"/>${on ? '<path fill="#ffc074" opacity=".55" d="M4 20H64V44H4Z"/>' : ""}
      <g transform="translate(34 32) scale(.5)" opacity="${on ? 1 : .35}">${keeperArt(k)}</g>
      <path fill="#54302f" stroke="${MARKET_INK}" stroke-width="1.6" d="M1 43H67V50H1Z"/>
      ${Array.from({ length: 6 }, (_, i) => `<path fill="${i % 2 ? (on ? "#fff1d8" : "#7f7a95") : on ? color : "#4a4468"}" stroke="${MARKET_INK}" d="M${1 + i * 11} 2h11v11q0 4-5.500 4t-5.500-4Z"/>`).join("")}
      ${on ? `<circle class="glow" cx="34" cy="30" r="40" fill="#ffb35c" fill-opacity=".16"/>` : ""}${k === fresh ? '<circle class="bloom" cx="34" cy="30" r="34" fill="#ffc46b"/>' : ""}</g>`;
  };
  return `<svg class="vista" viewBox="0 0 340 156" role="img" aria-label="The night market by the river. ${cleared} of 4 stalls are lit.">${marketSky("marketSky")}
    <circle cx="282" cy="32" r="17" fill="#fff0cc"/><circle cx="282" cy="32" r="28" fill="#fff0cc" opacity=".14"/>
    <path fill="#2a2150" d="M0 92L40 62 84 88 140 54 206 90 262 66 340 92V156H0Z"/>
    <path fill="none" stroke="#171c35" stroke-width="1.6" d="M0 30Q85 62 170 40T340 34"/>
    ${[[24, 41], [70, 50], [118, 49], [168, 41], [216, 37], [262, 38], [312, 37]].map(([x, y], i) => paperLamp(x, y + 6, 6.500, i % 2 ? "#ffd06a" : "#ff8f55", i)).join("")}
    ${[8, 88, 168, 248].map(stall).join("")}
    <path fill="#1a2148" d="M0 128H340V156H0Z"/><path stroke="#ffb970" stroke-width="2" opacity=".55" stroke-dasharray="14 9 5 13 22 8" d="M8 136H330M26 144H320M4 151H300"/></svg>`;
}
const moneyArt = v => v >= 1000 ? `<span class="note n${v}"><b>${v.toLocaleString("en-US")}</b></span>` : `<span class="coin c${v}"><b>${v}</b></span>`;
