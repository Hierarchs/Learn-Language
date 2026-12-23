"""Time of day, greetings, tap reactions and stamps, added in 2.3."""
import datetime
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
MOCK = """
window.said = [];
window.Native = {
  load: () => localStorage.save || "", save: s => localStorage.save = s, speak: t => said.push(t), stopSpeaking() {}, cancelListening() {}, stopListening() {},
  listen: () => window.listening = true, account: () => JSON.stringify({connected: false})
};
"""
SEED = """([n, still]) => {
  S = {v: 1, intro: true, xp: 0, learned: n, words: {}, quests: {}, scenes: {}, halls: {}, streak: 0, quiet: false, still, effects: true};
  for (let k = 0; k < n * 5; k++) S.words[k] = {st: 2, due: Date.now() + 9e8};
  greeted = ""; said.length = 0; initPractice(); persist(); village();
}"""
BELL = "S.dawn = {sun: true, active: null, chapters: [0, 1, 2, 3].map(() => ({road: 0, peace: false, seen: 1}))}; greeted = ''; village()"
RESCUED = "S.trails = {}; TRAILS.forEach(t => S.trails[t.id] = {won: [0, 1, 2, 3], weak: [], fight: null})"


def at(page, hour, minute=0):
    page.clock.set_fixed_time(datetime.datetime(2026, 12, 24, hour, minute))


def sky(js):
    return js("$('.villageScene').getAttribute('aria-label').split('.')[0]")


def time_of_day(g):
    js = g.evaluate
    want = {0: "night", 4: "night", 5: "morning", 10: "morning", 11: "day", 16: "day", 17: "evening", 18: "evening", 19: "night", 23: "night"}
    hello = {"morning": "おはよう！", "day": "こんにちは！", "evening": "こんばんは！", "night": "こんばんは！"}
    for hour, name in want.items():
        at(g, hour, 59)
        js(SEED, [6, False])
        assert js("skyNow().id") == name, hour
        assert js("$('.visitor b').textContent") == hello[name], hour
        assert js("$$ => document.querySelectorAll('.star').length > 0") == (name in ("evening", "night"))
        assert not js("said.length"), "nobody speaks when the app opens"
        assert not g.query_selector("#timeOfDay"), "the sky can't be changed before the bell"
    # No sun until the Dawn Bell. The mist must not give the ending away.
    for hour, before, after in ((7, "misty morning", "sunrise"), (13, "pale daytime", "sunny"), (18, "dusk", "sunset"), (22, "night", "night")):
        at(g, hour)
        js(SEED, [6, False])
        assert before in sky(js) and "sun" not in sky(js), sky(js)
        js(BELL)
        assert after in sky(js), sky(js)
    # The button shows the three other times of day, then returns to the clock.
    at(g, 13)
    js(SEED, [6, False])
    js(BELL)
    seen = [sky(js)]
    for label in ("See morning", "See evening", "See night"):
        assert g.inner_text("#timeOfDay") == label
        g.click("#timeOfDay")
        seen.append(sky(js))
    assert len(set(seen)) == 4 and g.inner_text("#timeOfDay") == "Back to now"
    g.reload()
    assert sky(js) == seen[3], "the choice is remembered"
    assert js("cleanSave(S).sky") == "night"
    assert js("cleanSave({...S, sky: 'lunch'}).sky") is None and js("cleanSave({...S, dawn: undefined}).sky") is None
    g.click("#timeOfDay")
    assert sky(js) == seen[0]
    # The village changes by itself when the clock moves on, but only while it's on screen.
    at(g, 17)
    js("document.dispatchEvent(new Event('visibilitychange'))")
    assert "sunset" in sky(js)
    js("settings()")
    at(g, 20)
    js("document.dispatchEvent(new Event('visibilitychange'))")
    assert not g.query_selector(".villageScene, .visitor")
    # Festival night is always at night, and the ending is always at sunrise.
    at(g, 13)
    js("dawnEnding()")
    assert "sunrise" in sky(js)
    js(RESCUED + "; S.friends = {}; FRIENDS.forEach(p => S.friends[p.id] = {done: ['00', '00', '00']}); festivalNight()")
    assert "night" in sky(js)


def greetings(g):
    js = g.evaluate
    at(g, 8)
    js(SEED, [0, False])
    assert not g.query_selector(".visitor"), "you haven't met anyone yet"
    js(SEED, [6, False])
    js(RESCUED + "; greeted = ''; village()")
    # Leaving quickly means you missed it, so they come back.
    js("settings(); village()")
    assert g.query_selector(".visitor")
    g.click(".visitor")
    assert js("said") == ["おはよう！"]
    js("settings(); village()")
    assert not g.query_selector(".visitor"), "one greeting for each part of the day"
    at(g, 12)
    js("village()")
    assert g.inner_text(".visitor b") == "こんにちは！"
    # They leave by themselves and never cover a button.
    assert js("""() => { const v = $('.visitor').getBoundingClientRect(), s = $('#streak').getBoundingClientRect(); return v.top >= s.bottom || v.left >= s.right; }""")
    js(BELL)
    assert js("""() => { const v = $('.visitor').getBoundingClientRect(), b = $('#timeOfDay').getBoundingClientRect(); return v.right <= b.left; }"""), "covers the sky button"
    g.wait_for_function("!$('.visitor')", timeout=11000)
    # Everyone gets a turn, and the portraits fit.
    names = set()
    for day in range(1, 9):
        g.clock.set_fixed_time(datetime.datetime(2026, 12, day, 12))
        js("greeted = ''; village()")
        names.add(js("$('.visitor').getAttribute('aria-label').split(' ')[0]"))
        assert js("(b => b.width <= 70 && b.height <= 70)($('.visitorArt svg').getBoundingClientRect())")
    assert names == {"Hana", "Ren", "Yuki", "Sora"}
    # Friends say hello out loud when you call, not every time a story sends you back.
    at(g, 20)
    js("said.length = 0; friends()")
    g.click('[data-person="1"]')
    assert js("said") == ["こんばんは！"] and g.inner_text(".yelp b") == "こんばんは！"
    g.click("#visit")
    js("said.length = 0; goBack()")
    assert g.query_selector("#visit") and not js("said.length") and not g.query_selector(".yelp")


def reactions(g):
    js = g.evaluate
    at(g, 20)
    js(SEED, [20, False])
    js(RESCUED)
    for i in range(4):
        js(f"for (const k in taps) delete taps[k]; said.length = 0; friendProfile({i})")
        said = []
        for n in range(3):
            g.click(".actor")
            said.append(g.inner_text(".yelp b"))
            assert js("$('.actor svg').classList.contains('moving') && app.querySelectorAll('.yelp').length === 1")
            assert js("(y => y.right <= innerWidth && y.left > 0)($('.yelp').getBoundingClientRect())")
        assert said[0] == said[2] != said[1], said
        assert len(js("said")) == 3 and js("$('.friendEyes path').getAttribute('d').startsWith('M25 30')"), "smiling"
    g.wait_for_function("!$('.yelp') && $('.friendEyes path').getAttribute('d').startsWith('M26 27')")
    first = {}
    for k in range(4):
        js(f"for (const k in taps) delete taps[k]; said.length = 0; S.market = {{taught: 4, stars: [1, 1, 1, 1], last: 0, trip: null}}; for (let i = 0; i < 20; i++) S.words[-1 - i] = {{st: 1, due: Date.now() + 9e8}}; enterStall({k})")
        before = js("JSON.stringify(S)")
        g.click(".poke")
        first[k] = js("said[said.length - 1]")
        assert js("$('.keeper').classList.contains('moving')")
        g.click(".poke")
        assert js("said[said.length - 1]") != first[k]
        assert js("JSON.stringify(S)") == before, "a tap never costs or earns anything"
        js("nightMarket()")
    assert first == {0: "にゃー", 1: "ケロケロ", 2: "ガオー！", 3: "ホーホー"}
    # Romaji and kana agree, so nobody learns a wrong reading.
    assert js("""Object.values(REACTIONS).flat().filter(([ja, ro]) => !ja || !ro || /[ァ-ヺ]/.test(ro) || /undefined/.test(ja + ro)).length""") == 0
    # Tapping while the mic is open stays quiet.
    js("said.length = 0; ear = {}; friendProfile(0); ear = {}; $('.actor').click(); ear = null")
    assert not js("said.length")


def finish_lesson(g, n, wrong=False, bonus=True):
    js = g.evaluate
    js(f"lesson({n})")
    for _ in range(6):
        g.click("#n")
    while g.query_selector(".opt"):
        word = js("said[said.length - 1]")
        right = js("ja => WORDS.find(w => w.ja === ja).en", word)
        js("([en, wrong]) => [...app.querySelectorAll('.opt')].find(b => (b.textContent === en) !== wrong).click()", [right, wrong])
        wrong = False
        g.wait_for_function("!$('.opt:disabled')")
    if bonus:
        js("$('#copyText').value = said[said.length - 1]; $('#copy').requestSubmit()")
    g.click("#n")


def stamps(g):
    js = g.evaluate
    at(g, 12)
    js(SEED, [3, False])
    for wrong, bonus, want in ((False, True, "たいへんよくできました"), (True, True, "よくできました"), (False, False, "よくできました")):
        js("said.length = 0")
        finish_lesson(g, 1, wrong, bonus)
        assert js("$('.hanko').dataset.say") == want == js("[...app.querySelectorAll('.hanko text')].map(t => t.textContent).join('')")
        assert js("document.documentElement.scrollWidth <= innerWidth") and g.is_visible("#v"), "buttons never wait for the stamp"
        g.wait_for_function("w => said[said.length - 1] === w", arg=want)
    # Leaving before it lands is harmless.
    finish_lesson(g, 1)
    js("said.length = 0; village()")
    g.wait_for_timeout(1500)
    assert not js("said.length")
    marks = {0: "たいへんよくできました", 2: "よくできました", 4: "がんばりました"}
    for missed, want in marks.items():
        js("""m => { S.market = {taught: 4, stars: [3, 3, 3, 3], last: 0, trip: null}; for (let i = 0; i < 20; i++) S.words[-1 - i] = {st: 1, due: Date.now() + 9e8};
          const t = S.market.trip = newTrip(3); t.at = 5; t.rounds.forEach((r, i) => { r.done = true; if (i < m) r.miss = 1; }); shop(); }""", missed)
        assert js("$('.hanko').dataset.say") == want
        assert js("""() => { const falling = document.getAnimations().filter(a => a.animationName === 'stampDown'); falling.forEach(a => { a.pause(); a.currentTime = 801; });
          const fits = document.documentElement.scrollWidth <= innerWidth; falling.forEach(a => a.finish()); return falling.length === 1 && fits; }"""), "the falling stamp pushes the page sideways"
        assert js("""[...app.querySelectorAll('.stamped, .hanko, .hanko span, .haul')].every(e => { const r = e.getBoundingClientRect(), c = $('.stamped').getBoundingClientRect(); return r.right <= c.right + 1 && r.left >= c.left - 1; })"""), "spills off the card"
    # Reduce motion keeps the stamp and drops the movement.
    js(SEED, [3, True])
    finish_lesson(g, 1)
    assert js("getComputedStyle($('.hanko svg')).animationName === 'none' && getComputedStyle($('.hanko svg')).opacity === '1'")


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        for run in (time_of_day, greetings, reactions, stamps):
            context = browser.new_context(viewport={"width": int(os.getenv("WIDTH", "390")), "height": 800})
            page = context.new_page()
            page.set_default_timeout(6000)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.add_init_script(MOCK)
            page.goto(APP)
            run(page)
            assert not errors, (run.__name__, errors)
            context.close()
        browser.close()
    print("PASS: time of day, the Dawn Bell sun, greetings, tap reactions, stamps, backups and reduce motion")


if __name__ == "__main__":
    main()
