# Learn-Language

## Kotonoha: the forgotten tongue

[![Download Kotonoha Trails for Android](downloads/android.svg)](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk?v=1.3)

**[Kotonoha Trails 1.3 APK](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk?v=1.3)** · Android 8 or later

Open the downloaded APK to install it. If you already have Trails, choose **Update** to keep your progress. Trails installs separately from the original Kotonoha.

**Trails 1.3** adds nine offline sound effects for menus, lessons, battles and rewards. Turn off **Settings → Sound effects** to keep just the Japanese voice. Quiet mode mutes both and disables microphone input.

Tap **Update** in the village or **Update on GitHub** in Settings to open this page. Compare the version in Settings with the download above. If a newer APK is available, download it and install it over Trails to keep your progress.

**Android support** starts at Android 8 and targets Android 17 (API 37). The game handles the system Back gesture, keeps controls clear of camera cutouts and the keyboard, and pauses voice activity when you leave the game. On Android 14 or later, finish browser sign-in within 150 seconds. If it times out, return to Settings and connect again.

An Android RPG that teaches real, everyday Japanese. You wake in a silent village whose people have lost their language, and bring it back one word at a time.

- **Elder's house:** 50 words in 10 lessons, each ending with a phrase to speak, type or assemble
- **The Hush:** battles where you recall words by voice or typing, on a spaced-repetition schedule
- **Adventures** — branch through three regions, fight by recalling Japanese, and rescue travellers in short conversations
- **Glyph ruins:** hiragana, hall by hall
- **Hana:** a villager you chat with by voice or text using your own ChatGPT plan

### Trails features

Turn on **Quiet mode** before waking up or from the village. The speaker button in a lesson, fight or chat switches modes in place. Quiet mode stops playback and mic input, shows written prompts and accepts typed replies. Tap the phrase pieces in order or type the phrase for the same 15 XP bonus as speaking. Tap glyphs to cover their readings and Codex entries to see their memory tips. The mode is saved on your device.

Tap the flame over the village to see your seven-day history and best streak. Earn XP or win a replay once per local day. A missed day resets your current streak. Previous saves carry forward their recorded streak. Older runs that the previous version never stored cannot be recovered.

**Settings → Reduce motion** stops the animated scenery, combat effects and transitions. The game also respects the system's reduced-motion preference.

### Play the adventure preview

The checked-in `Kotonoha.apk` is the earlier release. Follow the Android build steps below to build the adventure preview. Install `out/Kotonoha-Trails.apk` on Android 8 or later. It uses a separate application ID and save from the original Kotonoha. To update an existing Trails install, use the same preview key and install over it. Keep the locally generated `trails-preview.keystore` private to update your test install.

Finish **First Voices**, go back to the village, and choose **Adventures → Cedar Hollow → Moss gate**. A Japanese text-to-speech voice helps with listening. Type kana or romaji, or use the microphone. A missed speech match lets you edit the transcript for free.

| Region | Opens after | Rescue |
|---|---|---|
| Cedar Hollow | Lesson 1 | Greet a courier and thank him |
| Lantern Quay | Lesson 4 and the Cedar crest | Ask a price and order tea |
| Snowbell Pass | Lesson 6 and the Lantern crest | Ask for directions, request a repeat and confirm the last turn |

Clear either fork to reach the boss. The recall fight removes one point of boss HP. The listening fight gives a shield against one miss. Clear both to combine them. Defeat sends you back to camp with cleared paths intact. The game saves each resolved turn, awards XP once per encounter, and keeps village review dates intact.

Bosses use scripted exchanges with accepted variants. They work without signing in. After a rescue, connect ChatGPT in Settings and use the trail map to practice the situation with Hana in open conversation.

### Tests

Run `python test/sound.py`, `python test/android.py`, `python test/trails.py` and `python test/quiet.py` with Python Playwright and Chromium installed. Set `CHROMIUM` to use a local executable and `WIDTH` to test narrower screens. The tests cover audio playback, GitHub links, Back navigation, keyboard resizing, sign-in retries, routes, silent mode, save upgrades, local calendar changes and motion preferences with a simulated Android bridge. Voice services, sign-in, and live replies still need a real-device check.

### What's where

| Path | What it is |
|---|---|
| `downloads/Kotonoha-Trails.apk` | Current Android preview |
| `Kotonoha.apk` | Original Android build |
| `assets/data.js` | Words, lessons, glyph halls and quests |
| `assets/game.js` | Village, lessons, reviews and Hana |
| `assets/play.js`, `assets/play.css` | Quiet mode, daily streaks, village art and motion |
| `assets/trails.js` | Adventure maps, rescue dialogues and combat |
| `assets/trail-art.js`, `assets/trails.css` | Region scenes, enemy sprites and layouts |
| `assets/sound.js` | Offline sound effects |
| `assets/index.html` | The look |
| `src/` | Microphone, voice and ChatGPT sign-in |
| `test/` | Automated playthrough and sign-in test |
| `build.sh` | Builds the app on Ubuntu Linux |

### Android build

Use JDK 17 or 21, zip and the Android SDK on Linux. Set `ANDROID_HOME` and install the packages with `sdkmanager "platforms;android-37.2" "build-tools;37.0.0"`. Use `bash build.sh` for the original app ID. To build the download above, use `bash build-preview.sh` on the [Trails branch](https://github.com/Hierarchs/Learn-Language/tree/feature/kotonoha-trails). The minimum supported Android version is 8.0 (API 26).

### Signing key

`signing.keystore` is private and is not in this repo. Put it next to `build.sh` before building. Without it, the script makes a new key, and Android won't install that build over an existing copy.
