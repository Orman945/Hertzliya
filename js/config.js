/* All balance constants and all player-facing text live in this file.
   Change numbers here; no other code edits are needed. */
window.Game = window.Game || {};

Game.CONFIG = {
  version: "0.1.0",            // bump for every playtest build; shown in Settings and logged
  quest: { durationSec: 25, starThresholds: [0.4, 0.7, 0.9] }, // share of par score needed for 1/2/3 stars
  difficulty: {               // multipliers applied per difficulty level 1/2/3
    1: { speed: 1.0, density: 1.0, window: 1.0 },
    2: { speed: 1.3, density: 1.3, window: 0.8 },
    3: { speed: 1.6, density: 1.6, window: 0.65 }
  },
  timing:   { needleBaseSpeed: 0.9, speedUpPerHit: 0.06, goldZoneWidth: 0.22, zoneShrinkPerHit: 0.01, minZoneWidth: 0.06, perfectShare: 0.3, maxMisses: 3, pointsPerHit: 10, perfectBonus: 5 },
  timingDual: { fromDifficulty: 3, keysTop: ["Space", "KeyF"], keysBottom: ["KeyJ"], bottomSpeedFactor: 0.85 },
  dodge:    { lanes: 4, baseScrollSpeed: 320, obstacleEveryMs: 800, scrollEveryMs: 1100, hearts: 3, pointsPerScroll: 10, speedRampPerSec: 6, laneRepeatMs: 140, dashMs: 300, dashCooldownMs: 2500, dashSpeedFactor: 1.6, hitInvulnMs: 700 },
  persuade: { symbols: 4, keys: ["Digit1", "Digit2", "Digit3", "Digit4"], altKeys: ["KeyQ", "KeyW", "KeyE", "KeyR"], spawnEveryMs: 1200, patienceMs: 2800, maxOnScreen: 5, pointsPerConvert: 10, maxMisses: 4 },
  map:      { fillAnimMs: 1500, pulseMs: 1200 },
  daily:    { unlockAfterQuest: 3, difficultyPool: [2, 3] },
  ui:       { stageWidth: 1280, stageHeight: 720, minWindowWidth: 1024, mobileWarnBelowPx: 900, minButtonPx: 40, countdownSec: 3, shakeMs: 220 },
  analytics:{ maxEvents: 2000 },
  debug:    { enabledByQuery: "debug" }, // ?debug=1 shows the debug panel

  // Quest list: fixed order, north to south. mechanic: A = Press, B = Journey, C = Speech
  quests: [
    { id: 1, region: "Galilee",        mechanic: "A", difficulty: 1 },
    { id: 2, region: "Haifa & Carmel", mechanic: "B", difficulty: 1 },
    { id: 3, region: "Jezreel Valley", mechanic: "C", difficulty: 1 },
    { id: 4, region: "Sharon",         mechanic: "B", difficulty: 2 },
    { id: 5, region: "Tel Aviv–Jaffa", mechanic: "A", difficulty: 2 },
    { id: 6, region: "Jerusalem",      mechanic: "C", difficulty: 2 },
    { id: 7, region: "Negev",          mechanic: "A", difficulty: 3 },
    { id: 8, region: "Arava & Eilat",  mechanic: "B", difficulty: 3 }
  ]
};

Game.STRINGS = {
  gameTitle: "If You Will It",
  gameSubtitle: "A Herzl adventure",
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
    "Win short quests from Herzl's life.",
    "Raise the flag over the whole map."
  ],
  introHint: "Click or press Enter",
  mobileTitle: "Best played on a computer",
  mobileText: "This game is made for mouse and keyboard on a desktop or laptop screen.",
  playAnyway: "Play anyway",
  stars: "Stars",
  streak: "Day streak",
  daily: "Daily Quest",
  dailyDone: "Daily done ✓",
  dailyLocked: "Daily unlocks after quest 3",
  dailyBanner: "DAILY QUEST",
  dailyTitle: "Today's Challenge",
  dailyStory: "A new challenge every day. Win it to gild a region in gold!",
  pickGold: "Daily won! Click a won region to give it a gold border.",
  allGold: "Every region is already golden!",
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
  questListTitle: "Quests",
  mapHint: "Click the glowing region (or press Enter) to start the next quest.",
  questWon: "Quest won!",
  questLost: "Not this time…",
  score: "Score",
  newPostcard: "New postcard!",
  finaleLine: "If you will it, it is no dream.",
  finaleSub: "You raised the flag over the whole map!",
  pointHint: "Point at a listener with the mouse",
  controls: "Controls",
  shortcuts: "Enter = confirm · Esc = back/pause · R = retry · M = mute",
  mechanicNames: { A: "Press", B: "Journey", C: "Speech" },
  mechanicHelp: {
    A: "Press SPACE (or click) when the needle is inside the gold zone.",
    A2: "Two bars! SPACE/F for the top bar, J for the bottom bar.",
    B: "↑/↓ or W/S to change lanes. Grab scrolls, dodge obstacles. SHIFT = dash.",
    C: "Point at a listener and press the key that matches their symbol (1–4 or Q/W/E/R)."
  },
  keycaps: {
    A: ["SPACE", "Click"],
    A2: ["SPACE", "F", "J"],
    B: ["↑", "↓", "W", "S", "SHIFT"],
    C: ["Mouse", "1", "2", "3", "4"]
  },
  hud: { time: "Time", score: "Score", misses: "Misses", hearts: "Hearts", dash: "Dash" },
  perfect: "Perfect!",
  hit: "Hit!",
  miss: "Miss",
  quests: {
    1: { title: "The Big Idea", story: "Vienna, 1896: print \"The Jewish State\" before the deadline!" },
    2: { title: "Ticket to Basel", story: "Race across Europe to the First Zionist Congress." },
    3: { title: "Opening Speech", story: "Basel, 1897: win over the delegates." },
    4: { title: "Fundraiser", story: "Collect signatures for the cause on the road." },
    5: { title: "The Newspaper", story: "Print the weekly paper, faster and faster!" },
    6: { title: "The Royal Meeting", story: "1898: make your case to the visiting Kaiser's court." },
    7: { title: "Altneuland", story: "Write the novel that imagines the future country." },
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
