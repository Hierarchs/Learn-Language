"use strict";

// Listen to a price, then put the exact money on the tray. Once a visit you mind
// the stall and say a price yourself. There is no clock and nothing to lose.
const marketBook = (save = S) => save.market || { taught: 0, stars: STALLS.map(() => 0), last: 0, trip: null };
const marketWord = i => -1 - i;
const marketCleared = (save = S) => marketBook(save).stars.filter(Boolean).length;
const stallOpen = k => k === 0 || marketBook().stars[k - 1] > 0;
const TRIP_LENGTH = 5;

function marketSummary() {
  if (!S.learned) return "Finish First Voices to enter";
  const b = marketBook();
  if (b.trip) return "Resume · " + STALLS[b.trip.k].t;
  return marketCleared() + "/4 stalls · " + (b.last < railDay() ? "Daily bonus +15 XP" : "Practice your prices");
}

// Backups keep learned numbers and stars. An unfinished shopping trip starts over.
function restoreMarket(to, from) {
  const src = from.market;
  if (!to.learned || !src || typeof src !== "object") return;
  const book = marketBook(to);
  const taught = whole(src.taught, STALLS.length);
  for (let k = 0; k < taught; k++) {
    if (k && !book.stars[k - 1]) break;
    book.taught = k + 1;
    book.stars[k] = whole(Array.isArray(src.stars) ? src.stars[k] : 0, 3);
  }
  const last = whole(src.last, 99991231);
  if (railDay(new Date(Math.floor(last / 10000), Math.floor(last / 100) % 100 - 1, last % 100)) === last) book.last = last;
  for (let i = 0; i < book.taught * 5; i++) to.words[marketWord(i)] = cleanWord(from.words[marketWord(i)]);
  to.market = book;
}

// ---------- the lane ----------
function nightMarket() {
  if (!S.learned) return village();
  const b = marketBook(), cleared = marketCleared();
  const rows = STALLS.map((s, k) => {
    const open = stallOpen(k), resume = b.trip && b.trip.k === k;
    const label = !open ? "Shop at the " + STALLS[k - 1].t.toLowerCase() + " first" : resume ? "Resume · " + (b.trip.at + 1) + " of " + TRIP_LENGTH : s.range;
    return `<button class="stallRow ${open ? "" : "shut"}" data-stall="${k}" ${open ? "" : "disabled"}>
      <svg viewBox="-42 -42 84 76" aria-hidden="true">${keeperArt(k)}</svg>
      <span class="grow"><b>${s.t}</b><small>${esc(label)}</small></span>${b.stars[k] ? railStars(b.stars[k]) : open ? '<em>New</em>' : ""}</button>`;
  }).join("");
  show(nightMarket, village, header("Night market") + marketScene(cleared) +
    `<p class="stageText">${!b.taught ? "A market opens by the river after dark. Four stalls, no price tags. Learn to hear a price and you can buy anything in Japan." :
      cleared === 4 ? "Every stall is lit. Visit any of them for new prices." : "Listen to the price, then pay the exact amount."}</p>
    <div class="stack">${rows}</div>
    <button id="openBoard" class="bookButton"><span class="talkGlyph" lang="ja">円</span><span class="grow"><b>Price board</b><small>Hear any number or type a price you see</small></span><span class="gearGo">›</span></button>`);
  if (!b.taught) tellStory();
  app.querySelectorAll("[data-stall]").forEach(x => x.onclick = () => enterStall(+x.dataset.stall));
  $("#openBoard").onclick = priceBoard;
}
function enterStall(k) {
  if (!S.learned || !stallOpen(k)) return nightMarket();
  const b = marketBook();
  if (k >= b.taught) return stallStory(k);
  if (!b.trip || b.trip.k !== k) { S.market = b; b.trip = newTrip(k); persist(); }
  shop();
}

// ---------- learning a stall's words ----------
function stallStory(k) {
  const s = STALLS[k], up = nightMarket;
  const cards = [...(k ? [] : [oneToFive]), ...MARKET_WORDS.slice(k * 5, k * 5 + 5).map((_, i) => () => {
    const w = WORDS[marketWord(k * 5 + i)];
    wordCard(stallStory, up, s.t, `${i + 1} of 5`, w, next, w.price ? `<div class="figure">${w.price.toLocaleString("en-US")}</div>` : "", "Perfect. " + s.keeper + " understood you.");
  }), howToBuild];
  let at = -1;
  const next = () => cards[++at]();
  function oneToFive() {
    show(stallStory, up, header("One to five") + `<p>Every price is built from ten small numbers. Tap these five to hear them. The next five come right after.</p>
      <div class="numberGrid five">${[1, 2, 3, 4, 5].map(n => numberCell(n)).join("")}</div><div class="grow"></div><button class="btn" id="n">Learn six to ten</button>`);
    $("#n").onclick = next;
  }
  function howToBuild() {
    show(stallStory, up, header("Building a price") + `<h2 class="ruleLine">${mixed(s.rule)}</h2>
      <div class="stack">${s.examples.map(n => { const a = yenReading(n); return `<button class="priceRow ${a.parts.some(p => p[3]) ? "odd" : ""}" data-say="${n}円"><b>${yen(n)}</b><span><span lang="ja">${a.ja}</span><small>${a.ro}</small></span></button>`; }).join("")}</div>
      <div class="grow"></div><button class="btn" id="n">Start shopping</button>`);
    $("#n").onclick = () => {
      const b = S.market = marketBook();
      if (b.taught === k) {
        b.taught = k + 1;
        for (let i = 0; i < 5; i++) S.words[marketWord(k * 5 + i)] = { st: 0, due: Date.now() };
        gain(25, "win");
      }
      enterStall(k);
    };
  }
  show(stallStory, up, header(s.t) + keeperStage(k, "appear") + tale(s.story, true) + `<div class="grow"></div><button class="btn" id="n">Meet ${s.keeper}</button>`);
  $("#n").onclick = next;
  tellTale(next);
}
const numberCell = n => {
  const p = numberParts(n);
  return `<button class="numberCell ${p[0][3] ? "odd" : ""}" data-say="${p[0][1]}"><b>${n.toLocaleString("en-US")}</b><span lang="ja">${p[0][1]}</span><small>${p[0][2]}</small></button>`;
};

// ---------- a shopping trip ----------
// Every visit covers the sounds that change, in a new order with new digits.
function tripPrices(k) {
  const any = a => a[Math.floor(Math.random() * a.length)], few = (a, n) => shuffle(a).slice(0, n);
  if (k === 0) return [...few([60, 70, 80, 90], 4), any([10, 20, 30, 40, 50])];
  if (k === 1) return [3, 6, 8, ...few([1, 2, 4, 5, 7, 9], 2)].map(h => h * 100 + any([0, 0, 20, 50, 50, 80, 90]));
  if (k === 2) return [3, 8, 1, ...few([2, 4, 5, 6, 7, 9], 2)].map(t => t * 1000 + any([0, 200, 300, 500, 600, 800, 900]) + any([0, 0, 0, 50, 80]));
  return [1, 2, 3, ...few([1, 2, 3, 4, 5], 2)].map(m => m * 10000 + any([0, 1000, 3000, 5000, 8000, 8000, 9000]) + any([0, 0, 500, 800]));
}
function newTrip(k) {
  let prices = tripPrices(k);
  while (new Set(prices).size < prices.length) prices = tripPrices(k);
  prices = shuffle(prices);
  // Saying a price is the hard part, so it gets the shortest one.
  const easy = prices.indexOf(prices.slice().sort((a, b) => numberParts(a).length - numberParts(b).length)[0]);
  [prices[2], prices[easy]] = [prices[easy], prices[2]];
  const items = shuffle([0, 1, 2, 3]);
  return { k, at: 0, tray: [], rounds: prices.map((price, i) => ({ price, item: items[i % 4], say: i === 2, miss: 0 })) };
}
// What the keeper says. The digits go to the voice, because it reads them with
// natural pitch. The screen shows the same words in kana.
function priceLine(t, r) {
  const a = yenReading(r.price), [ja, ro] = STALLS[t.k].items[r.item], style = t.at % 3;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  if (style === 1) return { ja: ja + "は " + a.ja + "です。", ro: cap(ro) + " wa " + a.ro + " desu.", say: ja + "は、" + r.price + "円です。" };
  if (style === 0 && t.at) return { ja: "ぜんぶで " + a.ja + "です。", ro: "Zenbu de " + a.ro + " desu.", say: "全部で、" + r.price + "円です。" };
  return { ja: a.ja + "です。", ro: cap(a.ro) + " desu.", say: r.price + "円です。" };
}
const shopScene = (k, mood) => `<div class="shopScene">${keeperStage(k, mood)}</div>`;
function shop() {
  const t = marketBook().trip;
  if (!t) return nightMarket();
  if (t.at >= t.rounds.length) return closeStall(t);
  const r = t.rounds[t.at];
  if (r.done) return paid(t, r);
  return r.say ? mindStall(t, r) : payRound(t, r);
}
const shopHeader = t => header(STALLS[t.k].t, `<span class="dim">${t.at + 1} of ${t.rounds.length}</span>`);
function wares(t, r, line) {
  const [ja, ro, en, icon] = STALLS[t.k].items[r.item];
  // “In total” only makes sense for more than one thing.
  const pair = !r.say && t.at && t.at % 3 === 0;
  return `<div class="wares">${goodsArt(icon)}<span class="grow"><b lang="ja">${ja}</b><small>${ro} · ${en}</small></span>${pair ? "<em>× 2</em>" : ""}</div>${line}`;
}
function payRound(t, r) {
  const s = STALLS[t.k], line = priceLine(t, r);
  show(shop, nightMarket, shopHeader(t) + shopScene(t.k, t.at ? "drift" : "appear") +
    wares(t, r, `<p class="youSay">You ask: <b lang="ja">いくらですか。</b></p>`) + listenCard(line.ja, line.ro, line.say) +
    `<div class="tray"><div id="tray" role="group" aria-label="Money on the tray"></div><b id="total" aria-live="polite"></b></div>
    <div id="note" class="small center dim" role="status">Listen, then put the exact amount on the tray.</div>
    <div class="wallet ${s.wallet.length > 4 ? "many" : ""}">${s.wallet.map(v => `<button data-money="${v}" aria-label="Add ${v} yen">${moneyArt(v)}</button>`).join("")}</div>
    <div class="row payRow"><button class="btn alt" id="clear">Clear</button><button class="btn" id="pay">Pay</button></div>`);
  const total = () => t.tray.reduce((a, b) => a + b, 0), note = $("#note");
  const draw = added => {
    $("#tray").innerHTML = t.tray.map((v, i) => `<button data-take="${i}" class="${added && i === t.tray.length - 1 ? "dropped" : ""}" aria-label="Take back ${v} yen">${moneyArt(v)}</button>`).join("") || "<small>Tap your money to add it. Tap it here to take it back.</small>";
    $("#total").textContent = yen(total());
    $("#pay").disabled = $("#clear").disabled = !t.tray.length;
    app.querySelectorAll("[data-take]").forEach(b => b.onclick = () => { t.tray.splice(+b.dataset.take, 1); effects.play("step"); persist(); draw(); });
  };
  app.querySelectorAll("[data-money]").forEach(b => b.onclick = () => {
    if (t.tray.length >= 20) { note.textContent = "The tray is full. Try bigger coins or notes."; return; }
    t.tray.push(+b.dataset.money);
    t.tray.sort((x, y) => y - x);
    effects.play("coin");
    persist();
    draw(true);
  });
  $("#clear").onclick = () => { t.tray = []; persist(); draw(); };
  $("#pay").onclick = () => {
    if (marketBook().trip !== t || r.done || !t.tray.length) return;
    const sum = total();
    if (sum === r.price) {
      r.done = true; t.tray = []; persist();
      effects.play("till");
      return paid(t, r);
    }
    r.miss++;
    if (r.miss === 1) numbersToReview(r.price);
    if (r.miss >= 3) {
      r.done = r.lost = true; t.tray = []; persist();
      effects.play("retreat");
      return paid(t, r);
    }
    persist();
    effects.play("retry");
    const short = sum < r.price;
    note.innerHTML = `<b lang="ja">${short ? "すみません、たりません。" : "ちょっと おおいです。"}</b> ${short ? "Not enough." : "Too much."} ${r.miss === 1 ? "Listen again." : "Check the words, then try once more."}`;
    if (r.miss === 2) $(".listening").classList.add("open");
    const tray = $(".tray");
    tray.classList.remove("shake"); void tray.offsetWidth; tray.classList.add("shake");
    speak((short ? "すみません、足りません。" : "ちょっと多いです。") + r.price + "円です。", .7);
  };
  draw();
  speak(line.say);
}
// You sell: read a price tag and say it. Speaking, typing and digits by voice all count.
function mindStall(t, r) {
  const s = STALLS[t.k], a = priceAnswer(r.price);
  show(shop, nightMarket, shopHeader(t) + shopScene(t.k) +
    wares(t, r, `<p class="youSay">${s.keeper} steps away, so you mind the stall. A customer asks: <b lang="ja">いくらですか。</b></p>`) +
    `<div class="priceTag" role="img" aria-label="The price is ${r.price} yen">${yen(r.price)}</div>${replyForm()}`);
  bindReply(r, a, ok => {
    if (marketBook().trip !== t || r.done) return;
    r.done = true;
    if (!ok) { r.miss++; r.lost = true; numbersToReview(r.price); }
    persist();
    effects.play(ok ? "till" : "retreat");
    paid(t, r);
  }, () => { $("#note").innerHTML = `<span class="skeleton">${esc(skeleton(a.ro))}</span>`; });
  speak("いくらですか。");
}
const priceSteps = n => `<div class="priceSteps">${yenReading(n).parts.map(([v, ja, ro, odd]) => `<button data-say="${ja}" class="${odd ? "odd" : ""}"><b>${v.toLocaleString("en-US")}</b><span lang="ja">${ja}</span><small>${ro}</small></button>`).join("<i>+</i>")}</div>`;
function paid(t, r) {
  const a = yenReading(r.price), [ja, , en, icon] = STALLS[t.k].items[r.item], last = t.at === t.rounds.length - 1;
  const odd = a.parts.find(p => p[3]);
  const title = r.lost ? "It was " + yen(r.price) : r.say ? "Sold for " + yen(r.price) : "Yours for " + yen(r.price);
  const says = r.lost ? [a.ja + "です。", a.ro + " desu."] : r.say ? ["ありがとうございます。", "Arigatou gozaimasu."] : ["ちょうどですね。ありがとうございます。", "Choudo desu ne. Arigatou gozaimasu."];
  show(shop, nightMarket, shopHeader(t) + shopScene(t.k, r.lost ? "drift" : "cheer") +
    `<div class="cloth center receipt ${r.lost ? "" : "bought"}">${goodsArt(icon)}<h2 class="result">${title}</h2>
      <div class="receiptLine"><b lang="ja">${says[0]}</b><small>${says[1]}</small></div></div>
    <p class="stepsLabel">${r.lost ? "Here’s how it’s built. Tap a piece to hear it." : esc(a.ro)}</p>${priceSteps(r.price)}
    ${odd ? `<p class="small dim center">${odd[0].toLocaleString("en-US")} changes its sound: <span lang="ja">${odd[1]}</span></p>` : ""}
    <div class="grow"></div><button class="btn" id="next">${last ? "Finish shopping" : t.rounds[t.at + 1].say ? "Mind the stall" : "Buy something else"}</button>`);
  typeOut($(".receiptLine b"));
  speak(r.lost ? r.price + "円です。" : says[0], r.lost ? .7 : 0);
  $("#next").onclick = () => { if (marketBook().trip !== t) return nightMarket(); t.at++; persist(); shop(); };
}
// Numbers you mishear come back in Hush battles and train fights.
function numbersToReview(price) {
  const parts = numberParts(price), all = parts.map(p => p[0]), want = new Set();
  const inner = price >= 10000 ? numberParts(Math.floor(price / 10000)).map(p => p[0]) : [];
  for (const v of [...all.filter(v => v < 10000), ...inner]) {
    const unit = v >= 1000 ? 1000 : v >= 100 ? 100 : v >= 10 ? 10 : 1;
    want.add(ODD_SOUNDS[v] ? v : unit);
    if (!ODD_SOUNDS[v]) want.add(v / unit);
  }
  if (price >= 10000) want.add(10000);
  MARKET_WORDS.forEach((w, i) => {
    const record = S.words[marketWord(i)];
    if (!record || !want.has(w[5])) return;
    record.needsRecall = true;
    record.due = Math.min(record.due, Date.now() + SHORT_REVIEW);
  });
}
function closeStall(t) {
  const b = marketBook();
  if (b.trip !== t || t.at < t.rounds.length) return nightMarket();
  const k = t.k, s = STALLS[k], missed = t.rounds.filter(r => r.miss), stars = !missed.length ? 3 : missed.length <= 2 ? 2 : 1;
  const old = b.stars[k], day = railDay(), daily = b.last < day, xp = (old ? 0 : 40) + (daily ? 15 : 0);
  b.stars[k] = Math.max(old, stars);
  if (daily) b.last = day;
  b.trip = null;
  if (xp) gain(xp, "win"); else { markPractice(); persist(); effects.play("win"); }
  const spent = t.rounds.filter(r => !r.lost && !r.say).reduce((sum, r) => sum + r.price, 0), more = !old && k < 3;
  show(closeStall, nightMarket, header(s.t) + marketScene(marketCleared(), old ? -1 : k) +
    `<div class="center"><h2 class="result marketEnd">${old ? "Good shopping" : k === 3 ? "The whole lane is lit" : "The stall lights up"}</h2>${railStars(stars)}
      ${xp ? `<p class="reward">+${rollUp(xp)} XP${daily ? " · Daily bonus included" : ""}</p>` : ""}
      <div class="cloth stamped shoppingPage"><div class="grow"><div class="haul">${t.rounds.filter(r => !r.lost).map(r => goodsArt(s.items[r.item][3])).join("")}</div>
        ${spent ? `<p>You spent <b>${yen(spent)}</b><br><span lang="ja">${yenReading(spent).ja}</span></p>` : ""}</div>${hanko(stars)}</div>
      ${missed.length ? `<p class="small dim">These numbers will come back soon in Hush battles · ${missed.map(r => yen(r.price)).join(", ")}</p>` : ""}</div>
    ${speechBubble({ ja: "また きてくださいね。", ro: "Mata kite kudasai ne.", en: "Come again!" })}
    <div class="grow"></div><div class="stack">${more ? `<button class="btn" id="nextStall">Next · ${STALLS[k + 1].t}</button>` : ""}
      <button class="btn ${more ? "alt" : ""}" id="again">Shop here again</button><button class="link" id="lane">Back to the market</button></div>`);
  if (!old) leaves(MARKET_WORDS.slice(k * 5, k * 5 + 5).map(w => w[0]).join(""));
  landStamp();
  presentLine({ ja: "また来てくださいね。" });
  if (more) $("#nextStall").onclick = () => enterStall(k + 1);
  $("#again").onclick = () => enterStall(k);
  $("#lane").onclick = nightMarket;
}

// ---------- price board ----------
function priceBoard() {
  const row = (list, five) => `<div class="numberGrid ${five ? "five" : ""}">${list.map(numberCell).join("")}</div>`, times = n => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => d * n);
  show(priceBoard, nightMarket, header("Price board") + `
    <form id="lookup" class="cloth lookup"><label for="anyPrice"><b>See a price? Type it.</b></label>
      <div class="row"><input id="anyPrice" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="3480"><button class="link">Hear it</button></div>
      <div id="lookupResult" role="status"></div></form>
    <p class="small dim">Tap any number to hear it. The orange ones change their sound.</p>
    ${row([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], true)}<h2 class="villageLabel">Hundreds</h2>${row(times(100))}<h2 class="villageLabel">Thousands</h2>${row(times(1000))}<h2 class="villageLabel">Ten-thousands</h2>${row([10000, 20000, 30000, 50000, 100000])}`);
  const field = $("#anyPrice"), out = $("#lookupResult");
  const read = () => {
    const n = Number(field.value.normalize("NFKC").replace(/\D/g, ""));
    if (!n) { out.innerHTML = ""; return 0; }
    if (n > 999999) { out.innerHTML = "<small>Try a price under 1,000,000 yen.</small>"; return 0; }
    const a = yenReading(n);
    out.innerHTML = `<b lang="ja">${a.ja}</b><small>${a.ro}</small><button type="button" class="link" data-say="${n}円" data-rate="0.55">Slowly</button>`;
    return n;
  };
  field.oninput = read;
  $("#lookup").onsubmit = e => { e.preventDefault(); const n = read(); if (n) speak(n + "円"); };
}
