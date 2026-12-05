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
    Game.CONFIG.quests.forEach(q => { regions[q.id] = { won: false, stars: 0, gold: false }; });
    return {
      version: 1,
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
      if (!d || d.version !== 1) d = fresh();
      // make sure every region exists (CONFIG could have changed)
      Game.CONFIG.quests.forEach(q => {
        if (!d.regions[q.id]) d.regions[q.id] = { won: false, stars: 0, gold: false };
      });
      this.data = d;
      this.recount();
      return d;
    },
    save() {
      this.recount();
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* storage full or blocked */ }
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
