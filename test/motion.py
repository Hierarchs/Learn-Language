"""Scrolling text, animations, listening questions and the bugs fixed in 2.1."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
MOCK = """
window.said = []; window.chats = 0; window.modelCalls = 0; window.list = [{slug: "m", name: "M"}];
window.Native = {
  load: () => localStorage.save || "", save: s => localStorage.save = s, speak: t => said.push(t),
  stopSpeaking: () => window.silenced = true, cancelListening() {}, stopListening() {}, installVoice: () => window.installing = true,
  listen: () => setTimeout(() => onNative("heardError", {message: window.micError || "I couldn't hear any words. Tap and try again."}), 10),
  account: () => JSON.stringify({connected: true}),
  models: () => { modelCalls++; setTimeout(() => onNative("models", {list}), 5); },
  chat: (id) => { chats++; setTimeout(() => onNative("chat", window.busyChat ? {id, message: "Busy", connected: true} : {id, text: window.reply}), 5); }
};
window.reply = JSON.stringify({ja: "こんにちは。 おげんきですか。", romaji: "konnichiwa. ogenki desu ka.", en: "Hello."});
"""
SEED = """() => {
  S.intro = true; S.learned = 6; S.model = "m";
  for (let k = 0; k < 30; k++) S.words[k] = {st: 2, due: Date.now() + 9e8};
  // This suite times the narrator after the vocabulary check.
  S.storyWords={};
  for (const id of [...FORK_WORDS[0], ...GUARDIAN_WORDS[0], ...WITNESS_WORDS[0]])
    if (!S.words[id]) S.storyWords[id]={st:1,due:Date.now()+9e8};
  persist(); village();
}"""


def scrolling_text(g):
    js, click = g.evaluate, g.click
    # The opening story rolls up. A tap finishes it, and Wake up never waits.
    assert g.query_selector(".crawl:not(.done)") and g.is_visible("#go")
    g.click(".crawl", force=True)
    assert g.query_selector(".crawl.done")
    click("#go")
    full = js("LESSONS[0].story")
    assert g.text_content(".tale p") == full, "the full line is always there for screen readers"
    size = js("$('.tale').offsetHeight")
    g.wait_for_function("$('.unsaid') && $('.unsaid').textContent.length < LESSONS[0].story.length")
    click(".tale")
    assert not g.query_selector(".unsaid") and g.query_selector(".tale.told"), "first tap finishes the text"
    assert js("$('.tale').offsetHeight") == size and g.text_content(".tale p") == full
    click(".tale")
    assert g.query_selector(".glyph .ink"), "second tap goes on"
    assert js("$('.glyph').textContent === WORDS[0].ja")
    js(SEED)
    # Text that finishes by itself.
    js("scene(0)")
    g.wait_for_function("!$('.unsaid')")
    assert js("$('#line').textContent === SCENES[0].line && !$('#line span') && !$('#line').hasAttribute('aria-busy')")
    # Leaving mid-sentence is harmless.
    js("lesson(1)")
    assert g.query_selector(".unsaid")
    js("goBack()")
    g.wait_for_timeout(80)
    assert js("silenced && typing.length === 0")
    # Hana's lines type out too.
    js("chat(null)")
    g.wait_for_selector(".her .unsaid", state="attached")
    g.wait_for_function("!$('.her .unsaid')", timeout=6000)
    # Reduce motion shows everything at once.
    js("S.still = true; initPractice(); lesson(2)")
    assert not g.query_selector(".unsaid") and g.query_selector(".tale.told")
    js("intro()")
    assert g.query_selector(".crawl.done")


def animation(g):
    js = g.evaluate
    js(SEED)
    # The last word relights one house, shows the XP and drops a few leaves.
    js("""() => {
      for (let k = 0; k < 5; k++) S.words[k] = {st: 0, due: 1, restored: k > 0};
      for (let k = 1; k < 5; k++) S.words[k].due = Date.now() + 9e8;
      battle(); $("#t").value = WORDS[0].ro; $("#f button").click();
    }""")
    assert js("$('.thrown').textContent === WORDS[0].ja && $('.tally') && $('.shrink')")
    js("$('#n').click()")
    assert g.locator(".ignite").count() == 1 and g.locator("#leaves").count() == 1
    g.wait_for_function("$('[data-count]').textContent === $('[data-count]').dataset.count")
    # A new enemy arrives, your word flies at it, and a beaten one fades away.
    js("trailFight(0, 0)")
    assert g.query_selector(".battlefield .appear")
    js("""() => {
      const f = trailState(0).fight; f.hp = 3;
      $(".move.strike").click(); window.word = WORDS[f.action.word].ja;
      $("#reply").value = WORDS[f.action.word].ro; $("#strike button.link").click();
    }""")
    assert js("$('.thrown').textContent === word && said[said.length - 1] === word && !said.includes(undefined)"), "she says the word"
    assert g.query_selector(".battlefield .hit") and not js("$('.tally').textContent")
    js("""() => {
      const f = trailState(0).fight; f.combo = 0;
      $(".move.strike").click(); $("#reply").value = WORDS[f.action.word].ro; $("#strike button.link").click();
    }""")
    assert g.query_selector(".fallen") and js("S.trails.cedar.won.includes(0) && $('.tally').textContent === '−1'")
    g.click("#map")
    # With Reduce motion on, the same fight has no movement and the enemy is simply gone.
    js("""() => {
      S.still = true; initPractice(); document.querySelectorAll("#leaves").forEach(e => e.remove());
      trailFight(0, 0); trailState(0).fight.hp = 1;
      $(".move.strike").click(); $("#reply").value = WORDS[trailState(0).fight.action.word].ro; $("#strike button.link").click();
    }""")
    assert js("getComputedStyle($('.fallen')).opacity === '0' && !document.getAnimations().length && !document.getElementById('leaves')")
    assert js("(() => { trailMap(0); return !document.getAnimations().length; })()")


def narrator(g):
    js = g.evaluate
    js(SEED)
    # The narrator finishes before Hana speaks, and a tap skips ahead.
    js("S.dawn = undefined; said.length = 0; dawnFork(0)")
    assert g.query_selector(".speechCard.waiting") and js("said.length === 0")
    assert js("$('.stageText').textContent.includes(DAWN[0].scene)")
    g.click(".stageText")
    assert not g.query_selector(".waiting") and js("said.length === 1 && said[0] === $('.speechCard b').textContent")
    # A reply works while the text is still going, and the skipped line stays silent.
    js("said.length = 0; dawnFork(0); $('[data-response]').click()")
    g.wait_for_timeout(60)
    assert js("dawnBook().active.stage === 'gate' && said.length === 0 && typing.length < 2")
    g.click("#meetGuardian")
    assert g.query_selector(".battlefield .appear")
    # Every new scene speaks and types in both modes.
    js("""() => {
      for (const quiet of [true, false]) {
        S.quiet = quiet; S.still = true; initPractice();
        for (const open of [() => visitFriend(0, 0, village), () => { S.rail = undefined; railDesk(0); $("[data-witness]").click(); }]) {
          said.length = 0; open();
          if (said.length !== 1 || !$(".link[data-say]").getClientRects().length) throw Error("silent " + open);
        }
      }
    }""")


def bugs(g):
    js, click = g.evaluate, g.click
    js(SEED)
    # Common romaji spellings, while real differences still count.
    assert js("""() => {
      const ok = [["konnichiha", 0], ["densya", 50], ["otya", 11], ["chuumonn", 60], ["mise", 23]];
      const no = [["ie", 3], ["kado", 72], ["hutari", 65], ["mizo", 10], ["tsuki", 59], ["tsugi", 49]];
      const same = LESSONS.every(l => trailMatches(l.p[1].replace(/ o /g, " wo ").replace(/ wa /g, " ha "), {ja: l.p[0], ro: l.p[1], alt: l.p[3]}));
      return same && ok.every(([v, i]) => trailMatches(v, WORDS[i])) && no.every(([v, i]) => !trailMatches(v, WORDS[i]));
    }""")
    assert js("WORDS.every((a, i) => WORDS.every((b, k) => i === k || !replyMatches(a.ro, b)))"), "no two words share a spelling"
    # The microphone may write the right sound with another word's kanji. Typing that kanji is still wrong.
    assert js("""[["橋", 76], ["居る", 79], ["松", 57], ["菊", 93], ["離す", 92], ["寄る", 88]]
      .every(([v, i]) => matches(v, WORDS[i]) && trailMatches(v, WORDS[i], true) && !trailMatches(v, WORDS[i]))""")
    assert js("WORDS.every(w => (speechOnly[w.ja] || []).every(s => s === '一' || !WORDS.some(o => o !== w && matches(s, o))))")
    # Katakana isn't taught, so it keeps its reading after every hall.
    assert js("(() => { KANA_ROWS.forEach((_, i) => S.halls[i] = 1); return needsRomaji('ピザ') && needsRomaji('カード') && !needsRomaji('みず'); })()")
    assert "n…" in js("wordHint(WORDS[31])") and "ni" not in js("wordHint(WORDS[31])").split("with")[1]
    # An empty model list used to ask ChatGPT again without end.
    js("window.list = []; window.modelCalls = 0; settings()")
    g.wait_for_timeout(200)
    assert js("modelCalls") == 1 and "no models" in g.inner_text("#app")
    # Leaving Hana before she answers doesn't spend a message.
    js("window.list = [{slug: 'm', name: 'M'}]; S.model = ''; window.chats = 0; chat(null); village()")
    g.wait_for_timeout(60)
    assert js("chats") == 0
    # Only the latest failure can be retried.
    js("window.busyChat = true; S.model = 'm'; chat(null)")
    for _ in range(2):
        g.wait_for_selector("text=Try again")
        g.fill("#t", "hai")
        g.press("#t", "Enter")
        g.wait_for_selector("text=Try again")
    assert g.locator("text=Try again").count() == 1
    assert js("parseReply('{\"ja\":\"はい。\",\"romaji\":\"hai').ja === 'はい。' && parseReply('```json\\n{') === null && parseReply('はい').ja === 'はい'")
    # Leaving a fight early keeps the XP you earned.
    js("[0, 1].forEach(k => S.words[k] = {st: 0, due: 1}); S.xp = 0; battle(); $('#t').value = WORDS.find(w => w.en === $('h1').textContent).ro; $('#f button').click()")
    assert js("S.xp") == 0
    js("goBack()")
    assert js("S.xp") == 10 and g.is_visible("#cta")
    # No Japanese voice: say so once, and show the words so listening questions still work.
    js("onNative('noVoice', {}); onNative('noVoice', {}); trailState(0).fight = null; trailState(0).won = [0]; trailFight(0, 2); $('.move.guard').click()")
    assert g.is_visible(".written strong")
    g.click("#toast button")
    assert js("installing")
    js("onNative('voiceReady', {})")
    assert not g.is_visible(".written strong")
    # A mic that can't work offers the typed exercise. A quiet moment doesn't.
    js("lesson(1); $('#n').click()")
    click("#mic")
    g.wait_for_function("$('#note').textContent.includes('hear any words')")
    assert not g.is_visible("#copyText")
    js("window.micError = 'Allow microphone access in Settings or type instead.'")
    click("#mic")
    g.wait_for_selector("#copyText")
    # The streak button plays its sound.
    assert js("(() => { village(); let n = 0; const play = effects.play; effects.play = () => n++; $('#streak').click(); effects.play = play; return n; })()") == 1


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for test in (scrolling_text, animation, narrator, bugs):
        page = browser.new_page(viewport={"width": int(os.getenv("WIDTH", 390)), "height": 800})
        page.set_default_timeout(4000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script(MOCK)
        page.goto(APP)
        test(page)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        page.close()
    browser.close()
    print("PASS: scrolling text, combat and reward animation, listening cards and bug fixes")
