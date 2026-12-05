/* Quests (Act I flag quests, Altneuland work quests, Daily Quest) and the Support economy. */
(function () {
  const E = () => Game.CONFIG.economy;

  const Quests = {
    /* Act I flag quest for a region */
    get(id) {
      const q = Game.CONFIG.quests.find(q => q.id === id);
      if (!q) return null;
      const s = Game.STRINGS.quests[id];
      return Object.assign({}, q, { title: s.title, story: s.story, kind: "flag", isDaily: false });
    },
    all() { return Game.CONFIG.quests.map(q => this.get(q.id)); },

    /* ---------- Altneuland ---------- */
    workLevel(id) {
      const q = Game.CONFIG.quests.find(q => q.id === id);
      return q.level + (Game.Storage.data.regions[id].build || 0);
    },
    /* A random mechanic from the pool (never the same one twice in a row for a region). */
    work(id) {
      const q = Game.CONFIG.quests.find(q => q.id === id);
      const pool = Game.CONFIG.workPool;
      this.lastWork = this.lastWork || {};
      let m, tries = 0;
      do { m = pool[Math.floor(Math.random() * pool.length)]; tries++; } while (m === this.lastWork[id] && pool.length > 1 && tries < 10);
      this.lastWork[id] = m;
      const S = Game.STRINGS;
      return {
        id, region: q.region, mechanic: m, level: this.workLevel(id), kind: "work", isDaily: false,
        title: Game.Util.fmt(S.workTitle, { region: q.region }),
        story: S.workStory
      };
    },
    buildCost(id) {
      const lv = Game.Storage.data.regions[id].build || 0;
      if (lv >= E().maxBuild) return null;
      return Math.round(E().costBase * Math.pow(E().costGrowth, lv) * (1 + E().regionCostStep * (id - 1)));
    },
    /* Support coins for a finished quest */
    coinsFor(level, ratio, won) {
      const c = E().coinBase * Math.min(ratio, E().maxRatio) * (1 + E().coinPerLevel * (level - 1));
      return Math.max(1, Math.round(won ? c : c * E().loseShare));
    },
    addCoins(n) {
      const d = Game.Storage.data;
      d.coins += n;
      d.totalCoinsEarned = (d.totalCoinsEarned || 0) + n;
      Game.Storage.save();
    },
    build(id) {
      const d = Game.Storage.data;
      const cost = this.buildCost(id);
      if (cost === null || d.coins < cost || !d.regions[id].won) return false;
      this.collectIdle(true); // bank income at the old rate first
      d.coins -= cost;
      d.regions[id].build += 1;
      Game.Storage.save();
      Game.Analytics.log("building_upgraded", { regionId: id, level: d.regions[id].build, cost, totalBuilt: Game.Storage.buildTotal() });
      return true;
    },
    incomePerHour(id) {
      const lv = id ? (Game.Storage.data.regions[id].build || 0) : Game.Storage.buildTotal();
      return lv * E().idlePerLevelPerHour;
    },
    /* Support waiting to be collected (earned while away, capped) */
    idlePending() {
      const d = Game.Storage.data;
      const hours = Math.min(E().idleCapHours, Math.max(0, (Date.now() - (d.lastCollect || Date.now())) / 3600000));
      return { amount: Math.floor(this.incomePerHour() * hours), hours };
    },
    /* silent = bank without a log line (used before building) */
    collectIdle(silent) {
      const p = this.idlePending();
      const d = Game.Storage.data;
      if (p.amount > 0) {
        d.coins += p.amount;
        d.totalCoinsEarned = (d.totalCoinsEarned || 0) + p.amount;
        if (!silent) Game.Analytics.log("idle_collected", { amount: p.amount, hours: Math.round(p.hours * 100) / 100 });
      }
      // keep the fractional remainder by moving the clock only by the time that paid out
      const rate = this.incomePerHour();
      if (rate > 0 && p.amount > 0 && p.hours < E().idleCapHours) d.lastCollect += p.amount / rate * 3600000;
      else d.lastCollect = Date.now();
      Game.Storage.save();
      return p.amount;
    },

    /* ---------- Daily ---------- */
    dailyUnlocked() {
      return !!Game.Storage.data.regions[Game.CONFIG.daily.unlockAfterQuest].won;
    },
    dailyDoneToday() {
      return Game.Storage.data.daily.lastWinDate === Game.Util.today();
    },
    /* Streak to display: resets to 0 once a day has been missed. */
    currentStreak() {
      const d = Game.Storage.data.daily;
      if (!d.lastWinDate) return 0;
      const gap = Game.Util.daysBetween(d.lastWinDate, Game.Util.today());
      return gap <= 1 ? d.streak : 0;
    },
    /* Same quest for everyone on the same date. */
    daily() {
      const date = Game.Util.today();
      const rnd = Game.Util.seededRandom("herzl-daily-" + date);
      const pool = Game.CONFIG.workPool;
      const mechanic = pool[Math.floor(rnd() * pool.length)];
      const lp = Game.CONFIG.daily.levelPool;
      const level = lp[Math.floor(rnd() * lp.length)];
      return {
        id: "daily", date, region: Game.STRINGS.dailyBanner, mechanic, level, kind: "daily",
        title: Game.STRINGS.dailyTitle, story: Game.STRINGS.dailyStory, isDaily: true
      };
    },
    dailyReward(streak) {
      return Math.round(E().dailyCoins * (1 + E().dailyStreakBonus * Math.min(streak, E().dailyStreakCap)));
    },
    /* Record a daily win. Returns the new streak. */
    recordDailyWin() {
      const d = Game.Storage.data.daily;
      const today = Game.Util.today();
      if (d.lastWinDate === today) return d.streak;
      const gap = d.lastWinDate ? Game.Util.daysBetween(d.lastWinDate, today) : null;
      d.streak = gap === 1 ? d.streak + 1 : 1;
      d.bestStreak = Math.max(d.bestStreak, d.streak);
      d.lastWinDate = today;
      Game.Storage.save();
      return d.streak;
    }
  };

  Game.Quests = Quests;
})();
