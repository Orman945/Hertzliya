/* Mechanic A: "Press". A needle swings across a bar; press when it is inside the gold zone.
   At difficulty >= CONFIG.timingDual.fromDifficulty two bars run at once (Space/F top, J bottom). */
(function () {
  Game.Mechanics = Game.Mechanics || {};
  const U = () => Game.Util;

  const BAR_X = 400, BAR_W = 780, BAR_H = 64;

  Game.Mechanics.A = function (quest, api) {
    const C = () => Game.CONFIG.timing;
    const D = () => Game.CONFIG.difficulty[quest.difficulty];
    const dual = quest.difficulty >= Game.CONFIG.timingDual.fromDifficulty;

    function makeBar(y, factor, keyLabel) {
      return { y, factor, keyLabel, pos: Math.random() * 0.3, dir: 1, center: 0.65, hits: 0, flash: 0, flashColor: "#fff" };
    }
    const bars = dual
      ? [makeBar(230, 1, "SPACE / F"), makeBar(420, Game.CONFIG.timingDual.bottomSpeedFactor, "J")]
      : [makeBar(320, 1, "SPACE")];
    bars.forEach(b => { b.center = U().rand(0.45, 0.85); });

    const m = {
      score: 0, misses: 0, hearts: null, over: false, copies: 0,
      stats: { dashesUsed: 0 },
      help: dual ? "A2" : "A",

      speedOf(b) { return (C().needleBaseSpeed + b.hits * C().speedUpPerHit) * D().speed * b.factor; },
      zoneOf(b) { return Math.max(C().minZoneWidth, C().goldZoneWidth * D().window - b.hits * C().zoneShrinkPerHit); },

      /* par = one hit per needle pass on every bar, without perfect bonuses */
      par() {
        const dur = Game.CONFIG.quest.durationSec;
        let total = 0;
        bars.forEach(b => {
          let t = 0, hits = 0;
          while (true) {
            const sp = (C().needleBaseSpeed + hits * C().speedUpPerHit) * D().speed * b.factor;
            t += 1 / sp;
            if (t > dur) break;
            hits++;
          }
          total += hits;
        });
        return Math.max(1, total * C().pointsPerHit);
      },

      update(dt) {
        bars.forEach(b => {
          b.pos += b.dir * this.speedOf(b) * dt;
          if (b.pos > 1) { b.pos = 2 - b.pos; b.dir = -1; }
          if (b.pos < 0) { b.pos = -b.pos; b.dir = 1; }
          b.flash = Math.max(0, b.flash - dt * 3);
        });
      },

      press(b) {
        const half = this.zoneOf(b) / 2;
        const off = Math.abs(b.pos - b.center);
        const x = BAR_X + b.pos * BAR_W;
        if (off <= half) {
          const perfect = off <= half * C().perfectShare;
          const pts = C().pointsPerHit + (perfect ? C().perfectBonus : 0);
          this.score += pts;
          this.copies++;
          b.hits++;
          b.flash = 1; b.flashColor = perfect ? "#E8B829" : "#ffffff";
          api.sfx(perfect ? "perfect" : "hit");
          api.float((perfect ? Game.STRINGS.perfect + " " : "") + "+" + pts, x, b.y - 30, perfect ? "#E8B829" : "#0038B8");
          // move the zone somewhere new, away from the needle
          const zw = this.zoneOf(b);
          let c, tries = 0;
          do { c = U().rand(zw / 2 + 0.04, 1 - zw / 2 - 0.04); tries++; } while (Math.abs(c - b.pos) < 0.25 && tries < 20);
          b.center = c;
        } else {
          this.misses++;
          b.flash = 1; b.flashColor = "#D64545";
          api.sfx("miss");
          api.shake();
          api.float(Game.STRINGS.miss, x, b.y - 30, "#D64545");
          if (this.misses >= C().maxMisses) this.over = true;
        }
      },

      keydown(code) {
        const dualCfg = Game.CONFIG.timingDual;
        if (dualCfg.keysTop.indexOf(code) >= 0) { this.press(bars[0]); return true; }
        if (dual && dualCfg.keysBottom.indexOf(code) >= 0) { this.press(bars[1]); return true; }
        return false;
      },
      mousedown() { this.press(bars[0]); },
      mousemove() {},
      keyup() {},

      hud() {
        return [{ label: Game.STRINGS.hud.misses, value: this.misses + " / " + C().maxMisses }];
      },

      draw(ctx, time) {
        // print shop background
        ctx.fillStyle = "#F2E3C6"; ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = "#e6d2ae";
        for (let x = 0; x < 1280; x += 160) ctx.fillRect(x, 0, 6, 560);
        ctx.fillStyle = "#8a5a35"; ctx.fillRect(0, 560, 1280, 160);
        ctx.fillStyle = "#7a4e2d";
        for (let x = 0; x < 1280; x += 90) ctx.fillRect(x, 560, 3, 160);
        // window
        ctx.fillStyle = "#cfe3f5"; U().roundRect(ctx, 1000, 70, 200, 120, 8); ctx.fill();
        ctx.strokeStyle = "#8a5a35"; ctx.lineWidth = 6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(1100, 70); ctx.lineTo(1100, 190); ctx.moveTo(1000, 130); ctx.lineTo(1200, 130); ctx.stroke();

        // printing press (original simple drawing)
        ctx.fillStyle = "#3b4656"; ctx.fillRect(60, 380, 210, 180);
        ctx.fillStyle = "#2a3340"; ctx.fillRect(80, 300, 30, 90); ctx.fillRect(220, 300, 30, 90);
        ctx.fillRect(70, 290, 190, 24);
        const press = bars[0].flash;
        ctx.fillStyle = "#596678"; ctx.fillRect(100, 320 + press * 40, 130, 26);
        ctx.fillStyle = "#fff"; ctx.fillRect(105, 368, 120, 10);
        // paper stack
        const sheets = Math.min(40, this.copies);
        for (let i = 0; i < sheets; i++) {
          ctx.fillStyle = i % 2 ? "#ffffff" : "#f4f1ea";
          ctx.fillRect(1090 + (i % 3), 686 - i * 4, 80, 5);
        }
        ctx.fillStyle = "#1E2A3A"; ctx.font = "600 18px Rubik, system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("× " + this.copies, 1100, 686 - sheets * 4 - 12);

        U().drawHerzl(ctx, 330, 690, 1.1, { armUp: bars[0].flash > 0.5 });

        // bars
        bars.forEach(b => {
          const zw = this.zoneOf(b);
          // key label
          ctx.fillStyle = "#1E2A3A"; ctx.font = "700 20px Rubik, system-ui, sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(b.keyLabel, BAR_X - 14, b.y + BAR_H / 2 + 7);
          // bar body
          ctx.fillStyle = "#1E2A3A";
          U().roundRect(ctx, BAR_X - 6, b.y - 6, BAR_W + 12, BAR_H + 12, 14); ctx.fill();
          ctx.fillStyle = "#fdf8ee";
          U().roundRect(ctx, BAR_X, b.y, BAR_W, BAR_H, 10); ctx.fill();
          // gold zone + perfect core
          const zx = BAR_X + (b.center - zw / 2) * BAR_W;
          ctx.fillStyle = "#E8B829"; ctx.fillRect(zx, b.y, zw * BAR_W, BAR_H);
          const pw = zw * C().perfectShare;
          ctx.fillStyle = "#f7dc7a"; ctx.fillRect(BAR_X + (b.center - pw) * BAR_W, b.y, pw * 2 * BAR_W, BAR_H);
          // flash
          if (b.flash > 0) {
            ctx.globalAlpha = b.flash * 0.6; ctx.fillStyle = b.flashColor;
            U().roundRect(ctx, BAR_X, b.y, BAR_W, BAR_H, 10); ctx.fill();
            ctx.globalAlpha = 1;
          }
          // needle
          const nx = BAR_X + b.pos * BAR_W;
          ctx.fillStyle = "#0038B8";
          ctx.fillRect(nx - 3, b.y - 16, 6, BAR_H + 32);
          ctx.beginPath(); ctx.moveTo(nx - 12, b.y - 22); ctx.lineTo(nx + 12, b.y - 22); ctx.lineTo(nx, b.y - 6); ctx.closePath(); ctx.fill();
        });
      }
    };
    return m;
  };
})();
