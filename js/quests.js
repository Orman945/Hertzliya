/* Quest list (data comes from CONFIG + STRINGS) and Daily Quest logic. */
(function () {
  const Quests = {
    get(id) {
      const q = Game.CONFIG.quests.find(q => q.id === id);
      if (!q) return null;
      const s = Game.STRINGS.quests[id];
      return Object.assign({}, q, { title: s.title, story: s.story, isDaily: false });
    },

    all() { return Game.CONFIG.quests.map(q => this.get(q.id)); },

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
      const mechanics = ["A", "B", "C"];
      const mechanic = mechanics[Math.floor(rnd() * mechanics.length)];
      const pool = Game.CONFIG.daily.difficultyPool;
      const difficulty = pool[Math.floor(rnd() * pool.length)];
      return {
        id: "daily",
        date,
        region: Game.STRINGS.dailyBanner,
        mechanic,
        difficulty,
        title: Game.STRINGS.dailyTitle,
        story: Game.STRINGS.dailyStory,
        isDaily: true
      };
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
