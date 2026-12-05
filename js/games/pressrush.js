/* Mechanic P: "Press Rush". Letters fall from the printing press. Move the tray (mouse, or A/D, arrows)
   to catch the letters of the word in order. Wrong letters break your combo, ink blots cost a heart,
   golden quills are a bonus. */
(function () {
  Game.Mechanics = Game.Mechanics || {};
  const U = () => Game.Util;
  const TRAY_Y = 640, TOP_Y = 150;
  const ALPHA = "ABCDEFGHIJKLMNOPRSTUVWZ";

  Game.Mechanics.P = function (quest, api) {
    const C = () => Game.CONFIG.pressRush;
    const D = () => Game.Util.diff(quest.level);

    const m = {
      score: 0, misses: 0, hearts: C().hearts, over: false,
      stats: { dashesUsed: 0, words: 0 },
      help: "P",
      trayX: 640, targetX: 640, keyDir: 0, mouseActive: false,
      items: [], spawnT: 0.2, sinceCorrect: 0, combo: 0,
      word: "", idx: 0, wordFlash: 0, wordsUsed: [],

      trayW() { return C().trayWidth * D().window; },
      fall() { return C().fallSpeed * D().speed; },

      par() {
        const every = C().spawnEveryMs / D().density;
        const spawns = Game.CONFIG.quest.durationSec * 1000 / every;
        return Math.max(1, Math.round(spawns * C().correctChance * C().pointsPerLetter));
      },

      newWord() {
        const list = C().words;
        let w, tries = 0;
        do { w = list[Math.floor(Math.random() * list.length)]; tries++; } while (this.wordsUsed.indexOf(w) >= 0 && tries < 20);
        this.wordsUsed.push(w);
        if (this.wordsUsed.length > 4) this.wordsUsed.shift();
        this.word = w; this.idx = 0;
      },

      needed() { return this.word[this.idx]; },

      spawn() {
        const r = Math.random();
        const x = U().rand(80, 1200);
        let it;
        if (r < C().inkChance) it = { type: "ink" };
        else if (r < C().inkChance + C().quillChance) it = { type: "quill" };
        else {
          const correct = this.sinceCorrect >= C().forceCorrectAfter || Math.random() < C().correctChance / (1 - C().inkChance - C().quillChance);
          let ch = this.needed();
          if (!correct) { do { ch = ALPHA[Math.floor(Math.random() * ALPHA.length)]; } while (ch === this.needed()); }
          this.sinceCorrect = correct ? 0 : this.sinceCorrect + 1;
          it = { type: "letter", ch };
        }
        it.x = x; it.y = TOP_Y - 20; it.vy = this.fall() * U().rand(0.85, 1.15); it.rot = U().rand(-0.3, 0.3); it.done = false;
        this.items.push(it);
      },

      update(dt) {
        if (!this.word) this.newWord();
        // tray movement: keys move the target, mouse sets it directly
        if (this.keyDir) { this.targetX += this.keyDir * C().trayKeySpeed * dt; this.mouseActive = false; }
        const half = this.trayW() / 2;
        this.targetX = U().clamp(this.targetX, half + 10, 1270 - half);
        this.trayX += (this.targetX - this.trayX) * Math.min(1, dt * 22);
        this.wordFlash = Math.max(0, this.wordFlash - dt * 2);

        this.spawnT -= dt * 1000;
        if (this.spawnT <= 0) { this.spawn(); this.spawnT = C().spawnEveryMs / D().density * U().rand(0.8, 1.2); }

        this.items.forEach(it => {
          if (it.done) return;
          it.y += it.vy * dt;
          if (it.y >= TRAY_Y - 18 && it.y <= TRAY_Y + 12 && Math.abs(it.x - this.trayX) < half + 12) {
            it.done = true;
            this.catch(it);
          }
        });
        this.items = this.items.filter(it => !it.done && it.y < 760);
      },

      catch(it) {
        if (it.type === "ink") {
          this.hearts--; this.misses++; this.combo = 0;
          api.sfx("miss"); api.shake(); api.float("-♥", it.x, TRAY_Y - 50, "#1E2A3A");
          if (this.hearts <= 0) this.over = true;
        } else if (it.type === "quill") {
          this.score += C().quillPoints;
          api.sfx("perfect"); api.float("+" + C().quillPoints, it.x, TRAY_Y - 50, "#E8B829");
        } else if (it.ch === this.needed()) {
          this.combo++;
          this.score += C().pointsPerLetter;
          this.idx++;
          api.sfx("hit"); api.float(it.ch, it.x, TRAY_Y - 50, "#0038B8");
          if (this.idx >= this.word.length) {
            const bonus = C().wordBonus;
            this.score += bonus;
            this.stats.words++;
            this.wordFlash = 1;
            api.sfx("win"); api.float(Game.STRINGS.wordDone + bonus, 640, 220, "#E8B829");
            this.newWord();
          }
        } else {
          this.misses++; this.combo = 0;
          api.sfx("miss"); api.float(Game.STRINGS.wrongLetter, it.x, TRAY_Y - 50, "#D64545");
        }
      },

      keydown(code) {
        if (code === "KeyA" || code === "ArrowLeft") { this.keyDir = -1; return true; }
        if (code === "KeyD" || code === "ArrowRight") { this.keyDir = 1; return true; }
        return false;
      },
      keyup(code) {
        if ((code === "KeyA" || code === "ArrowLeft") && this.keyDir === -1) this.keyDir = 0;
        if ((code === "KeyD" || code === "ArrowRight") && this.keyDir === 1) this.keyDir = 0;
      },
      mousemove(x) { this.targetX = x; this.mouseActive = true; },
      mousedown(x) { this.targetX = x; },
      clearInput() { this.keyDir = 0; },

      hud() {
        return [
          { label: Game.STRINGS.hud.hearts, value: "♥".repeat(Math.max(0, this.hearts)) + "♡".repeat(Math.max(0, C().hearts - this.hearts)) },
          { label: Game.STRINGS.hud.combo, value: "×" + this.combo }
        ];
      },

      draw(ctx, time) {
        // print shop wall
        ctx.fillStyle = "#F2E3C6"; ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = "#e6d2ae";
        for (let x = 0; x < 1280; x += 160) ctx.fillRect(x, 0, 6, 720);
        ctx.fillStyle = "#8a5a35"; ctx.fillRect(0, 670, 1280, 50);

        // the press along the top with turning gears
        ctx.fillStyle = "#3b4656"; ctx.fillRect(0, 58, 1280, 70);
        ctx.fillStyle = "#2a3340"; ctx.fillRect(0, 120, 1280, 14);
        for (let i = 0; i < 6; i++) this.gear(ctx, 110 + i * 212, 92, 26, time * (i % 2 ? -1.5 : 1.5));

        // target word panel
        const w = this.word || "";
        const boxW = 56, total = w.length * boxW;
        const sx = 640 - total / 2;
        ctx.fillStyle = this.wordFlash > 0 ? "rgba(232,184,41," + (0.4 + this.wordFlash * 0.6) + ")" : "rgba(255,255,255,0.92)";
        U().roundRect(ctx, sx - 18, 146, total + 36, 70, 14); ctx.fill();
        ctx.strokeStyle = "#1E2A3A"; ctx.lineWidth = 3; ctx.stroke();
        ctx.font = "800 38px Rubik, system-ui, sans-serif"; ctx.textAlign = "center";
        for (let i = 0; i < w.length; i++) {
          const cx = sx + i * boxW + boxW / 2;
          if (i < this.idx) ctx.fillStyle = "#0038B8";
          else if (i === this.idx) ctx.fillStyle = "#D64545";
          else ctx.fillStyle = "#9aa1ab";
          ctx.fillText(w[i], cx, 196);
          if (i === this.idx) { ctx.fillRect(cx - 16, 204, 32, 4); }
        }

        // falling items
        this.items.forEach(it => {
          ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot);
          if (it.type === "letter") {
            ctx.fillStyle = "#fffaf0"; U().roundRect(ctx, -24, -24, 48, 48, 8); ctx.fill();
            ctx.strokeStyle = "#1E2A3A"; ctx.lineWidth = 3; ctx.stroke();
            ctx.fillStyle = "#1E2A3A"; ctx.font = "800 30px Rubik, system-ui, sans-serif"; ctx.textAlign = "center";
            ctx.fillText(it.ch, 0, 11);
          } else if (it.type === "ink") {
            ctx.fillStyle = "#111";
            ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
            for (let k = 0; k < 6; k++) { const a = k * 1.05 + time; ctx.beginPath(); ctx.arc(Math.cos(a) * 20, Math.sin(a) * 20, 7, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-6, -5, 4, 0, Math.PI * 2); ctx.arc(6, -5, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-6, -4, 2, 0, Math.PI * 2); ctx.arc(6, -4, 2, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.rotate(0.6);
            ctx.fillStyle = "#E8B829";
            ctx.beginPath(); ctx.ellipse(0, -6, 9, 24, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, 26); ctx.stroke();
          }
          ctx.restore();
        });

        // tray
        const half = this.trayW() / 2;
        ctx.fillStyle = "#6e4528"; U().roundRect(ctx, this.trayX - half, TRAY_Y, half * 2, 22, 8); ctx.fill();
        ctx.fillStyle = "#0038B8"; ctx.fillRect(this.trayX - half + 8, TRAY_Y + 8, half * 2 - 16, 5);
        ctx.strokeStyle = "#1E2A3A"; ctx.lineWidth = 3; U().roundRect(ctx, this.trayX - half, TRAY_Y, half * 2, 22, 8); ctx.stroke();
      },

      gear(ctx, x, y, r, a) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.fillStyle = "#8d96a3";
        for (let k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-5, -r - 7, 10, 10); }
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3b4656"; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    };
    return m;
  };
})();
