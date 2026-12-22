# Learn-Language

## Kotonoha: the forgotten tongue

An Android RPG that teaches real, everyday Japanese. You wake in a silent village whose people have lost their language, and bring it back one word at a time.

- **Elder's house:** 50 words in 10 lessons, each ending with a phrase to repeat aloud
- **The Hush:** battles where you recall words by voice or typing, on a spaced-repetition schedule
- **Glyph ruins:** hiragana, hall by hall
- **Hana:** a villager you talk to by voice, powered by your own ChatGPT plan

### Install

Download `Kotonoha.apk` on an Android 8+ phone, open it, and allow the install. To talk with Hana, open Settings in the game and tap Connect ChatGPT.

This is an early version. It has not been confirmed on a real phone yet.

### What's where

| Path | What it is |
|---|---|
| `Kotonoha.apk` | The installable app |
| `assets/data.js` | Words, lessons, glyph halls and quests |
| `assets/game.js` | The game |
| `assets/index.html` | The look |
| `src/` | Microphone, voice and ChatGPT sign-in |
| `test/` | Automated playthrough and sign-in test |
| `build.sh` | Builds the app on Ubuntu Linux |

### Signing key

`signing.keystore` is private and is not in this repo. Put it next to `build.sh` before building. Without it, the script makes a new key, and Android won't install that build over an existing copy.
