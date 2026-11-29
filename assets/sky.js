/* Auspor event sky: articles arrive as molecules, their atoms become events (stars) in a graph.
   Duplicate events merge, related events link, a cluster brightens into a signal, and the signal
   goes to the AI agent console, which produces intelligence and actions. Companies are fictional. */
(function () {
  'use strict';

  // Event strings: "CAT|label"; a leading "+" means a duplicate that merges into an existing event.
  var SCENARIOS = [
    {
      hub: [0.33, 0.40],
      pattern: 'Capacity build-out in the battery supply chain',
      strength: 0.87,
      articles: [
        { title: 'Voltra Energy picks Georgia for new battery plant', source: 'Regional news',
          events: ['CAPEX|Breaks ground on plant', 'INVEST|$3.2B investment approved', 'LABOR|2,500 jobs planned'] },
        { title: 'Lithium refiner signs 10-year deal with Voltra', source: 'Press wire',
          events: ['DEAL|10-year supply contract', 'CAPEX|Refinery expansion'] },
        { title: 'State grants tax credits for Voltra site', source: 'State regulator',
          events: ['POLICY|Tax credits granted', '+INVEST|$3.2B investment approved'] }
      ],
      intel: 'Three independent sources agree within 36 hours: the plant is funded, permitted and supplied. ' +
        'Upstream lithium and equipment suppliers are likely to see orders before the plant opens.',
      actions: ['Alert investors holding battery-materials names', 'Brief: supplier map for the new plant',
        'Track permits, hiring and construction milestones']
    },
    {
      hub: [0.62, 0.60],
      pattern: 'Policy risk rising for chip equipment makers',
      strength: 0.79,
      articles: [
        { title: 'Regulators circulate draft limits on chip exports', source: 'Federal register',
          events: ['POLICY|Draft export rule', 'POLICY|Comment period opens'] },
        { title: 'Foundry warns customers of order delays', source: 'Earnings call',
          events: ['GUIDE|Guidance cut', 'SUPPLY|Orders delayed'] },
        { title: 'Equipment maker pauses shipments to region', source: 'Company filing',
          events: ['SUPPLY|Shipments paused', '+SUPPLY|Orders delayed'] }
      ],
      intel: 'Regulator, customer and supplier sources point the same way within 48 hours. ' +
        'Expect wider price swings for equipment makers with high exposure to the affected region.',
      actions: ['Forecast: elevated move risk for 5 watchlist names', 'Notify procurement teams with exposed suppliers',
        'Watch for the final rule publication']
    },
    {
      hub: [0.42, 0.66],
      pattern: 'Demand strengthening in domestic air travel',
      strength: 0.74,
      articles: [
        { title: 'SkyArc adds 14 routes from Denver', source: 'Airline press release',
          events: ['EXPAND|Route expansion', 'DEAL|Aircraft lease signed'] },
        { title: 'Airport reports record holiday bookings', source: 'Local news',
          events: ['DEMAND|Bookings at record high'] },
        { title: 'Jet maker speeds up narrow-body deliveries', source: 'Trade press',
          events: ['SUPPLY|Deliveries accelerated', '+DEAL|Aircraft lease signed', 'CAPEX|Production rate raised'] }
      ],
      intel: 'Capacity, bookings and deliveries rise together. Carriers adding routes now are positioned for ' +
        'a strong season; lessors and parts suppliers benefit from higher utilization.',
      actions: ['Brief: route and capacity changes by carrier', 'Alert on airline and lessor watchlists',
        'Track fare and booking data weekly']
    }
  ];

  var C = { blue: '108,196,255', gold: '245,181,68', white: '235,242,255', dim: '159,180,217', violet: '140,120,255' };
  var MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function parseEv(s) {
    var merge = s.charAt(0) === '+'; if (merge) s = s.slice(1);
    var i = s.indexOf('|'); return { cat: s.slice(0, i), label: s.slice(i + 1), merge: merge };
  }

  function Sky(canvas, panel) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, S = 1, dpr = 1, T = 0;
    var stars = [], neb = [], nodes = [], edges = [], mols = [], flyers = [], comets = [], meteors = [];
    var cur = -1, st = 0, queue = [], energy = 0, signal = null, hubPt = null, nextMeteor = 3;
    var stats = { events: 0, links: 0, merged: 0, articles: 0 };

    function resize() {
      var r = canvas.getBoundingClientRect();
      var nw = Math.max(1, r.width), nh = Math.max(1, r.height);
      if (W && H) {
        var fx = nw / W, fy = nh / H;
        nodes.forEach(function (n) { n.x *= fx; n.y *= fy; });
        if (hubPt) { hubPt.x *= fx; hubPt.y *= fy; }
        if (signal) { signal.c.x *= fx; signal.c.y *= fy; }
      }
      W = nw; H = nh; S = Math.min(W, H) / 520;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      stars = [];
      for (var i = 0; i < 220; i++) stars.push({ x: Math.random(), y: Math.random(), z: Math.random(), p: rand(0, 6.28), s: rand(0.4, 1.6) });
      neb = [
        { x: 0.25, y: 0.30, r: 0.55, c: C.blue, a: 0.10, sp: 0.05, ph: 0 },
        { x: 0.75, y: 0.70, r: 0.50, c: C.violet, a: 0.09, sp: 0.04, ph: 2 },
        { x: 0.60, y: 0.20, r: 0.35, c: C.gold, a: 0.05, sp: 0.06, ph: 4 }
      ];
      nodes = []; edges = [];
      var tries = 0;
      while (nodes.length < 34 && tries++ < 3000) {
        var p = { x: rand(0.04, 0.96) * W, y: rand(0.08, 0.92) * H };
        if (nodes.every(function (n) { return dist(n, p) > 58 * S; })) nodes.push(mkNode(p.x, p.y, -1, null, null));
      }
      nodes.forEach(function (n) {
        nearest(n, 2, function (m) { return m !== n; }).forEach(function (m) {
          if (dist(n, m) < 150 * S && !linked(n, m)) edges.push({ a: n, b: m, t0: -10 });
        });
      });
    }

    function mkNode(x, y, sc, label, cat) {
      return { x: x, y: y, r: (sc < 0 ? rand(1.3, 2.2) : 2.8) * Math.max(S, 0.75), b: sc < 0 ? rand(0.16, 0.34) : 1,
        base: sc < 0 ? rand(0.16, 0.34) : 0.32, sc: sc, label: label, cat: cat, count: 1, labelUntil: 0, pulses: [],
        alpha: 1, dying: false, ph: rand(0, 6.28) };
    }
    function linked(a, b) { return edges.some(function (e) { return (e.a === a && e.b === b) || (e.a === b && e.b === a); }); }
    function nearest(p, k, f) { return nodes.filter(f).sort(function (a, b) { return dist(a, p) - dist(b, p); }).slice(0, k); }
    function freeSpot(c, rmin, rmax) {
      for (var i = 0; i < 40; i++) {
        var a = rand(0, 6.283), r = rand(rmin, rmax) * S;
        var p = { x: clamp(c.x + Math.cos(a) * r, 24, W - 24), y: clamp(c.y + Math.sin(a) * r, 40, H - 40) };
        if (nodes.every(function (n) { return n.dying || dist(n, p) > 36 * S; })) return p;
      }
      return { x: c.x + rand(-60, 60) * S, y: c.y + rand(-60, 60) * S };
    }

    /* ---------- scenario timeline ---------- */
    function start(i) {
      cur = i % SCENARIOS.length; st = 0; energy = 0; signal = null; queue = [];
      var sc = SCENARIOS[cur];
      hubPt = { x: sc.hub[0] * W, y: sc.hub[1] * H };
      nodes.forEach(function (n) { if (n.sc >= 0 && n.sc !== cur) n.dying = true; });
      panel.reset(sc);
      var t = 0.6, n = sc.articles.length;
      sc.articles.forEach(function (a, k) {
        var at = t + k * 2.5;
        queue.push({ at: at, fn: function () { spawn(a); } });
        queue.push({ at: at + 1.9, fn: function () { arrive(a, k, n); } });
      });
      var sig = t + (n - 1) * 2.5 + 1.9 + 1.6;
      queue.push({ at: sig, fn: fireSignal });
      queue.push({ at: sig + 1.0, fn: function () { comets.push({ t0: T, from: centroid(), dur: 1.25, sparks: [] }); } });
      queue.push({ at: sig + 2.2, fn: function () { panel.agent(sc); } });
      queue.push({ at: sig + 3.6, fn: function () { panel.intel(sc); } });
      queue.push({ at: sig + 6.4, fn: function () { panel.actions(sc); } });
      queue.push({ at: sig + 12.5, fn: function () { start(cur + 1); } });
      queue.sort(function (a, b) { return a.at - b.at; });
    }

    function spawn(a) {
      var side = Math.floor(Math.random() * 4), from;
      if (side === 0) from = { x: -40, y: rand(0.15, 0.85) * H };
      else if (side === 1) from = { x: W + 40, y: rand(0.15, 0.85) * H };
      else if (side === 2) from = { x: rand(0.1, 0.9) * W, y: -40 };
      else from = { x: rand(0.1, 0.9) * W, y: H + 40 };
      var to = { x: hubPt.x + rand(-30, 30) * S, y: hubPt.y + rand(-30, 30) * S };
      mols.push({ a: a, evs: a.events.map(parseEv), t0: T, dur: 1.9, from: from, to: to,
        ctrl: { x: (from.x + to.x) / 2 + rand(-120, 120) * S, y: (from.y + to.y) / 2 + rand(-120, 120) * S }, spin: rand(0, 6.28) });
    }
    function molPos(m) {
      var u = ease((T - m.t0) / m.dur), v = 1 - u;
      return { x: v * v * m.from.x + 2 * v * u * m.ctrl.x + u * u * m.to.x, y: v * v * m.from.y + 2 * v * u * m.ctrl.y + u * u * m.to.y };
    }
    function atomPos(m, c, j) {
      var n = m.evs.length, ang = m.spin + T * 1.1 + j * 6.283 / n, r = 18 * Math.max(S, 0.8);
      return { x: c.x + Math.cos(ang) * r, y: c.y + Math.sin(ang) * r };
    }

    function arrive(a, k, n) {
      var m = mols.filter(function (x) { return x.a === a; })[0];
      if (!m) return;
      var c = molPos(m);
      mols.splice(mols.indexOf(m), 1);
      stats.articles++;
      panel.article(a, m.evs);
      m.evs.forEach(function (ev, j) {
        var from = atomPos(m, c, j), target = null;
        if (ev.merge) target = nodes.filter(function (x) { return x.sc === cur && x.label === ev.label && !x.dying; })[0] || null;
        var to = target ? { x: target.x, y: target.y } : freeSpot(hubPt, 42, 118);
        flyers.push({ t0: T + j * 0.12, dur: 0.8, from: from, to: to, ev: ev, target: target, trail: [] });
      });
      energy = Math.max(energy, 0.25 + 0.55 * (k + 1) / n);
    }

    function land(f) {
      if (f.target) {
        f.target.count += 1; f.target.b = 1.3; f.target.labelUntil = T + 6;
        f.target.pulses.push({ t0: T, gold: true }); stats.merged++;
        return;
      }
      var nd = mkNode(f.to.x, f.to.y, cur, f.ev.label, f.ev.cat);
      nd.labelUntil = T + 5.5; nd.pulses.push({ t0: T });
      var near = nearest(nd, 2, function (x) { return x.sc === cur && !x.dying; });
      var seedNear = nearest(nd, 1, function (x) { return x.sc < 0; });
      nodes.push(nd); stats.events++;
      near.concat(seedNear).forEach(function (m, i) { if (!linked(nd, m)) { edges.push({ a: nd, b: m, t0: T + 0.1 + i * 0.15 }); stats.links++; } });
    }

    function centroid() {
      var cl = nodes.filter(function (n) { return n.sc === cur && !n.dying; });
      if (!cl.length) return { x: hubPt.x, y: hubPt.y };
      var x = 0, y = 0; cl.forEach(function (n) { x += n.x; y += n.y; });
      return { x: x / cl.length, y: y / cl.length };
    }
    function clusterRadius(c) {
      var r = 40 * S; nodes.forEach(function (n) { if (n.sc === cur && !n.dying) r = Math.max(r, dist(n, c)); });
      return r + 26 * S;
    }

    function fireSignal() {
      energy = 1; var c = centroid(); signal = { t0: T, c: c, r: clusterRadius(c) };
      nodes.forEach(function (n) { if (n.sc === cur) { n.pulses.push({ t0: T, gold: true }); n.labelUntil = T + 11.5; } });
      panel.signal(SCENARIOS[cur]);
    }

    function cometTarget() { return window.innerWidth > 960 ? { x: W + 10, y: H * 0.36 } : { x: W * 0.5, y: H + 10 }; }

    /* ---------- update ---------- */
    function update(dt) {
      T += dt; st += dt;
      while (queue.length && queue[0].at <= st) queue.shift().fn();
      for (var i = flyers.length - 1; i >= 0; i--) {
        var f = flyers[i];
        if (T - f.t0 >= f.dur) { land(f); flyers.splice(i, 1); }
      }
      for (i = comets.length - 1; i >= 0; i--) if (T - comets[i].t0 > comets[i].dur + 1) comets.splice(i, 1);
      if (T > nextMeteor) {
        var y0 = rand(0.05, 0.5) * H, x0 = rand(0.2, 1.0) * W;
        meteors.push({ t0: T, x: x0, y: y0, vx: -rand(380, 560) * S, vy: rand(140, 240) * S, dur: rand(0.7, 1.1) });
        nextMeteor = T + rand(5, 10);
      }
      meteors = meteors.filter(function (m) { return T - m.t0 < m.dur; });
      stars.forEach(function (s) { s.x -= dt * (0.002 + 0.006 * s.z); if (s.x < 0) s.x += 1; });
      nodes.forEach(function (n) {
        var target = n.sc === cur && !n.dying ? 0.3 + 0.7 * energy : n.base;
        n.b += (target - n.b) * Math.min(1, dt * 1.6);
        if (n.dying) n.alpha -= dt * 0.35;
        n.pulses = n.pulses.filter(function (p) { return T - p.t0 < 1.6; });
      });
      var dead = nodes.filter(function (n) { return n.alpha <= 0; });
      if (dead.length) {
        nodes = nodes.filter(function (n) { return n.alpha > 0; });
        edges = edges.filter(function (e) { return dead.indexOf(e.a) < 0 && dead.indexOf(e.b) < 0; });
      }
    }

    /* ---------- draw helpers ---------- */
    var placed = [];
    function hits(x, y, w, h) {
      return placed.some(function (r) { return x < r.x + r.w + 4 && x + w + 4 > r.x && y - h / 2 < r.y + r.h / 2 + 2 && y + h / 2 + 2 > r.y - r.h / 2; });
    }
    function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
    function pill(text, x, y, a, gold, cat) {
      var k = Math.max(S, 0.85), fs = Math.round(11.5 * k), cs = Math.round(9 * k);
      ctx.font = '600 ' + fs + 'px Inter, -apple-system, sans-serif';
      var tw = ctx.measureText(text).width, cw = 0;
      if (cat) { ctx.font = '600 ' + cs + 'px ' + MONO; cw = ctx.measureText(cat).width + 10; }
      var w = tw + 16 + cw, h = 21 * k;
      var lo = h / 2 + 44, hi = H - h / 2 - 40, y0 = clamp(y, lo, hi), x0 = x;
      var xs = [x0, x0 - w - 26], offs = [0, h + 3, -(h + 3), 2 * (h + 3), -2 * (h + 3), 3 * (h + 3)], found = false;
      for (var sx = 0; sx < xs.length && !found; sx++) {
        var cx = clamp(xs[sx], 4, W - w - 4);
        for (var k2 = 0; k2 < offs.length; k2++) {
          var cy = clamp(y0 + offs[k2], lo, hi);
          if (!hits(cx, cy, w, h)) { x = cx; y = cy; found = true; break; }
        }
      }
      if (!found) { x = clamp(x0, 4, W - w - 4); y = y0; }
      placed.push({ x: x, y: y, w: w, h: h });
      var col = gold ? C.gold : C.blue;
      ctx.globalAlpha = a;
      var g = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
      g.addColorStop(0, 'rgba(24,32,48,0.92)'); g.addColorStop(1, 'rgba(10,14,22,0.92)');
      ctx.fillStyle = g; rr(x, y - h / 2, w, h, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(' + col + ',' + (gold ? 0.7 : 0.4) + ')'; ctx.lineWidth = 1; ctx.stroke();
      ctx.textBaseline = 'middle';
      var tx = x + 8;
      if (cat) {
        ctx.fillStyle = 'rgba(' + col + ',0.16)'; rr(x + 4, y - h / 2 + 4, cw - 2, h - 8, 3); ctx.fill();
        ctx.font = '600 ' + cs + 'px ' + MONO; ctx.fillStyle = 'rgb(' + col + ')';
        ctx.fillText(cat, x + 8, y + 0.5); tx = x + 4 + cw + 4;
      }
      ctx.font = '600 ' + fs + 'px Inter, -apple-system, sans-serif';
      ctx.fillStyle = gold ? '#ffe3a6' : 'rgb(' + C.white + ')';
      ctx.fillText(text, tx, y + 0.5);
      ctx.globalAlpha = 1;
    }
    function glow(x, y, r, rgb, a) {
      if (r <= 0 || a <= 0) return;
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    }
    function spikes(x, y, len, rgb, a) {   // diffraction spikes on bright stars
      [[1, 0], [0, 1]].forEach(function (d) {
        var g = ctx.createLinearGradient(x - d[0] * len, y - d[1] * len, x + d[0] * len, y + d[1] * len);
        g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(0.5, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x - d[0] * len, y - d[1] * len); ctx.lineTo(x + d[0] * len, y + d[1] * len); ctx.stroke();
      });
    }
    function reticle(c, r, a, t) {        // lock-on targeting ring around the signal
      ctx.save(); ctx.translate(c.x, c.y);
      ctx.strokeStyle = 'rgba(' + C.gold + ',' + 0.55 * a + ')'; ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]); ctx.rotate(t * 0.35);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]); ctx.rotate(-t * 0.7);
      ctx.strokeStyle = 'rgba(' + C.gold + ',' + 0.9 * a + ')'; ctx.lineWidth = 2;
      for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, r + 8, i * 1.571 - 0.25, i * 1.571 + 0.25); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = 'rgba(' + C.gold + ',' + 0.6 * a + ')'; ctx.lineWidth = 1;
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
        ctx.beginPath(); ctx.moveTo(c.x + d[0] * (r + 14), c.y + d[1] * (r + 14)); ctx.lineTo(c.x + d[0] * (r + 26), c.y + d[1] * (r + 26)); ctx.stroke();
      });
    }

    /* ---------- draw ---------- */
    function draw() {
      ctx.clearRect(0, 0, W, H);
      placed = [];
      // nebulae
      neb.forEach(function (n) {
        var x = (n.x + 0.04 * Math.sin(T * n.sp + n.ph)) * W, y = (n.y + 0.04 * Math.cos(T * n.sp * 1.3 + n.ph)) * H;
        glow(x, y, n.r * Math.max(W, H), n.c, n.a);
      });
      // parallax stars
      stars.forEach(function (s) {
        ctx.globalAlpha = (0.15 + 0.45 * s.z) * (0.6 + 0.4 * Math.sin(T * s.s + s.p));
        ctx.fillStyle = s.z > 0.85 ? '#ffffff' : '#cfd8ea';
        var sz = 0.4 + 1.2 * s.z; ctx.fillRect(s.x * W, s.y * H, sz, sz);
      });
      ctx.globalAlpha = 1;
      // meteors
      meteors.forEach(function (m) {
        var u = (T - m.t0) / m.dur, x = m.x + m.vx * (T - m.t0), y = m.y + m.vy * (T - m.t0);
        var g = ctx.createLinearGradient(x, y, x - m.vx * 0.18, y - m.vy * 0.18);
        g.addColorStop(0, 'rgba(255,255,255,' + 0.8 * Math.sin(u * 3.14) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - m.vx * 0.18, y - m.vy * 0.18); ctx.stroke();
      });

      var sigOn = !!signal, sigA = sigOn ? clamp((T - signal.t0) / 0.8, 0, 1) : 0;
      if (sigOn) {
        var pr = (120 + 16 * Math.sin(T * 3)) * S;
        glow(signal.c.x, signal.c.y, pr * (0.6 + 0.5 * sigA), C.gold, 0.26 * sigA);
        for (var w = 0; w < 2; w++) {
          var rt = ((T - signal.t0) / 2.2 + w * 0.5) % 1;
          ctx.strokeStyle = 'rgba(' + C.gold + ',' + (0.45 * (1 - rt) * sigA) + ')';
          ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(signal.c.x, signal.c.y, (20 + rt * 170) * S, 0, 6.283); ctx.stroke();
        }
        reticle(signal.c, signal.r, sigA, T);
      }

      // edges, with a data pulse travelling along hot edges
      edges.forEach(function (e) {
        var g = clamp((T - e.t0) / 0.6, 0, 1); if (g <= 0) return;
        var a = Math.min(e.a.alpha, e.b.alpha), hot = e.a.sc === cur && e.b.sc === cur && !e.a.dying;
        var lum = Math.min(e.a.b, e.b.b), col = hot && sigOn ? C.gold : C.blue;
        var ex = e.a.x + (e.b.x - e.a.x) * g, ey = e.a.y + (e.b.y - e.a.y) * g;
        ctx.strokeStyle = 'rgba(' + col + ',' + (a * (0.07 + 0.55 * lum)) + ')';
        ctx.lineWidth = hot ? 1.4 : 0.7;
        ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(ex, ey); ctx.stroke();
        if (hot && g >= 1) {
          var u = (T * 0.8 + (e.a.x + e.b.y) * 0.01) % 1;
          glow(e.a.x + (e.b.x - e.a.x) * u, e.a.y + (e.b.y - e.a.y) * u, 6 * Math.max(S, 0.8), col, 0.7 * a * lum);
        }
      });

      // nodes
      nodes.forEach(function (n) {
        var hot = n.sc === cur && !n.dying, rgb = hot && sigOn ? C.gold : hot ? C.blue : C.dim;
        var tw = n.sc < 0 ? 0.8 + 0.2 * Math.sin(T * 1.7 + n.ph) : 1;
        ctx.globalAlpha = n.alpha;
        glow(n.x, n.y, n.r * (3 + 8 * n.b), rgb, 0.45 * n.b * tw);
        if (n.b > 0.55) spikes(n.x, n.y, n.r * (6 + 22 * (n.b - 0.55)) * (0.9 + 0.1 * Math.sin(T * 4 + n.ph)), hot && sigOn ? '255,226,160' : '220,236,255', 0.8 * (n.b - 0.45));
        ctx.fillStyle = 'rgba(' + C.white + ',' + clamp(0.35 + 0.65 * n.b, 0, 1) * tw + ')';
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (0.7 + 0.5 * n.b), 0, 6.283); ctx.fill();
        if (n.count > 1) {
          ctx.strokeStyle = 'rgba(' + C.gold + ',0.85)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 2.8, 0, 6.283); ctx.stroke();
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 3.8, T * 2, T * 2 + 1.2); ctx.stroke();
        }
        n.pulses.forEach(function (p) {
          var u = (T - p.t0) / 1.6;
          ctx.strokeStyle = 'rgba(' + (p.gold ? C.gold : C.blue) + ',' + (0.7 * (1 - u)) + ')';
          ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(n.x, n.y, n.r + u * 28 * S, 0, 6.283); ctx.stroke();
        });
        ctx.globalAlpha = 1;
      });

      // article molecules
      mols.forEach(function (m) {
        var c = molPos(m), u = clamp((T - m.t0) / 0.4, 0, 1), k = Math.max(S, 0.8);
        ctx.globalAlpha = u;
        glow(c.x, c.y, 46 * k, C.blue, 0.2);
        ctx.strokeStyle = 'rgba(' + C.blue + ',0.25)'; ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.arc(c.x, c.y, 28 * k, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
        var pts = m.evs.map(function (_, j) { return atomPos(m, c, j); });
        ctx.strokeStyle = 'rgba(' + C.blue + ',0.8)'; ctx.lineWidth = 1.3;
        pts.forEach(function (p, j) {
          var q = pts[(j + 1) % pts.length];
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        });
        pts.forEach(function (p, j) {
          glow(p.x, p.y, 10 * k, m.evs[j].merge ? C.gold : C.blue, 0.65);
          ctx.fillStyle = '#f2faff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * k, 0, 6.283); ctx.fill();
        });
        pill(m.a.source, c.x + 30 * k, c.y - 26 * k, u * 0.95, false, 'ARTICLE');
        ctx.globalAlpha = 1;
      });

      // atoms flying into the graph
      flyers.forEach(function (f) {
        var u = T < f.t0 ? 0 : ease((T - f.t0) / f.dur);
        var x = f.from.x + (f.to.x - f.from.x) * u, y = f.from.y + (f.to.y - f.from.y) * u, col = f.target ? C.gold : C.blue;
        var px = f.from.x + (f.to.x - f.from.x) * Math.max(0, u - 0.18), py = f.from.y + (f.to.y - f.from.y) * Math.max(0, u - 0.18);
        var g = ctx.createLinearGradient(x, y, px, py);
        g.addColorStop(0, 'rgba(' + col + ',0.9)'); g.addColorStop(1, 'rgba(' + col + ',0)');
        ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
        glow(x, y, 10 * Math.max(S, 0.8), col, 0.8);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 2.8, 0, 6.283); ctx.fill();
      });

      // signal title first, so labels steer around it
      if (sigOn && T - signal.t0 < 11.5) {
        var a2 = clamp((T - signal.t0) / 0.6, 0, 1) * clamp((signal.t0 + 11.5 - T) / 1, 0, 1);
        pill(SCENARIOS[cur].pattern, signal.c.x - 110 * S, signal.c.y - signal.r - 30 * S, a2, true, 'SIGNAL');
      }
      nodes.forEach(function (n) {
        if (!n.label || n.dying) return;
        var a = clamp((n.labelUntil - T) / 1.2, 0, 1);
        if (a <= 0) return;
        pill(n.count > 1 ? n.label + '  ×' + n.count : n.label, n.x + 13, n.y, a, sigOn && n.sc === cur, n.cat);
      });

      // comet from the signal to the AI agent, throwing sparks
      comets.forEach(function (cm) {
        var to = cometTarget(), fr = cm.from;
        var ctrl = { x: (fr.x + to.x) / 2, y: Math.min(fr.y, to.y) - 100 * S };
        var head = null;
        for (var k = 0; k < 18; k++) {
          var u = clamp((T - cm.t0) / cm.dur - k * 0.022, 0, 1), v = 1 - u;
          if (u <= 0 || u >= 1) continue;
          var x = v * v * fr.x + 2 * v * u * ctrl.x + u * u * to.x, y = v * v * fr.y + 2 * v * u * ctrl.y + u * u * to.y;
          if (k === 0) head = { x: x, y: y };
          glow(x, y, (14 - k * 0.7) * Math.max(S, 0.8), C.gold, 0.85 * (1 - k / 18));
        }
        if (head) {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(head.x, head.y, 3, 0, 6.283); ctx.fill();
          if (Math.random() < 0.7) cm.sparks.push({ x: head.x, y: head.y, vx: rand(-60, 60), vy: rand(-60, 60), t0: T });
        }
        cm.sparks = cm.sparks.filter(function (s) { return T - s.t0 < 0.6; });
        cm.sparks.forEach(function (s) {
          var d = T - s.t0; ctx.fillStyle = 'rgba(255,220,150,' + (1 - d / 0.6) + ')';
          ctx.fillRect(s.x + s.vx * d, s.y + s.vy * d, 1.6, 1.6);
        });
      });
    }

    /* ---------- loop ---------- */
    var running = false, last = 0, raf = 0, statT = 0;
    function frame(ts) {
      if (!running) return;
      var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016; last = ts;
      update(dt); draw();
      if ((statT += dt) > 0.2) { statT = 0; panel.stats(stats); }
      raf = requestAnimationFrame(frame);
    }
    function play() { if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); } }
    function pause() { running = false; cancelAnimationFrame(raf); }

    resize(); seed();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel.instant = reduce;
    start(0);
    if (reduce) {
      for (var i = 0; i < 1200 && !(signal && st > 17); i++) update(1 / 30);
      draw(); panel.stats(stats);
      window.addEventListener('resize', function () { resize(); draw(); });
      return;
    }
    window.addEventListener('resize', resize);
    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible && !document.hidden ? play() : pause(); }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { visible && !document.hidden ? play() : pause(); });
    play();
  }

  /* ---------- agent console (right panel) ---------- */
  function Panel(root) {
    var timers = [], t0 = 0;
    function q(s) { return root.querySelector(s); }
    function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
    function later(fn, ms) { timers.push(setTimeout(fn, P.instant ? 0 : ms)); }
    function stamp(name) {
      var el = q('[data-step="' + name + '"] .ts');
      if (el) el.textContent = 'T+' + ((performance.now() - t0) / 1000).toFixed(1) + 's';
    }
    function step(name, on) {
      var el = q('[data-step="' + name + '"]'); if (!el) return;
      el.classList.toggle('on', on); if (on) stamp(name);
    }
    function state(txt, cls) { var s = q('#sp-state'); s.textContent = txt; s.className = 'con-state ' + (cls || ''); }
    var segs = q('#sp-meter');
    if (segs && !segs.children.length) for (var i = 0; i < 24; i++) segs.appendChild(document.createElement('i'));

    var P = {
      instant: false,
      reset: function () {
        timers.forEach(clearTimeout); timers = []; t0 = performance.now();
        q('#sp-articles').innerHTML = '';
        q('#sp-pattern').textContent = 'Watching the event graph…';
        q('#sp-strength').textContent = '0.00';
        [].forEach.call(segs.children, function (c) { c.className = ''; });
        q('#sp-agent').textContent = 'Idle · waiting for a signal';
        q('#sp-intel').innerHTML = '';
        q('#sp-actions').innerHTML = '';
        [].forEach.call(document.querySelectorAll('.pstep .ts'), function (e) { e.textContent = ''; });
        ['articles', 'signal', 'agent', 'intel', 'actions'].forEach(function (s) { step(s, false); });
        step('articles', true); state('LISTENING', '');
      },
      article: function (a, evs) {
        var li = document.createElement('li');
        li.innerHTML = '<div class="t"><span class="src">' + esc(a.source) + '</span>' + esc(a.title) + '</div><div class="chips">' + evs.map(function (e) {
          return '<span class="chip' + (e.merge ? ' merged' : '') + '"><b>' + esc(e.cat) + '</b>' + esc(e.label) + (e.merge ? ' · merged' : '') + '</span>';
        }).join('') + '</div>';
        [].forEach.call(q('#sp-articles').children, function (o) { o.classList.add('old'); });
        q('#sp-articles').appendChild(li);
        stamp('articles');
      },
      signal: function (sc) {
        step('signal', true); state('SIGNAL DETECTED', 'gold');
        q('#sp-pattern').textContent = sc.pattern;
        var n = Math.round(sc.strength * segs.children.length);
        [].forEach.call(segs.children, function (c, i) { if (i < n) later(function () { c.className = i > n * 0.66 ? 'on hot' : 'on'; }, i * 45); });
        var k = 0; (function tick() { k++; q('#sp-strength').textContent = (sc.strength * Math.min(1, k / 20)).toFixed(2); if (k < 20) later(tick, 45); })();
      },
      agent: function () {
        step('agent', true); state('ANALYZING', 'blue');
        var lines = ['Reading 3 sources…', 'Comparing with similar past events…', 'Estimating market impact…'], i = 0;
        (function next() { if (i < lines.length) { q('#sp-agent').innerHTML = '<span class="caret-line">' + esc(lines[i++]) + '</span>'; later(next, 420); } })();
      },
      intel: function (sc) {
        step('intel', true); q('#sp-agent').textContent = 'Analysis complete · 3 sources · confidence ' + Math.round(sc.strength * 100) + '%';
        var el = q('#sp-intel'), txt = sc.intel, i = 0;
        if (P.instant) { el.textContent = txt; return; }
        (function type() { i = Math.min(txt.length, i + 3); el.innerHTML = esc(txt.slice(0, i)) + (i < txt.length ? '<span class="caret"></span>' : ''); if (i < txt.length) later(type, 18); })();
      },
      actions: function (sc) {
        step('actions', true); state('BRIEF READY', 'gold');
        q('#sp-actions').innerHTML = sc.actions.map(function (a) { return '<li><span class="box"></span>' + esc(a) + '</li>'; }).join('');
        [].forEach.call(q('#sp-actions').children, function (li, i) { later(function () { li.classList.add('done'); }, 400 + i * 450); });
      },
      stats: function (s) {
        q('#hud-events').textContent = s.events; q('#hud-links').textContent = s.links;
        q('#hud-merged').textContent = s.merged; q('#hud-articles').textContent = s.articles;
      }
    };
    return P;
  }

  window.addEventListener('DOMContentLoaded', function () {
    var cv = document.getElementById('sky'), pn = document.getElementById('sky-panel');
    if (cv && pn) Sky(cv, Panel(document));
  });
})();
