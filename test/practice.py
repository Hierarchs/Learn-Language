"""Upgrade from a 50-word save and exercise practice without a network or microphone."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
MOCK = """
window.Native = {
 load: () => localStorage.save || JSON.stringify({
   intro:true, learned:10, xp:800, quiet:true, effects:false, quests:{greet:1},
   words:Object.fromEntries(Array.from({length:50},(_,i)=>[i,{st:2,due:Date.now()+86400000}]))
 }),
 save: data => localStorage.save = data,
 speak: s => window.spoken = s, listen: () => window.listening=true,
 cancelListening(){}, stopSpeaking(){}, account:()=>JSON.stringify({connected:false})
};
"""
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width": 360, "height": 760})
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(MOCK)
    page.goto(APP)
    js = page.evaluate
    click = page.click
    assert js("S.xp===800 && S.quests.greet && learned().length===50 && canLearn(10)")
    assert js("WORDS.length===100 && SCENES.length===LESSONS.length && LESSONS.length===20")
    assert js("new Set(WORDS.map(w=>w.ja)).size===100 && QUESTS.length===10")
    assert js("!replyMatches('かど',WORDS[72]) && !replyMatches('kado',WORDS[72])")
    assert js("!matches('ひとり',WORDS[9]) && !replyMatches('ふたり',SCENES[13])")
    assert js("WORDS.every(w=>replyMatches(w.ja,w)&&replyMatches(w.ro,w))")
    assert js("SCENES.every(q=>[q.ja,q.ro,...q.alt].every(s=>replyMatches(s,q)))")
    assert js("!document.querySelector('.updateLink')")
    click("#scenes")
    assert page.is_disabled("#scene10")
    click("#scene0")
    click("#example")
    page.reload()
    assert js("S.scenes[0].st===0 && S.scenes[0].due>Date.now() && S.xp===800")
    js("scene(0)")
    page.fill("#response", "arigatou")
    page.press("#response", "Enter")
    assert js("S.xp===800 && S.scenes[0].st===0")
    js("""() => {
      S.learned=20;
      for(let i=50;i<100;i++) S.words[i]={st:1,due:Date.now()+86400000};
      S.scenes[0].due=0;
      for (let i=0;i<20;i++) {
        scene(i);
        if ($(".result") || document.documentElement.scrollWidth>innerWidth) throw Error("prompt "+i);
        $("#response").value=i%2?SCENES[i].ro:SCENES[i].ja;
        $("#answer button").click();
        if (!$(".result") || S.scenes[i].st!==1 || document.documentElement.scrollWidth>innerWidth)
          throw Error("scene "+i);
      }
    }""")
    assert js("S.xp===1100 && !readyScenes().length")
    assert js("!!window.spoken && !window.listening")
    page.reload()
    assert js("Object.keys(S.scenes).length===20 && S.xp===1100")
    js("S.words[50].due=0; battle()")
    click("#hint")
    page.fill("#t","densha")
    page.press("#t","Enter")
    assert js("S.words[50].needsRecall && S.words[50].st===1 && S.words[50].interval===600000")
    js("S.words[50].due=0; battle()")
    page.fill("#t","電車")
    page.press("#t","Enter")
    assert js("!S.words[50].needsRecall && S.words[50].st===2 && S.words[50].interval===24*HOUR")
    js("S.words[50].due=0; const oldRandom=Math.random; Math.random=()=>0; battle(); Math.random=oldRandom")
    click('[data-i="50"]')
    assert js("S.words[50].needsRecall && S.words[50].st===2 && S.words[50].interval===4*HOUR")
    js("S.words[50].due=0; const oldRandom=Math.random; Math.random=()=>0; battle(); Math.random=oldRandom")
    assert page.is_visible("#t")
    assert js("JSON.stringify(cleanSave(S).scenes)===JSON.stringify(S.scenes)")
    assert js("cleanSave(S).words[50].needsRecall && cleanSave(S).words[50].interval===4*HOUR")
    assert not errors, errors
    browser.close()
    print("PASS: 1.3 save, 100 words, 20 scenes, quiet replies, XP and review intervals")
