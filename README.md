# Learn-Language

## Kotonoha: the forgotten tongue

[![Download Kotonoha Trails for Android](downloads/android.svg)](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk?v=1.5)

**[Kotonoha Trails 1.5 APK](https://github.com/Hierarchs/Learn-Language/raw/refs/heads/main/downloads/Kotonoha-Trails.apk?v=1.5)** · Android 8 or later

Open the downloaded APK to install it. If you already have Trails, choose **Update** to keep your progress. Trails installs separately from the original Kotonoha.

**New in 1.6** (the code is here, but the download above is still 1.5 until the new app is built):

- **Quiet mode** only takes away speaking. You type your answers and still hear the Japanese and the sound effects. For silence, turn your phone's media volume down.
- **Scrolling text:** the opening story rolls up the screen, and stories, rescues and Hana's replies write themselves out. Tap to finish a line at once.
- **Animations:** your word flies at the enemy, enemies arrive and fall, houses light up as you win them back, and leaves carrying your new glyphs drift down after a win.
- **Listening questions** have a **Show words** button. If the phone has no Japanese voice, the words appear by themselves.
- **Fixes:** more romaji spellings count (kore wo, watashi ha, densya, konnichiha). The microphone accepts more same-sounding kanji, such as 橋 for はし. A line played right after launch is no longer lost, and a newly installed Japanese voice works without a restart. Leaving a fight early keeps the XP you earned. Settings no longer asks ChatGPT for its models over and over when the list is empty.

**Trails 1.5** adds 50 words, 10 lessons and five new conversation quests. Take a train, order a meal, check in at an inn or report a missing phone. The original 50 word IDs stay the same so your old save carries over.

**Everyday Japanese** unlocks one offline exchange per lesson. Try a reply from memory in kana, kanji or romaji, or speak it. Tap **Meaning** for the other person’s line. **Show an example** gives a model and a grammar tip. The game accepts a set of written alternatives, so it may miss other valid replies. For open conversations, use Hana.

**Review before learning new words.** Fight the Hush when words are due. Recall without help lengthens the review interval, starting at four hours. A hint or a corrected miss brings a word back in ten minutes. A correct multiple-choice answer leads to recall without choices in four hours. These times are game settings. The Codex shows when words are due.

In Everyday Japanese, an independent reply earns 15 XP when the situation is new or due. Seeing a model or needing a correction on a due prompt schedules another try in ten minutes. Replaying early leaves the schedule alone. Turn off **Settings → Sound effects** to keep only the Japanese speech, or switch on Quiet mode to type your replies.

Find the download under **Settings → Update on GitHub**. Compare the version in Settings with the download above. If a newer APK is available, download it and install it over Trails to keep your progress.

**New in 1.4:**

- Bosses accept many more natural answers, such as いいえ、大丈夫です and おいくらですか.
- Boss hints show the first letters instead of the whole answer. Each one takes 10 XP off the first-clear reward.
- **Settings → Backup** saves your progress to a file and restores it on any phone.
- If the browser gets stuck after sign-in, copy its address and paste it into **Settings**.
- The game asks for the permission Android 17 uses for browser sign-in.

**Trails 1.3** added nine offline sound effects for menus, lessons, battles and rewards. Turn off **Settings → Sound effects** to keep just the Japanese voice.

**Android support** starts at Android 8 and targets Android 17 (API 37). The game handles the system Back gesture, keeps controls clear of camera cutouts and the keyboard, and pauses voice activity when you leave the game. Finish browser sign-in within 10 minutes. If the last page keeps loading, reopen the game to let it catch up, or paste the page's address into Settings.

An Android RPG that teaches real, everyday Japanese. You wake in a silent village whose people have lost their language, and bring it back one word at a time.

- **Elder's house:** 100 words in 20 lessons, each ending with a phrase to speak, type or assemble
- **The Hush:** battles where you recall words by voice or typing, on a spaced-repetition schedule
- **Adventures** — branch through three regions, fight by recalling Japanese, and rescue travellers in short conversations
- **Glyph ruins:** hiragana, hall by hall
- **Hana:** a villager you chat with by voice or text using your own ChatGPT plan

### Trails features

Turn on **Quiet mode** before waking up or from the village when you can't speak out loud. The speech bubble in a lesson, fight or chat switches modes in place. Quiet mode never opens the microphone. You still hear everything and type your replies. Tap the phrase pieces in order or type the phrase for the same 15 XP bonus as speaking. The mode is saved on your device.

In the ruins, **Hide the readings** covers the romaji so you can test yourself. Tap a glyph to check it. Tap a Codex entry to hear it and see its memory tip.

Tap the flame over the village to see your seven-day history and best streak. Earn XP or win a replay once per local day. A missed day resets your current streak. Previous saves carry forward their recorded streak. Older runs that the previous version never stored cannot be recovered.

**Settings → Reduce motion** stops the scrolling text, animated scenery, combat effects and transitions. The game also respects the system's reduced-motion preference.

### Play the adventure preview

Install the download above, or follow the Android build steps below and install `out/Kotonoha-Trails.apk` on Android 8 or later. It uses a separate application ID and save from the original Kotonoha. To update an existing Trails install, use the same preview key and install over it. Keep the locally generated `trails-preview.keystore` private to update your test install.

Finish **First Voices**, go back to the village, and choose **Adventures → Cedar Hollow → Moss gate**. A Japanese text-to-speech voice helps with listening. Type kana or romaji, or use the microphone. A missed speech match lets you edit the transcript for free.

| Region | Opens after | Rescue |
|---|---|---|
| Cedar Hollow | Lesson 1 | Greet a courier and thank him |
| Lantern Quay | Lesson 4 and the Cedar crest | Ask a price and order tea |
| Snowbell Pass | Lesson 6 and the Lantern crest | Ask for directions, request a repeat and confirm the last turn |

Clear either fork to reach the boss. The recall fight removes one point of boss HP. The listening fight gives a shield against one miss. Clear both to combine them. Defeat sends you back to camp with cleared paths intact. The game saves each resolved turn, awards XP once per encounter, and keeps village review dates intact.

Bosses use scripted exchanges with accepted variants. They work without signing in. After a rescue, connect ChatGPT in Settings and use the trail map to practice the situation with Hana in open conversation.

### Tests

Run `python test/practice.py`, `python test/sound.py`, `python test/android.py`, `python test/trails.py`, `python test/quiet.py`, `python test/fixes.py` and `python test/motion.py` with Python Playwright and Chromium installed. Set `CHROMIUM` to use a local executable and `WIDTH` to test narrower screens. The tests cover audio playback, GitHub links, Back navigation, keyboard resizing, sign-in retries, routes, quiet mode, scrolling text, save upgrades, local calendar changes and motion preferences with a simulated Android bridge. Voice services, sign-in, and live replies still need a real-device check.

### What's where

| Path | What it is |
|---|---|
| `downloads/Kotonoha-Trails.apk` | Current Android preview |
| `assets/data.js` | Words, lessons, glyph halls and quests |
| `assets/game.js` | Village, lessons, reviews and Hana |
| `assets/play.js`, `assets/play.css` | Quiet mode, daily streaks, village art and motion |
| `assets/motion.js`, `assets/motion.css` | Scrolling text, screen changes, combat and reward animation |
| `assets/trails.js` | Adventure maps, rescue dialogues and combat |
| `assets/answers.js` | Natural wordings that bosses accept |
| `assets/backup.js` | Backup, restore and pasted sign-in |
| `assets/trail-art.js`, `assets/trails.css` | Region scenes, enemy sprites and layouts |
| `assets/practice.js` | Offline situations and review scheduling |
| `assets/sound.js` | Offline sound effects |
| `assets/index.html` | The look |
| `src/` | Microphone, voice and ChatGPT sign-in |
| `test/` | Automated playthrough and sign-in test |
| `build.sh` | Builds the app on Ubuntu Linux |

### Android build

Use JDK 17 or 21, zip and the Android SDK on Linux. Set `ANDROID_HOME` and install the packages with `sdkmanager "platforms;android-37.2" "build-tools;37.0.0"`. Use `bash build.sh` for the original app ID. To build the download above, use `bash build-preview.sh` with `trails-preview.keystore` next to it. Copy `out/Kotonoha-Trails.apk` over the file in `downloads/`. The minimum supported Android version is 8.0 (API 26).

### Signing key

`signing.keystore` is private and is not in this repo. Put it next to `build.sh` before building. Without it, the script makes a new key, and Android won't install that build over an existing copy.
