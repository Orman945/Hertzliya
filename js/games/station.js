/* Mechanic S: "Station Dash". Top-down: walk Herzl (WASD / arrows) through a crowded 1890s train station,
   grab tickets, dodge porters and reach the train on the right. Every station has a new random layout;
   reach the train and the next, busier station starts right away. */
(function () {
  Game.Mechanics = Game.Mechanics || {};
  const U = () => Game.Util;
  const OX = 10, OY = 60, PR = 16; // grid offset, player radius

  Game.Mechanics.S = function (quest, api) {
    const C = () => Game.CONFIG.station;
    const D = () => Game.Util.diff(quest.level);
    const T = () => C().tile;

    const m = {
      score: 0, misses: 0, hearts: C().hearts, over: false,
      stats: { dashesUsed: 0, stations: 0 },
      help: "S",
      grid: [], tickets: [], porters: [], px: 0, py: 0, keys: {}, invulnT: 0, stationN: 0, banner: 0, walkT: 0,

      par() {
        const stations = Game.CONFIG.quest.durationSec / C().parSecPerStation;
        return Math.max(1, Math.round(stations * (C().exitBonus + C().tickets * C().ticketPoints * 0.5)));
      },

      cellFree(c, r) { return c >= 0 && r >= 0 && c < C().cols && r < C().rows && this.grid[r][c] === 0; },

      reachable(sc, sr) {
        const seen = {}; const q = [[sc, sr]]; seen[sc + "," + sr] = 1; const out = [];
        while (q.length) {
          const [c, r] = q.shift(); out.push([c, r]);
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => {
            const nc = c + dc, nr = r + dr, k = nc + "," + nr;
            if (!seen[k] && this.cellFree(nc, nr)) { seen[k] = 1; q.push([nc, nr]); }
          });
        }
        return out;
      },

      newStation() {
        const cols = C().cols, rows = C().rows, startR = Math.floor(rows / 2);
        let cells;
        for (let attempt = 0; attempt < 40; attempt++) {
          this.grid = [];
          for (let r = 0; r < rows; r++) this.grid.push(new Array(cols).fill(0));
          // benches (2-3 wide), pillars and luggage carts, never in the first 2 columns or the platform column
          const blocks = Math.round(cols * rows * C().obstacleDensity / 2);
          for (let b = 0; b < blocks; b++) {
            const c = U().randInt(2, cols - 3), r = U().randInt(0, rows - 1);
            const horiz = Math.random() < 0.6;
            const len = Math.random() < 0.5 ? 1 : U().randInt(2, 3);
            for (let k = 0; k < len; k++) {
              const cc = horiz ? c + k : c, rr = horiz ? r : r + k;
              if (cc < cols - 2 && rr < rows) this.grid[rr][cc] = 1;
            }
          }
          cells = this.reachable(0, startR);
          if (cells.some(([c]) => c === cols - 1)) break;
        }
        this.px = OX + T() / 2; this.py = OY + startR * T() + T() / 2;
        // tickets on reachable cells away from the start
        const spots = cells.filter(([c]) => c >= 3 && c <= cols - 2);
        this.tickets = [];
        for (let i = 0; i < C().tickets && spots.length; i++) {
          const [c, r] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
          this.tickets.push({ x: OX + c * T() + T() / 2, y: OY + r * T() + T() / 2, got: false });
        }
        // porters patrol straight lines
        const n = Math.round(C().portersBase + C().portersPerLevel * (quest.level - 1) + C().extraPorterPerStation * this.stationN);
        this.porters = [];
        for (let i = 0; i < n && spots.length; i++) {
          const [c, r] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
          const horiz = Math.random() < 0.5;
          this.porters.push({ x: OX + c * T() + T() / 2, y: OY + r * T() + T() / 2, dx: horiz ? (Math.random() < 0.5 ? 1 : -1) : 0, dy: horiz ? 0 : (Math.random() < 0.5 ? 1 : -1), sp: C().porterSpeed * D().speed * U().rand(0.85, 1.2) });
        }
        this.banner = 1.2;
      },

      solidAt(x, y) {
        const c = Math.floor((x - OX) / T()), r = Math.floor((y - OY) / T());
        if (c < 0 || r < 0 || c >= C().cols || r >= C().rows) return true;
        return this.grid[r][c] === 1;
      },
      boxHits(x, y, rad) {
        return this.solidAt(x - rad, y - rad) || this.solidAt(x + rad, y - rad) || this.solidAt(x - rad, y + rad) || this.solidAt(x + rad, y + rad);
      },

      update(dt) {
        if (!this.grid.length) this.newStation();
        this.invulnT = Math.max(0, this.invulnT - dt * 1000);
        this.banner = Math.max(0, this.banner - dt);
        let vx = 0, vy = 0;
        if (this.keys.left) vx -= 1; if (this.keys.right) vx += 1;
        if (this.keys.up) vy -= 1; if (this.keys.down) vy += 1;
        const len = Math.hypot(vx, vy) || 1;
        const sp = C().playerSpeed;
        const nx = this.px + vx / len * sp * dt, ny = this.py + vy / len * sp * dt;
        if (!this.boxHits(nx, this.py, PR)) this.px = nx;
        if (!this.boxHits(this.px, ny, PR)) this.py = ny;
        if (vx || vy) this.walkT += dt;

        // porters walk back and forth
        this.porters.forEach(p => {
          const nx = p.x + p.dx * p.sp * dt, ny = p.y + p.dy * p.sp * dt;
          // porters stay off the platform column so the train door is always reachable
          if (this.boxHits(nx, ny, 20) || nx > OX + (C().cols - 1) * T() - 22) { p.dx = -p.dx; p.dy = -p.dy; }
          else { p.x = nx; p.y = ny; }
          if (this.invulnT <= 0 && Math.hypot(p.x - this.px, p.y - this.py) < PR + 20) {
            this.hearts--; this.misses++; this.invulnT = C().hitInvulnMs;
            api.sfx("miss"); api.shake(); api.float("-♥", this.px, this.py - 40, "#D64545");
            if (this.hearts <= 0) this.over = true;
          }
        });
        // tickets
        this.tickets.forEach(t => {
          if (!t.got && Math.hypot(t.x - this.px, t.y - this.py) < PR + 16) {
            t.got = true; this.score += C().ticketPoints;
            api.sfx("hit"); api.float("+" + C().ticketPoints, t.x, t.y - 30, "#0038B8");
          }
        });
        // reached the train?
        if (this.px > OX + (C().cols - 1) * T() + 6) {
          this.score += C().exitBonus;
          this.stats.stations++;
          this.stationN++;
          api.sfx("win"); api.float(Game.STRINGS.allAboard + " +" + C().exitBonus, 1100, 360, "#E8B829");
          this.newStation();
        }
      },

      keydown(code) {
        const map = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" };
        if (map[code]) { this.keys[map[code]] = true; return true; }
        return false;
      },
      keyup(code) {
        const map = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" };
        if (map[code]) this.keys[map[code]] = false;
      },
      clearInput() { this.keys = {}; },
      mousemove() {},
      mousedown() {},

      hud() {
        return [
          { label: Game.STRINGS.hud.hearts, value: "♥".repeat(Math.max(0, this.hearts)) + "♡".repeat(Math.max(0, C().hearts - this.hearts)) },
          { label: Game.STRINGS.hud.station, value: this.stationN + 1 }
        ];
      },

      draw(ctx, time) {
        if (!this.grid.length) this.newStation();
        const t = T();
        // tiled floor
        for (let r = 0; r < C().rows; r++) for (let c = 0; c < C().cols; c++) {
          ctx.fillStyle = (r + c) % 2 ? "#e9dcc0" : "#f2e6cc";
          ctx.fillRect(OX + c * t, OY + r * t, t, t);
        }
        ctx.fillStyle = "#1E2A3A"; ctx.fillRect(0, 58, OX, 662); ctx.fillRect(OX + C().cols * t, 58, 10, 662);
        // platform edge + train on the right
        const px = OX + (C().cols - 1) * t;
        ctx.fillStyle = "#d9c9a3"; ctx.fillRect(px, OY, t, C().rows * t);
        ctx.fillStyle = "#E8B829"; ctx.fillRect(px, OY, 6, C().rows * t);
        ctx.fillStyle = "#0038B8"; ctx.fillRect(px + 20, OY + 10, 40, C().rows * t - 20);
        ctx.fillStyle = "#cfe3f5";
        for (let r = 0; r < C().rows; r += 2) ctx.fillRect(px + 28, OY + r * t + 18, 24, 26);
        // start mat
        ctx.fillStyle = "rgba(46,158,91,0.25)"; ctx.fillRect(OX, OY + Math.floor(C().rows / 2) * t, t, t);

        // obstacles
        for (let r = 0; r < C().rows; r++) for (let c = 0; c < C().cols; c++) {
          if (this.grid[r][c] !== 1) continue;
          const x = OX + c * t, y = OY + r * t;
          const kind = (r * 7 + c * 3) % 3;
          if (kind === 0) { // bench
            ctx.fillStyle = "#7b4a2a"; U().roundRect(ctx, x + 4, y + 14, t - 8, t - 28, 6); ctx.fill();
            ctx.fillStyle = "#5a361e"; ctx.fillRect(x + 4, y + 10, t - 8, 6);
          } else if (kind === 1) { // pillar
            ctx.fillStyle = "#b9b0a0"; ctx.beginPath(); ctx.arc(x + t / 2, y + t / 2, t / 2 - 6, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#8c8476"; ctx.lineWidth = 4; ctx.stroke();
          } else { // luggage
            ctx.fillStyle = "#6e4528"; U().roundRect(ctx, x + 8, y + 12, t - 16, t - 22, 6); ctx.fill();
            ctx.fillStyle = "#c9a26b"; ctx.fillRect(x + 8, y + t / 2 - 3, t - 16, 6);
          }
        }
        // tickets
        this.tickets.forEach(tk => {
          if (tk.got) return;
          const bob = Math.sin(time * 5 + tk.x) * 3;
          ctx.save(); ctx.translate(tk.x, tk.y + bob); ctx.rotate(-0.2);
          ctx.fillStyle = "#E8B829"; U().roundRect(ctx, -16, -10, 32, 20, 4); ctx.fill();
          ctx.strokeStyle = "#1E2A3A"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "#1E2A3A"; ctx.fillRect(-9, -2, 18, 3);
          ctx.restore();
        });
        // porters (top-down: round body, cap)
        this.porters.forEach(p => {
          ctx.fillStyle = "#7a2e2e"; ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#c46a2f"; ctx.fillRect(p.x - 14 + p.dx * 8, p.y - 10 + p.dy * 8, 28, 20);
          ctx.fillStyle = "#1E2A3A"; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
        });
        // Herzl (top-down: bowler hat seen from above, beard pointing the way)
        if (!(this.invulnT > 0 && Math.floor(time * 12) % 2 === 0)) {
          const step = Math.sin(this.walkT * 14) * 3;
          ctx.fillStyle = "#1E2A3A"; ctx.beginPath(); ctx.arc(this.px, this.py, PR + 2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#151d29"; ctx.beginPath(); ctx.arc(this.px - 7, this.py + 10 + step, 5, 0, Math.PI * 2); ctx.arc(this.px + 7, this.py + 10 - step, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(this.px, this.py - 2, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#333"; ctx.beginPath(); ctx.arc(this.px, this.py - 2, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#0038B8"; ctx.fillRect(this.px - 3, this.py + 12, 6, 6);
        }
        if (this.banner > 0) {
          ctx.globalAlpha = Math.min(1, this.banner * 2);
          ctx.fillStyle = "rgba(30,42,58,0.85)"; U().roundRect(ctx, 470, 300, 340, 70, 16); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.font = "800 32px Rubik, system-ui, sans-serif"; ctx.textAlign = "center";
          ctx.fillText(Game.STRINGS.hud.station + " " + (this.stationN + 1), 640, 347);
          ctx.globalAlpha = 1;
        }
      }
    };
    return m;
  };
})();
