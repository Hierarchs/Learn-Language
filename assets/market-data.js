"use strict";

// The night market teaches prices. Its words join the normal reviews, but they
// live at negative positions (-1, -2, …) in WORDS and in the save. New lessons can
// then keep adding words from the end without ever colliding with these.
// Append only. [kana, romaji, meaning, spellings, tip, value]
const MARKET_WORDS = [
  ["ろく","roku","six",["6","六"],"Six, seven, eight, nine: ろく, なな, はち, きゅう. Chant them as a set.",6],
  ["なな","nana","seven",["7","七","しち","shichi"],"You’ll also hear しち, but prices use なな.",7],
  ["はち","hachi","eight",["8","八"],"The second sound is short: ha-chi.",8],
  ["きゅう","kyuu","nine",["9","九"],"Hold it a little: kyoo.",9],
  ["じゅう","juu","ten",["10","十"],"Put a number in front to stack tens. ろくじゅう is 60.",10],
  ["ひゃく","hyaku","one hundred",["100","百"],"100 is just ひゃく. Never say いち first.",100],
  ["さんびゃく","sanbyaku","three hundred",["300","三百"],"After さん the h turns into b: sam-byaku.",300],
  ["ろっぴゃく","roppyaku","six hundred",["600","六百"],"ろく shortens to a tiny pause, then p: rop-pyaku.",600],
  ["はっぴゃく","happyaku","eight hundred",["800","八百"],"Same change as 600. A tiny pause, then p: hap-pyaku.",800],
  ["ぜんぶで","zenbu de","in total",["全部で"],"You’ll hear it right before the final price at the till."],
  ["せん","sen","one thousand",["1000","千"],"1,000 is just せん. A blue note is せんえん.",1000],
  ["さんぜん","sanzen","three thousand",["3000","三千"],"After さん the s turns into z: san-zen.",3000],
  ["はっせん","hassen","eight thousand",["8000","八千"],"A tiny pause before the s: has-sen.",8000],
  ["おつり","otsuri","change (money back)",["お釣り","釣り"],"Handed over with おつりです after you pay with a bigger note."],
  ["ちょうど","choudo","exactly",["丁度"],"ちょうどですね means you paid the exact amount."],
  ["いちまん","ichiman","ten thousand",["10000","1万","一万"],"Here you do say いち. Bigger prices count how many ten-thousands there are.",10000],
  ["おさつ","osatsu","paper money",["お札"],"Notes start at 1,000 yen. Anything smaller is a coin."],
  ["こぜに","kozeni","coins",["小銭"],"Your pocket will be full of it. The biggest coin is 500 yen."],
  ["たかい","takai","expensive",["高い"],"Also means tall or high."],
  ["やすい","yasui","cheap",["安い"],"Look for 安い on signs and price tags."]
];

const DIGITS = [["",""],["いち","ichi"],["に","ni"],["さん","san"],["よん","yon"],["ご","go"],["ろく","roku"],["なな","nana"],["はち","hachi"],["きゅう","kyuu"]];
const KANJI_DIGITS = ["","一","二","三","四","五","六","七","八","九"];
// These five change their sound. Everything else is digit + unit.
const ODD_SOUNDS = {
  300:["さんびゃく","sanbyaku"], 600:["ろっぴゃく","roppyaku"], 800:["はっぴゃく","happyaku"],
  3000:["さんぜん","sanzen"], 8000:["はっせん","hassen"]
};

// Break 1 to 999,999 into the chunks a speaker says: [value, kana, romaji, odd].
function numberParts(n) {
  const parts = [], man = Math.floor(n / 10000);
  if (man) {
    const inner = numberParts(man);
    parts.push([man * 10000, inner.map(p => p[1]).join("") + "まん", inner.map(p => p[2]).join("") + "man", false]);
  }
  for (const [unit, ja, ro] of [[1000, "せん", "sen"], [100, "ひゃく", "hyaku"], [10, "じゅう", "juu"], [1, "", ""]]) {
    const d = Math.floor(n / unit) % 10, value = d * unit;
    if (!d) continue;
    const odd = ODD_SOUNDS[value];
    const [a, b] = odd || (d === 1 && unit > 1 ? [ja, ro] : [DIGITS[d][0] + ja, DIGITS[d][1] + ro]);
    parts.push([value, a, b, !!odd]);
  }
  return parts;
}
function kanjiNumber(n) {
  let s = n >= 10000 ? kanjiNumber(Math.floor(n / 10000)) + "万" : "";
  for (const [unit, k] of [[1000, "千"], [100, "百"], [10, "十"], [1, ""]]) {
    const d = Math.floor(n / unit) % 10;
    if (d) s += (d === 1 && unit > 1 ? "" : KANJI_DIGITS[d]) + k;
  }
  return s;
}
const yen = n => "¥" + n.toLocaleString("en-US");
// 4 yen is the one price that breaks the pattern: よえん, not よんえん.
function yenReading(n) {
  const parts = numberParts(n), last = parts[parts.length - 1];
  if (last[0] === 4) parts[parts.length - 1] = [4, "よ", "yo", true];
  // Spaces show where one chunk ends, and let a long price wrap in the right place.
  return { ja: parts.map(p => p[1]).join(" ") + "えん", ro: parts.map(p => p[2]).join(" ") + " en", parts };
}
// Everything a player or a speech recognizer might reasonably write for a price.
function priceAnswer(n) {
  const { ja, ro, parts } = yenReading(n), man = Math.floor(n / 10000), rest = n % 10000;
  const number = ja.slice(0, -2), latinNumber = ro.slice(0, -3);
  const written = [String(n), kanjiNumber(n), ...(man ? [man + "万" + (rest || "")] : [])];
  const spoken = [number, number.replace(/なな/g, "しち")], typed = [latinNumber, latinNumber.replace(/nana/g, "shichi")];
  // 11,000 is said both ways.
  if (man && Math.floor(rest / 1000) === 1) { spoken.push(number.replace("まん せん", "まん いっせん")); typed.push(latinNumber.replace("man sen", "man issen")); }
  return { ja, ro, en: yen(n), parts, alt: [
    ...written.flatMap(w => [w, w + "円", w + "円です", w + "えん"]), "¥" + n,
    ...spoken.flatMap(w => [w, w + "えん", w + "えんです"]), ...typed.flatMap(w => [w, w + " en", w + " en desu"])
  ] };
}

// Each stall teaches five words, then sells things at prices built from them.
// Items: [kana, romaji, meaning, icon].
const STALLS = [
  { id: "sweets", t: "Sweet stall", keeper: "Tama", sign: "菓", range: "10 to 90 yen", wallet: [10, 50, 100],
    story: "Lanterns blink on along the river. The Hush has wiped every price tag clean, so the sellers have to say them out loud. A cat waves you over to her sweets.",
    rule: "Say how many tens, then じゅう.", examples: [20, 60, 90],
    items: [["あめ", "ame", "candy", "candy"], ["せんべい", "senbei", "rice cracker", "cracker"], ["だんご", "dango", "sweet dumplings", "dango"], ["もち", "mochi", "rice cake", "mochi"]] },
  { id: "food", t: "Food stall", keeper: "Kero", sign: "食", range: "100 to 990 yen", wallet: [10, 50, 100, 500],
    story: "Smoke, sauce and sizzling noodles. The frog behind the grill shouts his prices over the crowd and never says them twice unless you ask.",
    rule: "Hundreds are number + ひゃく. Only 300, 600 and 800 change their sound.", examples: [200, 300, 600, 800],
    items: [["たこやき", "takoyaki", "octopus dumplings", "takoyaki"], ["やきそば", "yakisoba", "fried noodles", "noodles"], ["ラムネ", "ramune", "lemon soda", "soda"], ["たいやき", "taiyaki", "fish-shaped cake", "fish"]] },
  { id: "crafts", t: "Craft stall", keeper: "Kuma", sign: "工", range: "1,000 to 9,900 yen", wallet: [10, 50, 100, 500, 1000, 5000],
    story: "Past the food, the lane grows quiet. A bear is painting fans by candlelight. He wraps everything twice and counts everything three times.",
    rule: "Thousands are number + せん. Only 3,000 and 8,000 change their sound.", examples: [1000, 3000, 5000, 8000],
    items: [["せんす", "sensu", "folding fan", "fan"], ["ゆかた", "yukata", "summer robe", "yukata"], ["きゅうす", "kyuusu", "teapot", "teapot"], ["おめん", "omen", "festival mask", "mask"]] },
  { id: "antiques", t: "Antique stall", keeper: "Fuku", sign: "古", range: "10,000 yen and up", wallet: [100, 500, 1000, 5000, 10000],
    story: "The last lantern hangs over an owl who has been selling the same clock for ninety years. She peers at your wallet. “Big prices,” she says. “Small steps.”",
    rule: "Japanese counts big prices in ten-thousands. 25,000 is ‘two まん, five せん’.", examples: [10000, 20000, 25000, 38000],
    items: [["ちょうちん", "chouchin", "paper lantern", "lantern"], ["きもの", "kimono", "kimono", "kimono"], ["つぼ", "tsubo", "vase", "vase"], ["とけい", "tokei", "clock", "clock"]] }
];
