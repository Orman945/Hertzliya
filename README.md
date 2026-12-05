# If You Will It (working title)

A short **desktop** browser game by **OYO Studios** (Omer, Yuval, Ofek), made for Assignment #3 in *Tech, Data and AI in Gaming*.

Play as Theodor (Binyamin Ze'ev) Herzl and win 25-second mini-quests from his life. Every quest you win raises the flag over one more region of a stylized map, until the whole map is complete.

## How to run

- **Easiest:** double-click `index.html` (works from `file://`, no server needed).
- **Local server (optional):** `python -m http.server 8000`, then open http://localhost:8000
- **Online:** GitHub Pages (see "Publishing" below).

Desktop only: Chrome, Edge or Firefox, mouse and keyboard. On phones or small windows a "Best played on a computer" notice appears, with a "Play anyway" button.

## Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Select / confirm | click | Enter |
| Journey (lanes) | — | ↑/↓ or W/S change lane, Shift = dash |
| Press Rush (catch letters) | move the tray | A/D or ←/→ |
| Debate Duel (typing) | — | type the words, Backspace drops the current word |
| Station Dash (top-down) | — | WASD or arrow keys |
| Pause / back | ⏸ button | Esc |
| Retry / mute | buttons | R / M (M is off during mini-games because Debate Duel uses every letter) |

## The game (v0.3)

**Act I: raise the flag.** There are 8 flag quests on the map, north to south. Each one uses one of 4 mini-games:
- **Journey:** a 4-lane side-scroller. Collect scrolls and dodge luggage, sheep and rain clouds. Obstacle walls leave one gap. Power-ups: a magnet (pulls scrolls in) and a shield (blocks one hit). Dash with Shift.
- **Press Rush:** letters fall from the printing press. Catch the letters of the word in order with the tray. Wrong letters break your combo, ink blots cost a heart, and golden quills are a bonus.
- **Debate Duel:** objections fly toward Herzl's podium. Type each one before it arrives. Longer words appear at higher levels.
- **Station Dash:** walk through a random 1890s station to the train. Grab tickets and dodge the porters. Each train you catch starts a new, busier station.

Stars: 0–3 per flag quest, based on score vs. par. 1 star or more wins. The goal is 24/24 stars.

**Act II: build Altneuland** (the long-term loop).
- Every mini-game pays **Support ✦** coins. Better scores and higher levels pay more.
- Click a flagged region to open its card. There you can:
  - **Work here:** a random mini-game at the region's level. The level goes up with each building, so it gets harder and pays more.
  - **Build:** Empty land → Farm → Village → Town → City → Landmark, for 5 builds per region and 40 in total.
- Each build earns Support while you're away. A **Collect** button appears when you come back (it holds at most 8 hours).
- **Daily Quest:** unlocks after quest 3. It is the same for everyone that day, pays a bonus that grows with your **streak**, and gives a gold border.
- **Finale 1:** every flag raised. **Finale 2:** all 40 builds open the **Altneuland is built!** screen (stats + Next Generation).

**Return goals (v0.3).**
- **Daily missions:** 3 small goals a day (unlock after the first flag, same set for everyone on a date), e.g. "Win 3 quests", "Win 2 Debate Duel quests", "Get ★★★", "Earn 180 Support", "Build something". Each is claimed for ✦ 60, plus ✦ 120 for all three. A red badge on the Missions button shows what is waiting.
- **Herzl's Study (perks):** permanent upgrades bought with Support, kept forever: Orator (+10% quest Support per level), Patrons (+25% city income and +2 h storage), Stamina (+2 s per quest), Architect (−6% build costs), Diarist (+25% mission rewards). They compete with buildings for Support, so every coin is a choice.
- **Next Generation (prestige):** after all 40 builds, pass the dream on. The map, buildings and coins reset (you start with ✦ 100). You keep perks, postcards, missions and the daily streak. Each generation gets **+25% Support** forever, quests **1 level harder** (max +5, and levels above 12 play like 12), buildings **+60% cost**, a new title (Dreamer → Visionary → Pioneer → Founder → Statesman → Legend) and a golden map border. Past generations are listed on the finale screen.

**Economy targets** (simulation `sim/econ3.py`, not in the repo; numbers in `CONFIG`): generation 1 takes about **6 hours of active play** (~11 days at 30 min/day; v0.2 without missions/perks was ~9.6 h). Later generations take about 4.5 h (~9 days) because perks carry over.

## Tuning the balance (CONFIG)

All numbers live in **`js/config.js` → `Game.CONFIG`**, and all text lives in `Game.STRINGS`. Reload the page after a change.

| Key | What it does |
|---|---|
| `version` | Bump for every playtest build. It is shown in Settings and written to every log event. |
| `quest.durationSec`, `quest.starThresholds` | Mini-game length, and the share of par needed for 1/2/3 stars. |
| `levels.*` | How difficulty grows per level: speed, spawn density, and "window" (tray width and similar). |
| `dodge.*` | Journey: speeds, spawn timers, hearts, dash, power-ups, walls. |
| `pressRush.*` | Fall speed, spawn timer, chance of the right letter / ink / quill, tray size, word list. |
| `debate.*` | Word speed, spawn timer, hearts, points, word lists, and the word-length mix per level. |
| `station.*` | Grid size, player and porter speed, porters per level and per station, obstacle density, tickets, points. |
| `economy.*` | Coins per quest, build cost curve, idle income and cap, daily bonus, first-flag bonus. |
| `workPool` | Which mini-games "Work here" can roll. |
| `missions.*` | Missions per day, rewards, the all-3 bonus and the mission pool. |
| `perks` | Each perk's cost per level and its effect size. |
| `generations.*` | Next Generation: Support bonus, level step, cost step, starting coins, titles. |
| `quests` | Act I order: region, mechanic and level of each flag quest. |

**Par score** (100%):
- **Journey:** every scroll that spawns.
- **Press Rush:** every correct letter that spawns (word bonuses and quills go above par).
- **Debate Duel:** every word that spawns.
- **Station Dash:** one station every `parSecPerStation` seconds, with half the tickets.

The balance has **not been playtested yet**.

## Playtesting tools

- **Playtest log:** every event is saved to `localStorage` (`oyo_herzl_log_v1`, last 2,000 events). It covers:
  - `session_start`, `screen_view`, `intro_skipped` and `settings_reset`;
  - `quest_start` and `quest_end` (kind, mechanic, level, score, par, stars, coins, duration, misses, hearts left, key presses, clicks, dashes);
  - `region_filled`, `daily_win`, `building_upgraded`, `idle_collected` and `altneuland_complete`;
  - v0.3: `missions_new`, `mission_complete`, `mission_claimed`, `mission_bonus`, `perk_bought` and `generation_started`.
- **Export:** Settings → "Export playtest log" copies the JSON and downloads `herzl-log-<playerId>-<date>.json`. Ask each playtester to send you this file.
- **Debug mode:** add `?debug=1` to the URL and open the "DEBUG" box (bottom-right). It has:
  - live FPS;
  - sliders that change speeds and spawn rates live;
  - "Win quest", "Unlock all", "Clear daily today", "+1000 coins", "+8 h idle", "Complete missions" and "Finish Altneuland" (all regions at build 4 + coins, so one more build triggers the finale) buttons;
  - the active mechanic's CONFIG and par score.
- **Testing the daily and streak:** in debug mode, add `&date=YYYY-MM-DD` to fake today's date.

Questions the log answers:
- win rate per quest and per mechanic;
- attempts before the first win;
- stars distribution and time per quest;
- where players quit;
- coins per minute and time between builds;
- day-2 return (`daysSinceFirstPlay ≥ 1`).

## Saves

Saves go to `localStorage` key `oyo_herzl_save_v1` (schema version 3; v0.1 and v0.2 saves are upgraded automatically). Settings → "Reset progress" (click twice) clears progress but keeps the player id, so the logs stay linked to the same player.

## File structure

```
index.html            all screens (one <section> each)
css/style.css         layout, colours, animations
js/config.js          CONFIG (balance) + STRINGS (text)
js/util.js            dates, seeded random, drawing helpers, Herzl drawing
js/storage.js         save / load / reset
js/analytics.js       event log + export
js/audio.js           WebAudio sound effects + mute
js/map.js             SVG map, regions, flag wipe, finale
js/quests.js          flag / work / daily quests, Support economy, idle income, perks, generations
js/missions.js        daily missions
js/games/dodge.js     Journey (B)
js/games/pressrush.js Press Rush (P)
js/games/debate.js    Debate Duel (D)
js/games/station.js   Station Dash (S)
js/ui.js              screens, panel, quest card, results, album, settings
js/debug.js           ?debug=1 panel
js/main.js            boot, stage scaling, input, game loop, flow
```

Everything is vanilla HTML, CSS and JS: no frameworks, no build step, no backend. All art is drawn in code (SVG and Canvas), and all sounds are generated with WebAudio. The only external request is the optional Google Font "Rubik", which falls back to the system font.

## Publishing (GitHub Pages)

- **One-time setup:** repo → Settings → Pages → Source "Deploy from a branch" → Branch `main`, folder `/ (root)` → Save.
- **Link:** https://orman945.github.io/Hertzliya/ (live about a minute after setup or after each push).
- **New playtest version:** bump `CONFIG.version`, commit, push, and log the version on Trello.
- Check the link in an incognito window to make sure it is public.

## Changelog

- **v0.3.1:** the finale banner sits on a solid card under a slightly smaller map, so it is readable and never covers Eilat.
- **v0.3.0:** return goals: daily missions, Herzl's Study perks, the "Altneuland is built!" finale screen and Next Generation prestige (Omer's pick). Daily stays unlocked in later generations. Save schema 3.
- **v0.2.1:** the map is now drawn from real coordinates of Israel, including the Golan Heights (region 1 renamed "Galilee & Golan"). Stars sit in the sea to the west, build badges to the east, and the finale star moved to the Negev.
- **v0.2.0:** Altneuland build layer (Support coins, 40 builds, idle income, collect), 3 new mini-games (Press Rush, Debate Duel, Station Dash), Journey power-ups and walls, continuous difficulty levels, a daily bonus that grows with the streak, and automatic v1 save migration.
- **v0.1.0:** first MVP (8 flag quests, 3 mechanics, daily, album, log, debug).

## Known issues / not yet done

- Balance is untested. Expect to tune `starThresholds`, speeds and spawn timers after the first playtests.
- Herzl in Station Dash is a simple top-down figure.
- v0.2 dropped the v0.1 "needle" and "Speech" games after Omer's feedback (frustrating or boring).
- English only. Hebrew is a "later" item in the PRD.
- No background music yet (a "later" item).

## Credits

Original code and art by OYO Studios with Claude Code. No third-party images, sounds or characters. The historical facts on the postcards are limited to well-known ones: *The Jewish State* (1896), the First Zionist Congress in Basel (1897), the 1898 meeting with Kaiser Wilhelm II, and *Altneuland* (1902) with its motto.
