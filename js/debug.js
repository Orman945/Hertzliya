/* Debug panel, only with ?debug=1. Live FPS, CONFIG of the active mechanic, cheat buttons
   and sliders that change balance values live (mechanics read CONFIG every frame). */
(function () {
  const SLIDERS = [
    ["quest.durationSec", 5, 60, 1],
    ["timing.needleBaseSpeed", 0.3, 2.5, 0.05],
    ["timing.goldZoneWidth", 0.05, 0.5, 0.01],
    ["timing.speedUpPerHit", 0, 0.2, 0.01],
    ["dodge.baseScrollSpeed", 100, 700, 10],
    ["dodge.obstacleEveryMs", 300, 2000, 50],
    ["dodge.scrollEveryMs", 400, 2500, 50],
    ["persuade.spawnEveryMs", 400, 3000, 50],
    ["persuade.patienceMs", 800, 5000, 100]
  ];
  const MECH_KEY = { A: "timing", B: "dodge", C: "persuade" };

  function getPath(path) { return path.split(".").reduce((o, k) => o[k], Game.CONFIG); }
  function setPath(path, v) {
    const ks = path.split(".");
    const last = ks.pop();
    ks.reduce((o, k) => o[k], Game.CONFIG)[last] = v;
  }

  const Debug = {
    active: false,
    frames: 0, acc: 0, fps: 0,

    init(app, runner) {
      this.app = app; this.runner = runner; this.active = true;
      const p = document.getElementById("debug-panel");
      p.hidden = false;
      let html = '<button id="dbg-toggle">DEBUG ▸</button> FPS: <b id="dbg-fps">-</b><div id="dbg-body" hidden>' +
        "<h3>v" + Game.CONFIG.version + " · date: " + Game.Util.today() + "</h3>" +
        '<div class="small">Override date: add &amp;date=YYYY-MM-DD to the URL</div>' +
        '<div><button id="dbg-win">Win quest</button><button id="dbg-unlock">Unlock all</button><button id="dbg-daily">Clear daily today</button></div>' +
        "<h3>Sliders (live)</h3>";
      SLIDERS.forEach(([path, min, max, step]) => {
        const id = "dbg-" + path.replace(/\./g, "-");
        html += '<label>' + path + ' = <b id="' + id + '-v">' + getPath(path) + "</b>" +
          '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + getPath(path) + '"></label>';
      });
      html += '<h3>Active mechanic CONFIG</h3><pre id="dbg-cfg">-</pre></div>';
      p.innerHTML = html;
      document.getElementById("dbg-toggle").addEventListener("click", () => {
        const body = document.getElementById("dbg-body");
        body.hidden = !body.hidden;
        document.getElementById("dbg-toggle").textContent = body.hidden ? "DEBUG ▸" : "DEBUG ▾";
      });

      SLIDERS.forEach(([path]) => {
        const id = "dbg-" + path.replace(/\./g, "-");
        const input = document.getElementById(id);
        input.addEventListener("input", () => {
          const v = Number(input.value);
          // keep the remaining time consistent when the duration changes mid-quest
          if (path === "quest.durationSec" && runner.state !== "idle") runner.timeLeft += v - Game.CONFIG.quest.durationSec;
          setPath(path, v);
          document.getElementById(id + "-v").textContent = v;
          this.showCfg();
        });
        // keyboard focus on sliders must not leak into the game
        input.addEventListener("keydown", e => e.stopPropagation());
      });
      document.getElementById("dbg-win").addEventListener("click", () => runner.forceWin());
      document.getElementById("dbg-unlock").addEventListener("click", () => {
        const d = Game.Storage.data;
        Game.CONFIG.quests.forEach(q => {
          const r = d.regions[q.id];
          r.won = true; r.stars = Math.max(1, r.stars);
          if (d.postcards.indexOf(q.id) < 0) d.postcards.push(q.id);
        });
        Game.Storage.save();
        if (Game.UI.current === "map") app.toMap();
      });
      document.getElementById("dbg-daily").addEventListener("click", () => {
        const dl = Game.Storage.data.daily;
        if (dl.lastWinDate === Game.Util.today()) {
          dl.lastWinDate = Game.Util.addDays(Game.Util.today(), -1);
          dl.streak = Math.max(0, dl.streak - 1);
          Game.Storage.save();
        }
        if (Game.UI.current === "map") app.toMap();
      });
    },

    onQuestStart(q) { this.mech = q.mechanic; this.showCfg(); },

    showCfg() {
      if (!this.active || !this.mech) return;
      const k = MECH_KEY[this.mech];
      const cfg = Object.assign({}, Game.CONFIG[k]);
      if (this.mech === "A") cfg.dual = Game.CONFIG.timingDual;
      document.getElementById("dbg-cfg").textContent = k + " " + JSON.stringify(cfg, null, 1) +
        "\npar score: " + Math.round(this.runner.par || 0);
    },

    tick(dt) {
      this.frames++; this.acc += dt;
      if (this.acc >= 0.5) {
        this.fps = Math.round(this.frames / this.acc);
        this.frames = 0; this.acc = 0;
        document.getElementById("dbg-fps").textContent = this.fps;
      }
    }
  };

  Game.Debug = Debug;
})();
