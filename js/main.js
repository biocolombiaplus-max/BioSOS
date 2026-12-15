/* ==========================================================================
   BioSOS — Interacciones del sitio
   Sin dependencias externas.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const NS = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const cop = (n) => "$" + Math.round(n).toLocaleString("es-CO");
  const fmtTime = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  /* ------------------------------------------------------------------
     Navegación
     ------------------------------------------------------------------ */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $("#burger");
  const mm = $("#mobileMenu");
  burger.addEventListener("click", () => {
    const open = mm.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  });
  $$("a", mm).forEach((a) => a.addEventListener("click", () => {
    mm.classList.remove("open"); burger.setAttribute("aria-expanded", false); document.body.style.overflow = "";
  }));

  $("#year").textContent = new Date().getFullYear();

  /* ------------------------------------------------------------------
     Reveal + contadores
     ------------------------------------------------------------------ */
  const countUp = (node) => {
    const target = parseFloat(node.dataset.count);
    const pre = node.dataset.prefix ? node.dataset.prefix.replace("&lt;", "<") : "";
    const suf = node.dataset.suffix || "";
    if (reduced) { node.textContent = pre + target.toLocaleString("es-CO") + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      node.textContent = pre + Math.round(target * e).toLocaleString("es-CO") + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      $$("[data-count]", en.target).forEach((c) => { if (!c.children.length && !c.dataset.done) { c.dataset.done = 1; countUp(c); } });
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".rv").forEach((n) => io.observe(n));

  /* ------------------------------------------------------------------
     Generador de mapas urbanos (SVG)
     ------------------------------------------------------------------ */
  const THEMES = {
    dark:  { bg: "#0b132d", block: "#111c3f", block2: "#14214a", road: "#22305f", casing: null, river: "#0d2850", label: "#3d4b7a" },
    light: { bg: "#e4e9f2", block: "#f7f8fb", block2: "#eef1f6", road: "#ffffff", casing: "#cfd6e4", river: "#c7def3", label: "#9aa3bd" },
    panic: { bg: "#0f0b18", block: "#19121f", block2: "#1f1626", road: "#2f2238", casing: null, river: "#1b1430", label: "#4b3b55" },
  };

  const AVENUES = [
    "M-20 120 C 150 100, 260 160, 400 130 S 600 90, 680 140",
    "M80 -20 C 110 150, 70 300, 140 420 S 230 560, 260 640",
    "M-20 380 C 120 360, 260 400, 360 360 S 560 300, 680 330",
    "M330 -20 C 320 120, 380 240, 350 360 S 330 520, 380 640",
    "M-20 540 C 160 500, 300 520, 460 470 S 620 420, 680 440",
    "M520 -20 C 500 140, 560 260, 520 400 S 480 520, 520 640",
  ];
  const RIVER = "M-40 250 C 100 210, 180 300, 290 250 S 470 190, 700 235";

  let uid = 0;
  function makeMap(svg, opts = {}) {
    const th = THEMES[opts.theme || "dark"];
    const vb = svg.viewBox.baseVal;
    const W = vb.width, H = vb.height;
    const r = rng(opts.seed || 7);
    const id = "m" + (++uid);

    const defs = el("defs", {}, svg);
    const glow = el("filter", { id: id + "glow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: "6" }, glow);

    el("rect", { x: 0, y: 0, width: W, height: H, fill: th.bg }, svg);

    const blocks = el("g", { transform: `rotate(-12 ${W / 2} ${H / 2})` }, svg);
    for (let x = -160; x < W + 160; x += 44) {
      for (let y = -160; y < H + 160; y += 38) {
        if (r() < 0.1) continue;
        const bw = 36 + (r() < 0.2 ? 44 : 0), bh = 30;
        el("rect", { x, y, width: Math.min(bw, 80), height: bh, rx: 3, fill: r() < 0.25 ? th.block2 : th.block }, blocks);
        if (bw > 40) x += 44;
      }
    }
    // Parques
    for (let i = 0; i < 4; i++) {
      el("rect", { x: r() * W, y: r() * H, width: 60 + r() * 50, height: 40 + r() * 40, rx: 8, fill: opts.theme === "light" ? "#dcefe3" : "rgba(49,214,123,.06)", transform: `rotate(-12 ${W / 2} ${H / 2})` }, svg);
    }

    if (opts.river !== false) {
      el("path", { d: RIVER, stroke: th.river, "stroke-width": 20, fill: "none", "stroke-linecap": "round" }, svg);
    }

    const roads = el("g", {}, svg);
    const avs = (opts.avenues || AVENUES).map((d) => {
      if (th.casing) el("path", { d, stroke: th.casing, "stroke-width": 10, fill: "none", "stroke-linecap": "round" }, roads);
      return el("path", { d, stroke: th.road, "stroke-width": th.casing ? 7 : 6, fill: "none", "stroke-linecap": "round" }, roads);
    });

    const overlay = el("g", {}, svg);
    return { svg, W, H, avs, overlay, glowId: id + "glow", theme: th };
  }

  function marker(parent, color, opts = {}) {
    const g = el("g", { class: opts.cls || "" }, parent);
    if (opts.halo !== false) {
      const h = el("circle", { r: 10, fill: color, opacity: 0.35 }, g);
      el("animate", { attributeName: "r", values: "10;24;10", dur: opts.dur || "2.4s", repeatCount: "indefinite" }, h);
      el("animate", { attributeName: "opacity", values: ".35;0;.35", dur: opts.dur || "2.4s", repeatCount: "indefinite" }, h);
    }
    el("circle", { r: opts.r || 10, fill: color, stroke: opts.stroke || "#0a1126", "stroke-width": 3 }, g);
    if (opts.icon === "cross" || !opts.icon) el("path", { d: "M-1.6 -5h3.2v3.4h3.4v3.2h-3.4V5h-3.2V1.6h-3.4v-3.2h3.4z", fill: opts.iconColor || "#0a1126" }, g);
    if (opts.icon === "H") { const t = el("text", { y: 4.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, "font-family": "Archivo, Arial", fill: "#fff" }, g); t.textContent = "H"; }
    if (opts.label) {
      const lg = el("g", { transform: "translate(0 -22)" }, g);
      const w = opts.label.length * 6.6 + 14;
      el("rect", { x: -w / 2, y: -11, width: w, height: 20, rx: 6, fill: opts.labelBg || "#0a1126", stroke: "rgba(255,255,255,.15)" }, lg);
      const t = el("text", { y: 3.5, "text-anchor": "middle", "font-size": 10.5, "font-family": "JetBrains Mono, monospace", fill: opts.labelColor || "#fff" }, lg);
      t.textContent = opts.label;
      g._label = t;
    }
    return g;
  }

  const place = (g, path, t, len) => {
    const L = len || path.getTotalLength();
    const p = path.getPointAtLength(Math.max(0, Math.min(1, t)) * L);
    g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    return p;
  };

  // Bucle de animación compartido
  const loops = new Set();
  let lastT = performance.now();
  const tick = (t) => {
    const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    loops.forEach((fn) => fn(dt, t));
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /* ------------------------------------------------------------------
     HERO: consola de despacho
     ------------------------------------------------------------------ */
  (function hero() {
    const m = makeMap($("#heroMap"), { theme: "dark", seed: 11 });
    const route = m.avs[2];
    const L = route.getTotalLength();
    const s = 0.08, e = 0.66;
    const rt = el("path", { d: route.getAttribute("d"), stroke: "#1ed8c8", "stroke-width": 4, fill: "none", "stroke-linecap": "round", "stroke-dasharray": `0 ${s * L} ${(e - s) * L} ${L}`, opacity: 0.9 }, m.overlay);
    el("path", { d: route.getAttribute("d"), stroke: "#1ed8c8", "stroke-width": 14, fill: "none", opacity: 0.18, filter: `url(#${m.glowId})`, "stroke-dasharray": `0 ${s * L} ${(e - s) * L} ${L}` }, m.overlay);
    void rt;

    const hosp = marker(m.overlay, "#2d5ee0", { icon: "H", halo: false, label: "IPS receptora" });
    place(hosp, m.avs[3], 0.18);
    const pat = marker(m.overlay, "#ff3355", { label: "Paciente · P1", iconColor: "#fff", dur: "1.4s" });
    place(pat, route, e);

    const others = [
      { p: 0, t: 0.2, v: 0.03, c: "#31d67b" }, { p: 1, t: 0.6, v: -0.025, c: "#1ed8c8" },
      { p: 4, t: 0.3, v: 0.02, c: "#31d67b" }, { p: 5, t: 0.5, v: 0.028, c: "#1ed8c8" }, { p: 3, t: 0.7, v: -0.02, c: "#ffb547" },
    ].map((o) => ({ ...o, g: marker(m.overlay, o.c, { halo: false, r: 7 }), L: m.avs[o.p].getTotalLength() }));

    const amb = marker(m.overlay, "#1ed8c8", { label: "TAM-07", labelColor: "#1ed8c8" });
    let t = s;
    const total = 402; // segundos de ETA simulados
    const etaEl = $("#heroEta");
    const bpmEl = $("#heroBpm");
    const ecg = $("#heroEcg");
    let phase = 0, bpmT = 0;

    loops.add((dt) => {
      t += dt * 0.022;
      if (t > e) t = s;
      place(amb, route, t, L);
      etaEl.textContent = fmtTime(total * (1 - (t - s) / (e - s))).padStart(5, "0");
      others.forEach((o) => {
        o.t += o.v * dt; if (o.t > 0.95 || o.t < 0.05) o.v *= -1;
        place(o.g, m.avs[o.p], o.t, o.L);
      });
      // ECG
      phase += dt * 60;
      let d = "";
      for (let x = 0; x <= 150; x += 2) {
        const k = (x + phase) % 50;
        let y = 20;
        if (k > 18 && k < 21) y = 24; else if (k >= 21 && k < 23) y = 3; else if (k >= 23 && k < 25) y = 30; else if (k >= 30 && k < 36) y = 16;
        d += (x ? "L" : "M") + x + " " + y;
      }
      ecg.setAttribute("d", d);
      bpmT += dt;
      if (bpmT > 1.2) { bpmT = 0; bpmEl.textContent = 88 + Math.round(Math.random() * 8); }
    });
  })();

  /* ------------------------------------------------------------------
     Bento: mini gráfica
     ------------------------------------------------------------------ */
  (function bento() {
    const svg = $("#bentoChart");
    const r = rng(3);
    let v = 50; const pts = [];
    for (let i = 0; i <= 30; i++) { v = Math.max(15, Math.min(85, v + (r() - 0.45) * 18)); pts.push([i * 20, 96 - v]); }
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1].toFixed(1)).join("");
    const defs = el("defs", {}, svg);
    const lg = el("linearGradient", { id: "bentoG", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#1ed8c8", "stop-opacity": 0.35 }, lg);
    el("stop", { offset: 1, "stop-color": "#1ed8c8", "stop-opacity": 0 }, lg);
    el("path", { d: line + "L600 96L0 96Z", fill: "url(#bentoG)" }, svg);
    el("path", { d: line, stroke: "#1ed8c8", "stroke-width": 2, fill: "none", "vector-effect": "non-scaling-stroke" }, svg);
  })();

  /* ------------------------------------------------------------------
     DEMO SOS
     ------------------------------------------------------------------ */
  (function sos() {
    const btn = $("#sosBtn");
    const circle = $("#holdCircle");
    const vHome = $("#vHome"), vSearch = $("#vSearch"), vTrack = $("#vTrack");
    const steps = $$(".sos-step");
    const log = $("#sosLog");
    const etaEl = $("#trackEta"), prog = $("#trackProg"), badge = $("#trackBadge");
    const timers = [];
    let holding = false, holdStart = 0, running = false, trackLoop = null;

    // Mapa del seguimiento (claro)
    const tm = makeMap($("#trackMap"), {
      theme: "light", seed: 21,
      avenues: ["M-20 90 C 80 80, 160 130, 340 100", "M60 -20 C 80 120, 40 260, 120 440", "M-20 300 C 90 280, 200 320, 340 280", "M230 -20 C 220 120, 260 240, 240 440"],
    });
    const trackD = "M40 30 C 60 100, 70 160, 90 200 S 120 280, 160 300 S 230 290, 250 260";
    el("path", { d: trackD, stroke: "#2d5ee0", "stroke-width": 8, fill: "none", opacity: 0.18, "stroke-linecap": "round" }, tm.overlay);
    const trackPath = el("path", { d: trackD, stroke: "#2d5ee0", "stroke-width": 4, fill: "none", "stroke-linecap": "round", "stroke-dasharray": "8 6", class: "dash-anim" }, tm.overlay);
    const tL = trackPath.getTotalLength();
    const me = marker(tm.overlay, "#ff3355", { iconColor: "#fff", stroke: "#fff", label: "Tú", dur: "1.4s" });
    place(me, trackPath, 1, tL);
    const ambM = marker(tm.overlay, "#0a1126", { iconColor: "#1ed8c8", stroke: "#fff", halo: false, label: "TAM-07", labelColor: "#1ed8c8" });
    place(ambM, trackPath, 0, tL);

    const show = (v) => [vHome, vSearch, vTrack].forEach((x) => x.classList.toggle("hide", x !== v));
    const setStep = (n) => steps.forEach((s) => {
      const k = +s.dataset.step;
      s.classList.toggle("on", k === n);
      s.classList.toggle("done", k < n);
    });
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function reset() {
      timers.forEach(clearTimeout); timers.length = 0;
      if (trackLoop) { loops.delete(trackLoop); trackLoop = null; }
      running = false; holding = false;
      circle.style.strokeDashoffset = 600;
      log.innerHTML = "";
      show(vHome); setStep(0);
      prog.style.width = "0"; badge.textContent = "EN CAMINO";
      badge.style.background = ""; badge.style.color = "";
      etaEl.textContent = "4:30";
      place(ambM, trackPath, 0, tL);
    }

    function run() {
      if (running) return;
      running = true;
      setStep(1);
      const now = new Date();
      const hh = now.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "America/Bogota" });
      later(() => { show(vSearch); setStep(2); }, 500);
      const lines = [
        `› Alerta recibida ${hh}`,
        "› GPS ±4 m · Av. 0, Cúcuta",
        "› Perfil: O+ · alergia penicilina",
        "› Triage: dolor torácico → TAM",
        "› TAM-07 asignada · 2.1 km",
      ];
      lines.forEach((l, i) => later(() => {
        log.innerHTML += l + "<br>";
        if (i === 3) setStep(3);
        if (i === 4) setStep(4);
      }, 900 + i * 650));
      later(() => {
        show(vTrack); setStep(5);
        let t = 0; const total = 270;
        trackLoop = (dt) => {
          t = Math.min(1, t + dt / 9);
          place(ambM, trackPath, t * 0.97, tL);
          etaEl.textContent = fmtTime(total * (1 - t));
          prog.style.width = (t * 100).toFixed(1) + "%";
          if (t >= 1) {
            loops.delete(trackLoop); trackLoop = null;
            badge.textContent = "LLEGÓ"; badge.style.background = "rgba(255,51,85,.12)"; badge.style.color = "#e01e43";
            setStep(6);
            later(() => steps.forEach((s) => { s.classList.remove("on"); s.classList.add("done"); }), 1600);
          }
        };
        loops.add(trackLoop);
      }, 4500);
    }

    const holdFrame = () => {
      if (!holding) return;
      const p = Math.min(1, (performance.now() - holdStart) / 1600);
      circle.style.strokeDashoffset = 600 - 600 * p;
      if (p >= 1) { holding = false; run(); return; }
      requestAnimationFrame(holdFrame);
    };
    const start = (e) => {
      if (running) return;
      e.preventDefault();
      holding = true; holdStart = performance.now();
      requestAnimationFrame(holdFrame);
    };
    const end = () => {
      if (!holding) return;
      holding = false;
      circle.style.transition = "stroke-dashoffset .3s";
      circle.style.strokeDashoffset = 600;
      setTimeout(() => (circle.style.transition = ""), 320);
    };
    btn.addEventListener("pointerdown", start);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, end));
    btn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } });
    btn.addEventListener("contextmenu", (e) => e.preventDefault());

    $("#sosAuto").addEventListener("click", () => {
      reset();
      holding = true; holdStart = performance.now();
      requestAnimationFrame(holdFrame);
    });
    $("#sosReset").addEventListener("click", reset);

    // Autoarranque la primera vez que la sección es visible
    const o = new IntersectionObserver((en) => {
      if (en[0].isIntersecting) {
        o.disconnect();
        setTimeout(() => { if (!running) $("#sosAuto").click(); }, 1200);
      }
    }, { threshold: 0.3 });
    o.observe($("#sosPhone"));
  })();

  /* ------------------------------------------------------------------
     FLOTA
     ------------------------------------------------------------------ */
  (function fleet() {
    const m = makeMap($("#fleetMap"), { theme: "dark", seed: 5 });
    const COLORS = { route: "#1ed8c8", free: "#31d67b", alert: "#ff3355", maint: "#ffb547" };
    const STATUS = { route: ["En servicio", "st-route"], free: ["Disponible", "st-free"], alert: ["Alerta", "st-alert"], maint: ["Taller", "st-maint"] };

    const units = [
      { id: "TAM-07", type: "Medicalizada", plate: "BSO-107", st: "route", av: 2, t: 0.2, v: 0.018, fuel: 68, km: 142, odo: 19680, crew: ["AR", "JP", "LM"], driver: "J. Pérez", next: "Aceite en 320 km" },
      { id: "TAM-02", type: "Medicalizada", plate: "BSO-102", st: "route", av: 3, t: 0.5, v: -0.016, fuel: 44, km: 188, odo: 61230, crew: ["DS", "KV", "OM"], driver: "K. Vera", next: "Biomédicos en 15 días" },
      { id: "TAB-03", type: "Básica", plate: "BSO-203", st: "route", av: 0, t: 0.3, v: 0.016, fuel: 57, km: 96, odo: 38400, crew: ["CM", "YR"], driver: "C. Mora", next: "Frenos en 7 días", dev: true },
      { id: "TAB-01", type: "Básica", plate: "BSO-201", st: "free", av: 1, t: 0.4, v: 0.012, fuel: 82, km: 64, odo: 12010, crew: ["LT", "PG"], driver: "L. Torres", next: "Al día" },
      { id: "NEO-01", type: "Neonatal", plate: "BSO-301", st: "route", av: 5, t: 0.6, v: -0.014, fuel: 73, km: 77, odo: 22870, crew: ["NG", "SB", "RC"], driver: "S. Báez", next: "Incubadora: calibrada" },
      { id: "TAB-05", type: "Básica", plate: "BSO-205", st: "free", av: 4, t: 0.7, v: -0.012, fuel: 35, km: 121, odo: 44150, crew: ["FA", "MQ"], driver: "F. Acosta", next: "Llantas agendadas" },
      { id: "TAB-04", type: "Básica", plate: "BSO-204", st: "maint", av: 3, t: 0.2, v: 0, fuel: 90, km: 0, odo: 51900, crew: ["—"], driver: "Sin asignar", next: "En taller · técnico-mecánica" },
    ];

    const list = $("#unitList");
    const panel = $("#unitPanel");
    const toast = $("#devToast");
    let sel = units[0];

    // Corredor resaltado
    const corridor = el("path", { stroke: "#1ed8c8", "stroke-width": 22, fill: "none", opacity: 0.1, "stroke-linecap": "round" }, m.overlay);
    const corridorLine = el("path", { stroke: "#1ed8c8", "stroke-width": 2, fill: "none", opacity: 0.6, "stroke-dasharray": "6 6", class: "dash-anim" }, m.overlay);

    // Bases y hospitales
    [[0, 0.78, "Hospital"], [1, 0.82, "Clínica"], [5, 0.25, "Clínica"]].forEach(([a, t, lbl]) => place(marker(m.overlay, "#2d5ee0", { icon: "H", halo: false, label: lbl, r: 9 }), m.avs[a], t));
    const base = marker(m.overlay, "#ffb547", { halo: false, label: "Base BioSOS", icon: "cross", r: 9 });
    place(base, m.avs[3], 0.12);

    units.forEach((u) => {
      u.L = m.avs[u.av].getTotalLength();
      u.off = 0; u.devT = 0; u.speed = u.st === "route" ? 52 : u.st === "free" ? 30 : 0;
      u.g = marker(m.overlay, COLORS[u.st], { halo: u.st !== "maint", r: 9, label: u.id, labelColor: COLORS[u.st], cls: "unit-mk" });
      u.g.addEventListener("click", () => select(u));

      const b = document.createElement("button");
      b.className = "unit";
      b.innerHTML = `<span class="ui" style="background:${COLORS[u.st]}">${u.id.split("-")[0]}</span><span><b>${u.id}</b><small>${u.plate} · ${u.driver}</small></span><span class="st ${STATUS[u.st][1]}">${STATUS[u.st][0]}</span>`;
      b.addEventListener("click", () => select(u));
      list.appendChild(b);
      u.btn = b;
    });

    function setStatus(u, st) {
      const real = st;
      u.btn.querySelector(".st").className = "st " + STATUS[real][1];
      u.btn.querySelector(".st").textContent = STATUS[real][0];
      u.btn.querySelector(".ui").style.background = COLORS[real];
      u.g.querySelectorAll("circle").forEach((c, i) => { if (i < 2) c.setAttribute("fill", COLORS[real]); });
      if (u.g._label) u.g._label.setAttribute("fill", COLORS[real]);
    }

    function renderPanel() {
      const u = sel;
      const fuelC = u.fuel < 40 ? "var(--red)" : u.fuel < 60 ? "var(--amber)" : "var(--cyan)";
      const crew = u.crew.map((c, i) => `<span class="av" style="background:${["#1ed8c8", "#ffb547", "#ff7088"][i % 3]}">${c}</span>`).join("");
      panel.innerHTML = `
        <div class="fp-head"><div><h4>${u.id}</h4><small>${u.type} · Placa ${u.plate}</small></div><span class="st ${STATUS[u.cur || u.st][1]}">${STATUS[u.cur || u.st][0]}</span></div>
        <div class="fp-grid">
          <div class="fp-stat"><small>Velocidad</small><strong data-k="speed">${Math.round(u.speed)}<em>km/h</em></strong></div>
          <div class="fp-stat"><small>Km hoy</small><strong data-k="km">${u.km.toFixed(0)}<em>km</em></strong></div>
          <div class="fp-stat" style="grid-column:1/-1"><small>Combustible</small><strong data-k="fuel">${u.fuel.toFixed(0)}<em>%</em></strong><div class="gauge"><i style="width:${u.fuel}%;background:${fuelC}"></i></div></div>
          <div class="fp-stat"><small>Odómetro</small><strong>${u.odo.toLocaleString("es-CO")}<em>km</em></strong></div>
          <div class="fp-stat"><small>Rendim.</small><strong>${(30 + (u.odo % 7)).toFixed(1)}<em>km/gal</em></strong></div>
        </div>
        <div class="fp-stat"><small>Próximo mantenimiento</small><strong style="font-size:16px;font-family:var(--f-body);letter-spacing:0">${u.next}</strong></div>
        <div class="fp-crew"><div style="display:flex">${crew}</div><div><b style="font-size:13.5px">Tripulación</b><br><small>Conductor: ${u.driver}</small></div></div>
        <button class="fp-btn" id="fpDev">Simular desvío de ruta en TAB-03</button>`;
      $("#fpDev").addEventListener("click", () => { const d = units.find((x) => x.dev); select(d); d.devT = 0.001; });
    }

    function select(u) {
      sel = u;
      units.forEach((x) => x.btn.classList.toggle("on", x === u));
      const d = m.avs[u.av].getAttribute("d");
      corridor.setAttribute("d", d); corridorLine.setAttribute("d", d);
      renderPanel();
    }

    function updatePanelLive() {
      const u = sel;
      const s = panel.querySelector('[data-k="speed"]');
      if (s) s.innerHTML = `${Math.round(u.speed)}<em>km/h</em>`;
      const k = panel.querySelector('[data-k="km"]');
      if (k) k.innerHTML = `${u.km.toFixed(0)}<em>km</em>`;
    }

    select(units[0]);

    let devCycle = 0, liveT = 0;
    loops.add((dt) => {
      devCycle += dt;
      const devU = units.find((x) => x.dev);
      if (devCycle > 16 && devU.devT === 0) { devCycle = 0; devU.devT = 0.001; }

      units.forEach((u) => {
        if (u.v) {
          u.t += u.v * dt;
          if (u.t > 0.95 || u.t < 0.05) u.v *= -1;
          u.km += Math.abs(u.v) * dt * 40;
          u.speed = Math.max(18, Math.min(78, u.speed + (Math.random() - 0.5) * 6));
        }
        const p = m.avs[u.av].getPointAtLength(u.t * u.L);
        // Desvío: desplazamiento perpendicular progresivo
        if (u.devT > 0) {
          u.devT += dt;
          const f = u.devT < 3 ? u.devT / 3 : u.devT < 6 ? 1 : Math.max(0, 1 - (u.devT - 6) / 3);
          u.off = f * 60;
          if (u.devT > 9) { u.devT = 0; u.off = 0; }
        }
        let x = p.x, y = p.y;
        if (u.off) {
          const p2 = m.avs[u.av].getPointAtLength(Math.min(u.L, u.t * u.L + 2));
          const dx = p2.x - p.x, dy = p2.y - p.y, n = Math.hypot(dx, dy) || 1;
          x += (-dy / n) * u.off; y += (dx / n) * u.off;
        }
        u.g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);

        const cur = u.off > 24 ? "alert" : u.st;
        if (cur !== u.cur) {
          u.cur = cur; setStatus(u, cur);
          if (cur === "alert") {
            $("#devText").textContent = `${u.id} salió ${Math.round(u.off * 7)} m del corredor asignado · Conductor ${u.driver}`;
            toast.classList.add("show");
            const badge = $("#alertBadge"); badge.textContent = +badge.textContent + 1;
          } else toast.classList.remove("show");
          if (sel === u) renderPanel();
        }
      });
      liveT += dt;
      if (liveT > 0.8) { liveT = 0; updatePanelLive(); }
    });

    // Reloj
    const clock = $("#fleetClock");
    const upd = () => (clock.textContent = new Date().toLocaleTimeString("es-CO", { hour12: false, timeZone: "America/Bogota" }));
    upd(); setInterval(upd, 1000);

    // Tabs
    $$(".ftab").forEach((t) => t.addEventListener("click", () => {
      $$(".ftab").forEach((x) => x.classList.toggle("on", x === t));
      $$(".fleet-view").forEach((v) => v.classList.toggle("on", v.dataset.v === t.dataset.view));
    }));

    // Gráfica combustible
    const fc = $("#fuelChart");
    const data = [["TAM-07", 182], ["TAM-02", 214], ["TAB-03", 151], ["TAB-01", 118], ["NEO-01", 139], ["TAB-05", 196], ["TAB-04", 42], ["TAB-06", 127]];
    const max = 240, bw = 50, gap = (700 - data.length * bw) / (data.length + 1);
    [0, 60, 120, 180, 240].forEach((v) => {
      const y = 160 - (v / max) * 140;
      el("line", { x1: 0, x2: 700, y1: y, y2: y, stroke: "rgba(255,255,255,.06)" }, fc);
    });
    const bars = el("g", {}, fc);
    data.forEach(([k, v], i) => {
      const x = gap + i * (bw + gap), h = (v / max) * 140;
      const anomal = k === "TAB-05";
      el("rect", { class: "bar", x, y: 160 - h, width: bw, height: h, rx: 8, fill: anomal ? "#ff3355" : i % 2 ? "#2d5ee0" : "#1ed8c8" }, bars);
      const t1 = el("text", { x: x + bw / 2, y: 178, "text-anchor": "middle", "font-size": 11, fill: "#8f99b8", "font-family": "JetBrains Mono, monospace" }, fc);
      t1.textContent = k;
      const t2 = el("text", { x: x + bw / 2, y: 152 - h, "text-anchor": "middle", "font-size": 11, fill: "#fff", "font-family": "JetBrains Mono, monospace" }, fc);
      t2.textContent = v;
    });

    // Rendimiento
    const ec = $("#effChart");
    const ev = [29, 30.5, 30, 31.2, 31, 32.4, 31.8, 33, 33.6, 33.1, 34, 34.2];
    const pts = ev.map((v, i) => [10 + i * 25.5, 170 - (v - 27) * 18]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join("");
    el("path", { d: d + `L${pts[pts.length - 1][0]} 190L10 190Z`, fill: "rgba(30,216,200,.12)" }, ec);
    el("path", { d, stroke: "#1ed8c8", "stroke-width": 2.5, fill: "none", "vector-effect": "non-scaling-stroke" }, ec);
    pts.forEach((p, i) => { if (i === pts.length - 1) el("circle", { cx: p[0], cy: p[1], r: 5, fill: "#1ed8c8" }, ec); });
  })();

  /* ------------------------------------------------------------------
     PÁNICO / CUADRANTES
     ------------------------------------------------------------------ */
  (function panic() {
    const svg = $("#panicMap");
    const m = makeMap(svg, { theme: "panic", seed: 31 });
    const quads = el("g", {}, m.overlay);
    const cols = 4, rows = 4, qw = m.W / cols, qh = m.H / rows;
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const n = r * cols + c + 1;
      const rect = el("rect", { x: c * qw, y: r * qh, width: qw, height: qh, fill: "transparent", stroke: "rgba(255,51,85,.18)", "stroke-dasharray": "4 6" }, quads);
      const tx = el("text", { x: c * qw + 10, y: r * qh + 20, "font-size": 10, "font-family": "JetBrains Mono, monospace", fill: "#5a4762" }, quads);
      tx.textContent = "CUAD-" + String(n).padStart(2, "0");
      cells.push({ rect, tx, n });
    }

    const route = m.avs[2];
    const amb = marker(m.overlay, "#ffb547", { label: "TAB-03", labelColor: "#ffb547", r: 10 });
    const ap = place(amb, route, 0.47);
    const qi = Math.min(rows - 1, Math.floor(ap.y / qh)) * cols + Math.min(cols - 1, Math.floor(ap.x / qw));
    const q = cells[qi];

    const caiPos = { x: ap.x + 150, y: ap.y - 140 };
    const link = el("line", { x1: caiPos.x, y1: caiPos.y, x2: ap.x, y2: ap.y, stroke: "#ff3355", "stroke-width": 2, "stroke-dasharray": "6 6", opacity: 0, class: "dash-anim" }, m.overlay);
    const cai = el("g", { transform: `translate(${caiPos.x} ${caiPos.y})`, opacity: 0.35 }, m.overlay);
    el("rect", { x: -14, y: -14, width: 28, height: 28, rx: 8, fill: "#2d5ee0", stroke: "#0f0b18", "stroke-width": 3 }, cai);
    el("path", { d: "M0 -8l6 2.5v4c0 4-3 6.3-6 7.5-3-1.2-6-3.5-6-7.5v-4z", fill: "#fff" }, cai);
    const caiL = el("text", { y: 30, "text-anchor": "middle", "font-size": 10.5, "font-family": "JetBrains Mono, monospace", fill: "#9b8aa3" }, cai);
    caiL.textContent = "CAI · 650 m";

    const rings = el("g", { transform: `translate(${ap.x} ${ap.y})`, opacity: 0 }, m.overlay);
    [0, 0.8, 1.6].forEach((b) => {
      const c = el("circle", { r: 20, fill: "none", stroke: "#ff3355", "stroke-width": 2 }, rings);
      el("animate", { attributeName: "r", values: "20;110", dur: "2.4s", begin: b + "s", repeatCount: "indefinite" }, c);
      el("animate", { attributeName: "opacity", values: "1;0", dur: "2.4s", begin: b + "s", repeatCount: "indefinite" }, c);
    });
    const patrol = marker(m.overlay, "#2d5ee0", { halo: false, r: 7, iconColor: "#fff" });
    patrol.setAttribute("opacity", 0);

    const btn = $("#panicBtn"), label = $("#panicLabel"), logBox = $("#panicLog");
    const quadPill = $("#panicQuad"), unitPill = $("#panicUnit");
    let active = false, timers = [], pt = 0, pLoop = null;

    const addLog = (txt, ok) => {
      const d = document.createElement("div");
      d.className = "plog" + (ok ? " ok" : "");
      const t = new Date().toLocaleTimeString("es-CO", { hour12: false, timeZone: "America/Bogota" });
      d.innerHTML = `<i></i><span>${txt}</span><time>${t}</time>`;
      logBox.appendChild(d);
      while (logBox.children.length > 4) logBox.firstChild.remove();
    };

    function stop() {
      active = false; timers.forEach(clearTimeout); timers = [];
      if (pLoop) loops.delete(pLoop);
      btn.classList.remove("active"); label.textContent = "Simular botón de pánico";
      logBox.innerHTML = ""; rings.setAttribute("opacity", 0); link.setAttribute("opacity", 0);
      cai.setAttribute("opacity", 0.35); patrol.setAttribute("opacity", 0);
      q.rect.setAttribute("fill", "transparent"); q.rect.setAttribute("stroke", "rgba(255,51,85,.18)"); q.tx.setAttribute("fill", "#5a4762");
      quadPill.textContent = "Cuadrante —"; quadPill.classList.remove("red"); unitPill.classList.remove("red");
    }

    function start() {
      active = true;
      btn.classList.add("active"); label.textContent = "Pánico activo · detener";
      rings.setAttribute("opacity", 1); unitPill.classList.add("red");
      addLog("Alerta silenciosa recibida en la central");
      timers.push(setTimeout(() => {
        q.rect.setAttribute("fill", "rgba(255,51,85,.14)"); q.rect.setAttribute("stroke", "#ff3355"); q.tx.setAttribute("fill", "#ff8499");
        quadPill.textContent = `CUAD-${String(q.n).padStart(2, "0")} · identificado`; quadPill.classList.add("red");
        addLog(`Ubicación ±5 m · cuadrante CUAD-${String(q.n).padStart(2, "0")}`);
      }, 900));
      timers.push(setTimeout(() => { cai.setAttribute("opacity", 1); link.setAttribute("opacity", 0.9); addLog("CAI más cercano a 650 m · enlace en curso"); }, 1900));
      timers.push(setTimeout(() => addLog("Audio ambiente y ubicación en vivo compartidos"), 2900));
      timers.push(setTimeout(() => {
        patrol.setAttribute("opacity", 1); pt = 0;
        pLoop = (dt) => {
          pt = Math.min(1, pt + dt / 6);
          patrol.setAttribute("transform", `translate(${caiPos.x + (ap.x - caiPos.x) * pt * 0.9} ${caiPos.y + (ap.y - caiPos.y) * pt * 0.9})`);
          if (pt >= 1) { loops.delete(pLoop); pLoop = null; }
        };
        loops.add(pLoop);
        addLog("Patrulla en camino · seguimiento activo", true);
      }, 3900));
      timers.push(setTimeout(() => addLog("Supervisor BioSOS y unidad de apoyo notificados", true), 5200));
    }

    btn.addEventListener("click", () => (active ? stop() : start()));
  })();

  /* ------------------------------------------------------------------
     ROLES
     ------------------------------------------------------------------ */
  (function roles() {
    const R = [
      { k: "admin", icon: "i-build", t: "Administrador", s: "Gerencia y dirección", h: "Toda la empresa en un tablero",
        p: "Control total de la operación, las finanzas y el cumplimiento. Configura usuarios, tarifas, convenios y metas.",
        f: ["Tablero de KPIs: oportunidad, ocupación y rentabilidad", "Gestión de usuarios, roles y permisos", "Facturación, cartera y RIPS por convenio", "Habilitación: evidencias y vencimientos", "Reportes exportables para juntas y auditorías"],
        ui: { top: "Gerencia · Diciembre", big: cop(486300000), bigS: "Facturado en el mes", rows: [["Servicios atendidos", "vs. mes anterior +14%", "3.912"], ["Oportunidad promedio", "Meta: < 15 min", "8:12"], ["Cartera > 60 días", "3 convenios", cop(41200000)]] } },
      { k: "central", icon: "i-head", t: "Central de despacho", s: "Coordinador / regulador", h: "Despacho asistido en segundos",
        p: "Recibe solicitudes de la app, línea telefónica y convenios en una sola cola priorizada, con sugerencia de la mejor unidad.",
        f: ["Cola única de solicitudes priorizada por triage", "Sugerencia automática de unidad más cercana", "Mapa en vivo con estado de cada ambulancia", "Chat y llamadas con tripulación y paciente", "Registro de tiempos por fase del servicio"],
        ui: { top: "Cola de despacho · en vivo", big: "4", bigS: "Solicitudes en espera", rows: [["P1 · Dolor torácico", "Caobos · 2.1 km · TAM sugerida", "00:24"], ["P2 · Caída adulto mayor", "Los Patios · 4.8 km · TAB", "01:10"], ["PRG · Diálisis", "Recogida 7:00 · TAB-01", "Prog."]] } },
      { k: "driver", icon: "i-steer", t: "Conductor", s: "Operador de ambulancia", h: "Su ruta, su vehículo, su seguridad",
        p: "Recibe el servicio con navegación, registra el checklist del vehículo, tanqueos y novedades, y tiene botón de pánico siempre a mano.",
        f: ["Aceptación del servicio y navegación paso a paso", "Checklist pre-operacional del vehículo", "Registro de tanqueos con foto del recibo", "Reporte de novedades y daños", "Botón de pánico silencioso"],
        ui: { top: "Turno 06:00 – 18:00 · TAB-03", big: "3", bigS: "Servicios asignados hoy", rows: [["Checklist vehículo", "34 de 34 ítems", "OK"], ["Combustible", "Último tanqueo 07:12", "57%"], ["Próximo servicio", "IPS Norte → domicilio", "09:30"]] } },
      { k: "crew", icon: "i-steth", t: "Personal asistencial", s: "Médico, APH, auxiliar", h: "Registro clínico sin papel",
        p: "Diligencia el registro de atención prehospitalaria con signos vitales, procedimientos, medicamentos, fotos y firma del paciente.",
        f: ["Registro de atención digital estructurado", "Signos vitales y escalas clínicas", "Consumo de medicamentos e insumos", "Firma y consentimiento del paciente", "Entrega en IPS receptora con hora exacta"],
        ui: { top: "Registro de atención · TAM-07", big: "92 lpm", bigS: "FC · SpO₂ 95% · PA 138/86", rows: [["Glasgow", "Ocular 4 · Verbal 5 · Motor 6", "15"], ["Medicamentos", "ASA 300 mg · O₂ 3 L/min", "2"], ["IPS receptora", "Urgencias · entrega 09:58", "Lista"]] } },
      { k: "patient", icon: "i-user", t: "Paciente y familia", s: "Usuarios de la app", h: "Tranquilidad a un toque",
        p: "Solicita una ambulancia con el botón SOS, programa traslados, sigue la unidad en el mapa y guarda su perfil médico y el de su familia.",
        f: ["Botón SOS con ubicación automática", "Seguimiento en vivo de la ambulancia", "Programación de traslados recurrentes", "Perfil médico y grupo familiar", "Botón de pánico durante el traslado"],
        ui: { top: "App paciente", big: "4:30", bigS: "Tu ambulancia llega en", rows: [["TAM-07 · BSO-107", "Dr. A. Rincón", "En camino"], ["Próximo traslado", "Diálisis · martes 7:00", "Confirmado"], ["Grupo familiar", "3 perfiles médicos", "Activo"]] } },
      { k: "corp", icon: "i-users", t: "Empresas en convenio", s: "EPS, IPS, ARL, empresas", h: "Autogestión para tus clientes",
        p: "Tus convenios solicitan y programan traslados, consultan el estado de cada servicio y descargan soportes y reportes de facturación.",
        f: ["Solicitudes y programación desde el portal", "Estado en vivo de sus pacientes", "Autorizaciones y soportes adjuntos", "Reportes de oportunidad y uso del contrato", "Descarga de facturas y RIPS"],
        ui: { top: "Portal convenio · IPS Norte", big: "127", bigS: "Traslados este mes", rows: [["En curso", "2 pacientes", "Ver mapa"], ["Oportunidad promedio", "Acuerdo: < 30 min", "18 min"], ["Facturas disponibles", "Noviembre", "PDF + RIPS"]] } },
      { k: "audit", icon: "i-shield", t: "Calidad y auditoría", s: "Auditor médico / calidad", h: "Trazabilidad completa",
        p: "Audita la calidad del registro clínico, los tiempos y el cumplimiento de protocolos, y prepara la evidencia de habilitación.",
        f: ["Auditoría de registros de atención", "Indicadores de calidad y eventos adversos", "Log de acciones por usuario", "Seguimiento a planes de mejora", "Evidencias por estándar de habilitación"],
        ui: { top: "Calidad · Trimestre", big: "97%", bigS: "Registros completos", rows: [["Eventos adversos", "Gestionados en plazo", "2 / 2"], ["Glosas evitadas", "Por soporte completo", cop(12800000)], ["Estándares 3100", "Evidencia cargada", "94%"]] } },
    ];

    const tabs = $("#roleTabs"), panel = $("#rolePanel");
    const render = (r) => {
      panel.innerHTML = `<div class="role-content">
          <span class="kicker"><b>●</b> ${r.s}</span>
          <h3>${r.h}</h3>
          <p>${r.p}</p>
          <ul class="role-feats">${r.f.map((x) => `<li>${x}</li>`).join("")}</ul>
        </div>
        <div class="role-ui role-content">
          <div class="ru-top"><span>${r.ui.top}</span><span style="color:var(--cyan)">● en vivo</span></div>
          <div style="padding:18px 4px 10px"><div class="ru-big">${r.ui.big}</div><small style="color:var(--muted-d)">${r.ui.bigS}</small></div>
          ${r.ui.rows.map(([a, b, c]) => `<div class="ru-row"><div>${a}<small>${b}</small></div><span class="v">${c}</span></div>`).join("")}
        </div>`;
    };
    R.forEach((r, i) => {
      const b = document.createElement("button");
      b.className = "rtab" + (i === 0 ? " on" : "");
      b.setAttribute("role", "tab");
      b.innerHTML = `<span class="ri"><svg width="20" height="20"><use href="#${r.icon}"/></svg></span><span><b>${r.t}</b><small>${r.s}</small></span>`;
      b.addEventListener("click", () => { $$(".rtab", tabs).forEach((x) => x.classList.toggle("on", x === b)); render(r); });
      tabs.appendChild(b);
    });
    render(R[0]);
  })();

  /* ------------------------------------------------------------------
     PROGRAMADOS
     ------------------------------------------------------------------ */
  (function schedule() {
    const days = [["Lun", "14"], ["Mar", "15"], ["Mié", "16"], ["Jue", "17"], ["Vie", "18"], ["Sáb", "19"]];
    const hours = ["6:00", "7:00", "8:00", "9:00", "10:00"];
    const ag = $("#agenda");
    ag.innerHTML = '<div></div>' + days.map(([d, n]) => `<div class="dh">${d}<small>${n} DIC</small></div>`).join("");
    const cells = {};
    hours.forEach((h, hi) => {
      ag.insertAdjacentHTML("beforeend", `<div class="hr">${h}</div>`);
      days.forEach((_, di) => {
        const c = document.createElement("div"); c.className = "cell"; ag.appendChild(c);
        cells[di + "-" + hi] = c;
      });
    });
    const base = [
      [0, 0, "e2", "Alta hospitalaria", "TAB-01"], [0, 3, "e4", "Cita especialista", "TAB-05"], [2, 1, "e3", "Interinstitucional", "TAM-02"],
      [4, 2, "e1", "Diálisis", "TAB-01"], [2, 4, "e2", "Terapia", "TAB-05"], [4, 0, "e4", "Quimioterapia", "TAB-03"],
    ];
    const evt = (di, hi, cls, title, unit, isNew) => {
      const c = cells[di + "-" + hi]; if (!c) return;
      const n = c.children.length;
      const d = document.createElement("div");
      d.className = `evt ${cls}${isNew ? " new" : ""}`;
      d.style.top = (3 + n * 4) + "px"; d.style.bottom = "3px";
      if (n) d.style.left = 3 + n * 6 + "px";
      d.innerHTML = `<b>${title}</b>${unit}`;
      c.appendChild(d);
    };

    const state = { motivo: "Diálisis", tipo: "TAB", days: [1, 3, 5], hour: 1 };
    const seg = (id, key, attr, parse = (v) => v) => $$("#" + id + " button").forEach((b) => b.addEventListener("click", () => {
      $$("#" + id + " button").forEach((x) => x.classList.toggle("on", x === b));
      state[key] = parse(b.dataset[attr]); draw();
    }));
    seg("sMotivo", "motivo", "v");
    seg("sTipo", "tipo", "v");
    seg("sHora", "hour", "h", Number);
    $$("#sDias button[data-d]").forEach((b) => b.addEventListener("click", () => {
      const d = +b.dataset.d;
      const i = state.days.indexOf(d);
      if (i >= 0) { if (state.days.length > 1) state.days.splice(i, 1); } else state.days.push(d);
      b.classList.toggle("on", state.days.includes(d)); draw();
    }));

    const unitFor = { TAB: "TAB-01", TAM: "TAM-02", Silla: "TAB-06" };
    function draw() {
      Object.values(cells).forEach((c) => (c.innerHTML = ""));
      base.forEach((e) => evt(...e));
      state.days.slice().sort().forEach((d) => evt(d, state.hour, "e1", state.motivo + " · nuevo", unitFor[state.tipo], true));
      const n = state.days.length;
      const dnames = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
      $("#sOut").innerHTML = `<b>${n} traslado${n > 1 ? "s" : ""} por semana</b> (≈ ${n * 4} al mes) para <b>${state.motivo.toLowerCase()}</b> los ${state.days.slice().sort().map((d) => dnames[d]).join(", ")} a las <b>${hours[state.hour]}</b>. Unidad sugerida <b>${unitFor[state.tipo]}</b> sin cruces de agenda. Recordatorio al paciente 1 hora antes por notificación y WhatsApp.`;
      $("#agendaCount").textContent = `${base.length + n} traslados`;
    }
    draw();
  })();

  /* ------------------------------------------------------------------
     Autodiagnóstico normativo
     ------------------------------------------------------------------ */
  (function check() {
    const boxes = $$("#chkItems input");
    const arc = $("#scoreArc"), num = $("#scoreNum"), txt = $("#scoreText");
    const upd = () => {
      const n = boxes.filter((b) => b.checked).length;
      const p = Math.round((n / boxes.length) * 100);
      arc.style.strokeDashoffset = 251.3 * (1 - p / 100);
      arc.setAttribute("stroke", p < 40 ? "#ff3355" : p < 75 ? "#ffb547" : "#1ed8c8");
      num.textContent = p + "%";
      txt.textContent = p === 0 ? "Marca lo que ya tienes sistematizado hoy." : p < 40 ? "Tu operación tiene alto riesgo en la visita de habilitación. BioSOS cubre todo esto desde el primer mes." : p < 75 ? "Vas por buen camino, pero aún hay procesos manuales que te cuestan tiempo y dinero." : p < 100 ? "Operación madura. BioSOS te ayuda a integrar todo en un solo sistema." : "¡Excelente! Con BioSOS lo tendrías todo en una sola plataforma.";
    };
    boxes.forEach((b) => b.addEventListener("change", upd));
    upd();
  })();

  /* ------------------------------------------------------------------
     Mapa de frontera (estilizado)
     ------------------------------------------------------------------ */
  (function border() {
    const svg = $("#borderMap");
    const P = (lat, lon) => [((lon + 75.6) * 66).toFixed(1), ((12.85 - lat) * 66).toFixed(1)];
    const poly = (pts) => pts.map((p, i) => (i ? "L" : "M") + P(...p).join(" ")).join("");

    el("rect", { width: 600, height: 500, fill: "#060d22" }, svg); // mar
    const defs = el("defs", {}, svg);
    const pat = el("pattern", { id: "dots", width: 10, height: 10, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 1.5, cy: 1.5, r: 1, fill: "rgba(255,255,255,.08)" }, pat);

    const coastCo = [[10.5, -75.8], [10.95, -75.0], [11.05, -74.6], [11.25, -73.6], [11.55, -72.9], [11.9, -72.4], [12.3, -72.0], [12.45, -71.7], [12.2, -71.3], [11.85, -71.33]];
    const border = [[11.85, -71.33], [11.1, -72.2], [10.4, -72.9], [9.6, -73.0], [9.1, -72.95], [8.7, -72.65], [8.3, -72.45], [7.9, -72.47], [7.5, -72.43], [7.3, -72.2], [7.08, -71.6], [7.05, -70.75], [7.0, -70.1], [6.6, -69.4], [6.2, -68.8], [6.19, -67.49], [5.5, -67.6], [4.9, -67.8]];
    const co = [...coastCo, ...border.slice(1), [4.9, -75.8]];
    el("path", { d: poly(co) + "Z", fill: "#1c2d62" }, svg);
    el("path", { d: poly(co) + "Z", fill: "url(#dots)" }, svg);
    const ve = [[11.85, -71.33], [11.6, -71.0], [11.2, -70.4], [11.5, -69.8], [11.5, -68.6], [10.9, -68.2], [10.6, -66.4], ...border.slice(1).reverse().map((x) => x)].slice();
    // Venezuela: costa hasta el borde derecho y cierre por la frontera
    const veD = poly([[11.85, -71.33], [11.6, -71.0], [11.15, -70.4], [11.55, -69.8], [11.5, -68.6], [10.85, -68.2], [10.6, -66.2], [4.9, -66.2], [4.9, -67.8], ...border.slice().reverse()]) + "Z";
    void ve;
    el("path", { d: veD, fill: "#121c3d" }, svg);
    // Lago de Maracaibo
    el("ellipse", { cx: P(9.75, -71.6)[0], cy: P(9.75, -71.6)[1], rx: 26, ry: 52, fill: "#060d22" }, svg);
    el("path", { d: poly([[10.65, -71.6], [11.0, -71.55]]), stroke: "#060d22", "stroke-width": 14 }, svg);
    // Frontera
    el("path", { d: poly(border), stroke: "#ffb547", "stroke-width": 2, fill: "none", "stroke-dasharray": "5 5", opacity: 0.85 }, svg);

    const lbl = (txt, lat, lon, size, color, ls = 6) => {
      const [x, y] = P(lat, lon);
      const t = el("text", { x, y, "font-family": "Archivo, Arial", "font-weight": 800, "font-size": size, fill: color, "letter-spacing": ls, "text-anchor": "middle" }, svg);
      t.textContent = txt;
    };
    lbl("COLOMBIA", 6.2, -73.6, 22, "rgba(255,255,255,.12)");
    lbl("VENEZUELA", 8.9, -68.6, 22, "rgba(255,255,255,.08)");
    lbl("MAR CARIBE", 12.25, -69.4, 11, "rgba(255,255,255,.18)", 4);

    // Corredor Cúcuta → Arauca
    const corr = [[7.89, -72.5], [7.37, -72.65], [7.0, -72.3], [6.95, -71.87], [7.08, -70.76]];
    el("path", { d: poly(corr), stroke: "#1ed8c8", "stroke-width": 3, fill: "none", "stroke-dasharray": "6 6", class: "dash-anim", opacity: 0.8 }, svg);
    const corr2 = [[7.89, -72.5], [8.24, -73.35], [7.12, -73.12]];
    el("path", { d: poly(corr2), stroke: "#1ed8c8", "stroke-width": 2, fill: "none", "stroke-dasharray": "4 6", opacity: 0.45 }, svg);
    const corr3 = [[7.89, -72.5], [8.64, -72.73], [10.46, -73.25], [11.38, -72.24], [11.54, -72.9]];
    el("path", { d: poly(corr3), stroke: "#1ed8c8", "stroke-width": 2, fill: "none", "stroke-dasharray": "4 6", opacity: 0.45 }, svg);

    const cities = [
      { n: "Cúcuta", lat: 7.89, lon: -72.5, hq: true, i: "Sede principal · centro de despacho 24/7" },
      { n: "Villa del Rosario", hideLabel: true, lat: 7.78, lon: -72.62, i: "Puente Internacional Simón Bolívar" },
      { n: "Los Patios", lat: 7.84, lon: -72.6, i: "Área metropolitana de Cúcuta", hideLabel: true },
      { n: "Pamplona", left: true, lat: 7.37, lon: -72.65, i: "Corredor andino · traslados a Cúcuta" },
      { n: "Tibú", lat: 8.64, lon: -72.73, i: "Catatumbo · operación con modo offline" },
      { n: "Ocaña", left: true, lat: 8.24, lon: -73.35, i: "Provincia de Ocaña" },
      { n: "Bucaramanga", left: true, lat: 7.12, lon: -73.12, i: "Red de referencia de alta complejidad" },
      { n: "Saravena", below: true, lat: 6.95, lon: -71.87, i: "Piedemonte araucano" },
      { n: "Arauca", lat: 7.08, lon: -70.76, i: "Frontera con Apure · corredor llanero" },
      { n: "Valledupar", left: true, lat: 10.46, lon: -73.25, i: "Cesar · corredor al Caribe" },
      { n: "Maicao", lat: 11.38, lon: -72.24, i: "La Guajira · paso fronterizo de Paraguachón" },
      { n: "Riohacha", left: true, lat: 11.54, lon: -72.9, i: "Capital de La Guajira" },
      { n: "Puerto Carreño", left: true, lat: 6.19, lon: -67.49, i: "Vichada · frontera fluvial con el Orinoco" },
    ];
    const card = $("#cityCard");
    const wrap = svg.parentElement;
    cities.forEach((c) => {
      const [x, y] = P(c.lat, c.lon);
      const g = el("g", { class: "city", transform: `translate(${x} ${y})`, tabindex: 0 }, svg);
      el("circle", { r: c.hq ? 42 : 22, fill: c.hq ? "rgba(255,51,85,.12)" : "rgba(30,216,200,.08)", stroke: c.hq ? "rgba(255,51,85,.4)" : "rgba(30,216,200,.25)" }, g);
      const dot = el("circle", { class: "city-dot", r: c.hq ? 7 : 5, fill: c.hq ? "#ff3355" : "#1ed8c8", stroke: "#0a1126", "stroke-width": 2 }, g);
      if (c.hq) { el("animate", { attributeName: "r", values: "7;10;7", dur: "1.6s", repeatCount: "indefinite" }, dot); }
      if (!c.hideLabel) {
        const t = el("text", { x: c.left ? -10 : 10, y: c.below ? 18 : -8, "text-anchor": c.left ? "end" : "start", "font-size": c.hq ? 13 : 11, "font-weight": c.hq ? 700 : 500, fill: c.hq ? "#fff" : "#aab3cf", "font-family": "Instrument Sans, Arial" }, g);
        t.textContent = c.n;
      }
      const showCard = () => {
        const r = wrap.getBoundingClientRect();
        const b = g.getBoundingClientRect();
        card.innerHTML = `<b>${c.n}</b><small>${c.i}</small>`;
        let left = b.left - r.left + b.width / 2 + 12, top = b.top - r.top - 10;
        if (left > r.width - 190) left -= 210;
        card.style.left = left + "px"; card.style.top = top + "px";
        card.classList.add("show");
      };
      g.addEventListener("mouseenter", showCard); g.addEventListener("focus", showCard);
      g.addEventListener("mouseleave", () => card.classList.remove("show")); g.addEventListener("blur", () => card.classList.remove("show"));
    });
  })();

  /* ------------------------------------------------------------------
     ROI
     ------------------------------------------------------------------ */
  (function roi() {
    const f = $("#rFleet"), s = $("#rServ"), fu = $("#rFuel"), a = $("#rAdm");
    const setP = (r) => r.style.setProperty("--p", ((r.value - r.min) / (r.max - r.min)) * 100 + "%");
    const upd = () => {
      [f, s, fu, a].forEach(setP);
      $("#oFleet").textContent = f.value;
      $("#oServ").textContent = (+s.value).toLocaleString("es-CO");
      $("#oFuel").textContent = cop(fu.value);
      $("#oAdm").textContent = a.value;
      const fuel = f.value * fu.value * 0.08;
      const adm = a.value * 3200000 * 0.3;
      const glosa = s.value * 180000 * 0.02;
      const tot = fuel + adm + glosa;
      $("#roiFuel").textContent = cop(fuel);
      $("#roiAdm").textContent = cop(adm);
      $("#roiGlosa").textContent = cop(glosa);
      $("#roiTotal").textContent = cop(tot);
      $("#roiYear").textContent = cop(tot * 12);
    };
    [f, s, fu, a].forEach((r) => r.addEventListener("input", upd));
    upd();
  })();


  /* ------------------------------------------------------------------
     Planes: pago anual + cotizador
     ------------------------------------------------------------------ */
  (function pricing() {
    const r100 = (n) => Math.round(n / 100) * 100;
    const P = {
      arranque: { n: "Arranque", p: 149000, min: 1, max: 3, disc: false, kit: null },
      operacion: { n: "Operación", p: 249000, min: 3, disc: true, kit: null },
      seguridad: { n: "Seguridad Total", p: 349000, min: 3, disc: true, kit: { n: "cámara doble 4G", c: 1990000, q: 189000 } },
      red: { n: "Red", p: 299000, min: 15, disc: false, kit: { n: "grabador de 4 cámaras", c: 4490000, q: 419000 } },
    };
    const q = { plan: "operacion", n: 5, bill: "m", kit: "cuotas" };
    const range = $("#qRange");
    const syncSeg = (id, key, val) => $$("#" + id + " button").forEach((b) => b.classList.toggle("on", b.dataset[key] === val));

    const setBilling = (b) => {
      q.bill = b;
      $$(".billing button").forEach((x) => { const on = x.dataset.b === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
      syncSeg("qBill", "b", b);
      $$(".plan .p-annual").forEach((el) => {
        const y = el.querySelector("[data-y]");
        y.textContent = cop(r100((+y.dataset.y * 10) / 12));
        el.hidden = b !== "y";
      });
    };

    function calc() {
      const pl = P[q.plan];
      range.style.setProperty("--p", ((range.value - range.min) / (range.max - range.min)) * 100 + "%");
      $("#qN").textContent = q.n;
      let units = q.n, warn = "";
      if (units < pl.min) { units = pl.min; warn = `El plan ${pl.n} tiene un mínimo de ${pl.min} ambulancias: se cotiza con ${pl.min}.`; }
      if (pl.max && units > pl.max) warn = `Arranque es para máximo ${pl.max} ambulancias. Con ${units} te conviene el plan Operación.`;
      $("#qWarn").textContent = warn;
      $("#qKitF").style.display = pl.kit ? "" : "none";

      const d = pl.disc ? (units >= 31 ? 0.2 : units >= 16 ? 0.15 : units >= 6 ? 0.1 : 0) : 0;
      const unit = pl.p * (1 - d);
      const soft = unit * units;
      const softMonth = q.bill === "y" ? (soft * 10) / 12 : soft;
      const kitMonth = pl.kit && q.kit === "cuotas" ? pl.kit.q * units : 0;
      const kitOnce = pl.kit && q.kit === "contado" ? pl.kit.c * units : 0;
      const total = r100(softMonth + kitMonth);
      const saveYear = (pl.p - unit) * units * 12 + (q.bill === "y" ? soft * 2 : 0);

      const rows = [
        [`${units} × plan ${pl.n}`, `${cop(r100(unit))} c/u`],
        d ? ["Descuento por flota", `−${Math.round(d * 100)} %`] : null,
        q.bill === "y" ? ["Pago anual (pagas 10 meses)", `${cop(r100(soft * 10))} al año`] : null,
        kitMonth ? [`Kits de ${pl.kit.n} (12 cuotas)`, `${cop(kitMonth)} al mes`] : null,
        kitOnce ? [`Kits de ${pl.kit.n} (pago único)`, cop(kitOnce)] : null,
        ["Instalación y capacitación", "Incluidas"],
        ["Software por ambulancia al día", cop(r100(softMonth / units / 30))],
        saveYear > 0 ? ["Ahorro en el año", cop(r100(saveYear))] : null,
      ].filter(Boolean);
      $("#qTotal").textContent = cop(total);
      $("#qRows").innerHTML = rows.map(([a, b]) => `<div class="${a.startsWith("Ahorro") ? "save" : ""}"><span>${a}</span><b>${b}</b></div>`).join("");

      const msg = [
        "Hola BioSOS 👋 Hice esta cotización en la página:",
        "",
        `*Plan:* ${pl.n}`,
        `*Ambulancias:* ${units}`,
        `*Pago:* ${q.bill === "y" ? "Anual (2 meses gratis)" : "Mensual"}`,
        d ? `*Descuento por flota:* ${Math.round(d * 100)} %` : null,
        pl.kit ? `*Kits de cámaras:* ${q.kit === "cuotas" ? "12 cuotas" : "de contado"}` : null,
        `*Total mensual estimado:* ${cop(total)}`,
        kitOnce ? `*Pago único kits:* ${cop(kitOnce)}` : null,
        "",
        "Quiero la propuesta formal.",
      ].filter((x) => x !== null).join("\n");
      $("#qWa").href = "https://wa.me/573505457420?text=" + encodeURIComponent(msg);
    }

    $$(".billing button").forEach((x) => x.addEventListener("click", () => { setBilling(x.dataset.b); calc(); }));
    $$("#qBill button").forEach((x) => x.addEventListener("click", () => { setBilling(x.dataset.b); calc(); }));
    $$("#qPlan button").forEach((x) => x.addEventListener("click", () => { q.plan = x.dataset.p; syncSeg("qPlan", "p", q.plan); calc(); }));
    $$("#qKit button").forEach((x) => x.addEventListener("click", () => { q.kit = x.dataset.k; syncSeg("qKit", "k", q.kit); calc(); }));
    range.addEventListener("input", () => { q.n = +range.value; calc(); });
    setBilling("m");
    calc();
  })();

  /* ------------------------------------------------------------------
     FAQ
     ------------------------------------------------------------------ */
  $$(".faq-item").forEach((it, i) => {
    const q = $(".faq-q", it);
    q.setAttribute("aria-expanded", "false");
    q.addEventListener("click", () => {
      const open = !it.classList.contains("open");
      $$(".faq-item").forEach((x) => { x.classList.remove("open"); $(".faq-q", x).setAttribute("aria-expanded", "false"); });
      if (open) { it.classList.add("open"); q.setAttribute("aria-expanded", "true"); }
    });
    if (i === 0) { it.classList.add("open"); q.setAttribute("aria-expanded", "true"); }
  });

  /* ------------------------------------------------------------------
     Formulario (sin backend: listo para conectar)
     ------------------------------------------------------------------ */
  const WA = "573505457420";
  $("#demoForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    let ok = true;
    $$("[required]", form).forEach((i) => {
      const bad = i.type === "checkbox" ? !i.checked : !i.value.trim();
      i.style.borderColor = bad ? "var(--red)" : "";
      if (bad) ok = false;
    });
    if (!ok) return;
    const v = (id) => $("#" + id).value.trim();
    const lines = [
      "Hola BioSOS 👋 Quiero agendar una demo.",
      "",
      `*Nombre:* ${v("fNombre")}`,
      `*Empresa:* ${v("fEmpresa")}`,
      `*Cargo:* ${v("fCargo")}`,
      `*Ambulancias:* ${v("fUnidades")}`,
      `*Celular:* ${v("fTel")}`,
    ];
    if (v("fCiudad")) lines.push(`*Ciudad:* ${v("fCiudad")}`);
    if (v("fMsg")) lines.push(`*Quiero mejorar:* ${v("fMsg")}`);
    const url = `https://wa.me/${WA}?text=` + encodeURIComponent(lines.join("\n"));
    $("#formWa").href = url;
    $("#formOk").classList.add("show");
    const w = window.open(url, "_blank", "noopener");
    if (!w) location.href = url;
  });
})();
