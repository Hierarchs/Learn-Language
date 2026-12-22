# Learn-Language

## Kotonoha: the forgotten tongue

[![Download Kotonoha Trails for Android](downloads/android.svg)](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk)

**[Kotonoha Trails 1.1 APK](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk)** · Android 8 or later

Open the downloaded APK to install it. If you already have Trails, choose **Update** to keep your progress. Trails installs separately from the original Kotonoha.

An Android RPG that teaches real, everyday Japanese. You wake in a silent village whose people have lost their language, and bring it back one word at a time.

- **Elder's house:** 50 words in 10 lessons, each ending with a phrase to repeat aloud
- **The Hush:** battles where you recall words by voice or typing, on a spaced-repetition schedule
- **Glyph ruins:** hiragana, hall by hall
- **Hana:** a villager you talk to by voice, powered by your own ChatGPT plan

### Getting started

The [Trails preview](https://github.com/Hierarchs/Learn-Language/tree/feature/kotonoha-trails) includes adventures, Quiet mode and a daily streak. Finish **First Voices**, then choose **Adventures** in the village. To chat with Hana, open **Settings → Connect ChatGPT**.

This is an early version. It has not been confirmed on a real phone yet.

### What's where

| Path | What it is |
|---|---|
| `downloads/Kotonoha-Trails.apk` | Current Android preview |
| `Kotonoha.apk` | Original Android build |
| `assets/data.js` | Words, lessons, glyph halls and quests |
| `assets/game.js` | The game |
| `assets/index.html` | The look |
| `src/` | Microphone, voice and ChatGPT sign-in |
| `test/` | Automated playthrough and sign-in test |
| `build.sh` | Builds the app on Ubuntu Linux |

### Signing key

`signing.keystore` is private and is not in this repo. Put it next to `build.sh` before building. Without it, the script makes a new key, and Android won't install that build over an existing copy.
