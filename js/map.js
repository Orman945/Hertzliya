/* Map of Israel drawn from real coordinates (simplified), including the Golan Heights,
   split into 8 north-to-south bands. Outer outline only, no internal lines. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  // Outline as [longitude, latitude], clockwise from Rosh HaNikra (simplified, ~60 points)
  const GEO = [
    [35.105, 33.093], [35.16, 33.09], [35.22, 33.10], [35.30, 33.11], [35.37, 33.07], [35.45, 33.09], [35.52, 33.11],
    [35.55, 33.20], [35.57, 33.28], [35.62, 33.25], [35.68, 33.25], [35.74, 33.30], [35.80, 33.33], [35.84, 33.28],
    [35.87, 33.18], [35.86, 33.05], [35.85, 32.93], [35.89, 32.82], [35.79, 32.73], [35.63, 32.69], [35.57, 32.64],
    [35.56, 32.40], [35.55, 32.20], [35.52, 31.95], [35.55, 31.76], [35.53, 31.50], [35.48, 31.12], [35.40, 30.95],
    [35.32, 30.70], [35.20, 30.45], [35.15, 30.15], [35.08, 29.90], [35.02, 29.62], [34.97, 29.53], [34.95, 29.49],
    [34.90, 29.50], [34.75, 29.85], [34.60, 30.25], [34.48, 30.62], [34.40, 30.92], [34.27, 31.22], [34.37, 31.30],
    [34.50, 31.47], [34.57, 31.59], [34.53, 31.62], [34.56, 31.68], [34.65, 31.82], [34.71, 31.95], [34.76, 32.08],
    [34.80, 32.20], [34.84, 32.33], [34.87, 32.45], [34.90, 32.55], [34.93, 32.68], [34.96, 32.82], [35.02, 32.82],
    [35.07, 32.88], [35.07, 32.93], [35.09, 33.01]
  ];
  // Band edges by latitude (north to south): Galilee & Golan, Haifa & Carmel, Jezreel Valley, Sharon,
  // Tel Aviv–Jaffa, Jerusalem, Negev, Arava & Eilat
  const CUT_LATS = [33.36, 32.88, 32.64, 32.42, 32.15, 31.92, 31.55, 30.45, 29.46];

  // simple equirectangular projection, scaled so the map is 600 units tall
  const MIN_LON = 34.22, MAX_LAT = 33.36, MIN_LAT = 29.46, PAD = 8;
  const S = 600 / (MAX_LAT - MIN_LAT);
  const KX = Math.cos(31.5 * Math.PI / 180);
  const px = lon => PAD + (lon - MIN_LON) * KX * S;
  const py = lat => (MAX_LAT - lat) * S;
  const OUTLINE = GEO.map(([lon, lat]) => [Math.round(px(lon) * 10) / 10, Math.round(py(lat) * 10) / 10]);
  const W = Math.ceil(px(35.92) + PAD), H = 600;
  const CUTS = CUT_LATS.map(py);

  const outlineD = "M" + OUTLINE.map(p => p.join(",")).join(" L") + " Z";

  /* horizontal extent of the silhouette at height y */
  function spanAt(y) {
    const xs = [];
    for (let i = 0; i < OUTLINE.length; i++) {
      const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
    }
    if (xs.length < 2) return null;
    return [Math.min.apply(null, xs), Math.max.apply(null, xs)];
  }

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  const MapView = {
    svg: null,
    regions: {},
    handlers: {},
    pickMode: false,

    mount(container, handlers) {
      this.handlers = handlers || {};
      const svg = el("svg", { viewBox: "0 0 " + W + " " + H, class: "map-svg", role: "img", "aria-label": "Map of quest regions" });
      const defs = el("defs", {}, svg);
      const co = el("clipPath", { id: "clip-outline" }, defs);
      el("path", { d: outlineD }, co);

      // soft shadow
      el("path", { d: outlineD, class: "map-shadow", transform: "translate(4,5)" }, svg);
      const clipped = el("g", { "clip-path": "url(#clip-outline)" }, svg);

      Game.CONFIG.quests.forEach((q, idx) => {
        const i = q.id;
        const y0 = CUTS[idx], y1 = CUTS[idx + 1], h = y1 - y0;
        const cb = el("clipPath", { id: "clip-band-" + i }, defs);
        el("rect", { x: 0, y: y0, width: W, height: h }, cb);
        const cw = el("clipPath", { id: "clip-wipe-" + i }, defs);
        const wipe = el("rect", { x: 0, y: y0, width: 0, height: h }, cw);

        const g = el("g", { class: "region", id: "region-" + i, "data-id": i, "clip-path": "url(#clip-band-" + i + ")" }, clipped);
        const base = el("rect", { class: "region-base", x: 0, y: y0, width: W, height: h }, g);
        const flag = el("g", { class: "region-flag", "clip-path": "url(#clip-wipe-" + i + ")" }, g);
        el("rect", { x: 0, y: y0, width: W, height: h, fill: "#ffffff" }, flag);
        el("rect", { x: 0, y: y0 + h * 0.14, width: W, height: Math.max(4, h * 0.13), fill: "#0038B8" }, flag);
        el("rect", { x: 0, y: y1 - h * 0.14 - Math.max(4, h * 0.13), width: W, height: Math.max(4, h * 0.13), fill: "#0038B8" }, flag);
        // gold border (band edges + silhouette edge, clipped)
        const gold = el("rect", { class: "region-gold", x: 0, y: y0, width: W, height: h }, g);
        const goldEdge = el("path", { class: "region-gold", d: outlineD }, g);

        g.addEventListener("click", () => this.handlers.onClick && this.handlers.onClick(i));
        g.addEventListener("mouseenter", () => this.handlers.onHover && this.handlers.onHover(i));
        g.addEventListener("mouseleave", () => this.handlers.onHover && this.handlers.onHover(null));

        // label in the middle of the band (a bit higher in the tall southern band; low in the
        // northern band, where the Galilee is wide, instead of the narrow Hula/Golan strip)
        const ly = y0 + h * (idx === 0 ? 0.62 : h > 120 ? 0.35 : 0.5);
        const sp = spanAt(ly) || [60, 140];
        const best = { y: ly, x: (sp[0] + sp[1]) / 2 };
        this.regions[i] = { g, base, flag, wipe, gold, goldEdge, y0, y1, label: best };
      });

      // band dividers
      const div = el("g", { "clip-path": "url(#clip-outline)", class: "map-dividers" }, svg);
      CUTS.slice(1, -1).forEach(y => el("line", { x1: 0, x2: W, y1: y, y2: y }, div));
      // silhouette outline
      el("path", { d: outlineD, class: "map-outline" }, svg);

      // finale: Star of David
      const fin = el("g", { class: "map-finale", id: "map-finale" }, svg);
      const negev = this.regions[7] || this.regions[Object.keys(this.regions)[0]];
      const cy = negev.y0 + (negev.y1 - negev.y0) * 0.62;
      const fsp = spanAt(cy) || [60, 140];
      const cx = (fsp[0] + fsp[1]) / 2, R = Math.min(38, (fsp[1] - fsp[0]) / 2 - 4);
      function tri(rot) {
        const pts = [];
        for (let k = 0; k < 3; k++) {
          const a = rot + k * 2 * Math.PI / 3;
          pts.push((cx + R * Math.sin(a)).toFixed(1) + "," + (cy - R * Math.cos(a)).toFixed(1));
        }
        return pts.join(" ");
      }
      el("polygon", { points: tri(0), class: "finale-tri" }, fin);
      el("polygon", { points: tri(Math.PI), class: "finale-tri" }, fin);
      this.finale = fin;

      // labels (on top, no pointer events)
      const labels = el("g", { class: "map-labels" }, svg);
      Game.CONFIG.quests.forEach(q => {
        const r = this.regions[q.id];
        const t = el("text", { x: r.label.x, y: r.label.y + 3, class: "map-label", "text-anchor": "middle" }, labels);
        t.textContent = q.region;
        r.text = t;
        // stars just west of the outline (in the sea), build badge just east of it
        const sp = spanAt(r.label.y) || [60, 150];
        const half = q.region.length * 3.2; // rough half-width of the label text
        const sx = Math.min(sp[0] - 4, r.label.x - half - 4);
        const st = el("text", { x: sx.toFixed(1), y: r.label.y + 3, class: "map-stars", "text-anchor": "end" }, labels);
        r.starsText = st;
        const bx = Math.max(sp[1] + 6, r.label.x + half + 4);
        const badge = el("g", { class: "map-badge", transform: "translate(" + bx.toFixed(1) + "," + (r.label.y - 9) + ")" }, labels);
        el("rect", { x: 0, y: 0, width: 26, height: 16, rx: 4 }, badge);
        const bt = el("text", { x: 13, y: 12, "text-anchor": "middle" }, badge);
        r.badge = badge; r.badgeText = bt;
      });


      container.innerHTML = "";
      container.appendChild(svg);
      this.svg = svg;
      this.refresh();
    },

    /* sync visual state with the save */
    refresh(skipId) {
      const d = Game.Storage.data;
      const next = Game.Storage.nextQuestId();
      Game.CONFIG.quests.forEach(q => {
        const r = this.regions[q.id];
        const s = d.regions[q.id];
        r.g.classList.toggle("won", s.won);
        r.g.classList.toggle("next", !s.won && q.id === next);
        r.g.classList.toggle("locked", !s.won && q.id !== next);
        r.g.classList.toggle("gold", !!s.gold);
        r.g.classList.toggle("pickable", this.pickMode && s.won && !s.gold);
        if (q.id !== skipId) r.wipe.setAttribute("width", s.won ? W : 0);
        r.starsText.textContent = s.won ? "★".repeat(s.stars) + "☆".repeat(3 - s.stars) : "";
        const b = s.build || 0;
        r.badge.style.display = s.won && b > 0 ? "" : "none";
        r.badge.setAttribute("class", "map-badge tier-" + b);
        r.badgeText.textContent = b >= 5 ? "★" : "⌂" + b;
      });
      this.svg.classList.toggle("pick-mode", this.pickMode);
    },

    highlight(id) {
      Object.keys(this.regions).forEach(k => this.regions[k].g.classList.toggle("hover", Number(k) === id));
    },

    /* flag wipe from left to right */
    animateFill(id, done) {
      const r = this.regions[id];
      const dur = Game.CONFIG.map.fillAnimMs;
      const t0 = performance.now();
      r.wipe.setAttribute("width", 0);
      const step = now => {
        const p = Math.max(0, Math.min(1, (now - t0) / dur));
        const e = 1 - Math.pow(1 - p, 3);
        r.wipe.setAttribute("width", (W * e).toFixed(2));
        if (p < 1) requestAnimationFrame(step);
        else if (done) done();
      };
      requestAnimationFrame(step);
    },

    showFinale(on) {
      this.finale.classList.toggle("show", !!on);
    }
  };

  Game.Map = MapView;
})();
