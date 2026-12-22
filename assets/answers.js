"use strict";

// Boss conversations accept any natural way of saying the right thing.
// An answer in kanji, kana or romaji is reduced to one plain "sound" spelling,
// then checked against a pattern for that line. Example: "これ、おいくらですか"
// and "kore oikura desu ka" both become "koreoikuradesuka".

// Readings for the kanji that can turn up in these answers. Longest first.
const READINGS = [
  ["有り難う", "ありがとう"], ["有難う", "ありがとう"], ["御座います", "ございます"], ["大丈夫", "だいじょうぶ"],
  ["今日は", "こんにちは"], ["お手数", "おてすう"], ["結構", "けっこう"], ["以上", "いじょう"], ["元気", "げんき"],
  ["一度", "いちど"], ["1度", "いちど"], ["一回", "いっかい"], ["1回", "いっかい"], ["一つ", "ひとつ"], ["1つ", "ひとつ"],
  ["一杯", "いっぱい"], ["1杯", "いっぱい"], ["何処", "どこ"], ["何円", "なんえん"], ["願い", "ねがい"], ["頂け", "いただけ"],
  ["下さい", "ください"], ["致し", "いたし"], ["お茶", "おちゃ"], ["幾ら", "いくら"], ["最後", "さいご"], ["分か", "わか"],
  ["言っ", "いっ"], ["話し", "はなし"], ["教え", "おしえ"], ["場所", "ばしょ"], ["此れ", "これ"],
  ["駅", "えき"], ["左", "ひだり"], ["右", "みぎ"], ["方", "ほう"], ["無い", "ない"], ["良い", "いい"]
];

const KANA_SOUND = (() => {
  const map = {};
  KANA_ROWS.forEach(row => row.k.forEach(([ja, ro]) => map[ja] = ro));
  const small = { "ゃ": "a", "ゅ": "u", "ょ": "o" };
  const stems = { "き": "ky", "ぎ": "gy", "し": "sh", "じ": "j", "ち": "ch", "に": "ny", "ひ": "hy", "び": "by", "ぴ": "py", "み": "my", "り": "ry" };
  for (const k in stems) for (const s in small) map[k + s] = stems[k] + small[s];
  map["ぢ"] = "ji"; map["づ"] = "zu";
  return map;
})();

// Like latin(), but long vowels stay. The patterns stretch instead, because two
// words can meet on the same vowel: "ichido" + "onegai" must not lose an "o".
const plain = s => s.replace(/ā/g, "a").replace(/ī/g, "i").replace(/ū/g, "u").replace(/ē/g, "e").replace(/ō/g, "o").replace(/[^a-z]/g, "")
  .replace(/jy/g, "j").replace(/shi/g, "si").replace(/chi/g, "ti").replace(/tsu/g, "tu").replace(/ji/g, "zi").replace(/fu/g, "hu");
const stretch = s => s.replace(/[aiuen]/g, "$&+").replace(/o/g, "o[ou]*");

function sound(text) {
  let s = kana(text);
  for (const [from, to] of READINGS) s = s.split(from).join(to);
  let out = "", double = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "っ") { double = true; continue; }
    const pair = KANA_SOUND[s.slice(i, i + 2)], ro = pair || KANA_SOUND[s[i]] || s[i];
    if (pair && s.length > i + 1) i++;
    out += double ? ro[0] + ro : ro;
    double = false;
  }
  // Anything still in kanji is unknown. Keep it so that it cannot match.
  const unknown = out.replace(/[a-zāīūēō'’-]/g, "");
  return plain(out) + unknown;
}

// Write long vowels short here, and shi/chi/tsu/ji/fu as si/ti/tu/zi/hu.
const SAY = (() => {
  // Small openers people naturally put first.
  const open = "(?:(?:ano|anone|eto|etto|e|ja|dewa|sumimasen|suimasen|gomenasai)(?:ne)?){0,3}";
  const line = (...options) => new RegExp("^" + stretch(open + "(?:" + options.join("|") + ")") + "$");
  const polite = "(?:kudasai|kudasaimasuka|onegai|onegaisimasu|onegaitasimasu|onegaitasimasuka|itadakemasuka|moraemasuka)";
  const thanks = "(?:domo)?arigato(?:gozaimasu|gozaimasita|ne)?";
  return {
    hello: line("(?:domo)?koniti(?:wa|ha)(?:hazimemasite)?"),
    yes: line("(?:hai|un|e)(?:mo)?(?:zenzen)?(?:daijobu|daijobudesu|daijobudesuyo|genkidesu|heikidesu)?(?:" + thanks + ")?",
      "(?:zenzen)?daijobu(?:desu|desuyo)?(?:" + thanks + ")?"),
    thanks: line("(?:hai)?" + thanks, "(?:hai)?domo(?:sumimasen)?", "sumimasen", "(?:hai)?itadakimasu"),
    price: line("(?:(?:kore|sore|are|ocha|konocha|sonocha|kotira|sotira)(?:wa|ha)?)?(?:o)?(?:ikura|nanen)(?:desu|desyo|desho|ninarimasu|simasu)?(?:ka)?"),
    tea: line("(?:hai)?(?:ocha|konocha|sonocha)(?:o|wo|de)?(?:hitotu|ippai)?" + polite,
      "(?:hai)?ochanisimasu", "(?:hai)?ocha(?:ga)?hosidesu"),
    noMore: line("ie(?:mo)?(?:kekko|daijobu|naidesu|arimasen)?(?:desu)?(?:" + thanks + ")?",
      "(?:ie|hai)?(?:mo)?(?:kore|sore)?(?:de)?(?:kekko|daijobu|ijo|zenbu)(?:desu)?(?:" + thanks + ")?",
      "(?:ie|hai)?(?:kore|sore)dakedesu", "(?:ie)?(?:hokaniwa|hokaniha)?(?:naidesu|arimasen)"),
    where: line("eki(?:wa|ha|tte)?(?:doko|dotira)(?:desu|desyo|desho|niarimasu|niaru)?(?:ka|no)?",
      "eki(?:no)?(?:basyo|basho)?(?:o|wo)?osietekudasai"),
    again: line("(?:wakarimasen)?(?:mo)(?:itido|ikkai)(?:yukkuri)?(?:itte|hanasite|osiete)?" + polite + "?",
      "(?:wakarimasen)?(?:moitido|moikkai)(?:idesuka)",
      "(?:wakarimasen)?(?:mosukosi|motto)?yukkuri(?:itte|hanasite)?" + polite),
    left: line("(?:hai)?(?:saigo(?:wa|ha)?)?hidari(?:e|ni)?(?:desu)?(?:ka|ne|yone)?"),
    right: line("(?:hai)?(?:saigo(?:wa|ha)?)?migi(?:e|ni)?(?:desu)?(?:ka|ne|yone)?")
  };
})();
