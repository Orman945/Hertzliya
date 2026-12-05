/* Small shared helpers: dates, query params, seeded random, drawing helpers. */
(function () {
  const params = new URLSearchParams(location.search);

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dateStr(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  const Util = {
    params,
    debug: params.get(Game.CONFIG.debug.enabledByQuery) === "1",

    /* Today's date as YYYY-MM-DD. In debug mode ?date=YYYY-MM-DD overrides it. */
    today() {
      const o = params.get("date");
      if (Util.debug && o && /^\d{4}-\d{2}-\d{2}$/.test(o)) return o;
      return dateStr(new Date());
    },
    addDays(ymd, n) {
      const [y, m, d] = ymd.split("-").map(Number);
      const dt = new Date(y, m - 1, d + n);
      return dateStr(dt);
    },
    daysBetween(a, b) {
      const [y1, m1, d1] = a.split("-").map(Number);
      const [y2, m2, d2] = b.split("-").map(Number);
      return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
    },

    /* Deterministic random generator from a string seed (mulberry32 on a string hash) */
    seededRandom(seedStr) {
      let h = 1779033703 ^ seedStr.length;
      for (let i = 0; i < seedStr.length; i++) {
        h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
      }
      let a = h >>> 0;
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },

    /* difficulty multipliers for a level number (see CONFIG.levels) */
    diff(level) {
      const L = Game.CONFIG.levels, n = Math.min(L.maxLevel || 99, Math.max(1, level)) - 1;
      return {
        speed: 1 + L.speedPerLevel * n,
        density: 1 + L.densityPerLevel * n,
        window: Math.max(L.minWindow, 1 - L.windowPerLevel * n)
      };
    },

    clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
    rand(a, b) { return a + Math.random() * (b - a); },
    randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },

    browser() {
      const ua = navigator.userAgent;
      if (/Edg\//.test(ua)) return "edge";
      if (/Firefox\//.test(ua)) return "firefox";
      if (/Chrome\//.test(ua)) return "chrome";
      if (/Safari\//.test(ua)) return "safari";
      return "other";
    },
    isTouchDevice() {
      return window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    },

    fmt(str, vars) {
      return str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    },

    /* ---------- canvas drawing helpers ---------- */
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },

    /* Cartoon Herzl: x,y = feet centre. Original drawing made from simple shapes. */
    drawHerzl(ctx, x, y, s, opts) {
      opts = opts || {};
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      if (opts.flip) ctx.scale(-1, 1);
      const arm = opts.armUp ? -1 : 0;
      // legs
      ctx.fillStyle = "#151d29";
      ctx.fillRect(-15, -30, 12, 30);
      ctx.fillRect(3, -30, 12, 30);
      ctx.fillStyle = "#0d0d0d";
      Util.roundRect(ctx, -18, -6, 17, 7, 3); ctx.fill();
      Util.roundRect(ctx, 1, -6, 17, 7, 3); ctx.fill();
      // coat
      ctx.fillStyle = "#1E2A3A";
      Util.roundRect(ctx, -24, -78, 48, 56, 12); ctx.fill();
      // shirt + tie
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.moveTo(-9, -78); ctx.lineTo(9, -78); ctx.lineTo(0, -58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#0038B8";
      ctx.beginPath(); ctx.moveTo(-3, -74); ctx.lineTo(3, -74); ctx.lineTo(0, -62); ctx.closePath(); ctx.fill();
      // arms
      ctx.strokeStyle = "#1E2A3A"; ctx.lineWidth = 11; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-22, -70); ctx.lineTo(-30, -44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, -70);
      if (arm) ctx.lineTo(36, -98); else ctx.lineTo(30, -44);
      ctx.stroke();
      ctx.fillStyle = "#F1C9A5";
      ctx.beginPath(); ctx.arc(-30, -42, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); if (arm) ctx.arc(37, -101, 5, 0, Math.PI * 2); else ctx.arc(30, -42, 5, 0, Math.PI * 2); ctx.fill();
      // head
      ctx.fillStyle = "#F1C9A5";
      ctx.beginPath(); ctx.arc(0, -96, 17, 0, Math.PI * 2); ctx.fill();
      // hair at the sides
      ctx.fillStyle = "#2b1d14";
      ctx.beginPath(); ctx.ellipse(-15, -101, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(15, -101, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
      // the famous big beard
      ctx.beginPath();
      ctx.moveTo(-16, -94);
      ctx.quadraticCurveTo(-20, -60, 0, -50);
      ctx.quadraticCurveTo(20, -60, 16, -94);
      ctx.quadraticCurveTo(0, -84, -16, -94);
      ctx.fill();
      // moustache
      ctx.beginPath(); ctx.ellipse(-5, -88, 6, 2.6, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5, -88, 6, 2.6, -0.2, 0, Math.PI * 2); ctx.fill();
      // eyes + brows
      ctx.fillStyle = "#1a1a1a";
      ctx.beginPath(); ctx.arc(-6, -99, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -99, 2, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#2b1d14"; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-10, -104); ctx.lineTo(-3, -105); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, -105); ctx.lineTo(10, -104); ctx.stroke();
      // bowler hat
      ctx.fillStyle = "#111";
      ctx.beginPath(); ctx.ellipse(0, -110, 22, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -111, 14, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#333"; ctx.fillRect(-14, -114, 28, 3);
      ctx.restore();
    }
  };

  Game.Util = Util;
})();
