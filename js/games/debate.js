/* Mechanic D: "Debate Duel". Objections (words) fly from the crowd toward Herzl's podium.
   Type a word to answer it before it arrives. Typing locks on to the word that starts with that letter
   (closest to the podium first). Backspace drops the current word. Words that reach the podium cost a heart. */
(function () {
  Game.Mechanics = Game.Mechanics || {};
  const U = () => Game.Util;
  const ROWS = [200, 290, 380, 470, 560];

  Game.Mechanics.D = function (quest, api) {
    const C = () => Game.CONFIG.debate;
    const D = () => Game.Util.diff(quest.level);

    function mix() {
      let row = C().mixByLevel[0];
      C().mixByLevel.forEach(r => { if (quest.level >= r[0]) row = r; });
      return row;
    }
    function pickWord(exclude) {
      const mx = mix();
      const r = Math.random();
      const bank = r < mx[1] ? C().words.short : r < mx[1] + mx[2] ? C().words.medium : C().words.long;
      let w, tries = 0;
      do { w = bank[Math.floor(Math.random() * bank.length)]; tries++; } while (exclude.indexOf(w[0]) >= 0 && tries < 15);
      return w;
    }

    const m = {
      score: 0, misses: 0, hearts: C().hearts, over: false,
      stats: { dashesUsed: 0, words: 0 },
      help: "D",
      words: [], spawnT: 0.2, target: null, combo: 0, bolts: [], wrongT: 0,

      par() {
        const every = C().spawnEveryMs / D().density;
        const count = Math.floor(Game.CONFIG.quest.durationSec * 1000 / every);
        const mx = mix();
        const avgLen = w => w.reduce((a, b) => a + b.length, 0) / w.length;
        const len = mx[1] * avgLen(C().words.short) + mx[2] * avgLen(C().words.medium) + mx[3] * avgLen(C().words.long);
        return Math.max(1, Math.round(count * (C().pointsPerWord + C().pointsPerLetter * len)));
      },

      spawn() {
        const active = this.words.filter(w => !w.done);
        if (active.length >= C().maxOnScreen) return;
        // different first letters on screen, so typing is never ambiguous
        const firsts = active.map(w => w.text[0]);
        const text = pickWord(firsts);
        if (firsts.indexOf(text[0]) >= 0) return;
        const used = active.map(w => w.row);
        const free = ROWS.map((r, i) => i).filter(i => used.indexOf(i) < 0);
        const row = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * ROWS.length);
        const speed = C().baseSpeed * D().speed * U().rand(0.9, 1.15) * (text.length > 8 ? 0.85 : 1);
        this.words.push({ text, typed: 0, x: 1300, y: ROWS[row], row, speed, done: false, fade: 0 });
      },

      update(dt) {
        this.spawnT -= dt * 1000;
        if (this.spawnT <= 0) { this.spawn(); this.spawnT = C().spawnEveryMs / D().density * U().rand(0.85, 1.15); }
        this.wrongT = Math.max(0, this.wrongT - dt * 3);
        this.words.forEach(w => {
          if (w.done) { w.fade += dt; return; }
          w.x -= w.speed * dt;
          if (w.x <= C().podiumX) {
            w.done = true; w.lost = true;
            if (this.target === w) this.target = null;
            this.hearts--; this.misses++; this.combo = 0;
            api.sfx("miss"); api.shake(); api.float("-♥", C().podiumX + 40, w.y, "#D64545");
            if (this.hearts <= 0) this.over = true;
          }
        });
        this.words = this.words.filter(w => w.fade < 0.5);
        this.bolts.forEach(b => b.t += dt);
        this.bolts = this.bolts.filter(b => b.t < 0.25);
      },

      keydown(code) {
        if (code === "Backspace") { if (this.target) { this.target.typed = 0; this.target = null; } return true; }
        if (code.indexOf("Key") !== 0 || code.length !== 4) return false;
        const ch = code[3];
        if (!this.target) {
          const cands = this.words.filter(w => !w.done && w.text[0] === ch).sort((a, b) => a.x - b.x);
          if (!cands.length) { this.wrong(); return true; }
          this.target = cands[0];
        } else if (this.target.text[this.target.typed] !== ch) {
          this.wrong(); return true;
        }
        const t = this.target;
        t.typed++;
        api.sfx("click");
        if (t.typed >= t.text.length) {
          t.done = true;
          this.target = null;
          this.combo++;
          const pts = C().pointsPerWord + C().pointsPerLetter * t.text.length;
          this.score += pts;
          this.stats.words++;
          this.bolts.push({ x: t.x, y: t.y, t: 0 });
          api.sfx("hit"); api.float("+" + pts, t.x + 40, t.y - 30, "#0038B8");
        }
        return true;
      },
      wrong() { this.combo = 0; this.wrongT = 1; api.sfx("miss"); },
      keyup() {},
      mousemove() {},
      mousedown() {},

      hud() {
        return [
          { label: Game.STRINGS.hud.hearts, value: "♥".repeat(Math.max(0, this.hearts)) + "♡".repeat(Math.max(0, C().hearts - this.hearts)) },
          { label: Game.STRINGS.hud.combo, value: "×" + this.combo }
        ];
      },

      draw(ctx, time) {
        // congress hall
        ctx.fillStyle = "#efe2c8"; ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = "#e2d0ab";
        for (let x = 340; x < 1280; x += 200) { ctx.fillRect(x, 58, 40, 560); }
        ctx.fillStyle = "#9b6b43"; ctx.fillRect(0, 618, 1280, 102);
        // crowd silhouettes on the right
        for (let i = 0; i < 9; i++) {
          const x = 1010 + (i % 3) * 90, y = 640 + Math.floor(i / 3) * 0;
          ctx.fillStyle = ["#8d6e63", "#5d7a8c", "#6b705c"][i % 3];
          const bob = Math.sin(time * 4 + i) * 3;
          ctx.beginPath(); ctx.arc(x + (i > 2 ? 30 : 0), y + 30 + bob - (i % 2) * 10, 22, 0, Math.PI * 2); ctx.fill();
        }
        // danger line at the podium
        ctx.strokeStyle = "rgba(214,69,69,0.35)"; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.moveTo(C().podiumX, 150); ctx.lineTo(C().podiumX, 610); ctx.stroke(); ctx.setLineDash([]);

        // Herzl at the podium
        U().drawHerzl(ctx, 130, 520, 1.3, { armUp: this.bolts.length > 0 || Math.sin(time * 2) > 0.6 });
        ctx.fillStyle = "#6e4528"; ctx.fillRect(60, 450, 160, 170);
        ctx.fillStyle = "#0038B8"; ctx.fillRect(60, 478, 160, 12);
        if (this.wrongT > 0) {
          ctx.globalAlpha = this.wrongT * 0.5; ctx.fillStyle = "#D64545"; ctx.fillRect(60, 450, 160, 170); ctx.globalAlpha = 1;
        }

        // answer bolts
        this.bolts.forEach(b => {
          ctx.strokeStyle = "rgba(0,56,184," + (1 - b.t / 0.25) + ")"; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(170, 400); ctx.lineTo(b.x, b.y - 10); ctx.stroke();
        });

        // objections
        ctx.font = "800 30px Rubik, system-ui, sans-serif"; ctx.textAlign = "left";
        this.words.forEach(w => {
          const tw = ctx.measureText(w.text).width;
          const a = w.done ? Math.max(0, 1 - w.fade / 0.5) : 1;
          ctx.globalAlpha = a;
          const danger = !w.done && w.x < C().podiumX + 220;
          ctx.fillStyle = w.done ? (w.lost ? "#f3c1c1" : "#cfe0ff") : (this.target === w ? "#fff7d6" : "#ffffff");
          U().roundRect(ctx, w.x - 14, w.y - 34, tw + 28, 50, 12); ctx.fill();
          ctx.strokeStyle = this.target === w ? "#0038B8" : danger ? "#D64545" : "#1E2A3A";
          ctx.lineWidth = this.target === w ? 5 : 3; ctx.stroke();
          // tail of the speech bubble
          ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(w.x + tw + 14, w.y - 2); ctx.lineTo(w.x + tw + 30, w.y + 8); ctx.lineTo(w.x + tw + 10, w.y + 10); ctx.closePath(); ctx.fill();
          const typed = w.text.slice(0, w.typed);
          const rest = w.text.slice(w.typed);
          ctx.fillStyle = "#0038B8"; ctx.fillText(typed, w.x, w.y);
          ctx.fillStyle = "#1E2A3A"; ctx.fillText(rest, w.x + ctx.measureText(typed).width, w.y);
          ctx.globalAlpha = 1;
        });
      }
    };
    return m;
  };
})();
