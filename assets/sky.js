/* Auspor event sky: articles arrive as molecules, their atoms become events (stars) in a graph.
   Duplicate events merge, related events link, a cluster brightens into a signal, and the signal
   goes to the AI agent, which produces intelligence and actions. Companies are fictional. */
(function () {
  'use strict';

  var SCENARIOS = [
    {
      hub: [0.32, 0.38],
      pattern: 'Capacity build-out in the battery supply chain',
      strength: 0.87,
      articles: [
        { title: 'Voltra Energy picks Georgia for new battery plant', source: 'Regional news',
          events: ['Breaks ground on plant', '$3.2B investment approved', '2,500 jobs planned'] },
        { title: 'Lithium refiner signs 10-year deal with Voltra', source: 'Press wire',
          events: ['10-year supply contract', 'Refinery expansion'] },
        { title: 'State grants tax credits for Voltra site', source: 'State regulator',
          events: ['Tax credits granted', '+$3.2B investment approved'] }
      ],
      intel: 'Three independent sources agree within 36 hours: the plant is funded, permitted and supplied. ' +
        'Upstream lithium and equipment suppliers are likely to see orders before the plant opens.',
      actions: ['Alert investors holding battery-materials names', 'Brief: supplier map for the new plant',
        'Track permits, hiring and construction milestones']
    },
    {
      hub: [0.62, 0.62],
      pattern: 'Policy risk rising for chip equipment makers',
      strength: 0.79,
      articles: [
        { title: 'Regulators circulate draft limits on chip exports', source: 'Federal register',
          events: ['Draft export rule', 'Comment period opens'] },
        { title: 'Foundry warns customers of order delays', source: 'Earnings call',
          events: ['Guidance cut', 'Orders delayed'] },
        { title: 'Equipment maker pauses shipments to region', source: 'Company filing',
          events: ['Shipments paused', '+Orders delayed'] }
      ],
      intel: 'Regulator, customer and supplier sources point the same way within 48 hours. ' +
        'Expect wider price swings for equipment makers with high exposure to the affected region.',
      actions: ['Forecast: elevated move risk for 5 watchlist names', 'Notify procurement teams with exposed suppliers',
        'Watch for the final rule publication']
    },
    {
      hub: [0.40, 0.70],
      pattern: 'Demand strengthening in domestic air travel',
      strength: 0.74,
      articles: [
        { title: 'SkyArc adds 14 routes from Denver', source: 'Airline press release',
          events: ['Route expansion', 'Aircraft lease signed'] },
        { title: 'Airport reports record holiday bookings', source: 'Local news',
          events: ['Bookings at record high'] },
        { title: 'Jet maker speeds up narrow-body deliveries', source: 'Trade press',
          events: ['Deliveries accelerated', '+Aircraft lease signed', 'Production rate raised'] }
      ],
      intel: 'Capacity, bookings and deliveries rise together. Carriers adding routes now are positioned for ' +
        'a strong season; lessors and parts suppliers benefit from higher utilization.',
      actions: ['Brief: route and capacity changes by carrier', 'Alert on airline and lessor watchlists',
        'Track fare and booking data weekly']
    }
  ];

  var C = { blue: '108,196,255', gold: '245,181,68', white: '235,242,255', dim: '159,180,217' };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }

  function Sky(canvas, panel) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, S = 1, dpr = 1;
    var T = 0;                     // global clock (s)
    var stars = [], nodes = [], edges = [], mols = [], flyers = [], comets = [];
    var cur = -1, st = 0, queue = [], energy = 0, signal = null, hubPt = null;

    function resize() {
      var r = canvas.getBoundingClientRect();
      var nw = Math.max(1, r.width), nh = Math.max(1, r.height);
      if (W && H) {
        var fx = nw / W, fy = nh / H;
        nodes.forEach(function (n) { n.x *= fx; n.y *= fy; });
        if (hubPt) { hubPt.x *= fx; hubPt.y *= fy; }
      }
      W = nw; H = nh; S = Math.min(W, H) / 520;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      stars = [];
      for (var i = 0; i < 140; i++) stars.push({ x: Math.random(), y: Math.random(), r: rand(0.3, 1.2), p: rand(0, 6.28), s: rand(0.4, 1.6) });
      nodes = []; edges = [];
      var tries = 0;
      while (nodes.length < 30 && tries++ < 2000) {
        var p = { x: rand(0.05, 0.95) * W, y: rand(0.07, 0.93) * H };
        if (nodes.every(function (n) { return dist(n, p) > 62 * S; })) nodes.push(mkNode(p.x, p.y, -1, null));
      }
      nodes.forEach(function (n) {
        nearest(n, 2, function (m) { return m !== n; }).forEach(function (m) {
          if (dist(n, m) < 150 * S && !linked(n, m)) edges.push({ a: n, b: m, t0: -10 });
        });
      });
    }

    function mkNode(x, y, sc, label) {
      return { x: x, y: y, r: (sc < 0 ? rand(1.4, 2.3) : 2.8) * Math.max(S, 0.75), b: sc < 0 ? rand(0.18, 0.35) : 1,
        base: sc < 0 ? rand(0.18, 0.35) : 0.32, sc: sc, label: label, count: 1, labelUntil: 0, pulses: [], alpha: 1, dying: false };
    }
    function linked(a, b) { return edges.some(function (e) { return (e.a === a && e.b === b) || (e.a === b && e.b === a); }); }
    function nearest(p, k, f) {
      return nodes.filter(f).sort(function (a, b) { return dist(a, p) - dist(b, p); }).slice(0, k);
    }
    function freeSpot(c, rmin, rmax) {
      for (var i = 0; i < 40; i++) {
        var a = rand(0, 6.283), r = rand(rmin, rmax) * S;
        var p = { x: clamp(c.x + Math.cos(a) * r, 20, W - 20), y: clamp(c.y + Math.sin(a) * r, 20, H - 20) };
        if (nodes.every(function (n) { return n.dying || dist(n, p) > 34 * S; })) return p;
      }
      return { x: c.x + rand(-60, 60) * S, y: c.y + rand(-60, 60) * S };
    }

    /* ---------- scenario timeline ---------- */
    function start(i) {
      cur = i % SCENARIOS.length; st = 0; energy = 0; signal = null; queue = [];
      var sc = SCENARIOS[cur];
      hubPt = { x: sc.hub[0] * W, y: sc.hub[1] * H };
      // older clusters fade out and leave the sky
      nodes.forEach(function (n) { if (n.sc >= 0 && n.sc !== cur) { n.dying = true; } });
      panel.reset(sc);
      var t = 0.5, n = sc.articles.length;
      sc.articles.forEach(function (a, k) {
        var at = t + k * 2.5;
        queue.push({ at: at, fn: function () { spawn(a, k); } });
        queue.push({ at: at + 1.9, fn: function () { arrive(a, k, n); } });
      });
      var sig = t + (n - 1) * 2.5 + 1.9 + 1.6;
      queue.push({ at: sig, fn: fireSignal });
      queue.push({ at: sig + 1.1, fn: function () { comets.push({ t0: T, from: centroid(), dur: 1.2 }); } });
      queue.push({ at: sig + 2.3, fn: function () { panel.agent(sc); } });
      queue.push({ at: sig + 3.7, fn: function () { panel.intel(sc); } });
      queue.push({ at: sig + 4.6, fn: function () { panel.actions(sc); } });
      queue.push({ at: sig + 10.5, fn: function () { energy = 0; signal = null; start(cur + 1); } });
    }

    function spawn(a, k) {
      var side = Math.floor(Math.random() * 4), from;
      if (side === 0) from = { x: -40, y: rand(0.1, 0.9) * H };
      else if (side === 1) from = { x: W + 40, y: rand(0.1, 0.9) * H };
      else if (side === 2) from = { x: rand(0.1, 0.9) * W, y: -40 };
      else from = { x: rand(0.1, 0.9) * W, y: H + 40 };
      var to = { x: hubPt.x + rand(-30, 30) * S, y: hubPt.y + rand(-30, 30) * S };
      mols.push({ a: a, t0: T, dur: 1.9, from: from, to: to, ctrl: { x: (from.x + to.x) / 2 + rand(-120, 120) * S, y: (from.y + to.y) / 2 + rand(-120, 120) * S }, spin: rand(0, 6.28) });
    }

    function molPos(m) {
      var u = ease((T - m.t0) / m.dur), v = 1 - u;
      return { x: v * v * m.from.x + 2 * v * u * m.ctrl.x + u * u * m.to.x, y: v * v * m.from.y + 2 * v * u * m.ctrl.y + u * u * m.to.y };
    }
    function atomPos(m, c, j) {
      var n = m.a.events.length, ang = m.spin + T * 0.9 + j * 6.283 / n, r = 17 * Math.max(S, 0.8);
      return { x: c.x + Math.cos(ang) * r, y: c.y + Math.sin(ang) * r };
    }

    function arrive(a, k, n) {
      var m = mols.filter(function (x) { return x.a === a; })[0];
      if (!m) return;
      var c = molPos(m);
      mols.splice(mols.indexOf(m), 1);
      panel.article(a);
      a.events.forEach(function (ev, j) {
        var merge = ev.charAt(0) === '+', label = merge ? ev.slice(1) : ev;
        var from = atomPos(m, c, j), target = null, to;
        if (merge) target = nodes.filter(function (x) { return x.sc === cur && x.label === label && !x.dying; })[0] || null;
        to = target ? { x: target.x, y: target.y } : freeSpot(hubPt, 40, 115);
        flyers.push({ t0: T + j * 0.12, dur: 0.8, from: from, to: to, label: label, target: target });
      });
      energy = Math.max(energy, 0.25 + 0.55 * (k + 1) / n);
    }

    function land(f) {
      if (f.target) {
        f.target.count += 1; f.target.b = 1.25; f.target.labelUntil = T + 6;
        f.target.pulses.push({ t0: T, gold: true });
        return;
      }
      var nd = mkNode(f.to.x, f.to.y, cur, f.label);
      nd.labelUntil = T + 5.5; nd.pulses.push({ t0: T });
      var near = nearest(nd, 2, function (x) { return x.sc === cur && !x.dying; });
      var seedNear = nearest(nd, 1, function (x) { return x.sc < 0; });
      nodes.push(nd);
      near.concat(seedNear).forEach(function (m, i) { if (!linked(nd, m)) edges.push({ a: nd, b: m, t0: T + 0.1 + i * 0.15 }); });
    }

    function centroid() {
      var cl = nodes.filter(function (n) { return n.sc === cur && !n.dying; });
      if (!cl.length) return { x: hubPt.x, y: hubPt.y };
      var x = 0, y = 0; cl.forEach(function (n) { x += n.x; y += n.y; });
      return { x: x / cl.length, y: y / cl.length };
    }

    function fireSignal() {
      energy = 1; signal = { t0: T, c: centroid() };
      nodes.forEach(function (n) { if (n.sc === cur) { n.pulses.push({ t0: T, gold: true }); n.labelUntil = T + 9.5; } });
      panel.signal(SCENARIOS[cur]);
    }

    function cometTarget() {
      return window.innerWidth > 900 ? { x: W + 10, y: H * 0.45 } : { x: W * 0.5, y: H + 10 };
    }

    /* ---------- update ---------- */
    function update(dt) {
      T += dt; st += dt;
      while (queue.length && queue[0].at <= st) queue.shift().fn();
      queue.sort(function (a, b) { return a.at - b.at; });
      for (var i = flyers.length - 1; i >= 0; i--) {
        if (T - flyers[i].t0 >= flyers[i].dur) { land(flyers[i]); flyers.splice(i, 1); }
      }
      for (i = comets.length - 1; i >= 0; i--) if (T - comets[i].t0 > comets[i].dur + 0.6) comets.splice(i, 1);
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

    /* ---------- draw ---------- */
    var placed = [];
    function hits(x, y, w, h) {
      return placed.some(function (r) { return x < r.x + r.w + 4 && x + w + 4 > r.x && y - h / 2 < r.y + r.h / 2 + 2 && y + h / 2 + 2 > r.y - r.h / 2; });
    }
    function pill(text, x, y, a, gold) {
      ctx.font = '600 ' + Math.round(11.5 * Math.max(S, 0.85)) + 'px Inter, -apple-system, sans-serif';
      var w = ctx.measureText(text).width + 14, h = 20 * Math.max(S, 0.85);
      if (x + w > W - 4) x = x - w - 16;
      x = clamp(x, 4, W - w - 4); y = clamp(y, h / 2 + 2, H - h / 2 - 2);
      var offs = [0, h + 3, -(h + 3), 2 * (h + 3), -2 * (h + 3)], y0 = y;
      for (var k = 0; k < offs.length; k++) { y = clamp(y0 + offs[k], h / 2 + 2, H - h / 2 - 2); if (!hits(x, y, w, h)) break; }
      placed.push({ x: x, y: y, w: w, h: h });
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(12,18,30,0.86)';
      ctx.strokeStyle = gold ? 'rgba(' + C.gold + ',0.55)' : 'rgba(' + C.blue + ',0.35)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y - h / 2, w, h, h / 2); else ctx.rect(x, y - h / 2, w, h);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = gold ? 'rgb(' + C.gold + ')' : 'rgb(' + C.white + ')';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + 7, y + 0.5);
      ctx.globalAlpha = 1;
    }

    function glow(x, y, r, rgb, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      placed = [];
      // background stars
      stars.forEach(function (s) {
        ctx.globalAlpha = 0.25 + 0.25 * Math.sin(T * s.s + s.p);
        ctx.fillStyle = '#cfd8ea';
        ctx.fillRect(s.x * W, s.y * H, s.r, s.r);
      });
      ctx.globalAlpha = 1;
      var sigOn = !!signal, sigA = sigOn ? clamp((T - signal.t0) / 0.8, 0, 1) : 0;

      // signal bloom under the cluster
      if (sigOn) {
        var pr = (110 + 14 * Math.sin(T * 3)) * S;
        glow(signal.c.x, signal.c.y, pr * (0.6 + 0.4 * sigA), C.gold, 0.22 * sigA);
        var rt = (T - signal.t0) % 1.8 / 1.8;
        ctx.strokeStyle = 'rgba(' + C.gold + ',' + (0.5 * (1 - rt) * sigA) + ')';
        ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(signal.c.x, signal.c.y, (30 + rt * 130) * S, 0, 6.283); ctx.stroke();
      }

      // edges
      edges.forEach(function (e) {
        var g = clamp((T - e.t0) / 0.6, 0, 1); if (g <= 0) return;
        var a = Math.min(e.a.alpha, e.b.alpha), hot = e.a.sc === cur && e.b.sc === cur && !e.a.dying;
        var lum = Math.min(e.a.b, e.b.b);
        ctx.strokeStyle = 'rgba(' + (hot && sigOn ? C.gold : C.blue) + ',' + (a * (0.08 + 0.55 * lum)) + ')';
        ctx.lineWidth = hot ? 1.4 : 0.8;
        ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y);
        ctx.lineTo(e.a.x + (e.b.x - e.a.x) * g, e.a.y + (e.b.y - e.a.y) * g); ctx.stroke();
      });

      // nodes
      nodes.forEach(function (n) {
        var hot = n.sc === cur && !n.dying, rgb = hot && sigOn ? C.gold : hot ? C.blue : C.dim;
        var tw = n.sc < 0 ? 0.85 + 0.15 * Math.sin(T * 1.7 + n.x) : 1;
        ctx.globalAlpha = n.alpha;
        glow(n.x, n.y, n.r * (3 + 7 * n.b), rgb, 0.45 * n.b * tw);
        ctx.fillStyle = 'rgba(' + C.white + ',' + clamp(0.35 + 0.65 * n.b, 0, 1) * tw + ')';
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (0.7 + 0.5 * n.b), 0, 6.283); ctx.fill();
        if (n.count > 1) { // merged: small orbit ring
          ctx.strokeStyle = 'rgba(' + C.gold + ',0.8)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 2.6, 0, 6.283); ctx.stroke();
        }
        n.pulses.forEach(function (p) {
          var u = (T - p.t0) / 1.6;
          ctx.strokeStyle = 'rgba(' + (p.gold ? C.gold : C.blue) + ',' + (0.7 * (1 - u)) + ')';
          ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(n.x, n.y, n.r + u * 26 * S, 0, 6.283); ctx.stroke();
        });
        ctx.globalAlpha = 1;
      });

      // article molecules
      mols.forEach(function (m) {
        var c = molPos(m), u = clamp((T - m.t0) / 0.4, 0, 1);
        ctx.globalAlpha = u;
        glow(c.x, c.y, 40 * Math.max(S, 0.8), C.blue, 0.18);
        var pts = m.a.events.map(function (_, j) { return atomPos(m, c, j); });
        ctx.strokeStyle = 'rgba(' + C.blue + ',0.75)'; ctx.lineWidth = 1.3;
        pts.forEach(function (p, j) {
          var q = pts[(j + 1) % pts.length];
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        });
        pts.forEach(function (p) {
          glow(p.x, p.y, 9 * Math.max(S, 0.8), C.blue, 0.6);
          ctx.fillStyle = '#eaf6ff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * Math.max(S, 0.8), 0, 6.283); ctx.fill();
        });
        pill('Article · ' + m.a.source, c.x + 26 * Math.max(S, 0.8), c.y - 22 * Math.max(S, 0.8), u * 0.95, false);
        ctx.globalAlpha = 1;
      });

      // atoms flying to their place in the graph
      flyers.forEach(function (f) {
        var u = ease((T - f.t0) / f.dur); if (T < f.t0) u = 0;
        var x = f.from.x + (f.to.x - f.from.x) * u, y = f.from.y + (f.to.y - f.from.y) * u;
        glow(x, y, 10 * Math.max(S, 0.8), f.target ? C.gold : C.blue, 0.7);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 2.8, 0, 6.283); ctx.fill();
      });

      // labels
      nodes.forEach(function (n) {
        if (!n.label || n.dying) return;
        var a = clamp((n.labelUntil - T) / 1.2, 0, 1);
        if (a <= 0) return;
        var txt = n.count > 1 ? n.label + '  ×' + n.count : n.label;
        pill(txt, n.x + 12, n.y, a, sigOn && n.sc === cur);
      });

      // signal title
      if (sigOn && T - signal.t0 < 9.5) {
        var a2 = clamp((T - signal.t0) / 0.6, 0, 1) * clamp((signal.t0 + 9.5 - T) / 1, 0, 1);
        pill('SIGNAL · ' + SCENARIOS[cur].pattern, signal.c.x - 120 * S, signal.c.y - 125 * S, a2, true);
      }

      // comet from the signal to the AI agent
      comets.forEach(function (cm) {
        var to = cometTarget(), fr = cm.from;
        var ctrl = { x: (fr.x + to.x) / 2, y: Math.min(fr.y, to.y) - 90 * S };
        for (var k = 0; k < 14; k++) {
          var u = clamp((T - cm.t0) / cm.dur - k * 0.025, 0, 1), v = 1 - u;
          if (u <= 0 || u >= 1) continue;
          var x = v * v * fr.x + 2 * v * u * ctrl.x + u * u * to.x, y = v * v * fr.y + 2 * v * u * ctrl.y + u * u * to.y;
          glow(x, y, (12 - k * 0.7) * Math.max(S, 0.8), C.gold, 0.8 * (1 - k / 14));
        }
      });
    }

    /* ---------- loop ---------- */
    var running = false, last = 0, raf = 0;
    function frame(ts) {
      if (!running) return;
      var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016; last = ts;
      update(dt); draw();
      raf = requestAnimationFrame(frame);
    }
    function play() { if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); } }
    function pause() { running = false; cancelAnimationFrame(raf); }

    resize(); seed();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    start(0);
    if (reduce) {  // show one finished example, no animation
      for (var i = 0; i < 1000 && !(signal && st > 16); i++) update(1 / 30);
      draw();
      window.addEventListener('resize', function () { resize(); draw(); });
      return;
    }
    window.addEventListener('resize', function () { resize(); });
    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible && !document.hidden ? play() : pause(); }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { visible && !document.hidden ? play() : pause(); });
    play();
  }

  /* ---------- side panel ---------- */
  function Panel(root) {
    function q(s) { return root.querySelector(s); }
    function step(name, on) { var el = q('[data-step="' + name + '"]'); if (el) el.classList.toggle('on', on); }
    function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
    return {
      reset: function () {
        q('#sp-articles').innerHTML = '';
        q('#sp-pattern').textContent = 'Watching the event graph…';
        q('#sp-meter').style.width = '0%';
        q('#sp-agent').textContent = 'Waiting for a signal…';
        q('#sp-intel').textContent = '';
        q('#sp-actions').innerHTML = '';
        ['articles', 'signal', 'agent', 'intel', 'actions'].forEach(function (s) { step(s, false); });
        step('articles', true);
      },
      article: function (a) {
        var li = document.createElement('li');
        li.innerHTML = '<div class="t">' + esc(a.title) + '</div><div class="chips">' + a.events.map(function (e) {
          var m = e.charAt(0) === '+';
          return '<span class="chip' + (m ? ' merged' : '') + '">' + esc(m ? e.slice(1) : e) + (m ? ' · merged' : '') + '</span>';
        }).join('') + '</div>';
        q('#sp-articles').appendChild(li);
      },
      signal: function (sc) {
        step('signal', true);
        q('#sp-pattern').textContent = sc.pattern;
        setTimeout(function () { q('#sp-meter').style.width = Math.round(sc.strength * 100) + '%'; }, 50);
      },
      agent: function () { step('agent', true); q('#sp-agent').innerHTML = 'Reading sources, checking history, weighing impact<span class="dots"></span>'; },
      intel: function (sc) { step('intel', true); q('#sp-agent').textContent = 'Analysis complete.'; q('#sp-intel').textContent = sc.intel; },
      actions: function (sc) {
        step('actions', true);
        q('#sp-actions').innerHTML = sc.actions.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('');
      }
    };
  }

  window.addEventListener('DOMContentLoaded', function () {
    var cv = document.getElementById('sky'), pn = document.getElementById('sky-panel');
    if (cv && pn) Sky(cv, Panel(pn));
  });
})();
