/* Mechanic B: "Journey". Side-scroller with 4 lanes. Dodge obstacles and walls, collect scrolls (signatures),
   grab power-ups (magnet pulls scrolls in, shield blocks one hit).
   Up/Down or W/S change lane (hold repeats), Shift = dash (short burst + invulnerable). */
(function () {
  Game.Mechanics = Game.Mechanics || {};
  const U = () => Game.Util;

  const ROAD_TOP = 330, LANE_H = 86, HERZL_X = 230;
  const KINDS = ["luggage", "sheep", "cloud"];

  Game.Mechanics.B = function (quest, api) {
    const C = () => Game.CONFIG.dodge;
    const D = () => Game.Util.diff(quest.level);
    const laneY = i => ROAD_TOP + LANE_H / 2 + i * LANE_H;

    const m = {
      score: 0, misses: 0, hearts: C().hearts, over: false,
      stats: { dashesUsed: 0 },
      help: "B",
      lane: 1, y: laneY(1), elapsed: 0, scrollX: 0,
      objects: [], obsTimer: 0, scrTimer: 0.4, powTimer: C().powerEveryMs * 0.5, wallTimer: C().wallEveryMs,
      dashT: 0, dashCd: 0, invulnT: 0, held: null, holdT: 0, magnetT: 0, shield: false,

      par() {
        const every = C().scrollEveryMs / D().density;
        const walls = Math.floor(Game.CONFIG.quest.durationSec * 1000 / (C().wallEveryMs / D().density));
        const count = Math.floor((Game.CONFIG.quest.durationSec * 1000 - 400) / every) + 1 + walls;
        return Math.max(1, count * C().pointsPerScroll);
      },

      speed() {
        const base = C().baseScrollSpeed * D().speed + C().speedRampPerSec * this.elapsed;
        return base * (this.dashT > 0 ? C().dashSpeedFactor : 1);
      },

      move(dir) {
        const nl = U().clamp(this.lane + dir, 0, C().lanes - 1);
        if (nl !== this.lane) { this.lane = nl; api.sfx("click"); }
      },

      laneFree(lane, minGap) {
        return !this.objects.some(o => o.lane === lane && o.x > 1280 - minGap);
      },

      spawn(type) {
        const lanes = [];
        for (let i = 0; i < C().lanes; i++) if (this.laneFree(i, 170)) lanes.push(i);
        if (!lanes.length) return;
        // never block every lane at the same x: obstacles only if at least one other lane stays free
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        this.objects.push({ type, lane, x: 1320, y: laneY(lane), kind: KINDS[Math.floor(Math.random() * KINDS.length)], done: false });
      },

      /* an obstacle wall across every lane but one: forces a quick lane change */
      spawnWall() {
        // the gap lane must be clear of recent obstacles, otherwise try again shortly
        const free = [];
        for (let i = 0; i < C().lanes; i++) if (!this.objects.some(o => o.lane === i && o.type === "obstacle" && o.x > 1280 - 300)) free.push(i);
        if (!free.length) return false;
        const gap = free[Math.floor(Math.random() * free.length)];
        for (let i = 0; i < C().lanes; i++) {
          if (i === gap) { this.objects.push({ type: "scroll", lane: i, x: 1320, y: laneY(i), done: false }); continue; }
          this.objects.push({ type: "obstacle", lane: i, x: 1320, y: laneY(i), kind: KINDS[i % KINDS.length], done: false });
        }
        return true;
      },
      spawnPower() {
        const lanes = [];
        for (let i = 0; i < C().lanes; i++) if (this.laneFree(i, 170)) lanes.push(i);
        if (!lanes.length) return;
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        this.objects.push({ type: Math.random() < 0.5 ? "magnet" : "shield", lane, x: 1320, y: laneY(lane), done: false });
      },

      update(dt) {
        this.elapsed += dt;
        this.dashT = Math.max(0, this.dashT - dt * 1000);
        this.dashCd = Math.max(0, this.dashCd - dt * 1000);
        this.invulnT = Math.max(0, this.invulnT - dt * 1000);

        // lane hold-repeat
        if (this.held) {
          this.holdT -= dt * 1000;
          if (this.holdT <= 0) { this.move(this.held); this.holdT = C().laneRepeatMs; }
        }
        // smooth lane change
        this.y += (laneY(this.lane) - this.y) * Math.min(1, dt * 18);

        const sp = this.speed();
        this.scrollX += sp * dt;

        // spawns (times shrink with density)
        this.obsTimer -= dt * 1000;
        if (this.obsTimer <= 0) { this.spawn("obstacle"); this.obsTimer = C().obstacleEveryMs / D().density * U().rand(0.8, 1.2); }
        this.scrTimer -= dt * 1000;
        if (this.scrTimer <= 0) { this.spawn("scroll"); this.scrTimer = C().scrollEveryMs / D().density; }
        this.powTimer -= dt * 1000;
        if (this.powTimer <= 0) { this.spawnPower(); this.powTimer = C().powerEveryMs * Game.Util.rand(0.8, 1.2); }
        this.wallTimer -= dt * 1000;
        if (this.wallTimer <= 0) {
          if (!this.spawnWall()) { this.wallTimer = 300; } else this.wallTimer = C().wallEveryMs / D().density * Game.Util.rand(0.85, 1.15); this.obsTimer = Math.max(this.obsTimer, 500);
        }
        this.magnetT = Math.max(0, this.magnetT - dt * 1000);

        const invuln = this.dashT > 0 || this.invulnT > 0;
        this.objects.forEach(o => {
          o.x -= sp * dt;
          if (o.done) return;
          // magnet pulls nearby scrolls into Herzl's lane
          if (o.type === "scroll" && this.magnetT > 0 && o.x < HERZL_X + C().magnetRange && o.x > HERZL_X - 40) {
            o.y += (this.y - o.y) * Math.min(1, dt * 10);
            o.x -= sp * dt * 0.6;
          }
          const sameLane = Math.abs(this.y - o.y) < LANE_H * 0.45;
          if (sameLane && Math.abs(o.x - HERZL_X) < 52) {
            if (o.type === "scroll") {
              o.done = true;
              this.score += C().pointsPerScroll;
              api.sfx("hit");
              api.float("+" + C().pointsPerScroll, HERZL_X + 20, this.y - 70, "#0038B8");
            } else if (o.type === "magnet") {
              o.done = true; this.magnetT = C().magnetMs;
              api.sfx("perfect"); api.float("MAGNET!", HERZL_X + 20, this.y - 80, "#7B4FC9");
            } else if (o.type === "shield") {
              o.done = true; this.shield = true;
              api.sfx("perfect"); api.float("SHIELD!", HERZL_X + 20, this.y - 80, "#2E9E5B");
            } else if (!invuln) {
              o.done = true;
              if (this.shield) {
                this.shield = false; this.invulnT = C().hitInvulnMs;
                api.sfx("click"); api.float("Blocked!", HERZL_X, this.y - 80, "#2E9E5B");
                return;
              }
              this.hearts--;
              this.misses++;
              this.invulnT = C().hitInvulnMs;
              api.sfx("miss");
              api.shake();
              api.float("-♥", HERZL_X, this.y - 80, "#D64545");
              if (this.hearts <= 0) this.over = true;
            }
          }
        });
        this.objects = this.objects.filter(o => o.x > -120 && !(o.done && o.type !== "obstacle"));
      },

      keydown(code, e) {
        if (code === "ArrowUp" || code === "KeyW") {
          if (!e.repeat) { this.move(-1); this.held = -1; this.holdT = C().laneRepeatMs * 2; }
          return true;
        }
        if (code === "ArrowDown" || code === "KeyS") {
          if (!e.repeat) { this.move(1); this.held = 1; this.holdT = C().laneRepeatMs * 2; }
          return true;
        }
        if (code === "ShiftLeft" || code === "ShiftRight") {
          if (this.dashCd <= 0 && !e.repeat) {
            this.dashT = C().dashMs; this.dashCd = C().dashCooldownMs;
            this.stats.dashesUsed++;
            api.sfx("dash");
          }
          return true;
        }
        return false;
      },
      keyup(code) {
        if ((code === "ArrowUp" || code === "KeyW") && this.held === -1) this.held = null;
        if ((code === "ArrowDown" || code === "KeyS") && this.held === 1) this.held = null;
      },
      mousedown() {},
      mousemove() {},

      hud() {
        const ready = this.dashCd <= 0;
        return [
          { label: Game.STRINGS.hud.hearts, value: "♥".repeat(Math.max(0, this.hearts)) + "♡".repeat(Math.max(0, C().hearts - this.hearts)) },
          { label: Game.STRINGS.hud.dash, value: ready ? "READY" : (this.dashCd / 1000).toFixed(1) + "s" },
          { label: "Power", value: (this.shield ? "🛡" : "") + (this.magnetT > 0 ? "🧲" + Math.ceil(this.magnetT / 1000) : "") || "–" }
        ];
      },

      draw(ctx, time) {
        // sky
        const g = ctx.createLinearGradient(0, 0, 0, ROAD_TOP);
        g.addColorStop(0, "#9fd0f0"); g.addColorStop(1, "#e9f5fb");
        ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, ROAD_TOP);
        // sun
        ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(1120, 80, 40, 0, Math.PI * 2); ctx.fill();
        // far hills (parallax)
        this.hills(ctx, 0.15, 250, 40, "#b8d6a6", 0.006);
        this.hills(ctx, 0.35, 290, 30, "#8fbf7c", 0.011);
        // telegraph poles
        ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 5;
        const off = (this.scrollX * 0.6) % 260;
        for (let x = -off; x < 1300; x += 260) {
          ctx.beginPath(); ctx.moveTo(x, ROAD_TOP); ctx.lineTo(x, ROAD_TOP - 90); ctx.moveTo(x - 18, ROAD_TOP - 80); ctx.lineTo(x + 18, ROAD_TOP - 80); ctx.stroke();
        }
        // road
        ctx.fillStyle = "#c9b48c"; ctx.fillRect(0, ROAD_TOP, 1280, LANE_H * C().lanes);
        ctx.fillStyle = "#7da35f"; ctx.fillRect(0, ROAD_TOP + LANE_H * C().lanes, 1280, 720);
        ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 4; ctx.setLineDash([40, 30]);
        ctx.lineDashOffset = this.scrollX % 70;
        for (let i = 1; i < C().lanes; i++) {
          const y = ROAD_TOP + i * LANE_H;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
        }
        ctx.setLineDash([]);

        // objects
        this.objects.forEach(o => {
          const y = laneY(o.lane);
          if (o.type === "scroll") this.drawScroll(ctx, o.x, o.y, time);
          else if (o.type === "magnet" || o.type === "shield") this.drawPower(ctx, o, time);
          else if (!o.done) this.drawObstacle(ctx, o, y, time);
        });

        // Herzl's carriage
        const blink = this.invulnT > 0 && Math.floor(time * 12) % 2 === 0;
        if (!blink) this.drawCarriage(ctx, HERZL_X, this.y, time);
        if (this.shield) {
          ctx.strokeStyle = "rgba(46,158,91,0.85)"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(HERZL_X, this.y - 20, 70 + Math.sin(time * 6) * 3, 0, Math.PI * 2); ctx.stroke();
        }
        if (this.magnetT > 0) {
          ctx.strokeStyle = "rgba(123,79,201,0.5)"; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
          ctx.beginPath(); ctx.arc(HERZL_X, this.y - 10, 90 + (time * 60) % 40, -0.8, 0.8); ctx.stroke(); ctx.setLineDash([]);
        }
        if (this.dashT > 0) {
          ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 4;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath(); ctx.moveTo(HERZL_X - 80 - i * 25, this.y - 30 + i * 14); ctx.lineTo(HERZL_X - 150 - i * 25, this.y - 30 + i * 14); ctx.stroke();
          }
        }
      },

      hills(ctx, factor, base, amp, color, freq) {
        const off = this.scrollX * factor;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(0, ROAD_TOP);
        for (let x = 0; x <= 1280; x += 20) ctx.lineTo(x, base - amp * Math.sin((x + off) * freq) - amp * 0.5 * Math.sin((x + off) * freq * 2.3));
        ctx.lineTo(1280, ROAD_TOP); ctx.closePath(); ctx.fill();
      },

      drawCarriage(ctx, x, y, time) {
        U().drawHerzl(ctx, x + 5, y + 6, 0.62);
        ctx.fillStyle = "#7b3f1d";
        U().roundRect(ctx, x - 55, y - 28, 110, 40, 10); ctx.fill();
        ctx.fillStyle = "#0038B8"; ctx.fillRect(x - 55, y - 12, 110, 6);
        const rot = (this.scrollX / 22) % (Math.PI * 2);
        [-32, 32].forEach(dx => {
          ctx.fillStyle = "#2a1a10"; ctx.beginPath(); ctx.arc(x + dx, y + 16, 15, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#d9b98a"; ctx.lineWidth = 3;
          for (let k = 0; k < 3; k++) {
            const a = rot + k * Math.PI / 3;
            ctx.beginPath(); ctx.moveTo(x + dx - Math.cos(a) * 12, y + 16 - Math.sin(a) * 12); ctx.lineTo(x + dx + Math.cos(a) * 12, y + 16 + Math.sin(a) * 12); ctx.stroke();
          }
        });
      },

      drawPower(ctx, o, time) {
        const bob = Math.sin(time * 6 + o.x * 0.02) * 5;
        ctx.save(); ctx.translate(o.x, o.y - 14 + bob);
        ctx.fillStyle = o.type === "magnet" ? "#7B4FC9" : "#2E9E5B";
        ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = "#fff";
        if (o.type === "magnet") {
          ctx.lineWidth = 7; ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(0, -2, 10, Math.PI, 0, true); ctx.stroke();
          ctx.fillStyle = "#D64545"; ctx.fillRect(-13, -4, 7, 8); ctx.fillRect(6, -4, 7, 8);
        } else {
          ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(11, -7); ctx.lineTo(9, 6); ctx.lineTo(0, 13); ctx.lineTo(-9, 6); ctx.lineTo(-11, -7); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      },

      drawScroll(ctx, x, y, time) {
        const bob = Math.sin(time * 5 + x * 0.02) * 4;
        ctx.save(); ctx.translate(x, y - 10 + bob);
        ctx.fillStyle = "#fbf1d9"; ctx.fillRect(-20, -14, 40, 28);
        ctx.fillStyle = "#e3cfa3";
        ctx.beginPath(); ctx.arc(-20, 0, 9, 0, Math.PI * 2); ctx.arc(20, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0038B8"; ctx.fillRect(-4, -14, 8, 28);
        ctx.strokeStyle = "#a8936a"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-7, -6); ctx.moveTo(7, 6); ctx.lineTo(14, 6); ctx.stroke();
        ctx.restore();
      },

      drawObstacle(ctx, o, y, time) {
        ctx.save(); ctx.translate(o.x, y);
        if (o.kind === "luggage") {
          ctx.fillStyle = "#6e4528"; U().roundRect(ctx, -30, -40, 60, 44, 6); ctx.fill();
          ctx.fillStyle = "#c9a26b"; ctx.fillRect(-30, -24, 60, 6);
          ctx.strokeStyle = "#3d2616"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -42, 9, Math.PI, 0); ctx.stroke();
        } else if (o.kind === "sheep") {
          ctx.fillStyle = "#ffffff";
          [[-16, -22], [0, -28], [16, -22], [-8, -12], [10, -12]].forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 14, 0, Math.PI * 2); ctx.fill(); });
          ctx.fillStyle = "#222"; ctx.beginPath(); ctx.ellipse(-30, -24, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(-16, -4, 5, 10); ctx.fillRect(12, -4, 5, 10);
          ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-33, -27, 2, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#7d8794";
          [[-18, -34], [0, -42], [18, -34]].forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 17, 0, Math.PI * 2); ctx.fill(); });
          ctx.fillRect(-34, -36, 68, 16);
          ctx.strokeStyle = "#4a90d9"; ctx.lineWidth = 3;
          const t = (time * 3) % 1;
          for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 12, -16 + t * 14); ctx.lineTo(k * 12 - 3, -6 + t * 14); ctx.stroke(); }
        }
        ctx.restore();
      }
    };
    return m;
  };
})();
