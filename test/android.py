"""Exercise the game's side of the Android navigation and sign-in bridge."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


APP = (Path(__file__).resolve().parents[1] / "assets/index.html").as_uri()
MOCK = """
window.attempts = 0;
window.Native = {
    load: () => localStorage.game || "",
    save: value => localStorage.game = value,
    setCanGoBack: enabled => window.canGoBack = enabled,
    cancelListening() {}, stopSpeaking() {}, speak() {},
    account: () => JSON.stringify({connected: !!window.signedIn}),
    signIn: () => window.attempts++,
    cancelSignIn: () => onNative("signedIn", {ok: false, message: "Cancelled"}),
    models: () => onNative("models", {list:[{name:"Test", slug:"test"}]})
};
"""


def check_bridge(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(MOCK)
    page.goto(APP)
    js = page.evaluate
    assert js("window.canGoBack === false && !goBack()")
    if page.locator("[data-quiet]").count():
        page.click("[data-quiet]")
    page.click("#go")
    page.click("#n")
    assert js("window.canGoBack === true")
    # Simulate a keyboard reducing the usable WebView height.
    page.set_viewport_size({"width": 360, "height": 330})
    if page.locator("#copyText").count():
        page.fill("#copyText", "konnichiwa")
        page.press("#copyText", "Enter")
        assert page.is_visible("#copyResult.correct")
    page.click("#n")
    assert js("document.documentElement.scrollWidth <= innerWidth")
    assert js("goBack() && !window.canGoBack && !goBack()")
    page.set_viewport_size({"width": 1000, "height": 650})
    page.click("#set")
    page.click("#c")
    assert js("window.attempts === 1 && window.canGoBack && goBack()")
    assert js("!window.canGoBack")
    page.click("#set")
    assert page.inner_text("#c") == "Cancel sign-in"
    page.click("#c")
    assert js("window.attempts === 1")
    page.click("#c")
    assert js("window.attempts === 2")
    js('window.signedIn = true; onNative("signedIn", {ok:true})')
    assert page.input_value("#m") == "test"
    assert js("document.documentElement.scrollWidth <= innerWidth")
    assert js("goBack() && !window.canGoBack")
    assert not errors, errors


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    check_bridge(browser.new_page(viewport={"width": 360, "height": 720}))
    browser.close()
    print("PASS: Back handling, WebView resizing, sign-in cancellation and retry")
