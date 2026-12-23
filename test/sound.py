"""Run with Playwright and Chromium. Observe real Web Audio buffers and simulated Android events."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
REPO = "https://github.com/Hierarchs/Learn-Language#readme"
MOCK = """
window.Native = {
  load: () => localStorage.save || JSON.stringify({intro:true, xp:45}),
  save: value => localStorage.save = value,
  speak: text => window.spoken = text,
  stopSpeaking() {}, listen() {}, cancelListening() {},
  appVersion: () => "2.0",
  account: () => JSON.stringify({connected:false})
};
window.clips = [];
window.stops = 0;
const proto = AudioBufferSourceNode.prototype, start = proto.start, stop = proto.stop;
proto.start = function(...args) {
  const pcm = this.buffer.getChannelData(0);
  const peak = pcm.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
  const energy = pcm.reduce((sum, x) => sum + x*x, 0);
  clips.push({length:pcm.length, peak, energy});
  return start.apply(this, args);
};
proto.stop = function(...args) { stops++; return stop.apply(this,args); };
document.addEventListener("click", e => {
  const link = e.target.closest("a");
  if (link) { e.preventDefault(); window.visited = link.href; }
});
"""


def test_game(page):
    js = page.evaluate
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.add_init_script(MOCK)
    page.goto(APP)
    trails = bool(page.locator("#streak").count())

    def check_link(name):
        assert js("document.documentElement.scrollWidth <= innerWidth")
        if os.getenv("SHOTS"):
            page.screenshot(path=f"{os.environ['SHOTS']}/{name}.png", animations="disabled")
        js("window.visited = null")
        page.get_by_role("link", name="Update on GitHub").click()
        assert js("window.visited") == REPO

    assert not page.locator("a.updateLink").count()
    page.click("#set")
    assert js("clips.length === 1 && S.xp === 45 && S.effects")
    assert "Version 2.0" in page.inner_text(".updateRow")
    check_link("settings")
    page.click("#effects")
    assert page.get_attribute("#effects", "aria-pressed") == "false"
    page.click("#v")
    assert js("!!window.spoken && clips.length === 1")
    page.reload()
    page.click("#set")
    assert js("!S.effects && !clips.length")
    page.click("#effects")
    assert js("S.effects && clips.length === 1")
    if trails:
        page.click(".preferences [data-quiet]")
        assert js("S.quiet")
        page.reload()
        page.click("#set")
        page.click("#effects")
        page.click("#effects")
        assert js("S.quiet && S.effects && !clips.length")
        page.click(".preferences [data-quiet]")
        assert js("""() => {
            effects.play("level");
            const before = stops;
            toggleQuiet();
            effects.play("hit");
            return stops === before + 1 && clips.length === 1;
        }""")
        js("toggleQuiet()")
    assert js("""() => {
      effects.play("win");
      const before = stops, count = clips.length;
      gameAudioPaused(true);
      effects.play("correct");
      gameAudioPaused(false);
      listen({});
      effects.play("hit");
      stopEar();
      return stops === before + 1 && clips.length === count;
    }""")
    stats = js("""() => {
      clips.length = 0;
      for (const name of ["step","correct","retry","hit","block","hurt","retreat","bond","equip","depart","chord","magic","ultimate","win"])
        effects.play(name);
      gain(15, "win");
      return clips;
    }""")
    assert len(stats) == 15 and len({c["energy"] for c in stats}) == 15
    assert all(.04 < c["peak"] < .5 and c["energy"] > 1 for c in stats), stats
    assert stats[-1]["length"] > stats[-2]["length"]
    assert js("S.xp === 60")
    assert not errors, errors
    print("PASS: 15 distinct audio cues, mute, speech, pause, old saves and GitHub links")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    g = browser.new_page(viewport={"width":int(os.getenv("WIDTH",390)), "height":820})
    g.set_default_timeout(4000)
    test_game(g)
    browser.close()
