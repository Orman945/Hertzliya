/* Mechanic C: "Speech". Point at a listener with the mouse and press the key matching their symbol
   (1-4 or Q/W/E/R) before their patience runs out. */
(function () {
  Game.Mechanics = Game.Mechanics || {};
  const U = () => Game.Util;

  // symbols differ by shape AND colour (not colour alone)
  const SYMBOLS = [
    { name: "circle", color: "#D64545" },
    { name: "triangle", color: "#2E9E5B" },
    { name: "square", color: "#E07B24" },
    { name: "diamond", color: "#7B4FC9" }
  ];
  const SLOTS = [];
  [360, 560].forEach((y, row) => {
    for (let i = 0; i < 5; i++) SLOTS.push({ x: 420 + i * 175 + (row ? 85 : 0), y });
  });
  const SHIRTS = ["#8d6e63", "#5d7a8c", "#a17c4b", "#6b705c", "#9c6b6b", "#4f6d7a"];

  function drawSymbol(ctx, idx, x, y, r) {
    const s = SYMBOLS[idx];
    ctx.fillStyle = s.color;
    ctx.beginPath();
    if (s.name === "circle") ctx.arc(x, y, r, 0, Math.PI * 2);
    else if (s.name === "triangle") { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); }
    else if (s.name === "square") ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    else { ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.1); ctx.lineTo(x - r, y); ctx.closePath(); }
    ctx.fill();
  }

  Game.Mechanics.C = function (quest, api) {
    const C = () => Game.CONFIG.persuade;
    const D = () => Game.CONFIG.difficulty[quest.difficulty];

    const m = {
      score: 0, misses: 0, hearts: null, over: false,
      stats: { dashesUsed: 0 },
      help: "C",
      listeners: [], spawnT: 0.3, mx: -1, my: -1, hovered: null, hintT: 0,

      par() {
        const every = C().spawnEveryMs / D().density;
        const count = Math.floor((Game.CONFIG.quest.durationSec * 1000 - 300) / every) + 1;
        return Math.max(1, count * C().pointsPerConvert);
      },

      active() { return this.listeners.filter(l => l.state === "waiting"); },

      spawn() {
        if (this.active().length >= C().maxOnScreen) return;
        const used = this.listeners.map(l => l.slot);
        const free = SLOTS.map((s, i) => i).filter(i => used.indexOf(i) < 0);
        if (!free.length) return;
        const slot = free[Math.floor(Math.random() * free.length)];
        const patience = C().patienceMs * D().window;
        this.listeners.push({
          slot, x: SLOTS[slot].x, y: SLOTS[slot].y,
          sym: Math.floor(Math.random() * Math.min(4, C().symbols)),
          shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)],
          patience, left: patience, state: "waiting", fade: 0, pop: 0
        });
      },

      update(dt) {
        this.spawnT -= dt * 1000;
        if (this.spawnT <= 0) { this.spawn(); this.spawnT = C().spawnEveryMs / D().density; }
        this.hintT = Math.max(0, this.hintT - dt);
        this.listeners.forEach(l => {
          l.pop = Math.min(1, l.pop + dt * 5);
          if (l.state === "waiting") {
            l.left -= dt * 1000;
            if (l.left <= 0) {
              l.state = "lost";
              this.misses++;
              api.sfx("miss");
              api.float(Game.STRINGS.miss, l.x, l.y - 150, "#D64545");
              if (this.misses >= C().maxMisses) this.over = true;
            }
          } else {
            l.fade += dt;
          }
        });
        this.listeners = this.listeners.filter(l => l.fade < 0.8);
        this.updateHover();
      },

      updateHover() {
        let best = null, bd = 1e9;
        this.listeners.forEach(l => {
          if (l.state !== "waiting") return;
          const inside = this.mx > l.x - 55 && this.mx < l.x + 55 && this.my > l.y - 175 && this.my < l.y + 10;
          const d = Math.abs(this.mx - l.x) + Math.abs(this.my - (l.y - 80));
          if (inside && d < bd) { bd = d; best = l; }
        });
        this.hovered = best;
      },

      keydown(code) {
        let idx = C().keys.indexOf(code);
        if (idx < 0) idx = C().altKeys.indexOf(code);
        if (idx < 0 || idx >= C().symbols) return false;
        const l = this.hovered;
        if (!l) { this.hintT = 1.2; return true; }
        if (l.sym === idx) {
          l.state = "won";
          this.score += C().pointsPerConvert;
          api.sfx("hit");
          api.float("+" + C().pointsPerConvert, l.x, l.y - 150, "#0038B8");
        } else {
          l.state = "lost";
          this.misses++;
          api.sfx("miss");
          api.shake();
          api.float(Game.STRINGS.miss, l.x, l.y - 150, "#D64545");
          if (this.misses >= C().maxMisses) this.over = true;
        }
        this.updateHover();
        return true;
      },
      keyup() {},
      mousemove(x, y) { this.mx = x; this.my = y; this.updateHover(); },
      mousedown(x, y) { this.mousemove(x, y); },

      hud() {
        return [{ label: Game.STRINGS.hud.misses, value: this.misses + " / " + C().maxMisses }];
      },

      draw(ctx, time) {
        // congress hall
        ctx.fillStyle = "#efe2c8"; ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = "#e2d0ab";
        for (let x = 40; x < 1280; x += 200) { ctx.fillRect(x, 0, 40, 600); ctx.fillRect(x - 10, 0, 60, 24); }
        // banner
        ctx.fillStyle = "#ffffff"; ctx.fillRect(420, 74, 700, 64);
        ctx.fillStyle = "#0038B8"; ctx.fillRect(420, 80, 700, 8); ctx.fillRect(420, 124, 700, 8);
        ctx.fillStyle = "#1E2A3A"; ctx.font = "700 26px Rubik, system-ui, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(quest.isDaily ? "DAILY CONGRESS" : "CONGRESS", 770, 115);
        // floor
        ctx.fillStyle = "#9b6b43"; ctx.fillRect(0, 600, 1280, 120);
        // podium + Herzl
        U().drawHerzl(ctx, 170, 540, 1.25, { armUp: Math.sin(time * 3) > 0.3 });
        ctx.fillStyle = "#6e4528"; ctx.fillRect(100, 470, 150, 170);
        ctx.fillStyle = "#0038B8"; ctx.fillRect(100, 500, 150, 12);

        // listeners (back row first)
        this.listeners.slice().sort((a, b) => a.y - b.y).forEach(l => this.drawListener(ctx, l, time));

        // symbol legend
        ctx.fillStyle = "rgba(30,42,58,0.9)"; U().roundRect(ctx, 380, 650, 800, 58, 14); ctx.fill();
        for (let i = 0; i < Math.min(4, C().symbols); i++) {
          const x = 440 + i * 190;
          drawSymbol(ctx, i, x, 679, 14);
          ctx.fillStyle = "#fff"; ctx.font = "700 20px Rubik, system-ui, sans-serif"; ctx.textAlign = "left";
          ctx.fillText("= " + (i + 1) + " / " + "QWER"[i], x + 24, 686);
        }
        if (this.hintT > 0) {
          ctx.globalAlpha = Math.min(1, this.hintT * 2);
          ctx.fillStyle = "#1E2A3A"; ctx.font = "700 24px Rubik, system-ui, sans-serif"; ctx.textAlign = "center";
          ctx.fillText(Game.STRINGS.pointHint, 780, 172);
          ctx.globalAlpha = 1;
        }
      },

      drawListener(ctx, l, time) {
        const a = l.state === "waiting" ? 1 : Math.max(0, 1 - l.fade / 0.8);
        const s = 0.6 + 0.4 * l.pop;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(l.x, l.y);
        ctx.scale(s, s);
        const hov = this.hovered === l;
        if (hov) {
          ctx.strokeStyle = "#0038B8"; ctx.lineWidth = 5; ctx.setLineDash([10, 6]);
          U().roundRect(ctx, -58, -178, 116, 190, 18); ctx.stroke(); ctx.setLineDash([]);
        }
        // body
        const won = l.state === "won";
        const lost = l.state === "lost";
        ctx.fillStyle = won ? "#ffffff" : lost ? "#9aa1ab" : l.shirt;
        U().roundRect(ctx, -30, -70, 60, 72, 16); ctx.fill();
        if (won) { ctx.fillStyle = "#0038B8"; ctx.fillRect(-30, -60, 60, 8); ctx.fillRect(-30, -20, 60, 8); }
        ctx.fillStyle = "#F1C9A5"; ctx.beginPath(); ctx.arc(0, -88, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3a2a1e"; ctx.beginPath(); ctx.arc(0, -96, 18, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#1a1a1a";
        ctx.beginPath(); ctx.arc(-7, -88, 2.4, 0, Math.PI * 2); ctx.arc(7, -88, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 2;
        ctx.beginPath();
        if (won) ctx.arc(0, -80, 6, 0.1 * Math.PI, 0.9 * Math.PI); else if (lost) ctx.arc(0, -74, 6, 1.1 * Math.PI, 1.9 * Math.PI); else { ctx.moveTo(-5, -78); ctx.lineTo(5, -78); }
        ctx.stroke();
        if (l.state === "waiting") {
          // speech bubble with symbol
          ctx.fillStyle = "#ffffff"; U().roundRect(ctx, -30, -168, 60, 52, 12); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-6, -117); ctx.lineTo(6, -117); ctx.lineTo(0, -108); ctx.closePath(); ctx.fill();
          drawSymbol(ctx, l.sym, 0, -142, 15);
          // patience bar
          const p = Math.max(0, l.left / l.patience);
          ctx.fillStyle = "#d9d9d9"; ctx.fillRect(-32, 10, 64, 8);
          ctx.fillStyle = p > 0.5 ? "#2E9E5B" : p > 0.25 ? "#E8B829" : "#D64545";
          ctx.fillRect(-32, 10, 64 * p, 8);
        }
        ctx.restore();
      }
    };
    return m;
  };

  Game.Mechanics.drawSymbol = drawSymbol;
})();
