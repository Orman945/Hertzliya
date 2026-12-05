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
| Press (timing) | left-click (top bar) | Space or F (top bar), J (bottom bar at difficulty 3) |
| Journey (lanes) | — | ↑/↓ or W/S change lane, Shift = dash |
| Speech (match) | point at a listener | 1–4 or Q/W/E/R |
| Pause / back | ⏸ button | Esc |
| Retry / mute | buttons | R / M |

## The game

- **8 quests** on the map, north to south, each using one of 3 mechanics:
  - **A · Press:** stop the needle in the gold zone. The needle speeds up and the zone shrinks after each hit. At difficulty 3 there are two bars at once.
  - **B · Journey:** a 4-lane side-scroller. Collect scrolls (signatures), dodge luggage, sheep and rain clouds. You have 3 hearts and a dash with a cooldown.
  - **C · Speech:** point at a listener and press the key that matches their symbol before their patience runs out.
- **Stars:** 0–3 per quest, based on score vs. the *par* score (see below). 1 star or more = win. The goal is 24/24 stars.
- **Daily Quest:** unlocks after quest 3. It is the same for everyone on the same date. Winning it gives a gold border to a region of your choice and grows your **day streak**.
- **Postcard album:** every region you win unlocks a postcard with a short Herzl fact.
- **Finale:** winning all 8 shows a Star of David and "If you will it, it is no dream."

## Tuning the balance (CONFIG)

All balance numbers live in **`js/config.js` → `Game.CONFIG`**. All text lives in **`Game.STRINGS`** in the same file. Change a number there, then reload the page. No other code edits are needed.

| Key | What it does |
|---|---|
| `version` | Bump for every playtest build. It is shown in Settings and written to every log event. |
| `quest.durationSec` | Length of each mini-game. |
| `quest.starThresholds` | Share of the par score needed for 1/2/3 stars. |
| `difficulty[1..3]` | Multipliers: `speed` (needle and scroll speed), `density` (spawn rate), `window` (gold zone size and listener patience). |
| `timing.*` | Needle speed, speed-up per hit, zone width, shrink per hit, misses allowed, points. |
| `timingDual.*` | Dual-bar mode: from which difficulty, keys, and the bottom bar's speed. |
| `dodge.*` | Lanes, scroll speed, spawn timers, hearts, dash length and cooldown. |
| `persuade.*` | Spawn timer, patience, max listeners on screen, misses allowed, keys. |
| `map.*` | Flag wipe and pulse timing. |
| `daily.*` | Which quest unlocks the daily, and its difficulty pool. |

**Par score** (what "100%" means):
- **Press:** one hit per needle pass on every bar, without perfect bonuses. Perfect hits are how you go above par.
- **Journey:** collecting every scroll that spawns.
- **Speech:** converting every listener that spawns.

Scores are capped at 100% of par. The balance has **not been playtested yet**: tune the values from playtest data.

## Playtesting tools

- **Playtest log:** every event is saved to `localStorage` (`oyo_herzl_log_v1`, last 2,000 events). It covers `session_start`, `quest_start`, `quest_end` (score, par, stars, duration, misses, hearts left, key presses, clicks, dashes), `region_filled`, `daily_win`, `screen_view`, `intro_skipped` and `settings_reset`.
- **Export:** Settings → "Export playtest log" copies the JSON and downloads `herzl-log-<playerId>-<date>.json`. Ask each playtester to send you this file.
- **Debug mode:** add `?debug=1` to the URL and open the "DEBUG" box (bottom-right). It has:
  - live FPS;
  - sliders that change speeds and spawn rates live;
  - "Win quest", "Unlock all" and "Clear daily today" buttons;
  - the active mechanic's CONFIG and par score.
- **Testing the daily and streak:** in debug mode, add `&date=YYYY-MM-DD` to fake today's date.

Questions the log answers: win rate per quest, attempts before the first win, stars distribution, time per quest, where players quit, and day-2 return (`daysSinceFirstPlay ≥ 1`).

## Saves

Saves go to `localStorage` key `oyo_herzl_save_v1`. Settings → "Reset progress" (click twice) clears progress but keeps the player id, so the logs stay linked to the same player.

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
js/quests.js          quest data + daily quest + streak
js/games/timing.js    Mechanic A (Press)
js/games/dodge.js     Mechanic B (Journey)
js/games/persuade.js  Mechanic C (Speech)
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

## Known issues / not yet done

- Balance is untested. Expect to tune `starThresholds`, speeds and spawn timers after the first playtests.
- On small bands of the map, the star row can overlap the flag stripes.
- English only. Hebrew is a "later" item in the PRD.
- No background music yet (a "later" item).

## Credits

Original code and art by OYO Studios with Claude Code. No third-party images, sounds or characters. The historical facts on the postcards are limited to well-known ones: *The Jewish State* (1896), the First Zionist Congress in Basel (1897), the 1898 meeting with Kaiser Wilhelm II, and *Altneuland* (1902) with its motto.
