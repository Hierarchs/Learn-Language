# Learn-Language

## Kotonoha: the forgotten tongue

[![Download Kotonoha Trails for Android](downloads/android.svg)](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk?v=1.3)

**[Kotonoha Trails 1.3 APK](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk?v=1.3)** · Android 8 or later

Open the downloaded APK to install it. If you already have Trails, choose **Update** to keep your progress. Trails installs separately from the original Kotonoha.

**Trails 1.3** adds nine offline sound effects for menus, lessons, battles and rewards. Turn off **Settings → Sound effects** to keep just the Japanese voice. Quiet mode mutes both and disables microphone input.

Tap **Update** in the village or **Update on GitHub** in Settings to open this page. Compare the version in Settings with the download above. If a newer APK is available, download it and install it over Trails to keep your progress.

**Android support** starts at Android 8 and targets Android 17 (API 37). The game handles the system Back gesture, keeps controls clear of camera cutouts and the keyboard, and pauses voice activity when you leave the game. On Android 14 or later, finish browser sign-in within 150 seconds. If it times out, return to Settings and connect again.

An Android RPG that teaches real, everyday Japanese. You wake in a silent village whose people have lost their language, and bring it back one word at a time.

- **Elder's house:** 50 words in 10 lessons, each ending with a phrase to repeat aloud
- **The Hush:** battles where you recall words by voice or typing, on a spaced-repetition schedule
- **Glyph ruins:** hiragana, hall by hall
- **Hana:** a villager you talk to by voice, powered by your own ChatGPT plan

### Getting started

The [Trails preview](https://github.com/Hierarchs/Learn-Language/tree/feature/kotonoha-trails) includes adventures, Quiet mode and a daily streak. Finish **First Voices**, then choose **Adventures** in the village. To chat with Hana, open **Settings → Connect ChatGPT**.

Run `python test/sound.py` and `python test/android.py` with Python Playwright and Chromium to check Back navigation, keyboard resizing and sign-in retries with a simulated Android bridge. Voice services, browser sign-in and live replies still need a real-device check.

### What's where

| Path | What it is |
|---|---|
| `downloads/Kotonoha-Trails.apk` | Current Android preview |
| `Kotonoha.apk` | Original Android build |
| `assets/data.js` | Words, lessons, glyph halls and quests |
| `assets/game.js` | The game |
| `assets/sound.js` | Offline sound effects |
| `assets/index.html` | The look |
| `src/` | Microphone, voice and ChatGPT sign-in |
| `test/` | Automated playthrough and sign-in test |
| `build.sh` | Builds the app on Ubuntu Linux |

### Android build

Use JDK 17 or 21, zip and the Android SDK on Linux. Set `ANDROID_HOME` and install the packages with `sdkmanager "platforms;android-37.2" "build-tools;37.0.0"`. Use `bash build.sh` for the original app ID. To build the download above, use `bash build-preview.sh` on the [Trails branch](https://github.com/Hierarchs/Learn-Language/tree/feature/kotonoha-trails). The minimum supported Android version is 8.0 (API 26).

### Signing key

`signing.keystore` is private and is not in this repo. Put it next to `build.sh` before building. Without it, the script makes a new key, and Android won't install that build over an existing copy.
