/* Stylized, decorative map made of 8 north-to-south bands.
   It is NOT a precise geographic or political map: one outer silhouette, no internal borders. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  // Low-poly silhouette in a 200 x 600 viewBox (clockwise from the north-west corner)
  const OUTLINE = [
    [71, 10], [116, 6], [160, 8], [173, 22], [168, 44], [170, 70], [165, 104], [168, 140],
    [162, 178], [166, 214], [164, 250], [160, 290], [152, 330], [140, 372], [129, 412], [117, 452],
    [105, 494], [96, 536], [90, 578], [82, 584], [74, 566], [62, 528], [45, 482], [27, 436],
    [9, 392], [17, 360], [30, 320], [40, 278], [49, 238], [57, 196], [64, 156], [56, 128],
    [69, 106], [74, 78], [70, 46]
  ];
  // band edges (y). Band i spans CUTS[i-1]..CUTS[i]
  const CUTS = [0, 70, 120, 165, 215, 262, 322, 440, 600];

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
      const svg = el("svg", { viewBox: "0 0 200 600", class: "map-svg", role: "img", "aria-label": "Map of quest regions" });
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
        el("rect", { x: 0, y: y0, width: 200, height: h }, cb);
        const cw = el("clipPath", { id: "clip-wipe-" + i }, defs);
        const wipe = el("rect", { x: 0, y: y0, width: 0, height: h }, cw);

        const g = el("g", { class: "region", id: "region-" + i, "data-id": i, "clip-path": "url(#clip-band-" + i + ")" }, clipped);
        const base = el("rect", { class: "region-base", x: 0, y: y0, width: 200, height: h }, g);
        const flag = el("g", { class: "region-flag", "clip-path": "url(#clip-wipe-" + i + ")" }, g);
        el("rect", { x: 0, y: y0, width: 200, height: h, fill: "#ffffff" }, flag);
        el("rect", { x: 0, y: y0 + h * 0.14, width: 200, height: Math.max(4, h * 0.13), fill: "#0038B8" }, flag);
        el("rect", { x: 0, y: y1 - h * 0.14 - Math.max(4, h * 0.13), width: 200, height: Math.max(4, h * 0.13), fill: "#0038B8" }, flag);
        // gold border (band edges + silhouette edge, clipped)
        const gold = el("rect", { class: "region-gold", x: 0, y: y0, width: 200, height: h }, g);
        const goldEdge = el("path", { class: "region-gold", d: outlineD }, g);

        g.addEventListener("click", () => this.handlers.onClick && this.handlers.onClick(i));
        g.addEventListener("mouseenter", () => this.handlers.onHover && this.handlers.onHover(i));
        g.addEventListener("mouseleave", () => this.handlers.onHover && this.handlers.onHover(null));

        // label in the middle of the band (a bit higher in the tall southern band)
        const ly = y0 + h * (h > 140 ? 0.3 : 0.45);
        const sp = spanAt(ly) || [60, 140];
        const best = { y: ly, x: (sp[0] + sp[1]) / 2 };
        this.regions[i] = { g, base, flag, wipe, gold, goldEdge, y0, y1, label: best };
      });

      // band dividers
      const div = el("g", { "clip-path": "url(#clip-outline)", class: "map-dividers" }, svg);
      CUTS.slice(1, -1).forEach(y => el("line", { x1: 0, x2: 200, y1: y, y2: y }, div));
      // silhouette outline
      el("path", { d: outlineD, class: "map-outline" }, svg);

      // finale: Star of David
      const fin = el("g", { class: "map-finale", id: "map-finale" }, svg);
      const cx = 100, cy = 300, R = 38;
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
        const st = el("text", { x: r.label.x, y: r.label.y + 14, class: "map-stars", "text-anchor": "middle" }, labels);
        r.starsText = st;
        // Altneuland build badge, just east of the silhouette
        const sp = spanAt(r.label.y) || [60, 150];
        const bx = sp[1] + 6;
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
        if (q.id !== skipId) r.wipe.setAttribute("width", s.won ? 200 : 0);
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
        r.wipe.setAttribute("width", (200 * e).toFixed(2));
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
