/* All balance constants and all player-facing text live in this file.
   Change numbers here; no other code edits are needed. */
window.Game = window.Game || {};

Game.CONFIG = {
  version: "0.3.0",            // bump for every playtest build; shown in Settings and logged
  quest: { durationSec: 30, starThresholds: [0.4, 0.7, 0.9] }, // share of par score needed for 1/2/3 stars

  /* Difficulty is a level number (1, 2, 3 …). Every mechanic multiplies its speeds/spawn rates by these.
     speed = 1 + speedPerLevel*(L-1), density = 1 + densityPerLevel*(L-1), window = max(minWindow, 1 - windowPerLevel*(L-1)) */
  levels: { speedPerLevel: 0.09, densityPerLevel: 0.08, windowPerLevel: 0.06, minWindow: 0.5, maxLevel: 12 }, // levels above maxLevel play like maxLevel

  /* Mechanics: B = Journey, P = Press Rush, D = Debate Duel, S = Station Dash */
  dodge:    { lanes: 4, baseScrollSpeed: 320, obstacleEveryMs: 850, scrollEveryMs: 1000, hearts: 3, pointsPerScroll: 10, speedRampPerSec: 6,
              laneRepeatMs: 140, dashMs: 300, dashCooldownMs: 2500, dashSpeedFactor: 1.6, hitInvulnMs: 700,
              powerEveryMs: 6500, magnetMs: 5000, magnetRange: 330, wallEveryMs: 5200 },
  pressRush:{ trayWidth: 170, trayKeySpeed: 950, fallSpeed: 210, spawnEveryMs: 620, correctChance: 0.42, inkChance: 0.16, quillChance: 0.05,
              forceCorrectAfter: 3, hearts: 3, pointsPerLetter: 10, wordBonus: 30, quillPoints: 25,
              words: ["HERZL", "BASEL", "ZION", "DREAM", "VIENNA", "CONGRESS", "JUDENSTAAT", "ALTNEULAND", "NEWSPAPER", "FUTURE", "PIONEER", "HOPE"] },
  debate:   { baseSpeed: 62, spawnEveryMs: 2300, hearts: 3, pointsPerWord: 10, pointsPerLetter: 2, maxOnScreen: 6, podiumX: 270,
              words: {
                short: ["WHY", "HOW", "WAIT", "MONEY", "LAND", "RISKY", "NAIVE", "LATER", "NEVER", "DOUBT", "FEAR", "SILLY", "NO", "TOO", "COST"],
                medium: ["DREAMER", "FOOLISH", "UTOPIA", "SOMEDAY", "UNLIKELY", "NONSENSE", "DANGEROUS", "POINTLESS", "STRANGE", "COSTLY", "UNSAFE", "MADNESS"],
                long: ["IMPOSSIBLE", "UNREALISTIC", "RIDICULOUS", "UNTHINKABLE", "IMPRACTICAL", "OUTRAGEOUS", "HOPELESSLY", "FANTASTICAL"]
              },
              mixByLevel: [[1, 0.8, 0.2, 0], [3, 0.5, 0.45, 0.05], [5, 0.3, 0.5, 0.2], [7, 0.2, 0.45, 0.35]] }, // [fromLevel, short, medium, long]
  station:  { tile: 60, cols: 21, rows: 11, playerSpeed: 270, porterSpeed: 115, portersBase: 2, portersPerLevel: 0.6, extraPorterPerStation: 1,
              obstacleDensity: 0.2, tickets: 6, ticketPoints: 10, exitBonus: 60, hearts: 3, hitInvulnMs: 1000, parSecPerStation: 12 },

  map:      { fillAnimMs: 1500, pulseMs: 1200 },
  daily:    { unlockAfterQuest: 3, levelPool: [3, 4, 5] },

  /* Altneuland: build up every region with Support coins. Tuned with a simulation (see README):
     about 9-10 hours of active play to finish all 40 builds, ~19 days at 30 min/day. */
  economy:  { coinBase: 20, coinPerLevel: 0.15, maxRatio: 1.2, loseShare: 0.3,
              costBase: 100, costGrowth: 2.0, regionCostStep: 0.12, maxBuild: 5,
              idlePerLevelPerHour: 3, idleCapHours: 8,
              dailyCoins: 150, dailyStreakBonus: 0.1, dailyStreakCap: 10,
              firstFlagBonus: 40 },   // extra Support the first time a region's flag is raised (teaches building early)
  workPool: ["B", "P", "D", "S"],

  /* v0.3 return goals. Tuned with sim/econ3.py: generation 1 ≈ 6 h active (~11 days at 30 min/day),
     later generations ≈ 4.5 h (~9 days) because perks carry over. */
  // Daily missions: 3 per day (same for everyone on a date), claim each for Support, all 3 = bonus.
  missions: { perDay: 3, unlockAfterQuest: 1, reward: 60, allBonus: 120,
              // type, possible targets. "mech" picks a mechanic too. Types with a "needs" only appear once possible.
              pool: [
                { type: "win",     n: [2, 3, 4] },
                { type: "mech",    n: [1, 2] },
                { type: "stars3",  n: [1] },
                { type: "earn",    n: [120, 180, 250] },
                { type: "work",    n: [2, 3],  needs: "anyWon" },
                { type: "build",   n: [1],     needs: "anyWon" },
                { type: "collect", n: [1],     needs: "anyBuilt" },
                { type: "daily",   n: [1],     needs: "dailyUnlocked" }
              ] },
  // Herzl's Study: permanent perks bought with Support. They are kept through every Next Generation.
  perks: [
    { id: "orator",    cost: [150, 300, 600, 1200, 2400], value: 0.10 }, // +10% Support from quests per level
    { id: "patrons",   cost: [200, 400, 800, 1600, 3200], value: 0.25, capHours: 2 }, // +25% city income and +2 h storage per level
    { id: "stamina",   cost: [250, 600, 1400],            value: 2 },    // +2 s in every quest per level
    { id: "architect", cost: [300, 600, 1200, 2400, 4800], value: 0.06 }, // -6% building costs per level
    { id: "diarist",   cost: [200, 500, 1200],            value: 0.25 }  // +25% mission rewards per level
  ],
  // Next Generation (prestige): unlocks when all 40 builds are done. Resets the map, coins and buildings;
  // keeps perks, postcards, daily streak and missions.
  generations: { supportBonus: 0.25, levelStep: 1, maxLevelBonus: 5, costStep: 0.6, inheritance: 100,
                 titles: ["Dreamer", "Visionary", "Pioneer", "Founder", "Statesman", "Legend"] },

  ui:       { stageWidth: 1280, stageHeight: 720, minWindowWidth: 1024, mobileWarnBelowPx: 900, minButtonPx: 40, countdownSec: 3, shakeMs: 220 },
  analytics:{ maxEvents: 2000 },
  debug:    { enabledByQuery: "debug" }, // ?debug=1 shows the debug panel

  // Act I quest list: fixed order, north to south. level = difficulty level.
  quests: [
    { id: 1, region: "Galilee & Golan", mechanic: "P", level: 1 },
    { id: 2, region: "Haifa & Carmel", mechanic: "B", level: 1 },
    { id: 3, region: "Jezreel Valley", mechanic: "D", level: 1 },
    { id: 4, region: "Sharon",         mechanic: "S", level: 2 },
    { id: 5, region: "Tel Aviv–Jaffa", mechanic: "P", level: 2 },
    { id: 6, region: "Jerusalem",      mechanic: "D", level: 2 },
    { id: 7, region: "Negev",          mechanic: "S", level: 3 },
    { id: 8, region: "Arava & Eilat",  mechanic: "B", level: 3 }
  ]
};

Game.STRINGS = {
  gameTitle: "If You Will It",
  gameSubtitle: "Raise the flag. Build Altneuland.",
  studio: "OYO Studios",
  play: "Play",
  continue: "Continue",
  retry: "Retry",
  start: "Start",
  back: "Back",
  resume: "Resume",
  quit: "Quit quest",
  paused: "Paused",
  skip: "Skip",
  next: "Next",
  intro: [
    "1896. One man. One big dream.",
    "Win quests to raise the flag over every region.",
    "Then earn Support and build Altneuland, the land of the future."
  ],
  introHint: "Click or press Enter",
  mobileTitle: "Best played on a computer",
  mobileText: "This game is made for mouse and keyboard on a desktop or laptop screen.",
  playAnyway: "Play anyway",
  coin: "✦",
  coinName: "Support",
  streak: "day streak",
  daily: "Daily Quest",
  dailyDone: "Daily done ✓",
  dailyLocked: "Daily: win quest 3",
  dailyBanner: "DAILY QUEST",
  dailyTitle: "Today's Challenge",
  dailyStory: "A new challenge every day. Win it for bonus Support and a gold border!",
  pickGold: "Daily won! Click a won region to give it a gold border.",
  allGold: "Every region is already golden!",
  collect: "Collect",
  collected: "Collected",
  album: "Postcard Album",
  albumCount: "{n}/8 collected",
  settings: "Settings",
  mute: "Sound: On",
  unmute: "Sound: Off",
  reset: "Reset progress",
  resetConfirm: "Click again to confirm reset",
  resetDone: "Progress reset.",
  exportLog: "Export playtest log",
  exportDone: "Log copied and downloaded.",
  version: "Version",
  locked: "Locked",
  replayHint: "replay for ★★★",
  bestStars: "Best",
  questListTitle: "Regions",
  altProgress: "Altneuland {n}/{max} built",
  mapHint: "Click the glowing region (or press Enter) for the next quest. Click a flagged region to build it up.",
  questWon: "Quest won!",
  questLost: "Not this time…",
  score: "Score",
  earned: "Support earned",
  newPostcard: "New postcard!",
  finaleLine: "If you will it, it is no dream.",
  finaleSub: "Every flag is raised. Now build Altneuland!",
  altFinaleLine: "Altneuland is built!",
  altFinaleSub: "Every region is a landmark. The dream came true.",
  controls: "Controls",
  shortcuts: "Enter = confirm · Esc = back/pause · R = retry · M = mute",
  level: "Level",
  // region card (Altneuland)
  buildTiers: ["Empty land", "Farm", "Village", "Town", "City", "Landmark"],
  regionLevel: "Build {lv}/5",
  income: "Earns {n} {c} per hour while you're away",
  noIncome: "Build here to earn Support while you're away",
  work: "Work here",
  workSub: "Random challenge · level {lv}",
  build: "Build {name}",
  maxed: "Landmark complete ★",
  cantAfford: "Need {n} more",
  replayFlag: "Replay flag quest",
  workTitle: "Work in {region}",
  workStory: "Earn Support to build the region. Harder levels pay more.",
  // v0.3: missions, perks, generations
  missions: "Missions",
  missionsTitle: "Today's Missions",
  missionsSub: "New missions every day at midnight. Claim each one, then grab the bonus for all three!",
  missionsLocked: "Missions unlock after your first flag.",
  missionText: {
    win: "Win {n} quests", mech: "Win {n} {mech} quests", stars3: "Get ★★★ in any quest", earn: "Earn {n} Support in quests",
    work: "Work {n} times in Altneuland", build: "Build something in any region", collect: "Collect Support from your cities", daily: "Win the Daily Quest"
  },
  missionTextOne: { win: "Win 1 quest", mech: "Win 1 {mech} quest", work: "Work once in Altneuland" },
  claim: "Claim",
  claimed: "Claimed ✓",
  allBonus: "All 3 missions: bonus",
  missionDone: "Mission done: {text}",
  perksBtn: "Herzl's Study",
  perksTitle: "Herzl's Study",
  perksSub: "Permanent upgrades. They stay with you in every Next Generation.",
  perkNames: { orator: "Orator", patrons: "Patrons", stamina: "Stamina", architect: "Architect", diarist: "Diarist" },
  perkDesc: {
    orator: "+{v}% Support from every quest",
    patrons: "+{v}% city income, stores +{h} h more",
    stamina: "+{v} seconds in every quest",
    architect: "−{v}% building costs",
    diarist: "+{v}% mission rewards"
  },
  perkLevel: "Level {lv}/{max}",
  perkBuy: "Upgrade · {c} {n}",
  perkMax: "Maxed ★",
  genChip: "Gen {g} · {title}",
  nextGen: "Next Generation →",
  legacyTitle: "Altneuland is built!",
  legacySub: "Every region is a landmark. Generation {g}, the {title}, made the dream real.",
  legacyStats: [
    ["Days", "days"], ["Quests won", "wins"], ["Support earned", "earned"], ["Flag stars", "stars"]
  ],
  legacyNextTitle: "Pass the dream to Generation {g}: {title}",
  legacyNext: [
    "+{bonus}% Support forever",
    "Quests are harder, and harder quests pay more",
    "Keep your perks, postcards, missions and streak",
    "The map starts empty again, with a golden border"
  ],
  legacyGo: "Start Next Generation",
  legacyLater: "Not yet, keep admiring",
  legacyHall: "Past generations",
  legacyHallRow: "Gen {g} · {title} · built in {days} days",
  newGenToast: "Generation {g} begins! Raise the flag again.",
  mechanicNames: { B: "Journey", P: "Press Rush", D: "Debate Duel", S: "Station Dash" },
  mechanicHelp: {
    B: "↑/↓ or W/S to change lanes. Grab scrolls, dodge obstacles. SHIFT = dash. Grab the magnet and shield!",
    P: "Move the tray with the mouse (or A/D, ←/→). Catch the letters of the word in order. Avoid ink blots!",
    D: "Type the objections before they reach Herzl's podium. Backspace drops the current word.",
    S: "WASD or arrow keys. Grab tickets, dodge the porters and reach the train on the right!"
  },
  keycaps: {
    B: ["↑", "↓", "W", "S", "SHIFT"],
    P: ["Mouse", "A", "D", "←", "→"],
    D: ["Type A–Z", "Backspace"],
    S: ["W", "A", "S", "D", "Arrows"]
  },
  hud: { time: "Time", score: "Score", misses: "Misses", hearts: "Hearts", dash: "Dash", word: "Word", station: "Station", combo: "Combo" },
  wrongLetter: "Wrong!",
  wordDone: "Word +",
  allAboard: "All aboard!",
  quests: {
    1: { title: "The Big Idea", story: "Vienna, 1896: print \"The Jewish State\" before the deadline!" },
    2: { title: "Ticket to Basel", story: "Race across Europe to the First Zionist Congress." },
    3: { title: "Opening Speech", story: "Basel, 1897: answer every doubt in the hall." },
    4: { title: "Fundraiser", story: "Rush through the station to the next meeting." },
    5: { title: "The Newspaper", story: "Print the weekly paper, letter by letter!" },
    6: { title: "The Royal Meeting", story: "1898: answer the objections at the Kaiser's court." },
    7: { title: "Altneuland", story: "Catch the train to finish the novel of the future country." },
    8: { title: "\"If you will it…\"", story: "The final journey: bring the dream all the way south." }
  },
  postcards: {
    1: "In 1896 Herzl published \"The Jewish State\" (Der Judenstaat), laying out his plan.",
    2: "In 1897 Herzl travelled to Basel, Switzerland, for the First Zionist Congress.",
    3: "The First Zionist Congress opened in Basel in 1897, with Herzl leading it.",
    4: "Delegates from many countries gathered in Basel in 1897 to back the idea.",
    5: "\"The Jewish State\" (1896) was a short book, but its idea travelled far.",
    6: "In 1898 Herzl met Kaiser Wilhelm II during the Kaiser's visit to the Land of Israel.",
    7: "In 1902 Herzl published the novel \"Altneuland\" (\"Old New Land\").",
    8: "\"Altneuland\" carries the motto: \"If you will it, it is no dream.\""
  }
};
