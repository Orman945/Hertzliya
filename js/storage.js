/* Save / load / reset. localStorage key: oyo_herzl_save_v1 */
(function () {
  const KEY = "oyo_herzl_save_v1";

  function randomId() {
    const chars = "abcdefghijkmnpqrstuvwxyz23456789";
    let s = "";
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function fresh(keepPlayer) {
    const regions = {};
    Game.CONFIG.quests.forEach(q => { regions[q.id] = { won: false, stars: 0, gold: false, build: 0 }; });
    return {
      version: 3,
      generation: 1,
      genStartDate: Game.Util.today(),
      genWins: 0,
      perks: {},
      missions: null,
      legacy: [],
      coins: 0,
      totalCoinsEarned: 0,
      lastCollect: Date.now(),
      altFinaleSeen: false,
      regions,
      totalStars: 0,
      postcards: [],
      daily: { lastWinDate: null, streak: 0, bestStreak: 0 },
      settings: { muted: false },
      playerId: (keepPlayer && keepPlayer.playerId) || randomId(),
      firstPlayDate: (keepPlayer && keepPlayer.firstPlayDate) || Game.Util.today(),
      sessions: (keepPlayer && keepPlayer.sessions) || 0,
      seenIntro: false,
      finaleSeen: false
    };
  }

  const Storage = {
    data: null,
    load() {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
      if (d && d.version === 1) {
        // v0.1 save: keep progress, add Altneuland fields
        d.version = 2; d.coins = 0; d.totalCoinsEarned = 0; d.lastCollect = Date.now(); d.altFinaleSeen = false;
      }
      if (d && d.version === 2) {
        // v0.2 save: keep everything, add generations / perks / missions
        d.version = 3; d.generation = 1; d.genStartDate = d.firstPlayDate || Game.Util.today(); d.genWins = 0;
        d.perks = {}; d.missions = null; d.legacy = [];
      }
      if (!d || d.version !== 3) d = fresh();
      // make sure every region exists (CONFIG could have changed)
      Game.CONFIG.quests.forEach(q => {
        if (!d.regions[q.id]) d.regions[q.id] = { won: false, stars: 0, gold: false, build: 0 };
        if (d.regions[q.id].build === undefined) d.regions[q.id].build = 0;
      });
      this.data = d;
      this.recount();
      return d;
    },
    save() {
      this.recount();
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* storage full or blocked */ }
    },
    /* Next Generation: empty map, no coins or buildings; keep perks, postcards, streak, missions, player. */
    nextGeneration() {
      const old = this.data;
      const d = fresh(old);
      d.seenIntro = true;
      d.generation = (old.generation || 1) + 1;
      d.genStartDate = Game.Util.today();
      d.perks = old.perks || {};
      d.missions = old.missions;
      d.postcards = old.postcards;
      d.daily = old.daily;
      d.settings = old.settings;
      d.attempts = old.attempts;
      d.legacy = (old.legacy || []).concat([{ g: old.generation || 1, date: Game.Util.today(),
        days: Game.Util.daysBetween(old.genStartDate || old.firstPlayDate, Game.Util.today()) + 1,
        earned: Math.round(old.totalCoinsEarned || 0), wins: old.genWins || 0 }]);
      d.coins = Game.CONFIG.generations.inheritance;
      d.lastCollect = Date.now();
      this.data = d;
      this.save();
      return d;
    },
    reset() {
      // keep the player id so playtest logs stay linked to the same person
      this.data = fresh(this.data);
      this.data.seenIntro = true;
      this.save();
    },
    recount() {
      let t = 0;
      Object.keys(this.data.regions).forEach(k => { t += this.data.regions[k].stars || 0; });
      this.data.totalStars = t;
    },
    buildTotal() {
      return Object.keys(this.data.regions).reduce((t, k) => t + (this.data.regions[k].build || 0), 0);
    },
    wonCount() {
      return Object.keys(this.data.regions).filter(k => this.data.regions[k].won).length;
    },
    /* the next quest to unlock (lowest id not won), or null if all won */
    nextQuestId() {
      const q = Game.CONFIG.quests.find(q => !this.data.regions[q.id].won);
      return q ? q.id : null;
    },
    isUnlocked(id) {
      const r = this.data.regions[id];
      return r.won || id === this.nextQuestId();
    }
  };

  Game.Storage = Storage;
})();
