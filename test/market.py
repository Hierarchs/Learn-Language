"""Night market: price readings, shopping, minding the stall, reviews, rewards, saves and the price board."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
MOCK = """
window.said = [];
window.Native = {
  load: () => localStorage.save || "", save: s => localStorage.save = s, speak: t => said.push(t), stopSpeaking() {}, cancelListening() {}, stopListening() {},
  listen: () => { window.listened = true; onNative("heard", {results: window.heard || ["???"]}); }, account: () => JSON.stringify({connected: false})
};
"""
SEED = """n => {
  S = {v: 1, intro: true, xp: 0, learned: n, words: {}, quests: {}, scenes: {}, halls: {}, streak: 0, quiet: false, still: true, effects: true};
  for (let k = 0; k < n * 5; k++) S.words[k] = {st: 2, due: Date.now() + 9e8};
  initPractice(); persist(); village();
}"""

# Written out by hand, not taken from the game.
READINGS = {
    10: "じゅうえん", 40: "よんじゅうえん", 70: "ななじゅうえん", 90: "きゅうじゅうえん", 100: "ひゃくえん", 110: "ひゃくじゅうえん", 200: "にひゃくえん",
    300: "さんびゃくえん", 400: "よんひゃくえん", 600: "ろっぴゃくえん", 680: "ろっぴゃくはちじゅうえん", 700: "ななひゃくえん", 800: "はっぴゃくえん",
    990: "きゅうひゃくきゅうじゅうえん", 1000: "せんえん", 1300: "せんさんびゃくえん", 3000: "さんぜんえん", 3480: "さんぜんよんひゃくはちじゅうえん",
    4000: "よんせんえん", 6000: "ろくせんえん", 8000: "はっせんえん", 8800: "はっせんはっぴゃくえん", 9900: "きゅうせんきゅうひゃくえん",
    10000: "いちまんえん", 11000: "いちまんせんえん", 13800: "いちまんさんぜんはっぴゃくえん", 20000: "にまんえん", 38500: "さんまんはっせんごひゃくえん",
    100000: "じゅうまんえん", 104: "ひゃくよえん", 127: "ひゃくにじゅうななえん", 999999: "きゅうじゅうきゅうまんきゅうせんきゅうひゃくきゅうじゅうきゅうえん",
}
SAID = {
    680: ["680円", "６８０円", "¥680", "680", "六百八十円です", "ろっぴゃくはちじゅうえん", "roppyaku hachijuu en", "roppyaku hachijuu", "Roppyaku hachijū en desu"],
    770: ["ななひゃくななじゅうえん", "nanahyaku nanajyuu en"],
    1000: ["1,000円", "千円", "せんえん", "sen en"],
    3000: ["3000円", "三千円", "さんぜんえんです", "sanzen en"],
    10000: ["1万円", "10,000円", "一万円", "ichiman en", "いちまん"],
    12500: ["1万2500円", "12500円", "一万二千五百円", "ichiman nisen gohyaku en"],
    11000: ["いちまんせんえん", "いちまんいっせんえん", "ichiman issen en"],
}
NOT = {680: ["608円", "ろくひゃくはちじゅうえん", "roppyaku en", "六百円", "sanbyaku"], 1000: ["100円", "ひゃくえん", "いちまんえん"], 300: ["さんひゃくえん", "800円", "3000円"]}


def numbers(g):
    js = g.evaluate
    for n, want in READINGS.items():
        assert js("n => kana(yenReading(n).ja)", n) == want, (n, js("n => yenReading(n).ja", n))
    for table, ok in ((SAID, True), (NOT, False)):
        for n, values in table.items():
            for v in values:
                for spoken in (True, False):
                    assert js("([n, v, s]) => trailMatches(v, priceAnswer(n), s)", [n, v, spoken]) is ok, (n, v, ok)
    # Every price a stall can ask is payable, readable and understood in kana, romaji, kanji and digits.
    assert js("""() => {
      for (let k = 0; k < 4; k++) for (let i = 0; i < 400; i++) for (const p of newTrip(k).rounds.map(r => r.price)) {
        const a = priceAnswer(p), [low, high] = [[10, 90], [100, 990], [1000, 9980], [10000, 59800]][k];
        if (p < low || p > high || p % STALLS[k].wallet[0]) throw Error("price " + p);
        if (a.parts.reduce((s, x) => s + x[0], 0) !== p) throw Error("parts " + p);
        for (const v of [a.ja, a.ro, p + "円", kanjiNumber(p) + "円"]) if (!trailMatches(v, a, true)) throw Error(v);
        let left = p, coins = 0;
        for (const v of STALLS[k].wallet.slice().reverse()) { coins += Math.floor(left / v); left %= v; }
        if (left || coins > 20) throw Error("can't pay " + p);
      }
      return true;
    }""")
    # The new words don't clash with the 100 older ones, by voice or by typing.
    assert js("""() => {
      const old = WORDS.slice(), all = [...old, ...MARKET_WORDS.map((_, i) => WORDS[marketWord(i)])];
      if (old.length !== 100 || WORDS.length !== 100 || all.length !== 120 || new Set(all.map(w => w.ja)).size !== 120 || new Set(all.map(w => w.en)).size !== 120) return false;
      return all.every((a, i) => all.every((b, j) => i === j || !replyMatches(a.ro, b) && !replyMatches(a.ja, b))) && all.every(w => trailMatches(w.ja, w) && trailMatches(w.ro, w) && matches(w.ja, w));
    }""")


def pay(g, wrong=0):
    """Pay the current price through the buttons, from the biggest money down."""
    js = g.evaluate
    price = js("(() => { const t = S.market.trip; return t.rounds[t.at].price; })()")
    for _ in range(wrong):
        js("(() => { $('#clear').click(); $('[data-money]').click(); $('#pay').click(); })()")
    if g.query_selector("#clear") and g.is_enabled("#clear"):
        g.click("#clear")
    for v in js("STALLS[S.market.trip.k].wallet.slice().reverse()"):
        while price >= v:
            g.click(f'[data-money="{v}"]')
            price -= v
    g.click("#pay")


def sell(g, text=None):
    g.fill("#reply", text or g.evaluate("priceAnswer(S.market.trip.rounds[S.market.trip.at].price).ro"))
    g.press("#reply", "Enter")


def learn(g, k):
    for _ in range(7 + (k == 0)):
        g.click("#n")
    assert g.evaluate("S.market.taught") == k + 1


def shop_once(g):
    for at in range(5):
        assert g.evaluate("S.market.trip.at") == at
        sell(g) if at == 2 else pay(g)
        assert g.query_selector(".bought") and g.evaluate("document.documentElement.scrollWidth <= innerWidth")
        g.click("#next")


def shopping(g):
    js, click = g.evaluate, g.click
    js(SEED, 0)
    assert g.is_disabled("#market")
    js(SEED, 1)
    click("#market")
    assert g.locator("[data-stall]:enabled").count() == 1
    click("[data-stall='0']")
    learn(g, 0)
    # The five words are due at once, like a lesson's, and the game says so in the village.
    assert js("S.xp === 25 && due().length === 5 && learned().length === 10 && S.words[-1].st === 0")
    # She says the digits and the screen keeps the words hidden until asked.
    assert js("/^\\d+円です。$/.test(said[said.length - 1])") and not g.is_visible(".written")
    # Coins go on and come off, and a restart keeps the tray.
    click('[data-money="100"]')
    click('[data-money="10"]')
    assert g.inner_text("#total") == "¥110"
    g.reload()
    click("#market")
    click("[data-stall='0']")
    assert g.inner_text("#total") == "¥110"
    click('[data-take="0"]')
    assert g.inner_text("#total") == "¥10"
    # Two misses show the words. The first one brings those numbers back for review.
    js("for (let i = 0; i < 5; i++) S.words[-1 - i] = {st: 3, due: Date.now() + 9e8}; S.market.trip.rounds[0].price = 80")
    js("shop()")
    pay_wrong = "(() => { $('#clear').disabled || $('#clear').click(); $('[data-money]').click(); $('#pay').click(); })()"
    js(pay_wrong)
    assert "たりません" in g.inner_text("#note") and "80円" in js("said[said.length - 1]") and not g.is_visible(".written")
    assert js("S.words[-3].needsRecall && S.words[-3].due < Date.now() + 11 * 60000 && S.words[-5].needsRecall && !S.words[-2].needsRecall")
    js(pay_wrong)
    assert g.is_visible(".written strong")
    click("#clear")
    click('[data-money="100"]')
    click("#pay")
    assert g.query_selector(".receipt:not(.bought)") and "¥80" in g.inner_text(".receipt"), "third miss explains the price"
    click("#next")
    pay(g)
    click("#next")
    # Mind the stall: a wrong answer gets one free retry, and the hint only shows first letters.
    ro = js("priceAnswer(S.market.trip.rounds[2].price).ro")
    click("#hint")
    assert ro not in g.inner_text("#note")
    sell(g, "wakarimasen")
    assert js("!S.market.trip.rounds[2].done")
    js("window.heard = ['???', S.market.trip.rounds[2].price + '円']")
    click("#mic")
    assert "Sold for" in g.inner_text(".receipt")
    click("#next")
    for _ in range(2):
        pay(g)
        click("#next")
    assert js("S.market.stars[0] === 2 && !S.market.trip && S.xp === 25 + 40 + 15 && S.streak === 1")
    # Straight on to the next stalls. The daily bonus and first-visit reward pay once each.
    for k in range(1, 4):
        click("#nextStall")
        learn(g, k)
        shop_once(g)
        assert js("S.market.stars")[k] == 3 and js("S.xp") == 80 + 65 * k
    assert "whole lane" in g.inner_text(".result") and not g.query_selector("#nextStall")
    click("#again")
    xp = js("S.xp")
    shop_once(g)
    assert js("S.xp") == xp and js("learned().length === 25 && document.querySelectorAll('.haul .goods').length === 5")
    js("S.market.last = 0; nightMarket()")
    click("[data-stall='0']")
    shop_once(g)
    assert js("S.xp") == xp + 15 and js("S.market.stars[0] === 3")


def reviews(g):
    js, click = g.evaluate, g.click
    js(SEED, 20)
    js("S.market = {taught: 4, stars: [3, 2, 1, 3], last: 20261220, trip: null}; for (let i = 0; i < 20; i++) S.words[-1 - i] = {st: 1, due: i ? Date.now() + 9e8 : 1}; persist(); village()")
    # A number comes back in a Hush battle and moves up its own schedule.
    click("#cta")
    assert g.inner_text("h1") == "six"
    g.fill("#t", "roku")
    g.press("#t", "Enter")
    assert js("S.words[-1].st === 2 && S.words[-1].due > Date.now()")
    js("village()")
    assert "120 of 120" in g.inner_text("#codex")
    click("#codex")
    order = js("[...app.querySelectorAll('.place b')].map(b => b.textContent)")
    assert len(order) == 120 and order[0] == "こんにちは" and order[100] == "ろく" and order[-1] == "やすい"
    # Train fights draw from every learned word, numbers included.
    assert js("""() => { const f = newDuel(0, TRAIN_NODE, {weak: []}); S.rail = {stamps: [0,0,0,0,0,0], last: 0, paint: 0, trip: {id: 0, weak: [], fight: f}};
      const seen = new Set(Array.from({length: 120}, () => drawWord(0, f))); return seen.size === 120 && [...seen].every(k => WORDS[k] && WORDS[k].ja); }""")
    # Backups keep numbers and stars, restart the trip and refuse nonsense.
    js("S.rail = undefined; enterStall(2)")
    assert js("""() => { const c = cleanSave(JSON.parse(JSON.stringify(S)));
      return c.market.stars.join() === "3,2,1,3" && c.market.taught === 4 && !c.market.trip && c.market.last === 20261220 && c.words[-1].st === 2 && Object.keys(c.words).length === 120; }""")
    assert js("""() => { const bad = m => cleanSave({...JSON.parse(JSON.stringify(S)), market: m});
      const a = bad({taught: 99, stars: ["x", 3, 3, 3], last: "<b>"}), b = bad({taught: 3, stars: [2, 0, 3, 3], last: 20260231, trip: {k: 9}}), c = bad("no"), d = bad({taught: 2, stars: null});
      return a.market.taught === 0 && Object.keys(a.words).length === 100 && b.market.taught === 2 && b.market.stars.join() === "2,0,0,0" && b.market.last === 0 && !b.market.trip && !c.market && d.market.taught === 1; }""")
    # A 2.1 save has no market at all.
    js("delete S.market; for (let i = 0; i < 20; i++) delete S.words[-1 - i]; persist()")
    g.reload()
    assert "0/4 stalls" in g.inner_text("#market") and "100 of 120" in g.inner_text("#codex")


def board_and_quiet(g):
    js, click = g.evaluate, g.click
    js(SEED, 1)
    click("#market")
    click("#openBoard")
    assert g.locator(".numberCell").count() == 33 and g.locator(".numberCell.odd").count() == 5
    for typed, want in (("3480", "さんぜんよんひゃくはちじゅうえん"), ("¥1,280", "せんにひゃくはちじゅうえん"), ("５００", "ごひゃくえん")):
        g.fill("#anyPrice", typed)
        assert js("kana($('#lookupResult b').textContent)") == want
    g.press("#anyPrice", "Enter")
    assert js("said[said.length - 1]") == "500円"
    for typed in ("", "0", "abc", "99999999"):
        g.fill("#anyPrice", typed)
        assert not g.query_selector("#lookupResult b")
    # Quiet mode: she still speaks, you type, and the microphone stays shut.
    js("S.quiet = true; initPractice(); said.length = 0; enterStall(0)")
    learn(g, 0)
    shop_once(g)
    assert js("said.length > 9 && !window.listened") and not g.locator(".mic:visible").count()
    # No Japanese voice: the words show by themselves.
    js("onNative('noVoice', {}); enterStall(0)")
    assert g.is_visible(".written strong")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for test in (numbers, shopping, reviews, board_and_quiet):
        page = browser.new_page(viewport={"width": int(os.getenv("WIDTH", 390)), "height": 800})
        page.set_default_timeout(4000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script(MOCK)
        page.goto(APP)
        test(page)
        assert not errors, errors
        page.close()
    browser.close()
    print("PASS: price readings, 4 stalls, 20 new words, paying, selling, reviews, rewards, backups and the price board")
