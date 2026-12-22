# Learn-Language

## Kotonoha: the forgotten tongue

[![Download Kotonoha Trails for Android](downloads/android.svg)](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk)

**[Kotonoha Trails 1.1 APK](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk)** · Android 8 or later

Open the downloaded APK to install it. If you already have Trails, choose **Update** to keep your progress. Trails installs separately from the original Kotonoha.

An Android RPG that teaches real, everyday Japanese. You wake in a silent village whose people have lost their language, and bring it back one word at a time.

- **Elder's house:** 50 words in 10 lessons, each ending with a phrase to speak, type or assemble
- **The Hush:** battles where you recall words by voice or typing, on a spaced-repetition schedule
- **Adventures** — branch through three regions, fight by recalling Japanese, and rescue travellers in short conversations
- **Glyph ruins:** hiragana, hall by hall
- **Hana:** a villager you chat with by voice or text using your own ChatGPT plan

### Trails 1.1

Turn on **Quiet mode** before waking up or from the village. The speaker button in a lesson, fight or chat switches modes in place. Quiet mode stops playback and mic input, shows written prompts and accepts typed replies. Tap the phrase pieces in order or type the phrase for the same 15 XP bonus as speaking. Tap glyphs to cover their readings and Codex entries to see their memory tips. The mode is saved on your device.

Tap the flame over the village to see your seven-day history and best streak. Earn XP or win a replay once per local day. A missed day resets your current streak. Previous saves carry forward their recorded streak. Older runs that the previous version never stored cannot be recovered.

**Settings → Reduce motion** stops the animated scenery, combat effects and transitions. The game also respects the system's reduced-motion preference.

### Play the adventure preview

The checked-in `Kotonoha.apk` is the earlier release. Build the adventure preview with `bash build-preview.sh` on Linux with a JDK, Android SDK Platform 34, Build Tools 34.0.0 and `ANDROID_HOME` set to your SDK directory. Install `out/Kotonoha-Trails.apk` on Android 8 or later. It uses a separate application ID and save from the original Kotonoha. To update an existing Trails install, use the same preview key and install over it. Keep the locally generated `trails-preview.keystore` private to update your test install.

Finish **First Voices**, go back to the village, and choose **Adventures → Cedar Hollow → Moss gate**. A Japanese text-to-speech voice helps with listening. Type kana or romaji, or use the microphone. A missed speech match lets you edit the transcript for free.

| Region | Opens after | Rescue |
|---|---|---|
| Cedar Hollow | Lesson 1 | Greet a courier and thank him |
| Lantern Quay | Lesson 4 and the Cedar crest | Ask a price and order tea |
| Snowbell Pass | Lesson 6 and the Lantern crest | Ask for directions, request a repeat and confirm the last turn |

Clear either fork to reach the boss. The recall fight removes one point of boss HP. The listening fight gives a shield against one miss. Clear both to combine them. Defeat sends you back to camp with cleared paths intact. The game saves each resolved turn, awards XP once per encounter, and keeps village review dates intact.

Bosses use scripted exchanges with accepted variants. They work without signing in. After a rescue, connect ChatGPT in Settings and use the trail map to practice the situation with Hana in open conversation.

### Tests

Run `python test/trails.py` and `python test/quiet.py` with Python Playwright and Chromium installed. Set `CHROMIUM` to use a local executable and `WIDTH` to test narrower screens. The tests cover the routes, silent mode, save upgrades, local calendar changes and motion preferences with a simulated Android bridge. Voice services, sign-in, and live replies still need a real-device check.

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
| `assets/index.html` | The look |
| `src/` | Microphone, voice and ChatGPT sign-in |
| `test/` | Automated playthrough and sign-in test |
| `build.sh` | Builds the app on Ubuntu Linux |

### Signing key

`signing.keystore` is private and is not in this repo. Put it next to `build.sh` before building. Without it, the script makes a new key, and Android won't install that build over an existing copy.
