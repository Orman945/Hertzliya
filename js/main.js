/* Boot, stage scaling, input routing, mini-game runner and the overall flow. */
(function () {
  const $ = id => document.getElementById(id);
  const CFG = () => Game.CONFIG;
  const UI = Game.UI;

  /* ================= stage scaling ================= */
  let stageScale = 1;
  function fitStage() {
    const W = window.innerWidth, H = window.innerHeight;
    stageScale = Math.min(W / CFG().ui.stageWidth, H / CFG().ui.stageHeight);
    const st = $("stage");
    st.style.transform = "scale(" + stageScale + ")";
    st.style.left = Math.round((W - CFG().ui.stageWidth * stageScale) / 2) + "px";
    st.style.top = Math.round((H - CFG().ui.stageHeight * stageScale) / 2) + "px";
    resizeCanvas();
  }

  const canvas = $("game-canvas");
  const ctx = canvas.getContext("2d");
  let canvasK = 1;
  function resizeCanvas() {
    const k = Math.min(2.5, Math.max(1, stageScale * (window.devicePixelRatio || 1)));
    canvasK = k;
    canvas.width = Math.round(1280 * k);
    canvas.height = Math.round(720 * k);
  }
  function stagePoint(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720 };
  }

  /* ================= mini-game runner ================= */
  const Runner = {
    quest: null, mech: null, state: "idle",
    timeLeft: 0, countdown: 0, lastCount: 0, floats: [], shakeT: 0, startT: 0, playMs: 0, keyPresses: 0, clicks: 0,

    helpKey(q) { return q.mechanic; },

    start(quest) {
      const api = {
        sfx: n => Game.Audio.play(n),
        shake: () => { this.shakeT = CFG().ui.shakeMs; },
        float: (text, x, y, color) => this.floats.push({ text, x, y, color, t: 0 })
      };
      this.quest = quest;
      this.mech = Game.Mechanics[quest.mechanic](quest, api);
      this.par = this.mech.par();
      this.timeLeft = CFG().quest.durationSec + Game.Quests.bonusSeconds();
      this.countdown = CFG().ui.countdownSec;
      this.lastCount = -1;
      this.floats = []; this.shakeT = 0; this.playMs = 0; this.keyPresses = 0; this.clicks = 0;
      this.state = "countdown";
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      UI.showPause(false);
      UI.show("game");
      UI.showCountdown(Math.ceil(this.countdown), quest, this.helpKey(quest));

      const d = Game.Storage.data;
      d.attempts = d.attempts || {};
      const key = quest.isDaily ? "daily-" + quest.date : quest.kind === "work" ? "work-" + quest.id : String(quest.id);
      d.attempts[key] = (d.attempts[key] || 0) + 1;
      Game.Storage.save();
      Game.Analytics.log("quest_start", { questId: quest.id, kind: quest.kind, mechanic: quest.mechanic, level: quest.level, isDaily: quest.isDaily, attemptNumber: d.attempts[key] });
      if (Game.Debug) Game.Debug.onQuestStart(quest);
    },

    update(dt) {
      if (this.state === "countdown") {
        this.countdown -= dt;
        const n = Math.ceil(this.countdown);
        if (n !== this.lastCount && n > 0) { Game.Audio.play("count"); this.lastCount = n; }
        UI.showCountdown(Math.max(1, n), this.quest, this.helpKey(this.quest));
        if (this.countdown <= 0) {
          this.state = "playing";
          UI.showCountdown(null);
          Game.Audio.play("go");
        }
      } else if (this.state === "playing") {
        this.timeLeft -= dt;
        this.playMs += dt * 1000;
        this.mech.update(dt);
        if (this.timeLeft <= 0 || this.mech.over) this.finish("auto");
      }
      if (this.state === "playing" || this.state === "countdown") {
        this.floats.forEach(f => { f.t += dt; f.y -= 50 * dt; });
        this.floats = this.floats.filter(f => f.t < 0.9);
        this.shakeT = Math.max(0, this.shakeT - dt * 1000);
      }
    },

    draw(time) {
      if (!this.mech) return;
      ctx.setTransform(canvasK, 0, 0, canvasK, 0, 0);
      if (this.shakeT > 0) {
        const a = 7 * (this.shakeT / CFG().ui.shakeMs);
        ctx.translate(Game.Util.rand(-a, a), Game.Util.rand(-a, a));
      }
      this.mech.draw(ctx, time);
      ctx.textAlign = "center";
      this.floats.forEach(f => {
        ctx.globalAlpha = Math.max(0, 1 - f.t / 0.9);
        ctx.font = "800 28px Rubik, system-ui, sans-serif";
        ctx.lineWidth = 5; ctx.strokeStyle = "#ffffff"; ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      });
      ctx.globalAlpha = 1;
      UI.setHud(this.quest, this.timeLeft, this.mech.score, this.mech.hud());
    },

    pause() {
      if (this.state !== "playing" && this.state !== "countdown") return;
      this.prevState = this.state;
      this.state = "paused";
      if (this.mech.clearInput) this.mech.clearInput();
      UI.showPause(true);
    },
    resume() {
      if (this.state !== "paused") return;
      this.state = this.prevState || "playing";
      UI.showPause(false);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    },

    forceWin() {
      if (!this.mech || (this.state !== "playing" && this.state !== "countdown")) return;
      this.mech.score = Math.ceil(this.par);
      this.finish("auto");
    },

    /* how = "auto" (timer / misses / hearts) or "quit" */
    finish(how) {
      if (this.state === "ended") return;
      this.state = "ended";
      UI.showPause(false);
      UI.showCountdown(null);
      const q = this.quest, m = this.mech;
      const ratio = Math.min(1, m.score / this.par);
      let stars = 0;
      CFG().quest.starThresholds.forEach(t => { if (ratio >= t) stars++; });
      if (how === "quit") stars = 0;
      const won = how !== "quit" && stars >= 1;
      const rawRatio = m.score / this.par;
      const coins = how === "quit" ? 0 : Game.Quests.coinsFor(q.level, rawRatio, won);
      Game.Analytics.log("quest_end", {
        questId: q.id, kind: q.kind, result: how === "quit" ? "quit" : won ? "win" : "lose",
        score: m.score, maxScore: Math.round(this.par), stars, coins, durationMs: Math.round(this.playMs),
        misses: m.misses, heartsLeft: m.hearts, keyPresses: this.keyPresses, clicks: this.clicks, dashesUsed: m.stats.dashesUsed,
        mechanic: q.mechanic, level: q.level, isDaily: q.isDaily
      });
      if (how === "quit") { App.toMap(q.kind === "work" ? { regionId: q.id } : null); return; }
      App.onQuestEnd({ quest: q, won, stars, score: m.score, ratio, coins });
    }
  };

  /* ================= app flow ================= */
  const App = {
    introIndex: 0,
    pending: null,      // what to animate when we get back to the map
    lastQuest: null,

    boot() {
      Game.Storage.load();
      const d = Game.Storage.data;
      d.sessions = (d.sessions || 0) + 1;
      Game.Storage.save();
      Game.Analytics.log("session_start", {
        sessions: d.sessions,
        daysSinceFirstPlay: Game.Util.daysBetween(d.firstPlayDate, Game.Util.today()),
        windowSize: window.innerWidth + "x" + window.innerHeight,
        browser: Game.Util.browser(),
        isTouchDevice: Game.Util.isTouchDevice(),
        version: CFG().version
      });

      UI.fillStatic();
      UI.drawTitleArt();
      Game.Map.mount($("map-area"), {
        onClick: id => this.onRegionClick(id),
        onHover: id => { Game.Map.highlight(id); UI.highlightRow(id); }
      });
      this.bindButtons();
      this.bindInput();
      fitStage();
      window.addEventListener("resize", fitStage);

      // touch device or narrow window: friendly notice
      const small = window.innerWidth < CFG().ui.mobileWarnBelowPx || Game.Util.isTouchDevice();
      if (small && !sessionStorage.getItem("oyo_herzl_anyway")) $("mobile-overlay").hidden = false;

      // keep the "Collect" button fresh while the map is open
      setInterval(() => { if (UI.current === "map") UI.updateCollect(); }, 20000);
      UI.show("title");
      if (Game.Util.debug && Game.Debug) Game.Debug.init(this, Runner);
      requestAnimationFrame(loop);
    },

    bindButtons() {
      const click = (id, fn) => $(id).addEventListener("click", e => { Game.Audio.play("click"); fn(e); });
      click("btn-play", () => this.play());
      click("btn-intro-next", e => { e.stopPropagation(); this.introNext(); });
      click("btn-intro-skip", e => { e.stopPropagation(); Game.Analytics.log("intro_skipped", { panel: this.introIndex }); this.endIntro(); });
      document.querySelector("#screen-intro .intro-box").addEventListener("click", () => this.introNext());
      click("btn-card-back", () => UI.closeCard());
      click("btn-reg-back", () => UI.closeCard());
      click("btn-reg-work", () => this.startWork(UI.regionId));
      click("btn-reg-build", () => this.buildRegion(UI.regionId));
      click("btn-reg-replay", () => { const id = UI.regionId; this.openQuest(id); });
      click("btn-collect", () => this.collect());
      click("btn-missions", () => this.openMissions());
      click("btn-perks", () => this.openPerks());
      click("btn-mis-back", () => UI.closeCard());
      click("btn-perk-back", () => UI.closeCard());
      click("btn-nextgen", () => this.showLegacy());
      click("btn-legacy-go", () => this.nextGeneration());
      click("btn-legacy-later", () => this.toMap());
      click("btn-card-start", () => this.startCurrentCard());
      click("btn-daily", () => this.openDaily());
      click("btn-album", () => { UI.renderAlbum(); UI.show("album"); });
      click("btn-settings", () => { this.resetArmed = false; UI.renderSettings(); UI.show("settings"); });
      click("btn-album-back", () => this.toMap());
      click("btn-settings-back", () => this.toMap());
      click("btn-pause", () => Runner.pause());
      click("btn-resume", () => Runner.resume());
      click("btn-quit", () => Runner.finish("quit"));
      click("btn-retry", () => this.retry());
      click("btn-continue", () => this.continueFromResults());
      click("btn-mute", () => { Game.Audio.toggleMute(); UI.renderSettings(); });
      click("btn-export", () => { Game.Analytics.exportLog(); UI.renderSettings(Game.STRINGS.exportDone); });
      click("btn-reset", () => {
        if (!this.resetArmed) { this.resetArmed = true; $("btn-reset").textContent = Game.STRINGS.resetConfirm; return; }
        this.resetArmed = false;
        Game.Storage.reset();
        Game.Analytics.log("settings_reset", {});
        Game.Map.pickMode = false;
        UI.renderSettings(Game.STRINGS.resetDone);
      });
      click("btn-play-anyway", () => { $("mobile-overlay").hidden = true; sessionStorage.setItem("oyo_herzl_anyway", "1"); });
    },

    bindInput() {
      window.addEventListener("pointerdown", () => Game.Audio.unlock(), { once: true });
      window.addEventListener("keydown", e => this.onKey(e));
      window.addEventListener("keyup", e => { if (Runner.state === "playing") Runner.mech.keyup(e.code, e); });
      canvas.addEventListener("mousemove", e => { if (Runner.mech) { const p = stagePoint(e); Runner.mech.mousemove(p.x, p.y); } });
      canvas.addEventListener("mousedown", e => {
        if (Runner.state !== "playing" || e.button !== 0) return;
        const p = stagePoint(e);
        Runner.clicks++;
        Runner.mech.mousedown(p.x, p.y);
      });
      document.addEventListener("visibilitychange", () => { if (document.hidden) Runner.pause(); });
      window.addEventListener("blur", () => Runner.pause());
    },

    onKey(e) {
      Game.Audio.unlock();
      const code = e.code;
      const scr = UI.current;
      const onButton = document.activeElement && document.activeElement.tagName === "BUTTON";
      if (!$("mobile-overlay").hidden) return;

      if (code === "KeyM" && scr !== "game") {
        // M toggles mute (not during a mini-game: Debate Duel uses every letter)
        Game.Audio.toggleMute();
        if (scr === "settings") UI.renderSettings();
        return;
      }

      if (scr === "game") {
        if (code === "Escape") { e.preventDefault(); Runner.state === "paused" ? Runner.resume() : Runner.pause(); return; }
        if (Runner.state === "paused") { if (code === "Enter" && !onButton) Runner.resume(); return; }
        if (Runner.state === "playing") {
          if (!e.repeat) Runner.keyPresses++;
          if (Runner.mech.keydown(code, e)) e.preventDefault();
        } else if (["Space", "ArrowUp", "ArrowDown"].indexOf(code) >= 0) e.preventDefault();
        return;
      }

      if (code === "Enter" && onButton) return; // let the focused button handle it
      if (scr === "title" && code === "Enter") { this.play(); return; }
      if (scr === "intro") {
        if (code === "Enter" || code === "Space") { e.preventDefault(); this.introNext(); }
        if (code === "Escape") { Game.Analytics.log("intro_skipped", { panel: this.introIndex }); this.endIntro(); }
        return;
      }
      if (scr === "map") {
        if (code === "Escape") {
          if (UI.cardOpen() || UI.regionOpen() || UI.subOpen()) UI.closeCard();
          else if (Game.Map.pickMode) this.setPickMode(false);
          return;
        }
        if (code === "Enter") {
          if (UI.cardOpen()) this.startCurrentCard();
          else if (UI.regionOpen()) this.startWork(UI.regionId);
          else if (UI.subOpen()) return;
          else { const n = Game.Storage.nextQuestId(); if (n && !Game.Map.pickMode) this.openQuest(n); }
        }
        return;
      }
      if (scr === "results") {
        if (performance.now() - UI.shownAt < 700) return;
        if (code === "Enter" || code === "Escape") this.continueFromResults();
        if (code === "KeyR") this.retry();
        return;
      }
      if ((scr === "album" || scr === "settings") && code === "Escape") this.toMap();
      if (scr === "legacy" && code === "Escape" && performance.now() - UI.shownAt > 700) this.toMap();
    },

    /* ---------- title + intro ---------- */
    play() {
      if (!Game.Storage.data.seenIntro) { this.introIndex = 0; UI.renderIntro(0); UI.show("intro"); }
      else this.toMap();
    },
    introNext() {
      this.introIndex++;
      if (this.introIndex >= Game.STRINGS.intro.length) this.endIntro();
      else UI.renderIntro(this.introIndex);
    },
    endIntro() {
      Game.Storage.data.seenIntro = true;
      Game.Storage.save();
      this.toMap();
    },

    /* ---------- map ---------- */
    toMap(opts) {
      UI.closeCard();
      this.refreshMap();
      UI.show("map");
      this.setFinaleText();
      const p = this.pending || opts || null;
      this.pending = null;
      if (p && p.regionId) UI.openRegion(p.regionId);
      if (p && p.fillId) {
        Game.Map.refresh(p.fillId);
        setTimeout(() => {
          Game.Audio.play("flag");
          Game.Map.animateFill(p.fillId, () => {
            Game.Analytics.log("region_filled", { regionId: p.fillId, totalRegionsWon: Game.Storage.wonCount() });
            if (Game.Storage.wonCount() === CFG().quests.length && !Game.Storage.data.finaleSeen) this.finale();
          });
        }, 250);
      }
      if (p && p.pickGold) this.setPickMode(true);
    },

    refreshMap() {
      Game.Map.refresh();
      const d = Game.Storage.data;
      const allGold = CFG().quests.every(q => d.regions[q.id].gold);
      Game.Map.svg.classList.toggle("golden", allGold);
      Game.Map.svg.classList.toggle("legacy", Game.Quests.gen() > 1);
      UI.renderPanel({
        onSelect: id => this.onRegionClick(id),
        onHover: id => { Game.Map.highlight(id); UI.highlightRow(id); }
      });
    },

    setFinaleText() {
      const allWon = Game.Storage.wonCount() === CFG().quests.length;
      const allBuilt = Game.Storage.buildTotal() >= CFG().quests.length * CFG().economy.maxBuild;
      Game.Map.showFinale(allWon);
      document.querySelector(".finale-line").textContent = allBuilt ? Game.STRINGS.altFinaleLine : Game.STRINGS.finaleLine;
      document.querySelector(".finale-sub").textContent = allBuilt ? Game.STRINGS.altFinaleSub : Game.STRINGS.finaleSub;
      $("finale-text").classList.toggle("show", allWon);
      $("map-area").classList.toggle("with-finale", allWon); // shrink the map so the banner never covers Eilat
    },

    finale() {
      Game.Storage.data.finaleSeen = true;
      Game.Storage.save();
      this.setFinaleText();
      Game.Audio.play("win");
      UI.confetti(4000);
    },

    /* ---------- Altneuland ---------- */
    startWork(id) {
      if (!id || !Game.Storage.data.regions[id].won) return;
      const q = Game.Quests.work(id);
      this.lastQuest = q;
      Runner.start(q);
    },
    buildRegion(id) {
      if (!id) return;
      if (!Game.Quests.build(id)) return;
      Game.Missions.track("build", 1);
      Game.Audio.play("flag");
      this.refreshMap();
      UI.openRegion(id);
      UI.confetti(1200);
      const d = Game.Storage.data;
      if (Game.Storage.buildTotal() >= CFG().quests.length * CFG().economy.maxBuild && !d.altFinaleSeen) {
        d.altFinaleSeen = true;
        Game.Storage.save();
        Game.Analytics.log("altneuland_complete", { totalCoinsEarned: d.totalCoinsEarned, sessions: d.sessions, generation: Game.Quests.gen(), daysSinceFirstPlay: Game.Util.daysBetween(d.firstPlayDate, Game.Util.today()) });
        this.setFinaleText();
        Game.Audio.play("win");
        UI.confetti(1600);
        setTimeout(() => { if (UI.current === "map") this.showLegacy(); }, 1600);
      }
    },

    /* ---------- generations ---------- */
    showLegacy() {
      if (!Game.Quests.altComplete()) return;
      UI.renderLegacy();
      UI.show("legacy");
      Game.Audio.play("win");
      UI.confetti(5000);
    },
    nextGeneration() {
      if (!Game.Quests.altComplete()) return;
      const old = Game.Storage.data;
      Game.Analytics.log("generation_started", { from: old.generation || 1, to: (old.generation || 1) + 1, totalCoinsEarned: Math.round(old.totalCoinsEarned || 0), genWins: old.genWins || 0 });
      Game.Storage.nextGeneration();
      Game.Map.pickMode = false;
      this.toMap();
      Game.Audio.play("flag");
      UI.confetti(2500);
      const banner = $("pick-banner");
      banner.textContent = Game.Util.fmt(Game.STRINGS.newGenToast, { g: Game.Quests.gen() });
      banner.hidden = false;
      setTimeout(() => { if (!Game.Map.pickMode) banner.hidden = true; }, 4000);
    },

    /* ---------- missions + perks ---------- */
    openMissions() {
      if (!Game.Missions.today()) return;
      UI.openMissions(i => {
        const n = i === "bonus" ? Game.Missions.claimBonus() : Game.Missions.claim(i);
        if (n > 0) { Game.Audio.play("perfect"); UI.confetti(900); }
        this.refreshMap();
        this.openMissions();
      });
    },
    openPerks() {
      UI.openPerks(id => {
        if (Game.Quests.buyPerk(id)) { Game.Audio.play("flag"); UI.confetti(900); }
        this.refreshMap();
        this.openPerks();
      });
    },
    collect() {
      const n = Game.Quests.collectIdle();
      if (n > 0) { Game.Audio.play("perfect"); Game.Missions.track("collect", 1); }
      this.refreshMap();
      if (UI.regionId) UI.openRegion(UI.regionId);
    },

    setPickMode(on) {
      const d = Game.Storage.data;
      const anyPickable = CFG().quests.some(q => d.regions[q.id].won && !d.regions[q.id].gold);
      Game.Map.pickMode = on && anyPickable;
      const banner = $("pick-banner");
      if (on) {
        banner.textContent = anyPickable ? Game.STRINGS.pickGold : Game.STRINGS.allGold;
        banner.hidden = false;
        if (!anyPickable) setTimeout(() => { banner.hidden = true; }, 2500);
      } else banner.hidden = true;
      Game.Map.refresh();
    },

    onRegionClick(id) {
      const d = Game.Storage.data;
      if (Game.Map.pickMode) {
        if (d.regions[id].won && !d.regions[id].gold) {
          d.regions[id].gold = true;
          Game.Storage.save();
          Game.Audio.play("perfect");
          this.setPickMode(false);
          this.refreshMap();
        }
        return;
      }
      if (!Game.Storage.isUnlocked(id)) return;
      if (d.regions[id].won) UI.openRegion(id);
      else this.openQuest(id);
    },

    openQuest(id) {
      this.cardQuest = Game.Quests.get(id);
      UI.openCard(this.cardQuest);
      Game.Map.highlight(id);
    },
    openDaily() {
      if (!Game.Quests.dailyUnlocked() || Game.Quests.dailyDoneToday()) return;
      this.cardQuest = Game.Quests.daily();
      UI.openCard(this.cardQuest);
    },
    startCurrentCard() {
      if (!this.cardQuest) return;
      this.lastQuest = this.cardQuest;
      Runner.start(this.cardQuest);
    },

    /* ---------- results ---------- */
    onQuestEnd(res) {
      const q = res.quest;
      const d = Game.Storage.data;
      res.questId = q.id;
      res.newPostcard = false;
      // keep a pending flag animation if the player retried right after a first win
      const pending = this.pending || {};
      if (res.coins) Game.Quests.addCoins(res.coins);
      if (q.kind === "work") pending.regionId = q.id;
      if (res.won) {
        Game.Audio.play("win");
        if (q.isDaily) {
          if (!Game.Quests.dailyDoneToday()) {
            const streak = Game.Quests.recordDailyWin();
            res.dailyBonus = Game.Quests.dailyReward(streak);
            Game.Quests.addCoins(res.dailyBonus);
            Game.Analytics.log("daily_win", { date: q.date, streak, bonus: res.dailyBonus });
            pending.pickGold = true;
          }
        } else if (q.kind === "flag") {
          const r = d.regions[q.id];
          const first = !r.won;
          r.won = true;
          r.stars = Math.max(r.stars, res.stars);
          if (first) {
            res.coins += CFG().economy.firstFlagBonus;
            Game.Quests.addCoins(CFG().economy.firstFlagBonus);
            if (d.postcards.indexOf(q.id) < 0) d.postcards.push(q.id);
            res.newPostcard = true;
            pending.fillId = q.id;
          }
          Game.Storage.save();
        }
      } else {
        Game.Audio.play("lose");
      }
      // daily missions + generation stats
      const done = [];
      if (res.won) {
        d.genWins = (d.genWins || 0) + 1;
        done.push.apply(done, Game.Missions.track("win", 1, { mechanic: q.mechanic }));
        if (res.stars === 3) done.push.apply(done, Game.Missions.track("stars3", 1));
        if (res.dailyBonus) done.push.apply(done, Game.Missions.track("daily", 1));
      }
      if (q.kind === "work") done.push.apply(done, Game.Missions.track("work", 1));
      const earned = (res.coins || 0) + (res.dailyBonus || 0);
      if (earned > 0) done.push.apply(done, Game.Missions.track("earn", earned));
      res.missionsDone = done;
      Game.Storage.save();
      this.pending = (pending.fillId || pending.pickGold || pending.regionId) ? pending : null;
      UI.renderResults(res);
      UI.show("results");
    },
    continueFromResults() { this.toMap(); },
    retry() {
      if (!this.lastQuest) return;
      // retrying a won daily the same day is allowed but does not count again;
      // a pending flag animation is kept for when the player returns to the map
      Runner.start(this.lastQuest);
    }
  };

  /* ================= main loop ================= */
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (UI.current === "game") {
      Runner.update(dt);
      if (UI.current === "game") Runner.draw(now / 1000);
    }
    if (Game.Debug && Game.Debug.active) Game.Debug.tick(dt);
    requestAnimationFrame(loop);
  }

  Game.App = App;
  Game.Runner = Runner;
  window.addEventListener("DOMContentLoaded", () => App.boot());
})();
