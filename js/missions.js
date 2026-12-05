/* Daily missions: 3 small goals per day (same set for everyone on a date), each claimed for Support,
   plus a bonus for finishing all three. Progress is tracked from game events via Missions.track(). */
(function () {
  const M = () => Game.CONFIG.missions;

  const Missions = {
    unlocked() {
      const d = Game.Storage.data;
      return (d.generation || 1) > 1 || !!d.regions[M().unlockAfterQuest].won;
    },

    /* which mission types can appear right now */
    available(def) {
      const need = def.needs;
      if (!need) return true;
      if (need === "anyWon") return Game.Storage.wonCount() > 0;
      if (need === "anyBuilt") return Game.Storage.buildTotal() > 0;
      if (need === "dailyUnlocked") return Game.Quests.dailyUnlocked() && !Game.Quests.dailyDoneToday();
      return true;
    },

    /* today's missions (created on first use each day) */
    today() {
      if (!this.unlocked()) return null;
      const d = Game.Storage.data;
      const date = Game.Util.today();
      if (d.missions && d.missions.date === date) return d.missions;
      const rnd = Game.Util.seededRandom("herzl-missions-" + date);
      const pool = M().pool.filter(def => this.available(def));
      // seeded shuffle, then take the first perDay types
      const order = pool.map(def => ({ def, k: rnd() })).sort((a, b) => a.k - b.k).map(o => o.def);
      const list = order.slice(0, M().perDay).map(def => {
        const m = { type: def.type, n: def.n[Math.floor(rnd() * def.n.length)], p: 0, claimed: false };
        if (def.type === "mech") { const wp = Game.CONFIG.workPool; m.mech = wp[Math.floor(rnd() * wp.length)]; }
        return m;
      });
      d.missions = { date, list, bonusClaimed: false };
      Game.Storage.save();
      Game.Analytics.log("missions_new", { date, types: list.map(m => m.type + ":" + m.n + (m.mech ? ":" + m.mech : "")) });
      return d.missions;
    },

    text(m) {
      const S = Game.STRINGS;
      const one = m.n === 1 && S.missionTextOne[m.type];
      return Game.Util.fmt(one || S.missionText[m.type], { n: m.n, mech: m.mech ? S.mechanicNames[m.mech] : "" });
    },
    done(m) { return m.p >= m.n; },
    rewardMult() { return 1 + Game.Quests.perk("diarist").value * Game.Quests.perkLv("diarist"); },
    reward() { return Math.round(M().reward * this.rewardMult()); },
    bonusReward() { return Math.round(M().allBonus * this.rewardMult()); },

    /* Record a game event. Returns the missions completed by this event (for the results screen). */
    track(event, amount, info) {
      const t = this.today();
      if (!t) return [];
      const fresh = [];
      t.list.forEach(m => {
        if (this.done(m)) return;
        let add = 0;
        if (m.type === event && m.type !== "mech") add = event === "earn" ? amount : 1;
        if (m.type === "mech" && event === "win" && info && info.mechanic === m.mech) add = 1;
        if (!add) return;
        m.p = Math.min(m.n, m.p + add);
        if (this.done(m)) {
          fresh.push(m);
          Game.Analytics.log("mission_complete", { type: m.type, n: m.n, mech: m.mech || null });
        }
      });
      Game.Storage.save();
      return fresh;
    },

    claim(i) {
      const t = this.today();
      const m = t && t.list[i];
      if (!m || m.claimed || !this.done(m)) return 0;
      m.claimed = true;
      const r = this.reward();
      Game.Quests.addCoins(r);
      Game.Analytics.log("mission_claimed", { type: m.type, reward: r });
      return r;
    },
    allClaimed() { const t = this.today(); return !!t && t.list.every(m => m.claimed); },
    claimBonus() {
      const t = this.today();
      if (!t || t.bonusClaimed || !this.allClaimed()) return 0;
      t.bonusClaimed = true;
      const r = this.bonusReward();
      Game.Quests.addCoins(r);
      Game.Analytics.log("mission_bonus", { reward: r });
      return r;
    },
    /* number of things waiting to be claimed (for the button badge) */
    claimable() {
      const t = this.today();
      if (!t) return 0;
      let n = t.list.filter(m => this.done(m) && !m.claimed).length;
      if (this.allClaimed() && !t.bonusClaimed) n++;
      return n;
    },
    progress() {
      const t = this.today();
      return t ? t.list.filter(m => m.claimed).length : 0;
    }
  };

  Game.Missions = Missions;
})();
