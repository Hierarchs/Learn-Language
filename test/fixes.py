"""Boss answers, boss hints, backups and finishing a sign-in by hand."""
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
MOCK = """
window.Native = {
  load: () => localStorage.save || "", save: s => localStorage.save = s,
  speak() {}, stopSpeaking() {}, listen() {}, cancelListening() {}, appVersion: () => "1.4",
  account: () => JSON.stringify({connected: !!window.connected}),
  models: () => onNative("models", {list: [{slug: "mock", name: "Mock"}]}),
  signIn: () => window.started = true, cancelSignIn() {},
  finishSignIn(a) { window.pasted = a; return a.includes("state=good"); },
  exportSave(name) { window.exported = name; window.file = localStorage.save; onNative("exported", {ok: true}); },
  importSave() { window.asked = true; }
};
"""

# What a speaker might really say to each line, and what must still be wrong.
RIGHT = {
    (0, 0): ["こんにちは", "どうも、こんにちは", "konnichiha", "こんにちは、はじめまして"],
    (0, 1): ["はい", "はい、だいじょうぶです。", "はい、元気です", "うん、大丈夫", "ええ、大丈夫です", "hai, daijyoubu desu", "はい、ありがとうございます"],
    (0, 2): ["ありがとう", "どうもありがとうございます", "どうも", "すみません", "すみません、ありがとうございます", "arigatō"],
    (1, 0): ["これ、いくらですか", "おいくらですか", "お茶はおいくらですか", "これはおいくらですか", "いくら？", "すみません、これはいくらですか",
             "kore oikura desu ka", "このお茶はいくらですか", "これは何円ですか", "いくらになりますか"],
    (1, 1): ["お茶を一つください", "おちゃをひとつください", "お茶1つください", "お茶をお願いします", "お茶をいただけますか", "じゃあ、お茶をください",
             "ocha wo hitotsu kudasai", "お茶にします", "お茶がほしいです", "すみません、お茶お願いします"],
    (1, 2): ["いいえ、大丈夫です", "いいえ、だいじょうぶです", "いえ、大丈夫です", "iie, daijoubu desu", "けっこうです", "いいえ、ありがとうございます",
             "ないです", "以上です", "はい、以上です", "それだけです", "いえ、結構です", "いいえ"],
    (2, 0): ["駅はどこですか", "駅はどこにありますか", "えきはどちらですか", "sumimasen, eki wa doko desu ka", "あの、駅はどこですか", "駅はどこ？"],
    (2, 1): ["すみません、もう一度お願いします", "もう一度言ってください", "もういちどいってください", "sumimasen, mou ichido onegaishimasu", "もう一度",
             "ゆっくりお願いします", "もう一回言ってください", "すみません、わかりません。もう一度お願いします", "もう一度いいですか", "もっとゆっくり話してください"],
    (2, 2): ["ひだり", "ひだりです", "左です", "hidari desu", "最後は左ですね", "左"],
}
WRONG = {
    (0, 0): ["さようなら", "はい", "ありがとう"],
    (0, 1): ["いいえ", "だめです", "大丈夫ですか", "ありがとう", "いいえ、大丈夫です"],
    (0, 2): ["ください", "いいえ", "こんにちは", "はい"],
    (1, 0): ["これをください", "どこですか", "これは何ですか", "イクラください"],
    (1, 1): ["これをください", "水をください", "お茶はいくらですか", "お茶", "ください"],
    (1, 2): ["はい", "ください", "はい、お茶をください", "いくらですか"],
    (2, 0): ["店はどこですか", "駅はいくらですか", "駅です", "どこですか", "駅は近いですか"],
    (2, 1): ["わかりました", "ありがとう", "駅はどこですか", "もう", "すみません"],
    (2, 2): ["みぎ", "右です", "まっすぐ", "左じゃない", "左と右"],
}


def test_answers(js):
    bad = []
    for table, want in ((RIGHT, True), (WRONG, False)):
        for (i, turn), values in table.items():
            for v in values:
                for spoken in (True, False):
                    if js("([i,t,v,s]) => trailMatches(v, TRAILS[i].turns[t], s)", [i, turn, v, spoken]) != want:
                        bad.append((i, turn, v, "accept" if want else "reject"))
    assert not bad, bad
    # The mirrored directions swap which side is right.
    flip = "v => trailMatches(v, trailLine(TRAILS[2], {turn: 2, mirror: true}))"
    assert js(flip, "右です") and js(flip, "migi desu") and not js(flip, "左です")


def seed(page, extra=""):
    page.evaluate("""() => {
      S.intro = true; S.learned = 6; S.xp = 300; S.halls = {0: 1}; S.quests = {greet: 1};
      for (let k = 0; k < 30; k++) S.words[k] = {st: 2, due: Date.now() + 9e8};
      trailState(0).won = [0, 1, 2]; persist(); %s
    }""" % extra)
    page.reload()


def test_hints(page):
    js, click = page.evaluate, page.click
    seed(page)
    click("#adventure")
    click("[data-region='0']")
    click("[data-node='3']")
    # Focus on the rescue, including prompt persistence after an upgrade.
    js("trailState(0).fight.hp = 1")
    click(".move.counter")
    page.fill("#reply", "konnichiwa")
    page.press("#reply", "Enter")
    assert js("trailState(0).fight.rescue")
    for turn in range(3):
        a = js("(t) => { const {ja, ro} = TRAILS[0].turns[t]; return {ja, ro}; }", turn)
        if turn < 2:
            click("#hint")
            click("#hint")
            note = page.inner_text("#note")
            assert a["ja"].strip("。") not in note and a["ro"] not in note, note
            assert f"{60 - 10 * (turn + 1)} XP" in note, note
            if turn == 0:
                shot(page, "hint")
                page.reload()  # the hint must stay counted after leaving
                click("#adventure")
                click("[data-region='0']")
                click("[data-node='3']")
        page.fill("#reply", a["ro"])
        page.press("#reply", "Enter")
        if turn < 2:
            click("#continue")
    assert js("S.xp") == 340, js("S.xp")
    # A replay pays nothing, so its hints cost nothing.
    click("#map")
    click("#practice")
    click("[data-node='3']")
    js("trailState(0).fight.hp = 1")
    click(".move.counter")
    page.fill("#reply", "konnichiwa")
    page.press("#reply", "Enter")
    click("#hint")
    assert "XP" not in page.inner_text("#note")


def shot(page, name):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
    if os.getenv("SHOTS"):
        page.screenshot(path=f"{os.environ['SHOTS']}/{name}.png", animations="disabled", full_page=True)


def test_backup(page):
    js, click = page.evaluate, page.click
    seed(page, 'S.trails.cedar.weak=[3]; S.day="2026-12-20"; S.streak=4; S.recent=["2026-12-20"]; persist();')
    click("#set")
    shot(page, "settings14")
    click("#exportSave")
    assert js("/^kotonoha-backup-\\d{4}-\\d\\d-\\d\\d\\.json$/.test(exported)")
    file = js("file")
    saved = json.loads(file)
    # New phone: restore straight from the opening screen.
    js("localStorage.clear()")
    page.reload()
    shot(page, "intro14")
    click("#restore")
    assert js("asked")
    js("t => onNative('imported', {ok: true, text: t})", file)
    shot(page, "restore")
    click("#keep")
    assert page.is_visible("#go") and js("S.xp") == 0
    js("t => onNative('imported', {ok: true, text: t})", file)
    click("#replace")
    page.reload()
    now = js("S")
    for key in ("xp", "learned", "words", "halls", "quests", "day", "streak", "recent"):
        assert now[key] == saved[key], (key, now[key], saved[key])
    assert now["trails"]["cedar"]["won"] == [0, 1, 2] and now["trails"]["cedar"]["weak"] == [3]
    # Files that aren't backups change nothing.
    before = js("localStorage.save")
    for text in ("", "hello", "[]", "null", "{}", '{"v":2,"words":{}}', file[:-9]):
        js("t => onNative('imported', {ok: true, text: t})", text)
        assert not page.query_selector("#replace") and js("localStorage.save") == before, text
    # A tampered file can't smuggle anything in.
    evil = dict(saved, xp="<img src=x onerror='window.hacked=1'>", day="<b>", learned=10**9, model="<i>",
                recent=["<img src=x onerror='window.hacked=1'>"], pace=["<b>", 1], extra="x",
                words={"0": {"st": 99, "due": "soon"}, "__proto__": {"st": 1}},
                trails={"cedar": {"won": [3, "x", 77], "weak": [-1, 9999], "fight": {"deck": ["<b>"]}}})
    js("t => onNative('imported', {ok: true, text: t})", json.dumps(evil))
    click("#replace")
    page.wait_for_timeout(100)
    now = js("S")
    assert not js("window.hacked") and now["xp"] == 0 and now["day"] == "" and now["learned"] == 0
    assert now["trails"]["cedar"] == {"won": [3], "weak": [], "fight": None} and "extra" not in now


def test_paste(page):
    js, click = page.evaluate, page.click
    seed(page)
    click("#set")
    assert not page.is_visible("#paste")
    click("#c")
    assert js("started") and page.is_visible("#paste")
    shot(page, "paste")
    page.fill("#address", "http://127.0.0.1:5000/auth/callback?code=x&state=old")
    page.press("#address", "Enter")
    assert "doesn't match" in page.inner_text("#pasteNote") and page.input_value("#address") == ""
    # Leaving Settings and coming back keeps the box while the sign-in is open.
    js("goBack()")
    click("#set")
    page.fill("#address", "http://127.0.0.1:5000/auth/callback?code=x&state=good")
    page.press("#address", "Enter")
    assert "Finishing" in page.inner_text("#pasteNote")
    js("window.connected = true; onNative('signedIn', {ok: true})")
    assert not page.query_selector("#paste") and page.input_value("#m") == "mock"


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for test in (lambda g: test_answers(g.evaluate), test_hints, test_backup, test_paste):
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
    print("PASS: natural boss answers, partial hints, backup and restore, pasted sign-in")
