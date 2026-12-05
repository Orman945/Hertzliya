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
    if (mechanic === "A") {
      icon = '<rect x="30" y="40" width="40" height="34" fill="#1E2A3A"/><rect x="26" y="30" width="48" height="8" fill="#1E2A3A"/>' +
        '<rect x="36" y="58" width="28" height="4" fill="#fff"/><rect x="40" y="76" width="30" height="3" fill="#fff"/><rect x="42" y="80" width="30" height="3" fill="#fff"/>';
    } else if (mechanic === "B") {
      icon = '<rect x="22" y="44" width="56" height="22" rx="6" fill="#7b3f1d"/><circle cx="34" cy="70" r="9" fill="#1E2A3A"/><circle cx="66" cy="70" r="9" fill="#1E2A3A"/>' +
        '<circle cx="50" cy="32" r="8" fill="#F1C9A5"/><rect x="40" y="20" width="20" height="6" fill="#111"/>';
    } else {
      icon = '<rect x="20" y="22" width="60" height="38" rx="10" fill="#fff" stroke="#1E2A3A" stroke-width="3"/><path d="M40 60 L36 72 L52 60 Z" fill="#fff" stroke="#1E2A3A" stroke-width="3"/>' +
        '<circle cx="36" cy="41" r="5" fill="#0038B8"/><circle cx="50" cy="41" r="5" fill="#0038B8"/><circle cx="64" cy="41" r="5" fill="#0038B8"/>';
    }
    return '<svg class="pc-art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<rect width="100" height="100" fill="#F2E3C6"/><rect y="6" width="100" height="7" fill="#0038B8"/><rect y="87" width="100" height="7" fill="#0038B8"/>' +
      icon + "</svg>";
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
      const focusMap = { title: "btn-play", intro: "btn-intro-next", results: "btn-continue", album: "btn-album-back", settings: "btn-settings-back" };
      // results: wait a moment so a player still mashing Space/Enter does not skip the results
      this.shownAt = performance.now();
      const delay = name === "results" ? 700 : 30;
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
      document.querySelector(".panel-title").textContent = s.gameTitle;
      $("quest-list-title").textContent = s.questListTitle;
      $("map-hint").textContent = s.mapHint;
      $("btn-card-back").textContent = s.back;
      $("btn-card-start").textContent = s.start;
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
      $("hud-stars").textContent = "★ " + d.totalStars + " / " + Game.CONFIG.quests.length * 3;
      $("hud-streak").textContent = "🔥 " + Game.Quests.currentStreak() + " " + s.streak.toLowerCase();
      const daily = $("btn-daily");
      if (!Game.Quests.dailyUnlocked()) { daily.textContent = s.dailyLocked; daily.disabled = true; daily.classList.remove("glow"); }
      else if (Game.Quests.dailyDoneToday()) { daily.textContent = s.dailyDone; daily.disabled = true; daily.classList.remove("glow"); }
      else { daily.textContent = s.daily; daily.disabled = false; daily.classList.add("glow"); }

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
        b.innerHTML = '<span class="qnum">' + q.id + "</span>" +
          '<span class="qtitle">' + q.title + "</span>" +
          '<span class="qregion">' + q.region + "</span>" +
          '<span class="qregion">' + s.mechanicNames[q.mechanic] + " · " + "●".repeat(q.difficulty) + "○".repeat(3 - q.difficulty) + "</span>" +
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

    highlightRow(id) {
      document.querySelectorAll(".quest-row").forEach(r => r.classList.toggle("hover", Number(r.dataset.id) === id));
    },

    openCard(q) {
      const s = S();
      const help = q.mechanic === "A" && q.difficulty >= Game.CONFIG.timingDual.fromDifficulty ? "A2" : q.mechanic;
      $("card-banner").textContent = q.isDaily ? s.dailyBanner : "";
      $("card-region").textContent = q.isDaily ? q.date : q.region;
      $("card-title").textContent = q.title;
      $("card-story").textContent = q.story;
      $("card-mech").textContent = s.controls + ": " + s.mechanicNames[q.mechanic] + "  ·  " + "●".repeat(q.difficulty) + "○".repeat(3 - q.difficulty);
      keycaps($("card-keys"), s.keycaps[help]);
      $("card-help").textContent = s.mechanicHelp[help];
      const r = q.isDaily ? null : Game.Storage.data.regions[q.id];
      $("card-best").textContent = r && r.won ? s.bestStars + ": " + "★".repeat(r.stars) + "☆".repeat(3 - r.stars) : "";
      $("panel-list").hidden = true;
      $("panel-card").hidden = false;
      setTimeout(() => $("btn-card-start").focus({ preventScroll: true }), 30);
    },

    closeCard() {
      $("panel-card").hidden = true;
      $("panel-list").hidden = false;
    },
    cardOpen() { return !$("panel-card").hidden; },

    /* ---------- game screen ---------- */
    setHud(q, time, score, extra) {
      $("hud-title").textContent = (q.isDaily ? "★ " : q.id + ". ") + q.title;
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
