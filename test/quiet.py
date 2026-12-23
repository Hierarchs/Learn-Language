"""Play without speaking but with sound, then check local calendar boundaries and motion controls."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
MOCK = """
// Quiet play must never open the microphone, and must keep every sound.
const startClip = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function(...args) {
    localStorage.sound = "yes";
    return startClip.apply(this, args);
};
window.Native = {
 load: () => localStorage.save || "",
 save: s => localStorage.save = s,
 speak: () => localStorage.sound = "yes",
 listen: () => localStorage.mic = "yes",
 stopSpeaking: () => window.stopped = true,
 cancelListening: () => window.cancelled = true,
 account: () => JSON.stringify({connected:true}),
 models: () => onNative("models",{list:[{slug:"mock"}]}),
 chat: (id,m,r,input) => onNative("chat", {id,text:JSON.stringify({
   ja:"こんにちは。",romaji:"Konnichiwa.",en:"Hello.",quest_done:JSON.parse(input).length>1,
   suggest:{ja:"ありがとう",romaji:"arigatou",en:"thank you"}
 })})
};
"""


def quiet_play(g):
    js = g.evaluate
    click = g.click

    def check(name):
        assert js("!localStorage.mic"), name
        assert js("document.documentElement.scrollWidth<=innerWidth"), name
        assert not g.locator(".mic:visible").count(), name
        if os.getenv("SHOTS"):
            g.screenshot(path=f"{os.environ['SHOTS']}/{name}.png", animations="disabled")

    def enter(selector, value):
        g.fill(selector, value)
        g.press(selector, "Enter")

    click("[data-quiet]")
    g.reload()
    assert js("S.quiet")
    check("intro")
    click("#go")
    assert js("localStorage.sound === 'yes'"), "effects play in quiet mode"
    js("delete localStorage.sound")
    click("#n")
    assert js("localStorage.sound === 'yes'") and g.is_visible(".link[data-say]"), "she speaks in quiet mode"
    check("word")
    enter("#copyText", "wrong")
    assert not g.query_selector("#copyResult.correct")
    enter("#copyText", "konnichiwa")
    assert g.is_visible("#copyResult.correct")
    for _ in range(5):
        click("#n")
    check("quiz")
    for _ in range(5):
        k = js("WORDS.findIndex(w=>w.ja===$('.written strong').textContent)")
        click(f'[data-k="{k}"]')
        g.wait_for_function("!document.querySelector('.opt:disabled')")
    check("tiles")
    click('#tiles button:text-is("ありがとう")')
    assert g.inner_text("#built span") == "ありがとう"
    click('#tiles button:text-is("すみません")')
    assert g.inner_text("#n").endswith("+15 XP")
    click("#tryForm")
    click('#tiles button:text-is("すみません")')
    click('#tiles button:text-is("ありがとう")')
    assert g.inner_text("#n").endswith("+15 XP")
    click("#n")
    assert js("S.xp===40 && S.streak===1 && S.best===1")
    click("#f")
    check("hush")
    for _ in range(5):
        value = js("WORDS.find(w=>w.en===$('h1').textContent).ro")
        enter("#t", value)
        assert g.query_selector(".impact")
        click("#n")
    click("#v")
    assert js("lit(0) && S.streak===1")
    check("home")
    click("#streak")
    check("history")
    assert g.locator(".litDay").count() == 1
    click(".back")
    click("#set")
    check("settings")
    click("#motion")
    g.reload()
    assert js("S.still && !document.getAnimations().length")
    click("#set")
    click("#motion")
    click(".back")
    assert js("document.getAnimations().length > 0")
    g.emulate_media(reduced_motion="reduce")
    assert js("!document.getAnimations().length")
    g.emulate_media(reduced_motion="no-preference")
    click("#codex")
    click(".dictionary button:first-of-type")
    assert g.is_visible(".wordTip")
    click(".back")
    click("#ruins")
    click("#h0")
    click(".grid button:first-child")
    click("#cover")
    assert js("getComputedStyle($('.grid button:nth-child(2) small')).color") == "rgba(0, 0, 0, 0)"
    click(".grid button:nth-child(2)")
    assert js("getComputedStyle($('.grid button:nth-child(2) small')).color") != "rgba(0, 0, 0, 0)"
    click("#cover")
    click("#n")
    click(".opt:first-child")
    g.wait_for_function("!document.querySelector('.opt:disabled')")
    assert g.is_visible(".cloth[data-say]")
    check("kana")
    g.reload()

    # Force an advanced Hush comprehension turn, independent of random selection.
    js("""() => {
        for (const w of Object.values(S.words)) w.st=3;
        const prev=Math.random; Math.random=()=>0; battle(); Math.random=prev;
    }""")
    assert g.is_visible(".play") and not g.is_visible(".written")
    click("[data-written]")
    assert g.is_visible(".written strong")
    check("review")
    click(".back")
    js("S.model='mock'")
    click("#hana")
    click("#qgreet")
    click("#help")
    enter("#t", "こんにちは、ありがとう")
    assert js("S.quests.greet===1")
    check("chat")
    g.reload()
    # Reach a reading encounter and the mirrored final boss.
    js("""() => {
        S.learned=6;
        for(let k=0;k<30;k++) S.words[k]={st:1,due:0};
        trailState(0).won=[0,1,3]; trailState(1).won=[0,2,3];
        S.storyWords={91:{st:1,due:0}}; // Already recalled "once more".
        trailState(2).won=[0,1];
        persist();
    }""")
    click("#adventure")
    click("[data-region='2']")
    click("[data-node='2']")
    for j in range(4):
        click(".move.guard")
        assert g.is_visible(".play") and not g.is_visible(".written")
        if j == 0:
            check("guard")
        k = js("trailState(2).fight.action.word")
        click(f"[data-choice='{k}']")
    click("#map")
    click("[data-node='3']")
    for key in ("counter", "strike", "strike", "ultimate"):
        click(".move." + key)
        for _ in range(2 if key == "ultimate" else 1):
            enter("#reply", js("duelAnswer(2,trailState(2).fight.action).ro"))
    for j in range(3):
        if j:
            click("#continue")
        line = g.text_content(".written strong")
        assert line == js("trailLine(TRAILS[2],trailState(2).fight.deck[0]).line")
        check(f"boss{j}")
        enter("#reply", ["eki wa doko desu ka", "もう一度お願いします。",
                         "みぎ" if line.endswith("みぎです。") else "ひだり"][j])
    assert g.is_visible("#map")
    check("reward")
    click("#map")
    click("#practice")
    click("[data-node='2']")
    click(".move.guard")
    g.reload()
    click("#adventure")
    click("[data-region='2']")
    click("[data-node='2']")
    assert g.is_visible(".play")
    js("S.day=dayKey(dayBack(new Date(),1)); S.streak=1; S.recent=[S.day]")
    xp = js("S.xp")
    for j in range(4):
        if j:
            click(".move.guard")
        k = js("trailState(2).fight.action.word")
        click(f"[data-choice='{k}']")
    assert js("S.xp") == xp and js("S.streak") == 2
    check("replay")

    # All lessons can earn the same phrase bonus with romaji and with taps.
    js("""() => {
      const schedule = window.setTimeout;
      window.setTimeout = f => f();
      S.learned=LESSONS.length;
      for (let k=0;k<S.learned*5;k++) S.words[k]={st:1,due:0};
      for (let i=0; i<LESSONS.length; i++) {
        lesson(i);
        for(let j=0;j<6;j++) $("#n").click();
        while ($(".opt")) {
          const ja = $(".written strong").textContent;
          const k = LESSONS[i].w.findIndex(w=>w[0]===ja);
          $('[data-k="'+k+'"]').click();
        }
        const [ja,ro] = LESSONS[i].p;
        $("#copyText").value=ro;
        $("#copy button.link").click();
        if (!$("#copyResult.correct")) throw Error("romaji: "+ro);
        $("#tryForm").click();
        for (const part of ja.replace(/[、。]/g,"").trim().split(/ +/)) {
          [...app.querySelectorAll("#tiles button")].find(b=>b.textContent===part).click();
        }
        if ($("#tiles button:enabled")) throw Error("tiles: "+ja);
      }
      window.setTimeout = schedule;
    }""")
    check("finalPhrase")
    # Switch while recording and keep the current screen and its bonus.
    click("[data-quiet]")
    click("#mic")
    click("[data-quiet]")
    assert js("window.cancelled && !window.stopped && !ear && S.quiet")
    assert g.inner_text("#n").endswith("+15 XP")
    print("PASS: quiet lessons with sound, tiles, chat, battles, replays, glyphs, settings and motion")


def calendar(g):
    js = g.evaluate
    # Upgrade an older save, then cross a calendar year and skip a day.
    g.clock.install(time="2026-12-31T23:59:55+09:00")
    js("""localStorage.save=JSON.stringify({intro:true,day:"2026-12-30",streak:4,xp:80})""")
    g.reload()
    assert "4-day streak" in g.inner_text("#streak")
    js("gain(0)")
    assert js("S.streak===4 && S.best===4")
    js("gain(2); gain(4)")
    assert js("S.streak===5 && S.best===5 && S.recent.length===5")
    g.clock.fast_forward(6000)
    assert "Practice today" in g.inner_text("#streak")
    js("gain(1)")
    assert js("S.day==='2027-1-1' && S.streak===6")
    g.clock.fast_forward(2 * 86400000)
    assert "0-day streak" in g.inner_text("#streak")
    js("gain(2)")
    g.reload()
    assert js("S.streak===1 && S.best===6 && S.day==='2027-1-3'")
    g.click("#streak")
    assert g.locator(".litDay").count() == 6
    print("PASS: old save, same day, midnight, year rollover, missed day and best streak")


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for test in (quiet_play, calendar):
        page = b.new_page(timezone_id="Asia/Tokyo",
                          viewport={"width": int(os.getenv("WIDTH", 390)), "height": 800})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(4000)
        page.add_init_script(MOCK)
        page.goto(APP)
        test(page)
        assert not errors, errors
        page.close()
    b.close()
