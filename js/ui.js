/* Screen switching and DOM rendering for title, intro, map panel, quest card, results, album, settings. */
(function () {
  const $ = id => document.getElementById(id);
  const S = () => Game.STRINGS;

  function keycaps(container, keys) {
    container.innerHTML = "";
    keys.forEach(k => {
      const span = document.createElement("span");
      span.className = "keycap";
      span.textContent = k;
      container.appendChild(span);
    });
  }

  /* Small original SVG illustration for a postcard, based on the quest's mechanic. */
  function postcardArt(mechanic) {
    let icon = "";
    if (mechanic === "P") {
      icon = '<rect x="30" y="40" width="40" height="34" fill="#1E2A3A"/><rect x="26" y="30" width="48" height="8" fill="#1E2A3A"/>' +
        '<rect x="36" y="58" width="28" height="4" fill="#fff"/><rect x="40" y="76" width="30" height="3" fill="#fff"/><rect x="42" y="80" width="30" height="3" fill="#fff"/>';
    } else if (mechanic === "B") {
      icon = '<rect x="22" y="44" width="56" height="22" rx="6" fill="#7b3f1d"/><circle cx="34" cy="70" r="9" fill="#1E2A3A"/><circle cx="66" cy="70" r="9" fill="#1E2A3A"/>' +
        '<circle cx="50" cy="32" r="8" fill="#F1C9A5"/><rect x="40" y="20" width="20" height="6" fill="#111"/>';
    } else if (mechanic === "S") {
      icon = '<rect x="14" y="30" width="72" height="40" rx="8" fill="#0038B8"/><rect x="22" y="38" width="14" height="14" fill="#cfe3f5"/><rect x="43" y="38" width="14" height="14" fill="#cfe3f5"/><rect x="64" y="38" width="14" height="14" fill="#cfe3f5"/>' +
        '<circle cx="30" cy="74" r="7" fill="#1E2A3A"/><circle cx="70" cy="74" r="7" fill="#1E2A3A"/><rect x="40" y="18" width="20" height="10" rx="3" fill="#E8B829"/>';
    } else {
      icon = '<rect x="20" y="22" width="60" height="38" rx="10" fill="#fff" stroke="#1E2A3A" stroke-width="3"/><path d="M40 60 L36 72 L52 60 Z" fill="#fff" stroke="#1E2A3A" stroke-width="3"/>' +
        '<circle cx="36" cy="41" r="5" fill="#0038B8"/><circle cx="50" cy="41" r="5" fill="#0038B8"/><circle cx="64" cy="41" r="5" fill="#0038B8"/>';
    }
    return '<svg class="pc-art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<rect width="100" height="100" fill="#F2E3C6"/><rect y="6" width="100" height="7" fill="#0038B8"/><rect y="87" width="100" height="7" fill="#0038B8"/>' +
      icon + "</svg>";
  }

  /* Original SVG skyline for each Altneuland build level (0 = empty land … 5 = landmark) */
  function buildingArt(lv) {
    const house = (x, w, h, col, roof) => '<rect x="' + x + '" y="' + (130 - h) + '" width="' + w + '" height="' + h + '" fill="' + col + '" stroke="#1E2A3A" stroke-width="2"/>' +
      (roof ? '<path d="M' + (x - 4) + ' ' + (130 - h) + ' L' + (x + w / 2) + ' ' + (130 - h - 16) + ' L' + (x + w + 4) + ' ' + (130 - h) + ' Z" fill="#b5523b" stroke="#1E2A3A" stroke-width="2"/>' : "") +
      '<rect x="' + (x + w / 2 - 5) + '" y="' + (118) + '" width="10" height="12" fill="#1E2A3A"/>';
    const tower = (x, w, h, col) => {
      let t = '<rect x="' + x + '" y="' + (130 - h) + '" width="' + w + '" height="' + h + '" fill="' + col + '" stroke="#1E2A3A" stroke-width="2"/>';
      for (let yy = 130 - h + 8; yy < 120; yy += 14) for (let xx = x + 5; xx < x + w - 6; xx += 11) t += '<rect x="' + xx + '" y="' + yy + '" width="6" height="7" fill="#cfe3f5"/>';
      return t;
    };
    let g = '<rect width="300" height="160" fill="#cfe6f3"/><circle cx="262" cy="30" r="16" fill="#ffe08a"/>' +
      '<rect y="128" width="300" height="32" fill="' + (lv >= 1 ? "#8fbf7c" : "#e4cfa6") + '"/>';
    if (lv === 0) {
      g += '<line x1="150" y1="128" x2="150" y2="70" stroke="#1E2A3A" stroke-width="3"/><rect x="150" y="70" width="44" height="30" fill="#fff" stroke="#1E2A3A" stroke-width="2"/>' +
        '<rect x="150" y="75" width="44" height="4" fill="#0038B8"/><rect x="150" y="91" width="44" height="4" fill="#0038B8"/>';
    }
    if (lv >= 1) {
      for (let i = 0; i < 6; i++) g += '<rect x="' + (10 + i * 14) + '" y="132" width="9" height="24" fill="#5f9a4c"/>';
      g += house(110, 46, 34, "#c9814b", true);
      g += '<circle cx="190" cy="112" r="14" fill="#5f9a4c"/><rect x="187" y="118" width="6" height="12" fill="#6b4a2f"/>';
    }
    if (lv >= 2) { g += house(200, 36, 30, "#f2e3c6", true) + house(244, 34, 26, "#e9d3a8", true); }
    if (lv >= 3) { g += tower(60, 34, 62, "#f2e3c6") + '<circle cx="77" cy="80" r="8" fill="#fff" stroke="#1E2A3A" stroke-width="2"/>'; }
    if (lv >= 4) { g += tower(16, 36, 92, "#d9dee6") + tower(160, 30, 80, "#e6dccb") + tower(270, 26, 70, "#d9dee6"); }
    if (lv >= 5) {
      g += '<rect x="120" y="58" width="40" height="72" fill="#f2e3c6" stroke="#1E2A3A" stroke-width="2"/>' +
        '<path d="M116 58 A24 24 0 0 1 164 58 Z" fill="#E8B829" stroke="#1E2A3A" stroke-width="2"/>' +
        '<line x1="140" y1="34" x2="140" y2="14" stroke="#1E2A3A" stroke-width="2"/><rect x="140" y="14" width="22" height="14" fill="#fff" stroke="#1E2A3A" stroke-width="1.5"/>' +
        '<rect x="140" y="16" width="22" height="2.5" fill="#0038B8"/><rect x="140" y="23" width="22" height="2.5" fill="#0038B8"/>';
    }
    return '<svg viewBox="0 0 300 160" aria-hidden="true">' + g + "</svg>";
  }

  function postcardHTML(id, unlocked) {
    const q = Game.Quests.get(id);
    return postcardArt(q.mechanic) +
      '<div><div class="pc-tag">' + q.region + "</div>" +
      '<div class="pc-title">' + (unlocked ? q.title : "? ? ?") + "</div>" +
      '<div class="pc-fact">' + (unlocked ? S().postcards[id] : S().locked) + "</div></div>";
  }

  const UI = {
    current: null,

    show(name) {
      document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
      $("screen-" + name).classList.add("active");
      this.current = name;
      Game.Analytics.log("screen_view", { screen: name });
      // focus the main action so Enter / Tab work immediately
      const focusMap = { title: "btn-play", intro: "btn-intro-next", results: "btn-continue", album: "btn-album-back", settings: "btn-settings-back", legacy: "btn-legacy-go" };
      // results: wait a moment so a player still mashing Space/Enter does not skip the results
      this.shownAt = performance.now();
      const delay = name === "results" || name === "legacy" ? 700 : 30;
      if (focusMap[name]) setTimeout(() => { const b = $(focusMap[name]); if (b && !b.hidden && this.current === name) b.focus({ preventScroll: true }); }, delay);
    },

    fillStatic() {
      const s = S();
      $("title-name").textContent = s.gameTitle;
      $("title-sub").textContent = s.gameSubtitle;
      $("btn-play").textContent = s.play;
      $("title-shortcuts").textContent = s.shortcuts;
      $("title-studio").textContent = s.studio;
      $("btn-intro-skip").textContent = s.skip;
      $("btn-intro-next").textContent = s.next;
      $("intro-hint").textContent = s.introHint;
      $("panel-title-text").textContent = s.gameTitle;
      $("missions-label").textContent = s.missions;
      $("btn-perks").textContent = s.perksBtn;
      $("btn-nextgen").textContent = s.nextGen;
      $("btn-mis-back").textContent = s.back;
      $("btn-perk-back").textContent = s.back;
      $("mis-title").textContent = s.missionsTitle;
      $("mis-sub").textContent = s.missionsSub;
      $("perk-title").textContent = s.perksTitle;
      $("perk-sub").textContent = s.perksSub;
      $("btn-legacy-go").textContent = s.legacyGo;
      $("btn-legacy-later").textContent = s.legacyLater;
      $("quest-list-title").textContent = s.questListTitle;
      $("map-hint").textContent = s.mapHint;
      $("btn-card-back").textContent = s.back;
      $("btn-card-start").textContent = s.start;
      $("btn-reg-back").textContent = s.back;
      $("btn-reg-replay").textContent = s.replayFlag;
      $("btn-album").textContent = s.album;
      $("btn-settings").textContent = s.settings;
      $("hud-time-label").textContent = s.hud.time;
      $("hud-score-label").textContent = s.hud.score;
      $("pause-title").textContent = s.paused;
      $("btn-quit").textContent = s.quit;
      $("btn-resume").textContent = s.resume;
      $("btn-retry").textContent = s.retry;
      $("btn-continue").textContent = s.continue;
      $("btn-album-back").textContent = s.back;
      $("album-title").textContent = s.album;
      $("btn-settings-back").textContent = s.back;
      $("settings-title").textContent = s.settings;
      $("btn-export").textContent = s.exportLog;
      $("settings-shortcuts").textContent = s.shortcuts;
      $("mobile-title").textContent = s.mobileTitle;
      $("mobile-text").textContent = s.mobileText;
      $("btn-play-anyway").textContent = s.playAnyway;
      document.querySelector(".finale-line").textContent = s.finaleLine;
      document.querySelector(".finale-sub").textContent = s.finaleSub;
      document.documentElement.style.setProperty("--pulse", Game.CONFIG.map.pulseMs + "ms");
    },

    /* ---------- intro ---------- */
    renderIntro(i) {
      $("intro-text").textContent = S().intro[i];
      $("intro-text").style.animation = "none"; void $("intro-text").offsetWidth; $("intro-text").style.animation = "";
      $("intro-dots").innerHTML = S().intro.map((_, k) => '<span class="' + (k === i ? "on" : "") + '"></span>').join("");
    },

    /* ---------- map panel ---------- */
    renderPanel(handlers) {
      const d = Game.Storage.data;
      const s = S();
      $("hud-stars").textContent = "★ " + d.totalStars + "/" + Game.CONFIG.quests.length * 3;
      $("hud-coins").textContent = s.coin + " " + Math.floor(d.coins).toLocaleString();
      $("hud-streak").textContent = "🔥 " + Game.Quests.currentStreak();
      this.updateCollect();
      const daily = $("btn-daily");
      if (!Game.Quests.dailyUnlocked()) { daily.textContent = s.dailyLocked; daily.disabled = true; daily.classList.remove("glow"); }
      else if (Game.Quests.dailyDoneToday()) { daily.textContent = s.dailyDone; daily.disabled = true; daily.classList.remove("glow"); }
      else { daily.textContent = s.daily; daily.disabled = false; daily.classList.add("glow"); }
      $("alt-progress").textContent = Game.Util.fmt(s.altProgress, { n: Game.Storage.buildTotal(), max: Game.CONFIG.quests.length * Game.CONFIG.economy.maxBuild });
      const complete = Game.Quests.altComplete();
      $("alt-progress").hidden = complete;
      $("btn-nextgen").hidden = !complete;
      const g = Game.Quests.gen();
      $("gen-chip").textContent = Game.Util.fmt(s.genChip, { g, title: Game.Quests.genTitle(g) });
      $("gen-chip").className = "gen-chip gen-" + Math.min(6, g);
      this.updateMissionBadge();

      const list = $("quest-list");
      list.innerHTML = "";
      const next = Game.Storage.nextQuestId();
      Game.Quests.all().forEach(q => {
        const r = d.regions[q.id];
        const unlocked = Game.Storage.isUnlocked(q.id);
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.className = "quest-row" + (r.won ? " won" : "") + (q.id === next ? " next" : "") + (unlocked ? "" : " locked");
        b.dataset.id = q.id;
        if (!unlocked) b.setAttribute("aria-disabled", "true");
        const stars = r.won ? "★".repeat(r.stars) + "☆".repeat(3 - r.stars) : (unlocked ? "" : "🔒");
        const hint = r.won && r.stars < 3 ? '<span class="qhint" title="' + s.replayHint + '">↻</span>' : "";
        const mid = r.won ? "⌂ " + (r.build || 0) + " · " + s.buildTiers[r.build || 0] : s.mechanicNames[q.mechanic] + " · " + s.level + " " + q.level;
        b.innerHTML = '<span class="qnum">' + q.id + "</span>" +
          '<span class="qtitle">' + q.title + "</span>" +
          '<span class="qregion">' + q.region + "</span>" +
          '<span class="qmid">' + mid + "</span>" +
          '<span class="qstars">' + stars + hint + "</span>";
        b.addEventListener("click", () => handlers.onSelect(q.id));
        b.addEventListener("mouseenter", () => handlers.onHover(q.id));
        b.addEventListener("mouseleave", () => handlers.onHover(null));
        b.addEventListener("focus", () => handlers.onHover(q.id));
        b.addEventListener("blur", () => handlers.onHover(null));
        li.appendChild(b);
        list.appendChild(li);
      });
    },

    updateCollect() {
      const idle = Game.Quests.idlePending();
      const col = $("btn-collect");
      col.hidden = idle.amount < 1;
      col.textContent = S().collect + " " + S().coin + " " + idle.amount;
    },

    updateMissionBadge() {
      const s = S();
      const btn = $("btn-missions"), badge = $("missions-badge");
      const t = Game.Missions.today();
      btn.disabled = !t;
      btn.title = t ? "" : s.missionsLocked;
      $("missions-label").textContent = t ? s.missions + " " + Game.Missions.progress() + "/" + t.list.length : s.missions;
      const n = t ? Game.Missions.claimable() : 0;
      badge.hidden = n === 0;
      badge.textContent = n;
      btn.classList.toggle("glow", n > 0);
    },

    /* show one of the panel bodies: list, card, region, missions, perks */
    showPanel(name) {
      ["list", "card", "region", "missions", "perks"].forEach(k => { $("panel-" + k).hidden = k !== name; });
      if (name !== "region") this.regionId = null;
    },

    /* ---------- daily missions ---------- */
    openMissions(onClaim) {
      const s = S();
      const t = Game.Missions.today();
      if (!t) return;
      const list = $("mis-list");
      list.innerHTML = "";
      t.list.forEach((m, i) => {
        const done = Game.Missions.done(m);
        const row = document.createElement("div");
        row.className = "mis-row" + (m.claimed ? " claimed" : done ? " ready" : "");
        const pct = Math.round(Math.min(1, m.p / m.n) * 100);
        const prog = m.type === "earn" ? Math.floor(m.p) + "/" + m.n : m.p + "/" + m.n;
        row.innerHTML = '<div class="mis-text"><b>' + Game.Missions.text(m) + '</b><div class="mis-bar"><span style="width:' + pct + '%"></span></div></div>' +
          '<div class="mis-prog">' + prog + "</div>";
        const b = document.createElement("button");
        b.className = "btn btn-claim";
        b.textContent = m.claimed ? s.claimed : s.claim + " " + s.coin + " " + Game.Missions.reward();
        b.disabled = m.claimed || !done;
        b.addEventListener("click", () => onClaim(i));
        row.appendChild(b);
        list.appendChild(row);
      });
      const bonus = $("mis-bonus");
      bonus.innerHTML = '<div class="mis-text"><b>' + s.allBonus + "</b></div><div class=\"mis-prog\">" + Game.Missions.progress() + "/" + t.list.length + "</div>";
      const bb = document.createElement("button");
      bb.className = "btn btn-claim btn-gold";
      bb.textContent = t.bonusClaimed ? s.claimed : s.claim + " " + s.coin + " " + Game.Missions.bonusReward();
      bb.disabled = t.bonusClaimed || !Game.Missions.allClaimed();
      bb.addEventListener("click", () => onClaim("bonus"));
      bonus.appendChild(bb);
      bonus.classList.toggle("ready", !bb.disabled);
      this.showPanel("missions");
      const first = document.querySelector("#panel-missions .btn-claim:not(:disabled)") || $("btn-mis-back");
      setTimeout(() => first.focus({ preventScroll: true }), 30);
    },

    /* ---------- Herzl's Study (perks) ---------- */
    openPerks(onBuy) {
      const s = S();
      const d = Game.Storage.data;
      const list = $("perk-list");
      list.innerHTML = "";
      Game.CONFIG.perks.forEach(p => {
        const lv = Game.Quests.perkLv(p.id), max = p.cost.length;
        const cost = Game.Quests.perkCost(p.id);
        const shown = Math.max(1, lv); // describe the current effect (or the first level if none yet)
        const v = p.id === "stamina" ? p.value * shown : Math.round(p.value * shown * 100);
        const row = document.createElement("div");
        row.className = "perk-row" + (lv >= max ? " maxed" : "");
        row.innerHTML = '<div class="perk-name">' + s.perkNames[p.id] +
          '<div class="perk-pips">' + p.cost.map((_, i) => '<span class="' + (i < lv ? "on" : "") + '"></span>').join("") + "</div></div>" +
          '<div class="perk-desc">' + Game.Util.fmt(s.perkDesc[p.id], { v, h: (p.capHours || 0) * shown }) +
          '<small>' + Game.Util.fmt(s.perkLevel, { lv, max }) + "</small></div>";
        const b = document.createElement("button");
        b.className = "btn btn-build btn-perk";
        if (cost === null) { b.textContent = s.perkMax; b.disabled = true; }
        else { b.textContent = Game.Util.fmt(s.perkBuy, { c: s.coin, n: cost.toLocaleString() }); b.disabled = d.coins < cost; }
        b.addEventListener("click", () => onBuy(p.id));
        row.appendChild(b);
        list.appendChild(row);
      });
      this.showPanel("perks");
      setTimeout(() => $("btn-perk-back").focus({ preventScroll: true }), 30);
    },

    /* ---------- legacy (Altneuland complete) ---------- */
    renderLegacy() {
      const s = S();
      const d = Game.Storage.data;
      const g = Game.Quests.gen();
      $("leg-title").textContent = s.legacyTitle;
      $("leg-sub").textContent = Game.Util.fmt(s.legacySub, { g, title: Game.Quests.genTitle(g) });
      const vals = {
        days: Game.Util.daysBetween(d.genStartDate || d.firstPlayDate, Game.Util.today()) + 1,
        wins: d.genWins || 0,
        earned: Math.round(d.totalCoinsEarned || 0).toLocaleString(),
        stars: d.totalStars + "/" + Game.CONFIG.quests.length * 3
      };
      $("leg-stats").innerHTML = s.legacyStats.map(([label, k]) => '<div><b>' + vals[k] + "</b><span>" + label + "</span></div>").join("");
      $("leg-next-title").textContent = Game.Util.fmt(s.legacyNextTitle, { g: g + 1, title: Game.Quests.genTitle(g + 1) });
      const bonus = Math.round(Game.CONFIG.generations.supportBonus * g * 100);
      $("leg-next-list").innerHTML = s.legacyNext.map(t => "<li>" + Game.Util.fmt(t, { bonus }) + "</li>").join("");
      const hall = d.legacy || [];
      $("leg-hall").innerHTML = hall.length ? "<b>" + s.legacyHall + ":</b> " + hall.map(h => Game.Util.fmt(s.legacyHallRow, { g: h.g, title: Game.Quests.genTitle(h.g), days: h.days })).join("  ·  ") : "";
    },

    highlightRow(id) {
      document.querySelectorAll(".quest-row").forEach(r => r.classList.toggle("hover", Number(r.dataset.id) === id));
    },

    openCard(q) {
      const s = S();
      const help = q.mechanic;
      $("card-banner").textContent = q.isDaily ? s.dailyBanner : "";
      $("card-region").textContent = q.isDaily ? q.date : q.region;
      $("card-title").textContent = q.title;
      $("card-story").textContent = q.story;
      $("card-mech").textContent = s.controls + ": " + s.mechanicNames[q.mechanic] + "  ·  " + s.level + " " + q.level;
      keycaps($("card-keys"), s.keycaps[help]);
      $("card-help").textContent = s.mechanicHelp[help];
      const r = q.isDaily ? null : Game.Storage.data.regions[q.id];
      $("card-best").textContent = r && r.won ? s.bestStars + ": " + "★".repeat(r.stars) + "☆".repeat(3 - r.stars) : "";
      this.showPanel("card");
      setTimeout(() => $("btn-card-start").focus({ preventScroll: true }), 30);
    },

    /* Altneuland region card: build level, income, work + build buttons */
    openRegion(id) {
      const s = S();
      const d = Game.Storage.data;
      const q = Game.Quests.get(id);
      const r = d.regions[id];
      const lv = r.build || 0;
      $("reg-region").textContent = q.region;
      $("reg-title").textContent = s.buildTiers[lv];
      $("reg-art").innerHTML = buildingArt(lv);
      $("reg-pips").innerHTML = [1, 2, 3, 4, 5].map(i => '<span class="' + (i <= lv ? "on" + (lv >= 5 ? " max" : "") : "") + '"></span>').join("");
      $("reg-level").textContent = Game.Util.fmt(s.regionLevel, { lv });
      const inc = Game.Quests.incomePerHour(id);
      $("reg-income").textContent = inc > 0 ? Game.Util.fmt(s.income, { n: inc, c: s.coin }) : s.noIncome;
      $("reg-stars").textContent = s.bestStars + ": " + "★".repeat(r.stars) + "☆".repeat(3 - r.stars);
      $("reg-work-label").textContent = s.work;
      $("reg-work-sub").textContent = Game.Util.fmt(s.workSub, { lv: Game.Quests.workLevel(id) });
      const cost = Game.Quests.buildCost(id);
      const b = $("btn-reg-build");
      if (cost === null) {
        $("reg-build-label").textContent = s.maxed; $("reg-build-sub").textContent = ""; b.disabled = true;
      } else {
        $("reg-build-label").textContent = Game.Util.fmt(s.build, { name: s.buildTiers[lv + 1] });
        $("reg-build-sub").textContent = s.coin + " " + cost.toLocaleString() + (d.coins < cost ? "  ·  " + Game.Util.fmt(s.cantAfford, { n: (cost - d.coins).toLocaleString() }) : "");
        b.disabled = d.coins < cost;
      }
      this.showPanel("region");
      this.regionId = id;
      setTimeout(() => (b.disabled ? $("btn-reg-work") : b).focus({ preventScroll: true }), 30);
    },

    closeCard() { this.showPanel("list"); },
    cardOpen() { return !$("panel-card").hidden; },
    regionOpen() { return !$("panel-region").hidden; },
    subOpen() { return !$("panel-missions").hidden || !$("panel-perks").hidden; },

    /* ---------- game screen ---------- */
    setHud(q, time, score, extra) {
      $("hud-title").textContent = (q.isDaily ? "★ " : q.kind === "work" ? "⌂ " : q.id + ". ") + q.title + "  ·  " + S().level + " " + q.level;
      $("hud-time").textContent = Math.max(0, Math.ceil(time));
      $("hud-score").textContent = score;
      const ex = $("hud-extra");
      const html = extra.map(e => '<div class="hud-item"><span class="hud-label">' + e.label + '</span><span class="hud-value">' + e.value + "</span></div>").join("");
      if (ex.innerHTML !== html) ex.innerHTML = html;
    },
    showCountdown(n, q, helpKey) {
      $("countdown").hidden = n === null;
      if (n === null) return;
      $("countdown-num").textContent = n;
      $("countdown-help").textContent = S().mechanicHelp[helpKey];
      keycaps($("countdown-keys"), S().keycaps[helpKey]);
    },
    showPause(on) {
      $("pause-overlay").hidden = !on;
      if (on) setTimeout(() => $("btn-resume").focus({ preventScroll: true }), 30);
    },

    /* ---------- results ---------- */
    renderResults(res) {
      const s = S();
      $("res-title").textContent = res.won ? s.questWon : s.questLost;
      const starsEl = $("res-stars");
      starsEl.innerHTML = "";
      for (let i = 0; i < 3; i++) {
        const sp = document.createElement("span");
        sp.textContent = "★";
        if (i < res.stars) {
          sp.className = "on";
          sp.style.animationDelay = (0.25 + i * 0.3) + "s";
          setTimeout(() => Game.Audio.play("star"), 250 + i * 300);
        }
        starsEl.appendChild(sp);
      }
      $("res-score").textContent = s.score + ": " + res.score + "  ·  " + Math.round(res.ratio * 100) + "%";
      $("res-coins").textContent = res.coins ? "+" + s.coin + " " + res.coins + " " + s.coinName + (res.dailyBonus ? "  (+" + res.dailyBonus + " daily bonus)" : "") : "";
      $("res-missions").innerHTML = (res.missionsDone || []).map(m => "<div>✓ " + Game.Util.fmt(s.missionDone, { text: Game.Missions.text(m) }) + "</div>").join("");
      const pc = $("res-postcard");
      if (res.newPostcard) {
        pc.innerHTML = postcardHTML(res.questId, true);
        pc.querySelector(".pc-tag").textContent = s.newPostcard + " · " + Game.Quests.get(res.questId).region;
        pc.hidden = false;
        pc.classList.remove("flip"); void pc.offsetWidth; pc.classList.add("flip");
        pc.style.animationDelay = "1.1s";
      } else {
        pc.hidden = true;
      }
      $("btn-continue").textContent = s.continue;
    },

    /* ---------- album ---------- */
    renderAlbum() {
      const d = Game.Storage.data;
      $("album-count").textContent = Game.Util.fmt(S().albumCount, { n: d.postcards.length });
      const grid = $("album-grid");
      grid.innerHTML = "";
      Game.CONFIG.quests.forEach(q => {
        const unlocked = d.postcards.indexOf(q.id) >= 0;
        const div = document.createElement("div");
        div.className = "postcard" + (unlocked ? "" : " locked");
        div.innerHTML = postcardHTML(q.id, unlocked);
        grid.appendChild(div);
      });
    },

    /* ---------- settings ---------- */
    renderSettings(msg) {
      const s = S();
      $("btn-mute").textContent = Game.Storage.data.settings.muted ? s.unmute : s.mute;
      $("btn-reset").textContent = s.reset;
      $("settings-msg").textContent = msg || "";
      $("settings-version").textContent = s.version + " " + Game.CONFIG.version + " · player " + Game.Storage.data.playerId;
    },

    /* ---------- confetti ---------- */
    confetti(ms) {
      const c = $("confetti");
      const ctx = c.getContext("2d");
      const colors = ["#0038B8", "#ffffff", "#E8B829", "#0038B8"];
      const parts = [];
      for (let i = 0; i < 160; i++) {
        parts.push({ x: Game.Util.rand(0, 1280), y: Game.Util.rand(-300, -10), vx: Game.Util.rand(-60, 60), vy: Game.Util.rand(120, 320), r: Game.Util.rand(0, 6), vr: Game.Util.rand(-6, 6), c: colors[i % colors.length], w: Game.Util.rand(8, 14), h: Game.Util.rand(4, 8) });
      }
      const t0 = performance.now();
      let last = t0;
      const step = now => {
        const dt = (now - last) / 1000; last = now;
        ctx.clearRect(0, 0, 1280, 720);
        parts.forEach(p => {
          p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
          ctx.fillStyle = p.c; ctx.strokeStyle = "#1E2A3A"; ctx.lineWidth = 1;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        });
        if (now - t0 < ms) requestAnimationFrame(step);
        else ctx.clearRect(0, 0, 1280, 720);
      };
      requestAnimationFrame(step);
    },

    drawTitleArt() {
      const c = $("title-canvas");
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      // flag-striped circle behind Herzl
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(180, 210, 170, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(180, 210, 170, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#0038B8"; ctx.fillRect(0, 70, 360, 26); ctx.fillRect(0, 330, 360, 26);
      ctx.restore();
      ctx.strokeStyle = "#1E2A3A"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(180, 210, 170, 0, Math.PI * 2); ctx.stroke();
      Game.Util.drawHerzl(ctx, 180, 372, 2.25, { armUp: true });
    }
  };

  UI.postcardHTML = postcardHTML;
  Game.UI = UI;
})();
