"""Run with python test/trails.py after installing Playwright and Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

MOCK = """
window.Native = {
  load: () => localStorage.save || "",
  save: s => localStorage.save = s,
  speak: s => window.said = s,
  listen: () => { window.listened = true; onNative("heard", {results:window.heard || ["???"]}); },
  cancelListening() {},
  account: () => JSON.stringify({connected: !!window.connected}),
  chat(id, model, instructions) {
    window.rules = instructions;
    onNative("chat", {id, text:JSON.stringify({ja:"こんにちは。"})});
  }
}
"""

MOCK += Path(__file__).with_name("checkpoint.js").read_text()

def play(g):
    g.set_default_timeout(2500)
    g.goto((Path(__file__).resolve().parents[1] / "assets/index.html").as_uri())
    js = g.evaluate
    click = lambda s: g.locator(s).click()
    def node(n):
        click(f'[data-node="{n}"]')
        js("passWords()")
    region = lambda i: click(f'[data-region="{i}"]')
    errors = []
    g.on("pageerror", lambda e: errors.append(str(e)))

    def fits(name):
        assert js("document.documentElement.scrollWidth <= innerWidth"), name
        if os.getenv("SHOTS"):
            g.screenshot(path=f"{os.environ['SHOTS']}/{name}.png", animations="disabled")

    def seed(n):
        js("""n => {
          S.intro = true; S.model = "mock"; S.learned = n;
          for(let k=0;k<n*5;k++) S.words[k]={st:1,due:1};
          persist();
        }""", n)
        g.reload()

    def answer(value):
        g.fill("#reply", value)
        g.press("#reply", "Enter")

    def solve(i):
        for _ in range(24):
            if g.query_selector("#map"):
                return
            if g.query_selector("#continue"):
                click("#continue")
            f = js(f"trailState({i}).fight")
            if not f.get("deck"):
                if not f["action"]:
                    key = "guard" if f["node"] == 2 else "strike"
                    if not g.is_disabled(".ultimate"):
                        key = "ultimate"
                    elif not g.is_disabled(".counter"):
                        key = "counter"
                    elif (g.is_disabled(".move.strike") or js(f"intent({i},trailState({i}).fight).damage")) and not g.is_disabled(".move.guard"):
                        key = "guard"
                    click(f".move.{key}")
                card = js(f"trailState({i}).fight.action")
                if "options" in card:
                    assert js("said") == js(f"WORDS[{card['word']}].ja")
                    assert len(set(card["options"])) == 4
                    click(f'[data-choice="{card["word"]}"]')
                else:
                    answer(js(f"duelAnswer({i},trailState({i}).fight.action).ro"))
                continue
            card = f["deck"][0]
            turn = card["turn"]
            expected = ("renLine(" + str(turn) + ",trailState(0).fight.ending)" if i == 0 else
                        f"trailLine(TRAILS[{i}], trailState({i}).fight.deck[0])")
            assert js("said") == js(expected + ".line")
            if turn == 2:
                fits(f"boss-{i}")
            answer([
                ["こんにちは", "はい", "arigato"],
                ["いくらですか", "お茶をお願いします", "iie"],
                ["eki wa doko desu ka", "もういちどおねがいします", "右" if card["mirror"] else "左"]
            ][i][turn])
        raise AssertionError("Encounter did not end")

    assert js("!trailMatches('見ず', WORDS[10]) && trailMatches('見ず', WORDS[10], true)")
    assert js("!trailMatches('ie', WORDS[3]) && trailMatches('iie', WORDS[3])")
    for mirror in ["true", "false"]:
        assert js(f"""() => {{
          const [a,b] = [1,2].map(turn => trailLine(TRAILS[2], {{turn,mirror:{mirror}}}));
          return [a,b].every(x => x.line.endsWith(b.ja+'です。'));
        }}""")
    seed(0)
    assert g.is_disabled("#adventure")
    seed(1)
    click("#adventure")
    assert g.is_disabled("[data-region='1']")
    fits("regions")
    region(0)
    assert g.is_disabled("[data-node='3']")
    node(0)
    fits("combat")
    click(".move.strike")
    click("#mic")
    assert g.input_value("#reply") == "???"
    answer("wrong")
    assert js("trailState(0).fight.hearts") == 3
    # First encounter, deliberately lose and retry.
    for j in range(3):
        if j:
            click(".move.strike")
        click("#skip")
    assert js("S.xp") == 0
    click("#retry")
    click(".move.strike")
    js("window.heard=['???', WORDS[trailState(0).fight.action.word].ja]")
    click("#mic")
    assert js("trailState(0).fight.hp") == 4
    saved = js("trailState(0).fight")
    g.reload()
    click("#adventure")
    region(0)
    node(0)
    assert js("trailState(0).fight") == saved
    solve(0)
    click("#map")
    fits("fork")
    assert js("S.xp") == 20
    seed(6)
    assert not js("trailOpen(1)")
    before = js("S.words")
    click("#adventure")
    for i in range(3):
        region(i)
        for n in [[1, 2], [0, 2], [0, 1]][i]:
            node(n)
            solve(i)
            click("#map")
        node(3)
        assert js(f"trailState({i}).fight.hp") == [12, 14, 14][i]
        if i != 2:
            click(".move.strike")
            click("#skip")
            assert js(f"trailState({i}).fight.hearts") == 3
            assert not js(f"trailState({i}).fight.shield")
        solve(i)
        fits(f"victory-{i}")
        xp = js("S.xp")
        click("#map")
        click("#practice")
        node(3)
        solve(i)
        assert js("S.xp") == xp
        js("window.connected = true")
        click("#return")
        assert js(f"rules.includes(TRAILS[{i}].chat)")
        assert g.is_visible(".her")
        g.reload()
        click("#adventure")
    assert js("S.words") == before
    assert js("S.xp") == 320
    assert js("TRAILS.every(t=>t.turns.every(a=>[a.ja,a.ro,...a.alt].every(v=>trailMatches(v,a))))")
    fits("complete")
    assert not errors, errors
    print("PASS: all three regions, forks, dialogue, recovery, saves, XP and Hana")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width": int(os.getenv("WIDTH", 390)), "height": 800})
    page.add_init_script(MOCK)
    play(page)
    for script in ("conversations.js", "phrases.js", "story-words.js", "combat.js", "friends.js", "equipment.js", "express.js", "dawn.js"):
        checks = browser.new_page(viewport={"width": int(os.getenv("WIDTH", 390)), "height": 800})
        checks.add_init_script(MOCK)
        checks.goto((Path(__file__).resolve().parents[1] / "assets/index.html").as_uri())
        print(checks.evaluate(Path(__file__).with_name(script).read_text()))
        checks.close()
    browser.close()
